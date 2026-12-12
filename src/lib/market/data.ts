import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isStripeConfigured } from "@/lib/market/stripe";
import { isServiceClientConfigured } from "@/lib/supabase/service";
import type {
  MarketCategory,
  MarketEvent,
  MarketFile,
  MarketInquiry,
  MarketListing,
  MarketListingKind,
  MarketMode,
  MarketOffer,
  MarketOrder,
  MarketParty,
  MarketReview,
  MarketSettings,
} from "@/types/market";

/**
 * Odczyt marketplace (migracja 070). Zapis idzie WYŁĄCZNIE przez funkcje
 * `market_*` w bazie — tutaj są tylko zapytania i mapowanie na typy.
 *
 * Nazwy obcych osób i zespołów przychodzą z widoków `market_people`
 * i `market_teams`, nie z `profiles`/`startups` (RLS odcina tam wszystko
 * spoza zespołu, a pełny wiersz profilu niesie e-mail).
 */

type SettingsRow = {
  payments_mode: MarketMode;
  commission_bps: number;
  fee_estimate_bps: number;
  fee_estimate_fixed: number;
  min_amount: number;
  max_amount: number;
  auto_accept_days: number;
  review_extension_days?: number;
  late_cancel_days: number;
  review_days: number;
};

export type MarketStatus = {
  /** Tryb, w którym marketplace FAKTYCZNIE działa. */
  mode: MarketMode;
  /** Tryb ustawiony w bazie — różni się od `mode`, gdy brakuje kluczy Stripe. */
  configuredMode: MarketMode;
  settings: MarketSettings;
};

const DEFAULT_SETTINGS: MarketSettings = {
  mode: "off",
  commissionBps: 0,
  feeEstimateBps: 150,
  feeEstimateFixed: 100,
  minAmount: 5000,
  maxAmount: 2000000,
  autoAcceptDays: 7,
  reviewExtensionDays: 7,
  lateCancelDays: 3,
  reviewDays: 14,
};

/**
 * Czy marketplace istnieje i w jakim trybie. Bez migracji 070 → 'off'.
 * Tryb 'stripe' bez kluczy też daje 'off': ogłoszenia bez płatności byłyby
 * tunelem do zablokowanego przycisku (docs/adr/0001).
 */
export const getMarketStatus = cache(async (supabase: SupabaseClient): Promise<MarketStatus> => {
  const { data, error } = await supabase.from("market_settings").select("*").maybeSingle();
  if (error || !data) {
    return { mode: "off", configuredMode: "off", settings: DEFAULT_SETTINGS };
  }
  const row = data as SettingsRow;
  const configuredMode = row.payments_mode;
  const mode: MarketMode =
    configuredMode === "stripe" && !(isStripeConfigured() && isServiceClientConfigured())
      ? "off"
      : configuredMode;
  return {
    mode,
    configuredMode,
    settings: {
      mode,
      commissionBps: row.commission_bps,
      feeEstimateBps: row.fee_estimate_bps,
      feeEstimateFixed: row.fee_estimate_fixed,
      minAmount: row.min_amount,
      maxAmount: row.max_amount,
      autoAcceptDays: row.auto_accept_days,
      // Bez migracji 071 kolumny nie ma — przycisk i tak dostanie błąd z bazy.
      reviewExtensionDays: row.review_extension_days ?? 7,
      lateCancelDays: row.late_cancel_days,
      reviewDays: row.review_days,
    },
  };
});

// ---- Strony: osoby i zespoły --------------------------------------------------

type PersonRow = { id: string; name: string | null; avatar_url: string | null };
type TeamRow = { id: string; name: string; logo_url: string | null; stage_key: string | null };

export type PartyDirectory = {
  people: Map<string, PersonRow>;
  teams: Map<string, TeamRow>;
};

export async function loadParties(
  supabase: SupabaseClient,
  profileIds: (string | null | undefined)[],
  startupIds: (string | null | undefined)[]
): Promise<PartyDirectory> {
  const people = [...new Set(profileIds.filter((id): id is string => Boolean(id)))];
  const teams = [...new Set(startupIds.filter((id): id is string => Boolean(id)))];
  const [peopleRes, teamsRes] = await Promise.all([
    people.length
      ? supabase.from("market_people").select("id, name, avatar_url").in("id", people)
      : Promise.resolve({ data: [] as PersonRow[] }),
    teams.length
      ? supabase.from("market_teams").select("id, name, logo_url, stage_key").in("id", teams)
      : Promise.resolve({ data: [] as TeamRow[] }),
  ]);
  return {
    people: new Map(((peopleRes.data ?? []) as PersonRow[]).map((row) => [row.id, row])),
    teams: new Map(((teamsRes.data ?? []) as TeamRow[]).map((row) => [row.id, row])),
  };
}

export function partyOf(
  dir: PartyDirectory,
  profileId: string | null,
  startupId: string | null
): MarketParty {
  if (startupId) {
    const team = dir.teams.get(startupId);
    return {
      profileId,
      startupId,
      name: team?.name ?? null,
      avatarUrl: team?.logo_url ?? null,
      stageKey: team?.stage_key ?? null,
    };
  }
  const person = profileId ? dir.people.get(profileId) : undefined;
  return {
    profileId,
    startupId: null,
    name: person?.name?.trim() || null,
    avatarUrl: person?.avatar_url ?? null,
    stageKey: null,
  };
}

// ---- Ogłoszenia ------------------------------------------------------------

type ListingRow = {
  id: string;
  kind: MarketListingKind;
  author_id: string;
  startup_id: string | null;
  title: string;
  description: string;
  category: MarketCategory;
  skills: string[];
  budget_kind: MarketListing["budgetKind"];
  budget_min: number | null;
  budget_max: number | null;
  price_from: number | null;
  due_date: string | null;
  delivery_days: number | null;
  first_gig: boolean;
  revisions_included: number;
  is_unpaid: boolean;
  portfolio_links: string[];
  portfolio_images: string[];
  status: MarketListing["status"];
  expires_at: string | null;
  created_at: string;
  offer_count: number;
  rating_avg: number | string | null;
  rating_count: number;
  completed_count: number;
};

function mapListing(row: ListingRow, dir: PartyDirectory): MarketListing {
  return {
    id: row.id,
    kind: row.kind,
    authorId: row.author_id,
    startupId: row.startup_id,
    title: row.title,
    description: row.description,
    category: row.category,
    skills: row.skills ?? [],
    budgetKind: row.budget_kind,
    budgetMin: row.budget_min,
    budgetMax: row.budget_max,
    priceFrom: row.price_from,
    dueDate: row.due_date,
    deliveryDays: row.delivery_days,
    firstGig: row.first_gig,
    revisionsIncluded: row.revisions_included ?? 2,
    isUnpaid: Boolean(row.is_unpaid),
    portfolioLinks: row.portfolio_links ?? [],
    portfolioImages: row.portfolio_images ?? [],
    status: row.status,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    offerCount: row.offer_count ?? 0,
    ratingAvg: row.rating_avg === null ? null : Number(row.rating_avg),
    ratingCount: row.rating_count ?? 0,
    completedCount: row.completed_count ?? 0,
    party: partyOf(dir, row.author_id, row.startup_id),
  };
}

export type ListingFilters = {
  category?: MarketCategory | null;
  skill?: string | null;
  firstGig?: boolean;
  by?: "person" | "team" | null;
  sort?: "newest" | "budget" | "ending";
};

/** Otwarte ogłoszenia jednego rodzaju (RLS i widok przepuszczają tylko je). */
export async function listOpenListings(
  supabase: SupabaseClient,
  kind: MarketListingKind,
  filters: ListingFilters
): Promise<{ listings: MarketListing[]; categoryCounts: Record<string, number>; error: string | null }> {
  const { data, error } = await supabase
    .from("market_listing_cards")
    .select("*")
    .eq("kind", kind)
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return { listings: [], categoryCounts: {}, error: error.message };

  const rows = ((data ?? []) as ListingRow[]).filter(
    (row) => !row.expires_at || new Date(row.expires_at).getTime() > Date.now()
  );

  // Liczniki kategorii liczymy z tego, co i tak przyszło — przed filtrem
  // kategorii, ale po pozostałych, żeby liczba mówiła „tyle zobaczysz po kliknięciu”.
  const skill = filters.skill?.trim().toLowerCase() || null;
  const base = rows.filter((row) => {
    if (filters.firstGig && !row.first_gig) return false;
    if (filters.by === "person" && row.startup_id) return false;
    if (filters.by === "team" && !row.startup_id) return false;
    if (skill) {
      const haystack = [row.title, row.description, ...(row.skills ?? [])].join(" ").toLowerCase();
      if (!haystack.includes(skill)) return false;
    }
    return true;
  });
  const categoryCounts: Record<string, number> = {};
  for (const row of base) categoryCounts[row.category] = (categoryCounts[row.category] ?? 0) + 1;

  let filtered = filters.category ? base.filter((row) => row.category === filters.category) : base;

  if (filters.sort === "budget") {
    const value = (row: ListingRow) => row.budget_max ?? row.budget_min ?? row.price_from ?? -1;
    filtered = [...filtered].sort((a, b) => value(b) - value(a));
  } else if (filters.sort === "ending" && kind === "job") {
    const time = (row: ListingRow) => (row.expires_at ? new Date(row.expires_at).getTime() : Infinity);
    filtered = [...filtered].sort((a, b) => time(a) - time(b));
  }

  const dir = await loadParties(
    supabase,
    filtered.map((row) => row.author_id),
    filtered.map((row) => row.startup_id)
  );
  return { listings: filtered.map((row) => mapListing(row, dir)), categoryCounts, error: null };
}

export async function getListing(supabase: SupabaseClient, id: string): Promise<MarketListing | null> {
  if (!isUuid(id)) return null;
  const { data } = await supabase.from("market_listing_cards").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const row = data as ListingRow;
  const dir = await loadParties(supabase, [row.author_id], [row.startup_id]);
  return mapListing(row, dir);
}

export async function listListingsOf(
  supabase: SupabaseClient,
  userId: string,
  teamIds: string[]
): Promise<MarketListing[]> {
  const filter = [`author_id.eq.${userId}`, ...teamIds.map((id) => `startup_id.eq.${id}`)].join(",");
  const { data } = await supabase
    .from("market_listing_cards")
    .select("*")
    .or(filter)
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as ListingRow[];
  const dir = await loadParties(supabase, rows.map((r) => r.author_id), rows.map((r) => r.startup_id));
  return rows.map((row) => mapListing(row, dir));
}

type ReviewRow = {
  id: string;
  order_id: string;
  direction: MarketReview["direction"];
  author_id: string | null;
  author_startup_id: string | null;
  rating: number;
  body: string | null;
  created_at: string;
  order_title: string;
  revealed: boolean;
};

const REVIEW_COLUMNS =
  "id, order_id, direction, author_id, author_startup_id, rating, body, created_at, order_title, revealed";

async function mapReviews(supabase: SupabaseClient, rows: ReviewRow[]): Promise<MarketReview[]> {
  const dir = await loadParties(supabase, rows.map((r) => r.author_id), rows.map((r) => r.author_startup_id));
  return rows.map((row) => ({
    id: row.id,
    orderId: row.order_id,
    direction: row.direction,
    rating: row.rating,
    body: row.body,
    createdAt: row.created_at,
    orderTitle: row.order_title,
    revealed: row.revealed,
    author: partyOf(dir, row.author_id, row.author_startup_id),
  }));
}

/**
 * Odsłonięte opinie O stronie (osobie bez zespołu albo zespole), w każdej
 * roli. Widok `market_review_feed` oddaje obcym wyłącznie odsłonięte.
 */
export async function listReviews(
  supabase: SupabaseClient,
  subjectId: string,
  subjectStartupId: string | null
): Promise<MarketReview[]> {
  let query = supabase
    .from("market_review_feed")
    .select(REVIEW_COLUMNS)
    .eq("revealed", true)
    .order("created_at", { ascending: false })
    .limit(20);
  query = subjectStartupId
    ? query.eq("subject_startup_id", subjectStartupId)
    : query.eq("subject_id", subjectId).is("subject_startup_id", null);
  const { data } = await query;
  return mapReviews(supabase, (data ?? []) as ReviewRow[]);
}

// ---- Oferty i zapytania ------------------------------------------------------

type OfferRow = {
  id: string;
  listing_id: string;
  inquiry_id: string | null;
  seller_id: string;
  seller_startup_id: string | null;
  buyer_id: string;
  buyer_startup_id: string | null;
  amount: number;
  days: number;
  message: string;
  status: MarketOffer["status"];
  created_at: string;
};

async function mapOffers(supabase: SupabaseClient, rows: OfferRow[]): Promise<MarketOffer[]> {
  if (rows.length === 0) return [];
  const [dir, pending] = await Promise.all([
    loadParties(
      supabase,
      rows.flatMap((r) => [r.seller_id, r.buyer_id]),
      rows.flatMap((r) => [r.seller_startup_id, r.buyer_startup_id])
    ),
    supabase
      .from("market_orders")
      .select("id, offer_id")
      .in("offer_id", rows.map((r) => r.id))
      .eq("status", "awaiting_payment"),
  ]);
  const pendingByOffer = new Map(
    ((pending.data ?? []) as { id: string; offer_id: string }[]).map((row) => [row.offer_id, row.id])
  );
  return rows.map((row) => ({
    id: row.id,
    listingId: row.listing_id,
    inquiryId: row.inquiry_id,
    amount: row.amount,
    days: row.days,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    seller: partyOf(dir, row.seller_id, row.seller_startup_id),
    buyer: partyOf(dir, row.buyer_id, row.buyer_startup_id),
    pendingOrderId: pendingByOffer.get(row.id) ?? null,
  }));
}

/** Oferty do ogłoszenia — RLS oddaje autorowi wszystkie, oferentowi własne. */
export async function listOffersForListing(supabase: SupabaseClient, listingId: string) {
  const { data } = await supabase
    .from("market_offers")
    .select("*")
    .eq("listing_id", listingId)
    .order("created_at", { ascending: true });
  return mapOffers(supabase, (data ?? []) as OfferRow[]);
}

export async function listMyOffers(supabase: SupabaseClient, userId: string, teamIds: string[]) {
  const filter = [`seller_id.eq.${userId}`, ...teamIds.map((id) => `seller_startup_id.eq.${id}`)].join(",");
  const { data } = await supabase
    .from("market_offers")
    .select("*")
    .or(filter)
    .order("created_at", { ascending: false })
    .limit(100);
  return mapOffers(supabase, (data ?? []) as OfferRow[]);
}

/** Oferty czekające na decyzję strony kupującej (zlecenia i zapytania). */
export async function listOffersToMe(supabase: SupabaseClient, userId: string, teamIds: string[]) {
  const filter = [`buyer_id.eq.${userId}`, ...teamIds.map((id) => `buyer_startup_id.eq.${id}`)].join(",");
  const { data } = await supabase
    .from("market_offers")
    .select("*")
    .or(filter)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(100);
  return mapOffers(supabase, (data ?? []) as OfferRow[]);
}

type InquiryRow = {
  id: string;
  listing_id: string;
  buyer_id: string;
  buyer_startup_id: string | null;
  message: string;
  status: MarketInquiry["status"];
  decline_reason: string | null;
  created_at: string;
};

async function mapInquiries(supabase: SupabaseClient, rows: InquiryRow[]): Promise<MarketInquiry[]> {
  const dir = await loadParties(supabase, rows.map((r) => r.buyer_id), rows.map((r) => r.buyer_startup_id));
  return rows.map((row) => ({
    id: row.id,
    listingId: row.listing_id,
    message: row.message,
    status: row.status,
    declineReason: row.decline_reason,
    createdAt: row.created_at,
    buyer: partyOf(dir, row.buyer_id, row.buyer_startup_id),
  }));
}

export async function listInquiriesForListing(supabase: SupabaseClient, listingId: string) {
  const { data } = await supabase
    .from("market_inquiries")
    .select("*")
    .eq("listing_id", listingId)
    .order("created_at", { ascending: false });
  return mapInquiries(supabase, (data ?? []) as InquiryRow[]);
}

export async function listMyInquiries(supabase: SupabaseClient, userId: string, teamIds: string[]) {
  const filter = [`buyer_id.eq.${userId}`, ...teamIds.map((id) => `buyer_startup_id.eq.${id}`)].join(",");
  const { data } = await supabase
    .from("market_inquiries")
    .select("*")
    .or(filter)
    .order("created_at", { ascending: false })
    .limit(100);
  return mapInquiries(supabase, (data ?? []) as InquiryRow[]);
}

/** Zapytania do moich usług, które czekają na odpowiedź. */
export async function listInquiriesToMe(supabase: SupabaseClient, listingIds: string[]) {
  if (listingIds.length === 0) return [];
  const { data } = await supabase
    .from("market_inquiries")
    .select("*")
    .in("listing_id", listingIds)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  return mapInquiries(supabase, (data ?? []) as InquiryRow[]);
}

// ---- Zamówienia ----------------------------------------------------------------

type OrderRow = {
  id: string;
  offer_id: string | null;
  listing_id: string | null;
  listing_kind: MarketListingKind;
  title: string;
  brief: string;
  offer_message: string;
  buyer_id: string | null;
  buyer_startup_id: string | null;
  seller_id: string | null;
  seller_startup_id: string | null;
  payout_profile_id: string | null;
  amount: number;
  days: number;
  revisions_included: number;
  revisions_used: number;
  review_extension_days?: number;
  commission_bps: number;
  buyer_fee?: number | null;
  fee_amount: number;
  status: MarketOrder["status"];
  payment_provider: "mock" | "stripe" | "none";
  paid_at: string | null;
  due_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  completion_kind: MarketOrder["completionKind"];
  cancelled_at: string | null;
  refunded_at: string | null;
  cancel_requested_by: string | null;
  payout_status: MarketOrder["payoutStatus"];
  payout_amount: number | null;
  refund_status: MarketOrder["refundStatus"];
  created_at: string;
};

function mapOrder(row: OrderRow, dir: PartyDirectory): MarketOrder {
  return {
    id: row.id,
    offerId: row.offer_id,
    listingId: row.listing_id,
    listingKind: row.listing_kind,
    title: row.title,
    brief: row.brief,
    offerMessage: row.offer_message,
    buyer: partyOf(dir, row.buyer_id, row.buyer_startup_id),
    seller: partyOf(dir, row.seller_id, row.seller_startup_id),
    payoutProfileId: row.payout_profile_id,
    amount: row.amount,
    days: row.days,
    revisionsIncluded: row.revisions_included ?? 0,
    revisionsUsed: row.revisions_used ?? 0,
    reviewExtensionDays: row.review_extension_days ?? 0,
    commissionBps: row.commission_bps,
    // Bez migracji 075 kolumny nie ma — zamówienie liczy się po staremu.
    buyerFee: row.buyer_fee ?? null,
    feeAmount: row.fee_amount,
    status: row.status,
    paymentProvider: row.payment_provider,
    paidAt: row.paid_at,
    dueAt: row.due_at,
    deliveredAt: row.delivered_at,
    completedAt: row.completed_at,
    completionKind: row.completion_kind,
    cancelledAt: row.cancelled_at,
    refundedAt: row.refunded_at,
    cancelRequestedBy: row.cancel_requested_by,
    payoutStatus: row.payout_status,
    payoutAmount: row.payout_amount,
    refundStatus: row.refund_status,
    createdAt: row.created_at,
  };
}

export async function getOrder(supabase: SupabaseClient, id: string): Promise<MarketOrder | null> {
  if (!isUuid(id)) return null;
  const { data } = await supabase.from("market_orders").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const row = data as OrderRow;
  const dir = await loadParties(supabase, [row.buyer_id, row.seller_id], [row.buyer_startup_id, row.seller_startup_id]);
  return mapOrder(row, dir);
}

export async function listMyOrders(supabase: SupabaseClient, userId: string, teamIds: string[]) {
  const filter = [
    `buyer_id.eq.${userId}`,
    `seller_id.eq.${userId}`,
    ...teamIds.flatMap((id) => [`buyer_startup_id.eq.${id}`, `seller_startup_id.eq.${id}`]),
  ].join(",");
  const { data } = await supabase
    .from("market_orders")
    .select("*")
    .or(filter)
    .neq("status", "cancelled")
    .order("updated_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as OrderRow[];
  const dir = await loadParties(
    supabase,
    rows.flatMap((r) => [r.buyer_id, r.seller_id]),
    rows.flatMap((r) => [r.buyer_startup_id, r.seller_startup_id])
  );
  return rows.map((row) => mapOrder(row, dir));
}

/** Zamówienia jednego zespołu w toku — lista „co teraz” na dashboardzie. */
export async function listTeamActiveOrders(supabase: SupabaseClient, startupId: string) {
  const { data, error } = await supabase
    .from("market_orders")
    .select("*")
    .or(`buyer_startup_id.eq.${startupId},seller_startup_id.eq.${startupId}`)
    .in("status", ["awaiting_payment", "in_progress", "delivered", "disputed"])
    .order("updated_at", { ascending: false })
    .limit(20);
  if (error) return [];
  const rows = (data ?? []) as OrderRow[];
  const dir = await loadParties(
    supabase,
    rows.flatMap((r) => [r.buyer_id, r.seller_id]),
    rows.flatMap((r) => [r.buyer_startup_id, r.seller_startup_id])
  );
  return rows.map((row) => mapOrder(row, dir));
}

type EventRow = {
  id: string;
  kind: MarketEvent["kind"];
  actor_id: string | null;
  body: string | null;
  links: string[];
  files: MarketFile[];
  created_at: string;
};

export async function listOrderEvents(supabase: SupabaseClient, orderId: string): Promise<MarketEvent[]> {
  const { data } = await supabase
    .from("market_order_events")
    .select("id, kind, actor_id, body, links, files, created_at")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true });
  const rows = (data ?? []) as EventRow[];
  const dir = await loadParties(supabase, rows.map((r) => r.actor_id), []);
  return rows.map((row) => {
    const person = row.actor_id ? dir.people.get(row.actor_id) : undefined;
    return {
      id: row.id,
      kind: row.kind,
      actorId: row.actor_id,
      actorName: person?.name ?? null,
      actorAvatarUrl: person?.avatar_url ?? null,
      body: row.body,
      links: row.links ?? [],
      files: Array.isArray(row.files) ? row.files : [],
      createdAt: row.created_at,
    };
  });
}

export async function getOpenDispute(supabase: SupabaseClient, orderId: string) {
  const { data } = await supabase
    .from("market_disputes")
    .select("id, opened_by, reason, status, resolution, resolution_note, opened_at, resolved_at")
    .eq("order_id", orderId)
    .order("opened_at", { ascending: false });
  return (data ?? []) as {
    id: string;
    opened_by: string | null;
    reason: string;
    status: "open" | "resolved";
    resolution: "scope" | "release" | "refund" | null;
    resolution_note: string | null;
    opened_at: string;
    resolved_at: string | null;
  }[];
}

/**
 * Opinie z jednego zamówienia, które oglądający może zobaczyć: napisaną przez
 * jego stronę zawsze, drugą dopiero po odsłonięciu.
 */
export async function listOrderReviews(supabase: SupabaseClient, orderId: string): Promise<MarketReview[]> {
  const { data } = await supabase.from("market_review_feed").select(REVIEW_COLUMNS).eq("order_id", orderId);
  return mapReviews(supabase, (data ?? []) as ReviewRow[]);
}

// ---- Konto wypłat ------------------------------------------------------------

export type PayoutState = {
  ready: boolean;
  provider: "mock" | "stripe" | null;
  accountRef: string | null;
};

export async function getPayoutState(supabase: SupabaseClient, userId: string): Promise<PayoutState> {
  const { data } = await supabase
    .from("market_payout_accounts")
    .select("provider, account_ref, ready")
    .eq("profile_id", userId)
    .maybeSingle();
  const row = data as { provider: "mock" | "stripe"; account_ref: string | null; ready: boolean } | null;
  // Konto liczy się tylko w trybie, w którym powstało — tak samo liczy baza
  // (`market_payee_ready`). Testowe konto z 'mock' po przejściu na 'stripe'
  // nie może wyglądać na gotowe, bo oferta i tak by przez nie nie przeszła.
  const { mode } = await getMarketStatus(supabase);
  const matches = row ? (mode === "stripe" ? row.provider === "stripe" : row.provider === "mock") : false;
  return {
    ready: matches && (row?.ready ?? false),
    provider: row?.provider ?? null,
    accountRef: row?.account_ref ?? null,
  };
}

export async function getTeamPayouts(supabase: SupabaseClient, startupIds: string[]) {
  if (startupIds.length === 0) return new Map<string, string>();
  const { data } = await supabase
    .from("market_team_payouts")
    .select("startup_id, profile_id")
    .in("startup_id", startupIds);
  return new Map(
    ((data ?? []) as { startup_id: string; profile_id: string }[]).map((row) => [row.startup_id, row.profile_id])
  );
}

// ---- Licznik „czeka na Twój ruch” ---------------------------------------------

/**
 * Ile rzeczy w marketplace czeka na ruch tej osoby: oferty do decyzji,
 * zapytania do odpowiedzi, oddania do oceny, praca do wykonania, propozycje
 * anulowania. Zespół liczy się tylko tam, gdzie osoba może działać.
 */
export async function countMarketWaiting(
  supabase: SupabaseClient,
  userId: string,
  manageableTeamIds: string[]
): Promise<number> {
  const buyerFilter = [`buyer_id.eq.${userId}`, ...manageableTeamIds.map((id) => `buyer_startup_id.eq.${id}`)].join(",");
  const sellerFilter = [`seller_id.eq.${userId}`, ...manageableTeamIds.map((id) => `seller_startup_id.eq.${id}`)].join(",");
  const listingFilter = [`author_id.eq.${userId}`, ...manageableTeamIds.map((id) => `startup_id.eq.${id}`)].join(",");

  const [offers, myServices, buyerOrders, sellerOrders] = await Promise.all([
    supabase.from("market_offers").select("id, buyer_id, buyer_startup_id").or(buyerFilter).eq("status", "pending"),
    supabase.from("market_listings").select("id").or(listingFilter).eq("kind", "service"),
    supabase.from("market_orders").select("id, status, buyer_id, buyer_startup_id, cancel_requested_by").or(buyerFilter).in("status", ["delivered", "in_progress"]),
    supabase.from("market_orders").select("id, status, seller_id, seller_startup_id, cancel_requested_by").or(sellerFilter).in("status", ["in_progress", "delivered"]),
  ]);
  if (offers.error) return 0;

  const isMine = (profile: string | null, startup: string | null) =>
    startup ? manageableTeamIds.includes(startup) : profile === userId;

  let count = ((offers.data ?? []) as { buyer_id: string; buyer_startup_id: string | null }[]).filter((o) =>
    isMine(o.buyer_id, o.buyer_startup_id)
  ).length;

  const serviceIds = ((myServices.data ?? []) as { id: string }[]).map((row) => row.id);
  if (serviceIds.length > 0) {
    const { count: inquiries } = await supabase
      .from("market_inquiries")
      .select("id", { count: "exact", head: true })
      .in("listing_id", serviceIds)
      .eq("status", "pending");
    count += inquiries ?? 0;
  }

  type OrderLite = {
    id: string;
    status: string;
    cancel_requested_by: string | null;
    buyer_id?: string | null;
    buyer_startup_id?: string | null;
    seller_id?: string | null;
    seller_startup_id?: string | null;
  };
  const seen = new Set<string>();
  for (const order of (buyerOrders.data ?? []) as OrderLite[]) {
    if (!isMine(order.buyer_id ?? null, order.buyer_startup_id ?? null)) continue;
    const waiting =
      order.status === "delivered" ||
      (order.cancel_requested_by !== null && order.cancel_requested_by !== userId);
    if (waiting && !seen.has(order.id)) {
      seen.add(order.id);
      count += 1;
    }
  }
  for (const order of (sellerOrders.data ?? []) as OrderLite[]) {
    if (!isMine(order.seller_id ?? null, order.seller_startup_id ?? null)) continue;
    const waiting =
      order.status === "in_progress" ||
      (order.cancel_requested_by !== null && order.cancel_requested_by !== userId);
    if (waiting && !seen.has(order.id)) {
      seen.add(order.id);
      count += 1;
    }
  }
  return count;
}

export async function isPlatformModerator(supabase: SupabaseClient): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_platform_moderator");
  if (error) return false;
  return data === true;
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

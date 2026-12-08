import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isMarketCategory,
  type ListingStatus,
  type MarketCategory,
  type MarketOffer,
  type MarketReview,
  type RatingSummary,
  type OfferStatus,
  type PublicListing,
} from "@/types/market";

/**
 * Odczyt marketplace'u (migracja 055).
 *
 * Lista idzie WYŁĄCZNIE przez widok `public_market_listings` — tam jest
 * filtr „otwarte i niewygasłe", nazwa startupu z `public_startups` i liczba
 * ofert bez ich autorów. Tabelę `market_listings` czytamy tylko tam, gdzie
 * pyta zespół o własne zlecenie (RLS wpuszcza wtedy każdy status).
 */

type ListingRow = {
  id: string;
  startup_id: string;
  startup_name: string | null;
  startup_logo_url: string | null;
  stage_label: string | null;
  title: string;
  description: string;
  category: string;
  budget_min: number | null;
  budget_max: number | null;
  budget_negotiable: boolean;
  due_in_days: number | null;
  expires_at: string;
  created_at: string;
  offers_count: number | string | null;
  skills: { id: string; label: string }[] | null;
  is_unpaid?: boolean | null;
  revisions_allowed?: number | null;
};

const LISTING_COLUMNS =
  "id, startup_id, startup_name, startup_logo_url, stage_label, title, description, " +
  "category, budget_min, budget_max, budget_negotiable, due_in_days, expires_at, " +
  "created_at, offers_count, skills";
/** Kolumny z 068 — bez migracji zapytanie wraca do LISTING_COLUMNS. */
const LISTING_COLUMNS_068 = LISTING_COLUMNS + ", is_unpaid, revisions_allowed";

function toListing(row: ListingRow): PublicListing {
  return {
    id: row.id,
    startupId: row.startup_id,
    startupName: row.startup_name,
    startupLogoUrl: row.startup_logo_url,
    stageLabel: row.stage_label,
    title: row.title,
    description: row.description,
    category: (isMarketCategory(row.category) ? row.category : "web_apps") as MarketCategory,
    budgetMin: row.budget_min,
    budgetMax: row.budget_max,
    budgetNegotiable: row.budget_negotiable,
    isUnpaid: Boolean(row.is_unpaid),
    revisionsAllowed: row.revisions_allowed ?? 2,
    dueInDays: row.due_in_days,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    offersCount: Number(row.offers_count ?? 0),
    skills: row.skills ?? [],
  };
}

export type MarketLoadResult<T> = { data: T; error: string | null };

/** Otwarte zlecenia, najnowsze pierwsze. Liczniki kategorii z tego samego zapytania. */
export async function loadOpenListings(
  supabase: SupabaseClient
): Promise<MarketLoadResult<PublicListing[]>> {
  const query = (columns: string) =>
    supabase
      .from("public_market_listings")
      .select(columns)
      .order("created_at", { ascending: false })
      .limit(200);
  const first = await query(LISTING_COLUMNS_068);
  const { data, error } = first.error ? await query(LISTING_COLUMNS) : first;

  if (error) return { data: [], error: error.message };
  return { data: ((data ?? []) as unknown as ListingRow[]).map(toListing), error: null };
}

/** Jedno otwarte zlecenie z widoku publicznego. */
export async function loadPublicListing(
  supabase: SupabaseClient,
  id: string
): Promise<PublicListing | null> {
  const query = (columns: string) =>
    supabase.from("public_market_listings").select(columns).eq("id", id).maybeSingle();
  const first = await query(LISTING_COLUMNS_068);
  const { data } = first.error ? await query(LISTING_COLUMNS) : first;
  return data ? toListing(data as unknown as ListingRow) : null;
}

export type TeamListing = {
  id: string;
  startupId: string;
  title: string;
  description: string;
  category: MarketCategory;
  budgetMin: number | null;
  budgetMax: number | null;
  budgetNegotiable: boolean;
  dueInDays: number | null;
  expiresAt: string;
  status: ListingStatus;
  createdAt: string;
  /** Realizacja (064) — null, dopóki migracji nie ma albo etap nie nastąpił. */
  deliveredAt: string | null;
  deliveryNote: string | null;
  revisionNote: string | null;
  completedAt: string | null;
  /** 068 — domyślne wartości, gdy migracji jeszcze nie ma. */
  isUnpaid: boolean;
  revisionsAllowed: number;
  revisionsUsed: number;
};

/**
 * Zlecenie z tabeli — RLS oddaje je w każdym statusie tylko zespołowi.
 * Dla obcego zamknięte zlecenie po prostu nie istnieje (null).
 */
export async function loadTeamListing(
  supabase: SupabaseClient,
  id: string
): Promise<TeamListing | null> {
  const base =
    "id, startup_id, title, description, category, budget_min, budget_max, " +
    "budget_negotiable, due_in_days, expires_at, status, created_at";
  const first = await supabase
    .from("market_listings")
    .select(`${base}, delivered_at, delivery_note, revision_note, completed_at, is_unpaid, revisions_allowed, revisions_used`)
    .eq("id", id)
    .maybeSingle();
  const second = first.error
    ? await supabase
        .from("market_listings")
        .select(`${base}, delivered_at, delivery_note, revision_note, completed_at`)
        .eq("id", id)
        .maybeSingle()
    : first;
  // Bez migracji 064 tych kolumn nie ma — zlecenie i tak ma się otworzyć.
  const { data } = second.error
    ? await supabase.from("market_listings").select(base).eq("id", id).maybeSingle()
    : second;
  if (!data) return null;
  const row = data as unknown as Record<string, unknown>;
  return {
    id: String(row.id),
    startupId: String(row.startup_id),
    title: String(row.title),
    description: String(row.description),
    category: (isMarketCategory(row.category) ? row.category : "web_apps") as MarketCategory,
    budgetMin: (row.budget_min as number | null) ?? null,
    budgetMax: (row.budget_max as number | null) ?? null,
    budgetNegotiable: Boolean(row.budget_negotiable),
    dueInDays: (row.due_in_days as number | null) ?? null,
    expiresAt: String(row.expires_at),
    status: row.status as TeamListing["status"],
    createdAt: String(row.created_at),
    deliveredAt: (row.delivered_at as string | null | undefined) ?? null,
    deliveryNote: (row.delivery_note as string | null | undefined) ?? null,
    revisionNote: (row.revision_note as string | null | undefined) ?? null,
    completedAt: (row.completed_at as string | null | undefined) ?? null,
    isUnpaid: Boolean(row.is_unpaid),
    revisionsAllowed: (row.revisions_allowed as number | null | undefined) ?? 2,
    revisionsUsed: (row.revisions_used as number | null | undefined) ?? 0,
  };
}

type OfferRow = {
  id: string;
  profile_id: string;
  message: string;
  price: number | null;
  eta_days: number | null;
  status: OfferStatus;
  created_at: string;
};

/**
 * Oferty do zlecenia. RLS oddaje autorowi jego własną, a Founderowi i Adminowi
 * startupu wszystkie. Nazwy autorów bierzemy z `public_profiles` (nazwa
 * publiczna) — ofertę złożył ktoś spoza zespołu, więc `profiles` go nie wpuści.
 */
export async function loadOffers(
  supabase: SupabaseClient,
  listingId: string
): Promise<MarketOffer[]> {
  const { data } = await supabase
    .from("market_offers")
    .select("id, profile_id, message, price, eta_days, status, created_at")
    .eq("listing_id", listingId)
    .order("created_at", { ascending: true });

  const rows = (data ?? []) as unknown as OfferRow[];
  if (rows.length === 0) return [];

  const ids = [...new Set(rows.map((row) => row.profile_id))];
  const { data: people } = await supabase
    .from("public_profiles")
    .select("id, full_name, avatar_url")
    .in("id", ids);

  const byId = new Map(
    ((people ?? []) as unknown as { id: string; full_name: string | null; avatar_url: string | null }[]).map(
      (person) => [person.id, person]
    )
  );

  return rows.map((row) => ({
    id: row.id,
    profileId: row.profile_id,
    message: row.message,
    price: row.price,
    etaDays: row.eta_days,
    status: row.status,
    createdAt: row.created_at,
    authorName: byId.get(row.profile_id)?.full_name ?? null,
    authorAvatarUrl: byId.get(row.profile_id)?.avatar_url ?? null,
  }));
}

/** Czy błąd oznacza brak migracji 055 (tabela albo widok nie istnieje). */
export function isMarketMissing(message: string | null | undefined) {
  if (!message) return false;
  return (
    (message.includes("market") || message.includes("relation")) &&
    (message.includes("does not exist") || message.includes("schema cache"))
  );
}

type ReviewRow = {
  id: string;
  direction: "team" | "contractor";
  rating: number;
  body: string;
  created_at: string;
  listing_title: string;
  author_name: string | null;
  subject_profile_id: string | null;
};

function toReview(row: ReviewRow): MarketReview {
  return {
    id: row.id,
    direction: row.direction,
    rating: row.rating,
    body: row.body,
    createdAt: row.created_at,
    listingTitle: row.listing_title,
    authorName: row.author_name,
  };
}

/** Odsłonięte opinie zlecenia (obie strony albo 14 dni — filtr w widoku 064). */
export async function loadListingReviews(
  supabase: SupabaseClient,
  listingId: string
): Promise<MarketReview[]> {
  const { data, error } = await supabase
    .from("public_market_reviews")
    .select("id, direction, rating, body, created_at, listing_title, author_name, subject_profile_id")
    .eq("listing_id", listingId)
    .order("direction", { ascending: false });
  if (error) return [];
  return ((data ?? []) as unknown as ReviewRow[]).map(toReview);
}

/** Moja opinia do zlecenia — autor widzi ją od razu, zanim się odsłoni. */
export async function loadMyReview(
  supabase: SupabaseClient,
  listingId: string,
  userId: string
): Promise<{ rating: number; body: string } | null> {
  const { data, error } = await supabase
    .from("market_reviews")
    .select("rating, body")
    .eq("listing_id", listingId)
    .eq("author_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as { rating: number; body: string };
}

/**
 * Oceny specjalistów od zespołów, z którymi pracowali — przy ofertach,
 * jak na Useme/Fiverr. Tylko odsłonięte opinie, średnia z bazy.
 */
export async function loadSpecialistRatings(
  supabase: SupabaseClient,
  profileIds: string[]
): Promise<Map<string, RatingSummary>> {
  const result = new Map<string, RatingSummary>();
  if (profileIds.length === 0) return result;
  const { data, error } = await supabase
    .from("public_market_reviews")
    .select("subject_profile_id, rating")
    .eq("direction", "team")
    .in("subject_profile_id", profileIds);
  if (error) return result;
  const sums = new Map<string, { total: number; count: number }>();
  for (const row of (data ?? []) as { subject_profile_id: string; rating: number }[]) {
    const entry = sums.get(row.subject_profile_id) ?? { total: 0, count: 0 };
    entry.total += row.rating;
    entry.count += 1;
    sums.set(row.subject_profile_id, entry);
  }
  for (const [id, { total, count }] of sums) result.set(id, { average: total / count, count });
  return result;
}

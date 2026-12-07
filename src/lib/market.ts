import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isMarketCategory,
  type MarketCategory,
  type MarketOffer,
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
};

const LISTING_COLUMNS =
  "id, startup_id, startup_name, startup_logo_url, stage_label, title, description, " +
  "category, budget_min, budget_max, budget_negotiable, due_in_days, expires_at, " +
  "created_at, offers_count, skills";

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
  const { data, error } = await supabase
    .from("public_market_listings")
    .select(LISTING_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return { data: [], error: error.message };
  return { data: ((data ?? []) as unknown as ListingRow[]).map(toListing), error: null };
}

/** Jedno otwarte zlecenie z widoku publicznego. */
export async function loadPublicListing(
  supabase: SupabaseClient,
  id: string
): Promise<PublicListing | null> {
  const { data } = await supabase
    .from("public_market_listings")
    .select(LISTING_COLUMNS)
    .eq("id", id)
    .maybeSingle();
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
  status: "open" | "in_progress" | "closed";
  createdAt: string;
};

/**
 * Zlecenie z tabeli — RLS oddaje je w każdym statusie tylko zespołowi.
 * Dla obcego zamknięte zlecenie po prostu nie istnieje (null).
 */
export async function loadTeamListing(
  supabase: SupabaseClient,
  id: string
): Promise<TeamListing | null> {
  const { data } = await supabase
    .from("market_listings")
    .select(
      "id, startup_id, title, description, category, budget_min, budget_max, " +
        "budget_negotiable, due_in_days, expires_at, status, created_at"
    )
    .eq("id", id)
    .maybeSingle();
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

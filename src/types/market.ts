import type { MessageKey } from "@/i18n/messages";
import type { Translate } from "@/i18n/translator";

/**
 * Marketplace (migracja 055): zlecenia od startupów i oferty specjalistów.
 *
 * Stałe i typy leżą tutaj, a nie w `actions.ts` — pliki `"use server"`
 * eksportują wyłącznie funkcje async.
 */

/** Kategorie zlecenia — ta sama lista co `market_listing_category_valid`. */
export const MARKET_CATEGORIES = [
  "web_apps",
  "dev_it",
  "design",
  "marketing",
  "multimedia",
  "legal_finance",
  "pitch_fundraising",
  "research",
  "students",
] as const;

export type MarketCategory = (typeof MARKET_CATEGORIES)[number];

export function isMarketCategory(value: unknown): value is MarketCategory {
  return (MARKET_CATEGORIES as readonly string[]).includes(String(value));
}

export type ListingStatus = "open" | "in_progress" | "delivered" | "completed" | "closed";
export type OfferStatus = "pending" | "accepted" | "declined" | "withdrawn";

/** Limity pól — te same co ograniczenia w bazie. */
export const MARKET_LIMITS = {
  titleMin: 5,
  titleMax: 120,
  descriptionMin: 20,
  descriptionMax: 4000,
  offerMax: 2000,
  daysMax: 365,
  skillsMax: 8,
  /** Oddanie pracy i prośba o poprawki (064). */
  noteMax: 2000,
  /** Oferta krótsza niż 40 znaków to zwykle spam wysyłany wszędzie (068). */
  offerMin: 40,
  reportMax: 1000,
  /** Po tylu dniach ciszy zespołu oddana praca akceptuje się sama (068). */
  autoAcceptDays: 7,
  reviewMax: 1000,
} as const;

/** Opinia po zakończonym zleceniu (064). `team` = zespół o specjaliście. */
export type MarketReview = {
  id: string;
  direction: "team" | "contractor";
  rating: number;
  body: string;
  createdAt: string;
  listingTitle: string;
  authorName: string | null;
};

/** Średnia z odsłoniętych opinii — liczona z bazy, nic nie zaokrąglamy w górę. */
export type RatingSummary = { average: number; count: number };

/** Wiersz z widoku `public_market_listings` — to, co widzi każdy. */
export type PublicListing = {
  id: string;
  startupId: string;
  /** null, gdy profil startupu jest ukryty (`is_discoverable = false`). */
  startupName: string | null;
  startupLogoUrl: string | null;
  /** Tylko za zgodą Foundera (`show_stage_publicly`). */
  stageLabel: string | null;
  title: string;
  description: string;
  category: MarketCategory;
  budgetMin: number | null;
  budgetMax: number | null;
  budgetNegotiable: boolean;
  /** „Bez wynagrodzenia” (068) — widoczne już na liście. */
  isUnpaid: boolean;
  /** Ile poprawek obejmuje zlecenie (068, domyślnie 2). */
  revisionsAllowed: number;
  dueInDays: number | null;
  expiresAt: string;
  createdAt: string;
  offersCount: number;
  skills: { id: string; label: string }[];
};

export type MarketOffer = {
  id: string;
  profileId: string;
  message: string;
  price: number | null;
  etaDays: number | null;
  status: OfferStatus;
  createdAt: string;
  /** Nazwa publiczna autora — tylko w widoku zespołu, który dostał ofertę. */
  authorName: string | null;
  authorAvatarUrl: string | null;
};

/** Ile dni zostało do wygaśnięcia — zaokrąglone w górę, nigdy poniżej 0. */
export function daysLeft(expiresAt: string, now = Date.now()) {
  const ms = new Date(expiresAt).getTime() - now;
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

/** Wyjątki z `market_offer_guard()` i `respond_market_offer()` po ludzku. */
export function translateMarketError(
  t: Translate<MessageKey<"market">>,
  message: string | null | undefined
) {
  if (!message) return null;
  if (message.includes("market_offer_unique")) return t("errors.offerExists");
  if (message.includes("own_listing")) return t("errors.ownListing");
  if (message.includes("listing_not_open")) return t("errors.listingClosed");
  if (message.includes("listing_not_found")) return t("errors.listingMissing");
  if (message.includes("offer_not_pending")) return t("errors.offerHandled");
  if (message.includes("offer_not_found")) return t("errors.offerMissing");
  if (message.includes("not_allowed")) return t("errors.notAllowed");
  if (message.includes("not_contractor")) return t("errors.notContractor");
  if (message.includes("offer_too_short")) return t("errors.offerTooShort");
  if (message.includes("offer_limit")) return t("errors.offerLimit");
  if (message.includes("market_banned")) return t("errors.banned");
  if (message.includes("revisions_exhausted")) return t("errors.revisionsExhausted");
  if (message.includes("report_limit") || message.includes("content_reports_once")) return t("errors.reportLimit");
  if (message.includes("invalid_state")) return t("errors.workState");
  if (message.includes("note_length")) return t("errors.noteLength");
  if (message.includes("rating_invalid")) return t("errors.ratingInvalid");
  if (message.includes("already_reviewed")) return t("errors.alreadyReviewed");
  if (
    message.includes("deliver_market_work") ||
    message.includes("respond_market_delivery") ||
    message.includes("leave_market_review") ||
    message.includes("market_reviews")
  ) {
    return t("errors.migration064");
  }
  if (
    message.includes("market_listings") ||
    message.includes("market_offers") ||
    message.includes("public_market_listings") ||
    message.includes("respond_market_offer")
  ) {
    return t("errors.migration055");
  }
  return null;
}

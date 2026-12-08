import { LOCALE_TAGS, type Locale } from "@/i18n/config";
import type { MarketListing, MarketSettings } from "@/types/market";

/**
 * Formatowanie kwot marketplace — działa na serwerze i w przeglądarce.
 * Kwoty w bazie są w groszach; na ekranie pełne złote, grosze tylko wtedy,
 * gdy są różne od zera.
 */
export function formatMoney(locale: Locale, grosze: number): string {
  const whole = grosze % 100 === 0;
  return new Intl.NumberFormat(LOCALE_TAGS[locale], {
    style: "currency",
    currency: "PLN",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(grosze / 100);
}

/** Kwota bez symbolu waluty — do widełek „1 000–1 500 zł”. */
export function formatAmount(locale: Locale, grosze: number): string {
  const whole = grosze % 100 === 0;
  return new Intl.NumberFormat(LOCALE_TAGS[locale], {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(grosze / 100);
}

/**
 * Szacunek tego, co trafi do wykonawcy: kwota minus prowizja Vairo minus
 * szacowana opłata Stripe. W trybie 'mock' opłaty Stripe nie ma.
 * Prawdziwą opłatę zapisuje webhook po płatności.
 */
export function estimatePayout(amount: number, settings: MarketSettings) {
  const commission = Math.round((amount * settings.commissionBps) / 10000);
  const fee =
    settings.mode === "stripe"
      ? Math.round((amount * settings.feeEstimateBps) / 10000) + settings.feeEstimateFixed
      : 0;
  return { commission, fee, payout: Math.max(amount - commission - fee, 0) };
}

/** Dni do wygaśnięcia ogłoszenia (zaokrąglone w górę), albo null. */
export function daysLeft(iso: string | null): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(ms)) return null;
  return Math.max(Math.ceil(ms / 86400000), 0);
}

export type BudgetLabel =
  | { kind: "negotiable" }
  | { kind: "unpaid" }
  | { kind: "fixed"; value: string }
  | { kind: "range"; value: string }
  | { kind: "from"; value: string };

export function budgetOf(locale: Locale, listing: Pick<MarketListing, "kind" | "budgetKind" | "budgetMin" | "budgetMax" | "priceFrom">): BudgetLabel {
  if (listing.kind === "service") {
    return { kind: "from", value: formatMoney(locale, listing.priceFrom ?? 0) };
  }
  if (listing.budgetKind === "unpaid") return { kind: "unpaid" };
  if (listing.budgetKind === "fixed" && listing.budgetMin) {
    return { kind: "fixed", value: formatMoney(locale, listing.budgetMin) };
  }
  if (listing.budgetKind === "range" && listing.budgetMin && listing.budgetMax) {
    return {
      kind: "range",
      value: `${formatAmount(locale, listing.budgetMin)}–${formatMoney(locale, listing.budgetMax)}`,
    };
  }
  return { kind: "negotiable" };
}

/**
 * „Teraz” liczone RAZ na serwerze i podawane komponentom jako prop.
 * Klient nie liczy czasu w renderze — inaczej przycisk zależny od terminu
 * mógłby wyglądać inaczej po hydratacji niż w HTML z serwera.
 */
export function serverNow(): number {
  return Date.now();
}

import { LOCALE_TAGS, type Locale } from "@/i18n/config";
import type { MarketListing, MarketOrder } from "@/types/market";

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
 * Kwoty w ogłoszeniach i ofertach to kwoty dla wykonawcy (075, ADR 0002).
 * Zamawiający płaci kwotę z oferty + prowizję Vairo. Ten sam wzór liczy baza
 * (`market_order_buyer_fee()`), więc ekran przed płatnością i zamówienie
 * pokazują te same liczby.
 */
export function buyerTotal(amount: number, commissionBps: number) {
  const fee = Math.round((amount * commissionBps) / 10000);
  return { fee, total: amount + fee };
}

/** Stawka prowizji do tekstu: 500 → „5”, 250 → „2,5” (bez znaku %). */
export function commissionPercent(locale: Locale, commissionBps: number): string {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], { maximumFractionDigits: 2 }).format(commissionBps / 100);
}

/**
 * Pieniądze jednego zamówienia. Od 075: zamawiający zapłacił amount + buyerFee,
 * wykonawca dostaje amount. Zamówienie sprzed 075 (buyerFee null): zamawiający
 * zapłacił amount, a wypłata była pomniejszona o prowizję i opłatę.
 */
export function orderMoney(order: Pick<MarketOrder, "amount" | "buyerFee" | "commissionBps" | "feeAmount" | "payoutAmount">) {
  if (order.buyerFee !== null) {
    return {
      paid: order.amount + order.buyerFee,
      buyerFee: order.buyerFee,
      deducted: 0,
      fee: 0,
      payout: order.payoutAmount ?? order.amount,
    };
  }
  const deducted = Math.round((order.amount * order.commissionBps) / 10000);
  return {
    paid: order.amount,
    buyerFee: 0,
    deducted,
    fee: order.feeAmount,
    payout: order.payoutAmount ?? Math.max(order.amount - deducted - order.feeAmount, 0),
  };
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

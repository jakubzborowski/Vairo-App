"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { getSiteUrl } from "@/lib/supabase/config";
import { translateDbError } from "@/lib/db-errors";
import { track, type ProductEvent } from "@/lib/analytics-server";
import { getLocale, getT } from "@/i18n/server";
import { getMarketStatus, getPayoutState, isUuid } from "@/lib/market/data";
import { sendDueEmails, settleDueMoney } from "@/lib/market/money";
import {
  createAccountLink,
  createCheckoutSession,
  createExpressAccount,
  createLoginLink,
  retrieveAccount,
} from "@/lib/market/stripe";
import type { MarketFile } from "@/types/market";
import { MARKET_LIMITS } from "@/types/market";

/**
 * Akcje marketplace. Każda przechodzi przez funkcję `market_*` w bazie —
 * to ona sprawdza uprawnienia i stan (migracja 070). Ukryty przycisk to
 * tylko uprzejmość; prawdziwą bramką jest baza.
 */

export type MarketResult<T = object> = ({ error: string } & Partial<T>) | ({ error: null } & T);

const MARKET_CODES = [
  "market_disabled",
  "market_not_allowed",
  "market_profile_required",
  "market_payout_required",
  "market_payout_member",
  "market_amount_out_of_range",
  "market_listing_closed",
  "market_listing_hidden",
  "market_listing_taken",
  "market_listing_has_orders",
  "market_self_trade",
  "market_offer_pending",
  "market_offer_in_checkout",
  "market_inquiry_pending",
  "market_invalid_state",
  "market_invalid",
  "market_reason_required",
  "market_seller_payout_missing",
  "market_not_mock",
  "market_dispute_not_yet",
  "market_cancel_not_yet",
  "market_delivery_body",
  "market_revision_body",
  "market_review_closed",
  "market_review_exists",
  "market_resolution_note",
  "market_not_found",
  "market_banned",
  "market_offer_too_short",
  "market_offer_limit",
  "market_revisions_exhausted",
  "market_dispute_unpaid",
  "market_unpaid_locked",
  "market_extension_used",
  "market_own_case",
] as const;

type MarketCode = (typeof MARKET_CODES)[number];

async function marketError(message: string | null | undefined): Promise<string> {
  const t = await getT("market");
  if (message) {
    // Najdłuższe dopasowanie wygrywa: `market_payout_required` przed `market_payout_member`.
    const code = [...MARKET_CODES]
      .sort((a, b) => b.length - a.length)
      .find((candidate) => message.includes(candidate)) as MarketCode | undefined;
    if (code) return t(`errors.${code}`);
    if (message.includes("market_") || message.includes("does not exist")) {
      console.error("[market]", message);
      return t("errors.generic");
    }
  }
  return (await translateDbError(message)) ?? t("errors.generic");
}

async function rpc<T = unknown>(fn: string, args: Record<string, unknown>) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { data: null, error: await marketError(error.message) } as const;
  return { data: data as T, error: null } as const;
}

/**
 * Zdarzenie w PostHogu po udanej akcji (docs/analytics.md). Same kategorie
 * i liczby — nigdy tytuł, opis, kwota ani id drugiej strony.
 */
async function trackMarket(event: ProductEvent, properties?: Record<string, string | number | boolean | null>) {
  const user = await getCurrentUser();
  track(user?.id, event, properties);
}

function refresh() {
  revalidatePath("/app/market", "layout");
  revalidatePath("/app", "layout");
}

/**
 * Pieniądze poza bazą (transfer, zwrot) i maile — od razu po zdarzeniu,
 * a cron dobiera to, co się nie udało. Błąd tutaj nie cofa akcji człowieka:
 * zdarzenie jest już zapisane w bazie.
 */
async function settle() {
  const service = createServiceClient();
  if (!service) return;
  try {
    await settleDueMoney(service);
    await sendDueEmails(service);
  } catch (error) {
    console.error("[market] settle", error);
  }
}

// ---- Ogłoszenia ------------------------------------------------------------

export type ListingPayload = {
  kind: "job" | "service";
  startup_id: string | null;
  title: string;
  description: string;
  category: string;
  skills: string[];
  budget_kind?: "fixed" | "range" | "negotiable" | "unpaid";
  budget_min?: number | null;
  budget_max?: number | null;
  price_from?: number | null;
  due_date?: string | null;
  delivery_days?: number | null;
  first_gig?: boolean;
  valid_days?: number;
  revisions_included?: number;
  portfolio_links?: string[];
  portfolio_images?: string[];
};

export async function saveListing(id: string | null, payload: ListingPayload): Promise<MarketResult<{ id: string }>> {
  if (id && !isUuid(id)) return { error: await marketError("market_not_found") };
  const { data, error } = await rpc<string>("market_save_listing", { p_id: id, p: payload });
  if (error) return { error };
  if (!id) {
    await trackMarket("listing_created", {
      kind: payload.kind,
      category: payload.category,
      asTeam: Boolean(payload.startup_id),
      unpaid: payload.budget_kind === "unpaid",
      negotiable: payload.budget_kind === "negotiable",
    });
  }
  refresh();
  return { error: null, id: data as string };
}

export async function listingAction(id: string, action: "pause" | "resume" | "close" | "renew"): Promise<MarketResult> {
  const { error } = await rpc("market_listing_action", { p_id: id, p_action: action });
  if (error) return { error };
  refresh();
  return { error: null };
}

export async function deleteListing(id: string): Promise<MarketResult> {
  const { error } = await rpc("market_delete_listing", { p_id: id });
  if (error) return { error };
  refresh();
  return { error: null };
}

export async function reportListing(id: string, reason: string): Promise<MarketResult> {
  const { error } = await rpc("market_report_listing", { p_listing: id, p_reason: reason });
  if (error) return { error };
  await trackMarket("report_sent", { target: "listing" });
  return { error: null };
}

/** Zgłoszenie oferty — może je złożyć wyłącznie strona, do której trafiła. */
export async function reportOffer(id: string, reason: string): Promise<MarketResult> {
  if (!isUuid(id)) return { error: await marketError("market_not_found") };
  const { error } = await rpc("market_report_offer", { p_offer: id, p_reason: reason });
  if (error) return { error };
  await trackMarket("report_sent", { target: "offer" });
  return { error: null };
}

// ---- Konto wypłat ----------------------------------------------------------

/**
 * Tryb 'mock': konto wypłat jednym kliknięciem. Tryb 'stripe': konto
 * Express i link do weryfikacji w Stripe (dane karty i dokumentu widzi
 * wyłącznie Stripe).
 */
export async function connectPayout(): Promise<MarketResult<{ url: string | null }>> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { error: (await getT("errors"))("sessionExpired") };
  const status = await getMarketStatus(supabase);

  if (status.mode === "mock") {
    const { error } = await rpc("market_mock_connect", {});
    if (error) return { error };
    refresh();
    return { error: null, url: null };
  }
  if (status.mode !== "stripe") return { error: await marketError("market_disabled") };

  const service = createServiceClient();
  if (!service) return { error: await marketError("market_disabled") };

  const state = await getPayoutState(supabase, user.id);
  let account = state.provider === "stripe" ? state.accountRef : null;
  if (!account) {
    const created = await createExpressAccount({ email: user.email ?? null, profileId: user.id });
    if (!created.ok) {
      console.error("[market] stripe account", created.error);
      return { error: (await getT("market"))("errors.stripe") };
    }
    account = created.data.id;
    await service.rpc("market_sys_set_payout_account", {
      p_profile: user.id,
      p_ref: account,
      p_ready: false,
    });
  }

  const site = getSiteUrl();
  const link = await createAccountLink({
    account,
    refreshUrl: `${site}/app/market/payouts?stripe=refresh`,
    returnUrl: `${site}/app/market/payouts?stripe=return`,
  });
  if (!link.ok) {
    console.error("[market] stripe link", link.error);
    return { error: (await getT("market"))("errors.stripe") };
  }
  return { error: null, url: link.data.url };
}

/** Po powrocie ze Stripe: odczyt stanu konta (webhook też to robi). */
export async function refreshPayout(): Promise<MarketResult<{ ready: boolean }>> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { error: (await getT("errors"))("sessionExpired") };
  const state = await getPayoutState(supabase, user.id);
  if (state.provider !== "stripe" || !state.accountRef) return { error: null, ready: state.ready };
  const service = createServiceClient();
  const account = await retrieveAccount(state.accountRef);
  if (!account.ok || !service) {
    if (!account.ok) console.error("[market] stripe account read", account.error);
    return { error: null, ready: state.ready };
  }
  const ready = account.data.ready;
  await service.rpc("market_sys_set_payout_account", {
    p_profile: user.id,
    p_ref: state.accountRef,
    p_ready: ready,
  });
  refresh();
  return { error: null, ready };
}

export async function openStripeDashboard(): Promise<MarketResult<{ url: string }>> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { error: (await getT("errors"))("sessionExpired") };
  const state = await getPayoutState(supabase, user.id);
  if (state.provider !== "stripe" || !state.accountRef) return { error: await marketError("market_payout_required") };
  const link = await createLoginLink(state.accountRef);
  if (!link.ok) return { error: (await getT("market"))("errors.stripe") };
  return { error: null, url: link.data.url };
}

export async function setTeamPayout(startupId: string, profileId: string): Promise<MarketResult> {
  const { error } = await rpc("market_set_team_payout", { p_startup: startupId, p_profile: profileId });
  if (error) return { error };
  refresh();
  return { error: null };
}

// ---- Zapytania i oferty ----------------------------------------------------

export async function sendInquiry(listingId: string, startupId: string | null, message: string): Promise<MarketResult> {
  const { error } = await rpc("market_send_inquiry", {
    p_listing: listingId,
    p_startup: startupId,
    p_message: message,
  });
  if (error) return { error };
  await trackMarket("inquiry_sent", { asTeam: Boolean(startupId) });
  refresh();
  return { error: null };
}

export async function declineInquiry(id: string, reason: string): Promise<MarketResult> {
  const { error } = await rpc("market_decline_inquiry", { p_id: id, p_reason: reason });
  if (error) return { error };
  refresh();
  return { error: null };
}

export async function withdrawInquiry(id: string): Promise<MarketResult> {
  const { error } = await rpc("market_withdraw_inquiry", { p_id: id });
  if (error) return { error };
  refresh();
  return { error: null };
}

export async function sendOffer(input: {
  listingId: string;
  inquiryId: string | null;
  startupId: string | null;
  amount: number;
  days: number;
  message: string;
}): Promise<MarketResult> {
  const { error } = await rpc("market_send_offer", {
    p_listing: input.listingId,
    p_inquiry: input.inquiryId,
    p_startup: input.startupId,
    p_amount: input.amount,
    p_days: input.days,
    p_message: input.message,
  });
  if (error) return { error };
  await trackMarket("offer_sent", { afterInquiry: Boolean(input.inquiryId), asTeam: Boolean(input.startupId) });
  refresh();
  return { error: null };
}

export async function withdrawOffer(id: string): Promise<MarketResult> {
  const { error } = await rpc("market_withdraw_offer", { p_id: id });
  if (error) return { error };
  refresh();
  return { error: null };
}

export async function rejectOffer(id: string): Promise<MarketResult> {
  const { error } = await rpc("market_reject_offer", { p_id: id });
  if (error) return { error };
  refresh();
  return { error: null };
}

export async function openOfferConversation(offerId: string): Promise<MarketResult<{ conversationId: string }>> {
  const { data, error } = await rpc<string>("market_open_conversation", { p_offer: offerId });
  if (error) return { error };
  revalidatePath("/app/social/messages", "layout");
  return { error: null, conversationId: data as string };
}

// ---- Płatność --------------------------------------------------------------

export async function acceptOffer(offerId: string): Promise<MarketResult<{ orderId: string }>> {
  const { data, error } = await rpc<string>("market_accept_offer", { p_offer: offerId });
  if (error) return { error };
  await trackMarket("offer_accepted");
  refresh();
  return { error: null, orderId: data as string };
}

/**
 * Opłać zamówienie. 'mock': natychmiast, bez pieniędzy. 'stripe': adres
 * strony płatności Stripe — zamówienie startuje dopiero po webhooku.
 */
export async function payOrder(orderId: string): Promise<MarketResult<{ url: string | null }>> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { error: (await getT("errors"))("sessionExpired") };
  const status = await getMarketStatus(supabase);

  const { data: order } = await supabase
    .from("market_orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  const row = order as { id: string; title: string; amount: number; buyer_fee?: number | null; status: string; payment_provider: string } | null;
  if (!row || row.status !== "awaiting_payment") return { error: await marketError("market_invalid_state") };

  if (row.payment_provider === "mock") {
    const { error } = await rpc("market_mock_pay", { p_order: orderId });
    if (error) return { error };
    await trackMarket("order_paid", { provider: "mock" });
    await settle();
    refresh();
    return { error: null, url: null };
  }

  if (status.mode !== "stripe") return { error: await marketError("market_disabled") };
  const service = createServiceClient();
  if (!service) return { error: await marketError("market_disabled") };

  const site = getSiteUrl();
  const session = await createCheckoutSession({
    orderId,
    title: row.title,
    // Od 075 zamawiający płaci kwotę z oferty + prowizję Vairo (buyer_fee).
    amount: row.amount + (row.buyer_fee ?? 0),
    successUrl: `${site}/app/market/orders/${orderId}?checkout=success`,
    cancelUrl: `${site}/app/market/orders/${orderId}?checkout=cancel`,
    email: user.email ?? null,
    locale: await getLocale(),
  });
  if (!session.ok) {
    console.error("[market] checkout", session.error);
    return { error: (await getT("market"))("errors.stripe") };
  }
  await service.rpc("market_sys_set_checkout", { p_order: orderId, p_ref: session.data.id });
  return { error: null, url: session.data.url };
}

export async function cancelUnpaid(orderId: string): Promise<MarketResult> {
  const { error } = await rpc("market_cancel_unpaid", { p_order: orderId });
  if (error) return { error };
  refresh();
  return { error: null };
}

// ---- Praca nad zamówieniem -----------------------------------------------

export async function postOrderMessage(orderId: string, body: string): Promise<MarketResult> {
  const { error } = await rpc("market_post_message", { p_order: orderId, p_body: body });
  if (error) return { error };
  revalidatePath(`/app/market/orders/${orderId}`);
  return { error: null };
}

export async function deliverWork(input: {
  orderId: string;
  body: string;
  links: string[];
  files: MarketFile[];
}): Promise<MarketResult> {
  // Pliki muszą leżeć w folderze tego zamówienia — inaczej oddanie
  // mogłoby wskazać cudzy plik.
  const files = input.files
    .filter((file) => file.path.startsWith(`${input.orderId}/`))
    .slice(0, MARKET_LIMITS.deliveryFilesMax)
    .map((file) => ({ path: file.path, name: file.name.slice(0, 200), size: Math.max(0, Math.round(file.size)) }));
  const { error } = await rpc("market_deliver", {
    p_order: input.orderId,
    p_body: input.body,
    p_links: input.links,
    p_files: files,
  });
  if (error) return { error };
  await trackMarket("work_delivered", { files: files.length, links: input.links.length });
  await settle();
  refresh();
  return { error: null };
}

export async function acceptDelivery(orderId: string): Promise<MarketResult> {
  const { error } = await rpc("market_accept_delivery", { p_order: orderId });
  if (error) return { error };
  await trackMarket("work_accepted");
  await settle();
  refresh();
  return { error: null };
}

/** „Potrzebuję więcej czasu” — jednorazowe przedłużenie terminu oceny (071). */
export async function extendReview(orderId: string): Promise<MarketResult> {
  const { error } = await rpc("market_extend_review", { p_order: orderId });
  if (error) return { error };
  refresh();
  return { error: null };
}

export async function requestRevision(orderId: string, body: string): Promise<MarketResult> {
  const { error } = await rpc("market_request_revision", { p_order: orderId, p_body: body });
  if (error) return { error };
  await trackMarket("revision_requested");
  refresh();
  return { error: null };
}

export async function openDispute(orderId: string, reason: string): Promise<MarketResult> {
  const { error } = await rpc("market_open_dispute", { p_order: orderId, p_reason: reason });
  if (error) return { error };
  await trackMarket("dispute_opened");
  await settle();
  refresh();
  return { error: null };
}

export async function requestCancel(orderId: string): Promise<MarketResult> {
  const { error } = await rpc("market_request_cancel", { p_order: orderId });
  if (error) return { error };
  refresh();
  return { error: null };
}

export async function respondCancel(orderId: string, accept: boolean): Promise<MarketResult> {
  const { error } = await rpc("market_respond_cancel", { p_order: orderId, p_accept: accept });
  if (error) return { error };
  await settle();
  refresh();
  return { error: null };
}

export async function cancelLate(orderId: string): Promise<MarketResult> {
  const { error } = await rpc("market_cancel_late", { p_order: orderId });
  if (error) return { error };
  await settle();
  refresh();
  return { error: null };
}

export async function leaveReview(orderId: string, rating: number, body: string): Promise<MarketResult> {
  const { error } = await rpc("market_leave_review", { p_order: orderId, p_rating: rating, p_body: body });
  if (error) return { error };
  await trackMarket("review_left", { rating, withText: body.trim().length > 0 });
  refresh();
  return { error: null };
}

// ---- Moderacja -------------------------------------------------------------

export async function resolveDispute(input: {
  orderId: string;
  resolution: "scope" | "release" | "refund";
  note: string;
  days: number | null;
}): Promise<MarketResult> {
  const { error } = await rpc("market_resolve_dispute", {
    p_order: input.orderId,
    p_resolution: input.resolution,
    p_note: input.note,
    p_days: input.days,
  });
  if (error) return { error };
  await settle();
  refresh();
  revalidatePath("/app/moderation");
  return { error: null };
}

/** Blokada konta w marketplace (Moderacja). Zamówienia w toku zostają. */
export async function setMarketBan(profileId: string, banned: boolean, reason: string): Promise<MarketResult> {
  if (!isUuid(profileId)) return { error: await marketError("market_not_found") };
  const { error } = await rpc("market_set_ban", { p_profile: profileId, p_banned: banned, p_reason: reason });
  if (error) return { error };
  refresh();
  revalidatePath("/app/moderation");
  return { error: null };
}

export async function resolveReport(reportId: string, hide: boolean, note: string): Promise<MarketResult> {
  const { error } = await rpc("market_resolve_report", { p_report: reportId, p_hide: hide, p_note: note });
  if (error) return { error };
  refresh();
  revalidatePath("/app/moderation");
  return { error: null };
}

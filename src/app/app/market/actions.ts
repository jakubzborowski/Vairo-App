"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getStartupRole } from "@/lib/permissions";
import { translateDbError } from "@/lib/db-errors";
import { sessionExpired } from "@/lib/server-errors";
import { canManageTeam } from "@/types/startup";
import {
  MARKET_LIMITS,
  isMarketCategory,
  translateMarketError,
} from "@/types/market";
import { getT } from "@/i18n/server";

type Result = { error: string | null };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

/** Błąd bazy po ludzku: najpierw nasze wyjątki z 055, potem wspólny tłumacz. */
async function marketError(message: string | null | undefined) {
  const t = await getT("market");
  return translateMarketError(t, message) ?? (await translateDbError(message)) ?? t("errors.generic");
}

function revalidateMarket(listingId?: string) {
  revalidatePath("/app/market");
  if (listingId) revalidatePath(`/app/market/${listingId}`);
  // Dzwonek i liczniki w menu bocznym żyją w layoucie.
  revalidatePath("/app", "layout");
}

function wholeNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : NaN;
}

/**
 * Nowe zlecenie. Uprawnienia sprawdzamy tu (ładny komunikat) i w RLS
 * (`market_listings_insert`) — ukryty przycisk to tylko uprzejmość.
 */
export async function createListing(input: {
  startupId: string;
  title: string;
  description: string;
  category: string;
  budgetMin?: number | string | null;
  budgetMax?: number | string | null;
  budgetNegotiable: boolean;
  dueInDays?: number | string | null;
  skillIds: string[];
}): Promise<Result & { id?: string }> {
  const t = await getT("market");
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const role = await getStartupRole(supabase, input.startupId, user.id);
  if (!role || !canManageTeam(role)) return { error: t("errors.onlyManagers") };

  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length < MARKET_LIMITS.titleMin || title.length > MARKET_LIMITS.titleMax) {
    return { error: t("errors.titleLength") };
  }
  if (
    description.length < MARKET_LIMITS.descriptionMin ||
    description.length > MARKET_LIMITS.descriptionMax
  ) {
    return { error: t("errors.descriptionLength") };
  }
  if (!isMarketCategory(input.category)) return { error: t("errors.category") };

  const budgetMin = input.budgetNegotiable ? null : wholeNumber(input.budgetMin);
  const budgetMax = input.budgetNegotiable ? null : wholeNumber(input.budgetMax);
  if (!input.budgetNegotiable && (budgetMin === null || Number.isNaN(budgetMin))) {
    return { error: t("errors.budget") };
  }
  if (Number.isNaN(budgetMax) || (budgetMax !== null && budgetMin !== null && budgetMax < budgetMin)) {
    return { error: t("errors.budgetOrder") };
  }
  const dueInDays = wholeNumber(input.dueInDays);
  if (Number.isNaN(dueInDays) || (dueInDays !== null && dueInDays > MARKET_LIMITS.daysMax)) {
    return { error: t("errors.days") };
  }

  const { data, error } = await supabase
    .from("market_listings")
    .insert({
      startup_id: input.startupId,
      created_by: user.id,
      title,
      description,
      category: input.category,
      budget_min: budgetMin,
      budget_max: budgetMax,
      budget_negotiable: input.budgetNegotiable,
      due_in_days: dueInDays,
    })
    .select("id")
    .single();

  if (error || !data) return { error: await marketError(error?.message) };

  const skillIds = [...new Set(input.skillIds)].slice(0, MARKET_LIMITS.skillsMax);
  if (skillIds.length > 0) {
    const { error: skillError } = await supabase
      .from("market_listing_skills")
      .insert(skillIds.map((skillId) => ({ listing_id: data.id, skill_id: skillId })));
    // Zlecenie już stoi — brak umiejętności nie jest powodem, żeby je cofać.
    if (skillError) console.error("[createListing] skills", skillError.message);
  }

  revalidateMarket(data.id as string);
  return { error: null, id: data.id as string };
}

/** Zamknięcie zlecenia bez wyboru oferty. Czekające oferty dostają odmowę. */
export async function closeListing(listingId: string): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { data: pending } = await supabase
    .from("market_offers")
    .select("id")
    .eq("listing_id", listingId)
    .eq("status", "pending");

  for (const offer of (pending ?? []) as { id: string }[]) {
    const { error } = await supabase.rpc("respond_market_offer", {
      p_offer_id: offer.id,
      p_action: "decline",
    });
    if (error) return { error: await marketError(error.message) };
  }

  const { data, error } = await supabase
    .from("market_listings")
    .update({ status: "closed" })
    .eq("id", listingId)
    .select("id");

  if (error) return { error: await marketError(error.message) };
  // RLS bez dopasowania nie rzuca błędu — oddaje zero wierszy.
  if (!data || data.length === 0) return { error: (await getT("market"))("errors.notAllowed") };

  revalidateMarket(listingId);
  return { error: null };
}

/** Oferta specjalisty. Reguły (otwarte, nie własny zespół) pilnuje trigger. */
export async function submitOffer(input: {
  listingId: string;
  message: string;
  price?: number | string | null;
  etaDays?: number | string | null;
}): Promise<Result> {
  const t = await getT("market");
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const message = input.message.trim();
  if (message.length < 1 || message.length > MARKET_LIMITS.offerMax) {
    return { error: t("errors.offerLength") };
  }
  const price = wholeNumber(input.price);
  const etaDays = wholeNumber(input.etaDays);
  if (Number.isNaN(price)) return { error: t("errors.price") };
  if (Number.isNaN(etaDays) || (etaDays !== null && etaDays > MARKET_LIMITS.daysMax)) {
    return { error: t("errors.days") };
  }

  const { error } = await supabase.from("market_offers").insert({
    listing_id: input.listingId,
    profile_id: user.id,
    message,
    price,
    eta_days: etaDays,
  });

  if (error) return { error: await marketError(error.message) };
  revalidateMarket(input.listingId);
  return { error: null };
}

/**
 * Przyjęcie, odrzucenie albo wycofanie oferty — zawsze przez
 * `respond_market_offer()`, bo przyjęcie to kilka zmian w jednej transakcji
 * (oferty, zlecenie, rozmowa, wiadomość).
 */
export async function respondToOffer(input: {
  offerId: string;
  listingId: string;
  action: "accept" | "decline" | "withdraw";
}): Promise<Result & { conversationId?: string | null }> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { data, error } = await supabase.rpc("respond_market_offer", {
    p_offer_id: input.offerId,
    p_action: input.action,
  });

  if (error) return { error: await marketError(error.message) };

  revalidateMarket(input.listingId);
  if (input.action === "accept") revalidatePath("/app/social/messages");
  return { error: null, conversationId: (data as string | null) ?? null };
}

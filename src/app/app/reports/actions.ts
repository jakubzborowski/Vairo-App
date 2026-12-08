"use server";

import { track } from "@/lib/analytics-server";
import { createClient } from "@/lib/supabase/server";
import { translateDbError } from "@/lib/db-errors";
import { sessionExpired } from "@/lib/server-errors";
import { getT } from "@/i18n/server";
import { REPORT_REASONS, REPORT_TARGETS, type ReportReason, type ReportTarget } from "@/types/reports";

type Result = { error: string | null };

/**
 * „Zgłoś” — zlecenie, oferta, rola albo profil (068). Trafia do kolejki
 * w Panelu testowym. Jedno otwarte zgłoszenie tej samej rzeczy od tej samej
 * osoby i 20 na dobę pilnuje baza.
 */
export async function reportContent(input: {
  targetType: ReportTarget;
  targetId: string;
  reason: ReportReason;
  details?: string;
}): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: await sessionExpired() };

  const t = await getT("reports");
  if (!(REPORT_TARGETS as readonly string[]).includes(input.targetType)) return { error: t("errors.generic") };
  if (!(REPORT_REASONS as readonly string[]).includes(input.reason)) return { error: t("errors.reason") };
  if (!/^[0-9a-f-]{36}$/i.test(input.targetId)) return { error: t("errors.generic") };
  const details = input.details?.trim() || null;
  if (details && details.length > 1000) return { error: t("errors.details") };

  const { error } = await supabase.from("content_reports").insert({
    reporter_id: user.id,
    target_type: input.targetType,
    target_id: input.targetId,
    reason: input.reason,
    details,
  });
  if (error) {
    if (error.message.includes("content_reports_once")) return { error: t("errors.already") };
    if (error.message.includes("report_limit")) return { error: t("errors.limit") };
    if (error.message.includes("content_reports") && error.message.includes("does not exist")) {
      return { error: t("errors.migration") };
    }
    return { error: (await translateDbError(error.message)) ?? t("errors.generic") };
  }
  track(user.id, "report_sent", { target: input.targetType, reason: input.reason });
  return { error: null };
}

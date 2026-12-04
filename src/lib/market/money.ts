import type { SupabaseClient } from "@supabase/supabase-js";
import { isLocale, type Locale } from "@/i18n/config";
import { getTFor } from "@/i18n/server";
import { isMailerConfigured, sendMail } from "@/lib/mailer";
import { getSiteUrl } from "@/lib/supabase/config";
import { createRefund, createTransfer, isStripeConfigured } from "@/lib/market/stripe";

/**
 * Rozliczenia, które wymagają świata poza bazą: transfer do wykonawcy,
 * zwrot dla zamawiającego (Stripe) i maile (Resend). Baza zapisuje, ŻE coś
 * jest do zrobienia (`payout_status = 'pending'`, kolejka maili), a ten plik
 * to wykonuje. Woła go akcja zaraz po zdarzeniu i cron jako zabezpieczenie.
 *
 * Wymaga klienta `service_role` (`createServiceClient`). W trybie 'mock'
 * baza rozlicza wszystko sama, więc tu zostają tylko maile.
 */

type MoneyRow = {
  kind: "payout" | "refund";
  order_id: string;
  amount: number;
  payment_ref: string | null;
  account_ref: string | null;
};

export async function settleDueMoney(service: SupabaseClient) {
  if (!isStripeConfigured()) return { payouts: 0, refunds: 0 };
  const { data, error } = await service.rpc("market_sys_money_due");
  if (error) {
    console.error("[market] money_due", error.message);
    return { payouts: 0, refunds: 0 };
  }
  let payouts = 0;
  let refunds = 0;
  for (const row of (data ?? []) as MoneyRow[]) {
    if (row.kind === "payout") {
      if (!row.account_ref) {
        await service.rpc("market_sys_record_payout", {
          p_order: row.order_id,
          p_ref: null,
          p_error: "no_payout_account",
        });
        continue;
      }
      const result = await createTransfer({
        orderId: row.order_id,
        amount: row.amount,
        destination: row.account_ref,
        sourceCharge: row.payment_ref,
      });
      await service.rpc("market_sys_record_payout", {
        p_order: row.order_id,
        p_ref: result.ok ? result.data.id : null,
        p_error: result.ok ? null : result.error,
      });
      if (result.ok) payouts += 1;
    } else {
      if (!row.payment_ref) {
        await service.rpc("market_sys_record_refund", {
          p_order: row.order_id,
          p_ref: null,
          p_error: "no_payment_ref",
        });
        continue;
      }
      const result = await createRefund({ orderId: row.order_id, charge: row.payment_ref });
      await service.rpc("market_sys_record_refund", {
        p_order: row.order_id,
        p_ref: result.ok ? result.data.id : null,
        p_error: result.ok ? null : result.error,
      });
      if (result.ok) refunds += 1;
    }
  }
  return { payouts, refunds };
}

type EmailRow = {
  id: string;
  email: string | null;
  locale: string | null;
  kind: "order_paid" | "delivered" | "auto_accept_soon" | "dispute_opened" | "dispute_resolved" | "payout_sent";
  order_id: string | null;
  title: string | null;
};

const EMAIL_KINDS = new Set<EmailRow["kind"]>([
  "order_paid",
  "delivered",
  "auto_accept_soon",
  "dispute_opened",
  "dispute_resolved",
  "payout_sent",
]);

/**
 * Maile tam, gdzie milczenie kosztuje pieniądze (ustalenie z 2026-12-03):
 * opłacone, oddanie czeka, przypomnienie o automatycznej akceptacji, spór,
 * wypłata. Treść w języku odbiorcy, z linkiem do zamówienia.
 */
export async function sendDueEmails(service: SupabaseClient) {
  if (!isMailerConfigured()) return 0;
  const { data, error } = await service.rpc("market_sys_email_due");
  if (error) {
    console.error("[market] email_due", error.message);
    return 0;
  }
  let sent = 0;
  const site = getSiteUrl();
  for (const row of (data ?? []) as EmailRow[]) {
    if (!row.email || !EMAIL_KINDS.has(row.kind)) {
      await service.rpc("market_sys_email_done", { p_id: row.id, p_error: "skipped" });
      continue;
    }
    const locale: Locale = isLocale(row.locale) ? row.locale : "pl";
    const t = getTFor(locale, "market");
    const values = { title: row.title ?? "—" };
    const link = row.order_id ? `${site}/app/market/orders/${row.order_id}` : `${site}/app/market/mine`;
    const result = await sendMail({
      to: [row.email],
      subject: t(`email.${row.kind}.subject`, values),
      text: `${t(`email.${row.kind}.body`, values)}\n\n${link}\n\n${t("email.footer")}`,
      idempotencyKey: `market-email-${row.id}`,
    });
    await service.rpc("market_sys_email_done", {
      p_id: row.id,
      p_error: result.ok ? null : result.error,
    });
    if (result.ok) sent += 1;
  }
  return sent;
}

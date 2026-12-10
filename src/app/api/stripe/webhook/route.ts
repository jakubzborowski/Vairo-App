import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { retrievePaymentIntent, verifyWebhook } from "@/lib/market/stripe";
import { sendDueEmails, settleDueMoney } from "@/lib/market/money";
import { track } from "@/lib/analytics-server";

/**
 * Webhook Stripe — jedyne potwierdzenie płatności (docs/adr/0001). Powrót
 * przeglądarki ze strony płatności niczego nie dowodzi: ktoś zamknie kartę
 * i zamówienie by nie wystartowało, albo odświeży adres i „zapłaci” dwa razy.
 *
 * Zakaz „webhooków” z listy rzeczy, których nie robimy w MVP, dotyczy
 * wychodzących webhooków jako funkcji produktu. To jest przychodzący
 * kanał od dostawcy płatności.
 *
 * Dwa endpointy w Stripe → Developers → Webhooks, oba na ten adres:
 *   „Your account”: checkout.session.completed,
 *     checkout.session.async_payment_succeeded → STRIPE_WEBHOOK_SECRET
 *   „Connected accounts”: account.updated → STRIPE_CONNECT_WEBHOOK_SECRET
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CheckoutSession = {
  id: string;
  payment_status: string;
  payment_intent: string | null;
  metadata?: { order_id?: string };
};

type Account = { id: string; payouts_enabled: boolean; details_submitted: boolean };

export async function POST(request: Request) {
  const payload = await request.text();
  if (!verifyWebhook(payload, request.headers.get("stripe-signature"))) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  const service = createServiceClient();
  if (!service) {
    console.error("[stripe] webhook bez SUPABASE_SERVICE_ROLE_KEY");
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const event = JSON.parse(payload) as { type: string; data: { object: unknown } };

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object as CheckoutSession;
    const orderId = session.metadata?.order_id;
    // BLIK i Przelewy24 bywają asynchroniczne: `completed` przychodzi
    // wtedy z `unpaid`, a pieniądze potwierdza `async_payment_succeeded`.
    if (!orderId || session.payment_status !== "paid" || !session.payment_intent) {
      return NextResponse.json({ received: true });
    }

    const intent = await retrievePaymentIntent(session.payment_intent);
    const charge = intent.ok ? intent.data.latest_charge : null;
    const fee = charge?.balance_transaction?.fee ?? 0;

    const { error } = await service.rpc("market_sys_mark_paid", {
      p_order: orderId,
      p_checkout_ref: session.id,
      p_payment_ref: charge?.id ?? session.payment_intent,
      p_fee: fee,
    });
    if (error) {
      console.error("[stripe] mark_paid", orderId, error.message);
      // 500 = Stripe ponowi zdarzenie. Przy niezgodności sesji ponawianie
      // nic nie zmieni, więc odpowiadamy 200 i zostawiamy ślad w logu.
      const retry = !error.message.includes("market_checkout_mismatch");
      return NextResponse.json({ error: "mark_paid_failed" }, { status: retry ? 500 : 200 });
    }
    // Płatność Stripe potwierdza tylko webhook, więc tu jest jej zdarzenie
    // (tryb 'mock' liczy payOrder). Bez kwoty i tytułu — docs/analytics.md.
    const { data: paid } = await service.from("market_orders").select("buyer_id").eq("id", orderId).maybeSingle();
    track((paid as { buyer_id: string | null } | null)?.buyer_id, "order_paid", { provider: "stripe" });
    await settleDueMoney(service).catch(() => null);
    await sendDueEmails(service).catch(() => null);
  }

  if (event.type === "account.updated") {
    const account = event.data.object as Account;
    await service.rpc("market_sys_account_updated", {
      p_ref: account.id,
      p_ready: Boolean(account.payouts_enabled && account.details_submitted),
    });
  }

  return NextResponse.json({ received: true });
}

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Stripe przez zwykłe REST API, bez SDK — tak jak `mailer.ts` z Resend.
 * Potrzebujemy kilku wywołań (Connect Express, Checkout, transfer, zwrot)
 * i weryfikacji podpisu webhooka; zależność z setkami typów nie jest do
 * tego potrzebna, a zmiana wersji API to zmiana jednej stałej.
 *
 * Model: separate charges & transfers (docs/adr/0001). Zamawiający płaci
 * platformie, transfer do wykonawcy idzie po akceptacji.
 */

const API = "https://api.stripe.com/v1";
const API_VERSION = "2024-06-20";

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

type StripeResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Zagnieżdżone pola w formacie formularza Stripe: `a[b][0][c]=…`. */
function encode(params: Record<string, unknown>, prefix = ""): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        if (item !== null && typeof item === "object") {
          out.push(...encode(item as Record<string, unknown>, `${name}[${index}]`));
        } else {
          out.push(`${encodeURIComponent(`${name}[${index}]`)}=${encodeURIComponent(String(item))}`);
        }
      });
    } else if (typeof value === "object") {
      out.push(...encode(value as Record<string, unknown>, name));
    } else {
      out.push(`${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`);
    }
  }
  return out;
}

async function call<T>(
  method: "GET" | "POST",
  path: string,
  params?: Record<string, unknown>,
  idempotencyKey?: string
): Promise<StripeResult<T>> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { ok: false, error: "stripe_not_configured" };
  const query = params ? encode(params).join("&") : "";
  try {
    const response = await fetch(
      method === "GET" && query ? `${API}${path}?${query}` : `${API}${path}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${key}`,
          "Stripe-Version": API_VERSION,
          ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
          ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
        },
        body: method === "POST" ? query : undefined,
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      }
    );
    const body = (await response.json().catch(() => ({}))) as T & {
      error?: { message?: string; code?: string };
    };
    if (!response.ok) {
      return {
        ok: false,
        error: `stripe_${response.status}: ${body.error?.code ?? ""} ${body.error?.message ?? ""}`.trim(),
      };
    }
    return { ok: true, data: body };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "stripe_network" };
  }
}

// ---- Connect: konto wypłat (Accounts v2) -----------------------------------
//
// Stripe nie przyjmuje już nowych kont przez `POST /v1/accounts` („Stripe no
// longer recommends Accounts v1 for new Connect integrations”). Konta wypłat
// zakładamy przez Accounts v2 (JSON, własna wersja API). Identyfikatory to
// nadal `acct_…`, więc transfer (`/v1/transfers`), panel Express
// (`/v1/accounts/{id}/login_links`) i webhook `account.updated` (v1) działają
// bez zmian — Stripe obsługuje konta v2 także w endpointach v1.

const API_V2 = "https://api.stripe.com/v2";
const API_V2_VERSION = "2026-11-18.endive";

async function callV2<T>(
  method: "GET" | "POST",
  path: string,
  options: { body?: Record<string, unknown>; query?: string; idempotencyKey?: string } = {}
): Promise<StripeResult<T>> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { ok: false, error: "stripe_not_configured" };
  try {
    const response = await fetch(`${API_V2}${path}${options.query ? `?${options.query}` : ""}`, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        "Stripe-Version": API_V2_VERSION,
        ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
        ...(options.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {}),
      },
      body: method === "POST" ? JSON.stringify(options.body ?? {}) : undefined,
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    const body = (await response.json().catch(() => ({}))) as T & {
      error?: { message?: string; code?: string; type?: string };
    };
    if (!response.ok) {
      return {
        ok: false,
        error: `stripe_v2_${response.status}: ${body.error?.code ?? body.error?.type ?? ""} ${body.error?.message ?? ""}`.trim(),
      };
    }
    return { ok: true, data: body };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "stripe_network" };
  }
}

/**
 * Konto odbiorcy (recipient) z panelem Express, kraj PL. Odpowiedzialność
 * za opłaty i straty po stronie platformy — Stripe wymaga tego przy panelu
 * Express. Resztę danych (osoba prywatna/firma, dokument, konto bankowe)
 * zbiera formularz Stripe.
 */
export async function createExpressAccount(input: { email: string | null; profileId: string }) {
  return callV2<{ id: string }>("POST", "/core/accounts", {
    body: {
      ...(input.email ? { contact_email: input.email } : {}),
      identity: { country: "PL" },
      dashboard: "express",
      defaults: { responsibilities: { fees_collector: "application", losses_collector: "application" } },
      configuration: {
        recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } },
      },
      metadata: { profile_id: input.profileId },
    },
    idempotencyKey: `vairo-account-v2-${input.profileId}`,
  });
}

export async function createAccountLink(input: { account: string; refreshUrl: string; returnUrl: string }) {
  return callV2<{ url: string }>("POST", "/core/account_links", {
    body: {
      account: input.account,
      use_case: {
        type: "account_onboarding",
        // Konfiguracje (tu: „recipient”) Stripe bierze z konta — pola
        // `configurations` w tej wersji API nie ma.
        account_onboarding: {
          refresh_url: input.refreshUrl,
          return_url: input.returnUrl,
        },
      },
    },
  });
}

/**
 * Czy konto może już przyjmować transfery: zdolność `stripe_transfers`
 * w konfiguracji odbiorcy ma status „active”.
 */
export async function retrieveAccount(id: string) {
  const result = await callV2<{
    id: string;
    configuration?: {
      recipient?: { capabilities?: { stripe_balance?: { stripe_transfers?: { status?: string } } } } | null;
    } | null;
  }>("GET", `/core/accounts/${encodeURIComponent(id)}`, {
    query: "include[0]=configuration.recipient&include[1]=requirements",
  });
  if (!result.ok) return result;
  const status = result.data.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status;
  return { ok: true as const, data: { id: result.data.id, ready: status === "active", status: status ?? null } };
}

export async function createLoginLink(account: string) {
  return call<{ url: string }>("POST", `/accounts/${encodeURIComponent(account)}/login_links`);
}

// ---- Checkout ---------------------------------------------------------------

export async function createCheckoutSession(input: {
  orderId: string;
  title: string;
  amount: number;
  successUrl: string;
  cancelUrl: string;
  email: string | null;
  locale: string;
}) {
  return call<{ id: string; url: string }>(
    "POST",
    "/checkout/sessions",
    {
      mode: "payment",
      // Karta, BLIK i Przelewy24 — bez BLIK-a w Polsce sporo osób odpada na
      // ostatnim kroku (ustalenie z 2026-12-03).
      payment_method_types: ["card", "blik", "p24"],
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "pln",
            unit_amount: input.amount,
            product_data: { name: input.title.slice(0, 120) },
          },
        },
      ],
      customer_email: input.email ?? undefined,
      locale: input.locale === "uk" ? "auto" : input.locale,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      client_reference_id: input.orderId,
      metadata: { order_id: input.orderId },
      payment_intent_data: {
        transfer_group: `order_${input.orderId}`,
        metadata: { order_id: input.orderId },
      },
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 2,
    },
    `vairo-checkout-${input.orderId}-${Math.floor(Date.now() / 60000)}`
  );
}

/** Płatność z opłatą Stripe: `latest_charge.balance_transaction.fee`. */
export async function retrievePaymentIntent(id: string) {
  return call<{
    id: string;
    status: string;
    latest_charge: { id: string; balance_transaction: { fee: number } | null } | null;
  }>("GET", `/payment_intents/${encodeURIComponent(id)}`, {
    expand: ["latest_charge.balance_transaction"],
  });
}

// ---- Rozliczenie --------------------------------------------------------------

export async function createTransfer(input: {
  orderId: string;
  amount: number;
  destination: string;
  sourceCharge: string | null;
}) {
  return call<{ id: string }>(
    "POST",
    "/transfers",
    {
      amount: input.amount,
      currency: "pln",
      destination: input.destination,
      transfer_group: `order_${input.orderId}`,
      // Transfer z konkretnej płatności — działa, zanim środki staną się
      // dostępne na saldzie platformy.
      source_transaction: input.sourceCharge ?? undefined,
      metadata: { order_id: input.orderId },
    },
    `vairo-transfer-${input.orderId}`
  );
}

export async function createRefund(input: { orderId: string; charge: string }) {
  return call<{ id: string }>(
    "POST",
    "/refunds",
    { charge: input.charge, metadata: { order_id: input.orderId } },
    `vairo-refund-${input.orderId}`
  );
}

// ---- Webhook ----------------------------------------------------------------

/**
 * Weryfikacja podpisu `Stripe-Signature` (t=…,v1=…). Tolerancja 5 minut
 * chroni przed odtworzeniem starego zdarzenia.
 */
export function verifyWebhook(payload: string, header: string | null): boolean {
  // Stripe daje osobny sekret dla każdego endpointu, a zdarzenia kont Connect
  // (account.updated) wymagają osobnego endpointu „Connected accounts”.
  // Oba mogą wskazywać ten sam adres — sprawdzamy podpis każdym sekretem.
  const secrets = [process.env.STRIPE_WEBHOOK_SECRET, process.env.STRIPE_CONNECT_WEBHOOK_SECRET]
    .filter((value): value is string => Boolean(value));
  if (secrets.length === 0 || !header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const [k, ...rest] = part.split("=");
      return [k?.trim(), rest.join("=")];
    })
  ) as Record<string, string>;
  const timestamp = Number(parts.t);
  if (!timestamp || Math.abs(Date.now() / 1000 - timestamp) > 300) return false;

  const signatures = header
    .split(",")
    .filter((part) => part.trim().startsWith("v1="))
    .map((part) => part.trim().slice(3));
  return secrets.some((secret) => {
    const expected = createHmac("sha256", secret).update(`${parts.t}.${payload}`).digest("hex");
    const b = Buffer.from(expected, "hex");
    return signatures.some((signature) => {
      const a = Buffer.from(signature, "hex");
      return a.length === b.length && timingSafeEqual(a, b);
    });
  });
}

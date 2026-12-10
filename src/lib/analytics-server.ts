import { after } from "next/server";

/**
 * Zdarzenia produktowe wysyłane z serwera do PostHoga (lejek i retencja).
 *
 * Dlaczego z serwera, a nie z przeglądarki: zdarzenie liczy się dopiero wtedy,
 * gdy akcja NAPRAWDĘ się udała (zapis w bazie przeszedł), a blokery reklam go
 * nie zgubią. `distinct_id` to id konta — to samo, którym `identifyUser()`
 * skleja przeglądarkę, więc w PostHogu to jedna osoba.
 *
 * Zasada jak w analytics.ts: wysyłamy WYŁĄCZNIE to, co się stało, i krótkie
 * kategorie (etap, decyzja, kategoria zlecenia) — NIGDY treści, które ktoś
 * wpisał, nazw, e-maili ani id innych osób.
 *
 * Wysyłka idzie przez `after()`: odpowiedź dla użytkownika nie czeka na
 * PostHoga, a błąd sieci niczego nie psuje. Bez NEXT_PUBLIC_POSTHOG_KEY —
 * pusta operacja (lokalnie, podgląd).
 */
export type ProductEvent =
  | "onboarding_started"
  | "onboarding_completed"
  | "startup_created"
  | "stage_answer_saved"
  | "stage_closed"
  | "persona_created"
  | "market_simulation_run"
  | "pitch_viewed"
  | "role_created"
  | "role_application_sent"
  | "join_request_answered"
  | "contact_started"
  | "message_sent"
  // Marketplace (070) — src/app/app/market/actions.ts
  | "listing_created"
  | "inquiry_sent"
  | "offer_sent"
  | "offer_accepted"
  | "order_paid"
  | "work_delivered"
  | "work_accepted"
  | "revision_requested"
  | "dispute_opened"
  | "review_left"
  | "report_sent";

type Props = Record<string, string | number | boolean | null | undefined>;

export function track(userId: string | null | undefined, event: ProductEvent, properties?: Props) {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || !userId) return;
  const host = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com").replace(/\/$/, "");

  const send = async () => {
    try {
      await fetch(`${host}/i/v0/e/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: key,
          event,
          distinct_id: userId,
          timestamp: new Date().toISOString(),
          properties: { ...properties, source: "server" },
        }),
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      // Analityka nigdy nie psuje akcji użytkownika.
    }
  };

  try {
    after(send);
  } catch {
    // Poza kontekstem żądania (np. skrypt) — wysyłamy bez czekania.
    void send();
  }
}

import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Klient z kluczem `service_role` — WYŁĄCZNIE dla kodu, który działa bez
 * zalogowanej osoby: webhook Stripe i cron marketplace (migracja 055).
 *
 * Zakres jest celowo wąski: funkcje `market_sys_*` i `market_tick()` mają
 * EXECUTE tylko dla `service_role`, a ten klient woła wyłącznie je. Nie
 * używamy go do Storage ani do niczego, co ma właściciela w sesji — tam
 * obowiązuje zwykły klient i RLS (docs/deletion.md).
 *
 * Bez `SUPABASE_SERVICE_ROLE_KEY` zwraca `null`: płatności Stripe się nie
 * włączą (`marketStatus()`), a tryb 'mock' działa dalej, bo całe jego
 * rozliczenie dzieje się w bazie.
 */
export function createServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isServiceClientConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

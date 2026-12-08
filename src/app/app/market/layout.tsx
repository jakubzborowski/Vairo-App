import { getMarketContext } from "@/lib/market/context";

export const dynamic = "force-dynamic";

/**
 * Bramka całego marketplace: tryb 'off' → 404 na każdym adresie
 * `/app/market/*`. Treść i nagłówek składa każda strona sama.
 */
export default async function MarketLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getMarketContext();
  // Zegar przy wejściu (najwyżej raz na 5 minut, liczy baza): automatyczna
  // akceptacja i wygasanie działają też bez `pg_cron`. Błąd nie blokuje strony.
  await ctx.supabase.rpc("market_tick_light").then(
    () => null,
    () => null
  );
  return children;
}

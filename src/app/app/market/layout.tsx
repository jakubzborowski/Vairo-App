import { getMarketContext } from "@/lib/market/context";

export const dynamic = "force-dynamic";

/**
 * Bramka całego marketplace: tryb 'off' → 404 na każdym adresie
 * `/app/market/*`. Treść i nagłówek składa każda strona sama.
 */
export default async function MarketLayout({ children }: { children: React.ReactNode }) {
  await getMarketContext();
  return children;
}

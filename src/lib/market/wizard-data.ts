import type { SupabaseClient } from "@supabase/supabase-js";
import type { MarketTeamOption } from "@/lib/market/context";
import { getPayoutState } from "@/lib/market/data";

/**
 * Gotowość kont wypłat: własnego i zespołów, w których osoba może działać.
 * Cudzego konta nie da się odczytać (RLS), więc o zespół pytamy funkcję
 * `market_payee_ready`, która zwraca wyłącznie tak/nie.
 */
export async function loadPayoutReadiness(
  supabase: SupabaseClient,
  userId: string,
  teams: MarketTeamOption[]
) {
  const actable = teams.filter((team) => team.canAct);
  const [person, ...teamReady] = await Promise.all([
    getPayoutState(supabase, userId),
    ...actable.map((team) =>
      supabase
        .rpc("market_payee_ready", { p_profile: userId, p_startup: team.id })
        .then(({ data }) => data === true)
    ),
  ]);
  return {
    person,
    teams: actable.map((team, index) => ({
      id: team.id,
      name: team.name,
      logoUrl: team.logoUrl,
      payoutReady: teamReady[index] ?? false,
    })),
  };
}

import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups } from "@/lib/startup";
import { canManageTeam } from "@/types/startup";
import { getMarketStatus } from "@/lib/market/data";

export type MarketTeamOption = { id: string; name: string; logoUrl: string | null; canAct: boolean };

/**
 * Wspólny początek każdej strony marketplace: zalogowana osoba, tryb
 * płatności i zespoły. Przy trybie 'off' adres nie istnieje (404) — tak jak
 * Panel testowy dla osoby spoza listy: zwykły użytkownik nie ma się
 * dowiadywać, że coś tu jest, zanim zacznie działać.
 */
export async function getMarketContext() {
  return loadMarketContext();
}

// `cache()` bez argumentów: layout i strona pytają o to samo w jednym
// żądaniu i dostają jeden wynik. Niezalogowanych zatrzymuje już proxy
// (`/register?next=…`), więc tu wystarczy stały adres powrotu.
const loadMarketContext = cache(async () => {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app/market");

  const status = await getMarketStatus(supabase);
  if (status.mode === "off") notFound();

  const startups = await getUserStartups(supabase, user.id);
  const teams: MarketTeamOption[] = startups.map((startup) => ({
    id: startup.id,
    name: startup.name,
    logoUrl: startup.logoUrl,
    canAct: canManageTeam(startup.role),
  }));

  return {
    supabase,
    user,
    status,
    teams,
    teamIds: teams.map((team) => team.id),
    manageableTeamIds: teams.filter((team) => team.canAct).map((team) => team.id),
  };
});

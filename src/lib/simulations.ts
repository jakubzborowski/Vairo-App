import type { SupabaseClient } from "@supabase/supabase-js";
import type { SimResult, Simulation } from "@/types/simulation";

/** Symulacje zespołu, najnowsze pierwsze (bez wyniku — do listy historii). */
export async function listSimulations(
  supabase: SupabaseClient,
  startupId: string
): Promise<{ items: { id: string; createdAt: string }[]; error: string | null }> {
  const { data, error } = await supabase
    .from("market_simulations")
    .select("id, created_at")
    .eq("startup_id", startupId)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) return { items: [], error: error.message };
  return {
    items: ((data ?? []) as { id: string; created_at: string }[]).map((row) => ({
      id: row.id,
      createdAt: row.created_at,
    })),
    error: null,
  };
}

/** Jedna symulacja z wynikiem. RLS: tylko zespół. */
export async function loadSimulation(
  supabase: SupabaseClient,
  id: string
): Promise<Simulation | null> {
  const { data } = await supabase
    .from("market_simulations")
    .select("id, pitch, created_at, result")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const row = data as { id: string; pitch: string; created_at: string; result: SimResult };
  if (!row.result || row.result.version !== 1) return null;
  return { id: row.id, pitch: row.pitch, createdAt: row.created_at, result: row.result };
}

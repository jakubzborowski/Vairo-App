import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isPersonaAvatarStyle,
  isPersonaColor,
  type Persona,
} from "@/types/persona";

type Row = {
  id: string;
  name: string;
  age: number | null;
  role: string | null;
  quote: string | null;
  goal: string | null;
  frustration: string | null;
  current_way: string | null;
  objection: string | null;
  where_to_find: string | null;
  budget: string | null;
  avatar_style: string;
  avatar_seed: string;
  color: string;
};

/** Persony jednego startupu. RLS wpuszcza wyłącznie członków zespołu. */
export async function loadPersonas(
  supabase: SupabaseClient,
  startupId: string
): Promise<{ personas: Persona[]; error: string | null }> {
  const { data, error } = await supabase
    .from("startup_personas")
    .select(
      "id, name, age, role, quote, goal, frustration, current_way, objection, " +
        "where_to_find, budget, avatar_style, avatar_seed, color"
    )
    .eq("startup_id", startupId)
    .order("created_at", { ascending: true });

  if (error) return { personas: [], error: error.message };

  const personas = ((data ?? []) as unknown as Row[]).map((row) => ({
    id: row.id,
    name: row.name,
    age: row.age,
    role: row.role,
    quote: row.quote,
    goal: row.goal,
    frustration: row.frustration,
    currentWay: row.current_way,
    objection: row.objection,
    whereToFind: row.where_to_find,
    budget: row.budget,
    avatarStyle: isPersonaAvatarStyle(row.avatar_style) ? row.avatar_style : "notionists",
    avatarSeed: row.avatar_seed,
    color: isPersonaColor(row.color) ? row.color : "orange",
  }));
  return { personas, error: null };
}

/** Brak migracji 056 — tabela jeszcze nie istnieje. */
export function isPersonasMissing(message: string | null | undefined) {
  if (!message) return false;
  return (
    message.includes("startup_personas") &&
    (message.includes("does not exist") || message.includes("schema cache"))
  );
}

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  PERSONA_CHECK_KEYS,
  isPersonaAvatarStyle,
  isPersonaCheckKey,
  isPersonaColor,
  type Persona,
  type PersonaChecks,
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
  checks?: unknown;
};

const BASE_COLUMNS =
  "id, name, age, role, quote, goal, frustration, current_way, objection, " +
  "where_to_find, budget, avatar_style, avatar_seed, color";

function toChecks(value: unknown): PersonaChecks {
  const out: PersonaChecks = {};
  if (!value || typeof value !== "object") return out;
  for (const [key, status] of Object.entries(value as Record<string, unknown>)) {
    if (isPersonaCheckKey(key) && (status === "confirmed" || status === "rejected")) {
      out[key] = status;
    }
  }
  return out;
}

/** Persony jednego startupu. RLS wpuszcza wyłącznie członków zespołu. */
export async function loadPersonas(
  supabase: SupabaseClient,
  startupId: string
): Promise<{ personas: Persona[]; error: string | null }> {
  let { data, error } = await supabase
    .from("startup_personas")
    .select(`${BASE_COLUMNS}, checks`)
    .eq("startup_id", startupId)
    .order("created_at", { ascending: true });

  // Przed migracją 057 kolumny `checks` nie ma — karty działają dalej, tylko
  // bez statusów z rozmów.
  if (error && error.message.includes("checks")) {
    ({ data, error } = await supabase
      .from("startup_personas")
      .select(BASE_COLUMNS)
      .eq("startup_id", startupId)
      .order("created_at", { ascending: true }));
  }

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
    checks: toChecks(row.checks),
  }));
  return { personas, error: null };
}

/** Jedna persona z id startupu — do edycji. RLS: tylko zespół. */
export async function loadPersona(
  supabase: SupabaseClient,
  personaId: string
): Promise<{ persona: Persona; startupId: string } | null> {
  const { data } = await supabase
    .from("startup_personas")
    .select("startup_id")
    .eq("id", personaId)
    .maybeSingle();
  if (!data) return null;
  const startupId = (data as { startup_id: string }).startup_id;
  const { personas } = await loadPersonas(supabase, startupId);
  const persona = personas.find((item) => item.id === personaId);
  return persona ? { persona, startupId } : null;
}

/** Brak migracji 056 — tabela jeszcze nie istnieje. */
export function isPersonasMissing(message: string | null | undefined) {
  if (!message) return false;
  return (
    message.includes("startup_personas") &&
    (message.includes("does not exist") || message.includes("schema cache"))
  );
}

const CHECK_LABEL: Record<"confirmed" | "rejected", string> = {
  confirmed: "potwierdzone w rozmowach",
  rejected: "NIE potwierdziło się w rozmowach",
};

const FIELD_LABEL: Record<(typeof PERSONA_CHECK_KEYS)[number], string> = {
  goal: "Cel",
  frustration: "Frustracja",
  currentWay: "Jak radzi sobie dziś",
  objection: "Co może powstrzymać przed zakupem",
  whereToFind: "Gdzie szukać takich osób",
  budget: "Ile może wydać",
};

/**
 * Persony jako tekst dla mentora AI. Po polsku, jak reszta kontekstu
 * (docs/i18n.md: instrukcje mentora są celowo po polsku, model dostaje osobną
 * instrukcję, w jakim języku odpowiadać).
 *
 * Mówimy wprost, że to ZAŁOŻENIA zespołu, i przy każdym podajemy, czy
 * rozmowy je potwierdziły — mentor ma podważać, nie traktować ich jak danych.
 */
export function personasForAi(personas: Persona[], max = 3000) {
  if (personas.length === 0) return "";
  const blocks = personas.map((persona) => {
    const head = [
      persona.name,
      persona.age ? `${persona.age} lat` : null,
      persona.role?.trim() || null,
    ]
      .filter(Boolean)
      .join(", ");
    const lines = [`- ${head}`];
    if (persona.quote?.trim()) lines.push(`  Cytat: „${persona.quote.trim()}”`);
    for (const key of PERSONA_CHECK_KEYS) {
      const value = persona[key]?.trim();
      if (!value) continue;
      const status = persona.checks[key];
      lines.push(`  ${FIELD_LABEL[key]}: ${value}${status ? ` (${CHECK_LABEL[status]})` : " (niesprawdzone)"}`);
    }
    return lines.join("\n");
  });
  const text = [
    "Persony klientów, które opisał zespół (to ich ZAŁOŻENIA, nie dane z rynku — wskazuj sprzeczności między nimi a odpowiedziami):",
    ...blocks,
  ].join("\n");
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

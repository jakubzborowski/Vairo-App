/**
 * Persony klientów (migracja 056). Stałe i typy tutaj — pliki `"use server"`
 * eksportują wyłącznie funkcje async.
 */

export const PERSONA_COLORS = ["orange", "blue", "green", "cyan", "red"] as const;
export type PersonaColor = (typeof PERSONA_COLORS)[number];

export const PERSONA_AVATAR_STYLES = ["notionists", "initials"] as const;
export type PersonaAvatarStyle = (typeof PERSONA_AVATAR_STYLES)[number];

/**
 * Kolor karty → token z globals.css. Bez surowych hexów (docs/design.md):
 * persony korzystają z palety kategorii, bo to ten sam rodzaj informacji —
 * „która to”, nie „co zrobić”.
 */
export const PERSONA_COLOR_VAR: Record<PersonaColor, string> = {
  orange: "var(--vairo)",
  blue: "var(--cat-b2b)",
  green: "var(--cat-b2c)",
  cyan: "var(--cat-hardware)",
  red: "var(--cat-saas)",
};

export const PERSONA_LIMITS = {
  name: 40,
  role: 120,
  quote: 200,
  text: 300,
  budget: 120,
} as const;

export type Persona = {
  id: string;
  name: string;
  age: number | null;
  role: string | null;
  quote: string | null;
  goal: string | null;
  frustration: string | null;
  currentWay: string | null;
  objection: string | null;
  whereToFind: string | null;
  budget: string | null;
  avatarStyle: PersonaAvatarStyle;
  avatarSeed: string;
  color: PersonaColor;
  /** Co potwierdziło się w rozmowach (migracja 057). Brak klucza = nie sprawdzone. */
  checks: PersonaChecks;
};

/** Szkic w kreatorze — te same pola, bez id i bez statusów z rozmów. */
export type PersonaDraft = Omit<Persona, "id" | "checks">;

/**
 * Założenia na karcie, które da się sprawdzić w rozmowie. Te same klucze co
 * w `persona_checks_valid()` w migracji 057.
 */
export const PERSONA_CHECK_KEYS = [
  "goal",
  "frustration",
  "currentWay",
  "objection",
  "whereToFind",
  "budget",
] as const;
export type PersonaCheckKey = (typeof PERSONA_CHECK_KEYS)[number];
export type PersonaCheckStatus = "confirmed" | "rejected";
export type PersonaChecks = Partial<Record<PersonaCheckKey, PersonaCheckStatus>>;

export function isPersonaCheckKey(value: unknown): value is PersonaCheckKey {
  return (PERSONA_CHECK_KEYS as readonly string[]).includes(String(value));
}

/** Kolejność kliknięć na kafelku: nie sprawdzone → potwierdzone → nie potwierdziło się. */
export function nextCheckStatus(current: PersonaCheckStatus | undefined): PersonaCheckStatus | null {
  if (!current) return "confirmed";
  if (current === "confirmed") return "rejected";
  return null;
}

/** Ile wypełnionych założeń ma status — „2 z 5 sprawdzone”. */
export function checkProgress(persona: Pick<Persona, PersonaCheckKey | "checks">) {
  const filled = PERSONA_CHECK_KEYS.filter((key) => persona[key]?.trim());
  const done = filled.filter((key) => persona.checks[key]);
  return { done: done.length, total: filled.length };
}

export function isPersonaColor(value: unknown): value is PersonaColor {
  return (PERSONA_COLORS as readonly string[]).includes(String(value));
}

export function isPersonaAvatarStyle(value: unknown): value is PersonaAvatarStyle {
  return (PERSONA_AVATAR_STYLES as readonly string[]).includes(String(value));
}

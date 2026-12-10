import type { PersonaAvatarStyle, PersonaColor } from "@/types/persona";

/**
 * Symulacja rynku na personach (migracja 063). Stałe i typy tutaj, bo
 * korzysta z nich i endpoint, i ekran.
 */

/**
 * Nastawienia wirtualnych kupujących. Każda persona dostaje kilku kupujących
 * o różnym nastawieniu — rozdaje je kod, nie AI, więc ta sama symulacja
 * zawsze ma ten sam skład i da się porównać „przed” i „po”.
 */
export const SIM_ATTITUDES = ["skeptic", "frugal", "busy", "loyal", "curious"] as const;
export type SimAttitude = (typeof SIM_ATTITUDES)[number];

export const SIM_LIMITS = {
  pitchMin: 20,
  pitchMax: 1500,
  /** Najwyżej tyle person bierze udział — 4 × 5 = 20 wywołań szybkiego modelu. */
  personasMax: 4,
  buyersPerPersona: 5,
  /** Uruchomień na osobę na dobę (limit w pamięci instancji). */
  perDay: 5,
} as const;

export type SimDecision = "buy" | "maybe" | "no";

export type SimBuyer = {
  personaId: string;
  attitude: SimAttitude;
  decision: SimDecision;
  reason: string;
  objection: string;
  wouldChange: string;
  quote: string;
};

export type SimPersona = {
  id: string;
  name: string;
  role: string | null;
  avatarStyle: PersonaAvatarStyle;
  avatarSeed: string;
  color: PersonaColor;
};

export type SimResult = {
  version: 1;
  personas: SimPersona[];
  buyers: SimBuyer[];
  /** Ilu kupujących nie odpowiedziało poprawnie (błąd modelu) — pokazujemy uczciwie. */
  failed: number;
  summary: { risks: string[]; questions: string[] } | null;
};

export type Simulation = {
  id: string;
  pitch: string;
  createdAt: string;
  result: SimResult;
};

export function countDecisions(buyers: SimBuyer[]) {
  return {
    buy: buyers.filter((b) => b.decision === "buy").length,
    maybe: buyers.filter((b) => b.decision === "maybe").length,
    no: buyers.filter((b) => b.decision === "no").length,
    total: buyers.length,
  };
}

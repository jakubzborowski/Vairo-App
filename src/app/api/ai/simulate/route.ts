import { track } from "@/lib/analytics-server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups } from "@/lib/startup";
import { loadPersonas } from "@/lib/personas";
import { takeToken } from "@/lib/rate-limit";
import { languageInstruction } from "@/lib/ai/prompts";
import { ATTITUDE_TEXT, BUYER_BASE, SUMMARY_BASE } from "@/lib/ai/simulation-prompts";
import { getLocale, getT } from "@/i18n/server";
import { LOCALE_ENGLISH_NAMES } from "@/i18n/config";
import { canManageTeam } from "@/types/startup";
import { PERSONA_CHECK_KEYS, type Persona } from "@/types/persona";
import {
  SIM_ATTITUDES,
  SIM_LIMITS,
  type SimBuyer,
  type SimDecision,
  type SimResult,
} from "@/types/simulation";

/**
 * Symulacja rynku na personach (migracja 063).
 *
 *   1. Kod rozdaje kupujących: każda persona × 5 nastawień (bez AI, ten sam
 *      skład za każdym razem).
 *   2. Jedno wywołanie szybkiego modelu na kupującego, równolegle.
 *   3. Podliczenie w kodzie; jedno wywołanie mocniejszego modelu na
 *      podsumowanie: ryzykowne założenia i pytania na prawdziwe rozmowy.
 *   4. Zapis w `market_simulations` — ponowne otwarcie nic nie kosztuje.
 *
 * Bezpieczeństwo i koszty jak w /api/ai/assist: klucz tylko na serwerze,
 * dane czytane klientem zalogowanej osoby (RLS), limit na osobę na dobę.
 * Uruchamia Founder/Admin — sprawdzamy tu i w RLS (insert do tabeli).
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FAST_MODEL = process.env.AI_MODEL_FAST || "claude-haiku-5-5";
const SMART_MODEL = process.env.AI_MODEL_SMART || "claude-sonnet-5-5";
const UUID = /^[0-9a-f-]{36}$/i;
const DAY = 24 * 60 * 60 * 1000;

const FIELD_LABEL: Record<(typeof PERSONA_CHECK_KEYS)[number], string> = {
  goal: "Twój cel",
  frustration: "Co Cię frustruje",
  currentWay: "Jak radzisz sobie dziś",
  objection: "Co może Cię powstrzymać przed zakupem",
  whereToFind: "Gdzie bywasz",
  budget: "Ile możesz wydać",
};

/** Ile wywołań modelu naraz — 20 równoległych łatwo trafia w limit konta (429). */
const CONCURRENCY = 5;

async function mapLimited<T, R>(items: T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await run(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

function describePersona(persona: Persona) {
  const lines = [
    `Jesteś: ${[persona.name, persona.age ? `${persona.age} lat` : null, persona.role].filter(Boolean).join(", ")}.`,
  ];
  if (persona.quote?.trim()) lines.push(`Twoje słowa o problemie: „${persona.quote.trim()}”`);
  for (const key of PERSONA_CHECK_KEYS) {
    const value = persona[key]?.trim();
    if (value) lines.push(`${FIELD_LABEL[key]}: ${value}`);
  }
  return lines.join("\n");
}

function parseJson(text: string): Record<string, unknown> | null {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function str(value: unknown, max = 300) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  const t = await getT("simulation");
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) return fail(401, t("errors.login"));

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return fail(503, t("errors.disabled"));

  let body: { startupId?: string; pitch?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return fail(400, t("errors.generic"));
  }
  const pitch = (body.pitch ?? "").trim();
  if (!body.startupId || !UUID.test(body.startupId)) return fail(400, t("errors.generic"));
  if (pitch.length < SIM_LIMITS.pitchMin || pitch.length > SIM_LIMITS.pitchMax) {
    return fail(400, t("errors.pitchLength"));
  }

  const supabase = await createClient();
  const startups = await getUserStartups(supabase, user.id);
  const startup = startups.find((s) => s.id === body.startupId);
  if (!startup || !canManageTeam(startup.role)) return fail(403, t("errors.onlyManagers"));

  const { personas } = await loadPersonas(supabase, startup.id);
  const cast = personas.slice(0, SIM_LIMITS.personasMax);
  if (cast.length === 0) return fail(400, t("errors.noPersonas"));

  if (!takeToken(`simulate:${user.id}`, SIM_LIMITS.perDay, DAY)) {
    return fail(429, t("errors.limit", { count: SIM_LIMITS.perDay }));
  }

  const client = new Anthropic({ apiKey });
  const language = languageInstruction(LOCALE_ENGLISH_NAMES[locale]);
  const system = [
    { type: "text" as const, text: BUYER_BASE, cache_control: { type: "ephemeral" as const } },
    { type: "text" as const, text: language },
  ];

  const jobs = cast.flatMap((persona) =>
    SIM_ATTITUDES.slice(0, SIM_LIMITS.buyersPerPersona).map((attitude) => ({ persona, attitude }))
  );

  const answers = await mapLimited(
    jobs,
    CONCURRENCY,
    async ({ persona, attitude }): Promise<SimBuyer | null> => {
      try {
        const response = await client.messages.create({
          model: FAST_MODEL,
          max_tokens: 400,
          system,
          messages: [
            {
              role: "user",
              content: `${describePersona(persona)}\nTwoje nastawienie: ${ATTITUDE_TEXT[attitude]}\n\nOpis produktu, który właśnie usłyszałeś/usłyszałaś:\n"""\n${pitch}\n"""`,
            },
          ],
        });
        const raw = response.content.map((block) => (block.type === "text" ? block.text : "")).join("");
        const parsed = parseJson(raw);
        const decision = parsed?.decision;
        if (!parsed || (decision !== "buy" && decision !== "maybe" && decision !== "no")) return null;
        return {
          personaId: persona.id,
          attitude,
          decision: decision as SimDecision,
          reason: str(parsed.reason),
          objection: str(parsed.objection),
          wouldChange: str(parsed.would_change),
          quote: str(parsed.quote, 240),
        };
      } catch (error) {
        console.error("[simulate] buyer", (error as { status?: number })?.status ?? error);
        return null;
      }
    }
  );

  const buyers = answers.filter((answer): answer is SimBuyer => answer !== null);
  const failed = answers.length - buyers.length;
  if (buyers.length === 0) return fail(502, t("errors.noAnswer"));

  // Podsumowanie: z odpowiedzi kupujących, bez nazwisk i bez liczenia „%”.
  let summary: SimResult["summary"] = null;
  try {
    const digest = buyers
      .map((b) => {
        const persona = cast.find((p) => p.id === b.personaId);
        return `- ${persona?.name ?? "?"} (${b.attitude}): ${b.decision}. Powód: ${b.reason} Zastrzeżenie: ${b.objection} Co zmieniłoby zdanie: ${b.wouldChange}`;
      })
      .join("\n");
    const response = await client.messages.create({
      model: SMART_MODEL,
      max_tokens: 900,
      system: [
        { type: "text" as const, text: SUMMARY_BASE, cache_control: { type: "ephemeral" as const } },
        { type: "text" as const, text: language },
      ],
      messages: [{ role: "user", content: `Opis pomysłu:\n"""\n${pitch}\n"""\n\nReakcje:\n${digest}` }],
    });
    const parsed = parseJson(response.content.map((block) => (block.type === "text" ? block.text : "")).join(""));
    const list = (value: unknown, max: number) =>
      Array.isArray(value) ? value.map((item) => str(item, 280)).filter(Boolean).slice(0, max) : [];
    if (parsed) summary = { risks: list(parsed.risks, 3), questions: list(parsed.questions, 5) };
  } catch (error) {
    // Bez podsumowania wynik i tak ma sens — reakcje kupujących zostają.
    console.error("[simulate] summary", (error as { status?: number })?.status ?? error);
  }

  const result: SimResult = {
    version: 1,
    personas: cast.map((p) => ({
      id: p.id,
      name: p.name,
      role: p.role,
      avatarStyle: p.avatarStyle,
      avatarSeed: p.avatarSeed,
      color: p.color,
    })),
    buyers,
    failed,
    summary,
  };

  const { data, error } = await supabase
    .from("market_simulations")
    .insert({ startup_id: startup.id, created_by: user.id, pitch, result, model: FAST_MODEL })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[simulate] save", error?.message);
    return fail(500, t("errors.save"));
  }

  track(user.id, "market_simulation_run", { personas: cast.length, buyers: buyers.length, failed, withSummary: Boolean(summary) });
  return Response.json({ id: data.id }, { headers: { "Cache-Control": "no-store" } });
}

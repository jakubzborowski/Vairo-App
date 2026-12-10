import type { SupabaseClient } from "@supabase/supabase-js";
import { loadStageProgram, loadStageTree } from "@/lib/stage";
import { answerToText, locateField } from "@/lib/ai/context";
import { loadPersonas } from "@/lib/personas";
import { checkProgress, type Persona } from "@/types/persona";
import type { StartupContext } from "@/types/startup";
import type { StageTree } from "@/types/stage";

/**
 * One-pager i pitch deck z tego, co zespół SAM napisał w etapach.
 *
 * Żadnego tekstu nie dopisuje AI ani kod — każda linijka to odpowiedź
 * z `stage_answers` (po `answer_key`, jak wszędzie), persony zespołu albo
 * skład zespołu. Pusta odpowiedź = pusta sekcja, a ekran mówi, gdzie ją
 * uzupełnić (zero fake UI: nie wstawiamy „przykładowego” tekstu do dokumentu,
 * który pójdzie do inwestora).
 *
 * Dostępne od zamknięcia Idei: wtedy jest problem, klient, rozwiązanie,
 * konkurencja i cena. Preparation (rozmowy, kogo szukamy) dokłada się, gdy
 * jest wypełniony — pitch i one-pager robi się zwykle długo przed MVP.
 */

export const PITCH_SECTIONS = [
  "problem",
  "customer",
  "solution",
  "competition",
  "offer",
  "validation",
  "needs",
] as const;
export type PitchSectionKey = (typeof PITCH_SECTIONS)[number];

export type PitchLabel =
  | "definition" | "situation" | "consequences"
  | "who" | "today"
  | "assumption" | "features"
  | "different" | "noCompetitors" | "advantages" | "alternatives"
  | "offer" | "price" | "priceVs"
  | "result" | "repeated" | "conclusions"
  | "others" | "mode";

/** Klucze odpowiedzi w kolejności: pierwsza niepusta wygrywa tam, gdzie `pick`. */
const SOURCES: Record<PitchSectionKey, { key: string; label: PitchLabel; pick?: string }[]> = {
  problem: [
    // Ostateczna definicja jest nagłówkiem dokumentu — tu tylko awaryjnie,
    // żeby to samo zdanie nie stało dwa razy.
    { key: "idea.zdefiniuj-problem.opisz-problem.co-nie-dziala", label: "definition", pick: "problem" },
    { key: "idea.zdefiniuj-problem.ostateczna-definicja.zdanie", label: "definition", pick: "problem" },
    { key: "idea.zdefiniuj-problem.opisz-problem.sytuacja", label: "situation" },
    { key: "idea.zdefiniuj-problem.gdzie-nie-dziala.konsekwencje", label: "consequences" },
  ],
  customer: [
    { key: "idea.profil-uzytkownika", label: "who" },
    { key: "idea.zdefiniuj-problem.przykladowy-uzytkownik.jak-radzi-sobie-dzis", label: "today" },
  ],
  solution: [
    { key: "idea.hipoteza-rozwiazania.dlaczego-skorzysta.zalozenie", label: "assumption" },
    { key: "idea.hipoteza-rozwiazania.wersja-minimalna.funkcje", label: "features" },
  ],
  competition: [
    { key: "idea.konkurencja.porownaj.inaczej", label: "different", pick: "comp" },
    { key: "idea.konkurencja.brak-konkurencji.dlaczego-nie-ma", label: "noCompetitors", pick: "comp" },
    { key: "idea.konkurencja.porownaj.przewagi", label: "advantages" },
    { key: "idea.konkurencja.znajdz-rozwiazania.produkty", label: "alternatives" },
  ],
  offer: [
    { key: "idea.zainteresowanie-i-cena.propozycja.oferta", label: "offer" },
    { key: "idea.zainteresowanie-i-cena.propozycja.cena", label: "price" },
    { key: "idea.konkurencja.porownaj.cena", label: "priceVs" },
  ],
  validation: [
    { key: "idea.zainteresowanie-i-cena.przedstaw-pomysl.wynik", label: "result" },
    { key: "idea.rozmowy.podsumuj-rozmowy.powtarzalo", label: "repeated" },
    { key: "idea.zainteresowanie-i-cena.decyzja.wnioski", label: "conclusions" },
  ],
  needs: [
    { key: "preparation.scope.split.others", label: "others" },
    { key: "preparation.scope.mode.choice", label: "mode" },
  ],
};

export type PitchItem = { label: PitchLabel; text: string };
export type PitchSection = { key: PitchSectionKey; items: PitchItem[] };
export type PitchMember = { name: string; jobTitle: string | null };

export type PitchData =
  | { ready: false; ideaStarted: boolean }
  | {
      ready: true;
      startupName: string;
      headline: string | null;
      sections: PitchSection[];
      personas: Persona[];
      checks: { done: number; confirmed: number; total: number };
      team: PitchMember[];
      preparationStarted: boolean;
    };

function textFor(trees: StageTree[], answerKey: string): string | null {
  for (const tree of trees) {
    const located = locateField(tree, answerKey);
    if (!located) continue;
    const value = tree.answers[answerKey];
    // Wybór z listy: pokazujemy etykietę (przetłumaczoną w drzewie), nie wartość.
    const option =
      typeof value === "string" ? located.field.config.options?.find((o) => o.value === value) : undefined;
    const text = option ? option.label : answerToText(located.field, value);
    if (text) return text;
  }
  return null;
}

export async function loadPitchData(
  supabase: SupabaseClient,
  startup: StartupContext
): Promise<PitchData> {
  const program = await loadStageProgram(supabase, startup.id);
  const idea = program.find((entry) => entry.key === "idea");
  if (!idea || idea.status !== "completed" || !idea.startupStageId) {
    return { ready: false, ideaStarted: Boolean(idea && idea.status !== "not_started") };
  }
  const preparation = program.find((entry) => entry.key === "preparation");

  const treeOf = (startupStageId: string) =>
    loadStageTree(supabase, {
      startupStageId,
      activeCategories: startup.categories,
      role: startup.role,
    });

  const [ideaTree, prepTree, { personas }, members] = await Promise.all([
    treeOf(idea.startupStageId),
    preparation?.startupStageId && preparation.hasContent
      ? treeOf(preparation.startupStageId)
      : Promise.resolve(null),
    loadPersonas(supabase, startup.id),
    supabase
      .from("startup_members")
      .select("role, job_title, joined_at, profiles(full_name)")
      .eq("startup_id", startup.id)
      .order("joined_at", { ascending: true }),
  ]);

  // Preparation pierwszy: rozmowy mają klucze `idea.rozmowy.…` (036)
  // i żyją w drzewie Preparation.
  const trees = [prepTree, ideaTree].filter((tree): tree is StageTree => Boolean(tree));

  const sections: PitchSection[] = PITCH_SECTIONS.map((key) => {
    const picked = new Set<string>();
    const items: PitchItem[] = [];
    for (const source of SOURCES[key]) {
      if (source.pick && picked.has(source.pick)) continue;
      const text = textFor(trees, source.key);
      if (!text) continue;
      if (source.pick) picked.add(source.pick);
      items.push({ label: source.label, text });
    }
    return { key, items };
  });

  // Nagłówek one-pagera: ostateczna definicja problemu, jeśli powstała.
  const headline = textFor(trees, "idea.zdefiniuj-problem.ostateczna-definicja.zdanie");

  const checks = personas.reduce(
    (sum, persona) => {
      const progress = checkProgress(persona);
      const confirmed = Object.values(persona.checks ?? {}).filter((s) => s === "confirmed").length;
      return {
        done: sum.done + progress.done,
        confirmed: sum.confirmed + confirmed,
        total: sum.total + progress.total,
      };
    },
    { done: 0, confirmed: 0, total: 0 }
  );

  type MemberRow = { job_title: string | null; profiles: { full_name: string | null } | null };
  const team = ((members.data ?? []) as unknown as MemberRow[])
    .map((row) => ({
      name: row.profiles?.full_name?.trim() ?? "",
      jobTitle: row.job_title?.trim() || null,
    }))
    .filter((member) => member.name);

  return {
    ready: true,
    startupName: startup.name,
    headline,
    sections,
    personas,
    checks,
    team,
    preparationStarted: Boolean(preparation && preparation.status !== "not_started"),
  };
}

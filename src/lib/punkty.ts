import type { Block, Field, FieldBlock, Lesson } from "./lekcje.ts";
import { makietaPart, readMakieta } from "./makieta.ts";
import { ZETONY, testById } from "./walidacja.ts";

export type Values = Record<string, unknown>;
export type Item = Record<string, string>;
export type SlajdWpis = { id: string; t: string };

export const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const isFields = (b: Block): b is FieldBlock => b.kind === "single" || b.kind === "repeat";

export function fieldDone(field: Field, value: unknown): boolean {
  const v = text(value);
  if (field.good) return v === field.good;
  if (field.wynik !== undefined) return v !== "" && Math.abs(Number(v.replace(",", ".")) - field.wynik) <= (field.tol ?? 0) + 1e-9;
  if (field.type === "choice") return field.options?.some((o) => o.value === v) ?? false;
  if (field.type === "tags") return v.split(",").some((x) => field.options?.some((o) => o.value === x));
  if (field.type === "scale") return Number(v) >= 1 && Number(v) <= 5;
  if (field.type === "number") return v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;
  return v.length >= (field.min ?? 1);
}

export function items(block: FieldBlock, values: Values): Item[] {
  const raw = values[block.key];
  if (block.kind === "single") return [raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Item) : {}];
  const list = Array.isArray(raw) ? (raw as Item[]) : [];
  return Array.from({ length: block.count }, (_, i) => (list[i] && typeof list[i] === "object" ? list[i] : {}));
}
/** Podział kwoty liczy się dopiero wtedy, gdy suma zgadza się co do złotówki. */
export const sumaBloku = (block: FieldBlock, item: Item) => block.fields.reduce((s, f) => s + (Number(item[f.key]) || 0), 0);
const sumaOk = (block: FieldBlock, item: Item) => block.kind !== "single" || block.suma === undefined || Math.abs(sumaBloku(block, item) - block.suma) < 0.5;
const zrobione = (block: FieldBlock, item: Item) => (sumaOk(block, item) ? block.fields.filter((f) => fieldDone(f, item[f.key])).length : 0);
export const itemDone = (block: FieldBlock, item: Item) => zrobione(block, item) === block.fields.length;
/** Karta trafiona dopiero za drugim razem daje pół punktu, a przy dwóch odpowiedziach nic: druga próba jest wtedy pewna. */
export const BLEDY = "bledy";
export const bledy = (item: Item) => new Set(text(item[BLEDY]).split(",").filter((x) => /^k\d+$/.test(x)));

export const MAX_SLAJDOW = 7;
export const SLAJD_MIN = 20;
export function readSlajdy(raw: unknown): SlajdWpis[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).flatMap((x) => {
    const id = text((x as SlajdWpis | null)?.id);
    if (!/^[a-z]{2,12}(-\d)?$/.test(id) || seen.has(id)) return [];
    seen.add(id);
    const t = (x as SlajdWpis).t;
    return [{ id, t: typeof t === "string" ? t.slice(0, 180) : "" }];
  }).slice(0, MAX_SLAJDOW);
}
export const slajdyDone = (raw: unknown) => readSlajdy(raw).filter((s) => s.t.trim().length >= SLAJD_MIN).length;

/** Punkty są za kompletne dowody. Jakość ocenia nauczyciel, nie program. */
export function lessonPoints(lesson: Lesson, values: Values): number {
  return (lesson.blocks ?? []).reduce((sum, b) => {
    if (b.kind === "makieta") return sum + Math.round(b.points * makietaPart(values[b.key]));
    if (b.kind === "slajdy") return sum + Math.round((b.points * Math.min(b.required, slajdyDone(values[b.key]))) / b.required);
    const list = items(b, values);
    if (b.kind === "repeat") {
      // Ten sam tekst wklejony kilka razy liczy się raz.
      const seen = new Set<string>();
      const texts = b.fields.filter((f) => f.type === "short" || f.type === "long");
      const ok = list.filter((it) => {
        const id = JSON.stringify(texts.map((f) => text(it[f.key]).toLowerCase()));
        if (!itemDone(b, it) || seen.has(id)) return false;
        seen.add(id);
        return true;
      });
      return sum + Math.min(b.maxPoints, ok.length * b.points);
    }
    const zle = b.rodzaj === "karty" ? bledy(list[0]) : null;
    const done = zrobione(b, list[0]) - (zle ? b.fields.filter((f) => zle.has(f.key) && fieldDone(f, list[0][f.key])).reduce((s, f) => s + ((f.options?.length ?? 0) <= 2 ? 1 : 0.5), 0) : 0);
    return sum + Math.round((b.points * done) / b.fields.length);
  }, 0);
}

/** 0–100: ile z wymaganych rzeczy zespół już ma. */
export function lessonProgress(lesson: Lesson, values: Values): number {
  let need = 0;
  let have = 0;
  for (const b of lesson.blocks ?? []) {
    if (b.kind === "makieta") { need += 3; have += Math.floor(3 * makietaPart(values[b.key]) + 1e-9); continue; }
    if (b.kind === "slajdy") { need += b.required; have += Math.min(b.required, slajdyDone(values[b.key])); continue; }
    const list = items(b, values);
    if (b.kind === "repeat") {
      need += b.required;
      have += Math.min(b.required, list.filter((it) => itemDone(b, it)).length);
    } else {
      need += b.fields.length;
      have += zrobione(b, list[0]);
    }
  }
  return need === 0 ? 0 : Math.floor((100 * have) / need);
}

/** Zostawia tylko pola z programu i przycina długość — reszta z przeglądarki przepada. */
export function sanitize(lesson: Lesson, raw: unknown): Values {
  const src = raw && typeof raw === "object" ? (raw as Values) : {};
  const out: Values = {};
  for (const b of lesson.blocks ?? []) {
    if (b.kind === "makieta") { out[b.key] = readMakieta(src[b.key]); continue; }
    if (b.kind === "slajdy") { out[b.key] = readSlajdy(src[b.key]); continue; }
    let cleaned = items(b, src).map((it) => {
      const o: Item = {};
      for (const f of b.fields) {
        const v = typeof it[f.key] === "string" ? it[f.key] : "";
        o[f.key] = v.slice(0, f.max ?? (f.type === "long" ? 600 : 120));
      }
      if (b.kind === "single" && b.rodzaj === "karty") o[BLEDY] = [...bledy(it)].join(",");
      return o;
    });
    if (b.key === "testy") {
      // Każdy test raz i nie więcej niż 10 żetonów, niezależnie od tego, co przyszło z przeglądarki.
      let left = ZETONY;
      const used = new Set<string>();
      cleaned = cleaned.filter((it) => {
        const t = testById(it.test);
        if (!t || used.has(t.id) || t.cost > left) return false;
        used.add(t.id); left -= t.cost;
        return true;
      });
    }
    out[b.key] = b.kind === "single" ? cleaned[0] : cleaned;
  }
  return out;
}

/** „Pomagamy pierwszakom trafić do sali na czas dzięki naklejkom…” */
export function zdanieFirmy(values: Values | undefined): string {
  const r = (values?.rozwiazanie ?? {}) as Item;
  if (!text(r.komu) || !text(r.czym) || !text(r.jak)) return "";
  return `Pomagamy ${text(r.komu)} ${text(r.czym)} dzięki ${text(r.jak)}`.replace(/[.\s]+$/, "") + ".";
}

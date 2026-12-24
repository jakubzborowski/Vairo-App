import type { Block, Field, Lesson } from "./lekcje.ts";

export type Values = Record<string, unknown>;
type Item = Record<string, string>;

export const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function fieldDone(field: Field, value: unknown): boolean {
  const v = text(value);
  if (field.type === "choice") return field.options?.some((o) => o.value === v) ?? false;
  if (field.type === "number") return v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;
  return v.length >= (field.min ?? 1);
}

export function items(block: Block, values: Values): Item[] {
  const raw = values[block.key];
  if (block.kind === "single") return [raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Item) : {}];
  const list = Array.isArray(raw) ? (raw as Item[]) : [];
  return Array.from({ length: block.count }, (_, i) => (list[i] && typeof list[i] === "object" ? list[i] : {}));
}

export const itemDone = (block: Block, item: Item) => block.fields.every((f) => fieldDone(f, item[f.key]));

/** Punkty są za kompletne dowody. Jakość ocenia nauczyciel, nie program. */
export function lessonPoints(lesson: Lesson, values: Values): number {
  return (lesson.blocks ?? []).reduce((sum, b) => {
    const list = items(b, values);
    if (b.kind === "repeat") {
      // Ten sam tekst wklejony kilka razy liczy się raz.
      const seen = new Set<string>();
      const ok = list.filter((it) => {
        const id = JSON.stringify(b.fields.map((f) => text(it[f.key]).toLowerCase()));
        if (!itemDone(b, it) || seen.has(id)) return false;
        seen.add(id);
        return true;
      });
      return sum + ok.length * b.points;
    }
    const done = b.fields.filter((f) => fieldDone(f, list[0][f.key])).length;
    return sum + Math.round((b.points * done) / b.fields.length);
  }, 0);
}

/** 0–100: ile z wymaganych rzeczy zespół już ma. */
export function lessonProgress(lesson: Lesson, values: Values): number {
  let need = 0;
  let have = 0;
  for (const b of lesson.blocks ?? []) {
    const list = items(b, values);
    if (b.kind === "repeat") {
      need += b.required;
      have += Math.min(b.required, list.filter((it) => itemDone(b, it)).length);
    } else {
      need += b.fields.length;
      have += b.fields.filter((f) => fieldDone(f, list[0][f.key])).length;
    }
  }
  return need === 0 ? 0 : Math.round((100 * have) / need);
}

/** Zostawia tylko pola z programu i przycina długość — reszta z przeglądarki przepada. */
export function sanitize(lesson: Lesson, raw: unknown): Values {
  const src = raw && typeof raw === "object" ? (raw as Values) : {};
  const out: Values = {};
  for (const b of lesson.blocks ?? []) {
    const cleaned = items(b, src).map((it) => {
      const o: Item = {};
      for (const f of b.fields) {
        const v = typeof it[f.key] === "string" ? it[f.key] : "";
        o[f.key] = v.slice(0, f.max ?? (f.type === "long" ? 600 : 120));
      }
      return o;
    });
    out[b.key] = b.kind === "single" ? cleaned[0] : cleaned;
  }
  return out;
}

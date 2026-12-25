import type { FieldBlock, Lesson } from "@/lib/lekcje";
import type { KartaPitchu } from "@/lib/opis";
import type { BizId, MonthResult } from "@/lib/market";
import { isFields, items, type Item, type Values } from "@/lib/punkty";

export type Extra = { entries: Record<number, Values>; karty: KartaPitchu[]; months: MonthResult[]; bizId: BizId | null; branzowa: boolean; zamkniete?: string[] };
export type RundaProps = { lesson: Lesson; values: Values; patch: (p: Values) => void; disabled: boolean; extra: Extra };

export function blok(lesson: Lesson, key: string): FieldBlock {
  const b = lesson.blocks?.find((x) => x.key === key);
  if (!b || !isFields(b)) throw new Error(`Brak bloku ${key}`);
  return b;
}
export const pole = (b: FieldBlock, key: string) => b.fields.find((f) => f.key === key)!;
/** Odczyt i zapis listy wpisów jednego bloku. */
export function lista(p: RundaProps, key: string) {
  const b = blok(p.lesson, key);
  const list = items(b, p.values);
  return { b, list, put: (i: number, change: Item) => p.patch({ [key]: list.map((it, k) => (k === i ? { ...it, ...change } : it)) }), all: (next: Item[]) => p.patch({ [key]: next }) };
}
export function jeden(p: RundaProps, key: string) {
  const b = blok(p.lesson, key);
  const it = items(b, p.values)[0];
  return { b, it, put: (change: Item) => p.patch({ [key]: { ...it, ...change } }) };
}

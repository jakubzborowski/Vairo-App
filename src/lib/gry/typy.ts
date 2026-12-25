import type { FieldBlock, Lesson } from "../lekcje.ts";
import type { Zestaw } from "../dopasuj.ts";
import type { Bilet } from "../bilety.ts";
import type { Karta } from "../karty.ts";

/**
 * Klocki, z których składają się lekcje gier „Moje pieniądze” i „Moja praca”.
 * Skutki decyzji są osobno (skutki.ts) i nie trafiają do przeglądarki przed
 * zamknięciem rundy.
 */
export type Licz = { key: string; q: string; jedn: string; wynik: number; tol?: number; pomoc: string; ok: string };
export type Krok =
  | { kind: "karty"; key: string; tab: string; points: number; z: Zestaw }
  | { kind: "licz"; key: string; tab: string; points: number; title: string; intro: string; dane: [string, string][]; pola: Licz[] }
  | { kind: "podzial"; key: string; tab: string; title: string; intro: string; suma: number; skok: number; pola: { key: string; label: string; opis: string }[] }
  | { kind: "wybor"; key: string; tab: string; title: string; sytuacja: string; wiele?: boolean; opcje: { id: string; label: string; opis?: string }[] };
export type LekcjaGry = Lesson & { gra: "pieniadze" | "praca"; kroki: Krok[] };

/** To, czego nie wysyłamy zespołowi razem z lekcją: klucze, wydruki, notatki. */
export type Material = { cel: { cel: string; udane: string }; szybcy: string; bilety: Bilet[]; karta: Karta; prosto: string; slownik: [string, string][] };

/** Z kroków powstają zwykłe bloki, więc zapis, punkty, raport i poprawki działają jak w grze o firmie. */
export function zKrokow(kroki: Krok[]): FieldBlock[] {
  return kroki.map((k): FieldBlock => {
    const b = { kind: "single" as const, key: k.key, rodzaj: k.kind, noPrint: true };
    if (k.kind === "karty") return { ...b, title: k.z.title, points: k.points, fields: k.z.karty.map((c, i) => ({ key: `k${i + 1}`, label: c.q, type: "choice", good: c.good, options: (c.opcje ?? k.z.opcje).map((o) => ({ value: o.id, label: o.label })) })) };
    if (k.kind === "licz") return { ...b, title: k.title, points: k.points, fields: k.pola.map((p) => ({ key: p.key, label: p.q, type: "number", wynik: p.wynik, tol: p.tol })) };
    if (k.kind === "podzial") return { ...b, title: k.title, points: 0, suma: k.suma, fields: k.pola.map((p) => ({ key: p.key, label: p.label, type: "number" })) };
    return { ...b, title: k.title, points: 0, fields: [{ key: "w", label: k.wiele ? "Wybrane" : "Decyzja", type: k.wiele ? "tags" : "choice", options: k.opcje.map((o) => ({ value: o.id, label: o.label })) }] };
  });
}
export const decyzja = (kind: string | undefined) => kind === "podzial" || kind === "wybor";

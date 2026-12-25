import { MATERIALY } from "./bilety.ts";
import { slug } from "./gry.ts";
import type { Lesson } from "./lekcje.ts";
import { PROSTO, SLOWNIK } from "./szkoly.ts";

/** Tylko dla serwera: ten plik zna klucze do biletów, więc nie wolno go importować w komponentach „use client”. */
export const prosto = (l: Lesson) => (l.gra ? MATERIALY[slug(l)].prosto : PROSTO[l.n]);
/** Słowniczek jednej lekcji. Tłumaczenia: ukrainski.ts. */
export const slowa = (l: Lesson): { slowo: string; opis: string }[] => (l.gra ? MATERIALY[slug(l)].slownik.map(([slowo, opis]) => ({ slowo, opis })) : SLOWNIK.filter((x) => x.rundy.includes(l.n)));

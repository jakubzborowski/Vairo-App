import { LEKCJE, isMarket, type Lesson } from "./lekcje.ts";
import { PIENIADZE } from "./gry/pieniadze.ts";
import { PRACA } from "./gry/praca.ts";

/**
 * Trzy gry, jedna aplikacja. Klasa wybiera grę przy zakładaniu; panel, kod,
 * tablica, zapis i wydruki są wspólne. Kod gry w bazie: classes.gra.
 */
export type GraId = "firma" | "pieniadze" | "praca";
export type Gra = { id: GraId; name: string; ile: string; opis: string; dla: string; prefix: string; lekcje: Lesson[]; punkty: [string, number][] };
export const GRY: Record<GraId, Gra> = {
  firma: { id: "firma", name: "Nasza firma", ile: "12 lekcji", opis: "Zespoły szukają problemu, rozmawiają z ludźmi i przez sześć miesięcy prowadzą firmę.", dla: "Własna firma od pomysłu do prezentacji. Głównie dział VI podstawy.", prefix: "", lekcje: LEKCJE, punkty: [["Dowody", 40], ["Rynek", 40], ["Finał", 20]] },
  pieniadze: { id: "pieniadze", name: "Moje pieniądze", ile: "6 lekcji", opis: "Maja dostaje pierwszą pensję. Zespoły decydują o budżecie, koncie, pożyczce, podatkach i oszczędnościach.", dla: "Pierwsza pensja, pożyczka, podatki, oszczędności. Dział IV podstawy.", prefix: "p", lekcje: PIENIADZE, punkty: [["Zadania", 70], ["Decyzje", 30]] },
  praca: { id: "praca", name: "Moja praca", ile: "4 lekcje", opis: "Kuba kończy szkołę. Zespoły pomagają mu wybrać drogę, napisać CV, przejść rozmowę i podpisać umowę.", dla: "Cel, CV, rozmowa i umowa. Dział V podstawy.", prefix: "r", lekcje: PRACA, punkty: [["Zadania", 70], ["Decyzje", 30]] },
};
export const isGra = (v: unknown): v is GraId => typeof v === "string" && Object.hasOwn(GRY, v);
export const WSZYSTKIE: Lesson[] = Object.values(GRY).flatMap((g) => g.lekcje);

export const lekcjaGry = (gra: GraId, n: number) => GRY[gra].lekcje.find((l) => l.n === n) ?? null;
export const ostatnia = (gra: GraId) => GRY[gra].lekcje.length;
export const rynek = (gra: GraId, n: number) => gra === "firma" && isMarket(n);
export const demoDay = (gra: GraId, n: number) => gra === "firma" && n === 12;

/** Adres lekcji na wydrukach: „5” to gra o firmie, „p2” pieniądze, „r3” praca. */
export const slug = (l: Lesson) => `${GRY[l.gra ?? "firma"].prefix}${l.n}`;
export const zeSlugu = (s: string) => WSZYSTKIE.find((l) => slug(l) === s) ?? null;

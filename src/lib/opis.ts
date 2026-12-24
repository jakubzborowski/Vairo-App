import type { TeamView } from "./gra.ts";
import { START_CASH } from "./market.ts";
import { items, itemDone, text, type Values } from "./punkty.ts";
import { LEKCJE } from "./lekcje.ts";
import { odmiana, zl } from "./format.ts";

export const ileWpisow = (t: TeamView, round: number, key: string) => {
  const b = LEKCJE[round - 1].blocks?.find((x) => x.key === key);
  return b ? items(b, t.entries[round] ?? {}).filter((it) => itemDone(b, it)).length : 0;
};
const val = (t: TeamView, round: number, block: string, field: string) => text(((t.entries[round] as Values | undefined)?.[block] as Values | undefined)?.[field]);

/** Propozycja oceny opisowej: same fakty z gry, ułożone stałymi regułami. Ocenia nauczyciel. */
export function propozycja(t: TeamView, round: number): string {
  const out: string[] = [];
  if (round >= 2) {
    const n = ileWpisow(t, 2, "rozmowy");
    out.push(n >= 3 ? `Zespół opisał ${odmiana(n, "rozmowę", "rozmowy", "rozmów")} z osobami, których dotyczy problem.` : `Zespół opisał ${n === 0 ? "zero rozmów" : odmiana(n, "rozmowę", "rozmowy", "rozmów")}, mniej niż wymagane trzy.`);
  }
  if (round >= 3) out.push(val(t, 3, "prototyp", "zalozenie") ? "Zbudował prototyp i nazwał założenie, które miał on sprawdzić." : "Nie opisał założenia, które miał sprawdzić prototyp.");
  if (round >= 4) {
    const d = val(t, 4, "decyzja", "co");
    if (d) out.push(`Po testach zdecydował: ${{ dalej: "rozwija pomysł", zmiana: "zmienia pomysł", porzucamy: "porzuca pomysł i bierze inny problem" }[d] ?? d}.`);
  }
  if (t.months.length > 0) {
    const cash = t.months.at(-1)!.after.cash;
    const good = t.months.filter((m) => m.profit > 0).length;
    const auto = t.months.filter((m) => m.auto).length;
    out.push(`Prowadził firmę przez ${odmiana(t.months.length, "miesiąc", "miesiące", "miesięcy")}, z zyskiem w ${good} z nich. Stan konta zmienił się z ${zl(START_CASH)} na ${zl(cash)}.`);
    if (auto > 0) out.push(`W ${odmiana(auto, "rundzie", "rundach", "rundach")} nie zapisał decyzji.`);
  }
  if (round >= 11) out.push(val(t, 11, "pitch", "dowody") ? "Przygotował prezentację opartą na zebranych dowodach." : "Nie ukończył prezentacji.");
  return out.join(" ");
}

/** Tekst certyfikatu: tylko to, co zespół naprawdę zrobił. */
export function osiagniecia(t: TeamView, firm: string): string {
  const talks = ileWpisow(t, 2, "rozmowy"), tests = ileWpisow(t, 4, "testy");
  const did = [talks > 0 && `przeprowadziliśmy ${odmiana(talks, "rozmowę", "rozmowy", "rozmów")} z ludźmi, których dotyczył problem`, tests > 0 && `sprawdziliśmy prototyp na ${tests === 1 ? "jednej osobie" : `${tests} osobach`}`].filter(Boolean);
  return `W zespole ${t.name} przez sześć miesięcy w grze prowadziliśmy firmę${firm !== t.name ? ` „${firm}”` : ""}.${did.length ? ` Wcześniej ${did.join(" i ")}.` : ""}`;
}

export function slajdy(t: TeamView, firm: string) {
  const p = (k: string) => val(t, 11, "pitch", k);
  const last = t.months.at(-1);
  const talks = ileWpisow(t, 2, "rozmowy"), tests = ileWpisow(t, 4, "testy");
  return [
    { title: firm, body: val(t, 3, "rozwiazanie", "zdanie") || `Zespół ${t.name}`, cover: true },
    { title: "Problem", body: p("problem") || val(t, 1, "wybor", "dlaczego") },
    { title: "Co sprawdziliśmy", body: p("dowody"), facts: [odmiana(talks, "rozmowa", "rozmowy", "rozmów"), odmiana(tests, "test prototypu", "testy prototypu", "testów prototypu")] },
    { title: "Co proponujemy", body: p("rozwiazanie") || val(t, 4, "decyzja", "nowy") },
    { title: "Czego nauczył nas rynek", body: p("nauka"), facts: last ? [`Stan konta: ${zl(last.after.cash)}`, `Miesiące z zyskiem: ${t.months.filter((m) => m.profit > 0).length} z ${t.months.length}`] : undefined },
    { title: "Co dalej", body: p("dalej") },
  ].filter((s) => s.cover || s.body || s.facts);
}

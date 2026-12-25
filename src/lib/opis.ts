import type { TeamView } from "./gra.ts";
import { START_MAI } from "./gry/skutki.ts";
import { START_CASH } from "./market.ts";
import { isFields, items, itemDone, readSlajdy, slajdyDone, text, zdanieFirmy, type Item, type Values } from "./punkty.ts";
import { readMakieta } from "./makieta.ts";
import { testById, wynikProgu } from "./walidacja.ts";
import { LEKCJE } from "./lekcje.ts";
import { odmiana, zl } from "./format.ts";

export const ileWpisow = (t: TeamView, round: number, key: string) => {
  const b = LEKCJE[round - 1].blocks?.find((x) => x.key === key);
  return b && isFields(b) ? items(b, t.entries[round] ?? {}).filter((it) => itemDone(b, it)).length : 0;
};
const val = (t: TeamView, round: number, block: string, field: string) => text(((t.entries[round] as Values | undefined)?.[block] as Values | undefined)?.[field]);

const potwierdzone = (t: TeamView) => {
  const n = ((t.entries[2]?.rozmowy as Item[] | undefined) ?? []).filter((x) => text(x?.fakt) && x.wynik === "tak").length;
  return n === 0 ? "Nikt nie potwierdził problemu wprost." : `Problem ${n === 1 ? "potwierdziła" : n % 10 >= 2 && n % 10 <= 4 ? "potwierdziły" : "potwierdziło"} ${odmiana(n, "osoba", "osoby", "osób")}.`;
};

/** Propozycja oceny opisowej: same fakty z gry, ułożone stałymi regułami. Ocenia nauczyciel. */
export function propozycja(t: TeamView, round: number): string {
  const out: string[] = [];
  if (round >= 2) {
    const n = ileWpisow(t, 2, "rozmowy");
    out.push(n >= 3 ? `Zespół opisał ${odmiana(n, "rozmowę", "rozmowy", "rozmów")}. ${potwierdzone(t)}` : `Zespół opisał ${n === 0 ? "zero rozmów" : odmiana(n, "rozmowę", "rozmowy", "rozmów")}, mniej niż wymagane trzy.`);
  }
  if (round >= 3) out.push(val(t, 3, "ryzyko", "zalozenie") ? "Wskazał najbardziej ryzykowne założenie swojego pomysłu." : "Nie wskazał założenia, które trzeba sprawdzić.");
  if (round >= 4) {
    const d = val(t, 4, "decyzja", "co");
    const score = wynikProgu(val(t, 4, "plan", "prog"), t.entries[4]?.testy);
    if (score) out.push(`Ustalił granicę przed testami i ${score.reached ? "osiągnął ją" : "jej nie osiągnął"} (za pomysłem: ${score.za} z ${score.all}).`);
    if (d) out.push(`Po testach zdecydował: ${{ dalej: "rozwija pomysł", zmiana: "zmienia pomysł", porzucamy: "porzuca pomysł i bierze inny problem" }[d] ?? d}.`);
  }
  if (t.months.length > 0) {
    const cash = t.months.at(-1)!.after.cash;
    const good = t.months.filter((m) => m.profit > 0).length;
    const auto = t.months.filter((m) => m.auto).length;
    out.push(`Prowadził firmę przez ${odmiana(t.months.length, "miesiąc", "miesiące", "miesięcy")}, z zyskiem w ${good} z nich. Stan konta zmienił się z ${zl(START_CASH)} na ${zl(cash)}.`);
    if (auto > 0) out.push(`W ${odmiana(auto, "rundzie", "rundach", "rundach")} nie zapisał decyzji.`);
  }
  if (round >= 11) out.push(slajdyDone(t.entries[11]?.slajdy) >= 4 ? "Przygotował prezentację opartą na zebranych dowodach." : "Nie ukończył prezentacji.");
  return out.join(" ");
}

/** Tekst certyfikatu: tylko to, co zespół naprawdę zrobił. */
export function osiagniecia(t: TeamView, firm: string): string {
  const talks = ileWpisow(t, 2, "rozmowy"), tests = ileWpisow(t, 4, "testy");
  const did = [talks > 0 && `przeprowadziliśmy ${odmiana(talks, "rozmowę", "rozmowy", "rozmów")} o problemie, który chcieliśmy rozwiązać`, tests > 0 && `sprawdziliśmy prototyp w ${odmiana(tests, "teście", "testach", "testach")}`].filter(Boolean);
  return `W zespole ${t.name} przez sześć miesięcy w grze prowadziliśmy firmę${firm !== t.name ? ` „${firm}”` : ""}.${did.length ? ` Wcześniej ${did.join(" i ")}.` : ""}`;
}

export type KartaPitchu = { id: string; grupa: "Problem" | "Dowody" | "Rozwiązanie" | "Rynek" | "Dalej"; tytul: string; fakt: string; wzor: string };

/** Karty do prezentacji: wyłącznie z tego, co zespół sam zrobił. Zdania dopisuje zespół. */
export function kartyPitchu(t: TeamView): KartaPitchu[] {
  const out: KartaPitchu[] = [];
  const list = (n: number, k: string) => (Array.isArray(t.entries[n]?.[k]) ? (t.entries[n]![k] as Item[]) : []);
  const add = (id: string, grupa: KartaPitchu["grupa"], tytul: string, fakt: string, wzor: string) => out.push({ id, grupa, tytul, fakt, wzor });
  const problem = list(1, "problemy")[Number(val(t, 1, "wybor", "numer")) - 1];
  if (text(problem?.co)) add("problem", "Problem", "Problem", `${text(problem.co).replace(/[.\s]+$/, "")}. Dotyczy: ${text(problem.kto) || "nie podano"}.`, "Kto to jest i co mu się przydarza?");
  const talks = list(2, "rozmowy").filter((r) => text(r?.fakt));
  if (talks.length) add("rozmowy", "Dowody", "Z kim rozmawialiśmy", `${odmiana(talks.length, "rozmowa", "rozmowy", "rozmów")}, ten problem ma: ${talks.filter((r) => r.wynik === "tak").length}.`, "Czego dowiedzieliście się z rozmów?");
  talks.slice(0, 5).forEach((r, i) => add(`cytat-${i + 1}`, "Dowody", "Co usłyszeliśmy", `${text(r.kto) || "Rozmówca"}: „${text(r.fakt)}”`, "Dlaczego to zdanie jest ważne?"));
  list(4, "testy").filter((x) => text(x?.reakcja)).forEach((x, i) => add(`test-${i + 1}`, "Dowody", testById(x.test)?.name ?? "Test", text(x.reakcja), "Co zmieniliście po tym teście?"));
  const line = zdanieFirmy(t.entries[3]);
  if (line) add("pomysl", "Rozwiązanie", "Co proponujemy", line, "Jak to działa, krok po kroku?");
  if (readMakieta(t.entries[3]?.makieta).typ) add("prototyp", "Rozwiązanie", "Nasz prototyp", "Prototyp z rundy 3 pokaże się na slajdzie.", "Na co ma spojrzeć publiczność?");
  const d = val(t, 4, "decyzja", "co");
  if (d) add("decyzja", "Rozwiązanie", "Nasza decyzja", `${{ dalej: "Poszliśmy dalej", zmiana: "Zmieniliśmy pomysł", porzucamy: "Porzuciliśmy pierwszy pomysł" }[d] ?? ""}. ${val(t, 4, "decyzja", "dowod")}`, "Dlaczego właśnie tak?");
  if (t.months.length) {
    const best = [...t.months].sort((x, y) => y.profit - x.profit)[0], worst = [...t.months].sort((x, y) => x.profit - y.profit)[0];
    add("rynek", "Rynek", "Sześć miesięcy na rynku", `Stan konta: ${zl(t.months.at(-1)!.after.cash)}. Miesiące z zyskiem: ${t.months.filter((m) => m.profit > 0).length} z ${t.months.length}.`, "Co pokazuje ten wykres?");
    add("najlepszy", "Rynek", "Najlepszy miesiąc", `Miesiąc ${best.round - 4}: ${zl(best.profit)}, cena ${zl(best.decision.price)}, reklama ${zl(best.decision.ads)}.`, "Co wtedy zadziałało?");
    add("najgorszy", "Rynek", "Najtrudniejszy miesiąc", `Miesiąc ${worst.round - 4}: ${zl(worst.profit)}, cena ${zl(worst.decision.price)}, reklama ${zl(worst.decision.ads)}.`, "Co zrobilibyście dziś inaczej?");
  }
  add("dalej", "Dalej", "Co dalej", "Następny krok po tej grze.", "Co sprawdzilibyście jako pierwsze?");
  add("niewiemy", "Dalej", "Czego jeszcze nie wiemy", "Uczciwy slajd, który budzi zaufanie.", "Jakie pytanie zostało bez odpowiedzi?");
  return out;
}

export function slajdy(t: TeamView, firm: string) {
  const karty = new Map(kartyPitchu(t).map((k) => [k.id, k]));
  const chosen = readSlajdy(t.entries[11]?.slajdy).flatMap((s) => {
    const k = karty.get(s.id);
    return k ? [{ id: s.id, title: k.tytul, body: s.t.trim(), fact: k.fakt, cover: false }] : [];
  });
  return [{ id: "okladka", title: firm, body: zdanieFirmy(t.entries[3]) || `Zespół ${t.name}`, fact: "", cover: true }, ...chosen];
}

/** To samo dla krótszych gier: tylko fakty z decyzji zespołu. */
export function propozycjaGry(t: TeamView, gra: "pieniadze" | "praca"): string {
  if (!t.skutki.length) return "";
  const d = t.skutki.filter((w) => w.max > 0), pkt = d.reduce((s, w) => s + w.pkt, 0), max = d.reduce((s, w) => s + w.max, 0);
  const bez = t.skutki.filter((w) => !t.entries[w.round]).length;
  return [
    `Zespół zdobył ${t.evidence} pkt za zadania i ${pkt} z ${max} pkt za decyzje.`,
    gra === "pieniadze" ? `Konto Mai zmieniło się z ${zl(START_MAI)} na ${zl(t.skutki.at(-1)!.konto)}.` : `Ostatnia decyzja dla Kuby: ${t.skutki.at(-1)!.zdarzenia[0].t.replace(/[.„”]/g, "").toLowerCase()}.`,
    bez > 0 && `W ${odmiana(bez, "lekcji", "lekcjach", "lekcjach")} zespół nic nie zapisał.`,
  ].filter(Boolean).join(" ");
}
export const osiagnieciaGry = (t: TeamView, gra: "pieniadze" | "praca") => gra === "pieniadze"
  ? `W zespole ${t.name} przez sześć miesięcy w grze prowadziliśmy budżet Mai: od pierwszej pensji, przez pożyczkę i podatki, po oszczędności i ubezpieczenie.`
  : `W zespole ${t.name} pomogliśmy Kubie przejść w grze drogę do pierwszej pracy: od celu i CV, przez rozmowę, po umowę.`;

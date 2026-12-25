import { ETAPY, GRANICA, PRAWA, ZRODLA, wzorD } from "./dopasuj.ts";
import { db, tx } from "./db.ts";
import { GRY, ostatnia, type GraId } from "./gry.ts";
import type { Krok } from "./gry/typy.ts";
import { closeRound, createClass, getClass, joinTeam, getTeam, saveDecision, saveWork, startRound, vote } from "./gra.ts";

/** Klasa pokazowa: pięć wymyślonych zespołów w wybranym momencie gry. */
type Demo = {
  name: string; biz: string; who: string; problem: string; firm: string; line: [string, string, string]; typ: string; talks: number;
  plan: { price: number; ads: number; quality: number; people: number; choice: "a" | "b" };
};
const DEMO: Demo[] = [
  { name: "Trasa", biz: "aplikacja", who: "uczniowie klas pierwszych", problem: "Pierwszaki gubią się w szkole i spóźniają się na lekcje przez pierwsze tygodnie.", firm: "Trasa", line: ["pierwszakom", "trafić do sali na czas", "prostej mapie szkoły w telefonie"], typ: "aplikacja", talks: 5, plan: { price: 18, ads: 3500, quality: 2500, people: 2, choice: "a" } },
  { name: "Drugie Śniadanie", biz: "lokal", who: "uczniowie dojeżdżający autobusem", problem: "Kto dojeżdża, wychodzi z domu o szóstej i do południa nie ma co zjeść.", firm: "Bułka o Ósmej", line: ["dojeżdżającym", "zjeść coś normalnego przed lekcjami", "zamówieniom z wieczora"], typ: "menu", talks: 4, plan: { price: 34, ads: 2000, quality: 2000, people: 2, choice: "a" } },
  { name: "Łańcuch", biz: "usluga", who: "osoby jeżdżące rowerem do szkoły", problem: "Zepsuty rower stoi tygodniami, bo do serwisu jest daleko i trzeba czekać.", firm: "Łańcuch", line: ["rowerzystom", "wrócić na drogę tego samego dnia", "naprawie przy szkole"], typ: "ulotka", talks: 3, plan: { price: 105, ads: 1500, quality: 1000, people: 2, choice: "b" } },
  { name: "Pudełko", biz: "produkt", who: "rodzeństwo dzielące pokój", problem: "W małym pokoju dwie osoby nie mają gdzie schować swoich rzeczy.", firm: "Pudełko", line: ["rodzeństwu", "podzielić mały pokój", "składanym skrzynkom z tektury"], typ: "opakowanie", talks: 3, plan: { price: 55, ads: 4000, quality: 1500, people: 3, choice: "a" } },
  { name: "Cisza", biz: "usluga", who: "maturzyści mieszkający w bloku", problem: "Przed maturą nie ma gdzie uczyć się w ciszy, bo biblioteka zamyka się o szesnastej.", firm: "Cisza", line: ["maturzystom", "uczyć się wieczorem w ciszy", "dyżurom w pustych salach"], typ: "papier", talks: 2, plan: { price: 150, ads: 500, quality: 0, people: 3, choice: "b" } },
];

const FACTS = ["W zeszłym tygodniu zdarzyło się to dwa razy, za każdym razem dzwoniła do kogoś po pomoc.", "Próbuje sobie radzić sama, ale traci na to około pół godziny dziennie.", "Mówi, że przyzwyczaiła się i już nie zwraca na to uwagi.", "Zapłaciła komuś za pomoc 20 zł, bo nie miała czasu.", "Pamięta tylko jeden taki dzień, we wrześniu."];
const PEOPLE = ["uczennica klasy pierwszej", "uczeń klasy trzeciej, dojeżdża", "nauczycielka", "starsza siostra osoby z zespołu", "sąsiad z bloku"];

const SIGNS = ["czas,nerwy", "czas,sam", "nerwy", "placi,czas", "niewazne"].map((x) => (x === "niewazne" ? "obojetne" : x));
const ANSWERS = ["tak", "tak", "troche", "tak", "nie"];
const MOCK: Record<string, (d: Demo) => { typ: string; klocki: { k: string; t: string }[]; opis: string }> = {
  aplikacja: (d) => ({ typ: "aplikacja", opis: "", klocki: [{ k: "naglowek", t: d.firm }, { k: "pole", t: "Której sali szukasz?" }, { k: "obrazek", t: "mapa" }, { k: "tekst", t: "Sala 214: drugie piętro, w lewo" }, { k: "przycisk", t: "Prowadź mnie" }] }),
  menu: (d) => ({ typ: "menu", opis: "", klocki: [{ k: "naglowek", t: d.firm }, { k: "obrazek", t: "jedzenie" }, { k: "pozycja", t: "Bułka z jajkiem, 11 zł" }, { k: "pozycja", t: "Owsianka, 9 zł" }, { k: "tekst", t: "Zamów do 21:00, odbierz o 7:45" }] }),
  ulotka: (d) => ({ typ: "ulotka", opis: "", klocki: [{ k: "naglowek", t: d.firm }, { k: "obrazek", t: "rower" }, { k: "tekst", t: "Naprawa, gdy Ty jesteś na lekcjach" }, { k: "lista", t: "Dętka i hamulce od ręki" }, { k: "cena", t: "od 35 zł" }] }),
  opakowanie: (d) => ({ typ: "opakowanie", opis: "", klocki: [{ k: "naglowek", t: d.firm }, { k: "obrazek", t: "pudełko" }, { k: "tekst", t: "Składasz w dwie minuty, bez kleju" }, { k: "odznaka", t: "4 sztuki" }, { k: "cena", t: "59 zł" }] }),
  papier: () => ({ typ: "papier", opis: "Grafik dyżurów na dużej kartce i bilet do pustej sali.", klocki: [] }),
};

const MISJE_DEMO: Record<number, (i: number) => Record<string, string>> = {
  5: (i) => ({ ceny: "", cel: String(36000 + i * 3000), smart: `konto,szesc,${i % 2 ? "sprzet" : "pensje"}` }),
  6: (i) => ({ kanal: ["probka", "plakaty", "polecenia", "filmy", "filmy"][i], haslo: ["Trafisz do sali, zanim zadzwoni", "Śniadanie czeka przy szatni", "Rower naprawiony, zanim skończysz lekcje", "Twoja połowa pokoju w dwie minuty", "Cisza do dwudziestej"][i], plan: "ca1,pb2,wa4,ka5,la6", etapy: wzorD(ETAPY) }),
  7: (i) => ({ szkolenie: ["tempo", "tempo", "obsluga", "jakosc", "brak"][i], zrodla: wzorD(ZRODLA), finanse: ["wlasne", "raty", "wlasne", "inwestor", "nie"][i] }),
  8: () => ({}), 9: (i) => ({ tarcze: ["awaria", "awaria,choroba", "", "awaria,choroba,kradziez", ""][i], gotowe: "tak" }), 10: () => ({ najlepszy: "7", najgorszy: "5", granica: wzorD(GRANICA) }),
};

export function createDemo(rounds: number) {
  const { code, token } = createClass("Klasa pokazowa", "pokaz-" + Math.random().toString(36).slice(2, 10));
  const row = () => getClass(code)!;
  const keys = DEMO.map((d) => joinTeam(code, d.name, 4));
  const last = Math.min(12, Math.max(1, rounds));
  for (let n = 1; n <= last; n++) {
    startRound(row());
    DEMO.forEach((d, i) => {
      const key = keys[i];
      if (n === last && i === 4) return; // jeden zespół zawsze „utknął”
      if (n === 1) saveWork(key, 1, { problemy: [{ miejsce: "Korytarz", co: d.problem, kto: d.who, czesto: "4.5", boli: "4" }, { miejsce: "Sklepik", co: "Na długiej przerwie jest taka kolejka, że wielu nic nie kupi.", kto: "osoby bez śniadania", czesto: "5", boli: "2" }, { miejsce: "Biurko", co: "Notatki po chorobie trzeba zbierać od pięciu różnych osób.", kto: "osoby wracające po chorobie", czesto: "1.5", boli: "4" }], wybor: { numer: i === 3 ? "3" : "1", dlaczego: "Znamy osobiście kilka osób, które mają ten problem." } });
      if (n === 2) saveWork(key, 2, { trening: { t1: "b", t2: "a", t3: "b", t4: "a" }, rozmowy: FACTS.slice(0, d.talks).map((f, k) => ({ kto: PEOPLE[k], fakt: f, znaki: SIGNS[k], wynik: i === 2 ? "tak" : ANSWERS[k] })) });
      if (n === 3) saveWork(key, 3, { rozwiazanie: { nazwa: d.firm, komu: d.line[0], czym: d.line[1], jak: d.line[2] }, ryzyko: { zalozenie: ["nawyk", "cena", "zaufanie", "zrozumieja", "potrzeba"][i], znak: "Po tygodniu ludzie wracają do starego sposobu." }, makieta: MOCK[d.typ](d), prawa: Object.fromEntries(PRAWA.karty.map((k, x) => [`p${x + 1}`, k.good])) });
      if (n === 4) saveWork(key, 4, { plan: { prog: "66" }, testy: [{ test: "cisza", reakcja: "Od razu padło pytanie, co się stanie, gdy coś się zepsuje.", strona: i === 0 ? "za" : "przeciw" }, { test: "zadanie", reakcja: "Udało się za drugim razem, pierwszy krok był niewidoczny.", strona: "za" }, { test: "lista", reakcja: "Trzy osoby na pięć chcą spróbować jutro.", strona: i === 3 ? "przeciw" : "za" }], rada: { p1: "dowod", p2: "przeczucie", p3: i === 0 ? "dowod" : "niewiemy" }, decyzja: { co: i === 1 ? "zmiana" : "dalej", plan: "Zaczynamy od jednej, najprostszej wersji.", dowod: "Trzy osoby same zapytały, kiedy będzie można spróbować.", nowy: `${d.firm}: ${d.line[2]}` } });
      if (n >= 5 && n <= 10) saveDecision(key, n, { ...d.plan, ads: d.plan.ads + (n % 3) * 300, biz: d.biz, misja: MISJE_DEMO[n](i) } as never);
      if (n === 11) saveWork(key, 11, { pitch: { nazwa: d.firm }, slajdy: [{ id: "problem", t: "To się dzieje codziennie, a nikt się tym nie zajmuje." }, { id: "cytat-1", t: "Po tym zdaniu wiedzieliśmy, że problem jest prawdziwy." }, { id: "prototyp", t: "Najważniejsza jest pierwsza rzecz, którą widać." }, { id: "rynek", t: "Reklama od początku pomogła, a cenę zmienialiśmy za rzadko." }, { id: "dalej", t: "Pokażemy prototyp dziesięciu kolejnym osobom." }] });
      if (n === 12) {
        const ids = keys.map((k) => getTeam(k)!.team.id);
        vote(key, [ids[(i + 1) % 5], ids[i === 0 ? 2 : 0]]);
      }
    });
    if (n < last) closeRound(row());
  }
  // Daty rozkładamy co tydzień, żeby raport wyglądał jak po prawdziwych lekcjach.
  tx(() => {
    const id = row().id;
    for (let n = 1; n < last; n++) {
      const at = Date.now() - (last - n) * 7 * 86_400_000;
      db().prepare("update rounds set started_at = ?, closed_at = ? where class_id = ? and round = ?").run(at, at + 45 * 60_000, id, n);
    }
  });
  return { code, token };
}

/** „7” to gra o firmie, „p3” pieniądze, „r2” praca. */
export function pokazowa(v: string) {
  const m = /^([pr]?)(\d{1,2})$/.exec(v), n = m ? Number(m[2]) : 2;
  return m?.[1] ? createDemoGry(m[1] === "p" ? "pieniadze" : "praca", n) : createDemo(n);
}

const PODZIALY: Record<string, number[][]> = {
  budzet: [[1700, 800, 190, 700, 500], [1700, 900, 190, 1100, 0], [1700, 800, 190, 0, 1200], [1700, 600, 190, 900, 500], [1700, 850, 190, 850, 300]],
  portfel: [[1000, 3000, 3000, 3000], [10000, 0, 0, 0], [0, 0, 0, 10000], [500, 5000, 4500, 0], [2000, 2000, 2000, 4000]],
};
function wpis(k: Krok, i: number): Record<string, string> {
  if (k.kind === "karty") return { ...Object.fromEntries(k.z.karty.map((c, x) => [`k${x + 1}`, c.good])), bledy: i % 2 ? "k2,k3" : "" };
  if (k.kind === "licz") return Object.fromEntries(k.pola.map((p) => [p.key, String(p.wynik)]));
  if (k.kind === "podzial") return Object.fromEntries(k.pola.map((p, x) => [p.key, String(PODZIALY[k.key][i % 5][x])]));
  return { w: k.wiele ? ["oc", "oc,nnw", "telefon", "nic", "oc,telefon"][i % 5] : k.opcje[i % k.opcje.length].id };
}
export function createDemoGry(gra: Exclude<GraId, "firma">, rounds: number) {
  const { code, token } = createClass("Klasa pokazowa", "pokaz-" + Math.random().toString(36).slice(2, 10), "lo", false, gra);
  const row = () => getClass(code)!;
  const keys = DEMO.map((d) => joinTeam(code, d.name, 4));
  const last = Math.min(ostatnia(gra), Math.max(1, rounds));
  for (let n = 1; n <= last; n++) {
    startRound(row());
    const kroki = GRY[gra].lekcje[n - 1].kroki!;
    keys.forEach((key, i) => { if (!(n === last && i === 4)) saveWork(key, n, Object.fromEntries(kroki.map((k) => [k.key, wpis(k, i)]))); });
    if (n < last) closeRound(row());
  }
  return { code, token };
}

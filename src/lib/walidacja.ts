/**
 * Metody walidacji wbudowane w grę: pytanie o fakty zamiast opinii,
 * najbardziej ryzykowne założenie, próg ustalony przed testem, siła dowodu
 * i trudne pytania z trzech stron. Wszystko to stałe reguły. Nie ma tu AI:
 * program nie ocenia ucznia, nie pisze za niego i nigdzie nic nie wysyła.
 * Teksty własne; źródła inspiracji opisuje docs/WALIDACJA.md.
 */
import type { Values } from "./punkty.ts";

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/* ---------- trening rozmowy ---------- */
type Opcja = { q: string; odp: string; uwaga: string };
export const TRENING: { good: "a" | "b"; a: Opcja; b: Opcja }[] = [
  {
    good: "b",
    a: { q: "Czy chciałabyś aplikację z notatkami?", odp: "Jasne, super pomysł!", uwaga: "Miło, ale to nic nie znaczy. Tak odpowiada prawie każdy, żeby nie zrobić przykrości." },
    b: { q: "Co zrobiłaś, gdy ostatnio wróciłaś po chorobie?", odp: "Pisałam do pięciu osób. Dwie wysłały zdjęcia, ale nie dało się ich przeczytać.", uwaga: "Pytacie o coś, co się wydarzyło. Tego nie trzeba zgadywać." },
  },
  {
    good: "a",
    a: { q: "Ile czasu Ci to zajęło?", odp: "Cały wieczór. A i tak brakowało mi matematyki.", uwaga: "Macie konkret, który można porównać z innymi osobami." },
    b: { q: "To bardzo denerwujące, prawda?", odp: "No… chyba tak.", uwaga: "Podsunęliście odpowiedź. Ola tylko się zgodziła." },
  },
  {
    good: "b",
    a: { q: "Ile byś zapłaciła za taką aplikację?", odp: "Nie wiem, może 50 zł?", uwaga: "To liczba z powietrza. Nikt nie płaci w wyobraźni." },
    b: { q: "Czy próbowałaś to jakoś rozwiązać?", odp: "Raz dałam koledze 20 zł, żeby mi wszystko przepisał.", uwaga: "Ktoś już za to zapłacił. To jeden z najmocniejszych dowodów." },
  },
  {
    good: "a",
    a: { q: "Opowiedz o tym więcej.", odp: "W sumie najgorsze było to, że nie wiedziałam, co w ogóle przegapiłam.", uwaga: "Najważniejsze rzeczy ludzie mówią, gdy da się im dokończyć." },
    b: { q: "A gdyby aplikacja robiła też quizy?", odp: "Fajnie, może być.", uwaga: "Zaczęliście sprzedawać. Rozmowa o problemie właśnie się skończyła." },
  },
];

/** Sprawdza pytanie po słowach, które zwykle psują rozmowę. Podpowiada, nie poprawia. */
export function sprawdzPytanie(raw: string): { ok: boolean; uwagi: string[] } | null {
  const q = raw.toLowerCase().trim();
  if (q.length < 8) return null;
  const uwagi: string[] = [];
  if (/(kupisz|zapłacisz|gdyby|(kupił|zapłacił|chciał|używał|skorzystał|dał|wydał|wolał|polecił|korzystał)[aioey]*by)/.test(q)) uwagi.push("Pyta o to, co ktoś by zrobił. Zapytajcie, co już zrobił.");
  if (/(co sądzisz|co myślisz|podoba|uważasz|czy to dobry|fajn|świetn)/.test(q)) uwagi.push("Pyta o opinię. Zapytajcie o konkretną sytuację.");
  if (/(prawda\s*\?|nie sądzisz|chyba|na pewno|zgadzasz się)/.test(q)) uwagi.push("Podsuwa odpowiedź. Zostawcie rozmówcy miejsce na „nie”.");
  if (/(nasz|pomysł)/.test(q)) uwagi.push("Zdradza Wasz pomysł. Najpierw porozmawiajcie o problemie.");
  if (uwagi.length === 0 && /^czy\b/.test(q)) uwagi.push("Da się odpowiedzieć „tak” albo „nie”. Spróbujcie zacząć od: kiedy, jak, co wtedy.");
  return { ok: uwagi.length === 0, uwagi };
}

/* ---------- testy, żetony i waga ---------- */
export const ZETONY = 10;
export type Test = { id: string; name: string; cost: number; power: 1 | 2 | 3; how: string };
export const TESTY: Test[] = [
  { id: "ankieta", name: "Szybka ankieta", cost: 1, power: 1, how: "Zapytajcie pięć osób, czy by z tego skorzystały. Tanio, ale to tylko deklaracje." },
  { id: "cisza", name: "Pokaż i milcz", cost: 2, power: 2, how: "Dajcie prototyp do ręki i przez minutę nic nie mówcie. Co ta osoba zrobi najpierw?" },
  { id: "wydatek", name: "Ile to dziś kosztuje", cost: 4, power: 3, how: "Zapytajcie, ile czasu albo pieniędzy ktoś ostatnio na to wydał." },
  { id: "zadanie", name: "Zadanie do wykonania", cost: 2, power: 2, how: "Poproście o załatwienie jednej sprawy za pomocą prototypu. Sprawdzicie, czy jest zrozumiały. Nie dowiecie się jeszcze, czy ktoś zapłaci." },
  { id: "lista", name: "Lista chętnych", cost: 3, power: 2, how: "Zapytajcie, kto umówi się z Wami na próbę w konkretnym dniu. Umówiony termin znaczy więcej niż pochwała." },
];
export const testById = (id: unknown) => TESTY.find((t) => t.id === id);
export const SILA = { 1: "słaby dowód", 2: "średni dowód", 3: "mocny dowód" } as const;

export type Ciezarek = { id: string; text: string; side: "za" | "przeciw"; power: number; from: string };
type Item = Record<string, string>;
const list = (v: unknown): Item[] => (Array.isArray(v) ? (v as Item[]) : []);

export function ciezarki(rozmowy: unknown, testy: unknown): Ciezarek[] {
  const out: Ciezarek[] = [];
  list(rozmowy).forEach((r, i) => {
    if (str(r?.fakt) && (r.wynik === "tak" || r.wynik === "nie")) {
      // Kto już płaci za obejście problemu, daje mocniejszy dowód niż ten, kto tylko narzeka.
      const pays = str(r.znaki).split(",").includes("placi");
      out.push({ id: `r${i}`, text: r.fakt, side: r.wynik === "tak" ? "za" : "przeciw", power: pays && r.wynik === "tak" ? 2 : 1, from: `Rozmowa ${i + 1}` });
    }
  });
  list(testy).forEach((t, i) => {
    const def = testById(t?.test);
    if (def && str(t.reakcja) && (t.strona === "za" || t.strona === "przeciw")) out.push({ id: `t${i}`, text: t.reakcja, side: t.strona, power: def.power, from: def.name });
  });
  return out;
}
export const suma = (c: Ciezarek[], side: "za" | "przeciw") => c.filter((x) => x.side === side).reduce((s, x) => s + x.power, 0);

/** Czy testy przekroczyły próg, który zespół ustalił sobie wcześniej. */
export function wynikProgu(prog: unknown, testy: unknown): { reached: boolean; za: number; all: number } | null {
  const done = list(testy).filter((t) => str(t?.reakcja) && (t.strona === "za" || t.strona === "przeciw"));
  if (!str(prog) || done.length === 0) return null;
  const za = done.filter((t) => t.strona === "za").length;
  return { reached: (100 * za) / done.length >= Number(prog), za, all: done.length };
}

/* ---------- trudne pytania ---------- */
export const ODPOWIEDZI_RADY = [
  { value: "dowod", label: "Mamy na to dowód" },
  { value: "przeczucie", label: "Mamy przeczucie" },
  { value: "niewiemy", label: "Jeszcze nie wiemy" },
];

/** Pytania dobiera się do tego, co zespół sam zebrał. Odpowiedzi nie podpowiadamy. */
export function pytaniaRady(entries: Record<number, Values>): string[] {
  const talks = list(entries[2]?.rozmowy).filter((r) => str(r?.fakt));
  const no = talks.find((r) => r.wynik === "nie");
  const allYes = talks.length > 0 && talks.every((r) => r.wynik === "tak");
  const pays = talks.some((r) => str(r.znaki).split(",").includes("placi"));
  const own = talks.some((r) => str(r.znaki).split(",").includes("sam"));
  return [
    no ? `Usłyszeliście: „${str(no.fakt)}” Co z ludźmi, którzy myślą tak samo?`
      : allYes ? "Wszyscy powiedzieli Wam „tak”. Kogo jeszcze nie zapytaliście?"
      : talks.length === 0 ? "Skąd wiecie, że w ogóle mam ten problem?"
      : "Ostatnio jakoś sobie poradziłem. Dlaczego następnym razem mam wybrać Was?",
    own ? "Część osób radzi sobie dziś po swojemu. W czym jesteście lepsi od tego?" : "Jutro skopiujemy Wasz pomysł. Co wiecie o klientach, czego my nie wiemy?",
    pays ? "Ktoś już za to płaci. Czy to wystarczy, żeby pokryć Wasze koszty?" : "Żaden rozmówca dziś za to nie płaci. Skąd wiecie, że zacznie?",
  ];
}

/* ---------- sygnały dla nauczyciela ---------- */
/** Jedno, najwyżej dwa pytania, które warto zadać zespołowi. Bez oceny i bez punktów. */
/** „aaaaaaaa”, „asdfghjkl”: długie, ale bez słów. Punktów nie odejmujemy, decyduje nauczyciel. */
export const przypadkowy = (v: string) => v.trim().length >= 12 && (new Set(v.toLowerCase().replace(/[^a-ząćęłńóśźż]/g, "")).size < 5 || !/\s/.test(v.trim()));

export function sygnaly(entries: Record<number, Values>, round: number): string[] {
  const out: string[] = [];
  const talks = list(entries[2]?.rozmowy).filter((r) => str(r?.fakt) && str(r?.wynik));
  const decision = entries[4]?.decyzja as Item | undefined;
  const wpisy = [...list(entries[1]?.problemy).map((p) => str(p?.co)), ...talks.map((r) => str(r.fakt)), ...list(entries[4]?.testy).map((t) => str(t?.reakcja))];
  if (wpisy.some(przypadkowy)) out.push("Jeden z wpisów wygląda na przypadkowe znaki. Zajrzyj do odpowiedzi.");
  if (round >= 4 && decision?.co) {
    const score = wynikProgu((entries[4]?.plan as Item | undefined)?.prog, entries[4]?.testy);
    if (score && !score.reached && decision.co === "dalej") out.push("Idą dalej, choć nie osiągnęli własnej granicy. Zapytaj, co ich przekonało.");
    if (score?.reached && decision.co === "porzucamy") out.push("Porzucają pomysł, choć testy przekroczyły ich granicę. Zapytaj, dlaczego.");
  }
  if (round >= 4) {
    const rada = Object.values((entries[4]?.rada as Item | undefined) ?? {});
    if (rada.length === 3 && rada.every((v) => v === "dowod")) out.push("Na każde trudne pytanie mają dowód. Poproś, żeby pokazali jeden z nich.");
  }
  if (round >= 2 && talks.length >= 3 && talks.every((r) => r.wynik === "tak")) out.push("Wszystkie rozmowy są na „tak”. Zapytaj, kto miałby powód powiedzieć „nie”.");
  if (round >= 2 && talks.length >= 3 && talks.every((r) => r.wynik === "nie")) out.push("Nikt z rozmówców nie ma tego problemu. Zapytaj, czy zmieniają problem.");
  if (round >= 1) {
    const problems = list(entries[1]?.problemy);
    const chosen = problems[Number((entries[1]?.wybor as Item | undefined)?.numer) - 1];
    const force = (p?: Item) => Number(p?.czesto || 0) * Number(p?.boli || 0);
    if (chosen && problems.some((p) => force(p) >= force(chosen) + 8)) out.push("Wybrali problem, który sami ocenili jako słabszy. Zapytaj o powód.");
  }
  return out.slice(0, 2);
}

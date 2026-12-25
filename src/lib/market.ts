/**
 * Silnik rynku. Czyste funkcje bez losowania i bez AI: te same decyzje dają
 * zawsze ten sam wynik, a nauczyciel może policzyć go z klasą na tablicy.
 *
 *   klienci = baza × cena × reklama × jakość × opinia × wydarzenie
 *   sprzedaż = mniejsza z liczb: klienci, ilu zdążymy obsłużyć
 *   wynik = przychód − koszty
 *
 * Liczby dobrane skryptem `npm run balans`. To uproszczona gra, nie prognoza.
 */
import { ETAPY, GRANICA, ZRODLA, czytajPlan, gotoweD, ocenPlan, smartDone } from "./dopasuj.ts";

type Kind = "usluga" | "produkt" | "aplikacja" | "lokal";
export type BizId = Kind | "fryzjer" | "warsztat" | "cukiernia" | "bistro" | "sklep" | "transport";

export type Biz = {
  id: BizId;
  kind: Kind; // rodzaj, od którego zależą zasady rynku i kanały reklamy
  name: string;
  examples: string;
  unit: string;
  price: number; // typowa cena na rynku
  base: number; // klienci w miesiącu przy typowej cenie i bez reklamy
  elasticity: number; // jak mocno klienci reagują na cenę
  varCost: number; // koszt jednej sprzedaży
  fixed: number; // stałe koszty miesiąca
  wage: number; // pełny koszt jednej osoby dla firmy; nie niżej niż przy płacy minimalnej (ok. 5960 zł w 2027)
  capacity: number; // ilu klientów obsłuży jedna osoba
  adMax: number;
  adScale: number;
  par: number; // solidny wynik po 6 miesiącach = 30 z 40 punktów
  qualityLabel: string;
};

const PODSTAWOWE: Record<Kind, Biz> = {
  usluga: {
    id: "usluga", kind: "usluga", name: "Usługa", examples: "korepetycje, naprawa rowerów, opieka nad psami",
    unit: "zlecenie", price: 90, base: 225, elasticity: 1.75, varCost: 14, fixed: 2600, wage: 6000,
    capacity: 125, adMax: 0.8, adScale: 2600, par: 30000, qualityLabel: "Szkolenia i sprzęt",
  },
  produkt: {
    id: "produkt", kind: "produkt", name: "Produkt", examples: "gadżet, kosmetyk, ubranie, gra planszowa",
    unit: "sztuka", price: 70, base: 330, elasticity: 1.9, varCost: 27, fixed: 2400, wage: 6000,
    capacity: 260, adMax: 1.0, adScale: 3000, par: 38000, qualityLabel: "Lepsze materiały i projekt",
  },
  aplikacja: {
    id: "aplikacja", kind: "aplikacja", name: "Aplikacja", examples: "aplikacja do nauki, planer, platforma dla klubu; sklep z aplikacjami bierze część ceny",
    unit: "abonament", price: 20, base: 920, elasticity: 2.0, varCost: 4, fixed: 5000, wage: 8000,
    capacity: 1100, adMax: 1.2, adScale: 3600, par: 40000, qualityLabel: "Rozwój aplikacji",
  },
  lokal: {
    id: "lokal", kind: "lokal", name: "Lokal", examples: "kawiarnia, food truck, świetlica z grami",
    unit: "rachunek", price: 28, base: 1000, elasticity: 1.7, varCost: 9, fixed: 4400, wage: 6000,
    capacity: 520, adMax: 0.6, adScale: 2400, par: 36000, qualityLabel: "Wystrój i jakość menu",
  },
};

/**
 * Branża to ten sam rynek w innej skali: cena i koszt sprzedaży × k, klienci
 * i wydajność ÷ k. Obroty zostają podobne, więc żadna branża nie ma łatwiej.
 */
function branza(id: BizId, kind: Kind, price: number, name: string, examples: string, unit: string, qualityLabel: string): Biz {
  const b = PODSTAWOWE[kind], k = price / b.price;
  return { ...b, id, name, examples, unit, qualityLabel, price, varCost: Math.round(b.varCost * k), base: Math.round(b.base / k), capacity: Math.round(b.capacity / k) };
}
export const BIZ: Record<BizId, Biz> = {
  ...PODSTAWOWE,
  fryzjer: branza("fryzjer", "usluga", 80, "Salon fryzjerski", "strzyżenie, koloryzacja, barber", "wizyta", "Kursy i kosmetyki"),
  warsztat: branza("warsztat", "usluga", 320, "Warsztat samochodowy", "naprawy, przeglądy, opony; części płaci klient osobno", "naprawa", "Narzędzia i kursy"),
  transport: branza("transport", "usluga", 240, "Transport i przeprowadzki", "dowóz towaru, przeprowadzki, kurier", "kurs", "Lepszy samochód i zabezpieczenie ładunku"),
  cukiernia: branza("cukiernia", "lokal", 35, "Cukiernia", "ciasta, torty na zamówienie, lody", "rachunek", "Lepsze składniki i wystrój"),
  bistro: branza("bistro", "lokal", 40, "Bistro", "obiady, food truck, catering", "rachunek", "Lepsze produkty i wystrój"),
  sklep: branza("sklep", "produkt", 45, "Sklep", "odzieżowy, z upominkami, internetowy", "zakupy", "Lepszy towar i ekspozycja"),
};
export const isBiz = (v: unknown): v is BizId => typeof v === "string" && Object.hasOwn(BIZ, v);

export const START_CASH = 20000;
/** 1% miesięcznie, około 12% rocznie: poniżej ustawowego maksimum (14,5% w 2026 r.). */
export const ODSETKI = 0.01;
export const MARKET_ROUNDS = [5, 6, 7, 8, 9, 10] as const;

export type Decision = {
  price: number;
  ads: number;
  quality: number;
  people: number;
  choice?: "a" | "b" | null;
  misja?: Misja;
};
/** Odpowiedzi z misji rundy: same krótkie teksty, znaczenie zależy od rundy. */
export type Misja = Record<string, string>;

export type MarketEvent = {
  id: string;
  title: string;
  text: string;
  demand?: number;
  ads?: number;
  varCost?: number;
  wage?: number;
  elasticity?: number;
};

const CALM: MarketEvent = {
  id: "spokoj", title: "Otwarcie", text: "Spokojny miesiąc. Klienci dopiero Was poznają.",
};

export const EVENTS: MarketEvent[] = [
  { id: "sezon", title: "Szczyt sezonu", text: "Klientów na rynku jest o połowę więcej. Sprawdźcie, czy zdążycie ich obsłużyć.", demand: 1.5 },
  { id: "konkurent", title: "Nowy konkurent", text: "Obok otworzyła się tańsza firma. Klienci mocniej porównują ceny.", elasticity: 1.2, demand: 0.9 },
  { id: "koszty", title: "Drożeją dostawy", text: "Koszt jednej sprzedaży rośnie o połowę. Policzcie, ile teraz zostaje z jednej sprzedaży.", varCost: 1.5 },
  { id: "moda", title: "Temat jest modny", text: "Ludzie chętniej zauważają takie firmy. Reklama działa w tym miesiącu prawie dwa razy mocniej.", ads: 1.9 },
  { id: "place", title: "Brakuje rąk do pracy", text: "W tym miesiącu płacicie za nadgodziny i zastępstwa. Jedna osoba kosztuje o 30% więcej.", wage: 1.3 },
];

export type Dilemma = {
  round: number;
  title: string;
  text: string;
  ukryty?: boolean; // skutek dla sprzedaży poznajemy dopiero na koniec miesiąca
  a: { label: string; now: string; effect: string; demand?: number; cost?: number; rep?: number; varCost?: number };
  b: { label: string; now: string; effect: string; demand?: number; cost?: number; rep?: number; varCost?: number };
};

export const DILEMMAS: Dilemma[] = [
  {
    round: 7, title: "Wadliwe zamówienia",
    text: "Kilku klientów dostało coś z wadą, ale jeszcze tego nie zauważyli. Mają prawo do reklamacji. Przy rzeczach klient może żądać naprawy albo wymiany. Gdy to się nie uda, może żądać obniżki ceny albo zwrotu pieniędzy. Przy usługach i aplikacjach zasady są trochę inne, ale reklamować też można.",
    a: { label: "Piszemy do nich sami i naprawiamy", now: "Koszt: 1200 zł.", effect: "Naprawiliście wady, zanim ktoś się zdenerwował. Opinia o firmie wzrosła.", cost: 1200, rep: 0.09 },
    b: { label: "Czekamy, aż ktoś się zgłosi", now: "Teraz nic nie płacicie.", effect: "Sprawa się wydała. Klienci i tak mogli złożyć reklamację, a opinia mocno spadła.", rep: -0.14 },
  },
  {
    round: 9, title: "Oferta fałszywych opinii",
    text: "Ktoś proponuje 200 wymyślonych pięciogwiazdkowych opinii za 500 zł.",
    a: { label: "Odmawiamy i prosimy o opinie prawdziwych klientów", now: "Nic nie kosztuje.", effect: "Przyszło kilka prawdziwych opinii. Rosną powoli, ale zostają.", rep: 0.05 },
    b: { label: "Kupujemy", now: "Koszt: 500 zł. W tym miesiącu 15% więcej klientów.", effect: "Portal wykrył oszustwo i usunął opinie. Kupowanie fałszywych opinii jest w Polsce zakazane, a firmie grozi za to kara. Opinia mocno spadła.", cost: 500, demand: 1.15, rep: -0.24 },
  },
  {
    round: 10, title: "Tańszy dostawca", ukryty: true,
    text: "Nowy dostawca jest o 20% tańszy, ale nie chce powiedzieć, w jakich warunkach pracują jego ludzie. Odpowiedzialna firma pyta też, komu szkodzi jej oszczędność.",
    a: { label: "Zostajemy przy sprawdzonym dostawcy", now: "Koszty bez zmian.", effect: "Klienci pytali, skąd macie towar, i dostali jasną odpowiedź. Chętnych było o 6% więcej.", demand: 1.06, rep: 0.04 },
    b: { label: "Zmieniamy dostawcę", now: "Koszt jednej sprzedaży spada o 20%.", effect: "Gazeta opisała warunki u dostawcy. Część klientów odeszła, a opinia spadła.", varCost: 0.8, demand: 0.9, rep: -0.12 },
  },
];

export const dilemmaFor = (round: number) => DILEMMAS.find((d) => d.round === round) ?? null;

/** Kolejność wydarzeń zależy od kodu klasy: każda klasa ma wszystkie, w innej kolejności. */
export function eventFor(classCode: string, round: number): MarketEvent {
  if (round <= 5) return CALM;
  let seed = 7;
  for (const ch of classCode) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const order = [...EVENTS];
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = (seed >>> 8) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order[(round - 6) % order.length];
}

export type FirmState = { cash: number; quality: number; rep: number; kanal: string; szkolenie: string; finanse: string };
export const START: FirmState = { cash: START_CASH, quality: 20, rep: 1, kanal: "", szkolenie: "", finanse: "" };

export type MonthResult = {
  round: number;
  auto: boolean; // zespół nie zapisał decyzji — powtórzone poprzednie
  decision: Decision;
  event: MarketEvent;
  factors: { price: number; ads: number; quality: number; rep: number; event: number };
  base: number;
  demand: number;
  unitCost: number;
  zdarzenia: { id: string; name: string; loss: number; covered: boolean }[];
  capacity: number;
  sold: number;
  lost: number;
  revenue: number;
  costs: { variable: number; people: number; fixed: number; ads: number; quality: number; other: number; mission: number; losses: number; interest: number; finance: number; investor: number };
  profit: number;
  before: FirmState;
  after: FirmState;
  breakEven: number | null;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Ile wolno wydać na reklamę i jakość. Firma na minusie nie może się zadłużać bez końca. */
export const budgetFor = (cash: number) => Math.max(2000, Math.floor(cash));

export const PRICE_RANGE = (biz: Biz) => ({ min: Math.ceil(biz.price * 0.4), max: Math.floor(biz.price * 2.5) });
export const MAX_PEOPLE = 12;
export const MAX_SPEND = 10000;

export function defaultDecision(biz: Biz): Decision {
  return { price: biz.price, ads: 0, quality: 0, people: Math.max(1, Math.round(biz.base / biz.capacity)), choice: null };
}

/* ---------- misje rund 5–10 ---------- */
type Fit = Record<Kind, number>;
/** Kanał reklamy: ten sam budżet działa różnie, zależnie od tego, gdzie są klienci. */
export const KANALY: { id: string; name: string; text: string; fit: Fit }[] = [
  { id: "plakaty", name: "Plakaty w okolicy", text: "Widzą je ludzie, którzy mieszkają albo pracują obok.", fit: { usluga: 1.05, produkt: 0.8, aplikacja: 0.7, lokal: 1.25 } },
  { id: "filmy", name: "Krótkie filmy w sieci", text: "Docierają daleko. Najlepiej działa to, co widać w kilka sekund i da się kupić przez internet.", fit: { usluga: 0.85, produkt: 1.25, aplikacja: 1.15, lokal: 0.95 } },
  { id: "polecenia", name: "Zniżka za polecenie", text: "Klient przyprowadza klienta. Ważne tam, gdzie trzeba komuś zaufać.", fit: { usluga: 1.25, produkt: 0.95, aplikacja: 1.05, lokal: 1.0 } },
  { id: "probka", name: "Darmowa próba", text: "Klient sprawdza sam. Opłaca się, gdy próba prawie nic Was nie kosztuje.", fit: { usluga: 0.8, produkt: 0.85, aplikacja: 1.25, lokal: 0.9 } },
];
/** Po szkoleniu „Praca bez przestojów” jedna osoba obsłuży więcej. */
export const tempo = (szkolenie?: string) => (szkolenie === "tempo" ? 1.12 : 1);
export const KOSZT_SZKOLENIA = 800;
export const SZKOLENIA = [
  { id: "tempo", name: "Praca bez przestojów", text: "Każda osoba obsłuży na stałe o 12% klientów więcej." },
  { id: "obsluga", name: "Rozmowa z klientem", text: "Opinia o firmie wzrośnie na koniec miesiąca. Więcej klientów zobaczycie w następnym." },
  { id: "jakosc", name: "Dokładność", text: "Jakość rośnie o 12 punktów, a potem powoli spada." },
];
/**
 * Runda 7: sprzęt za 4000 zł obniża czynsz i rachunki o 1200 zł do końca gry.
 * Za swoje: razem +800 zł. Raty: +400 zł. Inwestor: 25% zysku, więc drożej niż
 * swoje, gdy firma zarobi w cztery miesiące ponad 16 000 zł.
 */
export const SPRZET = { cena: 4000, ulga: 1200, rata: 1100, miesiace: 4, udzial: 0.25 };
export const FINANSE = [
  { id: "wlasne", name: "Za swoje", text: "Płacicie 4000 zł od razu.", po: "Taniej niż na raty. Inwestor wyjdzie taniej tylko przy małym zysku. Ile zostanie na słabszy miesiąc?" },
  { id: "raty", name: "Na raty", text: "Płacicie 1100 zł przez 4 miesiące.", po: "Płacicie więcej, ale pieniądze zostają dziś na koncie. W życiu spłaca się dłużej." },
  { id: "inwestor", name: "Z inwestorem", text: "Nie płacicie nic. Oddajecie 25% zysku z każdego miesiąca do końca gry.", po: "W złym miesiącu nic nie płacicie. W dobrym zapłacicie najwięcej." },
  { id: "nie", name: "Nie kupujemy", text: "Rachunki zostają takie jak dziś.", po: "Też decyzja. Policzcie, ile kosztuje Was czekanie." },
];
export const kupiony = (finanse?: string) => finanse === "wlasne" || finanse === "raty" || finanse === "inwestor";
/** Czynsz i rachunki po zakupie sprzętu. */
export const rachunki = (biz: Biz, finanse?: string) => biz.fixed - (kupiony(finanse) ? SPRZET.ulga : 0);
/** Trzy małe obliczenia z misji: oszczędność, suma rat, udział inwestora przy takim zysku jak ostatnio. */
export function sprawdzFinanse(m: Misja, last?: MonthResult) {
  const num = (v?: string) => (v && v.trim() !== "" ? Number(v.replace(",", ".").replace(/\s/g, "")) : NaN);
  // Sprzęt podnosi zysk o 1200 zł, a inwestor bierze 25% także z tej części. 4 × 25% = 100%.
  const inwestor = Math.max(0, (last?.profit ?? 0) + SPRZET.ulga);
  const ok = { ile: num(m.ile) === SPRZET.ulga * SPRZET.miesiace, raty: num(m.raty) === SPRZET.rata * SPRZET.miesiace, udzial: Math.abs(num(m.udzial) - inwestor) <= 4 };
  return { inwestor, ok, all: ok.ile && ok.raty && ok.udzial };
}

/** Ryzyka z rundy 9. Opłacalność tarczy: szansa × strata porównana z kosztem. */
export const RYZYKA = [
  { id: "awaria", name: "Awaria sprzętu", chance: 50, loss: 3000, shield: 700, shieldName: "przegląd i części zapasowe" },
  { id: "choroba", name: "Choroba pracownika", chance: 30, loss: 4000, shield: 1000, shieldName: "umówione zastępstwo" },
  { id: "kradziez", name: "Kradzież towaru", chance: 20, loss: 5000, shield: 1400, shieldName: "ubezpieczenie" },
];
/** Co wydarzy się w tej klasie. Zależy od kodu, więc każdy zespół ma te same warunki. */
export function ryzyka(classCode: string) {
  let seed = 11;
  for (const ch of classCode) seed = (seed * 33 + ch.charCodeAt(0)) >>> 0;
  return RYZYKA.map((x) => { seed = (seed * 1103515245 + 12345) >>> 0; return { ...x, hits: (seed >>> 8) % 100 < x.chance }; });
}
function cleanMisja(raw: unknown): Misja {
  const out: Misja = {};
  if (raw && typeof raw === "object") for (const [k, v] of Object.entries(raw).slice(0, 10)) if (/^[a-z]{1,12}$/.test(k) && typeof v === "string") out[k] = v.slice(0, 90);
  return out;
}

/** Zadanie z rundy 8: koszty niezależne od sprzedaży, zarobek na sztuce, próg. */
export const KOSZTY_PROGU = ["pensje", "stale", "reklama", "jakosc", "inne"] as const;
export function sprawdzProg(last: MonthResult, m: Misja) {
  const independent = Object.values(last.costs).reduce((a, b) => a + b, 0) - last.costs.variable - last.costs.investor;
  const margin = last.decision.price - last.unitCost;
  const num = (v?: string) => (v && v.trim() !== "" ? Number(v.replace(",", ".").replace(/\s/g, "")) : NaN);
  const picked = (m.koszty ?? "").split(",").filter(Boolean);
  const costsOk = !picked.includes("sprzedaz") && KOSZTY_PROGU.filter((k) => k !== "inne" || independent !== last.costs.people + last.costs.fixed + last.costs.ads + last.costs.quality).every((k) => picked.includes(k) || (k === "reklama" && !last.costs.ads) || (k === "jakosc" && !last.costs.quality));
  const target = margin > 0 ? Math.ceil(independent / margin) : 0;
  return { independent, margin, target, picked, costsOk, marginOk: Math.abs(num(m.zostaje) - margin) < 0.011, progOk: margin > 0 && Math.abs(num(m.prog) - target) <= Math.max(1, target * 0.02), entered: { margin: !Number.isNaN(num(m.zostaje)), prog: !Number.isNaN(num(m.prog)) } };
}

/** Druga misja w rundach 5, 6, 7 i 10: cel, plan kampanii, pieniądze, etyka. */
export function misja2Done(round: number, m: Misja | undefined): boolean {
  if (!m) return false;
  if (round === 5) return smartDone(m.smart, m.cel);
  if (round === 6) return ocenPlan(czytajPlan(m.plan)).ok && gotoweD(ETAPY, m.etapy);
  if (round === 7) return gotoweD(ZRODLA, m.zrodla) && FINANSE.some((x) => x.id === m.finanse);
  if (round === 10) return gotoweD(GRANICA, m.granica);
  return true;
}

/** Czy misja rundy jest zrobiona. Nie daje punktów: daje wiedzę albo przewagę na rynku. */
export function misjaDone(round: number, m: Misja | undefined, last?: MonthResult): boolean {
  if (!m) return false;
  if (round === 5) return (m.ceny ?? "").split(",").filter(Boolean).length >= 3;
  if (round === 6) return KANALY.some((k) => k.id === m.kanal) && (m.haslo ?? "").trim().length >= 8;
  if (round === 7) return m.szkolenie === "brak" || SZKOLENIA.some((x) => x.id === m.szkolenie);
  if (round === 8) { if (!last) return false; const c = sprawdzProg(last, m); return c.costsOk && c.marginOk && c.progOk; }
  if (round === 9) return m.tarcze !== undefined && m.gotowe === "tak";
  if (round === 10) return !!m.najlepszy && !!m.najgorszy && m.najlepszy !== m.najgorszy;
  return false;
}

/** Przycina decyzję do zakresów gry. Serwer nie ufa temu, co przyszło z przeglądarki. */
export function normalizeDecision(biz: Biz, d: Decision, cash: number): Decision {
  const n = (v: unknown, fallback: number) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : fallback);
  const range = PRICE_RANGE(biz);
  const def = defaultDecision(biz);
  const budget = budgetFor(cash);
  const ads = clamp(n(d.ads, def.ads), 0, Math.min(MAX_SPEND, budget));
  return {
    price: clamp(n(d.price, def.price), range.min, range.max),
    ads,
    quality: clamp(n(d.quality, def.quality), 0, Math.min(MAX_SPEND, budget - ads)),
    people: clamp(n(d.people, def.people), 1, MAX_PEOPLE),
    choice: d.choice === "a" || d.choice === "b" ? d.choice : null,
    misja: cleanMisja(d.misja),
  };
}

export function simulateMonth(
  biz: Biz, before: FirmState, raw: Decision, event: MarketEvent, round: number, auto = false, classCode = ""
): MonthResult {
  const d = normalizeDecision(biz, raw, before.cash);
  const dilemma = dilemmaFor(round);
  // Brak wyboru w dylemacie to też decyzja: sprawa zostaje nierozwiązana.
  const pick = dilemma && d.choice ? dilemma[d.choice] : null;

  const m = d.misja ?? {};
  // Kanał i szkolenie wybrane raz działają także w kolejnych miesiącach.
  const kanal = (round === 6 && KANALY.some((k) => k.id === m.kanal) ? m.kanal : before.kanal) || "";
  const nowe = round === 7 && SZKOLENIA.find((x) => x.id === m.szkolenie);
  const szkolenie = nowe ? nowe.id : before.szkolenie;
  const finanse = round === 7 && kupiony(m.finanse) && !(m.finanse === "wlasne" && before.cash < SPRZET.cena) ? m.finanse : before.finanse;
  const fit = KANALY.find((k) => k.id === kanal)?.fit[biz.kind] ?? 1;
  const zdarzenia = round === 9 ? ryzyka(classCode).map((x) => ({ id: x.id, name: x.name, loss: x.hits ? x.loss : 0, covered: (m.tarcze ?? "").split(",").includes(x.id) })) : [];
  const mission = (nowe ? KOSZT_SZKOLENIA : 0) + zdarzenia.reduce((s, z) => s + (z.covered ? RYZYKA.find((x) => x.id === z.id)!.shield : 0), 0);

  const quality = clamp(before.quality * 0.94 + 26 * (1 - Math.exp(-d.quality / 2500)) + (nowe && nowe.id === "jakosc" ? 12 : 0), 0, 100);
  const f = {
    price: r2(clamp(Math.pow(biz.price / d.price, biz.elasticity + (event.elasticity ?? 0)), 0.1, 2)),
    ads: r2(1 + biz.adMax * (1 - Math.exp(-d.ads / biz.adScale)) * (event.ads ?? 1) * fit),
    quality: r2(0.85 + quality * 0.005),
    rep: r2(before.rep),
    event: r2((event.demand ?? 1) * (pick?.demand ?? 1)),
  };
  const demand = Math.round(biz.base * f.price * f.ads * f.quality * f.rep * f.event);
  const capacity = Math.round(d.people * biz.capacity * tempo(szkolenie));
  const sold = Math.min(demand, capacity);
  const lost = demand - sold;
  const unitCost = biz.varCost * (event.varCost ?? 1) * (pick?.varCost ?? 1);
  const wage = Math.round(biz.wage * (event.wage ?? 1));

  const revenue = sold * d.price;
  const costs = {
    variable: Math.round(sold * unitCost),
    people: d.people * wage,
    fixed: rachunki(biz, finanse),
    ads: d.ads,
    quality: d.quality,
    other: pick?.cost ?? 0,
    mission,
    losses: zdarzenia.reduce((s, z) => s + (z.covered ? 0 : z.loss), 0),
    interest: before.cash < 0 ? Math.round(-before.cash * ODSETKI) : 0,
    finance: finanse === "wlasne" && round === 7 ? SPRZET.cena : finanse === "raty" ? SPRZET.rata : 0,
    investor: 0,
  };
  const przed = revenue - Object.values(costs).reduce((a, b) => a + b, 0);
  if (finanse === "inwestor") costs.investor = Math.max(0, Math.round(przed * SPRZET.udzial));
  const total = Object.values(costs).reduce((a, b) => a + b, 0);
  const profit = revenue - total;

  // Opinia: rośnie z jakością i uczciwą ceną, spada, gdy odsyłamy ludzi z kwitkiem.
  const value = 0.6 * (quality / 100) + 0.4 * clamp(1.5 - d.price / biz.price, 0, 1);
  const lostShare = demand > 0 ? lost / demand : 0;
  const rep = clamp(before.rep + 0.12 * (value - 0.35) - 0.25 * lostShare + (pick ? pick.rep ?? 0 : dilemma ? -0.06 : 0) + (nowe && nowe.id === "obsluga" ? 0.08 : 0), 0.5, 1.4);

  const margin = d.price - unitCost;
  return {
    round, auto, decision: d, event, factors: f, base: biz.base, demand, unitCost, zdarzenia, capacity, sold, lost, revenue, costs, profit, before,
    after: { cash: before.cash + profit, quality: Math.round(quality * 10) / 10, rep: Math.round(rep * 1000) / 1000, kanal, szkolenie, finanse },
    breakEven: margin > 0 ? Math.ceil((total - costs.variable - costs.investor) / margin) : null,
  };
}

/** Odtwarza historię firmy z zapisanych decyzji. Stan nigdy nie jest trzymany w bazie. */
export function replay(
  biz: Biz, classCode: string, decisions: Record<number, Decision | undefined>, lastRound: number
): MonthResult[] {
  const out: MonthResult[] = [];
  let state = START;
  let previous = defaultDecision(biz);
  for (const round of MARKET_ROUNDS) {
    if (round > lastRound) break;
    const saved = decisions[round];
    const decision = saved ?? { ...previous, choice: null, misja: {} };
    const result = simulateMonth(biz, state, decision, eventFor(classCode, round), round, !saved, classCode);
    out.push(result);
    state = result.after;
    previous = result.decision;
  }
  return out;
}

/**
 * Umowna wartość opinii i jakości, liczona tylko do punktów. Nie jest to wycena firmy.
 * Bez tego w ostatnim miesiącu opłacałoby się oszukiwać.
 */
export const wartosc = (s: FirmState) => Math.round((s.rep - START.rep) * 25000 + (s.quality - START.quality) * 60);

/**
 * Punkty za rynek (0–40): zero zysku = 15, solidny wynik (par) = 30. Plan
 * ustawiony raz i nieruszany daje około 30, reagowanie na wydarzenia do 40.
 * Strata odejmuje punkty łagodniej, żeby zły miesiąc nie skreślał zespołu.
 */
export function marketPoints(biz: Biz, results: MonthResult[]): number {
  if (results.length === 0) return 0;
  // Miesiąc bez zapisanej decyzji nie daje punktów za zysk, ale strata się liczy.
  const active = results.filter((r) => !r.auto);
  if (active.length === 0) return 0;
  const earned = results.reduce((sum, r) => sum + (r.auto ? Math.min(0, r.profit) : r.profit), 0);
  const profit = earned + Math.round((wartosc(results.at(-1)!.after) * active.length) / results.length);
  const share = results.length / MARKET_ROUNDS.length;
  const full = (15 * active.length) / results.length + 15 * (profit / ((profit >= 0 ? biz.par : 45000) * share));
  return Math.round(clamp(full, 0, 40) * share);
}

/** Dokładność prognozy zależy od dowodów zebranych w rundach 1–4 (0–40 pkt). */
export const forecastError = (evidence: number) => Math.round(40 - 32 * clamp(evidence / 40, 0, 1));

export function forecast(biz: Biz, state: FirmState, d: Decision, event: MarketEvent, round: number, evidence: number, progPoliczony = false, seed = "") {
  // Ukrytego skutku dylematu prognoza nie zdradza: to decyzja o tym, co w porządku, a nie rachunek.
  const exact = simulateMonth(biz, state, dilemmaFor(round)?.ukryty ? { ...d, choice: null } : d, event, round);
  const err = Math.max(4, forecastError(evidence) - (progPoliczony ? 6 : 0)) / 100;
  // Prognoza myli się stale w jedną stronę (inną dla każdego zespołu i rundy),
  // więc środek przedziału nie zdradza wyniku. Prawda zawsze mieści się w przedziale.
  let h = 17;
  for (const ch of seed + round) h = (h * 131 + ch.charCodeAt(0)) >>> 0;
  const shift = err * (((h >>> 6) % 1601) / 1000 - 0.8);
  return { low: Math.round(exact.demand * (1 + shift - err)), high: Math.round(exact.demand * (1 + shift + err)), capacity: exact.capacity, err: Math.round(err * 100) };
}

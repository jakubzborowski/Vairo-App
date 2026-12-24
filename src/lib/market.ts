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
export type BizId = "usluga" | "produkt" | "aplikacja" | "lokal";

export type Biz = {
  id: BizId;
  name: string;
  examples: string;
  unit: string;
  price: number; // typowa cena na rynku
  base: number; // klienci w miesiącu przy typowej cenie i bez reklamy
  elasticity: number; // jak mocno klienci reagują na cenę
  varCost: number; // koszt jednej sprzedaży
  fixed: number; // stałe koszty miesiąca
  wage: number; // pełny koszt jednej osoby
  capacity: number; // ilu klientów obsłuży jedna osoba
  adMax: number;
  adScale: number;
  par: number; // solidny wynik po 6 miesiącach = 30 z 40 punktów
  qualityLabel: string;
};

export const BIZ: Record<BizId, Biz> = {
  usluga: {
    id: "usluga", name: "Usługa", examples: "korepetycje, naprawa rowerów, opieka nad psami",
    unit: "zlecenie", price: 90, base: 225, elasticity: 1.75, varCost: 14, fixed: 3600, wage: 5200,
    capacity: 125, adMax: 0.8, adScale: 2600, par: 21000, qualityLabel: "Szkolenia i sprzęt",
  },
  produkt: {
    id: "produkt", name: "Produkt", examples: "gadżet, kosmetyk, ubranie, gra planszowa",
    unit: "sztuka", price: 70, base: 330, elasticity: 1.9, varCost: 27, fixed: 3200, wage: 5000,
    capacity: 260, adMax: 1.0, adScale: 3000, par: 26000, qualityLabel: "Lepsze materiały i projekt",
  },
  aplikacja: {
    id: "aplikacja", name: "Aplikacja", examples: "aplikacja do nauki, planer, platforma dla klubu",
    unit: "abonament", price: 20, base: 800, elasticity: 2.0, varCost: 2, fixed: 5900, wage: 7000,
    capacity: 1100, adMax: 1.2, adScale: 3600, par: 28000, qualityLabel: "Rozwój aplikacji",
  },
  lokal: {
    id: "lokal", name: "Lokal", examples: "kawiarnia, food truck, świetlica z grami",
    unit: "rachunek", price: 28, base: 1000, elasticity: 1.7, varCost: 9, fixed: 6000, wage: 4800,
    capacity: 520, adMax: 0.6, adScale: 2400, par: 25000, qualityLabel: "Wystrój i jakość menu",
  },
};

export const START_CASH = 20000;
export const MARKET_ROUNDS = [5, 6, 7, 8, 9, 10] as const;

export type Decision = {
  price: number;
  ads: number;
  quality: number;
  people: number;
  choice?: "a" | "b" | null;
};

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
  { id: "sezon", title: "Szczyt sezonu", text: "Klientów na rynku jest o 25% więcej. Sprawdźcie, czy zdążycie ich obsłużyć.", demand: 1.25 },
  { id: "konkurent", title: "Nowy konkurent", text: "Obok otworzyła się tańsza firma. Klienci mocniej porównują ceny.", elasticity: 0.7, demand: 0.95 },
  { id: "koszty", title: "Drożeją dostawy", text: "Koszt jednej sprzedaży rośnie o 25%. Policzcie, ile teraz zostaje z jednej sprzedaży.", varCost: 1.25 },
  { id: "moda", title: "Temat jest modny", text: "Ludzie chętniej zauważają takie firmy. Reklama działa w tym miesiącu o 40% mocniej.", ads: 1.4 },
  { id: "place", title: "Rosną płace", text: "Zatrudnienie jednej osoby kosztuje o 12% więcej.", wage: 1.12 },
];

export type Dilemma = {
  round: number;
  title: string;
  text: string;
  a: { label: string; effect: string; demand?: number; cost?: number; rep?: number; varCost?: number };
  b: { label: string; effect: string; demand?: number; cost?: number; rep?: number; varCost?: number };
};

export const DILEMMAS: Dilemma[] = [
  {
    round: 7, title: "Klient chce zwrotu",
    text: "Kilku klientów trafiło na wadliwe zamówienie. Mają prawo do reklamacji, ale jeszcze o tym nie wiedzą.",
    a: { label: "Piszemy do nich sami i oddajemy pieniądze", effect: "Koszt 1200 zł. Opinia o firmie rośnie.", cost: 1200, rep: 0.09 },
    b: { label: "Czekamy, aż ktoś się zgłosi", effect: "Nic nie płacicie teraz. Sprawa się wyda i opinia mocno spadnie.", rep: -0.14 },
  },
  {
    round: 9, title: "Oferta fałszywych opinii",
    text: "Ktoś proponuje 200 wymyślonych pięciogwiazdkowych opinii za 500 zł.",
    a: { label: "Odmawiamy i prosimy o opinie prawdziwych klientów", effect: "Opinia rośnie powoli, ale trwale.", rep: 0.05 },
    b: { label: "Kupujemy", effect: "15% więcej klientów w tym miesiącu. Potem portal je usuwa i opinia mocno spada.", cost: 500, demand: 1.15, rep: -0.24 },
  },
  {
    round: 10, title: "Tańszy dostawca",
    text: "Nowy dostawca jest o 20% tańszy, ale nie chce powiedzieć, w jakich warunkach pracują jego ludzie.",
    a: { label: "Zostajemy przy sprawdzonym dostawcy", effect: "Koszty bez zmian. Klienci to doceniają: 6% więcej sprzedaży.", demand: 1.06, rep: 0.04 },
    b: { label: "Zmieniamy dostawcę", effect: "Koszt jednej sprzedaży spada o 20%. Część klientów odchodzi.", varCost: 0.8, demand: 0.9, rep: -0.12 },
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

export type FirmState = { cash: number; quality: number; rep: number };
export const START: FirmState = { cash: START_CASH, quality: 20, rep: 1 };

export type MonthResult = {
  round: number;
  auto: boolean; // zespół nie zapisał decyzji — powtórzone poprzednie
  decision: Decision;
  event: MarketEvent;
  factors: { price: number; ads: number; quality: number; rep: number; event: number };
  base: number;
  demand: number;
  capacity: number;
  sold: number;
  lost: number;
  revenue: number;
  costs: { variable: number; people: number; fixed: number; ads: number; quality: number; other: number; interest: number };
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
  };
}

export function simulateMonth(
  biz: Biz, before: FirmState, raw: Decision, event: MarketEvent, round: number, auto = false
): MonthResult {
  const d = normalizeDecision(biz, raw, before.cash);
  const dilemma = dilemmaFor(round);
  // Brak wyboru w dylemacie = ostrożny wariant bez zysku i bez kary.
  const pick = dilemma && d.choice ? dilemma[d.choice] : null;

  const quality = clamp(before.quality * 0.94 + 26 * (1 - Math.exp(-d.quality / 2500)), 0, 100);
  const f = {
    price: r2(clamp(Math.pow(biz.price / d.price, biz.elasticity + (event.elasticity ?? 0)), 0.1, 2)),
    ads: r2(1 + biz.adMax * (1 - Math.exp(-d.ads / biz.adScale)) * (event.ads ?? 1)),
    quality: r2(0.85 + quality * 0.005),
    rep: r2(before.rep),
    event: r2((event.demand ?? 1) * (pick?.demand ?? 1)),
  };
  const demand = Math.round(biz.base * f.price * f.ads * f.quality * f.rep * f.event);
  const capacity = d.people * biz.capacity;
  const sold = Math.min(demand, capacity);
  const lost = demand - sold;
  const unitCost = biz.varCost * (event.varCost ?? 1) * (pick?.varCost ?? 1);
  const wage = Math.round(biz.wage * (event.wage ?? 1));

  const revenue = sold * d.price;
  const costs = {
    variable: Math.round(sold * unitCost),
    people: d.people * wage,
    fixed: biz.fixed,
    ads: d.ads,
    quality: d.quality,
    other: pick?.cost ?? 0,
    interest: before.cash < 0 ? Math.round(-before.cash * 0.04) : 0,
  };
  const total = Object.values(costs).reduce((a, b) => a + b, 0);
  const profit = revenue - total;

  // Opinia: rośnie z jakością i uczciwą ceną, spada, gdy odsyłamy ludzi z kwitkiem.
  const value = 0.6 * (quality / 100) + 0.4 * clamp(1.5 - d.price / biz.price, 0, 1);
  const lostShare = demand > 0 ? lost / demand : 0;
  const rep = clamp(before.rep + 0.12 * (value - 0.35) - 0.25 * lostShare + (pick?.rep ?? 0), 0.5, 1.4);

  const margin = d.price - unitCost;
  return {
    round, auto, decision: d, event, factors: f, base: biz.base, demand, capacity, sold, lost, revenue, costs, profit, before,
    after: { cash: before.cash + profit, quality: Math.round(quality * 10) / 10, rep: Math.round(rep * 1000) / 1000 },
    breakEven: margin > 0 ? Math.ceil((total - costs.variable) / margin) : null,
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
    const decision = saved ?? { ...previous, choice: null };
    const result = simulateMonth(biz, state, decision, eventFor(classCode, round), round, !saved);
    out.push(result);
    state = result.after;
    previous = result.decision;
  }
  return out;
}

/** Punkty za rynek (0–40): zero zysku = 15, solidny wynik = 30, świetny = 40. */
export function marketPoints(biz: Biz, results: MonthResult[]): number {
  if (results.length === 0) return 0;
  const profit = results.reduce((sum, r) => sum + r.profit, 0);
  const share = results.length / MARKET_ROUNDS.length;
  const full = 15 + 15 * (profit / (biz.par * share));
  return Math.round(clamp(full, 0, 40) * share);
}

/** Dokładność prognozy zależy od dowodów zebranych w rundach 1–4 (0–40 pkt). */
export const forecastError = (evidence: number) => Math.round(40 - 32 * clamp(evidence / 40, 0, 1));

export function forecast(biz: Biz, state: FirmState, d: Decision, event: MarketEvent, round: number, evidence: number) {
  const exact = simulateMonth(biz, state, d, event, round);
  const err = forecastError(evidence) / 100;
  return { low: Math.round(exact.demand * (1 - err)), high: Math.round(exact.demand * (1 + err)), capacity: exact.capacity, err: Math.round(err * 100) };
}

import assert from "node:assert/strict";
import { test } from "node:test";
process.env.VAIRO_DB = ":memory:";
const g = await import("../src/lib/gra.ts");
const m = await import("../src/lib/market.ts");
const { createDemo } = await import("../src/lib/pokaz.ts");
const w = await import("../src/lib/walidacja.ts");
const { LEKCJE } = await import("../src/lib/lekcje.ts");

test("każda lekcja ma 45 minut", () => {
  for (const l of LEKCJE) assert.equal(l.steps.reduce((s, x) => s + x.min, 0), 45, `lekcja ${l.n}`);
});

test("pełna gra pokazowa: 12 rund, punkty 0–100, cofanie nie zmienia wyniku", () => {
  const { code, token } = createDemo(12);
  let row = g.getClass(code)!;
  assert.ok(g.isTeacher(row, token));
  assert.ok(!g.isTeacher(row, "zly"));
  g.closeRound(row);
  row = g.getClass(code)!;
  const a = g.viewClass(row);
  assert.equal(a.teams.length, 5);
  for (const t of a.teams) {
    assert.ok(t.total >= 0 && t.total <= 100);
    assert.equal(t.months.length, 6);
    assert.equal(t.months.at(-1)!.after.cash, m.START_CASH + t.months.reduce((s, r) => s + r.profit, 0));
  }
  g.undo(row); g.closeRound(g.getClass(code)!);
  assert.deepEqual(g.viewClass(g.getClass(code)!).teams.map((t) => t.total), a.teams.map((t) => t.total));
});

test("zamknięta runda nie przyjmuje zapisu, a zły ruch nauczyciela jest odrzucany", () => {
  const { code } = createDemo(6);
  const t = g.viewClass(g.getClass(code)!).teams[0];
  assert.throws(() => g.saveWork(t.key, 1, {}), g.GameError);
  assert.throws(() => g.saveDecision(t.key, 5, {}), g.GameError);
  assert.throws(() => g.startRound(g.getClass(code)!), g.GameError);
  assert.throws(() => g.vote(t.key, []), g.GameError);
});

test("praca odesłana do poprawy traci punkty do czasu akceptacji", () => {
  const { code } = createDemo(6);
  const row = g.getClass(code)!;
  const before = g.viewClass(row).teams[0];
  g.sendBack(row, before.id, 2, "Opiszcie prawdziwe rozmowy");
  const during = g.viewClass(g.getClass(code)!).teams[0];
  assert.ok(during.evidence < before.evidence);
  g.saveWork(before.key, 2, before.entries[2]);
  g.markFixed(before.key, 2);
  g.acceptWork(g.getClass(code)!, before.id, 2);
  assert.equal(g.viewClass(g.getClass(code)!).teams[0].evidence, before.evidence);
});

test("nauczyciel nie dosięgnie zespołu z innej klasy", () => {
  const one = g.getClass(createDemo(1).code)!;
  const two = g.viewClass(g.getClass(createDemo(1).code)!);
  assert.throws(() => g.removeTeam(one, two.teams[0].id), g.GameError);
});

test("kopiowane rozmowy liczą się raz", () => {
  const { code } = createDemo(2);
  const t = g.viewClass(g.getClass(code)!).teams[0];
  const same = { kto: "ktoś z klasy", fakt: "Opowiedział długo o wczoraj.", wynik: "tak", znaki: "czas" };
  g.saveWork(t.key, 2, { rozmowy: [same, same, same, same, same] });
  assert.equal(g.viewClass(g.getClass(code)!).teams[0].evidence, 10 + 2);
});

test("komplet dowodów daje dokładnie 40 punktów", () => {
  const { code } = createDemo(5);
  assert.equal(g.viewClass(g.getClass(code)!).teams[0].evidence, 40);
});

test("serwer pilnuje 10 żetonów i jednego testu danego rodzaju", () => {
  const { code } = createDemo(4);
  const t = g.viewClass(g.getClass(code)!).teams[0];
  const x = (test: string) => ({ test, reakcja: "Coś konkretnego się stało.", strona: "za" });
  g.saveWork(t.key, 4, { testy: [x("lista"), x("lista"), x("zadanie"), x("cisza"), x("wydatek")] });
  const saved = g.viewClass(g.getClass(code)!).teams[0].entries[4].testy as { test: string }[];
  assert.deepEqual(saved.map((s) => s.test), ["lista", "zadanie", "cisza"]);
});

test("pytania: pułapki są wyłapane, pytanie o fakty przechodzi", () => {
  assert.equal(w.sprawdzPytanie("Kiedy ostatnio szukałaś notatek?")!.ok, true);
  assert.equal(w.sprawdzPytanie("Co wtedy zrobiliście?")!.ok, true);
  for (const q of ["Czy kupiłbyś naszą aplikację?", "To denerwujące, prawda?", "Co sądzisz o tym pomyśle?", "Czy często tak masz?"]) assert.equal(w.sprawdzPytanie(q)!.ok, false, q);
});

test("nauczyciel dostaje najwyżej dwa pytania, a trudne pytania nigdy nie są puste", () => {
  const { code } = createDemo(5);
  for (const t of g.viewClass(g.getClass(code)!).teams) { assert.ok(w.sygnaly(t.entries, 5).length <= 2); assert.equal(w.pytaniaRady(t.entries).filter(Boolean).length, 3); }
  assert.equal(w.pytaniaRady({}).length, 3);
  assert.deepEqual(w.sygnaly({}, 12), []);
});

test("śmieci z przeglądarki nie wywracają zapisu", () => {
  const { code } = createDemo(4);
  const t = g.viewClass(g.getClass(code)!).teams[0];
  for (const bad of [null, 5, "x", { makieta: { typ: "aplikacja", klocki: [null, { k: "__proto__" }, { k: "naglowek", t: 7 }] } }, { testy: [null, 3] }, { problemy: "a" }]) for (const n of [1, 2, 3, 4]) { g.saveWork(t.key, n, bad); g.viewClass(g.getClass(code)!); }
});

test("decyzje z przeglądarki są przycinane do zakresów i budżetu", () => {
  const d = m.normalizeDecision(m.BIZ.usluga, { price: 1e9, ads: 1e9, quality: 1e9, people: -4 }, -50000);
  assert.equal(d.price, 225); assert.equal(d.people, 1); assert.ok(d.ads + d.quality <= 2000);
});

test("rynek: niższa cena daje więcej klientów, a brak ludzi psuje opinię", () => {
  const b = m.BIZ.lokal; const ev = m.eventFor("X", 5);
  const base = { price: 28, ads: 1000, quality: 1000, people: 4, choice: null };
  assert.ok(m.simulateMonth(b, m.START, { ...base, price: 20 }, ev, 5).demand > m.simulateMonth(b, m.START, base, ev, 5).demand);
  assert.ok(m.simulateMonth(b, m.START, { ...base, people: 1 }, ev, 5).after.rep < m.simulateMonth(b, m.START, base, ev, 5).after.rep);
});

test("prognoza jest dokładniejsza, gdy zespół zebrał dowody", () => {
  assert.equal(m.forecastError(0), 40); assert.equal(m.forecastError(40), 8);
});

test("każda klasa dostaje wszystkie wydarzenia", () => {
  for (const code of ["ABC234", "ZZTOP9"]) assert.equal(new Set([6, 7, 8, 9, 10].map((r) => m.eventFor(code, r).id)).size, 5);
});

test("zgadywanie hasła jest ograniczone", () => {
  const { code } = g.createClass("Klasa", "tajne-haslo");
  for (let i = 0; i < 10; i++) assert.throws(() => g.openClass(code, "zle"), /nie zgadza/);
  assert.throws(() => g.openClass(code, "tajne-haslo"), /Za dużo/);
});

test("misje: próg liczy się jak na kartce, a tarcza opłaca się lub nie", () => {
  const b = m.BIZ.usluga;
  const d = { price: 90, ads: 1000, quality: 0, people: 2, choice: null };
  const last = m.simulateMonth(b, m.START, d, m.eventFor("X", 5), 7);
  const fixed = 2 * b.wage + b.fixed + 1000, margin = 90 - b.varCost;
  const ok = { koszty: "pensje,stale,reklama", zostaje: String(margin), prog: String(Math.ceil(fixed / margin)) };
  assert.ok(m.misjaDone(8, ok, last));
  assert.ok(!m.misjaDone(8, { ...ok, koszty: "pensje,stale,reklama,sprzedaz" }, last));
  assert.ok(!m.misjaDone(8, { ...ok, prog: "10" }, last));
  const none = m.simulateMonth(b, m.START, { ...d, misja: { tarcze: "" } }, m.eventFor("X", 9), 9, false, "KLASA2");
  const all = m.simulateMonth(b, m.START, { ...d, misja: { tarcze: "awaria,choroba,kradziez" } }, m.eventFor("X", 9), 9, false, "KLASA2");
  assert.equal(all.costs.losses, 0); assert.equal(all.costs.mission, 3100);
  assert.equal(none.costs.losses, m.ryzyka("KLASA2").filter((x) => x.hits).reduce((s, x) => s + x.loss, 0));
});

test("szkolenie i kanał działają dalej w kolejnych miesiącach", () => {
  const dec = { price: 90, ads: 2000, quality: 0, people: 2, choice: null };
  const runs = m.replay(m.BIZ.usluga, "ABC234", { 5: dec, 6: { ...dec, misja: { kanal: "polecenia" } }, 7: { ...dec, misja: { szkolenie: "tempo" } }, 8: dec }, 8);
  assert.equal(runs[3].before.kanal, "polecenia"); assert.equal(runs[3].capacity, Math.round(250 * 1.12)); assert.equal(runs[3].costs.mission, 0);
});

test("ryzyka trafiają w klasach mniej więcej tak często, jak obiecują", () => {
  const n = 4000, hits: Record<string, number> = {};
  for (let i = 0; i < n; i++) for (const x of m.ryzyka("K" + i.toString(36).toUpperCase())) if (x.hits) hits[x.id] = (hits[x.id] ?? 0) + 1;
  for (const x of m.RYZYKA) assert.ok(Math.abs((100 * hits[x.id]) / n - x.chance) < 4, `${x.id}: ${(100 * hits[x.id]) / n}`);
});

test("branże są wyrównane: ten sam plan daje podobny wynik jak rodzaj podstawowy", () => {
  for (const b of Object.values(m.BIZ)) {
    const base = m.BIZ[b.kind];
    const plan = (x: typeof b) => { let s = m.START, sum = 0; for (const r of m.MARKET_ROUNDS) { const q = m.simulateMonth(x, s, { price: Math.round(x.price * 1.2), ads: 2500, quality: 1500, people: 2, choice: null }, m.eventFor("ABC234", r), r); sum += q.profit; s = q.after; } return sum; };
    assert.ok(Math.abs(plan(b) - plan(base)) < 6000, `${b.id}: ${plan(b)} vs ${plan(base)}`);
  }
});

test("branżowa nie widzi kodów rozszerzenia, a każda lekcja ma tam co najmniej jeden punkt", async () => {
  const z = await import("../src/lib/szkoly.ts"), p = await import("../src/lib/podstawa.ts");
  for (const l of LEKCJE) {
    const k = z.kody("branzowa", [...l.podstawa, ...l.czesciowo]);
    assert.ok(k.length > 0, `lekcja ${l.n}`); assert.ok(k.every((x) => x.startsWith("P ")));
    for (const x of [...l.podstawa, ...l.czesciowo]) assert.ok(p.PODSTAWA[x], x);
    assert.ok(z.PROSTO[l.n]);
  }
  for (const s of ["technikum", "branzowa"]) assert.ok(z.ZAWODY.some((x) => x.szkoly.includes(s as never)));
});

test("typ firmy z przeglądarki nie może być śmieciem", () => {
  const { code } = createDemo(5);
  const t = g.viewClass(g.getClass(code)!).teams[4];
  assert.throws(() => g.saveDecision(t.key, 5, { biz: "toString" }), g.GameError);
  g.saveDecision(t.key, 5, { biz: "warsztat" });
  assert.equal(g.viewClass(g.getClass(code)!).teams[4].bizId, "warsztat");
});

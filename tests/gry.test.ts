import assert from "node:assert/strict";
import { test } from "node:test";
process.env.VAIRO_DB = ":memory:";
const g = await import("../src/lib/gra.ts");
const { GRY, WSZYSTKIE, slug, zeSlugu, rynek } = await import("../src/lib/gry.ts");
const s = await import("../src/lib/gry/skutki.ts");
const { pokazowa, createDemoGry } = await import("../src/lib/pokaz.ts");
const { lessonPoints, lessonProgress, sanitize } = await import("../src/lib/punkty.ts");
const { NAUKA } = await import("../src/lib/nauka.ts");
const { BILETY, CELE, SZYBCY } = await import("../src/lib/bilety.ts");
const { KARTY } = await import("../src/lib/karty.ts");
const { prosto, slowa } = await import("../src/lib/slowa.ts");
const { PODSTAWA } = await import("../src/lib/podstawa.ts");
const KROTKIE = [GRY.pieniadze, GRY.praca];

test("każda lekcja każdej gry ma 45 minut, komplet materiałów i własny adres", () => {
  assert.equal(new Set(WSZYSTKIE.map(slug)).size, 22);
  for (const l of WSZYSTKIE) {
    const k = slug(l);
    assert.equal(zeSlugu(k), l);
    assert.equal(l.steps.reduce((a, x) => a + x.min, 0), 45, k);
    assert.ok(BILETY[k]?.length === 2 && CELE[k] && prosto(l) && slowa(l), k);
    assert.ok(NAUKA[k].pojecia.length >= 3 && NAUKA[k].pytania.length === 3, k);
    for (const c of [...l.podstawa, ...l.czesciowo]) assert.ok(PODSTAWA[c], c);
    if (l.gra) assert.ok(SZYBCY[k] && KARTY[k] && l.podstawa.length + l.czesciowo.length > 0, k);
    // Strona do nauki jest publiczna, więc nie może zdradzać pytań z biletu.
    for (const b of BILETY[k]) assert.ok(!NAUKA[k].pytania.some((x) => x.q === b.q), k);
  }
});

test("karty: jedna dobra odpowiedź, a każda zła ma podpowiedź", () => {
  for (const gra of KROTKIE) for (const l of gra.lekcje) for (const k of l.kroki!) if (k.kind === "karty") for (const c of k.z.karty) {
    const o: { id: string; bad?: string }[] = c.opcje ?? k.z.opcje;
    assert.equal(o.filter((x) => x.id === c.good).length, 1, c.q);
    for (const x of o) if (x.id !== c.good) assert.ok(x.bad || c.bad || k.z.bad, `${c.q}: ${x.id}`);
  }
});

test("krótkie gry: zadania dają 70 punktów, decyzje 30", () => {
  for (const gra of KROTKIE) {
    const { code } = createDemoGry(gra.id as "praca", gra.lekcje.length);
    g.closeRound(g.getClass(code)!);
    const c = g.viewClass(g.getClass(code)!);
    assert.equal(c.teams[0].evidence, 70, gra.id);
    assert.equal(c.teams[0].skutki.reduce((a, w) => a + w.max, 0), 30, gra.id);
    for (const t of c.teams) assert.ok(t.total <= 100 && t.total === t.evidence + t.market && t.final === 0);
    assert.ok(c.teams[1].evidence < 70, "druga próba daje mniej");
    assert.throws(() => g.startRound(g.getClass(code)!), g.GameError);
  }
});

test("skutków nie widać przed zamknięciem rundy, a po poprawce decyzja zostaje", () => {
  const { code } = pokazowa("p3");
  const row = g.getClass(code)!;
  let t = g.viewClass(row).teams[0];
  assert.equal(t.skutki.length, 2);
  assert.equal(g.canEdit(row, 1, false), false);
  g.closeRound(row);
  t = g.viewClass(g.getClass(code)!).teams[0];
  assert.equal(t.skutki.length, 3);
  const przed = t.skutki[1].pkt;
  g.sendBack(g.getClass(code)!, t.id, 2, "Policzcie jeszcze raz");
  const e = structuredClone(t.entries[2]) as Record<string, Record<string, string>>;
  e.wtelefon.w = e.wtelefon.w === "rozlacza" ? "kod" : "rozlacza"; e.konto.razem = "160";
  const zapis = g.saveWork(t.key, 2, e) as typeof e;
  assert.equal(zapis.wtelefon.w, (t.entries[2] as typeof e).wtelefon.w);
  assert.equal(g.viewClass(g.getClass(code)!).teams[0].skutki[1].pkt, przed);
});

test("w krótkich grach nie ma rynku ani głosowania", () => {
  const { code } = pokazowa("p6");
  const t = g.viewClass(g.getClass(code)!).teams[0];
  assert.equal(rynek("pieniadze", 6), false);
  assert.throws(() => g.saveDecision(t.key, 6, { biz: "lokal" }), g.GameError);
  assert.throws(() => g.vote(t.key, []), g.GameError);
  assert.equal(t.bizId, null);
});

test("podział liczy się dopiero, gdy suma się zgadza; działanie przyjmuje przecinek i zaokrąglenie", () => {
  const l = GRY.pieniadze.lekcje[0], b = { pokoj: "1700", jedzenie: "800", dojazd: "190", fun: "700", odklada: "500" };
  const pelne = { budzet: b, netto: { zus: "679", zdrowie: "384,42", reka: "3887" }, funkcje: { k1: "miara", k2: "wymiana", k3: "platnosc", k4: "zapas" } };
  assert.equal(lessonProgress(l, pelne), 100);
  assert.equal(lessonPoints(l, pelne), 12);
  assert.ok(lessonProgress(l, { ...pelne, budzet: { ...b, fun: "710" } }) < 100);
  const czyste = sanitize(l, { funkcje: { k1: "miara", bledy: "k1,<script>,k9" } }) as Record<string, Record<string, string>>;
  assert.equal(czyste.funkcje.bledy, "k1,k9");
});

test("konto Mai zgadza się z sumą zdarzeń, a śmieci nie wywracają gry", () => {
  for (const zle of [undefined, {}, { budzet: "x", portfel: { konto: "-5" }, wpolisa: { w: 7 } }]) {
    const w = s.pieniadze({ 1: zle, 5: zle, 6: zle } as never, "ABCDEF", 6);
    assert.equal(w.at(-1)!.konto, s.START_MAI + w.flatMap((x) => x.zdarzenia).reduce((a, z) => a + (z.zl ?? 0), 0));
    assert.ok(w.every((x) => x.pkt >= 0 && x.pkt <= x.max));
  }
  assert.equal(s.praca({}, 4).reduce((a, w) => a + w.pkt, 0), 0);
});

test("los wypada różnie w różnych klasach, ale nie zmienia punktów", () => {
  const e = { 5: { portfel: { konto: "1000", lokata: "3000", obligacje: "3000", akcje: "3000" } } };
  const w = Array.from({ length: 300 }, (_, i) => s.pieniadze(e as never, `K${i}Q`, 5)[4]);
  assert.equal(new Set(w.map((x) => x.pkt)).size, 1);
  assert.equal(new Set(w.map((x) => x.zdarzenia[1].zl)).size, 3);
  for (const r of [0, 1, 2]) assert.ok(Array.from({ length: 300 }, (_, i) => s.los(`K${i}Q`, 5, 3)).filter((x) => x === r).length > 60);
});

test("po ponownym otwarciu rundy decyzji nie da się zmienić, ale brakującą można dopisać", () => {
  const { code } = pokazowa("p1");
  const [a, , , , e] = g.viewClass(g.getClass(code)!).teams;
  g.closeRound(g.getClass(code)!); g.undo(g.getClass(code)!);
  const b = { pokoj: "1700", jedzenie: "800", dojazd: "190", fun: "200", odklada: "1000" };
  const za = g.saveWork(a.key, 1, { ...a.entries[1], budzet: b }) as Record<string, Record<string, string>>;
  assert.equal(za.budzet.odklada, "500");
  g.saveWork(e.key, 1, { budzet: { ...b, fun: "" } });
  const ze = g.saveWork(e.key, 1, { budzet: b }) as Record<string, Record<string, string>>;
  assert.equal(ze.budzet.odklada, "1000");
  assert.equal((g.saveWork(a.key, 1, { ...a.entries[1], budzet: b }) as typeof za).budzet.odklada, "500");
});

test("pomyłki z dwóch urządzeń się sumują, a przy dwóch odpowiedziach druga próba nic nie daje", () => {
  const { code } = pokazowa("p2");
  const t = g.viewClass(g.getClass(code)!).teams[0];
  const baza = structuredClone(t.entries[2]) as Record<string, Record<string, string>>;
  const x = structuredClone(baza), y = structuredClone(baza);
  x.pulapki.bledy = "k1"; y.pulapki.bledy = "k2";
  g.saveWork(t.key, 2, x, baza);
  assert.equal((g.saveWork(t.key, 2, y, baza) as typeof x).pulapki.bledy.split(",").sort().join(), "k1,k2");
  const l = GRY.pieniadze.lekcje[1], pelne = lessonPoints(l, baza);
  assert.equal(pelne - lessonPoints(l, { ...baza, pulapki: { ...baza.pulapki, bledy: "k1,k2,k3" } }), 2);
});

test("raty schodzą z konta co miesiąc, a oszust nie zabierze więcej, niż jest", () => {
  const b = { budzet: { pokoj: "1700", jedzenie: "800", dojazd: "190", fun: "1200", odklada: "0" } };
  const w = s.pieniadze({ 1: b, 2: { wkonto: { w: "premia" }, wtelefon: { w: "kod" } }, 3: { wlaptop: { w: "raty" } } } as never, "ABCDEF", 6);
  assert.equal(w[1].konto, 0);
  assert.deepEqual(w.slice(2).map((x) => x.dlug), [2145, 1950, 1755, 1560]);
});

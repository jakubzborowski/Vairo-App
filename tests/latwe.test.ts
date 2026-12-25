import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
process.env.VAIRO_DB = ":memory:";
const { LATWE } = await import("../src/lib/latwe.ts");
const { LATWE_GRY, latwiej } = await import("../src/lib/gry/latwe.ts");
const { GRY, WSZYSTKIE } = await import("../src/lib/gry.ts");
const { UKR } = await import("../src/lib/ukrainski.ts");
const { slowa } = await import("../src/lib/slowa.ts");
const g = await import("../src/lib/gra.ts");
const { pokazowa } = await import("../src/lib/pokaz.ts");
const zdania = (s: string) => s.split(/[.!?:]\s+|[.!?]”?$/).map((x) => x.trim()).filter(Boolean);
const liczby = (s: string) => (s.match(/\d[\d\s]*(?:,\d+)?/g) ?? []).map((x) => x.replace(/\s/g, ""));

test("prostszy język: każde zdanie nadal jest w grze", () => {
  const src = [...readdirSync("src/components/rundy").map((f) => `src/components/rundy/${f}`), "src/components/rynek.tsx", "src/components/miesiac.tsx", "src/lib/dopasuj.ts", "src/lib/walidacja.ts", "src/lib/market.ts"].map((f) => readFileSync(f, "utf8")).join("");
  assert.deepEqual(Object.keys(LATWE).filter((k) => !src.includes(k)), []);
  const gry = ["pieniadze", "praca", "skutki"].map((f) => readFileSync(`src/lib/gry/${f}.ts`, "utf8")).join("");
  assert.deepEqual(Object.keys(LATWE_GRY).filter((k) => !gry.includes(k)), []);
});

test("prostszy język: krótkie zdania i żadnych nowych liczb", () => {
  // Liczby, które uczeń zna z tego samego ekranu.
  const znane = new Set(["Odejmijcie 200", "dostała 200 zł, ale w opłatach oddała 360", "ma 16 lat", "Tych 400", "od 7 do 15", "jest 40 ogłoszeń"]);
  const zle: string[] = [];
  for (const [a, b] of Object.entries({ ...LATWE, ...LATWE_GRY })) {
    for (const z of zdania(b)) if (z.split(/\s+/).length > 17) zle.push(`za długie: ${z}`);
    for (const n of liczby(b)) if (!a.replace(/\s/g, "").includes(n) && Number(n) > 7 && ![...znane].some((x) => b.includes(x) && x.includes(n))) zle.push(`nowa liczba ${n}: ${b}`);
  }
  assert.deepEqual(zle, []);
});

test("prostszy język nie zmienia dobrych odpowiedzi", () => {
  for (const l of [...GRY.pieniadze.lekcje, ...GRY.praca.lekcje]) l.kroki!.forEach((k, i) => {
    const p = latwiej(l.kroki!)[i];
    assert.equal(p.key, k.key);
    if (k.kind === "karty" && p.kind === "karty") assert.deepEqual(p.z.karty.map((c) => c.good), k.z.karty.map((c) => c.good));
    if (k.kind === "licz" && p.kind === "licz") assert.deepEqual(p.pola.map((f) => f.wynik), k.pola.map((f) => f.wynik));
  });
});

test("słowniczek ukraiński ma każde słowo z gier", () => {
  const all = new Set(WSZYSTKIE.flatMap(slowa).map((x) => x.opis));
  assert.deepEqual([...all].filter((x) => !UKR[x]), []);
  assert.deepEqual(Object.keys(UKR).filter((x) => !all.has(x)), []);
});

test("drugie urządzenie poznaje każdy zapis, także w tej samej milisekundzie", () => {
  const { code } = pokazowa("p2");
  const t = g.viewClass(g.getClass(code)!).teams[0];
  const v = [g.wersjaWpisu(t.id, 2)], z = [g.znacznikZespolu(t.id)];
  for (let i = 0; i < 3; i++) { g.saveWork(t.key, 2, t.entries[2]); v.push(g.wersjaWpisu(t.id, 2)); z.push(g.znacznikZespolu(t.id)); }
  assert.equal(new Set(v).size, 4); assert.equal(new Set(z).size, 4);
  assert.deepEqual([...v].sort((a, b) => a - b), v);
});

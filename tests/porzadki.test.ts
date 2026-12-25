import assert from "node:assert/strict";
import { test } from "node:test";
process.env.VAIRO_DB = ":memory:";
const g = await import("../src/lib/gra.ts");
const { db } = await import("../src/lib/db.ts");
const p = await import("../src/lib/porzadki.ts");
const { pokazowa } = await import("../src/lib/pokaz.ts");
const DZIEN = 86_400_000;
const ile = (t: string) => (db().prepare(`select count(*) as n from ${t}`).get() as { n: number }).n;

test("nieużywana klasa znika z całą zawartością, a używana zostaje", () => {
  const stara = pokazowa("p3").code, zywa = pokazowa("p2").code;
  const teraz = Date.now() + (p.DNI + 1) * DZIEN;
  db().prepare("update classes set used_at = ? where code = ?").run(teraz - DZIEN, zywa);
  assert.equal(p.sprzatnij(teraz - 5 * DZIEN), 0);
  assert.equal(p.sprzatnij(teraz), 1);
  assert.equal(g.getClass(stara), undefined);
  assert.equal(g.viewClass(g.getClass(zywa)!).teams.length, 5);
  assert.equal(ile("teams"), 5);
  assert.equal((db().prepare("select count(*) as n from entries e left join teams t on t.id = e.team_id where t.id is null").get() as { n: number }).n, 0);
});

test("otwarty ekran zespołu też przedłuża życie klasy, a pokazowa znika po tygodniu", () => {
  const a = pokazowa("1").code, b = pokazowa("1").code;
  g.oznaczPokazowa(a);
  const t = Date.now() + 8 * DZIEN;
  const id = g.getClass(b)!.id;
  assert.ok(p.usunieSie(id) > t);
  p.sprzatnij(t);
  assert.equal(g.getClass(a), undefined);
  assert.ok(g.getClass(b));
  db().prepare("update teams set seen_at = ? where class_id = ?").run(t + 175 * DZIEN, id);
  p.sprzatnij(t + 185 * DZIEN);
  assert.ok(g.getClass(b));
});

test("kod dostępu: potrzebny tylko wtedy, gdy jest ustawiony", () => {
  g.sprawdzKod("");
  process.env.VAIRO_KOD = "SZKOLA-27, DRUGI";
  assert.throws(() => g.sprawdzKod(""), g.GameError);
  assert.throws(() => g.sprawdzKod("zly"), g.GameError);
  g.sprawdzKod(" szkola27 "); g.sprawdzKod("drugi");
  for (let i = 0; i < 60; i++) assert.throws(() => g.sprawdzKod("zly"));
  assert.throws(() => g.sprawdzKod("drugi"), /Za dużo/);
  delete process.env.VAIRO_KOD;
});

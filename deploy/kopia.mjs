/**
 * Kopia zapasowa bazy. „VACUUM INTO” robi spójną kopię także wtedy, gdy ktoś gra.
 *   node kopia.mjs            jedna kopia teraz
 *   node kopia.mjs codziennie co noc o 3:30, najwyżej 14 kopii
 *   node kopia.mjs sprawdz P  czy plik P da się otworzyć i ile ma klas
 */
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const BAZA = process.env.VAIRO_DB ?? "/dane/vairo-szkoly.db", KOPIE = process.env.VAIRO_KOPIE ?? "/kopie", ILE = 14;
const WZOR = /^vairo-szkoly-\d{4}-\d{2}-\d{2}-\d{4}\.db$/;
const dwie = (n) => String(n).padStart(2, "0");

export function sprawdz(plik) {
  const d = new DatabaseSync(plik, { readOnly: true });
  try {
    if (d.prepare("pragma integrity_check").get().integrity_check !== "ok") throw new Error("plik jest uszkodzony");
    return d.prepare("select count(*) as n from classes").get().n;
  } finally { d.close(); }
}
function kopia() {
  if (!existsSync(BAZA)) return console.log("Nie ma jeszcze bazy, więc nie ma czego kopiować.");
  mkdirSync(KOPIE, { recursive: true });
  const t = new Date(), nazwa = `vairo-szkoly-${t.getFullYear()}-${dwie(t.getMonth() + 1)}-${dwie(t.getDate())}-${dwie(t.getHours())}${dwie(t.getMinutes())}.db`;
  const cel = path.join(KOPIE, nazwa), robocza = `${cel}.tmp`;
  rmSync(robocza, { force: true });
  const d = new DatabaseSync(BAZA);
  d.exec("pragma busy_timeout = 10000");
  d.prepare("vacuum into ?").run(robocza);
  d.close();
  const klas = sprawdz(robocza);
  renameSync(robocza, cel);
  for (const stara of readdirSync(KOPIE).filter((f) => WZOR.test(f)).sort().slice(0, -ILE)) rmSync(path.join(KOPIE, stara));
  console.log(`Kopia gotowa: ${nazwa}, klas: ${klas}`);
}

const [tryb, plik] = process.argv.slice(2);
if (tryb === "sprawdz") console.log(`Plik jest dobry. Klas: ${sprawdz(plik)}`);
else if (tryb === "codziennie") {
  const raz = () => { try { kopia(); } catch (e) { console.error("KOPIA SIĘ NIE UDAŁA:", e.message); } };
  const zaplanuj = () => {
    const t = new Date(), n = new Date(t);
    n.setHours(3, 30, 0, 0);
    if (n <= t) n.setDate(n.getDate() + 1);
    setTimeout(() => { raz(); zaplanuj(); }, n - t);
  };
  raz(); zaplanuj();
} else kopia();

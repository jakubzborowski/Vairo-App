import { db } from "./db.ts";

/**
 * Stare klasy znikają same. Liczy się ostatnie użycie: wejście nauczyciela,
 * ruch w grze albo otwarty ekran zespołu. 180 dni wystarcza, żeby klasa
 * przetrwała wakacje. Kopie zapasowe żyją najwyżej 14 dni (deploy/kopia.mjs).
 */
const DZIEN = 86_400_000;
const zEnv = Math.round(Number(process.env.VAIRO_DNI));
export const DNI = Number.isFinite(zEnv) && zEnv >= 30 ? zEnv : 180;
export const DNI_POKAZOWA = 7;

const OSTATNIO = "max(c.used_at, c.created_at, c.phase_at, coalesce((select max(t.seen_at) from teams t where t.class_id = c.id), 0))";
export function usunieSie(classId: number): number {
  const r = db().prepare(`select ${OSTATNIO} as o, c.demo from classes c where c.id = ?`).get(classId) as { o: number; demo: number };
  return r.o + (r.demo ? DNI_POKAZOWA : DNI) * DZIEN;
}
/** Usuwa wszystko, co należy do klasy: zespoły, wpisy, głosy, sesje. */
export function sprzatnij(teraz = Date.now()): number {
  return Number(db().prepare(`delete from classes where id in (select c.id from classes c where ${OSTATNIO} < ? - (case when c.demo = 1 then ? else ? end))`)
    .run(teraz, DNI_POKAZOWA * DZIEN, DNI * DZIEN).changes);
}
/** Zapisujemy najwyżej raz na godzinę, żeby samo oglądanie nie obciążało bazy. */
export function uzyta(row: { id: number; used_at: number }) {
  if (Date.now() - row.used_at > 3_600_000) db().prepare("update classes set used_at = ? where id = ?").run(Date.now(), row.id);
}

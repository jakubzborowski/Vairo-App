import { randomInt, randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { db, tx } from "./db.ts";
import { demoDay, isGra, lekcjaGry, ostatnia, rynek, type GraId } from "./gry.ts";
import { pieniadze, praca, type Wynik } from "./gry/skutki.ts";
import { decyzja } from "./gry/typy.ts";
import type { FieldBlock } from "./lekcje.ts";
import { BIZ, isBiz, MARKET_ROUNDS, START, marketPoints, normalizeDecision, replay, type BizId, type Decision, type MonthResult } from "./market.ts";
import { scal } from "./scal.ts";
import { ZAWODY, isSzkola, type Szkola } from "./szkoly.ts";
import { BLEDY, bledy, itemDone, lessonPoints, lessonProgress, sanitize, text, type Item, type Values } from "./punkty.ts";

export type Phase = "lobby" | "praca" | "wynik";
export type ClassRow = {
  id: number; code: string; name: string; pin: string; token: string; round: number; phase: Phase;
  show_rank: number; phase_at: number; created_at: number; version: number; flow: number; school: string; zawod: string; proste: number; ukr: number; used_at: number; demo: number; paused: number; gra: string;
};
export type TeamRow = { id: number; class_id: number; name: string; size: number; color: number; key: string; pin: string; seen_at: number; opinion: string };
export type Review = { note: string; fixed: number };

export type TeamView = {
  id: number; name: string; size: number; color: number; pin: string; key: string; seenAt: number; opinion: string;
  entries: Record<number, Values>;
  reviews: Record<number, Review>;
  bizId: BizId | null;
  months: MonthResult[];
  skutki: Wynik[]; // gry „Moje pieniądze” i „Moja praca”
  evidence: number; market: number; final: number; votes: number; total: number;
  progress: number; // bieżąca runda, 0–100
  savedNow: boolean;
  rank: number;
};
export type ClassView = {
  gra: GraId; ostatnia: number;
  id: number; code: string; name: string; round: number; phase: Phase; showRank: boolean; phaseAt: number;
  version: number; flow: number; szkola: Szkola; zawod: string; proste: boolean; ukr: boolean; paused: number; tablica: string; teams: TeamView[];
  log: Record<number, { started: number; closed: number | null }>;
};

export class GameError extends Error {}

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // bez 0/O, 1/I/L
export const MAX_TEAMS = 12;
const now = () => Date.now();
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const pinHash = (pin: string, salt = randomBytes(12).toString("hex")) => `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
function pinOk(pin: string, stored: string) {
  const [salt, expected] = stored.split(":");
  return timingSafeEqual(scryptSync(pin, salt, 32), Buffer.from(expected, "hex"));
}
const graOf = (row: { gra?: string }): GraId => (isGra(row.gra) ? row.gra : "firma");
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
export const normCode = (v: unknown) => clean(v, 12).toUpperCase().replace(/[^A-Z0-9]/g, "");

const bump = (id: number, flow = false) =>
  db().prepare(`update classes set version = version + 1${flow ? ", flow = flow + 1" : ""} where id = ?`).run(id);

export const getClass = (code: string) =>
  db().prepare("select * from classes where code = ?").get(normCode(code)) as ClassRow | undefined;

/* ---------- nauczyciel ---------- */

const zawodFor = (szkola: Szkola, v: unknown) => ZAWODY.find((z) => z.id === v && z.szkoly.includes(szkola))?.id ?? "";

/** Klasa może być otwarta na kilku komputerach naraz: laptop, rzutnik, pokój nauczycielski. */
const MAX_SESSIONS = 8;
function addSession(classId: number, token: string) {
  db().prepare("insert into sessions (token, class_id, created_at) values (?,?,?)").run(hash(token), classId, now());
  db().prepare("delete from sessions where class_id = ? and token not in (select token from sessions where class_id = ? order by created_at desc, rowid desc limit ?)").run(classId, classId, MAX_SESSIONS);
}

/** Klucz do samej tablicy: można go otworzyć na komputerze przy rzutniku bez hasła. Niczego nie zmienia w klasie. */
export const boardKey = (row: Pick<ClassRow, "pin" | "code">) => hash(`tablica:${row.code}:${row.pin}`).slice(0, 20);

/** Kod dostępu dla nauczycieli (VAIRO_KOD). Bez niego klasę może założyć każdy, kto zna adres. */
export const potrzebnyKod = () => !!process.env.VAIRO_KOD?.trim();
export function sprawdzKod(raw: unknown) {
  if (!potrzebnyKod()) return;
  limit("kod", 60);
  const kody = process.env.VAIRO_KOD!.split(",").map((k) => normCode(k)).filter(Boolean);
  if (!kody.includes(normCode(raw))) { miss("kod"); throw new GameError("Kod dostępu się nie zgadza. Dostajesz go razem z grą."); }
}
/** Hamulec na wypadek, gdyby ktoś zakładał klasy automatem. */
export function hamulec(co: "klasa" | "pokaz") {
  if (recent(`nowe:${co}`).length >= 60) throw new GameError("Bardzo dużo osób zakłada teraz klasy. Spróbuj za kilka minut.");
  miss(`nowe:${co}`);
}
export const oznaczPokazowa = (code: string) => db().prepare("update classes set demo = 1 where code = ?").run(code);

export function createClass(nameRaw: unknown, pinRaw: unknown, schoolRaw: unknown = "lo", proste = false, graRaw: unknown = "firma") {
  const name = clean(nameRaw, 40);
  const pin = clean(pinRaw, 30);
  if (name.length < 2) throw new GameError("Wpisz nazwę klasy, na przykład „2B, biznes i zarządzanie”.");
  if (pin.length < 6) throw new GameError("Hasło musi mieć co najmniej 6 znaków.");
  const school = isSzkola(schoolRaw) ? schoolRaw : "lo";
  const token = randomBytes(24).toString("base64url");
  let code = "";
  do {
    code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  } while (getClass(code));
  db().prepare("insert into classes (code, name, pin, token, phase_at, created_at, school, proste, gra) values (?,?,?,?,?,?,?,?,?)")
    .run(code, name, pinHash(pin), "", now(), now(), school, proste ? 1 : 0, isGra(graRaw) ? graRaw : "firma");
  addSession(getClass(code)!.id, token);
  return { code, token };
}

/**
 * Kod klasy wisi na tablicy, więc uczeń może wpisywać złe hasła. Limit dotyczy
 * tylko nowych urządzeń: komputer, na którym klasa jest już otwarta, działa dalej.
 */
const MAX_PIN = 30;
export function openClass(codeRaw: unknown, pinRaw: unknown) {
  const code = normCode(codeRaw);
  limit(`pin:${code}`, MAX_PIN);
  const row = getClass(code);
  if (!row || !pinOk(clean(pinRaw, 30), row.pin)) {
    miss(`pin:${code}`);
    throw new GameError("Kod klasy albo hasło się nie zgadza.");
  }
  const token = randomBytes(24).toString("base64url");
  addSession(row.id, token);
  return { code: row.code, token };
}

export function isTeacher(row: ClassRow | undefined, token: string | undefined): row is ClassRow {
  if (!row || !token) return false;
  return !!db().prepare("select 1 from sessions where class_id = ? and token = ?").get(row.id, hash(token));
}

export function startRound(row: ClassRow) {
  if (row.phase === "praca") throw new GameError("Ta runda już trwa.");
  if (row.round >= ostatnia(graOf(row))) throw new GameError("To była ostatnia runda.");
  const count = (db().prepare("select count(*) as n from teams where class_id = ?").get(row.id) as { n: number }).n;
  if (count === 0) throw new GameError("Najpierw musi dołączyć co najmniej jeden zespół.");
  const next = row.round + 1;
  tx(() => {
    db().prepare("update classes set round = ?, phase = 'praca', paused = 0, phase_at = ? where id = ?").run(next, now(), row.id);
    db().prepare("insert into rounds (class_id, round, started_at) values (?,?,?) on conflict do update set started_at = excluded.started_at, closed_at = null").run(row.id, next, now());
    bump(row.id, true);
  });
}

export function closeRound(row: ClassRow) {
  if (row.phase !== "praca") throw new GameError("Żadna runda teraz nie trwa.");
  tx(() => {
    db().prepare("update classes set phase = 'wynik', paused = 0, phase_at = ? where id = ?").run(now(), row.id);
    db().prepare("update rounds set closed_at = ? where class_id = ? and round = ?").run(now(), row.id, row.round);
    bump(row.id, true);
  });
}

/** Cofa ostatni ruch. Odpowiedzi zespołów zostają zapisane. */
export function undo(row: ClassRow) {
  if (row.phase === "lobby") throw new GameError("Nie ma czego cofnąć.");
  tx(() => {
    if (row.phase === "wynik") {
      // Minutnik wraca do miejsca, w którym runda się skończyła, a nie do początku lekcji.
      const r = db().prepare("select started_at, closed_at from rounds where class_id = ? and round = ?").get(row.id, row.round) as { started_at: number; closed_at: number | null } | undefined;
      const trwala = r?.closed_at ? Math.max(0, r.closed_at - r.started_at) : 0;
      db().prepare("update classes set phase = 'praca', phase_at = ? where id = ?").run(now() - trwala, row.id);
      const lekcja = lekcjaGry(graOf(row), row.round);
      if (lekcja?.kroki) for (const e of db().prepare("select e.team_id as id, e.data from entries e join teams t on t.id = e.team_id where t.class_id = ? and e.round = ?").all(row.id, row.round) as { id: number; data: string }[]) {
        const dane = JSON.parse(e.data) as Values;
        const gotowe = lekcja.blocks!.filter((b) => b.kind === "single" && decyzja(b.rodzaj) && itemDone(b, (dane[b.key] ?? {}) as Item)).map((b) => b.key);
        db().prepare("update entries set data = ? where team_id = ? and round = ?").run(JSON.stringify({ ...dane, [ZAMEK]: gotowe.join(",") }), e.id, row.round);
      }
      db().prepare("update rounds set closed_at = null where class_id = ? and round = ?").run(row.id, row.round);
    } else {
      const prev = row.round - 1;
      db().prepare("update classes set round = ?, phase = ?, phase_at = ? where id = ?").run(prev, prev === 0 ? "lobby" : "wynik", now(), row.id);
      db().prepare("delete from rounds where class_id = ? and round = ?").run(row.id, row.round);
    }
    bump(row.id, true);
  });
}

/** Pauza zatrzymuje tylko minutnik. Po wznowieniu lekcja toczy się od tego samego miejsca. */
export function pause(row: ClassRow) {
  if (row.phase !== "praca") throw new GameError("Żadna runda teraz nie trwa.");
  if (row.paused) db().prepare("update classes set phase_at = phase_at + ?, paused = 0 where id = ?").run(now() - row.paused, row.id);
  else db().prepare("update classes set paused = ? where id = ?").run(now(), row.id);
  bump(row.id);
}

export function toggleRank(row: ClassRow) {
  db().prepare("update classes set show_rank = 1 - show_rank where id = ?").run(row.id);
  bump(row.id, true);
}

export function saveSettings(row: ClassRow, schoolRaw: unknown, zawodRaw: unknown, proste: boolean, ukr = false) {
  const school = isSzkola(schoolRaw) ? schoolRaw : "lo";
  db().prepare("update classes set school = ?, zawod = ?, proste = ?, ukr = ? where id = ?").run(school, zawodFor(school, zawodRaw), proste ? 1 : 0, ukr ? 1 : 0, row.id);
  bump(row.id, true);
}

const ownTeam = (row: ClassRow, teamId: number) => {
  const team = db().prepare("select * from teams where id = ? and class_id = ?").get(teamId, row.id) as TeamRow | undefined;
  if (!team) throw new GameError("Nie ma takiego zespołu w tej klasie.");
  return team;
};

export function sendBack(row: ClassRow, teamId: number, round: number, noteRaw: unknown) {
  const team = ownTeam(row, teamId);
  if (!lekcjaGry(graOf(row), round)?.blocks || round > row.round) throw new GameError("Tej rundy nie można odesłać do poprawy.");
  const note = clean(noteRaw, 200);
  if (note.length < 5) throw new GameError("Napisz krótko, co zespół ma poprawić.");
  db().prepare("insert into reviews (team_id, round, note, fixed) values (?,?,?,0) on conflict do update set note = excluded.note, fixed = 0").run(team.id, round, note);
  bump(row.id, true);
}

export function acceptWork(row: ClassRow, teamId: number, round: number) {
  const team = ownTeam(row, teamId);
  db().prepare("delete from reviews where team_id = ? and round = ?").run(team.id, round);
  bump(row.id, true);
}

export function saveOpinion(row: ClassRow, teamId: number, value: unknown) {
  const team = ownTeam(row, teamId);
  db().prepare("update teams set opinion = ? where id = ?").run(typeof value === "string" ? value.trim().slice(0, 1200) : "", team.id);
  bump(row.id);
}

export function removeTeam(row: ClassRow, teamId: number) {
  const team = ownTeam(row, teamId);
  db().prepare("delete from teams where id = ?").run(team.id);
  bump(row.id, true);
}

export function deleteClass(row: ClassRow, confirm: unknown) {
  if (normCode(confirm) !== row.code) throw new GameError("Wpisz kod klasy, żeby potwierdzić usunięcie.");
  db().prepare("delete from classes where id = ?").run(row.id);
}

/* ---------- zespół ---------- */

export function joinTeam(codeRaw: unknown, nameRaw: unknown, sizeRaw: unknown): string {
  const row = getClass(normCode(codeRaw));
  if (!row) throw new GameError("Nie ma klasy z takim kodem. Sprawdźcie kod na tablicy.");
  const name = clean(nameRaw, 24);
  if (name.length < 2) throw new GameError("Wymyślcie nazwę zespołu, co najmniej 2 znaki.");
  const size = Math.min(8, Math.max(1, Math.round(Number(sizeRaw)) || 1));
  return tx(() => {
    const existing = db().prepare("select name, color from teams where class_id = ?").all(row.id) as { name: string; color: number }[];
    if (existing.length >= MAX_TEAMS) throw new GameError(`W tej klasie jest już ${MAX_TEAMS} zespołów. Dołączcie do któregoś z nich.`);
    if (existing.some((t) => t.name.toLowerCase() === name.toLowerCase())) throw new GameError("Taka nazwa już jest w klasie. Jeśli to Wasz zespół, wróćcie do gry numerem zespołu.");
    const used = new Set(existing.map((t) => t.color));
    const color = Array.from({ length: MAX_TEAMS }, (_, i) => i).find((i) => !used.has(i)) ?? 0;
    const key = randomBytes(15).toString("base64url");
    const pins = new Set((db().prepare("select pin from teams where class_id = ?").all(row.id) as { pin: string }[]).map((t) => t.pin));
    let pin = "";
    do pin = String(randomInt(1000, 10000)); while (pins.has(pin));
    db().prepare("insert into teams (class_id, name, size, color, key, pin, seen_at) values (?,?,?,?,?,?,?)").run(row.id, name, size, color, key, pin, now());
    bump(row.id);
    return key;
  });
}

export function returnTeam(codeRaw: unknown, pinRaw: unknown): string {
  const code = normCode(codeRaw);
  limit(`zespol:${code}`, 40);
  const row = getClass(code);
  const team = row && (db().prepare("select key from teams where class_id = ? and pin = ?").get(row.id, clean(pinRaw, 4)) as { key: string } | undefined);
  if (!team) {
    miss(`zespol:${code}`);
    throw new GameError("Nie ma zespołu z takim numerem. Numer zna też nauczyciel.");
  }
  return team.key;
}

export function getTeam(key: string) {
  const team = db().prepare("select * from teams where key = ?").get(key) as TeamRow | undefined;
  if (!team) return null;
  const row = db().prepare("select * from classes where id = ?").get(team.class_id) as ClassRow;
  return { team, row };
}

export function touch(teamId: number) {
  db().prepare("update teams set seen_at = ? where id = ?").run(now(), teamId);
}

/** Rośnie przy każdym zapisie. Po niej drugie urządzenie zespołu poznaje, że jest coś nowego. */
export const wersjaWpisu = (teamId: number, round: number) =>
  (db().prepare("select updated_at as v from entries where team_id = ? and round = ?").get(teamId, round) as { v: number } | undefined)?.v ?? 0;
/** Znacznik całej pracy zespołu: wpisy i głosy. */
export const znacznikZespolu = (teamId: number) =>
  `${(db().prepare("select coalesce(sum(updated_at), 0) as v from entries where team_id = ?").get(teamId) as { v: number }).v}:${votesOf(teamId).sort((a, b) => a - b).join(",")}`;

function put(teamId: number, classId: number, round: number, data: unknown) {
  tx(() => {
    db().prepare("insert into entries (team_id, round, data, updated_at) values (?,?,?,?) on conflict do update set data = excluded.data, updated_at = excluded.updated_at")
      .run(teamId, round, JSON.stringify(data), Math.max(now(), wersjaWpisu(teamId, round) + 1));
    bump(classId);
  });
}

/** Zapis wysłany w ostatniej sekundzie jeszcze się liczy: autozapis czeka sekundę. */
const GRACE = 5000;
const wOstatniejChwili = (row: ClassRow, round: number) => row.round === round && row.phase === "wynik" && now() - row.phase_at < GRACE;

/** Rundy 1–4 można uzupełniać, dopóki klasa nie wejdzie na rynek. Odesłaną pracę zawsze. */
export function canEdit(row: { round: number; phase: Phase; gra?: string }, round: number, sentBack: boolean) {
  if (!lekcjaGry(graOf(row), round)?.blocks || round > row.round) return false;
  if (sentBack) return true;
  if (graOf(row) === "firma" && round <= 4) return row.round <= 4;
  return row.round === round && row.phase === "praca";
}

/**
 * Których decyzji nie da się już zmienić. Po zamknięciu rundy wszystkich, bo skutek
 * widać. Gdy nauczyciel otworzy rundę ponownie, tylko tych, które były wtedy gotowe.
 */
const ZAMEK = "_zamek";
export function zamknieteDecyzje(row: ClassRow, round: number, stored?: Values): string[] {
  const kroki = (lekcjaGry(graOf(row), round)?.blocks ?? []).filter((b): b is FieldBlock => b.kind === "single" && decyzja(b.rodzaj));
  if (row.round === round && row.phase === "praca") return text(stored?.[ZAMEK]).split(",").filter(Boolean);
  const gotowe = wOstatniejChwili(row, round) ? kroki.filter((b) => itemDone(b, (stored?.[b.key] ?? {}) as Item)) : kroki;
  return gotowe.map((b) => b.key);
}

export function saveWork(key: string, round: number, raw: unknown, base?: unknown): Values {
  const found = getTeam(key);
  if (!found) throw new GameError("Nie ma takiego zespołu.");
  const { team, row } = found;
  const review = db().prepare("select * from reviews where team_id = ? and round = ?").get(team.id, round) as Review | undefined;
  const lesson = lekcjaGry(graOf(row), round);
  if (!lesson?.blocks || !(canEdit(row, round, !!review) || wOstatniejChwili(row, round))) throw new GameError("Ta runda jest już zamknięta. Poproście nauczyciela, żeby ją otworzył.");
  let next = sanitize(lesson, raw);
  const stored = readEntries(team.id)[round];
  if (base !== undefined && stored) next = sanitize(lesson, scal(sanitize(lesson, base), next, stored));
  if (lesson.kroki) {
    const zamkniete = zamknieteDecyzje(row, round, stored);
    for (const b of lesson.blocks) if (b.kind === "single") {
      const dawne = stored?.[b.key] as Item | undefined;
      if (decyzja(b.rodzaj)) {
        if (zamkniete.includes(b.key)) next[b.key] = dawne ?? {};
      } else if (b.rodzaj === "karty" && dawne) next[b.key] = { ...(next[b.key] as Item), [BLEDY]: [...new Set([...bledy(next[b.key] as Item), ...bledy(dawne)])].join(",") };
    }
  }
  put(team.id, row.id, round, stored?.[ZAMEK] ? { ...next, [ZAMEK]: stored[ZAMEK] } : next);
  if (row.phase === "wynik") bump(row.id, true);
  return next;
}

export function markFixed(key: string, round: number) {
  const found = getTeam(key);
  if (!found) throw new GameError("Nie ma takiego zespołu.");
  db().prepare("update reviews set fixed = 1 where team_id = ? and round = ?").run(found.team.id, round);
  bump(found.row.id, true);
}

/** Typ firmy wybiera się przy pierwszej decyzji, zwykle w rundzie 5. Kto ją przegapił, wybiera później. */
const bizRound = (entries: Record<number, Values>) => MARKET_ROUNDS.find((r) => isBiz(entries[r]?.biz));

export function saveDecision(key: string, round: number, raw: unknown, base?: unknown): Values {
  const found = getTeam(key);
  if (!found) throw new GameError("Nie ma takiego zespołu.");
  const { team, row } = found;
  if (!rynek(graOf(row), round) || row.round !== round || !(row.phase === "praca" || wOstatniejChwili(row, round))) throw new GameError("Ten miesiąc jest już zamknięty.");
  let src = (raw && typeof raw === "object" ? raw : {}) as Decision & { biz?: string };
  const entries = readEntries(team.id);
  if (base !== undefined && entries[round]) src = scal(base, src, entries[round]) as typeof src;
  const chosen = bizRound(entries);
  const bizId = chosen === undefined || chosen === round ? src.biz : entries[chosen].biz;
  if (!isBiz(bizId)) throw new GameError("Wybierzcie najpierw typ firmy.");
  const biz = BIZ[bizId];
  const before = replay(biz, row.code, decisions(entries), round - 1).at(-1)?.after ?? START;
  const next = { ...normalizeDecision(biz, src, before.cash), ...(chosen === undefined || chosen === round ? { biz: bizId } : {}) };
  put(team.id, row.id, round, next);
  if (row.phase === "wynik") bump(row.id, true);
  return next;
}

/** Najwyżej połowa innych zespołów, bo głos na wszystkich niczego nie rozstrzyga. */
export const votesNeeded = (others: number) => (others === 0 ? 0 : Math.max(1, Math.min(2, Math.floor(others / 2))));

export function vote(key: string, targets: unknown) {
  const found = getTeam(key);
  if (!found) throw new GameError("Nie ma takiego zespołu.");
  const { team, row } = found;
  if (!demoDay(graOf(row), row.round) || row.phase !== "praca") throw new GameError("Głosowanie jest otwarte tylko w ostatniej rundzie.");
  const ids = [...new Set((Array.isArray(targets) ? targets : []).map(Number))];
  if (ids.includes(team.id)) throw new GameError("Nie można głosować na własny zespół.");
  const others = (db().prepare("select id from teams where class_id = ? and id <> ?").all(row.id, team.id) as { id: number }[]).map((t) => t.id);
  const need = votesNeeded(others.length);
  if (ids.length !== need || ids.some((id) => !others.includes(id))) throw new GameError(need === 1 ? "Wybierzcie jeden zespół." : "Wybierzcie dokładnie dwa zespoły.");
  tx(() => {
    db().prepare("delete from votes where voter_id = ?").run(team.id);
    for (const id of ids) db().prepare("insert into votes (voter_id, target_id) values (?,?)").run(team.id, id);
    bump(row.id);
  });
}
export const votesOf = (teamId: number) =>
  (db().prepare("select target_id from votes where voter_id = ?").all(teamId) as { target_id: number }[]).map((v) => v.target_id);

/* ---------- odczyt ---------- */

function readEntries(teamId: number): Record<number, Values> {
  const out: Record<number, Values> = {};
  for (const e of db().prepare("select round, data from entries where team_id = ?").all(teamId) as { round: number; data: string }[]) out[e.round] = JSON.parse(e.data);
  return out;
}
export function decisions(entries: Record<number, Values>): Record<number, Decision | undefined> {
  const out: Record<number, Decision | undefined> = {};
  for (const r of MARKET_ROUNDS) if (entries[r]) out[r] = entries[r] as unknown as Decision;
  return out;
}

export function viewClass(row: ClassRow): ClassView {
  const teams = db().prepare("select * from teams where class_id = ? order by id").all(row.id) as TeamRow[];
  const votes = db().prepare("select v.target_id as id, count(*) as n from votes v join teams t on t.id = v.voter_id where t.class_id = ? group by v.target_id").all(row.id) as { id: number; n: number }[];
  const voteMap = new Map(votes.map((v) => [v.id, v.n]));
  const maxVotes = Math.max(0, ...votes.map((v) => v.n));
  const closed = row.phase === "praca" ? row.round - 1 : row.round;
  const gra = graOf(row), final12 = demoDay(gra, row.round);
  const votesVisible = final12 && row.phase === "wynik";

  const views: TeamView[] = teams.map((t) => {
    const entries = readEntries(t.id);
    const reviews: Record<number, Review> = {};
    for (const r of db().prepare("select round, note, fixed from reviews where team_id = ?").all(t.id) as (Review & { round: number })[]) reviews[r.round] = { note: r.note, fixed: r.fixed };
    const pts = (n: number) => (reviews[n] || !entries[n] ? 0 : lessonPoints(lekcjaGry(gra, n)!, entries[n]));
    const skutki = gra === "pieniadze" ? pieniadze(entries, row.code, closed) : gra === "praca" ? praca(entries, closed) : [];
    const evidence = gra === "firma" ? Math.min(40, [1, 2, 3, 4].reduce((s, n) => s + pts(n), 0)) : Math.min(70, Array.from({ length: ostatnia(gra) }, (_, i) => pts(i + 1)).reduce((s, x) => s + x, 0));
    const savedBiz = entries[bizRound(entries) ?? 0]?.biz;
    const bizId = gra === "firma" && isBiz(savedBiz) ? savedBiz : null;
    const months = bizId ? replay(BIZ[bizId], row.code, decisions(entries), Math.min(10, closed)) : [];
    const market = gra !== "firma" ? skutki.reduce((s, w) => s + w.pkt, 0) : bizId ? marketPoints(BIZ[bizId], months) : 0;
    const got = voteMap.get(t.id) ?? 0;
    const final = gra !== "firma" ? 0 : pts(11) + (votesVisible && maxVotes > 0 ? Math.round((10 * got) / maxVotes) : 0);
    const cur = lekcjaGry(gra, row.round);
    const voted = final12 && votesOf(t.id).length > 0;
    const savedNow = final12 ? voted : !!entries[row.round];
    const progress = cur?.blocks ? lessonProgress(cur, entries[row.round] ?? {}) : savedNow ? 100 : 0;
    return {
      id: t.id, name: t.name, size: t.size, color: t.color, pin: t.pin, key: t.key, seenAt: t.seen_at, opinion: t.opinion,
      entries, reviews, bizId, months, skutki, evidence, market, final, votes: votesVisible ? got : 0,
      total: evidence + market + final, progress, savedNow, rank: 0,
    };
  });
  for (const v of views) v.rank = 1 + views.filter((o) => o.total > v.total).length;

  const log: ClassView["log"] = {};
  for (const r of db().prepare("select * from rounds where class_id = ?").all(row.id) as { round: number; started_at: number; closed_at: number | null }[]) log[r.round] = { started: r.started_at, closed: r.closed_at };
  return { gra, ostatnia: ostatnia(gra), id: row.id, code: row.code, name: row.name, round: row.round, phase: row.phase, showRank: !!row.show_rank, phaseAt: row.phase_at, version: row.version, flow: row.flow, szkola: isSzkola(row.school) ? row.school : "lo", zawod: row.zawod, proste: !!row.proste, ukr: !!row.ukr, paused: row.paused, tablica: boardKey(row), teams: views, log };
}

/** Nazwa firmy: z prezentacji, z prototypu albo nazwa zespołu. */
export const firmName = (t: TeamView) =>
  text((t.entries[11]?.pitch as Values | undefined)?.nazwa) || text((t.entries[3]?.rozwiazanie as Values | undefined)?.nazwa) || t.name;

/* ---------- ograniczenie zgadywania haseł (pamięć procesu) ---------- */

const misses = new Map<string, number[]>();
const WINDOW = 10 * 60_000;
function recent(key: string) {
  const list = (misses.get(key) ?? []).filter((t) => now() - t < WINDOW);
  misses.set(key, list);
  return list;
}
function limit(key: string, max: number) {
  if (recent(key).length >= max) throw new GameError("Za dużo nieudanych prób. Spróbujcie ponownie za 10 minut.");
}
function miss(key: string) {
  recent(key).push(now());
}

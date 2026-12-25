import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Baza w jednym pliku (dane/vairo-szkoly.db). Wystarcza do prób na jednym
 * komputerze albo w jednej pracowni. Przed prawdziwym pilotażem przenosimy
 * ją na serwer w UE — patrz README, „Zanim wejdą prawdziwi uczniowie”.
 *
 * Nie ma tu kolumny na imię, nazwisko ani e-mail ucznia. To celowe.
 */
const SCHEMA = `
create table if not exists classes (
  id integer primary key, code text not null unique, name text not null,
  pin text not null, token text not null,
  round integer not null default 0,
  phase text not null default 'lobby' check (phase in ('lobby','praca','wynik')),
  show_rank integer not null default 1,
  phase_at integer not null, created_at integer not null,
  version integer not null default 1, flow integer not null default 1
);
create table if not exists teams (
  id integer primary key, class_id integer not null references classes(id) on delete cascade,
  name text not null, size integer not null, color integer not null,
  key text not null unique, pin text not null, seen_at integer not null default 0,
  opinion text not null default '',
  unique (class_id, name)
);
create table if not exists entries (
  team_id integer not null references teams(id) on delete cascade, round integer not null,
  data text not null, updated_at integer not null, primary key (team_id, round)
);
create table if not exists reviews (
  team_id integer not null references teams(id) on delete cascade, round integer not null,
  note text not null, fixed integer not null default 0, primary key (team_id, round)
);
create table if not exists votes (
  voter_id integer not null references teams(id) on delete cascade,
  target_id integer not null references teams(id) on delete cascade, primary key (voter_id, target_id)
);
create table if not exists rounds (
  class_id integer not null references classes(id) on delete cascade, round integer not null,
  started_at integer not null, closed_at integer, primary key (class_id, round)
);
create table if not exists sessions (
  token text primary key, class_id integer not null references classes(id) on delete cascade, created_at integer not null
);`;

const holder = globalThis as unknown as { __vairoDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (!holder.__vairoDb) {
    const file = process.env.VAIRO_DB ?? path.join(process.cwd(), "dane", "vairo-szkoly.db");
    if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
    const conn = new DatabaseSync(file);
    conn.exec("pragma journal_mode = wal; pragma foreign_keys = on; pragma busy_timeout = 4000; pragma secure_delete = on;");
    conn.exec(SCHEMA);
    // Kolumny dodane po pierwszej wersji: stara baza dostaje je przy starcie.
    const have = new Set((conn.prepare("pragma table_info(classes)").all() as { name: string }[]).map((c) => c.name));
    for (const [name, def] of [["school", "text not null default 'lo'"], ["zawod", "text not null default ''"], ["proste", "integer not null default 0"], ["paused", "integer not null default 0"], ["used_at", "integer not null default 0"], ["demo", "integer not null default 0"], ["ukr", "integer not null default 0"], ["gra", "text not null default 'firma'"]]) if (!have.has(name)) conn.exec(`alter table classes add column ${name} ${def}`);
    holder.__vairoDb = conn;
  }
  return holder.__vairoDb;
}

export function tx<T>(fn: () => T): T {
  const conn = db();
  conn.exec("begin immediate");
  try {
    const result = fn();
    conn.exec("commit");
    return result;
  } catch (error) {
    conn.exec("rollback");
    throw error;
  }
}

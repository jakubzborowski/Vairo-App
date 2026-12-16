#!/usr/bin/env node
/**
 * Stawia schemat Vairo na PUSTEJ bazie (np. projekt `vairo-test` w Supabase):
 * profiles.sql → fix_ensure_profile.sql → migracje w kolejności z
 * supabase/README.md. Zastępuje SQL Editor, który nie przyjmuje plików
 * z tłumaczeniami (~1,6 MB).
 *
 * Użycie (PowerShell, z katalogu repo):
 *   npm install --no-save pg
 *   $env:TEST_DATABASE_URL = "postgresql://postgres.<ref>:<hasło>@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"
 *   node scripts/db-build-test.mjs
 *
 * Bezpieczniki — skrypt NIE ruszy bazy, która ma już dane:
 *   - odmawia, gdy w bazie istnieje public.profiles (czyli np. produkcja),
 *   - przed startem pokazuje host i każe wpisać nazwę projektu z adresu.
 * Zmienna nazywa się TEST_DATABASE_URL celowo — żeby nie podać tu
 * przypadkiem adresu z .env produkcji.
 *
 * Zatrzymuje się na pierwszym błędzie i mówi, w którym pliku. Wszystkie
 * migracje są idempotentne, więc po poprawce można odpalić od nowa z
 * `--from=<numer>` (np. --from=047). To działa tylko na bazie, którą ten
 * skrypt założył (pusty schemat `vairo_test_marker`), więc nie na produkcji.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import readline from "node:readline/promises";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const supabaseDir = path.join(root, "supabase");

function migrationOrder() {
  const readme = readFileSync(path.join(supabaseDir, "README.md"), "utf8");
  const files = ["profiles.sql", "fix_ensure_profile.sql"];
  for (const match of readme.matchAll(/`(migrations\/[0-9a-z_]+\.sql)`/g)) {
    if (!files.includes(match[1])) files.push(match[1]);
  }
  return files;
}

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

async function main() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    fail(
      "Brak TEST_DATABASE_URL. Skopiuj adres z Supabase (projekt vairo-test → Connect → Session pooler),\n" +
        '  wstaw hasło bazy i ustaw: $env:TEST_DATABASE_URL = "postgresql://..."'
    );
  }

  const fromArg = process.argv.find((a) => a.startsWith("--from="));
  const from = fromArg ? fromArg.slice("--from=".length) : null;

  let pg;
  try {
    pg = (await import("pg")).default;
  } catch {
    fail("Brak paczki pg. Najpierw: npm install --no-save pg");
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    fail("TEST_DATABASE_URL nie wygląda jak adres postgresql://…");
  }
  const user = decodeURIComponent(parsed.username);
  const ref = user.includes(".") ? user.split(".")[1] : parsed.hostname.split(".")[1] ?? parsed.hostname;

  const client = new pg.Client({
    connectionString: url,
    ssl: parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" ? false : { rejectUnauthorized: false },
    statement_timeout: 0,
    query_timeout: 0,
  });
  try {
    await client.connect();
  } catch (error) {
    fail(`Nie udało się połączyć: ${error.message}\n  Sprawdź hasło i czy to adres „Session pooler”.`);
  }

  const { rows } = await client.query(
    "select to_regclass('public.profiles') is not null as has_profiles, exists (select 1 from pg_extension where extname = 'pg_cron') as has_cron, exists (select 1 from pg_namespace where nspname = 'vairo_test_marker') as is_test"
  );
  if (from && !rows[0].is_test) {
    await client.end();
    fail("--from działa tylko na bazie postawionej tym skryptem (znacznik vairo_test_marker). Ta go nie ma — nic nie zmieniono.");
  }
  if (rows[0].has_profiles && !from) {
    await client.end();
    fail(
      "Ta baza ma już tabelę profiles — to nie jest pusta baza testowa (może produkcja?). Nic nie zmieniono.\n" +
        "  Jeśli to ta sama testowa baza po przerwanym biegu: dodaj --from=<numer migracji>, od której wznowić."
    );
  }
  if (!rows[0].has_cron) {
    await client.end();
    fail("Najpierw włącz pg_cron: Supabase (vairo-test) → Database → Extensions → pg_cron → Enable. Nic nie zmieniono.");
  }

  let files = migrationOrder();
  if (from) {
    const index = files.findIndex((f) => path.basename(f).startsWith(from));
    if (index < 0) fail(`Nie ma migracji zaczynającej się od „${from}”.`);
    files = files.slice(index);
  }

  console.log(`\nBaza: ${parsed.hostname}  (projekt: ${ref})`);
  console.log(`Do odpalenia: ${files.length} plików, od ${files[0]} do ${files.at(-1)}.`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`Wpisz identyfikator projektu (${ref}), żeby potwierdzić: `)).trim();
  rl.close();
  if (answer !== ref) {
    await client.end();
    fail("Identyfikator się nie zgadza. Nic nie zmieniono.");
  }

  // Znacznik bazy testowej: bez niego --from odmawia (np. na produkcji).
  await client.query("create schema if not exists vairo_test_marker; comment on schema vairo_test_marker is 'Baza postawiona przez scripts/db-build-test.mjs — testowa.'");

  const started = Date.now();
  for (const [index, file] of files.entries()) {
    const sql = readFileSync(path.join(supabaseDir, file), "utf8");
    const label = `[${String(index + 1).padStart(2)}/${files.length}] ${file}`;
    process.stdout.write(`${label} … `);
    const t0 = Date.now();
    try {
      await client.query(sql);
    } catch (error) {
      console.log("BŁĄD");
      await client.end();
      fail(
        `${file}: ${error.message}${error.position ? ` (znak ${error.position})` : ""}\n` +
          `  Po poprawce wznów: node scripts/db-build-test.mjs --from=${path.basename(file).split("_")[0]}`
      );
    }
    console.log(`ok (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  }

  await client.end();
  console.log(`\n✓ Gotowe: ${files.length} plików w ${Math.round((Date.now() - started) / 1000)} s.`);
  console.log("  Teraz w SQL Editorze projektu vairo-test odpal supabase/SPRAWDZ_MIGRACJE.sql — wszystko powinno mieć „t”.");
}

main().catch((error) => fail(error.message));

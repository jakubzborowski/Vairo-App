#!/usr/bin/env node
/**
 * Buduje migrację SQL z pliku treści JSON.
 *
 *   node scripts/build-content.mjs ambition-v1
 *   npm run content:build -- ambition-v1
 *
 * Dlaczego SQL, a nie zapis przez klienta Supabase: zespół i tak wkleja
 * migracje do SQL Editora, więc nie potrzebujemy service role key w .env.
 *
 * Skrypt najpierw WALIDUJE treść (nieznane typy pól, duplikaty kluczy,
 * `summary` wskazujący na nieistniejące pole), a dopiero potem generuje SQL.
 * Wygenerowany plik jest idempotentny i usuwa elementy, które zniknęły z JSON-a.
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = join(ROOT, "supabase", "content");
const MIGRATIONS_DIR = join(ROOT, "supabase", "migrations");

const FIELD_KINDS = new Set([
  "short_text", "long_text", "list_short", "list_long", "scale", "select",
  "multi_select", "number", "date", "files", "links", "checkmark",
  "sentence_template", "summary", "records", "action", "people",
]);

const GOAL_TYPE_IDS = new Set([
  "custom", "product_test", "build_result", "prototype", "customer", "research",
]);

const GOAL_PROOF_KINDS = new Set([
  "sentence", "long_text", "select", "scale", "link", "file", "module_result", "goal_set",
]);

const CATEGORY_KEYS = new Set(["general", "saas", "hardware", "b2b", "b2c"]);

/** Numer migracji nadawany per szablon, żeby pliki nie kolidowały. */
// 039–042: ta sama treść z formami bezosobowymi zamiast męskich
// („pomyślałeś”, „pracujesz sam”) — uwaga recenzenta „brzmieć bardziej po
// polsku”, CLAUDE.md: komunikaty bez rodzaju. Wcześniejsze numery zostają
// historyczne; na świeżej bazie biegną oba, nowszy nadpisuje tekst.
const MIGRATION_NUMBER = {
  ambition: "039",
  // Idea dostała nową wersję treści po uwagach do redesignu (B2C, konkurencja,
  // Hardware). 007 zostaje jako historyczny — tak jak 022/023 przy Preparation.
  // Numer > 021, więc treść Idei może już używać `skip_when`.
  // 058: pole „Stwórz kartę persony” w „Przykładowy użytkownik” (persony, 056).
  // 065: przyciski „Zacznij od” (config.starters) w „Zdefiniuj problem” — pilot nowej formy etapów.
  idea: "065",
  // Kolejne wygenerowanie Preparation (po uwagach do redesignu: punkt
  // „Porozmawiaj z osobami” przeniesiony z Idei). 022–024 zostają historyczne.
  // 059: pola z personami w „Porozmawiaj z osobami” (persony, 056–057).
  // 061: pole „Dodaj zlecenie” w „Osoby potrzebne do konkretnej pracy” (marketplace, 055).
  // 073: „Dodaj zlecenie” prowadzi do kreatora zlecenia z 070 i mówi o płatności
  //      chronionej (wcześniej: „płatność ustalacie bezpośrednio z wykonawcą”).
  preparation: "073",
  execution: "042",
  // MVP było na gałęzi pod 021 i zderzało się z 021_preparation_tools.
  // Treść MVP odwołuje się do typów celów z 025, więc idzie po Execution.
  mvp: "028",
};

/**
 * Od której migracji istnieje kolumna, którą generator umie wypełnić.
 *
 * Plik treści dostaje NISKI numer (Ambition 006, Idea 007), ale generator
 * rośnie razem ze schematem. Bez tej tabeli ponowne `content:build -- idea-v1`
 * dopisywało `skip_when` (powstaje w 021) i `depends_on` (026) do każdego
 * podpunktu Idei — a na świeżej bazie 007 biegnie dwadzieścia migracji
 * wcześniej i kończy się „column does not exist". Błąd nie wychodził przy
 * generowaniu, tylko przy pierwszym stawianiu bazy od zera.
 *
 * Reguła: plik treści odwołuje się wyłącznie do kolumn, które na jego pozycji
 * w kolejności NA PEWNO już istnieją. Nowa kolumna w generatorze = nowy wpis
 * tutaj, z numerem migracji, która ją tworzy.
 */
const COLUMN_SINCE = { skip_when: "021", depends_on: "026" };

/** Czy plik treści tego szablonu może już używać danej kolumny. */
const hasColumn = (doc, column) =>
  Number(MIGRATION_NUMBER[doc.key] ?? "999") > Number(COLUMN_SINCE[column]);

// ---------------------------------------------------------------------------
// Walidacja
// ---------------------------------------------------------------------------

const errors = [];
const fail = (path, message) => errors.push(`${path}: ${message}`);

function validate(doc) {
  if (!doc.key) fail("root", "brak `key`");
  if (!Number.isInteger(doc.version)) fail("root", "`version` musi być liczbą całkowitą");
  if (!doc.title) fail("root", "brak `title`");
  if (!Array.isArray(doc.categories) || doc.categories.length === 0) {
    fail("root", "brak `categories`");
    return new Map();
  }

  // ścieżka pola -> definicja; potrzebne do sprawdzenia źródeł `summary`
  const fieldsByPath = new Map();
  const answerKeys = new Set();
  const skipChecks = [];
  const seen = { categories: new Set(), points: new Set(), subpoints: new Set() };
  const subpointRefs = new Set();
  const dependencyChecks = [];

  for (const category of doc.categories) {
    const cPath = `${doc.key}.${category.key}`;
    if (!CATEGORY_KEYS.has(category.key)) {
      fail(cPath, `nieznana kategoria (dozwolone: ${[...CATEGORY_KEYS].join(", ")})`);
    }
    if (seen.categories.has(category.key)) fail(cPath, "duplikat klucza kategorii");
    seen.categories.add(category.key);

    for (const point of category.points ?? []) {
      const pPath = `${cPath}.${point.key}`;
      if (!point.key) fail(pPath, "punkt bez `key`");
      if (!point.title) fail(pPath, "punkt bez `title`");
      if (seen.points.has(pPath)) fail(pPath, "duplikat klucza punktu");
      seen.points.add(pPath);

      for (const subpoint of point.subpoints ?? []) {
        const sPath = `${pPath}.${subpoint.key}`;
        if (!subpoint.key) fail(sPath, "podpunkt bez `key`");
        if (!subpoint.title) fail(sPath, "podpunkt bez `title`");
        if (seen.subpoints.has(sPath)) fail(sPath, "duplikat klucza podpunktu");
        seen.subpoints.add(sPath);

        const fields = subpoint.fields ?? [];
        if (fields.length === 0) fail(sPath, "podpunkt bez żadnego pola");

        const fieldKeys = new Set();
        for (const field of fields) {
          const fPath = `${sPath}.${field.key}`;
          if (!field.key) fail(fPath, "pole bez `key`");
          if (!field.question) fail(fPath, "pole bez `question`");
          if (!FIELD_KINDS.has(field.kind)) {
            fail(fPath, `nieznany typ pola „${field.kind}”`);
          }
          if (fieldKeys.has(field.key)) fail(fPath, "duplikat klucza pola w podpunkcie");
          fieldKeys.add(field.key);
          if (field.kind === "records" && !(field.config?.columns?.length > 0)) {
            fail(fPath, "bloczek `records` wymaga `config.columns`");
          }
          if (field.kind === "action" && !field.config?.href) {
            fail(fPath, "pole `action` wymaga `config.href`");
          }

          answerKeys.add(
            field.shared ?? `${doc.key}.${point.key}.${subpoint.key}.${field.key}`
          );

          // Ścieżka bez kategorii — `summary` odwołuje się w obrębie szablonu.
          fieldsByPath.set(`${point.key}.${subpoint.key}.${field.key}`, field);
        }

        if (subpoint.skip_when) {
          skipChecks.push([sPath, subpoint.skip_when]);
        }
        if (subpoint.depends_on !== undefined && !Array.isArray(subpoint.depends_on)) {
          fail(sPath, "`depends_on` musi być tablicą kluczy punkt.podpunkt");
        } else if (Array.isArray(subpoint.depends_on)) {
          subpointRefs.add(`${point.key}.${subpoint.key}`);
          dependencyChecks.push([sPath, subpoint.depends_on]);
        } else {
          subpointRefs.add(`${point.key}.${subpoint.key}`);
        }

        if (subpoint.goal_conditions !== undefined) {
          if (!Array.isArray(subpoint.goal_conditions)) {
            fail(sPath, "`goal_conditions` musi być tablicą");
          } else {
            const seenTypes = new Set();
            for (const condition of subpoint.goal_conditions) {
              const cPath = `${sPath}.goal_conditions`;
              if (!GOAL_TYPE_IDS.has(condition.goal_type_id)) {
                fail(cPath, `nieznany goal_type_id „${condition.goal_type_id}”`);
              }
              if (!Number.isInteger(condition.min_count) || condition.min_count < 1) {
                fail(cPath, "`min_count` musi być liczbą całkowitą ≥ 1");
              }
              if (condition.proof_kind && !GOAL_PROOF_KINDS.has(condition.proof_kind)) {
                fail(cPath, `nieznany proof_kind „${condition.proof_kind}”`);
              }
              if (
                condition.counts_when &&
                condition.counts_when !== "completed" &&
                condition.counts_when !== "defined"
              ) {
                fail(cPath, "`counts_when` to `completed` albo `defined`");
              }
              if (seenTypes.has(condition.goal_type_id)) {
                fail(cPath, `duplikat typu „${condition.goal_type_id}”`);
              }
              seenTypes.add(condition.goal_type_id);
            }
          }
        }
      }
    }
  }

  for (const [path, deps] of dependencyChecks) {
    for (const dep of deps) {
      if (!subpointRefs.has(dep)) {
        fail(path, `depends_on wskazuje na nieznany podpunkt „${dep}”`);
      }
    }
  }

  for (const [path, skip] of skipChecks) {
    if (!skip.answer_key) fail(path, "skip_when bez answer_key");
    else if (!answerKeys.has(skip.answer_key)) {
      fail(path, `skip_when wskazuje na nieznane pole „${skip.answer_key}”`);
    }
    if (!skip.one_of && !Object.prototype.hasOwnProperty.call(skip, "equals")) {
      fail(path, "skip_when wymaga `one_of` albo `equals`");
    }
  }

  // Źródła `summary` muszą wskazywać na istniejące pola.
  for (const [path, field] of fieldsByPath) {
    if (field.kind !== "summary") continue;
    for (const source of field.config?.sources ?? []) {
      if (!fieldsByPath.has(source.field)) {
        fail(path, `summary wskazuje na nieistniejące pole „${source.field}”`);
      }
    }
  }

  return fieldsByPath;
}

// ---------------------------------------------------------------------------
// Generowanie SQL
// ---------------------------------------------------------------------------

/** Literał SQL albo NULL. */
const lit = (value) =>
  value === undefined || value === null || value === ""
    ? "null"
    : `'${String(value).replace(/'/g, "''")}'`;

const jsonLit = (value) =>
  value === undefined || value === null
    ? "'{}'::jsonb"
    : `'${JSON.stringify(value).replace(/'/g, "''")}'::jsonb`;

const bool = (value) => (value ? "true" : "false");

/** Tablica kluczy do czyszczenia elementów usuniętych z JSON-a. */
const keyArray = (keys) =>
  keys.length === 0 ? "array[]::text[]" : `array[${keys.map(lit).join(", ")}]`;

function buildSql(doc) {
  const out = [];
  const w = (line = "") => out.push(line);

  w("-- ============================================================================");
  w(`-- ${MIGRATION_NUMBER[doc.key] ?? "0xx"} · Treść etapu: ${doc.title} (v${doc.version})`);
  w("-- ----------------------------------------------------------------------------");
  w("-- PLIK GENEROWANY — nie edytuj ręcznie.");
  w(`-- Źródło: supabase/content/${doc.key}-v${doc.version}.json`);
  w(`-- Regeneracja: npm run content:build -- ${doc.key}-v${doc.version}`);
  w("--");
  w("-- Idempotentny: ponowne uruchomienie aktualizuje treść i usuwa elementy,");
  w("-- które zniknęły z pliku źródłowego. Odpowiedzi userów zostają nietknięte,");
  w("-- bo są kluczowane po answer_key, nie po id.");
  w("-- ============================================================================");
  w();
  w("do $$");
  w("declare");
  w("  v_template uuid;");
  w("  v_category uuid;");
  w("  v_point    uuid;");
  w("  v_subpoint uuid;");
  w("begin");
  w();

  w("  insert into public.stage_templates");
  w("    (key, version, title, subtitle, intro, position, finish_label, published_at)");
  w(`  values (${lit(doc.key)}, ${doc.version}, ${lit(doc.title)}, ${lit(doc.subtitle)},`);
  w(`          ${lit(doc.intro)}, ${doc.position ?? 1}, ${lit(doc.finish_label)}, now())`);
  w("  on conflict (key, version) do update set");
  w("    title = excluded.title, subtitle = excluded.subtitle, intro = excluded.intro,");
  w("    position = excluded.position, finish_label = excluded.finish_label,");
  w("    published_at = now()");
  w("  returning id into v_template;");
  w();

  const categoryKeys = [];

  doc.categories.forEach((category, ci) => {
    categoryKeys.push(category.key);
    w(`  -- ═══ kategoria: ${category.title} ═══`);
    w("  insert into public.stage_categories");
    w("    (template_id, key, title, intro, always_active, position)");
    w(`  values (v_template, ${lit(category.key)}, ${lit(category.title)}, ${lit(category.intro)},`);
    w(`          ${bool(category.always_active)}, ${ci + 1})`);
    w("  on conflict (template_id, key) do update set");
    w("    title = excluded.title, intro = excluded.intro,");
    w("    always_active = excluded.always_active, position = excluded.position");
    w("  returning id into v_category;");
    w();

    const pointKeys = [];

    (category.points ?? []).forEach((point, pi) => {
      pointKeys.push(point.key);
      w(`  -- ── punkt ${pi + 1}: ${point.title}`);
      w("  insert into public.stage_points");
      w("    (category_id, key, title, description, duration_hint,");
      w("     guide_body, guide_sources, guide_source_label, shared_key, position)");
      w(`  values (v_category, ${lit(point.key)}, ${lit(point.title)}, ${lit(point.description)},`);
      w(`          ${lit(point.duration_hint)}, ${lit(point.guide_body)},`);
      w(`          ${jsonLit(point.guide_sources ?? [])}, ${lit(point.guide_source_label)},`);
      w(`          ${lit(point.shared ?? null)}, ${pi + 1})`);
      w("  on conflict (category_id, key) do update set");
      w("    title = excluded.title, description = excluded.description,");
      w("    duration_hint = excluded.duration_hint, guide_body = excluded.guide_body,");
      w("    guide_sources = excluded.guide_sources,");
      w("    guide_source_label = excluded.guide_source_label,");
      w("    shared_key = excluded.shared_key, position = excluded.position");
      w("  returning id into v_point;");
      w();

      const subpointKeys = [];

      (point.subpoints ?? []).forEach((subpoint, si) => {
        subpointKeys.push(subpoint.key);
        const skipSql = subpoint.skip_when ? jsonLit(subpoint.skip_when) : "null";
        const dependsSql = Array.isArray(subpoint.depends_on) && subpoint.depends_on.length
          ? `array[${subpoint.depends_on.map((dep) => lit(dep)).join(", ")}]::text[]`
          : "null";

        // Kolumny dokładane przez późniejsze migracje — tylko tam, gdzie już są.
        const extra = [];
        if (hasColumn(doc, "skip_when")) extra.push(["skip_when", skipSql]);
        if (hasColumn(doc, "depends_on")) extra.push(["depends_on", dependsSql]);
        // Szablon bez danej kolumny nie może jej używać — inaczej wartość
        // z JSON-a zniknęłaby po cichu przy generowaniu.
        if (!hasColumn(doc, "skip_when") && subpoint.skip_when) {
          fail(`${doc.key}.${subpoint.key}`, "skip_when wymaga migracji 021 — ten szablon ma niższy numer");
        }
        if (!hasColumn(doc, "depends_on") && dependsSql !== "null") {
          fail(`${doc.key}.${subpoint.key}`, "depends_on wymaga migracji 026 — ten szablon ma niższy numer");
        }
        const extraCols = extra.map(([column]) => `${column}, `).join("");
        const extraVals = extra.map(([, value]) => `${value}, `).join("");

        w("  insert into public.stage_subpoints");
        w(`    (point_id, key, title, description, is_optional, shared_key, ${extraCols}position)`);
        w(`  values (v_point, ${lit(subpoint.key)}, ${lit(subpoint.title)},`);
        w(`          ${lit(subpoint.description)}, ${bool(subpoint.is_optional)},`);
        w(`          ${lit(subpoint.shared ?? null)}, ${extraVals}${si + 1})`);
        w("  on conflict (point_id, key) do update set");
        w("    title = excluded.title, description = excluded.description,");
        w("    is_optional = excluded.is_optional, shared_key = excluded.shared_key,");
        if (extra.length > 0) {
          w(`    ${extra.map(([column]) => `${column} = excluded.${column}`).join(", ")},`);
        }
        w("    position = excluded.position");
        w("  returning id into v_subpoint;");
        w();

        const fieldKeys = [];

        (subpoint.fields ?? []).forEach((field, fi) => {
          fieldKeys.push(field.key);
          // Stabilny answer_key: gdyby zależał od wygenerowanego id, ponowny
          // import treści osierociłby wszystkie zapisane odpowiedzi.
          const sharedKey =
            field.shared ??
            `${doc.key}.${point.key}.${subpoint.key}.${field.key}`;

          w("  insert into public.stage_fields");
          w("    (subpoint_id, key, kind, question, help, example,");
          w("     is_required, shared_key, config, position)");
          w(`  values (v_subpoint, ${lit(field.key)}, ${lit(field.kind)},`);
          w(`          ${lit(field.question)}, ${lit(field.help)}, ${lit(field.example)},`);
          w(`          ${bool(field.is_required !== false)}, ${lit(sharedKey)},`);
          w(`          ${jsonLit(field.config ?? {})}, ${fi + 1})`);
          w("  on conflict (subpoint_id, key) do update set");
          w("    kind = excluded.kind, question = excluded.question,");
          w("    help = excluded.help, example = excluded.example,");
          w("    is_required = excluded.is_required, shared_key = excluded.shared_key,");
          w("    config = excluded.config, position = excluded.position;");
          w();
        });

        w(`  delete from public.stage_fields`);
        w(`  where subpoint_id = v_subpoint and key <> all(${keyArray(fieldKeys)});`);
        w();

        if (Array.isArray(subpoint.goal_conditions)) {
          const typeIds = [];
          subpoint.goal_conditions.forEach((condition, gi) => {
            typeIds.push(condition.goal_type_id);
            const countsWhen = condition.counts_when === "defined" ? "defined" : "completed";
            const matchAny = condition.match_any_type === true;
            w("  insert into public.stage_goal_conditions");
            w("    (subpoint_id, goal_type_id, min_count, proof_kind, counts_when, match_any_type, position)");
            w(`  values (v_subpoint, ${lit(condition.goal_type_id)}, ${condition.min_count},`);
            w(`          ${condition.proof_kind ? lit(condition.proof_kind) : "null"}, ${lit(countsWhen)}, ${bool(matchAny)}, ${gi + 1})`);
            w("  on conflict (subpoint_id, goal_type_id) do update set");
            w("    min_count = excluded.min_count, proof_kind = excluded.proof_kind,");
            w("    counts_when = excluded.counts_when, match_any_type = excluded.match_any_type,");
            w("    position = excluded.position;");
            w();
          });
          w("  delete from public.stage_goal_conditions");
          w(`  where subpoint_id = v_subpoint and goal_type_id <> all(${keyArray(typeIds)});`);
          w();
        }
      });

      w(`  delete from public.stage_subpoints`);
      w(`  where point_id = v_point and key <> all(${keyArray(subpointKeys)});`);
      w();
    });

    w(`  delete from public.stage_points`);
    w(`  where category_id = v_category and key <> all(${keyArray(pointKeys)});`);
    w();
  });

  w(`  delete from public.stage_categories`);
  w(`  where template_id = v_template and key <> all(${keyArray(categoryKeys)});`);
  w();
  w("end;");
  w("$$;");
  w();
  w("-- Weryfikacja: policz, co wjechało");
  w("select");
  w("  (select count(*) from public.stage_points p");
  w("     join public.stage_categories c on c.id = p.category_id");
  w("     join public.stage_templates t on t.id = c.template_id");
  w(`     where t.key = ${lit(doc.key)}) as punktow,`);
  w("  (select count(*) from public.stage_subpoints s");
  w("     join public.stage_points p on p.id = s.point_id");
  w("     join public.stage_categories c on c.id = p.category_id");
  w("     join public.stage_templates t on t.id = c.template_id");
  w(`     where t.key = ${lit(doc.key)}) as podpunktow,`);
  w("  (select count(*) from public.stage_fields f");
  w("     join public.stage_subpoints s on s.id = f.subpoint_id");
  w("     join public.stage_points p on p.id = s.point_id");
  w("     join public.stage_categories c on c.id = p.category_id");
  w("     join public.stage_templates t on t.id = c.template_id");
  w(`     where t.key = ${lit(doc.key)}) as pol;`);
  w();

  return out.join("\n");
}

// ---------------------------------------------------------------------------

const name = process.argv[2];
if (!name) {
  console.error("Użycie: npm run content:build -- <nazwa-pliku-bez-rozszerzenia>");
  console.error("Przykład: npm run content:build -- ambition-v1");
  process.exit(1);
}

const source = join(CONTENT_DIR, `${name}.json`);
if (!existsSync(source)) {
  console.error(`Nie ma pliku ${source}`);
  process.exit(1);
}

const doc = JSON.parse(readFileSync(source, "utf8"));

// Przewodniki trzymamy osobno — to setki linii prozy wyciągniętej z sekcji
// „Przewodnik" w dokumentach merytorycznych. W głównym pliku treści
// zasłaniałyby strukturę pytań.
const guidesPath = join(CONTENT_DIR, `${name}.guides.json`);
if (existsSync(guidesPath)) {
  const guides = JSON.parse(readFileSync(guidesPath, "utf8"));
  for (const category of doc.categories ?? []) {
    for (const point of category.points ?? []) {
      const guide = guides[category.key]?.[point.guide ?? point.key];
      if (!guide) continue;
      if (guide.body) point.guide_body = guide.body;
      if (guide.sources) point.guide_sources = guide.sources;
    }
  }
}

validate(doc);

function exitOnErrors() {
  if (errors.length === 0) return;
  console.error(`\n✖ Treść ma ${errors.length} ${errors.length === 1 ? "błąd" : "błędów"}:\n`);
  for (const error of errors) console.error(`   ${error}`);
  console.error("");
  process.exit(1);
}

exitOnErrors();

const number = MIGRATION_NUMBER[doc.key] ?? "0xx";
const target = join(MIGRATIONS_DIR, `${number}_content_${name.replace(/-/g, "_")}.sql`);
// Drugie sprawdzenie PO złożeniu SQL-a: część reguł (kolumna użyta w szablonie,
// który na swojej pozycji jeszcze jej nie ma) da się ocenić dopiero przy
// generowaniu. Plik nie powstaje, dopóki obie bramki nie są czyste.
const sql = buildSql(doc);
exitOnErrors();
writeFileSync(target, sql, "utf8");

const counts = doc.categories.reduce(
  (acc, c) => {
    acc.points += (c.points ?? []).length;
    for (const p of c.points ?? []) {
      acc.subpoints += (p.subpoints ?? []).length;
      for (const s of p.subpoints ?? []) acc.fields += (s.fields ?? []).length;
    }
    return acc;
  },
  { points: 0, subpoints: 0, fields: 0 }
);

console.log(`✓ ${doc.title} v${doc.version}`);
console.log(
  `  ${doc.categories.length} kategorii · ${counts.points} punktów · ` +
    `${counts.subpoints} podpunktów · ${counts.fields} pól`
);
console.log(`  → ${target.replace(ROOT + "\\", "").replace(ROOT + "/", "")}`);

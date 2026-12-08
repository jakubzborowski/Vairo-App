/**
 * Ruch na stronie z PostHoga dla panelu wyników (stats.…).
 *
 * Czyta przez API zapytań (HogQL) kluczem osobistym trzymanym WYŁĄCZNIE na
 * serwerze — wspólnik nie potrzebuje konta w PostHogu. Oddajemy same sumy:
 * żadnych identyfikatorów osób, a w ścieżkach stron długie fragmenty
 * (id, tokeny zaproszeń) zamieniamy na „:id”.
 *
 * Env: POSTHOG_PERSONAL_API_KEY (zakres: query:read), POSTHOG_PROJECT_ID,
 * opcjonalnie POSTHOG_API_HOST (domyślnie https://eu.posthog.com).
 */

export type Ranked = { label: string; value: number };

export type PosthogOverview = {
  visitors7: number;
  visitors30: number;
  pageviews7: number;
  pageviews30: number;
  sessions7: number;
  sessions30: number;
  weekly: { week: string; visitors: number; pageviews: number }[];
  sources: Ranked[];
  pages: { path: string; views: number; visitors: number }[];
  devices: Ranked[];
  countries: Ranked[];
};

export type PosthogResult =
  | { state: "ok"; data: PosthogOverview }
  | { state: "missing" }
  | { state: "error" };

/** Wspólny filtr: odsłony z aplikacji, bez panelu wyników i bez localhosta. */
const BASE = `event = '$pageview'
  AND timestamp > now() - INTERVAL 30 DAY
  AND coalesce(properties.$host, '') NOT LIKE 'stats.%'
  AND coalesce(properties.$host, '') NOT LIKE 'localhost%'
  AND coalesce(properties.$host, '') NOT LIKE '127.0.0.1%'`;

const QUERIES = {
  totals: `SELECT
      uniqIf(person_id, timestamp > now() - INTERVAL 7 DAY),
      uniq(person_id),
      countIf(timestamp > now() - INTERVAL 7 DAY),
      count(),
      uniqIf(properties.$session_id, timestamp > now() - INTERVAL 7 DAY),
      uniq(properties.$session_id)
    FROM events WHERE ${BASE}`,
  weekly: `SELECT toStartOfWeek(timestamp, 1) AS w, uniq(person_id), count()
    FROM events
    WHERE event = '$pageview'
      AND timestamp > toStartOfWeek(now(), 1) - INTERVAL 49 DAY
      AND coalesce(properties.$host, '') NOT LIKE 'stats.%'
      AND coalesce(properties.$host, '') NOT LIKE 'localhost%'
      AND coalesce(properties.$host, '') NOT LIKE '127.0.0.1%'
    GROUP BY w ORDER BY w`,
  sources: `SELECT
      if(coalesce(properties.$referring_domain, '') IN ('', '$direct'), '$direct', properties.$referring_domain) AS src,
      uniq(person_id) AS c
    FROM events
    WHERE ${BASE} AND coalesce(properties.$referring_domain, '') NOT LIKE '%vairo-network.com'
    GROUP BY src ORDER BY c DESC LIMIT 8`,
  pages: `SELECT
      replaceRegexpAll(coalesce(properties.$pathname, '/'), '/[A-Za-z0-9_-]{16,}', '/:id') AS p,
      count() AS views,
      uniq(person_id)
    FROM events WHERE ${BASE}
    GROUP BY p ORDER BY views DESC LIMIT 10`,
  devices: `SELECT coalesce(properties.$device_type, '?') AS d, uniq(person_id) AS c
    FROM events WHERE ${BASE} GROUP BY d ORDER BY c DESC LIMIT 5`,
  countries: `SELECT coalesce(properties.$geoip_country_name, '?') AS k, uniq(person_id) AS c
    FROM events WHERE ${BASE} GROUP BY k ORDER BY c DESC LIMIT 8`,
} as const;

type Row = (string | number | null)[];

async function hogql(host: string, projectId: string, key: string, query: string): Promise<Row[]> {
  const response = await fetch(`${host}/api/projects/${encodeURIComponent(projectId)}/query/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
    // Panel nie musi być co do sekundy — 5 minut oszczędza limity API PostHoga.
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    throw new Error(`PostHog ${response.status}`);
  }
  const json = (await response.json()) as { results?: Row[] };
  return Array.isArray(json.results) ? json.results : [];
}

const num = (value: unknown) => (typeof value === "number" ? value : Number(value) || 0);
const ranked = (rows: Row[]): Ranked[] => rows.map((r) => ({ label: String(r[0] ?? "?"), value: num(r[1]) }));

export async function loadPosthogStats(): Promise<PosthogResult> {
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const projectId = process.env.POSTHOG_PROJECT_ID;
  if (!key || !projectId) return { state: "missing" };
  const host = (process.env.POSTHOG_API_HOST ?? "https://eu.posthog.com").replace(/\/$/, "");

  try {
    const run = (q: string) => hogql(host, projectId, key, q);
    const [totals, weekly, sources, pages, devices, countries] = await Promise.all([
      run(QUERIES.totals),
      run(QUERIES.weekly),
      run(QUERIES.sources),
      run(QUERIES.pages),
      run(QUERIES.devices),
      run(QUERIES.countries),
    ]);
    const t = totals[0] ?? [];
    return {
      state: "ok",
      data: {
        visitors7: num(t[0]),
        visitors30: num(t[1]),
        pageviews7: num(t[2]),
        pageviews30: num(t[3]),
        sessions7: num(t[4]),
        sessions30: num(t[5]),
        weekly: weekly.map((r) => ({ week: String(r[0]).slice(0, 10), visitors: num(r[1]), pageviews: num(r[2]) })),
        sources: ranked(sources),
        pages: pages.map((r) => ({ path: String(r[0] ?? "/"), views: num(r[1]), visitors: num(r[2]) })),
        devices: ranked(devices),
        countries: ranked(countries),
      },
    };
  } catch (error) {
    console.error("[stats/posthog]", error instanceof Error ? error.message : error);
    return { state: "error" };
  }
}

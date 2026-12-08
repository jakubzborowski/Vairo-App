import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { isStatsHost, loadMetrics, type MetricsOverview } from "@/lib/metrics";
import { loadPosthogStats, type PosthogOverview, type Ranked } from "@/lib/posthog-stats";
import { getLocale, getT } from "@/i18n/server";
import { LOCALE_TAGS } from "@/i18n/config";
import { formatDate } from "@/i18n/format";

export async function generateMetadata() {
  const t = await getT("stats");
  return { title: t("meta.title"), robots: { index: false, follow: false } };
}
export const dynamic = "force-dynamic";

/**
 * Panel wyników (069) — stats.vairo-network.com. Najpierw ruch z PostHoga
 * (posthog-stats.ts, klucz tylko na serwerze), pod nim agregaty z bazy
 * (metrics_overview). Dostęp: metrics_viewers albo tester platformy —
 * sprawdzany przez bazę, zanim cokolwiek pójdzie do PostHoga.
 * Celowo poza /app: bez menu aplikacji, bez danych zespołów.
 */
export default async function StatsPage() {
  const t = await getT("stats");
  const locale = await getLocale();
  const onStatsHost = isStatsHost((await headers()).get("host"));
  const user = await getCurrentUser();
  if (!user) redirect(onStatsHost ? "/login?next=/" : "/login?next=/stats");

  const supabase = await createClient();
  const { data, denied } = await loadMetrics(supabase);

  if (!data) {
    return (
      <main className="mx-auto flex min-h-svh max-w-[560px] flex-col justify-center gap-3 px-6 text-center">
        <h1 className="font-heading text-[24px] font-semibold text-white">{denied ? t("denied.title") : t("error.title")}</h1>
        <p className="text-[14.5px] leading-relaxed text-[var(--text-muted)]">{denied ? t("denied.body") : t("error.body")}</p>
      </main>
    );
  }

  const posthog = await loadPosthogStats();
  const nf = new Intl.NumberFormat(LOCALE_TAGS[locale]);
  const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "—");

  return (
    <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-5 py-10 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-subtle)]">Vairo</p>
          <h1 className="font-heading text-[28px] font-semibold text-white">{t("title")}</h1>
          <p className="mt-1 text-[14px] text-[var(--text-muted)]">{t("subtitle")}</p>
        </div>
        <p className="text-[12.5px] text-[var(--text-subtle)]">
          {t("generated", {
            date: formatDate(locale, data.generated_at, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }),
          })}
        </p>
      </header>

      <SectionHeading title={t("ph.section")} subtitle={t("ph.sectionSubtitle")} />
      {posthog.state === "ok" ? (
        <PosthogBlock data={posthog.data} locale={locale} nf={nf} t={t} />
      ) : (
        <p className="rounded-2xl border border-white/[0.07] bg-[var(--surface)] px-5 py-4 text-[13.5px] text-[var(--text-muted)]">
          {posthog.state === "missing" ? t("ph.missing") : t("ph.error")}
        </p>
      )}

      <SectionHeading title={t("db.section")} subtitle={t("db.sectionSubtitle")} />

      {/* Kafelki — pojedyncze liczby to nie wykres */}
      <section aria-label={t("totals.label")} className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Tile label={t("totals.accounts")} value={nf.format(data.totals.accounts)} />
        <Tile label={t("totals.onboarded")} value={nf.format(data.totals.onboarded)} note={pct(data.totals.onboarded, data.totals.accounts)} />
        <Tile label={t("totals.startups")} value={nf.format(data.totals.startups)} />
        <Tile label={t("totals.active7")} value={nf.format(data.totals.active_7d)} note={t("totals.activeNote")} />
        <Tile label={t("totals.active30")} value={nf.format(data.totals.active_30d)} />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Panel title={t("weekly.title")} subtitle={t("weekly.subtitle")}>
          <WeeklyBars data={data} locale={locale} labels={{ active: t("weekly.active"), newAccounts: t("weekly.new"), legend: t("weekly.legend") }} />
        </Panel>
        <Panel title={t("funnel.title")} subtitle={t("funnel.subtitle")}>
          <ul className="flex flex-col gap-3">
            {data.funnel.map((value, index) => (
              <li key={index}>
                <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                  <span className="text-[var(--text-muted)]">{t(`funnel.step${index + 1}` as "funnel.step1")}</span>
                  <span className="font-semibold text-white">
                    {nf.format(value)} <span className="font-normal text-[var(--text-subtle)]">· {pct(value, data.funnel[0])}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-white/[0.06]" aria-hidden="true">
                  <div
                    className="h-2.5 rounded-full bg-[var(--cat-b2b)]"
                    style={{ width: data.funnel[0] > 0 ? `${Math.max(2, (value / data.funnel[0]) * 100)}%` : "0%" }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </section>

      <Panel title={t("retention.title")} subtitle={t("retention.subtitle")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[13.5px]">
            <thead className="text-[12px] text-[var(--text-subtle)]">
              <tr>
                <th className="py-2 pr-4 font-medium">{t("retention.cohort")}</th>
                <th className="py-2 pr-4 font-medium">{t("retention.size")}</th>
                <th className="py-2 pr-4 font-medium">{t("retention.w1")}</th>
                <th className="py-2 pr-4 font-medium">{t("retention.w2")}</th>
                <th className="py-2 font-medium">{t("retention.w4")}</th>
              </tr>
            </thead>
            <tbody>
              {data.retention.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-3 text-[var(--text-subtle)]">{t("retention.empty")}</td>
                </tr>
              ) : (
                data.retention.map((row) => (
                  <tr key={row.week} className="border-t border-white/[0.06]">
                    <td className="py-2 pr-4 text-white">{formatDate(locale, row.week, { day: "numeric", month: "short" })}</td>
                    <td className="py-2 pr-4 text-[var(--text-muted)]">{nf.format(row.size)}</td>
                    <td className="py-2 pr-4 text-white">{pct(row.w1, row.size)} <span className="text-[var(--text-subtle)]">({row.w1})</span></td>
                    <td className="py-2 pr-4 text-white">{pct(row.w2, row.size)} <span className="text-[var(--text-subtle)]">({row.w2})</span></td>
                    <td className="py-2 text-white">{pct(row.w4, row.size)} <span className="text-[var(--text-subtle)]">({row.w4})</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12.5px] text-[var(--text-subtle)]">{t("retention.note")}</p>
      </Panel>

      <section className="grid gap-6 lg:grid-cols-3">
        <Panel title={t("stages.title")}>
          <dl className="flex flex-col gap-2 text-[13.5px]">
            {data.stages.map((stage) => (
              <div key={stage.key} className="flex items-baseline justify-between gap-3">
                <dt className="text-[var(--text-muted)]">{t.maybe(`stage.${stage.key}`, stage.key)}</dt>
                <dd className="text-white">
                  {t("stages.value", { started: stage.started, completed: stage.completed })}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title={t("social.title")}>
          <Rows
            rows={[
              [t("social.publicProfiles"), nf.format(data.social.public_profiles)],
              [t("social.publicStartups"), nf.format(data.social.public_startups)],
              [t("social.openRoles"), nf.format(data.social.open_roles)],
              [t("social.applications"), `${nf.format(data.social.applications)} · ${t("social.accepted", { count: data.social.applications_accepted })}`],
              [t("social.contacts"), `${nf.format(data.social.contacts)} · ${t("social.accepted", { count: data.social.contacts_accepted })}`],
              [t("social.messages7"), nf.format(data.social.messages_7d)],
            ]}
          />
        </Panel>
        <Panel title={t("market.title")}>
          <Rows
            rows={[
              [t("market.listings"), nf.format(data.market.listings)],
              [t("market.open"), nf.format(data.market.open)],
              [t("market.inWork"), nf.format(data.market.in_work)],
              [t("market.completed"), nf.format(data.market.completed)],
              [t("market.unpaid"), nf.format(data.market.unpaid)],
              [t("market.offers"), nf.format(data.market.offers)],
              [
                t("market.rating"),
                data.market.avg_rating !== null
                  ? t("market.ratingValue", { rating: data.market.avg_rating, count: data.market.reviews })
                  : "—",
              ],
              [t("market.reports"), nf.format(data.market.reports_open)],
              [t("tools.personas"), nf.format(data.tools.personas)],
              [t("tools.simulations"), nf.format(data.tools.simulations)],
            ]}
          />
        </Panel>
      </section>

      <p className="text-[12.5px] leading-relaxed text-[var(--text-subtle)]">{t("footer")}</p>
    </main>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[var(--surface)] px-4 py-3.5">
      <p className="text-[12.5px] text-[var(--text-subtle)]">{label}</p>
      <p className="mt-1 font-heading text-[26px] font-semibold leading-none text-white">{value}</p>
      {note ? <p className="mt-1.5 text-[12px] text-[var(--text-subtle)]">{note}</p> : null}
    </div>
  );
}

function Panel({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[var(--surface)] p-5">
      <h2 className="font-heading text-[16px] font-semibold text-white">{title}</h2>
      {subtitle ? <p className="mt-1 text-[12.5px] text-[var(--text-subtle)]">{subtitle}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="flex flex-col gap-2 text-[13.5px]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-3">
          <dt className="text-[var(--text-muted)]">{label}</dt>
          <dd className="text-right text-white">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Aktywni w tygodniu — jedna seria, jeden kolor, bez legendy. Liczba nad
 * słupkiem, dymek (title) z pełnym opisem, a pod spodem nowe konta jako tekst —
 * dwie miary o innej skali nie dzielą jednej osi.
 */
function WeeklyBars({
  data,
  locale,
  labels,
}: {
  data: MetricsOverview;
  locale: Parameters<typeof formatDate>[0];
  labels: { active: string; newAccounts: string; legend: string };
}) {
  const max = Math.max(1, ...data.weekly.map((w) => w.active));
  return (
    <div>
      <div className="flex h-[160px] items-end gap-2" role="list" aria-label={labels.active}>
        {data.weekly.map((w) => {
          const date = formatDate(locale, w.week, { day: "numeric", month: "short" });
          return (
            <div
              key={w.week}
              role="listitem"
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
              title={`${date}: ${labels.active} ${w.active} · ${labels.newAccounts} ${w.new_accounts}`}
            >
              <span className="text-[11.5px] text-[var(--text-muted)]">{w.active}</span>
              <div
                className="w-full max-w-[34px] rounded-t-[4px] bg-[var(--cat-b2b)]"
                style={{ height: `${Math.max(2, (w.active / max) * 120)}px` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 border-t border-white/[0.08] pt-2">
        {data.weekly.map((w) => (
          <div key={w.week} className="min-w-0 flex-1 text-center text-[11px] leading-tight text-[var(--text-subtle)]">
            {formatDate(locale, w.week, { day: "numeric", month: "short" })}
            <br />
            <span className="text-[var(--text-muted)]">+{w.new_accounts}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[12px] text-[var(--text-subtle)]">{labels.legend}</p>
    </div>
  );
}

type T = Awaited<ReturnType<typeof getT<"stats">>>;

function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="-mb-4 border-t border-white/[0.08] pt-6">
      <h2 className="font-heading text-[20px] font-semibold text-white">{title}</h2>
      <p className="mt-1 text-[13px] text-[var(--text-muted)]">{subtitle}</p>
    </div>
  );
}

function PosthogBlock({
  data,
  locale,
  nf,
  t,
}: {
  data: PosthogOverview;
  locale: Parameters<typeof formatDate>[0];
  nf: Intl.NumberFormat;
  t: T;
}) {
  const max = Math.max(1, ...data.weekly.map((w) => w.visitors));
  const sourceLabel = (label: string) => (label === "$direct" ? t("ph.direct") : label);
  const deviceLabel = (label: string) => t.maybe(`ph.device.${label}`, label === "?" ? t("ph.unknown") : label);
  return (
    <>
      <section aria-label={t("ph.section")} className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Tile label={t("ph.visitors")} value={nf.format(data.visitors7)} note={t("ph.last30", { value: nf.format(data.visitors30) })} />
        <Tile label={t("ph.sessions")} value={nf.format(data.sessions7)} note={t("ph.last30", { value: nf.format(data.sessions30) })} />
        <Tile label={t("ph.pageviews")} value={nf.format(data.pageviews7)} note={t("ph.last30", { value: nf.format(data.pageviews30) })} />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Panel title={t("ph.weekly")} subtitle={t("ph.weeklySubtitle")}>
          <div className="flex h-[160px] items-end gap-2" role="list" aria-label={t("ph.weekly")}>
            {data.weekly.map((w) => {
              const date = formatDate(locale, w.week, { day: "numeric", month: "short" });
              return (
                <div
                  key={w.week}
                  role="listitem"
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                  title={t("ph.weeklyTip", { date, visitors: w.visitors, pageviews: w.pageviews })}
                >
                  <span className="text-[11.5px] text-[var(--text-muted)]">{w.visitors}</span>
                  <div
                    className="w-full max-w-[34px] rounded-t-[4px] bg-[var(--cat-b2b)]"
                    style={{ height: `${Math.max(2, (w.visitors / max) * 120)}px` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2 border-t border-white/[0.08] pt-2">
            {data.weekly.map((w) => (
              <div key={w.week} className="min-w-0 flex-1 text-center text-[11px] text-[var(--text-subtle)]">
                {formatDate(locale, w.week, { day: "numeric", month: "short" })}
              </div>
            ))}
          </div>
        </Panel>
        <Panel title={t("ph.sources")} subtitle={t("ph.sourcesSubtitle")}>
          <RankedBars rows={data.sources.map((r) => ({ ...r, label: sourceLabel(r.label) }))} nf={nf} empty={t("ph.empty")} />
        </Panel>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel title={t("ph.pages")} subtitle={t("ph.pagesSubtitle")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-[13.5px]">
                <thead className="text-[12px] text-[var(--text-subtle)]">
                  <tr>
                    <th className="py-2 pr-4 font-medium">{t("ph.page")}</th>
                    <th className="py-2 pr-4 text-right font-medium">{t("ph.views")}</th>
                    <th className="py-2 text-right font-medium">{t("ph.people")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.pages.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-3 text-[var(--text-subtle)]">{t("ph.empty")}</td>
                    </tr>
                  ) : (
                    data.pages.map((row) => (
                      <tr key={row.path} className="border-t border-white/[0.06]">
                        <td className="max-w-[360px] truncate py-2 pr-4 font-mono text-[12.5px] text-white">{row.path}</td>
                        <td className="py-2 pr-4 text-right text-white">{nf.format(row.views)}</td>
                        <td className="py-2 text-right text-[var(--text-muted)]">{nf.format(row.visitors)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel title={t("ph.devices")}>
            <RankedBars rows={data.devices.map((r) => ({ ...r, label: deviceLabel(r.label) }))} nf={nf} empty={t("ph.empty")} />
          </Panel>
          <Panel title={t("ph.countries")}>
            <RankedBars
              rows={data.countries.map((r) => ({ ...r, label: r.label === "?" ? t("ph.unknown") : r.label }))}
              nf={nf}
              empty={t("ph.empty")}
            />
          </Panel>
        </div>
      </section>
    </>
  );
}

/** Ranking — jeden kolor, etykieta i liczba tekstem, pasek tylko pokazuje proporcję. */
function RankedBars({ rows, nf, empty }: { rows: Ranked[]; nf: Intl.NumberFormat; empty: string }) {
  if (rows.length === 0) return <p className="text-[13.5px] text-[var(--text-subtle)]">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
            <span className="min-w-0 truncate text-[var(--text-muted)]">{row.label}</span>
            <span className="font-semibold text-white">{nf.format(row.value)}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-white/[0.06]" aria-hidden="true">
            <div className="h-2 rounded-full bg-[var(--cat-b2b)]" style={{ width: `${Math.max(2, (row.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

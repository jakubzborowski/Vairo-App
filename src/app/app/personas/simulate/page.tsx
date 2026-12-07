import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Sparkles, UsersRound } from "lucide-react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups, resolveActiveStartup } from "@/lib/startup";
import { getActiveStartupId } from "@/lib/active-team";
import { loadPersonas } from "@/lib/personas";
import { listSimulations, loadSimulation } from "@/lib/simulations";
import { SimulationForm } from "@/components/simulation/simulation-form";
import { SimulationResult } from "@/components/simulation/simulation-result";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ModuleHeader, SectionLabel } from "@/components/ui/module-header";
import { cn } from "@/lib/utils";
import { getLocale, getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import { canManageTeam } from "@/types/startup";
import { SIM_LIMITS } from "@/types/simulation";

export async function generateMetadata() {
  const t = await getT("simulation");
  return { title: t("meta.title") };
}
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Symulacja rynku: formularz z opisem pomysłu, wynik ostatniej (albo
 * wybranej z historii) symulacji i krótka historia do porównania.
 */
export default async function SimulatePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const params = await searchParams;
  const t = await getT("simulation");
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app/personas/simulate");

  const supabase = await createClient();
  const [startups, activeId] = await Promise.all([
    getUserStartups(supabase, user.id),
    getActiveStartupId(),
  ]);
  const active = resolveActiveStartup(startups, activeId);
  if (!active) redirect("/app/personas");

  const [{ personas }, history] = await Promise.all([
    loadPersonas(supabase, active.id),
    listSimulations(supabase, active.id),
  ]);

  const selectedId = params.id && UUID.test(params.id) ? params.id : history.items[0]?.id;
  const simulation = selectedId ? await loadSimulation(supabase, selectedId) : null;

  const canRun = canManageTeam(active.role) && personas.length > 0 && Boolean(process.env.ANTHROPIC_API_KEY);
  const buyers = Math.min(personas.length, SIM_LIMITS.personasMax) * SIM_LIMITS.buyersPerPersona;

  return (
    <div className="page-wide">
      <Link
        href="/app/personas"
        className="inline-flex min-h-11 items-center gap-2 text-[13.5px] text-[var(--text-subtle)] hover:text-white sm:min-h-0"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("back")}
      </Link>
      <ModuleHeader className="mt-3" title={t("title")} subtitle={t("subtitle")} />

      {history.error ? (
        <p className="mt-6 text-[14px] text-[var(--text-muted)]">{t("unavailable")}</p>
      ) : personas.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={UsersRound}
          title={t("noPersonasTitle")}
          description={t("noPersonasBody")}
          action={<Button href="/app/personas/new">{t("noPersonasAction")}</Button>}
        />
      ) : (
        <div className="mt-7 flex flex-col gap-10">
          {canRun ? (
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-heading text-[17px] font-semibold text-white">
                <Sparkles className="size-4 text-[var(--text-subtle)]" aria-hidden="true" />
                {t("form.title")}
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-muted)]">
                {t("form.description", {
                  personas: Math.min(personas.length, SIM_LIMITS.personasMax),
                  buyers: SIM_LIMITS.buyersPerPersona,
                })}
              </p>
              <div className="mt-4">
                <SimulationForm
                  startupId={active.id}
                  defaultPitch={simulation?.pitch ?? ""}
                  buyers={buyers}
                />
              </div>
            </Card>
          ) : (
            <p className="text-[13.5px] text-[var(--text-subtle)]">
              {canManageTeam(active.role) ? t("disabled") : t("membersOnlyView")}
            </p>
          )}

          {simulation ? <SimulationResult simulation={simulation} /> : null}

          {history.items.length > 1 ? (
            <section>
              <SectionLabel>{t("history")}</SectionLabel>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {history.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/app/personas/simulate?id=${item.id}`}
                      aria-current={item.id === simulation?.id ? "page" : undefined}
                      className={cn(
                        "inline-flex min-h-11 items-center rounded-full px-3.5 text-[13px] ring-1 ring-inset sm:min-h-9",
                        item.id === simulation?.id
                          ? "bg-[var(--surface-2)] text-white ring-white/15"
                          : "text-[var(--text-muted)] ring-white/8 hover:text-white"
                      )}
                    >
                      {formatDate(locale, item.createdAt, {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

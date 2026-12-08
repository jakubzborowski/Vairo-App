import { track } from "@/lib/analytics-server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Presentation } from "lucide-react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups, resolveActiveStartup } from "@/lib/startup";
import { getActiveStartupId } from "@/lib/active-team";
import { loadPitchData } from "@/lib/pitch";
import { OnePager } from "@/components/pitch/one-pager";
import { PitchDeck } from "@/components/pitch/pitch-deck";
import { PrintButton } from "@/components/pitch/print-button";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ModuleHeader } from "@/components/ui/module-header";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT("pitch");
  return { title: t("meta.title") };
}
export const dynamic = "force-dynamic";

/**
 * One-pager i pitch deck z odpowiedzi zespołu. Od zamknięcia Idei —
 * pitch robi się zwykle długo przed MVP, więc nie czekamy na koniec programu.
 */
export default async function PitchPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view: requested } = await searchParams;
  const view = requested === "deck" ? "deck" : "onepager";
  const t = await getT("pitch");
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app/pitch");

  const supabase = await createClient();
  const [startups, activeId] = await Promise.all([
    getUserStartups(supabase, user.id),
    getActiveStartupId(),
  ]);
  const active = resolveActiveStartup(startups, activeId);
  if (!active) redirect("/app");

  const data = await loadPitchData(supabase, active);

  if (!data.ready) {
    return (
      <div className="page-wide">
        <ModuleHeader title={t("title")} />
        <EmptyState
          className="mt-8"
          icon={Presentation}
          title={t("locked.title")}
          description={data.ideaStarted ? t("locked.bodyStarted") : t("locked.body")}
          action={<Button href="/app/stage">{t("locked.action")}</Button>}
        />
      </div>
    );
  }

  const missing = data.sections.filter((s) => s.items.length === 0).map((s) => t(`section.${s.key}`));
  track(user.id, "pitch_viewed", { view, emptySections: missing.length, personas: data.personas.length });

  return (
    <div className="page-wide print-root">
      <div data-print-hide>
        <ModuleHeader title={t("title")} subtitle={t("subtitle")} action={<PrintButton />} />
          <nav aria-label={t("viewLabel")} className="mt-5 flex gap-2">
            {(["onepager", "deck"] as const).map((key) => (
              <Link
                key={key}
                href={`/app/pitch?view=${key}`}
                aria-current={view === key ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full px-4 text-[13.5px] font-medium ring-1 ring-inset sm:min-h-9",
                  view === key
                    ? "bg-[var(--surface-2)] text-white ring-white/15"
                    : "text-[var(--text-muted)] ring-white/8 hover:text-white"
                )}
              >
                {t(`view.${key}`)}
              </Link>
            ))}
          </nav>
        <p className="mt-4 max-w-[68ch] text-[13.5px] leading-relaxed text-[var(--text-muted)]">
          {t("note")}
          {missing.length > 0 ? (
            <>
              {" "}
              {t("missing", { sections: missing.join(", ") })}{" "}
              <Link href="/app/stage" className="font-semibold text-white underline decoration-white/25 underline-offset-4 hover:decoration-white">
                {t("toStage")}
              </Link>
            </>
          ) : null}
          {!data.preparationStarted ? ` ${t("preparationHint")}` : ""}
        </p>
      </div>

      <div className="mt-8 print:mt-0">
        {view === "deck" ? <PitchDeck data={data} /> : <OnePager data={data} />}
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { Plus, Sparkles, UsersRound } from "lucide-react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups, resolveActiveStartup } from "@/lib/startup";
import { getActiveStartupId } from "@/lib/active-team";
import { isPersonasMissing, loadPersonas } from "@/lib/personas";
import { PersonaListCard } from "@/components/personas/persona-list-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ModuleHeader } from "@/components/ui/module-header";
import { StageReturnBar } from "@/components/stage/stage-return-bar";
import { getT } from "@/i18n/server";
import { canManageTeam } from "@/types/startup";

export async function generateMetadata() {
  const t = await getT("personas");
  return { title: t("meta.list") };
}
export const dynamic = "force-dynamic";

/**
 * Klienci — persony aktywnego zespołu jako karty.
 *
 * Pusty stan tłumaczy, po co to jest (docs/ux.md: wyjaśnienie mieszka
 * w pustym stanie, nie nad gotową listą).
 */
export default async function PersonasPage({
  searchParams,
}: {
  searchParams: Promise<{ back?: string }>;
}) {
  const { back } = await searchParams;
  const t = await getT("personas");
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app/personas");

  const supabase = await createClient();
  const [startups, activeId] = await Promise.all([
    getUserStartups(supabase, user.id),
    getActiveStartupId(),
  ]);
  const active = resolveActiveStartup(startups, activeId);

  if (!active) {
    return (
      <div className="page-wide">
        <ModuleHeader title={t("list.title")} />
        <EmptyState
          className="mt-8"
          icon={UsersRound}
          title={t("list.noStartupTitle")}
          description={t("list.noStartupBody")}
          action={<Button href="/app/startups/new">{t("list.createStartup")}</Button>}
        />
      </div>
    );
  }

  const { personas, error } = await loadPersonas(supabase, active.id);
  if (error && !isPersonasMissing(error)) console.error("[personas]", error);
  const canEdit = canManageTeam(active.role);

  return (
    <div className="page-wide">
      {/* Wejście z podpunktu etapu (Preparation → „Otwórz persony”). */}
      <StageReturnBar back={back} />
      <ModuleHeader
        title={t("list.title")}
        subtitle={
          error
            ? t("list.unavailable")
            : t("list.subtitle", { count: personas.length, startup: active.name })
        }
        action={
          error ? null : (
            <div className="flex flex-wrap gap-2">
              {personas.length > 0 ? (
                <Button variant="secondary" href="/app/personas/simulate">
                  <Sparkles aria-hidden="true" />
                  {t("list.simulate")}
                </Button>
              ) : null}
              {canEdit ? (
                <Button href="/app/personas/new">
                  <Plus aria-hidden="true" />
                  {t("list.add")}
                </Button>
              ) : null}
            </div>
          )
        }
      />

      {error ? null : personas.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={UsersRound}
          title={t("list.emptyTitle")}
          description={canEdit ? t("list.emptyBody") : t("list.emptyBodyMember")}
          action={
            canEdit ? (
              <Button href="/app/personas/new">
                <Plus aria-hidden="true" />
                {t("list.addFirst")}
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <p className="mt-5 text-[13.5px] leading-relaxed text-[var(--text-subtle)]">
            {t("list.note")} {canEdit ? t("list.checksHint") : ""}
          </p>
          <ul className="stagger mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {personas.map((persona) => (
              <li key={persona.id}>
                <PersonaListCard persona={persona} canEdit={canEdit} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

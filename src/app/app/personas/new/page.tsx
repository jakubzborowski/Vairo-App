import { redirect } from "next/navigation";
import { UsersRound } from "lucide-react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups, resolveActiveStartup } from "@/lib/startup";
import { getActiveStartupId } from "@/lib/active-team";
import { PersonaWizard } from "@/components/personas/persona-wizard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getT } from "@/i18n/server";
import { canManageTeam } from "@/types/startup";

export async function generateMetadata() {
  const t = await getT("personas");
  return { title: t("meta.new") };
}
export const dynamic = "force-dynamic";

/** Nowa persona — tylko Founder i Admin aktywnego zespołu (jak edycja etapów). */
export default async function NewPersonaPage() {
  const t = await getT("personas");
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app/personas/new");

  const supabase = await createClient();
  const [startups, activeId] = await Promise.all([
    getUserStartups(supabase, user.id),
    getActiveStartupId(),
  ]);
  const active = resolveActiveStartup(startups, activeId);

  if (!active || !canManageTeam(active.role)) {
    return (
      <div className="page py-6">
        <EmptyState
          icon={UsersRound}
          title={t("new.notAllowedTitle")}
          description={t("new.notAllowedBody")}
          action={
            <Button variant="secondary" href="/app/personas">
              {t("wizard.exit")}
            </Button>
          }
        />
      </div>
    );
  }

  return <PersonaWizard startupId={active.id} startupName={active.name} />;
}

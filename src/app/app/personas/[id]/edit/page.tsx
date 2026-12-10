import { notFound, redirect } from "next/navigation";
import { UsersRound } from "lucide-react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups } from "@/lib/startup";
import { loadPersona } from "@/lib/personas";
import { PersonaWizard } from "@/components/personas/persona-wizard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getT } from "@/i18n/server";
import { canManageTeam } from "@/types/startup";
import type { PersonaDraft } from "@/types/persona";

export async function generateMetadata() {
  const t = await getT("personas");
  return { title: t("meta.edit") };
}
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/i;

/** Edycja persony — ten sam kreator, startuje z zapisaną kartą. */
export default async function EditPersonaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const t = await getT("personas");
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/app/personas/${id}/edit`);

  const supabase = await createClient();
  const [startups, found] = await Promise.all([
    getUserStartups(supabase, user.id),
    loadPersona(supabase, id),
  ]);
  if (!found) notFound();

  const startup = startups.find((s) => s.id === found.startupId);
  if (!startup || !canManageTeam(startup.role)) {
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

  const { persona } = found;
  const initial: PersonaDraft = {
    name: persona.name,
    age: persona.age,
    role: persona.role ?? "",
    quote: persona.quote ?? "",
    goal: persona.goal ?? "",
    frustration: persona.frustration ?? "",
    currentWay: persona.currentWay ?? "",
    objection: persona.objection ?? "",
    whereToFind: persona.whereToFind ?? "",
    budget: persona.budget ?? "",
    avatarStyle: persona.avatarStyle,
    avatarSeed: persona.avatarSeed,
    color: persona.color,
  };

  return (
    <PersonaWizard
      startupId={startup.id}
      startupName={startup.name}
      initial={initial}
      personaId={persona.id}
    />
  );
}

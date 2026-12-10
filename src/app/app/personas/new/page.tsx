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
import { PERSONA_LIMITS } from "@/types/persona";
import { safeStageReturn } from "@/lib/stage-return";

export async function generateMetadata() {
  const t = await getT("personas");
  return { title: t("meta.new") };
}
export const dynamic = "force-dynamic";

/** Nowa persona — tylko Founder i Admin aktywnego zespołu (jak edycja etapów). */
/** Klucze odpowiedzi z Idei → „Przykładowy użytkownik” (treść 058). */
const IDEA_WHO = "idea.profil-uzytkownika";
const IDEA_TODAY = "idea.zdefiniuj-problem.przykladowy-uzytkownik.jak-radzi-sobie-dzis";

function answerText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object" && "text" in value) {
    return String((value as { text: unknown }).text ?? "").trim();
  }
  return "";
}

export default async function NewPersonaPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; back?: string }>;
}) {
  const params = await searchParams;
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

  // Wejście z Idei: to, co zespół już napisał o użytkowniku, staje się
  // punktem wyjścia. Tekst zespołu, nie AI — zasada z CLAUDE.md zostaje.
  let initial: { role?: string; currentWay?: string } | undefined;
  if (params.from === "idea") {
    const { data: answers } = await supabase
      .from("stage_answers")
      .select("answer_key, value, startup_stages!inner(startup_id)")
      .in("answer_key", [IDEA_WHO, IDEA_TODAY])
      .eq("startup_stages.startup_id", active.id);
    const rows = (answers ?? []) as { answer_key: string; value: unknown }[];
    const who = answerText(rows.find((row) => row.answer_key === IDEA_WHO)?.value);
    const today = answerText(rows.find((row) => row.answer_key === IDEA_TODAY)?.value);
    initial = { role: who.slice(0, PERSONA_LIMITS.role), currentWay: today.slice(0, PERSONA_LIMITS.text) };
  }

  return (
    <PersonaWizard
      startupId={active.id}
      startupName={active.name}
      initial={initial}
      fromIdea={Boolean(initial?.role || initial?.currentWay)}
      returnTo={safeStageReturn(params.back)}
    />
  );
}

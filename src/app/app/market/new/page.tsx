import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups } from "@/lib/startup";
import { getActiveStartupId } from "@/lib/active-team";
import { NewListingWizard } from "@/components/market/new-listing-wizard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getT } from "@/i18n/server";
import { canManageTeam } from "@/types/startup";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("meta.new") };
}
export const dynamic = "force-dynamic";

/**
 * Nowe zlecenie. Tylko dla Foundera i Admina — reszta dostaje wyjaśnienie
 * zamiast kreatora, który i tak skończyłby się błędem RLS.
 */
export default async function NewListingPage() {
  const t = await getT("market");
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app/market/new");

  const supabase = await createClient();
  const [startups, activeId, { data: skillRows }] = await Promise.all([
    getUserStartups(supabase, user.id),
    getActiveStartupId(),
    supabase.from("skills").select("id, label").order("label", { ascending: true }),
  ]);

  // Aktywny zespół na początku listy — zwykle to o nim myśli osoba, która
  // właśnie kliknęła „Dodaj zlecenie”.
  const teams = startups
    .filter((s) => canManageTeam(s.role))
    .sort((a, b) => Number(b.id === activeId) - Number(a.id === activeId))
    .map((s) => ({ id: s.id, name: s.name }));

  if (teams.length === 0) {
    return (
      <div className="page py-6">
        <EmptyState
          icon={Users}
          title={t("new.noTeamTitle")}
          description={t("new.noTeamBody")}
          action={
            <Button variant="secondary" href="/app/market">
              {t("wizard.exit")}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <NewListingWizard
      teams={teams}
      skills={((skillRows ?? []) as { id: string; label: string }[]).map((s) => ({
        id: s.id,
        label: s.label,
      }))}
    />
  );
}

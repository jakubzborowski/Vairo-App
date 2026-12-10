import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Briefcase } from "lucide-react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups } from "@/lib/startup";
import { isRoleBoardMissing, loadBoard } from "@/lib/role-board";
import { RoleBoard } from "@/components/roles/role-board";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ModuleHeader } from "@/components/ui/module-header";
import { getT } from "@/i18n/server";
import { ROLE_VIEW_COOKIE, isRoleBoardView } from "@/types/roles";

export async function generateMetadata() {
  const t = await getT("roles");
  return { title: t("meta.title") };
}
export const dynamic = "force-dynamic";

/**
 * Tablica ról (067): otwarte role ze wszystkich widocznych startupów, w trzech
 * widokach do wyboru. Dane z `public_open_roles` — jedynego wyjścia ról do
 * obcych. Zgłoszenie = istniejące startup_join_requests z „Dlaczego Ty?”.
 */
export default async function RolesPage() {
  const t = await getT("roles");
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app/social/roles");

  const supabase = await createClient();
  const startups = await getUserStartups(supabase, user.id);
  const data = await loadBoard(supabase, user.id, startups.map((s) => s.id));
  const savedView = (await cookies()).get(ROLE_VIEW_COOKIE)?.value;

  return (
    <div className="page-wide">
      <ModuleHeader title={t("title")} subtitle={t("subtitle")} />
      <div className="mt-6">
        {data.error ? (
          <p className="text-[14px] text-[var(--text-muted)]">
            {isRoleBoardMissing(data.error) ? t("errors.migration067") : t("errors.generic")}
          </p>
        ) : data.roles.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title={t("noRolesTitle")}
            description={t("noRolesBody")}
            action={<Button href="/app/team" variant="secondary">{t("noRolesAction")}</Button>}
          />
        ) : (
          <RoleBoard
            initialView={isRoleBoardView(savedView) ? savedView : "list"}
            roles={data.roles}
            mySkills={data.mySkills}
            initialMarks={data.marks}
            initialApplications={data.applications}
            myStartupIds={data.myStartupIds}
          />
        )}
      </div>
    </div>
  );
}

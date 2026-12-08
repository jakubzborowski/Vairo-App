import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ROLE_LIMITS,
  isRoleArea,
  type ApplicationStatus,
  type BoardRole,
  type RoleMark,
} from "@/types/roles";

type Row = {
  id: string;
  startup_id: string;
  title: string;
  description: string | null;
  weekly_hours: number | null;
  area: string | null;
  trial_task: string | null;
  trial_hours: number | null;
  trial_paid?: boolean | null;
  created_at: string;
  startup_name: string;
  startup_logo_url: string | null;
  stage_label: string | null;
  skills: { id: string; label: string }[] | null;
};

export type BoardData = {
  roles: BoardRole[];
  /** Etykiety umiejętności z profilu — do „Masz 2 z 3” (porównanie, nie wynik). */
  mySkills: string[];
  marks: Record<string, RoleMark>;
  applications: Record<string, ApplicationStatus>;
  /** Startupy, w których już jestem — ich ról nie da się zgłosić. */
  myStartupIds: string[];
  error: string | null;
};

/**
 * Wszystko dla tablicy ról jednym ruchem. Role z widoku `public_open_roles`
 * (jedyne wyjście ról do obcych), od najnowszych — bez rankingu.
 */
export async function loadBoard(
  supabase: SupabaseClient,
  userId: string,
  myStartupIds: string[]
): Promise<BoardData> {
  const roleColumns =
    "id, startup_id, title, description, weekly_hours, area, trial_task, trial_hours, " +
    "created_at, startup_name, startup_logo_url, stage_label, skills";
  const rolesQuery = (columns: string) =>
    supabase
      .from("public_open_roles")
      .select(columns)
      .order("created_at", { ascending: false })
      .limit(ROLE_LIMITS.boardMax);
  const [rolesFirst, skillsRes, marksRes, appsRes] = await Promise.all([
    rolesQuery(roleColumns + ", trial_paid"),
    supabase.from("profile_skills").select("skills(label)").eq("profile_id", userId),
    supabase.from("open_role_marks").select("role_id, kind").eq("profile_id", userId),
    supabase
      .from("startup_join_requests")
      .select("open_role_id, status, created_at")
      .eq("profile_id", userId)
      .eq("direction", "application")
      .not("open_role_id", "is", null)
      .order("created_at", { ascending: true }),
  ]);

  // Bez migracji 068 widok nie ma trial_paid — wtedy zapytanie bez niego.
  const rolesRes = rolesFirst.error ? await rolesQuery(roleColumns) : rolesFirst;
  if (rolesRes.error) {
    return { roles: [], mySkills: [], marks: {}, applications: {}, myStartupIds, error: rolesRes.error.message };
  }

  const roles = ((rolesRes.data ?? []) as unknown as Row[]).map((row) => ({
    id: row.id,
    startupId: row.startup_id,
    title: row.title,
    description: row.description,
    weeklyHours: row.weekly_hours,
    area: isRoleArea(row.area) ? row.area : null,
    trialTask: row.trial_task,
    trialHours: row.trial_hours,
    trialPaid: row.trial_paid ?? true,
    createdAt: row.created_at,
    startupName: row.startup_name,
    startupLogoUrl: row.startup_logo_url,
    stageLabel: row.stage_label,
    skills: row.skills ?? [],
  }));

  const mySkills = ((skillsRes.data ?? []) as unknown as { skills: { label: string } | null }[])
    .map((row) => row.skills?.label)
    .filter((label): label is string => Boolean(label));

  const marks: Record<string, RoleMark> = {};
  for (const row of (marksRes.data ?? []) as { role_id: string; kind: RoleMark }[]) marks[row.role_id] = row.kind;

  // Ostatnie zgłoszenie na rolę wygrywa (kolejność rosnąca po dacie).
  const applications: Record<string, ApplicationStatus> = {};
  for (const row of (appsRes.data ?? []) as { open_role_id: string; status: ApplicationStatus }[]) {
    applications[row.open_role_id] = row.status;
  }

  return { roles, mySkills, marks, applications, myStartupIds, error: null };
}

export function isRoleBoardMissing(message: string | null | undefined) {
  if (!message) return false;
  return message.includes("public_open_roles") || message.includes("open_role_marks") ||
    (message.includes("does not exist") && message.includes("area"));
}

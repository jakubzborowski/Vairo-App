import type { SupabaseClient } from "@supabase/supabase-js";
import { EMPTY_MATCH_CONTEXT, type MatchContext } from "@/lib/match";
import type {
  JoinDirection,
  JoinRequest,
  JoinStatus,
  PublicProfile,
  PublicStartup,
} from "@/types/social";
import type { StartupRole } from "@/types/startup";
import { missingMigration } from "@/lib/server-errors";

/**
 * Odczyt warstwy Social.
 *
 * Wszystko, co dotyczy obcych osób i obcych teamów, idzie przez widoki
 * `public_profiles` i `public_startups` (migracja 009). To jedyne miejsce,
 * w którym dane wychodzą poza team — dzięki temu nie ma ryzyka, że gdzieś
 * pojawi się `select *` na `profiles` i wyciekną e-maile albo prywatny opis
 * pomysłu.
 */

const PROFILE_COLUMNS =
  "id, full_name, avatar_url, headline, weekly_focus, weekly_focus_updated_at, " +
  "location, looking_for, weekly_hours, onboarding_path, created_at, " +
  "team_count, skills, skill_slugs";

const STARTUP_COLUMNS =
  "id, name, logo_url, public_tagline, public_description, location, website_url, " +
  "created_at, member_count, stage_label, categories, tags, open_roles, members, " +
  "category_keys, tag_slugs, open_role_count";

export type PeopleFilters = {
  q?: string;
  /** Którakolwiek z zaznaczonych umiejętności (filtr wielokrotnego wyboru). */
  skillSlugs?: string[];
  /** Którykolwiek z zaznaczonych celów („czego szuka”). */
  lookingFor?: string[];
  /** Pokazuj tylko osoby, które mają jeszcze miejsce na kolejny team. */
  withRoom?: boolean;
};

export type TeamFilters = {
  q?: string;
  /** Którakolwiek z zaznaczonych kategorii. */
  categories?: string[];
  tagSlug?: string;
  /** Tylko teamy, które mają otwarte role. */
  hiringOnly?: boolean;
};

export async function discoverPeople(
  supabase: SupabaseClient,
  filters: PeopleFilters,
  excludeIds: string[] = []
): Promise<{ people: PublicProfile[]; error: string | null }> {
  let query = supabase
    .from("public_profiles")
    .select(PROFILE_COLUMNS)
    .order("weekly_focus_updated_at", { ascending: false, nullsFirst: false })
    .limit(60);

  if (excludeIds.length > 0) {
    query = query.not("id", "in", `(${excludeIds.join(",")})`);
  }
  if (filters.q) {
    const term = `%${escapeLike(filters.q)}%`;
    query = query.or(
      `full_name.ilike.${term},headline.ilike.${term},weekly_focus.ilike.${term}`
    );
  }
  if (filters.skillSlugs && filters.skillSlugs.length > 0) {
    query = query.overlaps("skill_slugs", filters.skillSlugs);
  }
  if (filters.lookingFor && filters.lookingFor.length > 0) {
    query = query.in("looking_for", filters.lookingFor);
  }
  if (filters.withRoom) {
    query = query.lt("team_count", 3);
  }

  const { data, error } = await query;
  if (error) return { people: [], error: await describeMissing(error.message) };
  return { people: (data ?? []) as unknown as PublicProfile[], error: null };
}

export async function discoverTeams(
  supabase: SupabaseClient,
  filters: TeamFilters,
  excludeIds: string[] = []
): Promise<{ teams: PublicStartup[]; error: string | null }> {
  let query = supabase
    .from("public_startups")
    .select(STARTUP_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(60);

  if (excludeIds.length > 0) {
    query = query.not("id", "in", `(${excludeIds.join(",")})`);
  }
  if (filters.q) {
    const term = `%${escapeLike(filters.q)}%`;
    query = query.or(
      `name.ilike.${term},public_tagline.ilike.${term},public_description.ilike.${term}`
    );
  }
  if (filters.categories && filters.categories.length > 0) {
    query = query.overlaps("category_keys", filters.categories);
  }
  if (filters.tagSlug) {
    query = query.overlaps("tag_slugs", [filters.tagSlug]);
  }
  if (filters.hiringOnly) {
    query = query.gt("open_role_count", 0);
  }

  const { data, error } = await query;
  if (error) return { teams: [], error: await describeMissing(error.message) };
  return { teams: (data ?? []) as unknown as PublicStartup[], error: null };
}

export async function getPublicProfile(
  supabase: SupabaseClient,
  profileId: string
): Promise<PublicProfile | null> {
  const { data } = await supabase
    .from("public_profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", profileId)
    .maybeSingle();

  return (data as unknown as PublicProfile) ?? null;
}

export async function getPublicStartup(
  supabase: SupabaseClient,
  startupId: string
): Promise<PublicStartup | null> {
  const { data } = await supabase
    .from("public_startups")
    .select(STARTUP_COLUMNS)
    .eq("id", startupId)
    .maybeSingle();

  return (data as unknown as PublicStartup) ?? null;
}

export type TeamMember = {
  profileId: string;
  role: StartupRole;
  jobTitle: string | null;
  joinedAt: string;
  fullName: string | null;
  avatarUrl: string | null;
  headline: string | null;
  email: string | null;
  skills: string[];
};

/**
 * Skład teamu. Pełne dane (w tym e-mail) — RLS wpuszcza tu tylko osoby
 * z tego samego startupu.
 */
export async function getTeamMembers(
  supabase: SupabaseClient,
  startupId: string
): Promise<TeamMember[]> {
  const { data: rows, error } = await supabase
    .from("startup_members")
    .select(
      "profile_id, role, job_title, joined_at, " +
        "profiles(full_name, avatar_url, headline, email)"
    )
    .eq("startup_id", startupId)
    .order("joined_at", { ascending: true });

  if (error || !rows) return [];

  type Row = {
    profile_id: string;
    role: StartupRole;
    job_title: string | null;
    joined_at: string;
    profiles: {
      full_name: string | null;
      avatar_url: string | null;
      headline: string | null;
      email: string | null;
    } | null;
  };

  const list = rows as unknown as Row[];
  const ids = list.map((row) => row.profile_id);
  const skillsByProfile = new Map<string, string[]>();

  if (ids.length > 0) {
    const { data: skillRows } = await supabase
      .from("profile_skills")
      .select("profile_id, skills(label)")
      .in("profile_id", ids);

    type SkillRow = { profile_id: string; skills: { label: string } | null };
    for (const row of (skillRows ?? []) as unknown as SkillRow[]) {
      if (!row.skills) continue;
      const list = skillsByProfile.get(row.profile_id) ?? [];
      list.push(row.skills.label);
      skillsByProfile.set(row.profile_id, list);
    }
  }

  return list.map((row) => ({
    profileId: row.profile_id,
    role: row.role,
    jobTitle: row.job_title,
    joinedAt: row.joined_at,
    fullName: row.profiles?.full_name ?? null,
    avatarUrl: row.profiles?.avatar_url ?? null,
    headline: row.profiles?.headline ?? null,
    email: row.profiles?.email ?? null,
    skills: (skillsByProfile.get(row.profile_id) ?? []).sort(),
  }));
}

export type OpenRole = {
  id: string;
  title: string;
  description: string | null;
  weeklyHours: number | null;
  /** Tablica ról (067) — null bez migracji albo gdy zespół nie wybrał. */
  area: string | null;
  trialTask: string | null;
  trialHours: number | null;
  trialPaid: boolean;
  isOpen: boolean;
  createdAt: string;
  skills: { id: string; label: string }[];
};

export async function getOpenRoles(
  supabase: SupabaseClient,
  startupId: string
): Promise<OpenRole[]> {
  const select = (withBoard: boolean) =>
    supabase
      .from("startup_open_roles")
      .select(
        "id, title, description, weekly_hours, is_open, created_at, " +
          (withBoard ? "area, trial_task, trial_hours, trial_paid, " : "") +
          "startup_open_role_skills(skills(id, label))"
      )
      .eq("startup_id", startupId)
      .order("created_at", { ascending: true });
  // Bez migracji 067 nie ma kolumn tablicy ról — lista ról ma działać dalej.
  const first = await select(true);
  const { data } = first.error ? await select(false) : first;

  type Link = { skills: { id: string; label: string } | null };
  type Row = {
    id: string;
    title: string;
    description: string | null;
    weekly_hours: number | null;
    is_open: boolean;
    created_at: string;
    area?: string | null;
    trial_task?: string | null;
    trial_hours?: number | null;
    trial_paid?: boolean | null;
    startup_open_role_skills: Link[] | null;
  };

  return ((data ?? []) as unknown as Row[]).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    weeklyHours: row.weekly_hours,
    area: row.area ?? null,
    trialTask: row.trial_task ?? null,
    trialHours: row.trial_hours ?? null,
    trialPaid: row.trial_paid ?? true,
    isOpen: row.is_open,
    createdAt: row.created_at,
    skills: (row.startup_open_role_skills ?? [])
      .map((link) => link.skills)
      .filter((skill): skill is { id: string; label: string } => Boolean(skill))
      .sort((a, b) => a.label.localeCompare(b.label, "pl")),
  }));
}

type RequestRow = {
  id: string;
  startup_id: string;
  profile_id: string;
  direction: JoinDirection;
  status: JoinStatus;
  message: string | null;
  job_title: string | null;
  proposed_role: "admin" | "member";
  created_at: string;
  created_by: string;
  startups: { name: string; logo_url: string | null } | null;
  profiles: {
    full_name: string | null;
    public_name: string | null;
    avatar_url: string | null;
    headline: string | null;
  } | null;
  startup_open_roles: { title: string } | null;
};

/**
 * `startup_join_requests` ma trzy klucze obce do `profiles` (profile_id,
 * created_by, responded_by), wiec sam `profiles(...)` jest dla PostgREST
 * niejednoznaczny i konczy sie bledem. Wskazujemy relacje po nazwie
 * ograniczenia — chodzi o osobe, ktorej prosba dotyczy.
 */
const REQUEST_COLUMNS =
  "id, startup_id, profile_id, direction, status, message, job_title, " +
  "proposed_role, created_at, created_by, " +
  "startups(name, logo_url), " +
  "profiles!startup_join_requests_profile_id_fkey(full_name, public_name, avatar_url, headline), " +
  "startup_open_roles(title)";

/**
 * Prośby widziane oczami jednego usera.
 *
 * `manageableStartupIds` to teamy, w których user jest Founderem albo Adminem —
 * tylko w nich może odpowiadać na zgłoszenia. Bez tego zwykły członek
 * widziałby przyciski „Przyjmij" prowadzące do błędu.
 */
export async function loadJoinRequests(
  supabase: SupabaseClient,
  userId: string,
  manageableStartupIds: string[],
  status: JoinStatus | "all" = "pending"
): Promise<{ requests: JoinRequest[]; error: string | null }> {
  let query = supabase
    .from("startup_join_requests")
    .select(REQUEST_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(100);

  if (status !== "all") query = query.eq("status", status);

  // Osoba zaproszona nie jest jeszcze w zespole, więc RLS odcina jej embed
  // `startups(...)` i profil zapraszającego — wiersz pokazywał „— zaprasza Cię
  // do zespołu". Funkcja z migracji 054 oddaje te dwie nazwy wyłącznie
  // osobie, której prośba dotyczy. Bez migracji zostaje dawne zachowanie.
  const [{ data, error }, parties] = await Promise.all([
    query,
    supabase.rpc("my_join_request_parties"),
  ]);
  if (error) return { requests: [], error: await describeMissing(error.message) };

  type PartyRow = {
    request_id: string;
    startup_name: string | null;
    startup_logo_url: string | null;
    inviter_name: string | null;
  };
  const partyByRequest = new Map(
    ((parties.error ? [] : (parties.data ?? [])) as PartyRow[]).map((row) => [
      row.request_id,
      row,
    ])
  );

  const manageable = new Set(manageableStartupIds);

  const requests = (data as unknown as RequestRow[]).map((row) => {
    const isManager = manageable.has(row.startup_id);
    const isPending = row.status === "pending";
    const party = partyByRequest.get(row.id);

    return {
      id: row.id,
      startupId: row.startup_id,
      startupName: row.startups?.name ?? party?.startup_name ?? "—",
      startupLogoUrl: row.startups?.logo_url ?? party?.startup_logo_url ?? null,
      profileId: row.profile_id,
      // Zgłoszenie przychodzi z Odkrywaj, więc podpisujemy je tak, jak ta osoba
      // przedstawiła się na karcie. Imię z konta widać po dołączeniu do teamu.
      profileName: row.profiles?.public_name?.trim() || row.profiles?.full_name || null,
      profileAvatarUrl: row.profiles?.avatar_url ?? null,
      profileHeadline: row.profiles?.headline ?? null,
      direction: row.direction,
      status: row.status,
      message: row.message,
      jobTitle: row.job_title,
      proposedRole: row.proposed_role,
      openRoleTitle: row.startup_open_roles?.title ?? null,
      createdAt: row.created_at,
      createdBy: row.created_by,
      // Odpowiada zawsze druga strona rozmowy — dokładnie tak jak
      // `respond_join_request()` w bazie.
      canRespond:
        isPending &&
        (row.direction === "application"
          ? isManager
          : row.profile_id === userId),
      canWithdraw: isPending && row.created_by === userId,
      viewerIsCandidate: row.profile_id === userId,
      inviterName:
        row.direction === "invite" ? (party?.inviter_name?.trim() || null) : null,
    } satisfies JoinRequest;
  });

  return { requests, error: null };
}

/**
 * Osoby i teamy, ktore user juz pominal w Odkrywaj.
 *
 * Discover pokazuje jedna karte na ekran, wiec raz pominieta osoba nie moze
 * wrocic przy nastepnym wejsciu — inaczej przegladanie nie ma konca.
 * Decyzja jest prywatna i odwracalna (migracja 011).
 */
export async function loadPassedIds(
  supabase: SupabaseClient,
  userId: string
): Promise<{ people: string[]; teams: string[] }> {
  const { data, error } = await supabase
    .from("discovery_passes")
    .select("target_profile_id, target_startup_id")
    .eq("actor_id", userId)
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error || !data) return { people: [], teams: [] };

  return {
    people: data
      .map((row) => row.target_profile_id as string | null)
      .filter(Boolean) as string[],
    teams: data
      .map((row) => row.target_startup_id as string | null)
      .filter(Boolean) as string[],
  };
}

/** Czy user ma już otwartą rozmowę z tym teamem (żeby nie dublować prośby). */
export async function findPendingRequest(
  supabase: SupabaseClient,
  startupId: string,
  profileId: string
) {
  const { data } = await supabase
    .from("startup_join_requests")
    .select("id, direction, status")
    .eq("startup_id", startupId)
    .eq("profile_id", profileId)
    .eq("status", "pending")
    .maybeSingle();

  return data ?? null;
}

/**
 * Kontekst, na podstawie którego karta w Odkrywaj mówi „dlaczego to widzisz".
 *
 * Trzy zapytania i nic więcej — reszta to czysta funkcja w `match.ts`.
 * Świadomie liczymy to RAZ na stronę i przekazujemy w dół, zamiast pytać bazę
 * przy każdej karcie: talia ma do sześćdziesięciu pozycji, a ten sam zestaw
 * moich umiejętności i moich otwartych ról jest dla wszystkich identyczny.
 *
 * Gdy cokolwiek zawiedzie, zwracamy pusty kontekst. Brak powodu na karcie jest
 * nieszkodliwy; komunikat błędu w miejscu, w którym user chciał obejrzeć czyjś
 * profil, już nie.
 */
export async function loadMatchContext(
  supabase: SupabaseClient,
  userId: string,
  myStartupIds: string[]
): Promise<MatchContext> {
  const rolesQuery =
    myStartupIds.length > 0
      ? supabase
          .from("startup_open_roles")
          .select("title, startup_open_role_skills(skills(label))")
          .in("startup_id", myStartupIds)
          .eq("is_open", true)
      : null;

  const [mine, me, roles] = await Promise.all([
    supabase.from("profile_skills").select("skills(label)").eq("profile_id", userId),
    supabase.from("profiles").select("location").eq("id", userId).maybeSingle(),
    rolesQuery,
  ]);

  if (mine.error) return EMPTY_MATCH_CONTEXT;

  type SkillRow = { skills: { label: string } | { label: string }[] | null };
  const labelsOf = (row: SkillRow): string[] => {
    const value = row.skills;
    if (!value) return [];
    return Array.isArray(value) ? value.map((item) => item.label) : [value.label];
  };

  const mySkills = ((mine.data ?? []) as unknown as SkillRow[]).flatMap(labelsOf);

  const wanted: MatchContext["wanted"] = [];
  type RoleRow = { title: string; startup_open_role_skills: SkillRow[] | null };
  for (const role of (roles?.data ?? []) as unknown as RoleRow[]) {
    for (const link of role.startup_open_role_skills ?? []) {
      for (const label of labelsOf(link)) {
        wanted.push({ skill: label, roleTitle: role.title });
      }
    }
  }

  return {
    wanted,
    mySkills,
    myLocation: (me.data as { location: string | null } | null)?.location ?? null,
  };
}

/**
 * Dwa problemy w jednym miejscu:
 *   • `%` i `_` to znaki wieloznaczne LIKE — bez neutralizacji wpisanie `%`
 *     zwracałoby wszystkich,
 *   • przecinki i nawiasy są separatorami składni `or()` w PostgREST, więc
 *     wpisane w wyszukiwarkę rozsypałyby całe zapytanie.
 */
function escapeLike(input: string) {
  return input
    .trim()
    .replace(/[,()]/g, " ")
    .replace(/[%_\\]/g, (match) => `\\${match}`)
    .slice(0, 80);
}

async function describeMissing(message: string) {
  if (message.includes("public_name")) {
    return missingMigration("033");
  }
  if (
    message.includes("public_profiles") ||
    message.includes("public_startups") ||
    message.includes("startup_join_requests")
  ) {
    return missingMigration("009");
  }
  return message;
}

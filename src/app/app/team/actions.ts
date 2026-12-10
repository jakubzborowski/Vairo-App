"use server";

import { track } from "@/lib/analytics-server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getStartupRole, teamManageError } from "@/lib/permissions";
import { clearActiveStartupIfMatches } from "@/lib/active-team";
import { translateDbError } from "@/lib/db-errors";
import { purgeStartupFiles } from "@/lib/storage-cleanup";
import {
  canTransferOwnership,
  isLastFounderError,
  type StartupRole,
  type StartupStatus,
} from "@/types/startup";
import { sessionExpired } from "@/lib/server-errors";
import { getT } from "@/i18n/server";
import { ROLE_LIMITS, isRoleArea } from "@/types/roles";

type Result = { error: string | null };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

function revalidateTeam() {
  revalidatePath("/app/team");
  // Layout: lista teamów w przełączniku i liczniki w menu bocznym.
  revalidatePath("/app", "layout");
  revalidatePath("/app/social/people");
  revalidatePath("/app/social/teams");
}

/** Wspólna bramka: kto zarządza tym teamem. */
async function guardManage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  startupId: string,
  userId: string
) {
  const role = await getStartupRole(supabase, startupId, userId);
  return { role, error: await teamManageError(role) };
}

async function translate(message: string) {
  if (isLastFounderError(message)) {
    return (await getT("team"))("errors.lastFounder");
  }
  if (message.includes("startup_limit_reached")) {
    return (await getT("team"))("errors.theirLimit");
  }
  // Reszta idzie przez wspólny tłumacz, żeby nie wyciekł surowy błąd bazy.
  return await translateDbError(message) ?? message;
}

// ---------------------------------------------------------------------------
// Skład teamu
// ---------------------------------------------------------------------------

/**
 * Zmiana roli, czyli zmiana uprawnień.
 *
 * Rolę Foundera nadaje wyłącznie Founder — Admin nie może awansować siebie
 * ani nikogo innego do poziomu, na którym da się usunąć cały startup.
 */
export async function updateMemberRole(input: {
  startupId: string;
  profileId: string;
  role: StartupRole;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { role: myRole, error: denied } = await guardManage(
    supabase,
    input.startupId,
    user.id
  );
  if (denied) return { error: denied };

  if (input.role === "founder" && !canTransferOwnership(myRole!)) {
    return { error: (await getT("team"))("errors.founderGrantOnly") };
  }

  if (input.profileId === user.id && myRole === "founder" && input.role !== "founder") {
    return {
      error:
        (await getT("team"))("errors.selfDemote"),
    };
  }

  const { error } = await supabase
    .from("startup_members")
    .update({ role: input.role })
    .eq("startup_id", input.startupId)
    .eq("profile_id", input.profileId);

  if (error) return { error: await translate(error.message) };

  revalidateTeam();
  return { error: null };
}

/** Stanowisko to wizytówka, nie uprawnienie — każdy edytuje własne. */
export async function updateJobTitle(input: {
  startupId: string;
  profileId: string;
  jobTitle: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const myRole = await getStartupRole(supabase, input.startupId, user.id);
  if (!myRole) return { error: (await getT("team"))("errors.notMember") };

  const isSelf = input.profileId === user.id;
  if (!isSelf && await teamManageError(myRole)) {
    return { error: (await getT("team"))("errors.jobTitleOthers") };
  }

  const jobTitle = input.jobTitle.trim();
  if (jobTitle && (jobTitle.length < 2 || jobTitle.length > 48)) {
    return { error: (await getT("team"))("errors.jobTitle") };
  }

  const { error } = await supabase
    .from("startup_members")
    .update({ job_title: jobTitle || null })
    .eq("startup_id", input.startupId)
    .eq("profile_id", input.profileId);

  if (error) return { error: await translate(error.message) };

  revalidateTeam();
  return { error: null };
}

export async function removeMember(input: {
  startupId: string;
  profileId: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error: denied } = await guardManage(supabase, input.startupId, user.id);
  if (denied) return { error: denied };

  if (input.profileId === user.id) {
    return { error: (await getT("team"))("errors.useLeave") };
  }

  const { error } = await supabase
    .from("startup_members")
    .delete()
    .eq("startup_id", input.startupId)
    .eq("profile_id", input.profileId);

  if (error) return { error: await translate(error.message) };

  revalidateTeam();
  return { error: null };
}

/**
 * Wyjście z teamu na własne życzenie. Trigger w bazie nie pozwoli wyjść
 * ostatniemu Founderowi — najpierw musi przekazać rolę.
 */
export async function leaveTeam(startupId: string): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error } = await supabase
    .from("startup_members")
    .delete()
    .eq("startup_id", startupId)
    .eq("profile_id", user.id);

  if (error) return { error: await translate(error.message) };

  // Ciasteczko aktywnego teamu wskazywało na team, którego user już nie ma.
  // `resolveActiveStartup()` cofa się wtedy do pierwszego z listy, więc nic
  // się nie psuło — ale przy wyjściu z OSTATNIEGO teamu zostawał wskaźnik
  // donikąd. Usunięcie startupu czyściło je od początku; wyjście nie.
  await clearActiveStartupIfMatches(startupId);

  revalidateTeam();
  return { error: null };
}

/**
 * Przekazanie roli Foundera.
 *
 * Bez tej akcji „oddanie sterów" wymagało dwóch kroków w dwóch różnych
 * miejscach: najpierw awansuj kogoś na Foundera, potem zdegraduj siebie.
 * Drugiego kroku nikt nie odgadywał, więc w teamie zostawało dwóch Founderów
 * albo człowiek utykał na komunikacie „najpierw przekaż rolę".
 *
 * Kolejność jest istotna: najpierw awans, potem degradacja. Odwrotnie trigger
 * `protect_last_founder` słusznie by nas zablokował, bo przez chwilę nie
 * byłoby ani jednego Foundera.
 */
export async function transferFounder(input: {
  startupId: string;
  toProfileId: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  if (input.toProfileId === user.id) {
    return { error: (await getT("team"))("errors.sameRole") };
  }

  const myRole = await getStartupRole(supabase, input.startupId, user.id);
  if (myRole !== "founder") {
    return { error: (await getT("team"))("errors.transferFounderOnly") };
  }

  const target = await getStartupRole(supabase, input.startupId, input.toProfileId);
  if (!target) return { error: (await getT("team"))("errors.targetNotMember") };

  const { error: promoteError } = await supabase
    .from("startup_members")
    .update({ role: "founder" })
    .eq("startup_id", input.startupId)
    .eq("profile_id", input.toProfileId);

  if (promoteError) return { error: await translate(promoteError.message) };

  const { error: demoteError } = await supabase
    .from("startup_members")
    .update({ role: "admin" })
    .eq("startup_id", input.startupId)
    .eq("profile_id", user.id);

  // Gdyby drugi krok padł, zostaje team z dwoma Founderami. To stan bezpieczny
  // i odwracalny — mówimy o nim wprost, zamiast udawać, że nic się nie stało.
  if (demoteError) {
    return {
      error:
        (await getT("team"))("errors.demoteFailed"),
    };
  }

  revalidateTeam();
  return { error: null };
}

// ---------------------------------------------------------------------------
// Otwarte role
// ---------------------------------------------------------------------------

type RoleInput = {
  startupId: string;
  title: string;
  description?: string;
  weeklyHours?: number | null;
  /** Tablica ról (067): obszar do filtrów i półek, zadanie próbne na start. */
  area?: string | null;
  trialTask?: string;
  trialHours?: number | null;
  /** 068: domyślnie płatne. Bezpłatne zadanie próbne najwyżej 4 h. */
  trialPaid?: boolean;
  /**
   * Umiejętności, o które ta rola pyta. To jedyne pole roli, które da się
   * porównać maszynowo — i dzięki niemu karta w Odkrywaj potrafi powiedzieć
   * „masz to w profilu” zamiast samej nazwy stanowiska.
   */
  skillIds?: string[];
};

/**
 * Kolumny tablicy ról (067). Pusta rola bez obszaru i zadania nie wysyła ich
 * wcale — wtedy zapis działa też na bazie bez migracji 067.
 */
function boardFields(area: string | null, trialTask: string | null, trialHours: number | null, trialPaid: boolean) {
  if (!area && !trialTask) return {};
  return {
    area,
    trial_task: trialTask,
    trial_hours: trialHours,
    // 068 — tylko przy zadaniu próbnym, żeby sam obszar zapisywał się też po 067.
    ...(trialTask ? { trial_paid: trialPaid } : {}),
  };
}

/** Walidacja wspólna dla dodawania i edycji — jedna reguła, jedno miejsce. */
async function checkRole(input: RoleInput) {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 80) {
    return { error: (await getT("team"))("errors.roleTitle"), value: null };
  }

  const description = input.description?.trim();
  if (description && description.length > 600) {
    return { error: (await getT("team"))("errors.roleDescription"), value: null };
  }

  const hours = input.weeklyHours ?? null;
  if (hours !== null && (!Number.isInteger(hours) || hours < 1 || hours > 80)) {
    return { error: (await getT("team"))("errors.hours"), value: null };
  }

  const skillIds = [...new Set(input.skillIds ?? [])].slice(0, 12);

  const area = input.area ? input.area : null;
  if (area !== null && !isRoleArea(area)) {
    return { error: (await getT("roles"))("errors.generic"), value: null };
  }
  const trialTask = input.trialTask?.trim() || null;
  if (trialTask && trialTask.length > ROLE_LIMITS.trialMax) {
    return { error: (await getT("roles"))("errors.trialLength"), value: null };
  }
  const trialHours = trialTask ? (input.trialHours ?? null) : null;
  if (trialHours !== null && (!Number.isInteger(trialHours) || trialHours < 1 || trialHours > ROLE_LIMITS.trialHoursMax)) {
    return { error: (await getT("roles"))("errors.trialHours"), value: null };
  }

  const trialPaid = input.trialPaid ?? true;
  if (trialTask && !trialPaid && (trialHours === null || trialHours > ROLE_LIMITS.unpaidTrialHoursMax)) {
    return { error: (await getT("roles"))("errors.unpaidTrialHours"), value: null };
  }

  return {
    error: null,
    value: { title, description: description || null, hours, skillIds, area, trialTask, trialHours, trialPaid },
  };
}

/**
 * Podpięcie umiejętności do roli.
 *
 * Kasujemy komplet i wstawiamy od nowa, zamiast liczyć różnicę. Przy liście
 * kilkunastu pozycji to jedno zapytanie więcej, a w zamian nie ma stanu
 * pośredniego, w którym część powiązań już zniknęła, a nowe jeszcze nie
 * weszły.
 */
async function replaceRoleSkills(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  roleId: string,
  skillIds: string[]
) {
  await supabase.from("startup_open_role_skills").delete().eq("role_id", roleId);
  if (skillIds.length === 0) return null;

  const { error } = await supabase
    .from("startup_open_role_skills")
    .insert(skillIds.map((skillId) => ({ role_id: roleId, skill_id: skillId })));

  return error ? await translate(error.message) : null;
}

export async function createOpenRole(input: RoleInput): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error: denied } = await guardManage(supabase, input.startupId, user.id);
  if (denied) return { error: denied };

  const checked = await checkRole(input);
  if (checked.error || !checked.value) return { error: checked.error };
  const { title, description, hours, skillIds, area, trialTask, trialHours, trialPaid } = checked.value;
  const extra = boardFields(area, trialTask, trialHours, trialPaid);

  const { data, error } = await supabase
    .from("startup_open_roles")
    .insert({
      startup_id: input.startupId,
      title,
      description,
      weekly_hours: hours,
      ...extra,
    })
    .select("id")
    .single();

  if (error) return { error: await translate(error.message) };

  const skillError = await replaceRoleSkills(supabase, data.id as string, skillIds);
  if (skillError) return { error: skillError };
  track(user.id, "role_created", { area: area ?? "none", trial: Boolean(trialTask), trialPaid: trialTask ? trialPaid : null });

  revalidateTeam();
  return { error: null };
}

/**
 * Edycja istniejącej roli.
 *
 * Bez tego jedyną drogą do poprawienia literówki albo dopisania umiejętności
 * było skasowanie roli i wpisanie jej od nowa — czyli utrata powiązania ze
 * zgłoszeniami, które na tę rolę przyszły.
 */
export async function updateOpenRole(
  input: RoleInput & { roleId: string }
): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error: denied } = await guardManage(supabase, input.startupId, user.id);
  if (denied) return { error: denied };

  const checked = await checkRole(input);
  if (checked.error || !checked.value) return { error: checked.error };
  const { title, description, hours, skillIds, area, trialTask, trialHours, trialPaid } = checked.value;
  const extra = boardFields(area, trialTask, trialHours, trialPaid);

  const { error } = await supabase
    .from("startup_open_roles")
    .update({ title, description, weekly_hours: hours, ...extra })
    .eq("id", input.roleId)
    .eq("startup_id", input.startupId);

  if (error) return { error: await translate(error.message) };

  const skillError = await replaceRoleSkills(supabase, input.roleId, skillIds);
  if (skillError) return { error: skillError };

  revalidateTeam();
  return { error: null };
}

/**
 * Zamknięcie roli zamiast kasowania: zgłoszenia, które już przyszły na tę
 * rolę, nadal mają do czego się odwołać.
 */
export async function setOpenRoleState(input: {
  startupId: string;
  roleId: string;
  isOpen: boolean;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error: denied } = await guardManage(supabase, input.startupId, user.id);
  if (denied) return { error: denied };

  const { error } = await supabase
    .from("startup_open_roles")
    .update({ is_open: input.isOpen })
    .eq("id", input.roleId)
    .eq("startup_id", input.startupId);

  if (error) return { error: await translate(error.message) };

  revalidateTeam();
  return { error: null };
}

export async function deleteOpenRole(input: {
  startupId: string;
  roleId: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error: denied } = await guardManage(supabase, input.startupId, user.id);
  if (denied) return { error: denied };

  const { error } = await supabase
    .from("startup_open_roles")
    .delete()
    .eq("id", input.roleId)
    .eq("startup_id", input.startupId);

  if (error) return { error: await translate(error.message) };

  revalidateTeam();
  return { error: null };
}

// ---------------------------------------------------------------------------
// Publiczny profil teamu
// ---------------------------------------------------------------------------

/**
 * To, co widzą obcy. Świadomie NIE dotyka `idea_description` — pełny opis
 * pomysłu zostaje prywatny, a na zewnątrz idzie tylko to, co founder tutaj
 * napisał.
 */
export async function saveTeamProfile(input: {
  startupId: string;
  tagline: string;
  description: string;
  location: string;
  websiteUrl: string;
  isDiscoverable: boolean;
  showStagePublicly: boolean;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error: denied } = await guardManage(supabase, input.startupId, user.id);
  if (denied) return { error: denied };

  const tagline = input.tagline.trim();
  if (tagline.length > 160) {
    return { error: (await getT("team"))("errors.tagline") };
  }

  const description = input.description.trim();
  if (description.length > 1200) {
    return { error: (await getT("team"))("errors.description") };
  }

  const location = input.location.trim();
  if (location.length > 80) return { error: (await getT("team"))("errors.location") };

  let websiteUrl = input.websiteUrl.trim();
  if (websiteUrl && !/^https?:\/\//i.test(websiteUrl)) {
    websiteUrl = `https://${websiteUrl}`;
  }
  if (websiteUrl && websiteUrl.length > 200) {
    return { error: (await getT("team"))("errors.website") };
  }

  const patch = {
    public_tagline: tagline || null,
    public_description: description || null,
    location: location || null,
    website_url: websiteUrl || null,
    is_discoverable: input.isDiscoverable,
  };

  let { error } = await supabase
    .from("startups")
    .update({ ...patch, show_stage_publicly: input.showStagePublicly })
    .eq("id", input.startupId);

  // Bez migracji 016 kolumny jeszcze nie ma. Zapis reszty profilu ma się wtedy
  // udać — inaczej jedna nieodpalona migracja blokuje edycję wszystkiego.
  if (error?.message?.includes("show_stage_publicly")) {
    ({ error } = await supabase
      .from("startups")
      .update(patch)
      .eq("id", input.startupId));
  }

  if (error) return { error: await translate(error.message) };

  revalidateTeam();
  revalidatePath("/app/team/profile");
  return { error: null };
}

/**
 * Zmiana nazwy zespołu.
 *
 * Nazwę nadawał wyłącznie onboarding albo punkt „Nadaj projektowi roboczą
 * nazwę" w Ambition — kto zaczął od Idei albo chciał zmienić nazwę później,
 * nie miał na to żadnego miejsca. Zakres 2–80 znaków to ten sam, którego
 * pilnuje ograniczenie `startups_name_len` w bazie.
 */
export async function renameStartup(input: {
  startupId: string;
  name: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error: denied } = await guardManage(supabase, input.startupId, user.id);
  if (denied) return { error: denied };

  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 80) {
    return { error: (await getT("team"))("errors.name") };
  }

  const { error } = await supabase
    .from("startups")
    .update({ name })
    .eq("id", input.startupId);

  if (error) return { error: await translate(error.message) };

  revalidateTeam();
  revalidatePath("/app/team/profile");
  return { error: null };
}

/**
 * Same przełączniki widoczności — bez tekstów profilu.
 *
 * Wcześniej „Team widoczny w Odkrywaj" był częścią formularza i wchodził
 * w życie dopiero po kliknięciu „Zapisz" na dole. Przełącznik, który nie
 * przełącza, to najgorszy rodzaj fake UI: wygląda dokładnie jak działający.
 * Zapis idzie więc od razu, a `Zapisz" zostaje przy polach tekstowych, gdzie
 * ma sens — tam człowiek pisze i chce móc się rozmyślić.
 */
export async function setTeamVisibility(input: {
  startupId: string;
  isDiscoverable: boolean;
  showStagePublicly: boolean;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error: denied } = await guardManage(supabase, input.startupId, user.id);
  if (denied) return { error: denied };

  let { error } = await supabase
    .from("startups")
    .update({
      is_discoverable: input.isDiscoverable,
      show_stage_publicly: input.showStagePublicly,
    })
    .eq("id", input.startupId);

  // Bez migracji 016 kolumny jeszcze nie ma — sama widoczność ma się wtedy
  // zapisać. Jedna nieodpalona migracja nie może blokować drugiej sprawy.
  if (error?.message?.includes("show_stage_publicly")) {
    ({ error } = await supabase
      .from("startups")
      .update({ is_discoverable: input.isDiscoverable })
      .eq("id", input.startupId));
  }

  if (error) return { error: await translate(error.message) };

  revalidateTeam();
  revalidatePath("/app/team/profile");
  return { error: null };
}

const LOGO_MAX_BYTES = 15 * 1024 * 1024;

export async function uploadTeamLogo(formData: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired(), logoUrl: null };

  const startupId = String(formData.get("startup_id") ?? "");
  if (!startupId) return { error: (await getT("team"))("errors.noTeam"), logoUrl: null };

  const { error: denied } = await guardManage(supabase, startupId, user.id);
  if (denied) return { error: denied, logoUrl: null };

  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) {
    return { error: (await getT("team"))("errors.pickFile"), logoUrl: null };
  }
  if (file.size > LOGO_MAX_BYTES) {
    return { error: (await getT("team"))("errors.logoSize"), logoUrl: null };
  }

  const allowed: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const ext = allowed[file.type];
  if (!ext) return { error: (await getT("team"))("errors.logoFormat"), logoUrl: null };

  const path = `${startupId}/logo.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("startup-logos")
    .upload(path, file, { upsert: true, contentType: file.type });

  if (uploadError) return { error: await translateDbError(uploadError.message), logoUrl: null };

  const { data } = supabase.storage.from("startup-logos").getPublicUrl(path);
  // Ścieżka jest stała, więc bez cache-bustera przeglądarka pokaże stare logo.
  const logoUrl = `${data.publicUrl}?v=${Date.now()}`;

  const { error } = await supabase
    .from("startups")
    .update({ logo_url: logoUrl })
    .eq("id", startupId);

  if (error) return { error: await translateDbError(error.message), logoUrl: null };

  revalidateTeam();
  revalidatePath("/app/team/profile");
  return { error: null, logoUrl };
}

/**
 * Pauza i archiwum ustawia decyzja kończąca etap, ale musi istnieć droga
 * powrotna — inaczej „Wstrzymaj" byłoby ślepą uliczką.
 */
export async function setStartupStatus(input: {
  startupId: string;
  status: StartupStatus;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { role, error: denied } = await guardManage(
    supabase,
    input.startupId,
    user.id
  );
  if (denied) return { error: denied };

  if (input.status === "archived" && !canTransferOwnership(role!)) {
    return { error: (await getT("team"))("errors.archiveFounderOnly") };
  }

  const { error } = await supabase
    .from("startups")
    .update({ status: input.status })
    .eq("id", input.startupId);

  if (error) return { error: await translate(error.message) };

  revalidateTeam();
  return { error: null };
}

/**
 * Usunięcie startupu — nieodwracalne.
 *
 * Wymaga przepisania nazwy, bo to jedyna operacja w aplikacji, po której nic
 * nie da się odzyskać: znikają odpowiedzi z etapów, dokumenty, zgłoszenia
 * i cały skład. Pauza i archiwum istnieją właśnie po to, żeby nikt nie musiał
 * tu trafiać przez pomyłkę.
 *
 * Ochrona ostatniego Foundera NIE dotyczy tej operacji (migracja 014):
 * kasowanie całego startupu to co innego niż odejście z niego.
 */
export async function deleteStartup(input: {
  startupId: string;
  confirmName: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const role = await getStartupRole(supabase, input.startupId, user.id);
  if (role !== "founder") {
    return { error: (await getT("team"))("errors.deleteFounderOnly") };
  }

  const { data: startup } = await supabase
    .from("startups")
    .select("name")
    .eq("id", input.startupId)
    .maybeSingle();

  if (!startup) return { error: (await getT("team"))("errors.startupNotFound") };

  if (input.confirmName.trim() !== startup.name.trim()) {
    return { error: (await getT("team"))("errors.nameMismatch") };
  }

  // Zamówienie zespołu w toku (marketplace, 070) blokuje usunięcie — pytamy
  // przed sprzątaniem plików, żeby odmowa nie zostawiła startupu bez logo.
  const { data: activeOrder, error: blockerError } = await supabase.rpc("market_active_order_for", {
    p_profile: null,
    p_startup: input.startupId,
  });
  if (!blockerError && typeof activeOrder === "string" && activeOrder) {
    return { error: await translate(`market_active_order: ${activeOrder}`) };
  }

  // Pliki PRZED wierszem. Póki startup istnieje, Founder jest jego członkiem
  // i RLS na bucketach go przepuszcza; po usunięciu wiersza nie ma już prawa
  // dotknąć własnych załączników i zostałyby sierotami. Błąd tutaj nie
  // przerywa usuwania — szczegóły w `storage-cleanup.ts`.
  await purgeStartupFiles(supabase, input.startupId);

  const { error } = await supabase
    .from("startups")
    .delete()
    .eq("id", input.startupId);

  if (error) return { error: await translate(error.message) };

  await clearActiveStartupIfMatches(input.startupId);

  revalidateTeam();
  revalidatePath("/app/stage");
  return { error: null };
}

"use server";

import { track } from "@/lib/analytics-server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getStartupRole } from "@/lib/permissions";
import { translateDbError } from "@/lib/db-errors";
import { canManageTeam } from "@/types/startup";
import {
  LOOKING_FOR,
  translateContactError,
  translateJoinError,
  type LookingFor,
} from "@/types/social";
import { missingMigration, sessionExpired } from "@/lib/server-errors";
import { getT } from "@/i18n/server";

type Result = { error: string | null };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

function revalidateSocial() {
  revalidatePath("/app/social/invites");
  revalidatePath("/app/social/people");
  revalidatePath("/app/social/teams");
  revalidatePath("/app/team");
  // Layout: lista teamów w przełączniku i liczniki w menu bocznym.
  revalidatePath("/app", "layout");
}

function revalidateContacts() {
  revalidatePath("/app/social/invites");
  revalidatePath("/app/social/messages");
  revalidatePath("/app/social/people");
  revalidatePath("/app/social/teams");
  // Liczniki nieprzeczytanych są w menu bocznym, czyli w layoucie.
  revalidatePath("/app", "layout");
}

/**
 * Zgłoszenie do teamu (kierunek „application").
 *
 * Trigger w bazie odrzuci zgłoszenie, jeśli user jest już w tym teamie albo
 * osiągnął limit 3 członkostw — sprawdzamy to tam, a nie tutaj, bo między
 * sprawdzeniem w aplikacji a zapisem ktoś mógłby w tym czasie zaakceptować
 * inne zaproszenie.
 */
export async function applyToStartup(input: {
  startupId: string;
  openRoleId?: string | null;
  message?: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const message = input.message?.trim();
  if (message && message.length > 600) {
    return { error: (await getT("social"))("errors.messageMax600") };
  }

  const { error } = await supabase.from("startup_join_requests").insert({
    startup_id: input.startupId,
    profile_id: user.id,
    direction: "application",
    open_role_id: input.openRoleId || null,
    message: message || null,
    created_by: user.id,
  });

  if (error) return { error: translateJoinError((await getT("social")), error.message) };

  track(user.id, "role_application_sent", { withRole: Boolean(input.openRoleId), withMessage: Boolean(message) });
  revalidateSocial();
  return { error: null };
}

/**
 * Zaproszenie do teamu (kierunek „invite"). Zaprasza Founder albo Admin;
 * rolę Foundera nadaje się osobno, po dołączeniu.
 */
export async function inviteToStartup(input: {
  startupId: string;
  profileId: string;
  proposedRole?: "admin" | "member";
  jobTitle?: string;
  message?: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const role = await getStartupRole(supabase, input.startupId, user.id);
  if (!role || !canManageTeam(role)) {
    return { error: (await getT("social"))("errors.inviteManagersOnly") };
  }

  const jobTitle = input.jobTitle?.trim();
  if (jobTitle && (jobTitle.length < 2 || jobTitle.length > 48)) {
    return { error: (await getT("social"))("errors.jobTitle") };
  }

  const { error } = await supabase.from("startup_join_requests").insert({
    startup_id: input.startupId,
    profile_id: input.profileId,
    direction: "invite",
    proposed_role: input.proposedRole ?? "member",
    job_title: jobTitle || null,
    message: input.message?.trim() || null,
    created_by: user.id,
  });

  if (error) return { error: translateJoinError((await getT("social")), error.message) };

  revalidateSocial();
  return { error: null };
}

/**
 * Akceptacja, odrzucenie albo wycofanie prośby.
 *
 * Cała logika „kto może" siedzi w funkcji `respond_join_request` w bazie —
 * tam też powstaje wpis w `startup_members`, w tej samej transakcji co zmiana
 * statusu. Dzięki temu nie ma stanu „zaakceptowane, ale nie dodane do teamu".
 */
export async function respondToJoinRequest(
  requestId: string,
  action: "accept" | "decline" | "withdraw",
  /**
   * Kierunek prośby — służy WYŁĄCZNIE do doboru brzmienia komunikatu o limicie
   * trzech teamów. Uprawnienia rozstrzyga funkcja w bazie, więc podanie tu
   * czegokolwiek nie zmienia tego, co wolno zrobić.
   */
  direction?: "application" | "invite"
): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error } = await supabase.rpc("respond_join_request", {
    p_request_id: requestId,
    p_action: action,
  });

  if (error) {
    if (error.message.includes("respond_join_request")) {
      return {
        error: await missingMigration("009"),
      };
    }
    return {
      error: translateJoinError((await getT("social")), error.message,
        direction === "application" ? "them" : "me"
      ),
    };
  }

  track(user.id, "join_request_answered", { action });
  revalidateSocial();
  return { error: null };
}

/**
 * Część profilu, która istnieje wyłącznie dla warstwy Social.
 *
 * Trzymamy ją osobno od `saveProfile`, bo ten formularz jest w innym miejscu
 * (Mój profil publiczny) i ma inne pytania — „ile godzin tygodniowo" nie ma
 * sensu w ustawieniach konta.
 */
export async function saveSocialPreferences(input: {
  lookingFor: string | null;
  location: string;
  weeklyHours: number | null;
  isDiscoverable: boolean;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const lookingFor =
    input.lookingFor &&
    (LOOKING_FOR as readonly string[]).includes(input.lookingFor)
      ? (input.lookingFor as LookingFor)
      : null;

  const location = input.location.trim();
  if (location.length > 80) {
    return { error: (await getT("social"))("errors.location") };
  }

  const hours = input.weeklyHours;
  if (hours !== null && (!Number.isInteger(hours) || hours < 1 || hours > 80)) {
    return { error: (await getT("social"))("errors.hours") };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      looking_for: lookingFor,
      location: location || null,
      weekly_hours: hours,
      is_discoverable: input.isDiscoverable,
    })
    .eq("id", user.id);

  if (error) return { error: await translateDbError(error.message) };

  revalidatePath("/app/social/me");
  revalidatePath("/app/settings/profile");
  revalidateSocial();
  return { error: null };
}

/**
 * Zapis całego profilu publicznego z kreatora.
 *
 * Kreator zbiera dane przez kilka ekranów, ale zapisuje raz — dzięki temu
 * przerwanie w połowie nie zostawia w bazie połowicznego profilu, który już
 * pokazałby się obcym.
 */
export async function saveSocialProfile(input: {
  publicName: string;
  headline: string;
  lookingFor: string | null;
  location: string;
  weeklyHours: number | null;
  weeklyFocus: string;
  skillIds: string[];
  isDiscoverable: boolean;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  // Nazwa publiczna, nie imię i nazwisko z konta. Wcześniej kreator
  // nadpisywał tu `full_name` — kto w Social wpisał pseudonim, tracił
  // imię i nazwisko także w składzie teamu (migracja 033).
  const publicName = input.publicName.trim().replace(/\s+/g, " ");
  if (publicName.length < 2 || publicName.length > 80) {
    return { error: (await getT("social"))("errors.cardName") };
  }

  const headline = input.headline.trim();
  if (headline.length > 120) {
    return { error: (await getT("social"))("errors.headline") };
  }

  // Ta sama nazwa co na koncie zapisuje się jako brak pseudonimu — wtedy
  // karta idzie za imieniem z konta, gdy ktoś je później poprawi.
  const { data: account } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();
  const accountName = (account?.full_name as string | null)?.trim() ?? "";

  const weeklyFocus = input.weeklyFocus.trim();
  if (weeklyFocus.length > 2000) {
    return { error: (await getT("social"))("errors.focus") };
  }

  const location = input.location.trim();
  if (location.length > 80) return { error: (await getT("social"))("errors.location") };

  const hours = input.weeklyHours;
  if (hours !== null && (!Number.isInteger(hours) || hours < 1 || hours > 80)) {
    return { error: (await getT("social"))("errors.hours") };
  }

  const lookingFor =
    input.lookingFor &&
    (LOOKING_FOR as readonly string[]).includes(input.lookingFor)
      ? (input.lookingFor as LookingFor)
      : null;

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      public_name: publicName === accountName ? null : publicName,
      headline: headline || null,
      weekly_focus: weeklyFocus || null,
      looking_for: lookingFor,
      location: location || null,
      weekly_hours: hours,
      is_discoverable: input.isDiscoverable,
    })
    .eq("id", user.id);

  if (profileError) return { error: await translateDbError(profileError.message) };

  // Umiejętności: podmiana całego zestawu. Przy kilkunastu pozycjach to
  // tańsze i prostsze niż wyliczanie różnicy.
  const unique = [...new Set(input.skillIds.filter(Boolean))];

  const { error: deleteError } = await supabase
    .from("profile_skills")
    .delete()
    .eq("profile_id", user.id);

  if (deleteError) return { error: await translateDbError(deleteError.message) };

  if (unique.length > 0) {
    const { error: insertError } = await supabase
      .from("profile_skills")
      .insert(unique.map((skill_id) => ({ profile_id: user.id, skill_id })));
    if (insertError) return { error: await translateDbError(insertError.message) };
  }

  revalidatePath("/app/social/me");
  revalidatePath("/app/settings/profile");
  revalidateSocial();
  return { error: null };
}

// ---------------------------------------------------------------------------
// Kontakt i rozmowa
// ---------------------------------------------------------------------------

/**
 * „Napisz do tej osoby".
 *
 * Jeżeli rozmowa już istnieje, nie wysyłamy drugiej zaczepki — dopisujemy
 * wiadomość do istniejącego wątku i zwracamy jego adres. Człowiek klikający
 * „Napisz" chce napisać, a nie dowiedzieć się, że „kontakt już nawiązany".
 *
 * `contextStartupId` to wymóg z guidelines: odbiorca musi widzieć, czy pisze
 * do niego osoba prywatnie, czy ktoś w imieniu konkretnego teamu.
 */
export async function startContact(input: {
  recipientId: string;
  message: string;
  contextStartupId?: string | null;
}): Promise<Result & { conversationId?: string | null }> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  if (input.recipientId === user.id) {
    return { error: (await getT("social"))("errors.notSelf") };
  }

  const message = input.message.trim();
  if (message.length < 1) return { error: (await getT("social"))("errors.messageEmpty") };
  if (message.length > 600) {
    return { error: (await getT("social"))("errors.messageMax600") };
  }

  // Rozmowa już trwa? Wtedy to jest zwykła wiadomość, nie nowy kontakt.
  const { data: existingId } = await supabase.rpc("conversation_with", {
    p_other: input.recipientId,
  });

  if (typeof existingId === "string" && existingId) {
    const { error } = await supabase.from("messages").insert({
      conversation_id: existingId,
      sender_id: user.id,
      body: message,
    });
    if (error) return { error: translateContactError((await getT("social")), error.message) };

    revalidateContacts();
    track(user.id, "contact_started", { existingConversation: true });
    return { error: null, conversationId: existingId };
  }

  const { error } = await supabase.from("contact_signals").insert({
    sender_id: user.id,
    recipient_id: input.recipientId,
    context_startup_id: input.contextStartupId || null,
    message,
  });

  if (error) return { error: translateContactError((await getT("social")), error.message) };

  revalidateContacts();
  track(user.id, "contact_started", { existingConversation: false });
  return { error: null, conversationId: null };
}

/** Przyjęcie zaczepki tworzy rozmowę; odrzucenie zamyka sprawę bez wątku. */
export async function respondToContact(
  signalId: string,
  action: "accept" | "decline" | "withdraw"
): Promise<Result & { conversationId?: string | null }> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { data, error } = await supabase.rpc("respond_contact_signal", {
    p_signal_id: signalId,
    p_action: action,
  });

  if (error) return { error: translateContactError((await getT("social")), error.message) };

  revalidateContacts();
  return {
    error: null,
    conversationId: typeof data === "string" ? data : null,
  };
}

export async function sendMessage(input: {
  conversationId: string;
  body: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const body = input.body.trim();
  if (body.length < 1) return { error: (await getT("social"))("errors.chatEmpty") };
  if (body.length > 4000) {
    return { error: (await getT("social"))("errors.chatMax") };
  }

  const { error } = await supabase.from("messages").insert({
    conversation_id: input.conversationId,
    sender_id: user.id,
    body,
  });

  if (error) return { error: translateContactError((await getT("social")), error.message) };

  revalidatePath(`/app/social/messages/${input.conversationId}`);
  revalidateContacts();
  track(user.id, "message_sent");
  return { error: null };
}

/** Znacznik przeczytania — kasuje licznik nieprzeczytanych przy nawigacji. */
export async function markConversationRead(
  conversationId: string
): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { error } = await supabase
    .from("conversation_participants")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .eq("profile_id", user.id);

  if (error) return { error: await translateDbError(error.message) };

  revalidateContacts();
  return { error: null };
}

// ---------------------------------------------------------------------------
// Pomijanie w Odkrywaj
// ---------------------------------------------------------------------------

/**
 * „Ta osoba mi nie pasuje" — zapisujemy decyzję, żeby nie wracała.
 *
 * Pominięcie jest prywatne: druga strona nigdy się o nim nie dowie (polityka
 * RLS w migracji 011 wpuszcza wyłącznie właściciela wiersza). Jest też
 * odwracalne — stąd `undoLastPass` i `clearPasses` poniżej.
 */
export async function passCandidate(input: {
  profileId?: string;
  startupId?: string;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const hasPerson = Boolean(input.profileId);
  const hasTeam = Boolean(input.startupId);
  if (hasPerson === hasTeam) {
    return { error: (await getT("social"))("errors.passTarget") };
  }

  // Zwykły INSERT, nie UPSERT — i to jest wymuszone przez kształt tabeli.
  //
  // `discovery_passes` ma dwa indeksy unikalne, oba CZĘŚCIOWE:
  //   (actor_id, target_profile_id) where target_profile_id is not null
  //   (actor_id, target_startup_id) where target_startup_id is not null
  //
  // Postgres nie przyjmie indeksu częściowego jako arbitra `ON CONFLICT`,
  // dopóki zapytanie nie powtórzy jego warunku (`... where target_profile_id
  // is not null`). PostgREST nie ma jak takiego predykatu wysłać — parametr
  // `onConflict` przyjmuje wyłącznie listę kolumn. Stąd błąd, który widział
  // user przy każdym pominięciu karty:
  // „there is no unique or exclusion constraint matching the ON CONFLICT
  // specification".
  //
  // Indeksy są częściowe słusznie: jeden wiersz opisuje ALBO osobę, ALBO
  // team, więc druga kolumna jest zawsze NULL-em, a NULL-e w Postgresie nie
  // kolidują ze sobą. Zamiast naginać schemat pod składnię klienta, robimy
  // zwykły INSERT i traktujemy duplikat jako sukces — bo nim jest: karta i tak
  // miała zniknąć z talii, a to, że była pominięta już wcześniej, niczego dla
  // użytkownika nie zmienia.
  const { error } = await supabase.from("discovery_passes").insert({
    actor_id: user.id,
    target_profile_id: input.profileId ?? null,
    target_startup_id: input.startupId ?? null,
  });

  if (error) {
    // 23505 = unique_violation. Ten sam cel pominięty drugi raz (np. dwa
    // kliknięcia pod rząd albo dwie otwarte karty) to nie jest błąd.
    const duplicate =
      error.code === "23505" || error.message.includes("duplicate key");

    if (!duplicate) {
      if (error.message.includes("discovery_passes")) {
        return {
          error: await missingMigration("011"),
        };
      }
      return { error: await translateDbError(error.message) };
    }
  }

  revalidatePath("/app/social/people");
  revalidatePath("/app/social/teams");
  return { error: null };
}

/** Cofnięcie ostatniej decyzji — najczęstsza potrzeba po pomyłce w kliknięciu. */
export async function undoLastPass(kind: "person" | "team"): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const column = kind === "person" ? "target_profile_id" : "target_startup_id";

  const { data: last } = await supabase
    .from("discovery_passes")
    .select("id")
    .eq("actor_id", user.id)
    .not(column, "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!last) return { error: null };

  const { error } = await supabase
    .from("discovery_passes")
    .delete()
    .eq("id", last.id)
    .eq("actor_id", user.id);

  if (error) return { error: await translateDbError(error.message) };

  revalidatePath("/app/social/people");
  revalidatePath("/app/social/teams");
  return { error: null };
}

/** Wyczyszczenie całej listy pominiętych — „pokaż mi wszystko od nowa". */
export async function clearPasses(kind: "person" | "team"): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const column = kind === "person" ? "target_profile_id" : "target_startup_id";

  const { error } = await supabase
    .from("discovery_passes")
    .delete()
    .eq("actor_id", user.id)
    .not(column, "is", null);

  if (error) return { error: await translateDbError(error.message) };

  revalidatePath("/app/social/people");
  revalidatePath("/app/social/teams");
  return { error: null };
}

/**
 * Zapisz na później / pomiń w tablicy ról (067). `null` zdejmuje znacznik.
 * Prywatne: RLS wpuszcza tylko właściciela.
 */
export async function markOpenRole(input: {
  roleId: string;
  kind: "saved" | "skipped" | null;
}): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };
  if (!/^[0-9a-f-]{36}$/i.test(input.roleId)) return { error: (await getT("roles"))("errors.generic") };

  const { error } = input.kind
    ? await supabase
        .from("open_role_marks")
        .upsert({ profile_id: user.id, role_id: input.roleId, kind: input.kind })
    : await supabase.from("open_role_marks").delete().eq("profile_id", user.id).eq("role_id", input.roleId);

  if (error) return { error: (await translateDbError(error.message)) ?? (await getT("roles"))("errors.generic") };
  return { error: null };
}

/** Wyczyść pominięte role — Talia zaczyna od nowa. */
export async function clearSkippedRoles(): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };
  const { error } = await supabase
    .from("open_role_marks")
    .delete()
    .eq("profile_id", user.id)
    .eq("kind", "skipped");
  if (error) return { error: (await translateDbError(error.message)) ?? (await getT("roles"))("errors.generic") };
  return { error: null };
}

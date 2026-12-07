"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getStartupRole } from "@/lib/permissions";
import { translateDbError } from "@/lib/db-errors";
import { sessionExpired } from "@/lib/server-errors";
import { canManageTeam } from "@/types/startup";
import {
  PERSONA_LIMITS,
  isPersonaAvatarStyle,
  isPersonaCheckKey,
  isPersonaColor,
  type PersonaDraft,
} from "@/types/persona";
import { getT } from "@/i18n/server";

type Result = { error: string | null };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

/** Puste pole → null; za długie → ucięte do limitu bazy. */
function text(value: string | null | undefined, max: number) {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

/**
 * Nowa persona. Uprawnienia sprawdzamy tu (ładny komunikat) i w RLS —
 * ukryty przycisk to tylko uprzejmość.
 */
export async function createPersona(
  startupId: string,
  draft: PersonaDraft
): Promise<Result & { id?: string }> {
  const t = await getT("personas");
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const role = await getStartupRole(supabase, startupId, user.id);
  if (!role || !canManageTeam(role)) return { error: t("errors.onlyManagers") };

  const name = draft.name.trim();
  if (!name || name.length > PERSONA_LIMITS.name) return { error: t("errors.name") };
  const age = draft.age === null || draft.age === undefined ? null : Math.round(Number(draft.age));
  if (age !== null && (!Number.isFinite(age) || age < 1 || age > 120)) {
    return { error: t("errors.age") };
  }

  const { data, error } = await supabase
    .from("startup_personas")
    .insert({
      startup_id: startupId,
      created_by: user.id,
      name,
      age,
      role: text(draft.role, PERSONA_LIMITS.role),
      quote: text(draft.quote, PERSONA_LIMITS.quote),
      goal: text(draft.goal, PERSONA_LIMITS.text),
      frustration: text(draft.frustration, PERSONA_LIMITS.text),
      current_way: text(draft.currentWay, PERSONA_LIMITS.text),
      objection: text(draft.objection, PERSONA_LIMITS.text),
      where_to_find: text(draft.whereToFind, PERSONA_LIMITS.text),
      budget: text(draft.budget, PERSONA_LIMITS.budget),
      avatar_style: isPersonaAvatarStyle(draft.avatarStyle) ? draft.avatarStyle : "notionists",
      avatar_seed: draft.avatarSeed.slice(0, 64),
      color: isPersonaColor(draft.color) ? draft.color : "orange",
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: (await translateDbError(error?.message)) ?? t("errors.generic") };
  }

  revalidatePath("/app/personas");
  return { error: null, id: data.id as string };
}

export async function deletePersona(personaId: string): Promise<Result> {
  const t = await getT("personas");
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };

  const { data, error } = await supabase
    .from("startup_personas")
    .delete()
    .eq("id", personaId)
    .select("id");

  if (error) return { error: (await translateDbError(error.message)) ?? t("errors.generic") };
  // RLS bez dopasowania nie rzuca błędu — oddaje zero wierszy.
  if (!data || data.length === 0) return { error: t("errors.onlyManagers") };

  revalidatePath("/app/personas");
  return { error: null };
}

/**
 * Status jednego założenia po rozmowach: potwierdzone, nie potwierdziło się
 * albo (null) nie sprawdzone. Zapis przez politykę UPDATE z 056 — Founder/Admin.
 */
export async function setPersonaCheck(
  personaId: string,
  key: string,
  status: "confirmed" | "rejected" | null
): Promise<Result> {
  const t = await getT("personas");
  const { supabase, user } = await requireUser();
  if (!user) return { error: await sessionExpired() };
  if (!isPersonaCheckKey(key)) return { error: t("errors.generic") };

  const { data: row, error: readError } = await supabase
    .from("startup_personas")
    .select("checks")
    .eq("id", personaId)
    .maybeSingle();
  if (readError || !row) {
    return { error: (await translateDbError(readError?.message)) ?? t("errors.generic") };
  }

  const checks = { ...((row.checks as Record<string, string> | null) ?? {}) };
  if (status) checks[key] = status;
  else delete checks[key];

  const { data, error } = await supabase
    .from("startup_personas")
    .update({ checks })
    .eq("id", personaId)
    .select("id");

  if (error) return { error: (await translateDbError(error.message)) ?? t("errors.generic") };
  if (!data || data.length === 0) return { error: t("errors.onlyManagers") };

  revalidatePath("/app/personas");
  return { error: null };
}

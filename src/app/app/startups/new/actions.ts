"use server";

import { track } from "@/lib/analytics-server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureStartupStage } from "@/lib/stage";
import { setActiveStartupId } from "@/lib/active-team";
import {
  isStartupLimitError,
  MAX_STARTUPS,
  VALIDATION_CATEGORIES,
  type ValidationCategory,
} from "@/types/startup";
import { translateDbError } from "@/lib/db-errors";
import { sessionExpired } from "@/lib/server-errors";
import { getT } from "@/i18n/server";

/**
 * Tworzy startup poza onboardingiem — dla Joinera, który zmienił zdanie,
 * albo dla drugiego i trzeciego projektu.
 */
export async function createStartup(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: await sessionExpired() };
  const t = await getT("startups");

  const name = String(formData.get("startup_name") ?? "").trim();
  const idea = String(formData.get("idea_description") ?? "").trim();

  if (name.length < 2 || name.length > 80) {
    return { error: t("errors.name") };
  }
  if (idea.length > 0 && idea.length < 10) {
    return { error: t("errors.idea") };
  }

  const categories = String(formData.get("categories") ?? "")
    .split(",")
    .map((c) => c.trim())
    .filter((c): c is ValidationCategory =>
      (VALIDATION_CATEGORIES as readonly string[]).includes(c) && c !== "general"
    );

  const tagIds = String(formData.get("tag_ids") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const { data: startup, error } = await supabase
    .from("startups")
    .insert({
      name,
      idea_description: idea || null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error) {
    if (isStartupLimitError(error.message)) {
      return {
        error: t("errors.limit", { count: MAX_STARTUPS }),
      };
    }
    return { error: await translateDbError(error.message) };
  }

  if (categories.length > 0) {
    await supabase
      .from("startup_categories")
      .insert(categories.map((category) => ({ startup_id: startup.id, category })));
  }

  if (tagIds.length > 0) {
    await supabase
      .from("startup_tags")
      .insert(tagIds.map((tag_id) => ({ startup_id: startup.id, tag_id })));
  }

  // Bez opisu pomysłu zaczynamy od Ambition Stage, z opisem — od razu od Idea.
  // Kto zakłada startup z gotowym pomysłem, ma Ambition z definicji za sobą —
  // ten etap służy do SZUKANIA pomysłu. Ta sama reguła co w onboardingu.
  if (idea) {
    await ensureStartupStage(supabase, startup.id, "ambition", "completed");
  }
  await ensureStartupStage(supabase, startup.id, idea ? "idea" : "ambition");

  // Świeżo założony team staje się aktywny — inaczej user wylądowałby
  // w poprzednim workspace i nie zrozumiał, co się stało.
  await setActiveStartupId(startup.id);

  track(user.id, "startup_created", { withIdea: Boolean(idea) });
  revalidatePath("/app", "layout");
  redirect("/app/stage");
}

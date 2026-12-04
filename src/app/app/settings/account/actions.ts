"use server";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { purgeOwnAccountFiles } from "@/lib/storage-cleanup";
import { ACTIVE_TEAM_COOKIE } from "@/lib/active-team";
import { translateDbError } from "@/lib/db-errors";
import { missingMigration, sessionExpired } from "@/lib/server-errors";
import { getT } from "@/i18n/server";

type Result = { error: string | null };

/**
 * Usunięcie własnego konta.
 *
 * Kasowanie idzie przez funkcję w bazie, bo `auth.users` nie jest dostępne
 * dla zwykłej roli. Funkcja bierze `auth.uid()` z tokenu, nie z parametru,
 * więc nie da się przez nią usunąć cudzego konta.
 *
 * Potwierdzeniem jest przepisanie adresu e-mail. To jedyna operacja, po której
 * nie ma czego przywrócić, więc potwierdzenie musi wymagać uwagi, a nie
 * jednego kliknięcia w odruchu.
 */
export async function deleteOwnAccount(confirmEmail: string): Promise<Result> {
  const t = await getT("settings");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: await sessionExpired() };

  const expected = (user.email ?? "").trim().toLowerCase();
  if (!expected) {
    return { error: t("delete.noEmail") };
  }
  if (confirmEmail.trim().toLowerCase() !== expected) {
    return { error: t("delete.mismatchServer") };
  }

  // Zamówienie w toku w marketplace (055) blokuje usunięcie. Pytamy PRZED
  // sprzątaniem plików — odmowa po skasowaniu avatara zostawiłaby konto bez
  // zdjęcia. Bez migracji 055 funkcji nie ma i nic nie blokuje.
  const { data: activeOrder, error: blockerError } = await supabase.rpc("market_account_delete_blocker");
  if (!blockerError && typeof activeOrder === "string" && activeOrder) {
    return { error: await translateDbError(`market_active_order: ${activeOrder}`) };
  }

  // Pliki PRZED wywołaniem RPC — po nim nie ma już ani konta, ani sesji, ani
  // praw do własnych bajtów. Kasujemy dokładnie to, co i tak zniknie razem
  // z kontem: avatar i startupy, w których ta osoba jest jedynym Founderem.
  const { data: founderRows } = await supabase
    .from("startup_members")
    .select("startup_id")
    .eq("profile_id", user.id)
    .eq("role", "founder");

  const soloFounderIds: string[] = [];
  for (const row of founderRows ?? []) {
    const startupId = row.startup_id as string;
    const { count } = await supabase
      .from("startup_members")
      .select("profile_id", { count: "exact", head: true })
      .eq("startup_id", startupId)
      .eq("role", "founder");
    if ((count ?? 0) <= 1) soloFounderIds.push(startupId);
  }

  await purgeOwnAccountFiles(supabase, user.id, soloFounderIds);

  const { error } = await supabase.rpc("delete_own_account");

  if (error) {
    if (error.message.includes("delete_own_account")) {
      return { error: await missingMigration("015") };
    }
    if (/permission denied/i.test(error.message)) {
      return { error: t("delete.permissionDenied") };
    }
    return { error: await translateDbError(error.message) };
  }

  // Token jeszcze chwilę żyje, więc czyścimy sesję od razu. Bez tego user
  // wędrowałby po aplikacji z ciasteczkiem konta, którego już nie ma.
  await supabase.auth.signOut();

  const store = await cookies();
  store.delete(ACTIVE_TEAM_COOKIE);

  return { error: null };
}

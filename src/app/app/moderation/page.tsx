import { notFound, redirect } from "next/navigation";
import { ModuleHeader } from "@/components/ui/module-header";
import { ModerationQueue, type QueueItem } from "@/components/market/moderation-queue";
import { getT } from "@/i18n/server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { isPlatformModerator } from "@/lib/market/data";
import { serverNow } from "@/lib/market/format";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("moderation.title") };
}

/**
 * Moderacja marketplace — tylko `platform_moderators` (migracja 055).
 * Reszta dostaje 404, nie stronę „brak dostępu”: zwykły użytkownik nie ma
 * się dowiadywać, że taki adres istnieje. Bramką jest baza — każda funkcja
 * moderacji sama sprawdza `is_platform_moderator()`.
 */
export default async function ModerationPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app/moderation");
  if (!(await isPlatformModerator(supabase))) notFound();

  const t = await getT("market");
  const { data } = await supabase.rpc("market_moderation_queue");
  const items: QueueItem[] = ((data ?? []) as {
    kind: "dispute" | "report";
    id: string;
    order_id: string | null;
    listing_id: string | null;
    title: string;
    reason: string;
    opened_at: string;
    paid_at: string | null;
    amount: number | null;
    report_count: number;
  }[]).map((row) => ({
    kind: row.kind,
    id: row.id,
    orderId: row.order_id,
    listingId: row.listing_id,
    title: row.title,
    reason: row.reason,
    openedAt: row.opened_at,
    paidAt: row.paid_at,
    amount: row.amount,
    reportCount: row.report_count,
  }));

  return (
    <div className="page flex flex-col gap-6">
      <ModuleHeader title={t("moderation.title")} subtitle={t("moderation.subtitle")} />
      <ModerationQueue items={items} now={serverNow()} />
    </div>
  );
}

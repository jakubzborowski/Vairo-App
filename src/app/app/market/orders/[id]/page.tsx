import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { OrderView } from "@/components/market/order-view";
import { getT } from "@/i18n/server";
import { getMarketContext } from "@/lib/market/context";
import {
  getOpenDispute,
  getOrder,
  getReviewForOrder,
  isPlatformModerator,
  listOrderEvents,
} from "@/lib/market/data";
import { serverNow } from "@/lib/market/format";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("meta.order") };
}

/**
 * Zamówienie. Widzą je strony (w zespole każdy członek, działa Founder
 * i Admin) oraz moderacja — ta ostatnia WYŁĄCZNIE po otwarciu sporu
 * (polityka RLS z 055). Ktoś inny dostaje 404.
 */
export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ checkout?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const ctx = await getMarketContext();
  const t = await getT("market");
  const order = await getOrder(ctx.supabase, id);
  if (!order) notFound();

  const [events, disputes, review, isModerator] = await Promise.all([
    listOrderEvents(ctx.supabase, order.id),
    getOpenDispute(ctx.supabase, order.id),
    getReviewForOrder(ctx.supabase, order.id),
    isPlatformModerator(ctx.supabase),
  ]);

  const side = (party: { profileId: string | null; startupId: string | null }) =>
    party.startupId ? ctx.teamIds.includes(party.startupId) : party.profileId === ctx.user.id;
  const act = (party: { profileId: string | null; startupId: string | null }) =>
    party.startupId ? ctx.manageableTeamIds.includes(party.startupId) : party.profileId === ctx.user.id;

  const open = disputes.find((dispute) => dispute.status === "open");
  const resolved = disputes.find((dispute) => dispute.status === "resolved");

  return (
    <div className="page-wide flex flex-col gap-6">
      <Link
        href="/app/market/mine"
        className="inline-flex items-center gap-1.5 self-start rounded-md text-[13px] text-[var(--text-subtle)] hover:text-white"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("order.back")}
      </Link>
      <OrderView
        order={order}
        events={events}
        viewer={{
          userId: ctx.user.id,
          buyerSide: side(order.buyer),
          sellerSide: side(order.seller),
          canActBuyer: act(order.buyer),
          canActSeller: act(order.seller),
          isModerator,
        }}
        settings={ctx.status.settings}
        hasRevision={events.some((event) => event.kind === "revision")}
        review={review ? { rating: review.rating, body: review.body } : null}
        disputeOpen={open ? { reason: open.reason, openedAt: open.opened_at } : null}
        lastResolution={resolved?.resolution ? { resolution: resolved.resolution, note: resolved.resolution_note } : null}
        checkout={query.checkout === "success" ? "success" : query.checkout === "cancel" ? "cancel" : null}
        now={serverNow()}
      />
    </div>
  );
}

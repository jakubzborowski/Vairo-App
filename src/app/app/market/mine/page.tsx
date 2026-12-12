import Link from "next/link";
import { ArrowRight, Inbox, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyNote } from "@/components/ui/empty-state";
import { SectionLabel } from "@/components/ui/module-header";
import { MarketHeader } from "@/components/market/market-header";
import { OrderStatusBadge, PartyChip } from "@/components/market/bits";
import { getLocale, getT } from "@/i18n/server";
import { getMarketContext } from "@/lib/market/context";
import {
  countMarketWaiting,
  getPayoutState,
  listInquiriesToMe,
  listListingsOf,
  listMyInquiries,
  listMyOffers,
  listMyOrders,
  listOffersToMe,
} from "@/lib/market/data";
import { formatMoney, orderMoney } from "@/lib/market/format";
import type { MarketOrder } from "@/types/market";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("meta.mine") };
}

/**
 * „Moje” — jedno miejsce na wszystko, co dotyczy tej osoby w marketplace.
 * Na górze to, co czeka na jej ruch (licznik w menu liczy dokładnie to),
 * niżej zamówienia, ogłoszenia, wysłane oferty i konto wypłat.
 */
export default async function MarketMinePage() {
  const ctx = await getMarketContext();
  const t = await getT("market");
  const locale = await getLocale();
  // Kwota 0 = „Bez wynagrodzenia” (jedyny przypadek, na który pozwala baza).
  const price = (value: number) => (value === 0 ? t("budget.unpaid") : formatMoney(locale, value));

  const [listings, orders, myOffers, myInquiries, offersToMe, waiting, payout] = await Promise.all([
    listListingsOf(ctx.supabase, ctx.user.id, ctx.teamIds),
    listMyOrders(ctx.supabase, ctx.user.id, ctx.teamIds),
    listMyOffers(ctx.supabase, ctx.user.id, ctx.teamIds),
    listMyInquiries(ctx.supabase, ctx.user.id, ctx.teamIds),
    listOffersToMe(ctx.supabase, ctx.user.id, ctx.manageableTeamIds),
    countMarketWaiting(ctx.supabase, ctx.user.id, ctx.manageableTeamIds),
    getPayoutState(ctx.supabase, ctx.user.id),
  ]);
  const myServiceIds = listings
    .filter((listing) => listing.kind === "service")
    .filter((listing) => (listing.startupId ? ctx.manageableTeamIds.includes(listing.startupId) : listing.authorId === ctx.user.id))
    .map((listing) => listing.id);
  const inquiriesToMe = await listInquiriesToMe(ctx.supabase, myServiceIds);
  const listingTitle = new Map(listings.map((listing) => [listing.id, listing.title]));

  const mine = (party: { profileId: string | null; startupId: string | null }) =>
    party.startupId ? ctx.manageableTeamIds.includes(party.startupId) : party.profileId === ctx.user.id;
  const myMove = (order: MarketOrder) =>
    (order.status === "awaiting_payment" && mine(order.buyer)) ||
    (order.status === "delivered" && mine(order.buyer)) ||
    (order.status === "in_progress" && mine(order.seller)) ||
    (Boolean(order.cancelRequestedBy) && order.cancelRequestedBy !== ctx.user.id && (mine(order.buyer) || mine(order.seller)));

  const movingOrders = orders.filter(myMove);
  const otherOrders = orders.filter((order) => !myMove(order) && order.status !== "awaiting_payment");
  const sentOffers = myOffers.filter((offer) => !offer.inquiryId || offer.status === "pending");

  return (
    <div className="page-wide flex flex-col gap-8">
      <MarketHeader mode={ctx.status.mode} waiting={waiting} showProtected={false} />

      <section className="flex flex-col gap-3">
        <SectionLabel icon={Inbox} count={movingOrders.length + offersToMe.length + inquiriesToMe.length}>
          {t("mine.waiting")}
        </SectionLabel>
        {movingOrders.length + offersToMe.length + inquiriesToMe.length === 0 ? (
          <EmptyNote>{t("mine.waitingEmpty")}</EmptyNote>
        ) : (
          <Card>
            <ul className="divide-y divide-white/[0.06]">
              {movingOrders.map((order) => (
                <Row
                  key={order.id}
                  href={`/app/market/orders/${order.id}`}
                  title={order.title}
                  meta={t(`mine.move.${order.status === "in_progress" ? "work" : order.status === "delivered" ? "review" : order.status === "awaiting_payment" ? "pay" : "cancel"}`)}
                  right={<OrderStatusBadge status={order.status} />}
                />
              ))}
              {offersToMe.map((offer) => (
                <Row
                  key={offer.id}
                  href={`/app/market/${offer.inquiryId ? "services" : "jobs"}/${offer.listingId}`}
                  title={listingTitle.get(offer.listingId) ?? t("mine.offerFor")}
                  meta={t("mine.newOffer", { amount: price(offer.amount) })}
                  party={<PartyChip party={offer.seller} size="xs" />}
                />
              ))}
              {inquiriesToMe.map((inquiry) => (
                <Row
                  key={inquiry.id}
                  href={`/app/market/services/${inquiry.listingId}`}
                  title={listingTitle.get(inquiry.listingId) ?? t("mine.inquiry")}
                  meta={t("mine.newInquiry")}
                  party={<PartyChip party={inquiry.buyer} size="xs" />}
                />
              ))}
            </ul>
          </Card>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel count={otherOrders.length}>{t("mine.orders")}</SectionLabel>
        {otherOrders.length === 0 ? (
          <EmptyNote>{t("mine.ordersEmpty")}</EmptyNote>
        ) : (
          <Card>
            <ul className="divide-y divide-white/[0.06]">
              {otherOrders.map((order) => {
                const asBuyer = mine(order.buyer) || (order.buyer.startupId ? ctx.teamIds.includes(order.buyer.startupId) : false);
                return (
                  <Row
                    key={order.id}
                    href={`/app/market/orders/${order.id}`}
                    title={order.title}
                    // Zamawiający widzi, ile zapłacił (z prowizją), wykonawca — swoją kwotę.
                    meta={`${asBuyer ? t("mine.asBuyer") : t("mine.asSeller")} · ${price(asBuyer && order.amount > 0 ? orderMoney(order).paid : order.amount)}`}
                    party={<PartyChip party={asBuyer ? order.seller : order.buyer} size="xs" showStage={false} />}
                    right={<OrderStatusBadge status={order.status} />}
                  />
                );
              })}
            </ul>
          </Card>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel count={listings.length}>{t("mine.listings")}</SectionLabel>
        {listings.length === 0 ? (
          <EmptyNote>{t("mine.listingsEmpty")}</EmptyNote>
        ) : (
          <Card>
            <ul className="divide-y divide-white/[0.06]">
              {listings.map((listing) => (
                <Row
                  key={listing.id}
                  href={`/app/market/${listing.kind === "job" ? "jobs" : "services"}/${listing.id}`}
                  title={listing.title}
                  meta={`${listing.kind === "job" ? t("mine.kindJob") : t("mine.kindService")}${listing.kind === "job" ? ` · ${t("card.offers", { count: listing.offerCount })}` : ""}`}
                  party={listing.startupId ? <PartyChip party={listing.party} size="xs" showStage={false} /> : null}
                  right={<Badge tone={listing.status === "open" ? "success" : listing.status === "hidden" ? "danger" : "neutral"}>{t(`listingStatus.${listing.status}`)}</Badge>}
                />
              ))}
            </ul>
          </Card>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel count={sentOffers.length + myInquiries.length}>{t("mine.sent")}</SectionLabel>
        {sentOffers.length + myInquiries.length === 0 ? (
          <EmptyNote>{t("mine.sentEmpty")}</EmptyNote>
        ) : (
          <Card>
            <ul className="divide-y divide-white/[0.06]">
              {sentOffers.map((offer) => (
                <Row
                  key={offer.id}
                  href={`/app/market/${offer.inquiryId ? "services" : "jobs"}/${offer.listingId}`}
                  title={t("mine.offerRow", { amount: price(offer.amount), days: offer.days })}
                  meta={t(`offerStatus.${offer.status}`)}
                  party={<PartyChip party={offer.buyer} size="xs" showStage={false} />}
                />
              ))}
              {myInquiries.map((inquiry) => (
                <Row
                  key={inquiry.id}
                  href={`/app/market/services/${inquiry.listingId}`}
                  title={t("mine.inquiryRow")}
                  meta={t(`inquiryStatus.${inquiry.status}`)}
                />
              ))}
            </ul>
          </Card>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel icon={Wallet}>{t("mine.payout")}</SectionLabel>
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-[13px] text-[var(--text-muted)]">
            {payout.ready ? t("payout.readyShort") : t("payout.missingShort")}
          </p>
          <Link
            href="/app/market/payouts"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
          >
            {t("payout.manage")}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Card>
      </section>
    </div>
  );
}

function Row({
  href,
  title,
  meta,
  party,
  right,
}: {
  href: string;
  title: string;
  meta: string;
  party?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3.5 transition-colors hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-[var(--vairo)]"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-white">{title}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-subtle)]">
            {party}
            <span>{meta}</span>
          </span>
        </span>
        {right}
      </Link>
    </li>
  );
}

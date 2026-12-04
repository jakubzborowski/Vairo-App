import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, GraduationCap, Link2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getLocale, getT } from "@/i18n/server";
import { makeDateFormat } from "@/components/goals/goal-format";
import { getMarketContext } from "@/lib/market/context";
import {
  getListing,
  listInquiriesForListing,
  listOffersForListing,
  listReviews,
} from "@/lib/market/data";
import { daysLeft } from "@/lib/market/format";
import { loadPayoutReadiness } from "@/lib/market/wizard-data";
import type { MarketListingKind } from "@/types/market";
import { BudgetText, PartyChip, RatingText } from "./bits";
import { CATEGORY_ICONS } from "./category-icons";
import { InquiryRow, ListingManage, OfferRow, type ActingSide } from "./offer-components";
import { ListingSidePanel } from "./listing-side-panel";

/**
 * Strona ogłoszenia. Lewa kolumna to czytanie (opis, umiejętności,
 * portfolio, opinie), prawa to decyzja — inna dla autora (oferty,
 * zapytania, zarządzanie) i inna dla reszty (złóż ofertę / zapytaj).
 */
export async function ListingDetailScreen({ kind, id }: { kind: MarketListingKind; id: string }) {
  const base = kind === "job" ? "/app/market/jobs" : "/app/market/services";
  const ctx = await getMarketContext();
  const listing = await getListing(ctx.supabase, id);
  if (!listing || listing.kind !== kind) notFound();

  const t = await getT("market");
  const locale = await getLocale();
  const { formatDayLong } = makeDateFormat(locale);

  const ownerSide = listing.startupId ? ctx.teamIds.includes(listing.startupId) : listing.authorId === ctx.user.id;
  const canAct = listing.startupId
    ? ctx.manageableTeamIds.includes(listing.startupId)
    : listing.authorId === ctx.user.id;

  const [offers, inquiries, reviews, readiness] = await Promise.all([
    listOffersForListing(ctx.supabase, listing.id),
    kind === "service" ? listInquiriesForListing(ctx.supabase, listing.id) : Promise.resolve([]),
    kind === "service" ? listReviews(ctx.supabase, listing.authorId, listing.startupId) : Promise.resolve([]),
    loadPayoutReadiness(ctx.supabase, ctx.user.id, ctx.teams),
  ]);

  const mineSide = (party: { profileId: string | null; startupId: string | null }) =>
    party.startupId ? ctx.teamIds.includes(party.startupId) : party.profileId === ctx.user.id;
  // Przyjąć ofertę (i zapłacić) może tylko ktoś, kto działa za tę stronę —
  // Member zespołu widzi ofertę, ale nie dostaje przycisku.
  const actSide = (party: { profileId: string | null; startupId: string | null }) =>
    party.startupId ? ctx.manageableTeamIds.includes(party.startupId) : party.profileId === ctx.user.id;

  const sides: ActingSide[] = [
    { id: null, label: t("party.me"), payoutReady: readiness.person.ready },
    ...readiness.teams
      .filter((team) => team.id !== listing.startupId)
      .map((team) => ({ id: team.id, label: team.name, payoutReady: team.payoutReady })),
  ];

  const left = kind === "job" ? daysLeft(listing.expiresAt) : null;
  const Icon = CATEGORY_ICONS[listing.category];
  const portfolioUrl = (path: string) =>
    ctx.supabase.storage.from("market-portfolio").getPublicUrl(path).data.publicUrl;

  const ownerPayoutReady = listing.startupId
    ? (readiness.teams.find((team) => team.id === listing.startupId)?.payoutReady ?? false)
    : readiness.person.ready;

  return (
    <div className="page-wide flex flex-col gap-6">
      <Link
        href={base}
        className="inline-flex items-center gap-1.5 self-start rounded-md text-[13px] text-[var(--text-subtle)] hover:text-white"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {kind === "job" ? t("detail.backJobs") : t("detail.backServices")}
      </Link>

      {listing.status === "hidden" ? (
        <p className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-4 py-3 text-[13px] text-[var(--text-muted)]">
          {t("detail.hidden")}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <article className="flex min-w-0 flex-col gap-6">
          <header className="flex flex-col gap-3">
            <PartyChip party={listing.party} size="md" />
            <h1 className="font-heading text-[1.65rem] font-semibold leading-tight text-white">{listing.title}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-[var(--text-subtle)]">
              <BudgetText listing={listing} className="text-[15px]" />
              <span className="inline-flex items-center gap-1.5">
                <Icon className="size-4" aria-hidden="true" />
                {t(`category.${listing.category}`)}
              </span>
              {listing.dueDate ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-4" aria-hidden="true" />
                  {t("detail.due", { date: formatDayLong(listing.dueDate) })}
                </span>
              ) : null}
              {listing.deliveryDays ? (
                <span className="tabular">{t("card.deliveryDays", { count: listing.deliveryDays })}</span>
              ) : null}
              {left !== null && listing.status === "open" ? (
                <span className="tabular inline-flex items-center gap-1.5">
                  <Clock className="size-4" aria-hidden="true" />
                  {t("card.expires", { count: left })}
                </span>
              ) : null}
              {listing.firstGig ? (
                <span className="inline-flex items-center gap-1.5 text-[var(--success)]">
                  <GraduationCap className="size-4" aria-hidden="true" />
                  {t("card.firstGig")}
                </span>
              ) : null}
              {kind === "service" ? <RatingText avg={listing.ratingAvg} count={listing.ratingCount} /> : null}
            </div>
          </header>

          <Card className="p-5">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
              {kind === "job" ? t("detail.whatJob") : t("detail.whatService")}
            </h2>
            <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-[var(--text-muted)]">
              {listing.description}
            </p>
            {listing.skills.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {listing.skills.map((skill) => (
                  <Badge key={skill}>{skill}</Badge>
                ))}
              </div>
            ) : null}
          </Card>

          {kind === "service" && (listing.portfolioImages.length > 0 || listing.portfolioLinks.length > 0) ? (
            <Card className="p-5">
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
                {t("detail.portfolio")}
              </h2>
              {listing.portfolioImages.length > 0 ? (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {listing.portfolioImages.map((path) => (
                    <a
                      key={path}
                      href={portfolioUrl(path)}
                      target="_blank"
                      rel="noreferrer"
                      className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10"
                    >
                      <Image src={portfolioUrl(path)} alt="" fill sizes="(min-width: 640px) 200px, 50vw" className="object-cover" />
                    </a>
                  ))}
                </div>
              ) : null}
              {listing.portfolioLinks.length > 0 ? (
                <ul className="mt-4 flex flex-col gap-2">
                  {listing.portfolioLinks.map((link) => (
                    <li key={link}>
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer nofollow"
                        className="inline-flex max-w-full items-center gap-2 text-[13px] text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
                      >
                        <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{link}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </Card>
          ) : null}

          {kind === "service" ? (
            <Card className="p-5">
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
                {t("detail.reviews", { count: reviews.length })}
              </h2>
              {reviews.length === 0 ? (
                <p className="mt-3 text-[13px] text-[var(--text-subtle)]">{t("detail.noReviews")}</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-4">
                  {reviews.map((review) => (
                    <li key={review.orderId} className="flex gap-3">
                      <Avatar src={review.authorAvatarUrl} name={review.authorName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-[13px] text-white">
                          <span className="font-medium">{review.authorName ?? t("party.deleted")}</span>{" "}
                          <span className="tabular text-[var(--text-muted)]">{"★".repeat(review.rating)}</span>
                        </p>
                        {review.body ? (
                          <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-muted)]">{review.body}</p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}
        </article>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
          {ownerSide ? (
            <Card className="flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <Badge tone={listing.status === "open" ? "success" : "neutral"}>
                  {t(`listingStatus.${listing.status}`)}
                </Badge>
                {canAct ? <ListingManage listing={listing} /> : null}
              </div>
              {!canAct ? <p className="text-[13px] text-[var(--text-subtle)]">{t("detail.memberReadOnly")}</p> : null}

              {kind === "job" ? (
                <section className="flex flex-col gap-3">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
                    {t("detail.offers", { count: offers.length })}
                  </h2>
                  {offers.length === 0 ? (
                    <p className="text-[13px] text-[var(--text-subtle)]">{t("detail.noOffers")}</p>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {offers.map((offer) => (
                        <OfferRow key={offer.id} offer={offer} canAct={canAct} mode={ctx.status.mode} />
                      ))}
                    </ul>
                  )}
                </section>
              ) : (
                <section className="flex flex-col gap-3">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
                    {t("detail.inquiries", { count: inquiries.length })}
                  </h2>
                  {inquiries.length === 0 ? (
                    <p className="text-[13px] text-[var(--text-subtle)]">{t("detail.noInquiries")}</p>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {inquiries.map((inquiry) => (
                        <InquiryRow
                          key={inquiry.id}
                          inquiry={inquiry}
                          listing={listing}
                          canAct={canAct}
                          settings={ctx.status.settings}
                          payoutReady={ownerPayoutReady}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </Card>
          ) : (
            <Card className="p-5">
              <ListingSidePanel
                listing={listing}
                sides={sides}
                settings={ctx.status.settings}
                myOffers={offers.filter((offer) => mineSide(offer.seller))}
                myInquiries={inquiries.filter((inquiry) => mineSide(inquiry.buyer))}
                offersToMe={offers.filter((offer) => offer.status === "pending" && actSide(offer.buyer))}
                blockedReason={null}
              />
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}

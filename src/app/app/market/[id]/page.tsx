import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups } from "@/lib/startup";
import {
  loadListingReviews,
  loadMyReview,
  loadOffers,
  loadPublicListing,
  loadSpecialistRatings,
  loadTeamListing,
} from "@/lib/market";
import { Stars, WorkPanel } from "@/components/market/work-panel";
import { ReportButton } from "@/components/reports/report-button";
import { CATEGORY_ICON, formatBudget } from "@/components/market/category-meta";
import { OfferForm } from "@/components/market/offer-form";
import { CloseListing, OfferDecision, WithdrawOffer } from "@/components/market/offer-actions";
import { TeamLogo } from "@/components/social/team-logo";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionLabel } from "@/components/ui/module-header";
import { cn } from "@/lib/utils";
import { getLocale, getT } from "@/i18n/server";
import { LOCALE_TAGS } from "@/i18n/config";
import { formatDate } from "@/i18n/format";
import { canManageTeam } from "@/types/startup";
import { MARKET_LIMITS, daysLeft, type MarketOffer, type RatingSummary } from "@/types/market";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("meta.detail") };
}
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Strona zlecenia. Trzy widoki tej samej strony, rozstrzygane po stronie
 * serwera (RLS i tak pilnuje danych — tu chodzi o to, co pokazać):
 *
 *   • Founder/Admin startupu — oferty z „Przyjmij / Odrzuć” i zamknięcie,
 *   • Member startupu — opis i zdanie, kto rozpatruje oferty,
 *   • ktoś spoza zespołu — formularz oferty albo status własnej.
 */
export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const t = await getT("market");
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/app/market/${id}`);

  const supabase = await createClient();
  const [startups, publicListing, teamListing] = await Promise.all([
    getUserStartups(supabase, user.id),
    loadPublicListing(supabase, id),
    loadTeamListing(supabase, id),
  ]);

  // Obcy widzi tylko otwarte zlecenia (widok), zespół każde własne (tabela).
  // Teamowa wersja zlecenia niesie „bez wynagrodzenia” i poprawki też dla
  // zamkniętych — formatBudget czyta je z listing.
  const listing = teamListing ?? publicListing;
  if (!listing) notFound();

  const role = startups.find((s) => s.id === listing.startupId)?.role ?? null;
  const isTeam = role !== null;
  const isManager = role !== null && canManageTeam(role);
  const status = teamListing?.status ?? "open";
  const isOpen = status === "open" && daysLeft(listing.expiresAt) > 0;

  const offers = await loadOffers(supabase, id);
  const myOffer = offers.find((offer) => offer.profileId === user.id) ?? null;

  // Realizacja i opinie (064): wykonawca to autor przyjętej oferty.
  const isContractor = myOffer?.status === "accepted";
  const inWork = status === "in_progress" || status === "delivered" || status === "completed";
  const showWork = inWork && teamListing !== null && (isManager || isContractor);
  const [ratings, reviews, myReview] = await Promise.all([
    isManager
      ? loadSpecialistRatings(supabase, offers.map((offer) => offer.profileId))
      : Promise.resolve(new Map<string, RatingSummary>()),
    status === "completed" ? loadListingReviews(supabase, id) : Promise.resolve([]),
    status === "completed" && (isManager || isContractor)
      ? loadMyReview(supabase, id, user.id)
      : Promise.resolve(null),
  ]);

  const workPanel =
    showWork && teamListing && (status === "in_progress" || status === "delivered" || status === "completed") ? (
      <WorkPanel
        listingId={id}
        viewer={isManager ? "manager" : "contractor"}
        status={status}
        deliveryNote={teamListing.deliveryNote}
        revisionNote={teamListing.revisionNote}
        myReview={myReview}
        revisionsAllowed={teamListing.revisionsAllowed}
        revisionsUsed={teamListing.revisionsUsed}
        autoAcceptOn={
          teamListing.deliveredAt
            ? formatDate(locale, new Date(new Date(teamListing.deliveredAt).getTime() + MARKET_LIMITS.autoAcceptDays * 86_400_000).toISOString(), { day: "numeric", month: "long" })
            : null
        }
      />
    ) : null;

  const numbers = new Intl.NumberFormat(LOCALE_TAGS[locale]);
  const Icon = CATEGORY_ICON[listing.category];
  const startupName =
    publicListing?.startupName ??
    startups.find((s) => s.id === listing.startupId)?.name ??
    t("card.hiddenStartup");
  const startupLogo =
    publicListing?.startupLogoUrl ?? startups.find((s) => s.id === listing.startupId)?.logoUrl ?? null;
  const skills = publicListing?.skills ?? [];

  return (
    <div className="page">
      <Link
        href="/app/market"
        className="inline-flex min-h-11 items-center gap-2 text-[13.5px] text-[var(--text-subtle)] hover:text-white sm:min-h-0"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("detail.back")}
      </Link>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-3">
          <TeamLogo src={startupLogo} name={startupName} size="sm" />
          <span className="text-[14px] font-semibold text-white">{startupName}</span>
          {publicListing?.stageLabel ? (
            <span className="rounded-full px-2.5 py-0.5 text-[12px] text-[var(--text-muted)] ring-1 ring-inset ring-white/10">
              {publicListing.stageLabel}
            </span>
          ) : null}
          {!isTeam ? (
            <span className={isContractor ? "" : "ml-auto"}>
              <ReportButton targetType="listing" targetId={id} />
            </span>
          ) : null}
          {isTeam || isContractor ? (
            <span className="ml-auto rounded-full px-2.5 py-0.5 text-[12px] text-[var(--text-muted)] ring-1 ring-inset ring-white/10">
              {t(`status.${status}`)}
            </span>
          ) : null}
        </div>
        <h1 className="mt-4 font-heading text-[1.65rem] font-semibold leading-tight text-white">
          {listing.title}
        </h1>
        <p className="mt-1.5 text-[13px] text-[var(--text-subtle)]">
          {t("detail.posted", {
            date: formatDate(locale, listing.createdAt, { day: "numeric", month: "long" }),
          })}
          {isOpen ? ` · ${t("card.expires", { count: daysLeft(listing.expiresAt) })}` : ""}
        </p>
      </header>

      <Card className="mt-6 p-5">
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-[12.5px] text-[var(--text-subtle)]">{t("detail.budget")}</dt>
            <dd className="mt-1 text-[15px] font-semibold text-white">
              {formatBudget(t, numbers, listing)}
            </dd>
          </div>
          <div>
            <dt className="text-[12.5px] text-[var(--text-subtle)]">{t("detail.time")}</dt>
            <dd className="mt-1 text-[15px] font-semibold text-white">
              {listing.dueInDays
                ? t("detail.days", { count: listing.dueInDays })
                : t("detail.timeOpen")}
            </dd>
            <dd className="mt-0.5 text-[12.5px] text-[var(--text-subtle)]">
              {t("detail.revisionsIncluded", { count: listing.revisionsAllowed })}
            </dd>
          </div>
          <div>
            <dt className="text-[12.5px] text-[var(--text-subtle)]">{t("wizard.summary.category")}</dt>
            <dd className="mt-1 inline-flex items-center gap-2 text-[15px] font-semibold text-white">
              <Icon className="size-4 text-[var(--text-subtle)]" aria-hidden="true" />
              {t(`category.${listing.category}`)}
            </dd>
          </div>
        </dl>
        <p className="mt-5 whitespace-pre-line border-t border-white/[0.06] pt-5 text-[14.5px] leading-relaxed text-[var(--text-muted)]">
          {listing.description}
        </p>
        {skills.length > 0 ? (
          <div className="mt-5">
            <p className="text-[12.5px] text-[var(--text-subtle)]">{t("detail.skills")}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill.id}
                  className="rounded-full bg-[var(--surface-2)] px-3 py-1 text-[12.5px] text-[var(--text-muted)] ring-1 ring-inset ring-white/8"
                >
                  {skill.label}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      {isManager && workPanel ? <div className="mt-8">{workPanel}</div> : null}

      {reviews.length > 0 ? (
        <section className="mt-8">
          <SectionLabel>{t("review.title")}</SectionLabel>
          <ul className="mt-2.5 flex flex-col gap-3">
            {reviews.map((review) => (
              <li key={review.id}>
                <Card className="p-4 sm:p-5">
                  <p className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--text-subtle)]">
                    <Stars value={review.rating} />
                    <span>
                      {review.direction === "team"
                        ? t("review.fromTeam", { name: review.authorName ?? t("card.hiddenStartup") })
                        : t("review.fromContractor", { name: review.authorName ?? t("detail.anonymousAuthor") })}
                    </span>
                  </p>
                  {review.body ? (
                    <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[var(--text-muted)]">
                      {review.body}
                    </p>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {isManager ? (
        <section className="mt-8">
          <SectionLabel
            count={offers.length}
            action={isOpen ? <CloseListing listingId={id} /> : null}
          >
            {t("detail.offersTitle")}
          </SectionLabel>
          {offers.length === 0 ? (
            <p className="mt-2.5 rounded-2xl border border-dashed border-white/10 px-5 py-6 text-[13.5px] leading-relaxed text-[var(--text-subtle)]">
              {t("detail.noOffers")}
            </p>
          ) : (
            <ul className="mt-2.5 flex flex-col gap-3">
              {offers.map((offer) => (
                <li key={offer.id}>
                  <OfferRow offer={offer} numbersLocale={LOCALE_TAGS[locale]} rating={ratings.get(offer.profileId) ?? null}>
                    <div className="flex flex-wrap items-center gap-2">
                      {offer.status === "pending" && isOpen ? (
                        <OfferDecision offerId={offer.id} listingId={id} />
                      ) : null}
                      <span className="ml-auto">
                        <ReportButton targetType="offer" targetId={offer.id} />
                      </span>
                    </div>
                  </OfferRow>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : isTeam ? (
        <p className="mt-8 text-[13.5px] leading-relaxed text-[var(--text-subtle)]">
          {t("detail.memberNote")}
        </p>
      ) : myOffer ? (
        <section className="mt-8">
          <SectionLabel>{t("myOffer.title")}</SectionLabel>
          <div className="mt-2.5">
            <OfferRow offer={myOffer} numbersLocale={LOCALE_TAGS[locale]} own>
              {myOffer.status === "pending" ? (
                <WithdrawOffer offerId={myOffer.id} listingId={id} />
              ) : myOffer.status === "accepted" && !workPanel ? (
                <div className="flex flex-col gap-3">
                  <p className="text-[13.5px] text-[var(--text-muted)]">{t("myOffer.acceptedBody")}</p>
                  <div>
                    <Button size="sm" variant="secondary" href="/app/social/messages">
                      <MessageSquare aria-hidden="true" />
                      {t("myOffer.openChat")}
                    </Button>
                  </div>
                </div>
              ) : null}
            </OfferRow>
          </div>
          {workPanel ? (
            <div className="mt-6 flex flex-col gap-3">
              {workPanel}
              <div>
                <Button size="sm" variant="secondary" href="/app/social/messages">
                  <MessageSquare aria-hidden="true" />
                  {t("myOffer.openChat")}
                </Button>
              </div>
            </div>
          ) : null}
        </section>
      ) : isOpen ? (
        <Card className="mt-8 p-5">
          <h2 className="font-heading text-[17px] font-semibold text-white">{t("offerForm.title")}</h2>
          <div className="mt-4">
            <OfferForm listingId={id} />
          </div>
        </Card>
      ) : (
        <p className="mt-8 text-[13.5px] text-[var(--text-subtle)]">{t("detail.closedForOthers")}</p>
      )}
    </div>
  );
}

async function OfferRow({
  offer,
  numbersLocale,
  own = false,
  rating = null,
  children,
}: {
  offer: MarketOffer;
  numbersLocale: string;
  own?: boolean;
  rating?: RatingSummary | null;
  children?: React.ReactNode;
}) {
  const t = await getT("market");
  const numbers = new Intl.NumberFormat(numbersLocale);
  const name = own ? null : (offer.authorName ?? t("detail.anonymousAuthor"));

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        {name ? (
          <>
            <Avatar src={offer.authorAvatarUrl} name={offer.authorName} size="sm" />
            {offer.authorName ? (
              <Link
                href={`/app/social/people/${offer.profileId}`}
                className="text-[14px] font-semibold text-white underline-offset-4 hover:underline"
              >
                {name}
              </Link>
            ) : (
              <span className="text-[14px] font-semibold text-white">{name}</span>
            )}
            <span className="text-[12.5px] text-[var(--text-subtle)]">
              {rating
                ? t("review.average", {
                    average: new Intl.NumberFormat(numbersLocale, { maximumFractionDigits: 1 }).format(rating.average),
                    count: rating.count,
                  })
                : t("review.none")}
            </span>
          </>
        ) : null}
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[12px] ring-1 ring-inset",
            offer.status === "accepted"
              ? "text-[var(--success)] ring-[var(--success)]/30"
              : "text-[var(--text-muted)] ring-white/10",
            name ? "ml-auto" : ""
          )}
        >
          {t(`offerStatus.${offer.status}`)}
        </span>
      </div>
      <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-[var(--text-muted)]">
        {offer.message}
      </p>
      {offer.price || offer.etaDays ? (
        <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[var(--text-subtle)]">
          {offer.price ? <span>{t("detail.price", { price: numbers.format(offer.price) })}</span> : null}
          {offer.etaDays ? <span>{t("detail.eta", { count: offer.etaDays })}</span> : null}
        </p>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </Card>
  );
}

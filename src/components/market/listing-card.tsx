import Link from "next/link";
import { TeamLogo } from "@/components/social/team-logo";
import { getLocale, getT } from "@/i18n/server";
import { LOCALE_TAGS } from "@/i18n/config";
import { daysLeft, type PublicListing } from "@/types/market";
import { CATEGORY_ICON, formatBudget } from "./category-meta";

/**
 * Karta zlecenia na liście. Cała jest linkiem — jedna akcja, „zobacz
 * szczegóły”; ofertę składa się dopiero na stronie zlecenia, gdzie widać
 * pełny opis.
 *
 * Liczba ofert i „zostaje N dni” pochodzą z widoku `public_market_listings`.
 */
export async function ListingCard({ listing }: { listing: PublicListing }) {
  const t = await getT("market");
  const locale = await getLocale();
  const numbers = new Intl.NumberFormat(LOCALE_TAGS[locale]);
  const Icon = CATEGORY_ICON[listing.category];
  const left = daysLeft(listing.expiresAt);

  return (
    <Link
      href={`/app/market/${listing.id}`}
      className="group block rounded-2xl border border-white/[0.07] bg-[var(--surface)] p-5 lift-1 lift-hover transition-colors hover:border-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--vairo)]/60"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <TeamLogo src={listing.startupLogoUrl} name={listing.startupName} size="sm" />
        <span className="min-w-0 truncate text-[14px] font-semibold text-white">
          {listing.startupName ?? t("card.hiddenStartup")}
        </span>
        {listing.stageLabel ? (
          <span className="rounded-full px-2.5 py-0.5 text-[12px] text-[var(--text-muted)] ring-1 ring-inset ring-white/10">
            {listing.stageLabel}
          </span>
        ) : null}
        <span className="ml-auto flex gap-4 text-[12.5px] text-[var(--text-subtle)]">
          <span>{t("card.offers", { count: listing.offersCount })}</span>
          <span>{t("card.expires", { count: left })}</span>
        </span>
      </div>

      <h3 className="mt-3.5 text-[16.5px] font-semibold leading-snug text-white group-hover:text-white">
        {listing.title}
      </h3>
      <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-[var(--text-muted)]">
        {listing.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
        <span className="inline-flex items-center gap-2 text-[13px] text-[var(--text-muted)]">
          <Icon className="size-4 text-[var(--text-subtle)]" aria-hidden="true" />
          {t(`category.${listing.category}`)}
        </span>
        <span className="text-[14.5px] font-semibold text-white">
          {formatBudget(t, numbers, listing)}
        </span>
      </div>
    </Link>
  );
}

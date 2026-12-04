"use client";

import Link from "next/link";
import { Clock, GraduationCap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { daysLeft } from "@/lib/market/format";
import type { MarketListing } from "@/types/market";
import { BudgetText, PartyChip, RatingText } from "./bits";
import { CATEGORY_ICONS } from "./category-icons";

/**
 * Karta ogłoszenia na liście. Jedna decyzja: „otwieram czy przewijam” —
 * kto, co, za ile, ile ofert i ile czasu zostało. Pełny opis i portfolio są
 * na stronie ogłoszenia (karta = decyzja, strona = szczegóły).
 *
 * Kolor: kwota jest biała i pogrubiona, nie pomarańczowa — na liście sześciu
 * kart pomarańcz w każdej przestałby znaczyć „tu patrz”.
 */
export function ListingCard({ listing }: { listing: MarketListing }) {
  const t = useT("market");
  const Icon = CATEGORY_ICONS[listing.category];
  const href = `/app/market/${listing.kind === "job" ? "jobs" : "services"}/${listing.id}`;
  const left = listing.kind === "job" ? daysLeft(listing.expiresAt) : null;

  return (
    <Card interactive className="relative">
      <div className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <PartyChip party={listing.party} />
          <div className="flex items-center gap-3 text-[12px] text-[var(--text-subtle)]">
            {listing.kind === "job" ? (
              <span className="tabular">{t("card.offers", { count: listing.offerCount })}</span>
            ) : (
              <>
                <RatingText avg={listing.ratingAvg} count={listing.ratingCount} />
                {listing.completedCount > 0 ? (
                  <span className="tabular">{t("card.completed", { count: listing.completedCount })}</span>
                ) : null}
              </>
            )}
            {left !== null ? (
              <span className="tabular inline-flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden="true" />
                {t("card.expires", { count: left })}
              </span>
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="text-[16px] font-semibold leading-snug text-white">
            {/* Cała karta klikalna przez rozciągnięty link — jeden cel dla
                kursora i czytnika ekranu, bez zagnieżdżonych <a>. */}
            <Link
              href={href}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-[var(--vairo)]"
            >
              {listing.title}
            </Link>
          </h3>
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--text-muted)]">
            {listing.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
          <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-subtle)]">
            <span className="inline-flex items-center gap-1.5">
              <Icon className="size-3.5" aria-hidden="true" />
              {t(`category.${listing.category}`)}
            </span>
            {listing.firstGig ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--success)]">
                <GraduationCap className="size-3.5" aria-hidden="true" />
                {t("card.firstGig")}
              </span>
            ) : null}
            {listing.kind === "service" && listing.deliveryDays ? (
              <span className="tabular">{t("card.deliveryDays", { count: listing.deliveryDays })}</span>
            ) : null}
          </div>
          <BudgetText listing={listing} className="text-[14px]" />
        </div>
      </div>
    </Card>
  );
}

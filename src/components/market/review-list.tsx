"use client";

import { useDateFormat } from "@/components/goals/goal-format-hook";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { MarketReview } from "@/types/market";
import { PartyChip } from "./bits";

/**
 * Opinie po zamówieniach. Każda mówi, kto ją wystawił i w jakiej roli
 * („jako zamawiający” / „jako wykonawca”) — bez tego „★ 3” przy zleceniu
 * nie wiadomo, czy dotyczy pracy, czy współpracy z klientem.
 */
export function ReviewList({ reviews, className }: { reviews: MarketReview[]; className?: string }) {
  const t = useT("market");
  const { formatDay } = useDateFormat();
  return (
    <ul className={cn("flex flex-col gap-4", className)}>
      {reviews.map((review) => (
        <li key={review.id} className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <PartyChip party={review.author} showStage={false} />
            <span className="tabular text-[13px] text-[var(--text-muted)]" aria-label={t("review.stars", { count: review.rating })}>
              {"★".repeat(review.rating)}
              <span className="text-[var(--text-faint)]" aria-hidden="true">{"★".repeat(5 - review.rating)}</span>
            </span>
          </div>
          <p className="text-[12px] text-[var(--text-subtle)]">
            {review.direction === "buyer" ? t("review.fromBuyer") : t("review.fromSeller")} · {review.orderTitle} ·{" "}
            <span className="tabular">{formatDay(review.createdAt)}</span>
          </p>
          {review.body ? <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">{review.body}</p> : null}
        </li>
      ))}
    </ul>
  );
}

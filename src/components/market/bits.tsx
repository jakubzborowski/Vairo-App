"use client";

import { useMemo } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { useLocale, useT } from "@/i18n/client";
import { budgetOf, formatMoney } from "@/lib/market/format";
import { cn } from "@/lib/utils";
import type { MarketListing, MarketOrderStatus, MarketParty } from "@/types/market";

export function useMoney() {
  const locale = useLocale();
  return useMemo(() => (grosze: number) => formatMoney(locale, grosze), [locale]);
}

/** Osoba albo zespół: awatar/logo, nazwa i (za zgodą) etap zespołu. */
export function PartyChip({
  party,
  size = "sm",
  showStage = true,
  className,
}: {
  party: MarketParty;
  size?: "xs" | "sm" | "md";
  showStage?: boolean;
  className?: string;
}) {
  const t = useT("market");
  const name = party.name ?? (party.profileId || party.startupId ? t("party.unknown") : t("party.deleted"));
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>
      <Avatar src={party.avatarUrl} name={name} size={size} />
      <span className="truncate text-[13px] font-medium text-white">{name}</span>
      {party.startupId ? (
        <span className="shrink-0 text-[12px] text-[var(--text-subtle)]">· {t("party.team")}</span>
      ) : null}
      {showStage && party.stageKey ? <StageBadge stageKey={party.stageKey} /> : null}
    </span>
  );
}

export function StageBadge({ stageKey }: { stageKey: string }) {
  const t = useT("market");
  return <Badge tone="neutral">{t.maybe(`stage.${stageKey}`, stageKey)}</Badge>;
}

export function BudgetText({
  listing,
  className,
}: {
  listing: Pick<MarketListing, "kind" | "budgetKind" | "budgetMin" | "budgetMax" | "priceFrom">;
  className?: string;
}) {
  const t = useT("market");
  const locale = useLocale();
  const budget = budgetOf(locale, listing);
  const text =
    budget.kind === "negotiable"
      ? t("budget.negotiable")
      : budget.kind === "unpaid"
        ? t("budget.unpaid")
        : budget.kind === "from"
        ? t("budget.from", { value: budget.value })
        : budget.value;
  // „Bez wynagrodzenia” ma być widoczne od razu na liście — inny kolor niż kwota.
  return (
    <span
      className={cn(
        "tabular font-semibold",
        budget.kind === "unpaid" ? "text-[var(--warning)]" : "text-white",
        className
      )}
    >
      {text}
    </span>
  );
}

const ORDER_TONES: Record<MarketOrderStatus, BadgeTone> = {
  awaiting_payment: "warning",
  in_progress: "info",
  delivered: "brand",
  disputed: "danger",
  completed: "success",
  refunded: "neutral",
  cancelled: "neutral",
};

export function OrderStatusBadge({ status }: { status: MarketOrderStatus }) {
  const t = useT("market");
  return <Badge tone={ORDER_TONES[status]}>{t(`orderStatus.${status}`)}</Badge>;
}

/** Gwiazdki tylko do odczytu: średnia z bazy, z liczbą opinii obok. */
export function RatingText({ avg, count }: { avg: number | null; count: number }) {
  const t = useT("market");
  const locale = useLocale();
  if (!count || avg === null) return null;
  // „4,8” po polsku, „4.8” po angielsku — Intl, nie toFixed.
  const value = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Number(avg));
  return (
    <span className="tabular text-[12px] text-[var(--text-muted)]">
      ★ {value} <span className="text-[var(--text-subtle)]">· {t("rating.count", { count })}</span>
    </span>
  );
}

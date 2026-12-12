import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getT } from "@/i18n/server";
import { getMarketContext } from "@/lib/market/context";
import { countMarketWaiting, listOpenListings, type ListingFilters as Filters } from "@/lib/market/data";
import { MARKET_CATEGORIES, type MarketCategory, type MarketListingKind } from "@/types/market";
import { HowIntro } from "./how-it-works";
import { ListingCard } from "./listing-card";
import { ListingFilters, SortSelect } from "./listing-filters";
import { MarketHeader } from "./market-header";

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Lista zleceń albo usług: filtry po lewej, karty po prawej (układ z mockupu).
 * Wspólny dla `/app/market/jobs` i `/app/market/services`.
 */
export async function ListingsScreen({
  kind,
  searchParams,
}: {
  kind: MarketListingKind;
  searchParams: SearchParams;
}) {
  const ctx = await getMarketContext();
  const t = await getT("market");

  const rawCategory = one(searchParams.category);
  const filters: Filters = {
    category: MARKET_CATEGORIES.includes(rawCategory as MarketCategory) ? (rawCategory as MarketCategory) : null,
    skill: one(searchParams.skill) ?? null,
    firstGig: one(searchParams.first) === "1",
    by: one(searchParams.by) === "person" ? "person" : one(searchParams.by) === "team" ? "team" : null,
    sort: one(searchParams.sort) === "budget" ? "budget" : one(searchParams.sort) === "ending" ? "ending" : "newest",
  };

  const [{ listings, categoryCounts, error }, waiting, activity] = await Promise.all([
    listOpenListings(ctx.supabase, kind, filters),
    countMarketWaiting(ctx.supabase, ctx.user.id, ctx.manageableTeamIds),
    // Pierwsze wejście = brak własnych ogłoszeń, ofert i zamówień. Z danych,
    // nie z localStorage — nic się nie pokaże dwa razy na dwóch urządzeniach.
    Promise.all([
      ctx.supabase.from("market_listings").select("id", { count: "exact", head: true }).eq("author_id", ctx.user.id),
      ctx.supabase.from("market_offers").select("id", { count: "exact", head: true }).eq("seller_id", ctx.user.id),
      ctx.supabase
        .from("market_orders")
        .select("id", { count: "exact", head: true })
        .or(`buyer_id.eq.${ctx.user.id},seller_id.eq.${ctx.user.id}`),
    ]),
  ]);
  const firstVisit = activity.every((result) => (result.count ?? 0) === 0);
  const total = Object.values(categoryCounts).reduce((sum, value) => sum + value, 0);
  const filtered =
    Boolean(filters.category) || Boolean(filters.skill) || filters.firstGig || Boolean(filters.by);

  return (
    <div className="page-wide flex flex-col gap-6">
      <MarketHeader mode={ctx.status.mode} waiting={waiting} />
      {firstVisit ? <HowIntro commissionBps={ctx.status.settings.commissionBps} /> : null}

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <ListingFilters kind={kind} counts={categoryCounts} total={total} />

        <section className="flex min-w-0 flex-col gap-3" aria-label={kind === "job" ? t("tabs.jobs") : t("tabs.services")}>
          <div className="flex items-center justify-between gap-3">
            <p className="tabular text-[13px] text-[var(--text-subtle)]">
              {t("list.count", { count: listings.length })}
            </p>
            <SortSelect kind={kind} />
          </div>

          {error ? (
            <EmptyState icon={Inbox} title={t("list.errorTitle")} description={t("list.errorBody")} />
          ) : listings.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={filtered ? t("list.emptyFilteredTitle") : t(kind === "job" ? "list.emptyJobsTitle" : "list.emptyServicesTitle")}
              description={filtered ? t("list.emptyFilteredBody") : t(kind === "job" ? "list.emptyJobsBody" : "list.emptyServicesBody")}
              action={
                filtered ? (
                  <Button href={`/app/market/${kind === "job" ? "jobs" : "services"}`} variant="secondary">
                    {t("list.clearFilters")}
                  </Button>
                ) : (
                  <Button href={`/app/market/new/${kind}`}>
                    {kind === "job" ? t("add.job") : t("add.service")}
                  </Button>
                )
              }
            />
          ) : (
            <ul className="stagger flex flex-col gap-3">
              {listings.map((listing) => (
                <li key={listing.id}>
                  <ListingCard listing={listing} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

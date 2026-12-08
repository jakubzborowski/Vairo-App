import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutGrid, Plus, Store, type LucideIcon } from "lucide-react";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getUserStartups } from "@/lib/startup";
import { isMarketMissing, loadOpenListings } from "@/lib/market";
import { ListingCard } from "@/components/market/listing-card";
import { CATEGORY_ICON } from "@/components/market/category-meta";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ModuleHeader, SectionLabel } from "@/components/ui/module-header";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { canManageTeam } from "@/types/startup";
import { MARKET_CATEGORIES, isMarketCategory, type ListingStatus, type MarketCategory } from "@/types/market";

export async function generateMetadata() {
  const t = await getT("market");
  return { title: t("meta.list") };
}
export const dynamic = "force-dynamic";

/**
 * Marketplace — lista otwartych zleceń.
 *
 * Kategoria siedzi w adresie (`?category=design`), a nie w stanie ekranu:
 * link do „zleceń z designu” ma u każdego otwierać to samo (docs/social.md,
 * „zakładka opisuje stan, a to są miejsca”).
 */
export default async function MarketPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const t = await getT("market");
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app/market");

  const supabase = await createClient();
  const [startups, listings] = await Promise.all([
    getUserStartups(supabase, user.id),
    loadOpenListings(supabase),
  ]);

  if (listings.error) {
    if (!isMarketMissing(listings.error)) console.error("[market]", listings.error);
    return (
      <div className="page-wide">
        <ModuleHeader title={t("list.title")} />
        <EmptyState className="mt-8" icon={Store} title={t("list.unavailable")} />
      </div>
    );
  }

  const canAdd = startups.some((s) => canManageTeam(s.role));
  const myStartupIds = startups.map((s) => s.id);
  const active: MarketCategory | null = isMarketCategory(params.category) ? params.category : null;

  // Zlecenia własnych zespołów w każdym statusie — RLS oddaje je tylko członkom.
  // Automatyczna akceptacja po 7 dniach (068) działa też bez pg_cron:
  // przy wejściu na Marketplace. Błąd (np. brak migracji) niczego nie blokuje.
  await supabase.rpc("auto_accept_market_deliveries").then(
    () => undefined,
    () => undefined
  );

  const { data: mineRows } =
    myStartupIds.length > 0
      ? await supabase
          .from("market_listings")
          .select("id, title, status")
          .in("startup_id", myStartupIds)
          .order("created_at", { ascending: false })
          .limit(10)
      : { data: null };
  const mine = (mineRows ?? []) as { id: string; title: string; status: ListingStatus }[];

  // Zlecenia, które realizujesz jako specjalista (przyjęta oferta). RLS (064)
  // wpuszcza wykonawcę do zlecenia; bez 064 lista po prostu jest pusta.
  const { data: workRows } = await supabase
    .from("market_offers")
    .select("listing_id")
    .eq("profile_id", user.id)
    .eq("status", "accepted")
    .limit(20);
  const workIds = ((workRows ?? []) as { listing_id: string }[]).map((row) => row.listing_id);
  const { data: myWorkRows } =
    workIds.length > 0
      ? await supabase
          .from("market_listings")
          .select("id, title, status")
          .in("id", workIds)
          .order("created_at", { ascending: false })
      : { data: null };
  const myWork = (myWorkRows ?? []) as { id: string; title: string; status: ListingStatus }[];

  const all = listings.data;
  const counts = new Map<MarketCategory, number>();
  for (const listing of all) counts.set(listing.category, (counts.get(listing.category) ?? 0) + 1);
  const visible = active ? all.filter((listing) => listing.category === active) : all;

  return (
    <div className="page-wide">
      <ModuleHeader
        title={t("list.title")}
        subtitle={t("list.subtitle", { count: all.length })}
        action={
          canAdd ? (
            <Button href="/app/market/new">
              <Plus aria-hidden="true" />
              {t("list.add")}
            </Button>
          ) : null
        }
      />

      {mine.length > 0 ? (
        <section className="mt-7">
          <SectionLabel>{t("list.myTeamTitle")}</SectionLabel>
          <ul className="mt-2.5 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-[var(--surface)] lift-1">
            {mine.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/app/market/${item.id}`}
                  className="flex min-h-11 items-center justify-between gap-3 px-4 py-2.5 text-[14px] text-white hover:bg-white/[0.03]"
                >
                  <span className="min-w-0 truncate">{item.title}</span>
                  <span className="shrink-0 text-[12.5px] text-[var(--text-subtle)]">
                    {t(`status.${item.status}`)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {myWork.length > 0 ? (
        <section className="mt-7">
          <SectionLabel>{t("list.myWorkTitle")}</SectionLabel>
          <ul className="mt-2.5 divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-[var(--surface)] lift-1">
            {myWork.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/app/market/${item.id}`}
                  className="flex min-h-11 items-center justify-between gap-3 px-4 py-2.5 text-[14px] text-white hover:bg-white/[0.03]"
                >
                  <span className="min-w-0 truncate">{item.title}</span>
                  <span className="shrink-0 text-[12.5px] text-[var(--text-subtle)]">
                    {t(`status.${item.status}`)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-7 flex flex-col gap-6 lg:flex-row lg:items-start">
        <nav
          aria-label={t("list.categories")}
          className="lg:sticky lg:top-6 lg:w-[260px] lg:shrink-0"
        >
          <SectionLabel className="hidden lg:flex">{t("list.categories")}</SectionLabel>
          <ul className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            <CategoryLink
              href="/app/market"
              label={t("list.all")}
              count={all.length}
              icon={LayoutGrid}
              selected={active === null}
            />
            {MARKET_CATEGORIES.map((category) => (
              <CategoryLink
                key={category}
                href={`/app/market?category=${category}`}
                label={t(`category.${category}`)}
                count={counts.get(category) ?? 0}
                icon={CATEGORY_ICON[category]}
                selected={active === category}
              />
            ))}
          </ul>
        </nav>

        <section className="min-w-0 flex-1">
          {visible.length === 0 ? (
            <EmptyState
              icon={Store}
              title={active ? t("list.emptyCategoryTitle") : t("list.emptyTitle")}
              description={
                active
                  ? t("list.emptyCategoryBody")
                  : canAdd
                    ? `${t("list.emptyBody")} ${t("list.emptyManagerHint")}`
                    : t("list.emptyBody")
              }
              action={
                canAdd && !active ? (
                  <Button href="/app/market/new">
                    <Plus aria-hidden="true" />
                    {t("list.add")}
                  </Button>
                ) : null
              }
            />
          ) : (
            <ul className="stagger flex flex-col gap-3">
              {visible.map((listing) => (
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

function CategoryLink({
  href,
  label,
  count,
  icon: Icon,
  selected,
}: {
  href: string;
  label: string;
  count: number;
  icon: LucideIcon;
  selected: boolean;
}) {
  return (
    <li className="shrink-0">
      <Link
        href={href}
        aria-current={selected ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center gap-3 whitespace-nowrap rounded-xl px-3 text-[14px] transition-colors sm:min-h-10",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--vairo)]/60",
          selected
            ? "bg-[var(--surface-2)] font-semibold text-white ring-1 ring-inset ring-white/12"
            : "text-[var(--text-muted)] hover:bg-white/[0.04] hover:text-white"
        )}
      >
        <Icon
          className={cn("size-4", selected ? "text-white" : "text-[var(--text-subtle)]")}
          aria-hidden="true"
        />
        <span className="flex-1">{label}</span>
        <span className="text-[12px] text-[var(--text-subtle)]">{count}</span>
      </Link>
    </li>
  );
}

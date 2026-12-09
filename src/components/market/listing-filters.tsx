"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MenuSelect } from "@/components/ui/menu-select";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { MARKET_CATEGORIES, type MarketListingKind } from "@/types/market";
import { CATEGORY_ICONS } from "./category-icons";

/**
 * Filtry listy. Stan siedzi w adresie (`?category=…&skill=…`), więc link
 * z filtrem da się komuś wysłać, a „Wstecz” cofa ostatni wybór.
 * Liczby przy kategoriach przychodzą z tej samej listy, którą widać —
 * żadna nie jest wymyślona.
 */
export function ListingFilters({
  kind,
  counts,
  total,
}: {
  kind: MarketListingKind;
  counts: Record<string, number>;
  total: number;
}) {
  const t = useT("market");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [skill, setSkill] = useState(params.get("skill") ?? "");

  const category = params.get("category");
  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}${next.size ? `?${next.toString()}` : ""}`, {
      scroll: false,
    });
  };

  const categories = [
    {
      key: null,
      label: t("filters.all"),
      count: total,
      Icon: CATEGORY_ICONS.all,
    },
    ...MARKET_CATEGORIES.map((key) => ({
      key,
      label: t(`category.${key}`),
      count: counts[key] ?? 0,
      Icon: CATEGORY_ICONS[key],
    })),
  ];

  // Umiejętność, „pierwsze zlecenie” i „osoby/zespoły” — te same na telefonie
  // (w rozwijanym „Filtry”) i na komputerze (w kolumnie).
  const extraFilters = (idPrefix: string) => (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          set("skill", skill.trim() || null);
        }}
      >
        <label
          htmlFor={`${idPrefix}-skill`}
          className="block px-2 pb-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]"
        >
          {t("filters.skill")}
        </label>
        <div className="flex gap-2">
          <Input
            id={`${idPrefix}-skill`}
            value={skill}
            onChange={(event) => setSkill(event.target.value)}
            placeholder={t("filters.skillPlaceholder")}
            className="h-10"
          />
          <Button
            type="submit"
            size="icon"
            variant="secondary"
            aria-label={t("filters.search")}
          >
            <Search />
          </Button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        <h2 className="px-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
          {t("filters.more")}
        </h2>
        {kind === "job" ? (
          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 px-2 text-[13px] text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={params.get("first") === "1"}
              onChange={(event) =>
                set("first", event.target.checked ? "1" : null)
              }
              className="size-4 accent-[var(--vairo)]"
            />
            {t("filters.firstGig")}
          </label>
        ) : null}
        <MenuSelect
          ariaLabel={t("filters.by")}
          value={params.get("by") ?? "all"}
          onChange={(value) => set("by", value === "all" ? null : value)}
          options={[
            { value: "all", label: t("filters.byAll") },
            { value: "person", label: t("filters.byPerson") },
            { value: "team", label: t("filters.byTeam") },
          ]}
          size="sm"
        />
      </div>
    </>
  );
  const activeExtra = [
    params.get("skill"),
    params.get("first"),
    params.get("by"),
  ].filter(Boolean).length;

  return (
    <div className="min-w-0">
      {/* Telefon: kategorie jako przewijany pasek (jak Fiverr/Upwork), reszta
          filtrów pod jednym przyciskiem — wyniki widać od razu, nie po
          przewinięciu dziewięciu wierszy kategorii. */}
      <div className="flex flex-col gap-3 lg:hidden">
        <ul
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
          aria-label={t("filters.categories")}
        >
          {categories.map(({ key, label, count }) => {
            const active = (category ?? null) === key;
            return (
              <li key={key ?? "all"} className="shrink-0">
                <button
                  type="button"
                  onClick={() => set("category", key)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--vairo)]",
                    active
                      ? "border-[var(--vairo)]/60 bg-[var(--vairo)]/[0.08] font-medium text-white"
                      : "border-white/10 text-[var(--text-muted)] hover:text-white",
                  )}
                >
                  {label}
                  <span className="tabular text-[12px] text-[var(--text-subtle)]">
                    {count}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <details className="group rounded-xl border border-white/[0.07] bg-[var(--surface)]">
          <summary className="flex h-11 cursor-pointer list-none items-center gap-2 px-4 text-[13px] font-medium text-white [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal
              className="size-4 text-[var(--text-subtle)]"
              aria-hidden="true"
            />
            {t("filters.toggle")}
            {activeExtra > 0 ? (
              <span className="tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--vairo)] px-1.5 text-[11px] font-semibold text-white">
                {activeExtra}
              </span>
            ) : null}
          </summary>
          <div className="flex flex-col gap-5 border-t border-white/[0.06] p-4">
            {extraFilters("market-m")}
          </div>
        </details>
      </div>

      <aside className="hidden flex-col gap-6 rounded-2xl border border-white/[0.07] bg-[var(--surface)] p-4 lift-1 lg:flex">
        <div>
          <h2 className="px-2 pb-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
            {t("filters.categories")}
          </h2>
          <ul className="flex flex-col gap-0.5">
            {categories.map(({ key, label, count, Icon }) => {
              const active = (category ?? null) === key;
              return (
                <li key={key ?? "all"}>
                  <button
                    type="button"
                    onClick={() => set("category", key)}
                    aria-pressed={active}
                    className={cn(
                      "flex h-10 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--vairo)]",
                      active
                        ? "bg-white/[0.07] font-medium text-white"
                        : "text-[var(--text-muted)] hover:bg-white/[0.04] hover:text-white",
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1 truncate">{label}</span>
                    <span className="tabular text-[12px] text-[var(--text-subtle)]">
                      {count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {extraFilters("market")}
      </aside>
    </div>
  );
}

export function SortSelect({ kind }: { kind: MarketListingKind }) {
  const t = useT("market");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const options = [
    { value: "newest", label: t("sort.newest") },
    {
      value: "budget",
      label: kind === "job" ? t("sort.budget") : t("sort.price"),
    },
    ...(kind === "job" ? [{ value: "ending", label: t("sort.ending") }] : []),
  ];
  return (
    <MenuSelect
      ariaLabel={t("sort.aria")}
      value={params.get("sort") ?? "newest"}
      onChange={(value) => {
        const next = new URLSearchParams(params.toString());
        if (value === "newest") next.delete("sort");
        else next.set("sort", value);
        router.replace(`${pathname}${next.size ? `?${next.toString()}` : ""}`, {
          scroll: false,
        });
      }}
      options={options}
      size="sm"
    />
  );
}

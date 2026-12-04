"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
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
    router.replace(`${pathname}${next.size ? `?${next.toString()}` : ""}`, { scroll: false });
  };

  const categories = [
    { key: null, label: t("filters.all"), count: total, Icon: CATEGORY_ICONS.all },
    ...MARKET_CATEGORIES.map((key) => ({
      key,
      label: t(`category.${key}`),
      count: counts[key] ?? 0,
      Icon: CATEGORY_ICONS[key],
    })),
  ];

  return (
    <aside className="flex flex-col gap-6 rounded-2xl border border-white/[0.07] bg-[var(--surface)] p-4 lift-1">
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
                      : "text-[var(--text-muted)] hover:bg-white/[0.04] hover:text-white"
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1 truncate">{label}</span>
                  <span className="tabular text-[12px] text-[var(--text-subtle)]">{count}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          set("skill", skill.trim() || null);
        }}
      >
        <label
          htmlFor="market-skill"
          className="block px-2 pb-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]"
        >
          {t("filters.skill")}
        </label>
        <div className="flex gap-2">
          <Input
            id="market-skill"
            value={skill}
            onChange={(event) => setSkill(event.target.value)}
            placeholder={t("filters.skillPlaceholder")}
            className="h-10"
          />
          <Button type="submit" size="icon" variant="secondary" aria-label={t("filters.search")}>
            <Search />
          </Button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        <h2 className="px-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
          {t("filters.more")}
        </h2>
        {kind === "job" ? (
          <label className="flex cursor-pointer items-center gap-2.5 px-2 text-[13px] text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={params.get("first") === "1"}
              onChange={(event) => set("first", event.target.checked ? "1" : null)}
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
    </aside>
  );
}

export function SortSelect({ kind }: { kind: MarketListingKind }) {
  const t = useT("market");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const options = [
    { value: "newest", label: t("sort.newest") },
    { value: "budget", label: kind === "job" ? t("sort.budget") : t("sort.price") },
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
        router.replace(`${pathname}${next.size ? `?${next.toString()}` : ""}`, { scroll: false });
      }}
      options={options}
      size="sm"
    />
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Briefcase, FlaskConical, Plus, ShieldCheck, Sparkles } from "lucide-react";
import { Menu, MenuItem } from "@/components/ui/menu";
import { ModuleHeader } from "@/components/ui/module-header";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { MarketMode } from "@/types/market";

/**
 * Nagłówek marketplace: tytuł, jedna akcja główna („Dodaj”), pasek
 * o płatności chronionej i trzy zakładki — trzy PRAWDZIWE adresy, nie
 * `?tab=` (ta sama reguła co przy dwóch taliach Odkrywaj: zakładka w query
 * to stan, a to są miejsca).
 */
export function MarketHeader({
  mode,
  waiting,
  showProtected = true,
}: {
  mode: MarketMode;
  waiting: number;
  /** Pasek o płatności chronionej — przy listach ogłoszeń. Na „Moje” to już
   *  wiadomo, a na telefonie spychałby zamówienia pod pierwszy ekran. */
  showProtected?: boolean;
}) {
  const t = useT("market");
  const pathname = usePathname();
  const router = useRouter();

  const tabs = [
    { href: "/app/market/jobs", label: t("tabs.jobs") },
    { href: "/app/market/services", label: t("tabs.services") },
    { href: "/app/market/mine", label: t("tabs.mine"), count: waiting },
  ];

  return (
    <div className="flex flex-col gap-5">
      <ModuleHeader
        title={t("title")}
        subtitle={t("subtitle")}
        action={
          <Menu
            label={t("add.label")}
            trigger={
              <>
                <Plus aria-hidden="true" />
                {t("add.label")}
              </>
            }
            triggerClassName="inline-flex h-11 sm:h-10 items-center gap-2 rounded-xl bg-[var(--vairo-strong)] px-4 text-[14px] font-medium text-white shadow-[0_2px_12px_rgba(238,95,28,.28)] transition-colors hover:bg-[var(--vairo)] [&_svg]:size-4"
          >
            {(close) => (
              <>
                <MenuItem
                  icon={Briefcase}
                  hint={t("add.jobHint")}
                  onClick={() => {
                    close();
                    router.push("/app/market/new/job");
                  }}
                >
                  {t("add.job")}
                </MenuItem>
                <MenuItem
                  icon={Sparkles}
                  hint={t("add.serviceHint")}
                  onClick={() => {
                    close();
                    router.push("/app/market/new/service");
                  }}
                >
                  {t("add.service")}
                </MenuItem>
              </>
            )}
          </Menu>
        }
      />

      {mode === "mock" ? (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/10 px-4 py-3 text-[13px] text-[var(--text-muted)]">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
          <p>
            <span className="font-semibold text-white">{t("mock.title")}</span> {t("mock.body")}
          </p>
        </div>
      ) : null}

      {showProtected ? (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[var(--surface)] px-4 py-3 lift-1">
        <p className="inline-flex items-start gap-2.5 text-[13px] text-[var(--text-muted)]">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
          <span>
            <span className="font-semibold text-white">{t("protected.title")}</span> {t("protected.body")}
          </span>
        </p>
        <Link
          href="/app/market/how"
          className="rounded-md text-[13px] font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white focus-visible:outline-2 focus-visible:outline-[var(--vairo)]"
        >
          {t("protected.how")}
        </Link>
      </div>
      ) : null}

      <nav aria-label={t("tabs.aria")} className="flex gap-1 border-b border-white/[0.07]">
        {tabs.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex h-11 items-center gap-2 border-b-2 px-3 text-[14px] font-medium transition-colors",
                active
                  ? "border-[var(--vairo)] text-white"
                  : "border-transparent text-[var(--text-subtle)] hover:text-white"
              )}
            >
              {tab.label}
              {tab.count ? (
                <span className="tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/10 px-1.5 text-[11px] font-semibold text-white">
                  {tab.count > 9 ? "9+" : tab.count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

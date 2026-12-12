"use client";

import { useState } from "react";
import { ChevronDown, CreditCard, HandCoins, MessageSquareWarning, PackageCheck, Wallet } from "lucide-react";
import { useLocale, useT } from "@/i18n/client";
import { commissionPercent } from "@/lib/market/format";
import { cn } from "@/lib/utils";

/**
 * Jak działa płatność chroniona — cztery kroki plus poprawki i spór.
 * Pełna wersja stoi na `/app/market/how`; zwinięta wisi nad listą przy
 * pierwszym wejściu (stan z danych: brak ogłoszeń, ofert i zamówień),
 * potem znika — po trzecim wejściu nikt by jej już nie czytał.
 */
const STEPS = [
  { key: "pay", Icon: CreditCard },
  { key: "hold", Icon: Wallet },
  { key: "accept", Icon: PackageCheck },
  { key: "payout", Icon: HandCoins },
] as const;

export function HowSteps({ commissionBps }: { commissionBps: number }) {
  const t = useT("market");
  const locale = useLocale();
  const percent = commissionPercent(locale, commissionBps);
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map(({ key, Icon }, index) => (
        <li key={key} className="rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--text-subtle)]">
            <span className="tabular inline-flex size-6 items-center justify-center rounded-full bg-white/10 text-white">
              {index + 1}
            </span>
            <Icon className="size-4" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[14px] font-semibold text-white">{t(`how.steps.${key}.title`)}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-muted)]">{t(`how.steps.${key}.body`, { percent })}</p>
        </li>
      ))}
    </ol>
  );
}

export function HowDetails({ autoAcceptDays, lateCancelDays }: { autoAcceptDays: number; lateCancelDays: number }) {
  const t = useT("market");
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="rounded-xl border border-white/[0.07] bg-[var(--surface)] p-5 lift-1">
        <p className="text-[14px] font-semibold text-white">{t("how.revisions.title")}</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">
          {t("how.revisions.body", { days: autoAcceptDays })}
        </p>
      </div>
      <div className="rounded-xl border border-white/[0.07] bg-[var(--surface)] p-5 lift-1">
        <p className="inline-flex items-center gap-2 text-[14px] font-semibold text-white">
          <MessageSquareWarning className="size-4 text-[var(--text-subtle)]" aria-hidden="true" />
          {t("how.dispute.title")}
        </p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">{t("how.dispute.body")}</p>
      </div>
      <div className="rounded-xl border border-white/[0.07] bg-[var(--surface)] p-5 lift-1">
        <p className="text-[14px] font-semibold text-white">{t("how.cancel.title")}</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">
          {t("how.cancel.body", { days: lateCancelDays })}
        </p>
      </div>
      <div className="rounded-xl border border-white/[0.07] bg-[var(--surface)] p-5 lift-1">
        <p className="text-[14px] font-semibold text-white">{t("how.taxes.title")}</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">{t("how.taxes.body")}</p>
      </div>
    </div>
  );
}

export function HowIntro({ commissionBps }: { commissionBps: number }) {
  const t = useT("market");
  const [open, setOpen] = useState(true);
  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[var(--surface)] edge-accent lift-2">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-[var(--vairo)]"
      >
        <span>
          <span className="block text-[15px] font-semibold text-white">{t("how.introTitle")}</span>
          <span className="mt-0.5 block text-[13px] text-[var(--text-subtle)]">{t("how.introBody")}</span>
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-[var(--text-subtle)] transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div className="px-5 pb-5">
          <HowSteps commissionBps={commissionBps} />
        </div>
      ) : null}
    </section>
  );
}

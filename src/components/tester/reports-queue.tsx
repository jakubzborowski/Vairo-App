"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resolveReport, setMarketBan } from "@/app/app/test-panel/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionLabel } from "@/components/ui/module-header";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";
import type { QueueReportTarget } from "@/types/reports";

export type QueueReport = {
  id: string;
  target_type: QueueReportTarget;
  target_id: string;
  reason: "spam" | "scam" | "unpaid_work" | "abuse" | "fake" | "other";
  details: string | null;
  created_at: string;
  reporter_name: string | null;
  target_label: string | null;
  target_owner: string | null;
  target_owner_name: string | null;
  owner_banned: boolean;
  open_reports: number;
};

function hrefFor(report: QueueReport) {
  // `listing` / `offer` to wiersze z pierwszej wersji marketplace'u — tamtych
  // ogłoszeń już nie ma (070), więc nie ma dokąd prowadzić.
  if (report.target_type === "profile") return `/app/social/people/${report.target_id}`;
  return null;
}

/**
 * Kolejka zgłoszeń (068). Tester widzi, co zgłoszono i ile razy, i może:
 * zamknąć zgłoszenie, uznać je za bezpodstawne albo zablokować autora
 * w Marketplace. Każdą akcję sprawdza baza (is_platform_tester()).
 */
export function ReportsQueue({ reports, loadFailed }: { reports: QueueReport[]; loadFailed: boolean }) {
  const t = useT("reports");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = (id: string, action: () => Promise<{ error: string | null }>, done: string) => {
    setBusyId(id);
    start(async () => {
      const result = await action();
      setBusyId(null);
      toast({ title: result.error ?? done });
      if (!result.error) router.refresh();
    });
  };

  return (
    <section className="mt-10">
      <SectionLabel count={reports.length}>{t("queue.title")}</SectionLabel>
      {loadFailed ? (
        <p className="mt-2.5 text-[13.5px] text-[var(--text-subtle)]">{t("errors.migration")}</p>
      ) : reports.length === 0 ? (
        <p className="mt-2.5 text-[13.5px] text-[var(--text-subtle)]">{t("queue.empty")}</p>
      ) : (
        <ul className="mt-2.5 flex flex-col gap-3">
          {reports.map((report) => {
            const href = hrefFor(report);
            const busy = pending && busyId === report.id;
            return (
              <li key={report.id}>
                <Card className="flex flex-col gap-2.5 p-4">
                  <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[var(--text-subtle)]">
                    <span className="rounded-full px-2.5 py-0.5 text-white ring-1 ring-inset ring-white/15">
                      {t(`reason.${report.reason}`)}
                    </span>
                    <span>{t(`target.${report.target_type}`)}</span>
                    {report.open_reports > 1 ? <span>· {t("queue.times", { count: report.open_reports })}</span> : null}
                    <span>· {t("queue.from", { name: report.reporter_name ?? "—" })}</span>
                  </div>
                  <p className="text-[14.5px] font-semibold text-white">
                    {href ? (
                      <a href={href} className="underline decoration-white/25 underline-offset-4 hover:decoration-white">
                        {report.target_label ?? t("queue.removed")}
                      </a>
                    ) : (
                      report.target_label ?? t("queue.removed")
                    )}
                  </p>
                  {report.details ? (
                    <p className="whitespace-pre-line text-[13.5px] text-[var(--text-muted)]">{report.details}</p>
                  ) : null}
                  {report.target_owner ? (
                    <p className="text-[12.5px] text-[var(--text-subtle)]">
                      {t("queue.owner", { name: report.target_owner_name ?? "—" })}
                      {report.owner_banned ? ` · ${t("queue.banned")}` : ""}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" loading={busy} onClick={() => run(report.id, () => resolveReport(report.id, "resolved"), t("queue.resolvedToast"))}>
                      {t("queue.resolve")}
                    </Button>
                    <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(report.id, () => resolveReport(report.id, "dismissed"), t("queue.dismissedToast"))}>
                      {t("queue.dismiss")}
                    </Button>
                    {report.target_owner ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          run(
                            report.id,
                            () => setMarketBan(report.target_owner!, !report.owner_banned, t(`reason.${report.reason}`)),
                            report.owner_banned ? t("queue.unbannedToast") : t("queue.bannedToast")
                          )
                        }
                      >
                        {report.owner_banned ? t("queue.unban") : t("queue.ban")}
                      </Button>
                    ) : null}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

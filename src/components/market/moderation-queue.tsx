"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Gavel, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyNote } from "@/components/ui/empty-state";
import { Field, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { SectionLabel } from "@/components/ui/module-header";
import { useToast } from "@/components/ui/toast";
import { useDateFormat } from "@/components/goals/goal-format-hook";
import { useT } from "@/i18n/client";
import { resolveReport } from "@/app/app/market/actions";
import { useMoney } from "./bits";

export type QueueItem = {
  kind: "dispute" | "report";
  id: string;
  orderId: string | null;
  listingId: string | null;
  title: string;
  reason: string;
  openedAt: string;
  paidAt: string | null;
  amount: number | null;
  reportCount: number;
};

/**
 * Kolejka moderacji: spory (najstarsze na górze) i zgłoszone ogłoszenia.
 * Spór rozstrzyga się na stronie zamówienia — tam jest cała oś zdarzeń.
 * Ostrzeżenie przy sporach blisko limitu trzymania środków w Stripe (~90 dni).
 */
export function ModerationQueue({ items, now }: { items: QueueItem[]; now: number }) {
  const t = useT("market");
  const money = useMoney();
  const { formatDay } = useDateFormat();
  const disputes = items.filter((item) => item.kind === "dispute");
  const reports = items.filter((item) => item.kind === "report");

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <SectionLabel icon={Gavel} count={disputes.length}>{t("moderation.disputes")}</SectionLabel>
        {disputes.length === 0 ? (
          <EmptyNote>{t("moderation.noDisputes")}</EmptyNote>
        ) : (
          <Card>
            <ul className="divide-y divide-white/[0.06]">
              {disputes.map((item) => {
                const age = item.paidAt ? Math.floor((now - new Date(item.paidAt).getTime()) / 86400000) : 0;
                return (
                  <li key={item.id}>
                    <Link
                      href={`/app/market/orders/${item.orderId}`}
                      className="flex flex-col gap-1 px-5 py-4 hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-[var(--vairo)]"
                    >
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[14px] font-medium text-white">{item.title}</span>
                        <span className="tabular text-[13px] text-white">{item.amount ? money(item.amount) : ""}</span>
                      </span>
                      <span className="line-clamp-2 text-[13px] text-[var(--text-muted)]">„{item.reason}”</span>
                      <span className="text-[12px] text-[var(--text-subtle)]">
                        {t("moderation.openedAt", { date: formatDay(item.openedAt) })}
                        {age >= 75 ? <span className="ml-2 text-[var(--danger)]">{t("moderation.holdWarning", { days: age })}</span> : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel icon={Flag} count={reports.length}>{t("moderation.reports")}</SectionLabel>
        {reports.length === 0 ? (
          <EmptyNote>{t("moderation.noReports")}</EmptyNote>
        ) : (
          <Card>
            <ul className="divide-y divide-white/[0.06]">
              {reports.map((item) => (
                <ReportRow key={item.id} item={item} />
              ))}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}

function ReportRow({ item }: { item: QueueItem }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [hideOpen, setHideOpen] = useState(false);
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  const resolve = (hide: boolean) =>
    startTransition(async () => {
      const result = await resolveReport(item.id, hide, note.trim());
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      toast({ tone: "success", title: hide ? t("moderation.hidden") : t("moderation.dismissed") });
      setHideOpen(false);
      router.refresh();
    });

  return (
    <li className="flex flex-col gap-2 px-5 py-4">
      <Link
        href={`/app/market/listing/${item.listingId}`}
        className="text-[14px] font-medium text-white underline decoration-white/20 underline-offset-4 hover:decoration-white"
      >
        {item.title}
      </Link>
      <p className="text-[13px] text-[var(--text-muted)]">{item.reason}</p>
      <p className="text-[12px] text-[var(--text-subtle)]">{t("moderation.reportCount", { count: item.reportCount })}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="danger" onClick={() => setHideOpen(true)} disabled={pending}>
          {t("moderation.hide")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => resolve(false)} loading={pending}>
          {t("moderation.dismiss")}
        </Button>
      </div>
      {hideOpen ? (
        <Modal
          title={t("moderation.hideTitle")}
          onClose={() => setHideOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setHideOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button variant="danger" onClick={() => resolve(true)} loading={pending}>
                {t("moderation.hide")}
              </Button>
            </>
          }
        >
          <Field label={t("moderation.hideReason")}>
            {({ id }) => <Textarea id={id} rows={3} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />}
          </Field>
        </Modal>
      ) : null}
    </li>
  );
}

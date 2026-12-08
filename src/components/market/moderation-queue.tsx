"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Gavel, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyNote } from "@/components/ui/empty-state";
import { Field, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { SectionLabel } from "@/components/ui/module-header";
import { useToast } from "@/components/ui/toast";
import { useDateFormat } from "@/components/goals/goal-format-hook";
import { useT } from "@/i18n/client";
import { resolveReport, setMarketBan } from "@/app/app/market/actions";
import { useMoney } from "./bits";

export type QueueItem = {
  /** 'report' = zgłoszone ogłoszenie, 'offer_report' = zgłoszona oferta. */
  kind: "dispute" | "report" | "offer_report";
  id: string;
  orderId: string | null;
  listingId: string | null;
  title: string;
  reason: string;
  openedAt: string;
  paidAt: string | null;
  amount: number | null;
  reportCount: number;
  offerId: string | null;
  offerMessage: string | null;
  /** Autor zgłoszonej rzeczy i czy ma już blokadę. */
  ownerId: string | null;
  ownerName: string | null;
  ownerBanned: boolean;
};

export type BanItem = { profileId: string; name: string | null; reason: string | null; createdAt: string };

/**
 * Kolejka moderacji: spory (najstarsze na górze), zgłoszenia ogłoszeń
 * i ofert oraz lista blokad konta w marketplace.
 * Spór rozstrzyga się na stronie zamówienia — tam jest cała oś zdarzeń.
 * Ostrzeżenie przy sporach blisko limitu trzymania środków w Stripe (~90 dni).
 */
export function ModerationQueue({ items, bans, now }: { items: QueueItem[]; bans: BanItem[]; now: number }) {
  const t = useT("market");
  const money = useMoney();
  const { formatDay } = useDateFormat();
  const disputes = items.filter((item) => item.kind === "dispute");
  const reports = items.filter((item) => item.kind !== "dispute");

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

      <section className="flex flex-col gap-3">
        <SectionLabel icon={Ban} count={bans.length}>{t("moderation.bans")}</SectionLabel>
        {bans.length === 0 ? (
          <EmptyNote>{t("moderation.noBans")}</EmptyNote>
        ) : (
          <Card>
            <ul className="divide-y divide-white/[0.06]">
              {bans.map((ban) => (
                <BanRow key={ban.profileId} ban={ban} />
              ))}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}

function BanRow({ ban }: { ban: BanItem }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const { formatDay } = useDateFormat();
  const [pending, startTransition] = useTransition();
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-white">{ban.name ?? t("party.deleted")}</p>
        <p className="text-[12px] text-[var(--text-subtle)]">
          {ban.reason ? `„${ban.reason}” · ` : ""}
          <span className="tabular">{formatDay(ban.createdAt)}</span>
        </p>
      </div>
      <Button
        size="sm"
        variant="ghost"
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await setMarketBan(ban.profileId, false, "");
            if (result.error !== null) {
              toast({ tone: "error", title: result.error });
              return;
            }
            toast({ tone: "success", title: t("moderation.unbanned") });
            router.refresh();
          })
        }
      >
        {t("moderation.unban")}
      </Button>
    </li>
  );
}

function ReportRow({ item }: { item: QueueItem }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [hideOpen, setHideOpen] = useState(false);
  const [banOpen, setBanOpen] = useState(false);
  const [note, setNote] = useState("");
  const [banReason, setBanReason] = useState("");
  const [pending, startTransition] = useTransition();
  const offer = item.kind === "offer_report";

  const ban = () =>
    startTransition(async () => {
      if (!item.ownerId) return;
      const result = await setMarketBan(item.ownerId, true, banReason.trim());
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      toast({ tone: "success", title: t("moderation.banned") });
      setBanOpen(false);
      router.refresh();
    });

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
      <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
        {offer ? t("moderation.offerReport") : t("moderation.listingReport")}
      </p>
      <Link
        href={`/app/market/listing/${item.listingId}`}
        className="text-[14px] font-medium text-white underline decoration-white/20 underline-offset-4 hover:decoration-white"
      >
        {item.title}
      </Link>
      {offer && item.offerMessage ? (
        <p className="rounded-lg bg-[var(--surface-2)] p-3 text-[13px] text-[var(--text-muted)]">„{item.offerMessage}”</p>
      ) : null}
      <p className="text-[13px] text-[var(--text-muted)]">{item.reason}</p>
      <p className="text-[12px] text-[var(--text-subtle)]">
        {t("moderation.reportCount", { count: item.reportCount })}
        {item.ownerName ? ` · ${t("moderation.author", { name: item.ownerName })}` : ""}
        {item.ownerBanned ? <span className="ml-2 text-[var(--danger)]">{t("moderation.alreadyBanned")}</span> : null}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="danger" onClick={() => setHideOpen(true)} disabled={pending}>
          {offer ? t("moderation.hideOffer") : t("moderation.hide")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => resolve(false)} loading={pending}>
          {t("moderation.dismiss")}
        </Button>
        {item.ownerId && !item.ownerBanned ? (
          <Button size="sm" variant="ghost" onClick={() => setBanOpen(true)} disabled={pending}>
            <Ban />
            {t("moderation.ban")}
          </Button>
        ) : null}
      </div>
      {banOpen ? (
        <Modal
          title={t("moderation.banTitle", { name: item.ownerName ?? "" })}
          description={t("moderation.banBody")}
          onClose={() => setBanOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setBanOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button variant="danger" onClick={ban} loading={pending}>
                {t("moderation.ban")}
              </Button>
            </>
          }
        >
          <Field label={t("moderation.banReason")}>
            {({ id }) => <Textarea id={id} rows={3} value={banReason} onChange={(e) => setBanReason(e.target.value)} autoFocus />}
          </Field>
        </Modal>
      ) : null}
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
                {offer ? t("moderation.hideOffer") : t("moderation.hide")}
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

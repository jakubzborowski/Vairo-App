"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  FileText,
  Gavel,
  Link2,
  Loader2,
  Paperclip,
  Plus,
  Send,
  Star,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Menu, MenuItem } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { ChoiceCard } from "@/components/ui/choice-card";
import { useToast } from "@/components/ui/toast";
import { useDateFormat } from "@/components/goals/goal-format-hook";
import { useLocale, useT } from "@/i18n/client";
import { commissionPercent, orderMoney } from "@/lib/market/format";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  acceptDelivery,
  cancelLate,
  deliverWork,
  extendReview,
  leaveReview,
  openDispute,
  postOrderMessage,
  requestCancel,
  requestRevision,
  resolveDispute,
  respondCancel,
} from "@/app/app/market/actions";
import {
  MARKET_LIMITS,
  type MarketEvent,
  type MarketFile,
  type MarketOrder,
  type MarketReview,
  type MarketSettings,
} from "@/types/market";
import { OrderStatusBadge, PartyChip, useMoney } from "./bits";
import { UnpaidOrderActions } from "./offer-components";
import { ReviewList } from "./review-list";

export type OrderViewer = {
  userId: string;
  buyerSide: boolean;
  sellerSide: boolean;
  canActBuyer: boolean;
  canActSeller: boolean;
  isModerator: boolean;
};

type Props = {
  order: MarketOrder;
  events: MarketEvent[];
  viewer: OrderViewer;
  settings: MarketSettings;
  hasRevision: boolean;
  /** Opinie z tego zamówienia, które oglądający może zobaczyć (własna zawsze, druga po odsłonięciu). */
  reviews: MarketReview[];
  disputeOpen: { reason: string; openedAt: string } | null;
  lastResolution: { resolution: "scope" | "release" | "refund"; note: string | null } | null;
  checkout: "success" | "cancel" | null;
  /** Czas renderu z serwera (`serverNow()`) — terminy liczymy względem niego. */
  now: number;
};

const STEPS = ["paid", "work", "delivered", "accepted", "payout"] as const;
// „Bez wynagrodzenia”: bez płatności i wypłaty — start, praca, oddanie, akceptacja.
const UNPAID_STEPS = ["started", "work", "delivered", "accepted"] as const;

function isUnpaid(order: MarketOrder) {
  return order.paymentProvider === "none";
}

function stepIndex(order: MarketOrder): number {
  switch (order.status) {
    case "awaiting_payment":
      return -1;
    case "in_progress":
    case "disputed":
      return 1;
    case "delivered":
      return 2;
    case "completed":
      return isUnpaid(order) || order.payoutStatus !== "paid" ? 3 : 4;
    default:
      return -1;
  }
}

/**
 * Strona zamówienia. U góry: co to, kto z kim, ile i do kiedy. Pod tym
 * pasek pięciu kroków (płatność → praca → oddanie → akceptacja → wypłata),
 * panel „Twój ruch” z JEDNĄ akcją główną dla tej osoby, a niżej oś
 * zdarzeń — rozmowa, oddania, poprawki, rozstrzygnięcia. Ta oś jest
 * materiałem w sporze; moderacja widzi ją tylko po otwarciu sporu.
 */
export function OrderView(props: Props) {
  const { order, viewer, settings } = props;
  const t = useT("market");
  const money = useMoney();
  const { formatDayLong } = useDateFormat();
  const current = stepIndex(order);
  const ended = ["refunded", "cancelled"].includes(order.status);
  const unpaid = isUnpaid(order);
  const steps: readonly ((typeof STEPS)[number] | (typeof UNPAID_STEPS)[number])[] = unpaid ? UNPAID_STEPS : STEPS;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <OrderStatusBadge status={order.status} />
          {order.paymentProvider === "mock" ? (
            <span className="text-[12px] text-[var(--warning)]">{t("mock.badge")}</span>
          ) : null}
        </div>
        <h1 className="font-heading text-[1.65rem] font-semibold leading-tight text-white">{order.title}</h1>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] text-[var(--text-subtle)]">
          <span className="inline-flex items-center gap-2">
            {t("order.buyer")} <PartyChip party={order.buyer} showStage={false} />
          </span>
          <span className="inline-flex items-center gap-2">
            {t("order.seller")} <PartyChip party={order.seller} showStage={false} />
          </span>
          <span className="tabular text-[15px] font-semibold text-white">
            {unpaid
              ? t("budget.unpaid")
              : money(viewer.buyerSide ? orderMoney(order).paid : order.amount)}
          </span>
          {order.dueAt && !ended && order.status !== "completed" ? (
            <span>{t("order.due", { date: formatDayLong(order.dueAt) })}</span>
          ) : null}
        </div>
      </header>

      {props.checkout === "success" && order.status === "awaiting_payment" ? (
        <p className="rounded-xl border border-white/10 bg-[var(--surface-2)] px-4 py-3 text-[13px] text-[var(--text-muted)]">
          {t("pay.confirming")}
        </p>
      ) : null}

      {!ended && order.status !== "awaiting_payment" ? (
        <ol className={cn("grid gap-1.5", unpaid ? "grid-cols-4" : "grid-cols-5")} aria-label={t("order.progress")}>
          {steps.map((step, index) => (
            <li key={step} className="flex flex-col gap-2">
              <span
                className={cn(
                  "h-1 rounded-full",
                  index < current || (index === current && (step === "payout" || (unpaid && step === "accepted")))
                    ? "bg-[var(--success)]/70"
                    : index === current
                      ? "bg-[var(--vairo)]"
                      : "bg-white/12"
                )}
              />
              <span
                className={cn(
                  "text-[11px] sm:text-[12px]",
                  index <= current ? "text-white" : "text-[var(--text-subtle)]"
                )}
              >
                {t(`order.steps.${step}`)}
              </span>
            </li>
          ))}
        </ol>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card className="p-5">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
              {t("order.scope")}
            </h2>
            <p className="mt-3 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-muted)]">{order.brief}</p>
            <h3 className="mt-5 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
              {t("order.offer", { days: order.days })}
            </h3>
            <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-muted)]">
              {order.offerMessage}
            </p>
          </Card>

          <Timeline {...props} />
        </div>

        {/* „Twój ruch” to jedyna rzecz, po którą tu się przychodzi — na
            telefonie stoi nad zakresem i historią (jak strona zamówienia
            na Fiverr), na komputerze w prawej kolumnie. */}
        <aside className="order-first flex flex-col gap-4 lg:order-none lg:sticky lg:top-6 lg:self-start">
          <YourMove {...props} />
          {/* Moderator, który jest stroną, nie sędziuje we własnej sprawie
              (baza i tak odmówi — `market_own_case`, migracja 072). */}
          {viewer.isModerator && order.status === "disputed" ? (
            viewer.buyerSide || viewer.sellerSide ? (
              <Card className="p-5 text-[13px] leading-relaxed text-[var(--text-muted)]">
                {t("moderator.ownCase")}
              </Card>
            ) : (
              <ModeratorPanel order={order} />
            )
          ) : null}
          {order.status !== "awaiting_payment" ? (
            <Card className="flex flex-col gap-3 p-5 text-[13px] text-[var(--text-muted)]">
              {unpaid ? (
                <p>{t("money.unpaid")}</p>
              ) : (
                <MoneySummary order={order} settings={settings} viewer={viewer} />
              )}
              <p className="tabular border-t border-white/[0.06] pt-3">
                {t("order.revisions", { used: order.revisionsUsed, included: order.revisionsIncluded })}
              </p>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function MoneySummary({ order, viewer }: { order: MarketOrder; settings: MarketSettings; viewer: OrderViewer }) {
  const t = useT("market");
  const money = useMoney();
  const locale = useLocale();
  const m = orderMoney(order);
  const row = (label: string, value: string, strong = false) => (
    <div className={strong ? "flex justify-between gap-3 border-t border-white/[0.06] pt-2" : "flex justify-between gap-3"}>
      <dt>{label}</dt>
      <dd className={strong ? "tabular text-white" : "tabular"}>{value}</dd>
    </div>
  );
  return (
    <dl className="flex flex-col gap-2">
      {order.buyerFee !== null ? (
        // Od 075: prowizję płaci zamawiający, wykonawca dostaje całą kwotę z oferty.
        viewer.sellerSide && !viewer.buyerSide ? (
          row(t("money.payout"), money(m.payout), true)
        ) : (
          <>
            {row(t("money.forSeller"), money(order.amount))}
            {m.buyerFee > 0
              ? row(t("money.buyerFee", { percent: commissionPercent(locale, order.commissionBps) }), money(m.buyerFee))
              : null}
            {row(t("money.paid"), money(m.paid), true)}
          </>
        )
      ) : (
        // Zamówienie sprzed 075: prowizja i opłata potrącane z wypłaty.
        <>
          {row(t("money.paid"), money(m.paid))}
          {viewer.sellerSide ? (
            <>
              {m.deducted > 0 ? row(t("money.commission"), "−" + money(m.deducted)) : null}
              {m.fee > 0 ? row(t("money.fee"), "−" + money(m.fee)) : null}
              {row(t("money.payout"), money(m.payout), true)}
            </>
          ) : null}
        </>
      )}
      <p className="mt-1 text-[12px] text-[var(--text-subtle)]">
        {order.status === "refunded"
          ? t(`money.refund.${order.refundStatus}`)
          : order.status === "completed"
            ? t(`money.payoutStatus.${order.payoutStatus}`)
            : t("money.held")}
      </p>
    </dl>
  );
}

// ---- Twój ruch -------------------------------------------------------------

function YourMove({ order, viewer, settings, hasRevision, reviews, disputeOpen, lastResolution, now }: Props) {
  const t = useT("market");
  const { formatDayLong } = useDateFormat();
  const router = useRouter();
  const { toast } = useToast();
  const [modal, setModal] = useState<null | "deliver" | "revision" | "dispute" | "review">(null);

  const autoAcceptAt = order.deliveredAt
    ? new Date(
        new Date(order.deliveredAt).getTime() + (settings.autoAcceptDays + order.reviewExtensionDays) * 86400000
      ).toISOString()
    : null;
  const lateCancelAt = order.dueAt
    ? new Date(new Date(order.dueAt).getTime() + settings.lateCancelDays * 86400000).toISOString()
    : null;
  const overdue = order.dueAt ? new Date(order.dueAt).getTime() < now : false;
  const canLateCancel = lateCancelAt ? new Date(lateCancelAt).getTime() < now : false;
  const cancelPendingFromOther = order.cancelRequestedBy && order.cancelRequestedBy !== viewer.userId;
  const cancelPendingMine = order.cancelRequestedBy === viewer.userId;
  const reviewOpen =
    order.status === "completed" &&
    order.completedAt &&
    new Date(order.completedAt).getTime() + settings.reviewDays * 86400000 > now;
  const unpaid = isUnpaid(order);
  // Spór rozstrzyga o pieniądzach — bez wynagrodzenia go nie ma.
  const canDispute = !unpaid;
  const revisionsLeft = order.revisionsIncluded - order.revisionsUsed;
  // Opinie obu stron: moja strona pisze swoją, drugą widzi po odsłonięciu.
  const myDirection = viewer.buyerSide ? "buyer" : viewer.sellerSide ? "seller" : null;
  const canWriteReview = myDirection === "buyer" ? viewer.canActBuyer : myDirection === "seller" ? viewer.canActSeller : false;
  const myReview = reviews.find((r) => r.direction === myDirection) ?? null;
  const otherReview = reviews.find((r) => r.direction !== myDirection && r.revealed) ?? null;

  let title = "";
  let body: React.ReactNode = null;
  let actions: React.ReactNode = null;

  if (order.status === "awaiting_payment") {
    title = viewer.canActBuyer ? t("move.payTitle") : t("move.waitPayTitle");
    body = viewer.canActBuyer ? t("move.payBody") : t("move.waitPayBody");
    actions = viewer.canActBuyer ? <UnpaidOrderActions orderId={order.id} mode={settings.mode} /> : null;
  } else if (order.status === "in_progress") {
    if (viewer.canActSeller) {
      title = lastResolution?.resolution === "scope" ? t("move.workScopeTitle") : hasRevision ? t("move.reworkTitle") : t("move.workTitle");
      body = lastResolution?.resolution === "scope" && lastResolution.note
        ? t("move.workScopeBody", { note: lastResolution.note })
        : t("move.workBody", { date: order.dueAt ? formatDayLong(order.dueAt) : "—" });
      actions = (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setModal("deliver")}>{t("move.deliver")}</Button>
          {hasRevision && canDispute ? (
            <Button variant="secondary" onClick={() => setModal("dispute")}>
              {t("move.dispute")}
            </Button>
          ) : null}
        </div>
      );
    } else if (viewer.buyerSide) {
      title = t("move.waitWorkTitle");
      body = overdue
        ? canLateCancel
          ? t("move.lateBody")
          : t("move.overdueBody", { date: lateCancelAt ? formatDayLong(lateCancelAt) : "—" })
        : t("move.waitWorkBody", { date: order.dueAt ? formatDayLong(order.dueAt) : "—" });
      actions = viewer.canActBuyer && overdue ? (
        <div className="flex flex-wrap gap-2">
          {canLateCancel ? <LateCancelButton orderId={order.id} /> : null}
          {canDispute ? (
            <Button variant="secondary" onClick={() => setModal("dispute")}>
              {t("move.dispute")}
            </Button>
          ) : null}
        </div>
      ) : null;
    }
  } else if (order.status === "delivered") {
    if (viewer.canActBuyer) {
      title = t("move.reviewWorkTitle");
      body = t("move.reviewWorkBody", { date: autoAcceptAt ? formatDayLong(autoAcceptAt) : "—" });
      actions = (
        <div className="flex flex-col gap-2">
          <AcceptButton orderId={order.id} finalCall={revisionsLeft <= 0} canDispute={canDispute} />
          {revisionsLeft <= 0 ? (
            <p className="text-[12px] text-[var(--text-subtle)]">
              {canDispute ? t("move.revisionsExhausted") : t("move.revisionsExhaustedUnpaid")}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {revisionsLeft > 0 ? (
              <Button variant="secondary" onClick={() => setModal("revision")}>
                {t("move.revisionLeft", { count: revisionsLeft })}
              </Button>
            ) : null}
            {canDispute ? (
              <Button variant="ghost" onClick={() => setModal("dispute")}>
                {t("move.dispute")}
              </Button>
            ) : null}
          </div>
          {order.reviewExtensionDays === 0 ? (
            <ExtendReviewButton orderId={order.id} days={settings.reviewExtensionDays} />
          ) : (
            <p className="text-[12px] text-[var(--text-subtle)]">{t("extend.used")}</p>
          )}
        </div>
      );
    } else {
      title = t("move.waitAcceptTitle");
      body = t("move.waitAcceptBody", { date: autoAcceptAt ? formatDayLong(autoAcceptAt) : "—" });
    }
  } else if (order.status === "disputed") {
    title = t("move.disputedTitle");
    body = (
      <>
        {t("move.disputedBody")}
        {disputeOpen ? (
          <span className="mt-2 block rounded-lg bg-[var(--surface-2)] p-3 text-[12px]">„{disputeOpen.reason}”</span>
        ) : null}
      </>
    );
  } else if (order.status === "completed") {
    title = t("move.completedTitle");
    body =
      order.completionKind === "auto"
        ? t("move.completedAuto")
        : order.completionKind === "moderator"
          ? t("move.completedModerator")
          : t("move.completedBuyer");
    actions = (
      <div className="flex flex-col gap-3">
        {canWriteReview && !myReview && reviewOpen ? (
          <Button onClick={() => setModal("review")} className="self-start">
            {myDirection === "buyer" ? t("review.cta") : t("review.ctaSeller")}
          </Button>
        ) : null}
        {myReview ? (
          <p className="text-[13px] text-[var(--text-muted)]">
            {t("review.yours")} <span className="text-white">{"★".repeat(myReview.rating)}</span>
            {!myReview.revealed ? <span className="mt-1 block text-[12px] text-[var(--text-subtle)]">{t("review.blind")}</span> : null}
          </p>
        ) : null}
        {otherReview ? (
          <div className="border-t border-white/[0.06] pt-3">
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">{t("review.aboutYou")}</p>
            <ReviewList reviews={[otherReview]} />
          </div>
        ) : null}
      </div>
    );
  } else if (order.status === "refunded") {
    title = t("move.refundedTitle");
    body = t("move.refundedBody");
  } else {
    title = t("move.cancelledTitle");
    body = unpaid ? t("move.cancelledUnpaidBody") : t("move.cancelledBody");
  }

  const canRequestCancel =
    ["in_progress", "delivered"].includes(order.status) &&
    !order.cancelRequestedBy &&
    (viewer.canActBuyer || viewer.canActSeller);

  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-white">{title}</h2>
        {canRequestCancel ? (
          <Menu label={t("move.more")}>
            {(close) => (
              <MenuItem
                onClick={() => {
                  close();
                  void requestCancelFlow(order.id);
                }}
              >
                {t("cancel.request")}
              </MenuItem>
            )}
          </Menu>
        ) : null}
      </div>
      {body ? <div className="text-[13px] leading-relaxed text-[var(--text-muted)]">{body}</div> : null}
      {actions}

      {cancelPendingFromOther && (viewer.canActBuyer || viewer.canActSeller) ? (
        <CancelResponse orderId={order.id} />
      ) : cancelPendingMine ? (
        <p className="rounded-lg bg-[var(--surface-2)] p-3 text-[12px] text-[var(--text-muted)]">{t("cancel.waiting")}</p>
      ) : null}

      {modal === "deliver" ? <DeliverModal orderId={order.id} onClose={() => setModal(null)} /> : null}
      {modal === "revision" ? (
        <TextModal
          title={t("revision.title")}
          description={t("revision.descriptionLeft", { count: revisionsLeft })}
          label={t("revision.label")}
          min={MARKET_LIMITS.revisionMin}
          submitLabel={t("revision.submit")}
          success={t("revision.sent")}
          action={(text) => requestRevision(order.id, text)}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "dispute" ? (
        <TextModal
          title={t("dispute.title")}
          description={
            // Prośba o poprawki zwykle załatwia sprawę szybciej niż spór —
            // podpowiadamy ją, dopóki są poprawki w cenie (jak Fiverr przed
            // „Resolution Center”).
            viewer.canActBuyer && order.status === "delivered" && revisionsLeft > 0
              ? `${t("dispute.description")} ${t("dispute.tryRevision", { count: revisionsLeft })}`
              : t("dispute.description")
          }
          label={t("dispute.label")}
          min={MARKET_LIMITS.reasonMin}
          submitLabel={t("dispute.submit")}
          success={t("dispute.opened")}
          action={(text) => openDispute(order.id, text)}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "review" ? (
        <ReviewModal orderId={order.id} seller={myDirection === "seller"} onClose={() => setModal(null)} />
      ) : null}
    </Card>
  );

  async function requestCancelFlow(orderId: string) {
    const result = await requestCancel(orderId);
    if (result.error !== null) {
      toast({ tone: "error", title: result.error });
      return;
    }
    toast({ tone: "success", title: t("cancel.requested"), description: t("cancel.requestedHint") });
    router.refresh();
  }
}

/**
 * „Potrzebuję więcej czasu” — RAZ na oddanie termin automatycznej akceptacji
 * przesuwa się o kilka dni. Dla kogoś na urlopie; wykonawca dostaje znać.
 */
function ExtendReviewButton({ orderId, days }: { orderId: string; days: number }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="self-start rounded-md text-[13px] text-[var(--text-subtle)] underline decoration-white/20 underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-[var(--vairo)]"
      >
        {t("extend.cta")}
      </button>
      {confirm ? (
        <Modal
          title={t("extend.title")}
          description={t("extend.description", { count: days })}
          onClose={() => setConfirm(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                loading={pending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await extendReview(orderId);
                    if (result.error !== null) {
                      toast({ tone: "error", title: result.error });
                      return;
                    }
                    toast({ tone: "success", title: t("extend.done"), description: t("extend.doneHint") });
                    setConfirm(false);
                    router.refresh();
                  })
                }
              >
                {t("extend.submit", { count: days })}
              </Button>
            </>
          }
        >
          <p className="text-[13px] text-[var(--text-muted)]">{t("extend.body")}</p>
        </Modal>
      ) : null}
    </>
  );
}

function AcceptButton({
  orderId,
  finalCall,
  canDispute,
}: {
  orderId: string;
  /** Poprawki wykorzystane — „poproś najpierw o poprawki” nie byłoby już prawdą. */
  finalCall: boolean;
  canDispute: boolean;
}) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Button onClick={() => setConfirm(true)}>
        <Check />
        {t("move.accept")}
      </Button>
      {confirm ? (
        <Modal
          title={t("accept.title")}
          description={t("accept.description")}
          onClose={() => setConfirm(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                loading={pending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await acceptDelivery(orderId);
                    if (result.error !== null) {
                      toast({ tone: "error", title: result.error });
                      return;
                    }
                    toast({ tone: "success", title: t("accept.done"), description: t("accept.doneHint") });
                    setConfirm(false);
                    router.refresh();
                  })
                }
              >
                {t("move.accept")}
              </Button>
            </>
          }
        >
          <p className="text-[13px] text-[var(--text-muted)]">
            {!finalCall ? t("accept.body") : canDispute ? t("accept.bodyFinalDispute") : t("accept.bodyFinal")}
          </p>
        </Modal>
      ) : null}
    </>
  );
}

function LateCancelButton({ orderId }: { orderId: string }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="danger"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await cancelLate(orderId);
          if (result.error !== null) {
            toast({ tone: "error", title: result.error });
            return;
          }
          toast({ tone: "success", title: t("cancel.lateDone") });
          router.refresh();
        })
      }
    >
      {t("cancel.late")}
    </Button>
  );
}

function CancelResponse({ orderId }: { orderId: string }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const respond = (accept: boolean) =>
    startTransition(async () => {
      const result = await respondCancel(orderId, accept);
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      toast({ tone: "success", title: accept ? t("cancel.accepted") : t("cancel.declined") });
      router.refresh();
    });
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/10 p-3">
      <p className="text-[13px] text-white">{t("cancel.proposed")}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" loading={pending} onClick={() => respond(true)}>
          {t("cancel.agree")}
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => respond(false)}>
          {t("cancel.disagree")}
        </Button>
      </div>
    </div>
  );
}

function TextModal({
  title,
  description,
  label,
  min,
  submitLabel,
  success,
  action,
  onClose,
}: {
  title: string;
  description: string;
  label: string;
  min: number;
  submitLabel: string;
  success: string;
  action: (text: string) => Promise<{ error: string | null }>;
  onClose: () => void;
}) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const submit = () => {
    if (text.trim().length < min) {
      setError(t("form.tooShort", { count: min }));
      return;
    }
    startTransition(async () => {
      const result = await action(text.trim());
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      toast({ tone: "success", title: success });
      onClose();
      router.refresh();
    });
  };
  return (
    <Modal
      title={title}
      description={description}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit} loading={pending}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <Field label={label} error={error} counter={{ value: text.length, max: 2000 }}>
        {({ id, invalid }) => (
          <Textarea id={id} aria-invalid={invalid} rows={6} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
        )}
      </Field>
    </Modal>
  );
}

function DeliverModal({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [body, setBody] = useState("");
  const [links, setLinks] = useState<string[]>([]);
  const [linkDraft, setLinkDraft] = useState("");
  const [files, setFiles] = useState<MarketFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    setUploading(true);
    const supabase = createClient();
    const next = [...files];
    for (const file of Array.from(list)) {
      if (next.length >= MARKET_LIMITS.deliveryFilesMax) break;
      if (file.size > MARKET_LIMITS.deliveryFileBytes) {
        toast({ tone: "error", title: t("deliver.tooBig", { name: file.name }) });
        continue;
      }
      const safe = file.name.normalize("NFKD").replace(/[^\w.-]+/g, "_").slice(-100) || "plik";
      const path = `${orderId}/${crypto.randomUUID().slice(0, 8)}-${safe}`;
      const { error: uploadError } = await supabase.storage.from("market-files").upload(path, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });
      if (uploadError) {
        toast({ tone: "error", title: t("deliver.uploadFailed", { name: file.name }) });
        continue;
      }
      next.push({ path, name: file.name, size: file.size });
    }
    setFiles(next);
    setUploading(false);
  };

  const submit = () => {
    if (body.trim().length < 10) {
      setError(t("form.tooShort", { count: 10 }));
      return;
    }
    startTransition(async () => {
      const result = await deliverWork({ orderId, body: body.trim(), links, files });
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      toast({ tone: "success", title: t("deliver.done"), description: t("deliver.doneHint") });
      onClose();
      router.refresh();
    });
  };

  return (
    <Modal
      title={t("deliver.title")}
      description={t("deliver.description")}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit} loading={pending} disabled={uploading}>
            {t("deliver.submit")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label={t("deliver.body")} hint={t("deliver.bodyHint")} error={error}>
          {({ id, invalid }) => (
            <Textarea id={id} aria-invalid={invalid} rows={5} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} autoFocus />
          )}
        </Field>
        <div>
          <p className="mb-2 text-[13px] font-medium text-[var(--text-muted)]">{t("deliver.files")}</p>
          <ul className="flex flex-col gap-1.5">
            {files.map((file) => (
              <li key={file.path} className="flex items-center gap-2 text-[13px] text-[var(--text-muted)]">
                <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setFiles(files.filter((f) => f.path !== file.path))}
                  aria-label={t("deliver.removeFile")}
                  className="ml-auto text-[var(--text-subtle)] hover:text-white"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
          {files.length < MARKET_LIMITS.deliveryFilesMax ? (
            <Button size="sm" variant="secondary" className="mt-2" onClick={() => input.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="animate-spin" /> : <Paperclip />}
              {uploading ? t("deliver.uploading") : t("deliver.addFiles")}
            </Button>
          ) : null}
          <input
            ref={input}
            type="file"
            multiple
            hidden
            onChange={(event) => {
              void upload(event.target.files);
              event.target.value = "";
            }}
          />
          <p className="mt-1.5 text-[12px] text-[var(--text-subtle)]">{t("deliver.filesHint")}</p>
        </div>
        <Field label={t("deliver.links")}>
          {({ id }) => (
            <div className="flex gap-2">
              <Input
                id={id}
                value={linkDraft}
                onChange={(e) => setLinkDraft(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (/^https?:\/\/\S+$/i.test(linkDraft.trim()) && links.length < 10) {
                      setLinks([...links, linkDraft.trim()]);
                      setLinkDraft("");
                    }
                  }
                }}
                placeholder="https://"
              />
              <button
                type="button"
                aria-label={t("deliver.addLink")}
                onClick={() => {
                  if (/^https?:\/\/\S+$/i.test(linkDraft.trim()) && links.length < 10) {
                    setLinks([...links, linkDraft.trim()]);
                    setLinkDraft("");
                  }
                }}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 text-[var(--text-muted)] hover:border-white/20 hover:text-white"
              >
                <Plus className="size-4" />
              </button>
            </div>
          )}
        </Field>
        {links.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {links.map((link) => (
              <li key={link} className="flex items-center gap-2 text-[13px] text-[var(--text-muted)]">
                <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{link}</span>
                <button
                  type="button"
                  onClick={() => setLinks(links.filter((l) => l !== link))}
                  aria-label={t("deliver.removeLink")}
                  className="ml-auto text-[var(--text-subtle)] hover:text-white"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Modal>
  );
}

function ReviewModal({ orderId, seller, onClose }: { orderId: string; seller: boolean; onClose: () => void }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const submit = () => {
    if (rating < 1) {
      setError(t("review.ratingRequired"));
      return;
    }
    startTransition(async () => {
      const result = await leaveReview(orderId, rating, body.trim());
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      toast({ tone: "success", title: t("review.saved") });
      onClose();
      router.refresh();
    });
  };
  return (
    <Modal
      title={seller ? t("review.titleSeller") : t("review.title")}
      description={t("review.description")}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit} loading={pending}>
            {t("review.submit")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex gap-1" role="radiogroup" aria-label={t("review.rating")}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={t("review.stars", { count: value })}
              onClick={() => setRating(value)}
              className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-[var(--vairo)]"
            >
              <Star className={cn("size-6", value <= rating ? "fill-[var(--vairo)] text-[var(--vairo)]" : "text-[var(--text-subtle)]")} />
            </button>
          ))}
        </div>
        {error ? <p className="text-[12px] text-[var(--danger)]">{error}</p> : null}
        <Field label={t("review.body")} counter={{ value: body.length, max: MARKET_LIMITS.reviewMax }}>
          {({ id }) => (
            <Textarea id={id} rows={4} maxLength={MARKET_LIMITS.reviewMax} value={body} onChange={(e) => setBody(e.target.value)} />
          )}
        </Field>
      </div>
    </Modal>
  );
}

// ---- Moderacja -------------------------------------------------------------

function ModeratorPanel({ order }: { order: MarketOrder }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [resolution, setResolution] = useState<"scope" | "release" | "refund" | null>(null);
  const [note, setNote] = useState("");
  const [days, setDays] = useState("7");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    if (!resolution) {
      setError(t("moderation.pick"));
      return;
    }
    if (note.trim().length < 20) {
      setError(t("form.tooShort", { count: 20 }));
      return;
    }
    startTransition(async () => {
      const result = await resolveDispute({
        orderId: order.id,
        resolution,
        note: note.trim(),
        days: resolution === "scope" ? Number(days) || 7 : null,
      });
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      toast({ tone: "success", title: t("moderation.resolved") });
      router.refresh();
    });
  };

  return (
    <Card className="flex flex-col gap-3 p-5">
      <h2 className="inline-flex items-center gap-2 text-[15px] font-semibold text-white">
        <Gavel className="size-4 text-[var(--text-subtle)]" aria-hidden="true" />
        {t("moderation.panelTitle")}
      </h2>
      <div className="flex flex-col gap-2" role="radiogroup">
        {(["scope", "release", "refund"] as const).map((value) => (
          <ChoiceCard
            key={value}
            label={t(`moderation.${value}`)}
            description={t(`moderation.${value}Hint`)}
            selected={resolution === value}
            onSelect={() => setResolution(value)}
          />
        ))}
      </div>
      {resolution === "scope" ? (
        <Field label={t("moderation.days")}>
          {({ id }) => <Input id={id} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, "").slice(0, 3))} />}
        </Field>
      ) : null}
      <Field label={t("moderation.note")} hint={t("moderation.noteHint")} error={error}>
        {({ id, invalid }) => (
          <Textarea id={id} aria-invalid={invalid} rows={5} value={note} onChange={(e) => setNote(e.target.value)} />
        )}
      </Field>
      <Button onClick={submit} loading={pending}>
        {t("moderation.submit")}
      </Button>
    </Card>
  );
}

// ---- Oś zdarzeń --------------------------------------------------------------

function Timeline({ order, events, viewer }: Props) {
  const t = useT("market");
  const { formatMoment } = useDateFormat();
  const router = useRouter();
  const { toast } = useToast();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const canWrite =
    ["in_progress", "delivered", "disputed"].includes(order.status) && (viewer.canActBuyer || viewer.canActSeller);

  const send = () => {
    if (!message.trim()) return;
    startTransition(async () => {
      const result = await postOrderMessage(order.id, message.trim());
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      setMessage("");
      router.refresh();
    });
  };

  return (
    <section className="flex flex-col gap-3" aria-label={t("timeline.title")}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
          {t("timeline.title")}
        </h2>
        {/* Bez wynagrodzenia nie ma sporu, więc i zdania o moderacji. */}
        {order.paymentProvider !== "none" ? (
          <p className="text-[12px] text-[var(--text-subtle)]">{t("timeline.privacy")}</p>
        ) : null}
      </div>

      {events.length === 0 ? (
        <p className="text-[13px] text-[var(--text-subtle)]">{t("timeline.empty")}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {events.map((event) => (
            <li key={event.id}>
              <EventItem event={event} when={formatMoment(event.createdAt)} />
            </li>
          ))}
        </ol>
      )}

      {canWrite ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
          className="flex items-end gap-2 rounded-2xl border border-white/10 bg-[var(--surface-2)] p-2"
        >
          <Textarea
            aria-label={t("timeline.placeholder")}
            rows={2}
            maxLength={4000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t("timeline.placeholder")}
            className="border-0 bg-transparent"
          />
          <Button type="submit" size="icon" loading={pending} aria-label={t("timeline.send")}>
            <Send />
          </Button>
        </form>
      ) : null}
    </section>
  );
}

const SYSTEM_EVENTS = new Set<MarketEvent["kind"]>([
  "paid",
  "review_extended",
  "started",
  "accepted",
  "auto_accepted",
  "cancel_requested",
  "cancel_declined",
  "cancelled",
  "late_cancelled",
  "payout_sent",
  "refund_sent",
]);

function EventItem({ event, when }: { event: MarketEvent; when: string }) {
  const t = useT("market");
  if (SYSTEM_EVENTS.has(event.kind)) {
    return (
      <p className="flex items-center gap-2 text-[12px] text-[var(--text-subtle)]">
        <span className="h-px flex-1 bg-white/[0.07]" aria-hidden="true" />
        {t(`event.${event.kind}`, { who: event.actorName ?? t("event.system") })} · {when}
        <span className="h-px flex-1 bg-white/[0.07]" aria-hidden="true" />
      </p>
    );
  }
  const tone =
    event.kind === "delivery"
      ? "border-[var(--success)]/30"
      : event.kind === "revision"
        ? "border-[var(--warning)]/30"
        : event.kind.startsWith("resolution") || event.kind === "dispute_opened"
          ? "border-[var(--danger)]/30"
          : "border-white/[0.07]";
  return (
    <div className={cn("rounded-xl border bg-[var(--surface)] p-4", tone)}>
      <div className="flex items-center gap-2">
        <Avatar src={event.actorAvatarUrl} name={event.actorName} size="xs" />
        <span className="text-[13px] font-medium text-white">{event.actorName ?? t("event.moderation")}</span>
        {event.kind !== "message" ? (
          <span className="text-[12px] text-[var(--text-subtle)]">· {t(`event.${event.kind}`, { who: "" })}</span>
        ) : null}
        <span className="ml-auto tabular text-[12px] text-[var(--text-subtle)]">{when}</span>
      </div>
      {event.body ? (
        <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-muted)]">{event.body}</p>
      ) : null}
      {event.files.length > 0 || event.links.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-1.5">
          {event.files.map((file) => (
            <li key={file.path}>
              <a
                href={`/api/market/file?path=${encodeURIComponent(file.path)}`}
                className="inline-flex max-w-full items-center gap-2 text-[13px] text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
              >
                <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{file.name}</span>
              </a>
            </li>
          ))}
          {event.links.map((link) => (
            <li key={link}>
              <a
                href={link}
                target="_blank"
                rel="noreferrer nofollow"
                className="inline-flex max-w-full items-center gap-2 text-[13px] text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
              >
                <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{link}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

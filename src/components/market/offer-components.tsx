"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flag, MessageSquare, Pencil, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { MenuSelect } from "@/components/ui/menu-select";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useLocale, useT } from "@/i18n/client";
import { budgetOf, buyerTotal, commissionPercent, formatMoney } from "@/lib/market/format";
import { useDateFormat } from "@/components/goals/goal-format-hook";
import {
  acceptOffer,
  cancelUnpaid,
  declineInquiry,
  deleteListing,
  listingAction,
  openOfferConversation,
  payOrder,
  rejectOffer,
  reportListing,
  reportOffer,
  sendInquiry,
  sendOffer,
  withdrawInquiry,
  withdrawOffer,
} from "@/app/app/market/actions";
import {
  MARKET_LIMITS,
  zlotyToGrosze,
  type MarketInquiry,
  type MarketListing,
  type MarketOffer,
  type MarketSettings,
} from "@/types/market";
import { PartyChip, useMoney } from "./bits";

export type ActingSide = { id: string | null; label: string; payoutReady: boolean };

function SideSelect({
  sides,
  value,
  onChange,
  label,
}: {
  sides: ActingSide[];
  value: string | null;
  onChange: (value: string | null) => void;
  label: string;
}) {
  if (sides.length < 2) return null;
  return (
    <Field label={label}>
      {() => (
        <MenuSelect
          ariaLabel={label}
          value={value ?? "me"}
          onChange={(next) => onChange(next === "me" ? null : next)}
          options={sides.map((side) => ({ value: side.id ?? "me", label: side.label }))}
        />
      )}
    </Field>
  );
}

// ---- Oferta (wykonawca) ------------------------------------------------------

/**
 * Formularz oferty: kwota, termin w dniach od opłacenia, kilka zdań.
 * Pod kwotą jawnie: ile dostanie wykonawca po prowizji i opłacie Stripe.
 * Bez konta wypłat zamiast formularza jest jedno zdanie i link.
 */
export function OfferForm({
  listing,
  inquiryId = null,
  sides,
  settings,
  onClose,
}: {
  listing: Pick<MarketListing, "id" | "title" | "kind" | "startupId" | "isUnpaid"> &
    Partial<Pick<MarketListing, "budgetKind" | "budgetMin" | "budgetMax" | "priceFrom">>;
  inquiryId?: string | null;
  sides: ActingSide[];
  settings: MarketSettings;
  onClose: () => void;
}) {
  // „Bez wynagrodzenia”: bez kwoty i bez konta wypłat — nie ma czego wypłacać.
  const unpaid = listing.isUnpaid;
  const t = useT("market");
  const locale = useLocale();
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  // Odpowiedź na zapytanie składa się zawsze w imieniu strony usługi.
  const [side, setSide] = useState<string | null>(inquiryId ? listing.startupId : (sides[0]?.id ?? null));
  // Przy konkretnej kwocie zlecenia zaczynamy od niej (jak Upwork): wykonawca
  // zmienia ją tylko wtedy, gdy ma powód.
  const [amount, setAmount] = useState(
    listing.kind === "job" && listing.budgetKind === "fixed" && listing.budgetMin
      ? String(listing.budgetMin / 100)
      : ""
  );
  const budgetHint =
    listing.kind === "job" && (listing.budgetKind === "fixed" || listing.budgetKind === "range")
      ? (() => {
          const budget = budgetOf(locale, {
            kind: "job",
            budgetKind: listing.budgetKind ?? null,
            budgetMin: listing.budgetMin ?? null,
            budgetMax: listing.budgetMax ?? null,
            priceFrom: null,
          });
          return "value" in budget ? t("offer.budgetHint", { budget: budget.value }) : null;
        })()
      : null;
  const [days, setDays] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<{ field: "amount" | "days" | "message" | "form"; text: string } | null>(null);

  const current = sides.find((s) => s.id === side) ?? sides[0];
  const grosze = amount.trim() ? zlotyToGrosze(amount) : null;
  const totals = grosze ? buyerTotal(grosze, settings.commissionBps) : null;

  const submit = () => {
    const min = formatMoney(locale, settings.minAmount);
    const max = formatMoney(locale, settings.maxAmount);
    if (!unpaid && (grosze === null || grosze < settings.minAmount || grosze > settings.maxAmount)) {
      setError({ field: "amount", text: t("wizard.budget.outOfRange", { min, max }) });
      return;
    }
    const dayCount = Number(days);
    if (!Number.isInteger(dayCount) || dayCount < 1 || dayCount > 365) {
      setError({ field: "days", text: t("offer.daysInvalid") });
      return;
    }
    if (message.trim().length < MARKET_LIMITS.offerMin) {
      setError({ field: "message", text: t("offer.messageTooShort", { count: MARKET_LIMITS.offerMin }) });
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await sendOffer({
        listingId: listing.id,
        inquiryId,
        startupId: inquiryId ? listing.startupId : side,
        amount: unpaid ? 0 : (grosze ?? 0),
        days: dayCount,
        message: message.trim(),
      });
      if (result.error !== null) {
        setError({ field: "form", text: result.error });
        return;
      }
      toast({ tone: "success", title: t("offer.sent"), description: t("offer.sentHint") });
      onClose();
      router.refresh();
    });
  };

  if (!unpaid && current && !current.payoutReady) {
    return (
      <Modal title={t("offer.title")} onClose={onClose}>
        <PayoutRequired team={Boolean(current.id)} next={`/app/market/${listing.kind === "job" ? "jobs" : "services"}/${listing.id}`} />
      </Modal>
    );
  }

  return (
    <Modal
      title={inquiryId ? t("offer.titleReply") : t("offer.title")}
      description={listing.title}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit} loading={pending}>
            {t("offer.submit")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {!inquiryId ? (
          <SideSelect sides={sides} value={side} onChange={setSide} label={t("offer.as")} />
        ) : null}
        {unpaid ? (
          <p className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[13px] text-[var(--text-muted)]">{t("offer.unpaidNote")}</p>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          {!unpaid ? (
            <Field
              label={t("offer.amount")}
              hint={budgetHint ?? undefined}
              error={error?.field === "amount" ? error.text : null}
            >
              {({ id, invalid }) => (
                <Input id={id} aria-invalid={invalid} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1200" autoFocus />
              )}
            </Field>
          ) : null}
          <Field
            label={t("offer.days")}
            hint={unpaid ? t("offer.daysHintUnpaid") : t("offer.daysHint")}
            error={error?.field === "days" ? error.text : null}
          >
            {({ id, invalid }) => (
              <Input id={id} aria-invalid={invalid} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="10" />
            )}
          </Field>
        </div>
        {totals && !unpaid ? (
          <p className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[13px] text-[var(--text-muted)]">
            {totals.fee > 0
              ? t("offer.estimate", {
                  amount: formatMoney(locale, grosze ?? 0),
                  total: formatMoney(locale, totals.total),
                  percent: commissionPercent(locale, settings.commissionBps),
                })
              : t("offer.estimateNoFee", { amount: formatMoney(locale, grosze ?? 0) })}
          </p>
        ) : null}
        <Field
          label={t("offer.message")}
          hint={t("offer.messageHint", { count: MARKET_LIMITS.offerMin })}
          counter={{ value: message.length, max: MARKET_LIMITS.messageMax }}
          error={error?.field === "message" ? error.text : null}
        >
          {({ id, invalid }) => (
            <Textarea id={id} aria-invalid={invalid} rows={5} maxLength={MARKET_LIMITS.messageMax} value={message} onChange={(e) => setMessage(e.target.value)} />
          )}
        </Field>
        {error?.field === "form" ? <p className="text-[13px] text-[var(--danger)]">{error.text}</p> : null}
      </div>
    </Modal>
  );
}

export function PayoutRequired({ team, next }: { team: boolean; next: string }) {
  const t = useT("market");
  return (
    <div className="flex flex-col gap-3">
      <p className="inline-flex items-center gap-2 text-[15px] font-semibold text-white">
        <Wallet className="size-4 text-[var(--text-subtle)]" aria-hidden="true" />
        {t("wizard.payout.title")}
      </p>
      <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
        {team ? t("wizard.payout.bodyTeam") : t("wizard.payout.body")}
      </p>
      <Button href={`/app/market/payouts?next=${encodeURIComponent(next)}`} className="self-start">
        {t("wizard.payout.cta")}
      </Button>
    </div>
  );
}

// ---- Oferta widziana przez zamawiającego -------------------------------------

/**
 * Oferta u zamawiającego: kto, ile, w ile dni, co pisze — i trzy ruchy:
 * przyjmij i zapłać, napisz, odrzuć. Przyjęcie zawsze przez potwierdzenie
 * z kwotą i zdaniem o tym, gdzie czekają pieniądze.
 */
export function OfferRow({
  offer,
  canAct,
  mode,
  commissionBps,
}: {
  offer: MarketOffer;
  canAct: boolean;
  mode: MarketSettings["mode"];
  commissionBps: number;
}) {
  const t = useT("market");
  // Kwota 0 istnieje wyłącznie przy zleceniu „Bez wynagrodzenia” (pilnuje baza).
  const unpaid = offer.amount === 0;
  const money = useMoney();
  const { formatDay } = useDateFormat();
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);

  const talk = () =>
    startTransition(async () => {
      const result = await openOfferConversation(offer.id);
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      router.push(`/app/social/messages/${result.conversationId}`);
    });

  const reject = () =>
    startTransition(async () => {
      const result = await rejectOffer(offer.id);
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      toast({ tone: "success", title: t("offer.rejected") });
      router.refresh();
    });

  return (
    <li className="rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PartyChip party={offer.seller} />
        <span className="tabular text-[12px] text-[var(--text-subtle)]">{formatDay(offer.createdAt)}</span>
      </div>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-3 text-[15px]">
        <span className="tabular font-semibold text-white">{unpaid ? t("budget.unpaid") : money(offer.amount)}</span>
        <span className="text-[13px] text-[var(--text-muted)]">{t("offer.inDays", { count: offer.days })}</span>
      </p>
      {!unpaid && commissionBps > 0 ? (
        <p className="mt-1 text-[12px] text-[var(--text-subtle)]">
          {t("offer.buyerTotal", { total: money(buyerTotal(offer.amount, commissionBps).total) })}
        </p>
      ) : null}
      <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-muted)]">{offer.message}</p>
      {offer.status !== "pending" ? (
        <p className="mt-3 text-[12px] text-[var(--text-subtle)]">{t(`offerStatus.${offer.status}`)}</p>
      ) : canAct ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setConfirm(true)} disabled={pending}>
            {unpaid ? t("offer.acceptUnpaid") : offer.pendingOrderId ? t("offer.continuePayment") : t("offer.acceptPay")}
          </Button>
          <Button size="sm" variant="secondary" onClick={talk} disabled={pending}>
            <MessageSquare />
            {t("offer.talk")}
          </Button>
          <Button size="sm" variant="ghost" onClick={reject} disabled={pending}>
            {t("offer.reject")}
          </Button>
        </div>
      ) : null}
      <div className="mt-3">
        <ReportButton offerId={offer.id} />
      </div>
      {confirm ? <AcceptPayModal offer={offer} mode={mode} commissionBps={commissionBps} onClose={() => setConfirm(false)} /> : null}
    </li>
  );
}

function AcceptPayModal({
  offer,
  mode,
  commissionBps,
  onClose,
}: {
  offer: MarketOffer;
  mode: MarketSettings["mode"];
  commissionBps: number;
  onClose: () => void;
}) {
  const t = useT("market");
  const money = useMoney();
  const locale = useLocale();
  const totals = buyerTotal(offer.amount, commissionBps);
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const unpaid = offer.amount === 0;

  const go = () =>
    startTransition(async () => {
      setError(null);
      const accepted = await acceptOffer(offer.id);
      if (accepted.error !== null) {
        setError(accepted.error);
        return;
      }
      if (unpaid) {
        toast({ tone: "success", title: t("pay.unpaidStarted") });
        router.push(`/app/market/orders/${accepted.orderId}`);
        return;
      }
      const paid = await payOrder(accepted.orderId);
      if (paid.error !== null) {
        setError(paid.error);
        return;
      }
      if (paid.url) {
        window.location.assign(paid.url);
        return;
      }
      toast({ tone: "success", title: t("pay.paidMock"), description: t("pay.paidHint") });
      router.push(`/app/market/orders/${accepted.orderId}`);
    });

  if (unpaid) {
    return (
      <Modal
        title={t("pay.unpaidTitle")}
        description={t("pay.unpaidDescription", { days: offer.days })}
        onClose={onClose}
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button onClick={go} loading={pending}>
              {t("offer.acceptUnpaid")}
            </Button>
          </>
        }
      >
        <ul className="flex flex-col gap-2 text-[13px] leading-relaxed text-[var(--text-muted)]">
          <li>• {t("pay.unpaidPoint1")}</li>
          <li>• {t("pay.unpaidPoint2")}</li>
        </ul>
        {error ? <p className="mt-3 text-[13px] text-[var(--danger)]">{error}</p> : null}
      </Modal>
    );
  }

  return (
    <Modal
      title={t("pay.title")}
      description={t("pay.description", { amount: money(totals.total), days: offer.days })}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={go} loading={pending}>
            {mode === "mock" ? t("pay.submitMock", { amount: money(totals.total) }) : t("pay.submit", { amount: money(totals.total) })}
          </Button>
        </>
      }
    >
      {totals.fee > 0 ? (
        <dl className="mb-3 flex flex-col gap-1.5 rounded-lg bg-[var(--surface-2)] px-3 py-2.5 text-[13px] text-[var(--text-muted)]">
          <div className="flex justify-between gap-3">
            <dt>{t("money.forSeller")}</dt>
            <dd className="tabular">{money(offer.amount)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>{t("money.buyerFee", { percent: commissionPercent(locale, commissionBps) })}</dt>
            <dd className="tabular">{money(totals.fee)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-white/[0.06] pt-1.5 text-white">
            <dt>{t("money.toPay")}</dt>
            <dd className="tabular font-semibold">{money(totals.total)}</dd>
          </div>
        </dl>
      ) : null}
      <ul className="flex flex-col gap-2 text-[13px] leading-relaxed text-[var(--text-muted)]">
        <li>• {t("pay.point1")}</li>
        <li>• {t("pay.point2")}</li>
        <li>• {t("pay.point3")}</li>
      </ul>
      {mode === "mock" ? <p className="mt-3 text-[12px] text-[var(--warning)]">{t("pay.mockNote")}</p> : null}
      {error ? <p className="mt-3 text-[13px] text-[var(--danger)]">{error}</p> : null}
    </Modal>
  );
}

/** Własna oferta u wykonawcy: status i „Wycofaj”. */
export function MyOffer({ offer }: { offer: MarketOffer }) {
  const t = useT("market");
  const money = useMoney();
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  return (
    <div className="rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4">
      <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">{t("offer.yours")}</p>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
        <span className="tabular text-[15px] font-semibold text-white">
          {offer.amount === 0 ? t("budget.unpaid") : money(offer.amount)}
        </span>
        <span className="text-[13px] text-[var(--text-muted)]">{t("offer.inDays", { count: offer.days })}</span>
      </p>
      <p className="mt-1 text-[13px] text-[var(--text-muted)]">{t(`offerStatus.${offer.status}`)}</p>
      {offer.status === "pending" ? (
        <p className="mt-2 text-[12px] leading-relaxed text-[var(--text-subtle)]">{t("offer.pendingHint")}</p>
      ) : null}
      {offer.status === "pending" ? (
        <Button
          size="sm"
          variant="ghost"
          className="mt-3"
          loading={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await withdrawOffer(offer.id);
              if (result.error !== null) {
                toast({ tone: "error", title: result.error });
                return;
              }
              toast({ tone: "success", title: t("offer.withdrawn") });
              router.refresh();
            })
          }
        >
          {t("offer.withdraw")}
        </Button>
      ) : null}
    </div>
  );
}

// ---- Zapytanie o usługę -------------------------------------------------------

export function InquiryForm({
  listing,
  sides,
  onClose,
}: {
  listing: Pick<MarketListing, "id" | "title">;
  sides: ActingSide[];
  onClose: () => void;
}) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [side, setSide] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (message.trim().length < MARKET_LIMITS.messageMin) {
      setError(t("inquiry.tooShort", { count: MARKET_LIMITS.messageMin }));
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await sendInquiry(listing.id, side, message.trim());
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      toast({ tone: "success", title: t("inquiry.sent"), description: t("inquiry.sentHint") });
      onClose();
      router.refresh();
    });
  };

  return (
    <Modal
      title={t("inquiry.title")}
      description={listing.title}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit} loading={pending}>
            {t("inquiry.submit")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <SideSelect sides={sides} value={side} onChange={setSide} label={t("inquiry.as")} />
        <Field
          label={t("inquiry.message")}
          hint={t("inquiry.messageHint")}
          counter={{ value: message.length, max: MARKET_LIMITS.messageMax }}
          error={error}
        >
          {({ id, invalid }) => (
            <Textarea id={id} aria-invalid={invalid} rows={6} maxLength={MARKET_LIMITS.messageMax} value={message} onChange={(e) => setMessage(e.target.value)} autoFocus />
          )}
        </Field>
      </div>
    </Modal>
  );
}

/** Zapytanie u autora usługi: odpowiedz ofertą albo „Nie podejmę się”. */
export function InquiryRow({
  inquiry,
  listing,
  canAct,
  settings,
  payoutReady,
}: {
  inquiry: MarketInquiry;
  listing: Pick<MarketListing, "id" | "title" | "kind" | "startupId" | "isUnpaid">;
  canAct: boolean;
  settings: MarketSettings;
  payoutReady: boolean;
}) {
  const t = useT("market");
  const { formatDay } = useDateFormat();
  const router = useRouter();
  const { toast } = useToast();
  const [offerOpen, setOfferOpen] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const decline = () => {
    if (reason.trim().length < 5) {
      setError(t("inquiry.reasonRequired"));
      return;
    }
    startTransition(async () => {
      const result = await declineInquiry(inquiry.id, reason.trim());
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      toast({ tone: "success", title: t("inquiry.declined") });
      setDeclineOpen(false);
      router.refresh();
    });
  };

  return (
    <li className="rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PartyChip party={inquiry.buyer} />
        <span className="tabular text-[12px] text-[var(--text-subtle)]">{formatDay(inquiry.createdAt)}</span>
      </div>
      <p className="mt-3 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-muted)]">{inquiry.message}</p>
      {inquiry.status !== "pending" ? (
        <p className="mt-3 text-[12px] text-[var(--text-subtle)]">{t(`inquiryStatus.${inquiry.status}`)}</p>
      ) : canAct ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setOfferOpen(true)}>
            {t("inquiry.replyWithOffer")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setDeclineOpen(true)}>
            {t("inquiry.decline")}
          </Button>
        </div>
      ) : null}
      {offerOpen ? (
        <OfferForm
          listing={listing}
          inquiryId={inquiry.id}
          sides={[{ id: listing.startupId, label: "", payoutReady }]}
          settings={settings}
          onClose={() => setOfferOpen(false)}
        />
      ) : null}
      {declineOpen ? (
        <Modal
          title={t("inquiry.declineTitle")}
          onClose={() => setDeclineOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeclineOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button variant="danger" onClick={decline} loading={pending}>
                {t("inquiry.decline")}
              </Button>
            </>
          }
        >
          <Field label={t("inquiry.reasonLabel")} hint={t("inquiry.reasonHint")} error={error}>
            {({ id, invalid }) => (
              <Textarea id={id} aria-invalid={invalid} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
            )}
          </Field>
        </Modal>
      ) : null}
    </li>
  );
}

/** Własne zapytanie u zamawiającego: status, oferta w odpowiedzi, wycofanie. */
export function MyInquiry({ inquiry }: { inquiry: MarketInquiry }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  return (
    <div className="rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4">
      <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">{t("inquiry.yours")}</p>
      <p className="mt-2 line-clamp-3 text-[13px] text-[var(--text-muted)]">{inquiry.message}</p>
      <p className="mt-2 text-[13px] text-white">{t(`inquiryStatus.${inquiry.status}`)}</p>
      {inquiry.declineReason ? (
        <p className="mt-1 text-[13px] text-[var(--text-subtle)]">„{inquiry.declineReason}”</p>
      ) : null}
      {inquiry.status === "pending" ? (
        <Button
          size="sm"
          variant="ghost"
          className="mt-3"
          loading={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await withdrawInquiry(inquiry.id);
              if (result.error !== null) {
                toast({ tone: "error", title: result.error });
                return;
              }
              toast({ tone: "success", title: t("inquiry.withdrawn") });
              router.refresh();
            })
          }
        >
          {t("inquiry.withdraw")}
        </Button>
      ) : null}
    </div>
  );
}

// ---- Zarządzanie ogłoszeniem ----------------------------------------------------

export function ListingManage({ listing }: { listing: MarketListing }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const run = (action: "pause" | "resume" | "close" | "renew", done: string) =>
    startTransition(async () => {
      const result = await listingAction(listing.id, action);
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        return;
      }
      toast({ tone: "success", title: done });
      router.refresh();
    });

  const remove = () =>
    startTransition(async () => {
      const result = await deleteListing(listing.id);
      if (result.error !== null) {
        toast({ tone: "error", title: result.error });
        setConfirmDelete(false);
        return;
      }
      toast({ tone: "success", title: t("manage.deleted") });
      router.push("/app/market/mine");
    });

  if (listing.status === "hidden") return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" href={`/app/market/edit/${listing.id}`}>
        <Pencil />
        {t("detail.edit")}
      </Button>
      <Menu label={t("manage.more")} disabled={pending}>
        {(close) => (
          <>
            {listing.kind === "service" && listing.status === "open" ? (
              <MenuItem onClick={() => { close(); run("pause", t("manage.paused")); }}>{t("manage.pause")}</MenuItem>
            ) : null}
            {listing.kind === "service" && listing.status === "paused" ? (
              <MenuItem onClick={() => { close(); run("resume", t("manage.resumed")); }}>{t("manage.resume")}</MenuItem>
            ) : null}
            {listing.kind === "job" ? (
              <MenuItem onClick={() => { close(); run("renew", t("manage.renewed")); }}>{t("manage.renew")}</MenuItem>
            ) : null}
            {listing.status !== "closed" ? (
              <MenuItem onClick={() => { close(); run("close", t("manage.closed")); }}>{t("manage.close")}</MenuItem>
            ) : null}
            <MenuSeparator />
            <MenuItem tone="danger" onClick={() => { close(); setConfirmDelete(true); }}>
              {t("manage.delete")}
            </MenuItem>
          </>
        )}
      </Menu>
      {confirmDelete ? (
        <Modal
          title={t("manage.deleteTitle")}
          description={t("manage.deleteBody")}
          onClose={() => setConfirmDelete(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                {t("common.cancel")}
              </Button>
              <Button variant="danger" onClick={remove} loading={pending}>
                {t("manage.delete")}
              </Button>
            </>
          }
        >
          <p className="text-[13px] text-[var(--text-muted)]">{listing.title}</p>
        </Modal>
      ) : null}
    </div>
  );
}

/** „Zgłoś” — ogłoszenie (każdy) albo ofertę (strona, do której trafiła). */
export function ReportButton(target: { listingId: string } | { offerId: string }) {
  const t = useT("market");
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    if (reason.trim().length < 10) {
      setError(t("report.tooShort"));
      return;
    }
    startTransition(async () => {
      const result =
        "offerId" in target
          ? await reportOffer(target.offerId, reason.trim())
          : await reportListing(target.listingId, reason.trim());
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      toast({ tone: "success", title: t("report.sent"), description: t("report.sentHint") });
      setOpen(false);
      setReason("");
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-md text-[12px] text-[var(--text-subtle)] hover:text-white focus-visible:outline-2 focus-visible:outline-[var(--vairo)]"
      >
        <Flag className="size-3.5" aria-hidden="true" />
        {"offerId" in target ? t("report.ctaOffer") : t("report.cta")}
      </button>
      {open ? (
        <Modal
          title={"offerId" in target ? t("report.titleOffer") : t("report.title")}
          description={t("report.description")}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button onClick={submit} loading={pending}>
                {t("report.submit")}
              </Button>
            </>
          }
        >
          <Field label={t("report.reason")} error={error}>
            {({ id, invalid }) => (
              <Textarea id={id} aria-invalid={invalid} rows={4} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
            )}
          </Field>
        </Modal>
      ) : null}
    </>
  );
}

/** Zamówienie czekające na płatność: dokończ albo zrezygnuj. */
export function UnpaidOrderActions({ orderId, mode }: { orderId: string; mode: MarketSettings["mode"] }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            const paid = await payOrder(orderId);
            if (paid.error !== null) {
              toast({ tone: "error", title: paid.error });
              return;
            }
            if (paid.url) {
              window.location.assign(paid.url);
              return;
            }
            toast({ tone: "success", title: t("pay.paidMock") });
            router.refresh();
          })
        }
      >
        {mode === "mock" ? t("pay.payNowMock") : t("pay.payNow")}
      </Button>
      <Button
        variant="ghost"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await cancelUnpaid(orderId);
            if (result.error !== null) {
              toast({ tone: "error", title: result.error });
              return;
            }
            toast({ tone: "success", title: t("pay.abandoned") });
            router.push("/app/market/mine");
          })
        }
      >
        {t("pay.abandon")}
      </Button>
    </div>
  );
}

export function PayoutLink() {
  const t = useT("market");
  return (
    <Link href="/app/market/payouts" className="text-[13px] font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
      {t("payout.manage")}
    </Link>
  );
}

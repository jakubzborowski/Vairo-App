"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, PackageCheck, RotateCcw, Star } from "lucide-react";
import { deliverWork, leaveReview, respondToDelivery } from "@/app/app/market/actions";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { MARKET_LIMITS, type ListingStatus } from "@/types/market";

type Viewer = "manager" | "contractor";

/**
 * Realizacja zlecenia po przyjęciu oferty (064): w toku → oddane →
 * zaakceptowane, potem opinie obu stron. Jedna akcja główna na raz —
 * ta, która w tym momencie należy do oglądającego. Druga strona widzi,
 * na co czeka. Uprawnienia pilnują funkcje w bazie.
 */
export function WorkPanel({
  listingId,
  viewer,
  status,
  deliveryNote,
  revisionNote,
  myReview,
  revisionsAllowed = 2,
  revisionsUsed = 0,
  autoAcceptOn = null,
}: {
  listingId: string;
  viewer: Viewer;
  status: Extract<ListingStatus, "in_progress" | "delivered" | "completed">;
  deliveryNote: string | null;
  revisionNote: string | null;
  myReview: { rating: number; body: string } | null;
  revisionsAllowed?: number;
  revisionsUsed?: number;
  /** Data automatycznej akceptacji (oddane + 7 dni), już sformatowana. */
  autoAcceptOn?: string | null;
}) {
  const t = useT("market");
  const steps = ["in_progress", "delivered", "completed"] as const;
  const current = steps.indexOf(status);

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-white/[0.08] bg-[var(--surface)] p-5">
      <div>
        <h2 className="font-heading text-[17px] font-semibold text-white">{t("work.title")}</h2>
        <ol className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]" aria-label={t("work.progress")}>
          {steps.map((step, index) => (
            <li
              key={step}
              aria-current={index === current ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 ring-1 ring-inset",
                index < current
                  ? "text-[var(--success)] ring-[var(--success)]/30"
                  : index === current
                    ? "bg-[var(--surface-2)] font-semibold text-white ring-white/20"
                    : "text-[var(--text-subtle)] ring-white/8"
              )}
            >
              {index < current ? <Check className="size-3.5" aria-hidden="true" /> : null}
              {t("work.stepLabel", { n: index + 1, total: steps.length, label: t(`work.step.${step}`) })}
            </li>
          ))}
        </ol>
      </div>

      {status !== "completed" ? (
        <p className="text-[12.5px] text-[var(--text-subtle)]">
          {t("work.revisions", { used: revisionsUsed, allowed: revisionsAllowed })}
          {status === "delivered" && autoAcceptOn ? ` · ${t("work.autoAccept", { date: autoAcceptOn })}` : ""}
        </p>
      ) : null}

      {status === "in_progress" && revisionNote ? (
        <Quote label={t("work.revisionAsked")} text={revisionNote} />
      ) : null}
      {status !== "in_progress" && deliveryNote ? (
        <Quote label={t("work.deliveredWith")} text={deliveryNote} />
      ) : null}

      {status === "in_progress" ? (
        viewer === "contractor" ? (
          <DeliverForm listingId={listingId} />
        ) : (
          <p className="text-[13.5px] text-[var(--text-muted)]">{t("work.waitingDelivery")}</p>
        )
      ) : status === "delivered" ? (
        viewer === "manager" ? (
          <DeliveryDecision listingId={listingId} canRevise={revisionsUsed < revisionsAllowed} />
        ) : (
          <p className="text-[13.5px] text-[var(--text-muted)]">{t("work.waitingAcceptance")}</p>
        )
      ) : myReview ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-[13.5px] font-semibold text-white">
            {t("review.mine")} <Stars value={myReview.rating} />
          </p>
          {myReview.body ? (
            <p className="whitespace-pre-line text-[13.5px] text-[var(--text-muted)]">{myReview.body}</p>
          ) : null}
          <p className="text-[12.5px] text-[var(--text-subtle)]">{t("review.blindNote")}</p>
        </div>
      ) : (
        <ReviewForm listingId={listingId} viewer={viewer} />
      )}
    </section>
  );
}

function Quote({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-xl bg-[var(--surface-2)] px-4 py-3">
      <p className="text-[12.5px] text-[var(--text-subtle)]">{label}</p>
      <p className="mt-1 whitespace-pre-line text-[14px] leading-relaxed text-white">{text}</p>
    </div>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 align-middle" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={cn("size-3.5", n <= value ? "fill-[var(--warning)] text-[var(--warning)]" : "text-[var(--text-subtle)]")}
        />
      ))}
    </span>
  );
}

function useAction() {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: () => Promise<{ error: string | null }>, done: string) => {
    setError(null);
    start(async () => {
      const result = await action();
      if (result.error) {
        setError(result.error);
        return;
      }
      toast({ title: done });
      router.refresh();
    });
  };
  return { pending, error, setError, run };
}

function DeliverForm({ listingId }: { listingId: string }) {
  const t = useT("market");
  const [note, setNote] = useState("");
  const { pending, error, setError, run } = useAction();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!note.trim()) {
          setError(t("errors.noteLength"));
          return;
        }
        run(() => deliverWork({ listingId, note }), t("work.delivered"));
      }}
    >
      <Field
        label={t("work.deliverLabel")}
        hint={t("work.deliverHint")}
        error={error}
        counter={{ value: note.length, max: MARKET_LIMITS.noteMax }}
      >
        {({ id, invalid }) => (
          <Textarea
            id={id}
            aria-invalid={invalid}
            rows={4}
            maxLength={MARKET_LIMITS.noteMax}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        )}
      </Field>
      <div>
        <Button type="submit" loading={pending}>
          <PackageCheck aria-hidden="true" />
          {t("work.deliver")}
        </Button>
      </div>
    </form>
  );
}

function DeliveryDecision({ listingId, canRevise }: { listingId: string; canRevise: boolean }) {
  const t = useT("market");
  const [revising, setRevising] = useState(false);
  const [note, setNote] = useState("");
  const { pending, error, setError, run } = useAction();

  if (revising) {
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!note.trim()) {
            setError(t("errors.noteLength"));
            return;
          }
          run(() => respondToDelivery({ listingId, action: "revise", note }), t("work.revisionSent"));
        }}
      >
        <Field
          label={t("work.reviseLabel")}
          hint={t("work.reviseHint")}
          error={error}
          counter={{ value: note.length, max: MARKET_LIMITS.noteMax }}
        >
          {({ id, invalid }) => (
            <Textarea
              id={id}
              aria-invalid={invalid}
              rows={3}
              maxLength={MARKET_LIMITS.noteMax}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          )}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={pending}>
            {t("work.sendRevision")}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setRevising(false)} disabled={pending}>
            {t("work.cancel")}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13.5px] text-[var(--text-muted)]">{t("work.decideBody")}</p>
      {error ? (
        <p role="alert" className="text-[13px] text-[var(--danger-text)]">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          loading={pending}
          onClick={() => run(() => respondToDelivery({ listingId, action: "accept" }), t("work.acceptedToast"))}
        >
          <Check aria-hidden="true" />
          {t("work.accept")}
        </Button>
        <Button
          variant="secondary"
          onClick={() => setRevising(true)}
          disabled={pending || !canRevise}
          title={canRevise ? undefined : t("errors.revisionsExhausted")}
        >
          <RotateCcw aria-hidden="true" />
          {t("work.revise")}
        </Button>
      </div>
      {!canRevise ? (
        <p className="text-[12.5px] text-[var(--text-subtle)]">{t("work.revisionsDone")}</p>
      ) : null}
    </div>
  );
}

function ReviewForm({ listingId, viewer }: { listingId: string; viewer: Viewer }) {
  const t = useT("market");
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const { pending, error, setError, run } = useAction();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (rating < 1) {
          setError(t("errors.ratingInvalid"));
          return;
        }
        run(() => leaveReview({ listingId, rating, body }), t("review.sent"));
      }}
    >
      <fieldset>
        <legend className="text-[14px] font-semibold text-white">
          {viewer === "manager" ? t("review.askTeam") : t("review.askContractor")}
        </legend>
        <div className="mt-2 flex gap-1" role="radiogroup" aria-label={t("review.rating")}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={t("review.starLabel", { count: n })}
              onClick={() => setRating(n)}
              className="flex size-11 items-center justify-center rounded-lg hover:bg-white/5"
            >
              <Star
                aria-hidden="true"
                className={cn("size-6", n <= rating ? "fill-[var(--warning)] text-[var(--warning)]" : "text-[var(--text-subtle)]")}
              />
            </button>
          ))}
        </div>
      </fieldset>
      <Field
        label={t("review.body")}
        hint={t("review.bodyHint")}
        error={error}
        counter={{ value: body.length, max: MARKET_LIMITS.reviewMax }}
      >
        {({ id, invalid }) => (
          <Textarea
            id={id}
            aria-invalid={invalid}
            rows={3}
            maxLength={MARKET_LIMITS.reviewMax}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        )}
      </Field>
      <div>
        <Button type="submit" loading={pending}>
          {t("review.submit")}
        </Button>
      </div>
    </form>
  );
}

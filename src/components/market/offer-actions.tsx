"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { closeListing, respondToOffer } from "@/app/app/market/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";

/**
 * Przyjęcie lub odrzucenie oferty — dla Foundera i Admina.
 *
 * Przyjęcie jest nieodwracalne i odrzuca pozostałe oferty, więc wymaga
 * drugiego kliknięcia z jasnym zdaniem, co się stanie. Odrzucenie jednej
 * oferty jest drobne — jedno kliknięcie i potwierdzenie toastem.
 */
export function OfferDecision({ offerId, listingId }: { offerId: string; listingId: string }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = (action: "accept" | "decline") => {
    setError(null);
    start(async () => {
      const result = await respondToOffer({ offerId, listingId, action });
      if (result.error) {
        setError(result.error);
        return;
      }
      if (action === "accept") {
        toast({ title: t("offerActions.accepted") });
        router.push(
          result.conversationId
            ? `/app/social/messages/${result.conversationId}`
            : "/app/social/messages"
        );
        return;
      }
      toast({ title: t("offerActions.declined") });
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-2">
      {confirming ? (
        <div className="flex flex-col gap-2.5 rounded-xl bg-[var(--surface-2)] p-3.5 ring-1 ring-inset ring-white/8">
          <p className="text-[13.5px] leading-relaxed text-[var(--text-muted)]">
            {t("offerActions.acceptConfirm")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" loading={pending} onClick={() => run("accept")}>
              <Check aria-hidden="true" />
              {t("offerActions.acceptYes")}
            </Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => setConfirming(false)}>
              {t("detail.cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => setConfirming(true)}>
            <Check aria-hidden="true" />
            {t("offerActions.accept")}
          </Button>
          <Button size="sm" variant="ghost" loading={pending} onClick={() => run("decline")}>
            <X aria-hidden="true" />
            {t("offerActions.decline")}
          </Button>
        </div>
      )}
      {error ? (
        <p role="alert" className="text-[13px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Wycofanie własnej oferty, dopóki czeka na decyzję. */
export function WithdrawOffer({ offerId, listingId }: { offerId: string; listingId: string }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <div>
        <Button
          size="sm"
          variant="ghost"
          loading={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const result = await respondToOffer({ offerId, listingId, action: "withdraw" });
              if (result.error) {
                setError(result.error);
                return;
              }
              toast({ title: t("myOffer.withdrawn") });
              router.refresh();
            })
          }
        >
          {t("myOffer.withdraw")}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-[13px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Zamknięcie zlecenia bez wyboru oferty — z potwierdzeniem. */
export function CloseListing({ listingId }: { listingId: string }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirming) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
        {t("detail.close")}
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-xl bg-[var(--surface-2)] p-3.5 ring-1 ring-inset ring-white/8">
      <p className="text-[13.5px] leading-relaxed text-[var(--text-muted)]">
        {t("detail.closeConfirm")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="danger"
          loading={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const result = await closeListing(listingId);
              if (result.error) {
                setError(result.error);
                return;
              }
              toast({ title: t("detail.closed") });
              router.refresh();
            })
          }
        >
          {t("detail.closeYes")}
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => setConfirming(false)}>
          {t("detail.cancel")}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-[13px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

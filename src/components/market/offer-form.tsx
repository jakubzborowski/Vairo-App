"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { submitOffer } from "@/app/app/market/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";
import { MARKET_LIMITS } from "@/types/market";

/**
 * Oferta specjalisty. Walidacja dopiero po kliknięciu „Wyślij” — żadnego
 * czerwonego komunikatu po pierwszej literze.
 */
export function OfferForm({ listingId }: { listingId: string }) {
  const t = useT("market");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [price, setPrice] = useState("");
  const [eta, setEta] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const send = () => {
    if (!message.trim()) {
      setFieldError(t("offerForm.emptyMessage"));
      return;
    }
    if (message.trim().length < MARKET_LIMITS.offerMin) {
      setFieldError(t("errors.offerTooShort"));
      return;
    }
    setFieldError(null);
    setError(null);
    start(async () => {
      const result = await submitOffer({ listingId, message, price, etaDays: eta });
      if (result.error) {
        setError(result.error);
        return;
      }
      toast({ title: t("offerForm.sent"), description: t("offerForm.sentBody") });
      router.refresh();
    });
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <Field
        label={t("offerForm.message")}
        hint={t("offerForm.messageHint")}
        error={fieldError}
        counter={{ value: message.length, max: MARKET_LIMITS.offerMax }}
      >
        {({ id, invalid }) => (
          <Textarea
            id={id}
            aria-invalid={invalid}
            rows={5}
            maxLength={MARKET_LIMITS.offerMax}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={t("offerForm.messagePlaceholder")}
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("offerForm.price")} hint={t("offerForm.priceHint")}>
          {({ id }) => (
            <Input
              id={id}
              type="number"
              inputMode="numeric"
              min={1}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            />
          )}
        </Field>
        <Field label={t("offerForm.eta")}>
          {({ id }) => (
            <Input
              id={id}
              type="number"
              inputMode="numeric"
              min={1}
              max={MARKET_LIMITS.daysMax}
              value={eta}
              onChange={(event) => setEta(event.target.value)}
            />
          )}
        </Field>
      </div>

      {error ? (
        <p role="alert" className="text-[13px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <div>
        <Button type="submit" loading={pending}>
          <Send aria-hidden="true" />
          {t("offerForm.send")}
        </Button>
      </div>
    </form>
  );
}

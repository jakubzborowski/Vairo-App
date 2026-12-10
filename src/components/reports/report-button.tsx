"use client";

import { useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { reportContent } from "@/app/app/reports/actions";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { REPORT_REASONS, type ReportReason, type ReportTarget } from "@/types/reports";

/**
 * „Zgłoś” — mały, cichy przycisk. Okno: powód (jeden klik) i opcjonalnie
 * kilka słów. Walidacja dopiero po kliknięciu „Wyślij”.
 */
export function ReportButton({ targetType, targetId }: { targetType: ReportTarget; targetId: string }) {
  const t = useT("reports");
  const tc = useT("common");
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const close = () => {
    setOpen(false);
    setReason(null);
    setDetails("");
    setError(null);
  };

  const send = () => {
    if (!reason) {
      setError(t("errors.reason"));
      return;
    }
    setError(null);
    start(async () => {
      const result = await reportContent({ targetType, targetId, reason, details });
      if (result.error) {
        setError(result.error);
        return;
      }
      toast({ title: t("sent") });
      close();
    });
  };

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Flag aria-hidden="true" />
        {t("button")}
      </Button>
      {open ? (
        <Modal
          title={t(`title.${targetType}`)}
          description={t("description")}
          onClose={close}
          footer={
            <>
              <Button variant="ghost" onClick={close} disabled={pending}>
                {tc("actions.cancel")}
              </Button>
              <Button onClick={send} loading={pending}>
                {t("send")}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <div role="radiogroup" aria-label={t("reasonLabel")} className="flex flex-col gap-2">
              {REPORT_REASONS.map((key) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={reason === key}
                  onClick={() => setReason(key)}
                  className={cn(
                    "min-h-11 rounded-xl px-4 text-left text-[14px] ring-1 ring-inset",
                    reason === key
                      ? "bg-[var(--surface-2)] text-white ring-white/30"
                      : "text-[var(--text-muted)] ring-white/10 hover:text-white"
                  )}
                >
                  {t(`reason.${key}`)}
                </button>
              ))}
            </div>
            <Field label={t("details")} hint={t("detailsHint")} error={error} counter={{ value: details.length, max: 1000 }}>
              {({ id, invalid }) => (
                <Textarea
                  id={id}
                  aria-invalid={invalid}
                  rows={3}
                  maxLength={1000}
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                />
              )}
            </Field>
          </div>
        </Modal>
      ) : null}
    </>
  );
}

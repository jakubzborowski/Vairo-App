"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";
import { SIM_LIMITS } from "@/types/simulation";

/**
 * Opis pomysłu i uruchomienie symulacji. Walidacja dopiero po kliknięciu.
 * Czekanie trwa kilkadziesiąt sekund, więc przycisk mówi wprost, co się dzieje.
 */
export function SimulationForm({
  startupId,
  defaultPitch,
  buyers,
}: {
  startupId: string;
  defaultPitch: string;
  buyers: number;
}) {
  const t = useT("simulation");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [pitch, setPitch] = useState(defaultPitch);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = () => {
    if (pitch.trim().length < SIM_LIMITS.pitchMin) {
      setFieldError(t("errors.pitchLength"));
      return;
    }
    setFieldError(null);
    setError(null);
    start(async () => {
      try {
        const response = await fetch("/api/ai/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ startupId, pitch }),
        });
        const data = (await response.json()) as { id?: string; error?: string };
        if (!response.ok || !data.id) {
          setError(data.error ?? t("errors.generic"));
          return;
        }
        toast({ title: t("form.done") });
        router.push(`/app/personas/simulate?id=${data.id}`);
        router.refresh();
      } catch {
        setError(t("errors.generic"));
      }
    });
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        run();
      }}
    >
      <Field
        label={t("form.pitch")}
        hint={t("form.pitchHint")}
        error={fieldError}
        counter={{ value: pitch.length, max: SIM_LIMITS.pitchMax }}
      >
        {({ id, invalid }) => (
          <Textarea
            id={id}
            aria-invalid={invalid}
            rows={5}
            maxLength={SIM_LIMITS.pitchMax}
            value={pitch}
            placeholder={t("form.pitchPlaceholder")}
            onChange={(event) => setPitch(event.target.value)}
          />
        )}
      </Field>
      {error ? (
        <p role="alert" className="text-[13px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={pending}>
          <Sparkles aria-hidden="true" />
          {pending ? t("form.running", { count: buyers }) : t("form.run", { count: buyers })}
        </Button>
        <span className="text-[12.5px] text-[var(--text-subtle)]">{t("form.limit", { count: SIM_LIMITS.perDay })}</span>
      </div>
    </form>
  );
}

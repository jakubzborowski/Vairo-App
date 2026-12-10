"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deletePersona } from "@/app/app/personas/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";

/** Usunięcie persony — z potwierdzeniem, bo nie da się go cofnąć. */
export function DeletePersona({ personaId, name }: { personaId: string; name: string }) {
  const t = useT("personas");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirming) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" />
        {t("card.delete")}
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[13px] text-[var(--text-muted)]">{t("card.deleteConfirm", { name })}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="danger"
          loading={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const result = await deletePersona(personaId);
              if (result.error) {
                setError(result.error);
                return;
              }
              toast({ title: t("card.deleted", { name }) });
              router.refresh();
            })
          }
        >
          {t("card.deleteYes")}
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => setConfirming(false)}>
          {t("card.cancel")}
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

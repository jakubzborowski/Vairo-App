"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setPersonaCheck } from "@/app/app/personas/actions";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";
import { nextCheckStatus, type Persona, type PersonaCheckKey } from "@/types/persona";
import { DeletePersona } from "./delete-persona";
import { PersonaCard } from "./persona-card";

/**
 * Karta na liście „Klienci”: statusy z rozmów i usuwanie.
 *
 * Status zmienia się od razu na ekranie (optymistycznie); przy błędzie wraca
 * do poprzedniego i błąd stoi pod kartą — toast niesie tylko potwierdzenia.
 */
export function PersonaListCard({ persona, canEdit }: { persona: Persona; canEdit: boolean }) {
  const t = useT("personas");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [checks, setChecks] = useState(persona.checks);
  const [error, setError] = useState<string | null>(null);

  const toggle = (key: PersonaCheckKey) => {
    const previous = checks;
    const next = nextCheckStatus(checks[key]);
    const updated = { ...checks };
    if (next) updated[key] = next;
    else delete updated[key];
    setChecks(updated);
    setError(null);
    start(async () => {
      const result = await setPersonaCheck(persona.id, key, next);
      if (result.error) {
        setChecks(previous);
        setError(result.error);
        return;
      }
      toast({ title: t("check.saved"), description: next ? t(`check.${next}`) : t("check.none") });
      router.refresh();
    });
  };

  return (
    <div className="flex h-full flex-col gap-2">
      <PersonaCard
        persona={persona}
        checks={checks}
        onCheck={canEdit ? toggle : undefined}
        checkPending={pending}
        footer={canEdit ? <DeletePersona personaId={persona.id} name={persona.name} /> : null}
      />
      {error ? (
        <p role="alert" className="text-[13px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

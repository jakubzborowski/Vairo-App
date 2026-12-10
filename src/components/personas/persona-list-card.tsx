"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, Pencil } from "lucide-react";
import { setPersonaCheck } from "@/app/app/personas/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";
import { nextCheckStatus, type Persona, type PersonaCheckKey } from "@/types/persona";
import { DeletePersona } from "./delete-persona";
import { PersonaCard } from "./persona-card";

/**
 * Karta na liście „Klienci”: statusy z rozmów, edycja, PNG i usuwanie.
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
  const [exporting, setExporting] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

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

  /**
   * Karta jako obrazek do pitch decku. Biblioteka ładowana dopiero po
   * kliknięciu — nikt nie płaci za nią przy zwykłym wejściu na listę.
   * Przyciski pod kartą (data-export-ignore) nie trafiają na obrazek.
   */
  const downloadPng = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    setError(null);
    try {
      const { toPng } = await import("html-to-image");
      const surface = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
      const url = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: surface || undefined,
        filter: (node) => !(node instanceof HTMLElement && node.dataset.exportIgnore === "true"),
      });
      const link = document.createElement("a");
      link.download = `persona-${persona.name.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-") || "karta"}.png`;
      link.href = url;
      link.click();
      toast({ title: t("card.downloaded", { name: persona.name }) });
    } catch (err) {
      console.error("[persona png]", err);
      setError(t("card.downloadError"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-2">
      <div ref={cardRef} className="h-full">
        <PersonaCard
          persona={persona}
          checks={checks}
          onCheck={canEdit ? toggle : undefined}
          checkPending={pending}
          footer={
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-1.5">
                {canEdit ? (
                  <Button size="sm" variant="ghost" href={`/app/personas/${persona.id}/edit`}>
                    <Pencil aria-hidden="true" />
                    {t("card.edit")}
                  </Button>
                ) : null}
                <Button size="sm" variant="ghost" loading={exporting} onClick={downloadPng}>
                  <Download aria-hidden="true" />
                  {t("card.download")}
                </Button>
              </div>
              {canEdit ? <DeletePersona personaId={persona.id} name={persona.name} /> : null}
            </div>
          }
        />
      </div>
      {error ? (
        <p role="alert" className="text-[13px] text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

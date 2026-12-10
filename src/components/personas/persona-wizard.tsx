"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { createPersona, updatePersona } from "@/app/app/personas/actions";
import { Field, Input, Textarea } from "@/components/ui/input";
import { StepWizard, type WizardStep } from "@/components/ui/step-wizard";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/i18n/client";
import { avatarSeeds, personaAvatarUri } from "@/lib/persona-avatar";
import { cn } from "@/lib/utils";
import {
  PERSONA_COLORS,
  PERSONA_COLOR_VAR,
  PERSONA_LIMITS,
  type PersonaAvatarStyle,
  type PersonaColor,
  type PersonaDraft,
} from "@/types/persona";
import { PersonaCard } from "./persona-card";

/**
 * Nowa persona — kreator z podglądem karty, który rośnie z każdym krokiem.
 *
 * Jedno pytanie na ekran (CLAUDE.md). Wymagane jest tylko imię; resztę
 * można dopisać później, więc kolejne kroki mają aktywne „Dalej”.
 * Wszystko piszą ludzie — AI niczego tu nie podpowiada wprost do pól.
 */
export function PersonaWizard({
  startupId,
  startupName,
  initial,
  personaId,
  fromIdea = false,
  returnTo = null,
}: {
  startupId: string;
  startupName: string;
  /**
   * Punkt wyjścia: przy edycji cała persona, przy wejściu z Idei tekst
   * zespołu z „Przykładowy użytkownik” — nigdy tekst od AI.
   */
  initial?: Partial<PersonaDraft>;
  /** Edycja istniejącej persony zamiast tworzenia nowej. */
  personaId?: string;
  fromIdea?: boolean;
  /**
   * Wejście z podpunktu etapu (pole „Stwórz kartę persony”): po zapisie
   * i przy wyjściu wracamy tam, a nie na listę person. Już sprawdzony
   * przez `safeStageReturn()` — tylko adres `/app/stage`.
   */
  returnTo?: string | null;
}) {
  const t = useT("personas");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState<PersonaDraft>({
    name: "",
    age: null,
    role: "",
    quote: "",
    goal: "",
    frustration: "",
    currentWay: "",
    objection: "",
    whereToFind: "",
    budget: "",
    avatarStyle: "notionists",
    avatarSeed: "",
    color: "orange",
    ...initial,
  });
  const [round, setRound] = useState(0);
  const [ageText, setAgeText] = useState(initial?.age ? String(initial.age) : "");

  const set = <K extends keyof PersonaDraft>(key: K, value: PersonaDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const seeds = useMemo(() => avatarSeeds(draft.name, round), [draft.name, round]);
  // Dopóki nikt nie wybrał awatara, podgląd pokazuje pierwszą propozycję.
  const preview: PersonaDraft = { ...draft, avatarSeed: draft.avatarSeed || seeds[0]! };

  const finish = () => {
    setError(null);
    start(async () => {
      const result = personaId
        ? await updatePersona(personaId, preview)
        : await createPersona(startupId, preview);
      if (result.error) {
        setError(result.error);
        return;
      }
      toast({
        title: personaId
          ? t("wizard.updated", { name: draft.name.trim() })
          : t("wizard.saved", { name: draft.name.trim() }),
      });
      router.push(returnTo ?? "/app/personas");
    });
  };

  const textField = (
    key: "goal" | "frustration" | "currentWay" | "objection" | "whereToFind" | "budget" | "quote" | "role",
    label: string,
    placeholder: string,
    max: number,
    rows = 0
  ) => (
    <Field label={label} counter={{ value: (draft[key] ?? "").length, max }}>
      {({ id }) =>
        rows > 0 ? (
          <Textarea
            id={id}
            rows={rows}
            maxLength={max}
            value={draft[key] ?? ""}
            placeholder={placeholder}
            onChange={(event) => set(key, event.target.value)}
          />
        ) : (
          <Input
            id={id}
            maxLength={max}
            value={draft[key] ?? ""}
            placeholder={placeholder}
            onChange={(event) => set(key, event.target.value)}
          />
        )
      }
    </Field>
  );

  const steps: WizardStep[] = [
    {
      key: "who",
      title: t("wizard.who.title"),
      description: t("wizard.who.description"),
      validate: () => {
        if (!draft.name.trim()) return t("wizard.who.nameError");
        if (ageText && !(Number(ageText) >= 1 && Number(ageText) <= 120)) return t("wizard.who.ageError");
        return null;
      },
      render: ({ error: stepError }) => (
        <div className="flex flex-col gap-4">
          <Field label={t("wizard.who.name")} error={stepError}>
            {({ id, invalid }) => (
              <Input
                id={id}
                aria-invalid={invalid}
                autoFocus
                maxLength={PERSONA_LIMITS.name}
                value={draft.name}
                placeholder={t("wizard.who.namePlaceholder")}
                onChange={(event) => set("name", event.target.value)}
                className="h-[52px] text-[16px]"
              />
            )}
          </Field>
          <Field label={t("wizard.who.age")}>
            {({ id }) => (
              <Input
                id={id}
                type="number"
                inputMode="numeric"
                min={1}
                max={120}
                value={ageText}
                onChange={(event) => {
                  setAgeText(event.target.value);
                  set("age", event.target.value ? Number(event.target.value) : null);
                }}
                className="max-w-[140px]"
              />
            )}
          </Field>
        </div>
      ),
    },
    {
      key: "role",
      title: t("wizard.role.title"),
      description: t("wizard.role.description"),
      optional: true,
      render: () => textField("role", t("wizard.role.label"), t("wizard.role.placeholder"), PERSONA_LIMITS.role),
    },
    {
      key: "look",
      title: t("wizard.look.title"),
      description: t("wizard.look.description"),
      render: () => (
        <div className="flex flex-col gap-6">
          <div role="radiogroup" aria-label={t("wizard.look.kind")} className="inline-flex self-start rounded-xl bg-[var(--surface)] p-1 ring-1 ring-inset ring-white/8">
            {(["notionists", "initials"] as PersonaAvatarStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                role="radio"
                aria-checked={draft.avatarStyle === style}
                onClick={() => set("avatarStyle", style)}
                className={cn(
                  "min-h-11 rounded-lg px-4 text-[13.5px] font-semibold transition-colors sm:min-h-9",
                  draft.avatarStyle === style
                    ? "bg-[var(--surface-3)] text-white"
                    : "text-[var(--text-subtle)] hover:text-white"
                )}
              >
                {t(`wizard.look.style.${style}`)}
              </button>
            ))}
          </div>

          {draft.avatarStyle === "notionists" ? (
            <div className="flex flex-col gap-3">
              <div role="radiogroup" aria-label={t("wizard.look.avatars")} className="grid grid-cols-4 gap-3">
                {seeds.map((seed, index) => {
                  const selected = preview.avatarSeed === seed;
                  return (
                    <button
                      key={seed}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={t("wizard.look.avatarN", { n: index + 1 })}
                      onClick={() => set("avatarSeed", seed)}
                      className={cn(
                        "aspect-square overflow-hidden rounded-full bg-[var(--surface-2)] ring-2 transition-shadow",
                        "focus-visible:outline-none focus-visible:ring-[var(--vairo)]",
                        selected ? "ring-[var(--vairo)]" : "ring-transparent hover:ring-white/20"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={personaAvatarUri(seed)} alt="" className="size-full" />
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  setRound((value) => value + 1);
                  set("avatarSeed", "");
                }}
                className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-[var(--surface-2)] px-4 text-[13px] font-semibold text-[var(--text-muted)] ring-1 ring-inset ring-white/8 hover:text-white sm:min-h-9"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                {t("wizard.look.shuffle")}
              </button>
            </div>
          ) : (
            <p className="text-[14px] leading-relaxed text-[var(--text-muted)]">{t("wizard.look.initialsNote")}</p>
          )}

          <div>
            <p className="mb-2.5 text-[13px] font-medium text-[var(--text-muted)]">{t("wizard.look.color")}</p>
            <div role="radiogroup" aria-label={t("wizard.look.color")} className="flex gap-3">
              {PERSONA_COLORS.map((color: PersonaColor) => (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  aria-checked={draft.color === color}
                  aria-label={t(`color.${color}`)}
                  onClick={() => set("color", color)}
                  className={cn(
                    "size-11 rounded-full ring-2 ring-offset-2 ring-offset-[var(--bg)] transition-shadow sm:size-10",
                    draft.color === color ? "ring-white" : "ring-transparent hover:ring-white/30"
                  )}
                  style={{ background: PERSONA_COLOR_VAR[color] }}
                />
              ))}
            </div>
          </div>
          <p className="text-[12.5px] leading-relaxed text-[var(--text-subtle)]">{t("wizard.look.credit")}</p>
        </div>
      ),
    },
    {
      key: "quote",
      title: t("wizard.quote.title"),
      description: t("wizard.quote.description"),
      optional: true,
      render: () => textField("quote", t("wizard.quote.label"), t("wizard.quote.placeholder"), PERSONA_LIMITS.quote, 3),
    },
    {
      key: "needs",
      title: t("wizard.needs.title"),
      optional: true,
      render: () => (
        <div className="flex flex-col gap-4">
          {textField("goal", t("wizard.needs.goal"), t("wizard.needs.goalPlaceholder"), PERSONA_LIMITS.text, 2)}
          {textField("frustration", t("wizard.needs.frustration"), t("wizard.needs.frustrationPlaceholder"), PERSONA_LIMITS.text, 2)}
        </div>
      ),
    },
    {
      key: "today",
      title: t("wizard.today.title"),
      optional: true,
      render: () => (
        <div className="flex flex-col gap-4">
          {textField("currentWay", t("wizard.today.currentWay"), t("wizard.today.currentWayPlaceholder"), PERSONA_LIMITS.text, 2)}
          {textField("objection", t("wizard.today.objection"), t("wizard.today.objectionPlaceholder"), PERSONA_LIMITS.text, 2)}
        </div>
      ),
    },
    {
      key: "reach",
      title: t("wizard.reach.title"),
      description: t("wizard.reach.description"),
      optional: true,
      render: () => (
        <div className="flex flex-col gap-4">
          {textField("whereToFind", t("wizard.reach.where"), t("wizard.reach.wherePlaceholder"), PERSONA_LIMITS.text, 2)}
          {textField("budget", t("wizard.reach.budget"), t("wizard.reach.budgetPlaceholder"), PERSONA_LIMITS.budget)}
        </div>
      ),
    },
  ];

  return (
    <div className="page-wide py-2 sm:py-6">
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <StepWizard
          steps={steps}
          finishLabel={personaId ? t("wizard.saveChanges") : t("wizard.finish")}
          finishing={pending}
          error={error}
          onFinish={finish}
          onExit={() => router.push(returnTo ?? "/app/personas")}
          exitLabel={returnTo ? t("wizard.exitToStage") : t("wizard.exit")}
          footerBack
          crumb={
            personaId
              ? t("wizard.crumbEdit", { startup: startupName })
              : fromIdea
                ? t("wizard.crumbFromIdea", { startup: startupName })
                : t("wizard.crumb", { startup: startupName })
          }
        />
        <aside aria-label={t("wizard.previewLabel")} className="hidden lg:sticky lg:top-6 lg:block">
          <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-subtle)]">
            {t("wizard.previewLabel")}
          </p>
          <PersonaCard persona={preview} preview />
        </aside>
      </div>
    </div>
  );
}

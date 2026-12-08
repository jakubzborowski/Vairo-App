"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Handshake, Users, Gift } from "lucide-react";
import { createListing } from "@/app/app/market/actions";
import { SkillPicker, type SkillOption } from "@/components/social/skill-picker";
import { ChoiceCard } from "@/components/ui/choice-card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { StepWizard, type WizardStep } from "@/components/ui/step-wizard";
import { useToast } from "@/components/ui/toast";
import { useLocale, useT } from "@/i18n/client";
import { LOCALE_TAGS } from "@/i18n/config";
import { MARKET_CATEGORIES, MARKET_LIMITS, type MarketCategory } from "@/types/market";
import { CATEGORY_ICON, formatBudget } from "./category-meta";

const EXAMPLES = ["wizard.title.example1", "wizard.title.example2", "wizard.title.example3"] as const;

/**
 * Nowe zlecenie — jedno pytanie na ekran (zasada z CLAUDE.md).
 *
 * Kroki opcjonalne (czas, umiejętności) mają aktywne „Dalej”. Walidacja
 * dopiero po kliknięciu. Na końcu podsumowanie z „Zmień” przy każdym wierszu.
 */
export function NewListingWizard({
  teams,
  skills: initialSkills,
}: {
  teams: { id: string; name: string }[];
  skills: SkillOption[];
}) {
  const t = useT("market");
  const locale = useLocale();
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const numbers = new Intl.NumberFormat(LOCALE_TAGS[locale]);

  const [startupId, setStartupId] = useState(teams[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<MarketCategory | null>(null);
  // Kwota, „do ustalenia” albo świadome „bez wynagrodzenia” (068).
  const [budgetMode, setBudgetMode] = useState<"fixed" | "negotiable" | "unpaid">("fixed");
  const negotiable = budgetMode !== "fixed";
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [days, setDays] = useState("");
  const [skillIds, setSkillIds] = useState<string[]>([]);
  const [skills, setSkills] = useState(initialSkills);
  const [error, setError] = useState<string | null>(null);

  const teamName = teams.find((team) => team.id === startupId)?.name ?? "";
  const budgetText = formatBudget(t, numbers, {
    budgetMin: negotiable || !budgetMin ? null : Number(budgetMin),
    budgetMax: negotiable || !budgetMax ? null : Number(budgetMax),
    budgetNegotiable: budgetMode === "negotiable",
    isUnpaid: budgetMode === "unpaid",
  });
  const skillText = skills
    .filter((skill) => skillIds.includes(skill.id))
    .map((skill) => skill.label)
    .join(", ");

  const finish = () => {
    if (!category) return;
    setError(null);
    start(async () => {
      const result = await createListing({
        startupId,
        title,
        description,
        category,
        budgetMin,
        budgetMax,
        budgetNegotiable: budgetMode === "negotiable",
        isUnpaid: budgetMode === "unpaid",
        dueInDays: days,
        skillIds,
      });
      if (result.error || !result.id) {
        setError(result.error ?? t("errors.generic"));
        return;
      }
      toast({ title: t("wizard.published"), description: title.trim() });
      router.push(`/app/market/${result.id}`);
    });
  };

  const steps: WizardStep[] = [];

  if (teams.length > 1) {
    steps.push({
      key: "team",
      title: t("wizard.team.title"),
      description: t("wizard.team.description"),
      render: () => (
        <div role="radiogroup" aria-label={t("wizard.team.title")} className="flex flex-col gap-2.5">
          {teams.map((team) => (
            <ChoiceCard
              key={team.id}
              icon={Users}
              label={team.name}
              selected={team.id === startupId}
              onSelect={() => setStartupId(team.id)}
            />
          ))}
        </div>
      ),
    });
  }

  steps.push(
    {
      key: "title",
      title: t("wizard.title.title"),
      validate: () =>
        title.trim().length < MARKET_LIMITS.titleMin ? t("wizard.title.error") : null,
      render: ({ error: stepError }) => (
        <div>
          <Field
            error={stepError}
            hint={t("wizard.title.hint")}
            counter={{ value: title.length, max: MARKET_LIMITS.titleMax }}
          >
            {({ id, invalid }) => (
              <Input
                id={id}
                aria-invalid={invalid}
                aria-label={t("wizard.title.title")}
                autoFocus
                value={title}
                maxLength={MARKET_LIMITS.titleMax}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t("wizard.title.placeholder")}
                className="h-[52px] text-[16px]"
              />
            )}
          </Field>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="w-full text-[12.5px] text-[var(--text-subtle)]">
              {t("wizard.title.examples")}
            </span>
            {EXAMPLES.map((key) => t(key)).map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setTitle(example)}
                className="inline-flex min-h-11 items-center rounded-full bg-[var(--surface-2)] px-3.5 text-[13px] text-[var(--text-muted)] ring-1 ring-inset ring-white/8 transition-colors hover:text-white hover:ring-white/20 sm:min-h-8"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      ),
    },
    {
      key: "description",
      title: t("wizard.description.title"),
      description: t("wizard.description.description"),
      validate: () =>
        description.trim().length < MARKET_LIMITS.descriptionMin
          ? t("wizard.description.error")
          : null,
      render: ({ error: stepError }) => (
        <Field
          error={stepError}
          hint={t("wizard.description.hint")}
          counter={{ value: description.length, max: MARKET_LIMITS.descriptionMax }}
        >
          {({ id, invalid }) => (
            <Textarea
              id={id}
              aria-invalid={invalid}
              aria-label={t("wizard.description.title")}
              autoFocus
              rows={7}
              maxLength={MARKET_LIMITS.descriptionMax}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t("wizard.description.placeholder")}
            />
          )}
        </Field>
      ),
    },
    {
      key: "category",
      title: t("wizard.category.title"),
      description: t("wizard.category.description"),
      canContinue: category !== null,
      render: () => (
        <div role="radiogroup" aria-label={t("wizard.category.title")} className="flex flex-col gap-2.5">
          {MARKET_CATEGORIES.map((item) => (
            <ChoiceCard
              key={item}
              icon={CATEGORY_ICON[item]}
              label={t(`category.${item}`)}
              description={t(`categoryHint.${item}`)}
              selected={item === category}
              onSelect={() => setCategory(item)}
            />
          ))}
        </div>
      ),
    },
    {
      key: "budget",
      title: t("wizard.budget.title"),
      validate: () => {
        if (negotiable) return null;
        const min = Number(budgetMin);
        if (!budgetMin || !Number.isFinite(min) || min <= 0) return t("wizard.budget.error");
        if (budgetMax && Number(budgetMax) < min) return t("wizard.budget.orderError");
        return null;
      },
      render: ({ error: stepError }) => (
        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label={t("wizard.budget.title")} className="flex flex-col gap-2.5">
            <ChoiceCard
              icon={Banknote}
              label={t("wizard.budget.fixed")}
              description={t("wizard.budget.fixedHint")}
              selected={budgetMode === "fixed"}
              onSelect={() => setBudgetMode("fixed")}
            />
            <ChoiceCard
              icon={Handshake}
              label={t("wizard.budget.negotiable")}
              description={t("wizard.budget.negotiableHint")}
              selected={budgetMode === "negotiable"}
              onSelect={() => setBudgetMode("negotiable")}
            />
            <ChoiceCard
              icon={Gift}
              label={t("wizard.budget.unpaid")}
              description={t("wizard.budget.unpaidHint")}
              selected={budgetMode === "unpaid"}
              onSelect={() => setBudgetMode("unpaid")}
            />
          </div>
          {!negotiable ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("wizard.budget.min")} error={stepError}>
                {({ id, invalid }) => (
                  <Input
                    id={id}
                    aria-invalid={invalid}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={budgetMin}
                    onChange={(event) => setBudgetMin(event.target.value)}
                  />
                )}
              </Field>
              <Field label={t("wizard.budget.max")}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={budgetMax}
                    onChange={(event) => setBudgetMax(event.target.value)}
                  />
                )}
              </Field>
            </div>
          ) : null}
          <p className="text-[12.5px] leading-relaxed text-[var(--text-subtle)]">
            {t("wizard.budget.paymentNote")}
          </p>
        </div>
      ),
    },
    {
      key: "time",
      title: t("wizard.time.title"),
      description: t("wizard.time.description"),
      optional: true,
      validate: () => {
        if (!days) return null;
        const n = Number(days);
        return Number.isInteger(n) && n >= 1 && n <= MARKET_LIMITS.daysMax
          ? null
          : t("wizard.time.error");
      },
      render: ({ error: stepError }) => (
        <Field label={t("wizard.time.label")} error={stepError}>
          {({ id, invalid }) => (
            <Input
              id={id}
              aria-invalid={invalid}
              type="number"
              inputMode="numeric"
              min={1}
              max={MARKET_LIMITS.daysMax}
              value={days}
              onChange={(event) => setDays(event.target.value)}
              className="max-w-[200px]"
            />
          )}
        </Field>
      ),
    },
    {
      key: "skills",
      title: t("wizard.skills.title"),
      description: t("wizard.skills.description"),
      optional: true,
      render: () => (
        <SkillPicker
          skills={skills}
          selectedIds={skillIds}
          onChange={(ids) => setSkillIds(ids.slice(0, MARKET_LIMITS.skillsMax))}
          onSkillCreated={(skill) => setSkills((current) => [...current, skill])}
        />
      ),
    },
    {
      key: "summary",
      title: t("wizard.summary.title"),
      description: t("wizard.summary.description"),
      render: ({ goTo }) => {
        const offset = teams.length > 1 ? 1 : 0;
        return (
          <dl className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07] bg-[var(--surface)] lift-1">
            {teams.length > 1 ? (
              <SummaryRow label={t("wizard.summary.team")} value={teamName} onChange={() => goTo(0)} />
            ) : null}
            <SummaryRow label={t("wizard.summary.what")} value={title.trim()} onChange={() => goTo(offset)} />
            <SummaryRow
              label={t("wizard.summary.category")}
              value={category ? t(`category.${category}`) : ""}
              onChange={() => goTo(offset + 2)}
            />
            <SummaryRow label={t("wizard.summary.budget")} value={budgetText} onChange={() => goTo(offset + 3)} />
            <SummaryRow
              label={t("wizard.summary.time")}
              value={days ? t("detail.days", { count: Number(days) }) : t("detail.timeOpen")}
              onChange={() => goTo(offset + 4)}
            />
            <SummaryRow label={t("wizard.summary.skills")} value={skillText} onChange={() => goTo(offset + 5)} />
          </dl>
        );
      },
    }
  );

  return (
    <div className="page py-2 sm:py-6">
      <StepWizard
        steps={steps}
        finishLabel={t("wizard.finish")}
        finishing={pending}
        error={error}
        onFinish={finish}
        onExit={() => router.push("/app/market")}
        exitLabel={t("wizard.exit")}
        footerBack
        crumb={t("wizard.crumb")}
      />
    </div>
  );
}

function SummaryRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: () => void;
}) {
  const t = useT("market");
  return (
    <div className="flex items-baseline gap-3 px-4 py-2.5">
      <dt className="w-28 shrink-0 text-[12.5px] text-[var(--text-subtle)]">{label}</dt>
      <dd className="min-w-0 flex-1 text-[13.5px] text-white">{value || "—"}</dd>
      <button
        type="button"
        onClick={onChange}
        className="inline-flex min-h-11 shrink-0 items-center text-[12.5px] font-medium text-[var(--text-muted)] underline decoration-white/25 underline-offset-4 hover:text-white sm:min-h-0"
      >
        {t("wizard.summary.change")}
      </button>
    </div>
  );
}

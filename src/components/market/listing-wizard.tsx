"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus, Link2, Plus, User, Users, Wallet, X } from "lucide-react";
import { ChoiceCard } from "@/components/ui/choice-card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { StepWizard, type WizardStep } from "@/components/ui/step-wizard";
import { useToast } from "@/components/ui/toast";
import { useLocale, useT } from "@/i18n/client";
import { createClient } from "@/lib/supabase/client";
import { commissionPercent, formatMoney } from "@/lib/market/format";
import { cn } from "@/lib/utils";
import { saveListing, type ListingPayload } from "@/app/app/market/actions";
import {
  MARKET_CATEGORIES,
  MARKET_LIMITS,
  zlotyToGrosze,
  type MarketBudgetKind,
  type MarketCategory,
  type MarketListing,
  type MarketListingKind,
  type MarketSettings,
} from "@/types/market";
import { BudgetText, PartyChip } from "./bits";
import { CATEGORY_ICONS } from "./category-icons";

export type WizardTeam = { id: string; name: string; logoUrl: string | null; payoutReady: boolean };

/**
 * Kreator ogłoszenia — jedno pytanie na ekran (`StepWizard`), widoczny
 * postęp, zawsze da się cofnąć, walidacja dopiero po kliknięciu „Dalej”.
 * Ten sam kreator służy do edycji: wtedy startuje z wartościami ogłoszenia,
 * a krok „w czyim imieniu” znika (strony ogłoszenia nie da się zmienić).
 */
export function ListingWizard({
  kind,
  teams,
  personPayoutReady,
  userId,
  userName,
  userAvatarUrl,
  settings,
  initial,
}: {
  kind: MarketListingKind;
  teams: WizardTeam[];
  personPayoutReady: boolean;
  userId: string;
  userName: string;
  userAvatarUrl: string | null;
  settings: MarketSettings;
  initial?: MarketListing | null;
}) {
  const t = useT("market");
  const locale = useLocale();
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const editing = Boolean(initial);
  const [side, setSide] = useState<string | null>(initial?.startupId ?? null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [showExample, setShowExample] = useState(false);
  const [category, setCategory] = useState<MarketCategory | null>(initial?.category ?? null);
  const [skills, setSkills] = useState<string[]>(initial?.skills ?? []);
  const [skillDraft, setSkillDraft] = useState("");
  const [budgetKind, setBudgetKind] = useState<MarketBudgetKind>(initial?.budgetKind ?? "range");
  const [budgetMin, setBudgetMin] = useState(initial?.budgetMin ? String(initial.budgetMin / 100) : "");
  const [budgetMax, setBudgetMax] = useState(initial?.budgetMax ? String(initial.budgetMax / 100) : "");
  const [priceFrom, setPriceFrom] = useState(initial?.priceFrom ? String(initial.priceFrom / 100) : "");
  const [deliveryDays, setDeliveryDays] = useState(initial?.deliveryDays ? String(initial.deliveryDays) : "");
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? "");
  const [validDays, setValidDays] = useState(14);
  const [firstGig, setFirstGig] = useState(initial?.firstGig ?? false);
  const [revisions, setRevisions] = useState(initial?.revisionsIncluded ?? MARKET_LIMITS.revisionsDefault);
  const [links, setLinks] = useState<string[]>(initial?.portfolioLinks ?? []);
  const [linkDraft, setLinkDraft] = useState("");
  const [images, setImages] = useState<string[]>(initial?.portfolioImages ?? []);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const sideTeam = teams.find((team) => team.id === side) ?? null;
  const payoutReady = side ? (sideTeam?.payoutReady ?? false) : personPayoutReady;
  const min = formatMoney(locale, settings.minAmount);
  const max = formatMoney(locale, settings.maxAmount);

  const amounts = useMemo(() => {
    const parse = (value: string) => (value.trim() ? zlotyToGrosze(value) : null);
    return { min: parse(budgetMin), max: parse(budgetMax), from: parse(priceFrom) };
  }, [budgetMin, budgetMax, priceFrom]);

  const inRange = (value: number | null) =>
    value !== null && value >= settings.minAmount && value <= settings.maxAmount;

  const publicUrl = (path: string) =>
    createClient().storage.from("market-portfolio").getPublicUrl(path).data.publicUrl;

  const addSkill = () => {
    const value = skillDraft.trim().slice(0, 48);
    if (!value || skills.length >= MARKET_LIMITS.skillsMax) return;
    if (!skills.some((skill) => skill.toLowerCase() === value.toLowerCase())) setSkills([...skills, value]);
    setSkillDraft("");
  };

  const addLink = () => {
    const value = linkDraft.trim();
    if (!/^https?:\/\/\S+$/i.test(value) || links.length >= MARKET_LIMITS.portfolioMax) return;
    setLinks([...links, value]);
    setLinkDraft("");
  };

  const uploadImages = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    const supabase = createClient();
    const next = [...images];
    for (const file of Array.from(files)) {
      if (next.length >= MARKET_LIMITS.portfolioMax) break;
      if (!file.type.startsWith("image/") || file.size > MARKET_LIMITS.portfolioImageBytes) {
        toast({ tone: "error", title: t("wizard.portfolio.imageRejected", { name: file.name }) });
        continue;
      }
      const ext = (file.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "png";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("market-portfolio").upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) {
        toast({ tone: "error", title: t("wizard.portfolio.uploadFailed") });
        continue;
      }
      next.push(path);
    }
    setImages(next);
    setUploading(false);
  };

  const preview: MarketListing = {
    id: initial?.id ?? "preview",
    kind,
    authorId: userId,
    startupId: side,
    title: title || t("wizard.preview.untitled"),
    description,
    category: category ?? "web",
    skills,
    budgetKind: kind === "job" ? budgetKind : null,
    budgetMin: amounts.min,
    budgetMax: amounts.max,
    priceFrom: amounts.from,
    dueDate: dueDate || null,
    deliveryDays: deliveryDays ? Number(deliveryDays) : null,
    firstGig,
    revisionsIncluded: revisions,
    isUnpaid: kind === "job" && budgetKind === "unpaid",
    portfolioLinks: links,
    portfolioImages: images,
    status: "open",
    expiresAt: null,
    createdAt: new Date().toISOString(),
    offerCount: 0,
    ratingAvg: null,
    ratingCount: 0,
    completedCount: 0,
    party: {
      profileId: userId,
      startupId: side,
      name: sideTeam?.name ?? userName,
      avatarUrl: sideTeam ? sideTeam.logoUrl : userAvatarUrl,
      stageKey: null,
    },
  };

  // Poprawki w cenie — ten sam wybór przy zleceniu i usłudze.
  const revisionsPicker = (
    <div>
      <p className="text-[13px] font-medium text-[var(--text-muted)]">{t("wizard.revisions.label")}</p>
      <p className="mb-2 mt-0.5 text-[12px] text-[var(--text-subtle)]">{t("wizard.revisions.hint")}</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("wizard.revisions.label")}>
        {[0, 1, 2, 3, 5].map((count) => (
          <Pill key={count} selected={revisions === count} onToggle={() => setRevisions(count)}>
            {t("wizard.revisions.option", { count })}
          </Pill>
        ))}
      </div>
    </div>
  );

  const steps: WizardStep[] = [];

  // 1. W czyim imieniu — tylko dla osób, które mogą działać za zespół.
  // Bez zespołów wybór „w czyim imieniu” ma jedną opcję — krok ma sens tylko
  // wtedy, gdy przy usłudze trzeba najpierw podpiąć konto wypłat.
  if (!editing && (teams.length > 0 || (kind === "service" && !payoutReady))) {
    steps.push({
      key: "side",
      title: kind === "job" ? t("wizard.side.titleJob") : t("wizard.side.titleService"),
      description: teams.length > 0 ? t("wizard.side.description") : undefined,
      canContinue: kind === "job" || payoutReady,
      render: () => (
        <div className="flex flex-col gap-3" role="radiogroup">
          <ChoiceCard
            icon={User}
            label={t("wizard.side.me")}
            description={t("wizard.side.meHint")}
            selected={side === null}
            onSelect={() => setSide(null)}
          />
          {teams.map((team) => (
            <ChoiceCard
              key={team.id}
              icon={Users}
              label={team.name}
              description={t("wizard.side.teamHint")}
              selected={side === team.id}
              onSelect={() => setSide(team.id)}
            />
          ))}
          {kind === "service" && !payoutReady ? (
            <div className="mt-2 flex flex-col gap-3 rounded-xl border border-white/10 bg-[var(--surface-2)] p-4">
              <p className="inline-flex items-center gap-2 text-[14px] font-semibold text-white">
                <Wallet className="size-4 text-[var(--text-subtle)]" aria-hidden="true" />
                {t("wizard.payout.title")}
              </p>
              <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
                {side ? t("wizard.payout.bodyTeam") : t("wizard.payout.body")}
              </p>
              <Link
                href={`/app/market/payouts?next=${encodeURIComponent(`/app/market/new/service`)}`}
                className="self-start rounded-md text-[13px] font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
              >
                {t("wizard.payout.cta")}
              </Link>
            </div>
          ) : null}
        </div>
      ),
    });
  }

  // 2. Co
  steps.push({
    key: "what",
    title: kind === "job" ? t("wizard.what.titleJob") : t("wizard.what.titleService"),
    help: kind === "job" ? t("wizard.what.helpJob") : t("wizard.what.helpService"),
    validate: () => {
      if (title.trim().length < MARKET_LIMITS.titleMin) return t("wizard.what.titleTooShort");
      if (description.trim().length < MARKET_LIMITS.descriptionMin)
        return t("wizard.what.descriptionTooShort", { count: MARKET_LIMITS.descriptionMin });
      return null;
    },
    render: (api) => (
      <div className="flex flex-col gap-4">
        <Field
          label={t("wizard.what.titleLabel")}
          counter={{ value: title.length, max: MARKET_LIMITS.titleMax }}
          error={api.error && title.trim().length < MARKET_LIMITS.titleMin ? api.error : null}
        >
          {({ id, invalid }) => (
            <Input
              id={id}
              aria-invalid={invalid}
              value={title}
              maxLength={MARKET_LIMITS.titleMax}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={kind === "job" ? t("wizard.what.titlePlaceholderJob") : t("wizard.what.titlePlaceholderService")}
              autoFocus
            />
          )}
        </Field>
        {!title.trim() ? (
          <div className="flex flex-col gap-2">
            <p className="text-[13px] text-[var(--text-subtle)]">{t("wizard.what.examplesLabel")}</p>
            <div className="flex flex-wrap gap-2">
              {([1, 2, 3] as const).map((n) => {
                const example = kind === "job" ? t(`wizard.what.exampleTitleJob${n}`) : t(`wizard.what.exampleTitleService${n}`);
                return (
                  <Pill key={n} onToggle={() => setTitle(example)}>
                    {example}
                  </Pill>
                );
              })}
            </div>
          </div>
        ) : null}
        <Field
          label={t("wizard.what.descriptionLabel")}
          counter={{ value: description.length, max: MARKET_LIMITS.descriptionMax }}
          error={api.error && title.trim().length >= MARKET_LIMITS.titleMin ? api.error : null}
        >
          {({ id, invalid }) => (
            <Textarea
              id={id}
              aria-invalid={invalid}
              rows={7}
              value={description}
              maxLength={MARKET_LIMITS.descriptionMax}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={kind === "job" ? t("wizard.what.descriptionPlaceholderJob") : t("wizard.what.descriptionPlaceholderService")}
            />
          )}
        </Field>
        <button
          type="button"
          onClick={() => setShowExample((value) => !value)}
          className="self-start text-[13px] font-medium text-[var(--text-muted)] underline decoration-white/20 underline-offset-4 hover:text-white"
        >
          {showExample ? t("wizard.what.hideExample") : t("wizard.what.showExample")}
        </button>
        {showExample ? (
          <p className="rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4 text-[13px] leading-relaxed text-[var(--text-muted)]">
            {kind === "job" ? t("wizard.what.exampleJob") : t("wizard.what.exampleService")}
          </p>
        ) : null}
      </div>
    ),
  });

  // 3. Kategoria i umiejętności
  steps.push({
    key: "category",
    title: t("wizard.category.title"),
    help: t("wizard.category.help"),
    validate: () => (category ? null : t("wizard.category.required")),
    render: (api) => (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("wizard.category.title")}>
          {MARKET_CATEGORIES.map((key) => {
            const Icon = CATEGORY_ICONS[key];
            const selected = category === key;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setCategory(key)}
                className={cn(
                  "flex min-h-12 items-center gap-2.5 rounded-xl px-3 text-left text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--vairo)]",
                  selected
                    ? "bg-[var(--vairo)]/[0.08] text-white shadow-[inset_0_0_0_1.5px_rgba(238,95,28,0.6)]"
                    : "bg-[var(--surface)] text-[var(--text-muted)] lift-1 hover:bg-[var(--surface-2)] hover:text-white"
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {t(`category.${key}`)}
              </button>
            );
          })}
        </div>
        {api.error ? <p className="text-[12px] text-[var(--danger)]">{api.error}</p> : null}
        <Field label={t("wizard.category.skillsLabel")} hint={t("wizard.category.skillsHint", { count: MARKET_LIMITS.skillsMax })}>
          {({ id }) => (
            <div className="flex gap-2">
              <Input
                id={id}
                value={skillDraft}
                onChange={(event) => setSkillDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSkill();
                  }
                }}
                placeholder={t("wizard.category.skillsPlaceholder")}
              />
              <button
                type="button"
                onClick={addSkill}
                aria-label={t("wizard.category.addSkill")}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 text-[var(--text-muted)] hover:border-white/20 hover:text-white"
              >
                <Plus className="size-4" />
              </button>
            </div>
          )}
        </Field>
        {skills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <Pill key={skill} onRemove={() => setSkills(skills.filter((s) => s !== skill))}>
                {skill}
              </Pill>
            ))}
          </div>
        ) : null}
      </div>
    ),
  });

  // 4. Pieniądze
  if (kind === "job") {
    steps.push({
      key: "budget",
      title: t("wizard.budget.title"),
      // Przy „Bez wynagrodzenia” widełki kwot nic nie znaczą — wyjaśnienie
      // stoi pod wyborem.
      help: budgetKind === "unpaid" ? undefined : t("wizard.budget.help", { min, max, percent: commissionPercent(locale, settings.commissionBps) }),
      validate: () => {
        if (budgetKind === "negotiable" || budgetKind === "unpaid") return null;
        if (!inRange(amounts.min)) return t("wizard.budget.outOfRange", { min, max });
        if (budgetKind === "range" && (!inRange(amounts.max) || (amounts.max ?? 0) < (amounts.min ?? 0)))
          return t("wizard.budget.rangeOrder", { min, max });
        return null;
      },
      render: (api) => (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2" role="radiogroup">
            {(["range", "fixed", "negotiable", "unpaid"] as const).map((value) => (
              <ChoiceCard
                key={value}
                label={t(`wizard.budget.kind.${value}`)}
                description={t(`wizard.budget.kind.${value}Hint`)}
                selected={budgetKind === value}
                onSelect={() => setBudgetKind(value)}
              />
            ))}
          </div>
          {budgetKind === "unpaid" ? (
            <p className="rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4 text-[13px] leading-relaxed text-[var(--text-muted)]">
              {t("wizard.budget.unpaidNote")}
            </p>
          ) : null}
          {budgetKind === "range" || budgetKind === "fixed" ? (
            <div className="grid grid-cols-2 gap-3">
              <Field label={budgetKind === "range" ? t("wizard.budget.from") : t("wizard.budget.amount")} error={api.error}>
                {({ id, invalid }) => (
                  <Input id={id} aria-invalid={invalid} inputMode="decimal" value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} placeholder="1000" />
                )}
              </Field>
              {budgetKind === "range" ? (
                <Field label={t("wizard.budget.to")}>
                  {({ id }) => (
                    <Input id={id} inputMode="decimal" value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} placeholder="1500" />
                  )}
                </Field>
              ) : null}
            </div>
          ) : null}
        </div>
      ),
    });

    steps.push({
      key: "when",
      title: t("wizard.when.title"),
      help: t("wizard.when.help"),
      optional: true,
      render: () => (
        <div className="flex flex-col gap-5">
          <Field label={t("wizard.when.dueLabel")} hint={t("wizard.when.dueHint")}>
            {({ id }) => (
              <Input
                id={id}
                type="date"
                value={dueDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(event) => setDueDate(event.target.value)}
              />
            )}
          </Field>
          {revisionsPicker}
          {!editing ? (
            <div>
              <p className="mb-2 text-[13px] font-medium text-[var(--text-muted)]">{t("wizard.when.validLabel")}</p>
              <div className="flex flex-wrap gap-2">
                {[7, 14, 30].map((days) => (
                  <Pill key={days} selected={validDays === days} onToggle={() => setValidDays(days)}>
                    {t("wizard.when.validDays", { count: days })}
                  </Pill>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ),
    });
  } else {
    steps.push({
      key: "price",
      title: t("wizard.price.title"),
      help: t("wizard.price.help", { min, max, percent: commissionPercent(locale, settings.commissionBps) }),
      validate: () => {
        if (!inRange(amounts.from)) return t("wizard.budget.outOfRange", { min, max });
        const days = Number(deliveryDays);
        if (deliveryDays && (!Number.isInteger(days) || days < 1 || days > 365)) return t("wizard.price.daysInvalid");
        return null;
      },
      render: (api) => (
        <div className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("wizard.price.fromLabel")} error={api.error}>
            {({ id, invalid }) => (
              <Input id={id} aria-invalid={invalid} inputMode="decimal" value={priceFrom} onChange={(e) => setPriceFrom(e.target.value)} placeholder="800" autoFocus />
            )}
          </Field>
          <Field label={t("wizard.price.daysLabel")} hint={t("wizard.price.daysHint")}>
            {({ id }) => (
              <Input id={id} inputMode="numeric" value={deliveryDays} onChange={(e) => setDeliveryDays(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="7" />
            )}
          </Field>
        </div>
        {revisionsPicker}
        </div>
      ),
    });

    steps.push({
      key: "portfolio",
      title: t("wizard.portfolio.title"),
      help: t("wizard.portfolio.help"),
      optional: true,
      render: () => (
        <div className="flex flex-col gap-5">
          <div>
            <div className="flex flex-wrap gap-3">
              {images.map((path) => (
                <div key={path} className="relative size-24 overflow-hidden rounded-xl border border-white/10">
                  <Image src={publicUrl(path)} alt="" fill sizes="96px" className="object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((p) => p !== path))}
                    aria-label={t("wizard.portfolio.removeImage")}
                    className="absolute right-1 top-1 inline-flex size-7 items-center justify-center rounded-full bg-black/70 text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
              {images.length < MARKET_LIMITS.portfolioMax ? (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInput.current?.click()}
                  className="inline-flex size-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/15 text-[12px] text-[var(--text-subtle)] hover:border-white/30 hover:text-white disabled:opacity-50"
                >
                  <ImagePlus className="size-5" aria-hidden="true" />
                  {uploading ? t("wizard.portfolio.uploading") : t("wizard.portfolio.addImage")}
                </button>
              ) : null}
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              hidden
              onChange={(event) => {
                void uploadImages(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
          <Field label={t("wizard.portfolio.linksLabel")} hint={t("wizard.portfolio.linksHint")}>
            {({ id }) => (
              <div className="flex gap-2">
                <Input
                  id={id}
                  value={linkDraft}
                  onChange={(event) => setLinkDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addLink();
                    }
                  }}
                  placeholder="https://"
                />
                <button
                  type="button"
                  onClick={addLink}
                  aria-label={t("wizard.portfolio.addLink")}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 text-[var(--text-muted)] hover:border-white/20 hover:text-white"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            )}
          </Field>
          {links.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {links.map((link) => (
                <li key={link} className="flex items-center gap-2 text-[13px] text-[var(--text-muted)]">
                  <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{link}</span>
                  <button
                    type="button"
                    onClick={() => setLinks(links.filter((l) => l !== link))}
                    aria-label={t("wizard.portfolio.removeLink")}
                    className="ml-auto text-[var(--text-subtle)] hover:text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ),
    });
  }

  // 6. Podgląd
  steps.push({
    key: "preview",
    title: t("wizard.preview.title"),
    description: t("wizard.preview.description"),
    render: () => (
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl border border-white/[0.07] bg-[var(--surface)] p-5 lift-1">
          <PartyChip party={preview.party} />
          <p className="mt-3 text-[16px] font-semibold text-white">{preview.title}</p>
          <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-[var(--text-muted)]">{description}</p>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[12px] text-[var(--text-subtle)]">
            <span>
              {category ? t(`category.${category}`) : ""} · {t("detail.revisionsIncluded", { count: revisions })}
            </span>
            <BudgetText listing={preview} />
          </div>
        </div>
        {kind === "job" ? (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-4">
            <input
              type="checkbox"
              checked={firstGig}
              onChange={(event) => setFirstGig(event.target.checked)}
              className="mt-0.5 size-4 accent-[var(--vairo)]"
            />
            <span>
              <span className="block text-[14px] font-medium text-white">{t("wizard.preview.firstGig")}</span>
              <span className="mt-0.5 block text-[13px] text-[var(--text-subtle)]">{t("wizard.preview.firstGigHint")}</span>
            </span>
          </label>
        ) : null}
      </div>
    ),
  });

  const finish = () => {
    setError(null);
    const payload: ListingPayload = {
      kind,
      startup_id: side,
      title: title.trim(),
      description: description.trim(),
      category: category ?? "web",
      skills,
      revisions_included: revisions,
      ...(kind === "job"
        ? {
            budget_kind: budgetKind,
            budget_min: budgetKind === "negotiable" || budgetKind === "unpaid" ? null : amounts.min,
            budget_max: budgetKind === "range" ? amounts.max : null,
            due_date: dueDate || null,
            first_gig: firstGig,
            valid_days: validDays,
          }
        : {
            price_from: amounts.from,
            delivery_days: deliveryDays ? Number(deliveryDays) : null,
            portfolio_links: links,
            portfolio_images: images,
          }),
    };
    startTransition(async () => {
      const result = await saveListing(initial?.id ?? null, payload);
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      toast({ tone: "success", title: editing ? t("wizard.saved") : t("wizard.published") });
      router.push(`/app/market/${kind === "job" ? "jobs" : "services"}/${result.id}`);
    });
  };

  return (
    <StepWizard
      steps={steps}
      finishLabel={editing ? t("wizard.save") : t("wizard.publish")}
      onFinish={finish}
      finishing={pending}
      error={error}
      onExit={() => router.back()}
      crumb={kind === "job" ? t("wizard.crumbJob") : t("wizard.crumbService")}
      footerBack
    />
  );
}

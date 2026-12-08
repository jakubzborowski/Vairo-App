"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Clock, LayoutList, Layers, Rows3, Search, X } from "lucide-react";
import { applyToStartup, clearSkippedRoles, markOpenRole } from "@/app/app/social/actions";
import { TeamLogo } from "@/components/social/team-logo";
import { ReportButton } from "@/components/reports/report-button";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import {
  ROLE_AREAS,
  ROLE_BOARD_VIEWS,
  ROLE_LIMITS,
  ROLE_VIEW_COOKIE,
  type ApplicationStatus,
  type BoardRole,
  type RoleArea,
  type RoleBoardView,
  type RoleMark,
} from "@/types/roles";

type Hours = "all" | "lo" | "mid" | "hi";

/**
 * Zapis wyboru widoku do ciasteczka (rok ważności) — serwer odczyta go przy
 * następnym wejściu. Poza komponentem: reguła react-hooks/immutability nie
 * pozwala zmieniać `document` w ciele komponentu.
 */
function rememberView(view: RoleBoardView) {
  document.cookie = `${ROLE_VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}
const VIEW_ICON = { list: LayoutList, shelves: Rows3, deck: Layers } as const;

/** Kolor obszaru = znacznik (kreska), nigdy tekst ani przycisk — docs/design.md. */
const AREA_COLOR: Record<RoleArea, string> = {
  tech: "var(--cat-b2b)",
  design: "var(--cat-hardware)",
  marketing: "var(--cat-b2c)",
  sales: "var(--cat-saas)",
  product: "var(--vairo)",
  other: "var(--text-subtle)",
};

function hoursOk(filter: Hours, hours: number | null) {
  if (filter === "all") return true;
  if (hours === null) return false;
  if (filter === "lo") return hours <= 5;
  if (filter === "mid") return hours > 5 && hours <= 10;
  return hours > 10;
}

/**
 * Tablica ról: te same dane w trzech widokach — Lista (szukanie z filtrami),
 * Półki (przeglądanie po obszarach), Talia (jedna rola naraz). Widok wybiera
 * użytkownik; wybór zostaje w przeglądarce. Kolejność zawsze od najnowszych,
 * filtry ustawia człowiek — Vairo nikogo nie ukrywa i nie ocenia.
 */
export function RoleBoard({
  roles,
  mySkills,
  initialMarks,
  initialApplications,
  myStartupIds,
  initialView = "list",
}: {
  initialView?: RoleBoardView;
  roles: BoardRole[];
  mySkills: string[];
  initialMarks: Record<string, RoleMark>;
  initialApplications: Record<string, ApplicationStatus>;
  myStartupIds: string[];
}) {
  const t = useT("roles");
  const [view, setView] = useState<RoleBoardView>(initialView);
  const [q, setQ] = useState("");
  const [area, setArea] = useState<RoleArea | "all">("all");
  const [hours, setHours] = useState<Hours>("all");
  const [match, setMatch] = useState(false);
  const [trialOnly, setTrialOnly] = useState(false);
  const [marks, setMarks] = useState(initialMarks);
  const [apps, setApps] = useState(initialApplications);

  const pickView = (next: RoleBoardView) => {
    setView(next);
    rememberView(next);
  };

  const mine = useMemo(() => new Set(mySkills.map((s) => s.toLowerCase())), [mySkills]);
  const coverOf = (role: BoardRole) => role.skills.filter((s) => mine.has(s.label.toLowerCase())).length;

  // Wszystko poza obszarem — liczniki przy obszarach mówią, ile jest w każdym.
  const base = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return roles.filter((role) => {
      if (needle) {
        const hay = [role.title, role.startupName, role.description ?? "", ...role.skills.map((s) => s.label)]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      if (!hoursOk(hours, role.weeklyHours)) return false;
      if (trialOnly && !role.trialTask) return false;
      if (match && coverOf(role) === 0) return false;
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roles, q, hours, trialOnly, match, mine]);
  const filtered = area === "all" ? base : base.filter((role) => role.area === area);

  const shared = {
    coverOf,
    marks,
    apps,
    myStartupIds,
    onMark: (roleId: string, kind: RoleMark | null) =>
      setMarks((prev) => {
        const next = { ...prev };
        if (kind) next[roleId] = kind;
        else delete next[roleId];
        return next;
      }),
    onApplied: (roleId: string) => setApps((prev) => ({ ...prev, [roleId]: "pending" })),
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Wybór widoku */}
      <div role="tablist" aria-label={t("views.label")} className="flex flex-wrap gap-2">
        {ROLE_BOARD_VIEWS.map((key) => {
          const Icon = VIEW_ICON[key];
          const on = view === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => pickView(key)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[13.5px] font-medium ring-1 ring-inset sm:min-h-9",
                on ? "bg-[var(--surface-2)] text-white ring-white/15" : "text-[var(--text-muted)] ring-white/8 hover:text-white"
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {t(`views.${key}`)}
            </button>
          );
        })}
      </div>

      {/* Filtry — wspólne dla trzech widoków */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-subtle)]" aria-hidden="true" />
            <Input
              aria-label={t("filters.search")}
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder={t("filters.search")}
              className="pl-10"
            />
          </div>
          <Toggle on={match} onClick={() => setMatch((v) => !v)} disabled={mySkills.length === 0} title={mySkills.length === 0 ? t("filters.matchNoSkills") : undefined}>
            {t("filters.match")}
          </Toggle>
          <Toggle on={trialOnly} onClick={() => setTrialOnly((v) => !v)}>
            {t("filters.trial")}
          </Toggle>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[13px] text-[var(--text-subtle)]">{t("filters.area")}</span>
          <Chip on={area === "all"} onClick={() => setArea("all")}>
            {t("area.all")} <span className="text-[var(--text-subtle)]">{base.length}</span>
          </Chip>
          {ROLE_AREAS.map((key) => {
            const count = base.filter((role) => role.area === key).length;
            if (count === 0 && area !== key) return null;
            return (
              <Chip key={key} on={area === key} onClick={() => setArea(key)}>
                {t(`area.${key}`)} <span className="text-[var(--text-subtle)]">{count}</span>
              </Chip>
            );
          })}
          <span className="ml-3 mr-1 text-[13px] text-[var(--text-subtle)]">{t("filters.hours")}</span>
          {(["all", "lo", "mid", "hi"] as const).map((key) => (
            <Chip key={key} on={hours === key} onClick={() => setHours(key)}>
              {t(`hours.${key}`)}
            </Chip>
          ))}
        </div>
      </div>

      {view === "list" ? <ListView roles={filtered} {...shared} /> : null}
      {view === "shelves" ? <ShelvesView roles={filtered} mySkillsCount={mySkills.length} {...shared} /> : null}
      {view === "deck" ? <DeckView roles={filtered} all={roles} {...shared} /> : null}
    </div>
  );
}

type Shared = {
  coverOf: (role: BoardRole) => number;
  marks: Record<string, RoleMark>;
  apps: Record<string, ApplicationStatus>;
  myStartupIds: string[];
  onMark: (roleId: string, kind: RoleMark | null) => void;
  onApplied: (roleId: string) => void;
};

function Toggle({ on, children, ...props }: { on: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...props}
      className={cn(
        "min-h-11 rounded-xl px-3.5 text-[13.5px] ring-1 ring-inset transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        on ? "bg-[var(--surface-2)] text-white ring-white/25" : "text-[var(--text-muted)] ring-white/10 hover:text-white"
      )}
    >
      {children}
    </button>
  );
}

function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[13px] ring-1 ring-inset",
        on ? "bg-[var(--surface-2)] text-white ring-white/25" : "text-[var(--text-muted)] ring-white/8 hover:text-white"
      )}
    >
      {children}
    </button>
  );
}

function Cover({ have, total }: { have: number; total: number }) {
  const t = useT("roles");
  if (total === 0 || have === 0) return <span className="text-[var(--text-subtle)]">—</span>;
  return <span className="text-[var(--success)]">{t("cover", { have, total })}</span>;
}

function useTimeAgo() {
  const t = useT("roles");
  return (iso: string) => {
    const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
    if (days <= 0) return t("when.today");
    if (days === 1) return t("when.yesterday");
    return t("when.days", { count: days });
  };
}

// ---------------------------------------------------------------------------
// Zgłoszenie: „Dlaczego Ty?” — wspólne dla trzech widoków
// ---------------------------------------------------------------------------

function ApplyBox({ role, shared, onDone }: { role: BoardRole; shared: Shared; onDone?: () => void }) {
  const t = useT("roles");
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [why, setWhy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const status = shared.apps[role.id];
  const own = shared.myStartupIds.includes(role.startupId);

  if (own) return <p className="text-[13px] text-[var(--text-subtle)]">{t("apply.ownTeam")}</p>;
  if (status === "pending" || status === "accepted") {
    return <p className="text-[13px] text-[var(--success)]">{t(`apply.status.${status}`)}</p>;
  }

  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!why.trim()) {
          setError(t("apply.whyRequired"));
          return;
        }
        setError(null);
        start(async () => {
          const result = await applyToStartup({ startupId: role.startupId, openRoleId: role.id, message: why });
          if (result.error) {
            setError(result.error);
            return;
          }
          shared.onApplied(role.id);
          toast({ title: t("apply.sent", { startup: role.startupName }) });
          onDone?.();
          router.refresh();
        });
      }}
    >
      <Field
        label={t("apply.why")}
        hint={t("apply.whyHint")}
        error={error}
        counter={{ value: why.length, max: ROLE_LIMITS.whyMax }}
      >
        {({ id, invalid }) => (
          <Textarea
            id={id}
            aria-invalid={invalid}
            rows={2}
            maxLength={ROLE_LIMITS.whyMax}
            value={why}
            onChange={(event) => setWhy(event.target.value)}
          />
        )}
      </Field>
      <div>
        <Button type="submit" loading={pending}>
          {status === "declined" || status === "withdrawn" ? t("apply.again") : t("apply.send")}
        </Button>
      </div>
    </form>
  );
}

function RoleDetails({ role, reportable = true }: { role: BoardRole; reportable?: boolean }) {
  const t = useT("roles");
  return (
    <div className="flex flex-col gap-2.5">
      {reportable ? (
        <div className="-mb-1 flex justify-end">
          <ReportButton targetType="role" targetId={role.id} />
        </div>
      ) : null}
      {role.description ? (
        <p className="whitespace-pre-line text-[14px] leading-relaxed text-[var(--text-muted)]">{role.description}</p>
      ) : null}
      {role.trialTask ? (
        <div className="rounded-xl border border-dashed border-white/15 px-3.5 py-3 text-[13.5px] leading-relaxed text-[var(--text-muted)]">
          <span className="font-semibold text-white">
            {role.trialHours ? t("trial.withHours", { count: role.trialHours }) : t("trial.title")}
          </span>{" "}
          <span className={role.trialPaid ? "text-[var(--success)]" : "text-[var(--warning)]"}>
            {role.trialPaid ? t("trial.paid") : t("trial.unpaid")}
          </span>{" "}
          {role.trialTask}
        </div>
      ) : null}
    </div>
  );
}

function SkillTags({ role, coverOf }: { role: BoardRole; coverOf: (r: BoardRole) => number }) {
  void coverOf;
  return (
    <div className="flex flex-wrap gap-1.5">
      {role.skills.map((skill) => (
        <span key={skill.id} className="rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-[12.5px] text-[var(--text-muted)]">
          {skill.label}
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. Lista — szukanie: zwarte wiersze, rozwijane na miejscu
// ---------------------------------------------------------------------------

function ListView({ roles, ...shared }: { roles: BoardRole[] } & Shared) {
  const t = useT("roles");
  const ago = useTimeAgo();
  const [openId, setOpenId] = useState<string | null>(null);
  const [limit, setLimit] = useState<number>(ROLE_LIMITS.pageSize);
  const visible = roles.slice(0, limit);

  if (roles.length === 0) return <Empty />;

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-2xl border border-white/[0.07]">
        <div className="hidden grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)_112px] gap-3 bg-[var(--surface)] px-4 py-2.5 text-[12px] text-[var(--text-subtle)] md:grid">
          <span>{t("list.role")}</span>
          <span>{t("list.area")}</span>
          <span>{t("list.hours")}</span>
          <span>{t("list.cover")}</span>
          <span />
        </div>
        <ul>
          {visible.map((role) => {
            const open = openId === role.id;
            const status = shared.apps[role.id];
            return (
              <li key={role.id} className="border-t border-white/[0.06] first:border-t-0 md:first:border-t">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 md:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)_112px]">
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : role.id)}
                    aria-expanded={open}
                    className="flex min-h-11 min-w-0 flex-col justify-center text-left"
                  >
                    <span className="truncate text-[14px] font-semibold text-white">{role.title}</span>
                    <span className="truncate text-[12.5px] text-[var(--text-subtle)]">
                      {role.startupName}
                      {role.stageLabel ? ` · ${role.stageLabel}` : ""} · {ago(role.createdAt)}
                      {role.trialTask ? ` · ${t("trial.short")}` : ""}
                    </span>
                  </button>
                  <span className="hidden text-[13px] text-[var(--text-muted)] md:block">
                    {role.area ? t(`area.${role.area}`) : "—"}
                  </span>
                  <span className="hidden text-[13px] text-[var(--text-muted)] md:block">
                    {role.weeklyHours ? t("hoursValue", { count: role.weeklyHours }) : "—"}
                  </span>
                  <span className="hidden text-[13px] md:block">
                    <Cover have={shared.coverOf(role)} total={role.skills.length} />
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => setOpenId(open ? null : role.id)}>
                    {status === "pending" ? t("apply.sentShort") : open ? t("list.collapse") : t("list.apply")}
                  </Button>
                </div>
                {open ? (
                  <div className="flex flex-col gap-3 px-4 pb-4">
                    <SkillTags role={role} coverOf={shared.coverOf} />
                    <RoleDetails role={role} reportable={!shared.myStartupIds.includes(role.startupId)} />
                    <ApplyBox role={role} shared={shared} onDone={() => setOpenId(null)} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[13px] text-[var(--text-subtle)]">
          {t("list.count", { shown: visible.length, total: roles.length })}
        </span>
        {visible.length < roles.length ? (
          <Button size="sm" variant="secondary" onClick={() => setLimit((n) => n + ROLE_LIMITS.pageSize)}>
            {t("list.more")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Półki — przeglądanie: rząd na obszar, przewijany w bok, szczegóły obok
// ---------------------------------------------------------------------------

function ShelvesView({ roles, mySkillsCount, ...shared }: { roles: BoardRole[]; mySkillsCount: number } & Shared) {
  const t = useT("roles");
  const ago = useTimeAgo();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const shelves = useMemo(() => {
    const out: { key: string; title: string; roles: BoardRole[] }[] = [];
    if (mySkillsCount > 0) {
      const matching = roles.filter((role) => shared.coverOf(role) > 0);
      if (matching.length > 0) out.push({ key: "match", title: t("shelves.match"), roles: matching });
    }
    for (const key of ROLE_AREAS) {
      const list = roles.filter((role) => (role.area ?? "other") === key);
      if (list.length > 0) out.push({ key, title: t(`area.${key}`), roles: list });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roles, mySkillsCount]);

  if (roles.length === 0) return <Empty />;
  const selected = roles.find((role) => role.id === selectedId) ?? shelves[0]?.roles[0] ?? null;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        {shelves.map((shelf) => (
          <section key={shelf.key} aria-label={shelf.title}>
            <h2 className="flex items-baseline gap-2 text-[15px] font-semibold text-white">
              {shelf.title}
              <span className="text-[12.5px] font-normal text-[var(--text-subtle)]">{shelf.roles.length}</span>
            </h2>
            <ul className="mt-2.5 flex snap-x gap-3 overflow-x-auto pb-2">
              {shelf.roles.map((role) => {
                const on = selected?.id === role.id;
                return (
                  <li key={role.id} className="snap-start">
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSelectedId(role.id)}
                      className={cn(
                        "relative flex h-[132px] w-[232px] flex-col gap-1.5 overflow-hidden rounded-2xl border bg-[var(--surface)] p-3.5 text-left",
                        on ? "border-[var(--vairo)]" : "border-white/[0.08] hover:border-white/20"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute bottom-3.5 left-0 top-3.5 w-[3px] rounded-r"
                        style={{ background: AREA_COLOR[role.area ?? "other"] }}
                      />
                      <span className="flex items-center gap-2">
                        <TeamLogo src={role.startupLogoUrl} name={role.startupName} size="sm" />
                        <span className="truncate text-[12.5px] text-[var(--text-subtle)]">{role.startupName}</span>
                      </span>
                      <span className="line-clamp-2 text-[14.5px] font-semibold leading-snug text-white">{role.title}</span>
                      <span className="mt-auto flex items-center gap-2 text-[12px] text-[var(--text-muted)]">
                        {role.weeklyHours ? <span>{t("hoursValue", { count: role.weeklyHours })}</span> : null}
                        {role.trialTask ? <span>{t("trial.short")}</span> : null}
                        <span className="ml-auto">
                          <Cover have={shared.coverOf(role)} total={role.skills.length} />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {selected ? (
        <aside className="flex w-full flex-col gap-3 rounded-2xl border border-white/[0.07] bg-[var(--surface)] p-5 lg:sticky lg:top-6 lg:w-[380px] lg:shrink-0">
          <div className="flex items-center gap-2.5">
            <TeamLogo src={selected.startupLogoUrl} name={selected.startupName} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-white">{selected.startupName}</p>
              <p className="text-[12.5px] text-[var(--text-subtle)]">
                {selected.stageLabel ? `${selected.stageLabel} · ` : ""}
                {ago(selected.createdAt)}
              </p>
            </div>
          </div>
          <h2 className="font-heading text-[20px] font-semibold leading-snug text-white">{selected.title}</h2>
          <SkillTags role={selected} coverOf={shared.coverOf} />
          <RoleDetails role={selected} reportable={!shared.myStartupIds.includes(selected.startupId)} />
          <ApplyBox role={selected} shared={shared} />
          <SaveButton role={selected} shared={shared} />
        </aside>
      ) : null}
    </div>
  );
}

function SaveButton({ role, shared }: { role: BoardRole; shared: Shared }) {
  const t = useT("roles");
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const saved = shared.marks[role.id] === "saved";
  return (
    <Button
      variant="ghost"
      size="sm"
      loading={pending}
      onClick={() =>
        start(async () => {
          const result = await markOpenRole({ roleId: role.id, kind: saved ? null : "saved" });
          if (result.error) {
            toast({ title: result.error });
            return;
          }
          shared.onMark(role.id, saved ? null : "saved");
          toast({ title: saved ? t("deck.unsaved") : t("deck.saved") });
        })
      }
    >
      <Bookmark aria-hidden="true" />
      {saved ? t("deck.unsave") : t("deck.save")}
    </Button>
  );
}

// ---------------------------------------------------------------------------
// 3. Talia — jedna rola naraz: Pomiń / Zapisz / Zgłoś się
// ---------------------------------------------------------------------------

function DeckView({ roles, all, ...shared }: { roles: BoardRole[]; all: BoardRole[] } & Shared) {
  const t = useT("roles");
  const ago = useTimeAgo();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [applying, setApplying] = useState(false);

  const done = (role: BoardRole) => Boolean(shared.marks[role.id]) || Boolean(shared.apps[role.id]) || shared.myStartupIds.includes(role.startupId);
  const left = roles.filter((role) => !done(role));
  const current = left[0] ?? null;
  const skippedCount = Object.values(shared.marks).filter((kind) => kind === "skipped").length;
  const kept = all.filter((role) => shared.marks[role.id] === "saved" || shared.apps[role.id]);

  const mark = (kind: RoleMark) => {
    if (!current) return;
    const role = current;
    shared.onMark(role.id, kind);
    setApplying(false);
    start(async () => {
      const result = await markOpenRole({ roleId: role.id, kind });
      if (result.error) {
        shared.onMark(role.id, null);
        toast({ title: result.error });
      } else if (kind === "saved") {
        toast({ title: t("deck.saved") });
      }
    });
  };

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col items-center gap-4">
        {current ? (
          <>
            <p className="text-[13px] text-[var(--text-subtle)]">
              {t("deck.position", { left: left.length, total: roles.length })}
            </p>
            <article className="lift-2 flex w-full max-w-[520px] flex-col gap-4 rounded-3xl border border-white/[0.09] bg-[var(--surface)] p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <TeamLogo src={current.startupLogoUrl} name={current.startupName} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-white">{current.startupName}</p>
                  <p className="text-[12.5px] text-[var(--text-subtle)]">
                    {current.stageLabel ? `${current.stageLabel} · ` : ""}
                    {ago(current.createdAt)}
                  </p>
                </div>
                {current.area ? (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[12px] text-white ring-1 ring-inset"
                    style={{ ["--tw-ring-color" as string]: AREA_COLOR[current.area] }}
                  >
                    {t(`area.${current.area}`)}
                  </span>
                ) : null}
              </div>
              <h2 className="font-heading text-[26px] font-semibold leading-tight text-white">{current.title}</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5">
                  <p className="text-[12px] text-[var(--text-subtle)]">{t("list.hours")}</p>
                  <p className="text-[14.5px] font-semibold text-white">
                    {current.weeklyHours ? t("hoursValue", { count: current.weeklyHours }) : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5">
                  <p className="text-[12px] text-[var(--text-subtle)]">{t("trial.title")}</p>
                  <p className="text-[14.5px] font-semibold text-white">
                    {current.trialTask ? (current.trialHours ? t("hoursValue", { count: current.trialHours }) : t("trial.yes")) : t("trial.no")}
                  </p>
                </div>
              </div>
              <SkillTags role={current} coverOf={shared.coverOf} />
              <RoleDetails role={current} reportable={!shared.myStartupIds.includes(current.startupId)} />
              <p className="text-[13px]">
                <Cover have={shared.coverOf(current)} total={current.skills.length} />
              </p>
              {applying ? <ApplyBox role={current} shared={shared} onDone={() => setApplying(false)} /> : null}
            </article>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => mark("skipped")}
                disabled={pending}
                aria-label={t("deck.skip")}
                title={t("deck.skip")}
                className="flex size-14 items-center justify-center rounded-full border border-white/15 bg-[var(--surface)] text-white hover:border-white/30 disabled:opacity-50"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => mark("saved")}
                disabled={pending}
                aria-label={t("deck.save")}
                title={t("deck.save")}
                className="flex size-14 items-center justify-center rounded-full border border-white/15 bg-[var(--surface)] text-white hover:border-white/30 disabled:opacity-50"
              >
                <Bookmark className="size-5" aria-hidden="true" />
              </button>
              {!applying ? (
                <Button size="lg" onClick={() => setApplying(true)}>
                  {t("list.apply")}
                </Button>
              ) : null}
            </div>
          </>
        ) : (
          <div className="flex max-w-[460px] flex-col items-center gap-3 py-10 text-center">
            <h2 className="font-heading text-[20px] font-semibold text-white">{t("deck.emptyTitle")}</h2>
            <p className="text-[14px] text-[var(--text-muted)]">{t("deck.emptyBody")}</p>
            {skippedCount > 0 ? (
              <Button
                variant="secondary"
                loading={pending}
                onClick={() =>
                  start(async () => {
                    const result = await clearSkippedRoles();
                    if (result.error) {
                      toast({ title: result.error });
                      return;
                    }
                    for (const [id, kind] of Object.entries(shared.marks)) if (kind === "skipped") shared.onMark(id, null);
                    toast({ title: t("deck.restored", { count: skippedCount }) });
                  })
                }
              >
                {t("deck.restore", { count: skippedCount })}
              </Button>
            ) : null}
          </div>
        )}
      </div>

      <aside className="flex w-full flex-col gap-2.5 rounded-2xl border border-white/[0.07] bg-[var(--surface)] p-5 lg:w-[320px] lg:shrink-0">
        <h2 className="text-[15px] font-semibold text-white">{t("deck.keptTitle")}</h2>
        {kept.length === 0 ? (
          <p className="text-[13px] leading-relaxed text-[var(--text-subtle)]">{t("deck.keptEmpty")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {kept.map((role) => (
              <li key={role.id} className="rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5">
                <p className="truncate text-[14px] font-semibold text-white">{role.title}</p>
                <p className="flex items-center gap-1.5 text-[12.5px] text-[var(--text-subtle)]">
                  {shared.apps[role.id] ? (
                    <span className={shared.apps[role.id] === "accepted" ? "text-[var(--success)]" : ""}>
                      {t(`apply.status.${shared.apps[role.id]}`)}
                    </span>
                  ) : (
                    <>
                      <Clock className="size-3.5" aria-hidden="true" />
                      {t("deck.savedLabel")} · {role.startupName}
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}

function Empty() {
  const t = useT("roles");
  return (
    <p className="rounded-2xl border border-dashed border-white/10 px-5 py-8 text-center text-[14px] text-[var(--text-subtle)]">
      {t("empty")}
    </p>
  );
}

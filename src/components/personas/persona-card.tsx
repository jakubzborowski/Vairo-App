"use client";

import { useT } from "@/i18n/client";
import { personaAvatarUri } from "@/lib/persona-avatar";
import { cn } from "@/lib/utils";
import { PERSONA_COLOR_VAR, type PersonaDraft } from "@/types/persona";

/**
 * Karta persony — ta sama na liście i w podglądzie kreatora, żeby to, co
 * widać przy tworzeniu, było dokładnie tym, co zostanie zapisane.
 *
 * `preview` pokazuje puste pola jako obrys z podpowiedzią, w którym kroku się
 * je uzupełnia; na liście puste pola po prostu znikają.
 */
export function PersonaCard({
  persona,
  preview = false,
  footer,
}: {
  persona: PersonaDraft;
  preview?: boolean;
  footer?: React.ReactNode;
}) {
  const t = useT("personas");
  const accent = PERSONA_COLOR_VAR[persona.color];
  const name = persona.name.trim() || (preview ? t("card.namePlaceholder") : "");
  const initial = (persona.name.trim().charAt(0) || "?").toUpperCase();

  const tiles = [
    { key: "goal", label: t("card.goal"), value: persona.goal },
    { key: "frustration", label: t("card.frustration"), value: persona.frustration },
    { key: "currentWay", label: t("card.currentWay"), value: persona.currentWay },
    { key: "objection", label: t("card.objection"), value: persona.objection },
    { key: "whereToFind", label: t("card.whereToFind"), value: persona.whereToFind },
    { key: "budget", label: t("card.budget"), value: persona.budget },
  ].filter((tile) => preview || tile.value?.trim());

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[22px] border border-white/[0.07] bg-[var(--surface)] lift-1">
      <div
        aria-hidden="true"
        className="h-20 shrink-0"
        style={{
          background: `linear-gradient(135deg, ${accent}, color-mix(in oklab, ${accent} 45%, var(--surface)))`,
        }}
      />
      <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
        <div
          className="-mt-11 flex size-[88px] items-center justify-center overflow-hidden rounded-full border-4 border-[var(--surface)]"
          style={{ background: `color-mix(in oklab, ${accent} 24%, var(--surface-2))` }}
        >
          {persona.avatarStyle === "initials" ? (
            <span className="font-heading text-[34px] font-bold text-white">{initial}</span>
          ) : (
            // Data URI z DiceBear — next/image nic tu nie zoptymalizuje.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={personaAvatarUri(persona.avatarSeed)}
              alt={t("card.avatarAlt", { name: name || initial })}
              className="size-full"
            />
          )}
        </div>

        <div>
          <h3 className={cn("font-heading text-[19px] font-bold", name ? "text-white" : "text-[var(--text-subtle)]")}>
            {name}
            {persona.age ? `, ${persona.age}` : ""}
          </h3>
          {persona.role?.trim() ? (
            <p className="mt-1 text-[14px] text-[var(--text-muted)]">{persona.role}</p>
          ) : preview ? (
            <p className="mt-1 text-[14px] text-[var(--text-subtle)]">{t("card.rolePlaceholder")}</p>
          ) : null}
        </div>

        {persona.quote?.trim() ? (
          <blockquote className="rounded-2xl bg-[var(--surface-2)] px-4 py-3.5 text-[15.5px] font-semibold leading-snug text-white">
            „{persona.quote.trim()}”
          </blockquote>
        ) : preview ? (
          <p className="rounded-2xl border border-dashed border-white/12 px-4 py-3.5 text-[13.5px] text-[var(--text-subtle)]">
            {t("card.quotePlaceholder")}
          </p>
        ) : null}

        {tiles.length > 0 ? (
          <dl className="grid grid-cols-2 gap-2.5">
            {tiles.map((tile) => (
              <div
                key={tile.key}
                className={cn(
                  "rounded-xl p-3",
                  tile.value?.trim()
                    ? "border border-white/[0.07]"
                    : "border border-dashed border-white/10"
                )}
              >
                <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-subtle)]">
                  {tile.label}
                </dt>
                <dd className="mt-1 text-[13px] leading-snug text-[var(--text-muted)]">
                  {tile.value?.trim() || "—"}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {footer ? <div className="mt-auto border-t border-white/[0.06] pt-3.5">{footer}</div> : null}
      </div>
    </article>
  );
}

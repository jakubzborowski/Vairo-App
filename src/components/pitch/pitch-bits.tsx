import { personaAvatarUri } from "@/lib/persona-avatar";
import { PERSONA_COLOR_VAR, type Persona } from "@/types/persona";
import type { PitchItem } from "@/lib/pitch";

/** Odpowiedź zespołu tak, jak ją napisał — z zachowaniem nowych linii list. */
export function AnswerText({ item, labelText, size = "md" }: { item: PitchItem; labelText: string; size?: "md" | "lg" }) {
  return (
    <div className="break-inside-avoid">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--paper-muted)]">{labelText}</p>
      <p
        className={
          size === "lg"
            ? "mt-1 whitespace-pre-line text-[17px] leading-snug"
            : "mt-0.5 whitespace-pre-line text-[12.5px] leading-relaxed"
        }
      >
        {item.text}
      </p>
    </div>
  );
}

export function PersonaChip({ persona, large = false }: { persona: Persona; large?: boolean }) {
  const accent = PERSONA_COLOR_VAR[persona.color];
  const size = large ? "size-16" : "size-9";
  return (
    <div className="flex min-w-0 items-center gap-2.5 break-inside-avoid">
      <span
        className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full`}
        style={{ background: `color-mix(in oklab, ${accent} 30%, var(--paper))` }}
      >
        {persona.avatarStyle === "initials" ? (
          <span className="font-heading text-[15px] font-bold">{persona.name.charAt(0).toUpperCase()}</span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={personaAvatarUri(persona.avatarSeed)} alt="" className="size-full" />
        )}
      </span>
      <span className="min-w-0">
        <span className={large ? "block text-[15px] font-semibold" : "block text-[12.5px] font-semibold"}>
          {persona.name}
          {persona.age ? `, ${persona.age}` : ""}
        </span>
        {persona.role ? (
          <span className={large ? "block text-[13px] text-[var(--paper-muted)]" : "block truncate text-[11.5px] text-[var(--paper-muted)]"}>
            {persona.role}
          </span>
        ) : null}
        {large && persona.quote ? (
          <span className="mt-1 block text-[13px] italic leading-snug">„{persona.quote}”</span>
        ) : null}
      </span>
    </div>
  );
}

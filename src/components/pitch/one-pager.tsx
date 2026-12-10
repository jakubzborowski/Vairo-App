import { getT } from "@/i18n/server";
import type { PitchData } from "@/lib/pitch";
import { AnswerText, PersonaChip } from "./pitch-bits";

type Ready = Extract<PitchData, { ready: true }>;

/**
 * One-pager: jedna kartka A4. Układ stały, treść wyłącznie z odpowiedzi
 * zespołu. Pusta sekcja znika z kartki (lista braków jest nad nią, na ekranie).
 */
export async function OnePager({ data }: { data: Ready }) {
  const t = await getT("pitch");
  const section = (key: Ready["sections"][number]["key"]) => data.sections.find((s) => s.key === key)!;
  const block = (key: Ready["sections"][number]["key"]) => {
    const s = section(key);
    if (s.items.length === 0) return null;
    return (
      <section className="flex flex-col gap-2.5 break-inside-avoid">
        <h2 className="border-b border-[var(--paper-line)] pb-1 font-heading text-[14px] font-semibold">
          {t(`section.${key}`)}
        </h2>
        {s.items.map((item) => (
          <AnswerText key={item.label} item={item} labelText={t(`label.${item.label}`)} />
        ))}
      </section>
    );
  };

  return (
    <article className="paper mx-auto w-full max-w-[210mm] rounded-xl px-[14mm] py-[12mm] shadow-[0_20px_60px_rgba(0,0,0,.45)]">
      <header className="flex items-start justify-between gap-6 border-b-2 border-[var(--paper-ink)] pb-4">
        <div className="min-w-0">
          <h1 className="font-heading text-[28px] font-bold leading-tight">{data.startupName}</h1>
          {data.headline ? <p className="mt-1.5 text-[14.5px] leading-snug">{data.headline}</p> : null}
        </div>
        <p className="shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--paper-muted)]">
          {t("onePager.kind")}
        </p>
      </header>

      <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-5">
        {block("problem")}
        <div className="flex flex-col gap-5">
          {block("customer")}
          {data.personas.length > 0 ? (
            <div className="flex flex-col gap-2 break-inside-avoid">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--paper-muted)]">
                {t("label.personas")}
              </p>
              {data.personas.slice(0, 3).map((persona) => (
                <PersonaChip key={persona.id} persona={persona} />
              ))}
            </div>
          ) : null}
        </div>
        {block("solution")}
        {block("competition")}
        {block("offer")}
        <div className="flex flex-col gap-5">
          {block("validation")}
          {data.checks.done > 0 ? (
            <p className="text-[12.5px] leading-relaxed">
              {t("checks", { confirmed: data.checks.confirmed, done: data.checks.done })}
            </p>
          ) : null}
        </div>
      </div>

      {data.team.length > 0 || section("needs").items.length > 0 ? (
        <footer className="mt-6 grid grid-cols-2 gap-x-8 border-t border-[var(--paper-line)] pt-4">
          {data.team.length > 0 ? (
            <div className="break-inside-avoid">
              <h2 className="font-heading text-[14px] font-semibold">{t("section.team")}</h2>
              <ul className="mt-1.5 flex flex-col gap-0.5 text-[12.5px]">
                {data.team.map((member, index) => (
                  <li key={`${member.name}-${index}`}>
                    <span className="font-semibold">{member.name}</span>
                    {member.jobTitle ? <span className="text-[var(--paper-muted)]"> · {member.jobTitle}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div />
          )}
          {block("needs")}
        </footer>
      ) : null}
    </article>
  );
}

import { getT } from "@/i18n/server";
import type { PitchData, PitchSectionKey } from "@/lib/pitch";
import { AnswerText, PersonaChip } from "./pitch-bits";

type Ready = Extract<PitchData, { ready: true }>;

/**
 * Pitch deck: slajd na sekcję, w kolejności klasycznego pitchu (problem →
 * klient → rozwiązanie → konkurencja → oferta → walidacja → zespół).
 * Slajd bez odpowiedzi nie powstaje — pusty slajd w decku to fake UI.
 * Druk: każdy slajd na osobnej stronie 16:9 (`@page deck` w globals.css).
 */
export async function PitchDeck({ data }: { data: Ready }) {
  const t = await getT("pitch");
  const section = (key: PitchSectionKey) => data.sections.find((s) => s.key === key)!;
  const needs = section("needs");

  type Slide = { key: string; title: string; body: React.ReactNode };
  const slides: Slide[] = [];

  const answerSlide = (key: PitchSectionKey, extra?: React.ReactNode) => {
    const s = section(key);
    if (s.items.length === 0 && !extra) return;
    const [lead, ...rest] = s.items;
    slides.push({
      key,
      title: t(`section.${key}`),
      body: (
        <div className="flex h-full flex-col gap-5">
          {lead ? <AnswerText item={lead} labelText={t(`label.${lead.label}`)} size="lg" /> : null}
          {rest.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              {rest.map((item) => (
                <AnswerText key={item.label} item={item} labelText={t(`label.${item.label}`)} />
              ))}
            </div>
          ) : null}
          {extra}
        </div>
      ),
    });
  };

  answerSlide("problem");
  answerSlide(
    "customer",
    data.personas.length > 0 ? (
      <div className="mt-auto grid grid-cols-3 gap-5">
        {data.personas.slice(0, 3).map((persona) => (
          <PersonaChip key={persona.id} persona={persona} large />
        ))}
      </div>
    ) : null
  );
  answerSlide("solution");
  answerSlide("competition");
  answerSlide("offer");
  answerSlide(
    "validation",
    data.checks.done > 0 ? (
      <p className="mt-auto text-[15px]">{t("checks", { confirmed: data.checks.confirmed, done: data.checks.done })}</p>
    ) : null
  );

  if (data.team.length > 0 || needs.items.length > 0) {
    slides.push({
      key: "team",
      title: t("section.team"),
      body: (
        <div className="grid h-full grid-cols-2 gap-10">
          <ul className="flex flex-col gap-3">
            {data.team.map((member, index) => (
              <li key={`${member.name}-${index}`}>
                <p className="text-[18px] font-semibold">{member.name}</p>
                {member.jobTitle ? <p className="text-[14px] text-[var(--paper-muted)]">{member.jobTitle}</p> : null}
              </li>
            ))}
          </ul>
          {needs.items.length > 0 ? (
            <div className="flex flex-col gap-4">
              <p className="font-heading text-[16px] font-semibold">{t("section.needs")}</p>
              {needs.items.map((item) => (
                <AnswerText key={item.label} item={item} labelText={t(`label.${item.label}`)} />
              ))}
            </div>
          ) : null}
        </div>
      ),
    });
  }

  const total = slides.length + 1;

  return (
    <div className="flex flex-col gap-6">
      <section className="paper deck-slide mx-auto flex w-full max-w-[960px] flex-col justify-center overflow-hidden rounded-xl px-[7%] py-[6%] shadow-[0_20px_60px_rgba(0,0,0,.45)]">
        <h1 className="font-heading text-[44px] font-bold leading-tight">{data.startupName}</h1>
        {data.headline ? <p className="mt-4 max-w-[80%] text-[19px] leading-snug">{data.headline}</p> : null}
        <p className="mt-auto pt-6 text-[11px] text-[var(--paper-muted)]">1 / {total}</p>
      </section>
      {slides.map((slide, index) => (
        <section
          key={slide.key}
          className="paper deck-slide mx-auto flex w-full max-w-[960px] flex-col overflow-hidden rounded-xl px-[6%] py-[5%] shadow-[0_20px_60px_rgba(0,0,0,.45)]"
        >
          <h2 className="border-b-2 border-[var(--paper-ink)] pb-2 font-heading text-[26px] font-bold">{slide.title}</h2>
          <div className="mt-5 min-h-0 flex-1">{slide.body}</div>
          <p className="pt-3 text-right text-[11px] text-[var(--paper-muted)]">
            {index + 2} / {total}
          </p>
        </section>
      ))}
    </div>
  );
}

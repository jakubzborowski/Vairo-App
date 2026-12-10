import Link from "next/link";
import { AlertCircle, MessagesSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SectionLabel } from "@/components/ui/module-header";
import { personaAvatarUri } from "@/lib/persona-avatar";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { PERSONA_COLOR_VAR } from "@/types/persona";
import { countDecisions, type SimDecision, type Simulation } from "@/types/simulation";

const DECISION_TONE: Record<SimDecision, string> = {
  buy: "text-[var(--success)] ring-[var(--success)]/30",
  maybe: "text-[var(--text-muted)] ring-white/15",
  no: "text-[var(--danger)] ring-[var(--danger)]/30",
};

/**
 * Wynik symulacji. Liczby są liczbami wirtualnych klientów z tej symulacji
 * („3 z 20”), nigdy „% rynku” — to pierwsze jest prawdą o danych, drugie
 * byłoby wymyśloną metryką (CLAUDE.md, „Każda liczba pochodzi z bazy”).
 * Kolor zawsze idzie ze słowem (docs/design.md).
 */
export async function SimulationResult({ simulation }: { simulation: Simulation }) {
  const t = await getT("simulation");
  const { result } = simulation;
  const all = countDecisions(result.buyers);

  return (
    <div className="flex flex-col gap-8">
      <p className="flex gap-3 rounded-2xl border border-white/[0.08] bg-[var(--surface)] px-4 py-3.5 text-[13.5px] leading-relaxed text-[var(--text-muted)]">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-[var(--text-subtle)]" aria-hidden="true" />
        {t("result.disclaimer")}
      </p>

      <section>
        <h2 className="font-heading text-[22px] font-semibold leading-snug text-white">
          {t("result.headline", { buy: all.buy, total: all.total })}
        </h2>
        <p className="mt-1.5 text-[14px] text-[var(--text-muted)]">
          {t("result.counts", { maybe: all.maybe, no: all.no })}
          {result.failed > 0 ? ` ${t("result.failed", { count: result.failed })}` : ""}
        </p>
      </section>

      {result.summary && (result.summary.risks.length > 0 || result.summary.questions.length > 0) ? (
        <section className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="font-heading text-[16px] font-semibold text-white">{t("result.risks")}</h3>
            <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-[14px] leading-relaxed text-[var(--text-muted)]">
              {result.summary.risks.map((risk) => (
                <li key={risk}>{risk}</li>
              ))}
            </ol>
          </Card>
          <Card className="p-5">
            <h3 className="font-heading text-[16px] font-semibold text-white">{t("result.questions")}</h3>
            <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-[14px] leading-relaxed text-[var(--text-muted)]">
              {result.summary.questions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ol>
            <Link
              href="/app/stage"
              className="mt-4 inline-flex min-h-11 items-center gap-2 text-[13.5px] font-semibold text-white underline decoration-white/25 underline-offset-4 hover:decoration-white sm:min-h-0"
            >
              <MessagesSquare className="size-4" aria-hidden="true" />
              {t("result.toInterviews")}
            </Link>
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-5">
        <SectionLabel>{t("result.byPersona")}</SectionLabel>
        {result.personas.map((persona) => {
          const buyers = result.buyers.filter((b) => b.personaId === persona.id);
          const counts = countDecisions(buyers);
          const accent = PERSONA_COLOR_VAR[persona.color];
          return (
            <Card key={persona.id} className="p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className="flex size-12 items-center justify-center overflow-hidden rounded-full"
                  style={{ background: `color-mix(in oklab, ${accent} 24%, var(--surface-2))` }}
                >
                  {persona.avatarStyle === "initials" ? (
                    <span className="font-heading text-[18px] font-bold text-white">
                      {persona.name.charAt(0).toUpperCase()}
                    </span>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={personaAvatarUri(persona.avatarSeed)} alt="" className="size-full" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading text-[17px] font-semibold text-white">{persona.name}</h3>
                  {persona.role ? <p className="text-[13px] text-[var(--text-subtle)]">{persona.role}</p> : null}
                </div>
                <p className="text-[13.5px] text-[var(--text-muted)]">
                  {t("result.personaCounts", { buy: counts.buy, total: counts.total })}
                </p>
              </div>
              <ul className="mt-4 flex flex-col divide-y divide-white/[0.06]">
                {buyers.map((buyer) => (
                  <li key={`${buyer.personaId}-${buyer.attitude}`} className="flex flex-col gap-1.5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset",
                          DECISION_TONE[buyer.decision]
                        )}
                      >
                        {t(`decision.${buyer.decision}`)}
                      </span>
                      <span className="text-[12.5px] text-[var(--text-subtle)]">
                        {t(`attitude.${buyer.attitude}`)}
                      </span>
                    </div>
                    {buyer.quote ? (
                      <p className="text-[14.5px] font-medium leading-snug text-white">„{buyer.quote}”</p>
                    ) : null}
                    {buyer.objection ? (
                      <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
                        <span className="text-[var(--text-subtle)]">{t("result.objection")} </span>
                        {buyer.objection}
                      </p>
                    ) : null}
                    {buyer.wouldChange ? (
                      <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
                        <span className="text-[var(--text-subtle)]">{t("result.wouldChange")} </span>
                        {buyer.wouldChange}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </section>
    </div>
  );
}

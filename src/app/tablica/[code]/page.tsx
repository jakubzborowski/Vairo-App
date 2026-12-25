import Link from "next/link";
import { headers } from "next/headers";
import { Minutnik } from "@/components/minutnik";
import { Puls } from "@/components/puls";
import { Pionek, Tor } from "@/components/tor";
import { firmName } from "@/lib/gra";
import { CELE } from "@/lib/bilety";
import { GRY, demoDay, lekcjaGry, rynek, slug } from "@/lib/gry";
import { dilemmaFor, eventFor } from "@/lib/market";
import { odmiana, zl } from "@/lib/format";
import { requireBoard } from "@/lib/sesja";

export const metadata = { title: "Tablica" };
export default async function Tablica({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ k?: string }> }) {
  const c = await requireBoard((await params).code, (await searchParams).k);
  const l = lekcjaGry(c.gra, c.round), final12 = demoDay(c.gra, c.round);
  const live = c.phase === "praca";
  const host = (await headers()).get("host") ?? "";
  const market = rynek(c.gra, c.round);
  const ready = c.teams.filter((t) => (market || final12 ? t.savedNow : t.progress === 100)).length;
  const done = c.round === c.ostatnia && c.phase === "wynik";
  const winners = c.teams.filter((t) => t.rank === 1);
  const dilemma = (market ? dilemmaFor(c.round) : null);
  const month = market && c.phase === "wynik" ? [...c.teams].filter((t) => t.months.length).sort((a, b) => b.months.at(-1)!.profit - a.months.at(-1)!.profit) : [];
  return (
    <main id="tresc" className="mx-auto flex min-h-dvh max-w-[1500px] flex-col gap-7 px-5 py-7 sm:px-10">
      <Puls code={c.code} version={c.version} flow={c.flow} />
      {c.phase === "lobby" ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-8">
            <div><h1 className="text-[clamp(2.2rem,5vw,4.5rem)]">Dołączcie do gry</h1><p className="mt-2 text-2xl">Wejdźcie na <strong className="break-all">{host}</strong> i wpiszcie kod:</p></div>
          </div>
          <p className="kratka head num rounded-[14px] border-2 border-ink py-8 text-center text-[clamp(4rem,16vw,14rem)] font-extrabold leading-none tracking-[0.08em]">{c.code}</p>
          <section><h2 className="text-3xl">{c.teams.length === 0 ? "Czekamy na pierwszy zespół" : `${odmiana(c.teams.length, "zespół", "zespoły", "zespołów")} w grze`}</h2>
            <ul className="mt-4 flex flex-wrap gap-x-9 gap-y-4">{c.teams.map((t) => <li key={t.id} className="flex items-center gap-3 text-2xl font-bold"><Pionek name={t.name} color={t.color} size={44} />{t.name}</li>)}</ul></section>
        </>
      ) : (
        <>
          <header className="grid items-start gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <p className="text-xl">{c.gra === "firma" ? l!.part : GRY[c.gra].name}, runda {c.round} z {c.ostatnia}</p>
              <h1 className="mt-1 max-w-[24ch] text-[clamp(2.2rem,4.6vw,4.4rem)]">{done ? (winners.length === 1 && c.showRank ? `Wygrywa zespół ${winners[0].name}` : "Koniec gry. Brawo!") : live ? l!.title : "Wyniki rundy"}</h1>
              <p className="mt-3 max-w-[50ch] text-[clamp(1.2rem,1.8vw,1.7rem)]">{done ? (winners.length === 1 && c.showRank ? (c.gra === "firma" ? `Firma „${firmName(winners[0])}” ma ${winners[0].total} punktów.` : `${winners[0].total} punktów na 100.`) : c.gra === "firma" ? "Każdy zespół przeszedł drogę od problemu do firmy." : l!.summary) : live ? l!.mission : l!.summary}</p>
              {live && <p className="mt-3 max-w-[56ch] text-xl text-soft">Udało się, jeśli {CELE[slug(l!)].udane}.</p>}
            </div>
            {live && <Minutnik steps={l!.steps} startedAt={c.phaseAt} paused={c.paused} big />}
          </header>
          {live && market && (
            <section className={`grid gap-5 ${dilemma ? "md:grid-cols-2" : ""}`}>
              {[eventFor(c.code, c.round), ...(dilemma ? [{ title: `Dylemat: ${dilemma.title}`, text: dilemma.text }] : [])].map((e) => <div key={e.title} className="rounded-[14px] bg-ink p-6 text-white"><h2 className="text-3xl">{e.title}</h2><p className="mt-2 text-xl">{e.text}</p></div>)}
            </section>
          )}
          {live && !final12 && <p className="text-2xl font-bold">{ready === c.teams.length ? "Wszystkie zespoły są gotowe." : `Gotowe zespoły: ${ready} z ${c.teams.length}`}</p>}
          {final12 && (
            <section><h2 className="text-3xl">Prezentacje</h2><ul className="mt-3 flex flex-wrap gap-3">{c.teams.map((t) => <li key={t.id}><Link className="btn text-lg" href={`/tablica/${c.code}/pokaz/${t.id}`}>{firmName(t)}</Link></li>)}</ul></section>
          )}
          {c.gra !== "firma" && c.phase === "wynik" && c.showRank && c.teams.length > 0 && (
            <section className="sheet p-6"><h2 className="text-3xl">Decyzje w tej rundzie</h2>
              <ul className="num mt-3 grid gap-x-12 gap-y-1 text-xl md:grid-cols-2">{c.teams.map((t) => { const w = t.skutki.at(-1); return w && <li key={t.id} className="flex justify-between gap-4 border-b border-line py-1.5"><span className="min-w-0 break-words font-bold">{t.name}</span><span className="shrink-0">{w.pkt} z {w.max} pkt{c.gra === "pieniadze" && <>, konto <span className={`font-bold ${w.konto < 0 ? "text-bad" : ""}`}>{zl(w.konto)}</span></>}</span></li>; })}</ul></section>
          )}
          {month.length > 0 && c.showRank && (
            <section className="sheet p-6"><h2 className="text-3xl">Miesiąc {c.round - 4}</h2>
              <ul className="num mt-3 grid gap-x-12 gap-y-1 text-xl md:grid-cols-2">{month.map((t) => { const m = t.months.at(-1)!; return <li key={t.id} className="flex justify-between gap-4 border-b border-line py-1.5"><span className="min-w-0 break-words font-bold">{firmName(t)}</span><span className="shrink-0">cena {zl(m.decision.price)}, {m.sold} sprz., <span className={`font-bold ${m.profit >= 0 ? "text-good" : "text-bad"}`}>{zl(m.profit)}</span></span></li>; })}</ul></section>
          )}
          <Tor teams={c.teams} big={c.teams.length <= 4} showPoints={c.showRank} />
          <ol aria-label="Rundy" className={`mt-auto grid gap-1 ${c.ostatnia === 12 ? "grid-cols-6 lg:grid-cols-12" : c.ostatnia === 6 ? "grid-cols-3 lg:grid-cols-6" : "grid-cols-2 lg:grid-cols-4"}`}>
            {GRY[c.gra].lekcje.map((x) => <li key={x.n} aria-current={x.n === c.round ? "step" : undefined} className={`border-t-4 pt-1 text-sm leading-tight ${x.n === c.round ? "border-vairo font-bold" : x.n < c.round ? "border-ink" : "border-line text-soft"}`}>{x.n}. {x.title}</li>)}
          </ol>
        </>
      )}
    </main>
  );
}

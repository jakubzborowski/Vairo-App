import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Glosy } from "@/components/glosy";
import { Miesiac, Wykres } from "@/components/miesiac";
import { Praca } from "@/components/praca";
import { Puls } from "@/components/puls";
import { Rynek } from "@/components/rynek";
import { Pionek } from "@/components/tor";
import { wersjaWpisu, zamknieteDecyzje, znacznikZespolu, canEdit, firmName, getTeam, viewClass, votesNeeded, votesOf } from "@/lib/gra";
import { GRY, demoDay, lekcjaGry, rynek, slug } from "@/lib/gry";
import { Konto, Skutki } from "@/components/skutki";
import { START, eventFor, type Decision } from "@/lib/market";
import { kartyPitchu } from "@/lib/opis";
import { ProstyJezyk } from "@/components/latwe";
import { latwiej } from "@/lib/gry/latwe";
import { prosto, slowa as slowaLekcji } from "@/lib/slowa";
import { SPRAWDZONY, UKR } from "@/lib/ukrainski";
import { lessonPoints } from "@/lib/punkty";

export const metadata = { title: "Gra" };
export default async function Gra({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ r?: string }> }) {
  await connection();
  const { key } = await params;
  const found = getTeam(key);
  if (!found) notFound();
  const c = viewClass(found.row);
  const t = c.teams.find((x) => x.id === found.team.id)!;
  const asked = Number((await searchParams).r);
  const view = Number.isInteger(asked) && asked >= 1 && asked <= c.round ? asked : c.round;
  const l = lekcjaGry(c.gra, view);
  const isMarket = (n: number) => rynek(c.gra, n);
  const wynik = c.phase === "praca" && view === c.round ? undefined : t.skutki.find((w) => w.round === view);
  const slowa = l ? slowaLekcji(l) : [];
  const live = c.phase === "praca" && view === c.round;
  const month = t.months.find((m) => m.round === view);
  const sent = Object.keys(t.reviews).map(Number).filter((n) => !t.reviews[n].fixed && n !== view);
  const before = t.months.filter((m) => m.round < view).at(-1);

  return (
    <ProstyJezyk on={c.proste}><main id="tresc" className="mx-auto max-w-5xl px-4 pt-5">
      <Puls code={c.code} version={c.version} flow={c.flow} teamKey={key} praca={znacznikZespolu(t.id)} />
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b-2 border-ink pb-3">
        <p className="flex min-w-0 items-center gap-3"><Pionek name={t.name} color={t.color} size={30} /><span className="head min-w-0 break-words text-xl font-bold">{t.name}</span></p>
        <p className="num">Numer zespołu: <strong>{t.pin}</strong>{c.round > 0 && c.showRank && <span className="ml-5 font-bold">{t.total} pkt</span>}</p>
      </header>
      {c.round > 0 && (
        <nav aria-label="Rundy" className="mt-3 flex flex-wrap gap-1.5">
          {GRY[c.gra].lekcje.map((x) => x.n <= c.round
            ? <Link key={x.n} href={x.n === c.round ? `/gra/${key}` : `/gra/${key}?r=${x.n}`} aria-current={x.n === view ? "page" : undefined} title={x.title} aria-label={`Runda ${x.n}: ${x.title}`} className={`num grid size-11 place-items-center rounded-lg border-2 font-bold ${x.n === view ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>{x.n}</Link>
            : <span key={x.n} title={x.title} className="num grid size-11 place-items-center rounded-lg border-2 border-dashed border-line text-soft">{x.n}</span>)}
        </nav>
      )}
      {sent.map((n) => <p key={n} className="mt-4 rounded-[10px] border-2 border-bad bg-white p-4 font-bold">Nauczyciel prosi o poprawkę w rundzie {n}. <Link className="link" href={`/gra/${key}?r=${n}`}>Popraw teraz</Link></p>)}

      {!l ? (
        <section className="py-14 text-center">
          <h1 className="text-5xl">Jesteście w grze</h1>
          <p className="mx-auto mt-3 max-w-[44ch] text-xl">Zapiszcie numer zespołu: <strong className="num">{t.pin}</strong>. Z nim wrócicie do gry na innym komputerze.</p>
          <p className="mt-6 text-soft">Pierwsza runda pojawi się tu sama, gdy zacznie się lekcja.</p>
        </section>
      ) : (
        <>
          <div className="py-7">
            <p className="text-soft">{live ? `Runda ${view} z ${c.ostatnia}` : view < c.round ? `Runda ${view}, zakończona` : `Wyniki rundy ${view}`}</p>
            <h1 className="mt-1 text-[clamp(2.1rem,5.5vw,3.6rem)]">{l.title}</h1>
            <p className="mt-2 max-w-[60ch] text-xl">{live ? (c.proste ? prosto(l) : l.mission) : l.summary}</p>
            {live && !c.proste && <p className="mt-2 hidden max-w-[65ch] text-soft sm:block">{l.why}</p>}
            {!live && <p className="mt-3"><Link className="link" href={`/druk/nauka/${slug(l)}`}>Co warto zapamiętać z tej lekcji</Link></p>}
            {slowa.length > 0 && <details open={c.proste || c.ukr} className="mt-3 max-w-[65ch]"><summary className="link w-fit">Słowniczek</summary><dl className="mt-2 flex flex-col gap-1.5">{slowa.map((x) => <div key={x.slowo}><dt className="inline font-bold">{x.slowo}: </dt><dd className="inline">{x.opis}</dd>{c.ukr && UKR[x.opis] && <dd lang="uk" className="border-l-4 border-line pl-3"><strong>{UKR[x.opis][0]}:</strong> {UKR[x.opis][1]}</dd>}</div>)}</dl>{c.ukr && !SPRAWDZONY && <p className="mt-2 text-soft">Tłumaczenie robocze. Jeśli widzicie błąd, powiedzcie nauczycielowi.</p>}</details>}
          </div>

          {isMarket(view) && (live ? (
            <Rynek key={view} wersja={wersjaWpisu(t.id, view)} branzowa={c.szkola === "branzowa"} teamKey={key} round={view} bizId={t.bizId} saved={(t.entries[view] as unknown as Decision | undefined) ?? null} previous={before?.decision ?? null} state={before?.after ?? START} event={eventFor(c.code, view)} evidence={t.evidence} months={t.months.filter((m) => m.round < view)} />
          ) : month && t.bizId ? <div className="flex flex-col gap-6 pb-12"><Miesiac r={month} bizId={t.bizId} cel={Number(t.months[0]?.decision.misja?.cel) || 0} /><Wykres months={t.months.filter((m) => m.round <= view)} /></div> : <p className="sheet mb-12 p-5">Nie wybraliście jeszcze typu firmy, więc ten miesiąc przepadł. Wybierzecie go na początku następnej rundy.</p>)}

          {l.blocks && (() => {
            const review = t.reviews[view];
            const editable = canEdit(c, view, !!review);
            const form = <Praca key={`${view}-${editable}`} teamKey={key} wersja={wersjaWpisu(t.id, view)} lesson={{ ...(c.proste && l.kroki ? { ...l, kroki: latwiej(l.kroki) } : l), steps: [], stuck: "", prepare: "", why: "" }} initial={t.entries[view] ?? {}} editable={editable} extra={{ entries: t.entries, karty: c.gra === "firma" && view === 11 ? kartyPitchu(t) : [], months: t.months, bizId: t.bizId, branzowa: c.szkola === "branzowa", zamkniete: zamknieteDecyzje(found.row, view, t.entries[view]) }} note={review?.note} fixed={!!review?.fixed} />;
            return (
              <>
                {!live && view === c.round && <p className="mb-6 rounded-[14px] bg-ink p-5 text-xl text-white">Za tę rundę macie <strong className="num">{review ? 0 : lessonPoints(l, t.entries[view] ?? {})} pkt</strong>{c.gra !== "firma" && ` za zadania${wynik ? ` i ${wynik.pkt} pkt za decyzje` : ""}`}.{c.gra === "firma" && view <= 4 && " Brakujące wpisy możecie uzupełnić do wejścia na rynek w rundzie 5."}</p>}
                {wynik && <div className="mb-10 flex flex-col gap-6"><Skutki gra={c.gra} w={c.proste ? latwiej(wynik) : wynik} />{c.gra === "pieniadze" && view === c.ostatnia && <Konto wyniki={t.skutki} />}</div>}
                {form}
              </>
            );
          })()}

          {c.gra !== "firma" && !live && view === c.ostatnia && (
            <section className="sheet mb-12 p-6">
              <h2 className="text-2xl">Koniec gry „{GRY[c.gra].name}”</h2>
              {c.showRank && <p className="num mt-2 text-lg">Razem {t.total} pkt: zadania {t.evidence} z 70, decyzje {t.market} z 30.</p>}
              <p className="mt-3 max-w-[60ch]">{c.gra === "pieniadze" ? "Kwota na koncie Mai zależy też od losu. Ważniejsze jest to, czy decyzja miała sens, zanim było wiadomo, co się stanie. To gra, a nie porada finansowa." : "Kuba jest zmyślony, a skutki w grze są uproszczone. Wasze plany zostają na Waszych kartkach."}</p>
            </section>
          )}
          {demoDay(c.gra, view) && (live ? (
            <div className="pb-12"><Glosy key={votesOf(t.id).join()} teamKey={key} need={votesNeeded(c.teams.length - 1)} initial={votesOf(t.id)} others={c.teams.filter((o) => o.id !== t.id).map((o) => ({ id: o.id, name: o.name, firm: firmName(o) }))} /></div>
          ) : (
            <section className="sheet mb-12 p-6">
              {c.showRank && <p className="head num text-6xl font-extrabold">{t.total} pkt</p>}
              <h2 className="mt-2 text-2xl">{c.showRank ? `Miejsce ${t.rank} z ${c.teams.length}` : "Gratulacje, macie za sobą całą grę"}</h2>
              {c.showRank && <p className="num mt-2 text-lg">Dowody {t.evidence} z 40, rynek {t.market} z 40, finał {t.final} z 20.</p>}
              <p className="mt-4 max-w-[60ch]">Wynik na rynku pochodzi z uproszczonej gry. Nie mówi, czy Wasz pomysł sprzedałby się naprawdę. O tym więcej wiedzą ludzie, z którymi rozmawialiście.</p>
            </section>
          ))}
        </>
      )}
    </main></ProstyJezyk>
  );
}

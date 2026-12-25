import Link from "next/link";
import { DoPoprawy, Ruch, UsunKlase, UsunZespol, Ustawienia } from "@/components/formularze";
import { Minutnik, Scenariusz } from "@/components/minutnik";
import { Odpowiedzi } from "@/components/odpowiedzi";
import { Puls } from "@/components/puls";
import { Pionek } from "@/components/tor";
import { wniosek } from "@/components/miesiac";
import { firmName, type ClassView, type TeamView } from "@/lib/gra";
import { GRY, demoDay, lekcjaGry, rynek, slug } from "@/lib/gry";
import { BIZ, dilemmaFor, type Decision } from "@/lib/market";
import { kartyPitchu } from "@/lib/opis";
import { sygnaly } from "@/lib/walidacja";
import { lessonPoints } from "@/lib/punkty";
import { SZYBCY } from "@/lib/bilety";
import { usunieSie } from "@/lib/porzadki";
import { data, odmiana, zl } from "@/lib/format";
import { requireClass } from "@/lib/sesja";

export const metadata = { title: "Prowadzenie lekcji" };

function status(c: ClassView, t: TeamView): { label: string; tone: string } {
  const r = t.reviews[c.round];
  if (r) return r.fixed ? { label: "Poprawili, sprawdź", tone: "text-good" } : { label: "Poprawiają", tone: "text-bad" };
  if (c.phase !== "praca") return { label: `${t.total} pkt`, tone: "" };
  if (demoDay(c.gra, c.round)) return t.savedNow ? { label: "Głosy oddane", tone: "text-good" } : { label: "Jeszcze nie głosowali", tone: "text-soft" };
  if (rynek(c.gra, c.round)) return t.savedNow && dilemmaFor(c.round) && !t.entries[c.round].choice ? { label: "Brakuje dylematu", tone: "text-bad" } : t.savedNow ? { label: "Decyzja zapisana", tone: "text-good" } : { label: "Bez decyzji", tone: "text-bad" };
  if (t.progress === 100) return { label: "Komplet", tone: "text-good" };
  return t.progress === 0 ? { label: "Jeszcze nic nie wpisali", tone: "text-bad" } : { label: `Gotowe w ${t.progress}%`, tone: "" };
}

export default async function Lekcja({ params }: { params: Promise<{ code: string }> }) {
  const c = await requireClass((await params).code);
  const isMarket = (n: number) => rynek(c.gra, n);
  const l = lekcjaGry(c.gra, c.round);
  const next = lekcjaGry(c.gra, c.round + 1);
  const shown = c.phase === "praca" ? l : next ?? l;
  const live = c.phase === "praca";
  // Po zakończeniu rundy lekcja jeszcze trwa: omówienie i bilet zostają na wierzchu, plan następnej jest zwinięty.
  const wyniki = l && c.phase === "wynik" ? l.steps.findIndex((s) => s.todo.includes("Zakończ rundę")) : -1;
  const reszta = l && c.phase === "wynik" ? l.steps.slice(wyniki >= 0 ? wyniki : -1) : [];
  const ready = c.teams.filter((t) => (isMarket(c.round) || demoDay(c.gra, c.round) ? t.savedNow : t.progress === 100)).length;
  const teams = live ? [...c.teams].sort((a, b) => a.progress - b.progress || a.id - b.id) : [...c.teams].sort((a, b) => a.rank - b.rank || a.id - b.id);
  const done = c.round === c.ostatnia && c.phase === "wynik";

  return (
    <main id="tresc" className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-8">
      <Puls code={c.code} version={c.version} flow={c.flow} />
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <p><Link href="/nauczyciel" className="link">Klasy</Link><span className="head ml-4 text-xl font-bold">{c.name}</span><span className="ml-3 text-soft">{GRY[c.gra].name}</span></p>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a className="link" href={`/tablica/${c.code}?k=${c.tablica}`} target="_blank" rel="noreferrer">Tablica na rzutnik</a>
          <Link className="link" href={`/nauczyciel/${c.code}/raport`}>Raport</Link>
          <a className="link" href={`/nauczyciel/${c.code}/arkusz`}>Punkty do arkusza</a>
          <Link className="link" href={`/nauczyciel/${c.code}/certyfikaty`}>Certyfikaty</Link>
          <Link className="link" href={`/program?gra=${c.gra}`}>Materiały</Link>
        </nav>
      </header>

      <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="flex min-w-0 flex-col gap-7">
          <section className="rounded-[14px] bg-ink p-6 text-white">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-xl">
                <p>{live ? `Lekcja ${c.round} z ${c.ostatnia} trwa` : done ? "Gra zakończona" : c.round === 0 ? "Przed pierwszą lekcją" : `Lekcja ${c.round} zakończona`}</p>
                <h1 className="mt-1 text-4xl">{live ? l!.title : done ? "Rozdaj certyfikaty i zapisz raport" : c.round === 0 ? "Zaproś zespoły" : `Następna: ${next!.title}`}</h1>
                <p className="mt-2 text-lg">{live ? l!.mission : done ? "Dane klasy możesz usunąć na dole tej strony, gdy nie będą już potrzebne." : c.round === 0 ? "Otwórz tablicę na rzutniku. Zespoły wpisują kod na stronie głównej." : next!.mission}</p>
              </div>
              {live ? <Minutnik steps={l!.steps} startedAt={c.phaseAt} paused={c.paused} /> : c.round === 0 && <p className="head num text-5xl font-extrabold tracking-[0.1em]">{c.code}</p>}
            </div>
          </section>

          <div className="flex flex-wrap items-start gap-3">
            {live && <Ruch code={c.code} what="koniec" main confirm={ready < c.teams.length ? `Gotowe ${odmiana(ready, "zespół", "zespoły", "zespołów")} z ${c.teams.length}. ${isMarket(c.round) ? "Pozostałym gra powtórzy poprzednie decyzje." : c.gra === "firma" ? "Pozostali nie dostaną punktów za brakujące wpisy." : "Brakujących decyzji nie da się potem uzupełnić."} Zakończyć?` : undefined}>Zakończ rundę i pokaż wyniki</Ruch>}
            {live && <Ruch code={c.code} what="pauza">{c.paused ? "Wznów czas" : "Zatrzymaj czas"}</Ruch>}
            {!live && next && <Ruch code={c.code} what="start" main>Zacznij lekcję {next.n}</Ruch>}
            {c.phase !== "lobby" && <Ruch code={c.code} what="cofnij" confirm={live ? "Lekcja wróci do stanu sprzed rozpoczęcia. Odpowiedzi zespołów zostaną zapisane." : "Runda otworzy się ponownie i zespoły będą mogły poprawić odpowiedzi."}>{live ? "Cofnij rozpoczęcie" : "Otwórz rundę ponownie"}</Ruch>}
          </div>

          <section aria-labelledby="zespoly">
            <h2 id="zespoly" className="text-2xl">Zespoły</h2>
            {c.teams.length === 0 ? (
              <p className="sheet mt-3 p-5">Nikt jeszcze nie dołączył. Zespoły pojawią się tu same, gdy wpiszą kod <strong className="num">{c.code}</strong>.</p>
            ) : (
              <ul className="sheet mt-3 divide-y divide-line">
                {teams.map((t) => {
                  const s = status(c, t);
                  const m = t.months.at(-1);
                  const ask = c.gra === "firma" ? sygnaly(t.entries, c.round) : [];
                  const d = t.entries[c.round] as unknown as Decision | undefined;
                  return (
                    <li key={t.id}>
                      <details>
                        <summary className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3">
                          <Pionek name={t.name} color={t.color} size={28} />
                          <span className="min-w-0"><span className="block break-words font-bold">{t.name}</span><span className="block break-words text-soft">{c.round >= 3 && firmName(t) !== t.name ? `Firma: ${firmName(t)}` : odmiana(t.size, "osoba", "osoby", "osób")}{ask.length > 0 && c.round <= 5 && <span className="font-bold text-ink">. Warto o coś zapytać</span>}</span></span>
                          <span className={`num text-right font-bold ${s.tone}`}>{s.label}</span>
                        </summary>
                        <div className="flex flex-col gap-5 border-t border-line bg-paper px-5 py-5">
                          <p className="num">Numer do powrotu do gry: <strong>{t.pin}</strong>. Punkty: {[t.evidence, t.market, t.final].slice(0, GRY[c.gra].punkty.length).map((x, i) => `${GRY[c.gra].punkty[i][0].toLowerCase()} ${x}`).join(", ")}.</p>
                          {ask.length > 0 && <div className="border-l-4 border-vairo pl-3"><p className="font-bold">O co warto zapytać</p>{ask.map((q) => <p key={q}>{q}</p>)}</div>}
                          {live && isMarket(c.round) && d && <p className="num">Decyzja: cena {zl(d.price)}, reklama {zl(d.ads)}, jakość {zl(d.quality)}, {odmiana(d.people, "osoba", "osoby", "osób")}.{d.misja?.haslo && ` Hasło: „${d.misja.haslo}”.`}</p>}
                          {m && t.bizId && <p className="num">{BIZ[t.bizId].name}, miesiąc {m.round - 4}: cena {zl(m.decision.price)}, reklama {zl(m.decision.ads)}, ludzie {m.decision.people}, {m.sold} sprzedaży z {m.demand} chętnych, {m.profit >= 0 ? "zysk" : "strata"} {zl(Math.abs(m.profit))}, na koncie {zl(m.after.cash)}. {wniosek(m, t.bizId)}</p>}
                          {t.skutki.length > 0 && !live && <p className="num"><span className="font-bold">Decyzje w lekcji {c.round}:</span> {t.skutki.at(-1)!.zdarzenia.map((z) => z.t).join(", ")}. {t.skutki.at(-1)!.pkt} z {t.skutki.at(-1)!.max} pkt.{c.gra === "pieniadze" && ` Konto Mai: ${zl(t.skutki.at(-1)!.konto)}.`}</p>}
                          {GRY[c.gra].lekcje.filter((x) => x.blocks && x.n <= c.round).reverse().map((x) => (
                            <details key={x.n} open={x.n === c.round}>
                              <summary className="cursor-pointer font-bold">Lekcja {x.n}: {x.title} ({t.reviews[x.n] ? 0 : lessonPoints(x, t.entries[x.n] ?? {})} pkt)</summary>
                              <div className="mt-3 flex flex-col gap-4 pl-4"><Odpowiedzi lesson={x} entries={t.entries} karty={c.gra === "firma" && x.n === 11 ? kartyPitchu(t) : []} />
                                {!t.entries[x.n] && <p className="text-soft">Zespół nic tu nie wpisał. Możesz otworzyć mu tę rundę, wysyłając krótką wiadomość.{x.kroki && " Uzupełni zadania, ale nie decyzje, bo ich skutki już widać."}</p>}
                                {<DoPoprawy code={c.code} teamId={t.id} round={x.n} state={t.reviews[x.n] ? (t.reviews[x.n].fixed ? "poprawione" : "odeslane") : "ok"} />}
                              </div>
                            </details>
                          ))}
                          <UsunZespol code={c.code} teamId={t.id} name={t.name} />
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {(reszta.length > 0 || (shown && !done)) && (
          <aside className="flex flex-col gap-6">
            {reszta.length > 0 && <section className="sheet overflow-hidden" aria-labelledby="reszta">
              <div className="px-5 pb-4 pt-5"><h2 id="reszta" className="text-2xl">Dokończ lekcję {l!.n}</h2></div>
              <Scenariusz steps={reszta} startedAt={0} live={false} />
              <p className="flex flex-wrap gap-x-5 gap-y-2 border-t border-line px-5 py-4"><Link className="link" href={`/druk/bilet/${slug(l!)}`}>{demoDay(c.gra, l!.n) ? "Samoocena" : `Bilet wyjścia ${l!.n}`}</Link><Link className="link" href={`/druk/nauka/${slug(l!)}`}>Co warto zapamiętać {l!.n}</Link><Link className="link" href={`/druk/ankieta/${slug(l!)}`}>Ankieta po lekcji</Link></p>
            </section>}
            {shown && !done && <>
            {c.round === 0 && <section className="rounded-[14px] border-2 border-vairo bg-white p-5"><h2 className="text-xl">Prowadzisz pierwszy raz?</h2><p className="mt-1"><Link className="link" href="/druk/start">Twoja pierwsza lekcja, krok po kroku</Link>. Jedna strona, dwie minuty czytania.</p></section>}
            <section className="sheet overflow-hidden" aria-labelledby="scen">
              <div className="px-5 pb-4 pt-5"><h2 id="scen" className="text-2xl">{live ? "Co teraz" : `Plan lekcji ${shown.n}`}</h2><p className="mt-1 text-soft">{live ? "Pogrubione zdania możesz przeczytać na głos." : `Przygotuj: ${shown.prepare}`}</p></div>
              {live || reszta.length === 0 ? <Scenariusz steps={shown.steps} startedAt={c.phaseAt} live={live} paused={c.paused} /> : <details className="border-t border-line"><summary className="cursor-pointer px-5 py-4 font-bold">Pokaż przebieg</summary><Scenariusz steps={shown.steps} startedAt={0} live={false} /></details>}
            </section>
            {live && <section className="rounded-[14px] border-2 border-vairo bg-white p-5"><h2 className="text-xl">Gdy zespół utknie</h2><p className="mt-1">{shown.stuck}</p>{SZYBCY[slug(shown)] && <><h2 className="mt-4 text-xl">Gdy zespół skończył</h2><p className="mt-1">{SZYBCY[slug(shown)]}</p></>}{c.gra !== "firma" && <><h2 className="mt-4 text-xl">Gdy ktoś był nieobecny</h2><p className="mt-1">Zespół w dwie minuty opowiada, co zdecydował. Potem ta osoba czyta w domu stronę „Co warto zapamiętać”.</p></>}</section>}
            <p className="flex flex-wrap gap-x-5 gap-y-2"><Link className="link" href={`/druk/karta/${slug(shown)}`}>Karta pracy {shown.n}</Link><Link className="link" href={`/druk/bilet/${slug(shown)}`}>{demoDay(c.gra, shown.n) ? "Samoocena" : "Bilet wyjścia"}</Link><Link className="link" href={`/druk/scenariusz/${slug(shown)}`}>Scenariusz do druku</Link><Link className="link" href={`/druk/nauka/${slug(shown)}`}>Co warto zapamiętać</Link><Link className="link" href="/druk/ocenianie">Ocenianie</Link></p></>}
          </aside>
        )}
      </div>

      <details className="mt-14 border-t border-line pt-5">
        <summary className="cursor-pointer font-bold">Ustawienia klasy</summary>
        <div className="mt-5 flex flex-col items-start gap-8">
          <div><p className="mb-2">{c.showRank ? "Tablica pokazuje punkty i miejsca zespołów." : "Punkty i miejsca są ukryte na tablicy i u zespołów."}</p><Ruch code={c.code} what="ranking">{c.showRank ? "Ukryj ranking" : "Pokaż ranking"}</Ruch></div>
          <Ustawienia code={c.code} szkola={c.szkola} zawod={c.zawod} proste={c.proste} ukr={c.ukr} />
          <p><Link className="link" href="/druk/slowniczek">Słowniczek polsko-ukraiński do druku</Link></p>
          <div><h3 className="mb-2 text-xl">Usuwanie danych</h3><p className="mb-3 max-w-md">Jeśli nikt nie otworzy tej klasy, zniknie sama {data(usunieSie(c.id))}. Każde użycie przesuwa tę datę.</p><UsunKlase code={c.code} /></div>
        </div>
      </details>
    </main>
  );
}

"use client";

import { T } from "./latwe";
import { useCallback, useId, useState } from "react";
import { zapiszDecyzje } from "@/app/akcje";
import { ODSETKI, BIZ, tempo, MAX_PEOPLE, MAX_SPEND, PRICE_RANGE, budgetFor, defaultDecision, isBiz, dilemmaFor, forecast, normalizeDecision, misjaDone, misja2Done, rachunki, kupiony, type BizId, type Decision, type FirmState, type MarketEvent, type Misja, type MonthResult } from "@/lib/market";
import { zl } from "@/lib/format";
import { Kroki, type Krok } from "./pola";
import { MISJE, MISJE2, Misja2, MisjaRundy } from "./rundy/misje";
import { Stan, useAutosave } from "./zapis";

function Suwak({ label, hint, value, min, max, step, unit, onChange }: { label: string; hint: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v))));
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div><label htmlFor={id} className="head text-lg font-bold">{label}</label><p id={`${id}h`} className="text-soft">{hint}</p></div>
        <span className="flex shrink-0 items-center gap-2">
          <input aria-label={`${label}, wpisz liczbę`} inputMode="numeric" value={draft ?? value} onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 6))} onBlur={() => { if (draft) commit(Number(draft)); setDraft(null); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className="field num w-24 text-right font-bold" />
          <span className="w-7">{unit}</span>
        </span>
      </div>
      <input id={id} aria-describedby={`${id}h`} type="range" min={min} max={max} step={step} value={value} onChange={(e) => commit(Number(e.target.value))} />
    </div>
  );
}

export function Rynek({ teamKey, round, bizId: savedBiz, saved, previous, state, event, evidence, months, branzowa, wersja }: {
  wersja: number;
  branzowa: boolean;
  months: MonthResult[];
  teamKey: string; round: number; bizId: BizId | null; saved: Decision | null; previous: Decision | null; state: FirmState; event: MarketEvent; evidence: number;
}) {
  const [bizId, setBiz] = useState<BizId | null>(savedBiz);
  const biz = bizId ? BIZ[bizId] : null;
  const [d, setD] = useState<Decision | null>(() => saved ?? (biz ? (previous ? { ...previous, choice: null, misja: {} } : defaultDecision(biz)) : null));
  const [confirmed, setConfirmed] = useState(!!saved);
  const send = useCallback((v: Decision & { biz: BizId }, base: unknown) => zapiszDecyzje(teamKey, round, v, base), [teamKey, round]);
  const { status, save } = useAutosave<Decision & { biz: BizId }>(send, d ? { ...d, biz: savedBiz } : {}, (x) => { setD(x as unknown as Decision); if (isBiz(x.biz)) setBiz(x.biz); setConfirmed(true); }, 1000, { dane: saved && { ...saved, biz: (saved as Decision & { biz?: BizId }).biz ?? savedBiz }, wersja });

  const pick = (id: BizId) => { const next = defaultDecision(BIZ[id]); setBiz(id); setD(next); setConfirmed(true); save({ ...next, biz: id }); };
  const change = (patch: Partial<Decision>) => {
    if (!biz || !d || !bizId) return;
    const next = normalizeDecision(biz, { ...d, ...patch }, state.cash);
    setD(next); setConfirmed(true); save({ ...next, biz: bizId });
  };
  const dilemma = dilemmaFor(round);
  const m8 = round === 8 ? d?.misja : months.find((m) => m.round === 8)?.decision.misja;
  const l8 = months.find((m) => m.round === 7);
  const progPoliczony = !!l8 && misjaDone(8, m8, l8);
  const now = biz && d ? normalizeDecision(biz, d, state.cash) : null;
  const wageNow = biz ? Math.round(biz.wage * (event.wage ?? 1)) : 0;
  const bonus = round >= 8 && progPoliczony;
  const f = biz && now ? forecast(biz, state, now, event, round, evidence, bonus, teamKey) : null;
  const cel = Number((round === 5 ? d : months.find((m) => m.round === 5)?.decision)?.misja?.cel) || 0;
  const fixed = biz ? rachunki(biz, round === 7 && kupiony(d?.misja?.finanse) ? d?.misja?.finanse : state.finanse) : 0;
  const reserve = biz && now && f ? Math.min(f.high, f.capacity) * (now.price - biz.varCost * (event.varCost ?? 1)) - now.people * wageNow - fixed - now.ads - now.quality : 0;
  const wage = biz ? Math.round(biz.wage * (event.wage ?? 1)) : 0;
  const budget = budgetFor(state.cash);

  const misja = d?.misja ?? {};
  const putMisja = (m: Misja, more: Partial<Decision> = {}) => change({ ...more, misja: { ...misja, ...m } });
  const steps: Krok[] = [];
  if (round === 5 || !savedBiz) steps.push({ title: "Typ firmy", done: !!bizId, el: <fieldset>
          <legend className="head text-2xl font-bold">Jaki typ firmy prowadzicie?</legend>
          <p className="text-soft"><T>Wybierzcie najbliższy Waszemu pomysłowi albo zawodowi. Zasady są równe, różni się skala: mało drogich napraw albo dużo tanich rachunków. Potem typu nie da się zmienić.</T></p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.values(BIZ).map((b) => (
              <label key={b.id} className={`cursor-pointer rounded-[14px] border-2 p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink ${bizId === b.id ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
                <input type="radio" name="typ" className="sr-only" checked={bizId === b.id} onChange={() => pick(b.id)} />
                <span className="head block text-xl font-bold">{b.name}</span>
                <span className="block">{b.examples}</span>
                <span className="num mt-2 block">Typowa cena: {zl(b.price)}</span>
              </label>
            ))}
          </div>
        </fieldset> });
  steps.push({ title: MISJE[round], done: misjaDone(round, misja, months.at(-1)), el: biz && d ? <MisjaRundy round={round} biz={biz} d={d} state={state} event={event} evidence={evidence} months={months} branzowa={branzowa} put={putMisja} /> : <p className="sheet p-5">Najpierw wybierzcie typ firmy.</p> });
  if (MISJE2[round] && biz && d) steps.push({ title: MISJE2[round], done: misja2Done(round, misja), el: <Misja2 round={round} biz={biz} d={d} state={state} event={event} evidence={evidence} months={months} branzowa={branzowa} put={putMisja} /> });
  if (dilemma && biz && d) steps.push({ title: "Dylemat", done: !!d.choice, el: <fieldset className="sheet p-5 sm:p-6">
          <legend className="sr-only">Dylemat: {dilemma.title}</legend>
          <h2 className="text-2xl">Dylemat: {dilemma.title}</h2>
          <p className="mt-1"><T>{dilemma.text}</T></p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(["a", "b"] as const).map((k) => (
              <label key={k} className={`cursor-pointer rounded-[10px] border-2 p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink ${d.choice === k ? "border-ink bg-tint" : "border-line"}`}>
                <input type="radio" name="dylemat" className="mr-2 size-4 accent-[var(--ink)]" checked={d.choice === k} onChange={() => change({ choice: k })} />
                <span className="font-bold">{dilemma[k].label}</span>
                <span className="mt-1 block text-soft">{dilemma[k].now} Reszta okaże się na koniec miesiąca.</span>
              </label>
            ))}
          </div>
        </fieldset> });
  steps.push({ title: "Decyzje", done: confirmed && !!saved, el: biz && now && f ? <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
          <section className="sheet flex flex-col gap-6 p-5 sm:p-6">
            <h2 className="text-2xl">Decyzje na ten miesiąc</h2>
            <Suwak label="Cena" hint={`Za jedną sprzedaż (${biz.unit}). Typowa: ${zl(biz.price)}.`} value={now.price} {...PRICE_RANGE(biz)} step={1} unit="zł" onChange={(v) => change({ price: v })} />
            <Suwak label="Ludzie" hint={`Jedna osoba obsłuży ${Math.round(biz.capacity * tempo((round === 7 && misja.szkolenie && misja.szkolenie !== "brak" ? misja.szkolenie : state.szkolenie)))} klientów i kosztuje ${zl(wage)}.`} value={now.people} min={1} max={MAX_PEOPLE} step={1} unit="os." onChange={(v) => change({ people: v })} />
            {round === 5 ? <details className="border-t border-line pt-4"><summary className="link w-fit">Więcej decyzji: reklama i jakość</summary><p className="mt-2 text-soft">Reklamą zajmiecie się w następnej rundzie. Na początek wystarczą cena i ludzie.</p><div className="mt-4 flex flex-col gap-6">
            <Suwak label="Reklama" hint="Przyciąga klientów w tym miesiącu." value={now.ads} min={0} max={Math.min(MAX_SPEND, budget)} step={100} unit="zł" onChange={(v) => change({ ads: v })} />
            <Suwak label={biz.qualityLabel} hint="Podnosi jakość na dłużej i poprawia opinię." value={now.quality} min={0} max={Math.min(MAX_SPEND, budget - now.ads)} step={100} unit="zł" onChange={(v) => change({ quality: v })} />
            </div></details> : <>
            <Suwak label="Reklama" hint="Przyciąga klientów w tym miesiącu." value={now.ads} min={0} max={Math.min(MAX_SPEND, budget)} step={100} unit="zł" onChange={(v) => change({ ads: v })} />
            <Suwak label={biz.qualityLabel} hint="Podnosi jakość na dłużej i poprawia opinię." value={now.quality} min={0} max={Math.min(MAX_SPEND, budget - now.ads)} step={100} unit="zł" onChange={(v) => change({ quality: v })} />
            </>}
          </section>
          <aside className="flex flex-col gap-4 lg:sticky lg:top-4" aria-live="polite">
            <div className="rounded-[14px] bg-ink p-5 text-white">
              <h2 className="text-xl">Prognoza</h2>
              <p className="head num mt-2 text-3xl font-bold">{f.low}–{f.high}</p>
              <p>klientów, z dokładnością do {f.err}%</p>
              <p className="num mt-3 border-t border-white/30 pt-3">Obsłużycie najwyżej <strong>{f.capacity}</strong>.{f.low > f.capacity ? " Zabraknie ludzi." : f.high < f.capacity * 0.6 ? " Część osób nie będzie miała pracy." : ""}</p>
              {reserve < -3000 && <p className="mt-3 rounded-lg bg-white p-3 font-bold text-bad">Nawet przy najlepszej prognozie stracicie około {zl(Math.round(-reserve / 500) * 500)}. Na pewno?</p>}
              {dilemma?.ukryty && <p className="mt-3 text-sm">Prognoza nie zna skutków dylematu.</p>}
              {bonus && <p className="mt-3 text-sm">Policzyliście próg, więc prognoza jest dokładniejsza.</p>}
              {f.err > 15 && <p className="mt-3 text-sm"><T>Zespoły, które zebrały więcej dowodów w rundach 1–4, widzą dokładniejszą prognozę.</T></p>}
            </div>
            <dl className="sheet num grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 p-5">
              <dt>Na koncie</dt><dd className={`text-right font-bold ${state.cash < 0 ? "text-bad" : ""}`}>{zl(state.cash)}</dd>
              {cel > 0 && <><dt>Wasz cel</dt><dd className="text-right font-bold">{zl(cel)}</dd></>}
              <dt>Pensje</dt><dd className="text-right">{zl(now.people * wage)}</dd>
              <dt>Czynsz i rachunki</dt><dd className="text-right">{zl(fixed)}</dd>
              <dt>Koszt jednej sprzedaży</dt><dd className="text-right">{zl(biz.varCost * (event.varCost ?? 1) * ((dilemma && now.choice && dilemma[now.choice].varCost) || 1))}</dd>
              {state.cash < 0 && <><dt>Odsetki od długu</dt><dd className="text-right">{zl(Math.round(-state.cash * ODSETKI))}</dd></>}
              <dt>Jakość</dt><dd className="text-right">{Math.round(state.quality)} na 100</dd>
            </dl>
          </aside>
        </div> : <p className="sheet p-5">Najpierw wybierzcie typ firmy.</p> });

  return (
    <div className="flex flex-col gap-7">
      <section className="rounded-[14px] border-2 border-ink bg-white p-5">
        <h2 className="text-xl">{event.title}</h2>
        <p className="mt-1"><T>{event.text}</T></p>
      </section>
      {state.cash < 0 && <p className="sheet p-4"><T>Macie dług. Gra dolicza 1% miesięcznie, czyli około 12% rocznie. Prawdziwy bank mógłby odmówić pożyczki.</T></p>}
      <Kroki steps={steps} />
      <details className="max-w-[65ch]"><summary className="link w-fit">Czego ta gra nie pokazuje</summary><p className="mt-2"><T>To uproszczona gra. W prawdziwej firmie jest jeszcze VAT, podatek i składki ZUS właściciela. Nie da się zatrudnić ani zwolnić kogoś na jeden miesiąc, bo obowiązuje okres wypowiedzenia. Zespół założycieli pracuje w grze za darmo. Wszyscy płacą od razu. Reklama i cena działają tu zawsze według tego samego wzoru, a w życiu trzeba to sprawdzić.</T></p></details>
      <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink bg-paper px-4 py-3">
        {confirmed ? <Stan status={status.kind === "idle" ? { kind: "saved" } : status} /> : <p className="font-bold">{biz ? "Nie podjęliście jeszcze decyzji." : "Zacznijcie od wyboru typu firmy."}</p>}
        {!confirmed && biz && <button className="btn btn-main" onClick={() => change({})}>Zatwierdzamy bez zmian</button>}
        {confirmed && <p className="text-soft">Decyzje można zmieniać do końca rundy.</p>}
      </div>
    </div>
  );
}

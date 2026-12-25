"use client";

import { T } from "../latwe";
import { useId, useState } from "react";
import { liczba, odmiana, zl } from "@/lib/format";
import { ETAPY, GRANICA, OKRESY, PLAN_BUDZET, SMART, ZADANIA, ZRODLA, czytajPlan, gotoweD, graniceCelu, ocenPlan, smartDone, zapiszPlan } from "@/lib/dopasuj";
import { FINANSE, KANALY, KOSZT_SZKOLENIA, PRICE_RANGE, RYZYKA, SPRZET, SZKOLENIA, forecast, sprawdzFinanse, sprawdzProg, type Biz, type Decision, type FirmState, type MarketEvent, type Misja, type MonthResult } from "@/lib/market";
import { FOCUS } from "../pola";
import { Wykres } from "../miesiac";
import { Dopasuj } from "./dopasuj";

export type MisjaProps = { round: number; biz: Biz; d: Decision; state: FirmState; event: MarketEvent; evidence: number; months: MonthResult[]; branzowa: boolean; put: (m: Misja, more?: Partial<Decision>) => void };
export const MISJE: Record<number, string> = { 5: "Test cen", 6: "Kanał i hasło", 7: "Zespół", 8: "Próg", 9: "Ryzyko", 10: "Przegląd" };
export const MISJE2: Record<number, string> = { 5: "Cel", 6: "Plan kampanii", 7: "Pieniądze", 10: "Granica" };

const Karta = ({ on, name, type = "radio", onChange, children }: { on: boolean; name: string; type?: "radio" | "checkbox"; onChange: () => void; children: React.ReactNode }) => (
  <label className={`flex cursor-pointer items-start gap-3 rounded-[10px] border-2 p-4 ${FOCUS} ${on ? "border-ink bg-tint" : "border-line bg-white hover:border-ink"}`}><input type={type} name={name} checked={on} onChange={onChange} className="mt-1 size-5 shrink-0 accent-[var(--ink)]" /><span className="min-w-0">{children}</span></label>
);
const Pytanie = ({ title, children }: { title: string; children: React.ReactNode }) => <div><h2 className="text-2xl">{title}</h2><p className="mt-1 max-w-[64ch]">{children}</p></div>;

function TestCen({ biz, d, state, event, evidence, put }: MisjaProps) {
  const id = useId();
  const range = PRICE_RANGE(biz);
  const [price, setPrice] = useState(d.price);
  const tested = (d.misja?.ceny ?? "").split(",").filter(Boolean).map(Number);
  const rows = tested.map((p) => { const f = forecast(biz, state, { ...d, price: p, people: 12 }, event, 5, evidence, false, "ceny"); const mid = Math.round((f.low + f.high) / 2); const people = Math.max(1, Math.ceil(mid / biz.capacity)); return { p, f, people, left: mid * (p - biz.varCost) - people * biz.wage - biz.fixed - d.ads - d.quality }; }).sort((a, b) => a.p - b.p);
  const best = Math.max(...rows.map((r) => r.left)), scale = Math.max(1, ...rows.map((r) => Math.abs(r.left)));
  return (
    <div className="flex flex-col gap-6">
      <Pytanie title="Sprawdźcie trzy różne ceny"><T>Wystawcie próbną cenę. Zobaczycie, ilu osobom by odpowiadała i ile zostałoby Wam po zapłaceniu za towar, ludzi i czynsz. Wybierzcie też taką, która wydaje się za wysoka.</T></Pytanie>
      <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto]"><div><label htmlFor={id} className="font-bold">Próbna cena: <span className="head num text-2xl">{zl(price)}</span></label><input id={id} type="range" min={range.min} max={range.max} value={price} onChange={(e) => setPrice(Number(e.target.value))} /></div>
        <button type="button" className="btn btn-main" disabled={tested.includes(price) || tested.length >= 5} onClick={() => put({ ceny: [...tested, price].join(",") })}>Sprawdź tę cenę</button></div>
      {rows.length > 0 && <ul className="flex flex-col gap-3" aria-label="Sprawdzone ceny">{rows.map((r) => (
        <li key={r.p} className="sheet p-4"><div className="num flex flex-wrap items-baseline justify-between gap-x-4"><span className="head text-xl font-bold">{zl(r.p)}</span><span>{r.f.low}–{r.f.high} klientów</span><span className="font-bold">{r.left >= 0 ? "zostaje" : "strata"} około {zl(Math.abs(Math.round(r.left / 100) * 100))}</span></div>
          <p className="num text-soft">Do tylu klientów potrzeba: {odmiana(r.people, "osoba", "osoby", "osób")}.</p>
          <div className="mt-2 h-4 rounded bg-paper" aria-hidden="true"><div className={`h-4 rounded ${r.left < 0 ? "bg-bad" : r.left === best && rows.length > 1 ? "bg-good" : "bg-ink"}`} style={{ width: `${Math.max(1, (100 * Math.abs(r.left)) / scale)}%` }} /></div>
          {d.price !== r.p ? <button type="button" className="link mt-2" onClick={() => put({}, { price: r.p })}>Ustaw tę cenę<span className="sr-only"> {zl(r.p)}</span></button> : <p className="mt-2 font-bold text-good">To Wasza cena</p>}</li>
      ))}</ul>}
      {rows.length >= 3 && <p role="status" className="border-l-4 border-vairo pl-3 font-bold">{rows[0].f.high > rows[rows.length - 1].f.high ? "Najtańsza cena daje najwięcej klientów. Czy daje też najwięcej pieniędzy?" : "Porównajcie, przy której cenie zostaje najwięcej."} To szacunek z Waszej prognozy, a nie obietnica.</p>}
    </div>
  );
}

const Kafelki = ({ legend, name, opcje, value, onChange }: { legend: string; name: string; opcje: { id: string; label: string; good?: boolean; uwaga: string }[]; value: string; onChange: (v: string) => void }) => {
  const cur = opcje.find((o) => o.id === value);
  return (
    <fieldset><legend className="font-bold">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{opcje.map((o) => <label key={o.id} className={`btn ${FOCUS} ${value === o.id ? "bg-ink text-white hover:bg-ink" : ""}`}><input type="radio" name={name} className="sr-only" checked={value === o.id} onChange={() => onChange(o.id)} />{o.label}</label>)}</div>
      <p role="status" className={`mt-1.5 min-h-6 ${cur ? (cur.good ? "font-bold text-good" : "font-bold") : ""}`}>{cur?.uwaga}</p></fieldset>
  );
};

/** Cel firmy sprawdzany pięcioma pytaniami SMART. */
function Cel({ biz, d, put }: MisjaProps) {
  const id = useId();
  const g = graniceCelu(biz.par), start = Math.round((20000 + biz.par * 0.7) / 1000) * 1000;
  const kwota = Number(d.misja?.cel) || 0, v = kwota || start;
  const a = (d.misja?.smart ?? "").split(","), set = (i: number, x: string) => put({ smart: [0, 1, 2].map((k) => (k === i ? x : a[k] ?? "")).join(",") });
  const done = smartDone(d.misja?.smart, d.misja?.cel);
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Pytanie title="Cel, który da się sprawdzić"><T>Złóżcie cel firmy na sześć miesięcy. Dobry cel przechodzi pięć prób. Ich pierwsze litery tworzą słowo SMART.</T></Pytanie>
      <Kafelki legend="S. Co dokładnie chcecie?" name="co" opcje={SMART.co} value={a[0] ?? ""} onChange={(x) => set(0, x)} />
      <div><label htmlFor={id} className="font-bold">M. Ile ma być na koncie? <span className="head num text-2xl">{kwota ? zl(v) : "nieustalone"}</span></label><p className="text-soft">Zaczynacie z 20 000 zł.</p>
        <input id={id} type="range" min={21000} max={90000} step={1000} value={v} onChange={(e) => put({ cel: e.target.value })} />
        {!kwota && <button type="button" className="btn mt-2" onClick={() => put({ cel: String(start) })}>Ustawiamy {zl(start)}</button>}
        {kwota > 0 && <p role="status"><span className="num font-bold">{zl(Math.round((v - 20000) / 6))}</span> zysku średnio co miesiąc.</p>}</div>
      {kwota > 0 && <p className="border-l-4 border-vairo pl-3" role="status"><strong>A. Czy to możliwe?</strong> {v < g.nisko ? "To ostrożny cel. Czy stać Was na więcej?" : v > g.wysoko ? "Mało który plan tyle dał. Na pewno?" : "Ambitnie, ale to możliwe."}</p>}
      <Kafelki legend="R. Po co Wam to?" name="poco" opcje={SMART.poco} value={a[2] ?? ""} onChange={(x) => set(2, x)} />
      <Kafelki legend="T. Do kiedy?" name="kiedy" opcje={SMART.kiedy} value={a[1] ?? ""} onChange={(x) => set(1, x)} />
      {done && <p role="status" className="rounded-[14px] bg-ink p-5 text-lg text-white">Chcemy mieć na koncie <strong className="num">{zl(v)}</strong> po szóstym miesiącu, {SMART.poco.find((x) => x.id === a[2])?.label}.</p>}
    </div>
  );
}

/** Harmonogram i budżet: dotknij okresu, w którym zadanie ma się zacząć. */
function PlanKampanii({ d, put, branzowa }: MisjaProps) {
  const plan = czytajPlan(d.misja?.plan), w = ocenPlan(plan);
  const set = (id: string, x: Partial<{ oferta: string; start: number }>) => put({ plan: zapiszPlan({ ...plan, [id]: { ...(plan[id] ?? { oferta: "a", start: 0 }), ...x } }) });
  return (
    <div className="flex flex-col gap-7">
      <Pytanie title="Plan kampanii"><T p={<>Macie 30 dni i {zl(PLAN_BUDZET)}. Do każdego zadania wybierzcie ofertę. Potem dotknijcie dni, w których zadanie się zaczyna. Tych pieniędzy gra nie pobierze drugi raz.</>}>Reklama ma ruszyć w tym miesiącu. Macie 30 dni i najwyżej {zl(PLAN_BUDZET)}. Wybierzcie oferty i dotknijcie dni, w których każde zadanie ma się zacząć. Te pieniądze to część budżetu reklamy, gra nie pobierze ich drugi raz.</T></Pytanie>
      <ol className="flex flex-col gap-3">{ZADANIA.map((z) => {
        const x = plan[z.id], o = z.oferty.find((q) => q.id === (x?.oferta ?? (z.oferty.length === 1 ? "a" : "")));
        return (
          <li key={z.id} className="sheet p-4"><fieldset><legend className="float-left font-bold">{z.name}{z.oferty.length === 1 && <span className="font-normal text-soft">, {z.oferty[0].czas * 5} dni, {zl(z.oferty[0].koszt)}</span>}</legend>
            {z.oferty.length > 1 && <div className="clear-both flex flex-wrap gap-2 pt-2">{z.oferty.map((q) => <label key={q.id} className={`btn num ${FOCUS} ${x?.oferta === q.id ? "bg-ink text-white hover:bg-ink" : ""}`}><input type="radio" name={`o-${z.id}`} className="sr-only" checked={x?.oferta === q.id} onChange={() => set(z.id, { oferta: q.id })} />{q.name}: {q.czas * 5} dni, {zl(q.koszt)}</label>)}</div>}
            <div className="clear-both grid grid-cols-6 gap-1 pt-3" role="group" aria-label={`${z.name}: początek`}>{OKRESY.map((dni, i) => { const on = !!x?.start && !!o && i + 1 >= x.start && i + 1 < x.start + o.czas; return <button key={dni} type="button" disabled={!o} aria-pressed={x?.start === i + 1} aria-label={`Start: dni ${dni}`} onClick={() => set(z.id, { oferta: o!.id, start: i + 1 })} className={`num min-h-11 cursor-pointer rounded-md border-2 text-[13px] disabled:cursor-not-allowed disabled:opacity-60 ${on ? "border-ink bg-vairo font-bold text-white" : "border-line bg-white hover:border-ink"}`}>{dni}</button>; })}</div></fieldset></li>
        );
      })}</ol>
      <div className="num rounded-[14px] border-2 border-ink bg-white p-4" role="status"><p className="font-bold">Koszt: {zl(w.koszt)} z {zl(PLAN_BUDZET)}.{w.koniec > 0 && ` Koniec: ${Math.min(30, w.koniec * 5)}. dzień${w.koniec > 6 ? " to za mało" : ""}.`}</p>
        <p className={w.ok ? "font-bold text-good" : ""}>{w.ok ? "Plan się zgadza. Zapłaciliście za szybkość tylko tam, gdzie było trzeba." : w.uwaga || "Ustawcie wszystkie pięć zadań."}</p></div>
      {w.ok && <Dopasuj z={ETAPY} value={d.misja?.etapy} onChange={(etapy) => put({ etapy })} branzowa={branzowa} />}
    </div>
  );
}

function Pieniadze({ d, state, months, put, branzowa }: MisjaProps) {
  const last = months.at(-1), m = d.misja ?? {}, c = sprawdzFinanse(m, last), n = (v?: string) => !!v && v.trim() !== "";
  const zrodla = gotoweD(ZRODLA, m.zrodla), cur = FINANSE.find((x) => x.id === m.finanse);
  return (
    <div className="flex flex-col gap-8">
      <Dopasuj z={ZRODLA} value={m.zrodla} onChange={(v) => put({ zrodla: v })} branzowa={branzowa} />
      {zrodla && <section className="flex flex-col gap-6">
        <Pytanie title={`Skąd wziąć ${zl(SPRZET.cena)}?`}>Nowy sprzęt{branzowa ? ", na przykład podnośnik, piec albo oszczędny bojler," : ""} kosztuje {zl(SPRZET.cena)}. Obniża rachunki o {zl(SPRZET.ulga)} miesięcznie. Zostały cztery miesiące. Policzcie, czy warto i za co go kupić.</Pytanie>
        <div className="grid gap-4 md:grid-cols-3">
          <Liczba label="Ile zaoszczędzicie?" hint={`4 miesiące po ${zl(SPRZET.ulga)}.`} unit="zł" value={m.ile ?? ""} ok={c.ok.ile} entered={n(m.ile)} help="Pomnóżcie oszczędność przez liczbę miesięcy." onChange={(v) => put({ ile: v })} />
          <Liczba label="Ile zapłacicie w ratach?" hint={`4 raty po ${zl(SPRZET.rata)}.`} unit="zł" value={m.raty ?? ""} ok={c.ok.raty} entered={n(m.raty)} help="Pomnóżcie ratę przez liczbę miesięcy." onChange={(v) => put({ raty: v })} />
          <Liczba label="Ile dostanie inwestor?" hint={c.inwestor > 0 ? `Ostatni ${(last?.profit ?? 0) >= 0 ? "zysk" : "wynik"}: ${zl(last?.profit ?? 0)}. Ze sprzętem byłoby o ${zl(SPRZET.ulga)} więcej. Policzcie 25% z tej sumy i pomnóżcie przez 4.` : "Nawet ze sprzętem taki miesiąc byłby bez zysku. Ile to 25% z zera?"} unit="zł" value={m.udzial ?? ""} ok={c.ok.udzial} entered={n(m.udzial)} help="Najpierw dodajcie oszczędność do ostatniego wyniku. Potem 25% i razy 4." onChange={(v) => put({ udzial: v })} />
        </div>
        <fieldset><legend className="head text-xl font-bold">Co wybieracie?</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{FINANSE.map((x) => x.id === "wlasne" && state.cash < SPRZET.cena ? <p key={x.id} className="rounded-[10px] border-2 border-dashed border-line p-4"><span className="block font-bold">{x.name}</span>Na koncie macie za mało.</p> : <Karta key={x.id} name="finanse" on={m.finanse === x.id} onChange={() => put({ finanse: x.id })}><span className="block font-bold">{x.name}</span>{x.text}</Karta>)}</div>
          <p role="status" className="mt-3 min-h-6 font-bold">{cur && (c.all ? cur.po : "Najpierw policzcie, ile kosztuje każda możliwość.")}</p></fieldset>
      </section>}
    </div>
  );
}

const Granica = ({ d, put, branzowa }: MisjaProps) => <Dopasuj z={GRANICA} value={d.misja?.granica} onChange={(granica) => put({ granica })} branzowa={branzowa} />;

function Kanal({ d, state, put }: MisjaProps) {
  const id = useId();
  const h = d.misja?.haslo ?? "";
  const empty = /(najlepsz|innowacyjn|wyjątkow|profesjonaln|najwyższ|unikaln)/i.exec(h);
  return (
    <div className="flex flex-col gap-7">
      <fieldset><legend className="head text-2xl font-bold">Gdzie Was znajdą klienci?</legend><p className="mb-3 max-w-[64ch]"><T>Ten sam budżet w jednym miejscu daje więcej klientów, a w innym mniej. Pomyślcie, gdzie bywają ludzie, z którymi rozmawialiście. Wybór zostaje z Wami do końca gry.</T></p>
        <div className="grid gap-2 sm:grid-cols-2">{KANALY.map((k) => <Karta key={k.id} name="kanal" on={d.misja?.kanal === k.id} onChange={() => put({ kanal: k.id })}><span className="block font-bold">{k.name}</span><T>{k.text}</T></Karta>)}</div></fieldset>
      <div><label htmlFor={id} className="head text-xl font-bold">Hasło, które przeczyta przechodzień</label><p className="text-soft">Dla kogo i co się zmieni? Najlepiej słowami z Waszych rozmów.</p>
        <input id={id} value={h} maxLength={70} autoComplete="off" onChange={(e) => put({ haslo: e.target.value })} className="field mt-1.5" placeholder="Na przykład: Rower naprawiony, zanim skończysz lekcje" />
        <p role="status" className="mt-1.5 min-h-6 font-bold">{empty ? `Słowo „${empty[0]}…” może napisać o sobie każdy. Co konkretnie zyska klient?` : h.length > 45 ? "Długie. Zdążycie to przeczytać, przechodząc obok?" : ""}</p></div>
      {state.kanal && !d.misja?.kanal && <p className="text-soft">Bez nowego wyboru zostaje poprzedni kanał.</p>}
    </div>
  );
}

function Zespol({ biz, d, months, put }: MisjaProps) {
  const last = months.at(-1);
  const per = Math.max(1, Math.round((last?.demand ?? biz.base) / 30));
  const seats = last ? Math.round(last.capacity / per) : 0;
  return (
    <div className="flex flex-col gap-7">
      {last && <section><h2 className="text-2xl">Kolejka z poprzedniego miesiąca</h2><p className="num mb-3">Przyszło {liczba(last.demand)}, mogliście obsłużyć {liczba(last.capacity)}. Jedna figurka to około {odmiana(per, "klient", "klientów", "klientów")}.</p>
        <div role="img" aria-label={`Obsłużeni: ${last.sold}, odesłani: ${last.lost}, wolne miejsca: ${Math.max(0, last.capacity - last.demand)}`} className="kratka flex flex-wrap gap-1.5 rounded-[14px] border-2 border-ink p-4">
          {Array.from({ length: Math.min(60, Math.max(30, seats)) }, (_, i) => <svg key={i} viewBox="0 0 20 30" className="h-9 w-6" aria-hidden="true"><path d="M3 29V18a7 7 0 0 1 14 0v11Z" fill={i < 30 ? (i < seats ? "var(--good)" : "var(--bad)") : "#fff"} stroke="var(--ink)" strokeWidth="1.500" strokeDasharray={i < 30 ? undefined : "2 2"} /><circle cx="10" cy="6" r="4.500" fill={i < 30 ? "#ffd9c2" : "#fff"} stroke="var(--ink)" strokeWidth="1.500" strokeDasharray={i < 30 ? undefined : "2 2"} /></svg>)}</div>
        <p className="mt-2 font-bold">{last.lost > 0 ? `Czerwoni odeszli z niczym. Z ich zakupów zostałoby około ${zl(last.lost * Math.max(0, Math.round(last.decision.price - last.unitCost)))}. Kolejna osoba kosztuje ${zl(biz.wage)}. Opłaca się ją zatrudnić?` : last.capacity > last.demand * 1.3 ? "Puste miejsca to czas, za który płacicie, a nikt z niego nie korzysta." : "Ludzi jest akurat tyle, ile trzeba."}</p></section>}
      <fieldset><legend className="head text-2xl font-bold">W czym przeszkolicie zespół?</legend><p className="mb-3">Jedno szkolenie za {zl(KOSZT_SZKOLENIA)}. Popatrzcie na kolejkę i zdecydujcie, czego Wam brakuje.</p>
        <div className="grid gap-2 sm:grid-cols-2">{SZKOLENIA.map((x) => <Karta key={x.id} name="szkolenie" on={d.misja?.szkolenie === x.id} onChange={() => put({ szkolenie: x.id })}><span className="block font-bold">{x.name}</span>{x.text}</Karta>)}
          <Karta name="szkolenie" on={d.misja?.szkolenie === "brak"} onChange={() => put({ szkolenie: "brak" })}><span className="block font-bold">Nie szkolimy</span>Pieniądze zostają na koncie.</Karta></div></fieldset>
    </div>
  );
}

function Liczba({ label, hint, value, unit, ok, entered, help, onChange }: { label: string; hint: string; value: string; unit: string; ok: boolean; entered: boolean; help: string; onChange: (v: string) => void }) {
  const id = useId();
  const [done, setDone] = useState(value !== "");
  return <div><label htmlFor={id} className="font-bold">{label}</label><p className="text-soft">{hint}</p><div className="mt-1.5 flex items-center gap-2"><input id={id} inputMode="decimal" autoComplete="off" value={value} maxLength={9} onChange={(e) => { setDone(false); onChange(e.target.value.replace(/[^\d,.\s]/g, "")); }} onBlur={() => setDone(true)} className="field num w-36 text-right font-bold" /><span>{unit}</span></div><p role="status" className={`mt-1 min-h-6 font-bold ${ok ? "text-good" : ""}`}>{ok ? "Zgadza się." : entered && done ? help : ""}</p></div>;
}
function Prog({ d, months, put }: MisjaProps) {
  const last = months.at(-1);
  if (!last) return <p className="sheet p-5">Wasza firma dopiero zaczyna, więc policzcie próg na przykładzie. Koszty stałe 10 000 zł, cena 50 zł, koszt jednej sprzedaży 10 zł. Najpierw: ile zostaje z jednej sprzedaży? Potem: ile takich kwot da 10 000 zł? Wynik porównajcie z tym na tablicy.</p>;
  const c = sprawdzProg(last, d.misja ?? {});
  const other = c.independent - last.costs.people - last.costs.fixed - last.costs.ads - last.costs.quality;
  const tiles = [["pensje", "Pensje", last.costs.people], ["sprzedaz", "Towar dla klientów", last.costs.variable], ["stale", "Czynsz i rachunki", last.costs.fixed], ["reklama", "Reklama", last.costs.ads], ["jakosc", "Jakość", last.costs.quality], ["inne", "Inne wydatki", other]].filter(([, , v]) => Number(v) > 0) as [string, string, number][];
  const sum = tiles.filter(([k]) => c.picked.includes(k)).reduce((s, [, , v]) => s + v, 0);
  if (c.margin <= 0) return <p className="sheet p-5 font-bold">Wasza cena jest niższa niż koszt jednej sprzedaży. Na każdym kliencie tracicie, więc progu nie da się osiągnąć. Zacznijcie od podniesienia ceny.</p>;
  return (
    <div className="flex flex-col gap-7">
      <Pytanie title="Od którego klienta zaczynacie zarabiać?"><T>Weźcie liczby z poprzedniego miesiąca. Kto policzy próg, dostanie dokładniejszą prognozę.</T></Pytanie>
      <fieldset><legend className="font-bold">1. Za co zapłacicie, nawet jeśli nie przyjdzie ani jeden klient?</legend>
        <div className="num mt-2 grid gap-2 sm:grid-cols-2">{tiles.map(([k, name, v]) => <Karta key={k} name="koszty" type="checkbox" on={c.picked.includes(k)} onChange={() => put({ koszty: (c.picked.includes(k) ? c.picked.filter((x) => x !== k) : [...c.picked, k]).join(",") })}><span className="font-bold">{name}</span> {zl(v)}</Karta>)}</div>
        <p role="status" className={`num mt-2 font-bold ${c.costsOk ? "text-good" : ""}`}>{c.picked.includes("sprzedaz") ? "Towar kupujecie tylko wtedy, gdy ktoś coś zamówi. Bez klientów ten koszt znika." : c.costsOk ? `Zgadza się. Razem ${zl(sum)}.` : c.picked.length ? `Na razie ${zl(sum)}. Czegoś jeszcze brakuje.` : ""}</p></fieldset>
      <Liczba label="2. Ile zostaje z jednej sprzedaży?" hint={`Cena ${zl(last.decision.price)}, koszt jednej sprzedaży ${zl(last.unitCost)}. Nie zaokrąglajcie tej kwoty.`} unit="zł" value={d.misja?.zostaje ?? ""} ok={c.marginOk} entered={c.entered.margin} help="Odejmijcie koszt jednej sprzedaży od ceny." onChange={(v) => put({ zostaje: v })} />
      <Liczba label="3. Ilu klientów trzeba, żeby wyjść na zero?" hint="Koszty z punktu 1 podzielcie przez kwotę z punktu 2 i zaokrąglijcie w górę." unit="klientów" value={d.misja?.prog ?? ""} ok={c.progOk} entered={c.entered.prog} help={c.costsOk && c.marginOk ? "Policzcie jeszcze raz: koszty podzielone przez to, co zostaje z jednej sprzedaży." : "Najpierw domknijcie punkty 1 i 2."} onChange={(v) => put({ prog: v })} />
      {c.progOk && c.costsOk && c.marginOk && <p role="status" className="rounded-[14px] bg-ink p-5 text-lg text-white">Sprzedaliście <strong className="num">{liczba(last.sold)}</strong>, a próg to <strong className="num">{liczba(c.target)}</strong>. {last.sold >= c.target ? `Zarabialiście dopiero na ostatnich ${liczba(last.sold - c.target)}.` : `Zabrakło ${liczba(c.target - last.sold)}, dlatego miesiąc był na minusie.`}{c.target > last.capacity && ` Mogliście obsłużyć najwyżej ${liczba(last.capacity)}, więc przy tej cenie i kosztach nie dało się zarobić.`} Po każdej zmianie ceny, ludzi albo reklamy próg też się zmienia.</p>}
    </div>
  );
}

function Ryzyko({ d, put }: MisjaProps) {
  const on = (d.misja?.tarcze ?? "").split(",").filter(Boolean);
  const set = (tarcze: string[]) => put({ tarcze: tarcze.join(","), gotowe: "tak" });
  return (
    <div className="flex flex-col gap-6">
      <Pytanie title="Przed czym się zabezpieczycie?"><T>W tym miesiącu może się coś wydarzyć. Pomnóżcie szansę przez stratę i porównajcie z ceną zabezpieczenia. Możecie kupić jedno, wszystkie albo żadne. Szansa × strata to średnia, a nie to, co naprawdę zapłacicie. Droższe zabezpieczenie też może mieć sens, jeśli taka strata zamknęłaby firmę.</T></Pytanie>
      <div className="grid gap-3 md:grid-cols-3">{RYZYKA.map((x) => (
        <section key={x.id} className={`flex flex-col gap-3 rounded-[14px] border-2 bg-white p-4 ${on.includes(x.id) ? "border-ink" : "border-line"}`}><h3 className="text-xl">{x.name}</h3>
          <div className="flex gap-1" role="img" aria-label={`Szansa ${x.chance} na 100`}>{Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-5 flex-1 rounded-sm border border-ink ${i < x.chance / 10 ? "bg-bad" : "bg-white"}`} />)}</div>
          <dl className="num grid grid-cols-[1fr_auto] gap-x-2"><dt>Szansa</dt><dd className="font-bold">{x.chance}%</dd><dt>Strata</dt><dd className="font-bold">{zl(x.loss)}</dd><dt>Zabezpieczenie</dt><dd className="font-bold">{zl(x.shield)}</dd></dl>
          <Karta name="tarcze" type="checkbox" on={on.includes(x.id)} onChange={() => set(on.includes(x.id) ? on.filter((k) => k !== x.id) : [...on, x.id])}>Kupujemy: {x.shieldName}</Karta></section>
      ))}</div>
      <Karta name="zadne" type="checkbox" on={d.misja?.gotowe === "tak" && on.length === 0} onChange={() => set([])}><span className="font-bold">Ryzykujemy bez zabezpieczeń</span></Karta>
      <p className="font-bold num" role="status">Zabezpieczenia: {zl(RYZYKA.filter((x) => on.includes(x.id)).reduce((s, x) => s + x.shield, 0))}</p>
    </div>
  );
}

function Przeglad({ d, months, put }: MisjaProps) {
  const pick = (k: "najlepszy" | "najgorszy", label: string) => (
    <fieldset><legend className="font-bold">{label}</legend><div className="mt-2 flex flex-wrap gap-2">{months.map((m) => <label key={m.round} className={`btn num ${FOCUS} ${d.misja?.[k] === String(m.round) ? "bg-ink text-white hover:bg-ink" : ""}`}><input type="radio" name={k} className="sr-only" checked={d.misja?.[k] === String(m.round)} onChange={() => put({ [k]: String(m.round) })} />Miesiąc {m.round - 4}</label>)}</div></fieldset>
  );
  const a = months.find((m) => String(m.round) === d.misja?.najlepszy), b = months.find((m) => String(m.round) === d.misja?.najgorszy);
  const row = (name: string, f: (m: MonthResult) => string) => a && b && <tr className="border-t border-line"><th scope="row" className="py-1.5 text-left font-normal">{name}</th><td className="text-right">{f(a)}</td><td className="text-right">{f(b)}</td></tr>;
  return (
    <div className="flex flex-col gap-6">
      <Pytanie title="Czego nauczyło Was pięć miesięcy?">Wybierzcie dwa miesiące i porównajcie, co zrobiliście inaczej. To najlepsza ściąga przed ostatnią decyzją.</Pytanie>
      <Wykres months={months} />
      {pick("najlepszy", "Z którego miesiąca jesteście najbardziej zadowoleni?")}{pick("najgorszy", "Który miesiąc chcielibyście powtórzyć inaczej?")}
      {a && b && a !== b && <table className="sheet num w-full border-separate border-spacing-x-4 p-3"><thead><tr><th className="text-left">Decyzje</th><th className="text-right">Miesiąc {a.round - 4}</th><th className="text-right">Miesiąc {b.round - 4}</th></tr></thead><tbody>
        {row("Cena", (m) => zl(m.decision.price))}{row("Reklama", (m) => zl(m.decision.ads))}{row("Jakość", (m) => zl(m.decision.quality))}{row("Ludzie", (m) => String(m.decision.people))}{row("Odesłani klienci", (m) => liczba(m.lost))}{row("Wynik", (m) => zl(m.profit))}</tbody></table>}
      {a && a === b && <p className="font-bold">Wybierzcie dwa różne miesiące.</p>}
    </div>
  );
}

const WIDOKI2: Record<number, React.ComponentType<MisjaProps>> = { 5: Cel, 6: PlanKampanii, 7: Pieniadze, 10: Granica };
export function Misja2(p: MisjaProps) { const W = WIDOKI2[p.round]; return W ? <W {...p} /> : null; }
const WIDOKI: Record<number, React.ComponentType<MisjaProps>> = { 5: TestCen, 6: Kanal, 7: Zespol, 8: Prog, 9: Ryzyko, 10: Przeglad };
export function MisjaRundy(p: MisjaProps) {
  const W = WIDOKI[p.round];
  return W ? <W {...p} /> : null;
}

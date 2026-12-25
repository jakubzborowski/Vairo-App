"use client";

import { T } from "../latwe";
import { useEffect, useId, useState } from "react";
import { fieldDone, itemDone, text } from "@/lib/punkty";
import { TRENING, sprawdzPytanie } from "@/lib/walidacja";
import { FOCUS, Kroki, Pole } from "../pola";
import { jeden, lista, type RundaProps } from "./typ";

const Dymek = ({ who, children, mine }: { who: string; children: React.ReactNode; mine?: boolean }) => (
  <div className={`max-w-[34rem] rounded-2xl px-4 py-3 ${mine ? "ml-auto rounded-br-sm bg-ink text-white" : "rounded-bl-sm border-2 border-line bg-white"}`}><p className="text-sm font-bold">{who}</p><p>{children}</p></div>
);

function Trening(p: RundaProps) {
  const { b, it, put } = jeden(p, "trening");
  const first = TRENING.findIndex((_, i) => !fieldDone(b.fields[i], it[`t${i + 1}`]));
  const upto = first < 0 ? TRENING.length - 1 : first;
  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-[62ch]"><T>To Ola, wymyślona uczennica drugiej klasy. Ktoś chce zrobić aplikację z notatkami dla osób po chorobie. W każdej parze wybierzcie pytanie, z którego dowiecie się prawdy.</T></p>
      {TRENING.slice(0, upto + 1).map((t, i) => {
        const v = it[`t${i + 1}`], picked = v === "a" || v === "b" ? t[v] : null, good = v === t.good;
        return (
          <section key={i} aria-label={`Pytanie ${i + 1} z ${TRENING.length}`} className="flex flex-col gap-3 border-t border-line pt-5">
            {!good && (
              <fieldset disabled={p.disabled}><legend className="font-bold">Pytanie {i + 1} z {TRENING.length}. O co zapytacie?</legend>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">{(["a", "b"] as const).map((k) => (
                  <label key={k} className={`cursor-pointer rounded-[10px] border-2 bg-white p-4 font-bold ${FOCUS} ${v === k ? "border-ink" : "border-line hover:border-ink"}`}><input type="radio" name={`t${i}`} className="sr-only" checked={v === k} onChange={() => put({ [`t${i + 1}`]: k })} />{t[k].q}</label>
                ))}</div></fieldset>
            )}
            <div aria-live="polite" className="flex flex-col gap-2">
              {picked && <><Dymek who="Wy" mine>{picked.q}</Dymek><Dymek who="Ola"><T>{picked.odp}</T></Dymek>
                <p className={`max-w-[62ch] border-l-4 pl-3 ${good ? "border-good" : "border-bad"}`}><strong>{good ? "To się przyda. " : "Z tego niewiele wynika. "}</strong>{picked.uwaga}{!good && " Spróbujcie drugiego pytania."}</p></>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Sprawdzian() {
  const id = useId();
  const [q, setQ] = useState("");
  const r = sprawdzPytanie(q);
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl">Czy Wasze pytanie jest uczciwe?</h2>
      <p className="max-w-[62ch]"><T>Wpiszcie pytanie, które chcecie zadać. Program szuka słów, które zwykle psują rozmowę. Pytanie poprawiacie sami. Nic się tu nie zapisuje.</T></p>
      <label htmlFor={id} className="font-bold">Nasze pytanie</label>
      <input id={id} value={q} maxLength={160} autoComplete="off" onChange={(e) => setQ(e.target.value)} className="field -mt-2" placeholder="Na przykład: Kiedy ostatnio…" />
      <div role="status">{r && (r.ok ? <p className="border-l-4 border-good pl-3 font-bold"><T>Nie widać typowych pułapek. Wypróbujcie je na prawdziwej osobie.</T></p> : <ul className="flex flex-col gap-2">{r.uwagi.map((u) => <li key={u} className="border-l-4 border-vairo pl-3">{u}</li>)}</ul>)}</div>
      <p className="text-soft">Dobre początki: „Kiedy ostatnio…”, „Co wtedy…”, „Ile czasu…”, „Opowiedz o…”.</p>
    </section>
  );
}

function Stoper() {
  const [left, setLeft] = useState(240);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(id);
  }, [on]);
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-[14px] bg-ink px-5 py-4 text-white">
      <p className="head num text-4xl font-extrabold" role="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
      <p className="min-w-0 flex-1">{left === 0 ? "Czas minął. Podziękujcie i zapiszcie jedno zdanie." : "Jedna osoba pyta, druga zaznacza."}</p>
      <button type="button" className="btn" onClick={() => { if (left === 0) { setLeft(240); setOn(true); } else setOn(!on); }}>{left === 0 ? "Jeszcze raz" : on ? "Zatrzymaj" : "Włącz stoper"}</button>
    </div>
  );
}

function Prawdziwe(p: RundaProps) {
  const { b, list, put } = lista(p, "rozmowy");
  const [i, setI] = useState(() => Math.max(0, list.findIndex((x) => !itemDone(b, x))));
  const full = list.filter((x) => itemDone(b, x));
  const n = (v: string) => full.filter((x) => x.wynik === v).length;
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Rozmowy" className="flex flex-wrap gap-2">
        {list.map((x, k) => <button key={k} type="button" aria-current={k === i ? "true" : undefined} onClick={() => setI(k)} className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-2 px-4 font-bold ${k === i ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}><span className="num">{k + 1}</span>{itemDone(b, x) ? ({ tak: "Ma problem", troche: "Trochę", nie: "Nie ma" }[x.wynik]) : k < 3 ? "Rozmowa" : "Dodatkowa"}</button>)}
      </nav>
      <div className="-mt-3"><p className="text-soft">Potrzebne są trzy rozmowy. Czwarta daje dodatkowe punkty.</p><p className="mt-1 max-w-[64ch]"><T>Nie pytajcie o zdrowie, pieniądze w rodzinie ani sprawy, o których ktoś nie chce mówić. Nie zapisujcie nic, po czym można poznać rozmówcę.</T></p></div>
      <Stoper key={i} />
      <section className="sheet flex flex-col gap-6 p-5 sm:p-6" aria-label={`Rozmowa ${i + 1}`}>
        {b.fields.map((f) => <Pole key={f.key + i} f={f} value={list[i][f.key] ?? ""} disabled={p.disabled} onChange={(v) => put(i, { [f.key]: v })} />)}
      </section>
      {itemDone(b, list[i]) && i < 4 && <button type="button" className="btn self-start" onClick={() => setI(i + 1)}>Następna rozmowa</button>}
      {full.length > 0 && (
        <section><h2 className="text-xl">Co mówią Wasze rozmowy</h2>
          <div className="mt-2 flex h-9 overflow-hidden rounded-md border-2 border-ink" aria-hidden="true">{([["tak", "bg-good"], ["troche", "bg-line"], ["nie", "bg-bad"]] as const).map(([v, c]) => n(v) > 0 && <div key={v} className={c} style={{ flexGrow: n(v) }} />)}</div>
          <p className="num mt-1">Ma ten problem: <strong>{n("tak")}</strong>, trochę: <strong>{n("troche")}</strong>, nie ma: <strong>{n("nie")}</strong>. Mocny dowód, czyli osoba, która już za to płaci: <strong>{full.filter((x) => text(x.znaki).split(",").includes("placi")).length}</strong>.</p></section>
      )}
    </div>
  );
}

export function Rozmowa(p: RundaProps) {
  const t = jeden(p, "trening"), r = lista(p, "rozmowy");
  return <Kroki steps={[
    { title: "Trening z Olą", done: itemDone(t.b, t.it), el: <Trening {...p} /> },
    { title: "Wasze pytanie", done: r.list.some((x) => itemDone(r.b, x)), el: <Sprawdzian /> },
    { title: "Prawdziwe rozmowy", done: r.list.filter((x) => itemDone(r.b, x)).length >= 3, el: <Prawdziwe {...p} /> },
  ]} />;
}

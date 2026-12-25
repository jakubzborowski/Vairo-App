"use client";

import { useId, useState } from "react";
import type { Krok } from "@/lib/gry/typy";
import { liczba, zl } from "@/lib/format";
import { BLEDY, bledy, fieldDone, itemDone, text, type Item } from "@/lib/punkty";
import { FOCUS, Kroki } from "../pola";
import { Dopasuj } from "./dopasuj";
import { jeden, type RundaProps } from "./typ";

/** Jeden ekran dla wszystkich lekcji gier „Moje pieniądze” i „Moja praca”: każdy krok to jeden klocek. */
export function KrokiGry(p: RundaProps) {
  return <Kroki steps={(p.lesson.kroki ?? []).map((k) => { const { b, it, put } = jeden(p, k.key); return { title: k.tab, done: itemDone(b, it), el: <KrokGry key={k.key} k={k} p={p} it={it} put={put} /> }; })} />;
}

/** Kto widział skutki, nie zmienia już decyzji. Zadania można poprawiać. */
const ZAMKNIETA = "Skutek tej decyzji już widać, więc nie da się jej zmienić. Możecie poprawić zadania.";
function KrokGry({ k, p: rodzic, it, put }: { k: Krok; p: RundaProps; it: Item; put: (c: Item) => void }) {
  const zamknieta = !rodzic.disabled && (rodzic.extra.zamkniete ?? []).includes(k.key);
  const p = zamknieta ? { ...rodzic, disabled: true } : rodzic;
  if (k.kind === "karty") {
    const zle = bledy(it);
    return (
      <div className="flex flex-col gap-3">
        <Dopasuj z={k.z} disabled={p.disabled} branzowa={p.extra.branzowa} value={k.z.karty.map((_, i) => text(it[`k${i + 1}`])).join(",")} onChange={(v) => {
          const next: Item = {}, all = new Set(zle);
          v.split(",").forEach((x, i) => { const key = `k${i + 1}`; if (x !== text(it[key])) { next[key] = x; if (x && x !== k.z.karty[i].good && text(it[key]) !== k.z.karty[i].good) all.add(key); } });
          put({ ...next, [BLEDY]: [...all].join(",") });
        }} />
        {!p.disabled && <p className="max-w-3xl text-soft">Najpierw ustalcie odpowiedź razem, potem kliknijcie. {k.z.karty.every((c) => (c.opcje ?? k.z.opcje).length <= 2) ? "Tu są tylko dwie odpowiedzi, więc liczy się pierwsza." : "Trafienie za pierwszym razem daje cały punkt, później pół."}</p>}
      </div>
    );
  }
  if (k.kind === "licz") return (
    <section className="flex max-w-3xl flex-col gap-5">
      <div><h2 className="text-2xl">{k.title}</h2><p className="mt-1 max-w-[64ch]">{k.intro}</p></div>
      <dl className="sheet divide-y divide-line">{k.dane.map(([a, b]) => <div key={a} className="grid gap-x-5 px-5 py-2.5 sm:grid-cols-[2fr_3fr]"><dt className="font-bold">{a}</dt><dd className="num">{b}</dd></div>)}</dl>
      <ol className="flex flex-col gap-5">{k.pola.map((f) => <li key={f.key}><Dzialanie f={f} value={text(it[f.key])} disabled={p.disabled} onChange={(v) => put({ [f.key]: v })} /></li>)}</ol>
    </section>
  );
  if (k.kind === "podzial") return <>{zamknieta && <p className="mb-4 max-w-3xl font-bold">{ZAMKNIETA}</p>}<Podzial k={k} p={p} it={it} put={put} /></>;
  const v = text(it.w).split(",").filter(Boolean);
  const klik = (id: string) => {
    if (!k.wiele) return put({ w: id });
    const next = id === "nic" ? ["nic"] : v.filter((x) => x !== "nic");
    put({ w: (id === "nic" ? next : next.includes(id) ? next.filter((x) => x !== id) : [...next, id]).join(",") });
  };
  return (
    <fieldset disabled={p.disabled} className="flex max-w-3xl flex-col gap-4">
      <legend className="head text-2xl font-bold">{k.title}</legend>
      <p className="mt-2 max-w-[64ch] text-lg">{k.sytuacja}</p>
      {zamknieta && <p className="font-bold">{ZAMKNIETA}</p>}
      {k.opcje.map((o) => { const on = v.includes(o.id); return (
        <label key={o.id} className={`flex cursor-pointer items-start gap-3 rounded-[10px] border-2 p-4 ${FOCUS} ${on ? "border-ink bg-tint" : "border-line bg-white hover:border-ink"}`}>
          <input type={k.wiele ? "checkbox" : "radio"} name={k.key} checked={on} onChange={() => klik(o.id)} className="mt-1 size-5 shrink-0 accent-[var(--ink)]" />
          <span className="min-w-0"><span className="block font-bold">{o.label}</span>{o.opis && <span className="block text-soft">{o.opis}</span>}</span></label>
      ); })}
      {!p.disabled && <p className="text-soft">{v.length ? "Zapisane. Możecie zmienić zdanie, dopóki trwa runda. " : ""}Skutek zobaczycie, gdy nauczyciel zakończy rundę.</p>}
    </fieldset>
  );
}

/** „3 887,50”, „3887.5” i „3.887” (kropka tysięcy) to zwykłe zapisy. Minus zostaje, bo zmienia wynik. */
const naLiczbe = (v: string) => { const s = v.replace(/[^0-9.,-]/g, ""); return /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s.replace(",", "."); };
type LiczPole = Extract<Krok, { kind: "licz" }>["pola"][number];
function Dzialanie({ f, value, onChange, disabled }: { f: LiczPole; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const id = useId();
  const [pytanie, setPytanie] = useState(false);
  const [wyszli, setWyszli] = useState(false);
  const ok = fieldDone({ key: f.key, label: f.q, type: "number", wynik: f.wynik, tol: f.tol }, value);
  const zle = value !== "" && !ok && wyszli;
  return (
    <div className="sheet p-5">
      <label htmlFor={id} className="font-bold">{f.q}</label>
      <div className="mt-2 flex flex-wrap items-center gap-3"><input id={id} value={value.replace(".", ",")} disabled={disabled} inputMode="decimal" autoComplete="off" maxLength={12} aria-describedby={`${id}s`} onFocus={() => setWyszli(false)} onBlur={() => setWyszli(true)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} onChange={(e) => onChange(naLiczbe(e.target.value))} className="field num !w-40 text-xl font-bold" /><span>{f.jedn}</span>
        {!ok && !disabled && <button type="button" className="link" aria-expanded={pytanie} onClick={() => setPytanie(!pytanie)}>{pytanie ? "Schowaj podpowiedź" : "Podpowiedź"}</button>}</div>
      {pytanie && !ok && <p className="num mt-3 border-l-4 border-vairo pl-3">{f.pomoc}</p>}
      <p id={`${id}s`} role="status" className="mt-3">{ok ? <span className="block border-l-4 border-good pl-3"><strong>Zgadza się. </strong>{f.ok}</span> : zle && <strong>Jeszcze nie. Sprawdźcie działanie jeszcze raz.</strong>}</p>
    </div>
  );
}

function Podzial({ k, p, it, put }: { k: Extract<Krok, { kind: "podzial" }>; p: RundaProps; it: Item; put: (c: Item) => void }) {
  const id = useId();
  const razem = k.pola.reduce((s, f) => s + (Number(it[f.key]) || 0), 0), zostalo = k.suma - razem;
  const puste = k.pola.filter((f) => text(it[f.key]) === "");
  const set = (key: string, n: number) => put({ [key]: String(Math.max(0, Math.min(k.suma, Math.round(n)))) });
  return (
    <section className="flex max-w-3xl flex-col gap-5">
      <div><h2 className="text-2xl">{k.title}</h2><p className="mt-1 max-w-[64ch]">{k.intro}</p></div>
      <ul className="sheet divide-y divide-line">{k.pola.map((f) => { const v = Number(it[f.key]) || 0; return (
        <li key={f.key} className="grid items-center gap-x-5 gap-y-2 p-4 sm:grid-cols-[1fr_auto]">
          <div><label htmlFor={`${id}${f.key}`} className="font-bold">{f.label}</label><p id={`${id}${f.key}h`} className="text-soft">{f.opis}</p></div>
          <div className="flex items-center gap-2">
            <button type="button" className="btn size-11 !p-0 text-xl" aria-label={`${f.label}: mniej o ${k.skok} zł`} disabled={p.disabled || v === 0} onClick={() => set(f.key, v - k.skok)}>−</button>
            <input id={`${id}${f.key}`} aria-describedby={`${id}${f.key}h`} inputMode="numeric" autoComplete="off" maxLength={6} placeholder="0" disabled={p.disabled} value={text(it[f.key])} onChange={(e) => { const x = e.target.value.replace(/[.,]\d{0,2}$/, "").replace(/\D/g, ""); put({ [f.key]: x === "" ? "" : String(Math.min(k.suma, Number(x))) }); }} className="field num !w-28 text-right text-lg font-bold" />
            <button type="button" className="btn size-11 !p-0 text-xl" aria-label={`${f.label}: więcej o ${k.skok} zł`} disabled={p.disabled} onClick={() => set(f.key, v + k.skok)}>+</button>
          </div>
          <div className="h-2 rounded bg-paper sm:col-span-2" aria-hidden="true"><div className="h-2 rounded bg-ink" style={{ width: `${Math.min(100, (100 * v) / k.suma)}%` }} /></div>
        </li>
      ); })}</ul>
      <p role="status" className={`rounded-[14px] p-5 text-lg font-bold ${zostalo === 0 && puste.length === 0 ? "bg-ink text-white" : "border-2 border-ink bg-white"}`}>{zostalo > 0 ? `Zostało do podziału: ${zl(zostalo)}` : zostalo < 0 ? `Za dużo o ${zl(-zostalo)}. Skądś trzeba zabrać.` : puste.length ? `Suma się zgadza. Wpiszcie jeszcze 0 tam, gdzie nic nie dajecie: ${puste.map((x) => x.label.toLowerCase()).join(", ")}.` : `Rozdzielone całe ${liczba(k.suma)} zł. Skutek zobaczycie, gdy nauczyciel zakończy rundę.`}</p>
    </section>
  );
}

"use client";

import { T } from "../latwe";
import { PRAWA, gotoweD } from "@/lib/dopasuj";
import { Dopasuj } from "./dopasuj";
import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import { KLOCKI, MAX_KLOCKOW, OBRAZKI, TYPY, makietaPart, readMakieta, type MakietaData } from "@/lib/makieta";
import { itemDone, zdanieFirmy } from "@/lib/punkty";
import { KlocekWidok, Obrazek, Rama } from "../makieta";
import { FOCUS, Kroki, Pole, useKolejnosc } from "../pola";
import { jeden, pole, type RundaProps } from "./typ";

function Zdanie(p: RundaProps) {
  const { b, it, put } = jeden(p, "rozwiazanie");
  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-md"><Pole f={pole(b, "nazwa")} value={it.nazwa ?? ""} disabled={p.disabled} onChange={(v) => put({ nazwa: v })} /></div>
      <div className="grid gap-4 md:grid-cols-3">{["komu", "czym", "jak"].map((k) => <Pole key={k} f={pole(b, k)} value={it[k] ?? ""} disabled={p.disabled} onChange={(v) => put({ [k]: v })} />)}</div>
      <p aria-live="polite" className="head border-l-4 border-vairo pl-4 text-2xl font-bold">{zdanieFirmy({ rozwiazanie: it }) || "Pomagamy… Wasze zdanie ułoży się tutaj."}</p>
    </div>
  );
}
function Ryzyko(p: RundaProps) {
  const { b, it, put } = jeden(p, "ryzyko");
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[62ch]"><T>Każdy pomysł stoi na kilku założeniach. Znajdźcie to, bez którego cały się przewróci. Właśnie je sprawdzicie w następnej rundzie.</T></p>
      {b.fields.map((f) => <Pole key={f.key} f={f} value={it[f.key] ?? ""} disabled={p.disabled} onChange={(v) => put({ [f.key]: v })} />)}
    </div>
  );
}

function Klocki(p: RundaProps) {
  const m = readMakieta(p.values.makieta);
  const [sel, setSel] = useState<number | null>(null);
  const put = (c: Partial<MakietaData>) => p.patch({ makieta: { ...m, ...c } });
  const order = useKolejnosc(m.klocki, (klocki) => put({ klocki }));
  const cur = sel !== null ? m.klocki[sel] : undefined;
  const palette = Object.entries(KLOCKI).filter(([, k]) => k.types.includes(m.typ));
  const move = (d: number) => { if (sel === null) return; const to = sel + d; if (to < 0 || to >= m.klocki.length) return; order.move(sel, to); setSel(to); };
  return (
    <div className="flex flex-col gap-6">
      <fieldset disabled={p.disabled}><legend className="font-bold">Co budujecie?</legend>
        <div className="mt-2 flex flex-wrap gap-2">{TYPY.map((t) => (
          <label key={t.id} className={`btn ${FOCUS} ${m.typ === t.id ? "bg-ink text-white hover:bg-ink" : ""}`}><input type="radio" name="typ" className="sr-only" checked={m.typ === t.id} onChange={() => { setSel(null); put({ typ: t.id, klocki: m.klocki.filter((k) => KLOCKI[k.k].types.includes(t.id)) }); }} />{t.name}</label>
        ))}</div></fieldset>
      {m.typ === "papier" && <div className="max-w-xl"><Pole f={{ key: "opis", type: "short", label: "Co zbudowaliście i co można z tym zrobić?", min: 20, max: 200 }} value={m.opis} disabled={p.disabled} onChange={(v) => put({ opis: v })} /></div>}
      {m.typ && m.typ !== "papier" && (
        <div className="grid items-start gap-8 md:grid-cols-[1fr_19rem]">
          <div className="flex flex-col gap-6">
            <div><h2 className="text-xl">Klocki</h2><p className="text-soft"><T>Kliknijcie, żeby dodać. Potrzebne są co najmniej 4, w tym 2 z Waszym tekstem.</T></p>
              <div className="mt-2 flex flex-wrap gap-2">{palette.map(([k, def]) => <button key={k} type="button" className="btn" disabled={p.disabled || m.klocki.length >= MAX_KLOCKOW} onClick={() => { put({ klocki: [...m.klocki, { k, t: def.start }] }); setSel(m.klocki.length); }}>+ {def.name}</button>)}</div>
              {m.klocki.length >= MAX_KLOCKOW && <p className="mt-2 font-bold">Więcej się nie zmieści. Co można usunąć?</p>}</div>
            {cur && sel !== null && (
              <section className="sheet flex flex-col gap-4 p-5" aria-label="Zmiana klocka">
                <h2 className="text-xl">{KLOCKI[cur.k].name}</h2>
                {cur.k === "obrazek" ? (
                  <fieldset disabled={p.disabled}><legend className="font-bold">Wybierzcie obrazek</legend><div className="mt-2 flex flex-wrap gap-2">{OBRAZKI.map((o) => (
                    <label key={o} title={o} className={`grid size-12 cursor-pointer place-items-center rounded-lg border-2 ${FOCUS} ${cur.t === o ? "border-ink bg-ink text-white" : "border-line"}`}><input type="radio" name="obrazek" aria-label={o} className="sr-only" checked={cur.t === o} onChange={() => put({ klocki: m.klocki.map((x, i) => (i === sel ? { ...x, t: o } : x)) })} /><Obrazek name={o} size={24} /></label>
                  ))}</div></fieldset>
                ) : <label className="font-bold">Tekst<input value={cur.t} maxLength={60} disabled={p.disabled} autoComplete="off" onFocus={(e) => { if (cur.t === KLOCKI[cur.k].start) e.target.select(); }} onChange={(e) => put({ klocki: m.klocki.map((x, i) => (i === sel ? { ...x, t: e.target.value } : x)) })} className="field mt-1 font-normal" /></label>}
                {!p.disabled && <div className="flex flex-wrap gap-2"><button type="button" className="btn" disabled={sel === 0} onClick={() => move(-1)}><ArrowUp size={18} aria-hidden="true" />Wyżej</button><button type="button" className="btn" disabled={sel === m.klocki.length - 1} onClick={() => move(1)}><ArrowDown size={18} aria-hidden="true" />Niżej</button><button type="button" className="btn" onClick={() => { put({ klocki: m.klocki.filter((_, i) => i !== sel) }); setSel(null); }}><Trash2 size={18} aria-hidden="true" />Usuń</button></div>}
              </section>
            )}
          </div>
          <div className="md:sticky md:top-4">
            <Rama typ={m.typ}>
              {m.klocki.length === 0 && <p className="m-auto text-center text-soft">Pusto. Od czego zacznie klient?</p>}
              {m.klocki.map((b, i) => (
                <div key={i} data-poz={i} className={`relative rounded-md ${sel === i ? "outline-2 outline-offset-4 outline-vairo" : ""} ${order.drag === i ? "opacity-60" : ""}`}>
                  <button type="button" aria-label={`Zmień: ${KLOCKI[b.k].name}, ${b.t}`} aria-pressed={sel === i} onClick={() => setSel(i)} className="block w-full cursor-pointer pr-6 text-left"><KlocekWidok b={b} typ={m.typ} /></button>
                  {!p.disabled && <span aria-hidden="true" {...order.handle(i)} className="absolute -right-1.5 top-1/2 -translate-y-1/2 cursor-grab bg-white py-2 text-soft"><GripVertical size={20} /></span>}
                </div>
              ))}
            </Rama>
          </div>
        </div>
      )}
    </div>
  );
}

export function Prototyp(p: RundaProps) {
  const z = jeden(p, "rozwiazanie"), r = jeden(p, "ryzyko"), a = jeden(p, "prawa");
  const w = PRAWA.karty.map((_, i) => a.it[`p${i + 1}`] ?? "").join(",");
  return <Kroki steps={[
    { title: "Jedno zdanie", done: itemDone(z.b, z.it), el: <Zdanie {...p} /> },
    { title: "Co Was zatopi", done: itemDone(r.b, r.it), el: <Ryzyko {...p} /> },
    { title: "Klocki", done: makietaPart(p.values.makieta) >= 1, el: <Klocki {...p} /> },
    { title: "Czyje to jest?", done: gotoweD(PRAWA, w), el: <Dopasuj z={PRAWA} value={w} disabled={p.disabled} branzowa={p.extra.branzowa} onChange={(v) => a.put(Object.fromEntries(v.split(",").map((x, i) => [`p${i + 1}`, x])))} /> },
  ]} />;
}

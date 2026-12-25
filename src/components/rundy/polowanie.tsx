"use client";

import { T } from "../latwe";
import { useRef, useState } from "react";
import { itemDone, text, type Item } from "@/lib/punkty";
import { Kroki, Pole } from "../pola";
import { SCENY, type Miejsce } from "./sceny";
import { jeden, lista, pole, type RundaProps } from "./typ";

const NOTE = ["#ffe9a8", "#ffd3c0", "#cfeadf", "#d8e2fb", "#ecd9f3", "#e6e9c0"];
const sila = (it: Item) => Number(it.czesto || 0) * Number(it.boli || 0);
const has = (it: Item) => text(it.co) !== "";

function Lowy(p: RundaProps) {
  const { b, list, put, all } = lista(p, "problemy");
  const [scena, setScena] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [ask, setAsk] = useState("");
  const editor = useRef<HTMLDivElement>(null);
  const s = SCENY[scena];
  const free = list.findIndex((it) => !has(it));
  const show = (i: number, q: string) => { setOpen(i); setAsk(q); setTimeout(() => { editor.current?.scrollIntoView({ block: "nearest" }); editor.current?.querySelector<HTMLElement>("input")?.focus(); }, 0); };
  const hunt = (m: Miejsce) => { if (free < 0) return; put(free, { miejsce: m.name }); show(free, m.ask); };
  const count = list.filter(has).length;
  const place = (m: Miejsce) => <button key={m.name} type="button" disabled={p.disabled || free < 0} onClick={() => hunt(m)} className="min-h-10 cursor-pointer whitespace-nowrap rounded-full border-2 border-ink bg-white px-3.5 font-bold hover:bg-ink hover:text-white disabled:cursor-not-allowed">+ {m.name}</button>;
  return (
    <div className="flex flex-col gap-5">
      <div className="overflow-hidden rounded-[14px] border-2 border-ink bg-white">
        <div role="tablist" aria-label="Miejsce polowania" className="flex border-b-2 border-ink">
          {SCENY.map((x, i) => <button key={x.id} role="tab" type="button" aria-selected={i === scena} aria-controls="scena" onClick={() => setScena(i)} className={`min-h-12 flex-1 cursor-pointer font-bold ${i === scena ? "bg-ink text-white" : "hover:bg-paper"}`}>{x.name}</button>)}
        </div>
        <div id="scena" role="tabpanel" aria-label={s.name} className="relative">
          <svg viewBox="0 0 900 420" className="block w-full" aria-hidden="true">{s.art}</svg>
          <div className="hidden md:block">{s.places.map((m) => <span key={m.name} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${m.x}%`, top: `${m.y}%` }}>{place(m)}</span>)}</div>
          <div className="flex flex-wrap gap-2 p-3 md:hidden">{s.places.map((m) => place(m))}</div>
        </div>
      </div>
      {free < 0 && <p className="font-bold">Macie już sześć karteczek. Usuńcie jedną, jeśli chcecie dodać inną.</p>}
      {open !== null && (
        <div ref={editor} className="rounded-[14px] border-2 border-ink p-5" style={{ background: NOTE[open] }}>
          <p className="head text-xl font-bold">{ask || list[open].miejsce}</p>
          <div className="mt-3 flex flex-col gap-4">
            {["co", "kto"].map((k) => <Pole key={k} f={pole(b, k)} value={list[open][k] ?? ""} disabled={p.disabled} onChange={(v) => put(open, { [k]: v })} />)}
            <button type="button" className="btn self-start" onClick={() => setOpen(null)}>Przyklej karteczkę</button>
          </div>
        </div>
      )}
      <div>
        <h2 className="text-2xl">Wasze karteczki</h2>
        <p className="text-soft">{count === 0 ? "Kliknijcie miejsce na obrazku. Karteczka pojawi się tutaj." : `Macie ${count}. Potrzebne są co najmniej 3, zmieści się 6.`}</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((it, i) => has(it) && (
            <li key={i} className="flex min-h-36 flex-col justify-between gap-3 border border-ink/25 p-4" style={{ background: NOTE[i] }}>
              <div><p className="font-bold">{i + 1}. {it.miejsce}</p><p className="break-words">{it.co}</p><p className="mt-1 break-words text-ink/80">{it.kto || "Komu to przeszkadza?"}</p></div>
              {!p.disabled && <p className="flex gap-4"><button type="button" className="link" onClick={() => show(i, "")}>Popraw<span className="sr-only"> karteczkę {i + 1}</span></button><button type="button" className="link" onClick={() => { setOpen(null); all(list.map((x, k) => (k === i ? {} : x))); }}>Usuń<span className="sr-only"> karteczkę {i + 1}</span></button></p>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Mapa(p: RundaProps) {
  const { b, list, put } = lista(p, "problemy");
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const notes = list.map((it, i) => ({ it, i })).filter((x) => has(x.it));
  const [picked, setPicked] = useState(notes.find((x) => !x.it.czesto || !x.it.boli)?.i ?? notes[0]?.i ?? 0);
  if (notes.length === 0) return <p className="sheet p-5">Najpierw dodajcie karteczki w kroku „Polowanie”.</p>;
  const best = Math.max(...notes.map((x) => sila(x.it)));
  const half = (v: number) => String(Math.round(Math.min(5, Math.max(1, v)) * 2) / 2);
  const place = (i: number, e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const next = { czesto: half(1 + ((100 * (e.clientX - r.left)) / r.width - 4) / 23), boli: half(1 + ((100 * (r.bottom - e.clientY)) / r.height - 8) / 21) };
    if (next.czesto !== list[i].czesto || next.boli !== list[i].boli) put(i, next);
  };
  const cur = list[picked];
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <p className="mb-1 font-bold">Bardzo boli</p>
        <div ref={box} className="kratka relative aspect-[4/3] w-full rounded-[14px] border-2 border-ink">
          <div aria-hidden="true" className="absolute right-0 top-0 h-1/2 w-1/2 rounded-tr-[12px] bg-tint/80"><p className="p-3 text-right font-bold">Tu warto szukać firmy</p></div>
          {notes.map(({ it, i }, k) => {
            const set = it.czesto && it.boli;
            const x = set ? (Number(it.czesto) - 1) * 23 + 4 : 4 + k * 9, y = set ? (Number(it.boli) - 1) * 21 + 8 : 8;
            const twin = notes.slice(0, k).filter((o) => o.it.czesto === it.czesto && o.it.boli === it.boli && set).length;
            return (
              <button key={i} type="button" disabled={p.disabled} aria-pressed={picked === i} aria-label={`Problem ${i + 1}: ${it.co}. ${set ? `Częstość ${it.czesto}, ból ${it.boli} na 5` : "Jeszcze nie ustawiony"}. Strzałki przesuwają.`}
                onClick={() => setPicked(i)}
                onPointerDown={(e) => { drag.current = i; setPicked(i); e.currentTarget.setPointerCapture(e.pointerId); }}
                onPointerMove={(e) => { if (drag.current === i) place(i, e); }}
                onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
                onKeyDown={(e) => {
                  const d = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] }[e.key];
                  if (d) { e.preventDefault(); put(i, { czesto: half(Number(it.czesto || 3) + d[0]), boli: half(Number(it.boli || 3) + d[1]) }); }
                }}
                className={`head num absolute grid size-12 -translate-x-1/2 translate-y-1/2 cursor-grab place-items-center rounded-lg border-2 text-xl font-extrabold active:cursor-grabbing ${picked === i ? "z-10 border-[3px] border-ink" : "border-ink/60"} ${set ? "" : "border-dashed"}`}
                style={{ left: `calc(${x}% + ${twin * 16}px)`, bottom: `${y}%`, background: NOTE[i], touchAction: "none" }}>{i + 1}</button>
            );
          })}
        </div>
        <p className="mt-1 flex justify-between font-bold"><span>Trochę irytuje, rzadko</span><span>Codziennie</span></p>
        <p className="mt-2 text-soft"><T>Przeciągnijcie numery na mapę albo ustawcie je suwakami.</T></p>
      </div>
      <div className="flex flex-col gap-4">
        <div className="border border-ink/25 p-4" style={{ background: NOTE[picked] }}>
          <p className="font-bold">{picked + 1}. {cur.miejsce}</p><p className="break-words">{cur.co}</p>
          <div className="mt-3 flex flex-col gap-3">{["czesto", "boli"].map((k) => <Pole key={k + picked} f={pole(b, k)} value={cur[k] ?? ""} disabled={p.disabled} onChange={(v) => put(picked, { czesto: cur.czesto || "3", boli: cur.boli || "3", [k]: v })} />)}</div>
        </div>
        {best > 0 && <p role="status" className="rounded-[14px] bg-ink p-4 text-white">Najwyżej na mapie: <strong>problem {notes.filter((x) => sila(x.it) === best).map((x) => x.i + 1).join(" i ")}</strong>. Zgadzacie się z tym?</p>}
      </div>
    </div>
  );
}

function Wybor(p: RundaProps) {
  const { list } = lista(p, "problemy");
  const { b, it, put } = jeden(p, "wybor");
  const notes = list.map((x, i) => ({ x, i })).filter((n) => has(n.x)).sort((a, c) => sila(c.x) - sila(a.x));
  return (
    <div className="flex flex-col gap-6">
      <fieldset disabled={p.disabled}><legend className="head text-2xl font-bold">Który problem bierzecie?</legend>
        {notes.length === 0 && <p>Najpierw dodajcie karteczki.</p>}
        <div className="mt-3 flex flex-col gap-2">{notes.map(({ x, i }) => (
          <label key={i} className={`flex cursor-pointer items-start gap-3 border-2 p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${it.numer === String(i + 1) ? "border-ink" : "border-transparent"}`} style={{ background: NOTE[i] }}>
            <input type="radio" name="numer" className="mt-1 size-5 shrink-0 accent-[var(--ink)]" checked={it.numer === String(i + 1)} onChange={() => put({ numer: String(i + 1) })} />
            <span className="min-w-0"><span className="block break-words font-bold">{i + 1}. {x.co}</span><span>{x.kto}{sila(x) > 0 && `, częstość ${x.czesto.replace(".", ",")}, ból ${x.boli.replace(".", ",")} na 5`}</span></span>
          </label>
        ))}</div></fieldset>
      <Pole f={pole(b, "dlaczego")} value={it.dlaczego ?? ""} disabled={p.disabled} onChange={(v) => put({ dlaczego: v })} />
    </div>
  );
}

export function Polowanie(p: RundaProps) {
  const { b, list } = lista(p, "problemy");
  const w = jeden(p, "wybor");
  return <Kroki steps={[
    { title: "Polowanie", done: list.filter((x) => text(x.co).length >= 15 && text(x.kto).length >= 4).length >= 3, el: <Lowy {...p} /> },
    { title: "Mapa bólu", done: list.filter((x) => itemDone(b, x)).length >= 3, el: <Mapa {...p} /> },
    { title: "Wybór", done: itemDone(w.b, w.it), el: <Wybor {...p} /> },
  ]} />;
}

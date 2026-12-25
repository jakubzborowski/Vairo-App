"use client";

import { T } from "../latwe";
import { ArrowDown, ArrowUp, GripVertical, X } from "lucide-react";
import { MAX_SLAJDOW, SLAJD_MIN, itemDone, readSlajdy, slajdyDone } from "@/lib/punkty";
import { Makieta } from "../makieta";
import { Wykres } from "../miesiac";
import { Kroki, Pole, useKolejnosc } from "../pola";
import { jeden, pole, type RundaProps } from "./typ";

const GRUPY = ["Problem", "Dowody", "Rozwiązanie", "Rynek", "Dalej"] as const;

function Karty(p: RundaProps) {
  const slides = readSlajdy(p.values.slajdy);
  const put = (s: typeof slides) => p.patch({ slajdy: s });
  const full = slides.length >= MAX_SLAJDOW;
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[62ch]">To wszystko naprawdę zrobiliście. Wybierzcie od 4 do {MAX_SLAJDOW} kart, które razem opowiedzą Waszą historię.</p>
      <p role="status" className="font-bold">Wybrane: {slides.length}{full && ". Więcej się nie zmieści w trzech minutach."}</p>
      {GRUPY.map((g) => {
        const cards = p.extra.karty.filter((k) => k.grupa === g);
        if (!cards.length) return null;
        return (
          <fieldset key={g} disabled={p.disabled}><legend className="head text-xl font-bold">{g}</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">{cards.map((k) => {
              const on = slides.some((s) => s.id === k.id);
              return (
                <label key={k.id} className={`flex cursor-pointer items-start gap-3 rounded-[10px] border-2 p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink ${on ? "border-ink bg-tint" : "border-line bg-white"}`}>
                  <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--ink)]" checked={on} disabled={!on && full} onChange={() => put(on ? slides.filter((s) => s.id !== k.id) : [...slides, { id: k.id, t: "" }])} />
                  <span className="min-w-0"><span className="block font-bold">{k.tytul}</span><span className="block break-words text-soft">{k.fakt}</span></span>
                </label>
              );
            })}</div></fieldset>
        );
      })}
    </div>
  );
}

function Uklad(p: RundaProps) {
  const slides = readSlajdy(p.values.slajdy);
  const karty = new Map(p.extra.karty.map((k) => [k.id, k]));
  const put = (s: typeof slides) => p.patch({ slajdy: s });
  const order = useKolejnosc(slides, put);
  if (slides.length === 0) return <p className="sheet p-5">Najpierw wybierzcie karty w poprzednim kroku.</p>;
  const groups = new Set(slides.map((s) => karty.get(s.id)?.grupa));
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-[62ch]"><T>Przeciągnijcie slajdy albo użyjcie strzałek. Do każdego dopiszcie jedno zdanie, które powiecie na głos.</T></p>
      {!groups.has("Dowody") && <p className="border-l-4 border-vairo pl-3 font-bold"><T>Nie macie żadnego dowodu. Skąd publiczność ma wiedzieć, że to prawda?</T></p>}
      <ol className="flex flex-col gap-3">
        {slides.map((s, i) => {
          const k = karty.get(s.id);
          const name = k?.tytul ?? "Karta";
          return (
            <li key={s.id} data-poz={i} className={`sheet grid grid-cols-[2.2rem_minmax(0,1fr)] gap-x-3 p-4 sm:grid-cols-[2.2rem_minmax(0,1fr)_auto] ${order.drag === i ? "border-2 border-vairo" : ""}`}>
              <span {...(p.disabled ? {} : order.handle(i))} aria-hidden="true" className="flex cursor-grab flex-col items-center gap-1 text-soft"><span className="head num text-2xl font-extrabold text-ink">{i + 1}</span><GripVertical size={22} /></span>
              <div className="min-w-0"><h2 className="text-lg">{name}</h2><p className="break-words text-soft">{k?.fakt}</p>
                {s.id === "prototyp" && <details className="mt-2"><summary className="link">Zobacz prototyp</summary><div className="mt-3"><Makieta raw={p.extra.entries[3]?.makieta} /></div></details>}
                {s.id === "rynek" && <details className="mt-2"><summary className="link">Zobacz wykres</summary><Wykres months={p.extra.months} /></details>}
                <div className="mt-3"><Pole f={{ key: s.id, type: "short", label: k?.wzor ?? "Co powiecie?", min: SLAJD_MIN, max: 180 }} value={s.t} disabled={p.disabled} onChange={(v) => put(slides.map((x) => (x.id === s.id ? { ...x, t: v } : x)))} /></div></div>
              {!p.disabled && <div className="col-start-2 mt-3 flex gap-1.5 sm:col-start-3 sm:mt-0 sm:flex-col">
                <button type="button" className="btn size-11 min-h-0 p-0" aria-label={`Przesuń wyżej: ${name}`} disabled={i === 0} onClick={() => order.move(i, i - 1)}><ArrowUp size={20} aria-hidden="true" /></button>
                <button type="button" className="btn size-11 min-h-0 p-0" aria-label={`Przesuń niżej: ${name}`} disabled={i === slides.length - 1} onClick={() => order.move(i, i + 1)}><ArrowDown size={20} aria-hidden="true" /></button>
                <button type="button" className="btn size-11 min-h-0 p-0" aria-label={`Usuń slajd: ${name}`} onClick={() => put(slides.filter((x) => x.id !== s.id))}><X size={20} aria-hidden="true" /></button></div>}
            </li>
          );
        })}
      </ol>
      <p className="text-soft">Okładka z nazwą firmy i Waszym zdaniem z rundy 3 doda się sama.</p>
    </div>
  );
}

export function Prezentacja(p: RundaProps) {
  const n = jeden(p, "pitch");
  const slides = readSlajdy(p.values.slajdy);
  return <Kroki steps={[
    { title: "Karty", done: slides.length >= 4, el: <Karty {...p} /> },
    { title: "Kolejność i zdania", done: slajdyDone(p.values.slajdy) >= 4, el: <Uklad {...p} /> },
    { title: "Nazwa firmy", done: itemDone(n.b, n.it), el: <div className="max-w-md"><Pole f={pole(n.b, "nazwa")} value={n.it.nazwa ?? ""} disabled={p.disabled} onChange={(v) => n.put({ nazwa: v })} /></div> },
  ]} />;
}

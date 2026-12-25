"use client";

import { useState } from "react";
import { czytajD, type Zestaw } from "@/lib/dopasuj";
import { FOCUS } from "../pola";

/** Jedna karta naraz. Pomyłka pokazuje podpowiedź i można wybrać jeszcze raz. */
export function Dopasuj({ z, value, onChange, disabled, branzowa }: { z: Zestaw; value?: string; onChange: (v: string) => void; disabled?: boolean; branzowa: boolean }) {
  const a = czytajD(z, value);
  const [i, setI] = useState(() => Math.max(0, a.findIndex((x, k) => x !== z.karty[k].good)));
  const k = z.karty[i], opcje = k.opcje ?? z.opcje, picked = opcje.find((o) => o.id === a[i]), good = a[i] === k.good;
  const all = a.every((x, n) => x === z.karty[n].good);
  const bad = (picked && "bad" in picked && typeof picked.bad === "string" ? picked.bad : "") || k.bad || z.bad;
  return (
    <section className="flex max-w-3xl flex-col gap-5">
      <div><h2 className="text-2xl">{z.title}</h2><p className="mt-1 max-w-[64ch]">{z.intro}</p></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Karty">{z.karty.map((c, n) => <button key={n} type="button" aria-current={n === i ? "true" : undefined} aria-label={`Karta ${n + 1}${a[n] === c.good ? ", gotowa" : ""}`} onClick={() => setI(n)} className={`num grid size-11 cursor-pointer place-items-center rounded-full border-2 font-bold ${n === i ? "border-ink bg-ink text-white" : a[n] === c.good ? "border-good bg-white text-good" : "border-line bg-white"}`}>{a[n] === c.good ? "✓" : n + 1}</button>)}</div>
      <fieldset disabled={disabled} className="sheet p-5 sm:p-6">
        <legend className="sr-only">Karta {i + 1} z {z.karty.length}</legend>
        <p className="num text-soft">{i + 1} z {z.karty.length}</p>
        <p className="head text-xl font-bold">{(branzowa && k.qb) || k.q}</p>
        <div className="mt-4 flex flex-col gap-2">{opcje.map((o) => (
          <label key={o.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border-2 px-4 py-2 ${FOCUS} ${a[i] === o.id ? "border-ink bg-tint" : "border-line bg-white hover:border-ink"}`}>
            <input type="radio" name={`d-${z.title}-${i}`} className="size-5 shrink-0 accent-[var(--ink)]" checked={a[i] === o.id} onChange={() => onChange(a.map((x, n) => (n === i ? o.id : x)).join(","))} />{o.label}</label>
        ))}</div>
        <p role="status" className={`mt-4 min-h-12 border-l-4 pl-3 ${!a[i] ? "border-transparent" : good ? "border-good" : "border-bad"}`}>{a[i] && <><strong>{good ? "Tak. " : "Jeszcze nie. "}</strong>{good ? k.ok : bad}</>}</p>
        {good && !disabled && i < z.karty.length - 1 && <button type="button" className="btn btn-main mt-2" onClick={() => setI(i + 1)}>Następna karta</button>}
      </fieldset>
      {all && <p role="status" className="rounded-[14px] bg-ink p-5 text-lg text-white">{z.koniec}</p>}
    </section>
  );
}

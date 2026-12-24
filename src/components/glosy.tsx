"use client";

import { useState, useTransition } from "react";
import { glosuj, type Result } from "@/app/akcje";

export function Glosy({ teamKey, others, need, initial }: { teamKey: string; need: number; others: { id: number; name: string; firm: string }[]; initial: number[] }) {
  const [picked, setPicked] = useState(initial);
  const [r, setR] = useState<Result>(initial.length ? { ok: true } : {});
  const [pending, start] = useTransition();
  if (need === 0) return <p className="sheet p-5">W klasie nie ma innych zespołów, więc głosowanie się nie odbędzie.</p>;
  const toggle = (id: number) => { setR({}); setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-need))); };
  return (
    <fieldset className="sheet p-5 sm:p-6">
      <legend className="sr-only">Głosowanie</legend>
      <h2 className="text-2xl">Kto najlepiej udowodnił, że jest potrzebny?</h2>
      <p className="text-soft">{need === 1 ? "Wybierzcie jeden zespół." : "Wybierzcie dwa zespoły."} Swojego nie ma na liście.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {others.map((o) => (
          <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-[10px] border-2 p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink ${picked.includes(o.id) ? "border-ink bg-tint" : "border-line"}`}>
            <input type="checkbox" className="size-5 accent-[var(--ink)]" checked={picked.includes(o.id)} onChange={() => toggle(o.id)} />
            <span><span className="block font-bold">{o.firm}</span>{o.firm !== o.name && <span className="text-soft">Zespół {o.name}</span>}</span>
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button className="btn btn-main" disabled={pending || picked.length !== need} onClick={() => start(async () => setR(await glosuj(teamKey, picked)))}>Oddaj głosy</button>
        {r.ok && <p role="status" className="font-bold text-good">Głosy oddane. Możecie je zmienić do końca rundy.</p>}
        {r.error && <p role="alert" className="font-bold text-bad">{r.error}</p>}
      </div>
    </fieldset>
  );
}

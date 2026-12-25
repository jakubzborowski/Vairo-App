"use client";

import { useId, useState } from "react";
import type { Field } from "@/lib/lekcje";
import { fieldDone } from "@/lib/punkty";

export const FOCUS = "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink";
const chip = (on: boolean) => `btn ${FOCUS} ${on ? "bg-ink text-white hover:bg-ink" : ""}`;

export function Pole({ f, value, onChange, disabled }: { f: Field; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const missing = touched && value.trim() !== "" && !fieldDone(f, value) && f.min ? f.min - value.trim().length : 0;
  if (f.type === "choice" || f.type === "tags") {
    const many = f.type === "tags", picked = value.split(",").filter(Boolean);
    return (
      <fieldset disabled={disabled} className="min-w-0">
        <legend className="font-bold">{f.label}</legend>
        {f.hint && <p className="text-soft">{f.hint}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          {f.options?.map((o) => {
            const on = many ? picked.includes(o.value) : value === o.value;
            return (
              <label key={o.value} className={chip(on)}>
                <input type={many ? "checkbox" : "radio"} name={id} value={o.value} checked={on} className="sr-only"
                  onChange={() => onChange(many ? (on ? picked.filter((x) => x !== o.value) : [...picked, o.value]).join(",") : o.value)} />{o.label}
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }
  if (f.type === "scale") return (
    <div>
      <label htmlFor={id} className="font-bold">{f.label}</label>
      <input id={id} type="range" min={1} max={5} step={0.5} value={value || 3} disabled={disabled} aria-valuetext={value ? `${value} na 5` : "nie ustawiono"} onChange={(e) => onChange(e.target.value)} />
      <p className="flex justify-between text-soft"><span>{f.ends?.[0]}</span><span>{f.ends?.[1]}</span></p>
    </div>
  );
  const common = {
    id, value, disabled, className: "field mt-1.5", placeholder: f.example ? `Na przykład: ${f.example}` : undefined, onBlur: () => setTouched(true), maxLength: f.max ?? (f.type === "long" ? 600 : 120),
    "aria-describedby": `${id}h`, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="font-bold">{f.label}</label>
      <p id={`${id}h`} className="text-soft">{f.hint}{missing > 0 && <span className="block font-bold text-ink">Dopiszcie trochę więcej, brakuje około {missing} znaków.</span>}</p>
      {f.suggest && !disabled && <div className="mt-1.5 flex flex-wrap gap-1.5">{f.suggest.map((s) => <button key={s} type="button" aria-pressed={value === s} onClick={() => onChange(s)} className={`min-h-9 cursor-pointer rounded-full border-2 px-3 text-[15px] ${value === s ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>{s}</button>)}</div>}
      {f.type === "long" ? <textarea {...common} rows={3} /> : <input {...common} type={f.type === "number" ? "number" : "text"} autoComplete="off" />}
    </div>
  );
}

export type Krok = { title: string; done: boolean; el: React.ReactNode };
/** Jedna rzecz naraz. Kroki można przeskakiwać w obie strony. */
export function Kroki({ steps }: { steps: Krok[] }) {
  const [i, setI] = useState(() => Math.max(0, steps.findIndex((s) => !s.done)));
  const top = useId();
  const go = (n: number) => { setI(n); document.getElementById(top)?.scrollIntoView({ block: "start" }); };
  return (
    <div id={top} className="scroll-mt-4">
      <ol className="mb-6 flex flex-wrap gap-2" aria-label="Kroki rundy">
        {steps.map((s, k) => (
          <li key={s.title}><button type="button" onClick={() => setI(k)} aria-current={k === i ? "step" : undefined} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-b-4 px-3 font-bold ${k === i ? "border-vairo bg-white" : "border-line hover:bg-white"}`}>
            <span className={`num grid size-6 place-items-center rounded-full text-sm ${s.done ? "bg-good text-white" : "bg-ink text-white"}`} aria-hidden="true">{s.done ? "✓" : k + 1}</span>{s.title}<span className="sr-only">{s.done ? ", gotowe" : ""}</span></button></li>
        ))}
      </ol>
      {steps[i].el}
      {i < steps.length - 1 && <button type="button" className={`btn mt-6 ${steps[i].done ? "btn-main" : ""}`} onClick={() => go(i + 1)}>Dalej: {steps[i + 1].title.toLowerCase()}</button>}
    </div>
  );
}

/** Przestawianie na liście: uchwyt do przeciągania i zwykłe przyciski dla klawiatury. */
export function useKolejnosc<T>(list: T[], onChange: (next: T[]) => void) {
  const [drag, setDrag] = useState<number | null>(null);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= list.length || from === to) return;
    const next = [...list];
    next.splice(to, 0, next.splice(from, 1)[0]);
    onChange(next);
  };
  const handle = (i: number) => ({
    style: { touchAction: "none" as const },
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(i); },
    onPointerMove: (e: React.PointerEvent) => {
      if (drag === null) return;
      const over = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest<HTMLElement>("[data-poz]")).find(Boolean);
      const to = Number(over?.dataset.poz);
      if (over && Number.isInteger(to) && to !== drag) { move(drag, to); setDrag(to); }
    },
    onPointerUp: () => setDrag(null),
    onPointerCancel: () => setDrag(null),
  });
  return { drag, move, handle };
}

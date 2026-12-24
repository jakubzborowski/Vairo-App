"use client";

import { useCallback, useId, useState, useTransition } from "react";
import { poprawione, zapisz } from "@/app/akcje";
import type { Block, Field, Lesson } from "@/lib/lekcje";
import { fieldDone, itemDone, items, lessonPoints, lessonProgress, text, type Values } from "@/lib/punkty";
import { Stan, useAutosave } from "./zapis";

type Item = Record<string, string>;

function Pole({ f, value, onChange, disabled }: { f: Field; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const missing = touched && value.trim() !== "" && !fieldDone(f, value) && f.min ? f.min - value.trim().length : 0;
  if (f.type === "choice") return (
    <fieldset disabled={disabled}>
      <legend className="font-bold">{f.label}</legend>
      {f.hint && <p className="text-soft">{f.hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {f.options?.map((o) => (
          <label key={o.value} className={`btn has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink ${value === o.value ? "bg-ink text-white hover:bg-ink" : ""}`}>
            <input type="radio" name={id} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />{o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
  const common = {
    id, value, disabled, className: "field mt-1.5", placeholder: f.example ? `Na przykład: ${f.example}` : undefined, onBlur: () => setTouched(true),
    "aria-describedby": `${id}h`, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  };
  return (
    <div>
      <label htmlFor={id} className="font-bold">{f.label}</label>
      <p id={`${id}h`} className="text-soft">{f.hint}{missing > 0 && <span className="block font-bold text-ink">Dopiszcie trochę więcej, brakuje około {missing} znaków.</span>}</p>
      {f.type === "long" ? <textarea {...common} maxLength={600} rows={3} /> : <input {...common} type={f.type === "number" ? "number" : "text"} min={f.type === "number" ? 0 : undefined} maxLength={f.max ?? 120} autoComplete="off" />}
    </div>
  );
}

function Blok({ b, values, set, disabled }: { b: Block; values: Values; set: (key: string, v: unknown) => void; disabled: boolean }) {
  const list = items(b, values);
  // Otwarty wpis wybieramy raz, na wejściu. Inaczej zamykałby się w trakcie pisania.
  const [firstOpen] = useState(() => list.findIndex((it) => !itemDone(b, it)));
  const change = (i: number, key: string, v: string) => {
    const next: Item[] = list.map((it, k) => (k === i ? { ...it, [key]: v } : it));
    set(b.key, b.kind === "single" ? next[0] : next);
  };
  if (b.kind === "single") return (
    <section className="sheet flex flex-col gap-5 p-5 sm:p-6">
      {b.title && <h2 className="text-2xl">{b.title}</h2>}
      {b.fields.map((f) => <Pole key={f.key} f={f} value={list[0][f.key] ?? ""} disabled={disabled} onChange={(v) => change(0, f.key, v)} />)}
    </section>
  );
  return (
    <section>
      <h2 className="text-2xl">{b.title}</h2>
      <p className="text-soft">Potrzebne są co najmniej {b.required}. Każdy pełny wpis to {b.points} pkt.</p>
      <div className="mt-3 flex flex-col gap-3">
        {list.map((it, i) => {
          const done = itemDone(b, it);
          return (
            <details key={i} open={i === firstOpen || undefined} className="sheet group">
              <summary className="flex cursor-pointer items-center justify-between gap-3 rounded-[14px] px-5 py-4 font-bold">
                <span className="min-w-0 truncate">{b.item} {i + 1}{text(it[b.fields[0].key]) ? `: ${text(it[b.fields[0].key])}` : i >= b.required ? " (dodatkowo)" : ""}</span>
                <span className={`shrink-0 ${done ? "text-good" : "text-soft"}`}>{done ? "Gotowe" : "Do uzupełnienia"}</span>
              </summary>
              <div className="flex flex-col gap-5 border-t border-line p-5">
                {b.fields.map((f) => <Pole key={f.key} f={f} value={it[f.key] ?? ""} disabled={disabled} onChange={(v) => change(i, f.key, v)} />)}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}

export function Praca({ teamKey, lesson, initial, editable, note, fixed }: { teamKey: string; lesson: Lesson; initial: Values; editable: boolean; note?: string; fixed?: boolean }) {
  const [values, setValues] = useState<Values>(initial);
  const send = useCallback((v: Values) => zapisz(teamKey, lesson.n, v), [teamKey, lesson.n]);
  const { status, save, flush } = useAutosave<Values>(send);
  const [pending, start] = useTransition();
  const set = (key: string, v: unknown) => { const next = { ...values, [key]: v }; setValues(next); save(next); };
  const progress = lessonProgress(lesson, values);
  return (
    <div className="flex flex-col gap-7">
      {note && (
        <div className="rounded-[14px] border-2 border-bad bg-white p-5">
          <h2 className="text-xl">Nauczyciel prosi o poprawkę</h2>
          <p className="mt-1">{note}</p>
          {fixed ? <p className="mt-3 font-bold text-good">Wysłane. Nauczyciel to sprawdzi.</p> : <button className="btn mt-3" disabled={pending} onClick={() => start(async () => { await flush(); await poprawione(teamKey, lesson.n); })}>Poprawione, wyślij</button>}
        </div>
      )}
      {lesson.blocks?.map((b) => <Blok key={b.key} b={b} values={values} set={set} disabled={!editable} />)}
      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t-2 border-ink bg-paper px-4 py-3">
        {editable ? <Stan status={status} /> : <p className="text-soft">Ta runda jest zamknięta. Możecie ją czytać.</p>}
        <p className="num font-bold">{progress === 100 ? "Komplet" : `Gotowe w ${progress}%`}, {lessonPoints(lesson, values)} pkt</p>
      </div>
    </div>
  );
}

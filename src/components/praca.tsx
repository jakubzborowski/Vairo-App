"use client";

import { useCallback, useState, useTransition } from "react";
import { poprawione, zapisz } from "@/app/akcje";
import type { Lesson } from "@/lib/lekcje";
import { lessonPoints, lessonProgress, type Values } from "@/lib/punkty";
import { Polowanie } from "./rundy/polowanie";
import { Prezentacja } from "./rundy/prezentacja";
import { Prototyp } from "./rundy/prototyp";
import { Rozmowa } from "./rundy/rozmowa";
import { WagaDowodow } from "./rundy/waga";
import type { Extra, RundaProps } from "./rundy/typ";
import { KrokiGry } from "./rundy/kroki-gry";
import { Stan, useAutosave } from "./zapis";

const RUNDY: Record<number, React.ComponentType<RundaProps>> = { 1: Polowanie, 2: Rozmowa, 3: Prototyp, 4: WagaDowodow, 11: Prezentacja };

export function Praca({ teamKey, lesson, initial, editable, note, fixed, extra, wersja }: { wersja: number; teamKey: string; lesson: Lesson; initial: Values; editable: boolean; note?: string; fixed?: boolean; extra: Extra }) {
  const [values, setValues] = useState<Values>(initial);
  const send = useCallback((v: Values, base: unknown) => zapisz(teamKey, lesson.n, v, base), [teamKey, lesson.n]);
  const { status, save, flush } = useAutosave<Values>(send, initial, setValues, lesson.kroki ? 300 : 1000, { dane: initial, wersja });
  const [pending, start] = useTransition();
  const patch = (p: Values) => { const next = { ...values, ...p }; setValues(next); save(next); };
  const progress = lessonProgress(lesson, values);
  const Runda = lesson.kroki ? KrokiGry : RUNDY[lesson.n];
  return (
    <div className="flex flex-col gap-7" onBlur={() => void flush()}>
      {note && (
        <div className="rounded-[14px] border-2 border-bad bg-white p-5">
          <h2 className="text-xl">Nauczyciel prosi o poprawkę</h2>
          <p className="mt-1">{note}</p>
          {fixed ? <p className="mt-3 font-bold text-good">Wysłane. Nauczyciel to sprawdzi.</p> : <button className="btn mt-3" disabled={pending} onClick={() => start(async () => { await flush(); await poprawione(teamKey, lesson.n); })}>Poprawione, wyślij</button>}
        </div>
      )}
      <Runda lesson={lesson} values={values} patch={patch} disabled={!editable} extra={extra} />
      <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t-2 border-ink bg-paper px-4 py-3">
        {editable ? <Stan status={status} /> : <p className="text-soft">Ta runda jest zamknięta. Możecie ją czytać.</p>}
        <p className="num font-bold">{lesson.kroki && "Zadania: "}{progress === 100 ? "Komplet" : `Gotowe w ${progress}%`}, {lessonPoints(lesson, values)} pkt</p>
      </div>
    </div>
  );
}

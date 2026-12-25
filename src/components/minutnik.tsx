"use client";

import { useEffect, useState } from "react";
import type { Step } from "@/lib/lekcje";

const two = (n: number) => String(n).padStart(2, "0");
export function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);
  return now;
}
/** Który krok scenariusza powinien teraz trwać. */
export function stepAt(steps: Step[], startedAt: number, now: number) {
  const elapsed = Math.max(0, (now - startedAt) / 1000);
  let end = 0;
  for (let i = 0; i < steps.length; i++) {
    end += steps[i].min * 60;
    if (elapsed < end) return { index: i, left: Math.ceil(end - elapsed) };
  }
  return { index: steps.length - 1, left: 0 };
}

export function Minutnik({ steps, startedAt, big, paused = 0 }: { steps: Step[]; startedAt: number; big?: boolean; paused?: number }) {
  const real = useNow();
  const now = real === null ? null : paused || real;
  if (now === null) return <span className="num">--:--</span>;
  const { index, left } = stepAt(steps, startedAt, now);
  return (
    <div>
      <p className={`head num font-bold ${big ? "text-[clamp(3rem,7vw,6rem)]" : "text-4xl"}`} role="timer">{Math.floor(left / 60)}:{two(left % 60)}</p>
      <p className={big ? "text-xl" : ""}>{paused ? "Przerwa" : left === 0 ? "Czas lekcji minął" : steps[index].title}</p>
    </div>
  );
}

export function Scenariusz({ steps, startedAt, live, paused = 0 }: { steps: Step[]; startedAt: number; live: boolean; paused?: number }) {
  const real = useNow();
  const now = real === null ? null : paused || real;
  const active = live && now !== null ? stepAt(steps, startedAt, now) : null;
  return (
    <ol className="flex flex-col">
      {steps.map((s, i) => {
        const on = active?.index === i;
        return (
          <li key={s.title} aria-current={on ? "step" : undefined} className={`grid grid-cols-[4.2rem_1fr] gap-4 border-t border-line px-5 py-4 ${on ? "bg-tint" : ""}`}>
            <p className="head num pt-0.5 text-lg font-bold">{on && active ? `${Math.floor(active.left / 60)}:${two(active.left % 60)}` : `${s.min} min`}</p>
            <div>
              <h3 className="text-lg">{s.title}</h3>
              <p className="mt-1 text-soft">{s.todo}</p>
              {s.say && <p className="mt-2 border-l-4 border-vairo pl-3 font-bold">„{s.say}”</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

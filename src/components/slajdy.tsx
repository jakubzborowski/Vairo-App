"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export type Slajd = { title: string; body?: string; facts?: string[]; cover?: boolean };

export function Slajdy({ slides, back }: { slides: Slajd[]; back: string }) {
  const [i, setI] = useState(0);
  const go = useCallback((d: number) => setI((v) => Math.min(slides.length - 1, Math.max(0, v + d))), [slides.length]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (["ArrowRight", "PageDown"].includes(e.key)) go(1);
      if (["ArrowLeft", "PageUp"].includes(e.key)) go(-1);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [go]);
  const s = slides[i];
  return (
    <main id="tresc" className={`flex min-h-dvh flex-col ${s.cover ? "bg-ink text-white" : "bg-white"}`}>
      <section aria-live="polite" className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-8 px-6 py-10 sm:px-12">
        <h1 className={s.cover ? "text-[clamp(3rem,11vw,9rem)]" : "text-[clamp(1.6rem,3vw,2.5rem)]"}>{s.title}</h1>
        {s.body && <p className={`max-w-[32ch] ${s.cover ? "max-w-[40ch] text-[clamp(1.4rem,2.6vw,2.3rem)]" : "head text-[clamp(1.7rem,4vw,3.6rem)] font-semibold leading-[1.18]"}`} style={{ maxWidth: s.cover ? "40ch" : (s.body.length > 160 ? "44ch" : "30ch"), fontSize: !s.cover && s.body.length > 160 ? "clamp(1.3rem,2.7vw,2.4rem)" : undefined }}>{s.body}</p>}
        {s.facts && <ul className="flex flex-wrap gap-x-12 gap-y-3 text-[clamp(1.1rem,1.9vw,1.7rem)]">{s.facts.map((f) => <li key={f} className="num border-l-4 border-vairo pl-4">{f}</li>)}</ul>}
      </section>
      <nav aria-label="Slajdy" className={`flex items-center justify-between gap-4 px-6 py-4 ${s.cover ? "" : "border-t border-line"}`}>
        <Link href={back} className="link">Zamknij</Link>
        <span className="flex items-center gap-3"><button className="btn" onClick={() => go(-1)} disabled={i === 0}>Wstecz</button><span className="num">{i + 1} z {slides.length}</span><button className="btn" onClick={() => go(1)} disabled={i === slides.length - 1}>Dalej</button></span>
      </nav>
    </main>
  );
}

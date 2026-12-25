"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export type Slajd = { id: string; title: string; body: string; fact: string; cover: boolean; visual?: React.ReactNode };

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
      <section aria-live="polite" className={`mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-10 px-6 py-10 sm:px-12 ${s.visual ? "md:grid-cols-2" : ""}`}>
        <div className="flex min-w-0 flex-col gap-7">
          <h1 className={`break-words ${s.cover ? "text-[clamp(3rem,10vw,8.5rem)]" : "text-[clamp(1.5rem,2.6vw,2.2rem)]"}`}>{s.title}</h1>
          <p className={s.cover ? "max-w-[40ch] text-[clamp(1.4rem,2.6vw,2.3rem)]" : `head max-w-[26ch] break-words font-semibold leading-[1.18] ${s.body.length > 90 ? "text-[clamp(1.4rem,2.8vw,2.5rem)]" : "text-[clamp(1.8rem,4vw,3.6rem)]"}`}>{s.body}</p>
          {s.fact && !s.visual && <p className="max-w-[52ch] break-words border-l-4 border-vairo pl-4 text-[clamp(1.1rem,1.7vw,1.5rem)]">{s.fact}</p>}
        </div>
        {s.visual}
      </section>
      <nav aria-label="Slajdy" className={`flex items-center justify-between gap-4 px-6 py-4 ${s.cover ? "" : "border-t border-line"}`}>
        <Link href={back} className="link">Zamknij</Link>
        <span className="flex items-center gap-3"><button className="btn" onClick={() => go(-1)} disabled={i === 0}>Wstecz</button><span className="num">{i + 1} z {slides.length}</span><button className="btn" onClick={() => go(1)} disabled={i === slides.length - 1}>Dalej</button></span>
      </nav>
    </main>
  );
}

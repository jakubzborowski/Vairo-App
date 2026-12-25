import type { GraId } from "@/lib/gry";
import type { Wynik } from "@/lib/gry/skutki";
import { START_MAI } from "@/lib/gry/skutki";
import { zl } from "@/lib/format";

const Kwota = ({ v }: { v?: number }) => (v === undefined ? null : <span className={`num shrink-0 font-bold ${v < 0 ? "text-bad" : v > 0 ? "text-good" : ""}`}>{v > 0 ? "+" : ""}{zl(v)}</span>);

/** Co wynikło z decyzji. Pokazujemy dopiero po zamknięciu rundy. */
export function Skutki({ gra, w }: { gra: GraId; w: Wynik }) {
  return (
    <section aria-labelledby="skutki" className="flex flex-col gap-5">
      <h2 id="skutki" className="text-3xl">Co z tego wyszło</h2>
      <ul className="sheet divide-y divide-line">{w.zdarzenia.map((z, i) => (
        <li key={i} className="flex items-start justify-between gap-5 p-4 sm:px-5"><span className="min-w-0"><span className="block text-lg font-bold">{z.t}</span><span className="block max-w-[64ch]">{z.text}</span></span><Kwota v={z.zl} /></li>
      ))}</ul>
      <p className="flex flex-wrap gap-x-8 gap-y-1 text-lg">{gra === "pieniadze" && <span>Na koncie Mai: <strong className={`num ${w.konto < 0 ? "text-bad" : ""}`}>{zl(w.konto)}</strong>{w.konto < 0 && " (do spłacenia)"}</span>}{!!w.dlug && <span>Do spłaty za laptop: <strong className="num">{zl(w.dlug)}</strong></span>}{w.max > 0 && <span>Punkty za decyzje: <strong className="num">{w.pkt} z {w.max}</strong></span>}</p>
      {w.inne.length > 0 && <details className="sheet p-5"><summary className="cursor-pointer font-bold">A gdyby stało się inaczej?</summary><ul className="mt-3 flex flex-col gap-3">{w.inne.map((z, i) => <li key={i} className="flex items-start justify-between gap-5 border-t border-line pt-3"><span className="min-w-0"><strong>{z.t}.</strong> {z.text}</span><Kwota v={z.zl} /></li>)}</ul></details>}
    </section>
  );
}

/** Konto Mai miesiąc po miesiącu, w zwykłych słupkach z kwotą obok. */
export function Konto({ wyniki }: { wyniki: Wynik[] }) {
  const rows = [{ n: "Start", v: START_MAI }, ...wyniki.map((w) => ({ n: `Miesiąc ${w.round}`, v: w.konto }))];
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.v)));
  return (
    <section aria-labelledby="konto" className="sheet p-5 sm:p-6"><h2 id="konto" className="text-2xl">Konto Mai</h2>
      <ul className="mt-3 flex flex-col gap-2">{rows.map((r) => <li key={r.n} className="grid grid-cols-[6rem_1fr_6.5rem] items-center gap-3"><span>{r.n}</span><span className="h-5 rounded bg-paper" aria-hidden="true"><span className={`block h-5 rounded ${r.v < 0 ? "bg-bad" : "bg-ink"}`} style={{ width: `${Math.max(1, (100 * Math.abs(r.v)) / max)}%` }} /></span><span className={`num text-right font-bold ${r.v < 0 ? "text-bad" : ""}`}>{zl(r.v)}</span></li>)}</ul>
    </section>
  );
}

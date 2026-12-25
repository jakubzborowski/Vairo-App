import Link from "next/link";
import { Dolacz } from "@/components/formularze";
import { Pionek } from "@/components/tor";
import { GRY } from "@/lib/gry";
import { LEKCJE } from "@/lib/lekcje";

export default async function Home({ searchParams }: { searchParams: Promise<{ kod?: string }> }) {
  const kod = String((await searchParams).kod ?? "").slice(0, 8);
  return (
    <main id="tresc" className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-8">
      <header className="flex items-center justify-between gap-4">
        <p className="head text-xl font-extrabold">Vairo dla szkół</p>
        <nav className="flex gap-5"><Link className="link" href="/program">Program</Link><Link className="link" href="/nauczyciel">Dla nauczyciela</Link></nav>
      </header>
      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1fr_24rem]">
        <div>
          <h1 className="text-[clamp(2.4rem,5.6vw,4.3rem)]">Znajdźcie problem. Załóżcie firmę. Przetrwajcie sześć miesięcy.</h1>
          <p className="mt-5 max-w-[56ch] text-xl">Gra na 12 lekcji dla szkół średnich, a obok dwie krótsze: o pieniądzach i o pracy. Najpierw sprawdzacie własny pomysł na prawdziwych ludziach, potem prowadzicie tę firmę na rynku w grze.</p>
        </div>
        <section className="sheet p-6 lg:row-span-2" aria-labelledby="dolacz"><h2 id="dolacz" className="mb-4 text-2xl">Dołączcie jako zespół</h2><Dolacz kod={kod} /></section>
        <section aria-label="Przebieg gry" className="kratka overflow-hidden rounded-[14px] border-2 border-ink">
          <ol className="grid grid-cols-2 sm:grid-cols-4">
            {LEKCJE.map((l) => (
              <li key={l.n} className="flex min-h-28 flex-col justify-between border-b border-r border-line bg-white/85 p-3">
                <span className="flex items-start justify-between"><span className="head num text-2xl font-extrabold">{l.n}</span>{[1, 5, 12].includes(l.n) && <Pionek name={{ 1: "A", 5: "B", 12: "C" }[l.n]!} color={l.n === 1 ? 0 : l.n === 5 ? 1 : 2} size={26} />}</span>
                <span className="font-bold leading-tight">{l.title}</span>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="krotsze" className="lg:col-span-2"><h2 id="krotsze" className="text-3xl">Dwie krótsze gry</h2>
          <ul className="mt-4 grid gap-5 md:grid-cols-2">{[GRY.pieniadze, GRY.praca].map((g) => <li key={g.id} className="sheet p-6"><h3 className="text-2xl">{g.name}</h3><p className="text-soft">{g.ile}</p><p className="mt-2">{g.opis}</p><p className="mt-3"><Link className="link" href={`/program?gra=${g.id}`}>Zobacz lekcje<span className="sr-only"> gry {g.name}</span></Link></p></li>)}</ul></section>
      </div>
      <footer className="mt-16 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5"><Link className="link" href="/dane">Dane i prywatność</Link><Link className="link" href="/dostepnosc">Dostępność</Link><Link className="link" href="/druk/szkola">Informacja dla szkoły</Link></footer>
    </main>
  );
}

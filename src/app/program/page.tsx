import Link from "next/link";
import { CELE } from "@/lib/bilety";
import { LEKCJE } from "@/lib/lekcje";

export const metadata = { title: "Program 12 lekcji" };
export default function Program() {
  return (
    <main id="tresc" className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-8">
      <Link href="/" className="link">Strona główna</Link>
      <h1 className="mt-6 text-5xl">Program 12 lekcji</h1>
      <p className="mt-3 max-w-[62ch] text-lg">Każda lekcja trwa 45 minut i ma gotowy scenariusz oraz kartę pracy. Odnosimy ją do punktów podstawy programowej przedmiotu biznes i zarządzanie.</p>
      <p className="mt-3">Podstawa programowa wymienia wśród zalecanych metod m.in. pracę zespołową, symulacje biznesowe i elementy grywalizacji (Dz.U. 2024 poz. 1019, s. 235; dla szkoły branżowej I stopnia Dz.U. 2026 poz. 1012, s. 87).</p>
      <p className="mt-3"><Link className="link" href="/druk/ocenianie">Jak ocenić projekt: kryteria, zdania dla uczniów, kartka dla rodziców</Link></p>
      {(["Odkrywanie", "Rynek", "Finał"] as const).map((part) => (
        <section key={part} className="mt-10">
          <h2 className="text-3xl">{part}</h2>
          <ul className="sheet mt-3 divide-y divide-line">
            {LEKCJE.filter((l) => l.part === part).map((l) => (
              <li key={l.n} className="grid gap-x-5 gap-y-1 p-5 sm:grid-cols-[3rem_1fr]">
                <span className="head num text-3xl font-extrabold">{l.n}</span>
                <div>
                  <h3 className="text-xl">{l.title}</h3>
                  <p className="mt-1">{l.mission}</p>
                  <p className="mt-1 text-soft">Cel: {CELE[l.n].cel}.</p>
                  <p className="mt-1 text-soft">{l.podstawa.join(", ")}{l.czesciowo.length > 0 && `${l.podstawa.length ? "; c" : "C"}zęściowo ${l.czesciowo.join(", ")}`}</p>
                  <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1"><Link className="link" href={`/druk/scenariusz/${l.n}`}>Scenariusz<span className="sr-only"> lekcji {l.n}</span></Link><Link className="link" href={`/druk/karta/${l.n}`}>Karta pracy<span className="sr-only"> do lekcji {l.n}</span></Link><Link className="link" href={`/druk/bilet/${l.n}`}>{l.n === 12 ? "Samoocena" : "Bilet wyjścia"}<span className="sr-only"> do lekcji {l.n}</span></Link></p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

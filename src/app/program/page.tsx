import Link from "next/link";
import { CELE } from "@/lib/bilety";
import { GRY, isGra, slug } from "@/lib/gry";

export const metadata = { title: "Program lekcji" };
export default async function Program({ searchParams }: { searchParams: Promise<{ gra?: string }> }) {
  const q = (await searchParams).gra, gra = GRY[isGra(q) ? q : "firma"];
  const parts = [...new Set(gra.lekcje.map((l) => l.part))];
  return (
    <main id="tresc" className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-8">
      <Link href="/" className="link">Strona główna</Link>
      <h1 className="mt-6 text-5xl">Program lekcji</h1>
      <nav aria-label="Gry" className="mt-5 flex flex-wrap gap-2">{Object.values(GRY).map((g) => <Link key={g.id} href={`/program?gra=${g.id}`} aria-current={g.id === gra.id ? "page" : undefined} className={`btn ${g.id === gra.id ? "bg-ink text-white hover:bg-ink" : ""}`}>{g.name}, {g.ile}</Link>)}</nav>
      <p className="mt-6 max-w-[62ch] text-lg">{gra.opis} Każda lekcja trwa 45 minut i ma gotowy scenariusz, kartę pracy i stronę do powtórki. Odnosimy ją do punktów podstawy programowej przedmiotu biznes i zarządzanie.</p>
      {gra.id === "firma" ? <><p className="mt-3">Podstawa programowa wymienia wśród zalecanych metod m.in. pracę zespołową, symulacje biznesowe i elementy grywalizacji (Dz.U. 2024 poz. 1019, s. 235; dla szkoły branżowej I stopnia Dz.U. 2026 poz. 1012, s. 87).</p>
      <p className="mt-3"><Link className="link" href="/druk/ocenianie">Jak ocenić projekt: kryteria, zdania dla uczniów, kartka dla rodziców</Link></p></>
        : <><p className="mt-3"><Link className="link" href="/druk/ocenianie">Jak ocenić pracę uczniów</Link></p><p className="mt-3 max-w-[62ch]">Bohater jest zmyślony. Uczniowie nie wpisują do gry niczego o swoich pieniądzach, rodzinie ani planach: to zostaje na ich kartkach. Kwoty i przepisy są z grudnia 2026 i dotyczą roku 2027.</p></>}
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1"><Link className="link" href="/druk/start">Jak poprowadzić pierwszą lekcję</Link><Link className="link" href="/druk/slowniczek">Słowniczek polsko-ukraiński</Link></p>
      {parts.map((part) => (
        <section key={part} className="mt-10">
          <h2 className="text-3xl">{parts.length > 1 ? part : "Lekcje"}</h2>
          <ul className="sheet mt-3 divide-y divide-line">
            {gra.lekcje.filter((l) => l.part === part).map((l) => { const s = slug(l); return (
              <li key={s} className="grid gap-x-5 gap-y-1 p-5 sm:grid-cols-[3rem_1fr]">
                <span className="head num text-3xl font-extrabold">{l.n}</span>
                <div>
                  <h3 className="text-xl">{l.title}</h3>
                  <p className="mt-1">{l.mission}</p>
                  <p className="mt-1 text-soft">Cel: {CELE[s].cel}.</p>
                  <p className="mt-1 text-soft">{l.podstawa.join(", ")}{l.czesciowo.length > 0 && `${l.podstawa.length ? "; c" : "C"}zęściowo ${l.czesciowo.join(", ")}`}</p>
                  <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">{[["scenariusz", "Scenariusz"], ["karta", "Karta pracy"], ["bilet", s === "12" ? "Samoocena" : "Bilet wyjścia"], ["nauka", "Co warto zapamiętać"], ["ankieta", "Ankieta"]].map(([k, t]) => <Link key={k} className="link" href={`/druk/${k}/${s}`}>{t}<span className="sr-only">, lekcja {l.n}</span></Link>)}</p>
                </div>
              </li>
            ); })}
          </ul>
        </section>
      ))}
    </main>
  );
}

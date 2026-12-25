import Link from "next/link";
import { notFound } from "next/navigation";
import { Drukuj } from "@/components/formularze";
import { GRY, WSZYSTKIE, slug, zeSlugu } from "@/lib/gry";
import { NAUKA } from "@/lib/nauka";

export const generateStaticParams = () => WSZYSTKIE.map((l) => ({ n: slug(l) }));
export const metadata = { title: "Co warto zapamiętać" };

/** Jedna strona do powtórki. Na ekranie odpowiedzi są zakryte, bo próba przypomnienia uczy więcej niż czytanie. */
export default async function NaukaDruk({ params }: { params: Promise<{ n: string }> }) {
  const l = zeSlugu((await params).n);
  if (!l) notFound();
  const n = NAUKA[slug(l)], gra = GRY[l.gra ?? "firma"];
  const inne = gra.lekcje.filter((x) => Math.abs(x.n - l.n) === 1);
  return (
    <main id="tresc" className="wydruk print:text-[10.5pt]">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href={`/program?gra=${gra.id}`} className="link">Wszystkie lekcje</Link><Drukuj /></nav>
      <p>{gra.name}, lekcja {l.n}. Co warto zapamiętać</p>
      <h1 className="text-4xl">{l.title}</h1>
      <h2 className="mt-6 text-2xl">Pojęcia</h2>
      <dl className="mt-2">{n.pojecia.map(([a, b]) => <div key={a} className="razem grid gap-x-5 border-t border-neutral-400 py-2 sm:grid-cols-[52mm_1fr] print:grid-cols-[52mm_1fr]"><dt className="font-bold">{a}</dt><dd>{b}</dd></div>)}</dl>
      {n.wzor && <section className="razem mt-5"><h2 className="text-2xl">Wzór</h2>{n.wzor.map((w) => <p key={w} className="mt-2 border-2 border-black p-3 font-bold">{w}</p>)}</section>}
      <section className="razem mt-5"><h2 className="text-2xl">Przykład</h2><p className="mt-1">{n.przyklad}</p></section>
      <section className="mt-5"><h2 className="text-2xl">Sprawdź się</h2><p className="no-print">Najpierw odpowiedz w głowie albo na kartce, potem odsłoń odpowiedź.</p>
        <ol className="mt-2 list-decimal pl-6">{n.pytania.map((x) => <li key={x.q} className="mt-2"><p>{x.q}</p><details className="no-print mt-1"><summary className="link w-fit">Pokaż odpowiedź</summary><p className="mt-1 border-l-4 border-black pl-3">{x.odp}</p></details></li>)}</ol></section>
      <section className="razem mt-6 hidden border-t-2 border-dashed border-black pt-2 text-[9pt] print:block"><p><strong>Odpowiedzi:</strong> {n.pytania.map((x, i) => `${i + 1}. ${x.odp}`).join(" ")}</p></section>
      <nav aria-label="Sąsiednie lekcje" className="no-print mt-10 flex flex-wrap gap-x-6 gap-y-2">{inne.map((x) => <Link key={x.n} className="link" href={`/druk/nauka/${slug(x)}`}>{x.n < l.n ? "Poprzednia" : "Następna"}: {x.title}</Link>)}</nav>
    </main>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { Drukuj } from "@/components/formularze";
import { BILETY, SAMOOCENA } from "@/lib/bilety";
import { GRY, WSZYSTKIE, slug, zeSlugu } from "@/lib/gry";

export const generateStaticParams = () => WSZYSTKIE.map((l) => ({ n: slug(l) }));
export const metadata = { title: "Bilet wyjścia" };

/** Kartki do rozcięcia. Imię zostaje na papierze i nigdy nie trafia do gry. */
export default async function BiletDruk({ params }: { params: Promise<{ n: string }> }) {
  const l = zeSlugu((await params).n);
  if (!l) notFound();
  const ile = !l.gra && l.n === 12 ? 2 : 3;
  return (
    <main id="tresc" className="wydruk"><h1 className="sr-only">Bilet wyjścia: {l.title}</h1>
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href={`/program?gra=${l.gra ?? "firma"}`} className="link">Wszystkie lekcje</Link><Drukuj /></nav>
      <p className="no-print mb-6">{!l.gra && l.n === 12 ? "Samoocena na koniec projektu. Nie zamieniaj jej na stopień." : `Na stronie są ${ile} kartki. Rozetnij je wzdłuż linii. Każda osoba odpowiada sama, przez 5 minut.`}</p>
      {Array.from({ length: ile }, (_, i) => (
        <section key={i} className="razem border-b-2 border-dashed border-black py-5 text-[11.5pt] first-of-type:pt-0">
          <p className="flex justify-between gap-6"><strong>{l.gra ? `${GRY[l.gra].name} ${l.n}. ` : `Lekcja ${l.n}. `}{l.title}</strong><span>Imię: __________________</span></p>
          {!l.gra && l.n === 12 ? (
            <><table className="mt-2 w-full border-collapse"><thead><tr><th className="p-1 text-left">Zaznacz</th>{["tak", "częściowo", "jeszcze nie"].map((x) => <th key={x} className="p-1">{x}</th>)}</tr></thead><tbody>{SAMOOCENA.map((x) => <tr key={x} className="border-t border-neutral-500"><td className="p-1.5">{x}</td>{[1, 2, 3].map((k) => <td key={k} className="p-1.5 text-center">☐</td>)}</tr>)}</tbody></table>
              {["Mój wkład w pracę zespołu:", "Kto z zespołu mi pomógł i w czym:", "Następnym razem zrobię inaczej:"].map((x) => <div key={x} className="mt-2"><p>{x}</p><div className="linia" /></div>)}</>
          ) : BILETY[slug(l)].map((b, k) => <div key={k} className="mt-2"><p>{k + 1}. {b.q}</p><div className="linia" /><div className="linia" /></div>)}
        </section>
      ))}
    </main>
  );
}

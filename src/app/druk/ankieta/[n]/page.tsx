import Link from "next/link";
import { notFound } from "next/navigation";
import { Drukuj } from "@/components/formularze";
import { GRY, WSZYSTKIE, slug, zeSlugu } from "@/lib/gry";

export const generateStaticParams = () => WSZYSTKIE.map((l) => ({ n: slug(l) }));
export const metadata = { title: "Ankieta po lekcji" };
const Kratki = ({ q, o }: { q: string; o: string[] }) => <p className="mt-2">{q}<span className="ml-3 whitespace-pre-wrap">{o.map((x) => `☐ ${x}`).join("    ")}</span></p>;
const Linie = ({ q, n = 1 }: { q: string; n?: number }) => <div className="mt-2"><p>{q}</p>{Array.from({ length: n }, (_, i) => <div key={i} className="linia" />)}</div>;

/** Kartki, a nie formularz: gra nie zbiera opinii ani danych uczniów. */
export default async function Ankieta({ params }: { params: Promise<{ n: string }> }) {
  const l = zeSlugu((await params).n);
  if (!l) notFound();
  const lekcja = `${GRY[l.gra ?? "firma"].name}, lekcja ${l.n}: ${l.title}`;
  return (
    <main id="tresc" className="wydruk">
      <nav className="no-print mb-6 flex flex-wrap items-center justify-between gap-4"><Link href={`/program?gra=${l.gra ?? "firma"}`} className="link">Wszystkie lekcje</Link><Drukuj /></nav>
      <h1 className="no-print text-4xl">Ankieta po lekcji</h1>
      <p className="no-print mb-8 mt-2 max-w-[62ch]">Pierwsza strona to cztery kartki dla uczniów. Rozetnij je wzdłuż linii. Druga strona jest dla Ciebie. Wystarczy po pierwszej lekcji, w połowie gry i na końcu. Kartki są bez podpisu i nie służą do oceniania.</p>
      <div className="strona">{Array.from({ length: 4 }, (_, i) => (
        <section key={i} className="razem border-b-2 border-dashed border-black py-4 text-[11.5pt] first:pt-0">
          <p><strong>{lekcja}</strong>. Nie podpisuj się.</p>
          <Kratki q="1. Ta lekcja była:" o={["za łatwa", "w sam raz", "za trudna"]} />
          <Linie q="2. Czego nie dało się zrozumieć?" />
          <Linie q="3. Co było nudne albo co zmienić?" />
        </section>
      ))}</div>
      <section className="mt-10 print:mt-0"><h2 className="text-2xl">Dla nauczyciela</h2><p>{lekcja}</p>
        <Kratki q="1. Czy starczyło czasu?" o={["tak", "zabrakło ______ minut", "zostało ______ minut"]} />
        <Linie q="Przy którym kroku czas uciekał najbardziej?" />
        <Linie q="2. Gdzie zespoły utknęły? O co pytały?" n={3} />
        <Kratki q="3. Czy poprowadzisz następną lekcję?" o={["tak", "tak, ale po zmianach", "nie"]} />
        <Linie q="Co trzeba zmienić najpierw?" n={3} />
        <table className="mt-6 w-full border-collapse"><caption className="pb-1 text-left font-bold">Policz kartki uczniów</caption><thead><tr>{["za łatwa", "w sam raz", "za trudna", "najczęstszy kłopot"].map((x) => <th key={x} className="border border-black p-2 text-left">{x}</th>)}</tr></thead><tbody><tr>{[1, 2, 3, 4].map((x) => <td key={x} className={`h-[14mm] border border-black ${x === 4 ? "w-1/2" : ""}`} />)}</tr></tbody></table>
        <p className="mt-6">Zrób zdjęcie tej strony i wyślij je osobie, od której masz grę. Kartek uczniów nie wysyłaj.</p></section>
    </main>
  );
}

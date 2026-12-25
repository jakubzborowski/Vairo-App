import Link from "next/link";
import { notFound } from "next/navigation";
import { Drukuj } from "@/components/formularze";
import { BILETY, CELE, SZYBCY } from "@/lib/bilety";
import { lekcja } from "@/lib/lekcje";
import { myClasses } from "@/lib/sesja";
import { PODSTAWA } from "@/lib/podstawa";

export const metadata = { title: "Scenariusz lekcji" };
export default async function ScenariuszDruk({ params }: { params: Promise<{ n: string }> }) {
  const l = lekcja(Number((await params).n));
  if (!l) notFound();
  // Strona jest publiczna, więc klucz odpowiedzi widać tylko na komputerze z otwartą klasą.
  const nauczyciel = (await myClasses()).length > 0;
  return (
    <main id="tresc" className="wydruk print:text-[10.5pt]">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href="/program" className="link">Wszystkie lekcje</Link><Drukuj /></nav>
      <p>Scenariusz lekcji {l.n} z 12, 45 minut</p>
      <h1 className="text-4xl">{l.title}</h1>
      <p className="mt-3"><strong>Cel:</strong> po tej lekcji będziecie umieli {CELE[l.n].cel}. <strong>Udało się, jeśli</strong> {CELE[l.n].udane}.</p>
      <p className="mt-1"><strong>Zadanie zespołów:</strong> {l.mission}</p>
      <p className="mt-1"><strong>Dlaczego:</strong> {l.why}</p>
      <p className="mt-1"><strong>Przygotuj:</strong> {l.prepare}</p>
      <h2 className="mt-6 text-2xl">Przebieg</h2>
      <ol className="mt-2">{l.steps.map((s) => <li key={s.title} className="razem grid grid-cols-[18mm_1fr] gap-3 border-t border-neutral-500 py-3"><strong>{s.min} min</strong><div><h3 className="text-[14pt]">{s.title}</h3><p>{s.todo}</p>{s.say && <p className="mt-1 border-l-4 border-black pl-3 font-bold">„{s.say}”</p>}</div></li>)}</ol>
      <section className="razem mt-4"><h2 className="text-2xl">Gdy zespół utknie</h2><p>{l.stuck}</p></section>
      <section className="razem mt-4"><h2 className="text-2xl">Dla szybkich</h2><p>{SZYBCY[l.n] ?? "Przygotujcie jedno pytanie do każdego zespołu."}</p></section>
      <section className="razem mt-4"><h2 className="text-2xl">Bilet wyjścia</h2><p>Pytanie na głos: {l.summary}</p><ol className="mt-1 list-decimal pl-6">{BILETY[l.n].map((b) => <li key={b.q} className="mt-1">{b.q}{nauczyciel && <><br /><strong>Klucz:</strong> {b.klucz}</>}</li>)}</ol>{!nauczyciel && <p className="no-print mt-2">Klucz odpowiedzi zobaczysz po otwarciu swojej klasy na tym komputerze.</p>}</section>
      <section className="razem mt-4"><h2 className="text-2xl">Podstawa programowa</h2><ul>{l.podstawa.map((k) => <li key={k}><strong>{k}</strong> {PODSTAWA[k]}</li>)}{l.czesciowo.map((k) => <li key={k}><strong>{k}</strong> (częściowo) {PODSTAWA[k]}</li>)}</ul></section>
    </main>
  );
}

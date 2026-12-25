import Link from "next/link";
import { notFound } from "next/navigation";
import { Drukuj } from "@/components/formularze";
import { LEKCJE, lekcja } from "@/lib/lekcje";
import { PODSTAWA } from "@/lib/podstawa";

export const generateStaticParams = () => LEKCJE.map((l) => ({ n: String(l.n) }));
export const metadata = { title: "Scenariusz lekcji" };
export default async function ScenariuszDruk({ params }: { params: Promise<{ n: string }> }) {
  const l = lekcja(Number((await params).n));
  if (!l) notFound();
  return (
    <main id="tresc" className="wydruk print:text-[10.5pt]">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href="/program" className="link">Wszystkie lekcje</Link><Drukuj /></nav>
      <p>Scenariusz lekcji {l.n} z 12, 45 minut</p>
      <h1 className="text-4xl">{l.title}</h1>
      <p className="mt-3"><strong>Zadanie zespołów:</strong> {l.mission}</p>
      <p className="mt-1"><strong>Dlaczego:</strong> {l.why}</p>
      <p className="mt-1"><strong>Przygotuj:</strong> {l.prepare}</p>
      <h2 className="mt-6 text-2xl">Przebieg</h2>
      <ol className="mt-2">{l.steps.map((s) => <li key={s.title} className="razem grid grid-cols-[18mm_1fr] gap-3 border-t border-neutral-500 py-3"><strong>{s.min} min</strong><div><h3 className="text-[14pt]">{s.title}</h3><p>{s.todo}</p>{s.say && <p className="mt-1 border-l-4 border-black pl-3 font-bold">„{s.say}”</p>}</div></li>)}</ol>
      <section className="razem mt-4"><h2 className="text-2xl">Gdy zespół utknie</h2><p>{l.stuck}</p></section>
      <section className="razem mt-4"><h2 className="text-2xl">Pytanie na koniec</h2><p>{l.summary}</p></section>
      <section className="razem mt-4"><h2 className="text-2xl">Podstawa programowa</h2><ul>{l.podstawa.map((k) => <li key={k}><strong>{k}</strong> {PODSTAWA[k]}</li>)}{l.czesciowo.map((k) => <li key={k}><strong>{k}</strong> (częściowo) {PODSTAWA[k]}</li>)}</ul></section>
    </main>
  );
}

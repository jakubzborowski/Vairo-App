import Link from "next/link";
import { NowaKlasa, OtworzKlase, Pokazowa } from "@/components/formularze";
import { GRY, isGra, ostatnia } from "@/lib/gry";
import { potrzebnyKod } from "@/lib/gra";
import { myClasses } from "@/lib/sesja";

export const metadata = { title: "Panel nauczyciela" };
export default async function Nauczyciel({ searchParams }: { searchParams: Promise<{ kod?: string }> }) {
  const kod = String((await searchParams).kod ?? "").slice(0, 8);
  const mine = await myClasses();
  return (
    <main id="tresc" className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-8">
      <Link href="/" className="link">Strona główna</Link>
      <h1 className="mt-6 text-5xl">Panel nauczyciela</h1>
      <p className="mt-3 text-lg">Pierwszy raz? <Link className="link" href="/druk/start">Przeczytaj, jak poprowadzić pierwszą lekcję</Link>. Zajmie to dwie minuty. Dyrektor pyta o szczegóły? <Link className="link" href="/druk/szkola">Wydrukuj informację dla szkoły</Link>.</p>
      {mine.length > 0 && (
        <section className="mt-8"><h2 className="text-2xl">Twoje klasy na tym komputerze</h2>
          <ul className="sheet mt-3 divide-y divide-line">{mine.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><span><Link className="link text-lg" href={`/nauczyciel/${c.code}`}>{c.name}</Link><span className="num block text-soft">{GRY[isGra(c.gra) ? c.gra : "firma"].name}, kod {c.code}</span></span><span>{c.round === 0 ? "Przed pierwszą lekcją" : `Lekcja ${c.round} z ${ostatnia(isGra(c.gra) ? c.gra : "firma")}`}</span></li>
          ))}</ul></section>
      )}
      <div className="mt-8 grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
        <section className="sheet p-6"><h2 className="mb-4 text-2xl">Nowa klasa</h2><NowaKlasa kod={potrzebnyKod()} gry={Object.values(GRY).map((g) => ({ id: g.id, name: g.name, ile: g.ile, opis: g.dla }))} /></section>
        <section className="sheet p-6"><h2 className="mb-4 text-2xl">Otwórz na tym komputerze</h2><OtworzKlase kod={kod} /></section>
        <section className="sheet p-6"><h2 className="text-2xl">Zobacz na przykładzie</h2><p className="mb-4 mt-1 text-soft">Klasa z pięcioma wymyślonymi zespołami. Możesz w niej wszystko klikać.</p><Pokazowa /></section>
      </div>
    </main>
  );
}

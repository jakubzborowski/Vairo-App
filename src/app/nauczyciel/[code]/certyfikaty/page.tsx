import Link from "next/link";
import { Drukuj } from "@/components/formularze";
import { Pionek } from "@/components/tor";
import { firmName } from "@/lib/gra";
import { osiagniecia, osiagnieciaGry } from "@/lib/opis";
import { data } from "@/lib/format";
import { requireClass } from "@/lib/sesja";

export const metadata = { title: "Certyfikaty" };
export default async function Certyfikaty({ params }: { params: Promise<{ code: string }> }) {
  const c = await requireClass((await params).code);
  const finished = c.round === c.ostatnia && c.phase === "wynik";
  return (
    <main id="tresc" className="wydruk">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href={`/nauczyciel/${c.code}`} className="link">Wróć do klasy</Link>{finished && <Drukuj />}</nav>
      {!finished ? <><h1 className="text-3xl">Certyfikaty będą gotowe po ostatniej lekcji</h1><p className="mt-2">Zakończ lekcję {c.ostatnia}, a pojawi się tu jedna kartka dla każdego zespołu.</p></> : (
        <><p className="no-print mb-6">Imion nie ma w grze. Wpiszcie je ręcznie po wydrukowaniu, po jednej kartce na osobę.</p>
        {c.teams.map((t) => (
          <section key={t.id} className="strona flex min-h-[240mm] flex-col justify-between border-4 border-ink p-10 print:border-black">
            <div className="flex items-center justify-between"><p className="head text-xl font-extrabold">Vairo dla szkół</p><Pionek name={t.name} color={t.color} size={54} /></div>
            <div>
              <h1 className="text-6xl">Certyfikat</h1>
              <div className="linia mt-16" /><p>imię i nazwisko</p>
              <p className="mt-10 text-2xl leading-snug">{c.gra === "firma" ? osiagniecia(t, firmName(t)) : osiagnieciaGry(t, c.gra)}</p>
              <p className="mt-6 text-xl">Wynik zespołu: {t.total} punktów na 100.</p>
            </div>
            <div className="grid grid-cols-2 gap-16"><p>{data(c.log[c.ostatnia]?.closed ?? c.phaseAt)}</p><div><div className="linia" /><p>podpis nauczyciela</p></div></div>
          </section>
        ))}</>
      )}
    </main>
  );
}

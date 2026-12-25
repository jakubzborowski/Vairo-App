import Link from "next/link";
import { notFound } from "next/navigation";
import { Drukuj } from "@/components/formularze";
import { CELE } from "@/lib/bilety";
import { KARTY } from "@/lib/karty";
import { GRY, WSZYSTKIE, slug, zeSlugu } from "@/lib/gry";

export const generateStaticParams = () => WSZYSTKIE.map((l) => ({ n: slug(l) }));
export const metadata = { title: "Karta pracy" };
const Linie = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <div key={i} className="linia" />)}</>;

export default async function KartaPracy({ params }: { params: Promise<{ n: string }> }) {
  const l = zeSlugu((await params).n);
  if (!l) notFound();
  const k = KARTY[slug(l)];
  return (
    <main id="tresc" className="wydruk">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href={`/program?gra=${l.gra ?? "firma"}`} className="link">Wszystkie lekcje</Link><Drukuj /></nav>
      <header className="flex flex-wrap items-start justify-between gap-x-6 border-b-2 border-black pb-3"><div><p>{l.gra ? `${GRY[l.gra].name}, karta ${l.n}` : `Karta ${l.n}`}</p><h1 className="text-3xl">{l.title}</h1></div><p className="pt-6">{k?.osobista ? "Imię (jeśli chcesz): ______________" : "Zespół: ______________________"}</p></header>
      <p className="mt-3 text-[13pt] font-bold">{l.mission}</p>
      <p className="mt-1">Udało się, jeśli {CELE[slug(l)].udane}.</p>
      {k && <p className="mt-2">{k.intro}</p>}
      {k?.tekst && <section className="razem mt-4 border-2 border-black p-4"><h2 className="text-xl">{k.tekst.title}</h2>{k.tekst.linie.map((x) => <p key={x} className="mt-1">{x}</p>)}</section>}
      {!l.gra && l.n === 3 && <section className="razem mt-4"><h2 className="text-xl">Czyje to jest?</h2><table className="mt-2 w-full border-collapse"><thead><tr>{["Element prototypu", "Co go chroni?", "Czy trzeba zgłosić?"].map((h) => <th key={h} className="border border-black p-2 text-left">{h}</th>)}</tr></thead><tbody>{["Nazwa", "Rysunek i tekst", "Wygląd", "Sam pomysł"].map((x) => <tr key={x}><td className="border border-black p-2">{x}</td><td className="border border-black" /><td className="border border-black" /></tr>)}</tbody></table></section>}
      {k?.table && (
        <div className="overflow-x-auto print:overflow-visible" tabIndex={0} role="region" aria-label="Tabela do wypełnienia"><table className="mt-4 w-full border-collapse"><thead><tr>{k.table.head.map((h, i) => <th key={i} className="border border-black p-2 text-left">{h || <span className="sr-only">Pozycja</span>}</th>)}</tr></thead>
          <tbody>{k.table.rows.map((r, i) => <tr key={i} className="razem">{k.table!.head.map((_, j) => <td key={j} className="h-[11mm] border border-black p-2">{j === 0 ? r : ""}</td>)}</tr>)}</tbody></table></div>
      )}
      {k?.rows?.map((r) => <section key={r.label} className="razem mt-5"><h2 className="text-[13pt]">{r.label}</h2><Linie n={r.lines} /></section>)}
      {k?.moje && Array.from({ length: 4 }, (_, i) => <section key={i} className="razem mt-6 border-t-2 border-dashed border-black pt-3"><p>Odcinek dla jednej osoby. Odetnij, zostaje u Ciebie.</p>{k.moje!.map((r) => <div key={r.label} className="mt-2"><h2 className="text-[13pt]">{r.label}</h2><Linie n={r.lines} /></div>)}</section>)}
      {!l.gra && l.n === 2 && <section className="razem mt-4"><h2 className="text-xl">Zanim zaczniecie</h2><p>Pytajcie o to, co się wydarzyło, a nie o to, co ktoś by zrobił. Dobre początki: „Kiedy ostatnio…”, „Co wtedy…”, „Ile czasu…”.</p></section>}
      {l.blocks?.map((b) => {
        if (b.kind === "makieta") return <section key={b.key} className="razem mt-5"><h2 className="text-xl">{b.title}</h2><p>Narysujcie jeden ekran, ulotkę, menu albo opakowanie.</p><div className="mt-2 h-[70mm] border-2 border-black" /></section>;
        if (b.kind === "slajdy") return <section key={b.key} className="mt-5"><h2 className="text-xl">{b.title}</h2><p>Jedno zdanie na slajd. Co najmniej jeden slajd musi pokazywać dowód.</p>{Array.from({ length: 5 }, (_, i) => <div key={i} className="razem mt-3"><h3 className="text-[13pt]">Slajd {i + 1}</h3><Linie n={2} /></div>)}</section>;
        if (b.kind === "single" && b.noPrint) return null;
        return (
          <section key={b.key} className="mt-5"><h2 className="text-xl">{b.title}</h2>
            {Array.from({ length: b.kind === "repeat" ? b.required : 1 }, (_, i) => (
              <div key={i} className="razem mt-3">{b.kind === "repeat" && <h3 className="text-[13pt]">{b.item} {i + 1}</h3>}
                {b.fields.map((f) => <div key={f.key} className="mt-1.5"><p>{f.label}{f.options && <span className="ml-3">{f.options.map((o) => `☐ ${o.label}`).join("   ")}</span>}{f.type === "scale" && <span className="ml-3">{f.ends?.[0]}   1   2   3   4   5   {f.ends?.[1]}</span>}</p>{!f.options && f.type !== "scale" && <Linie n={1} />}</div>)}
              </div>
            ))}
          </section>
        );
      })}
      {!l.gra && l.n === 11 && <section className="razem mt-6"><h2 className="text-xl">Plan trzech minut</h2><p>Problem 30 s, co sprawdziliśmy 45 s, rozwiązanie 30 s, wynik na rynku 45 s, co dalej 30 s.</p></section>}
    </main>
  );
}

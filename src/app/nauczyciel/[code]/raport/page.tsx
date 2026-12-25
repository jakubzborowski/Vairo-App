import Link from "next/link";
import { Drukuj, Opinia } from "@/components/formularze";
import { firmName } from "@/lib/gra";
import { GRY } from "@/lib/gry";
import { propozycja, propozycjaGry } from "@/lib/opis";
import { PODSTAWA } from "@/lib/podstawa";
import { SZKOLY, ZAWODY, kody } from "@/lib/szkoly";
import { data } from "@/lib/format";
import { requireClass } from "@/lib/sesja";

export const metadata = { title: "Raport" };
export default async function Raport({ params }: { params: Promise<{ code: string }> }) {
  const c = await requireClass((await params).code);
  const held = GRY[c.gra].lekcje.filter((l) => c.log[l.n]?.closed);
  const sort = (x: string[]) => [...new Set(x)].sort((a, b) => a.localeCompare(b, "pl", { numeric: true }));
  const codes = sort(held.flatMap((l) => kody(c.szkola, l.podstawa)));
  const zawod = ZAWODY.find((z) => z.id === c.zawod);
  const partial = sort(held.flatMap((l) => kody(c.szkola, l.czesciowo))).filter((k) => !codes.includes(k));
  return (
    <main id="tresc" className="wydruk">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href={`/nauczyciel/${c.code}`} className="link">Wróć do klasy</Link><Drukuj /></nav>
      <h1 className="text-4xl">Raport z realizacji programu</h1>
      <p className="mt-2">{c.name}. Gra „{GRY[c.gra].name}”. Przeprowadzone lekcje: {held.length} z {c.ostatnia}.</p>
      <h2 className="mt-8 text-2xl">Lekcje</h2>
      {held.length === 0 ? <p className="mt-2">Lekcje pojawią się tutaj po zakończeniu pierwszej rundy.</p> : (
        <table className="mt-3 w-full border-collapse text-left text-[11pt]"><thead><tr className="border-b-2 border-black"><th className="py-1 pr-3">Data</th><th className="py-1 pr-3">Temat</th><th className="py-1">Punkty podstawy</th></tr></thead>
          <tbody>{held.map((l) => <tr key={l.n} className="razem border-b border-neutral-400 align-top"><td className="whitespace-nowrap py-1.5 pr-3">{data(c.log[l.n].closed!)}</td><td className="py-1.5 pr-3">{l.n}. {l.title}</td><td className="py-1.5">{kody(c.szkola, l.podstawa).join(", ") || "tylko częściowo"}</td></tr>)}</tbody></table>
      )}
      {codes.length > 0 && <><h2 className="mt-8 text-2xl">Poruszone punkty podstawy programowej</h2><p className="mt-1 text-[11pt]">Przedmiot biznes i zarządzanie, {SZKOLY[c.szkola].akt}. P: zakres podstawowy{c.szkola !== "branzowa" && ", R: zakres rozszerzony"}. To streszczenia, a nie pełne brzmienie przepisów. Gra nie obejmuje całej podstawy.</p>
        <ul className="mt-3 columns-1 gap-8 text-[11pt] sm:columns-2">{codes.map((k) => <li key={k} className="razem mb-1"><strong>{k}</strong> {PODSTAWA[k]}</li>)}</ul>
        {partial.length > 0 && <><h3 className="mt-4 text-xl">Częściowo</h3><p className="text-[11pt]">Te punkty lekcje tylko poruszają. Wymagają osobnego omówienia.</p><ul className="mt-2 columns-1 gap-8 text-[11pt] sm:columns-2">{partial.map((k) => <li key={k} className="razem mb-1"><strong>{k}</strong> {PODSTAWA[k]}</li>)}</ul></>}</>}
      {zawod && <section className="razem"><h2 className="mt-8 text-2xl">Kształcenie w zawodzie: {zawod.name.toLowerCase()}</h2><p className="mt-1">Gra może wspierać: {zawod.tekst}</p><p className="mt-1 text-[11pt]">Przed wpisaniem do dziennika sprawdź z programem nauczania zawodu w swojej szkole.</p></section>}
      <h2 className="mt-8 text-2xl">Zespoły</h2>
      <p className="no-print mt-1">Opisy są propozycją ułożoną z faktów z gry. Popraw je i zapisz. O ocenie decydujesz Ty.</p>
      <div className="mt-3 flex flex-col gap-6">
        {c.teams.map((t) => (
          <section key={t.id} className="razem border-t-2 border-black pt-3">
            <h3 className="text-xl">{t.name}{firmName(t) !== t.name && `, firma „${firmName(t)}”`}</h3>
            <p className="mb-2">{[t.evidence, t.market, t.final].slice(0, GRY[c.gra].punkty.length).map((x, i) => `${GRY[c.gra].punkty[i][0]} ${x} z ${GRY[c.gra].punkty[i][1]}`).join(", ")}. Razem {t.total} pkt.</p>
            <Opinia code={c.code} teamId={t.id} initial={t.opinion || (c.gra === "firma" ? propozycja(t, held.at(-1)?.n ?? 0) : propozycjaGry(t, c.gra))} />
          </section>
        ))}
      </div>
    </main>
  );
}

import Link from "next/link";
import { Drukuj } from "@/components/formularze";
import { GRY } from "@/lib/gry";
import { slowa } from "@/lib/slowa";
import { SPRAWDZONY, UKR } from "@/lib/ukrainski";

export const metadata = { title: "Słowniczek polsko-ukraiński" };
/** Dwie role: kartka dla ucznia i arkusz dla osoby, która sprawdza tłumaczenie. */
export default function Slowniczek() {
  return (
    <main id="tresc" className="wydruk text-[10.5pt]">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href="/program" className="link">Wszystkie lekcje</Link><Drukuj /></nav>
      <h1 className="text-3xl">Słowniczek polsko-ukraiński</h1>
      {!SPRAWDZONY && <p className="mt-3 border-2 border-black p-3"><strong>Wersja robocza.</strong> Tłumaczenia nie sprawdziła jeszcze osoba, która zna ukraiński. Jeśli to Ty: zaznacz kratkę, gdy tłumaczenie jest dobre, albo dopisz poprawkę obok.</p>}
      {Object.values(GRY).map((g) => {
        const lista = [...new Map(g.lekcje.flatMap(slowa).map((x) => [x.opis, x])).values()].sort((a, b) => a.slowo.localeCompare(b.slowo, "pl"));
        return (
          <section key={g.id} className="mt-7"><h2 className="text-2xl">{g.name}</h2>
            <ul className="mt-2">{lista.map((x) => { const [uk, opis] = UKR[x.opis] ?? ["", ""]; return (
              <li key={x.opis} className="razem grid gap-x-5 border-t border-neutral-400 py-2 sm:grid-cols-[1fr_1fr_8mm] print:grid-cols-[1fr_1fr_8mm]"><p><strong>{x.slowo}.</strong> {x.opis}</p><p lang="uk"><strong>{uk}.</strong> {opis}</p>{!SPRAWDZONY && <p aria-hidden="true">☐</p>}</li>
            ); })}</ul></section>
        );
      })}
    </main>
  );
}

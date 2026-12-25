import Link from "next/link";
import { connection } from "next/server";
import { Drukuj } from "@/components/formularze";
import { NIE_ZBIERA, PYTANIA, ZAPISUJE, firma } from "@/lib/firma";
import { GRY } from "@/lib/gry";

export const metadata = { title: "Informacja dla szkoły" };
/** Dwie strony: pierwsza dla dyrektora, druga dla osoby od ochrony danych. */
export default async function Szkola() {
  await connection();
  const f = firma();
  return (
    <main id="tresc" className="wydruk print:text-[10.5pt]">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href="/nauczyciel" className="link">Panel nauczyciela</Link><Drukuj /></nav>
      <div className="strona">
        <h1 className="text-4xl">Vairo dla szkół: informacja dla dyrektora</h1>
        <p className="mt-3 text-[13pt]">To gra na lekcje biznesu i zarządzania w liceum, technikum i szkole branżowej I stopnia. Uczniowie pracują w zespołach przy szkolnych komputerach. Lekcję prowadzi i ocenia nauczyciel.</p>
        <h2 className="mt-5 text-2xl">Trzy gry do wyboru</h2>
        <ul className="mt-1">{Object.values(GRY).map((g) => <li key={g.id} className="mt-1"><strong>{g.name}, {g.ile}.</strong> {g.opis}</li>)}</ul>
        <h2 className="mt-5 text-2xl">Co dostaje nauczyciel</h2><p className="mt-1">Scenariusz na 45 minut, kartę pracy, bilet wyjścia, stronę do powtórki, kryteria oceniania i raport z przeprowadzonych lekcji.</p>
        <h2 className="mt-5 text-2xl">Podstawa programowa</h2><p className="mt-1">Lekcje odnoszą się do punktów podstawy przedmiotu biznes i zarządzanie. Raport pokazuje, które punkty klasa ćwiczyła, a które tylko poruszyła. Gra nie obejmuje całej podstawy i nie zastępuje programu nauczania. Nie jest podręcznikiem i nie ma dopuszczenia ministra.</p>
        <h2 className="mt-5 text-2xl">Czego potrzeba</h2><p className="mt-1">Jeden komputer z przeglądarką i internetem na 3–5 osób oraz rzutnik. Niczego się nie instaluje. Gdy komputery zawiodą, lekcję można zrobić na kartach.</p>
        <h2 className="mt-5 text-2xl">Zanim zaczniecie</h2>
        <ul className="mt-1">{["Osoba od ochrony danych przeczytała drugą stronę.", "Szkoła i dostawca podpisali umowę.", "Nauczyciel sprawdził w pracowni, czy otwiera się adres gry.", "Uczniowie i rodzice wiedzą, że klasa używa gry."].map((x) => <li key={x} className="mt-1">☐ {x}</li>)}</ul>
        <p className="mt-5"><strong>Kontakt:</strong> {[f.nazwa, f.adres, f.mail].filter(Boolean).join(", ") || "______________________________________________"}</p>
      </div>
      <section className="mt-12 print:mt-0"><h1 className="text-3xl">Dane: informacja dla osoby od ochrony danych</h1>
        <h2 className="mt-4 text-xl">Co jest zapisywane</h2>
        <dl className="mt-1">{ZAPISUJE.map(([a, b]) => <div key={a} className="razem grid gap-x-4 border-t border-neutral-500 py-1.5 sm:grid-cols-[40mm_1fr] print:grid-cols-[40mm_1fr]"><dt className="font-bold">{a}</dt><dd>{b}</dd></div>)}</dl>
        <p className="mt-3"><strong>Gra nie zbiera:</strong> {NIE_ZBIERA.join("; ")}.</p>
        {PYTANIA.map(([a, b]) => <p key={a} className="razem mt-3"><strong>{a}</strong> {b}</p>)}
        <h2 className="mt-4 text-xl">Zabezpieczenia</h2><p className="mt-1">Połączenie szyfrowane (HTTPS). Hasła w postaci skrótu. Blokada po wielu złych próbach. Codzienna kopia zapasowa. Aplikacja i serwer WWW nie prowadzą dziennika adresów IP. Firma hostingowa może mieć własne dzienniki techniczne.</p>
        <p className="mt-3"><strong>Serwer:</strong> {f.serwer || "______________________________________________"}</p>
        <p className="mt-3"><strong>Imiona na papierze.</strong> Bilety i samoocena mogą mieć imię ucznia. Zostają w szkole i nie trafiają do gry.</p></section>
    </main>
  );
}

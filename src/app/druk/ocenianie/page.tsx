import Link from "next/link";
import { Drukuj } from "@/components/formularze";
import { KRYTERIA, KRYTERIA2, POZIOMY } from "@/lib/bilety";

export const metadata = { title: "Ocenianie projektu" };
const ZDANIA: [string, string][] = [
  ["Dobrze", "„Pytacie o to, co się wydarzyło, a nie o opinie”. „Obliczenie jest poprawne”."],
  ["Do poprawy", "„Brakuje osoby, której to dotyczy”. „Podany jest przychód, a pytanie było o zysk”."],
  ["Jak poprawić", "„Dopiszcie, kto i kiedy ma ten kłopot”. „Od przychodu odejmijcie wszystkie koszty”."],
  ["Co dalej", "„Ułóżcie pytanie, które zaczyna się od: Kiedy ostatnio”. „Policzcie to samo dla wyższej ceny”."],
];
export default function Ocenianie() {
  return (
    <main id="tresc" className="wydruk overflow-x-auto text-[11pt] print:overflow-visible">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href="/program" className="link">Wszystkie lekcje</Link><Drukuj /></nav>
      <h1 className="text-3xl">Jak ocenić projekt</h1>
      <p className="mt-3"><strong>Punkty z gry to nie stopień.</strong> Liczą, czy wpisy zespołu są pełne i jak poradziła sobie firma. Nie mówią, co umie konkretna osoba. Wynik zależy też od wydarzeń w grze i głosów klasy.</p>
      <p className="mt-2"><strong>Oceniać możesz:</strong> bilety wyjścia, obliczenia na kartach, prezentację i odpowiedź na pytanie „Skąd wiecie, że…”.</p>
      <p className="mt-2"><strong>Nie oceniaj:</strong> miejsca w rankingu, stanu konta, porzucenia pomysłu ani nieobecności.</p>
      <p className="mt-2">O skali i wagach decyduje statut Twojej szkoły. Zasady podaj klasie przed pierwszą lekcją.</p>
      <section className="razem mt-6"><h2 className="text-2xl">Kryteria: „Nasza firma”</h2>
        <table className="mt-2 w-full border-collapse"><thead><tr><th className="border border-black p-2 text-left">Kryterium</th>{POZIOMY.map((p) => <th key={p} className="border border-black p-2 text-left">{p}</th>)}</tr></thead>
          <tbody>{KRYTERIA.map((k) => <tr key={k.co} className="align-top"><td className="border border-black p-2"><strong>{k.co}</strong><br />{k.kogo}</td>{k.poziomy.map((x) => <td key={x} className="border border-black p-2">{x}</td>)}</tr>)}</tbody></table>
        <p className="mt-2">Najmniej pracy: kryterium 1 zaznacz raz dla zespołu, kryterium 2 weź z biletów po lekcjach 5, 8 i 9, kryterium 3 z krótkiej obserwacji, a kryterium 4 zaznacz podczas Demo Day.</p></section>
      <section className="razem mt-6"><h2 className="text-2xl">Kryteria: „Moje pieniądze” i „Moja praca”</h2>
        <table className="mt-2 w-full border-collapse"><thead><tr><th className="border border-black p-2 text-left">Kryterium</th>{POZIOMY.map((p) => <th key={p} className="border border-black p-2 text-left">{p}</th>)}</tr></thead>
          <tbody>{KRYTERIA2.map((k) => <tr key={k.co} className="align-top"><td className="border border-black p-2"><strong>{k.co}</strong><br />{k.kogo}</td>{k.poziomy.map((x) => <td key={x} className="border border-black p-2">{x}</td>)}</tr>)}</tbody></table>
        <p className="mt-2">CV oceniaj tylko wtedy, gdy ktoś sam je odda. Nie oceniaj podejścia do pieniędzy ani planów na życie.</p></section>
      <section className="razem mt-6"><h2 className="text-2xl">Gotowe zdania informacji zwrotnej</h2><ul className="mt-2">{ZDANIA.map(([a, b]) => <li key={a} className="mt-1"><strong>{a}:</strong> {b}</li>)}</ul></section>
      <section className="mt-8 break-before-page"><h2 className="text-2xl">Kartka dla uczniów i rodziców</h2>
        <p className="mt-2">Przez 12 lekcji zespoły prowadzą firmę w grze. Punkty w grze służą zabawie i nie zamieniają się w stopień.</p>
        <p className="mt-2">Oceniane są cztery rzeczy: zbieranie dowodów, obliczenia i wnioski, praca w zespole, prezentacja. Na końcu lekcji są krótkie bilety wyjścia. Pokazują, co trzeba jeszcze wyjaśnić. Nauczyciel powie wcześniej, który z nich będzie na ocenę.</p>
        <p className="mt-2">Kto był nieobecny, odpowiada na pytania w innym, umówionym terminie. Zasady wynikają ze statutu szkoły. W razie pytań prosimy o kontakt z nauczycielem.</p></section>
      <section className="razem mt-8"><h2 className="text-2xl">Karta powrotu po nieobecności</h2><p>Dwie minuty, prowadzi osoba z zespołu.</p>
        {["Nasza firma pomaga komu i w czym?", "Co zdecydowaliśmy na ostatniej lekcji?", "Dlaczego tak?", "Twoja rola na dziś:"].map((x) => <div key={x} className="mt-2"><p>{x}</p><div className="linia" /></div>)}</section>
    </main>
  );
}

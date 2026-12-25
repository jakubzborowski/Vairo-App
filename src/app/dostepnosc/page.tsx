import Link from "next/link";
import { connection } from "next/server";
import { firma } from "@/lib/firma";

export const metadata = { title: "Dostępność" };
const DZIALA = ["Wszystko da się zrobić samą klawiaturą.", "Kolor nigdy nie jest jedyną informacją. Pionki mają litery, a wyniki słowa.", "Tekst ma kontrast co najmniej 4,5 do 1 i można go powiększyć.", "Zadania „przeciągnij” mają też suwaki albo przyciski.", "Każdą lekcję można zrobić na papierowej karcie.", "Jest wersja z prostszym językiem i słowniczek."];
const BRAKI = ["Nie sprawdziły jej jeszcze osoby z niepełnosprawnościami.", "Nie była badana z czytnikiem ekranu ani przez zewnętrzną firmę.", "Plan kampanii i mapa problemów są trudniejsze bez wzroku. Wtedy najlepiej użyć karty pracy.", "Nie ma tłumaczenia na polski język migowy."];
export default async function Dostepnosc() {
  await connection();
  const { mail } = firma();
  return (
    <main id="tresc" className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-8">
      <Link href="/" className="link">Strona główna</Link>
      <h1 className="mt-6 text-5xl">Dostępność</h1>
      <p className="mt-3 text-lg">Chcemy, żeby w grę mogła zagrać cała klasa. Oto stan z grudnia 2026.</p>
      <h2 className="mt-9 text-3xl">Co działa</h2><ul className="mt-2 list-disc pl-6">{DZIALA.map((x) => <li key={x} className="mt-1">{x}</li>)}</ul>
      <h2 className="mt-9 text-3xl">Czego brakuje</h2><ul className="mt-2 list-disc pl-6">{BRAKI.map((x) => <li key={x} className="mt-1">{x}</li>)}</ul>
      <h2 className="mt-9 text-3xl">Jak to sprawdziliśmy</h2><p className="mt-2">Sami, automatycznym programem axe według zasad WCAG 2.1 AA oraz ręcznie klawiaturą. To nie jest niezależny audyt.</p>
      <h2 className="mt-9 text-3xl">Coś nie działa?</h2><p className="mt-2">{mail ? <>Napisz na <a className="link" href={`mailto:${mail}`}>{mail}</a>. Powiedz, na jakiej stronie i co się stało.</> : "Powiedz o tym nauczycielowi albo osobie, od której szkoła ma grę."}</p>
    </main>
  );
}

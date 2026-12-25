import Link from "next/link";
import { Drukuj } from "@/components/formularze";

export const metadata = { title: "Twoja pierwsza lekcja" };
const PRZED = [
  "Na stronie „Dla nauczyciela” wybierz grę, wpisz nazwę klasy i hasło. Kliknij „Utwórz klasę”.",
  "Wydrukuj kartę pracy i bilet wyjścia. Linki są po prawej stronie, pod planem lekcji.",
  "Na jednym komputerze w pracowni sprawdź, czy otwiera się adres gry.",
  "Przeczytaj plan lekcji. Pogrubione zdania możesz powiedzieć na głos.",
];
const LEKCJA: [string, string, string][] = [
  ["Wejście", "„Tablica na rzutnik”", "Uczniowie siadają po 3–5 osób. Wpisują adres, kod z tablicy i nazwę zespołu. Bez imion i nazwisk."],
  ["Start", "„Zacznij lekcję 1”", "Zadanie pojawia się samo na wszystkich komputerach. Rusza minutnik."],
  ["Praca", "nic", "Podchodź do zespołów. Panel pokazuje, kto utknął. Podpowiedź jest pod planem."],
  ["Wyniki", "„Zakończ rundę i pokaż wyniki”", "Zespoły czytają wyniki. Ty zadajesz pytanie z planu i pozwalasz im się spierać."],
  ["Koniec", "nic", "Rozdaj bilety wyjścia. Każda osoba odpowiada sama, przez 5 minut."],
];
const KLOPOTY: [string, string][] = [
  ["Komputer się zawiesił", "Na innym zespół klika „Graliśmy już wcześniej” i wpisuje swój numer. Znajdziesz go w panelu, przy zespole."],
  ["Zabrakło czasu", "Zakończ rundę i tak. Bilet zrób na początku następnej lekcji."],
  ["Pomyłka w kliknięciu", "„Otwórz rundę ponownie”. Odpowiedzi zostają."],
  ["Nic nie działa", "Pracujcie na kartach. Rundę otworzysz innym razem."],
];

export default function Start() {
  return (
    <main id="tresc" className="wydruk print:text-[10.5pt] print:leading-snug">
      <nav className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><Link href="/nauczyciel" className="link">Panel nauczyciela</Link><Drukuj /></nav>
      <h1 className="text-4xl">Twoja pierwsza lekcja</h1>
      <p className="mt-2 text-[13pt]">Na lekcji klikasz trzy razy: tablica, start, wyniki.</p>
      <section className="razem mt-4"><h2 className="text-2xl">Dzień wcześniej</h2><ol className="mt-1 list-decimal pl-6">{PRZED.map((x) => <li key={x} className="mt-1">{x}</li>)}</ol></section>
      <section className="mt-4"><h2 className="text-2xl">Na lekcji</h2>
        <ol className="mt-2">{LEKCJA.map(([a, b, c]) => <li key={a} className="razem grid gap-x-4 border-t border-neutral-500 py-1.5 sm:grid-cols-[22mm_48mm_1fr] print:grid-cols-[22mm_48mm_1fr]"><strong>{a}</strong><span><span className="text-neutral-600">Klikasz: </span><strong>{b}</strong></span><span>{c}</span></li>)}</ol></section>
      <section className="mt-4"><h2 className="text-2xl">Gdy coś pójdzie nie tak</h2>
        <dl className="mt-2">{KLOPOTY.map(([a, b]) => <div key={a} className="razem grid gap-x-4 border-t border-neutral-500 py-1.5 sm:grid-cols-[52mm_1fr] print:grid-cols-[52mm_1fr]"><dt className="font-bold">{a}</dt><dd>{b}</dd></div>)}</dl></section>
      <p className="razem mt-4 border-2 border-black p-3"><strong>Trzy rady.</strong> Zamiast odpowiedzi daj pytanie: „Skąd to wiecie?”. Nie zamieniaj punktów z gry na stopień. Po lekcji wypełnij krótką ankietę.</p>
      <p className="no-print mt-6">Chcesz najpierw poćwiczyć? <Link className="link" href="/nauczyciel">Otwórz klasę pokazową</Link> i klikaj, co chcesz. Niczego nie zepsujesz.</p>
    </main>
  );
}

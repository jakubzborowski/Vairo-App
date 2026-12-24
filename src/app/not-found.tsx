import Link from "next/link";
export default function NotFound() {
  return <main id="tresc" className="mx-auto max-w-2xl px-4 py-24"><h1 className="text-5xl">Nie ma takiej strony</h1><p className="mt-3 text-xl">Zespół albo klasa mogły zostać usunięte. Wpiszcie kod z tablicy jeszcze raz.</p><Link href="/" className="btn btn-main mt-6">Wpisz kod klasy</Link></main>;
}

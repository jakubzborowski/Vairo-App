import { notFound } from "next/navigation";
import { Makieta } from "@/components/makieta";
import { Wykres } from "@/components/miesiac";
import { Slajdy } from "@/components/slajdy";
import { firmName } from "@/lib/gra";
import { slajdy } from "@/lib/opis";
import { requireClass } from "@/lib/sesja";

export const metadata = { title: "Prezentacja" };
export default async function Pokaz({ params }: { params: Promise<{ code: string; id: string }> }) {
  const { code, id } = await params;
  const c = await requireClass(code);
  const t = c.teams.find((x) => x.id === Number(id));
  if (!t) notFound();
  return <Slajdy slides={slajdy(t, firmName(t)).map((s) => ({ ...s, visual: s.id === "prototyp" ? <Makieta raw={t.entries[3]?.makieta} /> : s.id === "rynek" ? <Wykres months={t.months} /> : undefined }))} back={`/tablica/${c.code}`} />;
}

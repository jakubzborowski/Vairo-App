import { BookOpen, Bike, Clock, Heart, House, Map as MapIcon, Package, Smartphone, Users, UtensilsCrossed } from "lucide-react";
import { KLOCKI, readMakieta, type Klocek } from "@/lib/makieta";

const ICON: Record<string, typeof MapIcon> = { mapa: MapIcon, jedzenie: UtensilsCrossed, rower: Bike, "książka": BookOpen, dom: House, zegar: Clock, ludzie: Users, telefon: Smartphone, "pudełko": Package, serce: Heart };
export const Obrazek = ({ name, size = 44 }: { name: string; size?: number }) => { const I = ICON[name] ?? MapIcon; return <I size={size} strokeWidth={1.6} aria-hidden="true" />; };

export function KlocekWidok({ b, typ }: { b: Klocek; typ: string }) {
  const t = b.t || KLOCKI[b.k]?.start;
  switch (b.k) {
    case "naglowek": return <p className={`head break-words text-xl font-extrabold leading-tight ${typ === "aplikacja" ? "" : "text-center text-2xl"}`}>{t}</p>;
    case "obrazek": return <div role="img" aria-label={`Obrazek: ${t}`} className="grid place-items-center rounded-md bg-paper py-4 text-ink"><Obrazek name={t} /></div>;
    case "przycisk": return <p className="break-words rounded-lg bg-vairo px-3 py-2.5 text-center font-bold text-white">{t}</p>;
    case "pole": return <p className="break-words rounded-lg border-2 border-field px-3 py-2 text-soft">{t}</p>;
    case "lista": return <p className="break-words border-b border-line pb-2">{t}</p>;
    case "pozycja": return <p className="break-words border-b border-dotted border-ink pb-1 font-bold">{t}</p>;
    case "cena": return <p className="head break-words text-center text-3xl font-extrabold">{t}</p>;
    case "odznaka": return <p className="mx-auto -rotate-3 break-words rounded-md bg-ink px-3 py-1.5 text-center font-bold text-white">{t}</p>;
    default: return <p className={`break-words ${typ === "aplikacja" ? "" : "text-center"}`}>{t}</p>;
  }
}
/** Rama zależy od typu: telefon, kartka, menu z marginesem, pudełko z wieczkiem. */
export function Rama({ typ, children }: { typ: string; children: React.ReactNode }) {
  const shape = { aplikacja: "min-h-[27rem] rounded-[28px] border-[7px] border-ink px-3.5 py-5", ulotka: "min-h-[25rem] border-2 border-ink px-5 py-6", menu: "min-h-[25rem] border-2 border-ink px-6 py-6 outline-2 -outline-offset-[9px] outline-line", opakowanie: "min-h-[19rem] rounded-b-md border-2 border-t-[20px] border-ink px-5 py-5" }[typ] ?? "min-h-40 border-2 border-dashed border-field p-5";
  return <div className={`mx-auto flex w-full max-w-[17rem] flex-col gap-3 bg-white text-left text-[15px] leading-snug text-ink ${shape}`}>{children}</div>;
}
export function Makieta({ raw }: { raw: unknown }) {
  const m = readMakieta(raw);
  if (!m.typ) return null;
  if (m.typ === "papier") return <p className="border-l-4 border-line pl-3">Prototyp z papieru: {m.opis || "bez opisu"}</p>;
  return <Rama typ={m.typ}>{m.klocki.map((b, i) => <KlocekWidok key={i} b={b} typ={m.typ} />)}</Rama>;
}

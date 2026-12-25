/** Prototyp z klocków: typ i lista klocków. Dane są proste, żeby dało się je pokazać wszędzie. */
export type Klocek = { k: string; t: string };
export type MakietaData = { typ: string; klocki: Klocek[]; opis: string };

export const TYPY = [
  { id: "aplikacja", name: "Ekran aplikacji" },
  { id: "ulotka", name: "Ulotka usługi" },
  { id: "menu", name: "Menu lokalu" },
  { id: "opakowanie", name: "Opakowanie" },
  { id: "papier", name: "Robimy z papieru" },
] as const;

export const KLOCKI: Record<string, { name: string; start: string; types: string[] }> = {
  naglowek: { name: "Nagłówek", start: "Nagłówek", types: ["aplikacja", "ulotka", "menu", "opakowanie"] },
  obrazek: { name: "Obrazek", start: "mapa", types: ["aplikacja", "ulotka", "menu", "opakowanie"] },
  tekst: { name: "Tekst", start: "Krótki tekst", types: ["aplikacja", "ulotka", "menu", "opakowanie"] },
  przycisk: { name: "Przycisk", start: "Zamów", types: ["aplikacja"] },
  pole: { name: "Pole do wpisania", start: "Czego szukasz?", types: ["aplikacja"] },
  lista: { name: "Pozycja listy", start: "Pozycja", types: ["aplikacja", "ulotka"] },
  pozycja: { name: "Danie i cena", start: "Kanapka, 12 zł", types: ["menu"] },
  cena: { name: "Cena", start: "30 zł", types: ["ulotka", "opakowanie"] },
  odznaka: { name: "Naklejka", start: "Nowość", types: ["opakowanie", "ulotka"] },
};
export const OBRAZKI = ["mapa", "jedzenie", "rower", "książka", "dom", "zegar", "ludzie", "telefon", "pudełko", "serce"];
export const MAX_KLOCKOW = 9;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
export function readMakieta(raw: unknown): MakietaData {
  const o = (raw && typeof raw === "object" ? raw : {}) as Partial<MakietaData>;
  const typ = TYPY.some((t) => t.id === o.typ) ? (o.typ as string) : "";
  const klocki = (Array.isArray(o.klocki) ? o.klocki : [])
    .filter((x) => x && typeof x === "object" && Object.hasOwn(KLOCKI, String(x.k)) && KLOCKI[x.k].types.includes(typ))
    .slice(0, MAX_KLOCKOW).map((x) => ({ k: x.k, t: str(x.t, 60) }));
  return { typ, klocki, opis: str(o.opis, 200) };
}
/** Gotowy: co najmniej 4 klocki, w tym 2 z własnym tekstem. Papierowy: opis, co powstało. */
export function makietaPart(raw: unknown): number {
  const m = readMakieta(raw);
  if (!m.typ) return 0;
  if (m.typ === "papier") return m.opis.trim().length >= 20 ? 1 : 0.3;
  const own = m.klocki.filter((x) => x.k !== "obrazek" && x.t.trim().length > 1 && x.t.trim() !== KLOCKI[x.k].start).length;
  return (1 + Math.min(4, m.klocki.length) + Math.min(2, own)) / 7;
}

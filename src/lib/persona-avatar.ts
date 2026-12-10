import { Avatar, Style } from "@dicebear/core";
import notionists from "@dicebear/styles/notionists.json";

/**
 * Awatar persony z biblioteki DiceBear (kod MIT, styl Notionists: CC0 —
 * bez obowiązku podpisu autora). Liczony w aplikacji, nie przez hostowane
 * API DiceBear: to jest darmowe tylko do użytku niekomercyjnego.
 *
 * Ten sam seed zawsze daje ten sam obrazek, więc w bazie trzymamy wyłącznie
 * seed — żadnych plików, nic do sprzątania w Storage.
 *
 * Oddajemy data URI do `<img>`, a nie SVG wklejone w DOM: przy kilku
 * awatarach na jednej stronie identyfikatory w SVG mogłyby się pogryźć.
 */
const style = new Style(notionists as ConstructorParameters<typeof Style>[0]);
const cache = new Map<string, string>();

export function personaAvatarUri(seed: string) {
  const key = seed || "vairo";
  const hit = cache.get(key);
  if (hit) return hit;
  const svg = new Avatar(style, { seed: key }).toString();
  const uri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  cache.set(key, uri);
  return uri;
}

/** Osiem propozycji do wyboru w kreatorze; „Losuj inne” zmienia `round`. */
export function avatarSeeds(base: string, round: number, count = 8) {
  const root = (base.trim() || "persona").toLowerCase();
  return Array.from({ length: count }, (_, i) => `${root}-${round}-${i}`);
}

/**
 * Dwa urządzenia jednego zespołu piszą w tej samej rundzie. Zamiast „ostatni
 * wygrywa” łączymy zmiany: `baza` to stan, od którego zaczęło urządzenie,
 * `moje` to jego nowa wersja, `cudze` to stan zapisany w międzyczasie.
 * Gdy oba zmieniły to samo pole, zostaje nowszy zapis (`moje`).
 */
type Obj = Record<string, unknown>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const empty = (v: unknown) => v === undefined || v === null || v === "" || (isObj(v) && Object.values(v).every((x) => x === "" || x === undefined));

export function scal(baza: unknown, moje: unknown, cudze: unknown): unknown {
  if (same(baza, moje)) return cudze;
  if (same(baza, cudze) || same(moje, cudze)) return moje;
  if (isObj(moje) && isObj(cudze)) {
    const b = isObj(baza) ? baza : {};
    return Object.fromEntries([...new Set([...Object.keys(cudze), ...Object.keys(moje)])].map((k) => [k, scal(b[k], moje[k], cudze[k])]));
  }
  if (Array.isArray(moje) && Array.isArray(cudze)) {
    const b = Array.isArray(baza) ? baza : [];
    const out = [...cudze];
    const extra: unknown[] = [];
    moje.forEach((m, i) => {
      if (same(m, b[i])) return;
      if (empty(b[i])) {
        // Oba urządzenia wpisały coś w to samo puste miejsce. Zostają oba wpisy: nasz tu,
        // gdzie ktoś właśnie pisze, a tamten przechodzi na wolne miejsce.
        if (!empty(m) && !empty(out[i]) && !same(m, out[i])) extra.push(out[i]);
        out[i] = m;
        return;
      }
      // Wpis, który poprawiamy, mógł zostać przeniesiony przez drugie urządzenie.
      const moved = same(out[i], b[i]) ? -1 : out.findIndex((o) => same(o, b[i]));
      const at = moved >= 0 ? moved : i;
      out[at] = scal(b[i], m, out[at]);
    });
    if (moje.length < b.length && same(b.slice(moje.length), out.slice(moje.length))) out.length = moje.length;
    for (const e of extra) {
      const free = out.findIndex(empty);
      if (free >= 0) out[free] = e; else out.push(e);
    }
    return out;
  }
  return moje;
}

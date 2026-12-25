import type { Field, Lesson } from "@/lib/lekcje";
import type { KartaPitchu } from "@/lib/opis";
import { bledy, fieldDone, items, itemDone, sumaBloku, readSlajdy, text, zdanieFirmy, type Values } from "@/lib/punkty";
import { pytaniaRady } from "@/lib/walidacja";
import { Makieta } from "./makieta";

const show = (f: Field, v: string) => {
  if (f.type === "tags") return v.split(",").map((x) => f.options?.find((o) => o.value === x)?.label).filter(Boolean).join(", ");
  if (f.type === "scale") return `${v.replace(".", ",")} na 5`;
  return f.options?.find((o) => o.value === v)?.label ?? v;
};

export function Odpowiedzi({ lesson, entries, karty }: { lesson: Lesson; entries: Record<number, Values>; karty: KartaPitchu[] }) {
  const values = entries[lesson.n] ?? {};
  const rada = lesson.n === 4 ? pytaniaRady(entries) : [];
  return (
    <div className="flex flex-col gap-4">
      {(lesson.blocks ?? []).map((b) => {
        if (b.kind === "makieta") return <div key={b.key}><h4 className="mb-2 font-bold">{b.title}</h4>{values[b.key] ? <Makieta raw={values[b.key]} /> : <p className="text-soft">Brak prototypu.</p>}</div>;
        if (b.kind === "slajdy") {
          const s = readSlajdy(values[b.key]);
          return <div key={b.key}><h4 className="font-bold">{b.title}</h4>{s.length === 0 ? <p className="text-soft">Brak slajdów.</p> : <ol className="list-decimal pl-6">{s.map((x) => <li key={x.id} className="break-words"><strong>{karty.find((k) => k.id === x.id)?.tytul ?? "Karta"}:</strong> {x.t || "bez zdania"}</li>)}</ol>}</div>;
        }
        const list = items(b, values).map((it, i) => ({ it, i })).filter((x) => Object.values(x.it).some((v) => text(v)));
        const line = b.key === "rozwiazanie" && zdanieFirmy(values);
        if (b.kind === "single" && b.rodzaj === "karty") {
          const it = list[0]?.it ?? {}, ok = b.fields.filter((f) => fieldDone(f, it[f.key])).length, zle = bledy(it).size;
          return <p key={b.key}><span className="font-bold">{b.title}</span> {ok === 0 ? "Nie zaczęte." : `Dobrze: ${ok} z ${b.fields.length}, w tym za pierwszym razem ${Math.max(0, ok - zle)}.`}</p>;
        }
        if (b.key === "trening") return <p key={b.key}><span className="font-bold">{b.title}:</span> {list.length ? (itemDone(b, list[0].it) ? "ukończony" : "w trakcie") : "nie zaczęty"}</p>;
        return (
          <div key={b.key}>
            <h4 className="font-bold">{b.title}</h4>
            {list.length === 0 && <p className="text-soft">Brak odpowiedzi.</p>}
            {line && <p className="border-l-4 border-line pl-3">{text(list[0].it.nazwa)}: {line}</p>}
            {!line && <ul className="flex flex-col gap-2">{list.map(({ it, i }) => (
              <li key={i} className="border-l-4 border-line pl-3">
                {b.kind === "repeat" && <p className="font-bold">{b.item} {i + 1}</p>}
                {b.fields.map((f, k) => text(it[f.key]) && <p key={f.key} className="break-words"><span className="text-soft">{b.key === "rada" ? `${f.label}: „${rada[k]}”` : f.label}</span> {show(f, it[f.key])}</p>)}
                {!itemDone(b, it) && <p className="font-bold">{b.kind === "single" && b.rodzaj === "licz" ? `Dobrze policzone: ${b.fields.filter((f) => fieldDone(f, it[f.key])).length} z ${b.fields.length}.` : b.kind === "single" && b.rodzaj === "podzial" ? `Suma się nie zgadza: ${sumaBloku(b, it)} zł zamiast ${b.suma} zł.` : null}</p>}
                {!itemDone(b, it) && !(b.kind === "single" && b.rodzaj) && <p className="font-bold">Niepełny wpis, jeszcze się nie liczy.</p>}
              </li>
            ))}</ul>}
          </div>
        );
      })}
    </div>
  );
}

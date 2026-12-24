import type { Lesson } from "@/lib/lekcje";
import { items, itemDone, text, type Values } from "@/lib/punkty";

export function Odpowiedzi({ lesson, values }: { lesson: Lesson; values: Values }) {
  return (
    <div className="flex flex-col gap-4">
      {(lesson.blocks ?? []).map((b) => {
        const list = items(b, values).filter((it) => Object.values(it).some((v) => text(v)));
        return (
          <div key={b.key}>
            <h4 className="font-bold">{b.title}</h4>
            {list.length === 0 && <p className="text-soft">Brak odpowiedzi.</p>}
            <ul className="flex flex-col gap-2">{list.map((it, i) => (
              <li key={i} className="border-l-4 border-line pl-3">
                {b.fields.filter((f) => text(it[f.key])).map((f) => <p key={f.key} className="break-words"><span className="text-soft">{f.label}</span> {f.options?.find((o) => o.value === it[f.key])?.label ?? it[f.key]}</p>)}
                {!itemDone(b, it) && <p className="font-bold">Niepełny wpis, jeszcze się nie liczy.</p>}
              </li>
            ))}</ul>
          </div>
        );
      })}
    </div>
  );
}

"use client";

import { T } from "../latwe";
import { itemDone, text } from "@/lib/punkty";
import { SILA, TESTY, ZETONY, ciezarki, pytaniaRady, suma, testById, wynikProgu, type Ciezarek } from "@/lib/walidacja";
import { Kroki, Pole } from "../pola";
import { jeden, lista, pole, type RundaProps } from "./typ";

function Testy(p: RundaProps) {
  const plan = jeden(p, "plan");
  const { b, list, put, all } = lista(p, "testy");
  const bought = list.map((x, i) => ({ x, i, t: testById(x.test) })).filter((o) => o.t);
  const left = ZETONY - bought.reduce((s, o) => s + o.t!.cost, 0);
  const locked = bought.some((o) => o.x.strona);
  return (
    <div className="flex flex-col gap-8">
      <section className="sheet p-5 sm:p-6">
        <h2 className="mb-2 text-2xl">Najpierw granica</h2>
        <Pole f={pole(plan.b, "prog")} value={plan.it.prog ?? ""} disabled={p.disabled || locked} onChange={(v) => plan.put({ prog: v })} />
        <p className="mt-3 text-soft">{locked ? "Macie już wynik testu, więc granicy nie da się zmienić. Inaczej łatwo dopasować ją do odpowiedzi." : "Ustalcie, ile testów musi się udać, żeby iść dalej. Zróbcie to teraz, zanim poznacie wyniki."}</p>
      </section>
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">Na co wydacie żetony?</h2>
          <p className="flex items-center gap-3 font-bold"><span className="flex gap-1" aria-hidden="true">{Array.from({ length: ZETONY }, (_, i) => <span key={i} className={`size-5 rounded-full border-2 border-ink ${i < left ? "bg-vairo" : "bg-white"}`} />)}</span><span role="status">Zostało {left}</span></p></div>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {TESTY.map((t) => {
            const has = bought.find((o) => o.t!.id === t.id);
            const free = list.findIndex((x) => !testById(x.test));
            return (
              <li key={t.id} className="py-4">
                <div className="grid items-start gap-x-5 gap-y-2 sm:grid-cols-[1fr_auto]">
                  <div><h3 className="text-lg">{t.name}</h3><p className="max-w-[60ch]"><T>{t.how}</T></p><p className="num text-soft">Koszt: {t.cost} żet. To {SILA[t.power]}.</p></div>
                  {!p.disabled && (has?.x.strona ? <p className="max-w-40 font-bold">Wynik zapisany. Żetonów nie da się już odzyskać.</p> : <button type="button" className="btn" disabled={!has && (t.cost > left || free < 0)} onClick={() => (has ? all(list.filter((_, i) => i !== has.i)) : put(free, { test: t.id, reakcja: "", strona: "" }))}>{has ? "Zwróć żetony" : t.cost > left ? "Za drogo" : "Wybierz"}<span className="sr-only">: {t.name}</span></button>)}
                </div>
                {has && <div className="mt-4 flex flex-col gap-4 rounded-[10px] bg-white p-4"><Pole f={pole(b, "reakcja")} value={has.x.reakcja ?? ""} disabled={p.disabled} onChange={(v) => put(has.i, { reakcja: v })} /><Pole f={pole(b, "strona")} value={has.x.strona ?? ""} disabled={p.disabled} onChange={(v) => put(has.i, { strona: v })} /></div>}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const Szala = ({ list, side }: { list: Ciezarek[]; side: "za" | "przeciw" }) => {
  const mine = list.filter((c) => c.side === side);
  return (
    <section className="min-w-0"><h2 className="text-xl">{side === "za" ? "Za pomysłem" : "Przeciw"}: <span className="num">{suma(list, side)}</span></h2>
      {mine.length === 0 && <p className="text-soft">{side === "przeciw" ? "Pusto. Szukaliście też powodów przeciw?" : "Na razie pusto."}</p>}
      <ul className="mt-2 flex flex-col gap-2">{mine.map((c) => <li key={c.id} className={`grid grid-cols-[2.4rem_1fr] gap-3 rounded-[10px] border-l-[6px] bg-white p-3 ${side === "za" ? "border-good" : "border-bad"}`}><span className="head num grid size-9 place-items-center rounded-md bg-ink font-bold text-white" title="Waga dowodu">{c.power}</span><span className="min-w-0"><span className="block break-words">{c.text}</span><span className="text-soft">{c.from}</span></span></li>)}</ul></section>
  );
};
const Pan = ({ x, y, n, c }: { x: number; y: number; n: number; c: string }) => (
    <g style={{ transform: `translate(${x}px, ${y}px)` }} className="motion-safe:transition-transform motion-safe:duration-700"><path d="M0 0-58 92M0 0l58 92" stroke="var(--ink)" strokeWidth="3" /><path d="M-72 92H72c-8 34-136 34-144 0Z" fill="var(--ink)" />{Array.from({ length: Math.min(n, 12) }, (_, i) => <rect key={i} x={-46 + (i % 4) * 24} y={70 - Math.floor(i / 4) * 21} width="20" height="19" rx="3" fill={c} stroke="#fff" strokeWidth="1.500" />)}</g>
  );

function Waga(p: RundaProps) {
  const list = ciezarki(p.extra.entries[2]?.rozmowy, p.values.testy);
  const za = suma(list, "za"), przeciw = suma(list, "przeciw");
  const angle = za + przeciw === 0 ? 0 : Math.max(-14, Math.min(14, (14 * (przeciw - za)) / Math.max(4, (za + przeciw) / 1.5)));
  const rad = (angle * Math.PI) / 180, dx = Math.cos(rad) * 210, dy = Math.sin(rad) * 210;
  const score = wynikProgu(jeden(p, "plan").it.prog, p.values.testy);
  return (
    <div className="flex flex-col gap-6">
      <div className="kratka rounded-[14px] border-2 border-ink">
        <svg viewBox="0 0 640 330" className="mx-auto block w-full max-w-2xl" role="img" aria-label={`Waga: za pomysłem ${za}, przeciw ${przeciw}`}>
          <path d="M320 74v222M250 304h140" stroke="var(--ink)" strokeWidth="12" strokeLinecap="round" />
          <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "320px 74px" }} className="motion-safe:transition-transform motion-safe:duration-700"><path d="M110 74h420" stroke="var(--ink)" strokeWidth="9" strokeLinecap="round" /></g>
          <circle cx="320" cy="74" r="14" fill="var(--vairo)" stroke="var(--ink)" strokeWidth="4" />
          <Pan x={320 - dx} y={74 - dy} n={za} c="var(--good)" /><Pan x={320 + dx} y={74 + dy} n={przeciw} c="var(--bad)" />
        </svg>
      </div>
      <p role="status" className="head text-2xl font-bold">{za + przeciw === 0 ? "Waga jest pusta. Dodajcie wyniki testów." : za === przeciw ? "Waga stoi równo. Czego Wam brakuje, żeby zdecydować?" : za > przeciw ? "Dowody są za pomysłem." : "Dowody są przeciw pomysłowi."}{score && ` Wasza granica: ${score.reached ? "osiągnięta" : "nieosiągnięta"} (${score.za} z ${score.all} testów za).`}</p>
      <div className="grid gap-6 md:grid-cols-2"><Szala list={list} side="za" /><Szala list={list} side="przeciw" /></div>
      <p className="text-soft"><T>Rozmowy z rundy 2 też są na wadze. Deklaracje ważą najmniej, a to, co ktoś naprawdę zrobił, najwięcej. Trzy czy pięć osób to wskazówka, a nie badanie całego rynku.</T></p>
    </div>
  );
}

function Rada(p: RundaProps) {
  const { b, it, put } = jeden(p, "rada");
  const q = pytaniaRady({ ...p.extra.entries, 4: p.values });
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[62ch]"><T>Trzy osoby chcą Was zagiąć. Odpowiedzcie uczciwie: „Jeszcze nie wiemy” jest tak samo dobre jak „Mamy dowód”, jeśli to prawda.</T></p>
      {b.fields.map((f, i) => <section key={f.key} className="grid gap-x-6 gap-y-3 border-t border-line pt-5 md:grid-cols-[9rem_1fr]"><h2 className="text-xl">{f.label}</h2><div><p className="head text-xl font-semibold">„{q[i]}”</p><div className="mt-3"><Pole f={{ ...f, label: "Wasza odpowiedź" }} value={it[f.key] ?? ""} disabled={p.disabled} onChange={(v) => put({ [f.key]: v })} /></div>
        {it[f.key] === "dowod" && <p className="mt-2 text-soft">Nauczyciel może poprosić, żebyście go pokazali.</p>}
        {(it[f.key] === "przeczucie" || it[f.key] === "niewiemy") && <p className="mt-2 text-soft">Zapamiętajcie to pytanie. Wróci przy prezentacji.</p>}</div></section>)}
    </div>
  );
}

function Decyzja(p: RundaProps) {
  const { b, it, put } = jeden(p, "decyzja");
  const score = wynikProgu(jeden(p, "plan").it.prog, p.values.testy);
  const clash = score && ((score.reached && it.co === "porzucamy") || (!score.reached && it.co === "dalej"));
  return (
    <div className="flex flex-col gap-6">
      {b.fields.map((f) => <div key={f.key}><Pole f={f} value={it[f.key] ?? ""} disabled={p.disabled} onChange={(v) => put({ [f.key]: v })} />{f.key === "co" && clash && <p role="status" className="mt-3 border-l-4 border-vairo pl-3 font-bold"><T>Wasza własna granica mówi co innego. Możecie tak zdecydować, ale wyjaśnijcie dlaczego.</T></p>}</div>)}
    </div>
  );
}

export function WagaDowodow(p: RundaProps) {
  const t = lista(p, "testy"), r = jeden(p, "rada"), d = jeden(p, "decyzja"), plan = jeden(p, "plan");
  const enough = !!text(plan.it.prog) && t.list.filter((x) => itemDone(t.b, x)).length >= 3;
  return <Kroki steps={[
    { title: "Testy", done: enough, el: <Testy {...p} /> },
    { title: "Waga", done: enough, el: <Waga {...p} /> },
    { title: "Trudne pytania", done: itemDone(r.b, r.it), el: <Rada {...p} /> },
    { title: "Decyzja", done: itemDone(d.b, d.it), el: <Decyzja {...p} /> },
  ]} />;
}

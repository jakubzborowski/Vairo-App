"use client";

import { useActionState, useState, useTransition } from "react";
import { dolacz, klasaPokazowa, nowaKlasa, otworzKlase, ruch, ustawienia, usunKlase, zespolAkcja, type Result } from "@/app/akcje";
import { SZKOLY, ZAWODY, type Szkola } from "@/lib/szkoly";

const Err = ({ r, id }: { r: Result; id?: string }) => (r.error ? <p id={id} role="alert" className="font-bold text-bad">{r.error}</p> : null);
const L = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <label className="block"><span className="font-bold">{label}</span>{hint && <span className="block text-soft">{hint}</span>}<span className="mt-1.5 block">{children}</span></label>
);

export function Dolacz({ kod }: { kod: string }) {
  const [back, setBack] = useState(false);
  const [state, action, pending] = useActionState(dolacz, {});
  return (
    <form action={action} className="flex flex-col gap-5">
      <L label="Kod klasy" hint="Jest na tablicy, ma 6 znaków.">
        <input name="kod" defaultValue={kod} required maxLength={8} autoComplete="off" autoCapitalize="characters" spellCheck={false} className="field head num text-2xl font-bold uppercase tracking-[0.18em]" />
      </L>
      {back ? (
        <L key="n" label="Numer zespołu" hint="Cztery cyfry z Waszego pierwszego logowania. Zna je też nauczyciel.">
          <input name="numer" required inputMode="numeric" maxLength={4} autoComplete="off" className="field num text-xl" />
        </L>
      ) : (
        <>
          <L key="z" label="Nazwa zespołu" hint="Bez imion i nazwisk."><input name="nazwa" required minLength={2} maxLength={24} autoComplete="off" className="field" /></L>
          <L label="Ile Was jest?">
            <select name="osoby" defaultValue="4" className="field">{[1, 2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}</select>
          </L>
        </>
      )}
      <Err r={state} />
      <button className="btn btn-main text-lg" disabled={pending}>{pending ? "Łączymy…" : back ? "Wróć do gry" : "Dołącz do gry"}</button>
      <button type="button" className="link self-start" onClick={() => setBack(!back)}>{back ? "Jesteśmy pierwszy raz" : "Graliśmy już wcześniej"}</button>
    </form>
  );
}

export function NowaKlasa({ gry, kod }: { kod: boolean; gry: { id: string; name: string; ile: string; opis: string }[] }) {
  const [gra, setGra] = useState(gry[0].id);
  const [state, action, pending] = useActionState(nowaKlasa, {});
  return (
    <form action={action} className="flex flex-col gap-5">
      <fieldset><legend className="font-bold">Gra</legend><div className="mt-1.5 flex flex-col gap-2">{gry.map((g) => (
        <label key={g.id} className={`flex cursor-pointer items-start gap-3 rounded-[10px] border-2 px-3 py-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${gra === g.id ? "border-ink bg-tint" : "border-line hover:border-ink"}`}>
          <input type="radio" name="gra" value={g.id} checked={gra === g.id} onChange={() => setGra(g.id)} className="mt-1 size-5 shrink-0 accent-[var(--ink)]" /><span><span className="font-bold">{g.name}</span>, {g.ile}<span className="block text-soft">{g.opis}</span></span></label>))}</div></fieldset>
      {kod && <L label="Kod dostępu" hint="Dostajesz go razem z grą."><input name="dostep" required maxLength={20} autoComplete="off" className="field uppercase" /></L>}
      <L label="Nazwa klasy"><input name="nazwa" required maxLength={40} placeholder="2B, biznes i zarządzanie" className="field" /></L>
      <L label="Typ szkoły"><select name="szkola" className="field">{Object.entries(SZKOLY).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></L>
      <L label="Hasło do klasy" hint="Co najmniej 6 znaków. Potrzebne na innym komputerze."><input name="haslo" type="password" required minLength={6} maxLength={30} autoComplete="new-password" className="field" /></L>
      <Err r={state} />
      <button className="btn btn-main" disabled={pending}>Utwórz klasę</button>
    </form>
  );
}
export function OtworzKlase({ kod }: { kod: string }) {
  const [state, action, pending] = useActionState(otworzKlase, {});
  return (
    <form action={action} className="flex flex-col gap-5">
      <L label="Kod klasy"><input name="kod" defaultValue={kod} required maxLength={8} autoComplete="off" className="field uppercase" /></L>
      <L label="Hasło do klasy"><input name="haslo" type="password" required autoComplete="current-password" className="field" /></L>
      <Err r={state} />
      <button className="btn" disabled={pending}>Otwórz klasę</button>
    </form>
  );
}
export function Pokazowa() {
  const [state, action, pending] = useActionState(klasaPokazowa, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <L label="Moment gry">
        <select name="runda" defaultValue="7" className="field">
          <option value="2">Lekcja 2: rozmowy z ludźmi</option>
          <option value="5">Lekcja 5: otwarcie firm</option>
          <option value="7">Lekcja 7: środek gry na rynku</option>
          <option value="12">Lekcja 12: Demo Day</option>
          <option value="p3">Moje pieniądze, lekcja 3: pożyczka</option>
          <option value="p6">Moje pieniądze, lekcja 6: finał</option>
          <option value="r2">Moja praca, lekcja 2: CV</option>
        </select>
      </L>
      <Err r={state} />
      <button className="btn" disabled={pending}>{pending ? "Przygotowujemy…" : "Otwórz klasę pokazową"}</button>
    </form>
  );
}

export function Ruch({ code, what, main, children, confirm }: { code: string; what: "start" | "koniec" | "cofnij" | "ranking" | "pauza"; main?: boolean; children: React.ReactNode; confirm?: string }) {
  const [pending, start] = useTransition();
  const [r, setR] = useState<Result>({});
  const [ask, setAsk] = useState(false);
  const go = () => start(async () => { setAsk(false); setR(await ruch(code, what)); });
  if (ask) return (
    <div role="alertdialog" aria-label="Potwierdzenie" className="flex flex-col gap-3 rounded-[10px] border-2 border-ink p-4">
      <p className="font-bold">{confirm}</p>
      <div className="flex flex-wrap gap-2"><button autoFocus className="btn btn-main" onClick={go}>{children}</button><button className="btn" onClick={() => setAsk(false)}>Jeszcze nie</button></div>
    </div>
  );
  return <div className="flex flex-col gap-2"><button className={`btn ${main ? "btn-main text-lg" : ""}`} disabled={pending} onClick={() => (confirm ? setAsk(true) : go())}>{children}</button><Err r={r} /></div>;
}

export function DoPoprawy({ code, teamId, round, state }: { code: string; teamId: number; round: number; state: "ok" | "odeslane" | "poprawione" }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [r, setR] = useState<Result>({});
  const [pending, start] = useTransition();
  const run = (what: "popraw" | "przyjmij") => start(async () => { const x = await zespolAkcja(code, teamId, what, round, note); setR(x); if (x.ok) { setOpen(false); setNote(""); } });
  if (open) return (
    <div className="flex flex-col gap-2">
      <L label="Co zespół ma poprawić?"><input autoFocus value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} className="field" /></L>
      <Err r={r} />
      <div className="flex gap-2"><button className="btn" disabled={pending} onClick={() => run("popraw")}>Odeślij</button><button className="link" onClick={() => setOpen(false)}>Anuluj</button></div>
    </div>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {state === "odeslane" && <span className="font-bold text-bad">Odesłane do poprawy</span>}
      {state === "poprawione" && <span className="font-bold text-good">Zespół poprawił</span>}
      {state !== "ok" && <button className="link" disabled={pending} onClick={() => run("przyjmij")}>Przyjmij i przywróć punkty</button>}
      {state !== "odeslane" && <button className="link" onClick={() => setOpen(true)}>Odeślij do poprawy</button>}
      <Err r={r} />
    </div>
  );
}

export function UsunZespol({ code, teamId, name }: { code: string; teamId: number; name: string }) {
  const [ask, setAsk] = useState(false);
  const [pending, start] = useTransition();
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>Usuń zespół</button>;
  return <span className="flex flex-wrap gap-3"><button className="link text-bad" disabled={pending} onClick={() => start(async () => { await zespolAkcja(code, teamId, "usun"); })}>Tak, usuń zespół {name} i jego odpowiedzi</button><button className="link" onClick={() => setAsk(false)}>Zostaw</button></span>;
}

export function Ustawienia({ code, szkola, zawod, proste, ukr }: { code: string; szkola: Szkola; zawod: string; proste: boolean; ukr: boolean }) {
  const [state, action, pending] = useActionState(ustawienia.bind(null, code), {});
  const [typ, setTyp] = useState(szkola);
  const jobs = ZAWODY.filter((z) => z.szkoly.includes(typ));
  return (
    <form action={action} className="flex w-full max-w-md flex-col gap-4">
      <L label="Typ szkoły" hint="Decyduje o tym, które punkty podstawy pokazuje raport."><select name="szkola" value={typ} onChange={(e) => setTyp(e.target.value as Szkola)} className="field">{Object.entries(SZKOLY).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></L>
      {jobs.length > 0 && <L label="Zawód" hint="Raport dopisze efekty kształcenia w zawodzie, które gra wspiera."><select key={typ} name="zawod" defaultValue={zawod} className="field"><option value="">Nie dopisuj</option>{jobs.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</select></L>}
      <label className="flex items-start gap-3"><input type="checkbox" name="proste" value="tak" defaultChecked={proste} className="mt-1 size-5 shrink-0 accent-[var(--ink)]" /><span><span className="font-bold">Prostszy język</span><span className="block text-soft">Krótsze zdania w całej grze i otwarty słowniczek. Zadania i punkty zostają takie same.</span></span></label>
      <label className="flex items-start gap-3"><input type="checkbox" name="ukr" value="tak" defaultChecked={ukr} className="mt-1 size-5 shrink-0 accent-[var(--ink)]" /><span><span className="font-bold">Słowniczek także po ukraińsku</span><span className="block text-soft">Wersja robocza. Tłumaczenia nie sprawdziła jeszcze osoba, która zna ten język.</span></span></label>
      <Err r={state} />
      <div className="flex items-center gap-3"><button className="btn" disabled={pending}>Zapisz ustawienia</button>{state.ok && <span role="status" className="font-bold text-good">Zapisano</span>}</div>
    </form>
  );
}

export function UsunKlase({ code }: { code: string }) {
  const [state, action, pending] = useActionState(usunKlase.bind(null, code), {});
  return (
    <form action={action} className="flex max-w-md flex-col gap-3">
      <L label={`Wpisz kod ${code}, żeby potwierdzić`}><input name="potwierdz" autoComplete="off" className="field uppercase" /></L>
      <Err r={state} />
      <button className="btn self-start border-bad text-bad" disabled={pending}>Usuń klasę i wszystkie dane</button>
    </form>
  );
}

export function Opinia({ code, teamId, initial }: { code: string; teamId: number; initial: string }) {
  const [v, setV] = useState(initial);
  const [r, setR] = useState<Result>({});
  const [pending, start] = useTransition();
  return (
    <div>
      <textarea aria-label="Ocena opisowa" value={v} maxLength={1200} rows={5} onChange={(e) => { setV(e.target.value); setR({}); }} className="field no-print" />
      <p className="hidden whitespace-pre-wrap print:block">{v}</p>
      <div className="no-print mt-2 flex items-center gap-3">
        <button className="btn" disabled={pending} onClick={() => start(async () => setR(await zespolAkcja(code, teamId, "opinia", 0, v)))}>Zapisz opis</button>
        {r.ok && <span role="status" className="font-bold text-good">Zapisano</span>}<Err r={r} />
      </div>
    </div>
  );
}
export function Drukuj() {
  return <button className="btn btn-main" onClick={() => window.print()}>Drukuj albo zapisz jako PDF</button>;
}

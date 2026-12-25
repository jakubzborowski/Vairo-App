import { T } from "./latwe";
import { BIZ, dilemmaFor, wartosc, type BizId, type MonthResult } from "@/lib/market";
import { liczba, odmiana, zl } from "@/lib/format";

/** Jedno zdanie, co najbardziej zaważyło na wyniku. Stałe reguły, bez AI. */
export function wniosek(r: MonthResult, bizId: BizId): string {
  const biz = BIZ[bizId];
  if (r.lost > r.demand * 0.08) return `Odesłaliście ${odmiana(r.lost, "klienta", "klientów", "klientów")}, bo zabrakło ludzi. Ucierpiała też opinia o firmie.`;
  if (r.sold < r.capacity * 0.55 && r.decision.people > 1) return "Płacicie za osoby, które nie mają co robić. Zdobądźcie więcej klientów albo zmniejszcie zespół.";
  if (r.decision.price > biz.price * 1.45) return r.profit > 0 ? "Cena jest dużo wyższa niż na rynku. Klientów jest mniej, ale każdy zostawia więcej. Sprawdźcie, czy trochę niższa cena dałaby większy zysk." : "Cena jest dużo wyższa niż na rynku i kupuje za mało osób.";
  if (r.decision.price < biz.price * 0.75) return "Klientów jest dużo, ale na każdym zarabiacie mało. Sprawdźcie wyższą cenę.";
  if (r.factors.rep < 0.9) return "Słaba opinia zabiera Wam klientów. Pomoże lepsza jakość i obsłużenie wszystkich chętnych.";
  if (r.profit < 0) return "Koszty są wyższe niż przychód. Policzcie, ile musicie sprzedać, żeby wyjść na zero.";
  if (r.decision.ads < 800) return "Zarabiacie, ale mało osób o Was wie. Sprawdźcie, co zmieni większa reklama.";
  return "Firma zarabia. Zmieniajcie po jednej rzeczy naraz, wtedy zobaczycie, co naprawdę działa.";
}

export function Miesiac({ r, bizId, cel }: { r: MonthResult; bizId: BizId; cel: number }) {
  const dylemat = dilemmaFor(r.round);
  const rows = [["Klienci bez reklamy, przy typowej cenie", liczba(r.base)], [`Cena ${zl(r.decision.price)}`, `× ${liczba(r.factors.price)}`], [`Reklama ${zl(r.decision.ads)}`, `× ${liczba(r.factors.ads)}`], ["Jakość", `× ${liczba(r.factors.quality)}`], ["Opinia o firmie", `× ${liczba(r.factors.rep)}`], [`Wydarzenia (${r.event.title.toLowerCase()})`, `× ${liczba(r.factors.event)}`]];
  const costs = [["Koszt sprzedaży", r.costs.variable], ["Pensje", r.costs.people], ["Czynsz i rachunki", r.costs.fixed], ["Reklama", r.costs.ads], [BIZ[bizId].qualityLabel, r.costs.quality], ["Skutki dylematu", r.costs.other], [r.round === 7 ? "Szkolenie zespołu" : "Zabezpieczenia", r.costs.mission], ["Straty z wypadków", r.costs.losses], ["Odsetki od długu", r.costs.interest], [r.after.finanse === "raty" ? "Rata za sprzęt" : "Sprzęt", r.costs.finance], ["Udział inwestora (25% zysku)", r.costs.investor]].filter(([, v]) => v !== 0) as [string, number][];
  return (
    <div className="flex flex-col gap-6">
      <section className="sheet p-5 sm:p-6">
        <p className="text-lg">{r.profit >= 0 ? "W tym miesiącu zarobiliście" : "W tym miesiącu straciliście"}</p>
        <p className={`head num text-5xl font-extrabold ${r.profit >= 0 ? "text-good" : "text-bad"}`}>{zl(Math.abs(r.profit))}</p>
        <p className="num mt-2">Na koncie macie {zl(r.after.cash)}. Zysk liczymy przed podatkiem, a VAT w grze pomijamy.</p>
        {cel > 0 && <div className="num mt-3 max-w-md"><p>Wasz cel: {zl(cel)}. {r.after.cash >= cel ? (r.round === 10 ? "Osiągnięty!" : "Jesteście ponad celem.") : r.round === 10 ? `Zabrakło ${zl(cel - r.after.cash)}.` : `Brakuje ${zl(cel - r.after.cash)}, zostało ${odmiana(10 - r.round, "miesiąc", "miesiące", "miesięcy")}.`}</p><div className="mt-1 h-3 overflow-hidden rounded-full border border-ink bg-white" aria-hidden="true"><div className="h-full bg-vairo" style={{ width: `${Math.max(0, Math.min(100, (100 * r.after.cash) / cel))}%` }} /></div></div>}
        <p className="mt-4 border-l-4 border-vairo pl-3 text-lg font-bold"><T>{wniosek(r, bizId)}</T></p>
        {r.auto && <p className="mt-3 font-bold"><T>Nie zapisaliście decyzji. Gra powtórzyła poprzednie ustawienia, ale za ten miesiąc nie ma punktów.</T></p>}
        <p className="mt-3 text-soft">Do punktów gra dolicza też opinię i jakość: <span className="num">{zl(wartosc(r.after))}</span>. To umowna liczba, a nie prawdziwa wycena firmy.</p>
      </section>
      {dylemat && <section className="sheet p-5 sm:p-6"><h2 className="text-xl">Dylemat: {dylemat.title}</h2><p className="mt-1">{r.decision.choice ? <><strong>{dylemat[r.decision.choice].label}.</strong> <T>{dylemat[r.decision.choice].effect}</T></> : "Nie podjęliście decyzji. Sprawa sama się nie rozwiązała i opinia trochę spadła."}</p></section>}
      {r.zdarzenia.length > 0 && (
        <section className="sheet p-5 sm:p-6"><h2 className="text-xl">Co się wydarzyło</h2>
          <ul className="num mt-2 flex flex-col gap-1.5">{r.zdarzenia.map((z) => <li key={z.id}><strong>{z.name}:</strong> {z.loss === 0 ? (z.covered ? "nie wydarzyła się. Zapłaciliście za spokój." : "nie wydarzyła się.") : z.covered ? `wydarzyła się, ale byliście przygotowani. Uniknęliście straty ${zl(z.loss)}.` : `kosztowała Was ${zl(z.loss)}.`}</li>)}</ul>
          <p className="mt-2 text-soft"><T>Dobrą decyzję o ryzyku poznaje się po obliczeniach, a nie po tym, czy wypadek się zdarzył.</T></p></section>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="sheet p-5 sm:p-6">
          <h2 className="text-xl">Skąd ta liczba klientów</h2>
          <dl className="num mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
            {rows.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd className="text-right">{v}</dd></div>)}
            <dt className="border-t border-line pt-1.5 font-bold">Chciało kupić</dt><dd className="border-t border-line pt-1.5 text-right font-bold">{liczba(r.demand)}</dd>
            <dt>Mogliście obsłużyć</dt><dd className="text-right">{liczba(r.capacity)}</dd>
            <dt className="font-bold">Kupiło</dt><dd className="text-right font-bold">{liczba(r.sold)}</dd>
          </dl>
          <p className="mt-2 text-sm text-soft">Mnożniki są zaokrąglone do dwóch miejsc, więc możecie to przeliczyć na kalkulatorze.</p>
        </section>
        <section className="sheet p-5 sm:p-6">
          <h2 className="text-xl">Pieniądze</h2>
          <dl className="num mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
            <dt className="font-bold">Przychód: {liczba(r.sold)} × {zl(r.decision.price)}</dt><dd className="text-right font-bold">{zl(r.revenue)}</dd>
            {costs.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd className="text-right">−{zl(v)}</dd></div>)}
            <dt className="border-t border-line pt-1.5 font-bold">{r.profit >= 0 ? "Zysk" : "Strata"}</dt><dd className="border-t border-line pt-1.5 text-right font-bold">{zl(r.profit)}</dd>
          </dl>
          <p className="num mt-3 text-soft">{r.breakEven === null ? "Cena nie pokrywa kosztu jednej sprzedaży, więc progu rentowności nie ma." : r.round >= 8 ? `Próg rentowności: ${liczba(r.breakEven)} sprzedaży.` : "Czy sprzedaliście dość, żeby wyjść na zero? Policzycie to w rundzie 8."}</p>
        </section>
      </div>
    </div>
  );
}

/** Wynik kolejnych miesięcy: słupki od zera, liczba przy każdym. */
export function Wykres({ months }: { months: MonthResult[] }) {
  if (months.length < 2) return null;
  const max = Math.max(1, ...months.map((m) => Math.abs(m.profit)));
  const up = Math.max(0, ...months.map((m) => m.profit)) / max, down = Math.max(0, ...months.map((m) => -m.profit)) / max;
  const H = 120, zero = 26 + up * H, height = zero + down * H + 50;
  return (
    <section className="sheet p-5 sm:p-6">
      <h2 className="text-xl">Wynik kolejnych miesięcy (zł)</h2>
      <svg viewBox={`0 0 600 ${height}`} className="mt-3 w-full" role="img" aria-label={months.map((m) => `Miesiąc ${m.round - 4}: ${zl(m.profit)}`).join(", ")}>
        {months.map((m, i) => {
          const h = Math.max(2, (Math.abs(m.profit) / max) * H), x = 20 + i * 97, pos = m.profit >= 0;
          return (
            <g key={m.round} fontFamily="var(--font-sans)" textAnchor="middle" fill="var(--ink)">
              <rect x={x} y={pos ? zero - h : zero} width="66" height={h} rx="4" fill={pos ? "var(--good)" : "var(--bad)"} />
              <text x={x + 33} y={pos ? zero - h - 8 : zero + h + 20} fontSize="17" fontWeight="700">{liczba(m.profit)}</text>
              <text x={x + 33} y={height - 4} fontSize="15">Miesiąc {m.round - 4}</text>
            </g>
          );
        })}
        <line x1="0" x2="600" y1={zero} y2={zero} stroke="var(--ink)" strokeWidth="2" />
      </svg>
    </section>
  );
}

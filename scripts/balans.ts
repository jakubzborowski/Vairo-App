// Sprawdza, czy cztery typy firm dają podobne szanse. `npm run balans`
import { BIZ, MARKET_ROUNDS, START, defaultDecision, eventFor, marketPoints, simulateMonth, type Biz, type Decision, type FirmState, type MonthResult } from "../src/lib/market.ts";

const CODES = ["KLASA2", "ABC234", "XYZ789", "QWERTY"];
function constant(biz: Biz, code: string, d: Decision) {
  let s: FirmState = START; const out: MonthResult[] = [];
  for (const r of MARKET_ROUNDS) { const m = simulateMonth(biz, s, { ...d, choice: "a" }, eventFor(code, r), r); out.push(m); s = m.after; }
  return out;
}
const sum = (rs: MonthResult[]) => rs.reduce((a, r) => a + r.profit, 0);
for (const biz of Object.values(BIZ)) {
  const row: string[] = [];
  for (const code of CODES) {
    let best = -1e9, bestD = defaultDecision(biz);
    for (let p = 0.6; p <= 1.7; p += 0.05) for (const ads of [0, 1000, 2000, 3000, 5000, 7000]) for (const q of [0, 1000, 2000, 3000, 5000]) for (let k = 1; k <= 8; k++) {
      const d = { price: Math.round(biz.price * p), ads, quality: q, people: k }; const v = sum(constant(biz, code, d));
      if (v > best) { best = v; bestD = d; }
    }
    const def = constant(biz, code, defaultDecision(biz));
    let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const random = Array.from({ length: 300 }, () => sum(constant(biz, code, { price: Math.round(biz.price * (0.6 + rnd())), ads: rnd() * 5000, quality: rnd() * 4000, people: 1 + Math.floor(rnd() * 5) }))).sort((a, b) => a - b);
    row.push(`dom.${sum(def)} (${marketPoints(biz, def)}p) opt.${best} (${marketPoints(biz, constant(biz, code, bestD))}p) ${JSON.stringify(bestD)} los.med ${Math.round(random[150])}`);
  }
  console.log(biz.name, "\n  " + row.join("\n  "));
}

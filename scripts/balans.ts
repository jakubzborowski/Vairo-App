// Czy gra nagradza myślenie? `npm run balans`
//  raz   — najlepszy plan ustawiony raz i nieruszany przez 6 miesięcy
//  reag. — ten sam start, ale zespół dopasowuje każdy miesiąc do wydarzeń
//  dom.  — ustawienia domyślne, los. — środek 300 losowych planów
import { BIZ, MARKET_ROUNDS, START, defaultDecision, eventFor, marketPoints, simulateMonth, type Biz, type Decision, type MonthResult } from "../src/lib/market.ts";

const CODES = ["KLASA2", "ABC234", "XYZ789"];
type Plan = Record<number, Decision>;
const run = (biz: Biz, code: string, plan: Plan) => { let s = START; const out: MonthResult[] = []; for (const r of MARKET_ROUNDS) { const m = simulateMonth(biz, s, { ...plan[r], choice: "a" }, eventFor(code, r), r, false, code); out.push(m); s = m.after; } return out; };
const sum = (rs: MonthResult[]) => rs.reduce((a, r) => a + r.profit, 0);
const same = (d: Decision): Plan => Object.fromEntries(MARKET_ROUNDS.map((r) => [r, d]));
for (const biz of Object.values(BIZ).slice(0, 4)) for (const code of CODES) {
  const prices = Array.from({ length: 19 }, (_, i) => Math.round(biz.price * (0.6 + i * 0.06))), ads = [0, 500, 1000, 2000, 3000, 4000, 5000, 7000], q = [0, 500, 1000, 2000, 3000, 5000], ppl = [1, 2, 3, 4, 5, 6];
  let best = -1e9, bd = defaultDecision(biz);
  for (const price of prices) for (const a of ads) for (const quality of q) for (const people of ppl) { const d = { price, ads: a, quality, people }; const v = sum(run(biz, code, same(d))); if (v > best) { best = v; bd = d; } }
  const plan = same(bd); let cur = best;
  for (let pass = 0; pass < 3; pass++) for (const r of MARKET_ROUNDS) for (const price of prices) for (const a of ads) for (const people of ppl) for (const quality of [plan[r].quality, 0, 1000, 3000]) { const d = { price, ads: a, quality, people }; const v = sum(run(biz, code, { ...plan, [r]: d })); if (v > cur) { cur = v; plan[r] = d; } }
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const los = Array.from({ length: 300 }, () => run(biz, code, same({ price: Math.round(biz.price * (0.6 + rnd())), ads: rnd() * 5000, quality: rnd() * 4000, people: 1 + Math.floor(rnd() * 5) }))).sort((a, b) => sum(a) - sum(b))[150];
  const p = (x: MonthResult[]) => `${sum(x)} (${marketPoints(biz, x)}p)`;
  console.log(biz.name.padEnd(9), code, `raz ${p(run(biz, code, same(bd)))}  reag. ${p(run(biz, code, plan))}  dom. ${p(run(biz, code, same(defaultDecision(biz))))}  los. ${p(los)}  ludzie ${MARKET_ROUNDS.map((r) => plan[r].people).join("")}`);
}

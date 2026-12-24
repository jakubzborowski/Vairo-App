import { db, tx } from "./db.ts";
import { closeRound, createClass, getClass, joinTeam, getTeam, saveDecision, saveWork, startRound, vote } from "./gra.ts";

/** Klasa pokazowa: pięć wymyślonych zespołów w wybranym momencie gry. */
type Demo = {
  name: string; biz: string; who: string; problem: string; firm: string; line: string; talks: number;
  plan: { price: number; ads: number; quality: number; people: number; choice: "a" | "b" };
};
const DEMO: Demo[] = [
  { name: "Trasa", biz: "aplikacja", who: "uczniowie klas pierwszych", problem: "Pierwszaki gubią się w szkole i spóźniają się na lekcje przez pierwsze tygodnie.", firm: "Trasa", line: "Pomagamy pierwszakom trafić do sali na czas dzięki prostej mapie szkoły w telefonie.", talks: 5, plan: { price: 18, ads: 3500, quality: 2500, people: 2, choice: "a" } },
  { name: "Drugie Śniadanie", biz: "lokal", who: "uczniowie dojeżdżający autobusem", problem: "Kto dojeżdża, wychodzi z domu o szóstej i do południa nie ma co zjeść.", firm: "Bułka o Ósmej", line: "Pomagamy dojeżdżającym zjeść coś normalnego przed lekcjami dzięki zamówieniom z wieczora.", talks: 4, plan: { price: 34, ads: 2000, quality: 2000, people: 2, choice: "a" } },
  { name: "Łańcuch", biz: "usluga", who: "osoby jeżdżące rowerem do szkoły", problem: "Zepsuty rower stoi tygodniami, bo do serwisu jest daleko i trzeba czekać.", firm: "Łańcuch", line: "Pomagamy rowerzystom wrócić na drogę tego samego dnia dzięki naprawie przy szkole.", talks: 3, plan: { price: 105, ads: 1500, quality: 1000, people: 2, choice: "b" } },
  { name: "Pudełko", biz: "produkt", who: "rodzeństwo dzielące pokój", problem: "W małym pokoju dwie osoby nie mają gdzie schować swoich rzeczy.", firm: "Pudełko", line: "Pomagamy rodzeństwu podzielić mały pokój dzięki składanym skrzynkom z tektury.", talks: 3, plan: { price: 55, ads: 4000, quality: 1500, people: 3, choice: "a" } },
  { name: "Cisza", biz: "usluga", who: "maturzyści mieszkający w bloku", problem: "Przed maturą nie ma gdzie uczyć się w ciszy, bo biblioteka zamyka się o szesnastej.", firm: "Cisza", line: "Pomagamy maturzystom uczyć się wieczorem dzięki dyżurom w pustych salach.", talks: 2, plan: { price: 150, ads: 500, quality: 0, people: 3, choice: "b" } },
];

const FACTS = ["W zeszłym tygodniu zdarzyło się to dwa razy, za każdym razem dzwoniła do kogoś po pomoc.", "Próbuje sobie radzić sama, ale traci na to około pół godziny dziennie.", "Mówi, że przyzwyczaiła się i już nie zwraca na to uwagi.", "Zapłaciła komuś za pomoc 20 zł, bo nie miała czasu.", "Pamięta tylko jeden taki dzień, we wrześniu."];
const PEOPLE = ["uczennica klasy pierwszej", "uczeń klasy trzeciej, dojeżdża", "nauczycielka", "starsza siostra osoby z zespołu", "sąsiad z bloku"];

export function createDemo(rounds: number) {
  const { code, token } = createClass("Klasa pokazowa", "pokaz-" + Math.random().toString(36).slice(2, 10));
  const row = () => getClass(code)!;
  const keys = DEMO.map((d) => joinTeam(code, d.name, 4));
  const last = Math.min(12, Math.max(1, rounds));
  for (let n = 1; n <= last; n++) {
    startRound(row());
    DEMO.forEach((d, i) => {
      const key = keys[i];
      if (n === last && i === 4) return; // jeden zespół zawsze „utknął”
      if (n === 1) saveWork(key, 1, { problemy: [{ co: d.problem, kto: d.who, ile: "codziennie" }, { co: "W sklepiku na długiej przerwie jest taka kolejka, że wielu nic nie kupi.", kto: "uczniowie na długiej przerwie", ile: "codziennie" }, { co: "Notatki po chorobie trzeba zbierać od pięciu różnych osób.", kto: "osoby wracające po chorobie", ile: "rzadziej" }], wybor: { numer: "1", dlaczego: "Znamy osobiście kilka osób, które mają ten problem, i zdarza się on codziennie." } });
      if (n === 2) saveWork(key, 2, { rozmowy: Array.from({ length: d.talks }, (_, k) => ({ kto: PEOPLE[k], fakt: FACTS[k], wynik: ["tak", "tak", "troche", "tak", "nie"][k] })) });
      if (n === 3) saveWork(key, 3, { rozwiazanie: { nazwa: d.firm, zdanie: d.line }, prototyp: { zalozenie: "ludzie zaufają nam od pierwszego razu i nie wrócą do starego sposobu.", co: "Zbudowaliśmy papierowy model, który można obejrzeć i użyć przez minutę." } });
      if (n === 4) saveWork(key, 4, { testy: [{ reakcja: "Od razu zapytała, co się stanie, gdy coś się zepsuje.", cena: "15" }, { reakcja: "Zaczął od końca i nie zauważył pierwszego kroku.", cena: "0" }, { reakcja: "Chciała od razu pokazać to koleżance.", cena: "25" }], decyzja: { co: i === 3 ? "zmiana" : "dalej", dowod: "Dwie z trzech osób same zapytały, kiedy będzie można z tego skorzystać.", nowy: d.line } });
      if (n >= 5 && n <= 10) saveDecision(key, n, { ...d.plan, ads: d.plan.ads + (n % 3) * 300, biz: d.biz } as never);
      if (n === 11) saveWork(key, 11, { pitch: { nazwa: d.firm, problem: `${d.problem} Dotyczy to codziennie wielu osób.`, dowody: `Rozmawialiśmy z ${d.talks} osobami. Większość miała ten problem w ostatnim tygodniu i próbowała radzić sobie sama.`, rozwiazanie: d.line, nauka: "Dobra decyzja: reklama od początku. Zła decyzja: za długo trzymaliśmy tę samą cenę.", dalej: "Dajemy prototyp dziesięciu kolejnym osobom i liczymy, ile z nich wróci." } });
      if (n === 12) {
        const ids = keys.map((k) => getTeam(k)!.team.id);
        vote(key, [ids[(i + 1) % 5], ids[i === 0 ? 2 : 0]]);
      }
    });
    if (n < last) closeRound(row());
  }
  // Daty rozkładamy co tydzień, żeby raport wyglądał jak po prawdziwych lekcjach.
  tx(() => {
    const id = row().id;
    for (let n = 1; n < last; n++) {
      const at = Date.now() - (last - n) * 7 * 86_400_000;
      db().prepare("update rounds set started_at = ?, closed_at = ? where class_id = ? and round = ?").run(at, at + 45 * 60_000, id, n);
    }
  });
  return { code, token };
}

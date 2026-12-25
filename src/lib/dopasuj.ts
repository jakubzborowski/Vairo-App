/**
 * Krótkie misje „dopasuj”: jedna karta naraz, odpowiedź od razu z wyjaśnieniem,
 * bez punktów i bez kary za pomyłkę. Fakty i źródła: docs/badania/2026-12-25-m3-brakujace-tematy.md.
 * `qb` to wersja karty dla szkoły branżowej: inny przykład, ta sama odpowiedź.
 */
export type Opcja = { id: string; label: string };
export type KartaD = { q: string; qb?: string; good: string; ok: string; bad?: string; opcje?: (Opcja & { bad?: string })[] };
export type Zestaw = { title: string; intro: string; opcje: Opcja[]; bad: string; koniec: string; karty: KartaD[] };

const OCHRONA: Opcja[] = [
  { id: "autor", label: "Prawo autorskie: działa samo" }, { id: "znak", label: "Znak towarowy: trzeba zgłosić" },
  { id: "wzor", label: "Wzór przemysłowy: trzeba zgłosić" }, { id: "patent", label: "Patent: trzeba zgłosić" }, { id: "nic", label: "Nic tego nie chroni" },
];
export const PRAWA: Zestaw = {
  title: "Czyje to jest?", intro: "Macie już prototyp. Sprawdźcie, co da się ochronić przed skopiowaniem. Do każdej karty wybierzcie właściwą ochronę.", opcje: OCHRONA, bad: "",
  koniec: "Pomysł może skopiować każdy. Nazwę, wygląd i wynalazek można zgłosić. Tekst i zdjęcie są chronione od razu.",
  karty: [
    { q: "Nazwa Waszej firmy", qb: "Nazwa salonu", good: "znak", ok: "Znak odróżnia Was od innych firm. Najpierw sprawdźcie, czy ktoś już go nie ma. Logo może chronić też prawo autorskie.", bad: "Pomyślcie, po czym klient pozna, że to Wy, a nie konkurencja." },
    { q: "Tekst i rysunek z Waszej ulotki", qb: "Zdjęcia fryzur, które zrobił Wasz zespół", good: "autor", ok: "Ochrona działa od chwili, gdy to stworzyliście. Niczego nie trzeba zgłaszać.", bad: "To Wasza własna twórczość. Czy trzeba ją gdzieś zgłaszać?" },
    { q: "Nietypowy kształt opakowania", qb: "Nietypowy kształt pudełka na tort", good: "wzor", ok: "Wzór chroni wygląd produktu, a nie to, jak działa.", bad: "Chodzi o wygląd rzeczy, a nie o nazwę ani o działanie." },
    { q: "Nowy mechanizm, którego nikt wcześniej nie zrobił", qb: "Nowe narzędzie do odkręcania zapieczonych śrub", good: "patent", ok: "Nie pokazujcie go publicznie przed zgłoszeniem. Pokazany przestaje być nowy.", bad: "To rozwiązanie techniczne. Która ochrona dotyczy wynalazków?" },
    { q: "Sam pomysł: „zróbmy naklejki z trasą do sal”", qb: "Sam pomysł: „warsztat otwarty w niedzielę”", good: "nic", ok: "Pomysł może mieć każdy. Chronione jest dopiero to, co z niego zrobicie.", bad: "To na razie tylko myśl. Czy da się zabronić innym myśleć o tym samym?" },
    { q: "W internecie jest ładne zdjęcie. Chcecie je dać na ulotkę.", good: "zgoda", ok: "Własne zdjęcie to najprostsza droga.", opcje: [
      { id: "bierzemy", label: "Bierzemy, bo jest w internecie", bad: "Zdjęcie ktoś zrobił. To, że je widać, nie znaczy, że wolno go użyć." },
      { id: "podpis", label: "Bierzemy i podpisujemy, kto je zrobił", bad: "Podpis zwykle nie wystarczy. Potrzebna jest zgoda na użycie." },
      { id: "zgoda", label: "Szukamy zdjęcia z licencją, która na to pozwala, albo robimy własne" },
    ] },
  ],
};

export const GRANICA: Zestaw = {
  title: "Gdzie jest granica?", intro: "Sześć sytuacji z różnych firm. Zdecydujcie, co z nimi zrobić.",
  opcje: [{ id: "ok", label: "W porządku" }, { id: "konflikt", label: "Konflikt interesów: powiedzieć o tym i nie decydować" }, { id: "lapowka", label: "Łapówka: odmówić i zgłosić" }],
  bad: "Zadajcie dwa pytania: kto na tym zyska i czy można o tym powiedzieć na głos?",
  koniec: "Prosty test: czy możecie o tym opowiedzieć całej firmie? Jeśli nie, coś jest nie tak.",
  karty: [
    { q: "Dostawca daje wszystkim klientom ten sam kalendarz z logo.", good: "ok", ok: "Drobiazg dla wszystkich i nikt nie chce nic w zamian." },
    { q: "Dostawca obiecuje osobie od zakupów 1000 zł do ręki, jeśli wybierze jego ofertę.", qb: "Hurtownia obiecuje osobie z warsztatu 1000 zł do ręki, jeśli będzie zamawiać tylko u niej.", good: "lapowka", ok: "Pieniądze za decyzję to łapówka. Firma przepłaci, a zarobi jedna osoba. To przestępstwo także w prywatnej firmie." },
    { q: "Osoba od zakupów wybiera firmę swojego brata. Nikomu o tym nie mówi.", qb: "Osoba od zamówień kupuje kosmetyki do salonu w firmie brata. Nikomu o tym nie mówi.", good: "konflikt", ok: "Oferta brata może być dobra. Problemem jest milczenie. Niech wybierze ktoś inny." },
    { q: "Dostawca daje 5% rabatu każdemu, kto kupi 10 sztuk. Rabat jest na fakturze.", good: "ok", ok: "Zasada jest jawna i taka sama dla wszystkich. Zyskuje firma, a nie jedna osoba." },
    { q: "Osoba z kierownictwa dostaje telefon od wykonawcy i przymyka oko na złą robotę.", qb: "Osoba z kierownictwa cukierni dostaje telefon i przyjmuje gorszą mąkę.", good: "lapowka", ok: "Łapówka nie musi być gotówką. Liczy się to, że ktoś dostał coś za nieuczciwą decyzję." },
    { q: "Osoba prowadząca rekrutację ma wybrać między koleżanką a kimś obcym.", good: "konflikt", ok: "Znajomość to nie wina. Trzeba o niej powiedzieć i oddać decyzję komuś innemu." },
  ],
};

export const ZRODLA: Zestaw = {
  title: "Skąd firmy biorą pieniądze?", intro: "Każde pieniądze mają cenę. Dopasujcie, co trzeba dać w zamian.",
  opcje: [{ id: "swoje", label: "Nic nie oddajecie, ale ryzykujecie swoim" }, { id: "odsetki", label: "Oddajecie całość i odsetki" }, { id: "udzial", label: "Oddajecie część firmy i zysku" }, { id: "umowa", label: "Musicie dotrzymać warunków umowy" }, { id: "towar", label: "Musicie potem dostarczyć towar" }],
  bad: "Pomyślcie, czego ta osoba albo instytucja będzie od Was chcieć za rok.",
  koniec: "Nie ma pieniędzy za darmo. Zawsze pytajcie, co trzeba oddać i kiedy.",
  karty: [
    { q: "Własne oszczędności", good: "swoje", ok: "Najprościej. Jeśli się nie uda, tracicie własne pieniądze." },
    { q: "Pożyczka albo kredyt", good: "odsetki", ok: "Ratę płacicie także wtedy, gdy miesiąc był zły." },
    { q: "Inwestor", good: "udzial", ok: "Kwoty nie zwracacie. Za to decydujecie już wspólnie." },
    { q: "Dotacja z urzędu pracy", good: "umowa", ok: "Jest dla wybranych osób, które dopiero zaczynają. Zerwana umowa oznacza zwrot pieniędzy z odsetkami." },
    { q: "Przedsprzedaż", good: "towar", ok: "Klient płaci dziś i czeka. Jeśli nie dostarczycie, oddajecie pieniądze." },
  ],
};

export const ETAPY: Zestaw = {
  title: "Każdy projekt ma cztery etapy", intro: "Wasza kampania to projekt: ma cel, początek i koniec. Co do czego pasuje?",
  opcje: [{ id: "start", label: "Start" }, { id: "plan", label: "Plan" }, { id: "praca", label: "Praca" }, { id: "koniec", label: "Zakończenie" }],
  bad: "Zapytajcie: czy to dzieje się przed pracą, w trakcie, czy po niej?",
  koniec: "Przez cały czas sprawdzacie, czy plan się zgadza. Jeśli nie, zmieniacie go.",
  karty: [
    { q: "Ustalacie cel i odbiorców", good: "start", ok: "Najpierw wiadomo, po co i dla kogo." },
    { q: "Porównujecie oferty, koszty i terminy", good: "plan", ok: "Plan mówi, kto, co, kiedy i za ile." },
    { q: "Powstaje projekt i druk, kampania działa", good: "praca", ok: "Tu wydajecie najwięcej czasu i pieniędzy." },
    { q: "Liczycie, ilu klientów przyszło", good: "koniec", ok: "Bez tego nie wiadomo, czy było warto." },
  ],
};

/** Odpowiedzi trzymamy jako „znak,autor,…” w kolejności kart. */
export const czytajD = (z: Zestaw, v?: string) => { const a = (v ?? "").split(","); return z.karty.map((_, i) => a[i] ?? ""); };
export const gotoweD = (z: Zestaw, v?: string) => czytajD(z, v).every((x, i) => x === z.karty[i].good);
export const wzorD = (z: Zestaw) => z.karty.map((k) => k.good).join(",");

/* ---------- plan kampanii: harmonogram i budżet ---------- */
export const PLAN_BUDZET = 1300;
export const OKRESY = ["1–5", "6–10", "11–15", "16–20", "21–25", "26–30"];
export type Zadanie = { id: string; name: string; oferty: { id: string; name: string; czas: number; koszt: number }[] };
export const ZADANIA: Zadanie[] = [
  { id: "c", name: "Ustalamy cel i odbiorców", oferty: [{ id: "a", name: "robimy to sami", czas: 1, koszt: 0 }] },
  { id: "p", name: "Projekt reklamy", oferty: [{ id: "a", name: "studio", czas: 1, koszt: 700 }, { id: "b", name: "osoba, która zaczyna", czas: 2, koszt: 400 }] },
  { id: "w", name: "Druk albo nagranie", oferty: [{ id: "a", name: "ekspres", czas: 1, koszt: 500 }, { id: "b", name: "zwykłe", czas: 2, koszt: 300 }] },
  { id: "k", name: "Kampania działa", oferty: [{ id: "a", name: "5 dni", czas: 1, koszt: 300 }] },
  { id: "l", name: "Liczymy, ilu klientów przyszło", oferty: [{ id: "a", name: "robimy to sami", czas: 1, koszt: 0 }] },
];
export type Plan = Record<string, { oferta: string; start: number }>;
/** Zapis „ca1,pb2”: zadanie, oferta, okres startu (0 = jeszcze nie ustawione). */
export function czytajPlan(v?: string): Plan {
  const out: Plan = {};
  for (const x of (v ?? "").split(",")) {
    const m = /^([cpwkl])([ab])([0-6])$/.exec(x), z = m && ZADANIA.find((q) => q.id === m[1]);
    if (m && z && z.oferty.some((o) => o.id === m[2])) out[m[1]] = { oferta: m[2], start: Number(m[3]) };
  }
  return out;
}
export const zapiszPlan = (p: Plan) => ZADANIA.flatMap((z) => (p[z.id] ? [`${z.id}${p[z.id].oferta}${p[z.id].start}`] : [])).join(",");
export function ocenPlan(p: Plan): { koszt: number; koniec: number; pelny: boolean; ok: boolean; uwaga: string } {
  const rows = ZADANIA.map((z) => { const w = p[z.id], o = z.oferty.find((x) => x.id === (w?.oferta ?? (z.oferty.length === 1 ? "a" : ""))); return { z, o, start: w?.start ?? 0, end: w?.start && o ? w.start + o.czas - 1 : 0 }; });
  const koszt = rows.reduce((s, r) => s + (r.o?.koszt ?? 0), 0), koniec = Math.max(0, ...rows.map((r) => r.end));
  const pelny = rows.every((r) => r.o && r.start > 0);
  let uwaga = "";
  for (let i = 1; i < rows.length && !uwaga; i++) {
    const a = rows[i - 1], b = rows[i];
    if (!a.start || !b.start) continue;
    if (b.start < a.start) uwaga = `„${b.z.name}” nie może być przed „${a.z.name}”. Co musi być wcześniej?`;
    else if (b.start <= a.end) uwaga = `„${a.z.name}” i „${b.z.name}” zachodzą na siebie, a drugie czeka na pierwsze.`;
  }
  const czas = rows.reduce((s, r) => s + (r.o?.czas ?? 0), 0);
  if (!uwaga && rows.every((r) => r.o) && koszt > PLAN_BUDZET) uwaga = `Brakuje ${koszt - PLAN_BUDZET} zł. Gdzie możecie poczekać dłużej i zapłacić mniej?`;
  if (!uwaga && ((rows.every((r) => r.o) && czas > OKRESY.length) || koniec > OKRESY.length)) uwaga = "Nie zdążycie policzyć wyników w 30 dni. Gdzie warto dopłacić za czas?";
  return { koszt, koniec, pelny, ok: pelny && !uwaga, uwaga };
}

/* ---------- cel SMART ---------- */
type KafelekC = Opcja & { good?: boolean; uwaga: string };
export const SMART: { co: KafelekC[]; kiedy: KafelekC[]; poco: KafelekC[] } = {
  co: [
    { id: "konto", label: "mieć na koncie więcej pieniędzy", good: true, uwaga: "Konkret. Każdy zrozumie to tak samo." },
    { id: "best", label: "być najlepszą firmą", uwaga: "Najlepszą w czym? Tego nie da się sprawdzić." },
    { id: "rozwoj", label: "rozwijać się", uwaga: "To kierunek, a nie cel. Co ma się zmienić?" },
  ],
  kiedy: [
    { id: "szesc", label: "po szóstym miesiącu", good: true, uwaga: "Jest termin. Wtedy to sprawdzimy." },
    { id: "asap", label: "jak najszybciej", uwaga: "Czyli kiedy? Bez daty cel można odkładać bez końca." },
    { id: "kiedys", label: "kiedyś", uwaga: "„Kiedyś” nie ma w kalendarzu." },
  ],
  poco: [
    { id: "pensje", label: "żeby starczyło na pensje w słabszym miesiącu", good: true, uwaga: "Dobry powód. Zapas chroni firmę przed jednym złym miesiącem." },
    { id: "sprzet", label: "żeby kupić lepszy sprzęt", good: true, uwaga: "Dobry powód. Wróci w rundzie 7." },
    { id: "wygrac", label: "żeby wygrać z innym zespołem", uwaga: "To zależy też od nich. Co ten cel da Waszej firmie?" },
  ],
};
export function smartDone(v?: string, cel?: string) {
  const [a, b, c] = (v ?? "").split(",");
  return !!cel && !!SMART.co.find((x) => x.id === a)?.good && !!SMART.kiedy.find((x) => x.id === b)?.good && !!SMART.poco.find((x) => x.id === c)?.good;
}
/** Granice celu dla rodzaju firmy: 0,3 i 1,2 solidnego wyniku ponad pieniądze na start. */
export const graniceCelu = (par: number) => ({ nisko: 20000 + Math.round(par * 0.3), wysoko: 20000 + Math.round(par * 1.2) });

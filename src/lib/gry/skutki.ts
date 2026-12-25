import { liczba, zl } from "../format.ts";
import { text, type Item, type Values } from "../punkty.ts";

/**
 * Skutki decyzji w grach „Moje pieniądze” i „Moja praca”. Liczy je serwer
 * i pokazuje dopiero po zamknięciu rundy. Punkty są za powód, który było
 * widać przed decyzją, a nie za szczęście w losowaniu.
 */
export type Zdarzenie = { t: string; text: string; zl?: number };
export type Wynik = { round: number; pkt: number; max: number; zdarzenia: Zdarzenie[]; inne: Zdarzenie[]; konto: number; dlug?: number };
type Opcja = { t: string; text: string; zl?: number; pkt: number };

/** Ta sama klasa ma zawsze ten sam los, więc można porównywać decyzje. */
export const los = (code: string, n: number, ile: number) => {
  let h = 2166136261 ^ n;
  for (const c of code) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) % ile;
};
const wart = (e: Values | undefined, k: string, f = "w") => text((e?.[k] as Item | undefined)?.[f]);
const kwota = (e: Values | undefined, k: string, f: string) => { const n = Number(wart(e, k, f)); return Number.isFinite(n) && n > 0 ? n : 0; };
const suma = (e: Values | undefined, k: string, pola: string[]) => pola.reduce((s, f) => s + kwota(e, k, f), 0);

export const START_MAI = 1000;
const PROSTY = 200, RATA = 195;
const BUDZET = ["pokoj", "jedzenie", "dojazd", "fun", "odklada"], PORTFEL = ["konto", "lokata", "obligacje", "akcje"];
const POTRZEBY: [string, number, string][] = [["pokoj", 1700, "pokój"], ["jedzenie", 800, "jedzenie"], ["dojazd", 190, "dojazdy i telefon"]];
export const ROK_AKCJI = [{ z: -30, t: "Akcje spadły o 30%" }, { z: 5, t: "Akcje wzrosły o 5%" }, { z: 40, t: "Akcje wzrosły o 40%" }];

/** Wybór jednej z opcji: skutek wybranej i to, co dałyby pozostałe. */
function wybor(out: Wynik, max: number, v: string, opcje: Record<string, Opcja>, brak: string) {
  out.max += max;
  const o = opcje[v];
  if (o) { out.pkt += o.pkt; out.zdarzenia.push({ t: o.t, text: o.text, zl: o.zl }); }
  else out.zdarzenia.push({ t: "Bez decyzji", text: brak });
  for (const [k, x] of Object.entries(opcje)) if (k !== v) out.inne.push({ t: x.t, text: x.text, zl: x.zl });
}

const KONTA: Record<string, Opcja> = {
  proste: { t: "Konto Proste", pkt: 2, zl: 0, text: "Maja płaci kartą prawie codziennie, więc przez dwa lata nie płaci za konto ani złotówki." },
  premia: { t: "Konto Premia", pkt: 0, zl: -160, text: "Najpierw 200 zł na plus, potem 24 razy po 15 zł. Razem 160 zł na minus. Konto rozlicza całe dwa lata od razu." },
  gotowka: { t: "Bez konta", pkt: 0, zl: -60, text: "Każdy przelew za pokój i telefon robi w okienku i płaci za to. Gotówki w pokoju nie chroni BFG." },
};
const TELEFON: Record<string, Opcja> = {
  kod: { t: "Zatwierdza okno", pkt: 0, zl: -800, text: "To był przelew do oszusta. Bank może odmówić zwrotu, bo Maja sama go zatwierdziła." },
  pyta: { t: "Prosi o numer pracownika", pkt: 1, zl: -800, text: "Oszust podał numer bez wahania. Maja uwierzyła i zatwierdziła przelew. Dobry odruch, ale tej odpowiedzi nie dało się sprawdzić." },
  rozlacza: { t: "Rozłącza się i sama dzwoni do banku", pkt: 3, zl: 0, text: "Bank potwierdza: nikt nie dzwonił. Nazwę na ekranie można podrobić. Maja niczego nie straciła." },
};
const LAPTOP: Record<string, Opcja> = {
  raty: { t: "Nowy laptop na raty", pkt: 4, zl: -2340, text: "Rata 195 zł schodzi z konta co miesiąc przez rok. Razem 2340 zł za laptop wart 2000 zł." },
  chwilowka: { t: "Pożyczka na 30 dni", pkt: 1, zl: -2340, text: "Po miesiącu brakuje 1030 zł. Maja bierze drugą pożyczkę na spłatę pierwszej, za kolejne 110 zł. Kosztuje to tyle co raty, tylko trzeba oddać w dwa miesiące, a nie w rok. Tak zaczyna się spirala." },
  uzywany: { t: "Używany laptop", pkt: 5, zl: -1000, text: "Jest wolniejszy, ale do kursu wystarcza. Nie ma rat ani umowy z bankiem." },
};
const STOL: Record<string, Opcja> = {
  bierze: { t: "Bierze 400 zł do ręki", pkt: 0, zl: 800, text: "Dwa razy przyszło 400 zł. Za trzecim razem szef mówi, że niczego nie obiecywał, a Maja nie ma tego na piśmie. Punkty odejmujemy za ryzyko i łamanie prawa, a nie za kwotę." },
  podwyzka: { t: "Prosi o podwyżkę w umowie", pkt: 5, zl: 471, text: "200 zł brutto to około 157 zł na rękę. Przez trzy miesiące: 471 zł. Mniej niż pod stołem, za to na papierze." },
  nie: { t: "Odmawia", pkt: 3, zl: 0, text: "Nic nie traci i nic nie zyskuje. Szef nie proponuje drugi raz." },
};

export function pieniadze(entries: Record<number, Values>, code: string, doRundy: number): Wynik[] {
  const lista: Wynik[] = [];
  let konto = START_MAI;
  const b = entries[1], dobryBudzet = suma(b, "budzet", BUDZET) === 3890;
  const co = dobryBudzet ? kwota(b, "budzet", "odklada") : PROSTY;
  for (let n = 1; n <= Math.min(6, doRundy); n++) {
    const e = entries[n], w: Wynik = { round: n, pkt: 0, max: 0, zdarzenia: [], inne: [], konto: 0 };
    w.zdarzenia.push(co > 0 ? { t: "Maja odkłada", text: dobryBudzet ? "Tyle ustaliliście w budżecie." : "Nie ułożyliście budżetu, więc Maja działa według prostego planu siostry.", zl: co } : { t: "Maja nic nie odkłada", text: "Tak ustaliliście w budżecie. Czasem nie ma z czego, ale wtedy każda niespodzianka schodzi z konta.", zl: 0 });
    if (n === 1) {
      w.max = 5;
      let braki = 0;
      if (dobryBudzet) for (const [k, min, co2] of POTRZEBY) {
        const brak = min - kwota(b, "budzet", k);
        if (brak > 0) { braki++; w.zdarzenia.push({ t: `Zabrakło na ${co2}`, text: "Tego nie da się pominąć, więc Maja bierze z konta.", zl: -brak }); }
      }
      if (dobryBudzet) {
        if (kwota(b, "budzet", "fun") < 100) w.zdarzenia.push({ t: "Prawie nic na przyjemności", text: "W połowie miesiąca Maja i tak wychodzi z ludźmi. Budżet bez odrobiny luzu rzadko się utrzymuje.", zl: -150 });
        else w.pkt += 1;
        if (braki === 0) w.pkt += 3;
        if (co > 0) w.pkt += 1;
      }
      w.zdarzenia.push({ t: "Pęka ekran telefonu", text: co >= 450 ? "Naprawa kosztuje mniej, niż Maja odłożyła w tym miesiącu." : "Naprawa schodzi z tego, co było na koncie.", zl: -450 });
    }
    if (n === 2) {
      wybor(w, 2, wart(e, "wkonto"), KONTA, "Maja nie wybrała konta. Szef czeka na numer.");
      // Oszust nie zabierze więcej, niż jest na koncie.
      const jest = Math.max(0, konto + w.zdarzenia.reduce((s, z) => s + (z.zl ?? 0), 0)), strata = -Math.min(800, jest);
      wybor(w, 3, wart(e, "wtelefon"), Object.fromEntries(Object.entries(TELEFON).map(([k, o]) => [k, o.zl ? { ...o, zl: strata } : o])), "Maja nie odebrała telefonu.");
    }
    if (n === 3) {
      // Kto ma oszczędności, odda pożyczkę w terminie. To szczęśliwszy, ale nadal ryzykowny wariant.
      const starczy = konto + co >= 1030;
      const opcje = starczy ? { ...LAPTOP, chwilowka: { ...LAPTOP.chwilowka, zl: -2230, text: "Z pensji zostało 1200 zł, a brakujące 1030 zł Maja wzięła z oszczędności. Zdążyła, ale jedna niespodzianka więcej i potrzebna byłaby druga pożyczka." } } : LAPTOP;
      wybor(w, 5, wart(e, "wlaptop"), opcje, "");
      const v = wart(e, "wlaptop");
      if (v === "raty") w.zdarzenia[1].zl = undefined;
      if (!LAPTOP[v]) w.zdarzenia[1] = { t: "Bez decyzji", text: "Kurs się zaczyna, więc Maja wypożycza laptop. Do końca gry zapłaci za to 600 zł.", zl: -600 };
    }
    if (n >= 3 && wart(entries[3], "wlaptop") === "raty") { w.zdarzenia.push({ t: "Rata za laptop", text: `Rata ${n - 2} z 12.`, zl: -RATA }); w.dlug = RATA * (12 - (n - 2)); }
    if (n === 4) wybor(w, 5, wart(e, "wstol"), STOL, "Maja nie odpowiedziała szefowi. Zostaje po staremu.");
    if (n === 5) {
      w.max = 5;
      const [k, l, o, a] = PORTFEL.map((x) => kwota(e, "portfel", x));
      if (k + l + o + a !== 10000) w.zdarzenia.push({ t: "Spadek leży w szufladzie", text: "Podział nie był gotowy, więc 10 000 zł nic nie zarobiło, a ceny wzrosły.", zl: 0 });
      else {
        const rok = los(code, 5, 3), zysk = (z: number) => Math.round(l * 0.03 + o * 0.04 + (a * z) / 100);
        const bezpieczne = k + l + o;
        if (bezpieczne >= 3000) w.pkt += 3;
        if ([k, l, o, a].filter((x) => x > 0).length >= 2) w.pkt += 1;
        if (k <= 4000) w.pkt += 1;
        w.zdarzenia.push({ t: a ? ROK_AKCJI[rok].t : "Wasz podział po roku", text: `Te 10 000 zł liczymy osobno. Na konto dopisujemy tylko zysk albo stratę. Lokata dała 3%, obligacje 4%. Razem ${zysk(ROK_AKCJI[rok].z) >= 0 ? "zysk" : "strata"} po roku, bez podatku.`, zl: zysk(ROK_AKCJI[rok].z) });
        w.zdarzenia.push({ t: "Potrzebne 3000 zł", text: bezpieczne >= 3000 ? "Pieniądze były w bezpiecznym miejscu, więc Maja wyjęła je bez względu na to, co stało się z akcjami." : `Poza akcjami było tylko ${zl(bezpieczne)}. Resztę trzeba wziąć ze sprzedaży akcji, po takiej cenie, jaka akurat jest.` });
        if (a) ROK_AKCJI.forEach((r, i) => { if (i !== rok) w.inne.push({ t: r.t, text: "Ten sam podział w innym roku.", zl: zysk(r.z) }); });
      }
    }
    if (n === 6) {
      const v = wart(e, "wpolisa").split(",").filter(Boolean), oc = v.includes("oc"), tel = v.includes("telefon"), nnw = v.includes("nnw");
      const szkoda = los(code, 6, 2) === 0;
      w.max = 5;
      if (v.length) {
        if (oc) w.pkt += 4;
        if (!tel) w.pkt += 1;
        const cena = (oc ? 95 : 0) + (tel ? 360 : 0) + (nnw ? 80 : 0);
        w.zdarzenia.push(cena ? { t: "Polisy na rok", text: [oc && "OC 95 zł", tel && "telefon 360 zł", nnw && "od wypadków 80 zł"].filter(Boolean).join(", ") + ".", zl: -cena } : { t: "Bez polis", text: "Maja nic nie płaci, ale każdą szkodę pokryje sama." });
      } else w.zdarzenia.push({ t: "Bez decyzji", text: "Maja nie kupiła żadnej polisy." });
      w.zdarzenia.push(szkoda ? { t: "Maja zalewa sąsiadów", text: oc ? "Szkoda: 3000 zł. Zapłacił ubezpieczyciel." : "Szkoda: 3000 zł. Maja płaci sama.", zl: oc ? 0 : -3000 } : { t: "Spokojny miesiąc", text: oc ? "Nikt nie ucierpiał. Czy OC było niepotrzebne? Nie: tego nie dało się wiedzieć wcześniej." : "Nikt nie ucierpiał. Tym razem się udało, ale to szczęście, a nie plan." });
      w.inne.push(szkoda ? { t: "Bez szkody", text: "Skończyłoby się na cenie polis." } : { t: "Gdyby Maja zalała sąsiadów", text: oc ? "3000 zł zapłaciłby ubezpieczyciel." : "Zapłaciłaby sama.", zl: oc ? 0 : -3000 });
      const czarno = wart(entries[4], "wstol") === "bierze";
      w.zdarzenia.push(czarno ? { t: "Dwa tygodnie choroby", text: "80% pensji liczy się tylko od kwoty z umowy. Gdyby całe 400 zł było w umowie, Maja dostałaby więcej teraz i kiedyś w emeryturze.", zl: -389 } : { t: "Dwa tygodnie choroby", text: "Za ten czas Maja dostaje 80% pensji. 3890 ÷ 2 × 20% to 389 zł mniej.", zl: -389 });
      if (tel) w.zdarzenia.push({ t: "Telefon działa", text: "Naprawa ekranu w lekcji 1 kosztowała 450 zł, a polisa 360 zł na rok. Opłaca się tylko wtedy, gdy telefon psuje się prawie co roku." });
    }
    konto += w.zdarzenia.reduce((s, z) => s + (z.zl ?? 0), 0);
    w.konto = konto;
    lista.push(w);
  }
  return lista;
}

const DROGA: Record<string, Opcja> = {
  praca: { t: "Po szkole od razu pełny etat", pkt: 5, text: "Kuba zarabia od pierwszego miesiąca i pomaga w domu. Na kurs brakuje mu na razie czasu, więc zostaje pomocnikiem. Może wrócić do niego za rok, gdy odłoży pieniądze." },
  laczy: { t: "Kurs i praca na kilka godzin", pkt: 7, text: "Pół roku bez nowych butów. W czerwcu Kuba ma kurs, praktykę i dwie osoby, które mogą go polecić. Ta droga najlepiej pasuje do jego celu." },
  studia: { t: "Studia razem z kolegami", pkt: 2, text: "Po semestrze Kuba nie chodzi na zajęcia. Studia mogą być świetną drogą, ale wybrał je ze względu na kolegów, a nie na swój cel." },
};
const SZUKA: Record<string, Opcja> = {
  duzo: { t: "40 takich samych zgłoszeń", pkt: 3, text: "W grze: 40 wysłanych i jedna odpowiedź. Większość firm szukała kogoś innego, a CV tego nie zauważyło." },
  piec: { t: "Pięć dopasowanych zgłoszeń", pkt: 8, text: "W grze: pięć wysłanych i dwa zaproszenia na rozmowę. W każdym CV pierwsze zdanie odpowiadało na ogłoszenie." },
  jedno: { t: "Jedno wymarzone miejsce", pkt: 2, text: "Świetne zgłoszenie, ale miejsce dostał ktoś z firmy. Po trzech tygodniach czekania Kuba zaczyna od nowa." },
};
const STAWKA: Record<string, Opcja & { stawka: number }> = {
  obojetne: { t: "„Obojętnie”", pkt: 1, stawka: 35, text: "Kuba dostaje 35 zł, najniższą kwotę z ogłoszenia. Nikt nie był złośliwy: po prostu nie poprosił o więcej." },
  widelki: { t: "„37 zł. Mam praktyki i kończę kurs”", pkt: 7, stawka: 37, text: "Firma się zgadza. Kwota mieściła się w ogłoszeniu, a za nią stał powód." },
  duzo: { t: "„Co najmniej 60 zł”", pkt: 2, stawka: 36, text: "Zapada cisza. Kuba tłumaczy się i kończy na 36 zł. Wysoka kwota bez powodu osłabia rozmowę." },
};
const UMOWA: Record<string, Opcja> = {
  etat: { t: "Umowa o pracę", pkt: 8, text: "Majster mówi, co, gdzie i kiedy robić, więc to jest etat. Gdy Kuba we wrześniu choruje dwa tygodnie, dostaje 80% pensji, a pracę ma dalej." },
  zlecenie: { t: "Umowa zlecenie", pkt: 2, text: "Na konto wpływa trochę więcej. We wrześniu Kuba choruje dwa tygodnie i nie dostaje nic, bo nie opłacał dobrowolnej składki chorobowej. Praca wyglądała jak etat, więc może to zgłosić do inspekcji pracy." },
  b2b: { t: "Własna działalność", pkt: 2, text: "Pierwsza faktura robi wrażenie. We wrześniu Kuba choruje dwa tygodnie, zarabia połowę, a 2000 zł kosztów i tak płaci. Gdyby miał wielu klientów i sam ustalał godziny, mogłoby się to opłacać." },
};

export function praca(entries: Record<number, Values>, doRundy: number): Wynik[] {
  const lista: Wynik[] = [];
  for (let n = 1; n <= Math.min(4, doRundy); n++) {
    const e = entries[n], w: Wynik = { round: n, pkt: 0, max: 0, zdarzenia: [], inne: [], konto: 0 };
    if (n === 1) wybor(w, 7, wart(e, "wdroga"), DROGA, "Kuba dalej się zastanawia. Mija miesiąc.");
    if (n === 2) wybor(w, 8, wart(e, "wszuka"), SZUKA, "Kuba niczego nie wysłał. Ogłoszenia znikają.");
    if (n === 3) wybor(w, 7, wart(e, "wstawka"), STAWKA, "Kuba milczy. Firma proponuje 35 zł.");
    if (n === 4) {
      wybor(w, 8, wart(e, "wumowa"), UMOWA, "Kuba prosi o tydzień do namysłu. Firma czeka.");
      const s = STAWKA[wart(entries[3], "wstawka")]?.stawka ?? 35;
      if (wart(e, "wumowa") === "b2b") w.zdarzenia.push({ t: "Pieniądze w zwykłym miesiącu", text: "45 × 160 = 7200 zł na fakturze. Po kosztach i podatku zostaje około 4880 zł, a na etacie za 37 zł byłoby około 4650 zł na rękę. Tylko że nie każdy miesiąc jest zwykły." });
      else      w.zdarzenia.push({ t: "Rozmowa o pieniądzach nadal działa", text: `Stawka z lekcji 3 to ${zl(s)} za godzinę. Przy 160 godzinach daje ${liczba(s * 160)} zł brutto miesięcznie.${s < 37 ? ` Z 37 zł byłoby to o ${liczba((37 - s) * 160)} zł więcej.` : ""}` });
    }
    lista.push(w);
  }
  return lista;
}

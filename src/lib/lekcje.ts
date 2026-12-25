/**
 * Program: 12 lekcji po 45 minut. Treść jest danymi — ekrany, karty do druku
 * i raport czytają z tego samego miejsca.
 */
import type { Krok } from "./gry/typy.ts";
import { PRAWA } from "./dopasuj.ts";
import { ODPOWIEDZI_RADY, TESTY, TRENING } from "./walidacja.ts";

export type Field = {
  key: string;
  label: string;
  hint?: string;
  example?: string;
  type: "short" | "long" | "choice" | "number" | "scale" | "tags";
  options?: { value: string; label: string }[];
  good?: string; // trening: zalicza się dopiero właściwy wybór
  suggest?: string[]; // podpowiedzi do kliknięcia
  ends?: [string, string]; // opis krańców skali 1–5
  min?: number; // ile znaków, żeby odpowiedź się liczyła
  wynik?: number; tol?: number; // działanie: liczy się dopiero dobry wynik
  max?: number; // limit długości, domyślnie 120 albo 600
};
export type FieldBlock =
  | { kind: "single"; key: string; title: string; points: number; fields: Field[]; noPrint?: boolean; rodzaj?: "karty" | "licz" | "podzial" | "wybor"; suma?: number }
  | { kind: "repeat"; key: string; title: string; item: string; count: number; required: number; points: number; maxPoints: number; fields: Field[] };
export type Block =
  | FieldBlock
  | { kind: "makieta"; key: string; title: string; points: number }
  | { kind: "slajdy"; key: string; title: string; required: number; points: number };

export type Step = { min: number; title: string; say?: string; todo: string };
export type Lesson = {
  n: number;
  gra?: "pieniadze" | "praca"; // brak oznacza grę o firmie
  part: "Odkrywanie" | "Rynek" | "Finał" | "Moje pieniądze" | "Moja praca";
  title: string;
  mission: string;
  why: string;
  steps: Step[];
  stuck: string; // co powiedzieć zespołowi, który utknął
  summary: string; // pytanie na koniec lekcji
  podstawa: string[]; // punkty, nad którymi klasa pracuje wprost
  czesciowo: string[]; // punkty tylko dotknięte: nie wolno pisać, że są zrealizowane
  prepare: string;
  blocks?: Block[];
  kroki?: Krok[];
};

export const S = (min: number, title: string, todo: string, say?: string): Step => ({ min, title, todo, say });

/** Dwa pytania na papierze dla każdej osoby. Treść i klucz: src/lib/bilety.ts. */
export const BILET = (min: number) => S(min, "Bilet wyjścia", "Rozdaj kartki z dwoma pytaniami. Każda osoba odpowiada sama. Zbierz i podziel na trzy stosy: rozumie, prawie, wyjaśnić. Gdy brakuje czasu, zadaj jedno pytanie na głos.");

export const LEKCJE: Lesson[] = [
  {
    n: 1, part: "Odkrywanie", title: "Znajdźcie problem",
    mission: "Zapolujcie na problemy w szkole, w domu i w mieście. Znajdźcie co najmniej trzy i wybierzcie ten, który boli najbardziej.",
    why: "Wiele nowych firm upada, bo kończą im się pieniądze. Częsty powód: za mało ludzi potrzebowało tego, co firma sprzedaje.",
    prepare: "Rzutnik, jeden komputer na zespół, wydrukowana karta 1 dla każdego zespołu.",
    steps: [
      S(12, "Start i zespoły", "Wyświetl tablicę z kodem. Uczniowie dzielą się na zespoły po 3–5 osób i dołączają. Zamiast nazwisk wpisują nazwę zespołu. Potem dzielą role: kto prowadzi rozmowę, kto wpisuje, kto liczy, kto pilnuje czasu. Role zmieniają się co lekcję.", "Przez 12 lekcji zbudujecie własną firmę. Najpierw jednak nie wolno Wam mówić o pomysłach. Dziś szukamy tylko problemów."),
      S(5, "Przykład na tablicy", "Zapisz dwa zdania: „Zrobimy aplikację dla uczniów” i „Pierwszaki przez dwa tygodnie nie wiedzą, gdzie są sale”. Zapytaj klasę, które z nich jest problemem.", "Problem ma kogoś, komu przeszkadza, i sytuację, w której się pojawia. Jeśli tego nie ma, to jest pomysł, a nie problem."),
      S(11, "Polowanie", "Najpierw każda osoba przez 2 minuty pisze jeden problem na kartce. Potem zespół klika miejsca na obrazku i dorzuca karteczki.", "Pomyślcie o wczorajszym dniu. Co Was zdenerwowało? Na co ktoś przy Was narzekał?"),
      S(6, "Mapa bólu", "Zespoły ustawiają karteczki na mapie: jak często i jak bardzo boli. Zachęcaj do sporu, jeśli ktoś widzi to inaczej."),
      S(6, "Wybór i podsumowanie", "Każdy zespół czyta wybrany problem. Klasa podnosi rękę, jeśli też go zna.", "Policzcie ręce. To Wasz pierwszy dowód."),
      BILET(5),
    ],
    stuck: "Wybierzcie na obrazku miejsce, w którym ktoś z Was był wczoraj. Kto tam stracił czas, pieniądze albo nerwy?",
    summary: "Czym różni się problem od pomysłu na produkt?",
    podstawa: [], czesciowo: ["R I.3", "P II.3", "P I.8"],
    blocks: [
      {
        kind: "repeat", key: "problemy", title: "Karteczki z problemami", item: "Problem", count: 6, required: 3, points: 2, maxPoints: 6,
        fields: [
          { key: "miejsce", label: "Gdzie?", type: "short", min: 2, max: 40 },
          { key: "co", label: "Co tam komuś przeszkadza?", type: "short", min: 15, max: 140, example: "Pierwszaki nie wiedzą, gdzie są sale, i spóźniają się." },
          { key: "kto", label: "Komu dokładnie?", type: "short", min: 4, max: 60, suggest: ["pierwszaki", "maturzyści", "osoby dojeżdżające", "nauczyciele", "rodzice", "rodzeństwo", "seniorzy"] },
          { key: "czesto", label: "Jak często?", type: "scale", ends: ["rzadko", "codziennie"] },
          { key: "boli", label: "Jak bardzo boli?", type: "scale", ends: ["trochę irytuje", "bardzo boli"] },
        ],
      },
      {
        kind: "single", key: "wybor", title: "Wasz wybór", points: 4,
        fields: [
          { key: "numer", label: "Który problem bierzecie?", type: "choice", options: ["1", "2", "3", "4", "5", "6"].map((v) => ({ value: v, label: `Problem ${v}` })) },
          { key: "dlaczego", label: "Dlaczego właśnie ten?", hint: "Jedno zdanie. Dobry powód: znacie ludzi, którzy go mają.", type: "short", min: 20, max: 160 },
        ],
      },
    ],
  },
  {
    n: 2, part: "Odkrywanie", title: "Zapytajcie ludzi",
    mission: "Przećwiczcie dobre pytania, a potem porozmawiajcie naprawdę z co najmniej trzema osobami.",
    why: "Każda rozmowa zwiększa dokładność Waszych prognoz, gdy wejdziecie na rynek w rundzie 5.",
    prepare: "Dwie karty 2 na zespół, po jednej dla każdej pary. Rozmowy odbywają się w klasie, więc nikt nie musi wychodzić.",
    steps: [
      S(4, "Jak pytać", "Zapisz na tablicy złe pytanie „Czy kupiłbyś naszą aplikację?” i dobre „Kiedy ostatnio Ci się to zdarzyło? Jak sobie wtedy radzisz?”.", "Ludzie są mili i powiedzą, że pomysł jest świetny. Dlatego pytamy o to, co już zrobili, a nie o to, co by zrobili."),
      S(8, "Trening i własne pytanie", "Zespoły rozmawiają w grze z wymyśloną Olą i wybierają lepsze pytanie z pary. Potem sprawdzają własne pytanie."),
      S(18, "Prawdziwe rozmowy", "Podziel każdy zespół na parę A i parę B, każda z własną kartą. Runda 1: para A idzie do pary B następnego zespołu. Przez 4 minuty pytają goście, przez kolejne 4 gospodarze. Runda 2: para A idzie o dwa zespoły dalej. Tak każdy zespół ma 4 rozmowy i nikt nie czeka.", "Nie zdradzajcie swojego pomysłu. Nie pytajcie o zdrowie ani o pieniądze w rodzinie."),
      S(10, "Wpis i wnioski", "Zespoły wpisują rozmowy z kart do gry. Każdy zespół mówi, co go zaskoczyło.", "Jeśli rozmowy pokazały, że problemu nie ma, to świetnie. Dowiedzieliście się tego za darmo."),
      BILET(5),
    ],
    stuck: "Zapytajcie: „Kiedy ostatnio Ci się to zdarzyło?”. Jeśli rozmówca nie pamięta, to też jest odpowiedź. Zaznaczcie ją.",
    summary: "Jaka odpowiedź najbardziej Was zaskoczyła?",
    podstawa: [], czesciowo: ["R V.6", "R V.7", "P I.4"],
    blocks: [
      {
        kind: "single", key: "trening", title: "Trening z Olą", points: 2, noPrint: true,
        fields: TRENING.map((t, i) => ({ key: `t${i + 1}`, label: `Pytanie ${i + 1}`, type: "choice" as const, good: t.good, options: [{ value: "a", label: t.a.q }, { value: "b", label: t.b.q }] })),
      },
      {
        kind: "repeat", key: "rozmowy", title: "Prawdziwe rozmowy", item: "Rozmowa", count: 5, required: 3, points: 2, maxPoints: 8,
        fields: [
          { key: "kto", label: "Z kim rozmawiacie?", hint: "Bez imienia i nazwiska.", type: "short", min: 4, max: 60, suggest: ["ktoś z naszej klasy", "ktoś z młodszej klasy", "ktoś ze starszej klasy", "nauczyciel", "ktoś z rodziny", "ktoś z praktyk"] },
          { key: "znaki", label: "Co usłyszeliście?", hint: "Zaznaczcie wszystko, co pasuje.", type: "tags", options: [{ value: "czas", label: "Traci czas" }, { value: "pieniadze", label: "Traci pieniądze" }, { value: "nerwy", label: "Denerwuje się" }, { value: "placi", label: "Już za to płaci" }, { value: "sam", label: "Radzi sobie po swojemu" }, { value: "obojetne", label: "To dla niej nieważne" }] },
          { key: "fakt", label: "Najważniejsze zdanie z tej rozmowy", type: "short", min: 15, max: 160, example: "W zeszłym tygodniu szukała sali 15 minut." },
          { key: "wynik", label: "Czy ta osoba naprawdę ma ten problem?", type: "choice", options: [{ value: "tak", label: "Tak" }, { value: "troche", label: "Trochę" }, { value: "nie", label: "Nie" }] },
        ],
      },
    ],
  },
  {
    n: 3, part: "Odkrywanie", title: "Zbudujcie prototyp",
    mission: "Ułóżcie z klocków albo z papieru najprostszą wersję, którą można komuś pokazać.",
    why: "Prototyp nie ma być ładny. Ma sprawdzić jedną rzecz, której jeszcze nie wiecie.",
    prepare: "Komputer dla każdego zespołu. Dla chętnych kartki, flamastry i taśma. Karta 3.",
    steps: [
      S(7, "Jedno zdanie", "Zespoły układają zdanie: pomagamy komu, w czym, dzięki czemu. Poproś dwa zespoły o przeczytanie.", "Jeśli Wasza babcia nie zrozumie tego zdania, skróćcie je."),
      S(5, "Co może nas zatopić", "Zespoły wybierają najbardziej ryzykowne założenie, czyli to, bez którego cały pomysł się sypie.", "Nie pytam, co jest łatwe do sprawdzenia. Pytam, co Was przewróci, jeśli się mylicie."),
      S(16, "Budowanie", "Zespoły składają w grze ekran aplikacji, ulotkę, menu albo opakowanie. Mogą też zrobić prototyp z papieru. Podziel pracę: dwie osoby budują, jedna pisze teksty, jedna wymyśla zadanie dla testujących.", "Jeśli jest Wam trochę wstyd to pokazać, to znaczy, że robicie to w dobrym momencie."),
      S(5, "Czyje to jest?", "Zespoły sprawdzają, co w ich prototypie da się ochronić. Gra tłumaczy każdą odpowiedź. Aktualne opłaty za zgłoszenia podaje uprp.gov.pl.", "Konkurencja może wziąć Wasz pomysł. Czy może wziąć też Waszą nazwę?"),
      S(7, "Spacer po klasie", "Prototypy zostają na ekranach i ławkach. Klasa ogląda je w ciszy i zostawia na karteczkach jedno pytanie: co tu trzeba zrobić najpierw?"),
      BILET(5),
    ],
    stuck: "Niech pokażą tylko jedną sytuację: klient ma problem, bierze do ręki Wasz produkt i co się dzieje dalej?",
    summary: "Co Wasz prototyp ma sprawdzić?",
    podstawa: ["P VI.4", "P VI.5", "R V.8", "R I.16"], czesciowo: ["P VI.3"],
    blocks: [
      {
        kind: "single", key: "rozwiazanie", title: "Pomysł w jednym zdaniu", points: 4,
        fields: [
          { key: "nazwa", label: "Nazwa robocza", type: "short", min: 2, max: 28 },
          { key: "komu", label: "Pomagamy (komu?)", type: "short", min: 3, max: 50, example: "pierwszakom" },
          { key: "czym", label: "w czym?", type: "short", min: 5, max: 70, example: "trafić do sali na czas" },
          { key: "jak", label: "dzięki (czemu?)", type: "short", min: 4, max: 70, example: "naklejkom z trasą na podłodze" },
        ],
      },
      {
        kind: "single", key: "ryzyko", title: "Co może Was zatopić", points: 3,
        fields: [
          { key: "zalozenie", label: "Pomysł zadziała tylko wtedy, gdy ludzie…", type: "choice", options: [{ value: "potrzeba", label: "naprawdę mają ten problem" }, { value: "zrozumieja", label: "zrozumieją go bez tłumaczenia" }, { value: "nawyk", label: "zmienią swoje przyzwyczajenie" }, { value: "zaufanie", label: "nam zaufają" }, { value: "cena", label: "zechcą za to zapłacić" }] },
          { key: "znak", label: "Po czym poznacie, że się mylicie?", type: "short", min: 15, max: 140, example: "Nikt nie spojrzy na podłogę." },
        ],
      },
      { kind: "makieta", key: "makieta", title: "Prototyp", points: 3 },
      {
        kind: "single", key: "prawa", title: "Czyje to jest?", points: 0, noPrint: true,
        fields: PRAWA.karty.map((k, i) => ({ key: `p${i + 1}`, label: k.q, type: "choice" as const, good: k.good, options: (k.opcje ?? PRAWA.opcje).map((o) => ({ value: o.id, label: o.label })) })),
      },
    ],
  },
  {
    n: 4, part: "Odkrywanie", title: "Sprawdźcie i zdecydujcie",
    mission: "Macie 10 żetonów na testy. Zbierzcie dowody, połóżcie je na wadze i zdecydujcie: dalej, zmiana czy porzucenie.",
    why: "To ostatnia runda zbierania dowodów. Na następnej lekcji Wasza firma wchodzi na rynek.",
    prepare: "Prototypy z poprzedniej lekcji. Karta 4 dla każdego zespołu.",
    steps: [
      S(5, "Granica i żetony", "Zespoły najpierw ustalają, jaki wynik ich przekona, a dopiero potem wybierają testy za żetony.", "Granicę ustalamy przed testem. Po teście każdy wynik da się wytłumaczyć na swoją korzyść."),
      S(17, "Testy", "Połowa zespołu testuje na innych, druga połowa daje się testować. Po 8 minutach zamiana. Nie wolno tłumaczyć, jak działa prototyp.", "Jeśli musicie coś wyjaśniać, to właśnie znaleźliście rzecz do poprawy."),
      S(8, "Waga i trudne pytania", "Zespoły patrzą na wagę i odpowiadają na trzy trudne pytania. „Jeszcze nie wiemy” to dobra odpowiedź."),
      S(10, "Runda decyzji", "Każdy zespół w 30 sekund mówi, co zdecydował, jaki dowód go przekonał i co zmienia w swoim planie.", "Porzucenie pomysłu po testach to dobra decyzja, nie porażka. Dostajecie za nią tyle samo punktów."),
      BILET(5),
    ],
    stuck: "Niech dadzą prototyp jednej osobie i nic nie mówią przez minutę. Potem niech zapiszą, co ta osoba zrobiła najpierw.",
    summary: "Jaki dowód przekonał Was do tej decyzji?",
    podstawa: [], czesciowo: ["R V.6", "P II.5", "P II.6", "R V.3", "P I.7"],
    blocks: [
      {
        kind: "single", key: "plan", title: "Granica ustalona przed testami", points: 0,
        fields: [{ key: "prog", label: "Idziemy dalej, jeśli za pomysłem będzie:", type: "choice", options: [{ value: "50", label: "co najmniej połowa testów" }, { value: "66", label: "dwa testy na trzy" }, { value: "100", label: "każdy test" }] }],
      },
      {
        kind: "repeat", key: "testy", title: "Testy", item: "Test", count: 5, required: 3, points: 2, maxPoints: 6,
        fields: [
          { key: "test", label: "Rodzaj testu", type: "choice", options: TESTY.map((t) => ({ value: t.id, label: t.name })) },
          { key: "reakcja", label: "Co się wydarzyło?", type: "short", min: 12, max: 160, example: "Od razu padło pytanie, co będzie, gdy naklejka się odklei." },
          { key: "strona", label: "Na którą szalę to kładziecie?", type: "choice", options: [{ value: "za", label: "Za pomysłem" }, { value: "przeciw", label: "Przeciw" }] },
        ],
      },
      {
        kind: "single", key: "rada", title: "Trudne pytania", points: 1,
        fields: ["Klient", "Konkurencja", "Księgowość"].map((label, i) => ({ key: `p${i + 1}`, label, type: "choice" as const, options: ODPOWIEDZI_RADY })),
      },
      {
        kind: "single", key: "decyzja", title: "Decyzja", points: 3,
        fields: [
          { key: "co", label: "Co robicie?", type: "choice", options: [{ value: "dalej", label: "Idziemy dalej" }, { value: "zmiana", label: "Zmieniamy" }, { value: "porzucamy", label: "Porzucamy i bierzemy inny problem" }] },
          { key: "dowod", label: "Jaki dowód Was przekonał?", type: "short", min: 20, max: 160 },
          { key: "plan", label: "Co zmieniacie w swoim planie po testach?", hint: "Także wtedy, gdy idziecie dalej. Po testach zawsze jest coś do poprawy.", type: "short", min: 10, max: 140, example: "Najpierw poprawiamy strzałki, a druk przesuwamy o tydzień." },
          { key: "nowy", label: "Co będziecie sprzedawać?", hint: "Jedno zdanie. Z tym wchodzicie na rynek.", type: "short", min: 10, max: 140 },
        ],
      },
    ],
  },
  {
    n: 5, part: "Rynek", title: "Ustalcie cenę",
    mission: "Wybierzcie typ firmy, sprawdźcie trzy ceny i ustalcie cel, który da się sprawdzić.",
    why: "Niska cena przyciąga klientów, ale na każdym zarabiacie mniej. Wysoka działa odwrotnie.",
    prepare: "Rzutnik, jeden komputer na zespół, karta 5 i kalkulatory. Od tej lekcji jedna runda to jeden miesiąc działania firmy.",
    steps: [
      S(5, "Zasady rynku", "Pokaż na tablicy wzór: klienci × cena − koszty. Powiedz, że to uproszczona gra: pokazuje zależności, ale nie przewiduje, czy pomysł sprzedałby się naprawdę.", "Od dziś jeden miesiąc trwa jedną lekcję. Każda firma ma na start 20 000 zł."),
      S(7, "Popyt i podaż", "Zapytaj, ile osób kupiłoby w sklepiku drożdżówkę za 3, 6 i 12 zł. Narysuj linię. Potem zapytaj, ile drożdżówek sklepik chciałby sprzedać za 3, 6 i 12 zł, i dorysuj drugą. Klasa podaje po jednym przykładzie, co poza ceną zmienia popyt, a co podaż.", "Pierwsza linia to popyt, druga to podaż. Tam, gdzie się przecinają, zgadzają się i klienci, i sklepik."),
      S(9, "Misja: test cen", "Zespoły sprawdzają w grze co najmniej trzy ceny, w tym jedną, która wydaje się za wysoka."),
      S(5, "Misja: cel", "Zespoły składają cel i sprawdzają go pięcioma pytaniami. Poproś jeden zespół o przeczytanie.", "Po czym poznacie za sześć miesięcy, że się udało?"),
      S(6, "Plan i decyzje", "Zespoły ustalają cenę i liczbę osób. Przed końcem rundy wypełniają na karcie 5 kolumnę „Nasz plan”: klienci, przychód, koszty i zysk."),
      S(8, "Wyniki", "Zakończ rundę i pokaż tablicę. Zespoły dopisują na karcie wynik obok planu. Zapytaj zespół z najwyższą i z najniższą ceną, co im wyszło.", "Kto miał najwięcej klientów? A kto zarobił najwięcej? Czy to ten sam zespół?"),
      BILET(5),
    ],
    stuck: "Niech zmieniają tylko cenę i patrzą, jak rusza się prognoza. Reszta może na razie zostać.",
    summary: "Dlaczego firma z największą liczbą klientów nie zawsze zarabia najwięcej?",
    podstawa: ["P II.2", "P III.4", "P VI.8"], czesciowo: ["R V.9"],
  },
  {
    n: 6, part: "Rynek", title: "Powiedzcie o sobie",
    mission: "Wybierzcie miejsce, w którym znajdą Was klienci, napiszcie hasło i ułóżcie plan kampanii.",
    why: "Pierwszy tysiąc złotych na reklamę daje dużo, kolejne coraz mniej.",
    prepare: "Karta 6 z miejscem na hasło i plan kampanii.",
    steps: [
      S(4, "Co się wydarzyło", "Pokaż tablicę i wydarzenie miesiąca. Zapytaj, komu ono pomoże, a komu zaszkodzi."),
      S(10, "Misja: kanał i hasło", "Każda osoba pisze jedno hasło na kartce, zespół wybiera najlepsze. Przeszkadzaj słowom „najlepszy” i „innowacyjny”.", "Użyjcie słów, które usłyszeliście w rozmowach w rundzie 2."),
      S(9, "Misja: plan kampanii", "Zespoły wybierają oferty i układają terminy. Są dwa dobre plany: studio i zwykły druk (1300 zł) albo osoba, która zaczyna, i ekspres (1200 zł). Na koniec dopasowują etapy projektu.", "Czas też kosztuje. Za co warto dopłacić, żeby zdążyć?"),
      S(6, "Decyzje", "Zespoły ustalają budżet reklamy. Zachęć, żeby sprawdziły w prognozie 1000, 3000 i 6000 zł."),
      S(11, "Wyniki", "Zakończ rundę. Dwa zespoły czytają swoje hasła, klasa zgaduje, dla kogo są. Zapytaj też: nasza firma to także projekt. Co było startem, a co planem?", "Ile kosztował Was jeden dodatkowy klient?"),
      BILET(5),
    ],
    stuck: "Niech porównają w prognozie dwie kwoty reklamy i podzielą różnicę w kosztach przez różnicę w klientach.",
    summary: "Kiedy kolejna złotówka na reklamę przestaje się opłacać?",
    podstawa: ["P II.4"], czesciowo: ["P II.1", "R V.19", "P VI.1"],
  },
  {
    n: 7, part: "Rynek", title: "Kto to wszystko zrobi?",
    mission: "Sprawdźcie, czy macie dość ludzi, zdecydujcie, skąd wziąć pieniądze na sprzęt, i rozwiążcie pierwszy dylemat.",
    why: "Za mało ludzi to odesłani klienci i gorsza opinia. Za dużo to pensje bez pracy.",
    prepare: "Rzutnik i kalkulatory. To najbardziej napięta lekcja: gdy zabraknie czasu, zadaj obliczenia z karty 7 do domu.",
    steps: [
      S(4, "Ile kosztuje pracownik", "Zapisz trzy kwoty dla płacy minimalnej w 2027 roku: firma wydaje około 5964 zł, na umowie jest 4950 zł brutto, na konto trafia około 3704 zł. Reszta to składki i podatek."),
      S(6, "Misja: kolejka i szkolenie", "Zespoły patrzą na kolejkę z poprzedniego miesiąca i wybierają jedno szkolenie albo żadne."),
      S(9, "Misja: pieniądze", "Zespoły dopasowują pięć źródeł pieniędzy, a potem liczą, ile kosztują własne pieniądze, raty i inwestor. Każdy wybór może być dobry.", "Kiedy inwestor jest tańszy od rat, a kiedy dużo droższy?"),
      S(7, "Dylemat", "Przeczytaj dylemat z ekranu. Najpierw każda osoba pokazuje palcami 1 albo 2, potem zespół rozmawia.", "Klient ma prawo do reklamacji. Pytanie brzmi, czy firma powie mu o tym sama."),
      S(6, "Decyzje", "Zespoły porównują prognozę klientów z tym, ilu potrafią obsłużyć."),
      S(8, "Wyniki", "Zakończ rundę. Sprawdź z klasą, kto odesłał klientów, a kto płacił za puste godziny.", "Co jest gorsze: jedna osoba za dużo czy jedna za mało?"),
      BILET(5),
    ],
    stuck: "Niech w wynikach poprzedniego miesiąca porównają „chciało kupić” i „mogliście obsłużyć”. Jeśli pierwsza liczba jest większa, brakuje ludzi albo cena jest za niska.",
    summary: "Skąd wiadomo, że pora kogoś zatrudnić?",
    podstawa: ["P VI.7"], czesciowo: ["P VI.1", "P III.8", "P VI.9", "P IV.6", "R V.15", "R V.21", "R IV.15"],
  },
  {
    n: 8, part: "Rynek", title: "Policzcie próg rentowności",
    mission: "Policzcie, od którego klienta Wasza firma zaczyna zarabiać. Gra sprawdzi każdy krok.",
    why: "Bez tej liczby nie wiadomo, czy firma zarabia, czy tylko dużo sprzedaje.",
    prepare: "Karta 8 z tabelą do obliczeń, kalkulatory. Gdy klasa liczy wolniej, rozłóż tę lekcję na dwie.",
    steps: [
      S(9, "Wzór", "Zapisz: próg = koszty stałe ÷ (cena − koszt jednej sprzedaży). Policz z klasą przykład: 10 000 ÷ (50 − 10) = 250.", "Przy 250 klientach wychodzicie na zero. Dopiero 251. przynosi zysk. Za reklamę zapłacicie nawet bez klientów, więc w tym miesiącu liczymy ją razem ze stałymi."),
      S(17, "Misja: próg", "Każda osoba liczy na kartce, dopiero potem zespół wpisuje wspólny wynik. Gra od razu mówi, który krok trzeba poprawić."),
      S(7, "Plan i decyzje", "Zespoły planują kolejny miesiąc. Liczą próg jeszcze raz, już dla planowanej ceny i kosztów, i wpisują go na karcie 8 w kolumnie „Plan” razem z rentownością: zysk ÷ przychód. Prognoza powinna być wyższa niż próg."),
      S(7, "Wyniki", "Zakończ rundę. Zapytaj, kto sprzedał więcej, niż wynosił jego próg, i o ile."),
      BILET(5),
    ],
    stuck: "Niech zaczną od jednej sprzedaży: ile zostaje z ceny po odjęciu kosztu? Potem ile takich kwot trzeba na opłacenie reszty.",
    summary: "Co u Was najmocniej obniżyłoby próg i co byście przez to stracili?",
    podstawa: ["P VI.8", "R V.20"], czesciowo: [],
  },
  {
    n: 9, part: "Rynek", title: "Co może pójść źle?",
    mission: "Oceńcie trzy ryzyka: pomnóżcie szansę przez stratę i zdecydujcie, za co warto zapłacić z góry.",
    why: "Nie każde ryzyko da się usunąć. Można za to wcześniej wiedzieć, co się wtedy zrobi.",
    prepare: "Karta 9 z tabelą mocnych i słabych stron, szans i zagrożeń.",
    steps: [
      S(8, "Mapa firmy", "Każda osoba wypełnia na karcie 9 jedno pole: mocną stronę, słabą stronę, szansę albo zagrożenie. Potem zespół zapisuje jeden wniosek.", "Na co macie wpływ, a na co możecie się tylko przygotować?"),
      S(10, "Misja: ryzyko", "Policz na tablicy jeden przykład: szansa 50% × strata 3000 zł = 1500 zł. Zespoły liczą pozostałe i kupują zabezpieczenia albo nie.", "Czy warto zapłacić 700 zł, żeby nie bać się straty wartej średnio 1500 zł?"),
      S(6, "Dylemat", "Przeczytaj dylemat. Zapytaj, kto traci na fałszywych opiniach: konkurencja, klienci czy sama firma."),
      S(6, "Decyzje", "Zespoły podejmują decyzje na ten miesiąc."),
      S(10, "Wyniki", "Zakończ rundę i sprawdź z klasą, co się wydarzyło.", "Czy zespół, który nie kupił zabezpieczenia i miał szczęście, podjął dobrą decyzję?"),
      BILET(5),
    ],
    stuck: "Zapytaj: co musiałoby się wydarzyć, żeby za miesiąc zabrakło Wam pieniędzy?",
    summary: "Które ryzyko jest najbardziej prawdopodobne, a które najgroźniejsze?",
    podstawa: ["P VI.6", "R V.23"], czesciowo: ["R V.10", "P VI.9"],
  },
  {
    n: 10, part: "Rynek", title: "Ostatni miesiąc",
    mission: "Porównajcie dwa miesiące, sprawdźcie, gdzie kończy się uczciwość, i podejmijcie ostatnią decyzję.",
    why: "Po tej rundzie rynek się zamyka i znacie końcowy wynik firmy.",
    prepare: "Rzutnik. Dobra lekcja, żeby zaprosić przedsiębiorcę do komentowania wyników.",
    steps: [
      S(8, "Misja: przegląd", "Zespoły wybierają dwa miesiące i porównują, co wtedy zrobiły. Pilnuj, żeby podały przyczynę.", "Co zmieniliście Wy, a co zmienił rynek?"),
      S(7, "Misja: granica", "Zespoły oceniają sześć sytuacji. Potem zapytaj, która była najtrudniejsza.", "Kto traci, gdy jedna osoba weźmie pieniądze za wybór dostawcy?"),
      S(7, "Dylemat", "Przeczytaj dylemat o dostawcy. Zespoły głosują u siebie, zanim zaczną liczyć. Zapytaj, co firma może zrobić dla ludzi i środowiska, choć nie musi.", "Firma, która dobrowolnie dba o ludzi i środowisko, działa odpowiedzialnie. To społeczna odpowiedzialność, w skrócie CSR."),
      S(5, "Decyzje", "Zespoły podejmują ostatnią decyzję i sprawdzają, czy osiągną cel z rundy 5."),
      S(6, "Wyniki", "Zakończ rundę i pokaż końcowy ranking rynku."),
      S(7, "Rozmowa", "Cztery zespoły mówią o jednej decyzji, którą dziś podjęłyby inaczej. Reszta pokazuje kciukiem, czy ma podobnie."),
      BILET(5),
    ],
    stuck: "Niech spojrzą na wykres i znajdą najlepszy miesiąc. Co wtedy zrobili inaczej?",
    summary: "Którą decyzję zmienilibyście, gdyby można było zacząć od nowa?",
    podstawa: ["P VI.9"], czesciowo: ["P VI.1", "P VI.8", "R V.22"],
  },
  {
    n: 11, part: "Finał", title: "Przygotujcie prezentację",
    mission: "Wybierzcie karty z tego, co naprawdę zrobiliście, ułóżcie je w historię i dopiszcie po jednym zdaniu.",
    why: "Najlepsze prezentacje nie obiecują. Pokazują, co zespół sprawdził.",
    prepare: "Karta 11 z planem trzech minut.",
    steps: [
      S(5, "Dobra prezentacja", "Pokaż kolejność: problem, dowody, rozwiązanie, wynik na rynku, co dalej.", "Zacznijcie od człowieka i jego kłopotu, nie od nazwy firmy."),
      S(19, "Układanie", "Zespoły wybierają karty ze swoich wcześniejszych rund, ustawiają kolejność i dopisują do każdej jedno zdanie. Każda osoba bierze co najmniej jeden slajd.", "Cztery dobre slajdy są lepsze niż siedem przeciętnych."),
      S(12, "Próba", "Dwa zespoły łączą się w parę i pokazują sobie prezentacje. Uwagi według wzoru: „Zrozumieliśmy, że…”, „Nie wiemy jeszcze…”, „Uwierzylibyśmy bardziej, gdyby…”."),
      S(5, "Poprawki", "Zespoły zmieniają jedną rzecz po uwagach."),
      BILET(4),
    ],
    stuck: "Niech jedna osoba opowie całą historię na głos w minutę, a druga wybiera w tym czasie karty.",
    summary: "Które jedno zdanie słuchacze mają zapamiętać?",
    podstawa: ["P VI.10"], czesciowo: ["P II.6", "R V.24", "P I.4"],
    blocks: [
      { kind: "single", key: "pitch", title: "Nazwa", points: 2, fields: [{ key: "nazwa", label: "Nazwa firmy", type: "short", min: 2, max: 28 }] },
      { kind: "slajdy", key: "slajdy", title: "Slajdy", required: 4, points: 8 },
    ],
  },
  {
    n: 12, part: "Finał", title: "Demo Day",
    mission: "Pokażcie firmę klasie i zagłosujcie na zespoły, które najlepiej udowodniły, że ktoś ich potrzebuje.",
    why: "Głosujecie na dowody, a nie na najładniejsze slajdy.",
    prepare: "Rzutnik, stoper. Certyfikaty wydrukowane z panelu.",
    steps: [
      S(3, "Zasady", "Trzy minuty na zespół i jedno pytanie. Prezentacje uruchamiasz z tablicy. Zespół 1 ocenia dowody zespołu 2, zespół 2 zespołu 3 i tak dalej. Pytanie zadaje zespół, który ocenia.", "Zadając pytanie, zacznijcie od: „Skąd wiecie, że…”."),
      S(32, "Prezentacje", "Zespoły występują po kolei. Przy więcej niż ośmiu zespołach zrób dwie grupy w dwóch częściach sali albo rozłóż prezentacje na dwie lekcje."),
      S(4, "Głosowanie", "Każdy zespół głosuje na inne zespoły. Gra pokazuje, ile głosów ma do oddania."),
      S(6, "Zakończenie i samoocena", "Zakończ rundę, pokaż końcowe wyniki i rozdaj certyfikaty. Każda osoba wypełnia kartkę samooceny.", "Firma, która odkryła, że jej pierwszy pomysł nie działa, nauczyła się najwięcej."),
    ],
    stuck: "Jeśli ktoś boi się wystąpić, może obsługiwać slajdy albo odpowiadać na pytanie z klasy.",
    summary: "Co zrobicie inaczej przy następnym projekcie?",
    podstawa: ["P VI.10"], czesciowo: ["R V.25", "R V.24", "R I.14"],
  },
];

export const lekcja = (n: number) => LEKCJE.find((l) => l.n === n) ?? null;
export const isMarket = (n: number) => n >= 5 && n <= 10;
export const LAST_ROUND = 12;

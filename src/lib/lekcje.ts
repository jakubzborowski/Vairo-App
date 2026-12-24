/**
 * Program: 12 lekcji po 45 minut. Treść jest danymi — ekrany, karty do druku
 * i raport czytają z tego samego miejsca.
 */
export type Field = {
  key: string;
  label: string;
  hint?: string;
  example?: string;
  type: "short" | "long" | "choice" | "number";
  options?: { value: string; label: string }[];
  min?: number; // ile znaków, żeby odpowiedź się liczyła
  max?: number; // limit długości, domyślnie 120 albo 600
};
export type Block =
  | { kind: "single"; key: string; title?: string; points: number; fields: Field[] }
  | { kind: "repeat"; key: string; title: string; item: string; count: number; required: number; points: number; fields: Field[] };

export type Step = { min: number; title: string; say?: string; todo: string };
export type Lesson = {
  n: number;
  part: "Odkrywanie" | "Rynek" | "Finał";
  title: string;
  mission: string;
  why: string;
  steps: Step[];
  stuck: string; // co powiedzieć zespołowi, który utknął
  summary: string; // pytanie na koniec lekcji
  podstawa: string[];
  prepare: string;
  blocks?: Block[];
};

const S = (min: number, title: string, todo: string, say?: string): Step => ({ min, title, todo, say });

export const LEKCJE: Lesson[] = [
  {
    n: 1, part: "Odkrywanie", title: "Znajdźcie problem",
    mission: "Spiszcie trzy problemy, które naprawdę widzicie wokół siebie, i wybierzcie jeden.",
    why: "Firmy rzadko upadają przez zły produkt. Częściej nikt nie miał problemu, który ten produkt rozwiązuje.",
    prepare: "Rzutnik, jeden komputer na zespół, wydrukowana karta 1 dla każdego zespołu.",
    steps: [
      S(8, "Start i zespoły", "Wyświetl tablicę z kodem. Uczniowie dzielą się na zespoły po 3–5 osób i dołączają. Zamiast nazwisk wpisują nazwę zespołu.", "Przez 12 lekcji zbudujecie własną firmę. Najpierw jednak nie wolno Wam mówić o pomysłach. Dziś szukamy tylko problemów."),
      S(7, "Przykład na tablicy", "Zapisz dwa zdania: „Zrobimy aplikację dla uczniów” i „Pierwszaki przez dwa tygodnie nie wiedzą, gdzie są sale”. Zapytaj klasę, które z nich jest problemem.", "Problem ma kogoś, komu przeszkadza, i sytuację, w której się pojawia. Jeśli tego nie ma, to jest pomysł, a nie problem."),
      S(20, "Praca zespołów", "Każdy najpierw sam zapisuje dwa problemy, potem zespół wybiera trzy najlepsze i wpisuje je w grze.", "Pomyślcie o wczorajszym dniu. Co Was zdenerwowało? Na co ktoś przy Was narzekał?"),
      S(10, "Wybór i podsumowanie", "Każdy zespół czyta jeden wybrany problem. Klasa podnosi rękę, jeśli też go zna.", "Policzcie ręce. To Wasz pierwszy dowód."),
    ],
    stuck: "Poproście, żeby opisali ostatni raz, kiedy ktoś z nich stracił czas, pieniądze albo nerwy. Kto, gdzie i co wtedy zrobił?",
    summary: "Czym różni się problem od pomysłu na produkt?",
    podstawa: ["P VI.3", "P II.3", "R I.3", "R V.2"],
    blocks: [
      {
        kind: "repeat", key: "problemy", title: "Problemy, które widzicie", item: "Problem", count: 3, required: 3, points: 2,
        fields: [
          { key: "co", label: "Co komuś przeszkadza?", type: "long", min: 20, example: "Pierwszaki gubią się w szkole i spóźniają się na lekcje przez pierwsze dwa tygodnie." },
          { key: "kto", label: "Komu dokładnie?", type: "short", min: 5, example: "uczniowie klas pierwszych" },
          { key: "ile", label: "Jak często się to zdarza?", type: "choice", options: [{ value: "codziennie", label: "Codziennie" }, { value: "tydzien", label: "Co tydzień" }, { value: "rzadziej", label: "Rzadziej" }] },
        ],
      },
      {
        kind: "single", key: "wybor", title: "Wasz wybór", points: 4,
        fields: [
          { key: "numer", label: "Który problem bierzecie?", type: "choice", options: [{ value: "1", label: "Problem 1" }, { value: "2", label: "Problem 2" }, { value: "3", label: "Problem 3" }] },
          { key: "dlaczego", label: "Dlaczego właśnie ten?", hint: "Dobry powód: zdarza się często, znacie ludzi, którzy go mają, i możecie z nimi porozmawiać.", type: "long", min: 30 },
        ],
      },
    ],
  },
  {
    n: 2, part: "Odkrywanie", title: "Zapytajcie ludzi",
    mission: "Porozmawiajcie z co najmniej trzema osobami i sprawdźcie, czy ten problem jest prawdziwy.",
    why: "Każda rozmowa zwiększa dokładność Waszych prognoz, gdy wejdziecie na rynek w rundzie 5.",
    prepare: "Karta 2 dla każdego zespołu. Rozmowy odbywają się w klasie, więc nikt nie musi wychodzić.",
    steps: [
      S(7, "Jak pytać", "Zapisz na tablicy złe pytanie „Czy kupiłbyś naszą aplikację?” i dobre „Kiedy ostatnio Ci się to zdarzyło? Co wtedy zrobiłeś?”.", "Ludzie są mili i powiedzą, że pomysł jest świetny. Dlatego pytamy o to, co już zrobili, a nie o to, co by zrobili."),
      S(5, "Przygotowanie", "Zespoły wybierają trzy pytania i dzielą się rolami: jedna osoba pyta, druga notuje."),
      S(23, "Rozmowy", "Zespoły mieszają się i rozmawiają z osobami z innych zespołów. Co 7 minut daj znak do zmiany rozmówcy.", "Nie zdradzajcie swojego pomysłu. Słuchajcie więcej, niż mówicie."),
      S(10, "Wnioski", "Każdy zespół mówi, co go zaskoczyło.", "Jeśli rozmowy pokazały, że problemu nie ma, to świetnie. Dowiedzieliście się tego za darmo."),
    ],
    stuck: "Zapytajcie: „Kiedy ostatnio Ci się to zdarzyło?”. Jeśli rozmówca nie pamięta, to też jest odpowiedź. Zapiszcie ją.",
    summary: "Jaka odpowiedź najbardziej Was zaskoczyła?",
    podstawa: ["R V.6", "R V.7", "P VI.6"],
    blocks: [
      {
        kind: "repeat", key: "rozmowy", title: "Wasze rozmowy", item: "Rozmowa", count: 5, required: 3, points: 2,
        fields: [
          { key: "kto", label: "Kto to był?", hint: "Bez imienia i nazwiska. Wystarczy opis.", type: "short", min: 5, example: "uczennica klasy 2, dojeżdża autobusem" },
          { key: "fakt", label: "Co opowiedziała ta osoba?", hint: "Zapiszcie, co się zdarzyło i co wtedy zrobiła.", type: "long", min: 30, example: "W zeszłym tygodniu szukała sali 15 minut, w końcu napisała do koleżanki." },
          { key: "wynik", label: "Czy naprawdę ma ten problem?", type: "choice", options: [{ value: "tak", label: "Tak" }, { value: "troche", label: "Trochę" }, { value: "nie", label: "Nie" }] },
        ],
      },
    ],
  },
  {
    n: 3, part: "Odkrywanie", title: "Zbudujcie prototyp",
    mission: "Zróbcie z papieru najprostszą wersję, którą ktoś może wziąć do ręki.",
    why: "Prototyp nie ma być ładny. Ma sprawdzić jedną rzecz, której jeszcze nie wiecie.",
    prepare: "Kartki, flamastry, nożyczki, taśma. Karta 3 dla każdego zespołu.",
    steps: [
      S(6, "Co chcemy sprawdzić", "Poproś zespoły o dokończenie zdania: „Nasz pomysł zadziała tylko wtedy, gdy…”.", "To jest Wasze założenie. Prototyp ma sprawdzić właśnie je."),
      S(24, "Budowanie", "Zespoły robią prototyp z papieru: ekran aplikacji, menu, opakowanie, ulotkę usługi albo plan lokalu.", "Jeśli jest Wam trochę wstyd to pokazać, to znaczy, że robicie to w dobrym momencie."),
      S(7, "Opis w grze", "Zespoły zapisują rozwiązanie i założenie."),
      S(8, "Spacer po klasie", "Prototypy leżą na ławkach. Klasa ogląda je w ciszy i zostawia pytania na karteczkach."),
    ],
    stuck: "Niech narysują tylko jedną sytuację: klient ma problem, bierze do ręki Wasz produkt i co się dzieje dalej?",
    summary: "Co Wasz prototyp ma sprawdzić?",
    podstawa: ["R V.8", "R I.16", "P VI.4"],
    blocks: [
      {
        kind: "single", key: "rozwiazanie", title: "Wasze rozwiązanie", points: 5,
        fields: [
          { key: "nazwa", label: "Nazwa robocza", type: "short", min: 2, max: 28 },
          { key: "zdanie", label: "Dokończcie: pomagamy… (komu) … (w czym) … (jak)", type: "long", min: 40, example: "Pomagamy pierwszakom trafić do sali na czas dzięki naklejkom z trasą na podłodze." },
        ],
      },
      {
        kind: "single", key: "prototyp", title: "Prototyp", points: 5,
        fields: [
          { key: "zalozenie", label: "Nasz pomysł zadziała tylko wtedy, gdy…", type: "long", min: 25, example: "…pierwszaki będą patrzeć na podłogę, a nie w telefon." },
          { key: "co", label: "Co zbudowaliście i co można z tym zrobić?", type: "long", min: 25 },
        ],
      },
    ],
  },
  {
    n: 4, part: "Odkrywanie", title: "Sprawdźcie i zdecydujcie",
    mission: "Dajcie prototyp trzem osobom, zapiszcie ich reakcje i zdecydujcie: idziecie dalej, zmieniacie czy porzucacie.",
    why: "To ostatnia runda zbierania dowodów. Za tydzień Wasza firma wchodzi na rynek.",
    prepare: "Prototypy z poprzedniej lekcji. Karta 4 dla każdego zespołu.",
    steps: [
      S(5, "Zasady testu", "Jedna osoba pokazuje prototyp, druga patrzy i notuje. Nie wolno tłumaczyć, jak to działa.", "Jeśli musicie coś wyjaśniać, to właśnie znaleźliście rzecz do poprawy."),
      S(20, "Testy", "Zespoły wymieniają się osobami testującymi. Każdy zespół zbiera co najmniej trzy reakcje i pyta o cenę.", "Pytajcie: ile dziś wydajesz na rozwiązanie tego problemu?"),
      S(10, "Decyzja", "Zespoły wybierają: dalej, zmiana albo porzucenie. Zapisują powód."),
      S(10, "Runda decyzji", "Każdy zespół w 30 sekund mówi, co zdecydował i jaki dowód go przekonał.", "Porzucenie pomysłu po testach to dobra decyzja, nie porażka. Dostajecie za nią tyle samo punktów."),
    ],
    stuck: "Niech dadzą prototyp jednej osobie i nic nie mówią przez minutę. Potem niech zapiszą, co ta osoba zrobiła najpierw.",
    summary: "Jaki dowód przekonał Was do tej decyzji?",
    podstawa: ["R V.3", "R V.6", "P II.5", "P VI.10"],
    blocks: [
      {
        kind: "repeat", key: "testy", title: "Reakcje na prototyp", item: "Test", count: 3, required: 3, points: 2,
        fields: [
          { key: "reakcja", label: "Co zrobiła albo powiedziała ta osoba?", type: "long", min: 20, example: "Od razu zapytała, co się stanie, gdy naklejka się odklei." },
          { key: "cena", label: "Ile by zapłaciła? (zł)", hint: "Jeśli nic, wpiszcie 0.", type: "number" },
        ],
      },
      {
        kind: "single", key: "decyzja", title: "Decyzja", points: 4,
        fields: [
          { key: "co", label: "Co robicie?", type: "choice", options: [{ value: "dalej", label: "Idziemy dalej" }, { value: "zmiana", label: "Zmieniamy" }, { value: "porzucamy", label: "Porzucamy i bierzemy inny problem" }] },
          { key: "dowod", label: "Jaki dowód Was przekonał?", type: "long", min: 30 },
          { key: "nowy", label: "Z czym wchodzicie na rynek?", hint: "Jedno zdanie o tym, co będziecie sprzedawać.", type: "long", min: 20 },
        ],
      },
    ],
  },
  {
    n: 5, part: "Rynek", title: "Ustalcie cenę",
    mission: "Wybierzcie typ firmy i otwórzcie ją. Najważniejsza decyzja tej rundy: cena.",
    why: "Niska cena przyciąga klientów, ale na każdym zarabiacie mniej. Wysoka działa odwrotnie.",
    prepare: "Rzutnik i jeden komputer na zespół. Od tej lekcji jedna runda to jeden miesiąc działania firmy.",
    steps: [
      S(10, "Zasady rynku", "Pokaż na tablicy wzór: klienci × cena − koszty. Wyjaśnij, że to uproszczona gra: pokazuje zależności, ale nie przewiduje, czy pomysł sprzedałby się naprawdę.", "Od dziś jeden miesiąc trwa jedną lekcję. Każda firma ma na start 20 000 zł."),
      S(5, "Popyt", "Zapytaj, ile osób kupiłoby w sklepiku drożdżówkę za 3, 6 i 12 zł. Zapisz trzy liczby i narysuj z nich linię.", "Właśnie narysowaliśmy krzywą popytu dla naszej klasy."),
      S(18, "Decyzje", "Zespoły wybierają typ firmy, cenę, reklamę, jakość i liczbę osób. Prognoza pokazuje, ilu klientów mogą się spodziewać."),
      S(12, "Wyniki", "Zakończ rundę i pokaż tablicę. Zapytaj zespół z najwyższą i z najniższą ceną, co im wyszło.", "Kto miał najwięcej klientów? A kto zarobił najwięcej? Czy to ten sam zespół?"),
    ],
    stuck: "Niech zmieniają tylko cenę i patrzą, jak rusza się prognoza. Reszta może na razie zostać.",
    summary: "Dlaczego firma z największą liczbą klientów nie zawsze zarabia najwięcej?",
    podstawa: ["P III.3", "P III.4", "P VI.8", "R V.9"],
  },
  {
    n: 6, part: "Rynek", title: "Powiedzcie o sobie",
    mission: "Zdecydujcie, ile wydać na reklamę, i napiszcie jedno zdanie, które ma przyciągnąć klienta.",
    why: "Pierwszy tysiąc złotych na reklamę daje dużo, kolejne coraz mniej.",
    prepare: "Karta 6 z miejscem na hasło reklamowe.",
    steps: [
      S(5, "Co się wydarzyło", "Pokaż tablicę i wydarzenie miesiąca. Zapytaj, komu ono pomoże, a komu zaszkodzi."),
      S(12, "Jedno zdanie", "Zespoły piszą hasło na karcie: dla kogo, jaki problem, co się zmieni. Bez słów „najlepszy” i „innowacyjny”.", "Użyjcie słów, które usłyszeliście w rozmowach w rundzie 2."),
      S(15, "Decyzje", "Zespoły ustalają budżet reklamy. Zachęć, żeby sprawdziły w prognozie 1000, 3000 i 6000 zł."),
      S(13, "Wyniki", "Zakończ rundę. Dwa zespoły czytają swoje hasła, klasa zgaduje, dla kogo są.", "Ile kosztował Was jeden dodatkowy klient?"),
    ],
    stuck: "Niech porównają w prognozie dwie kwoty reklamy i podzielą różnicę w kosztach przez różnicę w klientach.",
    summary: "Kiedy kolejna złotówka na reklamę przestaje się opłacać?",
    podstawa: ["R V.19", "R V.8", "P VI.1"],
  },
  {
    n: 7, part: "Rynek", title: "Kto to wszystko zrobi?",
    mission: "Dopasujcie liczbę osób do liczby klientów. Rozwiążcie też pierwszy dylemat.",
    why: "Za mało ludzi to odesłani klienci i gorsza opinia. Za dużo to pensje bez pracy.",
    prepare: "Rzutnik. Warto przypomnieć, z czego składa się koszt zatrudnienia.",
    steps: [
      S(8, "Ile kosztuje pracownik", "Wyjaśnij, że koszt firmy to pensja i składki, dlatego jest wyższy niż kwota na konto pracownika."),
      S(10, "Dylemat", "Przeczytaj dylemat z ekranu. Zespoły rozmawiają 3 minuty, potem kilka osób mówi, co wybrały i dlaczego.", "Klient ma prawo do reklamacji. Pytanie brzmi, czy firma powie mu o tym sama."),
      S(15, "Decyzje", "Zespoły porównują prognozę klientów z tym, ilu potrafią obsłużyć."),
      S(12, "Wyniki", "Zakończ rundę. Sprawdźcie, kto odesłał klientów, a kto płacił za puste godziny.", "Co jest gorsze: jedna osoba za dużo czy jedna za mało?"),
    ],
    stuck: "Niech w wynikach poprzedniego miesiąca porównają „chciało kupić” i „mogliście obsłużyć”. Jeśli pierwsza liczba jest większa, brakuje ludzi albo cena jest za niska.",
    summary: "Skąd wiadomo, że pora kogoś zatrudnić?",
    podstawa: ["R V.15", "P III.8", "P VI.9", "P VI.1"],
  },
  {
    n: 8, part: "Rynek", title: "Policzcie próg rentowności",
    mission: "Obliczcie na kartce, ile musicie sprzedać, żeby wyjść na zero. Potem sprawdźcie to w grze.",
    why: "Bez tej liczby nie wiadomo, czy firma zarabia, czy tylko dużo sprzedaje.",
    prepare: "Karta 8 z tabelą do obliczeń, kalkulatory.",
    steps: [
      S(10, "Wzór", "Zapisz: próg = koszty niezależne od sprzedaży ÷ (cena − koszt jednej sprzedaży). Policzcie razem przykład: 10 000 ÷ (50 − 10) = 250.", "Dopiero 251. klient zaczyna Wam przynosić zysk."),
      S(15, "Obliczenia", "Zespoły liczą próg dla swojej firmy na karcie, używając danych z poprzedniego miesiąca."),
      S(10, "Decyzje", "Zespoły ustalają kolejny miesiąc tak, żeby prognoza była wyższa niż próg."),
      S(10, "Wyniki", "Zakończ rundę. Zespoły porównują swój próg z progiem pokazanym w grze."),
    ],
    stuck: "Niech zaczną od jednej sprzedaży: ile zostaje z ceny po odjęciu kosztu? Potem ile takich kwot trzeba na opłacenie reszty.",
    summary: "Co obniża próg rentowności: wyższa cena czy niższe koszty?",
    podstawa: ["R V.20", "P VI.8"],
  },
  {
    n: 9, part: "Rynek", title: "Co może pójść źle?",
    mission: "Nazwijcie największe zagrożenie dla firmy i przygotujcie się na nie. Czeka Was też drugi dylemat.",
    why: "Ryzyka nie da się usunąć. Można za to wcześniej wiedzieć, co się wtedy zrobi.",
    prepare: "Karta 9 z tabelą mocnych i słabych stron, szans i zagrożeń.",
    steps: [
      S(15, "Mapa firmy", "Zespoły wypełniają kartę: mocne strony, słabe strony, szanse, zagrożenia. Po jednym konkretnym punkcie w każdym polu.", "„Mało klientów” to za mało. Napiszcie: ilu i od kiedy."),
      S(8, "Dylemat", "Przeczytaj dylemat. Zapytaj, kto traci na fałszywych opiniach: konkurencja, klienci czy sama firma."),
      S(12, "Decyzje", "Zespoły podejmują decyzje i wybierają jedno ryzyko, na które się przygotowały."),
      S(10, "Wyniki", "Zakończ rundę. Zapytaj, czy ktoś trafnie przewidział, co się stanie."),
    ],
    stuck: "Zapytaj: co musiałoby się wydarzyć, żeby za miesiąc zabrakło Wam pieniędzy?",
    summary: "Które ryzyko jest najbardziej prawdopodobne, a które najgroźniejsze?",
    podstawa: ["R V.10", "R V.23", "P VI.6", "P VI.9"],
  },
  {
    n: 10, part: "Rynek", title: "Ostatni miesiąc",
    mission: "Podejmijcie ostatnie decyzje na rynku i zdecydujcie, na czym Wasza firma nie będzie oszczędzać.",
    why: "Po tej rundzie rynek się zamyka i znacie końcowy wynik firmy.",
    prepare: "Rzutnik. Dobra lekcja, żeby zaprosić przedsiębiorcę do komentowania wyników.",
    steps: [
      S(8, "Dylemat", "Przeczytaj dylemat o dostawcy. Zespoły głosują u siebie, zanim zaczną liczyć.", "Najpierw powiedzcie, co uważacie za słuszne. Dopiero potem sprawdźcie, ile to kosztuje."),
      S(15, "Decyzje", "Zespoły porównują sześć miesięcy na wykresie i podejmują ostatnią decyzję."),
      S(10, "Wyniki", "Zakończ rundę i pokaż końcowy ranking rynku."),
      S(12, "Rozmowa", "Zapytaj każdy zespół o jedną decyzję, którą dziś podjąłby inaczej."),
    ],
    stuck: "Niech spojrzą na wykres i znajdą najlepszy miesiąc. Co wtedy zrobili inaczej?",
    summary: "Którą decyzję zmienilibyście, gdyby można było zacząć od nowa?",
    podstawa: ["R V.22", "P VI.9", "R I.13", "P VI.8"],
  },
  {
    n: 11, part: "Finał", title: "Przygotujcie prezentację",
    mission: "Zbierzcie dowody w trzyminutową prezentację. Slajdy ułożą się same z tego, co wpiszecie.",
    why: "Najlepsze prezentacje nie obiecują. Pokazują, co zespół sprawdził.",
    prepare: "Karta 11 z planem trzech minut.",
    steps: [
      S(7, "Dobra prezentacja", "Pokaż kolejność: problem, dowody, rozwiązanie, wynik na rynku, czego się nauczyliśmy.", "Zacznijcie od człowieka i jego kłopotu, nie od nazwy firmy."),
      S(20, "Pisanie", "Zespoły uzupełniają pola. Obok widzą swoje notatki z wcześniejszych rund."),
      S(13, "Próba", "Dwa zespoły łączą się w parę i pokazują sobie prezentacje. Każdy mówi jedną rzecz, która była niejasna."),
      S(5, "Poprawki", "Zespoły zmieniają jedną rzecz po uwagach."),
    ],
    stuck: "Niech jedna osoba opowie całą historię na głos w minutę, a druga zapisze najważniejsze zdania.",
    summary: "Które jedno zdanie słuchacze mają zapamiętać?",
    podstawa: ["R V.24", "R V.25", "P VI.10", "P II.6"],
    blocks: [
      {
        kind: "single", key: "pitch", title: "Wasza prezentacja", points: 10,
        fields: [
          { key: "nazwa", label: "Nazwa firmy", type: "short", min: 2, max: 28 },
          { key: "problem", label: "Kto ma problem i jaki?", type: "long", min: 30 },
          { key: "dowody", label: "Co sprawdziliście i czego się dowiedzieliście?", type: "long", min: 40 },
          { key: "rozwiazanie", label: "Co proponujecie?", type: "long", min: 30 },
          { key: "nauka", label: "Czego nauczył Was rynek?", hint: "Jedna dobra i jedna zła decyzja.", type: "long", min: 40 },
          { key: "dalej", label: "Jaki byłby Wasz następny krok?", type: "long", min: 20 },
        ],
      },
    ],
  },
  {
    n: 12, part: "Finał", title: "Demo Day",
    mission: "Pokażcie firmę klasie i zagłosujcie na zespoły, które najlepiej udowodniły, że ktoś ich potrzebuje.",
    why: "Głosujecie na dowody, a nie na najładniejsze slajdy.",
    prepare: "Rzutnik, stoper. Certyfikaty wydrukowane z panelu.",
    steps: [
      S(4, "Zasady", "Trzy minuty na zespół i jedno pytanie z klasy. Prezentacje uruchamiasz z tablicy.", "Zadając pytanie, zacznijcie od: „Skąd wiecie, że…”."),
      S(32, "Prezentacje", "Zespoły występują po kolei. Przy więcej niż ośmiu zespołach skróć czas do dwóch i pół minuty."),
      S(5, "Głosowanie", "Każdy zespół głosuje na inne zespoły. Gra pokazuje, ile głosów ma do oddania."),
      S(4, "Zakończenie", "Zakończ rundę, pokaż końcowe wyniki i rozdaj certyfikaty.", "Firma, która odkryła, że jej pierwszy pomysł nie działa, nauczyła się najwięcej."),
    ],
    stuck: "Jeśli ktoś boi się wystąpić, może obsługiwać slajdy albo odpowiadać na pytanie z klasy.",
    summary: "Co zrobicie inaczej przy następnym projekcie?",
    podstawa: ["R V.24", "R V.25", "P VI.10", "R I.14"],
  },
];

export const lekcja = (n: number) => LEKCJE.find((l) => l.n === n) ?? null;
export const isMarket = (n: number) => n >= 5 && n <= 10;
export const LAST_ROUND = 12;

/**
 * Sprawdzenie, czy pojedyncza osoba zrozumiała lekcję: dwa pytania na papierze,
 * pięć minut. Odpowiedzi nie trafiają do gry, więc nie ma tu danych uczniów.
 * Klucz widzi tylko nauczyciel w scenariuszu.
 */
import { MATERIALY_P } from "./gry/pieniadze.ts";
import { MATERIALY_R } from "./gry/praca.ts";

/** Materiały dwóch krótszych gier leżą przy ich lekcjach. Klucz: adres lekcji, np. „5”, „p2”, „r3”. */
export const MATERIALY = { ...MATERIALY_P, ...MATERIALY_R };
export type Bilet = { q: string; klucz: string };
export const BILETY: Record<string, Bilet[]> = {
  1: [
    { q: "Które zdanie opisuje problem? A „Zrobimy aplikację do kolejek.” B „Uczniowie nie zdążają zjeść, bo kolejka w sklepiku trwa całą przerwę.” Dlaczego?", klucz: "B. Wiadomo, kto ma kłopot i kiedy. A to pomysł na rozwiązanie." },
    { q: "Popraw zdanie „Ludzie nie lubią czekać” tak, żeby było wiadomo, kto, gdzie i co traci.", klucz: "Np. „Pacjenci przychodni czekają rano godzinę i spóźniają się do pracy”. Muszą być: osoba, sytuacja, strata." },
  ],
  2: [
    { q: "Popraw pytanie: „Czy kupisz naszą aplikację do nauki?”", klucz: "Pytanie o przeszłość, np. „Co pomogło Ci przed ostatnim sprawdzianem?”, „Za co ostatnio trzeba było zapłacić, żeby się nauczyć?”." },
    { q: "Kto daje mocniejszy dowód? A „Świetny pomysł, na pewno kupię.” B „W zeszłym tygodniu kolega dostał ode mnie 20 zł za naprawę.” Dlaczego?", klucz: "B. To się wydarzyło i kosztowało. A to tylko obietnica." },
  ],
  3: [
    { q: "Po co robi się prototyp? A żeby ładnie wyglądał, B żeby coś sprawdzić przed wydaniem dużych pieniędzy, C żeby od razu go sprzedawać.", klucz: "B." },
    { q: "Pomysł: dowóz kanapek na drugą przerwę. Podaj jedną rzecz, która musi być prawdą, żeby to zadziałało.", klucz: "Np. uczniowie są wtedy głodni, zapłacą tyle, ile trzeba, dostawa zdąży na przerwę. Nie wystarczy „pomysł musi być dobry”." },
  ],
  4: [
    { q: "Dlaczego granicę („ile testów musi się udać”) ustala się przed testami?", klucz: "Po testach łatwo dopasować ją do wyniku, który nam pasuje." },
    { q: "Pięć osób mówi „fajne”. Trzy z czterech nie umiały użyć prototypu. Co ważniejsze i co zrobić?", klucz: "Ważniejsze jest to, co ludzie zrobili. Trzeba zmienić prototyp i sprawdzić ponownie albo porzucić pomysł." },
  ],
  5: [
    { q: "Firma A: 100 klientów po 20 zł, koszty 1500 zł. Firma B: 60 klientów po 30 zł, koszty 1000 zł. Kto ma większy zysk?", klucz: "B. A: 2000 − 1500 = 500 zł. B: 1800 − 1000 = 800 zł." },
    { q: "Cena drożdżówki rośnie. Co zwykle stanie się z popytem, a co z podażą? Podaj jedną rzecz poza ceną, która zwiększy popyt.", klucz: "Popyt spadnie, podaż wzrośnie. Popyt zwiększy na przykład dłuższa przerwa, reklama, moda albo zamknięcie innego sklepiku." },
  ],
  6: [
    { q: "Reklama za 1000 zł przyciągnęła 50 dodatkowych klientów. Ile kosztował jeden? Kiedy to się opłaca?", klucz: "1000 ÷ 50 = 20 zł. Opłaca się, gdy na jednym kliencie zostaje więcej niż 20 zł." },
    { q: "Które hasło jest lepsze? A „Najlepszy serwis w mieście!” B „Rower oddany rano, gotowy po lekcjach.” Dlaczego?", klucz: "B. Wiadomo, dla kogo jest i co zyska. A może napisać każdy." },
  ],
  7: [
    { q: "Przyjdzie 300 klientów. Jedna osoba obsłuży 120. Ile osób potrzeba?", klucz: "300 ÷ 120 = 2,5, czyli 3. Dwie obsłużą tylko 240." },
    { q: "Czy pracownik kosztuje firmę tyle, ile dostaje na konto? Dlaczego?", klucz: "Nie, więcej. Firma płaci też składki, a z pensji odchodzą składki i podatek." },
  ],
  8: [
    { q: "Koszty stałe 6000 zł, cena 40 zł, koszt jednej sprzedaży 10 zł. Ile wynosi próg?", klucz: "40 − 10 = 30. 6000 ÷ 30 = 200 sprzedaży. Przy 200 zysk wynosi zero." },
    { q: "Firma z tym progiem sprzedała 180 sztuk. Zarobiła czy straciła? Ile?", klucz: "Straciła. Brakuje 20 sprzedaży × 30 zł = 600 zł." },
  ],
  9: [
    { q: "Szansa awarii 20%, strata 4000 zł. Zabezpieczenie kosztuje 500 zł. Czy warto je kupić?", klucz: "0,2 × 4000 = 800 zł. 800 > 500, więc warto." },
    { q: "Firma nie kupiła tego zabezpieczenia i nic się nie zepsuło. Czy to dowód, że decyzja była dobra?", klucz: "Nie. To mogło być szczęście. Decyzję ocenia się po tym, co było wiadomo wcześniej." },
  ],
  10: [
    { q: "W maju firma podniosła cenę i trwał szczyt sezonu. Zysk wzrósł. Czy na pewno przez cenę?", klucz: "Nie wiadomo, bo zmieniły się dwie rzeczy naraz. Trzeba porównać miesiące, w których zmieniła się jedna." },
    { q: "Tańszy dostawca nie chce powiedzieć, w jakich warunkach pracują jego ludzie. Podaj jeden zysk i jedno ryzyko tej zmiany.", klucz: "Zysk: niższy koszt. Ryzyko: krzywda pracowników, utrata zaufania klientów. Pełna odpowiedź zawiera oba." },
  ],
  11: [
    { q: "Który slajd przekonuje bardziej? A „Wszyscy pokochają nasz produkt.” B „Cztery z pięciu osób znalazły salę bez pomocy.” Dlaczego?", klucz: "B. To wynik sprawdzenia. A to obietnica." },
    { q: "Ułóż w dobrej kolejności: wynik, problem, rozwiązanie, dowód, że problem istnieje.", klucz: "Problem, dowód, rozwiązanie, wynik. Inną kolejność uznaj, jeśli zaczyna się od człowieka i jest uzasadniona." },
  ],
  12: [
    { q: "Podaj jeden dowód, który pokazał inny zespół. Czy był mocny? Dlaczego?", klucz: "Konkretny fakt z prezentacji i ocena siły: działanie lub wydatek mocniejsze niż opinia." },
    { q: "Jaką jedną rzecz trzeba sprawdzić, zanim ta firma powstanie naprawdę? Jak?", klucz: "Konkretne pytanie i prosty sposób sprawdzenia, np. próba z pięcioma klientami." },
  ],
};

/** Cel słowami ucznia i znak, że się udało. Pokazuje je tablica, scenariusz i karta. */
export const CELE: Record<string, { cel: string; udane: string }> = {
  1: { cel: "odróżnić problem od pomysłu", udane: "w Waszym problemie widać: kto go ma, kiedy i co traci" },
  2: { cel: "pytać o fakty, a nie o opinie", udane: "macie trzy zdania o tym, co się naprawdę wydarzyło" },
  3: { cel: "pokazać pomysł w najprostszej wersji i nazwać, co trzeba sprawdzić", udane: "obcy zespół wie, co się z tym robi, bez tłumaczenia" },
  4: { cel: "podjąć decyzję na podstawie dowodów", udane: "potraficie wskazać dowód i powiedzieć, czy jest słaby, czy mocny" },
  5: { cel: "wyjaśnić, jak cena zmienia liczbę klientów i zysk", udane: "umiecie powiedzieć, dlaczego więcej klientów to nie zawsze większy zysk" },
  6: { cel: "wybrać reklamę do klienta i policzyć koszt nowego klienta", udane: "hasło mówi, dla kogo to jest i co zmienia, a obok macie jedno obliczenie" },
  7: { cel: "policzyć, ilu ludzi potrzebuje firma", udane: "pokazujecie działanie: klienci ÷ ilu obsłuży jedna osoba" },
  8: { cel: "policzyć próg rentowności", udane: "umiecie powiedzieć, co oznacza ta liczba i co ją obniży" },
  9: { cel: "ocenić, czy warto płacić za zabezpieczenie", udane: "porównaliście „szansa × strata” z ceną zabezpieczenia" },
  10: { cel: "wyciągnąć wniosek z własnych wyników", udane: "mówicie: „zmieniliśmy to, więc stało się tamto”" },
  11: { cel: "ułożyć prezentację opartą na dowodach", udane: "co najmniej jeden slajd pokazuje dowód, a nie obietnicę" },
  12: { cel: "bronić pomysłu i zadawać dobre pytania", udane: "na „Skąd wiecie, że…” odpowiadacie faktem albo „tego nie sprawdziliśmy”" },
};

/** Zadanie dla zespołu, który skończył wcześniej. */
export const SZYBCY: Record<string, string> = {
  1: "Dla dwóch karteczek dopiszcie, ile czasu albo pieniędzy ktoś przez to traci.",
  2: "Znajdźcie zdanie, które przeczy Waszemu pomysłowi.",
  3: "Zbudujcie drugi, zupełnie inny prototyp tego samego pomysłu.",
  4: "Który Wasz dowód najłatwiej podważyć? Jak go wzmocnić?",
  5: "Znajdźcie cenę, przy której wystarczy jedna osoba.",
  6: "Napiszcie to samo hasło dla innego klienta, na przykład seniora.",
  7: "Ilu klientów musi przyjść, żeby opłacało się zatrudnić kolejną osobę?",
  8: "O ile spadnie próg, gdy cena wzrośnie o 10 zł? Co wtedy stracicie?",
  9: "Kiedy warto kupić zabezpieczenie, które kosztuje więcej niż średnia strata?",
  10: "Czego ta gra nie pokazuje, a liczyłoby się w prawdziwej firmie?",
  11: "Przygotujcie odpowiedzi na trzy pytania „Skąd wiecie, że…”.",
};

/** Kryteria oceny. Punkty z gry nie są stopniem: liczą komplet wpisów i wynik firmy zespołu. */
export const POZIOMY = ["Jeszcze nie", "Podstawowo", "Dobrze", "Bardzo dobrze"];
export const KRYTERIA: { co: string; kogo: string; poziomy: string[] }[] = [
  { co: "Dowody", kogo: "zespół, lekcje 1–4", poziomy: ["Są pomysły i opinie, brak faktów.", "Jest problem i co najmniej jeden fakt z rozmowy.", "Są fakty z trzech rozmów i testów, a decyzja z nich wynika.", "Jest też dowód przeciw pomysłowi i wyjaśnienie, który dowód jest mocniejszy."] },
  { co: "Obliczenia i wnioski", kogo: "uczeń, lekcje 5–10", poziomy: ["Myli przychód z zyskiem.", "Liczy z pomocą wzoru lub przykładu.", "Liczy samodzielnie i mówi, co wynik oznacza.", "Przewiduje, co się zmieni po zmianie ceny albo kosztów."] },
  { co: "Praca w zespole", kogo: "uczeń, cały projekt", poziomy: ["Nie podejmuje zadania.", "Wykonuje zadanie po przypomnieniu.", "Wykonuje swoje zadanie i słucha innych.", "Pomaga innym zabrać głos albo rozwiązać spór."] },
  { co: "Prezentacja i obrona", kogo: "uczeń, lekcje 11–12", poziomy: ["Mówi bez związku z projektem.", "Przedstawia swój slajd.", "Podaje dowód i odpowiada na pytanie.", "Przyznaje, czego nie sprawdzono, i mówi, jak to sprawdzić."] },
];
/** Kryteria dla gier „Moje pieniądze” i „Moja praca”. */
export const KRYTERIA2: { co: string; kogo: string; poziomy: string[] }[] = [
  { co: "Obliczenia", kogo: "uczeń, bilety i karty", poziomy: ["Myli kwoty, na przykład brutto z netto.", "Liczy, mając przed sobą wzór.", "Liczy samodzielnie i mówi, co wynik oznacza.", "Sprawdza, co się zmieni, gdy zmieni się jedna liczba."] },
  { co: "Uzasadnienie decyzji", kogo: "zespół, po każdej rundzie", poziomy: ["Podaje wybór bez powodu.", "Podaje jeden powód.", "Podaje powód i to, co można stracić.", "Mówi też, dla kogo inna decyzja byłaby lepsza."] },
  { co: "Minuta o sobie (Moja praca 3)", kogo: "uczeń, dowolnie jako Kuba", poziomy: ["Mówi bez przykładu.", "Podaje przykład.", "Podaje przykład i poprawia się po uwadze.", "Wyjaśnia, co jest inne w drugiej próbie i dlaczego."] },
];
export const SAMOOCENA = [
  "Zadaję pytania o fakty, a nie o opinie.",
  "Umiem wyjaśnić, czym przychód różni się od zysku.",
  "Umiem policzyć próg rentowności, mając przed sobą wzór.",
];

for (const [k, m] of Object.entries(MATERIALY)) { BILETY[k] = m.bilety; CELE[k] = m.cel; SZYBCY[k] = m.szybcy; }

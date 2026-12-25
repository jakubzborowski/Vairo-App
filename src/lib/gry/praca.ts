import { BILET, S } from "../lekcje.ts";
import { zKrokow, type Krok, type LekcjaGry, type Material } from "./typy.ts";

/**
 * „Moja praca”: cztery lekcje z Kubą, który kończy szkołę i szuka pierwszej pracy.
 * Własne plany uczniów zostają na papierze. Przepisy: Kodeks pracy, tekst
 * jednolity Dz.U. 2026 poz. 1245; źródła w docs/badania/2026-12-25-pieniadze-i-praca.md.
 */
type Szkic = Omit<LekcjaGry, "gra" | "part" | "blocks"> & { kroki: Krok[] };
const l = (x: Szkic): LekcjaGry => ({ ...x, gra: "praca", part: "Moja praca", blocks: zKrokow(x.kroki) });
const POWTORKA = " Najpierw powtórka: jedno pytanie ze strony „Co warto zapamiętać” do poprzedniej lekcji. Każda osoba pisze odpowiedź na kartce. Gdy zaczynacie później, pomiń powtórkę.";

export const PRACA: LekcjaGry[] = [
  l({
    n: 1, title: "Dokąd idę?",
    mission: "Pomóżcie Kubie wybrać drogę po szkole. Potem każda osoba zapisze na kartce swój pierwszy krok.",
    why: "Mało kto ma od początku gotowy plan na życie. Wystarczy znać następny krok i wiedzieć, jak go sprawdzić.",
    prepare: "Rzutnik, jeden komputer na zespół, karta pracy i bilet dla każdej osoby. Otwórz w drugiej karcie barometrzawodow.pl i wybierz swój powiat.",
    steps: [
      S(8, "Start", "Wyświetl tablicę, zespoły dołączają. Przedstaw Kubę: 18 lat, kończy szkołę, lubi naprawiać instalacje i chce zostać elektrykiem. Ma 600 zł oszczędności.", "Kuba jest zmyślony. Własne plany zapiszecie tylko na swojej kartce i nikt nie musi ich czytać na głos."),
      S(5, "Droga znanej osoby", "Zespoły rozpoznają etapy kariery Marii Skłodowskiej-Curie. Zapytaj, który etap trwał najdłużej i co go umożliwiło."),
      S(6, "Dobry cel", "Zespoły poprawiają cztery cele Kuby.", "Dobry cel zależy od Was, ma termin i zostawia czas na życie."),
      S(5, "Plan w liczbach", "Zespoły liczą, ile potrwa kurs i ile trzeba odkładać."),
      S(4, "Decyzja", "Zespoły wybierają drogę Kuby."),
      S(4, "Co z tego wyszło", "Zakończ rundę. Zespoły czytają skutki. Zapytaj, dla kogo inna droga byłaby lepsza."),
      S(8, "Moja kartka", "Każda osoba wypełnia kartę: dwie umiejętności z dowodem, jeden cel i trzy kroki w nauce. Pokaż Barometr zawodów dla powiatu: które zawody są poszukiwane, a w których trudno o pracę.", "Nie piszcie „jestem komunikatywny”. Napiszcie, co zrobiliście."),
      BILET(5),
    ],
    stuck: "Zapytajcie: co Kuba może zrobić w tym miesiącu za 600 zł i po czym pozna, że się udało?",
    summary: "Jaki jeden krok sprawdzi, czy ten zawód naprawdę Wam pasuje?",
    podstawa: ["P V.2"], czesciowo: ["P V.1", "P V.3", "P V.4", "P V.5"],
    kroki: [
      { kind: "karty", key: "sciezka", tab: "Ścieżka", points: 6, z: {
        title: "Droga Marii Skłodowskiej-Curie", intro: "Cztery momenty z jej życia. Co było najważniejsze w każdym z nich?",
        opcje: [{ id: "kasa", label: "Zbiera pieniądze i doświadczenie" }, { id: "nauka", label: "Uczy się" }, { id: "szczyt", label: "Ma wyniki, które widzi świat" }, { id: "zwrot", label: "Wykorzystuje swoją wiedzę do czegoś nowego" }],
        bad: "Zwróćcie uwagę, czy zarabia, uczy się, tworzy coś ważnego czy zmienia zadanie.",
        koniec: "Kariera rzadko jest prostą linią. Praca, która dziś wydaje się przystankiem, może opłacić następny krok.",
        karty: [
          { q: "Przez kilka lat pracuje jako guwernantka i pomaga siostrze opłacić studia w Paryżu.", good: "kasa", ok: "Siostry umówiły się, że potem pomoc pójdzie w drugą stronę." },
          { q: "W 1891 roku wyjeżdża do Paryża i zaczyna studia na Sorbonie.", good: "nauka", ok: "Miała już 24 lata. Nie zaczęła zaraz po szkole." },
          { q: "Dostaje Nagrodę Nobla: najpierw z fizyki, potem z chemii.", good: "szczyt", ok: "Lata 1903 i 1911. Od wyjazdu do pierwszej nagrody minęło dwanaście lat." },
          { q: "W czasie pierwszej wojny światowej organizuje samochody z aparatami rentgenowskimi.", good: "zwrot", ok: "Ta sama wiedza, zupełnie inne zadanie. Dziś też zmienia się zawód kilka razy w życiu." },
        ] } },
      { kind: "karty", key: "cel", tab: "Cel", points: 7, z: {
        title: "Popraw cel Kuby", intro: "Do każdego celu znajdźcie największy brak.",
        opcje: [{ id: "liczba", label: "Nie wiadomo, po czym poznać, że się udało" }, { id: "termin", label: "Brakuje terminu" }, { id: "niezalezny", label: "To nie zależy od Kuby" }, { id: "zycie", label: "Nie zostaje czasu na życie" }, { id: "dobry", label: "Dobry cel" }],
        bad: "Sprawdźcie po kolei: konkret, liczba, czy to zależy od niego, termin, czas na odpoczynek.",
        koniec: "Metoda SMART: cel jest konkretny, mierzalny, osiągalny, ważny dla mnie i ma termin.",
        karty: [
          { q: "„Do czerwca będę lepszy z elektryki”.", good: "liczba", ok: "Co znaczy „lepszy”? Można zapisać: samodzielnie podłączę gniazdko i lampę w warsztacie." },
          { q: "„Skończę kurs i zdam egzamin za pierwszym razem”.", good: "termin", ok: "Bez daty łatwo przesuwać wszystko na później." },
          { q: "„Do marca firma Prąd-Bud zadzwoni do mnie z ofertą”.", good: "niezalezny", ok: "Kuba może wysłać zgłoszenie. O telefonie decyduje firma." },
          { q: "„Do czerwca praca na pełny etat, kurs co wieczór i treningi w każdy weekend”.", good: "zycie", ok: "Na papierze się zmieści. W praktyce coś odpadnie, zwykle sen albo kurs." },
          { q: "„Do 30 czerwca skończę kurs 120 godzin. Uczę się dwa popołudnia w tygodniu, niedziele mam wolne”.", good: "dobry", ok: "Jest konkret, liczba, termin i odpoczynek." },
        ] } },
      { kind: "licz", key: "plan", tab: "Plan", points: 5, title: "Czy Kuba zdąży?",
        intro: "Kurs montażu instalacji to pierwszy krok. Nie daje jeszcze wszystkich uprawnień elektryka.",
        dane: [["Czas kursu", "120 godzin, po 5 godzin w tygodniu"], ["Cena", "1800 zł, można płacić co miesiąc przez pół roku"], ["Oszczędności Kuby", "600 zł"]],
        pola: [
          { key: "tygodnie", q: "Ile tygodni potrwa kurs?", jedn: "tygodni", wynik: 24, pomoc: "120 ÷ 5", ok: "Prawie pół roku. Kto zaczyna w styczniu, kończy w czerwcu." },
          { key: "kwota", q: "Kuba wpłaca na początku swoje 600 zł. Ile musi zarobić co miesiąc przez pół roku na resztę?", jedn: "zł", wynik: 200, pomoc: "1800 − 600 = 1200. Potem 1200 ÷ 6.", ok: "Tyle da się zarobić, pracując kilka godzin w tygodniu." },
        ] },
      { kind: "wybor", key: "wdroga", tab: "Decyzja", title: "Którą drogę wybiera Kuba?", sytuacja: "Zostało pół roku szkoły. Wujek zna firmę, która od lipca przyjmie Kubę na pełny etat. Koledzy idą na studia, które Kuby nie ciekawią.",
        opcje: [{ id: "praca", label: "Po szkole od razu pełny etat na budowie", opis: "Cała pensja od lipca. Kurs kiedyś." }, { id: "laczy", label: "Już teraz kurs i praca na kilka godzin", opis: "Mało pieniędzy przez pół roku." }, { id: "studia", label: "Studia razem z kolegami", opis: "Kierunek przypadkowy, za to znajome twarze." }] },
    ],
  }),
  l({
    n: 2, title: "Ogłoszenie i CV",
    mission: "Oddzielcie uczciwe ogłoszenia od podejrzanych, wybierzcie dobre zdania do CV Kuby i zdecydujcie, jak szuka pracy.",
    why: "Osoba, która czyta zgłoszenia, ma ich dużo i mało czasu. Szuka dowodu, że umiecie to, o co prosi ogłoszenie.",
    prepare: "Rzutnik, jeden komputer na zespół, karta pracy i bilet dla każdej osoby (jest na niej szkic własnego CV).",
    steps: [
      S(7, "Start", "Wyświetl tablicę." + POWTORKA),
      S(7, "Czerwone lampki", "Zespoły oceniają sześć ogłoszeń. Zapytaj, dlaczego komuś, kto długo nie ma pracy, trudniej odrzucić podejrzane ogłoszenie.", "Praca nigdy nie zaczyna się od Waszego przelewu."),
      S(5, "Ile to na godzinę", "Zespoły liczą stawkę w dwóch ofertach."),
      S(6, "Zdania do CV", "Zespoły wybierają lepsze zdania.", "Zdanie w CV ma odpowiadać na pytanie: skąd to wiadomo?"),
      S(4, "Decyzja", "Zespoły wybierają sposób szukania pracy."),
      S(4, "Co z tego wyszło", "Zakończ rundę i omów skutki."),
      S(7, "Moje CV", "Każda osoba pisze na swojej karcie szkic: cel, dwa doświadczenia z dowodem, umiejętności. Szkoła, dom, sport i pomoc sąsiadom też się liczą. W domu można z niego zrobić gotowe CV i pokazać je dobrowolnie.", "Każdy z Was ma już coś, co można wpisać."),
      BILET(5),
    ],
    stuck: "Weźcie jedno zdanie z ogłoszenia i zapytajcie: co Kuba już zrobił, co to potwierdza?",
    summary: "Co w ogłoszeniu powinno Was zatrzymać, zanim wyślecie swoje dane?",
    podstawa: [], czesciowo: ["P V.5", "P V.6"],
    kroki: [
      { kind: "karty", key: "ogloszenia", tab: "Ogłoszenia", points: 6, z: {
        title: "Uczciwe czy podejrzane?", intro: "Kuba znalazł sześć ogłoszeń.",
        opcje: [{ id: "ok", label: "Można wysłać zgłoszenie" }, { id: "zle", label: "Czerwona lampka" }],
        bad: "Czy ktoś chce pieniędzy, dokumentów albo łamie prawo?",
        koniec: "Przy umowie o pracę pracodawca musi podać, ile proponuje: w ogłoszeniu, przed rozmową albo najpóźniej przed podpisaniem umowy. O pracę można też pytać w urzędzie pracy, bezpłatnie.",
        karty: [
          { q: "„Pomoc na budowie, 35–38 zł brutto za godzinę, umowa zlecenie, start w lutym”.", good: "ok", ok: "Jest stawka, rodzaj umowy i termin. O resztę można dopytać." },
          { q: "„Pewna praca za granicą. Wpłać 300 zł na szkolenie i dojazd”.", good: "zle", ok: "Za samo przyjęcie do pracy się nie płaci." },
          { q: "„Szukamy młodego mężczyzny do magazynu”.", good: "zle", ok: "Ogłoszenie nie może wykluczać ze względu na płeć albo wiek. Liczą się umiejętności." },
          { q: "„W pierwszym mailu wyślij zdjęcie dowodu osobistego”.", good: "zle", ok: "Na skan dowodu ktoś może próbować wziąć pożyczkę. Na tym etapie nikt go nie potrzebuje." },
          { q: "„Praca także w soboty. W zamian wolny dzień w tygodniu”.", good: "ok", ok: "Nie każdemu pasuje, ale zasada jest jasna." },
          { q: "„Zarabiaj 12 000 zł z telefonu. Udostępnij tylko swoje konto bankowe”.", good: "zle", ok: "Tak przestępcy przepuszczają skradzione pieniądze. Odpowiada właściciel konta." },
        ] } },
      { kind: "licz", key: "stawka", tab: "Stawka", points: 5, title: "Która oferta płaci więcej za godzinę?",
        intro: "W 2027 roku najniższa stawka za godzinę zlecenia to 32,30 zł brutto.",
        dane: [["Firma A", "2700 zł brutto za 90 godzin"], ["Firma B", "36 zł brutto za godzinę, 70 godzin"]],
        pola: [
          { key: "a", q: "Ile firma A płaci za godzinę?", jedn: "zł", wynik: 30, pomoc: "2700 ÷ 90", ok: "To mniej niż najniższa stawka, czyli niezgodnie z prawem. Sama kwota 2700 zł tego nie pokazuje." },
          { key: "b", q: "Ile Kuba zarobi w firmie B?", jedn: "zł brutto", wynik: 2520, pomoc: "36 × 70", ok: "180 zł mniej niż w A, ale o 20 godzin pracy mniej." },
        ] },
      { kind: "karty", key: "cv", tab: "CV", points: 7, z: {
        title: "Które zdanie do CV?", intro: "Ogłoszenie: „Pomocnik elektryka. Potrzebne: czytanie prostych schematów, punktualność, chęć do nauki”. Do każdej części CV wybierzcie najlepszą wersję.", opcje: [], bad: "",
        koniec: "Dobre CV mieści się na jednej stronie, pasuje do ogłoszenia i nie zawiera niczego, czego nie da się potwierdzić.",
        karty: [
          { q: "Dane na górze", good: "b", ok: "Tyle wystarczy, żeby się skontaktować.", opcje: [
            { id: "a", label: "Imię, nazwisko, PESEL, stan cywilny, telefon", bad: "PESEL i stan cywilny nie są potrzebne do rekrutacji. Nie podawajcie ich." },
            { id: "b", label: "Imię, nazwisko, telefon, e-mail z nazwiskiem" },
            { id: "c", label: "Imię, nazwisko, e-mail: krol.imprez@…", bad: "Telefon warto dodać, a adres e-mail lepiej założyć zwykły." } ] },
          { q: "Doświadczenie", good: "c", ok: "Wiadomo, co, gdzie i ile. To da się sprawdzić.", opcje: [
            { id: "a", label: "Brak doświadczenia", bad: "Na pewno coś jest: praktyki, pomoc sąsiadowi, projekt w szkole." },
            { id: "b", label: "Duże doświadczenie w elektryce, w wielu różnych miejscach i zadaniach", bad: "Duże, czyli jakie? Na rozmowie padnie to pytanie." },
            { id: "c", label: "Praktyki 4 tygodnie: wymiana 30 gniazdek pod okiem majstra" } ] },
          { q: "Umiejętności", good: "a", ok: "Pasuje do ogłoszenia i widać poziom.", opcje: [
            { id: "a", label: "Czytam proste schematy, umiem podłączyć gniazdko" },
            { id: "b", label: "Jestem kreatywny, ambitny, odporny na stres i szybko się uczę", bad: "To może napisać każdy. Gdzie jest dowód?" },
            { id: "c", label: "Gry, filmy, podróże", bad: "To zainteresowania. Można je dopisać na końcu, ale nie zastąpią umiejętności." } ] },
          { q: "Pierwsze zdanie wiadomości do firmy", good: "b", ok: "Wiadomo, o które ogłoszenie chodzi i co Kuba już umie.", opcje: [
            { id: "a", label: "Dzień dobry, przesyłam CV.", bad: "Grzecznie, ale nie wiadomo, dlaczego mieliby je otworzyć." },
            { id: "b", label: "Zgłaszam się na pomocnika elektryka. Na praktykach montowałem gniazdka i chcę to robić dalej." },
            { id: "c", label: "Zawsze marzyłem o pracy w tak wspaniałej firmie.", bad: "Brzmi jak do wszystkich. Co konkretnie Kuba wnosi?" } ] },
        ] } },
      { kind: "wybor", key: "wszuka", tab: "Decyzja", title: "Jak Kuba szuka pracy?", sytuacja: "Ma dwa wolne wieczory. W okolicy jest około czterdziestu ogłoszeń, z czego pięć pasuje do elektryki.",
        opcje: [{ id: "duzo", label: "To samo CV na 40 ogłoszeń", opis: "Im więcej wysłanych, tym większa szansa." }, { id: "piec", label: "Pięć zgłoszeń, każde dopasowane", opis: "Dwa wieczory poprawiania zdań." }, { id: "jedno", label: "Jedno, do wymarzonej firmy", opis: "Całą energię w jedno miejsce. Potem czeka." }] },
    ],
  }),
  l({
    n: 3, title: "Rozmowa o pracę",
    mission: "Sprawdźcie, o co wolno pytać na rozmowie, przećwiczcie odpowiedzi na głos i zdecydujcie, co Kuba powie o pieniądzach.",
    why: "Rozmowa działa w obie strony: firma wybiera osobę, a osoba wybiera firmę. Trochę ćwiczeń zmniejsza stres.",
    prepare: "Rzutnik, jeden komputer na zespół, karta pracy i bilet dla każdej osoby, stoper.",
    steps: [
      S(7, "Start", "Wyświetl tablicę." + POWTORKA),
      S(6, "O co wolno pytać", "Zespoły oceniają sześć pytań pracodawcy."),
      S(5, "Dobre odpowiedzi", "Zespoły wybierają najlepsze odpowiedzi i informacje zwrotne."),
      S(15, "Minuta o sobie", "W parach: jedna osoba mówi przez 60 sekund, druga podaje jedną mocną stronę i jedną rzecz do zmiany. Potem ta sama osoba mówi drugi raz, już z poprawką. Zamiana. Kto nie chce mówić o sobie, mówi jako Kuba.", "Uwaga ma dotyczyć tego, co ktoś powiedział, a nie tego, jaki jest. I musi być do poprawienia w minutę."),
      S(3, "Decyzja", "Zespoły wybierają odpowiedź na pytanie o pieniądze."),
      S(4, "Co z tego wyszło", "Zakończ rundę. Zapytaj, co zmieniło się między pierwszą a drugą próbą."),
      BILET(5),
    ],
    stuck: "Odpowiedź układajcie w trzech zdaniach: jaka była sytuacja, co Kuba zrobił, co z tego wyszło.",
    summary: "Jaka uwaga najbardziej pomogła Wam w drugiej próbie?",
    podstawa: ["P V.7", "P V.8"], czesciowo: ["P V.9"],
    kroki: [
      { kind: "karty", key: "pytania", tab: "Pytania", points: 9, z: {
        title: "Czy pracodawca może o to zapytać?", intro: "Sześć pytań z różnych rozmów.",
        opcje: [{ id: "tak", label: "Może" }, { id: "nie", label: "Nie powinien" }],
        bad: "Czy odpowiedź jest potrzebna, żeby ocenić, czy ktoś umie tę pracę?",
        koniec: "Na niedozwolone pytanie można spokojnie odpowiedzieć: „To nie ma związku z tą pracą. Chętnie opowiem o moich umiejętnościach”.",
        karty: [
          { q: "„Jakie prace elektryczne Pan już wykonywał?”", good: "tak", ok: "Dotyczy umiejętności potrzebnych na tym stanowisku." },
          { q: "„Czy planuje Pani dzieci?”", good: "nie", ok: "To sprawa prywatna. Pytanie może być dyskryminacją." },
          { q: "„Ile zarabiał Pan w poprzedniej firmie?”", good: "nie", ok: "Kodeks pracy wprost tego zabrania." },
          { q: "„Od kiedy może Pan zacząć?”", good: "tak", ok: "Zwykłe pytanie o termin." },
          { q: "„Jakiego jest Pani wyznania?”", good: "nie", ok: "Wyznanie nie wpływa na to, jak ktoś pracuje." },
          { q: "„Proszę opowiedzieć o sytuacji, w której coś się nie udało”.", good: "tak", ok: "Sprawdza, czy ktoś umie uczyć się na błędach." },
        ] } },
      { kind: "karty", key: "odpowiedzi", tab: "Odpowiedzi", points: 8, z: {
        title: "Co powiedzieć?", intro: "Wybierzcie odpowiedź, która najlepiej pomoże.", opcje: [], bad: "",
        koniec: "Dobra odpowiedź ma przykład. Dobra uwaga mówi, co konkretnie zmienić.",
        karty: [
          { q: "„Proszę powiedzieć coś o sobie”.", good: "b", ok: "Krótko, na temat i z przykładem.", opcje: [
            { id: "a", label: "Mam 18 lat, siostrę i psa. Lubię dobre jedzenie.", bad: "Miło, ale firma dalej nie wie, dlaczego ma Kubę zatrudnić." },
            { id: "b", label: "Kończę szkołę. Na praktykach montowałem gniazdka i teraz robię kurs, bo chcę zostać elektrykiem." },
            { id: "c", label: "Wszystko jest w CV.", bad: "To zamyka rozmowę. Trzeba dać powód, żeby pytali dalej." } ] },
          { q: "„Kiedy coś się Panu nie udało?”", good: "c", ok: "Sytuacja, działanie, wniosek. Widać, że czegoś się nauczył.", opcje: [
            { id: "a", label: "Nic takiego nie pamiętam.", bad: "Każdemu coś się nie udało. Brzmi, jakby Kuba coś ukrywał." },
            { id: "b", label: "To była wina majstra.", bad: "Może i tak, ale firma pomyśli, że następnym razem winna będzie ona." },
            { id: "c", label: "Źle opisałem przewody i trzeba było zacząć od nowa. Teraz oznaczam je od razu." } ] },
          { q: "„Czy ma Pan do nas pytania?”", good: "a", ok: "Pytanie pokazuje, że Kubie zależy, i daje mu ważne informacje.", opcje: [
            { id: "a", label: "Tak. Jak wygląda pierwszy miesiąc i kto będzie mnie uczył?" },
            { id: "b", label: "Nie, wszystko jasne.", bad: "Szkoda okazji. Kuba też wybiera tę firmę." },
            { id: "c", label: "Kiedy najwcześniej można wziąć urlop?", bad: "To ważne, ale lepiej zapytać po ustaleniu warunków." } ] },
          { q: "Kolega ćwiczył z Kubą rozmowę. Która uwaga pomoże najbardziej?", good: "b", ok: "Mówi, co było dobre, co zmienić i jak.", opcje: [
            { id: "a", label: "Było super!", bad: "Miłe, ale Kuba nie wie, co powtórzyć, a co zmienić." },
            { id: "b", label: "Przykład z gniazdkami był dobry. Powiedz go na początku, a nie na końcu." },
            { id: "c", label: "Jesteś za mało pewny siebie.", bad: "To ocena osoby. Co konkretnie ma zrobić inaczej?" } ] },
        ] } },
      { kind: "wybor", key: "wstawka", tab: "Decyzja", title: "Ile chce Pan zarabiać?", sytuacja: "Ogłoszenie mówiło: 35–38 zł brutto za godzinę. Kuba ma praktyki i jest w trakcie kursu.",
        opcje: [{ id: "obojetne", label: "„Obojętnie, zależy mi na pracy”", opis: "Byle się nie zraziły." }, { id: "widelki", label: "„37 zł. Mam praktyki i kończę kurs”", opis: "Kwota z ogłoszenia i powód." }, { id: "duzo", label: "„Co najmniej 60 zł”", opis: "Najwyżej zejdziemy w dół." }] },
    ],
  }),
  l({
    n: 4, title: "Umowa i prawa",
    mission: "Sprawdźcie, co wolno w pracy, a czego nie, porównajcie etat z własną firmą i wybierzcie umowę dla Kuby.",
    why: "Umowę podpisuje się w minutę, a działa miesiącami. Kto zna swoje prawa, rzadziej musi się o nie kłócić.",
    prepare: "Rzutnik, jeden komputer i kalkulator na zespół, karta dla każdego zespołu, bilety dla każdej osoby (3 na stronie).",
    steps: [
      S(7, "Start", "Wyświetl tablicę." + POWTORKA),
      S(9, "Wolno czy nie", "Zespoły oceniają siedem sytuacji. Przy każdej złamanej zasadzie zapytaj: kto na tym traci i co może zrobić.", "Prawo działa w obie strony. Pracownik też może złamać zasady."),
      S(5, "Etat czy własna firma", "Zespoły dopasowują cechy."),
      S(7, "Faktura to nie pensja", "Zespoły liczą dobry i słaby miesiąc na własnej firmie."),
      S(5, "Decyzja", "Zespoły wybierają umowę."),
      S(7, "Co z tego wyszło", "Zakończ rundę. Zespoły czytają, jak Kubie poszło przez cztery lekcje. Każda osoba zapisuje na kartce, od czego zacznie w tym miesiącu."),
      BILET(5),
    ],
    stuck: "Zadajcie trzy pytania: kto mówi, kiedy i gdzie pracować? Kto płaci w chorobie? Kto ponosi stratę, gdy nie ma zleceń?",
    summary: "Kiedy własna firma jest lepsza od etatu, a kiedy to tylko sposób na obejście przepisów?",
    podstawa: ["P V.9", "P V.10", "P V.11"], czesciowo: [],
    kroki: [
      { kind: "karty", key: "prawa", tab: "Prawa", points: 8, z: {
        title: "Wolno czy nie?", intro: "Siedem sytuacji z różnych firm.",
        opcje: [{ id: "tak", label: "Zgodnie z zasadami" }, { id: "nie", label: "Złamana zasada" }],
        bad: "Zastanówcie się, kto na tym traci i czy zgodziłby się, gdyby miał wybór.",
        koniec: "Bezpłatnie pomaga Państwowa Inspekcja Pracy. Warto zbierać dowody: wiadomości, grafiki, zdjęcia.",
        karty: [
          { q: "Szesnastolatka jest zatrudniona w wakacje i pracuje w barze do północy.", good: "nie", ok: "Pracownik przed 18. urodzinami nie może pracować w nocy ani w nadgodzinach." },
          { q: "Szef mówi: „Zacznij dziś, umowę podpiszemy za miesiąc”.", good: "nie", ok: "Umowa albo pisemne potwierdzenie warunków musi być przed rozpoczęciem pracy." },
          { q: "Kierowniczka spokojnie mówi na osobności, co było zrobione źle, i pokazuje, jak to poprawić.", good: "tak", ok: "Uzasadniona krytyka we właściwej formie nie jest mobbingiem." },
          { q: "Brygadzista od miesięcy codziennie wyśmiewa tę samą osobę przy wszystkich.", good: "nie", ok: "Gdy ktoś długo i często dokucza tej samej osobie, to mobbing. Skutki: ktoś choruje, ludzie odchodzą, a firma może zapłacić odszkodowanie." },
          { q: "Pracownik zabiera do domu narzędzia firmy i sprzedaje je w internecie.", good: "nie", ok: "To kradzież. Grozi zwolnienie bez wypowiedzenia i sprawa karna, a reszta zespołu traci zaufanie." },
          { q: "Pracownica po ośmiu miesiącach dostaje wypowiedzenie i pracuje jeszcze miesiąc.", good: "tak", ok: "Po co najmniej pół roku okres wypowiedzenia wynosi miesiąc, a po trzech latach trzy miesiące." },
          { q: "Kelner stłukł talerz. Szefowa bez pytania odejmuje mu 300 zł z pensji.", good: "nie", ok: "Takie potrącenie wymaga pisemnej zgody pracownika." },
        ] } },
      { kind: "karty", key: "formy", tab: "Etat czy firma", points: 4, z: {
        title: "Etat czy własna firma?", intro: "Do czego pasuje to zdanie?",
        opcje: [{ id: "etat", label: "Umowa o pracę" }, { id: "firma", label: "Własna firma" }],
        bad: "Kto decyduje i kto ponosi ryzyko?",
        koniec: "Etat daje spokój i ochronę. Firma daje swobodę i ryzyko. Wiele osób próbuje w życiu obu.",
        karty: [
          { q: "Mam co najmniej 20 dni płatnego urlopu w roku.", good: "etat", ok: "To przy pełnym etacie. Po 10 latach, wliczając część lat nauki, urlop wynosi 26 dni." },
          { q: "Sam wybieram klientów, godziny i ceny.", good: "firma", ok: "To największa zaleta. Trzeba jednak samemu znaleźć tych klientów." },
          { q: "Składki i podatek opłacam sam, a za spóźnienie płacę odsetki.", good: "firma", ok: "Albo robi to za opłatą księgowa. Odpowiada i tak właściciel." },
          { q: "Gdy firma ma słaby miesiąc, i tak dostaję pensję.", good: "etat", ok: "Ryzyko ponosi pracodawca. Za to dobry miesiąc też jest głównie jego." },
        ] } },
      { kind: "licz", key: "faktura", tab: "Obliczenie", points: 5, title: "45 zł za godzinę: dużo czy mało?",
        intro: "Firma proponuje Kubie: „Załóż działalność, a dostaniesz 45 zł za godzinę zamiast 37”. Kwoty składek i kosztów są przykładowe.",
        dane: [["Zwykły miesiąc", "160 godzin"], ["Składki, księgowa, ubezpieczenie, telefon", "2000 zł miesięcznie, także gdy nie ma pracy"], ["Miesiąc z dwoma tygodniami choroby", "80 godzin"]],
        pola: [
          { key: "dobry", q: "Ile zostaje w zwykłym miesiącu po opłaceniu 2000 zł?", jedn: "zł", wynik: 5200, pomoc: "45 × 160 = 7200. Potem 7200 − 2000.", ok: "Po podatku około 4880 zł. Na etacie za 37 zł byłoby około 4650 zł na rękę, więc w dobrym miesiącu firma daje więcej. Sprawdźcie teraz słaby." },
          { key: "slaby", q: "A ile w miesiącu z chorobą?", jedn: "zł", wynik: 1600, pomoc: "45 × 80 = 3600. Potem 3600 − 2000.", ok: "Na etacie za czas choroby należy się zwykle 80% pensji. Ulga dla młodych też nie obejmuje własnej firmy." },
        ] },
      { kind: "wybor", key: "wumowa", tab: "Decyzja", title: "Którą umowę podpisuje Kuba?", sytuacja: "Ta sama firma, to samo miejsce, codziennie 7–15 pod okiem majstra. Kuba zaczyna w lipcu, po szkole.",
        opcje: [{ id: "etat", label: "Umowa o pracę na okres próbny, 3 miesiące", opis: "Składki, urlop, wypowiedzenie." }, { id: "zlecenie", label: "Umowa zlecenie", opis: "Szef mówi: „Dostaniesz trochę więcej, a reszta bez zmian”." }, { id: "b2b", label: "Własna działalność i faktury", opis: "45 zł za godzinę." }] },
    ],
  }),
];

const linie = (label: string, lines: number) => ({ label, lines });
export const MATERIALY_R: Record<string, Material> = {
  r1: {
    cel: { cel: "zapisać cel zawodowy, który da się sprawdzić, i pierwszy krok", udane: "Wasz cel ma termin i zależy od Was" },
    szybcy: "Kuba nie zdał egzaminu za pierwszym razem. Ułóżcie mu plan na następny miesiąc.",
    bilety: [
      { q: "Popraw cel: „Znajdę dobrą pracę”.", klucz: "Musi być konkret, liczba, termin i działanie zależne ode mnie, np. „Do 30 kwietnia wyślę pięć zgłoszeń do warsztatów w okolicy”." },
      { q: "Ktoś pisze o sobie „umiem pracować w zespole”. Dopisz zdanie, które to potwierdza.", klucz: "Dowolny konkretny fakt: co, z kim i z jakim skutkiem." },
    ],
    karta: { osobista: true, intro: "Ta kartka jest tylko dla Ciebie. Nikt jej nie zbiera.", table: { head: ["Co umiem", "Dowód: co zrobiłam albo zrobiłem", "Kto tego szuka w okolicy?"], rows: ["1.", "2.", "3."] }, rows: [linie("Mój cel na pół roku (co, ile, do kiedy)", 2), linie("Na co muszę zostawić czas w życiu prywatnym?", 1), linie("Moja nauka: trzy kroki i terminy", 3), linie("Najpierw sprawdzę (rozmowa, dzień próbny, drzwi otwarte)", 1)] },
    prosto: "Wybierzcie drogę dla Kuby. Potem zapiszcie swój pierwszy krok.",
    slownik: [["Kompetencja", "Coś, co wiecie i umiecie zrobić."], ["SMART", "Cel konkretny, z liczbą, możliwy, ważny i z terminem."], ["Kwalifikacje", "Umiejętności potwierdzone dokumentem."], ["Barometr zawodów", "Prognoza, gdzie brakuje pracowników, a gdzie pracy."]],
  },
  r2: {
    cel: { cel: "ocenić ogłoszenie i napisać o sobie zdanie z dowodem", udane: "w Waszym CV każde zdanie da się potwierdzić" },
    szybcy: "Napiszcie ogłoszenie o pracę, na które sami chcielibyście odpowiedzieć. Co musi w nim być?",
    bilety: [
      { q: "Podaj dwie rzeczy w ogłoszeniu, po których nie wyślesz zgłoszenia.", klucz: "Np. opłata z góry, prośba o skan dowodu lub dostęp do konta, brak nazwy firmy, wymóg płci lub wieku." },
      { q: "Oferta: 3200 zł brutto za 100 godzin zlecenia. Najniższa stawka to 32,30 zł. Czy jest zgodna z prawem?", klucz: "3200 ÷ 100 = 32 zł. Mniej niż 32,30, więc nie." },
    ],
    karta: { osobista: true, intro: "Szkic własnego CV. Zostaje u Ciebie.", rows: [linie("Dane do kontaktu: tylko imię, telefon i e-mail, który wpiszę do prawdziwego CV", 1), linie("Jakiej pracy szukam?", 1), linie("Doświadczenie 1: co, gdzie, ile, z jakim skutkiem", 2), linie("Doświadczenie 2 (może być z domu, szkoły albo sportu)", 2), linie("Umiejętności, które mogę pokazać", 2), linie("Pierwsze zdanie wiadomości do firmy", 2)] },
    prosto: "Znajdźcie podejrzane ogłoszenia. Wybierzcie dobre zdania do CV.",
    slownik: [["CV", "Jedna strona o tym, co umiecie i co zrobiliście."], ["Brutto", "Przed odjęciem składek i podatku."], ["Umowa zlecenie", "Umowa o wykonywanie zadań. Ma najniższą stawkę za godzinę, ale nie daje urlopu z Kodeksu pracy."], ["Osoba bezrobotna", "Nie ma pracy, szuka jej i zwykle jest zapisana w urzędzie pracy."]],
  },
  r3: {
    cel: { cel: "powiedzieć o sobie w minutę i poprawić się po uwadze", udane: "druga próba jest lepsza od pierwszej i umiecie powiedzieć dlaczego" },
    szybcy: "Przygotujcie trzy pytania, które Kuba zada firmie, żeby sprawdzić, czy warto tam pracować.",
    bilety: [
      { q: "Na rozmowie pada pytanie: „Czy planuje Pani ślub?”. Co można odpowiedzieć?", klucz: "Spokojna odmowa i powrót do umiejętności, np. „To sprawa prywatna. Chętnie opowiem o doświadczeniu”." },
      { q: "Popraw uwagę: „Słabo wypadłeś”.", klucz: "Musi mówić o zachowaniu i o tym, co zmienić, np. „Mówiłeś bardzo szybko. Zrób przerwę po każdym zdaniu”." },
    ],
    karta: { osobista: true, intro: "Minuta o sobie: kim jestem, przykład, czego szukam.", rows: [linie("Kim jestem (jedno zdanie)", 1), linie("Mój przykład: sytuacja, co zrobiłam albo zrobiłem, co wyszło", 3), linie("Czego szukam", 1), linie("Uwaga od drugiej osoby: co działa", 1), linie("Uwaga od drugiej osoby: co zmienić", 1), linie("Co zmieniam w drugiej próbie", 1)] },
    prosto: "Sprawdźcie, o co wolno pytać. Przećwiczcie minutę o sobie.",
    slownik: [["Autoprezentacja", "Krótkie przedstawienie siebie."], ["Informacja zwrotna", "Uwaga, która mówi, co działa i co zmienić."], ["Dyskryminacja", "Gorsze traktowanie, na przykład z powodu płci, wieku albo wyznania."], ["Widełki", "Najniższa i najwyższa proponowana pensja."]],
  },
  r4: {
    cel: { cel: "rozpoznać złamane prawo w pracy i porównać etat z własną firmą", udane: "umiecie powiedzieć, kto ponosi ryzyko w każdej umowie" },
    szybcy: "Firma daje Kubie tylko 100 godzin w miesiącu. Ile zostanie po opłaceniu 2000 zł? (45 × 100 − 2000 = 2500 zł przed podatkiem).",
    bilety: [
      { q: "Podaj po jednej zalecie etatu i własnej firmy.", klucz: "Etat: np. płatny urlop, ochrona, stała pensja. Firma: np. wybór klientów i godzin, własna cena." },
      { q: "Siedemnastoletni pracownik dostaje nocną zmianę. Czy to zgodne z prawem? Gdzie można to zgłosić?", klucz: "Nie. Młodocianych nie wolno zatrudniać w nocy. Państwowa Inspekcja Pracy, także rodzic lub szkoła mogą pomóc." },
    ],
    karta: { intro: "Czytajcie umowę od końca: kiedy i jak można ją zakończyć?", table: { head: ["", "Umowa o pracę", "Własna firma"], rows: ["Urlop i choroba", "Kto płaci składki?", "Kto decyduje o godzinach?", "Kto ponosi stratę?", "Największa zaleta"] }, rows: [linie("Obliczenie: zwykły miesiąc i miesiąc z chorobą", 3), linie("Kiedy ktoś łamie prawo: co robię najpierw?", 2), linie("Pytanie, które zadamy przed podpisaniem umowy", 1)], moje: [linie("Co zrobię w tym miesiącu?", 1)] },
    prosto: "Sprawdźcie, co wolno w pracy. Wybierzcie umowę dla Kuby.",
    slownik: [["Umowa o pracę", "Etat. Daje urlop, ochronę i wypowiedzenie."], ["Okres wypowiedzenia", "Czas od wypowiedzenia umowy do jej końca."], ["Młodociany", "Pracownik, który ma skończone 15 lat, a nie ma 18."], ["Mobbing", "Uporczywe nękanie w pracy."], ["Samozatrudnienie", "Własna, jednoosobowa firma."]],
  },
};

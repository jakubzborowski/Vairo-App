/**
 * Prostsze wersje zdań gry „Nasza firma”. Klucz to oryginał z ekranu.
 * Sens i liczby muszą zostać takie same. Pilnuje tego tests/latwe.test.ts.
 */
export const LATWE: Record<string, string> = {
  // karty „dopasuj”
  "Pomyślcie, po czym klient pozna, że to Wy, a nie konkurencja.": "Po czym klient pozna, że to Wasza firma?",
  "Chodzi o wygląd rzeczy, a nie o nazwę ani o działanie.": "Tu ważne jest, jak rzecz wygląda.",
  "Szukamy zdjęcia z licencją, która na to pozwala, albo robimy własne": "Robimy własne zdjęcie albo bierzemy takie, które wolno użyć",
  "Zadajcie dwa pytania: kto na tym zyska i czy można o tym powiedzieć na głos?": "Kto na tym zyska? Czy można o tym powiedzieć wszystkim?",
  "Dostawca obiecuje osobie od zakupów 1000 zł do ręki, jeśli wybierze jego ofertę.": "Dostawca mówi pracownikowi: „Kup u mnie, a dam Ci 1000 zł do ręki”.",
  "Hurtownia obiecuje osobie z warsztatu 1000 zł do ręki, jeśli będzie zamawiać tylko u niej.": "Hurtownia mówi osobie z warsztatu: „Zamawiaj tylko u nas, a dam Ci 1000 zł do ręki”.",
  "Osoba z kierownictwa dostaje telefon od wykonawcy i przymyka oko na złą robotę.": "Szefowa dostaje w prezencie telefon. Potem udaje, że nie widzi źle zrobionej pracy.",
  "Pomyślcie, czego ta osoba albo instytucja będzie od Was chcieć za rok.": "Czego ta osoba albo bank będzie chcieć od Was za rok?",
  "Zapytajcie: czy to dzieje się przed pracą, w trakcie, czy po niej?": "Kiedy to się dzieje? Przed pracą, w czasie pracy czy po pracy?",
  // rozmowy i testy
  "W sumie najgorsze było to, że nie wiedziałam, co w ogóle przegapiłam.": "Najgorsze było to, że nie wiedziałam, co mnie ominęło.",
  "Poproście o załatwienie jednej sprawy za pomocą prototypu. Sprawdzicie, czy jest zrozumiały. Nie dowiecie się jeszcze, czy ktoś zapłaci.": "Dajcie komuś jedno zadanie do zrobienia z prototypem. Zobaczycie, czy go rozumie. Nie wiecie jeszcze, czy zapłaci.",
  "Zapytajcie, kto umówi się z Wami na próbę w konkretnym dniu. Umówiony termin znaczy więcej niż pochwała.": "Zapytajcie, kto przyjdzie na próbę w wybranym dniu. Umówiona data mówi więcej niż miłe słowa.",
  "To Ola, wymyślona uczennica drugiej klasy. Ktoś chce zrobić aplikację z notatkami dla osób po chorobie. W każdej parze wybierzcie pytanie, z którego dowiecie się prawdy.": "To Ola. Jest zmyślona i chodzi do drugiej klasy. Ktoś chce zrobić aplikację z notatkami dla chorych uczniów. Są dwa pytania. Wybierzcie to, które pokaże prawdę.",
  "Wpiszcie pytanie, które chcecie zadać. Program szuka słów, które zwykle psują rozmowę. Pytanie poprawiacie sami. Nic się tu nie zapisuje.": "Wpiszcie swoje pytanie. Program sprawdzi, czy nie ma w nim słów, które psują rozmowę. Poprawiacie sami. Nic się tu nie zapisuje.",
  "Nie widać typowych pułapek. Wypróbujcie je na prawdziwej osobie.": "Pytanie wygląda dobrze. Zadajcie je komuś.",
  "Nie pytajcie o zdrowie, pieniądze w rodzinie ani sprawy, o których ktoś nie chce mówić. Nie zapisujcie nic, po czym można poznać rozmówcę.": "Nie pytajcie o zdrowie ani o pieniądze w domu. Nie piszcie, z kim była rozmowa.",
  "Każdy pomysł stoi na kilku założeniach. Znajdźcie to, bez którego cały się przewróci. Właśnie je sprawdzicie w następnej rundzie.": "W co wierzycie, choć tego nie sprawdziliście? Wybierzcie najważniejszą rzecz. Jeśli to nieprawda, pomysł nie zadziała. Sprawdzicie to w następnej rundzie.",
  "Kliknijcie, żeby dodać. Potrzebne są co najmniej 4, w tym 2 z Waszym tekstem.": "Kliknijcie klocek, żeby go dodać. Dodajcie co najmniej 4. W dwóch wpiszcie swój tekst.",
  "Rozmowy z rundy 2 też są na wadze. Deklaracje ważą najmniej, a to, co ktoś naprawdę zrobił, najwięcej. Trzy czy pięć osób to wskazówka, a nie badanie całego rynku.": "Na wadze są też rozmowy z rundy 2. Obietnice ważą mało. Najwięcej waży to, co ktoś naprawdę zrobił. Kilka osób to dopiero wskazówka.",
  "Trzy osoby chcą Was zagiąć. Odpowiedzcie uczciwie: „Jeszcze nie wiemy” jest tak samo dobre jak „Mamy dowód”, jeśli to prawda.": "Trzy osoby zadają trudne pytania. Odpowiedzcie szczerze. „Jeszcze nie wiemy” to też dobra odpowiedź.",
  "Wasza własna granica mówi co innego. Możecie tak zdecydować, ale wyjaśnijcie dlaczego.": "Wcześniej ustaliliście inną granicę. Możecie tak wybrać. Napiszcie jednak, dlaczego.",
  // prezentacja i karteczki
  "Przeciągnijcie numery na mapę albo ustawcie je suwakami.": "Przesuńcie numery na mapę. Możecie też użyć suwaków.",
  "Przeciągnijcie slajdy albo użyjcie strzałek. Do każdego dopiszcie jedno zdanie, które powiecie na głos.": "Ustawcie slajdy w dobrej kolejności. Do każdego napiszcie jedno zdanie. Powiecie je na głos.",
  "Nie macie żadnego dowodu. Skąd publiczność ma wiedzieć, że to prawda?": "Brakuje dowodu. Skąd ludzie mają wiedzieć, że to prawda?",
  // rynek
  "Wybierzcie najbliższy Waszemu pomysłowi albo zawodowi. Zasady są równe, różni się skala: mało drogich napraw albo dużo tanich rachunków. Potem typu nie da się zmienić.": "Wybierzcie firmę podobną do Waszego pomysłu. Zasady są dla wszystkich takie same. Potem nie da się tego zmienić.",
  "Kilku klientów dostało coś z wadą, ale jeszcze tego nie zauważyli. Mają prawo do reklamacji. Przy rzeczach klient może żądać naprawy albo wymiany. Gdy to się nie uda, może żądać obniżki ceny albo zwrotu pieniędzy. Przy usługach i aplikacjach zasady są trochę inne, ale reklamować też można.": "Kilku klientów dostało zepsutą rzecz. Jeszcze o tym nie wiedzą. Mogą złożyć reklamację. Najpierw proszą o naprawę albo wymianę. Gdy to się nie uda, mogą chcieć niższej ceny albo zwrotu pieniędzy.",
  "Portal wykrył oszustwo i usunął opinie. Kupowanie fałszywych opinii jest w Polsce zakazane, a firmie grozi za to kara. Opinia mocno spadła.": "Portal odkrył oszustwo i usunął opinie. W Polsce nie wolno kupować fałszywych opinii. Firma może dostać karę. Klienci mniej Wam ufają.",
  "Nowy dostawca jest o 20% tańszy, ale nie chce powiedzieć, w jakich warunkach pracują jego ludzie. Odpowiedzialna firma pyta też, komu szkodzi jej oszczędność.": "Nowy dostawca jest tańszy o 20%. Nie chce jednak powiedzieć, jak pracują jego ludzie. Zapytajcie siebie: czy ktoś przez to cierpi?",
  "Docierają daleko. Najlepiej działa to, co widać w kilka sekund i da się kupić przez internet.": "Widzi je dużo osób. Dobre dla rzeczy, które łatwo pokazać i kupić w internecie.",
  "Klientów na rynku jest o połowę więcej. Sprawdźcie, czy zdążycie ich obsłużyć.": "Przyjdzie o połowę więcej klientów. Czy macie dość ludzi, żeby ich obsłużyć?",
  "Koszt jednej sprzedaży rośnie o połowę. Policzcie, ile teraz zostaje z jednej sprzedaży.": "Towar jest droższy o połowę. Policzcie, ile teraz zostaje z jednej sprzedaży.",
  "Ludzie chętniej zauważają takie firmy. Reklama działa w tym miesiącu prawie dwa razy mocniej.": "O takich firmach jest teraz głośno. Reklama działa prawie dwa razy mocniej.",
  "W tym miesiącu płacicie za nadgodziny i zastępstwa. Jedna osoba kosztuje o 30% więcej.": "Trudno znaleźć ludzi. W tym miesiącu jedna osoba kosztuje o 30% więcej.",
  "To uproszczona gra. W prawdziwej firmie jest jeszcze VAT, podatek i składki ZUS właściciela. Nie da się zatrudnić ani zwolnić kogoś na jeden miesiąc, bo obowiązuje okres wypowiedzenia. Zespół założycieli pracuje w grze za darmo. Wszyscy płacą od razu. Reklama i cena działają tu zawsze według tego samego wzoru, a w życiu trzeba to sprawdzić.": "Gra jest prostsza niż życie. Prawdziwa firma płaci jeszcze VAT, podatek i składki. Nie można zatrudnić kogoś tylko na miesiąc, a potem od razu zwolnić. Wy w grze pracujecie za darmo. Reklama i cena działają tu zawsze tak samo. W życiu trzeba to sprawdzić.",
  "Macie dług. Gra dolicza 1% miesięcznie, czyli około 12% rocznie. Prawdziwy bank mógłby odmówić pożyczki.": "Macie dług. Co miesiąc rośnie o 1%. Prawdziwy bank mógłby nie dać Wam pieniędzy.",
  "Zespoły, które zebrały więcej dowodów w rundach 1–4, widzą dokładniejszą prognozę.": "Kto zebrał więcej dowodów w rundach 1–4, ma lepszą prognozę.",
  // misje
  "Wystawcie próbną cenę. Zobaczycie, ilu osobom by odpowiadała i ile zostałoby Wam po zapłaceniu za towar, ludzi i czynsz. Wybierzcie też taką, która wydaje się za wysoka.": "Sprawdźcie trzy ceny. Przy każdej zobaczycie, ilu będzie klientów i ile pieniędzy zostanie. Jedna cena niech będzie za wysoka.",
  "Złóżcie cel firmy na sześć miesięcy. Dobry cel przechodzi pięć prób. Ich pierwsze litery tworzą słowo SMART.": "Ułóżcie cel na sześć miesięcy. Dobry cel przechodzi pięć prób: S, M, A, R i T.",
  "Weźcie liczby z poprzedniego miesiąca. Kto policzy próg, dostanie dokładniejszą prognozę.": "Użyjcie liczb z zeszłego miesiąca. Za dobry wynik dostaniecie lepszą prognozę.",
  "W tym miesiącu może się coś wydarzyć. Pomnóżcie szansę przez stratę i porównajcie z ceną zabezpieczenia. Możecie kupić jedno, wszystkie albo żadne. Szansa × strata to średnia, a nie to, co naprawdę zapłacicie. Droższe zabezpieczenie też może mieć sens, jeśli taka strata zamknęłaby firmę.": "W tym miesiącu może się stać coś złego. Policzcie: szansa × strata. Porównajcie wynik z ceną ochrony. Możecie kupić jedną, wszystkie albo żadnej. Gdy strata mogłaby zamknąć firmę, warto zapłacić więcej.",
  "Ten sam budżet w jednym miejscu daje więcej klientów, a w innym mniej. Pomyślcie, gdzie bywają ludzie, z którymi rozmawialiście. Wybór zostaje z Wami do końca gry.": "Gdzie bywają Wasi klienci? Dobre miejsce daje więcej klientów za te same pieniądze. Wybór zostaje do końca gry.",
  // wyniki miesiąca
  "Nie zapisaliście decyzji. Gra powtórzyła poprzednie ustawienia, ale za ten miesiąc nie ma punktów.": "Nie było Waszej decyzji. Gra wzięła starą. Za ten miesiąc nie ma punktów.",
  "Dobrą decyzję o ryzyku poznaje się po obliczeniach, a nie po tym, czy wypadek się zdarzył.": "Decyzja jest dobra, gdy dobrze ją policzyliście. Nawet jeśli nic się nie stało.",
  "Płacicie za osoby, które nie mają co robić. Zdobądźcie więcej klientów albo zmniejszcie zespół.": "Macie za dużo ludzi i za mało klientów. Zmieńcie jedno albo drugie.",
  "Cena jest dużo wyższa niż na rynku. Klientów jest mniej, ale każdy zostawia więcej. Sprawdźcie, czy trochę niższa cena dałaby większy zysk.": "Macie wysoką cenę. Klientów jest mało, ale każdy płaci dużo. Czy trochę niższa cena dałaby większy zysk?",
  "Koszty są wyższe niż przychód. Policzcie, ile musicie sprzedać, żeby wyjść na zero.": "Wydaliście więcej, niż zarobiliście. Policzcie, ile trzeba sprzedać, żeby nie tracić.",
  "Firma zarabia. Zmieniajcie po jednej rzeczy naraz, wtedy zobaczycie, co naprawdę działa.": "Firma zarabia. Zmieniajcie tylko jedną rzecz naraz. Wtedy widać, co działa.",
};

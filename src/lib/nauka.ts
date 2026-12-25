/**
 * „Co warto zapamiętać”: jedna strona do każdej lekcji, do powtórki w domu
 * albo na początku następnej lekcji. Pytania są inne niż na biletach wyjścia,
 * bo ta strona jest publiczna i zawiera odpowiedzi. Klucz: adres lekcji.
 */
export type Nauka = { pojecia: [string, string][]; wzor?: string[]; przyklad: string; pytania: { q: string; odp: string }[] };
const p = (q: string, odp: string) => ({ q, odp });

export const NAUKA: Record<string, Nauka> = {
  1: {
    pojecia: [["Problem", "Sytuacja, która komuś przeszkadza. Wiadomo, komu, kiedy i co przez to traci."], ["Pomysł", "Jeden ze sposobów rozwiązania problemu. Do jednego problemu może być wiele pomysłów."], ["Potrzeba", "To, czego człowiekowi naprawdę brakuje. Nie zawsze umie to sam nazwać."], ["Przedsiębiorczość", "Zauważanie okazji i robienie z nich czegoś, co przydaje się innym."]],
    przyklad: "„Zrobimy aplikację do parkowania” to pomysł. „Rodzice przed szkołą krążą co rano po 10 minut i nie znajdują miejsca” to problem. Problem można sprawdzić: wystarczy stanąć rano przed szkołą i policzyć samochody.",
    pytania: [p("Czego brakuje w zdaniu „Ludzie marnują jedzenie”?", "Nie wiadomo, kto, kiedy i co traci. Lepiej: „Nasza stołówka wyrzuca codziennie około 20 porcji zupy”."), p("Dlaczego lepiej zacząć od problemu niż od pomysłu?", "Bo pomysł można zmienić, a jeśli nikt nie ma problemu, nikt za rozwiązanie nie zapłaci."), p("Problem zdarza się rzadko, ale bardzo boli. Czy warto się nim zająć?", "Może tak. Liczy się i to, jak często się zdarza, i to, jak mocno boli.")],
  },
  2: {
    pojecia: [["Badanie potrzeb", "Rozmowa o tym, co ktoś już robił, a nie o tym, co obiecuje."], ["Pytanie otwarte", "Nie da się na nie odpowiedzieć samym „tak” albo „nie”."], ["Pytanie sugerujące", "Podpowiada odpowiedź, na przykład „Prawda, że to fajne?”."], ["Klient docelowy", "Grupa podobnych osób, które mają ten sam problem."]],
    przyklad: "Zamiast „Czy jeździłbyś z nami rowerem?” zapytaj „Jak dziś dotarłeś do szkoły i dlaczego właśnie tak?”. Druga odpowiedź to fakt, pierwsza to obietnica.",
    pytania: [p("Dlaczego nie warto pytać „Czy byś to kupił?”", "Bo łatwo powiedzieć „tak”, żeby było miło. To nic nie kosztuje."), p("Trzy osoby mówią to samo. Czy to już dowód, że tak myślą wszyscy?", "Nie. To wskazówka. Trzy osoby to za mało, a do tego mogą być do siebie podobne."), p("Podaj dwa sygnały, że problem jest poważny.", "Ktoś już płaci za jakieś rozwiązanie albo sam coś wymyślił, żeby sobie poradzić.")],
  },
  3: {
    pojecia: [["Prototyp", "Najprostsza wersja, którą można pokazać i sprawdzić."], ["Założenie", "Coś, w co wierzymy, choć jeszcze tego nie sprawdziliśmy."], ["Propozycja wartości", "Jedno zdanie: komu pomagamy, w czym i jak."], ["Prawo autorskie", "Chroni tekst, zdjęcie, muzykę i rysunek od chwili powstania."], ["Znak towarowy, wzór, patent", "Nazwa, wygląd i wynalazek. Trzeba je zgłosić, najczęściej w Urzędzie Patentowym."]],
    wzor: ["Pomagamy [komu] [w czym] dzięki [czemu]."],
    przyklad: "„Pomagamy osobom dojeżdżającym zjeść śniadanie przed lekcjami dzięki zamówieniom z wieczora”. Prototypem może być kartka z menu i pięć prawdziwych zamówień.",
    pytania: [p("Czy sam pomysł na firmę jest chroniony prawem?", "Nie. Chronione może być to, co z niego powstanie: nazwa, tekst, wygląd albo wynalazek."), p("Czy zdjęcie z internetu można dać na ulotkę, jeśli podpisze się autora?", "Zwykle nie. Potrzebna jest zgoda albo licencja, która na to pozwala."), p("Dlaczego prototyp nie powinien być od razu piękny?", "Bo jego zadaniem jest szybko sprawdzić, czy ludzie tego potrzebują. Ładny kosztuje więcej, a trudniej go zmienić.")],
  },
  4: {
    pojecia: [["Dowód mocny", "Ktoś coś zrobił: zapłacił, wrócił, polecił."], ["Dowód słaby", "Ktoś coś powiedział, na przykład „fajne”."], ["Próg", "Wynik ustalony przed testem, od którego idziemy dalej."], ["Decyzja po teście", "Dalej, zmiana albo porzucenie. Każda może być dobra."]],
    przyklad: "Zespół ustala: „Idziemy dalej, jeśli 3 z 5 osób zostawią 5 zł zaliczki”. Zostawiły dwie. Zespół nie zmienia progu, tylko pomysł.",
    pytania: [p("Co jest mocniejsze: dziesięć polubień czy jedna zaliczka 5 zł?", "Zaliczka. Ktoś poniósł koszt, choćby mały."), p("Czy porzucenie pomysłu po testach to porażka?", "Nie. Tani test oszczędził drogiej pomyłki."), p("Co zrobić, gdy dowody są sprzeczne?", "Zapytać, które pochodzą z działania, a które ze słów, i zrobić jeszcze jeden prosty test.")],
  },
  5: {
    pojecia: [["Popyt", "Ile ludzie chcą i mogą kupić po danej cenie. Gdy cena rośnie, zwykle spada."], ["Podaż", "Ile sprzedawcy chcą i mogą sprzedać. Gdy cena rośnie, zwykle rośnie."], ["Cena równowagi", "Cena, przy której popyt i podaż są sobie równe."], ["Przychód", "Cena razy liczba sprzedaży."], ["Zysk", "Przychód minus wszystkie koszty."], ["Cel SMART", "Konkretny, mierzalny, osiągalny, ważny i z terminem."]],
    wzor: ["Przychód = cena × liczba sprzedaży", "Zysk = przychód − koszty"],
    przyklad: "Gofry po 10 zł kupi 80 osób, a po 14 zł 60 osób. Jeden gofr kosztuje 4 zł. Przy 10 zł zostaje 80 × 6 = 480 zł, przy 14 zł zostaje 60 × 10 = 600 zł. Mniej klientów, a więcej pieniędzy.",
    pytania: [p("50 sprzedaży po 12 zł, koszty razem 450 zł. Ile wynosi zysk?", "50 × 12 = 600. 600 − 450 = 150 zł."), p("Co poza ceną może zmienić popyt?", "Na przykład moda, pogoda, dochody ludzi, reklama albo cena podobnych rzeczy."), p("Popraw cel: „Będziemy mieć więcej klientów”.", "Na przykład: „Do 30 maja obsłużymy 200 klientów w miesiącu”.")],
  },
  6: {
    pojecia: [["Marketing", "Wszystko, co pomaga właściwym ludziom dowiedzieć się o produkcie i go kupić."], ["Kanał", "Miejsce, w którym ktoś się o Was dowiaduje: plakat, film, polecenie."], ["Koszt pozyskania klienta", "Ile kosztował jeden nowy klient."], ["Harmonogram", "Zadania z terminami. Widać, co na co czeka."], ["Budżet", "Ile możemy wydać i na co."]],
    wzor: ["Koszt nowego klienta = wydatek na reklamę ÷ liczba nowych klientów"],
    przyklad: "Plakaty za 300 zł przyprowadziły 20 osób: 300 ÷ 20 = 15 zł na osobę. Jeśli na jednej osobie zostaje 9 zł, reklama na razie przynosi stratę, chyba że te osoby wrócą.",
    pytania: [p("Filmy kosztowały 600 zł i dały 40 klientów. Ile kosztował jeden?", "600 ÷ 40 = 15 zł."), p("Dlaczego nie warto wydać całego budżetu w jednym miejscu od razu?", "Bo nie wiadomo jeszcze, co działa. Lepiej zrobić małą próbę i porównać."), p("Projekt plakatu trwa 5 dni, a druk 5 dni. Czy da się je robić jednocześnie?", "Nie. Druk czeka na projekt, więc razem to 10 dni.")],
  },
  7: {
    pojecia: [["Moce przerobowe", "Ilu klientów da się obsłużyć przy tej liczbie osób."], ["Pensja brutto", "Kwota w umowie. Na konto wpływa mniej, a firma płaci więcej."], ["Dotacja", "Pieniądze, których nie trzeba oddać, jeśli dotrzyma się umowy."], ["Inwestor", "Daje pieniądze za część firmy."], ["Reklamacja", "Żądanie klienta, gdy rzecz lub usługa jest niezgodna z umową."]],
    wzor: ["Potrzebne osoby = liczba klientów ÷ ilu obsłuży jedna osoba, w górę do całości"],
    przyklad: "Przyjdzie 190 klientów, a jedna osoba obsłuży 80. 190 ÷ 80 to trochę ponad 2, więc potrzebne są 3 osoby. Przy dwóch 30 klientów odejdzie z niczym.",
    pytania: [p("Klientów jest 500, jedna osoba obsłuży 150. Ile osób potrzeba?", "500 ÷ 150 to trochę ponad 3, czyli 4."), p("Czym kredyt różni się od inwestora?", "Kredyt trzeba oddać z odsetkami. Inwestorowi nie oddaje się kwoty, ale dostaje on część firmy i zysku."), p("Klient przynosi buty, które rozkleiły się po tygodniu. Czego może żądać najpierw?", "Naprawy albo wymiany. Dopiero gdy to się nie uda, zwykle obniżki ceny lub zwrotu pieniędzy.")],
  },
  8: {
    pojecia: [["Koszty stałe", "Płacicie je nawet wtedy, gdy nikt nie przyjdzie."], ["Koszt zmienny", "Rośnie z każdą sprzedażą."], ["Marża", "Ile zostaje z ceny po odjęciu kosztu tej sprzedaży."], ["Próg rentowności", "Liczba sprzedaży, przy której zysk wynosi zero."], ["Rentowność sprzedaży", "Jaka część przychodu zostaje jako zysk."]],
    wzor: ["Próg = koszty stałe ÷ (cena − koszt jednej sprzedaży)", "Marża w % = (cena − koszt) ÷ cena × 100%", "Rentowność w % = zysk ÷ przychód × 100%"],
    przyklad: "Czynsz i pensje: 9000 zł. Cena 50 zł, koszt sztuki 20 zł, zostaje 30 zł. Próg: 9000 ÷ 30 = 300. Od 301. sprzedaży firma zarabia.",
    pytania: [p("Koszty stałe 4000 zł, cena 25 zł, koszt sztuki 5 zł. Ile wynosi próg?", "25 − 5 = 20. 4000 ÷ 20 = 200 sprzedaży."), p("Podaj dwa sposoby, żeby obniżyć próg.", "Niższe koszty stałe, tańszy zakup towaru albo wyższa cena. Wyższa cena może jednak odstraszyć część klientów."), p("Cena 80 zł, koszt 60 zł. Ile wynosi marża w procentach?", "20 ÷ 80 = 0,25, czyli 25%.")],
  },
  9: {
    pojecia: [["Ryzyko", "Coś złego, co może się zdarzyć, ale nie musi."], ["Średnia strata", "Szansa razy kwota straty. Pomaga porównać ryzyka."], ["SWOT", "Mocne i słabe strony firmy oraz szanse i zagrożenia z zewnątrz."], ["Ubezpieczenie", "Mała pewna opłata zamiast dużej niepewnej straty."]],
    wzor: ["Średnia strata = szansa × kwota straty"],
    przyklad: "Szansa kradzieży 10%, strata 6000 zł: 0,1 × 6000 = 600 zł. Alarm kosztuje 400 zł, więc średnio się opłaca. Jeśli strata mogłaby zamknąć firmę, można zapłacić nawet więcej niż średnia.",
    pytania: [p("Szansa 25%, strata 2000 zł. Ile wynosi średnia strata?", "0,25 × 2000 = 500 zł."), p("Nowy konkurent otwiera się obok. W której części SWOT to zapisać?", "Zagrożenia, bo pochodzi z zewnątrz."), p("Kiedy warto zapłacić za ochronę więcej, niż wynosi średnia strata?", "Gdy jedno zdarzenie mogłoby zamknąć firmę.")],
  },
  10: {
    pojecia: [["Etyka w biznesie", "Robienie tego, co uczciwe, także gdy nikt nie patrzy."], ["Łapówka", "Korzyść dla kogoś za nieuczciwą decyzję. Nie musi to być gotówka."], ["Konflikt interesów", "Ktoś decyduje w pracy, a prywatnie zależy mu na wyniku."], ["Odpowiedzialność społeczna (CSR)", "Firma dba o ludzi i środowisko, a nie tylko o zysk."], ["Przyczyna i zbieg okoliczności", "Dwie rzeczy w tym samym czasie nie muszą być ze sobą związane."]],
    przyklad: "Osoba od zakupów wybiera firmę kuzyna. Oferta może być dobra, ale trzeba o tym powiedzieć i oddać decyzję komuś innemu. Milczenie zamienia zwykłą sytuację w problem.",
    pytania: [p("Jakie pytanie szybko sprawdza, czy coś jest uczciwe?", "Czy można o tym opowiedzieć całej firmie?"), p("Sprzedaż wzrosła po zmianie logo i w czasie świąt. Co ją podniosło?", "Nie wiadomo. Zmieniły się dwie rzeczy naraz."), p("Podaj przykład działania, które jest dobre dla ludzi i dla firmy.", "Na przykład naprawa zamiast wyrzucania: mniej śmieci, a klienci wracają.")],
  },
  11: {
    pojecia: [["Pitch", "Krótka prezentacja, po której ktoś chce wiedzieć więcej."], ["Argument", "Twierdzenie razem z powodem albo dowodem."], ["Historia", "Kolejność: człowiek i problem, co sprawdziliśmy, rozwiązanie, wynik, co dalej."]],
    przyklad: "„Mamy świetną aplikację” to opinia. „Pięć pierwszoklasistek szukało sali średnio 6 minut, a z naszą mapą 2 minuty” to argument.",
    pytania: [p("Od czego zacząć prezentację?", "Od człowieka i jego problemu, a nie od nazwy firmy."), p("Dlaczego warto powiedzieć, czego jeszcze nie wiecie?", "To uczciwe i buduje zaufanie. Pokazuje też, co sprawdzicie dalej."), p("Ile rzeczy powinien pokazać jeden slajd?", "Jedną. Reszta należy do tego, co mówicie.")],
  },
  12: {
    pojecia: [["Informacja zwrotna", "Uwaga o tym, co działa i co można zmienić."], ["Obrona pomysłu", "Odpowiedź faktem, a nie głośniejszym powtórzeniem."], ["Wniosek", "To, co zrobimy inaczej następnym razem, i dlaczego."]],
    przyklad: "Na pytanie „Skąd wiecie, że ktoś zapłaci?” dobra odpowiedź brzmi: „Dwie osoby zapłaciły zaliczkę. To mało, więc teraz sprawdzimy dziesięć kolejnych”.",
    pytania: [p("Co zrobić, gdy nie znacie odpowiedzi na pytanie?", "Powiedzieć to i dodać, jak to sprawdzicie."), p("Czym różni się dobra uwaga od złośliwej?", "Dobra mówi o konkretnej rzeczy i podpowiada, co zmienić."), p("Wymień po kolei drogę od problemu do firmy.", "Problem, rozmowy, prototyp, testy, decyzja, sprzedaż, liczenie, poprawki.")],
  },
  p1: {
    pojecia: [["Funkcje pieniądza", "Mierzy wartość, ułatwia wymianę, spłaca zobowiązania i pozwala zachować wartość na później."], ["Obieg pieniądza", "Firmy płacą pensje, ludzie kupują w firmach, wszyscy płacą podatki, a państwo wydaje je na szkoły i drogi."], ["Brutto i netto", "Brutto to kwota z umowy. Netto to brutto bez składek i podatku."], ["Budżet", "Plan na miesiąc: wpływy, potrzeby, reszta."], ["Poduszka finansowa", "Pieniądze na niespodzianki, najlepiej na osobnym koncie."], ["Podejście do pieniędzy", "Jedni wydają od razu, inni odkładają, planują albo wolą o tym nie myśleć. Każde podejście ma zalety i wady."]],
    wzor: ["Netto = brutto − składki na ZUS (13,71%) − składka zdrowotna (9% reszty) − podatek"],
    przyklad: "Pensja 6000 zł brutto, osoba do 26. urodzin, bez PPK. Składki: 6000 × 0,1371 = 822,60. Zostaje 5177,40. Zdrowotna: 465,97. Na rękę: około 4711 zł.",
    pytania: [p("Dlaczego dwie osoby z tą samą pensją brutto mogą dostać różne kwoty na rękę?", "Na przykład jedna nie ma 26 lat i nie płaci PIT albo druga oszczędza w PPK."), p("Wpływy 4200 zł, potrzeby 3100 zł, przyjemności 700 zł. Ile można odłożyć?", "4200 − 3100 − 700 = 400 zł."), p("Co zrobić, gdy nie ma z czego odłożyć?", "Najpierw sprawdzić, czy da się zmienić jeden stały wydatek. Czasem się nie da i wtedy trzeba szukać wyższych wpływów albo pomocy. To nie wina planu.")],
  },
  p2: {
    pojecia: [["NBP", "Bank państwa. Wydaje pieniądze i ustala stopy procentowe."], ["KNF", "Pilnuje banków i ubezpieczycieli, prowadzi listę ostrzeżeń."], ["BFG", "Zwraca oszczędności, gdy bank lub SKOK upadnie, do 100 000 euro na osobę w jednym banku."], ["Rzecznik Finansowy", "Bezpłatnie pomaga w sporze z bankiem lub ubezpieczycielem."], ["Phishing", "Udawanie banku, kuriera albo znajomego, żeby wyciągnąć dane."], ["Autoryzacja", "Wasze potwierdzenie płatności. Zawsze czytajcie, co potwierdzacie."]],
    wzor: ["Koszt konta = miesięczna opłata × liczba miesięcy − premia"],
    przyklad: "„Dzień dobry, tu bank, zaraz ktoś ukradnie Pani pieniądze”. Pośpiech i strach to dwa znaki oszustwa. Rozłącz się i zadzwoń do banku sam lub sama. Gdy pieniądze już zniknęły, od razu zgłoś to bankowi i policji.",
    pytania: [p("Na jaki numer można przekazać podejrzany SMS?", "8080. Trafia do CERT Polska."), p("Konto kosztuje 7 zł miesięcznie, karta 5 zł. Ile to przez rok?", "12 × 12 zł = 144 zł."), p("Czy BFG zwróci pieniądze włożone w akcje?", "Nie. Chroni konta i lokaty w bankach i SKOK-ach.")],
  },
  p3: {
    pojecia: [["Całkowita kwota do zapłaty", "Wszystko, co oddacie: pożyczka i koszty."], ["RRSO", "Pełny koszt pożyczki jako procent na rok. Służy do porównywania podobnych ofert."], ["Prowizja", "Opłata za samo udzielenie pożyczki."], ["Odstąpienie", "Przy kredycie konsumenckim: 14 dni na rozmyślenie się, bez podawania powodu."], ["Spirala zadłużenia", "Nowa pożyczka na spłatę starej, i tak w kółko."], ["Gdy długów jest za dużo", "Nie pożyczaj dalej. Spisz długi, zadzwoń do wierzycieli przed terminem, poproś o mniejsze raty, idź po bezpłatną poradę prawną w gminie lub powiecie."]],
    wzor: ["Koszt pożyczki = suma wszystkich wpłat − kwota otrzymana"],
    przyklad: "Pożyczka 1500 zł, 10 rat po 170 zł. Oddajesz 10 × 170 = 1700 zł. Koszt: 200 zł. Jeśli masz 14 dni na rozmyślenie się i oddasz pieniądze od razu, zapłacisz tylko odsetki za te dni.",
    pytania: [p("Pożyczka 3000 zł, 24 raty po 150 zł. Ile kosztuje?", "24 × 150 = 3600. Koszt: 600 zł."), p("Dlaczego sama niska rata niczego nie mówi?", "Bo może być ich dużo. Trzeba policzyć, ile oddacie razem."), p("Kto odpowiada, gdy weźmiesz pożyczkę dla kolegi?", "Ty. Bank patrzy tylko na to, kto podpisał umowę.")],
  },
  p4: {
    pojecia: [["PIT", "Podatek od dochodu osoby."], ["VAT", "Podatek ukryty w cenie. Dla większości rzeczy 23%, dla części niższy."], ["Akcyza", "Dodatkowy podatek od wybranych towarów, na przykład paliwa i alkoholu."], ["Podatek od nieruchomości", "Płaci się go gminie za mieszkanie, dom lub działkę."], ["Kwota wolna", "Do 30 000 zł dochodu rocznie nie ma PIT. To efekt odjęcia 3600 zł."], ["Ulga dla młodych", "Do 26. urodzin bez PIT od pensji i zlecenia, do 85 528 zł rocznie."]],
    wzor: ["PIT do 120 000 zł dochodu = 12% dochodu − 3600 zł"],
    przyklad: "Dochód 50 000 zł: 12% to 6000 zł, minus 3600 zł. Podatek: 2400 zł. Rozliczenie składa się od 15 lutego do 30 kwietnia następnego roku, na przykład w usłudze Twój e-PIT.",
    pytania: [p("Dochód 90 000 zł. Ile wynosi podatek?", "10 800 − 3600 = 7200 zł."), p("Kto naprawdę płaci VAT: sklep czy kupujący?", "Kupujący, bo jest w cenie. Sklep przekazuje go do urzędu."), p("Czym różni się ulga na dziecko od ulgi dla młodych?", "Ulgę na dziecko odejmuje się od podatku. Ulga dla młodych sprawia, że części zarobków w ogóle się nie opodatkowuje.")],
  },
  p5: {
    pojecia: [["Oszczędzanie", "Odkładanie z małym ryzykiem, na przykład konto i lokata."], ["Inwestowanie", "Szansa na większy zysk, ale też na stratę."], ["Płynność", "Jak szybko da się wyjąć pieniądze bez straty."], ["Akcja i obligacja", "Akcja to kawałek spółki. Obligacja to pożyczka dla państwa albo firmy."], ["Dywersyfikacja", "Dzielenie pieniędzy między różne miejsca, żeby jedna strata nie zabrała wszystkiego."], ["Procent składany", "Odsetki od kwoty i od wcześniejszych odsetek."]],
    wzor: ["Po dwóch latach = kwota × (1 + procent) × (1 + procent)", "Realny zysk ≈ oprocentowanie − wzrost cen"],
    przyklad: "Akcje na giełdzie kupuje się przez dom maklerski. Cenę ustala to, ilu chce kupić, a ilu sprzedać. Akcja za 100 zł, która spadła o 20%, kosztuje 80 zł. Żeby wrócić do 100 zł, musi wzrosnąć o 25%.",
    pytania: [p("500 zł na 4% przez dwa lata, odsetki dopisane. Ile będzie?", "500 × 1,04 = 520. 520 × 1,04 = 540,80 zł."), p("Dlaczego na emeryturę warto odkładać wcześnie, choćby mało?", "Bo odsetki mają więcej czasu, żeby zarabiać na siebie."), p("Lokata daje 3%, ceny rosną o 4%. Czy realnie się zyskuje?", "Nie. Za tę kwotę kupi się o około 1% mniej.")],
  },
  p6: {
    pojecia: [["Ubezpieczenia społeczne", "Emerytalne, rentowe, chorobowe i wypadkowe. Zajmuje się nimi ZUS."], ["Ubezpieczenie zdrowotne", "Płaci za leczenie na NFZ."], ["Składka", "Cena ubezpieczenia."], ["Suma ubezpieczenia", "Najwięcej, ile wypłaci polisa."], ["Udział własny", "Część szkody, którą zawsze pokrywa klient."], ["Wyłączenia", "Lista sytuacji, w których polisa nie zapłaci. Jest w ogólnych warunkach ubezpieczenia (OWU)."], ["OC", "Płaci za szkody wyrządzone innym. Dla właścicieli samochodów jest obowiązkowe."]],
    wzor: ["Wypłata = szkoda − udział własny, ale nie więcej niż suma ubezpieczenia"],
    przyklad: "Szkoda 12 000 zł, udział własny 1000 zł, suma ubezpieczenia 10 000 zł. 12 000 − 1000 = 11 000, ale limit to 10 000 zł. Tyle wypłaci polisa, a 2000 zł dopłaca klient.",
    pytania: [p("Szkoda 4000 zł, udział własny 300 zł, limit 20 000 zł. Ile wypłaci polisa?", "4000 − 300 = 3700 zł."), p("Czego szukać w OWU, zanim podpiszecie?", "Limitu, udziału własnego i wyłączeń."), p("Ubezpieczenie się nie przydało. Czy było stratą pieniędzy?", "Nie. Kupowało się spokój na wypadek szkody, której nikt nie umie przewidzieć.")],
  },
  r1: {
    pojecia: [["Kompetencje", "To, co wiecie i umiecie, razem z tym, jak pracujecie z ludźmi."], ["Kwalifikacje", "Umiejętności potwierdzone dokumentem, na przykład świadectwem albo dyplomem."], ["Cel SMART", "Konkretny, mierzalny, osiągalny, ważny i z terminem."], ["Zawód deficytowy", "Pracodawcy szukają więcej osób, niż jest chętnych. Sprawdza to Barometr zawodów."], ["Zawód nadwyżkowy", "Chętnych jest więcej niż miejsc pracy."]],
    przyklad: "„Umiem organizować” to opinia. „Przygotowałam szkolny turniej: 8 drużyn, 3 sale, bez opóźnień” to dowód. Pracodawca zapamięta drugie zdanie.",
    pytania: [p("Popraw cel: „Nauczę się angielskiego”.", "Na przykład: „Do 20 czerwca przeprowadzę po angielsku dziesięciominutową rozmowę, ćwiczę trzy razy w tygodniu”."), p("Gdzie sprawdzić, jacy pracownicy są poszukiwani w powiecie?", "Na stronie barometrzawodow.pl albo w urzędzie pracy."), p("Kurs ma 90 godzin, po 6 godzin tygodniowo. Ile potrwa?", "90 ÷ 6 = 15 tygodni.")],
  },
  r2: {
    pojecia: [["CV", "Jedna strona: kontakt, doświadczenie, nauka, umiejętności. Dopasowana do ogłoszenia."], ["List motywacyjny", "Krótko: dlaczego ta praca i co wnosicie."], ["Minimalna stawka godzinowa", "Najmniej, ile można zapłacić za godzinę zlecenia. W 2027 roku: 32,30 zł brutto."], ["Trudności osób bez pracy", "Na przykład długa przerwa, brak dojazdu, brak doświadczenia albo opieka nad kimś bliskim. Urząd pracy oferuje bezpłatnie oferty, szkolenia i staże."]],
    wzor: ["Stawka za godzinę = wynagrodzenie ÷ liczba godzin"],
    przyklad: "„Pomagałem w sklepie” można zamienić na: „Przez wakacje obsługiwałem kasę i przyjmowałem dostawy, 20 godzin tygodniowo”.",
    pytania: [p("Oferta: 1700 zł brutto za 50 godzin zlecenia. Ile to za godzinę i czy wolno tyle płacić w 2027 roku?", "1700 ÷ 50 = 34 zł. Tak, to więcej niż 32,30 zł."), p("Czego nie wpisywać do CV?", "Numeru PESEL, serii dowodu, stanu cywilnego i rzeczy nieprawdziwych."), p("Co wpisać, gdy nie było się jeszcze w żadnej pracy?", "Praktyki, projekty szkolne, wolontariat, pomoc w domu lub sąsiadom, z konkretem.")],
  },
  r3: {
    pojecia: [["Rozmowa kwalifikacyjna", "Firma sprawdza kandydata, a kandydat firmę."], ["Autoprezentacja", "Kim jestem, przykład, czego szukam. Wystarczy minuta."], ["Metoda: sytuacja, działanie, wynik", "Trzy zdania, które zamieniają ogólnik w przykład."], ["Niedozwolone pytania", "Między innymi o plany rodzinne, wyznanie, poglądy i zarobki w poprzedniej pracy."], ["Informacja zwrotna", "Co zadziałało, co zmienić i jak."]],
    przyklad: "Sytuacja: „Na praktykach zabrakło kabla”. Działanie: „Zadzwoniłam do hurtowni i zmieniłam kolejność prac”. Wynik: „Skończyliśmy tego samego dnia”.",
    pytania: [p("Kiedy przy umowie o pracę pracodawca musi podać proponowane wynagrodzenie?", "W ogłoszeniu, przed rozmową albo najpóźniej przed podpisaniem umowy."), p("Popraw uwagę „Mów lepiej”.", "Na przykład: „Zacznij od przykładu i patrz na rozmówcę, gdy kończysz zdanie”."), p("O co warto zapytać na koniec rozmowy?", "Na przykład o pierwszy miesiąc, o osobę, która będzie uczyć, i o godziny pracy.")],
  },
  r4: {
    pojecia: [["Umowa o pracę", "Pracodawca kieruje pracą i ponosi ryzyko. Pracownik ma urlop, ochronę i pieniądze w chorobie."], ["Umowa zlecenie", "Wykonywanie zadań z większą swobodą. Nie daje urlopu z Kodeksu pracy."], ["Samozatrudnienie", "Własna firma: swoboda, faktury, składki i ryzyko po Waszej stronie."], ["Okres wypowiedzenia", "Przy umowie na czas określony i nieokreślony: 2 tygodnie do pół roku pracy, miesiąc od pół roku, 3 miesiące od trzech lat."], ["Młodociany", "Ma od 15 do 18 lat. Nie pracuje w nocy ani w nadgodzinach."], ["Mobbing", "Uporczywe nękanie: ktoś długo albo często dokucza tej samej osobie. Jednorazowa kłótnia nim nie jest."], ["Obowiązki", "Pracodawca płaci na czas i dba o bezpieczeństwo. Pracownik jest punktualny, wykonuje swoją pracę i dba o rzeczy firmy."]],
    przyklad: "Ola ma „zlecenie”, ale codziennie pracuje 8–16 w biurze i słucha poleceń kierownika. To w rzeczywistości etat. Ola zbiera grafiki i wiadomości, rozmawia z szefem, a gdy to nie pomaga, idzie do Państwowej Inspekcji Pracy.",
    pytania: [p("Ktoś pracuje w firmie dwa lata na umowie na czas nieokreślony. Jaki ma okres wypowiedzenia?", "Miesiąc."), p("Faktury na 6000 zł, stałe koszty firmy 1900 zł. Ile zostaje przed podatkiem?", "6000 − 1900 = 4100 zł."), p("Szef dopisuje sobie godziny, których pracownik nie przepracował. Kto na tym traci?", "Firma pieniądze, uczciwi pracownicy zaufanie, a sprawcy grozi zwolnienie i odpowiedzialność karna.")],
  },
};

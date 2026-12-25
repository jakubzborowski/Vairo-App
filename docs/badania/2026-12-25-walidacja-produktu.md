# Walidacja produktu „Vairo dla szkół” — niezależna recenzja, 25.12.2026

Zakres: kopia `/tmp/review/app`, port 3200. Wykonane: pełne przejście 12 rund (3 zespoły, Playwright), osobny test awarii klasowych, 16 strategii × 4 firmy × 120 kodów klas w silniku, przegląd zrzutów i całego kodu treści, strony revas.pl.
Nie sprawdzono: gry z prawdziwymi uczniami i nauczycielem, wielu klas naraz, czytnika ekranu, wdrożenia na serwerze. Oceny „nudne/niejasne” są osądem recenzenta, nie pomiarem.
Skrypty: `/tmp/review/graj.py`, `/tmp/review/skrypty/{awarie.py,strat.ts,logika.ts}`; zrzuty: `/tmp/review/zrzuty/`.
Testy projektu: 16/16, typecheck czysty, zero błędów konsoli, brak poziomego przewijania na 390 px.

## A. KRYTYCZNE

### A1. Rundy 5–10 to sześć razy ten sam ekran
- Miejsce: `components/rynek.tsx` (cztery suwaki zawsze takie same), `lekcje.ts` n=5…10 (brak `blocks`).
- Dowód: hasło reklamowe (r. 6), próg rentowności (r. 8), mapa ryzyka (r. 9) i „na czym nie oszczędzamy” (r. 10) istnieją tylko na papierze; gra ich nie widzi. Nowe na ekranie są: jedno zdanie wydarzenia i 3 dylematy. Rundę zamyka jeden klik „Zatwierdzamy bez zmian”. Rundy 6 i 8 nie mają nawet dylematu.
- Najlepsza JEDNA decyzja powtórzona 6 razy, bez dylematów, daje średnio 37–40 z 40 pkt (usługa 37, produkt 39, aplikacja 40, lokal 38). Tabela w sekcji F.
- Zmiana: jedna nowa mechanika na rundę, przed suwakami, wszystko policzalne na kartce:
  - r5 cena: suwaki odblokowują się stopniowo; tu tylko typ firmy + cena (reszta stała). Wykres „cena → klienci” z 3 punktów, które zespół sam wybiera.
  - r6 reklama: wybór kanału (ulotki / social / polecenia) dopasowany do klienta z rundy 1–2 + pole na hasło, pokazane potem na tablicy.
  - r7 ludzie: grafik — przeciąganie osób na dni o różnym ruchu.
  - r8 próg: pole „Nasz próg”, gra porównuje z prawidłowym i pokazuje, w którym kroku jest różnica.
  - r9 ryzyko: karty ryzyk i zakup jednego zabezpieczenia PRZED odkryciem wydarzenia.
  - r10: podsumowanie wykresu + decyzja, w co firma inwestuje na przyszłość (patrz A5).
- Wielkość: duża.

### A2. Można wygrać, prawie nie grając
- Miejsce: `market.ts` `marketPoints` (0 zysku = 15 pkt), `gra.ts:312` (brak wyboru → automatycznie „usluga”), `replay`.
- Dowód 1: w pełnym przejściu WYGRAŁ zespół, który nie zapisał 4 z 6 decyzji rynkowych i nie ukończył prezentacji (74 pkt wobec 72 i 68). Raport sam to pisze: „W 4 rundach nie zapisał decyzji. Nie ukończył prezentacji.”
- Dowód 2: zespół bez żadnej decyzji: 23/40 (usługa). Zespół, który dołączył w rundzie 6 i nic nie zrobił, ma po r. 10 20 pkt, w tym za miesiąc, w którym nie istniał.
- Zmiana: miesiąc `auto` nie daje punktów (firma działa dalej, ale udział liczony tylko z miesięcy z decyzją); punkty od miesiąca dołączenia; zapis wymaga krótkiego uzasadnienia (1 klik z listy „dlaczego”). Wielkość: mała.

### A3. „Dowody dają lepszą prognozę” — nie dają nic
- Miejsce: `market.ts` `forecast`: przedział jest symetryczny wokół DOKŁADNEGO wyniku.
- Dowód: usługa, 97 zł, reklama 2400: dowody 0 → 172–402, dowody 20 → 218–356, dowody 40 → 264–310. Środek zawsze 287, prawdziwy wynik 287. Uczeń po jednej rundzie zauważy, że wystarczy średnia. Jedyny mechaniczny związek rund 1–4 z rynkiem znika.
- Zmiana: deterministyczne przesunięcie środka zależne od kodu klasy, zespołu i rundy (wynik zawsze w przedziale, ale nie w środku); bez losowania. Dodatkowo realna nagroda za dowody, np. „typowa cena” i czułość na cenę widoczne dopiero po rozmowach z osobami, które już płacą. Wielkość: mała (przesunięcie) / średnia (nagroda).

### A4. Dwa urządzenia jednego zespołu kasują sobie pracę
- Miejsce: `gra.ts` `put()` nadpisuje cały wpis rundy; `useAutosave` wysyła całość; ekran zespołu odświeża się tylko przy zmianie rundy (`flow`).
- Dowód: komputer A dodał 2 karteczki, komputer B (otwarty wcześniej) dodał 1. Po odświeżeniu A została tylko karteczka z B, bez ostrzeżenia. Telefony w klasie sprawią, że to się zdarzy.
- Zmiana: `updated_at` w zapisie; przy niezgodności odrzuć zapis i wczytaj nowszą wersję z komunikatem, a listy (karteczki, rozmowy, testy) scalaj po elementach. Wielkość: średnia.

### A5. Ostatnia runda nagradza nieuczciwość
- Miejsce: `DILEMMAS` r10, `marketPoints` (liczy tylko zysk).
- Dowód: opinia i jakość działają dopiero od następnego miesiąca, a po r. 10 następnego nie ma. Średni łączny zysk względem braku wyboru: nieprzejrzysty dostawca (B) +1913 zł produkt, +1150 zł lokal; uczciwy (A) tylko +608 i +329. Także każda złotówka na jakość w r. 10 to strata.
- Zmiana: końcowa „wartość firmy” = konto + stała kwota za każdy 0,01 opinii i punkt jakości, jawna od rundy 5. Punkty rynku z wartości firmy. Trzeba ponownie dobrać `par` (`npm run balans`). Wielkość: mała.

### A6. Uczeń może odciąć nauczyciela od klasy; drugi komputer wylogowuje pierwszy
- Miejsce: `gra.ts` `openClass` (`limit("pin:kod", 10)`; jedna kolumna `token`).
- Dowód: 10 złych haseł (kod jest na tablicy) → nauczyciel z DOBRYM hasłem widzi „Za dużo nieudanych prób. Spróbujcie ponownie za 10 minut.” Otwarcie klasy na drugim komputerze wyrzuca pierwszy do logowania, a tablica też wymaga sesji, więc laptop + komputer przy rzutniku nie działają razem.
- To samo ryzyko: 40 złych numerów blokuje powrót wszystkim zespołom.
- Zmiana: tabela sesji (wiele tokenów); osobny link „tylko tablica”; limit prób na adres/przeglądarkę, a przy przekroczeniu narastające opóźnienie zamiast blokady klasy. Uwaga: szkoła ma zwykle jeden adres IP, więc sam limit na IP nie wystarczy. Wielkość: średnia.

## B. WAŻNE — uczeń i mechanika

- **B1. Dylematy zdradzają odpowiedź.** Pod opcją stoi „opinia mocno spadnie”. W r. 7 i 9 A jest zawsze lepsze (r. 7: A +726…+3716 zł, B −1200…−8988 zł). Zmiana: przed wyborem tylko koszt dziś i „kogo to dotyczy”; skutek po zamknięciu rundy razem z rozkładem wyborów klasy na tablicy. Mała.
- **B2. Dylemat można pominąć niezauważenie.** Zapis z samą reklamą w r. 7 daje u nauczyciela „Decyzja zapisana”. Zmiana: status „Brakuje dylematu”, komunikat u zespołu (`rynek.tsx`, `status()` w panelu). Mała.
- **B3. Próg rentowności jest podany przed lekcją o progu.** `miesiac.tsx:47` pokazuje go od r. 5, więc w r. 8 uczniowie przepisują. Zmiana: ukryć do zamknięcia r. 8. Mała.
- **B4. Karta 8 daje inny wynik niż gra.** Każe sumować pensje, koszty stałe, reklamę i jakość. Gra dolicza też „Skutki dylematu” (1200 zł z r. 7, czyli dokładnie z miesiąca używanego w r. 8) i odsetki. Przykład: karta 224, gra 240. Ekran wyniku nie podaje też kosztu JEDNEJ sprzedaży. Zmiana: wiersz „Inne koszty (dylemat, odsetki)” w `karty.ts`, koszt jednostkowy w `Miesiac`. Mała.
- **B5. Komunikat karze dobrą cenę.** `wniosek()` przy cenie > 1,45× typowej pisze, że cena „odstrasza większość klientów”. Tymczasem w 1. miesiącu, z reklamą 2000 zł, cena ×1,7 daje lokalowi 6856 zł wobec 2160 zł przy typowej, usłudze 6019 wobec 3000. Zmiana: porównywać zysk, nie samą cenę: „Mniej klientów, ale więcej zostaje z każdego. Sprawdźcie…”. Mała.
- **B6. Test można „zwrócić”, gdy wynik się nie podoba.** `waga.tsx:13,32`: „Zwróć żetony” usuwa wynik przeciw i odblokowuje próg. Potwierdzone. To nauka wybierania wygodnych dowodów, czyli odwrotność celu lekcji. Serwer też tego nie pilnuje. Zmiana: po wpisaniu wyniku zwrot niemożliwy, próg zamknięty także w `saveWork`. Mała.
- **B7. Waga i próg mogą mówić co innego.** Próg liczy sztuki, waga liczy siłę: 2 słabsze testy za i 2 mocniejsze przeciw = próg 50% osiągnięty, waga 3:5 przeciw. Zmiana: próg z siły dowodów albo zdanie, które wyjaśnia różnicę. Mała.
- **B8. Punkty za znaki, nie za treść.** Warunek to długość tekstu, więc „aaaaaaaaaaaaaaaaaa” jest pełnym wpisem. To świadoma zasada (ocenia nauczyciel), ale nauczyciel nie dostaje żadnego sygnału. Zmiana: stała reguła „ten wpis wygląda na przypadkowy” (mało różnych liter, jedno słowo) w „O co warto zapytać”; bez odejmowania punktów. Mała.
- **B9. Firma nie wynika z odkrywania.** Zespół, który porzucił pomysł, wchodzi na ten sam rynek co reszta; wyniki rozmów nie zmieniają niczego poza (pozorną) prognozą. Zmiana: na ekranie rynku stale widać „Pomagamy…” z r. 3/4 i ryzyko z r. 3; dowody „za” i „przeciw” odsłaniają informacje o rynku. Średnia.
- **B10. Zespoły nie konkurują.** Każdy gra na osobnym rynku, „Nowy konkurent” to tylko mnożnik. Zmiana lekka i policzalna: w r. 6–9 część klientów (np. 10%) trafia do zespołu z najlepszym stosunkiem jakości do ceny w tym samym typie firmy; pokazać działanie na tablicy. Wymaga decyzji właściciela, bo wynik zależy wtedy od innych zespołów. Średnia/duża.
- **B11. Brak konsekwencji długu.** Skrajnie zła gra kończy z −382 498 zł i nadal można zatrudnić 12 osób. Zmiana: limit debetu, przy przekroczeniu „plan naprawczy” (ograniczone wydatki i ludzie) z jasnym komunikatem. Średnia.
- **B12. Trening „Czy Wasze pytanie jest uczciwe?” odrzuca dobre pytania.** `walidacja.ts:42–45`: „Co ostatnio kupiłaś, żeby to rozwiązać?” → „Pyta o to, co ktoś by zrobił”; „Jakich aplikacji dziś używasz?” → „Zdradza Wasz pomysł”. Przepuszcza złe: „Ile dałbyś za to?”, „Wolałbyś kartkę czy telefon?”. Zmiana: `kupił[a-z]*by`, ogólny wzorzec trybu przypuszczającego (`łbyś|łabyś|łbym|łaby|łby`, „byś”), słowa „aplikacja/produkt” tylko z „nasz”. Dodać te zdania do testów. Mała.
- **B13. Lekcja 2: jeden komputer, 4–5 osób.** Jedna pyta, jedna zaznacza, reszta czeka, a sprawdzanie własnego pytania jest na ekranie dopiero POD rozmowami, choć scenariusz każe zrobić je przed. Zmiana: sprawdzian jako osobny krok 2; pary z kartą 2, wpis na końcu. Mała.
- **B14. Długość ekranu.** Na telefonie runda 7 ma ok. 2400 px, prognoza jest pod suwakami, więc nie widać skutku ruchu suwaka. Zmiana: prognoza w przyklejonym dolnym pasku. Mała.

## C. WAŻNE — nauczyciel

- **C1. Tablica i panel nie pokazują tego, o co każe pytać scenariusz.** Lekcja 5: „Zapytaj zespół z najwyższą i najniższą ceną”. Tablica ma tylko sprzedaż i zysk; panel pokazuje cenę wyłącznie w trakcie rundy (`live && …`), po zamknięciu nie. Zmiana: na tablicy kolumny cena, reklama, ludzie, zysk + jedno pytanie ułożone regułą („Wilki miały wyższą cenę i mniej klientów, a zarobiły więcej. Dlaczego?”). Mała.
- **C2. Lekcja 10 wymaga wykresu, którego nie ma.** „Porównują sześć miesięcy na wykresie” przed decyzją — jest wtedy 5 miesięcy, a `Wykres` nie pokazuje się w trakcie rundy (sprawdzone w r. 9). Mała.
- **C3. Lekcja 9 każe ocenić, kto „trafnie przewidział, co się stanie”**, choć wydarzenie jest jawne od pierwszej sekundy. Rozwiązuje A1/r9.
- **C4. Zespół nieobecny lub spóźniony.** Po wejściu na rynek nie uzupełni r. 1–4; „Odeślij do poprawy” otwiera rundę, ale przycisku nie ma, gdy nic nie wpisano (sprawdzone: 0). Kto przegapił r. 5, dostaje „Usługę” bez pytania i bez informacji. Zmiana: „Otwórz tę rundę zespołowi” zawsze; wybór typu firmy przy pierwszej decyzji, w dowolnej rundzie. Mała/średnia.
- **C5. Stałe 12 lekcji.** Nie da się skrócić programu ani zakończyć wcześniej z wynikiem i finałem; przepadła lekcja burzy plan. Revas pozwala nauczycielowi ustawić i zmieniać rundę końcową. Zmiana: warianty 6 / 8 / 12 lekcji wybierane przy zakładaniu klasy. Duża (punkty i `par` zależą od liczby miesięcy).
- **C6. Minutnik biegnie od kliknięcia i nie ma pauzy.** Lekcja podzielona na dwa dni od razu ma „Czas lekcji minął”. Zmiana: „Pauza” i „Następny krok”. Mała.
- **C7. Zapis w ostatniej sekundzie przepada.** Autozapis czeka 1 s, zamknięcie rundy go odrzuca (wniosek z kodu, nie odtworzone). Zmiana: 5 s tolerancji na serwerze. Mała.
- **C8. Raport i certyfikat mówią nieprawdę.** „3 rozmowy z osobami, których dotyczy problem” liczy także rozmowy z odpowiedzią „Nie” (w teście jedna z trzech). `opis.ts` `propozycja`, `osiagniecia`. Zmiana: „3 rozmowy, problem potwierdziły 2 osoby”. Mała.
- **C9. Raport nie pomaga w ocenianiu.** Brak eksportu i kryteriów; jeden opis na zespół. Zmiana: CSV zespołów + drukowana karta kryteriów i samooceny pracy w zespole (imię wpisywane ręcznie na papierze). Mała.
- **C10. Demo Day nie mieści 9–12 zespołów.** 12 × 2,5 min = 30 min bez pytań i zmian. Zmiana: przy > 8 zespołach dwie sale/stoliki albo 2 min. Mała.
- **C11. Głosowanie daje 10 pkt za popularność.** Najwyżej punktowany dostaje pełne 10 nawet z jednym głosem; `votes` przy trzech zespołach to po jednym głosie. Zmiana: głos z wyborem dowodu („Jaki dowód Was przekonał?”), waga 5. Mała.
- Obciążenie: lekcja to 2–3 kliknięcia (start, zakończ, czasem potwierdzenie) i 50–150 słów scenariusza. To dobry wynik.

## D. WAŻNE — merytoryka

- **D1. Koszt pracownika poniżej prawa.** `BIZ`: lokal 4800, produkt 5000, usługa 5200 zł opisane jako „pełny koszt jednej osoby”. Płaca minimalna brutto: 4806 zł w 2026 i 4950 zł od 1.01.2027, pełny koszt pracodawcy ok. 5790 i 5964 zł (źródło 1). Lekcja 7 tłumaczy właśnie ten koszt, a gra podaje etat tańszy od samej pensji minimalnej. Zmiana: co najmniej 6000 zł i ponowny `balans`, albo jawnie część etatu. Na karcie 7 przykład: brutto → składki → koszt. Średnia (wyważenie).
- **D2. Reklamacja pomieszana ze zwrotem.** Tytuł „Klient chce zwrotu”, treść „jeszcze o tym nie wiedzą”, rozwiązanie „oddajemy pieniądze”. Przy towarze klient najpierw żąda naprawy lub wymiany; obniżka ceny lub odstąpienie są w dalszych przypadkach albo przy istotnej wadzie; brak odpowiedzi w 14 dni = reklamacja uznana; odpowiedzialność 2 lata (źródło 2). Zmiana: tytuł „Wadliwa partia”, opcja A „Piszemy do nich sami i naprawiamy albo wymieniamy”, ramka „Co mówi prawo”, odróżnienie od 14 dni na odstąpienie przy zakupie na odległość. Dla usług zasady są inne — sprawdzić z prawnikiem. Mała.
- **D3. Fałszywe opinie są zakazane, a gra pokazuje je jak ryzykowną opcję.** Zamieszczanie lub zlecanie nieprawdziwych opinii to nieuczciwa praktyka rynkowa (art. 7 pkt 26 ustawy, źródło 2). Zmiana: po rozstrzygnięciu zdanie o zakazie i odpowiedzialności. Mała.
- **D4. Obietnica jako „mocny dowód”.** „Lista chętnych” (kto obieca użyć jutro) ma siłę 3, a „Ile to dziś kosztuje” (co ktoś już wydał) 2. Tekst wagi mówi odwrotnie: „Deklaracje ważą najmniej”. Zmiana: wydatek 3, lista 2 (albo 3 tylko za podpis/zaliczkę/termin). Mała.
- **D5. „Zysk” bez podatków i VAT.** Uproszczenie w porządku, ale nigdzie nienazwane. Zmiana: jedno zdanie w wynikach i w lekcji 5: „To zysk przed podatkiem; VAT pomijamy”. Mała.
- **D6. Pytanie końcowe lekcji 8 jest fałszywą alternatywą.** Próg obniża i wyższa cena, i niższe koszty. Lepiej: „Co u Was obniżyłoby próg najmocniej i co byście przez to stracili?”. Drobna.
- **D7. Produkt nie widzi technikum i branżówki.** W `src` nie ma słowa „branż” ani „technik” w tym sensie; podstawa ma tylko zakres P i R, przykłady to korepetycje i aplikacja. Zmiana: przełącznik profilu klasy (przykłady, sceny polowania „warsztat / kuchnia / salon / budowa”, kody podstawy z raportów `/tmp/research/biz_lo_technikum.md` i `branzowa_zawodowe.md`). Średnia.
- Poprawne i warte zachowania: popyt malejący z ceną, malejące korzyści z reklamy, wzór progu i przykład 250/251, przychód ≠ zysk, koszt braku ludzi, pytanie o fakty zamiast opinii, prototyp jako test, porzucenie pomysłu bez kary.

## E. REVAS (revas.pl, dostęp przez WebFetch; część treści z kopii z 10.11 i 24.12.2026)

| Revas ma | My | Potrzebne nauczycielowi? |
|---|---|---|
| Ponad 20 branż | 4 ogólne typy | TAK: technikum i branżówka (D7) |
| Długość gry ustawiana i zmieniana w trakcie, „Zakończ grę” | sztywne 12 | TAK (C5) |
| Mentor ostrzega przed zatwierdzeniem nierealnej decyzji, można wyłączyć | wnioski dopiero po rundzie | TAK, u nas stałą regułą, np. „pensje > prognozowany przychód” |
| Raport Excel z kilku gier (pakiety Plus i VIP) | tylko wydruk | TAK, zwykły CSV (C9) |
| Wynik z kilku składowych: finanse, zadowolenie klientów i pracowników, rozwój, dług | sam zysk | TAK, w prostej formie (A5) |
| Cofnięcie jednej rundy | jest, u nas bez utraty odpowiedzi | mamy |
| Szkolenie i certyfikacja trenera, opiekun | brak | wystarczy 10-minutowe „pierwsza lekcja” |
| Konkursy ogólnopolskie | brak | nie teraz |
| Certyfikaty uczniów (od Standard) | są | mamy |

Ceny Revas: 1269–5749 zł za 12 miesięcy, jedna symulacja w pakiecie. Strony, które przeczytaliśmy, nie opisują gotowych scenariuszy 45-minutowych ani odkrywania problemu przed założeniem firmy. To może być nasza przewaga, ale brak opisu nie dowodzi braku funkcji. Nie wiemy też, czy zespoły w Revas dzielą wspólny rynek.

## F. Strategie (średnie punkty rynku z 40, 120 kodów klas)

| Strategia | Usługa | Produkt | Aplikacja | Lokal |
|---|---|---|---|---|
| Nic nie zmienia, bez dylematów | 23 | 24 | 17 | 21 |
| Najlepsza jedna decyzja × 6 (12 kodów) | 37 | 39 | 40 | 38 |
| Reklama 3000, jakość 1000, ludzie wg prognozy | 36 | 35 | 27 | 31 |
| Cena minimalna | 0 | 0 | 0 | 0 |
| Cena maksymalna, 1 osoba | 12 | 12 | 0 | 15 |
| Reklama 10 000 | 11 | 13 | 9 | 9 |
| Reklama i jakość po 10 000 | 12 | 17 | 24 | 12 |
| Zachłanna, zmieniana co miesiąc | 40 | 40 | 40 | 40 |

Wnioski: skrajności przegrywają (dobrze). Bierność daje ponad połowę punktów (źle). Zmienianie decyzji co miesiąc daje najwyżej 0–3 pkt więcej niż jedna dobra decyzja, bo limit 40 obcina różnicę, choć zysk rośnie np. z 31 do 53 tys. zł (usługa).

## G. DROBNE
- Tablica: tabela miesiąca podaje nazwę firmy, a tor nazwę zespołu; bez wspólnego znaku trudno je połączyć. Dodać pionek i obie nazwy. To samo przy przyciskach „Prezentacje”.
- „Koszt: 2 żet.” → „2 żetony”.
- „To dla niej nieważne” → „To dla tej osoby nieważne”.
- „pierwszaki” w polu „Dotyczy:” daje „Dotyczy: pierwszaki.” → „Kogo dotyczy: pierwszaki”.
- Zapis zrobiony, a pasek pokazuje „Zapisujemy…” obok „Komplet, 10 pkt”: punkty dopiero po zapisie.
- Lekcja 1: 8 minut na podział, kod i zasady to mało przy pierwszym użyciu.
- `P II.2` (SMART) jest w słowniku, ale żadna lekcja go nie używa.
- Certyfikat w podglądzie: ramki stykają się; w druku sprawdzić podział stron.

## Źródła
1. https://fakturownia.pl/aktualnosci/minimalne-wynagrodzenie-2027-4950-zl-i-co-z-tego-wynika-dla-pracodawcy.md (koszt 2026 wyliczony: 5963,77 − 173,49; jedno źródło, przed użyciem w treści potwierdzić w rozporządzeniu)
2. https://prawakonsumenta.uokik.gov.pl/pliki/rewolucja-konsumencka-2023-przewodnik-po-zmianach-w-prawie-konsumenckim.pdf (UOKiK, przewodnik z 2023 r.)
3. https://revas.pl/dla-szkol/ · https://revas.pl/cennik/ · https://revas.pl/blog/trzy-zmiany-dla-nauczycieli-i-uczniow-w-symulacji-biznesowej/ · https://revas.pl/blog/mentor-nowe-wsparcie-dla-uczniow-w-symulacjach-biznesowych/ · https://revas.pl/blog/nowosci-w-symulacjach-revas-wiecej-mozliwosci-dla-trenerow/ · https://revas.pl/blog/jak-wygrac-w-revas-poradnik-krok-po-kroku/

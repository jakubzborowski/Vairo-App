# Budowa zajęć w „Vairo dla szkół”: ocena dydaktyczna, 25.12.2026

Zakres: kod i teksty z `/home/claude/vairo-szkoly` (commit b5e0533), bez zmian w repo i bez uruchamiania serwera. Wyliczenia robione na silniku `src/lib/market.ts` osobnym skryptem.
**Nie sprawdzono:** gry z prawdziwą klasą. Czasy to szacunek metodyka, nie pomiar.
Oznaczenia: **[AKT]** odczyt aktu przez WebFetch (narzędzie streszcza, więc przed drukiem porównać z PDF) · **[WTÓRNE]** opracowanie · **[KOD]** odczytane w repo · **[OCENA]** osąd autora · **[NIEPOTWIERDZONE]**.

## 0. Najważniejsze wnioski
1. **Lekcja 5 uczy odwrotnie, niż chce.** Test cen zaznacza na zielono cenę, która daje więcej „po zapłaceniu za towar”, ale pomija pensje. W 9 z 10 typów firm wskazuje cenę niższą od typowej, choć największy zysk daje cena wyższa (tabela w 2.5).
2. **Żadna lekcja nie sprawdza, czy pojedynczy uczeń zrozumiał.** Punkty są za komplet wpisów zespołu. Pytanie końcowe (`summary`) nie ma swojego czasu w planie. Rozwiązanie: „bilet wyjścia”, 2 pytania, 5 minut (rozdz. 5, gotowe).
3. **Nauczyciel nie ma z czego wystawić oceny.** Brak kryteriów, a punktów gry nie wolno wprost zamienić na stopień. Rozwiązanie: jedna kartka kryteriów (rozdz. 4, gotowa).
4. **W lekcji 2 połowa zespołu czeka.** Rozwiązanie: rozmowy w parach, po dwóch rundach każdy zespół ma 4 rozmowy.
5. **„Koszty stałe” w grze to tylko czynsz**, a lekcja 8 zalicza do kosztów niezależnych od sprzedaży także pensje. Uczeń wyniesie błędną definicję.
6. **Przeładowane: 9, 4, 5, 10.** Najprostsza ulga: mapa mocnych i słabych stron z lekcji 9 do 10.

## 1. Co mówią przepisy i zalecenia
### 1.1 Podstawa BiZ: warunki realizacji
- Wśród zalecanych form są m.in. praca zespołowa, projekt, studium przypadku, symulacja biznesowa, prezentacja z obroną, wywiady i elementy grywalizacji [AKT]: https://eli.gov.pl/api/acts/DU/2023/314/text.html. Gra pasuje do tej listy.
- Próg 20% czasu na projekty dotyczy zakresu rozszerzonego, nie podstawowego [AKT, ten sam link].
- O ocenianiu ta część milczy. Nie wolno więc pisać „podstawa każe oceniać tak”.
- Brzmienie warunków w Dz.U. 2024 poz. 1019 i dla branżowej (Dz.U. 2023 poz. 312) nie zostało tu ponownie odczytane [NIEPOTWIERDZONE]. Wcześniejsze notatki: `docs/badania/`.

### 1.2 ORE (M. Iwanowska, CC BY-NC; poniżej tylko streszczenia, treści nie kopiować)
- Poradnik: https://zpe.gov.pl/pobierz/RCR774VZzMTqh. Projekt ma trzy fazy oceny: przygotowanie, realizacja, publiczny pokaz (s. 16–17). Role i zasady zespołu ustala się na początku (s. 16). Dla uczniów ze SPE: mniejsze kroki, więcej czasu, dobrana rola (s. 18–19). Dla techników wskazuje symulatory branżowe (s. 8–9).
- Poradnik nie opisuje, jak omówić symulację po zakończeniu. Tę lukę możemy wypełnić my.
- Program: https://zpe.gov.pl/pobierz/R1TWL8PJYAPtv. Kryteria uczeń zna przed pracą, a oceniać można pracę indywidualną, w parze i w zespole (s. 31).

### 1.3 Ocenianie
| Zasada | Źródło | Skutek dla gry |
|---|---|---|
| Rozporządzenie z 22.02.2019 (Dz.U. 2019 poz. 373) **obowiązuje**; tekst jednolity: Dz.U. 2023 poz. 2572 | https://eli.gov.pl/eli/DU/2019/373 [AKT] | Cytować tekst jednolity ze zmianami |
| Zmiany: 2024 poz. 438, 2025 poz. 778, **2026 poz. 1122** (od 1.09.2026) | https://samorzad.pap.pl/sites/default/files/2026-08/D2026000112201.pdf [AKT] | Dopisać do `docs/PODSTAWA.md` |
| § 12: ocenianie bieżące ma dać uczniowi wiadomość o mocnych stronach, brakach, sposobie poprawy i dalszej nauce | jw. | Wzory zdań w 4.4 |
| § 9 ust. 3 (nowy): przy ocenie rocznej liczy się też zaangażowanie w „doświadczenia edukacyjne”, jeśli przewiduje je podstawa przedmiotu | jw. | W obecnej podstawie BiZ ich nie znaleźliśmy; projekt od 2027 je ma. Nie powoływać się dziś na ten przepis |
| Ocenia się poziom i postępy **ucznia** wobec wymagań (art. 44b ustawy o systemie oświaty) | https://ko-gorzow.edu.pl/wp-content/uploads/2023/10/ocenianie-wewnatrzszkolne-w-przepisach-prawa-oswiatowego.pdf [WTÓRNE, 2023] | Punkty zespołu to za mało |
| Na początku roku uczniowie i rodzice poznają wymagania i sposoby sprawdzania (art. 44b ust. 8) | jw. | Kartka 4.2 przed lekcją 1; jeśli gra wchodzi w środku roku, sprawdzić zgodność z podanymi wcześniej zasadami |
| Oceny są jawne i uzasadniane, a sprawdzone prace pisemne udostępniane (art. 44e) | jw. | Bilet ze stopniem trzeba przechować i pokazać na prośbę |
| Szczegóły oceniania ustala statut szkoły | https://www.kuratorium.wroclaw.pl/wp-content/uploads/2025/08/Ocenianie-i-dokumentacja-szkolna-2025-2026-–-regulacje-prawne-1.pdf [WTÓRNE] | Nie narzucamy przelicznika na stopnie ani wag |
| Jedynka za nieobecność na sprawdzianie to nieprawidłowość | jw. | Nieobecny nie dostaje zera |

Aktualnego tekstu ustawy o systemie oświaty nie udało się otworzyć. Artykuły 44b i 44e znamy z opracowań: **[sprawdzić w ISAP przed drukiem]**.

### 1.4 Pomoc psychologiczno-pedagogiczna i dostosowania
- § 2 rozporządzenia o ocenianiu: wymagania dostosowuje się na podstawie orzeczenia, opinii poradni **albo samego rozpoznania nauczycieli i specjalistów**, gdy uczeń jest objęty pomocą w szkole. https://eli.gov.pl/api/acts/DU/2023/2572/text.html [AKT]
- Pomoc: rozporządzenie z 9.08.2017, tekst jednolity Dz.U. 2023 poz. 1798, status „obowiązujący”: https://eli.gov.pl/eli/DU/2023/1798 [AKT]. Udziela się jej także w zwykłej pracy na lekcji. Powodem mogą być m.in. trudności w uczeniu się, braki językowe i zmiana środowiska po nauce za granicą.
- MEN 7.09.2026 pisało o pracach nad koncepcją zmian, bez terminu: https://api.sejm.gov.pl/sejm/term10/interpellations/19082/reply/DXQJ6L/body
- Specjalne rozwiązania dla uczniów z Ukrainy wygasły 31.08.2026. Dodatkowy polski przysługuje według znajomości języka, nie obywatelstwa, co najmniej 2 godziny tygodniowo [WTÓRNE]: https://www.portaloswiatowy.pl/organizacja-zajec-szkolnych/dodatkowe-zajecia-z-jezyka-polskiego-dla-uczniow-z-ukrainy-od-wrzesnia-2026-27945.html

### 1.5 Dobra lekcja (ORE, D. Pintal, 2022)
https://ore.edu.pl/wp-content/uploads/2022/11/ocenianie-ksztaltujace_sklad.pdf [WTÓRNE]
- 1–3 cele słowami ucznia (s. 15), do każdego kryterium podane przed zadaniem (s. 34–35).
- Podsumowanie w każdej lekcji; poleca krótki quiz bez stopnia, 3–5 pytań (s. 38). My proponujemy 2, bo tyle zmieści się w 5 minutach.
- Komentarza nie łączyć ze stopniem, bo uczniowie przestają go czytać (s. 28).

**Stan w grze [KOD]:** jest zadanie (`mission`), powód (`why`), jedno pytanie na koniec (`summary`) i pomoc (`stuck`). Brakuje celu uczenia się, kryteriów, sprawdzenia pojedynczego ucznia i zadania dla szybkich.

## 2. Ocena 12 lekcji
**Uwaga do wszystkich:** lekcje 2–12 nie mają czasu na listę obecności i powrót do gry (ok. 3 min) [OCENA]. Dopisz do pierwszego kroku: *„Jedna osoba loguje zespół numerem, reszta już słucha”.*
Nowe czasy poniżej zawsze dają 45 minut i mieszczą bilet wyjścia.

### 2.0 Cele i kryteria sukcesu: gotowe teksty na tablicę
| L | Cel: „Po tej lekcji będziecie umieli…” | „Udało się, jeśli…” |
|---|---|---|
| 1 | odróżnić problem od pomysłu | w Waszym problemie widać: kto go ma, kiedy i co traci |
| 2 | pytać o fakty, a nie o opinie | macie trzy zdania o tym, co się naprawdę wydarzyło |
| 3 | pokazać pomysł w najprostszej wersji i nazwać, co trzeba sprawdzić | obcy zespół wie, co się z tym robi, bez tłumaczenia |
| 4 | podjąć decyzję na podstawie dowodów | potraficie wskazać dowód i powiedzieć, czy jest słaby, czy mocny |
| 5 | wyjaśnić, jak cena zmienia liczbę klientów i zysk | umiecie powiedzieć, dlaczego więcej klientów to nie zawsze większy zysk |
| 6 | wybrać reklamę do klienta i policzyć koszt nowego klienta | hasło mówi, dla kogo to jest i co zmienia, a obok macie jedno obliczenie |
| 7 | policzyć, ilu ludzi potrzebuje firma | pokazujecie działanie: klienci ÷ ilu obsłuży jedna osoba |
| 8 | policzyć próg rentowności | umiecie powiedzieć, co oznacza ta liczba i co ją obniży |
| 9 | ocenić, czy warto płacić za zabezpieczenie | porównaliście „szansa × strata” z ceną zabezpieczenia |
| 10 | wyciągnąć wniosek z własnych wyników | mówicie: „zmieniliśmy to, więc stało się tamto” |
| 11 | ułożyć prezentację opartą na dowodach | co najmniej jeden slajd pokazuje dowód, a nie obietnicę |
| 12 | bronić pomysłu i zadawać dobre pytania | na „Skąd wiecie, że…” odpowiadacie faktem albo „tego nie sprawdziliśmy” |

### 2.1 Lekcja 1. Znajdźcie problem
- **Kroki a cel:** tak. Dobre przejście: polowanie, mapa, wybór.
- **Czas:** 8 min na podział, nazwę, kod, role i zasady to za mało. Potrzeba ok. 12. Nowe czasy: start 12, przykład 5, polowanie 11, mapa 6, wybór 6, bilet 5.
- **Kto ma co robić:** przy jednym urządzeniu wpisuje jedna osoba. Najpierw każdy pisze jeden problem na papierze (2 min), potem wpis.
- **Sprawdzenie:** brak. Karteczka „Chcemy aplikację” przejdzie, bo liczy się długość.
- **Szybcy:** „Dla dwóch karteczek dopiszcie, ile czasu albo pieniędzy ktoś przez to traci”. **Wolni:** 3 problemy, opis ustny, wpis jednym zdaniem.

### 2.2 Lekcja 2. Zapytajcie ludzi
- **Kroki a cel:** tak, trening jest bardzo dobry. Ale scenariusz każe sprawdzić własne pytanie przed rozmowami, a na ekranie `Sprawdzian` stoi **pod** nimi [KOD: `rozmowa.tsx`]. Przenieść wyżej.
- **Czas:** 3 rozmowy × 7 min = 21 z 23 min, bez zapasu na przejścia i wpis.
- **Kto ma co robić:** jedna osoba pyta, jedna zaznacza, dwie czekają.
- **Gotowa organizacja (8 zespołów po 4 osoby):**
  > Podziel każdy zespół na parę A i parę B. Zespoły mają numery od 1 do 8. **Runda 1:** para A idzie do pary B następnego zespołu. Przez 4 minuty pytają goście, przez kolejne 4 gospodarze. **Runda 2:** para A idzie o dwa zespoły dalej. Po dwóch rundach każdy zespół ma 4 rozmowy, a każda osoba i pytała, i odpowiadała.

  Działa od trzech zespołów wzwyż. Każda para dostaje własną kartę 2, więc drukuj **dwie karty na zespół**. Do gry wpisuje się po rozmowach.
- **Nowe czasy:** jak pytać 4, trening i własne pytanie 8, rozmowy 18, wpis i wnioski 10, bilet 5.
- **Bezpieczeństwo, dopisać na ekran i kartę:** *„Nie pytajcie o zdrowie, pieniądze w rodzinie ani sprawy, o których ktoś nie chce mówić. Nie zapisujcie nic, po czym można poznać rozmówcę.”*
- **Sprawdzenie:** trening zalicza się po poprawnym wyborze, ale przy dwóch opcjach wystarczy kliknąć drugą.
- **Szybcy:** „Znajdźcie zdanie, które przeczy Waszemu pomysłowi”. **Wolni:** 2 rozmowy i zdania zaczęte na karcie: „Ostatnio zdarzyło się, że…”.

### 2.3 Lekcja 3. Zbudujcie prototyp
- **Kroki a cel:** tak. Brakuje pytania łączącego: „Jak ten prototyp sprawdzi Wasze ryzykowne założenie?”.
- **Czas:** realny. Nowe czasy: zdanie 8, ryzyko 6, budowanie 17, spacer 8, bilet 6.
- **Kto ma co robić:** klocki układa jedna osoba. Role: dwie budują, jedna pisze teksty, jedna przygotowuje zadanie dla testującego (przyda się w lekcji 4).
- **Sprawdzenie:** spacer po klasie. Dodaj pytanie do gości: „Co tu trzeba zrobić najpierw?”.
- **Szybcy:** drugi, inny prototyp tego samego pomysłu. **Wolni:** prototyp z papieru i jedno zdanie opisu.

### 2.4 Lekcja 4. Sprawdźcie i zdecydujcie (przeładowana)
- **Powód:** cztery ekrany, co najmniej 3 testy, 3 trudne pytania i decyzja z dwoma tekstami. To 16 pól.
- **Ulga:** jedno trudne pytanie na forum, dwa pozostałe jako kliknięcia; testy po podziale zespołu (2 osoby testują, 2 dają się testować innym, potem zmiana).
- **Nowe czasy:** próg 5, testy 17, waga i pytania 8, decyzje 10, bilet 5. Osiem zespołów po 30 s to 4 min i przejścia.
- **Słowo „próg”** znaczy tu coś innego niż w lekcji 8. Zmień: „Najpierw granica” i *„Ustalcie, ile testów musi się udać, żeby iść dalej”.*
- **Sprawdzenie:** dobre, bo gra pokazuje sprzeczność decyzji z własną granicą. Mówi to jednak zespół, nie uczeń.
- **Szybcy:** „Który Wasz dowód najłatwiej podważyć? Jak go wzmocnić?”. **Wolni:** 2 testy: „Pokaż i milcz” oraz „Ile to dziś kosztuje” (5 żetonów).

### 2.5 Lekcja 5. Ustalcie cenę (przeładowana i z błędem merytorycznym)
**Błąd w teście cen [KOD: `TestCen` w `misje.tsx`, wyliczone].** Pasek liczy klienci × (cena − koszt sprzedaży), a zielony kolor dostaje najwyższy wynik. Pensje są pominięte. Pierwszy miesiąc, bez reklamy, pięć cen (0,6; 0,8; 1; 1,3; 1,6 typowej), liczba ludzi dobrana najlepiej:

| Typ firmy | Zielony pasek | Największy zysk | Zysk przy cenie z paska |
|---|---|---|---|
| Usługa | 72 zł | 117 zł (4275 zł) | −100 zł |
| Produkt | 56 zł | 91 zł (3696 zł) | −625 zł |
| Aplikacja | 16 zł | 16 zł (2400 zł) | 2400 zł |
| Lokal | 22 zł | 45 zł (4828 zł) | −2880 zł |
| Salon fryzjerski | 64 zł | 104 zł (4372 zł) | 64 zł |
| Warsztat | 256 zł | 416 zł (4210 zł) | −180 zł |
| Transport | 192 zł | 312 zł (4325 zł) | −30 zł |
| Cukiernia | 28 zł | 56 zł (4810 zł) | −2256 zł |
| Bistro | 32 zł | 64 zł (4696 zł) | −2568 zł |
| Sklep | 36 zł | 59 zł (3738 zł) | −378 zł |

Zdanie „każdego klienta trzeba jeszcze obsłużyć” nie równoważy zielonego koloru.
- **Poprawka:** pasek i zieleń liczyć **po pensjach i czynszu** (liczba osób = klienci ÷ wydajność, w górę). Gotowy tekst: *„Przyjdzie około 420 osób. Potrzebujecie do tego 4 ludzi. Po zapłaceniu wszystkiego zostaje…”* (przykład: usługa za 54 zł). Dopisek: *„To jeden miesiąc bez reklamy. Później może być inaczej.”*
- **Tymczasowo, jedna linijka:** usunąć zielony kolor.

**Reszta lekcji**
- **Przeładowanie:** wybór z 10 firm, test cen, cel i cztery suwaki naraz, a reklamę i ludzi omawiają dopiero lekcje 6 i 7. Zostaw widoczną cenę i ludzi, a reklamę i jakość schowaj pod „Więcej decyzji”. Silnika nie trzeba zmieniać.
- **Nowe czasy:** zasady 6, popyt 5, typ i test cen 12, cel i cena 8, wyniki 9, bilet 5.
- **Kto ma co robić:** role: cena, klienci, pieniądze, zapis. Każda osoba mówi jedno zdanie „ze swojej liczby”.
- **Szybcy:** „Znajdźcie cenę, przy której wystarczy jedna osoba”. **Wolni:** trzy gotowe ceny: typowa, o 20% niższa, o 30% wyższa.

### 2.6 Lekcja 6. Powiedzcie o sobie
- **Kroki a cel:** częściowo. Pytanie „Ile kosztował Was jeden dodatkowy klient?” pada przy wynikach, ale liczy się to tylko na karcie 6. Ekran nie pomaga.
- **Gotowy przykład na tablicę** (usługa, spokojny pierwszy miesiąc, z silnika): bez reklamy 212 chętnych, za 1000 zł 266, za 3000 zł 328, za 6000 zł 364. Pierwszy tysiąc: 1000 ÷ 54 = ok. 19 zł za klienta. Ostatnie 3000 zł: 3000 ÷ 36 = ok. 83 zł.
- **Czas:** realny, jest zapas. Nowe czasy: wydarzenie 4, kanał i hasło 15, decyzje 9, wyniki 12, bilet 5.
- **Kto ma co robić:** każdy pisze jedno hasło na kartce, zespół wybiera.
- **Szybcy:** to samo hasło dla innego klienta, na przykład seniora. **Wolni:** wzór „Dla … , którzy … . Dzięki nam … .”

### 2.7 Lekcja 7. Kto to wszystko zrobi?
- **Kroki a cel:** tak, kolejka z figurek dobrze pokazuje problem.
- **Czas:** pięć wątków, na styk. Nowe czasy: koszt pracownika 6, kolejka 9, dylemat 8, decyzje 7, wyniki 10, bilet 5.
- **Kto ma co robić:** w dylemacie najpierw każdy pokazuje palcami 1 albo 2, potem rozmowa.
- **Sprawdzenie:** brak. Karta 7 ma dobre obliczenie, ale nikt go nie zbiera.
- **Szybcy:** „Ile klientów musi przyjść, żeby opłacało się zatrudnić kolejną osobę?”. **Wolni:** gotowe działanie z lukami: „… klientów ÷ … na osobę = …”.
- W branżowej lekcja ma tylko punkty „częściowo”. To uczciwe, zostawić.

### 2.8 Lekcja 8. Policzcie próg rentowności
- **Kroki a cel:** najlepsza lekcja pod tym względem. Każdy krok jest sprawdzany.
- **Czas:** realny w LO i technikum. W branżowej zaplanuj **2 lekcje**: pierwsza na przykład i misję, druga na decyzje i wyniki [OCENA].
- **Koszty stałe:** ekran i karta 8 piszą „Koszty stałe” tylko o czynszu, a słowniczek mówi: „płacicie co miesiąc, nawet bez klientów”. Pensje też tu pasują. Zmień etykietę na **„Czynsz i rachunki”** w `rynek.tsx`, `miesiac.tsx` i `karty.ts`. Wzór pokaż raz szkolnym językiem: *„próg = koszty stałe ÷ (cena − koszt zmienny jednej sprzedaży)”.* Dodaj: *„Reklamę ustalacie sami, ale zapłacicie ją nawet bez klientów, więc w tym miesiącu liczymy ją razem ze stałymi”.*
- **Trudne liczby:** w miesiącu „Drożeją dostawy” koszt sprzedaży produktu to 40,50 zł. Kalkulator jest konieczny.
- **Ryzyko pustego ekranu [z kodu, nie odtworzone]:** `Prog` zwraca `null`, gdy zespół nie ma poprzedniego miesiąca, czyli wybiera firmę dopiero w rundzie 8. Potrzebny gotowy przykład: *„Koszty 10 000 zł, cena 50 zł, koszt jednej sprzedaży 10 zł. Policzcie próg.”*
- **Nowe czasy:** wzór 9, misja 17, decyzje 6, wyniki 8, bilet 5.
- **Kto ma co robić:** każda osoba liczy na kartce, dopiero potem wpisujecie wspólny wynik.
- **Szybcy:** „O ile spadnie próg, gdy cena wzrośnie o 10 zł? Co wtedy stracicie?”. **Wolni:** wypełniony przykład obok własnego zadania.

### 2.9 Lekcja 9. Co może pójść źle? (najbardziej przeładowana)
- **Powód:** cztery różne tematy w 45 min: mapa firmy, ryzyko, fałszywe opinie, decyzje. Mapa w 10 min z wnioskiem jest nierealna.
- **Zmiana:** mapa firmy idzie do lekcji 10, a z nią P VI.6 i R V.10. W 9 zostaje R V.23 i częściowo P VI.9. W branżowej lekcja 9 będzie wtedy „tylko częściowo”.
- **Nowe czasy:** ryzyko 14, dylemat 8, decyzje 8, wyniki 10, bilet 5.
- **Kto ma co robić:** trzy ryzyka, trzy osoby liczą, czwarta porównuje z ceną.
- **Sprawdzenie:** w grze można kupić zabezpieczenia bez liczenia. Klucz: awaria 1500 > 700, choroba 1200 > 1000, kradzież 1000 < 1400.
- **Szybcy:** „Kiedy warto kupić nieopłacalne zabezpieczenie?” (gdy straty nie da się udźwignąć). **Wolni:** jedno ryzyko policzone wspólnie.

### 2.10 Lekcja 10. Ostatni miesiąc
- **Kroki a cel:** częściowo. Uczniowie wybierają najlepszy i najgorszy miesiąc, ale nikt nie pyta o **przyczynę**, a miesiące różni też wydarzenie.
- **Nowe czasy:** przegląd i mapa firmy 14, dylemat 7, decyzje 6, wyniki 7, rozmowa 6, bilet 5. W rozmowie głos zabierają 4 zespoły, reszta pokazuje kciukiem, czy ma podobnie.
- **Dopisać na ekranie:** *„Co zmieniliście Wy, a co zmienił rynek?”*
- **Kto ma co robić:** każda osoba wypełnia jedno pole mapy.
- **Szybcy:** „Czego ta gra nie pokazuje, a liczyłoby się w prawdziwej firmie?”. **Wolni:** jedna mocna strona, jedno zagrożenie i wniosek.

### 2.11 Lekcja 11. Przygotujcie prezentację
- **Kroki a cel:** tak, układ z własnych kart jest bardzo dobry.
- **Czas:** próba 13 min wystarczy na 2 × 3 min i uwagi. Nowe czasy: wzór 5, układanie 19, próba 12, poprawki 5, bilet 4.
- **Kto ma co robić:** każda osoba bierze co najmniej jeden slajd i mówi swoje zdanie na głos.
- **Uwagi dla pary, gotowy wzór:** *„Zrozumieliśmy, że… Nie wiemy jeszcze… Uwierzylibyśmy bardziej, gdyby…”*
- **Szybcy:** odpowiedzi na trzy pytania „Skąd wiecie, że…”. **Wolni:** 4 slajdy: problem, dowód, rozwiązanie, wynik.

### 2.12 Lekcja 12. Demo Day
- **Czas:** 8 zespołów × 4 min (3 mówienia, 1 pytanie i zmiana) = dokładnie 32 min. Przy 12 zespołach nawet 2,5 min bez pytań daje 30 min. **Powyżej 8 zespołów: dwie grupy w dwóch kątach sali** albo dwie lekcje.
- **Kto ma co robić:** słuchacze czekają 28 min. Przydziel recenzentów: zespół 1 ocenia dowody zespołu 2, zespół 2 zespołu 3 i tak dalej. Tylko recenzent zadaje pytanie. Karta 12 wystarczy.
- **Kod R V.25** (wykorzystuje uwagi po prezentacji) powinien być „częściowo”: po Demo Day nikt już nic nie zmienia. Pełniej robi to lekcja 11.
- **Nowe czasy:** zasady 3, prezentacje 32, głosowanie 4, zakończenie z samooceną 6.

## 3. Kolejność pojęć i trudność
Trudność na ogół rośnie: obserwacja, rozmowa, test, jedna zmienna, obliczenie, ryzyko, opowieść. Skoki są dwa: lekcja 5 (za dużo naraz) i lekcja 8 (matematyka).

| Pojęcie | Pierwsze użycie | Wyjaśnione | Co zrobić |
|---|---|---|---|
| dowód | L1 („pierwszy dowód”) | nigdzie w słowniczku | hasło od L1: „Coś, co się wydarzyło i można to pokazać. Nie obietnica.” |
| próg | L4 (granica testów) | L8 (inne znaczenie) | w L4 „granica” |
| reklama, ludzie, jakość | L5 | L6, L7, brak | schować do czasu; „Jakość: jak dobre jest to, co dostaje klient. Zmienia się powoli.” |
| opinia o firmie | L5, wynik | L7 pośrednio | „Opinia: co mówią o Was klienci. Rośnie z jakością, spada, gdy ktoś odchodzi z niczym.” |
| prognoza | L5 | brak | „Prognoza: przewidywanie, ilu przyjdzie klientów. Może się pomylić.” |
| koszty stałe | L5 | L5 słowniczek, L8 wzór | jedna definicja, patrz 2.8 |
| koszt zmienny | nie pada | nie | podać w L8 jako szkolną nazwę kosztu jednej sprzedaży |
| cel z liczbą i terminem | L5 | L5 | dobrze |
| ryzykowne założenie | L3 | L3 | dobrze |

## 4. Ocenianie
### 4.1 Punkty gry a stopień: tekst dla nauczyciela
> **Punkty gry to nie stopień.** Liczą, czy wpisy zespołu są pełne i jak poradziła sobie firma w grze. Nie mówią, co umie konkretna osoba. Wynik zależy też od wydarzeń w grze i głosów klasy.
> **Co może być podstawą oceny:** bilety wyjścia, obliczenia na kartach, prezentacja, odpowiedź na pytanie „Skąd wiecie, że…”.
> **Czego nie oceniaj:** miejsca w rankingu, stanu konta, porzucenia pomysłu, nieobecności.
> O skali, wagach i przeliczaniu decyduje statut Twojej szkoły.

Ranking jest dziś włączony od startu (`show_rank default 1`). Lepiej domyślnie go ukryć i pokazać w lekcji 12 [OCENA].

### 4.2 Kartka dla uczniów i rodziców, przed lekcją 1
> **Jak będziemy oceniać projekt „Vairo”**
> Przez 12 lekcji zespoły prowadzą firmę w grze. Punkty w grze służą zabawie i nie zamieniają się w stopień.
> Oceniane są cztery rzeczy: zbieranie dowodów, obliczenia i wnioski, praca w zespole, prezentacja. Opis jest na kartce kryteriów.
> Po lekcjach są krótkie bilety wyjścia. Służą do sprawdzenia, co trzeba jeszcze wyjaśnić. Nauczyciel powie wcześniej, który z nich będzie na ocenę.
> Kto był nieobecny, odpowiada na pytania w innym, umówionym terminie.
> Zasady wynikają ze statutu szkoły. W razie pytań prosimy o kontakt z nauczycielem.

### 4.3 Kryteria na jednej kartce
| Kryterium (kogo dotyczy) | Jeszcze nie | Podstawowo | Dobrze | Bardzo dobrze |
|---|---|---|---|---|
| **1. Dowody** (zespół, L1–4) | są pomysły i opinie, brak faktów | jest problem i co najmniej jeden fakt z rozmowy | fakty z trzech rozmów i testów, decyzja z nich wynika | także dowód przeciw pomysłowi i wyjaśnienie, który dowód jest mocniejszy |
| **2. Obliczenia i wnioski** (uczeń, L5–10, bilety) | myli przychód z zyskiem | liczy z pomocą wzoru lub przykładu | liczy samodzielnie i mówi, co wynik oznacza | przewiduje, co się zmieni po zmianie ceny albo kosztów |
| **3. Praca w zespole** (uczeń, cały projekt) | nie podejmuje zadania | wykonuje zadanie po przypomnieniu | wykonuje swoje zadanie i słucha innych | pomaga innym zabrać głos albo rozwiązać spór |
| **4. Prezentacja i obrona** (uczeń, L11–12) | mówi bez związku z projektem | przedstawia swój slajd | podaje dowód i odpowiada na pytanie | przyznaje, czego nie sprawdzono, i mówi, jak to sprawdzić |

Związek z podstawą: 1 → P VI.4, R V.6; 2 → P III.4, P VI.8, w rozszerzeniu R V.20; 3 → P I.8 i P II.3; 4 → P VI.10. P I.8 nie ma dziś w `podstawa.ts`.

**Najmniej pracy:** zaznacz po jednym polu w wierszu. Kryterium 1 zaznaczasz raz dla zespołu, 2 z trzech biletów (proponowane: 5, 8, 9), 3 na podstawie samooceny i krótkiej obserwacji, 4 podczas Demo Day. Przy klasie 32 osób bilet na ocenę to ok. 15 minut sprawdzania [OCENA].

### 4.4 Informacja zwrotna: gotowe zdania (cztery części z § 12)
> **Dobrze:** „Pytacie o to, co się wydarzyło, a nie o opinie.” / „Obliczenie jest poprawne.”
> **Do poprawy:** „Brakuje osoby, której to dotyczy.” / „Podany jest przychód, a pytanie było o zysk.”
> **Jak poprawić:** „Dopiszcie, kto i kiedy ma ten kłopot.” / „Od przychodu odejmijcie wszystkie koszty.”
> **Co dalej:** „Przed następną rozmową ułóżcie pytanie zaczynające się od »Kiedy ostatnio…«.” / „Policzcie to samo dla wyższej ceny.”

**Uzasadnienie oceny:** *„Ocena opiera się na: … (bilet, karta, prezentacja). Mocna strona: … Do poprawy: … Następny krok: …”*

W aplikacji: te zdania mogą być przyciskami przy „Odeślij do poprawy”. To nie wydłuża lekcji.

### 4.5 Samoocena, lekcja 12 (papier, 3 minuty)
> Zaznacz: tak / częściowo / jeszcze nie.
> 1. Zadaję pytania o fakty, a nie o opinie.
> 2. Umiem wyjaśnić, czym przychód różni się od zysku.
> 3. Umiem policzyć próg rentowności z wzorem przed sobą.
> 4. Mam swój wkład w pracę zespołu. Jaki? ____________
> 5. Ktoś z zespołu mi pomógł. W czym? ____________
> 6. Następnym razem zrobię inaczej: ____________

Samooceny nie zamieniaj na stopień. Pomaga w rozmowie. Na jednego ucznia mówi się „Ty”, dlatego kartka jest w 1. osobie.

## 5. Bilety wyjścia: 24 pytania z kluczem
**Zasady dla nauczyciela:** 5 minut, na papierze, każdy sam, bez rozmów. Podziel kartki na trzy stosy: „rozumie”, „prawie”, „wyjaśnić”. Jeśli trzeci stos jest największy, zacznij od tego następną lekcję. Imię zostaje na papierze, nie w grze. Można odpowiadać ustnie albo rysunkiem.
**Punkty (gdy bilet jest na ocenę):** 2 pełna odpowiedź, 1 częściowa, 0 brak. Razem 4.

**Lekcja 1**
1. Które zdanie opisuje problem? A „Zrobimy aplikację do kolejek.” B „Uczniowie nie zdążają zjeść, bo kolejka w sklepiku trwa całą przerwę.” Dlaczego?
   *Klucz: B. Wiadomo, kto ma kłopot i kiedy. A to pomysł na rozwiązanie.*
2. Popraw zdanie „Ludzie nie lubią czekać” tak, żeby było wiadomo, kto, gdzie i co traci.
   *Klucz: np. „Pacjenci przychodni czekają rano godzinę i spóźniają się do pracy”. Muszą być: osoba, sytuacja, strata.*

**Lekcja 2**
1. Popraw pytanie: „Czy kupisz naszą aplikację do nauki?”
   *Klucz: pytanie o przeszłość, np. „Jak ostatnio uczyłeś się do sprawdzianu?”, „Za co ostatnio zapłaciłaś, żeby się nauczyć?”.*
2. Kto daje mocniejszy dowód? A „Świetny pomysł, na pewno kupię.” B „W zeszłym tygodniu dałem koledze 20 zł, żeby mi to naprawił.” Dlaczego?
   *Klucz: B. To się wydarzyło i kosztowało. A to tylko obietnica.*

**Lekcja 3**
1. Po co robi się prototyp? A żeby ładnie wyglądał, B żeby coś sprawdzić przed wydaniem dużych pieniędzy, C żeby od razu go sprzedawać.
   *Klucz: B.*
2. Pomysł: dowóz kanapek na drugą przerwę. Podaj jedną rzecz, która musi być prawdą, żeby to zadziałało.
   *Klucz: np. uczniowie są wtedy głodni, zapłacą tyle, ile trzeba, dostawa zdąży na przerwę. Nie wystarczy „pomysł musi być dobry”.*

**Lekcja 4**
1. Dlaczego granicę („ile testów musi się udać”) ustala się przed testami?
   *Klucz: po testach łatwo dopasować ją do wyniku, który nam pasuje.*
2. Pięć osób mówi „fajne”. Trzy z czterech nie umiały użyć prototypu. Co ważniejsze i co zrobić?
   *Klucz: ważniejsze jest to, co ludzie zrobili. Trzeba zmienić prototyp i sprawdzić ponownie albo porzucić pomysł.*

**Lekcja 5**
1. Firma A: 100 klientów po 20 zł, koszty 1500 zł. Firma B: 60 klientów po 30 zł, koszty 1000 zł. Kto ma większy zysk?
   *Klucz: B. A: 2000 − 1500 = 500 zł. B: 1800 − 1000 = 800 zł.*
2. Cena rośnie, reszta się nie zmienia. Co zwykle stanie się z liczbą klientów? Czy zysk na pewno spadnie?
   *Klucz: klientów będzie mniej. Zysk nie musi spaść, bo każdy klient zostawia więcej, a kosztów może być mniej.*

**Lekcja 6**
1. Reklama za 1000 zł przyciągnęła 50 dodatkowych klientów. Ile kosztował jeden? Kiedy to się opłaca?
   *Klucz: 1000 ÷ 50 = 20 zł. Opłaca się, gdy na jednym kliencie zostaje więcej niż 20 zł.*
2. Które hasło jest lepsze? A „Najlepszy serwis w mieście!” B „Rower oddany rano, gotowy po lekcjach.” Dlaczego?
   *Klucz: B. Wiadomo, dla kogo jest i co zyska. A może napisać każdy.*

**Lekcja 7**
1. Przyjdzie 300 klientów. Jedna osoba obsłuży 120. Ile osób potrzeba?
   *Klucz: 300 ÷ 120 = 2,5, czyli 3. Dwie obsłużą tylko 240.*
2. Czy pracownik kosztuje firmę tyle, ile dostaje na konto? Dlaczego?
   *Klucz: nie, więcej. Firma płaci też składki, a z pensji odchodzą składki i podatek.*

**Lekcja 8**
1. Koszty stałe 6000 zł, cena 40 zł, koszt jednej sprzedaży 10 zł. Ile wynosi próg?
   *Klucz: 40 − 10 = 30. 6000 ÷ 30 = 200 sprzedaży. Przy 200 zysk wynosi zero.*
2. Firma z tym progiem sprzedała 180 sztuk. Zarobiła czy straciła? Ile?
   *Klucz: straciła. Brakuje 20 sprzedaży × 30 zł = 600 zł.*

**Lekcja 9**
1. Szansa awarii 20%, strata 4000 zł. Zabezpieczenie kosztuje 500 zł. Czy warto je kupić?
   *Klucz: 0,2 × 4000 = 800 zł. 800 > 500, więc warto.*
2. Firma nie kupiła tego zabezpieczenia i nic się nie zepsuło. Czy to dowód, że decyzja była dobra?
   *Klucz: nie. To mogło być szczęście. Decyzję ocenia się po tym, co było wiadomo wcześniej.*

**Lekcja 10**
1. W maju firma podniosła cenę i trwał szczyt sezonu. Zysk wzrósł. Czy na pewno przez cenę?
   *Klucz: nie wiadomo, bo zmieniły się dwie rzeczy naraz. Trzeba porównać miesiące, w których zmieniła się jedna.*
2. Tańszy dostawca nie chce powiedzieć, w jakich warunkach pracują jego ludzie. Podaj jeden zysk i jedno ryzyko tej zmiany.
   *Klucz: zysk: niższy koszt. Ryzyko: krzywda pracowników, utrata zaufania klientów. Pełna odpowiedź zawiera oba.*

**Lekcja 11**
1. Który slajd przekonuje bardziej? A „Wszyscy pokochają nasz produkt.” B „Cztery z pięciu osób znalazły salę bez pomocy.” Dlaczego?
   *Klucz: B. To wynik sprawdzenia. A to obietnica.*
2. Ułóż w dobrej kolejności: wynik, problem, rozwiązanie, dowód, że problem istnieje.
   *Klucz: problem, dowód, rozwiązanie, wynik. Inną kolejność uznaj, jeśli zaczyna się od człowieka i jest uzasadniona.*

**Lekcja 12** (zamiast stopnia: rozmowa albo samoocena 4.5)
1. Podaj jeden dowód, który pokazał inny zespół. Czy był mocny? Dlaczego?
   *Klucz: konkretny fakt z prezentacji i ocena siły: działanie lub wydatek mocniejsze niż opinia.*
2. Jaką jedną rzecz trzeba sprawdzić, zanim ta firma powstanie naprawdę? Jak?
   *Klucz: konkretne pytanie i prosty sposób sprawdzenia, np. próba z pięcioma klientami.*

**W aplikacji:** dodać do `lekcje.ts` pole `bilet: { pytanie, klucz }[]`, wydruk 4 biletów na A4 (bez klucza), klucz tylko w scenariuszu. Uczeń nie wpisuje odpowiedzi do gry: brak danych osobowych i brak oceniania przez program zostają zachowane.

## 6. Dostosowania
**Zasada:** dostosowuje się drogę i formę, a podstawowy cel lekcji zostaje. O ewentualnej zmianie wymagań decyduje nauczyciel na podstawie dokumentów lub rozpoznania (1.4). Nie pokazuj klasie, dla kogo jest zmiana.

| Kto | Co zrobić w tej grze | Czego unikać |
|---|---|---|
| Dysleksja | ktoś z zespołu czyta polecenie cicho; druk co najmniej 12 pkt, tekst do lewej; bilet ustnie; oceniasz treść, nie pisownię | wywoływania do głośnego czytania (L6 hasła, L11) |
| Dysgrafia | pisanie na klawiaturze, zaznaczanie, odpowiedź ustna | oceny czytelności karty |
| Dyskalkulia | kalkulator, działanie z lukami, liczby z L8 zapisane na kartce; liczy się tok myślenia | oceniania samego wyniku |
| Słabe czytanie | „Prostsze teksty”, słowniczek, najpierw pokaz na tablicy, po jednym poleceniu | czytania całej karty 4 naraz |
| Niesłyszenie, słabszy słuch | rozmowy L2 w cichym kącie, pytania na kartce, osoba mówiąca twarzą do rozmówcy | mówienia do tablicy |
| Słabszy wzrok, ruch | wydruk powiększony; mapa bólu ma suwaki i strzałki zamiast przeciągania | spaceru w L3 bez wolnego przejścia |
| Spektrum autyzmu, lęk | rola z instrukcją, uprzedzenie o zmianie rozmówców, jedna znana para w L2, w L12 slajdy lub nagranie | nagłego wywołania do mówienia |
| ADHD | krótkie role ze zmianą co krok, widoczny minutnik, prawo do ruchu w L2 i L3 | czekania 30 minut w L12 bez zadania |
| Uczeń zdolny | zadania „Szybcy” z rozdz. 2, rola recenzenta | dokładania większej liczby takich samych wpisów |

Zalecenia dla dysgrafii, dysortografii, dyskalkulii i głośnego czytania są zgodne z ORE (J. Rafał-Łuniewska, 2021, s. 17–18): https://ore.edu.pl/wp-content/uploads/2015/03/dostosowanie-wymagan-edukacyjnych-wobec-uczniow-ze-specyficznymi-trudnosciami-w-uczeniu-sie.pdf . Kalkulator, wielkość druku i wiersze o słuchu, spektrum i ADHD to praktyka metodyczna [OCENA], nie cytat z przepisu.

**Co zmienić w aplikacji:** „Prostsze teksty” zmieniają dziś tylko zadanie rundy i rozwijają słowniczek [KOD: `PROSTO`]. Ekrany misji, dylematy i karty pracy zostają trudne. Uprościć najpierw karty 4, 8 i 9.

**Uczniowie z Ukrainy i inni uczący się polskiego**
- Para z osobą, która mówi wolno i nie odpowiada za nich. Bilet: wolno rysować, liczyć, pisać pojedynczymi słowami albo po ukraińsku. Oceniasz biznes, nie polszczyznę.
- Rozmowa L2 może się odbyć w ich języku, wniosek po polsku jednym zdaniem.
- Rozpoznanie braków językowych może być podstawą pomocy i dostosowania. Nie potrzeba do tego orzeczenia, wystarczy objęcie pomocą w szkole (1.4).
- Słowniczek do druku. **[NIEPOTWIERDZONE: przed drukiem musi go sprawdzić osoba znająca ukraiński]**

| polski | ukraiński | polski | ukraiński |
|---|---|---|---|
| problem | проблема | koszty stałe | постійні витрати |
| dowód | доказ | koszt zmienny | змінні витрати |
| założenie | припущення | próg rentowności | точка беззбитковості |
| klient | клієнт | ryzyko | ризик |
| cena | ціна | reklama | реклама |
| popyt | попит | reklamacja | рекламація, скарга |
| przychód | виручка | pracownik | працівник |
| zysk / strata | прибуток / збиток | decyzja | рішення |

**Nieobecni**
Dziś [KOD]: rundy 1–4 zespół uzupełni do wejścia na rynek, zamkniętych miesięcy już nie. Dla jednej nieobecnej osoby nie ma nic.
> **Karta powrotu (2 minuty, prowadzi osoba z zespołu)**
> 1. Nasza firma pomaga: ______ w: ______
> 2. Na ostatniej lekcji zdecydowaliśmy: ______
> 3. Zrobiliśmy tak, ponieważ: ______
> 4. Dziś Twoja rola to: ______

- Nieobecny odpowiada na 2 pytania z biletu później, ustnie lub pisemnie. Bez jedynki za nieobecność.
- Zespół poniżej 2 osób: dołącz go na ten dzień do innego jako „doradców”; decyzję w swojej firmie zapisują sami.
- Punkty zespołu nie spadają przez nieobecność jednej osoby, ale miesiąc bez decyzji nie daje punktów. Poproś dowolną osobę z numerem zespołu o zapis.

## 7. Krótsza ścieżka
### 7.1 Osiem lekcji (wymaga zmiany w aplikacji)
| Nr | Z czego | Zawartość | Co wypada |
|---|---|---|---|
| 1 | L1 | bez zmian | nic |
| 2 | L2 | rozmowy w parach | nic |
| 3 | L3 + L4 | zdanie 6, prototyp 14, jeden test „Pokaż i milcz” 12, decyzja 8, bilet 5 | żetony, waga, trudne pytania |
| 4 | L5 | bez zmian | nic |
| 5 | L6 + L7 | reklama 12, ludzie 12, decyzje 7, wyniki 9, bilet 5 | szkolenie, dylemat reklamacji |
| 6 | L8 | bez zmian | nic |
| 7 | L9 + L10 + L11 | ryzyko 9, decyzje i wyniki 10, układanie slajdów 21, bilet 5 | mapa firmy, dylematy, porównanie miesięcy, próba |
| 8 | L12 | po 3 min na zespół | nic |

**Punkty podstawy (przypisania z `lekcje.ts`)**
- **Wypadają:** P VI.6, R V.10 (mapa firmy), P VI.9 i R V.22 (etyka), P III.8 (reklamacja), R V.15 (praca).
- **Słabną do „częściowo”:** P II.5, R I.16, R V.23.
- **Zostają:** P III.4, P VI.4, P VI.8, P VI.10, R I.3, R V.6, R V.8, R V.19, R V.20.
- Etykę warto uratować jedną 10-minutową rozmową o fałszywych opiniach na innej lekcji BiZ.
- Technicznie: 4 miesiące rynku zamiast 6, nowe przeliczenie `par`, ponownie `npm run balans`. Raport ma wypisywać tylko punkty z odbytych lekcji.

### 7.2 Dziewięć lekcji, możliwe od razu bez programowania
1: runda 1 · 2: runda 2 · 3: rundy 3 i 4 · 4: runda 5 · 5: rundy 6 i 7 · 6: runda 8 · 7: rundy 9 i 10 · 8: runda 11 · 9: runda 12.
Prowadzisz dwie rundy jedna po drugiej: „Zakończ rundę”, od razu „Zacznij lekcję”. Punktacja 0–100 działa bez zmian. Wady: minutnik pokazuje 45 min dla każdej rundy, a na dwie rundy w lekcji zostaje po ok. 20 min, więc kart pracy nie drukuj wszystkich. Nie testowano w klasie.
**Rekomendacja:** szkole pokazać 9 lekcji już teraz, 8 zaprogramować po pierwszym pilotażu.

## 8. Lista zmian według wpływu
| # | Zmiana | Gdzie | Praca |
|---|---|---|---|
| 1 | Test cen liczy zysk po pensjach i czynszu, zieleń dopiero dla zysku | L5, `misje.tsx` | mała |
| 2 | Bilety wyjścia: dane, druk, 5 min w planie | wszystkie, rozdz. 5 | mała/średnia |
| 3 | Kartka kryteriów, kartka zasad, samoocena do druku | `src/app/druk`, rozdz. 4 | mała |
| 4 | Rozmowy w parach, dwie karty na zespół, własne pytanie przed rozmową, zdanie o prywatności | L2 | mała |
| 5 | „Czynsz i rachunki” zamiast „Koszty stałe”, w L4 „granica” zamiast „próg” | L4, L5–10, karta 8 | mała |
| 6 | Mapa firmy z L9 do L10, przenieść P VI.6 i R V.10 | L9, L10, karty 9 i 10 | mała |
| 7 | L5: najpierw cena i ludzie, reszta pod „Więcej decyzji” | `rynek.tsx` | mała |
| 8 | Cel i „Udało się, jeśli…” na tablicy i w scenariuszu | tabela 2.0 | mała |
| 9 | Ranking domyślnie ukryty | `db.ts` | mała, decyzja właściciela |
| 10 | Recenzenci i dwie grupy powyżej 8 zespołów, R V.25 „częściowo” | L12 | mała |
| 11 | Zastępczy przykład w L8 dla zespołu bez poprzedniego miesiąca | `Prog` | mała |
| 12 | Karta powrotu, słowniczek PL–UA po sprawdzeniu | druk | mała |

## 9. Czego nie potwierdzono
- Aktualnego brzmienia art. 44b, 44e ustawy o systemie oświaty; treści zmian z 2024 poz. 438 i 2025 poz. 778.
- Warunków realizacji BiZ w tekście 2024 poz. 1019 i 2023 poz. 312.
- Osobnych zasad oceniania uczniów z Ukrainy po 1.09.2026: nie znaleziono, a brak wyniku nie dowodzi, że ich nie ma.
- Słowniczka ukraińskiego, czasów lekcji i trudności biletów w prawdziwej klasie.
- Pustego ekranu w L8: wniosek z kodu, nie odtworzono.

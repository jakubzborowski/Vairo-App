# M3. Brakujące tematy podstawy: projekt misji

Stan: 25.12.2026. Repo `/home/claude/vairo-szkoly` tylko czytane. Liczby silnika sprawdzone na kopii w `/tmp/m3sim`, nie w repo.

## 0. Wynik w skrócie

| # | Temat | Lekcja | Misja | Min | Skutek w silniku |
|---|---|---|---|---|---|
| 1 | P VI.5 własność intelektualna | 3 | „Czyje to jest?” | 5 | brak, 0 punktów |
| 2 | P VI.9 etyka, korupcja, CSR | 10 | „Gdzie jest granica?” | 6 | brak; zostaje dylemat o dostawcy |
| 3 | P II.2 SMART | 5 | „Cel, który da się sprawdzić” (zastępuje ekran „Cel”) | 6 | brak |
| 4 | P II.4 harmonogram i budżet, P II.1 etapy | 6 | „Plan kampanii” | 8 | brak |
| 5 | P VI.7 źródła finansowania | 7 | „Skąd wziąć 4000 zł?” | 8 | tak, opisany w 5.3 |
| 6 | P VI.6 wniosek z otoczenia | 9 | bez misji, zmiana tekstu karty 9 | 0 | brak |

Każda z lekcji 3, 5, 6, 7 i 10 dostaje jedną nową rzecz. Nauczyciel nie dostaje żadnego kliknięcia.

**Jeden komponent robi większość pracy.** Misje 1, 2, połowa 5 i końcówka 4 to to samo: „do każdej karty wybierz jedną odpowiedź, od razu widzisz dlaczego”. Wystarczy jeden komponent `Dopasuj` (karty, opcje, właściwa opcja, informacja zwrotna). Wzorem jest istniejący `Trening` z `rozmowa.tsx`. Nowe mechaniki są tylko dwie: siatka planu (4) i wybór finansowania (5).

Zasady `Dopasuj`:
- jedna karta naraz, licznik „2 z 6”, duże przyciski jeden pod drugim (telefon);
- zła odpowiedź pokazuje wyjaśnienie i pozwala wybrać jeszcze raz, bez kary i bez punktów;
- po ostatniej karcie jedno zdanie podsumowania.

---

## 1. Własność intelektualna (P VI.5) → lekcja 3

### 1.1. Fakty

| Fakt | Pewność | Źródło |
|---|---|---|
| Prawo autorskie chroni konkretną formę (tekst, grafikę, muzykę), a nie pomysł. Powstaje samo, w Polsce nie ma rejestru utworów, znak © nie jest wymagany. | potwierdzone | [UPRP, Własność intelektualna w Twojej szkole](https://uprp.gov.pl/sites/default/files/2022-05/W%C5%82asno%C5%9B%C4%87%20intelektualna%20w%20Twojej%20szkole.pdf), [PARP 2025](https://www.parp.gov.pl/attachments/article/90311/PARP_p_autorskie_rozmowa_2025.pdf) |
| Prawa majątkowe wygasają 70 lat po śmierci twórcy. | potwierdzone | UPRP, jw. |
| Znak towarowy odróżnia towary lub usługi jednej firmy od innych. Trzeba go zgłosić. 10 lat, można przedłużać. | potwierdzone | UPRP, jw.; [UPRP, W pigułce](https://www.uprp.gov.pl/sites/default/files/2024-03/Ochrona%20w%C5%82asno%C5%9Bci%20przemys%C5%82owej%20w%20pigu%C5%82ce.pdf) |
| Wzór przemysłowy chroni wygląd produktu. Trzeba go zgłosić. Najwyżej 25 lat. | potwierdzone | jw. |
| Patent chroni nowe rozwiązanie techniczne. Trzeba go zgłosić. Najwyżej 20 lat. Ujawnienie przed zgłoszeniem odbiera nowość. | potwierdzone | UPRP dla szkół |
| Zdjęcie z internetu nie jest „niczyje”. Potrzebna jest licencja albo dozwolony użytek. | potwierdzone | PARP 2025 |
| Zapłata za logo nie przenosi praw. Trzeba umowy na piśmie. | potwierdzone | PARP 2025 |
| Znak w jednej klasie: zgłoszenie 400 zł przez internet albo 450 zł na papierze, 400 zł za 10 lat, 90 zł za publikację. **Razem 890 zł przez internet, 940 zł na papierze.** | kwoty z rozporządzenia z 2016 r.; suma 940 zł zgadza się z kancelarią (17.11.2026) | [Dz.U. 2016 poz. 1623](https://eli.gov.pl/api/acts/DU/2016/1623/text.html), [rpms.pl](https://rpms.pl/rejestracja-znaku-towarowego-ile-kosztuje/) |
| Zgłoszenie wzoru 300 zł, wynalazku 500 zł przez internet lub 550 zł na papierze. | tylko rozporządzenie z 2016 r. | jw. |
| Rząd proponuje jedną, niższą opłatę za znak (projekt UC81). To **projekt**, nie prawo. | potwierdzone jako projekt | [OSR z 29.06.2026](https://www.igwp.org.pl/wp-content/uploads/2026/07/Zalacznik-nr-3-OSR-UC81-29.06.2026-1.pdf) |

**Niepotwierdzone:** aktualnej tabeli opłat na stronie uprp.gov.pl nie udało się otworzyć. Przed drukiem ktoś musi ją sprawdzić. Dlatego kwota jest tylko w podpowiedzi dla nauczyciela, a nie w ekranie ucznia.

### 1.2. Misja „Czyje to jest?”

Miejsce: nowy ostatni krok ucznia w rundzie 3, po „Budowaniu”. 6 kart na `Dopasuj`.

**Polecenie:** „Macie już prototyp. Sprawdźcie, co w nim jest naprawdę Wasze. Do każdej karty wybierzcie właściwą ochronę.”

**Opcje kart 1–5** (stałe, w tej samej kolejności):
- Prawo autorskie: działa samo
- Znak towarowy: trzeba zgłosić
- Wzór przemysłowy: trzeba zgłosić
- Patent: trzeba zgłosić
- Nic tego nie chroni

| Karta | Właściwa | Dobrze | Źle |
|---|---|---|---|
| Nazwa i logo Waszej firmy | Znak towarowy | „Tak. Znak odróżnia Was od innych firm. Najpierw sprawdźcie, czy ktoś już go nie ma.” | „Pomyślcie, po czym klient pozna, że to Wy, a nie konkurencja.” |
| Tekst i rysunek z Waszej ulotki | Prawo autorskie | „Tak. Ochrona działa od chwili, gdy je stworzyliście. Niczego nie trzeba zgłaszać.” | „To Wasz własny tekst i rysunek. Czy trzeba to gdzieś zgłaszać?” |
| Nietypowy kształt opakowania | Wzór przemysłowy | „Tak. Wzór chroni wygląd produktu, a nie to, jak działa.” | „Chodzi o wygląd rzeczy, a nie o nazwę ani o działanie.” |
| Nowy mechanizm, którego nikt wcześniej nie zrobił | Patent | „Tak. Nie pokazujcie go nikomu przed zgłoszeniem. Pokazany przestaje być nowy.” | „To rozwiązanie techniczne. Która ochrona dotyczy wynalazków?” |
| Sam pomysł: „zróbmy naklejki z trasą do sal” | Nic tego nie chroni | „Tak. Pomysł może mieć każdy. Chronione jest dopiero to, co z niego zrobicie.” | „To na razie tylko myśl. Czy da się zabronić innym myśleć o tym samym?” |

**Karta 6.** „W internecie jest ładne zdjęcie. Chcecie je dać na ulotkę.”
- „Bierzemy, bo jest w internecie” → „Zdjęcie ma autora lub autorkę. To, że je widać, nie znaczy, że wolno go użyć.”
- „Bierzemy i podpisujemy, kto je zrobił” → „Podpis to za mało. Potrzebna jest zgoda na użycie.”
- „Szukamy zdjęcia z licencją, która na to pozwala, albo robimy własne” → **dobrze**: „Tak. Własne zdjęcie to najprostsza droga.”

**Podsumowanie:** „Pomysł może skopiować każdy. Nazwę, wygląd i wynalazek można zgłosić. Tekst i zdjęcie są chronione od razu.”

### 1.3. Lekcja 3 po zmianie (45 min)

| Krok | Było | Jest |
|---|---|---|
| Jedno zdanie | 8 | 7 |
| Co może nas zatopić | 6 | 6 |
| Budowanie | 21 | 18 |
| **Czyje to jest?** | – | **5** |
| Spacer po klasie | 10 | 9 |

**Krok w panelu:** „Zespoły sprawdzają, co w ich prototypie jest chronione. Gra tłumaczy każdą odpowiedź.”
**Zdanie nauczyciela:** „Konkurencja może wziąć Wasz pomysł. Czy może wziąć też Waszą nazwę?”
**Podpowiedź dla nauczyciela:** „Zgłoszenie znaku w jednej klasie i 10 lat ochrony to około 900 zł. Aktualne opłaty podaje uprp.gov.pl.”
**Słowniczek:** „Znak towarowy: nazwa albo logo zgłoszone w Urzędzie Patentowym. Inni nie mogą ich używać dla podobnych rzeczy.” · „Prawo autorskie: chroni to, co ktoś stworzył, na przykład tekst, zdjęcie lub muzykę. Działa od razu.”
**Karta 3, dopisek:** tabela „Element naszego prototypu | Co go chroni? | Czy trzeba zgłosić?”, wiersze: Nazwa, Rysunek i tekst, Wygląd, Sam pomysł.
**Branżówka (karty 1–5):** „Nazwa i logo salonu”, „Zdjęcia fryzur, które zrobił Wasz zespół”, „Nietypowy kształt pudełka na tort”, „Nowe narzędzie do odkręcania zapieczonych śrub”, „Pomysł: warsztat otwarty w niedzielę”. Opcje i odpowiedzi bez zmian.

**Zapis:** nowy blok `single` o kluczu `prawa`, `points: 0`, sześć pól `choice` z istniejącym mechanizmem `good`. Zapis i czyszczenie danych działają bez zmian. Suma dowodów zostaje 40. Uwaga: pasek postępu rundy 3 policzy te sześć pól, więc trzeba je uzupełnić w `createDemo`.
**Kod podstawy:** P VI.5 **ćwiczy** (punkt mówi o świadomości znaczenia ochrony).
**Zespół, który nie zrobił:** nic nie traci poza paskiem postępu.

---

## 2. Etyka, korupcja, odpowiedzialność (P VI.9) → lekcja 10

### 2.1. Fakty

| Fakt | Pewność | Źródło |
|---|---|---|
| Korupcja gospodarcza: wręczanie, przyjmowanie albo obiecywanie korzyści, żeby wpłynąć na działalność firmy. | potwierdzone | [CBA, broszura dla przedsiębiorców](https://cba.gov.pl/ftp/filmy/Broszura_przedsiebiorca_FINALNA.pdf), s. 10 |
| Łapówka w prywatnej firmie jest przestępstwem (art. 296a k.k.). Dotyczy osób kierujących i zatrudnionych, także na zleceniu. Kara od 3 miesięcy do 5 lat, dla dającej i biorącej strony. | źródła wtórne; tekst k.k. porównać przed drukiem | [standardyprawa.pl](https://standardyprawa.pl/akt/1/art/444), [poradnikprzedsiebiorcy.pl](https://poradnikprzedsiebiorcy.pl/-korupcja-gospodarcza-czym-objawia-sie-korupcja-w-sektorze-prywatnym) |
| Kto dał łapówkę i sam to zgłosi, zanim organy się dowiedzą, może uniknąć kary. | jw. | jw. |
| Nie ma kwoty, od której prezent staje się łapówką. | potwierdzone | CBA, s. 36 |
| Konflikt interesów: prywatny interes (rodzina, przyjaźń, pieniądze) może wpłynąć na decyzję w pracy. Sam nie jest oszustwem. Trzeba go ujawnić i odsunąć się od decyzji. | definicja urzędowa dotyczy administracji i funduszy UE; w firmie to dobra praktyka | [gov.pl](https://www.gov.pl/web/popcwsparcie/konflikt-interesow-w-kontekscie-funduszy-unijnych), [Forbes](https://www.forbes.pl/opinie/konflikt-interesow-w-firmie-jak-nim-zarzadzac-i-jakie-ma-znaczenie/5b4bk3z) |
| CSR: firma dobrowolnie bierze pod uwagę ludzi i środowisko. ISO 26000 wymienia 7 obszarów, m.in. prawa człowieka, pracę, środowisko, konsumentów. | potwierdzone | [PARP](https://www.parp.gov.pl/csr) |
| Kupowanie fałszywych opinii jest zakazane. | potwierdzone | [UOKiK, 30.07.2024](https://uokik.gov.pl/en/tag/falszywe-opinie) |

### 2.2. Misja „Gdzie jest granica?”

Miejsce: krok przed istniejącym dylematem „Tańszy dostawca”. 6 kart na `Dopasuj`.

**Polecenie:** „Sześć sytuacji z różnych firm. Zdecydujcie, co z nimi zrobić.”
**Opcje:** „W porządku” · „Konflikt interesów: powiedzieć i nie decydować” · „Łapówka: odmówić i zgłosić”

| Sytuacja | Właściwa | Informacja zwrotna |
|---|---|---|
| Dostawca daje wszystkim klientom ten sam kalendarz z logo. | W porządku | „Drobiazg dla wszystkich i nikt nie chce nic w zamian.” |
| Dostawca obiecuje osobie od zakupów 1000 zł do ręki, jeśli wybierze jego ofertę. | Łapówka | „Pieniądze za decyzję to łapówka. Firma przepłaci, a zarobi jedna osoba. To przestępstwo także w prywatnej firmie.” |
| Osoba od zakupów wybiera firmę swojego brata. Nikomu o tym nie mówi. | Konflikt interesów | „Oferta brata może być dobra. Problemem jest milczenie. Niech wybierze ktoś inny.” |
| Dostawca daje 5% rabatu każdemu, kto kupi 10 sztuk. Rabat jest na fakturze. | W porządku | „Zasada jest jawna i taka sama dla wszystkich. Zyskuje firma, a nie jedna osoba.” |
| Osoba z kierownictwa dostaje telefon od wykonawcy i przymyka oko na złą robotę. | Łapówka | „Łapówka nie musi być gotówką. Liczy się to, że ktoś dostał coś za nieuczciwą decyzję.” |
| Osoba prowadząca rekrutację ma wybrać między koleżanką a kimś obcym. | Konflikt interesów | „Znajomość to nie wina. Trzeba o niej powiedzieć i oddać decyzję komuś innemu.” |

**Zła odpowiedź:** „Zadajcie dwa pytania: kto na tym zyska i czy można o tym powiedzieć na głos?”
**Podsumowanie:** „Prosty test: czy możecie o tym opowiedzieć całej firmie? Jeśli nie, coś jest nie tak.”

**Dylemat o dostawcy:** liczby bez zmian. Do tekstu dochodzi: „Odpowiedzialna firma pyta też, komu szkodzi jej oszczędność.” Dzięki temu CSR jest nazwany, a nie tylko odegrany.

### 2.3. Lekcja 10 po zmianie (45 min)

| Krok | Było | Jest |
|---|---|---|
| Misja: przegląd | 10 | 8 |
| **Gdzie jest granica?** | – | **6** |
| Dylemat | 8 | 7 |
| Decyzje | 8 | 7 |
| Wyniki | 9 | 9 |
| Rozmowa | 10 | 8 |

**Krok w panelu:** „Zespoły oceniają sześć sytuacji. Potem zapytaj, która była najtrudniejsza.”
**Zdanie nauczyciela:** „Kto traci, gdy jedna osoba weźmie pieniądze za wybór dostawcy?”
**Przy dylemacie:** „Firma dobrowolnie dba o ludzi i środowisko. To społeczna odpowiedzialność, w skrócie CSR.”
**Słowniczek:** „Łapówka: korzyść dla jednej osoby za nieuczciwą decyzję. Nie musi to być gotówka.” · „Konflikt interesów: ktoś ma podjąć decyzję w pracy, a prywatnie zależy mu na wyniku.” · „CSR: firma dobrowolnie dba o ludzi i środowisko, a nie tylko o zysk.”
**Karta 10, dopisek:** „Dylemat: kto zyskuje, a kto traci? Pracownicy ____ Klienci ____ Środowisko ____ Firma ____”. Usunąć w zamian wiersz „Decyzja, którą dziś podjęlibyśmy inaczej” (jest w rozmowie).
**Branżówka:** warsztat: „Hurtownia obiecuje mechanikowi 1000 zł, jeśli będzie zamawiać tylko u niej”. Salon: „Osoba od zamówień kupuje kosmetyki w firmie brata i nikomu nie mówi”. Cukiernia: „Osoba z kierownictwa dostaje telefon i przyjmuje gorszą mąkę”.

**Zapis:** `misja.granica`, na przykład `"a,c,b,a,c,b"`. Runda 10 jest gotowa, gdy przegląd i sześć kart są zrobione.
**Kod podstawy:** P VI.9 **ćwiczy** (dziś jest wpisany, ale bez korupcji). CSR ćwiczony dopiero razem z omówieniem dylematu. W lekcjach 7 i 9 zostaje „częściowo”.
**Zespół, który nie zrobił:** bez skutku na rynku.

---

## 3. Cel SMART (P II.2) → lekcja 5

### 3.1. Fakty
Podstawa mówi: „definiuje cele projektu, wykorzystując technikę SMART” ([ZPE, LO i technikum](https://zpe.gov.pl/podstawa-programowa/szkola-ponadpodstawowa/biznes-i-zarzadzanie), [ZPE, branżowa](https://zpe.gov.pl/podstawa-programowa/branzowa-szkola-i-stopnia/biznes-i-zarzadzanie)). Rozwinięcie skrótu bywa różne. Przyjmujemy: **S** konkretny, **M** mierzalny, **A** osiągalny, **R** istotny, **T** określony w czasie. To przyjęta wersja, nie zapis z aktu.

### 3.2. Misja „Cel, który da się sprawdzić”

**Zastępuje** obecny ekran „Cel” (jeden suwak). Uczeń składa zdanie z trzech części, a potem robi dwa sprawdzenia.

**Polecenie:** „Złóżcie cel firmy na sześć miesięcy. Dobry cel przechodzi pięć prób.”

| Próba | Co robi uczeń | Opcje i informacja zwrotna |
|---|---|---|
| **S** Co dokładnie? | wybiera kafelek | „mieć na koncie” → „Konkret. Każdy zrozumie to tak samo.” · „być najlepszą firmą” → „Najlepszą w czym? Tego nie da się sprawdzić.” · „rozwijać się” → „To kierunek, a nie cel. Co ma się zmienić?” |
| **M** Ile? | ustawia obecny suwak 15 000–90 000 zł | „To [kwota] zysku średnio co miesiąc.” (jest już dziś) |
| **T** Do kiedy? | wybiera kafelek | „po szóstym miesiącu” → „Jest termin. Wtedy to sprawdzimy.” · „jak najszybciej” → „Czyli kiedy? Bez daty cel można odkładać bez końca.” · „kiedyś” → „Kiedyś nie ma w kalendarzu.” |
| **A** Czy to możliwe? | gra porównuje kwotę ze stałą tabelą | za nisko: „Tyle uda się prawie bez wysiłku. Podnieście poprzeczkę.” · w środku: „Ambitnie, ale to możliwe.” · za wysoko: „Prawie żaden plan tyle nie dał. Na pewno?” |
| **R** Po co Wam to? | wybiera kafelek | „żeby starczyło na pensje w słabszym miesiącu” → „Dobry powód. Firma bez zapasu upada przez jeden zły miesiąc.” · „żeby kupić lepszy sprzęt” → „Dobry powód. Wróci w rundzie 7.” · „żeby wygrać z innym zespołem” → „To zależy też od nich. Co ten cel da Waszej firmie?” |

**Gotowe zdanie na ekranie:** „Chcemy mieć na koncie **[kwota]** po szóstym miesiącu, żeby **[powód]**.” Pokazuje się potem przy wynikach zamiast samej kwoty.

**Tabela do próby A** = 20 000 zł + 0,3 × `par` oraz 20 000 zł + 1,2 × `par`:

| Rodzaj | Za nisko poniżej | Za wysoko powyżej |
|---|---|---|
| Usługa (też fryzjer, warsztat, transport) | 29 000 | 56 000 |
| Produkt (też sklep) | 31 400 | 65 600 |
| Aplikacja | 34 400 | 77 600 |
| Lokal (też cukiernia, bistro) | 30 800 | 63 200 |

Górna granica jest uczciwa: w `npm run balans` najlepsze plany, które reagują na każde wydarzenie, dochodzą do około 1,4–1,5 × `par`, a jeden stały plan zwykle do 0,5–0,9. „Za wysoko” tylko ostrzega, niczego nie blokuje.

Przycisk „Ustawiamy 30 000 zł” trzeba usunąć albo zmienić na 20 000 + 0,7 × `par`. Dziś dla aplikacji i lokalu podpowiadałby cel za niski.

### 3.3. Lekcja 5 po zmianie (45 min)

| Krok | Było | Jest |
|---|---|---|
| Zasady rynku | 8 | 7 |
| Popyt | 5 | 5 |
| Misja: test cen | 10 | 9 |
| **Cel SMART** | 10 razem | **6** |
| Decyzje | (jw.) | 7 |
| Wyniki | 12 | 11 |

W „Zasadach rynku” usunąć pytanie „Skąd w życiu można mieć takie pieniądze?”. Wróci jako misja w lekcji 7.

**Krok w panelu:** „Zespoły składają cel i sprawdzają go pięcioma pytaniami. Poproś jeden zespół o przeczytanie.”
**Zdanie nauczyciela:** „Po czym poznacie za sześć miesięcy, że się udało?”
**Słowniczek:** „Cel SMART: cel konkretny, z liczbą, możliwy, ważny dla Was i z terminem.”
**Karta 5, dopisek:** „Nasz cel: Chcemy ______ (co i ile) do ______ (kiedy), bo ______ (po co).”
**Branżówka, przykład na tablicy:** „Warsztat chce być znany” → „Warsztat chce mieć 40 napraw w marcu, żeby zatrudnić drugą osobę”.

**Zapis:** `misja.cel` zostaje liczbą (czytają ją wyniki). Dochodzi `misja.smart = "konto,szesc,pensje"`.
**Kod podstawy:** P II.2 **ćwiczy**. Uczciwe zastrzeżenie: to cel firmy w grze, a nie projektu szkolnego. W lekcji 4 zostaje „częściowo”.

---

## 4. Harmonogram, budżet i etapy (P II.4, P II.1) → lekcja 6

### 4.1. Fakty
- P II.4: „przygotowuje harmonogram i prosty budżet projektowy **na podstawie zebranych danych**”. Dlatego uczeń dostaje oferty z ceną i czasem, a nie wolne pole.
- P II.1: „rozumie istotę projektu, identyfikuje i omawia poszczególne etapy projektu oraz charakteryzuje je na wybranym przykładzie”. Uwaga na słowo „omawia”.
- Etapy według [ZPE](https://zpe.gov.pl/a/przeczytaj/DMUCo3QkI): inicjacja, planowanie, wykonanie, monitorowanie i kontrola, zamknięcie. W grze cztery: start, plan, praca, zakończenie. Kontrola trwa przez cały czas i tak o niej mówimy.
- Ceny ofert są **wymyślone** na potrzeby zadania.

### 4.2. Misja „Plan kampanii”

Miejsce: po „Kanale i haśle”, przed „Decyzjami”.

**Polecenie:** „Reklama ma ruszyć w tym miesiącu. Macie 6 okresów po 5 dni i najwyżej 1300 zł. Wybierzcie oferty i ustawcie terminy.”

**Dane:**

| Zadanie | Czas | Koszt | Kiedy może się zacząć |
|---|---|---|---|
| Ustalamy cel i odbiorców | 1 okres | 0 zł | od razu |
| Projekt: oferta **A** studio | 1 okres | 700 zł | po ustaleniu celu |
| Projekt: oferta **B** osoba, która zaczyna | 2 okresy | 400 zł | jw. |
| Druk albo nagranie: oferta **A** ekspres | 1 okres | 500 zł | po projekcie |
| Druk albo nagranie: oferta **B** zwykła | 2 okresy | 300 zł | jw. |
| Kampania działa | 1 okres | 300 zł | po druku lub nagraniu |
| Liczymy, ilu klientów przyszło | 1 okres | 0 zł | po kampanii |

**Wszystkie kombinacje (sprawdzone):**

| Projekt + druk | Okresy | Koszt | Wynik |
|---|---|---|---|
| A + A | 5 | 1500 zł | za drogo |
| A + B | 6 | 1300 zł | **dobrze** |
| B + A | 6 | 1200 zł | **dobrze** |
| B + B | 7 | 1000 zł | za długo |

Są dwa dobre plany i dwa różne błędy: brak pieniędzy i brak czasu. O to chodzi w tej misji.

**Obsługa na telefonie:** 5 wierszy, 6 kolumn (dni 1–5, 6–10, 11–15, 16–20, 21–25, 26–30). Uczeń dotyka zadania, potem okresu, w którym ma się zacząć. Pasek sam ma długość wybranej oferty. Przeciąganie jest dodatkiem, nie warunkiem. Zadania startują w pomieszanej kolejności. Na dole zawsze: „Koszt 1200 z 1300 zł. Koniec w 6. okresie.”

**Informacja zwrotna** (jedna naraz, pierwszy błąd):
- kolejność: „Nie da się drukować czegoś, czego jeszcze nie ma. Co musi być wcześniej?”
- nakładanie: „Te dwa zadania zachodzą na siebie, a drugie czeka na pierwsze.”
- za drogo: „Brakuje [kwota] zł. Gdzie możecie poczekać dłużej i zapłacić mniej?”
- za długo: „Nie zdążycie policzyć wyników. Gdzie warto dopłacić za czas?”
- dobrze: „Plan się zgadza. Zapłaciliście za szybkość tylko tam, gdzie było trzeba.”

**Końcówka: etapy projektu** (`Dopasuj`, 4 karty). „Każdy projekt ma cztery etapy. Co do czego pasuje?”

| Karta | Etap |
|---|---|
| Ustaliliście cel i odbiorców | Start |
| Porównaliście oferty, koszty i terminy | Plan |
| Powstaje projekt i druk, kampania działa | Praca |
| Policzyliście, ilu klientów przyszło | Zakończenie |

Zła odpowiedź: „Zapytajcie: czy to przed pracą, w trakcie, czy po niej?”
Podsumowanie: „Przez cały czas sprawdzacie, czy plan się zgadza. Jeśli nie, zmieniacie go.”

### 4.3. Lekcja 6 po zmianie (45 min)

| Krok | Było | Jest |
|---|---|---|
| Co się wydarzyło | 5 | 4 |
| Misja: kanał i hasło | 17 | 10 |
| **Plan kampanii** | – | **8** |
| Decyzje | 10 | 10 |
| Wyniki | 13 | 13 |

W „Wynikach” dodać jedno pytanie: „Wasza nauka w tej grze to też projekt. Co było startem, a co planem?”

**Krok w panelu:** „Zespoły wybierają oferty i układają terminy. Są dwa dobre plany.”
**Zdanie nauczyciela:** „Czas też kosztuje. Za co warto dopłacić, żeby zdążyć?”
**Rozwiązanie dla nauczyciela:** „Studio i zwykły druk: 1300 zł. Osoba początkująca i ekspres: 1200 zł. Oba plany kończą się 30. dnia.”
**Słowniczek:** „Harmonogram: lista zadań z terminami. Widać, co na co czeka.” · „Budżet: ile możecie wydać i na co.” · „Projekt: praca, która ma cel, początek i koniec.”
**Karta 6, dopisek:** pusta tabela 5 wierszy × 6 okresów z kolumną „Koszt”, pod nią: „Razem: ____ zł. Zostało: ____ zł.” Usunąć w zamian wiersz „Jakich słów używali ludzie…”.
**Branżówka** (te same liczby):
- warsztat: „akcja: przegląd przed zimą”; projekt ulotki, druk, akcja, liczenie aut;
- salon: „dzień metamorfoz”; zdjęcia, druk voucherów, dzień otwarty, liczenie wizyt;
- cukiernia: „torty na komunię”; zdjęcia tortów, druk menu, degustacja, liczenie zamówień.

W wersji „prostsze teksty” pierwsze zadanie jest już ustawione.

**Silnik: świadomie bez skutku.** Sprawdziłem wariant „dobry plan wzmacnia reklamę o 10%”. Dla części zespołów pogarszał wynik, bo dodatkowych klientów nie miał kto obsłużyć. Nagroda, która szkodzi, jest gorsza niż jej brak. Na ekranie: „Te 1300 zł to część budżetu reklamy. Gra nie pobierze ich drugi raz.”

**Zapis:** `misja.plan = "c1,pB2,wA4,k5,l6"` (zadanie, oferta, okres), `misja.etapy = "start,plan,praca,koniec"`. Wartość w `misja` może mieć najwyżej 90 znaków, więc krótkie kody są konieczne.
**Kody podstawy:** P II.4 **ćwiczy**. P II.1 **częściowo**: uczeń rozpoznaje etapy, ale „omawia” dopiero wtedy, gdy klasa odpowie na głos. P II.3 bez zmian (misja nie dzieli ról).

---

## 5. Źródła finansowania (P VI.7) → lekcja 7

### 5.1. Fakty

| Źródło | Prawdziwy koszt i ryzyko | Pewność i źródło |
|---|---|---|
| Oszczędności | Bez odsetek. Ryzyko: tracicie własne pieniądze. | wiedza ogólna |
| Rodzina | Do 36 120 zł od jednej osoby (liczone łącznie z 5 lat) bez zgłoszenia i podatku. Powyżej: PCC-3 w 14 dni i przelew. Ryzyko: spór w rodzinie. | kwoty: [podatki.gov.pl](https://www.podatki.gov.pl/poradniki-i-informatory/pozyczka-miedzy-czlonkami-najblizszej-rodziny-zwolnienie-od-podatku-pcc) |
| Dotacja z urzędu pracy | Najwyżej 6 przeciętnych wynagrodzeń (w lipcu 2026: 57 377,28 zł). Dla określonych osób, np. bezrobotnych. Firma musi działać co najmniej 12 miesięcy. Złamana umowa = zwrot z odsetkami. Potrzebne zabezpieczenie. **Nie dla kogoś, kto prowadził firmę w ostatnich 12 miesiącach.** | [Zasady, 2.07.2026](https://funduszeue.lubelskie.pl/assets/files/54757/dotacje_na_podjecie_dzialalnosci_gospodarczej_-_zasady_ubiegania_02_07_2026.pdf), [Zielona Linia](https://zielonalinia.gov.pl/dotacja-na-otwarcie-dzialalnosci-gospodarczej-z-urzedu-pracy/) |
| Pożyczka „Wsparcie w starcie” | Do 20 przeciętnych wynagrodzeń, 0,25% rocznie, spłata do 7 lat, do 12 miesięcy bez spłaty kapitału. Dla określonych osób, m.in. studentów ostatniego roku i bezrobotnych. Potrzebne zabezpieczenie. | [Zielona Linia](https://zielonalinia.gov.pl/pozyczka-na-podjecie-dzialalnosci-gospodarczej-41138/), [dane 2.07.2026](https://funduszeue.lubelskie.pl/assets/files/54758/fe_na_zalozeie_dz_g_02_07_2026.pdf) |
| Kredyt w banku | Oddajecie kwotę, odsetki i opłaty. Stopa referencyjna NBP: 3,75% (grudzień 2026). Kredyt dla firmy jest droższy. | stopa: [finwire.pl](https://finwire.pl/artykuly/stopy-nbp-grudzien-2026-bez-zmian-referencyjna-3-75); **typowego oprocentowania dla nowej firmy nie potwierdziłem, nie podawać** |
| Inwestor (anioł biznesu) | Nie oddajecie kwoty. Dajecie udziały i część kontroli. | [EY](https://www.ey.com/pl_pl/insights/strategy/fundusze-venture-capital-i-aniolowie-biznesu); **typowej wielkości udziału nie potwierdziłem** |
| Przedsprzedaż | Klient płaci przed dostawą. Ryzyko: trzeba dostarczyć albo oddać pieniądze. | wiedza ogólna, **bez źródła urzędowego** |

### 5.2. Misja „Skąd wziąć 4000 zł?”

**Krok 1. Każde pieniądze mają cenę** (3 min, `Dopasuj`, 5 kart).
**Polecenie:** „Skąd firmy biorą pieniądze? Dopasujcie, co trzeba dać w zamian.”

| Karta | Właściwa opcja | Informacja zwrotna |
|---|---|---|
| Własne oszczędności | Nic nie oddajecie, ale ryzykujecie swoim | „Najprościej. Jeśli się nie uda, tracicie własne pieniądze.” |
| Pożyczka albo kredyt | Oddajecie całość i odsetki | „Ratę płacicie także wtedy, gdy miesiąc był zły.” |
| Inwestor | Oddajecie część firmy i zysku | „Kwoty nie zwracacie. Za to decydujecie już wspólnie.” |
| Dotacja z urzędu pracy | Trzeba dotrzymać umowy | „Jest dla wybranych osób, które dopiero zaczynają. Zerwana umowa oznacza zwrot z odsetkami.” |
| Przedsprzedaż | Musicie potem dostarczyć towar | „Klient płaci dziś i czeka. Jeśli nie dostarczycie, oddajecie pieniądze.” |

Zła odpowiedź: „Pomyślcie, czego ta osoba albo instytucja będzie od Was chcieć za rok.”

**Krok 2. Wasz wybór** (5 min).
**Polecenie:** „Nowy sprzęt kosztuje 4000 zł. Obniża koszty stałe o 1200 zł miesięcznie. Zostały cztery miesiące. Policzcie, czy warto i za co go kupić.”

| Opcja | Tekst na karcie |
|---|---|
| Za swoje | „Płacicie 4000 zł od razu.” |
| Na raty | „Płacicie 4 × 1100 zł. Razem: ____ zł.” |
| Z inwestorem | „Nie płacicie nic. Oddajecie 25% zysku z każdego miesiąca do końca gry.” |
| Nie kupujemy | „Koszty zostają takie jak dziś.” |

**Liczenie na ekranie (trzy małe pola, sprawdzane od razu jak w rundzie 8):**
1. „Ile zaoszczędzicie przez 4 miesiące?” → 4800 zł
2. „Ile zapłacicie w ratach?” → 4400 zł
3. „Ile dostanie inwestor, jeśli każdy miesiąc będzie taki jak ostatni?” → 4 × 25% × zysk, czyli **tyle, ile wynosi zysk z ostatniego miesiąca**. Przy stracie 0 zł.

Trzecie pole ma ładny skrót: 4 × 25% = 100%. Granica jest prosta: jeśli w cztery miesiące zarobicie razem ponad **16 000 zł**, inwestor kosztuje więcej niż własne 4000 zł.

**Informacja po wyborze:**
- za swoje: „Najtaniej z trzech, jeśli macie z czego zapłacić. Ile zostanie na słabszy miesiąc?”
- raty: „Płacicie 400 zł więcej, ale pieniądze zostają dziś na koncie.”
- inwestor: „W złym miesiącu nic nie płacicie. W dobrym zapłacicie najwięcej.”
- nie kupujemy: „Też decyzja. Policzcie, ile kosztuje Was czekanie: 4800 − 4000 zł.”

Zespół z kwotą poniżej 4000 zł na koncie: opcja „Za swoje” jest wyłączona z tekstem „Na koncie macie za mało”.

### 5.3. Skutek w silniku

Wszystko zaczyna się w rundzie 7 i trwa do rundy 10.

| Wybór | Runda 7 | Rundy 8–10 | Razem dla firmy |
|---|---|---|---|
| za swoje | koszty stałe −1200, wydatek 4000 | koszty stałe −1200 | **+800 zł** |
| raty | koszty stałe −1200, rata 1100 | tak samo | **+400 zł** |
| inwestor | koszty stałe −1200, 25% dodatniego zysku | tak samo | 4800 zł − 25% zysku |
| nie kupujemy / misja niezrobiona | bez zmian | bez zmian | **0 zł** |

**Zmiany w `market.ts`:**
1. `FirmState` dostaje `finanse: ""`. Wybór z rundy 7 zapamiętany tak jak `szkolenie`.
2. `costs.fixed = biz.fixed − (finanse ? 1200 : 0)`.
3. Nowe pozycje: `costs.finance` (4000 albo 1100) i `costs.investor` = 25% dodatniego zysku policzonego po wszystkich innych kosztach.
4. `costs.investor` **nie wchodzi** do progu: odjąć go w `sprawdzProg()` i w `breakEven`. Przy progu zysk to zero, więc inwestor nic nie dostaje.
5. `rynek.tsx` czyta `biz.fixed` w dwóch miejscach, a `miesiac.tsx` ma stałą listę kosztów. Oba trzeba poprawić, inaczej wynik nie zsumuje się na kartce.
6. Pożyczka nie wpłaca gotówki na konto. Sprzęt od razu trafia do firmy, a firma płaci raty. Dzięki temu nadal: konto = 20 000 + suma wyników.

**Premia bez dodatkowej pracy:** rata pokaże się w rundzie 8 w kafelku „Inne wydatki”, więc uczniowie sami zobaczą, że podnosi próg.

**Sprawdzone na kopii silnika** (4 rodzaje firm × 2 klasy, najlepszy plan stały i reagujący; do tego 3 słabsze plany dla wszystkich 10 branż): „za swoje” i „raty” zmieniają wynik najwyżej o 1 punkt. „Inwestor” od −3 punktów w bardzo dobrej firmie do około +2 w słabej. Kto pominie misję, traci więc najwyżej 1–2 punkty z 100. To średnie z testowanych planów, nie dowód dla każdego możliwego. Równowaga gry się nie zmienia. Przy 20% inwestor wygrywał zbyt często, dlatego jest 25%.

**Do powiedzenia wprost:** „Raty w grze są krótkie i drogie, żeby było je widać. W życiu spłaca się dłużej.” Dotacja i przedsprzedaż są tylko w kroku 1. Działająca firma nie dostanie dotacji na start, więc przycisk byłby nieprawdą.

### 5.4. Lekcja 7 po zmianie (45 min)

| Krok | Było | Jest |
|---|---|---|
| Ile kosztuje pracownik | 6 | 4 |
| Misja: kolejka i szkolenie | 10 | 7 |
| **Skąd wziąć 4000 zł?** | – | **8** |
| Dylemat | 9 | 8 |
| Decyzje | 8 | 7 |
| Wyniki | 12 | 11 |

To najciaśniejsza lekcja po zmianach: cztery kroki ucznia w 30 minut. Jeśli test z klasą pokaże, że brakuje czasu, wypada krok 1 (karty) i trafia na kartę pracy jako zadanie domowe.

**Krok w panelu:** „Zespoły liczą, ile kosztują własne pieniądze, raty i inwestor. Każdy wybór może być dobry.”
**Zdanie nauczyciela:** „Kiedy inwestor jest tańszy od rat, a kiedy dużo droższy?”
**Słowniczek:** „Odsetki: to, co oddajecie ponad pożyczoną kwotę.” · „Inwestor: osoba albo firma, która daje pieniądze za część Waszej firmy.” · „Dotacja: pieniądze, których nie oddajecie, jeśli dotrzymacie umowy.”
**Karta 7, dopisek:** tabela „Skąd pieniądze | Ile oddamy? | Co ryzykujemy?”, wiersze: Własne, Raty, Inwestor, Dotacja na start, Przedsprzedaż.
**Branżówka:** warsztat: „nowy podnośnik”; salon: „oszczędna suszarka i bojler”; cukiernia: „piec, który zużywa mniej prądu”. Liczby bez zmian.

**Zapis:** `misja.finanse = "wlasne" | "raty" | "inwestor" | "nie"`, `misja.zrodla = "…"`.
**Kod podstawy:** P VI.7 **ćwiczy** (punkt mówi „identyfikuje możliwe źródła”; uczeń rozpoznaje pięć i porównuje koszt trzech). W lekcji 5 usunąć „częściowo”.

---

## 6. Wniosek z otoczenia (P VI.6) → tylko tekst karty 9

Karta 9 ma już wiersz „Jeden wniosek z tej mapy”. Brakuje podziału na to, co w firmie, i to, co na zewnątrz. Bez nowej misji i bez minut:

- **Wstęp karty 9:** „Mocne i słabe strony są w Waszej firmie. Szanse i zagrożenia są na zewnątrz. Jedno niech będzie blisko (klienci, konkurencja, dostawcy), drugie daleko (prawo, ceny, moda, technologia).”
- **Wniosek:** „Użyjemy ______ (mocna strona), żeby ______ (szansa albo zagrożenie).”
- **Zdanie nauczyciela:** „Na co macie wpływ, a na co możecie się tylko przygotować?”
- **Branżówka, przykład:** „Mamy dwie osoby od opon. Zbliża się zima. Wydłużamy godziny w listopadzie.”

P VI.6 zostaje **ćwiczony**, teraz uczciwiej, bo pojawia się bliższe i dalsze otoczenie.

---

## 7. Co uczciwie napisać w raporcie

| Punkt | Dziś | Po zmianach |
|---|---|---|
| P II.1 | brak | częściowo (L6) |
| P II.2 | częściowo (L4, L5) | **ćwiczy (L5)**, częściowo (L4) |
| P II.4 | brak | **ćwiczy (L6)** |
| P VI.5 | brak | **ćwiczy (L3)** |
| P VI.6 | ćwiczy (L9) | ćwiczy (L9), pełniej |
| P VI.7 | częściowo (L5) | **ćwiczy (L7)** |
| P VI.9 | ćwiczy (L10), bez korupcji | **ćwiczy (L10)** z korupcją i CSR |

Efekt uboczny: lekcja 7 ma dziś pustą listę `podstawa`, a po zmianie dostaje P VI.7. Do `podstawa.ts` trzeba dopisać P II.1, P II.4 i P VI.5.

## 8. Kolejność wdrożenia

1. **`Dopasuj` + lekcja 3 (własność) + lekcja 10 (etyka) + tekst karty 9.** Bez silnika. Zamyka P VI.5 i P VI.9.
2. **Lekcja 5: SMART** w miejsce ekranu „Cel”. Zamyka P II.2.
3. **Lekcja 6: plan kampanii.** Nowa siatka, bez silnika. Zamyka P II.4 i otwiera P II.1.
4. **Lekcja 7: finansowanie.** Jedyna zmiana silnika, więc na końcu i z testami.

Przy każdym kroku: minuty w `lekcje.ts`, kody w `podstawa` i `czesciowo`, `PROSTO`, `SLOWNIK`, `KARTY`, dane w `createDemo`, warunek w `misjaDone`.

Testy do dopisania: dokładnie dwa dobre plany kampanii; konto = 20 000 + suma wyników przy każdym finansowaniu; misja pominięta daje ten sam wynik co dziś; inwestor nie zmienia progu; dowody nadal dają najwyżej 40 punktów.

**Klasy w trakcie gry:** zapisane decyzje nie mają nowych pól, więc wyniki rynku się nie zmienią. Zmieni się tylko pasek postępu rundy 3 i znaczek „gotowe” przy misjach.

## 9. Czego NIE dodawać

- Osobnej lekcji o projekcie albo o prawie. Gra ma 12 lekcji i ta liczba jest obietnicą.
- Prawdziwego kapitału startowego do wyboru w lekcji 5. Pierwsza lekcja rynku ma już cztery nowe rzeczy.
- Zgłaszania znaku towarowego za pieniądze w grze. Skutek (ktoś kopiuje nazwę) byłby losowy albo wymyślony.
- Łapówki jako opcji, która daje zysk. Uczniowie sprawdzaliby, czy się opłaca. Rozpoznawanie wystarczy.
- Punktów za nowe misje. Suma 100 punktów jest wyważona.
- Prawdziwego oprocentowania i kwoty dotacji na ekranie ucznia. Zmieniają się co kwartał. Miejsce na nie jest w podpowiedzi dla nauczyciela, z datą.
- Biznesplanu i Canvas (R V.4, R V.12). To zakres rozszerzony i dużo pisania.
- Wykresu Gantta z zależnościami i ścieżką krytyczną. Sześć okresów wystarczy.

## 10. Do sprawdzenia przez człowieka

1. Tabela opłat na uprp.gov.pl (nie otworzyła się).
2. Brzmienie art. 296a k.k. w Dzienniku Ustaw; tekst sytuacji i kary niech obejrzy prawnik.
3. Numery punktów z PDF-em aktu. Odczytałem je z ZPE przez narzędzie, które streszcza.
4. Czasy misji to szacunek. Nikt jeszcze nie sprawdził ich z klasą, a lekcja 7 jest najbardziej ryzykowna.

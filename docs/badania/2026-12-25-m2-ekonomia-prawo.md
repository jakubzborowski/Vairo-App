# Recenzja merytoryczna: ekonomia, firma, prawo (25.12.2026)

Zakres: lekcje.ts, karty.ts, market.ts, szkoly.ts, walidacja.ts, opis.ts, miesiac.tsx, rynek.tsx, rundy/*.tsx, WALIDACJA.md, PODSTAWA.md, dodatkowo makieta.ts, punkty.ts i strona druku karty. Nic w repo nie zmieniono. `npm test`: 28/28. `npm run balans`: przechodzi.
Strony WWW czytano przez narzędzie, które streszcza tekst. Przepisy trzeba porównać z aktem przed drukiem. To nie jest opinia prawna.
Waga: **W** = uczeń uczy się nieprawdy albo gra sama sobie przeczy, **Ś** = mylące uproszczenie, **N** = drobne.

## 1. Błędy

### 1.1 Test cen nagradza cenę, przy której firma traci (W)
- Plik: `src/components/rundy/misje.tsx`, `TestCen`: `left: mid * (p - biz.varCost)`; najwyższy wynik ma zielony pasek. Tekst: „ile zostałoby Wam po zapłaceniu za towar”.
- Co jest nie tak: liczba pomija pensje i czynsz, a pensje są tu największym kosztem. Sprawdzono każdy z 10 typów firm dla cen 70%, 100% i 150% typowej, bez reklamy, z najlepszą liczbą osób. **W 10 na 10 zielona cena nie jest ceną o najwyższym zysku, a w 8 na 10 daje stratę** (wyjątki: aplikacja +200 zł, sklep +2912 zł).

| Typ | Zielona cena | Najlepszy zysk przy niej | Cena o najwyższym zysku | Zysk |
|---|---|---|---|---|
| Usługa | 63 zł | −2225 | 135 zł | 3984 |
| Produkt | 49 zł | −2680 | 70 zł | 2780 |
| Aplikacja | 14 zł | 200 | 20 zł | 536 |
| Lokal | 20 zł | −4680 | 42 zł | 5110 |
| Fryzjer | 56 zł | −1988 | 120 zł | 4036 |
| Warsztat | 224 zł | −2330 | 480 zł | 3870 |
| Transport | 168 zł | −2129 | 360 zł | 3997 |
| Cukiernia | 25 zł | −4576 | 53 zł | 5056 |
| Bistro | 28 zł | −4940 | 60 zł | 5063 |
| Sklep | 45 zł | 2912 | 68 zł | 2922 |

- Przeczy to pytaniu końcowemu lekcji 5 („Dlaczego firma z największą liczbą klientów nie zawsze zarabia najwięcej?”).
- Poprawka liczenia: `left = mid*(p−varCost) − ceil(mid/capacity)*wage − fixed`; pasek musi umieć pokazać wartość ujemną.
- Tekst: „Wystawcie próbną cenę. Zobaczycie, ilu osobom by odpowiadała i ile zostałoby Wam po zapłaceniu za towar, ludzi i czynsz.” Pod wynikiem: „Zostaje około X zł. Do tylu klientów potrzeba N osób.”
- Jeśli liczenie ma zostać: usunąć zieleń i dopisać „To jeszcze nie zysk. Z tej kwoty zapłacicie pensje i czynsz.”

### 1.2 Odsetki od długu: 4% miesięcznie to więcej, niż pozwala prawo (W)
- Plik: `market.ts`, `interest: … before.cash * 0.04`. Uczeń nigdzie nie widzi stawki.
- 4% × 12 = 48% rocznie. Odsetki maksymalne kapitałowe od 5.03.2026: 14,5% rocznie, za opóźnienie 18,5% (art. 359 § 2¹ i 481 § 2¹ k.c.). Źródło: https://poradnikprzedsiebiorcy.pl/-odsetki-maksymalne-2026 (nieurzędowe).
- Poprawka: 0.01 (12% rocznie), potem `npm run balans`. Tekst przy koncie na minusie: „Macie dług. Gra dolicza 1% miesięcznie, czyli około 12% rocznie. Prawdziwy bank mógłby odmówić pożyczki.”

### 1.3 „Koszty stałe” znaczą dwie różne rzeczy (W)
- Pliki: `szkoly.ts` (słowniczek: „Płacicie je co miesiąc, nawet bez klientów. Na przykład czynsz.”), `miesiac.tsx`, `rynek.tsx`, `karty.ts` karta 8.
- Wg własnej definicji gry pensje też są kosztem stałym, ale ekran i karta pokazują „Pensje” obok „Kosztów stałych”. Uczeń podstawi do progu samo 2600 zł. W misji 8 ten sam koszt nazywa się już poprawnie „Czynsz i rachunki”.
- Poprawka: wszędzie wiersz „Czynsz i rachunki”; suma „Razem koszty stałe”.
- Słowniczek, koszty stałe: „Koszty, które w danym miesiącu płacicie niezależnie od liczby klientów: czynsz, pensje, zaplanowana reklama.”
- Dodać hasło: „Koszty zmienne: rosną z każdą sprzedażą, na przykład towar i opakowanie. W grze to koszt jednej sprzedaży razy liczba sprzedaży.”
- Dodać: „W grze reklama i jakość są kosztem stałym, bo kwotę ustalacie z góry na cały miesiąc.”

### 1.4 Próg: krok 2 przyjmuje odpowiedź, przez którą krok 3 jest „zły” (W)
- Plik: `market.ts`, `sprawdzProg`: marża z tolerancją 0,5 zł, próg z tolerancją 2%.
- Przykład (bistro, „Drożeją dostawy”): cena 44, koszt 19,50, zostaje 24,50. Uczeń wpisuje 25 → „Zgadza się”. Liczy 20 900 ÷ 25 = 836 → gra odrzuca, bo próg to 854. Uczeń nie wie, gdzie jest błąd.
- Poprawka: tolerancja marży 0,01 zł, podpowiedź „Nie zaokrąglajcie tej kwoty”.

### 1.5 Dylemat z wadą: prawo podane zbyt prosto (W)
- Plik: `market.ts`, runda 7: „firma musi naprawić albo wymienić wadliwą rzecz”.
- Konsument może żądać naprawy albo wymiany. Sprzedawca może wybrać drugi sposób, a czasem odmówić, gdy jest to niemożliwe lub zbyt drogie. Potem klient może żądać obniżki ceny albo odstąpić od umowy; przy istotnej wadzie od razu. Na reklamację sprzedawca ma 14 dni, brak odpowiedzi = uznanie. Odpowiedzialność za wady, które były przy dostawie i ujawniły się w 2 lata. Źródła: https://uokik.gov.pl/Download/716, https://eli.gov.pl/api/acts/DU/2022/2337/text.html (art. 43a–43e).
- Te przepisy dotyczą towarów (i dzieła, które jest towarem). Dla aplikacji: przywrócenie zgodności (art. 43m–43n, przewodnik UOKiK: https://prawakonsumenta.uokik.gov.pl/pliki/rewolucja-konsumencka-2023-przewodnik-po-zmianach-w-prawie-konsumenckim.pdf). Dla czystych usług (fryzjer) zasady są inne; **dokładnej podstawy nie potwierdzono**, do prawnika.
- Tekst: „Kilku klientów dostało coś z wadą, ale jeszcze tego nie zauważyli. Mają prawo do reklamacji. Przy rzeczach klient może żądać naprawy albo wymiany. Gdy to się nie uda, może żądać obniżki ceny albo zwrotu pieniędzy. Przy usługach i aplikacjach zasady są trochę inne, ale reklamować też można.”
- Skutek B: „Sprawa się wydała. Klienci i tak mogli złożyć reklamację, a opinia mocno spadła.”
- Dla nauczyciela: „Sprzedawca ma 14 dni na odpowiedź. Jeśli milczy, przyjmuje się, że uznał reklamację.”

### 1.6 Trudne pytania potrafią sobie przeczyć (W)
- Plik: `walidacja.ts`, `pytaniaRady`. Zaznaczenie „Radzi sobie po swojemu” wywołuje „nic za to nie płacą”, a zaznaczenie „Już za to płaci” – „Ktoś już za to płaci”. Oba naraz są możliwe, także w jednej rozmowie.
- Tekst: „Część osób radzi sobie dziś po swojemu. W czym jesteście lepsi od tego?”

### 1.7 „Praca bez przestojów”: ekran podaje starą wydajność (W)
- Pliki: `rynek.tsx`, suwak „Ludzie”: „Jedna osoba obsłuży {biz.capacity} klientów”; karta 7 każe liczyć z tej liczby. Po szkoleniu silnik liczy ×1,12.
- Przykład: bistro 364, a silnik 408; dwie osoby 728 kontra 815.
- Poprawka: pokazywać `Math.round(biz.capacity * 1.12)`, gdy szkolenie to „tempo” (także wybrane w bieżącej rundzie 7).

### 1.8 „Firmy rzadko upadają przez zły produkt…” (Ś)
- Plik: `lekcje.ts`, lekcja 1. Zdanie nie ma pokrycia w danych. CB Insights (385 upadłych startupów, można było podać kilka powodów): brak pieniędzy 70%, słabe dopasowanie do rynku 43%. To startupy, nie wszystkie firmy. https://www.cbinsights.com/blog/startup-failure-reasons-top/
- Tekst: „Wiele nowych firm upada, bo kończą im się pieniądze. Częsty powód: za mało ludzi potrzebowało tego, co firma sprzedaje.”

### 1.9 Szkolenie „Rozmowa z klientem”: „od razu” (Ś)
- Silnik dolicza opinię po miesiącu, więc klientów przybywa dopiero w następnym.
- Tekst: „Opinia o firmie wzrośnie na koniec miesiąca. Więcej klientów zobaczycie w następnym.”

### 1.10 „Rosną płace” o 30% na jeden miesiąc (Ś)
- Płace nie rosną o 30% i nie wracają po miesiącu. Płaca minimalna 2026→2027: +144 zł, czyli 3% (https://ksiegowosc.infor.pl/zus-kadry/skladki/7602790,minimalna-placa-4950-zl-w-2027-r-tyle-zaplaca-poczatkujacy-przedsiebiorcy-na-zus.html).
- Tekst: „Brakuje rąk do pracy”. „W tym miesiącu płacicie za nadgodziny i zastępstwa. Jedna osoba kosztuje o 30% więcej.”

### 1.11 Odesłani klienci: „Straciliście na nich około…” (Ś)
- Plik: `misje.tsx`, `Zespol`. Kwota pomija koszt nowej osoby, a właśnie o tym jest lekcja.
- Tekst: „Z ich zakupów zostałoby około X zł. Kolejna osoba kosztuje Y zł. Opłaca się ją zatrudnić?”

### 1.12 Próg wyższy niż możliwości zespołu (Ś)
- W przykładzie B niżej próg to 854, a zespół obsłuży najwyżej 815. Miesiąc nie mógł być na plusie, gra tego nie mówi.
- Tekst, gdy próg > pojemność: „Próg to 854, a obsłużycie najwyżej 815. Przy tej cenie i kosztach nie da się zarobić.”
- Lekcja 8, krok „Decyzje”: próg z poprzedniego miesiąca przestaje obowiązywać po zmianie decyzji. Dopisać: „Po każdej zmianie ceny, ludzi albo reklamy policzcie próg jeszcze raz.”

### 1.13 „Zadanie do wykonania” jako mocny dowód (Ś)
- Test sprawdza, czy ludzie rozumieją prototyp. Nie mówi, czy go potrzebują ani czy zapłacą. Ten sam fakt „płaci” waży 2 w rozmowie, a 3 jako test „Ile to dziś kosztuje”. Próg liczy testy po równo, więc ankieta znaczy tam tyle co mocny test.
- Tekst: „Poproście o załatwienie jednej sprawy za pomocą prototypu. Sprawdzicie, czy jest zrozumiały. Nie dowiecie się jeszcze, czy ktoś zapłaci.” Siła 2.
- Dopisać przy wadze: „Trzy czy pięć osób to wskazówka, a nie badanie całego rynku.”

### 1.14 Kanał reklamy: „w innym przepada” (N)
- Różnica w silniku to 0,7–1,25, więc nic nie przepada. Tekst: „Ten sam budżet w jednym miejscu daje więcej klientów, a w innym mniej.”

### 1.15 Ryzyko (Ś)
- Rachunek jest poprawny: 50% × 3000 = 1500 (>700), 30% × 4000 = 1200 (>1000), 20% × 5000 = 1000 (<1400). Brakuje, że to średnia i że ubezpieczenie kupuje się także wtedy, gdy strata zatopiłaby firmę.
- Tekst: „Szansa × strata to średnia, a nie to, co naprawdę zapłacicie. Zabezpieczenie może mieć sens także wtedy, gdy jest droższe od średniej, jeśli taka strata zamknęłaby firmę.”
- „Ryzyka nie da się usunąć” → „Nie każde ryzyko da się usunąć.”
- Karta 9: dopisać „Mocne i słabe strony są w firmie. Szanse i zagrożenia przychodzą z zewnątrz.”

### 1.16 „Opinia i jakość są dziś warte X zł” (Ś)
- Wzór `(opinia−1)×25 000 + (jakość−20)×60` jest umowny i może być ujemny. Tak nie wycenia się firm.
- Tekst: „Do punktów gra dolicza też opinię i jakość: X zł. To umowna liczba, a nie prawdziwa wycena firmy.”

### 1.17 Prognoza zdradza wynik dylematu (N)
- `forecast()` liczy popyt z wybraną odpowiedzią. Bistro, runda 10: A 822–973, B 698–826, choć ekran mówi „Reszta okaże się na koniec miesiąca”. Decyzja etyczna staje się rachunkiem. Prognozę liczyć bez ukrytego skutku.

## 2. Słowniczek
| Hasło | Ocena | Propozycja |
|---|---|---|
| Popyt | brakuje „i mogą”; to zależność od ceny | „Ile sztuk ludzie chcą i mogą kupić po danej cenie w danym czasie. Zwykle im wyższa cena, tym mniej.” (por. https://openstax.org/books/mikroekonomia-podstawy/pages/3-kluczowe-pojecia) |
| Przychód | dobre; przychód to nie zawsze pieniądze już na koncie | „Wartość całej sprzedaży: cena razy liczba sprzedaży. Jeszcze bez odjęcia kosztów.” |
| Zysk | dobre; dodać stratę | „To, co zostaje z przychodu po odjęciu wszystkich kosztów. Gdy koszty są wyższe, macie stratę. W grze to zysk przed podatkiem.” |
| Koszty stałe | sprzeczne z ekranem | patrz 1.3 |
| Koszt jednej sprzedaży | dobre; dodać „koszt zmienny” | patrz 1.3 |
| Próg rentowności | dobre | „Tyle sprzedaży potrzeba, żeby wyjść na zero. Dopiero następna daje zysk.” |
| Prototyp | dobre; MVP to co innego, bo MVP już działa | bez zmian |
| Założenie, Ryzyko, Reklamacja | poprawne | bez zmian |

Dodać:
- „Marża: ile zostaje z ceny po odjęciu kosztu tej sprzedaży. Kupno 60 zł, cena 100 zł: marża 40 zł, czyli 40% ceny.”
- „Narzut: ta sama kwota liczona od kosztu. 40 zł do 60 zł to około 67%.”
- „Klient docelowy (segment): grupa podobnych ludzi, którym chcecie sprzedawać.” Warto dopisać: „Kto używa, a kto płaci, to czasem dwie różne osoby.”

## 3. Uproszczenia, które trzeba powiedzieć uczniowi
Gotowy tekst na ekran zasad (lekcja 5): „To uproszczona gra. W prawdziwej firmie jest jeszcze VAT, podatek i składki ZUS właściciela. Nie da się zatrudnić ani zwolnić kogoś na jeden miesiąc, bo obowiązuje okres wypowiedzenia. Zespół założycieli pracuje w grze za darmo. Wszyscy kupują od razu i nikt nie płaci z opóźnieniem. Reklama i cena działają tu zawsze według tego samego wzoru, a w życiu trzeba to sprawdzić.”
Dla nauczyciela: początkujący przedsiębiorca zapłaci w 2027 około 915 zł składek miesięcznie, w uldze na start samą zdrowotną, co najmniej 445,50 zł (infor.pl, link w 1.10; ostateczne kwoty sprawdzić w ZUS).

## 4. Koszt pracownika 2027
- 4950 zł brutto, 32,30 zł za godzinę: potwierdzone, https://zielonalinia.gov.pl/wynagrodzenie-minimalne-w-2027-r/
- Koszt pracodawcy 5963,77 zł bez PPK: https://fakturownia.pl/aktualnosci/minimalne-wynagrodzenie-2027-4950-zl-i-co-z-tego-wynika-dla-pracodawcy ; z PPK 1,5% około 6038 zł (własne obliczenie).
- Na rękę 3703,93 zł: https://www.pit.pl/aktualnosci/placa-minimalna-2027-ostatecznie-ustalona-tyle-wyniesie-najnizsza-krajowa
- 6000 zł w grze jest poprawne jako minimum bez PPK.
- Lekcja 7 mówi tylko „firma płaci pensję i składki”. Pełniej: „Firma wydaje około 5964 zł. Na umowie jest 4950 zł brutto. Na konto trafia około 3704 zł. Reszta to składki i podatek. Przy PPK firma dopłaca jeszcze około 74 zł.”

## 5. Liczby typów firm
Na 21 dni pracy. „Źródło” dotyczy ceny; czynszów nie da się potwierdzić średnią krajową.
| Typ | Cena/koszt | Klientów na osobę dziennie | Ocena |
|---|---|---|---|
| Usługa | 90/14 | 6 | wiarygodne; korepetycje 54–86 zł za 45 min (https://kb.pl/ceny/codzienne-uslugi/cennik-korepetycji-z-roznych-przedmiotow-w-roznych-miastach/) |
| Fryzjer | 80/12 | 6,7 | wiarygodne; strzyżenie 50–150 zł, koloryzacja ponad 200 zł (https://kb.pl/ceny/kosmetyka/cennik-uslug-fryzjerskich-w-calej-polsce-sprawdz-aktualne-ceny-_med/) |
| Warsztat | 320/50 | 1,7 | cena możliwa (roboczogodzina 250–450 zł wg https://cenauslug.pl/przewodniki/motoryzacja/naprawa-i-serwis-pojazdow). **Koszt 50 zł nierealny, jeśli warsztat kupuje części.** Dopisać „części płaci klient osobno” |
| Transport | 240/37 | 2,2 | możliwe; brak kosztu samochodu. Źródła ceny nie znaleziono |
| Lokal | 28/9 | 25 | towar 32% ceny: rozsądnie. Czynsz i rachunki 4400 zł to dolna granica |
| Cukiernia | 35/11 | 20 | jak wyżej |
| Bistro | 40/13 | 17 | jak wyżej; obsługa na osobę niska |
| Sklep | 45/17 | 19 | **rażące dla spożywczego**: marża 62% ceny. Warzywniak miał 20–30% (https://forsal.pl/artykuly/347364,w-warzywniaku-marze-siegaja-30-proc.html, dane z 2009). Usunąć „spożywczy”, zostawić „odzieżowy, z upominkami, internetowy” |
| Produkt | 70/27 | 12 | wiarygodne dla własnego wyrobu |
| Aplikacja | 20/2 | – | **koszt za niski przy sprzedaży w App Store**: prowizja 15% to 3 zł (https://www.apple.com/pl/newsroom/2020/11/apple-announces-app-store-small-business-program/, stan z 2020). Koszt 4 zł albo dopisek „sprzedaż na własnej stronie”. 8000 zł kosztu to około 6640 zł brutto, mało jak na programistę |
Czynsz: orientacyjnie lokal z witryną od 2,5 tys., gastronomia w centrum od 5 tys. zł (https://firmove.pl/aktualnosci/biznes/prowadzenie-firmy/koszty-biznesu-stacjonarnego, źródło branżowe). 4400 zł z rachunkami jest więc możliwe tylko poza centrum.
Zmiana kosztu wymaga `npm run balans`.

## 6. Karty a silnik: przeliczone ręcznie
**A. Usługa, lekcja 5.** Cena 100, reklama 2000, jakość 1000, 2 osoby. 225 × 0,83 × 1,43 × 0,99 × 1 × 1 = 264,4 → 264. Obsłużą 250. Przychód 25 000. Koszty 3500 + 12 000 + 2600 + 2000 + 1000 = 21 100. Zysk 3900. Próg 17 600 ÷ 86 = 204,7 → 205. Silnik: to samo.
**B. Bistro, lekcja 7, „Drożeją dostawy”.** Cena 44, reklama 1500 (plakaty), jakość 1000, 2 osoby, dylemat A, szkolenie „tempo”. 700 × 0,85 × 1,35 × 1,06 × 1,02 = 868. Pojemność 2 × 364 × 1,12 = 815. Przychód 35 860. Koszty 15 893 + 12 000 + 4400 + 1500 + 1000 + 1200 + 800 = 36 793. Strata 933. Próg 20 900 ÷ 24,5 = 853,1 → 854. Silnik: to samo. Karta 7 bez 1,12 daje 728, **niezgodne** (1.7).
**C. Produkt, lekcja 9, „Szczyt sezonu”, dług 5000.** Cena 75, reklama 2000 (filmy), fałszywe opinie, zabezpieczenie od awarii. 330 × 0,88 × 1,61 × 0,99 × 0,95 × 1,73 = 761. Pojemność 582. Przychód 43 650. Koszty 15 714 + 12 000 + 2400 + 2000 + 500 + 700 + 4000 + 200 = 37 514. Zysk 6136. Próg 21 800 ÷ 48 = 454,2 → 455. Silnik: to samo.
Karta 8 nie ma wiersza na zabezpieczenia i straty z wypadków. Dla danych z rundy 7 to wystarcza.
Karta 6, usługa: pierwsze 1000 zł reklamy daje 54 klientów (18,5 zł za osobę), z 3000 na 6000 zł tylko 36 (83 zł za osobę, a na sprzedaży zostaje 76 zł). Dobry przykład na tablicę: „Klient kosztował więcej, niż na nim zarabiacie”.

## 7. Sprawdzone i poprawne
- Kierunek: wyższa cena, mniej chętnych; test drożdżówki i krzywa popytu.
- Przychód, zysk, wzór progu, zaokrąglanie w górę, przykład 10 000 ÷ (50 − 10) = 250.
- Reklama, jakość, szkolenie i odsetki w liczniku progu: poprawne dla jednego miesiąca.
- Malejące efekty reklamy, koszt jednego dodatkowego klienta.
- Fałszywe opinie: zlecanie i zamieszczanie jest zakazane (przewodnik UOKiK, 1.2.6), kary do 10% przychodu, były kary 35 000 i 50 618 zł, decyzje nieprawomocne w chwili publikacji (https://uokik.gov.pl/en/fake-opinions-stop). Odpowiedź A legalna, jeśli nie ma nagrody za dobrą opinię.
- Ankieta jako słaby dowód, pytania o fakty, próg przed testem.
- Dopisek „zysk przed podatkiem, VAT pomijamy”.
- PODSTAWA.md: PISA 71% i 68% potwierdzone (https://www.ibe.edu.pl/files/PISA/PISA2025_informacja%20prasowa.pdf); płaca 4950 zł potwierdzona. Zdanie „koszt 5964 zł (pit.pl)”: w artykule pit.pl tej kwoty nie ma, podać fakturownia.pl.

## 8. Niepotwierdzone
Podstawa prawna reklamacji czystych usług; średni czynsz lokalu; ceny transportu, cukierni i bistro; aktualna marża sklepu spożywczego; tekst Dz.U. 2026 poz. 1213 (strona eli.gov.pl nie odpowiedziała); aktualny odczyt stopy NBP z grudnia 2026; dokładne okresy wypowiedzenia.

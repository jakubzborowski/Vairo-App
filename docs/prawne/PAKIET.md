# Vairo dla szkół: pakiet umowy ze szkołą (projekt)

**To projekt do sprawdzenia przez prawnika.** Przygotowany 25.12.2026 na podstawie tego, jak naprawdę działa aplikacja. Miejsca w nawiasach kwadratowych uzupełnia firma albo szkoła.

## Pytania do prawnika

1. Czy przy zespołach bez imion szkoła w ogóle powierza nam dane osobowe? Ostrożnie zakładamy, że tak, bo uczeń może wpisać coś o sobie, a nazwa klasy razem z numerem zespołu może wskazać osoby.
2. Czy wystarczą standardowe klauzule umowne Komisji Europejskiej (decyzja 2021/915), do których niżej są gotowe załączniki?
3. Czy potrzebna jest zgoda rodziców? Zakładamy, że szkoła używa gry w ramach nauczania, a nie na podstawie zgody.
4. Jaki status ma gra na lekcji: oprogramowanie, materiał edukacyjny czy coś innego? Nie jest podręcznikiem.
5. Które przepisy o dostępności cyfrowej obejmują nas bezpośrednio, a które przechodzą na nas przez szkołę publiczną?
6. Kto odpowiada, gdy lekcja się nie odbędzie z powodu awarii?

## Część 1. Powierzenie danych: załączniki do standardowych klauzul umownych

Podstawowy tekst to urzędowe klauzule między administratorem a podmiotem przetwarzającym: [decyzja wykonawcza Komisji (UE) 2021/915](https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:32021D0915). Tekstu klauzul się nie zmienia. Wybiera się opcję i wypełnia cztery załączniki.

**Wybór opcji:** w klauzuli 1 opcja 1 (RODO). W klauzuli 7.7 opcja 1, czyli szczegółowa zgoda na podwykonawców z załącznika IV.

### Załącznik I. Wykaz stron

**Administrator:** [nazwa i adres szkoły], osoba do kontaktu: [imię, stanowisko, e-mail], inspektor ochrony danych: [dane].

**Podmiot przetwarzający:** [nazwa i adres firmy], osoba do kontaktu: [imię, stanowisko, e-mail].

Podpisy i daty: [ ]

### Załącznik II. Opis przetwarzania

| Pole | Treść |
|---|---|
| Kategorie osób | Uczniowie i nauczyciele, którzy używają gry na lekcjach. |
| Kategorie danych | Nazwa klasy; wymyślona nazwa zespołu, liczba osób, losowy numer; odpowiedzi, decyzje, punkty i głosy zespołu; uwagi nauczyciela; godziny użycia; skrót hasła nauczyciela. Gra nie prosi o imiona, nazwiska ani adresy e-mail. |
| Dane wrażliwe | Nie są zbierane. Mogą pojawić się tylko wtedy, gdy ktoś sam wpisze je w polu tekstowym. Ograniczenie: pouczenie na ekranie, możliwość usunięcia zespołu przez nauczyciela. |
| Charakter przetwarzania | Zapis, przechowywanie, wyświetlanie zespołowi i nauczycielowi, kopia zapasowa, usuwanie. |
| Cel | Przeprowadzenie lekcji z użyciem gry i pokazanie nauczycielowi pracy zespołów. |
| Czas | Do usunięcia klasy przez nauczyciela albo do 180 dni bez użycia. W kopiach zapasowych najwyżej 14 dni dłużej. |

### Załącznik III. Środki techniczne i organizacyjne

**Działa w aplikacji i na serwerze:**

- szyfrowane połączenie HTTPS z automatycznie odnawianym certyfikatem,
- hasło nauczyciela zapisane jako skrót z losową solą (scrypt),
- sesje nauczyciela zapisane jako skrót, ciasteczko niedostępne dla skryptów i wysyłane tylko przez HTTPS,
- blokada na 10 minut po wielu błędnych hasłach lub numerach zespołu,
- ekran zespołu pod długim, losowym adresem, który nie jest przekazywany innym stronom,
- brak zewnętrznych skryptów, czcionek, reklam i statystyk; przeglądarka ma zakaz łączenia się z innymi adresami,
- brak dziennika adresów IP w aplikacji i serwerze WWW,
- codzienna kopia zapasowa ze sprawdzeniem pliku, przechowywana najwyżej 14 dni; odtworzenie przetestowane 25.12.2026,
- automatyczne usuwanie klas po 180 dniach bez użycia i przycisk usunięcia dla nauczyciela,
- aplikacja działa na koncie bez uprawnień administratora,
- brak pól na dane osobowe uczniów (minimalizacja).

**Do potwierdzenia przez firmę przed podpisaniem:**

- [ ] kto ma dostęp do serwera i że loguje się kluczem, a nie hasłem,
- [ ] dysk serwera i kopie poza serwerem są szyfrowane,
- [ ] system serwera dostaje poprawki bezpieczeństwa,
- [ ] jest osoba, która przyjmuje zgłoszenia naruszeń, i spisane, co wtedy robi,
- [ ] osoby z dostępem podpisały zobowiązanie do poufności.

**Pomoc szkole:** na prośbę szkoły firma w ciągu [5] dni roboczych wskazuje, usuwa albo wydaje zapisane dane wybranej klasy.

### Załącznik IV. Podwykonawcy

1. [Firma hostingowa], [adres], serwer w [kraj UE]. Zakres: utrzymanie serwera i kopii.

## Część 2. Informacja dla uczniów i rodziców

Szkoła jest administratorem, więc to ona przekazuje tę informację, najlepiej w swoim wzorze. Gotowy tekst do wklejenia:

> Na lekcjach biznesu i zarządzania klasa używa gry „Vairo dla szkół”. Uczniowie pracują w zespołach pod wymyśloną nazwą i nie podają imion, nazwisk ani adresów e-mail. Gra zapisuje odpowiedzi, decyzje i punkty zespołu. Widzi je nauczyciel. Dane znikają, gdy nauczyciel usunie klasę, albo po 180 dniach bez użycia. W kopii zapasowej zostają najwyżej 14 dni dłużej. Punkty z gry nie są stopniem i nic nie jest oceniane automatycznie. Grę prowadzi dla szkoły [nazwa firmy], a serwer stoi w [kraj UE]. Podstawą prawną jest [uzupełnia inspektor ochrony danych szkoły]. Uczeń i rodzic mogą zapytać szkołę o te dane, poprosić o ich poprawienie lub usunięcie i złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych. Kontakt do inspektora szkoły: [dane].

## Część 3. Zasady korzystania (regulamin)

1. **Kto prowadzi grę.** [Nazwa firmy, adres, NIP, e-mail].
2. **Dla kogo.** Dla szkół i nauczycieli. Uczniowie grają pod opieką nauczyciela i nie zakładają kont.
3. **Co dostaje szkoła.** Dostęp do gier, materiały do druku i pomoc pod adresem [e-mail], z odpowiedzią w ciągu [2] dni roboczych.
4. **Czego potrzeba.** Aktualna przeglądarka i internet.
5. **Hasło i kod.** Nauczyciel nie podaje uczniom hasła klasy ani kodu dostępu.
6. **Czego nie wpisywać.** Imion, nazwisk, danych o zdrowiu i rodzinie, treści obraźliwych i bezprawnych. Nauczyciel może usunąć zespół.
7. **Ocena.** Punkty z gry nie są stopniem. Ocenia nauczyciel według statutu szkoły.
8. **Treść gry.** Firmy, osoby i kwoty w grze są przykładowe. Gra nie jest poradą finansową, podatkową ani prawną.
9. **Przerwy.** O planowanych przerwach uprzedzamy [3] dni wcześniej. Gdy gra nie działa, lekcję można zrobić na kartach pracy.
10. **Materiały.** Szkoła może drukować i kopiować je dla swoich uczniów. Nie może ich sprzedawać.
11. **Cena i czas umowy.** [Uzupełnić].
12. **Reklamacje.** Na adres [e-mail]. Odpowiadamy w ciągu 14 dni.
13. **Koniec umowy.** Szkoła może usunąć klasy sama. Pozostałe usuwamy w ciągu [30] dni.

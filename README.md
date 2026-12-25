# Vairo dla szkół

Trzy gry na lekcje biznesu i zarządzania w szkołach średnich. Nauczyciel wybiera grę
przy zakładaniu klasy. Panel, kod, tablica i wydruki działają w każdej tak samo.

| Gra | Lekcje | O czym |
|---|---|---|
| Nasza firma | 12 | problem, rozmowy z ludźmi, prototyp i sześć miesięcy firmy na rynku |
| Moje pieniądze | 6 | budżet, bank i oszuści, pożyczka, podatki, oszczędzanie, ubezpieczenia |
| Moja praca | 4 | cel i kompetencje, ogłoszenia i CV, rozmowa, umowa i prawa |

Do każdej z 22 lekcji jest scenariusz, karta pracy, bilet wyjścia i strona
„Co warto zapamiętać” z pytaniami do powtórki.

To osobny produkt. Nie dzieli kodu, bazy ani kont z główną aplikacją Vairo.
Gałęzi `szkoly` **nie scalamy** z `main` — ma własną historię.

## Uruchomienie

Potrzebny Node 22.13 lub nowszy.

```powershell
npm install
npm run build
npm start
```

Otwórz http://localhost:3000. Inne komputery w tej samej sieci wchodzą na adres
„Network”, który pokaże się w oknie (Windows może zapytać o zgodę zapory).
Do pracy nad kodem: `npm run dev`.

Dane leżą w pliku `dane/vairo-szkoly.db`. Skasowanie katalogu `dane`
(przy wyłączonej aplikacji) usuwa wszystko.

## Najszybszy przegląd

1. **Dla nauczyciela → Zobacz na przykładzie → Otwórz klasę pokazową.**
2. W panelu otwórz „Tablica na rzutnik”.
3. Rozwiń zespół, przepisz jego numer i kod klasy, wejdź na stronie głównej
   przez „Graliśmy już wcześniej”. Widzisz teraz ekran ucznia.

## Jak liczone są punkty (0–100)

Gra „Nasza firma”:

| Część | Maks. | Za co |
|---|---|---|
| Dowody, rundy 1–4 | 40 | kompletne wpisy: problemy, rozmowy, prototyp, testy |
| Rynek, rundy 5–10 | 40 | zysk, opinia i jakość firmy względem punktu odniesienia dla jej typu; miesiąc bez decyzji nie punktuje |
| Finał, rundy 11–12 | 20 | prezentacja i głosy klasy |

Gry „Moje pieniądze” i „Moja praca”: do 70 punktów za zadania i do 30 za decyzje. Karta trafiona
za drugim razem daje pół punktu. Los (np. wynik akcji) zmienia konto Mai, ale nie punkty.

Program sprawdza tylko, czy wpis jest pełny. O jakości decyduje nauczyciel:
może odesłać rundę do poprawy, wtedy jej punkty znikają do czasu przyjęcia.
Dowody dają przewagę na rynku: prognoza ma błąd od 40% (brak) do 8% (komplet).

## Pierwsza lekcja i ankieta

- `/druk/start`: jak poprowadzić pierwszą lekcję (jedna strona). Link jest w panelu.
- `/druk/ankieta/<lekcja>`: trzy pytania na papierze, osobno dla uczniów i nauczyciela.

## Prostszy język i ukraiński

W ustawieniach klasy są dwa przełączniki. „Prostszy język” skraca zdania w całej grze.
„Słowniczek także po ukraińsku” dodaje tłumaczenia słów. **To wersja robocza**: przed użyciem
w szkole musi ją sprawdzić osoba, która zna ukraiński. Arkusz do sprawdzenia: `/druk/slowniczek`.

## Typy szkół

Przy tworzeniu klasy wybierasz liceum, technikum albo szkołę branżową I stopnia.
Zmieniają się punkty podstawy w raporcie. „Prostsze teksty” można włączyć w każdej
klasie. Skąd wiemy, co gdzie obowiązuje: [docs/](docs/README.md).

## Ocenianie

Punkty z gry nie są stopniem. Do oceny służą bilety wyjścia (dwa pytania po każdej
lekcji) i kryteria: „Program lekcji” → „Jak ocenić projekt”.

## Wejście do szkoły

- Serwer krok po kroku: [docs/WDROZENIE.md](docs/WDROZENIE.md).
- Umowa, dane i regulamin (projekt dla prawnika): [docs/prawne/PAKIET.md](docs/prawne/PAKIET.md).
- Do druku dla dyrektora i osoby od ochrony danych: `/druk/szkola`. Publicznie: `/dane`, `/dostepnosc`.
- Klasa znika po 180 dniach bez użycia, pokazowa po 7.

Zostaje do zrobienia przez ludzi:

- [ ] serwer w UE i adres strony,
- [ ] dane firmy i osoba do kontaktu,
- [ ] prawnik: pakiet umowy, status materiału, dostępność,
- [ ] nauczyciel biznesu i zarządzania: treść lekcji i mapa podstawy,
- [ ] osoba znająca ukraiński: słowniczek,
- [ ] próba w pracowni szkoły.

Nie piszemy „dopuszczone przez MEN” ani „zgodne z podstawą”, dopóki tego nikt
nie potwierdził. Mówimy: „odnosi się do punktów podstawy”.

# Vairo dla szkół

Gra na 12 lekcji dla szkół średnich (biznes i zarządzanie). Zespoły znajdują
prawdziwy problem, rozmawiają z ludźmi, budują prototyp, a potem przez sześć
miesięcy w grze prowadzą tę firmę na rynku.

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

| Część | Maks. | Za co |
|---|---|---|
| Dowody, rundy 1–4 | 40 | kompletne wpisy: problemy, rozmowy, prototyp, testy |
| Rynek, rundy 5–10 | 40 | zysk, opinia i jakość firmy względem punktu odniesienia dla jej typu; miesiąc bez decyzji nie punktuje |
| Finał, rundy 11–12 | 20 | prezentacja i głosy klasy |

Program sprawdza tylko, czy wpis jest pełny. O jakości decyduje nauczyciel:
może odesłać rundę do poprawy, wtedy jej punkty znikają do czasu przyjęcia.
Dowody dają przewagę na rynku: prognoza ma błąd od 40% (brak) do 8% (komplet).

## Typy szkół

Przy tworzeniu klasy wybierasz liceum, technikum albo szkołę branżową I stopnia.
Zmieniają się punkty podstawy w raporcie. „Prostsze teksty” można włączyć w każdej
klasie. Skąd wiemy, co gdzie obowiązuje: [docs/](docs/README.md).

## Ocenianie

Punkty z gry nie są stopniem. Do oceny służą bilety wyjścia (dwa pytania po każdej
lekcji) i kryteria: „Program 12 lekcji” → „Jak ocenić projekt”.

## Zanim wejdą prawdziwi uczniowie

Obecna wersja służy do pokazania nauczycielom i prób. Przed pilotażem trzeba:

- [ ] przenieść dane na serwer w UE z kopiami zapasowymi i HTTPS,
- [ ] podpisać ze szkołą umowę powierzenia danych i mieć klauzulę informacyjną,
- [ ] ustalić, kiedy dane klasy są usuwane (dziś robi to nauczyciel przyciskiem),
- [ ] dać program do oceny nauczycielowi biznesu i zarządzania,
- [ ] potwierdzić z prawnikiem status materiału, RODO i dostępność,
- [ ] sprawdzić punkty podstawy z pełnym tekstem rozporządzenia, a w 2027 r.
      także z nową podstawą.

Nie piszemy „dopuszczone przez MEN” ani „zgodne z podstawą”, dopóki tego nikt
nie potwierdził. Mówimy: „odnosi się do punktów podstawy”.

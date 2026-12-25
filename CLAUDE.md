# Vairo dla szkół — zasady projektu

Osobny produkt na gałęzi `szkoly`. Nigdy nie scalać z `main` głównego Vairo.

- **Żadnych danych osobowych ucznia.** Zespół ma nazwę, liczbę osób i numer.
  Nie dodajemy pól na imię, e-mail ani wiek. Bez analityki i zewnętrznych fontów.
- **Bez AI dla uczniów i bez AI w ocenianiu** (AI Act: ocena efektów uczenia
  się = wysokie ryzyko). Wnioski i propozycje opisów to stałe reguły.
- **Ocenia nauczyciel.** Program liczy kompletność, nie jakość.
- **45 minut.** Kroki lekcji muszą się sumować do 45 (pilnuje tego test).
- **Każdy wynik da się policzyć na kartce.** Silnik: `src/lib/market.ts`,
  bez losowości. Po zmianie liczb: `npm run balans` i `npm test`.
- Stan firmy nie jest zapisywany: odtwarza go `replay()` z decyzji. Dzięki temu
  „Otwórz rundę ponownie” zawsze daje spójny wynik.
- Treść lekcji jest w `src/lib/lekcje.ts`, karty rynku w `src/lib/karty.ts`.
- **Trzy gry, jeden mechanizm** (`src/lib/gry.ts`). Kod gry: `classes.gra`. Adres lekcji: `5`, `p2`, `r3` (`slug()`).
  Rynek i Demo Day istnieją tylko w `firma`: pytaj `rynek(gra, n)` i `demoDay(gra, n)`, nigdy samego numeru rundy.
- Lekcje krótkich gier są danymi: `src/lib/gry/pieniadze.ts`, `praca.ts`. Nowa lekcja składa się z kroków
  `karty | licz | podzial | wybor` (`typy.ts`); ekran `rundy/kroki-gry.tsx` jest jeden dla wszystkich.
- **Skutki decyzji (`gry/skutki.ts`), bilety i `slowa.ts` tylko na serwerze.** Zespół widzi skutek dopiero po
  zamknięciu rundy i nie może już zmienić decyzji (`zamknieteDecyzje()` w `gra.ts`). Do przeglądarki nie idą też kroki scenariusza. Punkty są za powód znany przed decyzją, a nie za szczęście.
- **Prostszy język:** `src/lib/latwe.ts` (gra o firmie, idzie do przeglądarki) i `src/lib/gry/latwe.ts` (krótkie gry
  i skutki, tylko serwer). Klucz to oryginalne zdanie. Zmieniasz tekst w grze, popraw też klucz: pilnuje tego `tests/latwe.test.ts`.
- **Ukraiński:** `src/lib/ukrainski.ts`. Dopóki `SPRAWDZONY = false`, ekran mówi, że to wersja robocza.
- Drugie urządzenie zespołu dostaje zmiany przez `znacznikZespolu()` i `wersjaWpisu()`. Nowy zapis musi podbić `updated_at`.
- **Dane:** opis tego, co zapisujemy, jest w `src/lib/firma.ts` (strony `/dane`, `/druk/szkola`) i w `docs/prawne/PAKIET.md`.
  Nowa kolumna albo pole = popraw oba miejsca. Nie dodajemy zewnętrznych skryptów: blokuje je CSP w `next.config.ts`.
- **Serwer:** `deploy/` i `docs/WDROZENIE.md`. Jedna instancja, jeden plik bazy. Sprzątanie: `src/lib/porzadki.ts`.
- Bohaterowie są zmyśleni. Własne pieniądze, plany i CV ucznia zostają na papierze.
- Płaca minimalna i kwoty: raz w roku, lista plików w `docs/badania/2026-12-25-pieniadze-i-praca.md`.
- Ekran nauczyciela i każda jego akcja przechodzi przez `teacherRow()`.
- Ekran zespołu jest pod tajnym adresem `/gra/<klucz>` (bez logowania).
- Do uczniów „Wy”, do nauczyciela na „Ty”. Formy bezosobowe zamiast męskich.
- Kolory i kontrast: tokeny w `globals.css`; tekst co najmniej 4,5:1.

- **Baza wiedzy: `docs/`.** Zajrzyj przed zmianą misji (WALIDACJA), kodów podstawy
  (PODSTAWA) i punktacji (DECYZJE). Nowy fakt z zewnątrz = link i data.
- Misje rund 5–10: `src/components/rundy/misje.tsx`, dane w `Decision.misja`.
- Zapis zespołu zawsze niesie `base`; serwer łączy zmiany (`src/lib/scal.ts`).
- Nauczyciel ma mieć 2–3 kliknięcia na lekcję. Nowa funkcja nie może tego podnieść.

Po każdej zmianie: `npm run lint && npm run typecheck && npm test && npm run build`.

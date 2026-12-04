# Usuwanie — co wolno skasować i jak

> Usuwanie startupu, konta i plików. Obowiązuje przy każdym nowym
> triggerze `DELETE` i przy każdym nowym buckecie.
> Twarde reguły są powtórzone w [CLAUDE.md](../CLAUDE.md).


Reguła, o którą chodzi: **startup, który istnieje, musi mieć co najmniej
jednego Foundera.** Usunięcie całego startupu to co innego niż odejście z niego
i nie może wpadać w tę samą blokadę.

**Jedna pomyłka w trzech miejscach.** Strażnik nie odróżniał „ktoś odbiera mi
wiersz" od „cały rodzic właśnie znika". Przy kaskadzie oba wyglądają tak samo,
więc blokada odpalała się w momencie, w którym nie ma już czego chronić.
Dotyczyło to trzech triggerów — i naprawa jest wszędzie ta sama: sprawdź, czy
wiersz nadrzędny jeszcze istnieje, a jeśli nie, przepuść kaskadę.

| Trigger | Co blokował | Naprawione w |
|---|---|---|
| `protect_last_founder` | kasowanie startupu i konta | 014 |
| `protect_general_category` | kasowanie startupu (kategoria `general`) | 015 |
| `recalc_subpoint_progress` | kasowanie startupu (wpis postępu do usuniętego etapu) | 015 |

**Wniosek na przyszłość:** każdy nowy trigger `BEFORE/AFTER DELETE`, który
cokolwiek blokuje albo dopisuje, musi na wejściu sprawdzić, czy jego rodzic
jeszcze żyje. Inaczej zablokuje własną kaskadę.

## Pliki

**Storage nie jest częścią kaskady.** `storage.objects` nie ma klucza obcego
do niczego z `public` — ścieżka pliku to zwykły tekst — więc usunięcie
startupu zabierało odpowiedzi, a załączniki, logo i avatary zostawały
w bucketach na zawsze. „Nie da się otworzyć" (bo `can_access_stage()` nie ma
już czego znaleźć) to nie to samo co „nie ma".

Aplikacja zapisuje pliki w sześciu miejscach, każde pod uuid właściciela:

| Bucket | Ścieżka | Właściciel |
|---|---|---|
| `avatars` | `<profile_id>/avatar.<ext>` | profil |
| `startup-logos` | `<startup_id>/logo.<ext>` | startup |
| `stage-files` | `<startup_stage_id>/<answer_key>/<plik>` | etap (odpowiedzi) |
| `stage-files` | `<startup_id>/library/<plik>` | startup (biblioteka, od Preparation) |
| `market-portfolio` | `<profile_id>/<plik>` | profil (obrazy usług, 055) |
| `market-files` | `<order_id>/<plik>` | zamówienie (oddania pracy, 055) — **zostają** razem z historią zamówienia |

**Uwaga na `stage-files`: dwa układy w jednym buckecie.** Kto sprawdza
„czy pierwszy segment ścieżki to istniejący etap", uzna każdy plik
biblioteki za sierotę — bo tam pierwszym segmentem jest id startupu.
Pierwsza wersja migracji 020 miała dokładnie ten błąd i skasowałaby całą
bibliotekę, gdyby Supabase nie zablokował jej wcześniej z innego powodu.

**Sprzątanie robi WYŁĄCZNIE aplikacja, przez API Storage.** Supabase blokuje
każdy DELETE na tabelach Storage (`storage.protect_delete()`, „Use the
Storage API instead") — także w triggerach. Trigger kasujący z
`storage.objects` nie tylko nie zadziała: wywali kaskadę, w której się
odpali, czyli zablokuje usunięcie startupu albo konta.

`purgeStartupFiles()` i `purgeOwnAccountFiles()` w
[storage-cleanup.ts](../src/lib/storage-cleanup.ts) obsługują wszystkie
miejsca z tabeli (poza `market-files`, które celowo żyją tyle, co zamówienie). **Nowe miejsce zapisu pliku = nowy wiersz w tabeli
i nowa gałąź w tym pliku.**

Pliki, które mimo to zostaną bez właściciela (usunięcie z pominięciem
aplikacji), pokazuje `supabase/SPRAWDZ_MIGRACJE.sql` jako `plik-sierota`.
Kasuje się je ręcznie w panelu: Supabase → Storage.

Kolejność w aplikacji jest istotna: **najpierw pliki, potem wiersz.** Póki
startup istnieje, Founder jest jego członkiem i RLS na buckecie go
przepuszcza; po usunięciu wiersza ten sam człowiek nie ma już prawa dotknąć
własnych załączników. Błąd przy kasowaniu pliku **nie przerywa** usuwania:
nieusunięty plik to koszt, nieusunięty startup po kliknięciu „usuń" to
złamana obietnica.

Świadomie nie robimy tego kluczem `service_role` ani wywołaniem HTTP z bazy.

Konsekwencje, które z tego wynikają:

- **`startups.created_by` ma `on delete set null`**, nie kaskadę. Autor mógł
  dawno przekazać rolę i odejść; usunięcie jego konta nie może kasować startupu,
  który zespół nadal prowadzi.
- **Usunięcie konta kasuje tylko te startupy, w których ta osoba była jedynym
  Founderem** (trigger `profiles_cleanup_startups`, wykonywany PRZED kaskadą).
  Pozostałe zostają z resztą Founderów.
- **Usunięcie startupu wymaga przepisania nazwy** i jest dostępne wyłącznie dla
  Foundera (Zespół → Profil publiczny). To operacja bez cofnięcia, więc
  potwierdzenie musi wymagać uwagi, a nie jednego kliknięcia. Obok stoi
  przypomnienie o pauzie i archiwum — one istnieją właśnie po to, żeby nikt tu
  nie trafiał przez pomyłkę.
- **Usunięcie konta** (Ustawienia → Konto) idzie przez `delete_own_account()`:
  `security definer`, bierze `auth.uid()` z tokenu, nie z parametru, więc nie da
  się przez nią usunąć cudzego konta. Potwierdzeniem jest przepisanie adresu
  e-mail, a modal **wypisuje z nazwy** startupy, które znikną razem z kontem.
  Jeśli baza nie pozwala kasować z `auth.users`, aplikacja mówi to wprost
  i odsyła do panelu — nie udaje, że się udało.
- **Zgłoszenia z „Pomoc i opinie”** (043) **nie** znikają razem z kontem —
  to korespondencja z firmą, a jej kopia i tak leży w skrzynce support@.
  `profile_id` i `startup_id` przechodzą na `null`, kontakt zostaje zapisany
  w samym zgłoszeniu. Prośbę o usunięcie danych obsługuje się ręcznie
  (`SUPPORT_zgloszenia.sql`, sekcja 4 + poczta).

- **Zamówienie w toku w marketplace** (055) blokuje usunięcie konta i startupu:
  to cudze pieniądze w zawieszeniu. `delete_own_account()` pyta
  `market_account_delete_blocker()`, a startup pilnuje trigger
  `startups_market_guard` (celowo blokuje także kaskadę z usuwania konta).
  Aplikacja pyta o blokadę **przed** sprzątaniem plików — odmowa po
  skasowaniu avatara zostawiłaby konto bez zdjęcia. Szczegóły:
  [marketplace.md](marketplace.md).

# Baza danych — kolejność uruchamiania

Wszystko odpalamy ręcznie w **Supabase → SQL Editor**, w kolejności z tej
tabeli. Każdy plik jest idempotentny, więc ponowne odpalenie niczego nie psuje
— w razie wątpliwości lepiej odpalić drugi raz niż pominąć.

> **Uwaga na pliki spoza `migrations/`.** Schemat bazowy (tabela `profiles`
> i onboarding) powstał przed wprowadzeniem numeracji i leży w katalogu
> `supabase/`, nie w `migrations/`. Na świeżej bazie trzeba zacząć od niego —
> migracja `002` zakłada, że `profiles` już istnieje, i wywali się z błędem
> „relation does not exist", jeśli tego nie zrobisz.

## Na świeżej bazie — pełna kolejność

| # | Plik | Co robi |
|---|---|---|
| 1 | `profiles.sql` | tabela `profiles`, onboarding, helpery (`set_updated_at`, `slugify`) |
| 2 | `fix_ensure_profile.sql` | polityka INSERT na `profiles` + `ensure_own_profile()` — bez tego rejestracja nie zakłada profilu |
| 3 | `migrations/002_profile_social.sql` | umiejętności, avatar, headline, bucket `avatars` |
| 4 | `migrations/002b_avatar_limit.sql` | limit zdjęcia 15 MB |
| 5 | `migrations/003_startups.sql` | startupy, role, limit 3 teamów, kategorie, tagi, helpery RLS |
| 6 | `migrations/003b_fix_startups_rls.sql` | poprawka RLS dla `INSERT ... RETURNING` |
| 7 | `migrations/003c_industry_tags.sql` | pełna lista branż |
| 8 | `migrations/004_migrate_idea_to_startup.sql` | przeniesienie danych sprzed modelu startupów |
| 9 | `migrations/005_stage_engine.sql` | katalog `stage_*`, instancja etapu, kaskada postępu, bucket `stage-files` |
| 10 | `migrations/006_content_ambition_v1.sql` | treść Ambition (generowana z JSON) |
| 11 | `migrations/007_content_idea_v1.sql` | treść Idea (generowana z JSON) |
| 12 | `migrations/008_roles_and_stages.sql` | RLS ról (member = odczyt), rejestr pięciu etapów |
| 13 | `migrations/009_social.sql` | profile publiczne, otwarte role, prośby o dołączenie, bucket `startup-logos` |
| 14 | `migrations/010_stage_closure.sql` | snapshot + decyzja kończąca etap (`close_stage`) |
| 15 | `migrations/011_discovery_passes.sql` | pominięci w Odkrywaj |
| 16 | `migrations/012_contact_and_messages.sql` | zaczepka → match → rozmowa |
| 17 | `migrations/013_notifications.sql` | powiadomienia z triggerów |
| 18 | `migrations/014_fix_deletion.sql` | usuwanie startupu i konta przestaje wpadać w ochronę Foundera |
| 19 | `migrations/015_fix_deletion_2.sql` | te same poprawki w dwóch pozostałych triggerach |
| 20 | `migrations/016_public_stage_consent.sql` | etap publiczny tylko za zgodą Foundera |
| 21 | `migrations/017_join_as_member.sql` | przyjęcie zaproszenia tworzy członkostwo zawsze jako Member |
| 22 | `migrations/018_notifications_realtime.sql` | powiadomienia na żywo — tabela w publikacji `supabase_realtime` |
| 23 | `migrations/019_chat_identity_and_realtime.sql` | widok `contact_profiles` (imię rozmówcy spoza teamu) + wiadomości na żywo |
| 24 | `migrations/020_storage_cleanup.sql` | usuwa triggery ze swojej pierwszej wersji (Supabase blokuje kasowanie z tabel Storage w SQL-u) |
| 25 | `migrations/021_preparation_tools.sql` | narzędzia Preparation: bloczki, `skip_when`, wybór profili, biblioteka plików |
| 26 | `migrations/022_content_preparation_v1.sql` | treść Preparation (starsze wygenerowanie) |
| 27 | `migrations/023_content_preparation_v1.sql` | treść Preparation (starsze wygenerowanie) |
| 28 | `migrations/024_content_preparation_v1.sql` | treść Preparation — **obowiązująca** |
| 29 | `migrations/025_execution_goals.sql` | Execution: cele, taski, dowody, warunki Milestones, Rozpiska |
| 30 | `migrations/026_execution_content_rules.sql` | reguły treści Execution, `depends_on`, dokumenty zespołu |
| 31 | `migrations/027_content_execution_v1.sql` | treść Execution (generowana) |
| 32 | `migrations/028_content_mvp_v1.sql` | treść MVP Stage (generowana) — wymaga 025 i 026 |
| 33 | `migrations/029_task_details.sql` | notatka, powód blokady i data ukończenia zadania, historia `task_events` |
| 34 | `migrations/030_file_folders.sql` | własne foldery w Plikach, zmiana nazwy i przenoszenie pliku |
| 35 | `migrations/031_document_editor.sql` | `updated_by` w Dokumentach — kto zmieniał ostatnio |
| 36 | `migrations/032_events_actor_guard.sql` | historia celów i zadań nie blokuje usuwania konta (autor bez profilu → pusty) |
| 37 | `migrations/033_public_name.sql` | nazwa publiczna (pseudonim) osobno od imienia i nazwiska z konta |
| 38 | `migrations/034_content_idea_v1.sql` | nowa treść Idei (generowana) — zastępuje 007; na świeżej bazie 007 i tak biegnie wcześniej, a 034 sprząta to, czego już nie ma |
| 39 | `migrations/035_team_invite_links.sql` | zaproszenie do teamu linkiem (tabela linków + 4 funkcje) |
| 40 | `migrations/036_content_preparation_v1.sql` | nowa treść Preparation (generowana) — „Porozmawiaj z osobami” przeniesione z Idei |
| 41 | `migrations/037_carry_answers_between_stages.sql` | odpowiedzi przechodzą razem z polem do innego etapu (trigger + wyrównanie) |
| 42 | `migrations/038_invite_link_joined.sql` | powiadomienie dla autora linku, gdy ktoś dołączy przez zaproszenie |
| 43 | `migrations/039_content_ambition_v1.sql` | treść Ambition bez form męskich (wygenerowana) |
| 44 | `migrations/040_content_idea_v1.sql` | treść Idei bez form męskich (wygenerowana) — obowiązuje zamiast 034 |
| 45 | `migrations/041_content_preparation_v1.sql` | treść Preparation bez form męskich (wygenerowana) — obowiązuje zamiast 036 |
| 46 | `migrations/042_content_execution_v1.sql` | treść Execution bez form męskich (wygenerowana) — obowiązuje zamiast 027 |
| 47 | `migrations/043_support_feedback.sql` | Pomoc i opinie: zapis zgłoszeń przed wysyłką maila (numer VA-…, status dostarczenia). Do działania potrzebne zmienne `RESEND_API_KEY`, `MAIL_FROM`, `SUPPORT_INBOX_EMAIL` — patrz `.env.example` |
| 48 | `migrations/044_score.sql` | SCORE: punkty za realną pracę (cele, zadania, punkty programu), ocena skali przed startem |
| 49 | `migrations/045_score_verification.sql` | SCORE: niezależne recenzje, pule zespołu, kolejka z dziennymi limitami |
| 50 | `migrations/046_score_mentors_and_condition_limits.sql` | SCORE: mentorzy programu, sloty warunków celów |
| 51 | `migrations/047_score_cron.sql` | SCORE: `pg_cron` co 5 min rozlicza kolejkę. Wymaga włączonego `pg_cron` (Database → Extensions) |
| 52 | `migrations/048_score_deletion_and_privacy.sql` | SCORE nie blokuje usuwania konta (klucze do profili `set null`, trigger bez zapisu w kaskadzie) + pseudonim w „Doceń wiadomość” |
| 53 | `migrations/049_i18n.sql` | wersje językowe: `profiles.locale`, kolumny `translations` w `stage_*` |
| 54 | `migrations/050_content_translations.sql` | tłumaczenia treści etapów (DE/UK/ES), generowane — można pominąć, 052 ustawia wszystko od nowa |
| 55 | `migrations/051_locale_en.sql` | angielski jako piąty język (`profiles.locale = 'en'`) |
| 56 | `migrations/052_content_translations.sql` | tłumaczenia treści etapów (EN/DE/UK/ES), generowane |
| 57 | `migrations/053_tester_panel.sql` | Panel testowy: lista testerów i przeskok etapów. Tester dopisywany ręcznie: `insert into public.platform_testers (email) values ('ktos@example.com');` |
| 58 | `migrations/054_invite_responses_and_names.sql` | Powiadomienie o odpowiedzi na zaproszenie zespołu (`invite_accepted` / `invite_declined`) i `my_join_request_parties()` — osoba zaproszona widzi nazwę zespołu i zapraszającego |
| 59 | `migrations/055_marketplace.sql` | Marketplace: zlecenia startupów, oferty specjalistów, widok `public_market_listings`, `respond_market_offer()`, powiadomienia `market_offer_*`. **Pierwsza wersja marketplace'u — 070 usuwa jej tabele i funkcje** (zostają `market_bans`, `content_reports`). Na świeżej bazie można odpalić, szkodzić nie szkodzi |
| 60 | `migrations/056_personas.sql` | Klienci: persony zespołu (`startup_personas`), RLS jak etapy — czyta zespół, pisze Founder/Admin. |
| 61 | `migrations/057_persona_checks.sql` | statusy założeń persony po rozmowach (`checks`) |
| 62 | `migrations/058_content_idea_v1.sql` | treść Idei z polem do kreatora person (040 historyczny) |
| 63 | `migrations/059_content_preparation_v1.sql` | treść Preparation z polami do person (041 historyczny) |
| 64 | `migrations/060_content_translations.sql` | tłumaczenia treści etapów — obowiązuje zamiast 052 |
| 65 | `migrations/061_content_preparation_v1.sql` | treść Preparation z polem do marketplace (059 historyczny) |
| 66 | `migrations/062_content_translations.sql` | tłumaczenia treści etapów — obowiązuje zamiast 060 |
| 67 | `migrations/063_market_simulations.sql` | Symulacja rynku na personach (`market_simulations`) |
| 68 | `migrations/064_market_delivery_reviews.sql` | Marketplace: oddanie pracy, akceptacja/poprawki, opinie obu stron — pierwsza wersja, zastąpiona przez 070 |
| 69 | `migrations/065_content_idea_v1.sql` | treść Idei z przyciskami „Zacznij od” (058 historyczny) |
| 70 | `migrations/066_content_translations.sql` | tłumaczenia treści etapów — obowiązuje zamiast 062 (na bazie po 062: skrót `066_SKROT_tlumaczenia_zacznij_od.sql`) |
| 71 | `migrations/067_role_board.sql` | Tablica ról: obszar i zadanie próbne przy roli, widok `public_open_roles`, zapisane/pominięte |
| 72 | `migrations/068_market_safety.sql` | Ochrona przed nadużyciami w Marketplace i Tablicy ról: auto-akceptacja, limit poprawek, „Bez wynagrodzenia”, limity ofert, zgłoszenia i blokady. pg_cron nieobowiązkowy. Część marketplace'owa zastąpiona przez 070; zostają: zadanie próbne w rolach, `content_reports` („Zgłoś” przy roli i profilu) i `market_bans` |
| 73 | `migrations/069_metrics_panel.sql` | Panel wyników na `stats.…`: tylko agregaty; dostęp `insert into public.metrics_viewers (email) values ('ktos@example.com');`. Odpalać po 055–068 |
| 74 | `migrations/070_marketplace.sql` | **Odpalać po 069** (numer 055 zajęła pierwsza wersja marketplace'u z `feature/founder-tools`; 070 ją zastępuje i sprząta). Zlecenia i usługi: ogłoszenia, oferty, zamówienia z płatnością chronioną, spory, moderatorzy, opinie obu stron, poprawki w cenie, „Bez wynagrodzenia”, blokady, buckety `market-files` i `market-portfolio`, zegar `market_tick()` w `pg_cron` (gdy włączony). Domyślnie wyłączone — `update public.market_settings set payments_mode = 'mock';` włącza tryb testowy. Moderator: `insert into public.platform_moderators (email) values ('ktos@example.com');` Szczegóły: `docs/marketplace.md` |
| 75 | `migrations/071_market_review_extension.sql` | „Potrzebuję więcej czasu” — jednorazowe przedłużenie terminu oceny oddanej pracy (o 7 dni). Odpalać po 070 |
| 76 | `migrations/072_market_moderator_own_case.sql` | Moderator nie rozstrzyga sporu ani zgłoszenia we własnej sprawie. Odpalać po 071 |
| 77 | `migrations/073_content_preparation_v1.sql` | treść Preparation: „Dodaj zlecenie” → kreator zlecenia z 070, podpowiedź o płatności chronionej (061 historyczny) |
| 78 | `migrations/074_content_translations.sql` | tłumaczenia treści etapów — obowiązuje zamiast 066. ~1,6 MB: na bazie po 066 wystarczy `supabase/074_SKROT_tlumaczenie_zlecenia_platnosc.sql` (po 073) |
| 79 | `migrations/075_market_buyer_commission.sql` | Prowizja Vairo 5% doliczana zamawiającemu, wykonawca dostaje całą kwotę z oferty (ADR 0002). Odpalać po 072 |

> **055, 064, 068, 069 i pliki `WDROZENIE_061-064` / `065-068` / `069` mają strażnika:** na bazie, w której jest już 070 (`market_listings.kind`), przerywają w pierwszej instrukcji i niczego nie zmieniają. Bez tego powtórne odpalenie nadpisałoby funkcje i triggery nowego marketplace'u wersjami z pierwszej. Na świeżej bazie, w kolejności z tabeli, strażnik nic nie robi.

> `060_content_translations.sql` ma ~1,6 MB — SQL Editor go nie przyjmie. Na bazie, na której wcześniej odpalono 052, wystarczy `supabase/060_SKROT_tlumaczenia_person.sql` (trzy nowe tłumaczenia). Tak samo 062: po 060 wystarczy `supabase/062_SKROT_tlumaczenie_zlecenia.sql`. Na świeżej bazie pełne pliki przez `psql`. Kopiując migracje w PowerShellu, zawsze `Get-Content … -Raw -Encoding UTF8` — bez tego polskie znaki psują się w bazie.

> **022 i 023 to wcześniejsze wygenerowania tej samej treści co 024.** Każde
> jest idempotentne i usuwa to, czego nie ma w swoim JSON-ie, więc odpalenie
> wszystkich trzech po kolei kończy się stanem z 024. Można je pominąć na
> świeżej bazie — szkodzić nie szkodzą.

> **MVP miał na swojej gałęzi numer 021** — ten sam co `021_preparation_tools`.
> Na bazie stawianej z tamtej gałęzi to działało, bo Execution miał tam 018
> i biegł wcześniej. Problem jest tylko na świeżej bazie w kolejności z `dev`:
> pod 021 treść MVP trafiłaby przed `stage_goal_conditions` (025) i cały plik
> by się wywalił. Jeśli MVP już u kogoś szło, 028 nie trzeba odpalać ponownie
> — ale nie zaszkodzi, jest idempotentna.

> **Execution miał wcześniej numery 018–020** i kolidował z Social. Jeśli
> u kogoś te pliki już szły pod starymi numerami, **trzeba odpalić 025–027
> jeszcze raz** — 021 (Preparation) nadpisuje `recalc_subpoint_progress()`
> wersją bez warunków celów, a 025 przywraca właściwą.

## Baza testowa (`vairo-test`) — postawienie od zera

Produkcja i testy mają osobne projekty Supabase. Na testowej sprawdzamy
każdą migrację **przed** produkcją, a Stripe działa tam na kluczach testowych.

SQL Editor nie przyjmie całego łańcucha (tłumaczenia mają ~1,6 MB), więc
pustą bazę stawia skrypt — ta sama kolejność co w tabeli wyżej:

```powershell
# 1. Supabase (vairo-test) → Database → Extensions → pg_cron → Enable
# 2. Supabase (vairo-test) → Connect → „Session pooler” → skopiuj adres, wstaw hasło bazy
npm install --no-save pg
$env:TEST_DATABASE_URL = "postgresql://postgres.<ref>:<hasło>@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"
node scripts/db-build-test.mjs
```

Bezpieczniki: skrypt odmawia, gdy w bazie jest już `public.profiles`
(produkcja), każe wpisać identyfikator projektu, a wznowienie `--from=047`
działa tylko na bazie, którą sam założył (schemat `vairo_test_marker`).
Po biegu: `SPRAWDZ_MIGRACJE.sql` w SQL Editorze — same `t`.

Łańcuch 79 plików jest sprawdzony na czystym Postgresie 16 (2026-12-16):
przechodzi w całości, `SPRAWDZ_MIGRACJE.sql` bez ani jednego `f`,
rejestracja, `metrics_overview()` i `delete_own_account()` działają.

Każda NOWA migracja: najpierw `vairo-test` (SQL Editor albo
`node scripts/db-build-test.mjs --from=<numer>`), dopiero po sprawdzeniu
produkcja.

## Bucketów nie zakładamy ręcznie

Wszystkie powstają z migracji:

| Bucket | Skąd | Limit |
|---|---|---|
| `avatars` | 002 + 002b | 15 MB |
| `stage-files` | 005 | wg migracji |
| `startup-logos` | 009 | 15 MB |
| `market-files` | 070 | 25 MB, prywatny |
| `market-portfolio` | 070 | 10 MB, tylko obrazy, publiczny odczyt |

## Pliki pomocnicze — nie są częścią kolejności

| Plik | Do czego |
|---|---|
| `SPRAWDZ_MIGRACJE.sql` | **odpal po każdym scaleniu gałęzi.** Tylko odczyt. Sprawdza rzeczy, które zła kolejność psuje po cichu — m.in. czy `recalc_subpoint_progress()` jest wersją z celami (025), a nie z 021 |
| `DIAGNOSTYKA.sql` | sprawdza, co faktycznie wjechało do bazy — odpal, gdy coś nie działa (obejmuje tylko stan sprzed 005) |
| `BACKUP_export.sql` | zrzut danych bez `pg_dump` |
| `CLEANUP_puste_etapy.sql` | kasuje puste wiersze `startup_stages` (najpierw `select`, dopiero potem odkomentowany `delete`) |
| `ROLLBACK_003_007.sql` | cofa migracje 003–007. **Linie kasujące z `storage.objects` i `storage.buckets` już nie zadziałają** — Supabase blokuje to w SQL-u; bucket `stage-files` trzeba opróżnić i usunąć w panelu |
| `profile_social.sql` | **NIE URUCHAMIAĆ** — zastąpiony przez `migrations/002`, ma rekurencję w politykach RLS |

## Zmiana schematu

Każda zmiana to **nowy numerowany plik** w `migrations/`, nigdy edycja
odpalonego. Wyjątek: plik, którego jeszcze nikt nie odpalił.

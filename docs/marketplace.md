# Marketplace „Zlecenia i usługi”

> Płatna, zamknięta praca: zlecenia, usługi, oferty, zamówienia z płatnością
> chronioną, spory i moderacja. Obowiązuje przy każdej zmianie w
> `/app/market`, `/app/moderation`, `src/lib/market/` i migracji 055.
> Pojęcia: [GLOSSARY.md](../GLOSSARY.md). Decyzja o pieniądzach:
> [adr/0001](adr/0001-marketplace-stripe-connect.md). Skrót w [CLAUDE.md](../CLAUDE.md).

## Granica z Odkrywaj

Odkrywaj („Szukam projektu”, „Szukam ludzi”) służy do **dołączania do
zespołu**. Marketplace to **płatna praca bez wchodzenia do zespołu**. Nie
dublujemy tu „szukam ludzi do zespołu” i odwrotnie.

Dwa rodzaje ogłoszeń, każde wystawia osoba albo zespół:

- **Zlecenie**: „potrzebuję, żeby ktoś to zrobił”. Inni składają **oferty**.
- **Usługa**: „to umiem, od X zł”. Inni wysyłają **zapytanie**, a autor
  odpowiada ofertą.

**Obie ścieżki kończą się tym samym krokiem: przyjęciem oferty i płatnością.**
Dalej jest jedno **zamówienie** z jedną maszyną stanów. Usługa nie ma
„Kup teraz”: praca dla startupów rzadko ma stałą cenę, a cena „od” jest
tylko orientacją.

## Tryb płatności — przełącznik w bazie, nie w kodzie

`market_settings.payments_mode` ustawia się wyłącznie w SQL:

| Tryb | Co się dzieje |
|---|---|
| `off` (domyślny) | marketplace nie istnieje: brak pozycji w menu, `/app/market/*` daje 404 |
| `mock` | cały przepływ działa z **symulowaną** płatnością, wypłatą i zwrotem; nad listą jest pasek „Tryb testowy” |
| `stripe` | Stripe Connect; potrzebne klucze (niżej). **Bez kluczy aplikacja traktuje to jak `off`** |

```sql
update public.market_settings set payments_mode = 'mock';
```

Dlaczego tak: ogłoszenia bez działającej płatności byłyby tunelem do
zablokowanego przycisku, czyli fake UI. Tryb `mock` jest jawnie testowy
(pasek, napisy „(test)” na przyciskach) i **nie może** być włączony na
produkcji dla prawdziwych ludzi. Prawdziwe pieniądze dopiero po
konsultacji prawnej (ADR 0001). Słowo „depozyt” celowo nie pada w interfejsie.

W tej samej tabeli są: prowizja (`commission_bps`, start 0), szacunek opłaty
Stripe pokazywany przy ofercie, limity kwot (50–20 000 zł), dni do
automatycznej akceptacji (7), anulowania po terminie (3) i na opinię (14).

## Cykl zamówienia

```
przyjęcie oferty → awaiting_payment ──płatność──▶ in_progress ──oddanie──▶ delivered
                         │                            ▲   │                 │  │
                  porzucenie: cancelled           poprawki │           akceptacja / auto (7 dni)
                                                          spór ◀──────────┘  ▼
                                                           │            completed → wypłata
                                       rozstrzygnięcie: zakres → in_progress
                                                        wypłata → completed
                                                        zwrot → refunded
```

- **Pozostałe oferty odpadają dopiero po opłaceniu.** Porzucona płatność nie
  może nikomu zabrać szansy. Płatność, która dojdzie po zajęciu miejsca
  (oferta odrzucona albo zlecenie opłacone inną ofertą), wraca w całości.
- **Spór**: wykonawca może go otworzyć po prośbie o poprawki, zamawiający po
  oddaniu albo po terminie. Limitu poprawek nie ma, bo wentylem jest spór.
- **Anulowanie**: za zgodą obu stron w dowolnym momencie przed akceptacją
  (pełny zwrot), a zamawiający sam, gdy nic nie oddano, a termin minął
  o 3 dni.
- Automatyczna akceptacja, przypomnienia (3. i 6. dzień) i wygasanie zleceń
  idą przez `market_tick()`: `pg_cron` co 15 minut, a awaryjnie `/api/market/cron`.

## Kto może co

Zapis idzie **wyłącznie przez funkcje `market_*`** w bazie. Tabele mają tylko
polityki SELECT, więc nie da się obejść reguł zwykłym `insert`.

| Akcja | Osoba | Zespół: Founder / Admin | Zespół: Member |
|---|---|---|---|
| Widzi ogłoszenia, oferty i zamówienia swojej strony | ✅ | ✅ | ✅ odczyt |
| Wystawia, przyjmuje, płaci, oddaje, akceptuje, otwiera spór | ✅ | ✅ | ❌ |

Blokady (w bazie, `market_same_side`): nie da się złożyć oferty na własne
zlecenie, zamówić własnej usługi ani handlować z własnym zespołem.

**Oferenci nie widzą się nawzajem.** Publiczna jest tylko liczba ofert.

**Moderacja widzi zamówienie wyłącznie po otwarciu w nim sporu**
(`market_moderator_can_see`). Strony wiedzą o tym z góry (podpis przy osi
zdarzeń). Prywatnych Wiadomości moderacja nie czyta nigdy. Rozmowa „Napisz”
przy ofercie to zwykła rozmowa w Wiadomościach (`conversations.market_listing_id`),
a nie oś zamówienia.

## Moderatorzy

`platform_moderators` to wzór z `platform_testers` (053): lista e-maili bez
polityk RLS, dopisywana wyłącznie w SQL Editorze. W UI nazywa się
„Moderacja” (`/app/moderation`, w menu konta), nigdy „admin”. Admin to rola
w zespole. Tester nie jest automatycznie moderatorem.

```sql
insert into public.platform_moderators (email, note)
values ('ktos@example.com', 'spory marketplace') on conflict do nothing;
```

Rozstrzygnięcia: **wiążący zakres** (praca wraca z nowym terminem),
**wymagania spełnione** (wypłata) albo **zwrot**. Podział kwoty świadomie nie
istnieje w v1. Każde rozstrzygnięcie ma uzasadnienie widoczne dla obu stron.

## Widoki dla obcych

Jak `public_*`: bez `security_invoker`, filtrem jest własne WHERE, a każda
kolumna to decyzja o ujawnieniu.

| Widok | Co ujawnia | Czego nie ma |
|---|---|---|
| `market_listing_cards` | ogłoszenie, liczba ofert, średnia opinii, liczba zakończonych zamówień | treści ofert |
| `market_people` | nazwa publiczna, awatar, headline osób aktywnych w marketplace albo powiązanych z Tobą ofertą/zamówieniem | e-mail, imię z konta (gdy jest pseudonim) |
| `market_teams` | nazwa, logo, etap **tylko** przy `show_stage_publicly` | opis pomysłu |

Opinie (`market_reviews`) są publiczne dla zalogowanych. Powstają wyłącznie
z opłaconych i zakończonych zamówień, więc nie da się ich wymyślić.

## Pieniądze poza bazą

Baza zapisuje, **że** coś jest do zrobienia, a aplikacja to wykonuje
(`src/lib/market/money.ts`):

- transfer do wykonawcy (`payout_status = 'pending'`) i zwrot (`refund_status = 'pending'`),
- maile z kolejki `market_email_outbox` (opłacone, oddanie, przypomnienie,
  spór, wypłata) w języku odbiorcy.

Woła to akcja zaraz po zdarzeniu, a cron dobiera to, co się nie udało.
W trybie `mock` baza rozlicza wszystko sama i zostają tylko maile.

**Klucz `service_role`** (`src/lib/supabase/service.ts`) jest używany
**wyłącznie** przez webhook i cron, które działają bez zalogowanej osoby.
Funkcje `market_sys_*` i `market_tick()` mają EXECUTE tylko dla `service_role`.
Do Storage nadal go nie używamy (docs/deletion.md).

Stripe idzie przez REST bez SDK (`src/lib/market/stripe.ts`), jak Resend
w `mailer.ts`. Płatność potwierdza **wyłącznie** webhook (`/api/stripe/webhook`,
weryfikacja podpisu). Powrót przeglądarki ze strony płatności niczego nie
dowodzi. BLIK i Przelewy24 bywają asynchroniczne: `checkout.session.completed`
przychodzi z `unpaid`, a pieniądze potwierdza `async_payment_succeeded`.

### Włączenie Stripe

1. Konto Stripe z **Connect** (typ Express, kraj PL).
2. Zmienne (bez `NEXT_PUBLIC_`): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
   `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.
3. Webhook na `https://<domena>/api/stripe/webhook` ze zdarzeniami
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `account.updated` (zaznaczone „Connected accounts”).
4. `update public.market_settings set payments_mode = 'stripe';`

Vercel Cron (`vercel.json`) woła `/api/market/cron` raz dziennie, bo plan
Hobby nie pozwala na częściej. Na Pro można zwiększyć częstotliwość. Zegar
w bazie (`pg_cron`, co 15 min) i tak robi swoje. Cron dobiera wyłącznie
transfery po automatycznej akceptacji i nieudane próby.

## Pliki

| Bucket | Ścieżka | Kto widzi | Sprzątanie |
|---|---|---|---|
| `market-files` (prywatny, 25 MB) | `<order_id>/<plik>` | strony zamówienia; moderacja po sporze | zostają z zamówieniem (historia płatności) |
| `market-portfolio` (publiczny odczyt, 10 MB, obrazy) | `<profile_id>/<plik>` | wszyscy | `purgeOwnAccountFiles()` |

Pobranie pliku z oddania idzie przez `/api/market/file`, które podpisuje link
klientem zalogowanej osoby. O dostępie decyduje więc polityka bucketu, a nie ten kod.

## Usuwanie

Opłacone, niezakończone zamówienie to cudze pieniądze w zawieszeniu:

- `delete_own_account()` odmawia (`market_account_delete_blocker()`), a trigger
  `startups_market_guard` blokuje usunięcie startupu z zamówieniem w toku.
- Aplikacja pyta o blokadę **przed** sprzątaniem plików. Odmowa po skasowaniu
  avatara zostawiłaby konto bez zdjęcia.
- Zakończone zamówienia zostają u drugiej strony (`set null`, „Konto usunięte”).
  Ogłoszenia znikają razem z kontem albo zespołem.

## Ekrany

| Adres | Co |
|---|---|
| `/app/market` → `/jobs` | lista zleceń: kategorie z licznikami, umiejętność, „Dobre na pierwsze zlecenie”, osoba/zespół, sortowanie (bez „Polecane”) |
| `/app/market/services` | lista usług |
| `/app/market/mine` | „Moje”: czeka na Twój ruch, zamówienia, ogłoszenia, wysłane, konto wypłat |
| `/app/market/new/[job\|service]`, `/edit/[id]` | kreator (`StepWizard`), ten sam do edycji |
| `/app/market/jobs/[id]`, `/services/[id]` | ogłoszenie: lewa kolumna to czytanie, prawa to decyzja |
| `/app/market/orders/[id]` | zamówienie: pięć kroków, panel „Twój ruch”, oś zdarzeń |
| `/app/market/payouts` | konto wypłat osoby i odbiorca wypłat zespołu |
| `/app/market/how` | jak działa płatność chroniona |
| `/app/moderation` | kolejka sporów i zgłoszonych ogłoszeń |

Licznik przy „Zlecenia i usługi” w menu i przy zakładce „Moje” liczy to samo
(`countMarketWaiting`): oferty do decyzji, zapytania do odpowiedzi, oddania do
oceny, pracę do wykonania i propozycje anulowania. Zamówienia **zespołu**
trafiają też na listę „co teraz” na `/app`.

## Test bazy

Migracja 055 była sprawdzona na pełnym łańcuchu (od `profiles.sql`) na
świeżym Postgresie ze stubami `auth`/`storage`: przepływ osoba–osoba (oferty,
płatność mock, oddanie, poprawki, spór, moderacja, opinia, anulowanie,
usunięcie konta) i zespołowy (Member bez prawa działania, odbiorca wypłat,
blokady). Ponowne odpalenie 055 nic nie psuje.

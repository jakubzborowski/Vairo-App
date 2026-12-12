# Marketplace „Zlecenia i usługi”

> Płatna, zamknięta praca: zlecenia, usługi, oferty, zamówienia z płatnością
> chronioną, spory i moderacja. Obowiązuje przy każdej zmianie w
> `/app/market`, `/app/moderation`, `src/lib/market/` i migracji 070.
> Pojęcia: [GLOSSARY.md](../GLOSSARY.md). Decyzja o pieniądzach:
> [adr/0001](adr/0001-marketplace-stripe-connect.md). Skrót w [CLAUDE.md](../CLAUDE.md).

## Skąd 070, a nie 055

Pierwsza wersja marketplace'u powstała równolegle na `feature/founder-tools`
(055, 064, 068: zlecenia zespołów bez płatności, opinie obu stron, limit
poprawek, „Bez wynagrodzenia”, blokady, limit ofert). Ustalenie z 2026-12-08:
**obowiązuje ta wersja**, a z tamtej przeszło wszystko, czego tu brakowało.
070 na wejściu usuwa tabele, funkcje i widoki pierwszej wersji (dane były
testowe), zostawia `market_bans` (ten sam kształt) i ogólne `content_reports`
(role, profile — Panel testowy), a funkcje Panelu testowego i panelu
wyników (069) przepina na nasze kolumny. Kod marketplace'u z
`feature/founder-tools` przy scaleniu ustępuje temu.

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
(pasek, napisy „(test)” na przyciskach). Od 12.2026 jest **świadomie
włączony na produkcji** jako wersja pokazowa: ludzie klikają cały przepływ,
żadne pieniądze nie płyną, a Stripe nie jest podpięty. Wyłączenie jednym
zapytaniem: `update public.market_settings set payments_mode = 'off';`. Prawdziwe pieniądze dopiero po
konsultacji prawnej (ADR 0001). Słowo „depozyt” celowo nie pada w interfejsie.

W tej samej tabeli są: prowizja (`commission_bps`, od 075: 500 = 5%),
szacunek opłaty Stripe (nieużywany od 075), limity kwot (50–20 000 zł), dni do
automatycznej akceptacji (7), anulowania po terminie (3) i na opinię (14).

## Wyłączenie Marketplace bez wdrożenia

Jedno zapytanie w SQL Editorze — bez zmiany kodu i bez redeployu:

```sql
update public.market_settings set payments_mode = 'off';
-- opcjonalnie: stare powiadomienia z marketplace jako przeczytane
update public.notifications set read_at = now()
 where kind like 'market\_%' and read_at is null;
```

Przy `off` znika pozycja w menu, adresy `/app/market…` i `/app/moderation`
dają 404 (Moderacja zostaje dla moderatorów), dashboard nie pokazuje zamówień, a przycisk „Dodaj zlecenie”
w Preparation się chowa. Dane (ogłoszenia, zamówienia, opinie) zostają
w bazie; powrót to `payments_mode = 'mock'` albo `'stripe'`.

## Kwoty i prowizja (075, ADR 0002)

Każda kwota w ogłoszeniu i ofercie to kwota **dla wykonawcy**. Zamawiający
płaci ją plus prowizję Vairo: oferta 1500 zł → do zapłaty 1575 zł,
wykonawca dostaje 1500 zł. Prowizję liczy baza przy powstaniu zamówienia
(`market_orders.buyer_fee`, trigger `market_order_buyer_fee`), a ekran
liczy ją tym samym wzorem (`buyerTotal()` w `src/lib/market/format.ts`).
Zwrot oddaje wszystko, co zapłacono. Zamówienia sprzed 075 (`buyer_fee` =
null) rozliczają się po staremu (prowizja potrącana z wypłaty) —
`orderMoney()` pokazuje je poprawnie.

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
  oddaniu albo po terminie.
- **Poprawki w cenie** (`revisions_included`, domyślnie 2, 0–10): ustawia
  autor ogłoszenia, przechodzą do zamówienia przy przyjęciu oferty. Po ich
  wykorzystaniu zostaje akceptacja albo spór — liczba z góry ucina kłótnię
  „czy to jeszcze poprawka”.
- **„Bez wynagrodzenia”** (`budget_kind = 'unpaid'`, tylko zlecenie, jawna
  etykieta): oferta bez kwoty, bez konta wypłat; przyjęcie od razu startuje
  pracę (`payment_provider = 'none'`, zdarzenie `started`). Nie ma płatności,
  wypłaty ani sporu (`market_dispute_unpaid`) — zostaje oddanie, poprawki,
  opinie i anulowanie (status `cancelled`, nie `refunded`).
- **Anulowanie**: za zgodą obu stron w dowolnym momencie przed akceptacją
  (pełny zwrot), a zamawiający sam, gdy nic nie oddano, a termin minął
  o 3 dni.
- **Automatyczna akceptacja** po `auto_accept_days` (7) dniach ciszy
  zamawiającego — bez niej mógłby zablokować pieniądze wykonawcy na zawsze.
  Otwarty spór ją wstrzymuje. **„Potrzebuję więcej czasu”** (071): zamawiający
  może RAZ na oddanie przesunąć termin o `review_extension_days` (7);
  wykonawca dostaje powiadomienie, a przypomnienie „jutro akceptacja” przychodzi
  jeszcze raz. Nowe oddanie (po poprawkach) zeruje przedłużenie. Zasadę trzeba
  opisać w regulaminie marketplace'u.
- Automatyczna akceptacja, przypomnienia (3. i 6. dzień) i wygasanie zleceń
  idą przez `market_tick()`: `pg_cron` co 15 minut, `/api/market/cron`,
  a do tego `market_tick_light()` przy każdym wejściu na `/app/market`
  (najwyżej raz na 5 minut) — działa więc także bez `pg_cron`.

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

**Ochrona przed spamem** (z 068): oferta na zlecenie ma co najmniej
40 znaków, a jedna osoba złoży ich najwyżej 10 na dobę (konto młodsze niż
14 dni) albo 30. Odpowiedź na zapytanie się nie liczy — ktoś o nią prosił.
Ofertę może zgłosić strona, do której trafiła (`market_report_offer`).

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

**Blokada konta** (`market_bans`, `market_set_ban`): zablokowany nie
wystawi ogłoszenia, zapytania ani oferty; jego czekające oferty i zapytania
wygasają, otwarte ogłoszenia się chowają. Zamówienia w toku zostają —
druga strona nie może na blokadzie stracić. Blokuje Moderacja (przy
zgłoszeniu) albo Panel testowy (`tester_set_market_ban`, ta sama logika).

**Moderator nie sędziuje we własnej sprawie** (072): jeśli jest stroną
zamówienia (osobiście albo jako członek zespołu strony) albo autorem
zgłoszonego ogłoszenia/oferty, baza odmawia (`market_own_case`), a ekran
zamówienia zamiast panelu rozstrzygnięcia mówi, że zajmie się tym ktoś inny.
Wyszło na teście klikanym 2026-12-09 — w małym zespole moderator też kupuje.

Rozstrzygnięcia: **wiążący zakres** (praca wraca z nowym terminem),
**wymagania spełnione** (wypłata) albo **zwrot**. Podział kwoty świadomie nie
istnieje w v1. Każde rozstrzygnięcie ma uzasadnienie widoczne dla obu stron.

## Widoki dla obcych

Jak `public_*`: bez `security_invoker`, filtrem jest własne WHERE, a każda
kolumna to decyzja o ujawnieniu.

| Widok | Co ujawnia | Czego nie ma |
|---|---|---|
| `market_listing_cards` | ogłoszenie, liczba ofert, średnia **odsłoniętych** opinii o stronie ogłoszenia, liczba zakończonych zamówień | treści ofert |
| `market_review_feed` | opinie odsłonięte (wszystkim zalogowanym) i napisane przez moją stronę | nieodsłoniętych cudzych opinii |
| `market_people` | nazwa publiczna, awatar, headline osób aktywnych w marketplace albo powiązanych z Tobą ofertą/zamówieniem | e-mail, imię z konta (gdy jest pseudonim) |
| `market_teams` | nazwa, logo, etap **tylko** przy `show_stage_publicly` | opis pomysłu |

**Opinie wystawiają obie strony i są „ślepe”** (ustalenie z 2026-12-08):
zamawiający o wykonawcy (`direction = 'buyer'`), wykonawca o zamawiającym
(`'seller'`). Druga strona i obcy widzą opinię dopiero, gdy obie ją
wystawiły albo minęło `review_days` (14) od zakończenia
(`market_review_revealed`). Inaczej druga opinia byłaby odpowiedzią na
pierwszą. Tabelę czyta wprost tylko strona autora; reszta idzie przez
`market_review_feed`. Opinie powstają wyłącznie z zakończonych zamówień.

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
   `STRIPE_CONNECT_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.
3. **Dwa** webhooki na ten sam adres `https://<domena>/api/stripe/webhook`
   (Stripe nie łączy obu źródeł w jednym endpoincie i każdy ma własny sekret):
   - „Your account”: `checkout.session.completed`,
     `checkout.session.async_payment_succeeded` → `STRIPE_WEBHOOK_SECRET`;
   - „Connected accounts”: `account.updated` → `STRIPE_CONNECT_WEBHOOK_SECRET`.
     Bez niego konto wypłat odświeża się dopiero po powrocie osoby ze Stripe.
4. `update public.market_settings set payments_mode = 'stripe';`

**Lokalnie** (`localhost:3000`) Stripe nie dosięgnie adresu webhooka, więc
zamiast endpointów z punktu 3 działa Stripe CLI:
`stripe listen --forward-to localhost:3000/api/stripe/webhook`. Przekazuje też
zdarzenia kont Connect i podpisuje wszystko jednym sekretem (wypisuje go przy
starcie) → `STRIPE_WEBHOOK_SECRET` w `.env.local`;
`STRIPE_CONNECT_WEBHOOK_SECRET` niepotrzebny. Vercel Cron lokalnie nie biegnie:
wypłaty po automatycznej akceptacji dobiera ręczne wywołanie `GET /api/market/cron`
z nagłówkiem `Authorization: Bearer $CRON_SECRET`.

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
| `/app/moderation` | spory, zgłoszone ogłoszenia i oferty, blokady kont |
| `/app/market/new`, `/app/market/[id]` | przekierowania adresów z pierwszej wersji (przycisk w treści Preparation 061, Panel testowy) |

**Telefon** (wzór Fiverr/Upwork): kategorie listy to przewijany pasek, reszta
filtrów pod jednym „Filtry”; na stronie zamówienia „Twój ruch” stoi nad
zakresem i historią, a autor ogłoszenia widzi oferty nad opisem. Pasek
„Płatność chroniona” jest tylko przy listach, nie na „Moje”.

**Przy decyzji jedno zdanie o pieniądzach**: obca osoba widzi pod „Złóż
ofertę”/„Zapytaj o wycenę”, kiedy i komu idą pieniądze. Formularz oferty
podaje budżet zamawiającego (przy konkretnej kwocie od niej zaczyna), okno
sporu podpowiada prośbę o poprawki, dopóki są w cenie, a akceptacja po
wyczerpaniu poprawek nie każe już „poprosić najpierw o poprawki”.

Licznik przy „Zlecenia i usługi” w menu i przy zakładce „Moje” liczy to samo
(`countMarketWaiting`): oferty do decyzji, zapytania do odpowiedzi, oddania do
oceny, pracę do wykonania i propozycje anulowania. Zamówienia **zespołu**
trafiają też na listę „co teraz” na `/app`.

## Test bazy

Migracja 070 była sprawdzona na dwóch łańcuchach na świeżym Postgresie ze
stubami `auth`/`storage`:

- `feature/founder-tools` do 069 **z danymi pierwszej wersji** → 070 (dwa
  razy): sprzątanie, zachowana blokada, przepływ osoba–osoba i zespołowy,
  „Bez wynagrodzenia”, limit poprawek, ślepe opinie, limit ofert, zgłoszenie
  oferty, blokada, Panel testowy i panel wyników na nowych kolumnach;
- `main` (do 054 + 069) → 070: te same przepływy podstawowe.

Test klikany na żywo (2026-12-09, dwa konta, Stripe w trybie testowym przez
`stripe listen`): zlecenie → oferta → BLIK (płatność asynchroniczna) →
oddanie → przedłużenie terminu → poprawka (limit 1) → ponowne oddanie →
akceptacja → przelew do konta Accounts v2 → ślepe opinie obu stron; usługa →
zapytanie → oferta → karta → oddanie → spór; „Bez wynagrodzenia” od zlecenia
do pracy w toku; Moderacja. 072 — na łańcuchu Docker razem z resztą testów.

071 (przedłużenie terminu oceny) — na pierwszym łańcuchu, dwa razy: przed
oddaniem i dla wykonawcy odmowa, drugie przedłużenie odmowa, 10 dni po
oddaniu bez akceptacji, 15 dni — automatyczna akceptacja.

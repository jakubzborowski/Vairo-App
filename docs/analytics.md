# Analityka produktu (PostHog)

Po co: widzieć, gdzie ludzie odpadają, i decydować na liczbach.

## Zasady

- **Zdarzenia produktowe wysyła serwer** — `track()` z `src/lib/analytics-server.ts`,
  wołane w akcji serwerowej **po udanym zapisie w bazie**. Zdarzenie = rzecz,
  która się naprawdę stała, a nie kliknięcie. Blokery reklam go nie zgubią.
- `distinct_id` to id konta — to samo, którym `identifyUser()` skleja
  przeglądarkę (`posthog-identify.tsx`), więc w PostHogu to jedna osoba.
- **Nigdy treści**: żadnych opisów pomysłów, odpowiedzi z etapów, wiadomości,
  nazw, e-maili ani id innych osób. Tylko kategorie (etap, decyzja, obszar,
  kategoria zlecenia) i liczby (ocena, liczba person).
- Wysyłka przez `after()` — użytkownik nie czeka na PostHoga, błąd sieci nic
  nie psuje. Bez `NEXT_PUBLIC_POSTHOG_KEY` to pusta operacja.
- **Nowa kluczowa akcja = nowe zdarzenie** w typie `ProductEvent` i wpis tutaj.

## Zdarzenia

| Zdarzenie | Kiedy | Właściwości |
|---|---|---|
| `onboarding_started` | wybór ścieżki | `path` |
| `onboarding_completed` | koniec onboardingu | `path` |
| `startup_created` | nowy startup z menu | `withIdea` |
| `stage_answer_saved` | zapis odpowiedzi w etapie | — |
| `stage_closed` | decyzja kończąca etap | `stage`, `decision` |
| `persona_created` | nowa persona | — |
| `market_simulation_run` | symulacja rynku | `personas`, `buyers`, `failed`, `withSummary` |
| `pitch_viewed` | otwarcie pitchu / one-pagera | `view`, `emptySections`, `personas` |
| `role_created` | nowa otwarta rola | `area`, `trial`, `trialPaid` |
| `role_application_sent` | zgłoszenie do zespołu / roli | `withRole`, `withMessage` |
| `join_request_answered` | odpowiedź na zgłoszenie/zaproszenie | `action` |
| `contact_started` | zaczepka | `existingConversation` |
| `message_sent` | wiadomość w rozmowie | — |
| `listing_created` | nowe ogłoszenie w Marketplace (070) — zlecenie albo usługa | `kind`, `category`, `asTeam`, `unpaid`, `negotiable` |
| `inquiry_sent` | zapytanie o usługę | `asTeam` |
| `offer_sent` | oferta (na zlecenie albo po zapytaniu) | `afterInquiry`, `asTeam` |
| `offer_accepted` | przyjęcie oferty — powstaje zamówienie do opłacenia | — |
| `order_paid` | zamówienie opłacone (`mock`: akcja, `stripe`: webhook) | `provider` |
| `work_delivered` | oddanie pracy | `files`, `links` |
| `work_accepted` / `revision_requested` | odpowiedź zamawiającego | — |
| `dispute_opened` | spór w zamówieniu | — |
| `review_left` | opinia po zamówieniu | `rating`, `withText` |
| `report_sent` | „Zgłoś” — rola i profil (`content_reports`) albo ogłoszenie i oferta (Moderacja) | `target`, `reason` (tylko rola/profil) |

Odsłony stron liczy sam PostHog (`$pageview`, bez autocapture i nagrań).

## Co zbudować w PostHogu (raz)

1. **Lejek aktywacji** (Product analytics → New insight → Funnel):
   `onboarding_started` → `onboarding_completed` → `stage_answer_saved` →
   `stage_closed` (filtr `stage = idea`, `decision = continue`) → `pitch_viewed`.
   Okno: 14 dni. Pokazuje, na którym kroku odpada najwięcej ludzi.
2. **Retencja** (Retention): start `onboarding_completed`, powrót = dowolne
   z `stage_answer_saved`, `message_sent`, `role_application_sent`,
   `offer_sent`. Tygodniowo. Pokazuje, ilu wraca po 1, 2, 4 tygodniach.
3. **Marketplace** (Funnel): `listing_created` → `offer_sent` →
   `offer_accepted` → `order_paid` → `work_delivered` → `work_accepted` →
   `review_left`. Zdarzenia wysyła `src/app/app/market/actions.ts` (070).
4. **Tablica ról** (Trends): `role_created` vs `role_application_sent`
   tygodniowo — czy jest podaż i popyt.

## Panel wyników (`stats.vairo-network.com`, migracja 069)

Dla wspólników bez konta w PostHogu. Liczby z bazy, nie z PostHoga — więc
bez odsłon, za to odporne na blokery. `metrics_overview()` oddaje wyłącznie
sumy; nowa liczba w panelu = nowe pole w tej funkcji, nigdy zapytanie o
pojedyncze osoby. „Aktywny” = ślad w bazie (odpowiedź, wiadomość, oferta,
zlecenie, zgłoszenie). Dostęp: `insert into public.metrics_viewers (email)
values ('…');` w SQL Editorze. Subdomena to ten sam projekt na Vercelu —
`src/proxy.ts` przepisuje `/` na `/stats` i odsyła resztę ścieżek na `/`.
Sesja jest per host, więc na subdomenie loguje się osobno.

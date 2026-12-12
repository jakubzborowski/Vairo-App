# Vairo — baza wiedzy projektu

Platforma prowadząca startup przez pięć etapów walidacji i budowy, plus warstwa
Social do znajdowania ludzi i zespołów.

**Ten plik zawiera wyłącznie to, co wiąże przy DOWOLNEJ zmianie w kodzie.**
Reguły dotyczące jednego obszaru leżą w `docs/` i czyta się je wtedy, gdy
rusza się ten obszar — **zanim** napisze się kod, nie po zepsuciu czegoś.
Każda wskazówka niżej mówi, czego dotyczy plik, więc da się poznać, że trzeba
tam zajrzeć, bez otwierania go.

| Plik | Kiedy jest obowiązkowy |
|---|---|
| [docs/design.md](docs/design.md) | zmiana czegokolwiek, co widać: kolory, odstępy, cienie, animacje, tło |
| [docs/social.md](docs/social.md) | Odkrywaj, zaczepki, rozmowy, zaproszenia, profile publiczne, menu boczne |
| [docs/marketplace.md](docs/marketplace.md) | „Zlecenia i usługi”: ogłoszenia, oferty, zamówienia, płatność chroniona, spory, moderacja |
| [GLOSSARY.md](GLOSSARY.md) · [docs/adr/](docs/adr/) | słownik pojęć marketplace i decyzje trudne do odwrócenia (0001 Stripe Connect, 0002 prowizję płaci zamawiający) |
| [docs/dashboard.md](docs/dashboard.md) | ekran `/app`, lista „co teraz", powiadomienia, toasty |
| [docs/ux.md](docs/ux.md) | dokładanie nowej funkcji — jak prowadzić kogoś, kto się na tym nie zna |
| [docs/deletion.md](docs/deletion.md) | nowy trigger `DELETE`, nowy bucket, cokolwiek kasującego |
| [docs/content.md](docs/content.md) | zmiana pytań w etapach, importer treści, `answer_key` |
| [docs/i18n.md](docs/i18n.md) | każdy nowy albo zmieniony tekst — interfejs i treść etapów są w 5 językach |
| [docs/analytics.md](docs/analytics.md) | nowa kluczowa akcja użytkownika — zdarzenie `track()` po udanym zapisie, bez treści |
| [supabase/README.md](supabase/README.md) | kolejność odpalania migracji na świeżej bazie |

> Plany, audyty i rozpiski są w `_plan/` — katalog lokalny, w `.gitignore`.
> To nie jest miejsce na reguły: nie przetrwa sklonowania repo.

---

## ⭐ Zasada nadrzędna

**Vairo jest dla ludzi, którzy mogą się na tym całkowicie nie znać.** Ktoś, kto
pierwszy raz słyszy o walidacji pomysłu, ma przejść przez aplikację bez poczucia,
że czegoś nie rozumie. To ważniejsze niż gęstość informacji i liczba kliknięć.

| Zasada | Zamiast |
|---|---|
| Jedno pytanie na ekran, dużo powietrza, jedna akcja główna | formularz z ośmioma polami naraz |
| Kreator (`StepWizard`) wszędzie, gdzie zbieramy >2–3 informacje | ekran „wypełnij wszystko" |
| Widoczny postęp — „3 z 5" | nieznana długość procesu |
| Zawsze da się cofnąć | jednokierunkowy tunel |
| Podpowiedź przy pytaniu, przykład na żądanie | samo pole i domysły |
| Zwykły język: „Komu sprzedajesz?" | „Segment klienta docelowego" |
| Walidacja **dopiero po kliknięciu Zapisz** | czerwony komunikat po pierwszej literze |
| Krok opcjonalny → „Dalej" **aktywne** | wyszarzony przycisk + osobny link „Pomiń" |

**Zero fake UI.** Przycisk, który nic nie robi, jest usuwany albo `disabled`
z konkretnym powodem w tooltipie. Liczba, która nie pochodzi z bazy, nie istnieje.
Ikona sugerująca akcję, której nie ma (np. uchwyt przeciągania), jest błędem.
Jedyny wyjątek: panel **„Możliwości partnerskie — Wkrótce”** na Start
(„Vairo rozwój socialu” — miejsce nazwane z góry, żeby nie pomieszało się
z „Możliwościami społecznościowymi”). Nieklikalny, bez terminu. Kolejnych
„wkrótce” nie dokładamy.

---

## Model domeny

```
auth.users ──1:1── profiles ──< profile_skills >── skills
                       │
                       ├──< startup_members (role, job_title) >── startups
                       │                                             │
                       └──< startup_join_requests >───────────────────┤
                            (application | invite)                    │
                          ┌───────────────────────────────────────────┤
                          │  WORKSPACE (wszystko z startup_id)
                          │
                          ├── startup_categories   general | saas | hardware | b2b | b2c
                          ├── startup_tags >── industry_tags
                          ├── startup_open_roles >── startup_open_role_skills
                          └── startup_stages ──< stage_answers
                                             ──< stage_subpoint_progress
                                             ──< stage_closures  (snapshot + decyzja)

profiles ──< discovery_passes >── profiles | startups   (pominięci w Odkrywaj)
profiles ──< notifications                               (dzwonek, z triggerow)
profiles ──< contact_signals >── profiles                (zaczepka, match)
             └── po przyjęciu → conversations ──< messages
                                             ──< conversation_participants

MARKETPLACE (070) — strona = osoba albo zespół
  market_listings (job | service) ──< market_inquiries ──┐
                                  ──< market_offers ◀─────┘
                                        └── przyjęta i opłacona → market_orders
                                              ──< market_order_events (oś, dowód w sporze)
                                              ──< market_disputes ── platform_moderators
                                              ──  market_reviews (publiczne)

WIDOKI PUBLICZNE (jedyne wyjście danych poza team)
  public_profiles   ← profiles  where is_discoverable
  public_startups   ← startups  where is_discoverable and status = 'active'
```

### Nazewnictwo — konwencja obowiązkowa

| Warstwa | Nazwa |
|---|---|
| **Baza i kod** | `startups`, `startup_members`, `startup_id`, `stage_*` |
| **Interfejs** | „Zespół" albo nazwa startupu — nigdy „team" (od 11.2026; słowo z angielskiego brzmiało w polskim UI obco) |

Nazwa „Validation Milestones" **wyszła z użycia** — to, co dokument tak nazywał,
to po prostu Milestones, czyli treść etapów przygotowana przez Vairo. „Milestones"
nigdy nie oznacza celów użytkownika; te to **Goals** (w UI: „Cele").

---

## Pięć etapów

Kolejność stała: **Ambition → Idea → Preparation → Execution → MVP**.

| Etap | Dla kogo | Stan |
|---|---|---|
| **Ambition** | founder bez pomysłu | ✅ treść + UI |
| **Idea** | każdy startup | ✅ treść (5 kategorii) + UI |
| **Preparation** | każdy startup | ✅ treść + narzędzia (bloczki, `skip_when`, biblioteka plików) |
| **Execution** | odblokowuje tracker Goals | ✅ treść + tracker: cele, taski, dowody, Rozpiska |
| **MVP** | start produktu, pierwsi użytkownicy | ✅ treść + ekran końca programu (`/app/stage/complete`) |

### Hierarchia treści — jeden model dla wszystkich etapów

```
Stage → Kategoria → Punkt → Podpunkt → Pole (w modalu)
        ↑ tylko gdy >1                  ↑ 14 typów odpowiedzi
```

Ambition ma jedną kategorię → **dwie listy + modal**.
Idea ma pięć → **trzy listy + modal**.

Wypełnienie wymaganych pól domyka podpunkt → podpunkty domykają punkt → punkty
domykają etap. **Kaskada działa w obie strony** — cofnięcie odpowiedzi cofa status.
Podpunkty oznaczone `is_optional` nie liczą się do postępu.

### Kategorie vs tagi — to dwie różne rzeczy

- **Kategorie walidacyjne** (`general`, `saas`, `hardware`, `b2b`, `b2c`) decydują,
  **które punkty są wymagane**. `general` jest zawsze aktywne i nieusuwalne.
- **Tagi branżowe** (`industry_tags`) służą **wyłącznie do discovery**. Nie zmieniają
  ani jednego pytania.

---

## Treść etapów jest DANYMI, nie kodem

Pytania nigdy nie trafiają do JSX. Źródłem są pliki JSON w `supabase/content/`,
a migrację SQL buduje z nich `npm run content:build -- <plik>`.

Odpowiedzi kluczujemy po `stage_fields.answer_key`, **nie po `field_id`** —
inaczej ponowny import osierociłby wszystko, co ludzie już wpisali.

**Plik treści nie może wyprzedzać schematu.** Generator wypisuje kolumnę
tylko do plików z numerem wyższym niż migracja, która ją tworzy
(`COLUMN_SINCE`). Nowa kolumna w generatorze = nowy wpis tam.

→ [docs/content.md](docs/content.md), zanim dotkniesz treści albo importera.

---

## Role i uprawnienia

Trzy role w `startup_members`: **founder**, **admin**, **member**.

| Akcja | founder | admin | member |
|---|---|---|---|
| Czytanie workspace | ✅ | ✅ | ✅ |
| Edycja odpowiedzi w etapach | ✅ | ✅ | ❌ tylko odczyt |
| Zamknięcie / ponowne otwarcie etapu | ✅ | ✅ | ❌ |
| Zarządzanie członkami i rolami | ✅ | ✅ | ❌ |
| Ustawienia startupu, kategorie | ✅ | ✅ | ❌ |
| Tworzenie własnych Goals i zadań | ✅ | ✅ | ✅ |
| Kończenie własnych Goals | ✅ | ✅ | ✅ |
| Przypisanie pracy innej osobie | ✅ | ✅ | ❌ |
| Zmiana cudzego Goal | ✅ | ✅ | ❌ |
| Podpięcie **własnego** Goal do warunku | ✅ | ✅ | ✅ |
| Zapraszanie i przyjmowanie zgłoszeń | ✅ | ✅ | ❌ |
| Profil publiczny teamu i otwarte role | ✅ | ✅ | ❌ |
| Własne stanowisko (`job_title`) | ✅ | ✅ | ✅ |
| Wyjście z teamu | ✅* | ✅ | ✅ |
| Usunięcie startupu / archiwum | ✅ | ❌ | ❌ |

\* Jedyny Founder musi najpierw przekazać rolę.

**Rola ≠ stanowisko.** `role` (founder/admin/member) decyduje o uprawnieniach
i sprawdza ją RLS. `job_title` („CEO", „CTO", „Head of Design") to wizytówka
w składzie teamu i **nie nadaje niczego**. Rozdzielenie jest celowe: nazwanie
kogoś CTO nie może po cichu dać mu prawa do zmiany walidacji pomysłu.

**Uprawnienia sprawdzamy po stronie serwera przy każdej zmianie i każdym pobraniu
prywatnych danych.** Ukrycie przycisku to nie zabezpieczenie — to tylko uprzejmość
wobec usera. W bazie pilnują tego polityki RLS oparte na `startup_role()`.

**Moderator to nie Admin ani Tester.** Spory i zgłoszone ogłoszenia
w marketplace rozstrzyga lista `platform_moderators` (migracja 070, ten sam
wzór co testerzy). W UI nazywa się „Moderacja”. Moderacja widzi zamówienie
wyłącznie po otwarciu w nim sporu. → [docs/marketplace.md](docs/marketplace.md).

**Tester to nie Admin.** Panel testowy (`/app/test-panel`, migracja 053) jest dla osób
z tabeli `platform_testers` — listy na poziomie całej platformy, niezwiązanej
z żadnym startupem. W interfejsie nazywa się „Panel testowy”, nigdy „admin”,
bo Admin to rola w zespole. Testerów dopisuje się wyłącznie w SQL Editorze;
każda funkcja panelu sama sprawdza `is_platform_tester()`.

**„Co-founder" nie jest rolą.** Dokument wymienia dokładnie trzy: Founder,
Admin, Member. Współzałożyciel to `job_title` — wizytówka bez uprawnień. Kto
ma faktycznie współdecydować, dostaje rolę Admina.

**Przyjęcie zaproszenia tworzy członkostwo ZAWSZE jako Member** (migracja 017).
Guidelines, sekcja 4: „Użytkownik otrzymuje dostęp jako Member. Nie otrzymuje
automatycznie uprawnień administracyjnych. Role i permisje ustawia Founder albo
Admin." Wcześniej `respond_join_request()` brał rolę z `proposed_role`, więc
jedno kliknięcie „Przyjmij" nadawało prawa do zarządzania zespołem i zamykania
etapów. Nadanie uprawnień jest czynnością teamu, nie zapraszanego — i dzieje
się teraz po dołączeniu, osobnym ruchem w menu przy członku.

Reguły twarde:
- **Jedynego Foundera nie da się usunąć ani zdegradować** bez przekazania roli (trigger).
- **Limit 3 członkostw na konto** — liczony łącznie, niezależnie od tego, czy user
  startup założył, czy do niego dołączył (trigger na `startup_members`).

---

## Warstwa Social — granice, które trzyma schemat

Dwie strony tego samego rynku: joiner szuka projektu, startup szuka ludzi.
Pętla kontaktu to **zaczepka → przyjęcie → rozmowa**; prośby o dołączenie to
jedna tabela z kolumną `direction`.

Trzy rzeczy z tej warstwy wiążą wszędzie, więc stoją tutaj:

- **Widoki `public_*` są jedynym wyjściem danych poza team.** Każda nowa
  kolumna w nich to świadoma decyzja o ujawnieniu. `idea_description`
  i `profiles.email` nie mają tam czego szukać — nigdy.
- **Publiczne jest to, co człowiek napisał dla obcych; prywatne jest to, co
  system o nim policzył.** Wyliczony etap walidacji wychodzi na zewnątrz
  wyłącznie za zgodą (`show_stage_publicly`, migracja 016).
- **Tablica ról (`/app/social/roles`) to te same dane w trzech widokach**
  (Lista, Półki, Talia), wybór zostaje w przeglądarce. Kolejność zawsze od
  najnowszych; filtry („Pasuje do moich umiejętności”, obszar, czas, zadanie
  próbne) włącza człowiek. Płatne wyróżnienie roli z mockupu NIE jest
  wdrożone — wymaga płatności i świadomej zmiany zasady niżej.
- **Nie budujemy algorytmu rekomendacji.** Karta nazywa pokrycie, które i tak
  jest w danych. Nie liczymy wyniku, nie sortujemy „od najlepszych", nikogo
  nie ukrywamy — wymyślony powód to fake UI.

→ [docs/social.md](docs/social.md): talia, skrzynka, czat, nawigacja, pełna
tabela prywatności i to, czego karta świadomie nie pokazuje.

---

## Dashboard i powiadomienia

Dashboard odpowiada na pięć pytań: **gdzie jestem · co robić teraz · co
blokuje · kto za co odpowiada · po czym poznam koniec etapu.** Układ jest
**STAŁY przez wszystkie etapy** — sekcje się nie przenoszą i nie znikają.

Dwie reguły stąd obowiązują w całej aplikacji:

- **Każda liczba pochodzi z zapytania do bazy.** Panel z wymyśloną metryką
  („wynik gotowości: 72") wyglądałby mądrze i nie znaczyłby nic.
- **Każda akcja kończy się potwierdzeniem** (toast w prawym dolnym rogu).
  Brak potwierdzenia nie jest neutralny — czyta się jak niepewność. Błędy
  zostają **inline, przy polu**; toast niesie potwierdzenia.

→ [docs/dashboard.md](docs/dashboard.md): skład listy „co teraz", placeholdery,
reguła bieżącego etapu, Realtime.

---

## Struktura kodu

```
src/
  app/
    app/                    sekcja po zalogowaniu (layout = AppShell)
      layout.tsx            user + lista teamów + aktywny kontekst (raz dla całości)
      page.tsx              dashboard: pasek etapów + karta bieżącego etapu
      stage/                ekran etapu + akcje zapisu odpowiedzi
      personas/             Klienci: karty person zespołu, new/ kreator z podglądem karty (awatary DiceBear, CC0), [id]/edit/ edycja, simulate/ symulacja rynku
      pitch/                one-pager i pitch deck z odpowiedzi zespołu (od zamknięcia Idei), druk do PDF
      settings/profile/     edytor profilu osobowego
      startups/new/         kreator zakładania startupu
      team/                 skład, role, otwarte role, zgłoszenia
      team/profile/         profil publiczny teamu (to, co widzą obcy)
      social/people/        talia „szukam ludzi" (+ [id]/ profil osoby)
      social/teams/         talia „szukam projektu" (+ [id]/ profil teamu)
      social/roles/         Tablica ról: otwarte role wszystkich startupów, widoki Lista / Półki / Talia do wyboru (067)
      social/discover/      stary adres — tylko przekierowanie
      social/me/            podgląd własnej karty + ustawienia widoczności
      social/start/         kreator profilu publicznego (wejście do Social)
      social/invites/       jedna skrzynka: zaczepki i sprawy teamu
      social/messages/      skrzynka i wątki rozmów
      notifications/        dzwonek: wszystkie zdarzenia w jednym miejscu
      market/               Zlecenia i usługi: listy, ogłoszenie, kreator, zamówienie, konto wypłat (070)
      moderation/           spory i zgłoszone ogłoszenia (tylko `platform_moderators`, reszta 404)
      help/                 Pomoc i opinie: zgłoszenie → mail do skrzynki zespołu (Reply-To = autor)
      program/              jak działa Vairo — pięć etapów, z bazy
      stage/summary/        wszystko, co zespół ustalił w jednym etapie
      stage/complete/       koniec programu po MVP: wyniki i kontakt (bez płatności)
      test-panel/           Panel testowy: przeskok etapów w dowolnym startupie + kolejka zgłoszeń ról i profili + blokada w Marketplace (tylko `platform_testers`, reszta dostaje 404)
      reports/              akcja „Zgłoś” przy roli i profilu (`content_reports`, 068); ogłoszenia zgłasza się do Moderacji (070)
      goals/ tasks/         tracker Execution: cele z dowodem i zadania pod nimi
      goals/[id] goals/new  szczegół celu (strona, nie modal) i kreator w 5 krokach
      workflows/            Rozpiska — schemat pracy z wersjami
      calendar/             terminy celów i zadań
      docs/ files/          wspólne notatki i biblioteka plików (od Preparation)
    onboarding/             ścieżka: path → name → idea → categories
    stats/                  Panel wyników na subdomenie stats.… (proxy.ts przepisuje „/” → /stats i nie wpuszcza tam reszty aplikacji); dostęp: metrics_viewers
  components/
    app/                    powłoka aplikacji: sidebar, switcher, profil
    stage/                  silnik etapów: listy, modal, 14 typów pól, odczyt
    social/                 talia Odkrywaj (deck-frame, people/teams-deck),
                            karty, zgłoszenia, zaproszenia
    market/                 marketplace: karty, filtry, kreator, oferty, zamówienie, moderacja
    team/                   wiersz członka, otwarte role, profil teamu
    goals/ workflows/       tracker celów, widok zadań, edytor Rozpiski
    ui/                     prymitywy (Button, Card, Input, Pill, Modal, StepWizard, …)
  lib/
    supabase/               klienci: browser / server / proxy (middleware)
    stage.ts                drzewo etapu, dedup po shared_key, program etapów
    startup.ts              startupy usera, aktywny kontekst
    social.ts               discovery, profile publiczne, prośby, pominięci
    messages.ts             zaczepki, rozmowy, liczniki nieprzeczytanych
    market/                 odczyt marketplace, tryb płatności, Stripe (REST), rozliczenia i maile
    notifications.ts        skrzynka zdarzeń, brzmienie komunikatów
    next-actions.ts         co teraz i przeszkody na dashboardzie
    goals.ts · proof.ts     cele, warunki Milestones, otwarta praca, reguła dowodu
    storage-cleanup.ts      kasowanie plików przez API Storage przed usunięciem
    db-errors.ts            jeden tłumacz błędów bazy na polski
    profile-completeness.ts na ile profil nadaje się do pokazania obcym
    permissions.ts          role po stronie serwera + czytelne komunikaty
    active-team.ts          aktywny workspace w ciasteczku
  types/                    profile.ts · startup.ts · stage.ts · social.ts
```

### Rzeczy, o które łatwo się potknąć

**Layouty nie dostają `searchParams`.** Aktywny team siedzi w ciasteczku
(`src/lib/active-team.ts`), bo sidebar renderuje się w layoucie. Przełączanie
idzie przez server action `switchTeam`, która weryfikuje członkostwo.

**`INSERT ... RETURNING` sprawdza też politykę SELECT.** `.insert().select()`
wymaga, żeby wiersz był widoczny dla autora *w trakcie* instrukcji. Trigger
`AFTER INSERT` (np. tworzący członkostwo) jeszcze się wtedy nie wykonał — dlatego
polityka SELECT na `startups` zawiera `created_by = auth.uid()`.

**Pliki `"use server"` eksportują wyłącznie funkcje async.** Stałe (np. limity)
trzymamy w `src/types/*`.

**RLS nie może się zapętlać.** Polityki nie odwołują się wzajemnie między
tabelami — zamiast tego używają helperów `security definer`:
`is_startup_member(uuid)`, `startup_role(uuid)`, `can_access_stage(uuid)`.

**PostgREST nie zgadnie, który klucz obcy złączyć.** `startup_join_requests`
ma trzy odwołania do `profiles` (`profile_id`, `created_by`, `responded_by`),
więc `profiles(...)` w `select()` kończy się błędem. Trzeba wskazać relację
nazwą ograniczenia: `profiles!startup_join_requests_profile_id_fkey(...)`.

**Widoki `public_*` celowo NIE mają `security_invoker`.** Omijają RLS tabeli
bazowej, a filtrem jest ich własne `WHERE`. To jedno miejsce decyduje, co widzi
obcy — dzięki temu nie da się przypadkiem wyciągnąć e-maila przez `select *`.
Odpowiedzialność: każda nowa kolumna w widoku to świadoma decyzja o ujawnieniu.

**`block` na przycisku wymusza `shrink`.** Bazowy `shrink-0` razem z `w-full`
daje dwa przyciski po 100% szerokości w jednym rzędzie flex, które nie mogą się
ścieśnić — i wychodzą poza kontener. Wariant `block` nadpisuje to jawnie.

---

## Prowadzenie za rękę

Zasada z góry tego pliku ma cztery konkretne odbicia w kodzie: pierwsze
wejście wygląda inaczej niż dziesiąte, każdy etap kończy się czymś do
przeczytania, decyzja jest poprzedzona wynikami, akcje siedzą pod ręką, a nie
przed oczami.

Jedna reguła stąd wiąże każdą nową akcję serwerową:

**Żaden tekst nie trafia do JSX na sztywno.** Interfejs jest w pięciu
językach (PL, EN, DE, UK, ES): tekst idzie do `src/i18n/messages/pl/*.json`
i od razu do pozostałych czterech; `npm run i18n:check` musi być czysty.
→ [docs/i18n.md](docs/i18n.md).

**Żaden komunikat błędu nie wychodzi surowy.** `translateDbError()`
w [db-errors.ts](src/lib/db-errors.ts) zamienia naruszenia RLS i ograniczenia
bazy na zdania po polsku — z ogonkami, bezosobowo (polszczyzna odmienia przez
rodzaj, a my go nie znamy), i **nieznany błąd też dostaje zdanie po polsku**.

→ [docs/ux.md](docs/ux.md) przed dokładaniem nowej funkcji.

---

## Usuwanie

Reguła, o którą chodzi: **startup, który istnieje, musi mieć co najmniej
jednego Foundera** — ale usunięcie całego startupu to co innego niż odejście
z niego i nie może wpadać w tę samą blokadę. Ta pomyłka wystąpiła w trzech
triggerach naraz (naprawione w 014 i 015), więc wniosek jest twardy:

**Każdy nowy trigger `BEFORE/AFTER DELETE`, który cokolwiek blokuje albo
dopisuje, musi na wejściu sprawdzić, czy jego rodzic jeszcze żyje.** Inaczej
zablokuje własną kaskadę.

**Storage nie jest częścią kaskady — i SQL nie może go sprzątać.**
`storage.objects` nie ma klucza obcego do niczego z `public`, a Supabase
blokuje każdy DELETE na tabelach Storage (`storage.protect_delete()`).
**Żaden trigger ani migracja nie może kasować z `storage.objects`** — taki
trigger zablokowałby kaskadę, w której się odpali (pierwsza wersja 020
zablokowałaby tak usuwanie startupów i kont). Pliki kasuje wyłącznie
aplikacja przez API Storage: `purgeStartupFiles()` / `purgeOwnAccountFiles()`,
wołane PRZED usunięciem wiersza, póki RLS jeszcze wpuszcza. Każde nowe
miejsce zapisu pliku = nowa gałąź w `storage-cleanup.ts`.

→ [docs/deletion.md](docs/deletion.md): co dokładnie kasuje usunięcie konta,
potwierdzenia, `delete_own_account()`.

---

## Design system

Tokeny w `src/app/globals.css`. Cztery reguły, które łamie się najczęściej
i które kosztują najwięcej:

- **Nie używamy surowych hexów w komponentach `/app`.**
- **`--text-faint` (34%, kontrast 3,05:1) wolno użyć WYŁĄCZNIE do dekoracji.**
  Podłogą dla treści jest `--text-subtle` (5,7:1). Mikro-nagłówek sekcji jest
  treścią, nie etykietą — audyt znalazł tę regułę złamaną w dziesięciu plikach.
- **Jeden akcent na ekran.** Pomarańcz oznacza akcję główną albo bieżący stan.
  Policz go przed wysłaniem ekranu; przy dziewięciu miejscach naraz żadne nie
  znaczy już „tu patrz".
- **Ozdoba musi mieć krawędź.** Rozmyta plama koloru to brud, rysunek
  konturowy przy tym samym nasyceniu to grafika. Akcent krawędziowy **zaczyna
  się od przezroczystości** — kreska o pełnym kryciu na zaokrąglonym narożniku
  zawsze wygląda na przyciętą.

→ [docs/design.md](docs/design.md): warstwy `lift-*`, tło, `topo`, pasek
etapów, animacje wejścia, dwie szerokości kolumny, dotyk, komplet stanów.

---

## Komendy

```bash
npm run dev            serwer deweloperski (localhost:3000 — nie 127.0.0.1)
npm run build          build produkcyjny
npm run typecheck      tsc --noEmit
npm run lint           eslint
npm run content:build -- <plik>   JSON treści → migracja SQL
npm run i18n:check     kompletność słowników + zmienione polskie teksty
npm run i18n:sync      po dotłumaczeniu: zapamiętaj stan
node scripts/content-i18n.mjs check   tłumaczenia treści etapów
```

Po każdej zmianie: **typecheck + lint + build + i18n:check** muszą być czyste.

---

## Baza danych

Migracje w `supabase/migrations/`, odpalane ręcznie w Supabase → SQL Editor,
**w kolejności numerów**. Wszystkie są idempotentne.

| Plik | Zawartość |
|---|---|
| `002_profile_social` | skille, avatar, headline, weekly focus, bucket `avatars` |
| `002b_avatar_limit` | limit zdjęcia 15 MB |
| `003_startups` | startupy, role, limit 3, kategorie, tagi, helpery RLS |
| `003b_fix_startups_rls` | poprawka RLS dla `INSERT ... RETURNING` |
| `003c_industry_tags` | pełna lista branż |
| `004_migrate_idea_to_startup` | przeniesienie danych sprzed modelu startupów |
| `005_stage_engine` | katalog `stage_*`, instancja, kaskada postępu |
| `006_content_ambition_v1` | treść Ambition (generowana) |
| `007_content_idea_v1` | treść Idea (generowana) |
| `008_roles_and_stages` | RLS ról (member = odczyt), rejestr 5 etapów |
| `009_social` | profile publiczne, otwarte role, prośby o dołączenie, logo teamu |
| `010_stage_closure` | snapshot + decyzja kończąca etap (`close_stage`) |
| `011_discovery_passes` | pominięci w Odkrywaj (prywatne, odwracalne) |
| `012_contact_and_messages` | zaczepka → match → rozmowa, widok skrzynki |
| `013_notifications` | powiadomienia z triggerów, jedno na zdarzenie |
| `014_fix_deletion` | usuwanie startupu i konta przestaje wpadać w ochronę Foundera |
| `015_fix_deletion_2` | te same poprawki w dwóch pozostałych triggerach + usuwanie konta |
| `016_public_stage_consent` | etap widoczny publicznie tylko za zgodą Foundera |
| `017_join_as_member` | przyjęcie zaproszenia tworzy członkostwo zawsze jako Member |
| `018_notifications_realtime` | powiadomienia na żywo — tabela w publikacji `supabase_realtime` |
| `019_chat_identity_and_realtime` | widok `contact_profiles` + wiadomości na żywo |
| `020_storage_cleanup` | usuwa triggery ze swojej pierwszej wersji — pliki kasuje wyłącznie aplikacja przez API |
| `021_preparation_tools` | bloczki, `skip_when`, wybór profili, biblioteka plików startupu |
| `022`–`024_content_preparation_v1` | treść Preparation — trzy kolejne wygenerowania, obowiązuje 024 |
| `025_execution_goals` | Goals, taski, dowód, warunki Milestones, Rozpiska |
| `026_execution_content_rules` | cel „ustawiony" vs „ukończony", `depends_on`, dokumenty |
| `027_content_execution_v1` | treść Execution (generowana) |
| `028_content_mvp_v1` | treść MVP Stage (generowana) — warunki celów z 025, `depends_on` z 026 |
| `029_task_details` | notatka, powód blokady, `completed_at` zadania, historia `task_events` (redesign Tasków) |
| `030_file_folders` | foldery w Plikach, zmiana nazwy i przenoszenie (redesign Plików) |
| `031_document_editor` | `updated_by` w Dokumentach |
| `032_events_actor_guard` | historia celów i zadań nie blokuje usuwania konta |
| `033_public_name` | `profiles.public_name` — nazwa w Social osobno od imienia z konta; widoki `public_*` i `contact_profiles` oddają ją w kolumnie `full_name` |
| `034_content_idea_v1` | nowa wersja treści Idei (generowana): nowy pierwszy punkt B2C, bez prototypu i poleceń w B2C, „brak konkurencji” zalicza resztę punktu (`skip_when`), Hardware bez dubla z Ogólną. 007 zostaje historyczny |
| `035_team_invite_links` | zaproszenie do teamu linkiem: `startup_invite_links` (odczyt tylko Founder/Admin) + funkcje `create_invite_link`, `revoke_invite_links`, `invite_link_info` (też dla gościa), `accept_invite_link` (rola Member, limit 3 teamów przez trigger z 003) |
| `036_content_preparation_v1` | nowa wersja treści Preparation (generowana): punkt „Porozmawiaj z osobami” przeniesiony z Idei, pola z kluczami `idea.rozmowy.…`. 022–024 zostają historyczne |
| `037_carry_answers_between_stages` | `carry_answers_into_stage()` + trigger na `startup_stages`: odpowiedź pod kluczem pola z innego etapu startupu kopiuje się do nowego etapu; wyrównanie dla istniejących |
| `038_invite_link_joined` | powiadomienie dla autora linku zaproszenia, gdy ktoś przez niego dołączy (`invite_link_joined`) |
| `039`–`042_content_*` | Ambition, Idea, Preparation, Execution — ta sama treść z formami bezosobowymi zamiast męskich; wcześniejsze pliki treści zostają historyczne |
| `043_support_feedback` | Pomoc i opinie: `support_requests` (skrzynka nadawcza zgłoszeń z zapisanym kontaktem, numer VA-…, status wysyłki maila), `submit_support_request()` (e-mail autora z `auth.users`, limit 10/h), `mark_support_delivery()`. Bez polityk RLS — tylko przez funkcje |
| `044`–`047_score*` | SCORE z gałęzi `codex/score-test` (tam 022–025): punkty, recenzje, kolejka, mentorzy, `pg_cron`. Zasady: [docs/SCORE-V2.md](docs/SCORE-V2.md), operacje: [docs/SCORE-OPERATIONS.md](docs/SCORE-OPERATIONS.md) |
| `048_score_deletion_and_privacy` | SCORE nie blokuje `delete_own_account()` (klucze do profili `set null`, `score_freeze` milczy w kaskadzie) + w „Doceń wiadomość” nazwa publiczna nadawcy |
| `049_i18n` | `profiles.locale` (pl/de/uk/es) + `translations jsonb` w tabelach `stage_*` |
| `050_content_translations` | tłumaczenia treści etapów (generowane: `node scripts/content-i18n.mjs build`); kolejne wersje pod nowymi numerami |
| `051_locale_en` | angielski jako piąty język: `profiles_locale_check` przyjmuje `en` |
| `052_content_translations` | tłumaczenia treści etapów w EN, DE, UK, ES (generowane) — obowiązuje zamiast 050 |
| `053_tester_panel` | Panel testowy: `platform_testers` (bez polityk RLS, dopisywanie tylko w SQL), `is_platform_tester()`, `tester_startups()`, `tester_jump_to_stage()` — przeskok etapów w dowolnym startupie |
| `054_invite_responses_and_names` | Odpowiedź na zaproszenie od zespołu to `invite_accepted` / `invite_declined` (zapraszający dostawał „Jesteś w {team}"), nowa wersja `notify_join_request()`; `my_join_request_parties()` — nazwa i logo zespołu oraz nazwa zapraszającego dla osoby, której prośba dotyczy (RLS odcinał jej embed) |
| `055_marketplace` | Marketplace: `market_listings` (zlecenie startupu, dodaje Founder/Admin), `market_listing_skills`, `market_offers` (jedna oferta na osobę, trigger `market_offer_guard`: tylko otwarte, nie na zlecenie własnego zespołu), widok `public_market_listings` (otwarte + nazwa z `public_startups` + liczba ofert bez autorów), `respond_market_offer()` (przyjęcie = odmowa pozostałych + rozmowa z wiadomością z oferty), powiadomienia `market_offer_*`. Bez płatności. **Pierwsza wersja — tabele i funkcje usuwa 070** |
| `056_personas` | Klienci: `startup_personas` — karta persony pisana przez zespół (imię, wiek, zajęcie, cytat, cel, frustracja, obecny sposób, obiekcja, gdzie szukać, budżet), awatar jako styl + seed DiceBear (bez plików w Storage), kolor z palety kategorii. RLS: czyta zespół, pisze Founder/Admin; bez widoku `public_*` |
| `057_persona_checks` | `startup_personas.checks` — co z persony potwierdziło się w rozmowach (`confirmed` / `rejected`, brak klucza = nie sprawdzone); strażnik `persona_checks_valid()`. Karta liczy „X z Y sprawdzone” |
| `058_content_idea_v1` | treść Idei (generowana): w „Przykładowy użytkownik” nieobowiązkowe pole `action` → `/app/personas/new?from=idea`. 040 zostaje historyczny |
| `059_content_preparation_v1` | treść Preparation (generowana): w „Porozmawiaj z osobami” dwa nieobowiązkowe pola `action` do person (szukanie rozmówców, zaznaczenie wyników). 041 zostaje historyczny |
| `060_content_translations` | tłumaczenia treści etapów (generowane) z nowymi polami person — obowiązuje zamiast 052 |
| `061_content_preparation_v1` | treść Preparation (generowana): w „Kto pomoże przy mniejszych zadaniach” nieobowiązkowe pole `action` → `/app/market/new` (zlecenie w marketplace). 059 zostaje historyczny. Przycisk pokazuje się tylko, gdy marketplace jest włączony (`payments_mode` ≠ `off`) |
| `062_content_translations` | tłumaczenia treści etapów (generowane) z polem zlecenia — obowiązuje zamiast 060 |
| `063_market_simulations` | Symulacja rynku: `market_simulations` (opis pomysłu + wynik jsonb). RLS: czyta zespół, uruchamia i kasuje Founder/Admin. Bez widoku `public_*` |
| `064_market_delivery_reviews` | Marketplace — realizacja i opinie (wzór Useme/Fiverr, bez płatności): statusy `delivered` / `completed`, `deliver_market_work()` (tylko wykonawca), `respond_market_delivery()` (akceptacja albo poprawki, Founder/Admin), strażnik `market_work_guard` (status realizacji zmieniają wyłącznie te funkcje), `market_reviews` + `leave_market_review()` (raz na stronę, 1–5), widok `public_market_reviews` — opinie ślepe: widać je, gdy obie strony wystawiły albo minęło 14 dni. Wykonawca widzi zlecenie przez `is_market_contractor()`. Lista rodzajów powiadomień = 055 + `market_work_*`, `market_review_received`. **Pierwsza wersja — zastąpiona przez 070** |
| `065_content_idea_v1` | treść Idei (generowana): przyciski „Zacznij od” (`config.starters`) w 6 polach tekstowych punktu „Zdefiniuj problem” — pilot nowej formy etapów; pytania i `answer_key` bez zmian. 058 zostaje historyczny |
| `066_content_translations` | tłumaczenia treści etapów (generowane) z przyciskami „Zacznij od” — obowiązuje zamiast 062. Skrót: `supabase/066_SKROT_tlumaczenia_zacznij_od.sql` |
| `067_role_board` | Tablica ról: `startup_open_roles` + `area` (tech/design/marketing/sales/product/other), `trial_task`, `trial_hours` (zadanie próbne); widok `public_open_roles` (otwarte role z widocznych, aktywnych startupów — przez `public_startups`, etap za zgodą); `open_role_marks` (zapisane/pominięte, tylko właściciel). Zgłoszenie = `startup_join_requests` z „Dlaczego Ty?” |
| `068_market_safety` | Ochrona przed nadużyciami: auto-akceptacja oddanej pracy po 7 dniach (`auto_accept_market_deliveries()`, pg_cron jeśli włączony + wołana przy wejściu na Marketplace), limit poprawek (`revisions_allowed`/`revisions_used`, nowa `respond_market_delivery()`), „Bez wynagrodzenia” (`is_unpaid` w `public_market_listings`), zadanie próbne domyślnie płatne (`trial_paid`, bezpłatne ≤ 4 h), oferta ≥ 40 znaków i limit 10/30 na dobę (nowa `market_offer_guard()`), „Zgłoś” (`content_reports`, 20/dobę) + kolejka i blokada w Panelu testowym (`tester_reports()`, `tester_resolve_report()`, `tester_set_market_ban()`, `market_bans`). Ostatnia definicja `market_work_guard`, `respond_market_delivery`, `market_offer_guard`, `public_market_listings`, `public_open_roles`. **Po 070 zostaje z niej:** zadanie próbne w rolach (`trial_paid`), `public_open_roles`, `content_reports` („Zgłoś” przy roli i profilu), `market_bans`; resztę usuwa 070, a `tester_reports()` i `tester_set_market_ban()` przepina na swoje kolumny |
| `069_metrics_panel` | Panel wyników (`stats.vairo-network.com`): `metrics_viewers` (e-maile, dopisywanie tylko w SQL), `is_metrics_viewer()`, `metrics_overview()` — wyłącznie agregaty. Wymaga tabel z 055–068 (gałąź `feature/founder-tools`; na produkcyjnej bazie już są) |
| `070_marketplace` | Zlecenia i usługi: ogłoszenia, zapytania, oferty, zamówienia z płatnością chronioną (tryb `off`/`mock`/`stripe` w `market_settings`), oś zdarzeń, spory, `platform_moderators`, opinie obu stron (ślepe), poprawki w cenie, „Bez wynagrodzenia”, blokady i limity ofert, zgłoszenia, kolejka maili, buckety `market-files`/`market-portfolio`, `market_tick()` w `pg_cron`; `delete_own_account()` odmawia przy zamówieniu w toku. **Zastępuje pierwszą wersję** z `feature/founder-tools` (055/064/068): usuwa jej obiekty, przepina Panel testowy i panel wyników (069). → [docs/marketplace.md](docs/marketplace.md) |
| `071_market_review_extension` | „Potrzebuję więcej czasu”: zamawiający raz na oddanie przesuwa automatyczną akceptację o `market_settings.review_extension_days` (7); `market_extend_review()`, nowe wersje `market_deliver()` i `market_tick()` |
| `072_market_moderator_own_case` | Moderator nie rozstrzyga we własnej sprawie: `market_resolve_dispute()` i `market_resolve_report()` odmawiają (`market_own_case`), gdy moderator jest stroną zamówienia albo autorem zgłoszonej rzeczy |
| `073_content_preparation_v1` | treść Preparation (generowana): „Dodaj zlecenie” prowadzi do kreatora zlecenia z 070 (`/app/market/new/job`) i mówi o płatności chronionej zamiast „płatność ustalacie bezpośrednio z wykonawcą”. 061 zostaje historyczny |
| `074_content_translations` | tłumaczenia treści etapów (generowane) z nową podpowiedzią przy „Dodaj zlecenie” — obowiązuje zamiast 066. Na bazie po 066: skrót `supabase/074_SKROT_tlumaczenie_zlecenia_platnosc.sql` |
| `075_market_buyer_commission` | Prowizja Vairo 5% doliczana zamawiającemu (ADR 0002): `market_orders.buyer_fee` liczona triggerem przy powstaniu zamówienia, `commission_bps` = 500, nowa `market_complete()` (wypłata = cała kwota z oferty) i `market_sys_money_due()` (zwrot = kwota + prowizja). Zamówienia sprzed 075 po staremu |

**Schemat bazowy leży POZA `migrations/`.** Tabela `profiles` i onboarding
powstały przed wprowadzeniem numeracji, więc na świeżej bazie kolejność jest
taka: `supabase/profiles.sql` → `supabase/fix_ensure_profile.sql` → dopiero
`migrations/002`…`075`. Zaczęcie od `002` kończy się błędem „relation does not
exist", bo ta migracja robi `alter table public.profiles`. Pełna tabela
kolejności: [supabase/README.md](supabase/README.md).

### Dyktowanie („Nagraj głosem”)

`src/components/ui/voice-button.tsx` — reużywalny `VoiceButton` (`onText`) +
`appendDictation()` (dopisuje ze spacją, pilnuje limitu pola). Dwa tryby:
Web Speech API `pl-PL` w Chrome/Edge/Safari (bez serwera) albo nagranie
MediaRecorder → `src/app/api/transcribe/route.ts` → Groq `whisper-large-v3-turbo`
w Firefoksie i Brave (oraz po błędzie `network`). Endpoint: tylko zalogowani,
≤ 4 MB, typy audio, 10/min i 100/dobę na osobę (`src/lib/rate-limit.ts`, limit
w pamięci instancji — nie globalny). Wymaga `GROQ_API_KEY` (bez `NEXT_PUBLIC_`)
i `Permissions-Policy: microphone=(self)` w `next.config.ts` — przy
`microphone=()` przeglądarka blokuje mikrofon bez pytania.


Pomocnicze: `SUPPORT_zgloszenia.sql` (niedostarczone zgłoszenia, usuwanie na prośbę, retencja), `SPRAWDZ_MIGRACJE.sql` (**po każdym scaleniu** — wyłapuje złą kolejność, która nie daje błędu), `DIAGNOSTYKA.sql` (co faktycznie wjechało), `BACKUP_export.sql`
(zrzut danych bez `pg_dump`), `CLEANUP_puste_etapy.sql`, `ROLLBACK_003_007.sql`, `METRYKI_social.sql`
(zaproszenia, zgłoszenia, zaczepki — tylko odczyt).
`profile_social.sql` w katalogu `supabase/` jest **wycofany** — zastąpiła go
migracja 002; ma rekurencję w politykach RLS i nie wolno go odpalać.

**Zasada:** każda zmiana schematu to **nowy numerowany plik**, nigdy edycja
odpalonego. Wyjątek: pliki jeszcze nieodpalone u nikogo.

**Numer migracji jest ostateczny dopiero po scaleniu do `dev`.** Trzy
gałęzie (Social, Preparation, Execution) wzięły naraz te same „kolejne"
numery i przy scalaniu powstały po dwa pliki `018`, `019` i `020`. Git tego
nie zgłasza — nazwy plików są różne, więc nie ma konfliktu. Skutek wychodzi
dopiero na świeżej bazie. Przy każdym scaleniu sprawdź dwie rzeczy:

- **Kolejność zależności.** Migracja używająca tabeli albo kolumny z innej
  musi mieć wyższy numer. Execution (025) korzysta z `startup_files`
  i `skip_when` z Preparation (021).
- **Kto ostatni definiuje funkcję.** `create or replace function` z wyższym
  numerem nadpisuje wszystkie wcześniejsze — po cichu. `recalc_subpoint_progress()`
  definiują 005, 015, 021 i 025; obowiązuje 025, bo jako jedyna łączy strażnika
  kaskady z 015, `skip_when` z 021 i warunki celów. Gdyby 021 biegła później,
  postęp etapu przestałby liczyć Goals bez żadnego błędu.

SCORE z `codex/score-test` miał numery `022`–`025` z czasów przed
przenumerowaniem; po scaleniu to `044`–`047`. Test pełnego łańcucha
(wszystkie migracje od `profiles.sql` na świeżym Postgresie) wyłapał przy tym
blokadę usuwania konta — stąd `048`.

Ten sam błąd wrócił przy MVP: gałąź nadała treści MVP numer `021`, który
`dev` miał już zajęty przez Preparation. Treść MVP zapisuje warunki do
`stage_goal_conditions` (025), więc pod 021 biegłaby przed powstaniem tej
tabeli. Teraz jest `028`.

Przenumerowanie odpalonej już migracji jest bezpieczne (wszystkie są
idempotentne), ale **trzeba ją odpalić jeszcze raz**, żeby jej wersja funkcji
znów była ostatnia.

---

## Czego świadomie nie robimy w MVP

CRM · osobny czat zespołowy · finanse · pełny HR · zaawansowana analityka ·
time tracking · kreator arkuszy · silnik automatyzacji diagramów · webhooki
(wychodzące, jako funkcja produktu — przychodzący webhook Stripe w marketplace
to kanał od dostawcy płatności, ADR 0001) ·
AI poza mentorem w etapach i symulacją rynku (patrz niżej — decyzje zespołu
po uwagach do redesignu, symulacja od 12.2026). „Współpracownik" w dokumencie
**nie** oznacza asystenta AI.

### Mentor AI w etapach (Claude)

**Zasada nadrzędna: AI nie wpisuje odpowiedzi za foundera.** Walidacja to
zbieranie prawdziwych dowodów; gotowe odpowiedzi od modelu dałyby wypełnione
pola bez wiedzy o rynku (i punkty w SCORE). Mentor pyta, podważa, pokazuje
przykład na ich pomyśle i porządkuje WYŁĄCZNIE to, co zespół sam napisał.
Nie wymyśla liczb, firm ani cytatów. Instrukcje: `src/lib/ai/prompts.ts`.

Cztery tryby (`POST /api/ai/assist`): „Podpowiedz” (szybki model), „Oceń moją
odpowiedź”, „Uporządkuj notatki” (JSON → podgląd → „Wstaw”, nic nie trafia do
pola bez kliknięcia) i przegląd mentora dla punktu oraz przed decyzją o etapie
(decyzja zostaje przy zespole). Kontekst: pytanie, podpowiedź i przewodnik
programu + odpowiedzi zespołu z etapu (`src/lib/ai/context.ts`) + persony zespołu ze statusem z rozmów (`personasForAi()` w `src/lib/personas.ts`; poza trybem „Uporządkuj notatki”). Persony idą jako ZAŁOŻENIA — mentor ma wskazywać sprzeczności, nie traktować ich jak danych.

Bezpieczeństwo i koszty: `ANTHROPIC_API_KEY` tylko na serwerze; bez klucza
przyciski się nie pokazują (`AiProvider` na stronie etapu). Etap czytany
klientem zalogowanej osoby — RLS wpuszcza tylko członków teamu. Limity na
osobę w pamięci instancji (`src/lib/rate-limit.ts`). Modele przez
`AI_MODEL_FAST` / `AI_MODEL_SMART` (domyślnie `claude-haiku-5-5` /
`claude-sonnet-5-5`); stała część instrukcji z cache promptów. Śledzenie kosztów
w bazie (gdy będzie potrzebne) — pierwszy wolny numer po `075`.

### Symulacja rynku na personach (`/app/personas/simulate`)

Druga, świadomie dopuszczona funkcja AI. AI odgrywa wirtualnych klientów na
podstawie person zespołu i reaguje na opis pomysłu. **To nie jest badanie
rynku** — ekran mówi to wprost nad wynikiem. Symulacja dobrze pokazuje
możliwe zastrzeżenia, słabo przewiduje sprzedaż, dlatego kończy się listą
pytań na PRAWDZIWE rozmowy, a nie oceną pomysłu. Nie wpisuje niczego do
odpowiedzi w etapach.

`POST /api/ai/simulate`: do 4 person × 5 nastawień (sceptyk, oszczędny,
zabiegany, przywiązany do starego sposobu, ciekawski — rozdaje je kod, więc
skład jest powtarzalny), jedno wywołanie szybkiego modelu na kupującego,
podliczenie w kodzie, podsumowanie mocniejszym modelem (ryzykowne założenia
+ pytania o przeszłość, nie o opinie). Liczby to „X z N wirtualnych
klientów”, nigdy „% rynku”. Wynik w `market_simulations` (063), ponowne
otwarcie nic nie kosztuje. Uruchamia Founder/Admin, 5 na dobę na osobę.
Instrukcje: `src/lib/ai/simulation-prompts.ts`.

### One-pager i pitch deck (`/app/pitch`)

**Bez AI.** Każda linijka to odpowiedź zespołu z etapu (po `answer_key`),
persona albo członek składu — `src/lib/pitch.ts` mówi, który klucz idzie do
której sekcji. Pusta odpowiedź = brak sekcji/slajdu i nazwa na liście
„Jeszcze puste” nad dokumentem. Odblokowuje się po zamknięciu Idei — pitch
robi się zwykle długo przed MVP. Druk przeglądarki = PDF: one-pager na A4,
deck po slajdzie 16:9 na stronę (`@page deck`, klasy `.paper`,
`.print-root`, `.deck-slide` w `globals.css`; powłoka ma `print:hidden`).

Ścieżka Partner — dopiero w alfie.

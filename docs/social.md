# Warstwa Social i nawigacja

> Warstwa Social i nawigacja. Obowiązuje przy pracy nad Odkrywaj,
> zaczepkami, rozmowami, zaproszeniami i menu bocznym.
> Skrót jest w [CLAUDE.md](../CLAUDE.md).

## Odkrywaj, kontakt, rozmowy


Dwie strony tego samego rynku: joiner szuka projektu, startup szuka ludzi.

**Odkrywaj to talia, nie tabela.** Domyślny tryb (`?view=deck`) pokazuje
**jedną osobę albo jeden team na ekran**: duże zdjęcie z najważniejszym
konkretem wtopionym w dolną krawędź, pod nim dwie akcje, a pod tym resztą
informacji. Na dużym ekranie zdjęcie idzie po lewej, szczegóły po prawej.
Siatka została jako `?view=list` dla tych, którzy wolą przejrzeć wszystko naraz.

Dlaczego tak: decyzja „czy chcę z tą osobą pracować" nie jest decyzją
porównawczą. Trzydzieści miniatur naraz zamienia ją w przeglądanie katalogu.

**Pominięcie ma być trwałe i prywatne.** `discovery_passes` zapamiętuje, kogo
user odrzucił, więc przeglądanie ma koniec, a te same twarze nie wracają przy
następnym wejściu. Druga strona nigdy się o tym nie dowie — polityka RLS
wpuszcza wyłącznie właściciela wiersza. Decyzja jest odwracalna: „Cofnij"
(ostatnia) i „Przywróć pominięte" (wszystkie).

Z talii wypadają też **otwarte rozmowy** — komu już wysłano zgłoszenie albo
zaproszenie. Karta z napisem „już wysłane" zamiast akcji jest tylko przeszkodą
na drodze do następnej osoby.

**Granice prywatności** (wymuszone schematem, nie regulaminem):

| Dane | Kto widzi |
|---|---|
| `startups.idea_description` | wyłącznie team — **nigdy** nie ma go w widoku publicznym |
| `startups.public_tagline` / `public_description` | wszyscy — to founder napisał świadomie dla obcych |
| `profiles.email` | wyłącznie osoby z tego samego teamu |
| `profiles.full_name` (imię i nazwisko z konta) | team: skład, cele, zadania, historia. Poza teamem tylko wtedy, gdy ktoś nie ustawił nazwy publicznej |
| `profiles.public_name` (nazwa publiczna) | wszyscy w Social: Odkrywaj, profil, zaczepki, rozmowy, zgłoszenia i powiadomienia z nich |
| profil osoby z `is_discoverable = false` | nie pojawia się w Odkrywaj **ani** na liście członków cudzego teamu |
| pominięcia | wyłącznie ich autor |

**Dwie nazwy: konto i karta (migracja 033).** Kreator profilu publicznego
pytał kiedyś o imię drugi raz i nadpisywał nim `full_name` — kto w Social
wpisał pseudonim, tracił imię i nazwisko także w swoim teamie. Teraz kreator
zapisuje `public_name`, a `full_name` zmienia się tylko w Ustawieniach.
Pseudonim da się też poprawić w Ustawieniach → Profil („Nazwa w Odkrywaj”,
pod imieniem) — kreator nie ma wejścia z menu, więc bez tego pola nie było
gdzie zmienić nazwy na karcie po pierwszym przejściu kreatora.
`public_name = NULL` znaczy „jak na koncie” (ta sama nazwa wpisana w kreatorze
też zapisuje się jako NULL, żeby karta szła za późniejszą zmianą imienia).
Widoki `public_profiles`, `public_startups.members` i `contact_profiles`
oddają nazwę publiczną **w kolumnie `full_name`** — obcy dostaje pseudonim
zamiast imienia, a nie obok niego. W kodzie aplikacji `public_name` czytają
wprost tylko zgłoszenia do teamu i powiadomienia z warstwy Social; przy celach
i zadaniach sprawca jest z teamu, więc obowiązuje imię z konta.

**Zaproszenie linkiem (migracja 035).** Zaproszenie z `startup_join_requests`
wymaga istniejącego konta (`profile_id not null`), więc znajomego spoza Vairo
nie dało się ściągnąć do teamu. Link tworzy Founder albo Admin na stronie Zespół
(jeden aktywny na team, 7 dni, do 10 dołączeń); kto go otworzy, dołącza jako
Member przez `accept_invite_link()` — zwykły INSERT, więc limit 3 teamów
pilnuje ten sam trigger co zawsze. Gość widzi nazwę teamu przed rejestracją
(`invite_link_info()` jest dostępna dla `anon`, ale tylko z tokenem). Nowa
osoba po rejestracji zawsze idzie do onboardingu i `?next=` tam przepada —
dlatego token czeka w ciasteczku `vairo_invite`, a layout `/app` odsyła do
`/join/<token>` przy pierwszym wejściu. Ciasteczko znika przy „Dołącz” albo
„Nie teraz”.

**Pętla kontaktu: zaczepka → przyjęcie → rozmowa.** `contact_signals` to
pierwszy krok, dostępny **dla każdego** — także dla kogoś bez teamu. Wcześniej
jedyną akcją było „zgłoś się do teamu", którą widzieli tylko Founder i Admin,
więc osoba, dla której Social powstał, mogła wyłącznie oglądać karty.

Rozmowa (`conversations`) powstaje **dopiero po przyjęciu** zaczepki, razem
z przeniesieniem pierwszej wiadomości — w jednej transakcji, w funkcji
`respond_contact_signal()`. Dzięki temu skrzynka nie zapełnia się monologami,
na które nikt nie odpowiedział.

**Kontekst kontaktu** (`context_startup_id`) jest wymogiem guidelines: nadawca
wybiera, czy pisze prywatnie, czy w imieniu konkretnego teamu, a odbiorca
zawsze widzi który. Bez tego „cześć, fajny profil" od nieznajomego nic nie
znaczy. Trigger pilnuje, że w imieniu teamu pisze tylko jego członek.

**Kompletność profilu jest częścią produktu, nie ozdobą.** `scoreProfile()`
w [profile-completeness.ts](../src/lib/profile-completeness.ts) liczy, na ile
karta nadaje się do pokazania obcym, i **nazywa każdy brak razem z powodem**.
Zdjęcie waży najwięcej (25), bo w tej warstwie decyduje o kliknięciu.
Nie blokujemy wejścia do Odkrywaj poniżej progu — blokada wypchnęłaby z
aplikacji tych, którzy najbardziej jej potrzebują. Zamiast tego pasek nad
talią mówi wprost, co jest puste.

Joiner po rejestracji idzie **prosto do kreatora profilu** (`/app/social/start`),
nie na pusty dashboard.

**Karta mówi, dlaczego ją widzisz.** [match.ts](../src/lib/match.ts) nazywa
pokrycie, które i tak jest w danych: Twoje otwarte role kontra jej
umiejętności, jej otwarte role kontra Twoje, ta sama lokalizacja, deklarowany
czas. **To nie jest algorytm rekomendacji i nie będzie nim.** Nie liczymy
wyniku, nie sortujemy talii „od najlepszych", nikogo nie ukrywamy. Gdy nic się
nie zgadza, funkcja zwraca pustą listę i karta nie pokazuje nic — wymyślony
powód („świetnie pasujecie!") byłby fake UI. Maksymalnie trzy zdania, bo
czwarte przestaje być przesłanką, a staje się ścianą tekstu.

Powody piszemy **rzeczownikami, nie czasownikami w czasie przeszłym**.
Polszczyzna odmienia je przez rodzaj, którego nie znamy i nie zgadujemy:
„Deklaruje 12 h" działa dla każdego, „zadeklarował(a)" to formularz urzędowy.

**Umiejętności przy otwartej roli to jedyne pole, które da się porównać
maszynowo.** Tabela `startup_open_role_skills` istniała od migracji 009,
widok publiczny ją wystawiał, karta teamu była gotowa ją pokazać — i **żaden
formularz jej nie wypełniał**. Kolumna, której nic nie zapisuje, to ta sama
klasa błędu co przycisk, który nic nie robi. Bez niej Odkrywaj nie ma jak
powiedzieć „ta rola pyta o React, a Ty masz React w profilu".

**Puste zgłoszenie nie jest blokowane — pokazujemy, co się z nim stanie.**
Pierwsze kliknięcie „Wyślij" przy pustym opisie nic nie wysyła, tylko mówi
wprost, że druga strona zobaczy sam profil; drugie wysyła mimo to. Dokładnie
ten sam mechanizm co przy zbyt krótkich odpowiedziach w etapie: konsekwencja
zamiast zakazu.

**Publiczne jest to, co człowiek napisał dla obcych; prywatne jest to, co
system o nim policzył.** Widok `public_startups` wystawiał `stage_label`, czyli
najdalszy rozpoczęty etap — dane programu, których nikt świadomie nie
publikował, a które da się przeczytać jako „dopiero zaczynają, pewnie nic
z tego nie będzie". Od migracji 016 etap wychodzi na zewnątrz wyłącznie po
włączeniu `show_stage_publicly` (domyślnie wyłączone). **Każda nowa kolumna
w widoku `public_*` musi przejść ten test.**

**Dwie talie to DWA ADRESY, nie jeden z zakładką.** „Szukam projektu" mieszka
pod `/app/social/teams`, „Szukam ludzi" pod `/app/social/people` — czyli
poziom wyżej niż profile pojedynczych teamów i osób, które tam już leżały.
Nazwy mówią o INTENCJI, nie o obiekcie: pierwsze pytanie po wejściu brzmi
„po co tu jestem", a nie „co oglądam".

Pierwsza wersja trzymała obie talie pod `/app/social/discover?tab=…`. Zakładka
w parametrze opisuje stan, a to są miejsca — i widać to było po jednym
objawie: **gołego adresu nie dało się nikomu wysłać**, bo przekierowanie
zgadywało zakładkę z `looking_for` odbiorcy, więc ten sam link otwierał
u dwóch osób dwie różne rzeczy. `/app/social/discover` zostaje wyłącznie jako
rozjazd: obsługuje stare linki z `?tab=` i wejścia znaczące po prostu „idź do
Odkrywaj" (z dashboardu, z powiadomień, po kreatorze profilu) — tam
`looking_for` jest dobrą odpowiedzią, bo nikt nie liczy na konkretną.

**Karta w talii odpowiada na jedno pytanie: zaczepiam czy przewijam.**
Dlatego jest **jednym obiektem** — zdjęcie po lewej, decyzja po prawej, akcje
na dole, i **ani jednej ramki w środku**. Hierarchię robi rozmiar i odstęp.
Z karty świadomie wypadły: pełny opis, skład zespołu, tagi, opisy ról. To
wszystko jest na publicznym profilu, jedno kliknięcie dalej. **Karta = decyzja,
profil = szczegóły** — i dzięki temu karta mieści się na jednym ekranie.

**Skrzynka to lista zgłoszeń, nie stos kart.** Zakładki „Czeka na Ciebie /
Wysłane / Zakończone" z licznikiem, pod nimi jeden kontener z wierszami
(`InboxRow`). Cztery sekcje z nagłówkami i kartami po 150 px nie dawały się
przebiec wzrokiem, a skrzynka ma odpowiadać w pierwszej sekundzie na pytanie
**ile rzeczy czeka na mój ruch**. Ten sam wiersz obsługuje zaczepki i sprawy
członkostwa, i ten sam wiersz stoi na stronie teamu — dwie różne karty na tę
samą sprawę to dwa razy ta sama decyzja podejmowana od nowa.

**Wiadomości są dwupanelowe: lista po lewej, wątek po prawej.** Rozmowa nie
jest dokumentem, tylko jedną z kilku równoległych — żeby sprawdzić, kto jeszcze
napisał, nie można kazać wychodzić z tego, co się właśnie czyta. Lista siedzi
w `layout.tsx`, więc przy przejściu między wątkami się nie przeładowuje; to
warunek, żeby układ w ogóle czytał się jak komunikator. Na telefonie wracamy
do dwóch ekranów i decyduje o tym `usePathname` — layout w App Routerze nie
wie, co renderuje pod sobą.

**Czat wygląda jak czat, gdy ma cztery rzeczy naraz:** wyraźne strony (moje
pełnym pomarańczem, cudze płaską szarością — stronę rozmowy trzeba czytać
kątem oka, bez czytania treści), grupowanie kolejnych wiadomości jednej osoby
w jedną wypowiedź (jeden awatar, jedna godzina, przycięte rogi w środku
grupy), podział na dni i pole do pisania jako **jeden obiekt** — pigułka
z okrągłym przyciskiem, nie textarea plus przycisk obok.

**Czat jest na żywo** (migracja 019 wpuszcza `messages` do publikacji
`supabase_realtime`). Wątek nasłuchuje wstawień do swojej rozmowy i odświeża
dane serwera, zamiast doklejać wiersz z payloadu — jedno źródło prawdy o tym,
co jest w rozmowie, a kolejność i godziny liczy zawsze baza. Przycisk
odświeżenia **zostaje**: Realtime gubi połączenie przy uśpionej karcie
i słabej sieci, a wtedy jedyną informacją dla człowieka jest cisza.

**Imię rozmówcy nie przychodzi z `profiles`.** Polityka `profiles_select_visible`
wpuszcza do pełnego wiersza (jest w nim e-mail) wyłącznie siebie, kolegów
z teamu i kandydatów do własnego teamu — a cała warstwa Social działa POZA
teamem. Embed `profiles(...)` przy rozmowie z kimś poznanym w Odkrywaj zwracał
więc NULL i czat pokazywał „Bez imienia" mimo dwóch uzupełnionych profili.
Poszerzenie `is_profile_visible()` byłoby najgorszym lekarstwem: razem
z imieniem wypuściłoby e-mail. Zamiast tego jest wąski widok `contact_profiles`
(cztery kolumny, bez `security_invoker`, własne WHERE) widoczny wyłącznie dla
osób, z którymi łączy Cię zaczepka albo rozmowa. **Nie sprawdza
`is_discoverable`** — kto po wysłaniu zaczepki schował się z wyszukiwarki, nie
może zamienić się w trwającej już rozmowie w anonima.

**Prośby o dołączenie to jedna tabela** (`startup_join_requests`) z kolumną
`direction`: `application` (człowiek → team) i `invite` (team → człowiek).
Mechanika jest identyczna, więc dwie tabele znaczyłyby dwa razy te same
polityki i dwa razy ten sam błąd. Odpowiada zawsze **druga strona rozmowy**;
całą tę regułę trzyma funkcja `respond_join_request()` — wpis do
`startup_members` powstaje w tej samej transakcji co zmiana statusu, więc nie
ma stanu „zaakceptowane, ale nie dodane do teamu".

**Wiersz prośby pokazuje drugą stronę, nie kierunek.** Zaproszenie wysłane
przez zespół jego Founder widzi jako „Kasia — zaproszenie do zespołu X"
w sekcji „Wysłane zaproszenia" na stronie Zespół, a nie w „Czeka na Twoją
decyzję" z napisem „zaprasza Cię". Decyduje `JoinRequest.viewerIsCandidate`.
Osoba zaproszona nie jest jeszcze w zespole, więc RLS nie oddaje jej nazwy
zespołu ani zapraszającego — daje je `my_join_request_parties()` (migracja
054). O odpowiedzi na zaproszenie zapraszający dowiaduje się z
`invite_accepted` / `invite_declined`; `join_accepted` („Jesteś w {team}")
dostaje wyłącznie kandydat.

**Wysłane zaczepki są w Wiadomościach**, pod rozmowami, jako „Czekają na
odpowiedź" — dla wysyłającego to pierwsza wiadomość do kogoś. W Zaproszeniach
„Wysłane" zostały tylko sprawy członkostwa.

---

## Marketplace — zlecenia od startupów (migracja 055)

Trzecia droga obok dwóch talii: zespół nie szuka kogoś **do zespołu**, tylko
**do jednej konkretnej pracy** (strona, prototyp, umowa, badania).
Founder albo Admin dodaje zlecenie kreatorem (`/app/market/new`), każdy
zalogowany przegląda listę (`/app/market`, kategoria w adresie:
`?category=design`) i składa ofertę na stronie zlecenia.

**Pętla jak przy zaczepkach: oferta → przyjęcie → rozmowa.** Rozmowa powstaje
dopiero w `respond_market_offer()`, w jednej transakcji z przeniesieniem
wiadomości z oferty i odmową dla pozostałych. Skrzynka nie zapełnia się
ofertami, na które nikt nie odpowiedział.

**Granice prywatności:**

| Dane | Kto widzi |
|---|---|
| tytuł, opis, budżet, kategoria zlecenia | wszyscy — founder pisze je świadomie dla obcych (kreator mówi to wprost przy opisie) |
| nazwa i logo startupu przy zleceniu | tylko przez `public_startups` — ukryty startup pokazuje się jako „Startup” |
| etap startupu przy zleceniu | tylko za zgodą (`show_stage_publicly`) |
| treść i cena oferty | jej autor + Founder/Admin startupu |
| liczba ofert | wszyscy (widok liczy, nie pokazuje autorów) |
| zamknięte zlecenie | tylko zespół |

**Bez płatności i bez „bezpiecznej płatności” w UI.** Vairo nie pośredniczy
w pieniądzach i kreator mówi to jednym zdaniem przy budżecie. Pasek
„depozyt” albo „płatność chroniona” wróci dopiero razem z działającą
integracją płatności — wcześniej byłby fake UI.

**Przyjęty wykonawca NIE dostaje roli Member.** Członkostwo dałoby mu wgląd
w cały workspace, łącznie z `idea_description`. Współpraca toczy się
w rozmowie; ewentualny dostęp do jednego zadania to osobna decyzja.

## Nawigacja — w menu jest tylko to, co działa

Żadnej pozycji wyszarzonej, żadnego „wkrótce", żadnego linku do ekranu
z informacją, że czegoś jeszcze nie ma. Ktoś, kto pierwszy raz widzi tę
aplikację, nie odróżni „nieaktywne, bo nie powstało" od „nieaktywne, bo coś
zrobiłem źle" — a pół menu na szaro wygląda jak aplikacja, która się nie
wczytała. Widoczność rozstrzyga [nav-config.ts](../src/components/app/nav-config.ts);
`NavRow` nie ma już żadnej logiki dostępu.

Stan docelowy menu:

| Grupa | Pozycje |
|---|---|
| **Twój zespół** (tylko gdy jesteś w zespole) | Start · Etap startupu · Cele\*\* · Taski\*\* · Rozpiska\*\* · Terminy\*\* · Dokumenty · Pliki · Zespół · Profil publiczny\* |
| **Social** | Szukam projektu · Szukam ludzi · Wiadomości · Zaproszenia · Mój profil publiczny |
| **Stopka** | Powiadomienia · Jak to działa · Ustawienia |

\*\* Tracker Execution: pozycje pojawiają się, gdy startup domknie
Preparation decyzją „kontynuuj" (`requiresExecution`, kolumna
`startups.execution_unlocked_at`). Ponowne otwarcie Preparation ich nie chowa.

\* „Profil publiczny" widzą wyłącznie Founder i Admin — dla Członka strona
i tak przekierowuje, a pozycja prowadząca pod zamknięte drzwi jest gorsza niż
jej brak. Rozstrzyga o tym `requiresManage` w `nav-config.ts`, filtrowane
w powłoce; `NavRow` nadal nie ma żadnej logiki dostępu.

**Dwa wejścia do Odkrywaj, nie jedno.** „Szukam projektu"
(`/app/social/teams`) i „Szukam ludzi" (`/app/social/people`) to osobne
pozycje menu, bo to najważniejsze rozwidlenie w całej warstwie Social i jedyne
pytanie, na które trzeba odpowiedzieć, ZANIM cokolwiek się zobaczy. Dwa
osobne `pathname` znaczą też, że `isActivePath()` nie musi zaglądać w query
string — a menu nie może pokazać czegoś innego niż ekran, bo nie ma już
stanu, który mógłby się rozjechać.

**Jedna skrzynka, nie dwie.** Zaczepki od ludzi i sprawy członkostwa w teamie
trafiają do wspólnych „Zaproszeń" z jednym licznikiem. Dwa osobne wejścia
(„Kontakty" i „Zaproszenia") dla nowej osoby znaczyły to samo: ktoś czegoś ode
mnie chce. Rozdział został w treści kart. `/app/social/connections` przekierowuje.

**Bez teamu cała grupa workspace'u znika.** Ścieżkę do założenia startupu
trzyma wtedy switcher teamów („Brak teamu → Stwórz startup"), a `/app` zostaje
dostępny przez logo.

**Pozycja w menu dopiero wtedy, gdy ma dane.** Cele, Taski, Rozpiska
i Terminy weszły do menu razem z Execution, ale **warunkowo** — przed
domknięciem Preparation nie ma w nich czego robić, więc ich tam nie ma.
Dokumenty i Pliki są od Preparation, więc stoją zawsze. Jedynym modułem bez
pozycji w menu zostały Możliwości: mają adres i uczciwy ekran, ale dane
przyjdą dopiero po MVP Stage.

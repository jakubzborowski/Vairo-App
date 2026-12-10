# Treść jako dane, nie kod

> Treść etapów jako dane. Obowiązuje przy zmianie pytań w Ambition
> i Idea oraz przy dotykaniu importera.
> Skrót jest w [CLAUDE.md](../CLAUDE.md).


Treść etapów **nigdy** nie trafia do JSX. Źródłem są pliki JSON:

```
supabase/content/ambition-v1.json        struktura pytań
supabase/content/idea-v1.json            struktura pytań
supabase/content/idea-v1.guides.json     przewodniki (proza z dokumentów)
```

Budowanie migracji SQL z treści:

```bash
npm run content:build -- idea-v1
```

Skrypt `scripts/build-content.mjs` **waliduje** (nieznane typy pól, duplikaty
kluczy, `summary` wskazujący na nieistniejące pole), a potem generuje idempotentną
migrację, która usuwa też elementy usunięte z JSON-a.

**Dlaczego tak:** zmiana pytania to jednolinijkowy diff, nie szukanie w SQL-u;
nie wymaga deployu ani migracji pisanej ręcznie; treść jest wersjonowana.

## Plik treści nie może wyprzedzać schematu

Plik treści dostaje **niski numer** (Ambition 006, Idea 007), ale generator
rośnie razem ze schematem. Po scaleniu Preparation i Execution ponowne
`content:build -- idea-v1` dopisywało do każdego podpunktu Idei `skip_when`
(powstaje w 021) i `depends_on` (026) — a na świeżej bazie 007 biegnie
dwadzieścia migracji wcześniej i kończy się „column does not exist". Błąd nie
wychodził przy generowaniu, tylko przy pierwszym stawianiu bazy od zera.

Dlatego `COLUMN_SINCE` w `build-content.mjs` mówi, od której migracji istnieje
każda kolumna, a generator wypisuje ją wyłącznie do plików z wyższym numerem.
Użycie takiej kolumny w szablonie o niższym numerze (np. `skip_when` w Idei)
**zatrzymuje generowanie** z komunikatem — wartość nie znika po cichu.

**Nowa kolumna w generatorze = nowy wpis w `COLUMN_SINCE`**, z numerem
migracji, która ją tworzy. Sprawdzian, że nic się nie rozjechało: ponowne
wygenerowanie wszystkich czterech plików treści ma dać zerowy diff.

### Idea ma dwa pliki: 007 i 034

Po uwagach do redesignu treść Idei potrzebowała `skip_when` („nie znalazłem
konkurencji” zalicza resztę punktu), a pod numerem 007 tej kolumny jeszcze nie
ma. Dlatego `MIGRATION_NUMBER.idea` = `034`: kolejne wygenerowanie Idei
nadpisuje 034, a 007 zostaje jako historyczny — tak samo jak 022 i 023 przy
Preparation. Na świeżej bazie biegną oba; 034 usuwa to, czego już nie ma.

**Aktualne numery (od grudnia 2026): Ambition `039`, Idea `065`,
Preparation `073`, Execution `042`, MVP `028`, tłumaczenia `074`.**
Ambition i Execution — powód: treść przepisana na
formy bezosobowe (bez „pomyślałeś”, „pracujesz sam”). Nowe wygenerowanie
nadpisuje plik pod aktualnym numerem; zmiana numeru = tylko wtedy, gdy plik
pod obecnym numerem był już u kogoś odpalony, a treść się zmienia.
Idea (058) i Preparation (059) dostały nieobowiązkowe pola `action`
prowadzące do person (056–057); 040 i 041 zostają historyczne.
Preparation (061) dostał jeszcze pole `action` do marketplace przy „Kto
pomoże przy mniejszych zadaniach”; 059 zostaje historyczny.
Preparation (073) i tłumaczenia (074): to samo pole prowadzi do kreatora
zlecenia z marketplace'u 070 i mówi o płatności chronionej; 061 i 066
zostają historyczne. Pole `action` z adresem `/app/market…` aplikacja ukrywa,
gdy marketplace jest wyłączony (`loadStageTree()` w `src/lib/stage.ts`).

Warunek z polem `checkmark` zapisujemy jako `"equals": true`, nie `one_of`:
aplikacja porównuje `one_of` wyłącznie z tekstem, więc zaznaczenie (`true`)
zaliczyłoby podpunkt w bazie, a na ekranie nie.

### Przenoszenie pytań między etapami

Odpowiedź w bazie należy do etapu startupu (`stage_answers.startup_stage_id`),
nie tylko do klucza. Żeby przeniesione pole nie zgubiło odpowiedzi:

1. w nowym miejscu nadaj polu stary klucz przez `"shared": "<stary klucz>"`
   (tak przeszło „Porozmawiaj z osobami” z Idei do Preparation — `idea.rozmowy.…`);
2. migracja 037 robi resztę: przy każdym nowym etapie startupu kopiuje
   odpowiedzi spod kluczy jego pól z innych etapów tego startupu, a przy
   wdrożeniu wyrównuje etapy, które już istnieją. Istniejąca odpowiedź
   w etapie docelowym zawsze wygrywa.

`config.rows_from` i `show_answers` używają tych samych kluczy, więc przeniesione
pola dalej się do siebie odwołują.

### Pola, które sięgają do innych odpowiedzi

Trzy klucze `config` (żaden nie zmienia kształtu zapisanej odpowiedzi):

- `rows_from: "<answer_key>"` przy liście — rubryki z nagłówkami z innej
  listy (imiona rozmówców → „Zapytaj o ich doświadczenia”). Do odpowiedzi
  trafia „Imię: treść” dopiero, gdy ktoś coś wpisze; puste rubryki nie
  udają wypełnionego pola.
- `show_answers: ["<answer_key>", …]` — podgląd tych odpowiedzi nad pytaniem,
  żeby nie otwierać innego punktu („Przygotuj krótką propozycję” ← punkt 2).
- `calc: { op: "product" | "quotient", inputs: [...] }` przy polu `number` —
  kalkulator zamiast wzoru w podpowiedzi. Zapisuje się sam wynik (liczba),
  więc wcześniejsze odpowiedzi i podsumowanie działają bez zmian.

`answer_key` w tych kluczach to `shared_key` pola: `<etap>.<punkt>.<podpunkt>.<pole>`.

### Stabilny `answer_key`

Odpowiedzi kluczujemy po `stage_fields.answer_key`, nie po `field_id`:

```sql
answer_key text generated always as (coalesce(shared_key, id::text)) stored
```

Importer nadaje każdemu polu `shared_key` = `<stage>.<punkt>.<podpunkt>.<pole>`,
więc ponowny import **nie osierocia zapisanych odpowiedzi**. Pola współdzielone
między kategoriami (oznaczone gwiazdką w dokumentach źródłowych) dostają wspólny
`shared_key` → jedno pytanie, jedna odpowiedź, niezależnie od kategorii.

## Przyciski „Zacznij od” (`config.starters`)

Nowa forma etapów: mniej pustej kartki, ta sama treść. Pole `short_text` /
`long_text` może mieć `"starters": ["Kogo dotyczy:", "Co nie działa:", …]`.
Nad polem pojawiają się przyciski; klik dopisuje linijkę z tym początkiem,
użyty przycisk robi się zielony. Odpowiedź dalej jest wolnym tekstem zespołu.

Zasada doboru: przyciski **rozkładają pytanie na części, o które ono samo
prosi** (pytanie „co nie działa, kogo dotyczy i dlaczego” → trzy przyciski)
albo nazywają to, co wymienia podpowiedź („Strata czasu, koszty, błędy…”).
Nie dopisujemy nowych pytań przez przyciski — to zmieniałoby treść.
Tłumaczenia: klucze `….config.starters.<i>` w `supabase/content/i18n/<język>/`.
Pilot: Idea → „Zdefiniuj problem” (065).

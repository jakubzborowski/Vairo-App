# Pieniądze w Marketplace idą przez Stripe Connect, nie przez rachunek Vairo

Zamawiający płaci przez Stripe Connect (Express, *separate charges & transfers*):
pieniądze leżą na saldzie platformy w Stripe, a transfer do wykonawcy idzie
dopiero po akceptacji pracy albo rozstrzygnięciu sporu, pomniejszony o prowizję.
Vairo nie przyjmuje cudzych pieniędzy na własny rachunek bankowy, weryfikację
tożsamości wykonawcy (KYC) robi Stripe, a wykonawca sam wystawia dokumenty
i rozlicza podatek. Vairo fakturuje wyłącznie swoją prowizję.

## Considered Options

- **Model Useme**: Vairo jest stroną umowy o dzieło z wykonawcą, fakturuje
  zamawiającego, odprowadza PIT i ZUS. Pozwala zarabiać legalnie studentom bez
  firmy, ale wymaga osobnej działalności księgowej. Odrzucone na start. To
  decyzja biznesowa, do której można wrócić.
- **Przelew na rachunek Vairo i ręczna wypłata**: odrzucone, bo przechowywanie
  cudzych środków to usługa płatnicza wymagająca zezwolenia.

## Consequences

- Stripe trzyma środki na saldzie platformy przez ograniczony czas (zwykle do
  ~90 dni), więc zamówienie nie może wisieć bez końca. Stąd terminy
  automatycznej akceptacji i rozstrzygania sporów.
- Do momentu konsultacji prawnej działa wyłącznie tryb testowy Stripe. Słowo
  „depozyt” w interfejsie też czeka na tę konsultację.
- ~~Prowizję i opłatę Stripe potrącamy z wypłaty wykonawcy.~~ **Zastąpione
  przez [ADR 0002](0002-prowizja-placi-zamawiajacy.md)**: prowizję płaci
  zamawiający, wykonawca dostaje całą kwotę z oferty. Stawka prowizji jest
  w bazie, a nie w kodzie (od 075: 5%), podobnie jak limity kwot (50–20 000 zł).
- Płatność potwierdza wyłącznie przychodzący webhook Stripe z weryfikacją
  podpisu. Powrót przeglądarki ze strony płatności niczego nie dowodzi. Zakaz
  „webhooków” z listy rzeczy, których nie robimy w MVP, dotyczy wychodzących
  webhooków jako funkcji produktu.
- Transfer wymaga wywołania API Stripe, więc `pg_cron` w bazie tylko oznacza
  zamówienia do wypłaty, a wykonuje je endpoint wołany zaraz po akceptacji
  i cyklicznie przez Vercel Cron.
- Bez kluczy Stripe marketplace nie istnieje w menu ani pod adresem.
  Ogłoszenia bez płatności byłyby tunelem do zablokowanego przycisku.

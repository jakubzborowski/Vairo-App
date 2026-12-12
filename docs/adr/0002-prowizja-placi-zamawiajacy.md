# Prowizję Vairo płaci zamawiający, wykonawca dostaje całą kwotę z oferty

Zastępuje punkt z ADR 0001 „prowizję i opłatę Stripe potrącamy z wypłaty
wykonawcy, nigdy nie doliczamy jej zamawiającemu”. Decyzja z 2026-12-12.

Każda kwota w ogłoszeniu i ofercie to kwota dla wykonawcy. Przy płatności
zamawiający płaci tę kwotę plus prowizję Vairo (stawka w
`market_settings.commission_bps`, start 5%). Wykonawca dostaje całość:
z oferty na 1500 zł dostaje 1500 zł, a zamawiający płaci 1575 zł. Przy
zwrocie zamawiający odzyskuje wszystko, co zapłacił. Opłatę operatora
płatności (Stripe) pokrywa Vairo ze swojej prowizji.

## Considered Options

- **Potrącenie z wypłaty (ADR 0001)**: wykonawca, który wpisał 1500 zł,
  widział „dostaniesz 1485 zł”. Kwota z oferty przestawała być jego ceną,
  a różnica wychodziła na jaw dopiero przy ofercie. Odrzucone.
- **Doliczenie zamawiającemu**: obie strony mówią o tej samej kwocie (tej
  z oferty), a prowizja jest widoczna osobną linijką przed płatnością.

## Consequences

- `market_orders.buyer_fee` (075) zapisuje prowizję w chwili powstania
  zamówienia, liczoną w bazie triggerem. Zmiana stawki nie rusza zamówień,
  które już istnieją. Zamówienia sprzed 075 (`buyer_fee` = null) rozliczają
  się po staremu.
- Ekran przed płatnością pokazuje rozbicie: dla wykonawcy, prowizja Vairo,
  do zapłaty. Wykonawca widzi przy ofercie „dostaniesz całe X”.
- Sprawa VAT od prowizji (czy kwota do zapłaty ma zawierać VAT od
  prowizji Vairo) czeka na księgowego. Do tego czasu działa tylko tryb
  `mock`, bez prawdziwych pieniędzy.

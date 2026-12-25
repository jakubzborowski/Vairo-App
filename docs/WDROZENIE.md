# Uruchomienie na serwerze, krok po kroku

Zestaw z katalogu `deploy/` sprawdzono 25.12.2026 w Dockerze: HTTPS, zakładanie klasy, kopia i odtworzenie.
Certyfikat dla prawdziwej domeny da się sprawdzić dopiero na serwerze.

## Co kupić
- **Serwer VPS w Unii Europejskiej**: Ubuntu 24.04, 2 rdzenie, 4 GB pamięci, 40 GB dysku. Włącz też kopie całego serwera u dostawcy.
- **Adres**, na przykład `szkoly.twojadomena.pl`. W ustawieniach domeny dodaj rekord `A` z numerem IP serwera.

Próba obciążenia na 2 rdzeniach: 30 klas naraz (210 zespołów, 60 tablic), zero błędów, ekran zespołu w połowie przypadków poniżej 0,2 s. Przy większej liczbie klas trzeba to zmierzyć jeszcze raz.

## Pierwsza instalacja (raz)
1. W PowerShellu połącz się z serwerem: `ssh root@NUMER_IP`
2. Zrób klucz do pobrania programu: `ssh-keygen -t ed25519 -N "" -f ~/.ssh/id_ed25519` i pokaż go: `cat ~/.ssh/id_ed25519.pub`
3. Skopiuj tę linijkę do GitHuba: repozytorium Vairo-App → Settings → Deploy keys → Add deploy key. Nie zaznaczaj „Allow write access”.
4. Pobierz program:
   `apt-get update && apt-get install -y git && git clone -b szkoly --single-branch git@github.com:jakubzborowski/Vairo-App.git /opt/vairo-szkoly`
5. Uruchom: `cd /opt/vairo-szkoly/deploy && ./instaluj.sh` i odpowiedz na pytania. Na końcu zobaczysz adres i kod dla nauczycieli.

## Potem
| Co | Polecenie (w `/opt/vairo-szkoly/deploy`) |
|---|---|
| nowa wersja (poza lekcjami) | `./aktualizuj.sh` |
| kopia teraz | `docker compose exec kopia node kopia.mjs` |
| powrót do kopii | `./odtworz.sh kopie/NAZWA_PLIKU.db` |
| zmiana kodu lub danych firmy | popraw plik `.env`, potem `docker compose up -d` |
| czy działa | otwórz `https://ADRES/api/stan` (ma być `"ok":true`) |
| co się stało | `docker compose logs --tail 100 gra` |

## Zanim wpuścisz szkołę
- [ ] `.env` ma dane firmy, a strony `/dane` i `/dostepnosc` je pokazują,
- [ ] logowanie do serwera kluczem, hasło wyłączone, włączone automatyczne poprawki systemu,
- [ ] kopie są także poza serwerem i raz ktoś je odtworzył,
- [ ] darmowy monitoring pyta co 5 minut o `/api/stan` i pisze e-mail, gdy coś nie działa,
- [ ] prawnik sprawdził [pakiet](prawne/PAKIET.md), a szkoła podpisała umowę,
- [ ] pełna lekcja przeszła na komputerach i w sieci tej szkoły.

## Ograniczenia
Jedna aplikacja i jeden plik bazy na jednym serwerze. Aktualizacja to kilkanaście sekund przerwy. Nie uruchamiać dwóch kopii aplikacji na tej samej bazie.

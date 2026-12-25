#!/usr/bin/env bash
# Pierwsza instalacja na czystym serwerze Ubuntu albo Debian. Można uruchomić ponownie.
set -euo pipefail
cd "$(dirname "$0")"
if ! command -v docker >/dev/null; then
  echo "Instaluję Dockera…"
  apt-get update -q && apt-get install -yq docker.io docker-compose-v2 || { echo "Nie udało się zainstalować Dockera. Instrukcja: https://docs.docker.com/engine/install/"; exit 1; }
fi
docker compose version >/dev/null || { echo "Brakuje „docker compose”."; exit 1; }
if [ ! -f .env ]; then
  pytaj() { local v; read -rp "$1 " v; printf '%s' "${v//[\"\$\`\\]/}"; }
  D=$(pytaj "Adres strony (np. szkoly.twojadomena.pl):"); D=${D#https://}; D=${D%/}
  [ -n "$D" ] || { echo "Bez adresu nie da się włączyć HTTPS."; exit 1; }
  KOD=$(pytaj "Kod dla nauczycieli (Enter: wylosuję):"); [ -n "$KOD" ] || KOD=$(tr -dc 'A-HJ-NP-Z2-9' </dev/urandom | head -c 8 || true)
  F=$(pytaj "Nazwa firmy:"); A=$(pytaj "Adres firmy:"); M=$(pytaj "E-mail do kontaktu:"); S=$(pytaj "U kogo i w jakim kraju stoi serwer (np. OVH, Polska):")
  umask 077
  printf 'DOMENA="%s"\nVAIRO_KOD="%s"\nVAIRO_DNI=180\nVAIRO_FIRMA="%s"\nVAIRO_ADRES="%s"\nVAIRO_MAIL="%s"\nVAIRO_SERWER="%s"\n' "$D" "$KOD" "$F" "$A" "$M" "$S" > .env
  echo "Kod dla nauczycieli: $KOD"
fi
# Kontener działa jako użytkownik 1000, więc katalog kopii musi należeć do niego.
mkdir -p kopie && chown 1000:1000 kopie && chmod 700 kopie
docker compose up -d --build --wait
echo "Gotowe. Otwórz https://$(grep ^DOMENA= .env | cut -d= -f2 | tr -d '"')"

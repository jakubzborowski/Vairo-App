#!/usr/bin/env bash
# Wraca do wybranej kopii: ./odtworz.sh kopie/vairo-szkoly-2027-01-15-0330.db
# Wszystko, co powstało po tej kopii, przepada. Obecna baza zostaje obok jako .przed-odtworzeniem
set -euo pipefail
cd "$(dirname "$0")"
P=${1:?Podaj plik z katalogu kopie}
N=$(basename "$P"); [ -f "kopie/$N" ] || { echo "Nie ma pliku kopie/$N"; exit 1; }
docker compose run --rm -T kopia node kopia.mjs sprawdz "/kopie/$N"
if [ "${2:-}" != "--tak" ]; then read -rp "Wrócić do $N? Wpisz TAK: " O; [ "$O" = TAK ] || exit 1; fi
docker compose stop gra kopia
docker compose run --rm -T --no-deps kopia sh -c "cd /dane && cp vairo-szkoly.db vairo-szkoly.db.przed-odtworzeniem 2>/dev/null || true; rm -f vairo-szkoly.db-wal vairo-szkoly.db-shm && cp '/kopie/$N' vairo-szkoly.db"
docker compose up -d --wait
echo "Odtworzone z $N"

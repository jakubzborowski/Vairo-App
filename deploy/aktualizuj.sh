#!/usr/bin/env bash
# Nowa wersja: najpierw kopia, potem pobranie i podmiana. Rób to poza lekcjami.
set -euo pipefail
cd "$(dirname "$0")"
docker compose exec -T kopia node kopia.mjs
git pull --ff-only
docker compose up -d --build --wait
docker image prune -f >/dev/null
echo "Zaktualizowane."

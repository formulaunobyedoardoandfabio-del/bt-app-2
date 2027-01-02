#!/usr/bin/env bash
# 30/12: dopo ogni pubblicazione Vercel svuota la cache, e la prima apertura dell'app deve far ricalcolare al server
# le classifiche giro per giro (Jolpica concede poche richieste di fila: ~15-55 s per gara). Questo script le fa
# calcolare tutte una per una, così chi apre l'app le trova pronte. Uso: bash tools/warm-race-stats.sh [anno] [da] [a]
season=${1:-2026}; from=${2:-1}; to=${3:-23}
for r in $(seq "$from" "$to"); do
  out=$(curl -s -m 150 -o /tmp/warm-$r.json -w "%{http_code} %{time_total}s" "https://bt-app-2.vercel.app/api/race-stats?season=$season&round=$r")
  echo "gara $r: $out $(grep -o '"complete":[a-z]*' /tmp/warm-$r.json)"
  case "$out" in 200*) sleep 4 ;; *) sleep 10 ;; esac
done

#!/bin/sh
# Prüft die Cloudflare-Fassung lokal: startet „wrangler dev“ gegen eine LEERE Test-Datenbank und lässt test/smoke.js dagegen laufen.
# Aufruf aus backend/:  TEST_DATABASE_URL=postgres://user:pass@127.0.0.1:5432/adealte_test sh test/worker.sh
set -e
: "${TEST_DATABASE_URL:?TEST_DATABASE_URL fehlt (leere Test-Datenbank)}"
PORT="${PORT:-8799}"
WR="${WRANGLER:-npx wrangler}"
$WR dev --port "$PORT" --ip 127.0.0.1 \
  --var NODE_ENV:test --var MAIL_TRANSPORT:dbtest --var DATABASE_SSL:disable \
  --var "DATABASE_URL:$TEST_DATABASE_URL" --var "BANK_IBAN:DE00 1234 TEST" --var ADMIN_NOTIFY_EMAIL:inhaber@test.de > .wrangler-test.log 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null' EXIT
i=0; until curl -s -o /dev/null "http://127.0.0.1:$PORT/robots.txt"; do i=$((i+1)); [ $i -gt 60 ] && { cat .wrangler-test.log; exit 1; }; sleep 1; done
BASE_URL="http://127.0.0.1:$PORT" DATABASE_URL="$TEST_DATABASE_URL" DATABASE_SSL=disable NODE_ENV=test node test/smoke.js

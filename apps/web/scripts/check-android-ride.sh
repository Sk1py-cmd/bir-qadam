#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PGHOST=localhost PGPORT=5432 PGUSER=postgres PGPASSWORD=local_ci_test
createdb android_ride_test
export DATABASE_URL=postgres://postgres:local_ci_test@localhost:5432/android_ride_test
export BQ_ANDROID_PASSENGER=1
for migration in ../../services/api/sql/[0-9][0-9][0-9]_*.sql; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$migration"
done
adb reverse tcp:3100 tcp:3100
# Run a separate Next instance to keep its fixture database independent.
npx --no-install next dev --port 3100 > "$RUNNER_TEMP/android-ride-server.log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for attempt in {1..45}; do
  if curl -fsS http://localhost:3100/apply -o /dev/null; then break; fi
  sleep 2
done
node scripts/test-role-screens.mjs

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PGHOST=localhost PGPORT=5432 PGUSER=postgres PGPASSWORD=local_ci_test
createdb android_ride_test
export DATABASE_URL=postgres://postgres:local_ci_test@localhost:5432/android_ride_test
export BQ_ANDROID_PASSENGER=1
npm --prefix ../.. run db:migrate
adb reverse tcp:3100 tcp:3100
# Run a separate Next instance to keep its fixture database independent.
npx --no-install next dev --port 3100 > "$RUNNER_TEMP/android-ride-server.log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for attempt in {1..45}; do
  if curl -fsS http://localhost:3100/apply -o /dev/null; then break; fi
  sleep 2
done
adb shell am force-stop com.android.chrome
adb shell am set-debug-app --persistent com.android.chrome
echo '_ --no-first-run --disable-fre --disable-default-browser-promo --disable-gpu --enable-remote-debugging --remote-debugging-socket-name=chrome_devtools_remote' > "$RUNNER_TEMP/chrome-command-line"
adb push "$RUNNER_TEMP/chrome-command-line" /data/local/tmp/chrome-command-line
adb shell chmod 666 /data/local/tmp/chrome-command-line
adb shell am start -W -a android.intent.action.VIEW -d http://localhost:3100 -p com.android.chrome
adb forward tcp:9222 localabstract:chrome_devtools_remote
adb forward --list
adb shell cat /data/local/tmp/chrome-command-line
adb shell ps -A | grep -i chrome || true
adb shell cat /proc/net/unix | grep -iE 'chrome|devtools' || true
for attempt in {1..30}; do
  if curl -fsS --max-time 2 http://localhost:9222/json/version; then break; fi
  sleep 1
done
curl -fsS --max-time 3 http://localhost:9222/json/version
timeout 300 node scripts/test-role-screens.mjs

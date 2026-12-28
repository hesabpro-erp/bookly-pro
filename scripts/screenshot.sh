#!/usr/bin/env bash
# Capture the docs screenshots with headless Chrome.
# Usage: ./scripts/screenshot.sh [base-url]
set -euo pipefail

BASE="${1:-http://localhost:3000}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/docs/screenshots"
PROFILE="$(mktemp -d)"
CHROME="${CHROME:-google-chrome}"
mkdir -p "$OUT"

shot() { # name width height url
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --force-device-scale-factor=1 --virtual-time-budget=8000 \
    --user-data-dir="$PROFILE" --window-size="$2,$3" \
    --screenshot="$OUT/$1.png" "$4" 2>/dev/null
  echo "saved $OUT/$1.png"
}

shot 01-landing 1440 1120 "$BASE/"
shot 02-login 1440 950 "$BASE/login"
shot 03-dashboard 1440 1000 "$BASE/login/demo/admin"
shot 04-catalog 1440 1180 "$BASE/app/catalog"
shot 05-profile 1440 1120 "$BASE/app/profile"
shot 06-calendar 1440 1120 "$BASE/app/calendar"
shot 07-booking 1440 1000 "$BASE/app/booking"
shot 08-payments 1440 1120 "$BASE/app/payments"
shot 09-reschedule 1440 1000 "$BASE/app/reschedule"
shot 10-waitlist 1440 1000 "$BASE/app/waitlist"
shot 11-reminders 1440 1000 "$BASE/app/reminders"
shot 12-reviews 1440 1000 "$BASE/app/reviews"
shot 13-reports 1440 1120 "$BASE/app/reports"
shot 14-admin 1440 1000 "$BASE/app/admin"
shot 15-mobile-provider 900 900 "$BASE/login/demo/staff"
shot 16-mobile-customer 900 900 "$BASE/login/demo/customer"

rm -rf "$PROFILE"

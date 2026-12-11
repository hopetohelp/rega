#!/usr/bin/env bash
# בנייה לפרסום ב-Cloudflare (Workers Builds). נכשל בכוונה בשבת, כדי שלא יתפרסם כלום.
set -euo pipefail
d=$(TZ=Asia/Jerusalem date +%u); h=$(TZ=Asia/Jerusalem date +%H)
if { [ "$d" = 5 ] && [ "$h" -ge 16 ]; } || { [ "$d" = 6 ] && [ "$h" -lt 20 ]; }; then
  echo "שבת: לא מפרסמים משישי 16:00 עד מוצאי שבת 20:00 (שעון ישראל). אפשר להריץ שוב אחרי 20:00." >&2
  exit 1
fi
npm ci
npm run check
npx --yes wrangler@4 pages functions build functions --outdir build --build-output-directory dist --minify

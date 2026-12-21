#!/usr/bin/env bash
# Build Ziad Taha's CV PDF from the HTML source next to this script.
# Source of truth: Ziad-Taha-CV-2026-12.source.html - edit that, then run this.
# Requires Google Chrome (headless) and poppler-utils for the checks.
set -euo pipefail
cd "$(dirname "$0")"
SRC="Ziad-Taha-CV-2026-12.source.html"
OUT="${1:-Ziad-Taha-CV-2026-12.pdf}"

google-chrome \
  --headless=new \
  --disable-gpu \
  --no-sandbox \
  --no-pdf-header-footer \
  --run-all-compositor-stages-before-draw \
  --virtual-time-budget=5000 \
  --print-to-pdf="$OUT" \
  "file://$(pwd)/$SRC" 2>/dev/null

echo "built $OUT"
ls -l "$OUT"
sha256sum "$OUT"
pdfinfo "$OUT" | grep -E "Pages|Page size"
pdftotext "$OUT" - | head -5

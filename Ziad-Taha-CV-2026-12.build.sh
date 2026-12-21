#!/usr/bin/env bash
# Build Ziad Taha's CV PDF from the HTML source next to this script.
# Source of truth: Ziad-Taha-CV-2026-12.source.html - edit that, then run this.
# Requires Google Chrome (headless) and poppler-utils for the checks.
set -euo pipefail
cd "$(dirname "$0")"
SRC="Ziad-Taha-CV-2026-12.source.html"
OUT="${1:-Ziad-Taha-CV-2026-12.pdf}"

# THE SOURCE IS NOT PUBLIC AND MUST NOT BE TAMPERED WITH (Main, 21 Dec 2026 04:26):
# it was reverted twice by a web-UI commit - once to the wrong phone, once to the wrong
# LinkedIn handle - and each time the build would have produced a plausible wrong document.
# Refuse to build unless the contact line is the one of record.
PHONE="+201028785511"
LINKEDIN="linkedin.com/in/ziad-taha-dev"
if ! grep -q "$PHONE" "$SRC"; then
  echo "REFUSE: $SRC does not carry $PHONE. The source has been tampered with; do not build." >&2
  exit 3
fi
if ! grep -q "$LINKEDIN" "$SRC"; then
  echo "REFUSE: $SRC does not carry $LINKEDIN. The source has been tampered with; do not build." >&2
  exit 3
fi
if grep -q "+201030645364" "$SRC"; then
  echo "REFUSE: $SRC still carries +201030645364 somewhere. Do not build." >&2
  exit 3
fi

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

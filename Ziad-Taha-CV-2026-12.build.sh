#!/usr/bin/env bash
# Build Ziad Taha's CV PDF from the HTML source next to this script.
# Source of truth: Ziad-Taha-CV-2026-12.source.html - edit that, then run this.
# Requires Google Chrome (headless) and poppler-utils for the checks.
set -euo pipefail
cd "$(dirname "$0")"
SRC="Ziad-Taha-CV-2026-12.source.html"
OUT="${1:-Ziad-Taha-CV-2026-12.pdf}"

# Main's ruling, corrected 21 Dec 2026 09:30 EET, on the owner's own words at 06:18:35
# ("Mf my number is 01028785511") and 06:18:52 ("5511"):
#   +201028785511 IS his number and it is the number of record on this CV.
#   +201030645364 is NOT to appear on the CV.
#   linkedin.com/in/ziad-taha-dev is the canonical profile. The numeric address
#   linkedin.com/in/ziad-taha-271216285 forwards to it, and he had it removed on 22 Dec
#   00:20 EET. Ruled again 22 Dec 2026 05:15 EET from his own signed-in profile.
# This block read the opposite until 09:30 today, which meant it would have refused the record
# build and passed a file carrying the wrong number. The guard below now enforces the corrected rule.
# The source is public and gets edited from the web UI, so refuse to build unless the contact line
# is the ruled one.
PHONE="+201028785511"
FORBIDDEN="+201030645364"
LINKEDIN="linkedin.com/in/ziad-taha-dev"
if ! grep -q "$PHONE" "$SRC"; then
  echo "REFUSE: $SRC does not carry $PHONE, the number of record. Do not build." >&2
  exit 3
fi
if ! grep -q "$LINKEDIN" "$SRC"; then
  echo "REFUSE: $SRC does not carry $LINKEDIN. The source has been tampered with; do not build." >&2
  exit 3
fi
if grep -q "$FORBIDDEN" "$SRC"; then
  echo "REFUSE: $SRC carries $FORBIDDEN, which is not his number. Do not build." >&2
  exit 3
fi
if grep -q "ziad-taha-271216285" "$SRC"; then
  echo "REFUSE: $SRC carries the retired numeric LinkedIn address. Use linkedin.com/in/ziad-taha-dev. Do not build." >&2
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

#!/usr/bin/env bash
# Build Ziad Taha's CV PDF from the HTML source next to this script.
# Source of truth: Ziad-Taha-CV-2026-12.source.html - edit that, then run this.
# Requires Google Chrome (headless) and poppler-utils for the checks.
set -euo pipefail
cd "$(dirname "$0")"
SRC="Ziad-Taha-CV-2026-12.source.html"
OUT="${1:-Ziad-Taha-CV-2026-12.pdf}"

# Main's ruling, 21 Dec 2026 04:25 EET (sent to this lane and to the Proof lane):
#   +201030645364 is his number and it stays; +201028785511 is not his (it belonged to the
#   old Instinct account). linkedin.com/in/ziad-taha-271216285 is the live profile;
#   linkedin.com/in/ziad-taha-dev is dead.
# The source is public and gets edited from the web UI, so refuse to build unless the
# contact line is the ruled one.
PHONE="+201030645364"
LINKEDIN="linkedin.com/in/ziad-taha-271216285"
if ! grep -q "$PHONE" "$SRC"; then
  echo "REFUSE: $SRC does not carry $PHONE. The source has been tampered with; do not build." >&2
  exit 3
fi
if ! grep -q "$LINKEDIN" "$SRC"; then
  echo "REFUSE: $SRC does not carry $LINKEDIN. The source has been tampered with; do not build." >&2
  exit 3
fi
if grep -q "+201028785511" "$SRC"; then
  echo "REFUSE: $SRC carries +201028785511, the old account's number. Do not build." >&2
  exit 3
fi
if grep -q "ziad-taha-dev" "$SRC"; then
  echo "REFUSE: $SRC carries the dead LinkedIn handle ziad-taha-dev. Do not build." >&2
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

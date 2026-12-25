#!/usr/bin/env bash
# VERIFIER, NOT A BUILDER. This file used to print the CV from an HTML source. It no longer
# does, and the build step must not be put back.
#
# Why: the record is the artifact. The served CV is 80,766 bytes, sha256 be14c73c, with seven
# link annotations and linkedin.com/in/ziad-taha-dev. (Retargeted 25 Dec 2026: the previous
# record, 64,152 bytes sha 060a6d0f, carried +201028785511 in its header and in a tel: link,
# the suspended old account's number. That number was disowned on 4 Dec and a register row had
# made it authority. The record is now the corrected file, and this verifier pins the corrected
# one so that a stale copy cannot pass as the record again. RULES 2556 and 2559.) That slug is
# verified: on 24 Dec 2026 the
# account's own public-profile settings page held "ziad-taha-dev" in the custom-URL field, and the
# logged-out profile renders under it. The 12 Dec note that called it broken read a redirect as a
# dead link and was wrong. The HTML source that produced that
# document is NOT in this repository - Ziad-Taha-CV-2026-12.source.html has never been
# committed, and the raw URL for it returns 404.
#
# The only file anywhere named as a source is in Drive ("CV source HTML - phone and old
# LinkedIn handle removed 21 Dec..."), and it builds something materially different. Built
# with headless Chrome on 22 Dec 2026 it produced 43,439 bytes, Producer Skia/PDF m159, ZERO
# link annotations, 575 words, the retired numeric LinkedIn address and no phone number,
# against the record's 54,622 bytes, Producer pypdf, seven annotations, 569 words,
# linkedin.com/in/ziad-taha-dev and +201028785511. Its SUMMARY sentence is an older draft.
#
# That is why the build step is gone. A builder here is a trap: someone runs it in six
# months, gets a plausible PDF, pushes it, and every application after that carries a wrong
# CV. A verifier can only say whether the served bytes are the record or are not.
#
# FALLBACK COPY: an independent copy of the record sits in Drive as
#   'CV - THE RECORD v3, sha be14c73c, 80766 bytes, phone +201030645364 and tel: to it (25 Dec 2026).pdf',
#   Drive id 1jCzEPAySXXp93ZWNDAQ1bTiSgnCUqttd, 80,766 bytes, sha256 be14c73c. The earlier fallback
#   copy (060a6d0f) is superseded: it carries the disowned number and must not be restored from.
# If a served path ever goes missing, restore from that copy or from the one this lane keeps,
# and never regenerate it from HTML.
#
# Usage: ./Ziad-Taha-CV-2026-12.build.sh [path ...]
#   With no arguments it checks the served copies in this repository.
set -euo pipefail
cd "$(dirname "$0")"

EXPECT=be14c73c55e51580df1eb5c93d0e3c07746d5aedb7bcf2b46231d5bcbec2fe0d
EXP_BYTES=80766
EXP_ANNOTS=7
EXP_LINKEDIN="linkedin.com/in/ziad-taha-dev"

if [ "$#" -gt 0 ]; then
  FILES=("$@")
else
  FILES=(Ziad-Taha-CV.pdf Ziad-Taha-CV-2026-12.pdf cv/Ziad-Taha-CV.pdf cv/Ziad-Taha-CV-2026-12.pdf \
         assets/cv/Ziad-Taha-CV.pdf assets/cv/Ziad-Taha-CV-2026-12.pdf \
         ziad-taha-portfolio/Ziad-Taha-CV.pdf ziad-taha-portfolio/Ziad-Taha-CV-2026-12.pdf)
fi

FAIL=0
for f in "${FILES[@]}"; do
  if [ ! -f "$f" ]; then
    echo "MISSING  $f  (expected $EXP_BYTES bytes, sha ${EXPECT:0:16})"
    FAIL=1
    continue
  fi
  CUR=$(sha256sum "$f" | cut -d' ' -f1)
  BYTES=$(stat -c%s "$f")
  if [ "$CUR" != "$EXPECT" ] || [ "$BYTES" != "$EXP_BYTES" ]; then
    echo "NOT THE RECORD  $f  (found $BYTES bytes sha ${CUR:0:16}, expected $EXP_BYTES bytes sha ${EXPECT:0:16})"
    FAIL=1
    continue
  fi
  echo "ok  $f  ($BYTES bytes, ${CUR:0:16})"
done

# Annotations: a file with the right bytes but no links is still a failure, and a file with
# the numeric LinkedIn address is a regression. Needs pypdf.
if python3 -c "import pypdf" 2>/dev/null; then
  python3 - "${FILES[@]}" <<'PY'
import sys
from pypdf import PdfReader
bad = 0
for f in sys.argv[1:]:
    try:
        r = PdfReader(f)
    except Exception:
        continue
    uris = [str((a.get_object().get("/A") or {}).get("/URI"))
            for p in r.pages for a in (p.get("/Annots") or [])]
    li = [u for u in uris if "linkedin" in u]
    if len(uris) != 7 or not li or "ziad-taha-dev" not in li[0]:
        print(f"LINKS  {f}: {len(uris)} annotations, linkedin {li[:1]} - expected 7 and the dev profile")
        bad = 1
sys.exit(1 if bad else 0)
PY
  [ $? -ne 0 ] && FAIL=1
else
  echo "note: pypdf not installed, annotation check skipped"
fi

if [ "$FAIL" = "1" ]; then
  echo
  echo "A served path is not the record. Restore it from the Drive copy"
  echo "  CV - THE RECORD v3 in Drive, id 1jCzEPAySXXp93ZWNDAQ1bTiSgnCUqttd (80,766 bytes, sha be14c73c)"
  echo "Do not rebuild it from HTML."
  exit 1
fi
echo "All checked copies are the record: $EXP_BYTES bytes, sha ${EXPECT:0:16}, $EXP_ANNOTS annotations, $EXP_LINKEDIN."

#!/usr/bin/env bash
# 단위 시험 모두: bash tests/run_unit.sh (출발본으로 한다. 다른 테마는 tools/check.py와 tools/play.py로 본다)
cd "$(dirname "$0")/.."; T=_starter; G=$(mktemp -d)
python3 tools/build.py "$T" --out "$G" >/dev/null || exit 1
P=0; F=0
for t in tests/unit/*.test.js; do
  if o=$(timeout 300 node tests/harness.js "$G/index.html" "$t" 2>&1) && ! grep -q '^FAIL' <<<"$o"; then P=$((P+1)); else F=$((F+1)); echo "FAIL $(basename "$t")"; tail -c 900 <<<"$o"; echo; fi
done
for t in tests/unit/*.test.py; do [ -e "$t" ] || continue
  if o=$(python3 "$t" 2>&1); then P=$((P+1)); else F=$((F+1)); echo "FAIL $(basename "$t")"; tail -c 900 <<<"$o"; echo; fi
done
echo "통과 $P · 실패 $F"; rm -rf "$G"; [ $F = 0 ]

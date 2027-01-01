#!/bin/bash
# Fast checks before every push (target: under a minute, no browser): build, lint with file/line, test scripts compile, format, architecture,
# unit tests without a browser (viz3/test/unit), types of the interfaces (modules with // @ts-check).
#   bash tools/check.sh            exit 0 = everything that must pass passed
#   UNIT=0 bash tools/check.sh     everything but the unit tests; UNIT=2/3: only the build and the second third of them (GitHub spreads them over machines)
# Format: report only until the one-time formatting commit sets FORMAT_STRICT=1 below (plan: Projekt-Dokument claude/pavillon-umbau.md).
set -o pipefail
FORMAT_STRICT=1
ROOT=$(cd "$(dirname "$0")/.." && pwd); cd "$ROOT" || exit 2
T0=$(date +%s); FAIL=0; UNIT=${UNIT:-1/1}
step() { printf '%-8s ' "$1"; }
[ -d tools/check/node_modules ] || npm ci --prefix tools/check --no-audit --no-fund --silent || exit 2
[ -d viz3/node_modules ] || npm ci --prefix viz3 --no-audit --no-fund --silent || exit 2

step build;  if out=$(python3 viz3/build.py --fast 2>&1); then echo "$out" | tail -1; else echo "FAIL"; echo "$out" | tail -20; FAIL=1; fi
if [ "$UNIT" = 0 ] || [ "$UNIT" = 1/1 ]; then
step lint;   node tools/check/lint.mjs || FAIL=1
step tests;  if python3 -m py_compile viz3/test/*.py tools/csp/*.py tools/fotos/*.py tools/geo/smooth_roads.py 2>/tmp/pycheck.$$; then echo "test scripts compile"; else echo "FAIL"; cat /tmp/pycheck.$$; FAIL=1; fi; rm -f /tmp/pycheck.$$
step format
n=$(cd viz3 && ../tools/check/node_modules/.bin/prettier --list-different "src/**/*.js" 2>/dev/null | wc -l)
if [ "$n" = 0 ]; then echo "all modules formatted"
elif [ "$FORMAT_STRICT" = 1 ]; then echo "FAIL $n modules not formatted – run: (cd viz3 && ../tools/check/node_modules/.bin/prettier --write 'src/**/*.js')"; FAIL=1
else echo "$n modules not yet formatted (report only until the formatting commit)"; fi
step deps;   node tools/check/deps.mjs || FAIL=1
step basis;  node tools/check/basis.mjs || FAIL=1
step naht;   python3 tools/check/naht.py || FAIL=1
fi
if [ "$UNIT" != 0 ]; then
T1=$(date +%s)
# (one test file per core: node leaves one core free by itself, a quarter of the machine; einheiten.mjs says which files are this machine's share)
step unit;   if out=$(node --test --test-concurrency=$(nproc) --test-reporter=tap $(node tools/check/einheiten.mjs $UNIT) 2>&1); then echo "$(echo "$out" | grep -c '^ok ') unit tests passed in $(( $(date +%s) - T1 )) s (viz3/test/unit, no browser)"; else echo "FAIL"; echo "$out" | grep -B2 -A12 '^not ok' | head -40; FAIL=1; fi
# the slowest tests, so that nobody has to search when this step gets long
echo "$out" | awk '/^(not )?ok [0-9]+ - /{sub(/^(not )?ok [0-9]+ - /,"");n=$0} /^  duration_ms: /{if(n!=""){printf "%8.1f s  %s\n",$2/1000,substr(n,1,150);n=""}}' | sort -rn 2>/dev/null | head -25
fi
if [ "$UNIT" = 0 ] || [ "$UNIT" = 1/1 ]; then
step types;  if out=$(tools/check/node_modules/.bin/tsc -p tools/check/tsconfig.json 2>&1); then echo "types checked in $(grep -l '^// @ts-check' viz3/src/*/*.js | wc -l) modules with // @ts-check (tools/check/tsconfig.json)"; else echo "FAIL"; echo "$out" | head -20; FAIL=1; fi
fi

echo "check: $([ $FAIL = 0 ] && echo ok || echo FAILED) in $(( $(date +%s) - T0 )) s"
exit $FAIL

#!/bin/bash
# A real finger in Apple's iPhone simulator (GitHub's Macs, .github/workflows/handy.yml, branches handy/vollbild-<n>): builds Finger.swift, starts a page with its server, opens it in Safari and goes
# through a list of steps. Everything it saw lies in <out>: NN-….jpg, seite.jsonl (what the page measured), finger.txt (what was done), bau.txt, lauf.txt.
#   tools/handy/finger/finger.sh <steps.txt> <out> [device] [seconds] [page.html]      IOS=27 or IOS=26.4: on that system, if the Mac has it (none named: the newest 26)
#   ORDNER=<folder with the built planner> ADRESSE=/planer/garten.html?beispiel=eben     … over the 3D garden itself
set -u
HIER=$(cd "$(dirname "$0")" && pwd); WEG=$(cd "$(dirname "$1")" && pwd)/$(basename "$1"); OUT=$2; TYP=${3:-iPhone 12 mini}; SEK=${4:-420}; SEITE=${5:-$HIER/vollbild.html}
PORT=9371; TMP=${RUNNER_TEMP:-/tmp}/finger; mkdir -p "$OUT" "$TMP"; OUT=$(cd "$OUT" && pwd)
# (the newest Xcode there is: an older one cannot talk to the newest system. GitHub's Macs start with the one before)
X=$(ls -d /Applications/Xcode_[0-9]*.app 2> /dev/null | sort -V | tail -1); [ -n "$X" ] && sudo xcode-select -s "$X/Contents/Developer"
xcodebuild -version | tr '\n' ' '; echo
( xcodebuild build-for-testing -project "$HIER/Finger.xcodeproj" -scheme Finger -destination 'generic/platform=iOS Simulator' -derivedDataPath "$TMP/dd" ARCHS=$(uname -m) > "$OUT/bau.txt" 2>&1; echo $? > "$TMP/bau" ) & BAU=$!
python3 "$HIER/server.py" $PORT "$OUT" "$SEITE" "${ORDNER:-}" > "$OUT/server.txt" 2>&1 & S=$!
RT=$(xcrun simctl list runtimes -j | python3 -c "
import json, sys
L = [r for r in json.load(sys.stdin)['runtimes'] if r.get('isAvailable') and r['identifier'].split('.')[-1].startswith('iOS')]
print(*(r['identifier'].split('.')[-1] for r in L), file=sys.stderr)
L = [r for r in L if (r['version'] + '.').startswith('${IOS:-26}.')] or L
print(max(L, key=lambda r: [int(x) for x in r['version'].split('.')])['identifier'])")
ID=$(xcrun simctl create Finger "$TYP" "$RT") || exit 1
echo "System: $RT, Gerät: $TYP"
# (in German from the first moment: what the buttons of Safari are called is one of the questions)
P="$HOME/Library/Developer/CoreSimulator/Devices/$ID/data/Library/Preferences"; mkdir -p "$P"
plutil -create binary1 "$P/.GlobalPreferences.plist"; plutil -insert AppleLanguages -json '["de-DE"]' "$P/.GlobalPreferences.plist"; plutil -insert AppleLocale -string de_DE "$P/.GlobalPreferences.plist"
xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b | tail -1; echo "an nach $SECONDS s"
wait $BAU; if [ "$(cat "$TMP/bau")" != 0 ]; then grep -E 'error|warning: ' "$OUT/bau.txt" | sort -u | head -40; echo "BAUT NICHT"; kill $S; xcrun simctl delete "$ID"; exit 1; fi
echo "gebaut nach $SECONDS s"
# (other pages first: with one alone Safari shows no row of tabs when the phone lies on its side, and the first one is often lost while she starts)
xcrun simctl openurl "$ID" "http://localhost:$PORT/finger/leer.html"; sleep 10; for N in 2 3; do xcrun simctl openurl "$ID" "http://localhost:$PORT/finger/leer.html?$N"; sleep 4; done; xcrun simctl openurl "$ID" "http://localhost:$PORT${ADRESSE:-/}"; sleep 5
TEST_RUNNER_OUT="$OUT" TEST_RUNNER_WEG="$WEG" TEST_RUNNER_SEK="$SEK" xcodebuild test-without-building -xctestrun "$(ls "$TMP"/dd/Build/Products/*.xctestrun | head -1)" -destination "id=$ID" > "$OUT/lauf.txt" 2>&1 & L=$!
( sleep $((SEK + 120)); kill $L 2> /dev/null ) & W=$!
wait $L; kill $W 2> /dev/null
echo "gegangen nach $SECONDS s"; [ -e "$OUT/fertig" ] || { echo "NICHT DURCH"; grep -E 'error|Error|failed' "$OUT/lauf.txt" | head -20; tail -5 "$OUT/lauf.txt"; }
for F in "$OUT"/*.png; do [ -e "$F" ] && sips -s format jpeg -s formatOptions 78 "$F" --out "${F%.png}.jpg" > /dev/null 2>&1 && rm "$F"; done
kill $S 2> /dev/null; xcrun simctl shutdown "$ID"; xcrun simctl delete "$ID"
exit 0

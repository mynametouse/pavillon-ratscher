#!/bin/bash
# The page in Safari on an iPhone, as far as a machine of GitHub has one (V60): a simulator with the system Apple ships, a picture every six seconds, and what the page's processes take up
# in memory (on a phone Safari closes a page that takes too much: phys_footprint is the number that counts there).
#   tools/handy/simulator.sh <address> <out> [device] [seconds] [landscape]
set -u
URL=$1; OUT=$2; TYP=${3:-iPhone 12 mini}; SEK=${4:-240}
mkdir -p "$OUT"
RT=$(xcrun simctl list runtimes -j | python3 -c "
import json, sys
L = [r for r in json.load(sys.stdin)['runtimes'] if r.get('isAvailable') and r['identifier'].split('.')[-1].startswith('iOS')]
L = [r for r in L if any(d['name'] == '$TYP' for d in r.get('supportedDeviceTypes', []))] or L
print(max(L, key=lambda r: [int(x) for x in r['version'].split('.')])['identifier'])")
echo "System: $RT, Gerät: $TYP"
ID=$(xcrun simctl create Falko "$TYP" "$RT") || { xcrun simctl list devicetypes | grep iPhone; exit 1; }
xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b | tail -1
xcrun simctl openurl "$ID" "$URL"
T0=$(date +%s); N=0
while [ $(($(date +%s) - T0)) -lt "$SEK" ]; do
  sleep 6; N=$(($(date +%s) - T0))
  xcrun simctl io "$ID" screenshot --type=jpeg "$OUT/$(printf %04d $N).jpg" > /dev/null 2>&1
  for P in $(pgrep -f 'com.apple.WebKit.(WebContent|GPU)'); do
    W=$(ps -o command= -p "$P" | grep -o 'WebKit\.[A-Za-z]*' | head -1)
    M=$(sudo footprint -p "$P" 2> /dev/null | grep -m1 -i 'phys_footprint:' | awk '{print $2, $3}')
    echo "$N $W $P ${M:-$(ps -o rss= -p "$P" | awk '{printf "%.0f MB (rss)", $1 / 1024}')}" >> "$OUT/speicher.txt"
  done
  # what it is made of, now and then: the program's own memory, WebAssembly and typed arrays, pictures, shared surfaces
  # (a slow machine gives few rounds: then every one counts)
  read -r GR P <<< "$(pgrep -f 'com.apple.WebKit.WebContent' | while read -r Q; do echo "$(ps -o rss= -p "$Q") $Q"; done | sort -n | tail -1)"
  if [ -z "${KURZ:-}" ] && [ "${GR:-0}" -gt 300000 ] && [ $((N - ${KN:-0})) -ge 28 ]; then
    KN=$N; { echo "== $N s, $P"; sudo footprint -p "$P" 2> /dev/null | head -45; sudo vmmap -summary "$P" 2> /dev/null | sed -n '/REGION TYPE/,$p' | head -70; } >> "$OUT/anteile.txt"
  fi
done
# (a short round, KURZ=1: only why the picture went – the crash notes of the Mac and what the drawing process had to say)
if [ -n "${KURZ:-}" ]; then
  for D in "$HOME/Library/Logs/DiagnosticReports" /Library/Logs/DiagnosticReports; do
    find "$D" -name '*.ips' -mmin -40 2> /dev/null | grep -iE 'webkit' | while read -r F; do cp "$F" "$OUT/" 2> /dev/null || sudo cp "$F" "$OUT/"; done
  done
  ls "$OUT" | grep ips
  xcrun simctl spawn "$ID" log show --last 9m --style compact --predicate 'process CONTAINS "WebKit" AND (messageType == error OR messageType == fault)' 2> /dev/null | cut -c1-500 | tail -400 > "$OUT/fehler.log"
  xcrun simctl spawn "$ID" log show --last 30m --style compact --predicate 'eventMessage CONTAINS "gpuProcessExited" OR eventMessage CONTAINS[c] "unresponsive" OR eventMessage CONTAINS[c] "timed out" OR eventMessage CONTAINS[c] "context lost"' 2> /dev/null | cut -c1-400 | tail -120 > "$OUT/ende.log"
  exit 0
fi
# the large blocks of the page's own memory at the end, by kind and size (the program's heap is one of many things in it)
if [ -n "${P:-}" ]; then { sudo heap -s -H "$P" 2>&1 | head -90; echo; sudo heap -s -H -showSizes "$P" 2>&1 | grep -v '^Process\|^$' | head -120; } > "$OUT/haufen_mac.txt"; fi
# … and what stands in the largest ones that come more than once: the first bytes of three of each size say whether it is text, pictures or numbers
if [ -n "${P:-}" ]; then
  for G in $(grep -m1 'Sizes:' "$OUT/haufen_mac.txt" | grep -oE '[0-9.]+KB\[[0-9]+\]' | awk -F'KB\\[|\\]' '$1 >= 500 && $1 < 100000 { printf "%d ", $1 * 1024 }' | cut -d' ' -f1-14); do
    echo "== $G"; for A in $(sudo heap "$P" -addresses="non-object[$G]" 2> /dev/null | grep -oE '0x[0-9a-f]+' | sort -u | head -3); do
      sudo lldb -p "$P" --batch -o "memory read -s4 -ff -c12 $A" -o "memory read -s1 -fc -c96 $A" -o detach 2>&1 | grep '^0x' | head -5; done
  done > "$OUT/bloecke.txt" 2>&1
fi
xcrun simctl spawn "$ID" log show --last 10m --style compact --predicate 'process CONTAINS "WebKit" OR process == "MobileSafari"' 2> /dev/null > "$OUT/alles.log"
grep -iE 'jetsam|exited|memory usage|webgl|gpu process|OutOfMemory' "$OUT/alles.log" | grep -v SuddenTermination | tail -80 > "$OUT/system.log"
# what Safari itself writes down of its memory: the heap of the program, what hangs on it, pictures, pages
grep 'PerformanceLogging' "$OUT/alles.log" | cut -c1-240 | tail -160 > "$OUT/leistung.log"
# what the process that draws has to say, and why it went, if it did (the simulator's processes are the Mac's: their crash reports lie with the Mac's)
grep 'WebKit.GPU' "$OUT/alles.log" | grep -iE 'error|fail|assert|ANGLE|MTL|metal|shader|fault' | cut -c1-600 | tail -150 > "$OUT/gpu.log"; rm -f "$OUT/alles.log"
sleep 5; for D in "$HOME/Library/Logs/DiagnosticReports" /Library/Logs/DiagnosticReports "$HOME/Library/Logs/CoreSimulator/$ID"; do
  find "$D" -name '*.ips' -mmin -20 2> /dev/null | grep -iE 'webkit|safari' | while read -r F; do cp "$F" "$OUT/" 2> /dev/null || sudo cp "$F" "$OUT/"; done
done
ls "$OUT" | grep ips
xcrun simctl shutdown "$ID"; xcrun simctl delete "$ID"

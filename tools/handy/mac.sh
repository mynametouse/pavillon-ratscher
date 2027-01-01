#!/bin/bash
# The page in Safari on a Mac of GitHub, the way somebody with a MacBook has it (1.1.2027, before the product test): a window of a small laptop, a picture every six seconds and the memory of
# Safari's processes, as in simulator.sh. Nobody steers Safari from outside here either: the visitor of weg_planer.js walks by himself.
#   tools/handy/mac.sh <address> <out> [seconds]
set -u
URL=$1; OUT=$2; SEK=${3:-900}; mkdir -p "$OUT"
echo "System: $(sw_vers -productVersion) $(uname -m), Safari $(defaults read /Applications/Safari.app/Contents/Info CFBundleShortVersionString), $(sysctl -n hw.memsize | awk '{printf "%.0f GB", $1 / 2^30}'), $(system_profiler SPDisplaysDataType 2> /dev/null | grep -E 'Chipset|Resolution|Metal' | xargs)" | tee "$OUT/geraet.txt"
open -a Safari "$URL"; sleep 4
# (whoever may not ask Safari for that keeps the window it opened with)
(osascript -e 'tell application "Safari" to activate' -e 'tell application "Safari" to set bounds of window 1 to {0, 25, 1440, 900}' > "$OUT/fenster.txt" 2>&1 & W=$!; sleep 8; kill $W 2> /dev/null)
T0=$(date +%s); echo "# $T0" >> "$OUT/speicher.txt"
while [ $(($(date +%s) - T0)) -lt "$SEK" ] && [ ! -e "$OUT/fertig" ]; do
  sleep 6; N=$(($(date +%s) - T0))
  screencapture -x -t jpg "$OUT/$(printf %04d $N).jpg" > /dev/null 2>&1
  for P in $(pgrep -f 'com.apple.WebKit.(WebContent|GPU)'); do
    M=$(sudo footprint -p "$P" 2> /dev/null | grep -m1 -i 'phys_footprint:' | awk '{print $2, $3}')
    echo "$N $(ps -o command= -p "$P" | grep -o 'WebKit\.[A-Za-z]*' | head -1) $P ${M:-$(ps -o rss= -p "$P" | awk '{printf "%.0f MB (rss)", $1 / 1024}')}" >> "$OUT/speicher.txt"
  done
  # the picture stands still (server.py): what the process that draws is doing just then, two seconds of it, at most eight times
  if [ -e "$OUT/steht" ] && [ "${PN:-0}" -lt 8 ] && [ $((N - ${PT:-0})) -ge 14 ]; then
    PT=$N; PN=$((${PN:-0} + 1))
    for Q in $(pgrep -f 'com.apple.WebKit.GPU' | tail -1); do sudo sample "$Q" 2 5 -mayDie -file /tmp/steht.txt > /dev/null 2>&1; sudo head -c 400000 /tmp/steht.txt > "$OUT/steht-$(printf %04d $N).txt"; sudo rm -f /tmp/steht.txt; done
  fi
done
log show --last 15m --style compact --predicate 'process CONTAINS "WebKit" OR process == "Safari"' 2> /dev/null > "$OUT/alles.log"
grep -iE 'jetsam|exited|memory usage|webgl|gpu process|OutOfMemory|terminat' "$OUT/alles.log" | grep -v SuddenTermination | cut -c1-400 | tail -80 > "$OUT/system.log"
grep 'WebKit.GPU' "$OUT/alles.log" | grep -iE 'error|fail|assert|ANGLE|MTL|metal|shader|fault' | cut -c1-600 | tail -150 > "$OUT/gpu.log"; rm -f "$OUT/alles.log"
find "$HOME/Library/Logs/DiagnosticReports" /Library/Logs/DiagnosticReports -name '*.ips' -mmin -20 2> /dev/null | grep -iE 'webkit|safari' | while read -r F; do cp "$F" "$OUT/" 2> /dev/null || sudo cp "$F" "$OUT/"; done
osascript -e 'tell application "Safari" to quit' > /dev/null 2>&1 & sleep 3; true

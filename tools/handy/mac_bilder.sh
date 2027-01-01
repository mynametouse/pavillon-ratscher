#!/bin/bash
# What a Mac of GitHub shows of the garden, browser by browser: each address for a minute and a half, three pictures of the screen, the largest process (1.1.2027: in Safari the 3D picture stayed
# empty there – is it Safari, or that machine, whose graphics card is only pretended?)
#   tools/handy/mac_bilder.sh <out> <name>=<app>=<address> …
# STICH=ja: what the process that draws is doing, once in seven seconds (Apple's `sample`): <out>/stich-<n>.txt, only its busy stacks
set -u
OUT=$1; shift; mkdir -p "$OUT"
if [ "${STICH:-}" = ja ]; then
  ( N=0; while true; do P=$(pgrep -f 'com.apple.WebKit.GPU' | tail -1); if [ -n "$P" ]; then N=$((N + 1)); sudo sample "$P" 1 -mayDie -file "$OUT/stich.tmp" > /dev/null 2>&1; { date '+%H:%M:%S'; echo "pid $P"; grep -E '^ *[0-9]+ |Thread_|^    [+!:|]' "$OUT/stich.tmp" | cut -c1-190 | head -420; } > "$OUT/stich-$N.txt"; fi; sleep 6; done ) & STECHER=$!
fi
for Z in "$@"; do
  IFS='=' read -r NAME APP URL <<< "$Z"
  # (`open` waits for ever where the program asks something at its first start: Chrome did, 1.1.2027)
  if [ "$APP" = 'Google Chrome' ]; then "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --no-first-run --no-default-browser-check --user-data-dir="$(mktemp -d)" "$URL" > "$OUT/$NAME.log" 2>&1 &
  else open -a "$APP" "$URL" & fi
  # (a page without a garden needs less time)
  T=${SEK:-31}; case "$NAME" in *schlicht*) T=9;; esac
  for S in 1 2 3; do
    sleep "$T"; screencapture -x -t jpg "$OUT/$NAME-$S.jpg" > /dev/null 2>&1
    G=$(ps -A -o rss=,command= | grep -iE 'webkit.gpu|webkit.webcontent|type=gpu-process|type=renderer' | grep -v grep | sort -rn | head -2 | awk '{printf "%.0f MB %s · ", $1 / 1024, ($0 ~ /[Gg][Pp][Uu]/ ? "draws" : "page")}')
    echo "$NAME $S s: $G" | tee -a "$OUT/bilder.txt"
  done
  pkill -x "$APP"; sleep 4
done
[ -n "${STECHER:-}" ] && kill "$STECHER"; rm -f "$OUT/stich.tmp"; true

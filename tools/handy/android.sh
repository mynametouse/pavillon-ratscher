#!/bin/bash
# The page in Chrome on an Android phone, as far as a machine of GitHub has one (1.1.2027, before the product test): Google's emulator, drawn by the processor; a picture every eight seconds, and
# what Chrome's processes take up in memory. The visitor of weg_planer.js walks by himself. Needs /dev/kvm and the Android tools the machine brings along (their licences are on it already).
#   API=35 RAM=4096 tools/handy/android.sh <address on this machine, http://localhost:<port>/…> <out> [seconds]
set -u
URL=$1; OUT=$2; SEK=${3:-1500}; API=${API:-35}; RAM=${RAM:-4096}; PORT=$(echo "$URL" | sed -E 's|.*localhost:([0-9]+).*|\1|'); mkdir -p "$OUT"
S=${ANDROID_HOME:-/usr/local/lib/android/sdk}; export PATH="$S/cmdline-tools/latest/bin:$S/platform-tools:$S/emulator:$PATH"; export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"; IMG="system-images;android-$API;google_apis;x86_64"
sdkmanager --install emulator platform-tools "$IMG" > "$OUT/sdk.log" 2>&1 < /dev/null || { tail -8 "$OUT/sdk.log"; exit 1; }
echo no | avdmanager create avd --force -n falko -k "$IMG" -d "${GERAET:-pixel_5}" > "$OUT/avd.log" 2>&1 || { tail -8 "$OUT/avd.log"; exit 1; }
emulator -avd falko -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu "${GPU:-swiftshader_indirect}" -memory "$RAM" -cores 4 > "$OUT/emulator.log" 2>&1 & E=$!
sleep 12; kill -0 $E 2> /dev/null || { tail -6 "$OUT/emulator.log"; exit 1; } # (the two tools do not look in the same folder by themselves: an hour of waiting for nothing, 1.1.2027)
timeout 300 adb wait-for-device; for _ in $(seq 150); do [ "$(adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done
V=$(adb shell dumpsys package com.android.chrome | grep -m1 versionName | tr -d ' \r')
echo "System: Android $(adb shell getprop ro.build.version.release | tr -d '\r'), Chrome $V, $(adb shell cat /proc/meminfo | head -1 | tr -s ' ' | tr -d '\r'), $(adb shell wm size | tr -d '\r'), $(adb shell wm density | tr -d '\r')" | tee "$OUT/geraet.txt"
adb reverse "tcp:$PORT" "tcp:$PORT" > /dev/null; adb shell svc power stayon true; adb shell input keyevent 82
for A in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $A 0; done
# (no questions of Chrome's own before the first page; and it may draw without a graphics card it knows)
adb shell "echo 'chrome --disable-fre --no-default-browser-check --no-first-run --ignore-gpu-blocklist' > /data/local/tmp/chrome-command-line"; adb shell am set-debug-app --persistent com.android.chrome
adb logcat -c; adb shell am start -W -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.VIEW -d "'$URL'" | tail -3
T0=$(date +%s); echo "# $T0" >> "$OUT/speicher.txt"
while [ $(($(date +%s) - T0)) -lt "$SEK" ] && [ ! -e "$OUT/fertig" ]; do
  sleep 8; N=$(($(date +%s) - T0))
  timeout 20 adb exec-out screencap -p > /tmp/schirm.png && python3 -c "
from PIL import Image; import sys
b = Image.open('/tmp/schirm.png').convert('RGB'); b.thumbnail((720, 1170)); b.save(sys.argv[1], quality=82)" "$OUT/$(printf %04d $N).jpg" 2> /dev/null
  timeout 20 adb shell ps -A -o PID,RSS,NAME 2> /dev/null | tr -d '\r' | awk -v n="$N" '/com.android.chrome/ { a = /privileged/ ? "Chrome.GPU" : /sandboxed/ ? "Chrome.WebContent" : "Chrome.Browser"; printf "%d %s %d %.0f MB\n", n, a, $1, $2 / 1024 }' >> "$OUT/speicher.txt"
  kill -0 $E 2> /dev/null || { echo "the emulator has ended"; break; }
done
adb logcat -d 2> /dev/null > "$OUT/alles.log"; grep -iE 'lowmemorykiller|lmkd|am_kill|has died|FATAL|Renderer|OutOfMemory|CONTEXT_LOST|GL_OUT' "$OUT/alles.log" | cut -c1-300 | tail -120 > "$OUT/system.log"
grep -iE 'chromium|cr_' "$OUT/alles.log" | grep -iE 'error|fail|lost|GL' | cut -c1-400 | tail -120 > "$OUT/gpu.log"; rm -f "$OUT/alles.log"
timeout 20 adb shell dumpsys meminfo com.android.chrome 2> /dev/null | tr -d '\r' | head -60 > "$OUT/anteile.txt"
adb emu kill > /dev/null 2>&1; sleep 3; kill $E 2> /dev/null; true

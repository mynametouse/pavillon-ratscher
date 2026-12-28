#!/bin/bash
# einzeln.sh entwurf_wandel [name …] : the tests of viz3/test/unit/<file>.test.mjs, each by its name, four at a time; one line each, the reason where one is red
cd "$(dirname "$0")/../../../.."; export F=viz3/test/unit/$1.test.mjs; shift
if [ -n "$1" ]; then N=("$@"); else mapfile -t N < <(grep -oP '^(for .*)?\s*test\([\x27\x60]\K[^\x27\x60$]{6,48}' $F | sed 's/[^A-Za-z0-9 ]/./g'); fi
printf '%s\0' "${N[@]}" | xargs -0 -P 4 -I{} bash -c 's=$(date +%s); o=$(node --test --test-name-pattern="{}" $F 2>&1); e=$(date +%s); if echo "$o" | grep -q "^not ok"; then echo "ROT  {} $((e-s)) s"; echo "$o" | grep -A6 "^  error:" | head -8 | cut -c1-600; else echo "ok   {} $((e-s)) s"; fi'

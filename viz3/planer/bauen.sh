#!/usr/bin/env bash
# bauen.sh <target folder>: writes the finished page of the general garden planner (docs/planer/START.md) into the folder.
# Called by .github/workflows/planer-live.yml (…/planer/ of the website) and planer.yml (viz3/dist/planer/ for the tests).
set -euo pipefail
hier="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ziel="${1:?target folder missing}"
mkdir -p "$ziel"
find "$ziel" -mindepth 1 -delete
cp "$hier/index.html" "$ziel/index.html"
echo "planer: $(find "$ziel" -type f | wc -l) files, $(du -sk "$ziel" | cut -f1) kB → $ziel"

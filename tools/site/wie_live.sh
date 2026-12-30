#!/bin/bash
# V63: the page in a build's folder as the published site has it – its program a file of its own, programm/<hash>.js (viz3/deploy_site.py) –, and the list of its files (dateien.py).
#   bash tools/site/wie_live.sh <folder with pavillon-ratscher.html and the assets>      the simulator (handy.yml), the phone tests
set -e
H=$(cd "$(dirname "$0")/../.." && pwd); D=$(cd "$1" && pwd); T=$(mktemp -d); PY=${PYTHON:-python3}
mkdir "$T/ein"; cp "$D/pavillon-ratscher.html" "$T/ein/"
"$PY" "$H/viz3/deploy_site.py" "$T/ein" "$T/aus"
rm -rf "$D/programm" "$D/index.html"; cp -R "$T/aus/programm" "$T/aus/index.html" "$D/"
"$PY" "$H/tools/site/dateien.py" "$D"; rm -rf "$T"

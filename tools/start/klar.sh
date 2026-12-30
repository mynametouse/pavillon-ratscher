#!/bin/bash
# A build for measuring, shaped like the published site (its program a file of its own), in out/start/<name>: the assets are borrowed from viz3/dist through links.
#   bash tools/start/klar.sh <name> [folder of another version's sources, with viz3/ in it]      MIN=1: as it is published, else readable (for profiles: names of modules and functions)
set -e
H=$(cd "$(dirname "$0")/../.." && pwd); Z=$H/out/start/${1:-klar}; Q=${2:-$H}; mkdir -p "$Z"
for f in "$H"/viz3/dist/*; do n=$(basename "$f"); case $n in app.js|index.html|pavillon-ratscher.html|programm|dateien.txt|lazy|gaerten|gartenplaner|modus|teil-*.js) ;; *) [ -e "$Z/$n" ] || ln -s "$(readlink -f "$f")" "$Z/$n";; esac; done
cd "$Q/viz3" && DIST="$Z" python3 build.py --fast ${MIN:+--min} | tail -1
cd "$H" && rm -rf "$Z/programm" && bash "$Q/tools/site/wie_live.sh" "$Z"

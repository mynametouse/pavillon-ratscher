#!/usr/bin/env bash
# eigenes.sh <dist>: a branch's own pictures and models (viz3/extra/*/dist, in the order viz3/build.py takes them) over those of the website, so that what a branch brings
# can be checked before the website has it. For the checks of the general planner and of the test website, which do not run viz3/build.py (planer.yml, erprobung.yml).
# The planner itself lies beside the garden on the website and needs its files there: the garden's version with a new file goes live first (viz3/planer/bauen3d.py stops otherwise).
set -euo pipefail
ziel="${1:?target folder missing}"
for d in viz3/extra/*/dist; do
  if [ -d "$d" ]; then cp -r "$d/." "$ziel/"; fi
done

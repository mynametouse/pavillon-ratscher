#!/bin/bash
# tempo_bauen.sh (on GitHub, .github/workflows/handy.yml tempo-bau; viz3/dist holds the website, viz3/node_modules is there): the planner of this commit, the same with its names for the
# counting, and the state before (tools/handy/tempo.txt VORHER) beside it, all packed with what they need of the website → planer.tgz
set -euo pipefail
source tools/handy/tempo.txt; H=$PWD; V="${RUNNER_TEMP:-/tmp}/vorher"
git fetch -q --depth 1 origin "$VORHER"; git worktree add -q --detach "$V" "$VORHER"
ln -s "$H/viz3/node_modules" "$V/viz3/node_modules"; mkdir "$V/viz3/dist"; for D in viz3/dist/*; do ln -s "$H/$D" "$V/viz3/dist/"; done
# (the control of the moving picture has to be within reach: tools/handy/tempo_mess.js)
for D in "$V" .; do grep -q '^window.MOTION' "$D/viz3/src/render/render.js" || echo 'window.MOTION = MOTION;' >> "$D/viz3/src/render/render.js"; done
(cd "$V" && bash viz3/planer/bauen.sh viz3/dist/planer | tail -1); mv "$V/viz3/dist/planer" viz3/dist/planer_alt
bash viz3/planer/bauen.sh viz3/dist/planer | tail -1
cp -r viz3/dist/planer viz3/dist/planer_namen; rm -f viz3/dist/planer_namen/garten*; python3 viz3/planer/bauen3d.py viz3/dist/planer_namen --schnell | tail -1
tar -C viz3/dist -czf planer.tgz $(cd viz3/dist && ls -d basis bewuchs chars ferne gaerten gartenplaner gbau grass hdri models modus nah natur piper sky snd tex tex2 tiere tree wetter planer planer_alt planer_namen 2> /dev/null)

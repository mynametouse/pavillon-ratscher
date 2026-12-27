#!/usr/bin/env bash
# website.sh clone <folder> | checkout <folder>: the branch gh-pages for a test, without waiting for ever. On 27.12.2026 such a clone stood still for
# twenty minutes and held up a release: a connection that brings less than 1 kB/s for 40 s is given up now, a try ends after some minutes, then the next.
set -uo pipefail
export GIT_HTTP_LOW_SPEED_LIMIT=1000 GIT_HTTP_LOW_SPEED_TIME=40
was="${1:?clone or checkout}" ziel="${2:?folder}"
for i in 1 2 3 4; do
  if [ "$was" = clone ]; then
    rm -rf "$ziel"
    timeout 180 git clone -q --depth 1 --filter=blob:none --no-checkout --branch gh-pages --single-branch "https://github.com/$GITHUB_REPOSITORY" "$ziel" && exit 0
  else
    rm -f "$ziel/.git/index.lock"
    timeout 420 git -C "$ziel" checkout -q && exit 0
  fi
  echo "::warning::website $was: try $i did not come to an end"
  sleep 5
done
exit 1

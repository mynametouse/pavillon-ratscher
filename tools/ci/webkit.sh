#!/bin/bash
# WebKit and the system packages it needs, on GitHub's machines:  bash tools/ci/webkit.sh [webkit|firefox|chromium]
# (1.1.2027, 6:44: the package server stood still for fifteen minutes. The one try there was waited them out, the browser lacked its libraries, and the one red part of 19 had looked at nothing.)
# So: a server that does not answer is given up after 20 seconds and asked again, a try has four minutes, and there are four of them. (Chromium finds all its libraries on the machine.)
W=${1:-webkit}
printf 'Acquire::Retries "4";\nAcquire::http::Timeout "20";\nAcquire::https::Timeout "20";\nDPkg::Lock::Timeout "60";\n' | sudo tee /etc/apt/apt.conf.d/80wieder > /dev/null
python -m playwright install "$W" || python -m playwright install "$W"
[ "$W" = chromium ] || for n in 1 2 3 4; do
  timeout --kill-after=15 240 python -m playwright install-deps "$W" && break
  echo "::notice::Systempakete: Versuch $n ist steckengeblieben"
  sudo pkill -x apt-get; sudo pkill -x dpkg; sleep 2; sudo dpkg --configure -a || true
done
# does it start? If not, the part fails here and says why, not in the middle of a test
python - "$W" <<'P'
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = getattr(p, sys.argv[1]).launch(); print(sys.argv[1], b.version, 'starts'); b.close()
P

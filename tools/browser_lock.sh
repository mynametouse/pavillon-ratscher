#!/bin/bash
# One browser at a time on the chat machine (2 cores; SwiftShader loses the WebGL context when two run, memory is shared): every browser run
# of the Kern-Chat and of its helper agents goes through this lock, each with its own port (docs/PARALLEL.md).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8971 --serve smoke
# (-o: the command does not inherit the lock – a test server left behind by a run that was stopped kept it for a quarter of an hour, 30.12.2026)
exec flock -o -w "${PAV_LOCK_WAIT:-5400}" /tmp/pav-browser.lock "$@"

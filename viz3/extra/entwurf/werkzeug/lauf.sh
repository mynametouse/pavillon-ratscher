#!/bin/bash
# lauf.sh script.mjs args … : a script of this folder in a fresh copy of the planner's modules with all its seams (ENTW_KOPIE); ZEIT = seconds
V=$(cd "$(dirname "$0")/../../.." && pwd); H=$V/extra/entwurf/werkzeug
export ENTW_KOPIE=$(mktemp -d /tmp/kopie-XXXX)
python3 $V/test/planer_entwuerfe_kopie.py $ENTW_KOPIE >/dev/null
echo '{"type":"module"}' > $ENTW_KOPIE/package.json; ln -s $V/node_modules $ENTW_KOPIE/node_modules
mkdir -p $ENTW_KOPIE/extra/entwurf; cp $V/extra/entwurf/*.mjs $ENTW_KOPIE/extra/entwurf/
s=$1; shift; timeout ${ZEIT:-110} node $H/$s "$@" 2>&1 | grep -v "Warning\|Reparsing\|eliminate\|trace-warn"
rm -rf $ENTW_KOPIE

#!/usr/bin/env bash
# bauen.sh <target folder>: writes the finished pages of the general garden planner (docs/planer/START.md) into the folder.
# Called by .github/workflows/planer-live.yml (…/planer/ of the website) and planer.yml (viz3/dist/planer/ for the tests).
#   index.html                „Meine Gärten“, the first page (gaerten.js)
#   neu.html                  a new property: choose the place, draw the border … (start.js, start.css), each program bundled with everything it imports
#   alles.html                „Was alles geht“: everything there is to try (alles.js)
#   abstecken.html            the pegs of a garden to tick off on the phone; the list stands in the address (abstecken.js)
#   garten.html               the garden in 3D (bauen3d.py); needs the website's page one folder up for the lists of its pictures and models
#   pinnwand.html, blick/     „Ideen“: the frame a public board is read in, the files of the small model that looks at pictures
#   frei.html                 „Genau nachbauen“: lets one browser in, opened from the evaluation page
#   manifest.webmanifest, symbol/     the planner on a phone's home screen: name, colours, icon (app.html: what a page says of it in its head)
#   probe/<name>.html         one page per probe/<name>.js: a part of the planner by itself, to try and to test (probe/probe.html is the page around it)
# <script src="wache.js"></script> stands in every page as its very first script and is put into the page itself here (viz3/planer/wache.js), behind the word to browsers that are too old (zu_alt.js)
set -euo pipefail
hier="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ziel="${1:?target folder missing}"
mkdir -p "$ziel"
ziel="$(cd "$ziel" && pwd)"
find "$ziel" -mindepth 1 -delete
cd "$hier/.."
buendel() { npx --yes esbuild@0.24.0 "$1" --bundle --minify --format=esm --target=es2022 --charset=utf8 --log-level=warning --outfile="$2"; }
seite() { # page, its program (as the page names it), target: the guard inside the page, the program by a name that changes with its content
  python3 - "$hier/wache.js" "$1" "$2" "$3" <<'P'
import sys, hashlib, os, re
wache, seite, programm, ziel = sys.argv[1:]
h = open(seite, encoding='utf8').read()
a = '<script src="wache.js"></script>'
if h.count(a) != 1 or h.index(a) != h.index('<script'): sys.exit(f'{seite}: {a} has to stand there once, before every other script')
# (the second language, if there is one: viz3/extra/planer-englisch/bauen.mjs)
kopf, tief = os.path.join(os.environ.get('SPRACHE', ''), 'kopf.html'), '../' if os.path.basename(os.path.dirname(ziel)) == 'probe' else ''
kopf = open(kopf, encoding='utf8').read().replace('"sprache/', f'"{tief}sprache/') if os.path.exists(kopf) else ''
skript = lambda f: '<script>\n' + open(f, encoding='utf8').read().replace('</script', '<\\/script') + '</script>'
# (the phone's home screen. Not the list of pegs: that stands in the address, and a manifest would put the first page in its place)
app = '' if tief or 'abstecken' in seite else open(os.path.join(os.path.dirname(wache), 'app.html'), encoding='utf8').read()
h = h.replace(a, app + skript(os.path.join(os.path.dirname(wache), 'zu_alt.js')) + skript(wache) + kopf)
for q, wie in ((programm, 'src'), (programm.replace('.js', '.css'), 'href')):
    f = os.path.join(os.path.dirname(ziel), q)
    if os.path.exists(f): h = h.replace(f'{wie}="{q}"', f'{wie}="{q}?v={hashlib.sha1(open(f, "rb").read()).hexdigest()[:8]}"')
open(ziel, 'w', encoding='utf8').write(h)
P
}
# the second language: its tables and the small program for the head of every page
if [ -f extra/planer-englisch/bauen.mjs ]; then node --no-warnings extra/planer-englisch/bauen.mjs "$ziel"; export SPRACHE="$ziel/sprache"; fi
buendel planer/gaerten.js "$ziel/gaerten.js"
seite "$hier/index.html" gaerten.js "$ziel/index.html"
buendel planer/start.js "$ziel/start.js"
seite "$hier/neu.html" start.js "$ziel/neu.html"
buendel planer/alles.js "$ziel/alles.js"
seite "$hier/alles.html" alles.js "$ziel/alles.html"
buendel planer/abstecken.js "$ziel/abstecken.js"
seite "$hier/abstecken.html" abstecken.js "$ziel/abstecken.html"
for f in "$hier"/probe/*.js; do
  [ -e "$f" ] || continue
  n="$(basename "$f" .js)"
  mkdir -p "$ziel/probe"
  buendel "planer/probe/$n.js" "$ziel/probe/$n.js"
  sed "s/PROBE/$n/g" "$hier/probe/probe.html" > "$ziel/probe/.$n.html"
  seite "$ziel/probe/.$n.html" "$n.js" "$ziel/probe/$n.html"
  rm "$ziel/probe/.$n.html"
done
cp -r "$hier/beispiele" "$ziel/beispiele"
(cd extra/garten-bilder/dist/gbau/bilder && ls | grep -E '^(moebel-al-|vorlage-carport\.|bau-(weg|platz)-frei-(pflaster|klinker|einfahrt|rasengitter))' | xargs -I{} cp {} "$ziel/beispiele/bilder/") # (naht_bilder.py NEU)
cp -r "$hier/schrift" "$ziel/schrift"
# the short film of the loading screen and a picture of each of its chapters (schau.js, tools/planer/schau_schneiden.py)
if [ -d "$hier/schau" ]; then cp -r "$hier/schau" "$ziel/schau"; fi
# the clips of „So geht's“ (src/grund/zeigen/, tools/planer/zeigen_schneiden.py); the other garden shows the same files
cp -r "$hier/zeigen" "$ziel/zeigen"
# what looks at the pictures of „Ideen“ (docs/planer/ideen.md): its files, and the frame a public board of Pinterest is read in
if [ -d "$hier/blick" ]; then cp -r "$hier/blick" "$ziel/blick"; fi
# the small net that sees where one allotment ends and the next begins (docs/planer/schreber.md)
cp -r "$hier/netz" "$ziel/netz"
cp "$hier/pinnwand.html" "$hier/frei.html" "$hier/manifest.webmanifest" "$ziel/"
cp -r "$hier/symbol" "$ziel/symbol"
# the 3D garden: garten.html and its program (naht.py: what it takes from the other garden's)
if [ -f "$ziel/../index.html" ]; then python3 "$hier/bauen3d.py" "$ziel"; else echo "planer: garten.html left out – no page of the website at $ziel/../index.html (tests.txt: #website)"; fi
rm -f "$ziel"/sprache/kopf*.html
echo "planer: $(find "$ziel" -type f | wc -l) files, $(du -sk "$ziel" | cut -f1) kB → $ziel"

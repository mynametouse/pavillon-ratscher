# feat/garten-bilder: render the library's pictures on GitHub Actions instead of with the chat machine's one browser – a thin wrapper
# round tools/garten/bilder.py, not a check of the page. For one push put lines like these into viz3/extra/garten-bilder/tests.txt
# (each line is a job of its own, they run side by side; arguments of the tool joined with '+'):
#     garten_bilder_rechnen:--art+bau
#     garten_bilder_rechnen:--art+vorlage,gilde
#     garten_bilder_rechnen:--gruppe+sitzen,tisch,schlafen+--art+moebel
# The job (and its artifact) is named after the line cut to 40 signs: what tells two lines apart must come first, else their
# artifacts collide and all but one are lost.
# The pictures come back in the artifact „out“ (out/garten-bilder/<job>/bilder/*.jpg, sheets beside them):
#     gh run download <run> -n out -D /tmp/gb && cp /tmp/gb/garten-bilder/*/bilder/*.jpg viz3/extra/garten-bilder/dist/gbau/bilder/
#     python3 tools/garten/bilder.py --index        # index.json and out/garten-bilder/sheet.jpg – look at it
# Then take the lines out of tests.txt again. Locally the tool is called directly (behind tools/browser_lock.sh).
import os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
port = sys.argv[1]
extra = [a for a in (sys.argv[2].split('+') if len(sys.argv) > 2 else []) if a]
tag = re.sub(r'[^A-Za-z0-9]+', '-', ' '.join(extra)).strip('-') or 'alle'
out = os.path.join(ROOT, 'out', 'garten-bilder', tag)
# the contact sheet needs Pillow (not among the workflow's tools); without it the tool only says so
subprocess.call([sys.executable, '-m', 'pip', 'install', '-q', 'pillow'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
sys.exit(subprocess.call([sys.executable, os.path.join(ROOT, 'tools', 'garten', 'bilder.py'), '--port', port, '--neu',
                          '--ziel', os.path.join(out, 'bilder'), '--out', out] + extra))

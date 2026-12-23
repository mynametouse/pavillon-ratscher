# V25 maschinen: the library's pictures of the machines that have none yet or look different now (viz3/extra/natur-maschinen/bilder_neu.txt), rendered on GitHub
# Actions (tools/garten/bilder.py renders what is missing in viz3/extra/garten-bilder/dist/gbau/bilder) – not a check of the page. The new pictures come back in the artifact „out“
# (out/v25_maschinen_bilder/*.jpg): copy them into that folder, then `python3 tools/garten/bilder.py --index`. An argument is handed to the tool
# (its parts joined with '+'), e.g. v25_maschinen_bilder:--nur+bau-ws-hobel.
import os, shutil, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ZIEL = os.path.join(ROOT, 'viz3', 'extra', 'garten-bilder', 'dist', 'gbau', 'bilder')
port = sys.argv[1]
extra = [a for a in (sys.argv[2].split('+') if len(sys.argv) > 2 else []) if a]
out = os.path.join(ROOT, 'out', 'v25_maschinen_bilder')
os.makedirs(out, exist_ok=True)
# what has changed since its picture was taken: rendered anew (here, in the runner's copy, the old picture goes first)
liste = os.path.join(ROOT, 'viz3', 'extra', 'natur-maschinen', 'bilder_neu.txt')
alt = [z.split('#')[0].strip() for z in open(liste, encoding='utf-8')] if os.path.exists(liste) else []
if not extra and os.environ.get('GITHUB_ACTIONS'):
    for k in filter(None, alt):
        if os.path.exists(os.path.join(ZIEL, k + '.jpg')):
            os.remove(os.path.join(ZIEL, k + '.jpg'))
vor = {f: os.path.getmtime(os.path.join(ZIEL, f)) for f in os.listdir(ZIEL)}
subprocess.call([sys.executable, '-m', 'pip', 'install', '-q', 'pillow'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
rc = subprocess.call([sys.executable, os.path.join(ROOT, 'tools', 'garten', 'bilder.py'), '--port', port, '--out', os.path.join(out, 'lauf')] + extra)
neu = [f for f in os.listdir(ZIEL) if f.endswith('.jpg') and os.path.getmtime(os.path.join(ZIEL, f)) != vor.get(f)]
for f in neu:
    shutil.copy2(os.path.join(ZIEL, f), os.path.join(out, f))
print(f'RESULT v25_maschinen_bilder: {len(neu)}/{len(neu)} ok', flush=True)
sys.exit(0 if neu or rc == 0 else rc)

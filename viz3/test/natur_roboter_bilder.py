# v25-roboter: the library's pictures of the garden's helpers, rendered on GitHub Actions with tools/garten/bilder.py – not a check of the page (as
# natur_aussen_bilder.py). They come back in the artifact „out“ (out/natur_roboter_bilder/*.jpg): copy them into
# viz3/extra/garten-bilder/dist/gbau/bilder, then `python3 tools/garten/bilder.py --index`. Argument: only these ids, joined with '+'.
import os, re, shutil, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ZIEL = os.path.join(ROOT, 'viz3', 'extra', 'garten-bilder', 'dist', 'gbau', 'bilder')
port = sys.argv[1]
ids = [a for a in (sys.argv[2].split('+') if len(sys.argv) > 2 else []) if a]
if not ids:
    t = open(os.path.join(ROOT, 'viz3', 'src', 'gbau', 'gb_mehr_pflege.js'), encoding='utf-8').read()
    ids = ['vs-maeher'] + re.findall(r"^\s+id: '(pf-[a-z-]+)',", t, re.M)
out = os.path.join(ROOT, 'out', 'natur_roboter_bilder')
os.makedirs(out, exist_ok=True)
subprocess.call([sys.executable, '-m', 'pip', 'install', '-q', 'pillow'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print('pictures of', ids, flush=True)
rc = subprocess.call([sys.executable, os.path.join(ROOT, 'tools', 'garten', 'bilder.py'), '--port', port, '--nur', ','.join('bau-' + i for i in ids), '--out', os.path.join(out, 'lauf')])
neu = 0
for i in ids:
    f = os.path.join(ZIEL, f'bau-{i}.jpg')
    if os.path.exists(f):
        shutil.copy2(f, out)
        neu += 1
print(f'RESULT natur_roboter_bilder: {neu}/{len(ids)} ok', flush=True)
sys.exit(0 if neu == len(ids) else rc or 1)

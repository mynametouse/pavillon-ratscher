# natur-haeuser: the library's pictures of the new buildings, rendered on GitHub Actions (tools/garten/bilder.py for the given keys) – not a check of the page.
# The pictures come back in the artifact „out“ (out/natur_haeuser_bilder/bilder/*.jpg): look at them, copy them into viz3/extra/garten-bilder/dist/gbau/bilder,
# then `python3 tools/garten/bilder.py --index`.   natur_haeuser_bilder:bau-jurte+bau-schaeferwagen
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
keys = [k for k in (sys.argv[2] if len(sys.argv) > 2 else 'bau-schaeferwagen+bau-jurte').replace('+', ',').split(',') if k]
OUT = lib.out('natur_haeuser_bilder')
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ck = lib.Checks('natur_haeuser_bilder')
r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'garten', 'bilder.py'), '--port', port, '--nur', ','.join(keys), '--ziel', os.path.join(OUT, 'bilder'), '--out', OUT])
da = [k for k in keys if os.path.exists(os.path.join(OUT, 'bilder', k + '.jpg'))]
ck('a picture for every building', len(da) == len(keys), [r.returncode, [k for k in keys if k not in da]])
ck.done()

# natur-wege: the card pictures of the free forms, rendered on GitHub Actions (this machine is shared) – tools/garten/bilder.py for the given keys into
# out/natur_wege_bilder/bilder/, to be copied to viz3/extra/garten-bilder/dist/gbau/bilder/ after looking at them (then bilder.py --index).
#   python3 viz3/test/run.py --port 9201 --serve natur_wege_bilder            (others: natur_wege_bilder:bau-hecke-frei+bau-zaun-frei)
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
WEGE = ['bau-weg-frei'] + ['bau-weg-frei-' + k for k in ('kies', 'kies-stein', 'mulch', 'platten', 'tritt', 'splitt', 'bohlen', 'gras')]
keys = [k for k in (sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',') if k] or WEGE
OUT = lib.out('natur_wege_bilder')
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ck = lib.Checks('natur_wege_bilder')
r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'garten', 'bilder.py'), '--port', port, '--nur', ','.join(keys), '--ziel', os.path.join(OUT, 'bilder'), '--out', OUT])
da = [k for k in keys if os.path.exists(os.path.join(OUT, 'bilder', k + '.jpg'))]
ck('a picture for every card', len(da) == len(keys), [r.returncode, [k for k in keys if k not in da]])
ck.done()

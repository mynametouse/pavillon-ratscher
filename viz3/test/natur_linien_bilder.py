# natur-linien: the card pictures of the hedges, fences and walls along a curve, rendered on GitHub Actions (the chat machine is shared) – tools/garten/bilder.py
# for these keys into out/natur_linien_bilder/bilder/, to be copied to viz3/extra/garten-bilder/dist/gbau/bilder/ after looking at them (then bilder.py --index).
#   python3 viz3/test/run.py --port 9203 --serve natur_linien_bilder            (one type: natur_linien_bilder:mauer-frei)
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
NUR = [k for k in (sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',') if k]
OUT = lib.out('natur_linien_bilder')
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ck = lib.Checks('natur_linien_bilder')
# the types that are drawn as a line and stand on the shelf of hedges and fences (gbau/gb_linie.js), and their cards
T = json.loads(subprocess.run(['node', '--no-warnings', '--input-type=module', '-e',
    "const { GBKAT } = await import(process.argv[1]); console.log(JSON.stringify(GBKAT.TYPEN.filter(t => t.frei === 'linie' && t.gruppe === 'Hecken und Zäune').map(t => [t.id, (t.karten || []).map(k => k.id)])))",
    os.path.join(ROOT, 'viz3', 'src', 'gbau', 'gb_katalog.js')], capture_output=True, text=True, check=True).stdout)
keys = [k for t, L in T if not NUR or t in NUR for k in ['bau-' + t] + ['bau-' + t + '-' + c for c in L]]
r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'garten', 'bilder.py'), '--port', port, '--nur', ','.join(keys), '--ziel', os.path.join(OUT, 'bilder'), '--out', OUT, '--gross'])
da = [k for k in keys if os.path.exists(os.path.join(OUT, 'bilder', k + '.jpg'))]
ck('a picture for every card', len(da) == len(keys), [r.returncode, [k for k in keys if k not in da]])
ck.done()

# the general garden planner: how long links get with what the real open services tell about a place (docs/planer/daten.md, docs/planer/teilen.md). Only to measure, on demand: the
# services are asked for some public squares and parks, so this does not stand in a tests.txt for good. On GitHub, where the network is open; the numbers are notices of the run
# (gh api …/check-runs/<job>/annotations).
#   python3 viz3/test/run.py --serve planer_teilen_netz          some of the places: planer_teilen_netz:weimar,britz          without a network: planer_teilen_netz:muster (made up)
import sys, os, json, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
# parks with their links, to try things with; squares amid houses only with their numbers
ORTE = {
    'sanssouci': (52.4037, 13.0386, True), 'hofgarten': (48.1431, 11.5797, True),
    'kollwitzplatz': (52.5363, 13.4176, False), 'rothenburg': (49.3770, 10.1787, False), 'weimar': (50.9795, 11.3301, False), 'luebars': (52.6148, 13.3533, False),
    'mexikoplatz': (52.4369, 13.2321, False), 'britz': (52.4487, 13.4500, False),
}
orte = sys.argv[2].split(',') if len(sys.argv) > 2 else list(ORTE)
OUT = lib.out('planer_teilen_netz'); ck = lib.Checks('planer_teilen_netz'); errs = []
def notizen(text):
    print('note', text, flush=True)
    if not os.environ.get('GITHUB_ACTIONS'): return
    # (run.py keeps what a test prints in a file; a notice has to reach the runner's own output, ten of them, each up to 4096 letters)
    with open(f'/proc/{os.getppid()}/fd/1', 'w') as f:
        for i in range(0, min(len(text), 39000), 3900): f.write(f'::notice title=Links {i // 3900}::' + text[i:i + 3900].replace('%', '%25').replace('\n', '%0A') + '\n')
SEITE = 'planer'
if not os.path.exists(os.path.join(ROOT, 'viz3/src/grund/daten/daten.js')):
    # what asks the services is still on a branch of its own: only for this run
    for c in (['git', 'fetch', '-q', '--depth', '1', 'origin', 'planer/daten'], ['git', 'checkout', '-q', 'FETCH_HEAD', '--', 'viz3/src/grund/daten', 'viz3/planer/probe/daten.js']):
        subprocess.run(c, cwd=ROOT, check=True)
    SEITE = 'planer_netz'; subprocess.run(['bash', 'viz3/planer/bauen.sh', 'viz3/dist/' + SEITE], cwd=ROOT, check=True)
raus, links = [], []
with lib.browser() as b:
    # (the test server's page may only speak to itself: bypass_csp lets it ask the services, as the published page does)
    pg = b.new_context(bypass_csp=True, viewport={'width': 1280, 'height': 631}).new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    for o in orte:
        lat, lon, mit = ORTE.get(o, (0, 0, True))
        pg.goto(f'http://localhost:{port}/{SEITE}/probe/daten.html?' + (f'lat={lat}&lon={lon}' if o in ORTE else 'ort=muster'), wait_until='load')
        try: pg.wait_for_function('window.PROBE_FERTIG', timeout=90000)
        except Exception as e: raus.append(o + ' nicht fertig in 90 s'); continue
        p = pg.evaluate('window.PROBE && window.PROBE.paket || null')
        if not p: raus.append(o + ' ohne Paket'); continue
        d = os.path.join(OUT, o + '.json')
        with open(d, 'w') as f: json.dump(p, f, ensure_ascii=False, separators=(',', ':'))
        pg.screenshot(path=os.path.join(OUT, o + '.png'))
        r = subprocess.run(['node', '--no-warnings', 'viz3/extra/planer-teilen/messen.mjs', d] + (['--link'] if mit else []), cwd=ROOT, capture_output=True, text=True)
        try: m = json.loads(r.stdout)
        except ValueError: raus.append(o + ' ' + (r.stderr or r.stdout)[:500]); ck(f'{o}: measured', False, r.stderr[:300]); continue
        if m.get('b'): links.append((o, m.pop('b')))
        raus.append(json.dumps(m, ensure_ascii=False, separators=(',', ':')))
        ck(f'{o}: a link under 8000 letters that can be read back', m.get('gelesen') == 'gut' and m['link'] <= 8000, m)
notizen('\n'.join(raus + [f'{o} {l}' for o, l in links]))
ck.errors(errs); ck.done()

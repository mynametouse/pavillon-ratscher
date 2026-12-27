# the general garden planner: the invented properties of viz3/planer/beispiele/ as drawings from above (…/planer/probe/paket.html, viz3/planer/probe/paket.js). The page needs
# nothing but its own files and touches nothing of Falko's garden (window.GP_WACHE stays empty).
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_paket
import sys, os, json, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_paket'); ck = lib.Checks('planer_paket'); errs = []; fehlt = []
namen = sorted(os.path.basename(f)[:-5] for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'planer', 'beispiele', '*.json')))
with lib.browser() as b:
    pg = b.new_page(viewport={'width': 1280, 'height': 631})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.on('response', lambda r: fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
    for n in namen:
        pg.goto(f'http://localhost:{port}/planer/probe/paket.html?b={n}', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=15000)
        farben = pg.evaluate("(() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 400) s.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); return s.size; })()")
        ck(f'{n}: drawn', farben > 12, farben)
        ck(f'{n}: nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
        pg.screenshot(path=os.path.join(OUT, n + '.png'))
    ck('nothing is missing', not fehlt, json.dumps(fehlt[:6]))
    ck.errors(errs); ck.done()

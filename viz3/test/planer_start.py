# the general garden planner (docs/planer/START.md, viz3/planer/): its page opens below the website's own files (viz3/dist/planer/), nothing is missing, and it leaves
# alone what belongs to Falko's own garden: both pages share one address and so one browser store (keys pav-…).
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_start
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_start'); ck = lib.Checks('planer_start'); errs = []; fehlt = []
with lib.browser() as b:
    pg = b.new_page(viewport={'width': 1280, 'height': 631})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.on('response', lambda r: fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
    # what Falko has kept for his own garden, before the planner opens
    pg.goto(f'http://localhost:{port}/planer/leer.txt'); pg.evaluate("localStorage.setItem('pav-probe', 'Ratscher')"); fehlt.clear(); errs.clear()
    vorher = pg.evaluate("JSON.stringify(Object.entries(localStorage).sort())")
    pg.goto(f'http://localhost:{port}/planer/index.html', wait_until='load'); pg.wait_for_timeout(1500)
    ck('the page opens and says what it is', 'Gartenplaner' in pg.title() and len(pg.inner_text('body')) > 40, pg.title())
    ck('nothing is missing', not fehlt, json.dumps(fehlt[:6]))
    nach = pg.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('pav-')).sort())")
    ck('nothing of Falko\'s own garden is touched', nach == vorher, nach[:300])
    ck('nothing to roll sideways at 1280 × 631', pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    pg.screenshot(path=os.path.join(OUT, 'start.png'))
    ck.errors(errs); ck.done()

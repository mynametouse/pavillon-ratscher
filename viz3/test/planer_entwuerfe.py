# the shelf „Gärten“ of the 3D garden on an invented property (src/grund/entwuerfe/entw_muster.js, the L with a pond): every card gets the plan of its garden on this plot, a
# click lays it out, and no adviser has anything against it – one of the eleven gardens and one of the eight styles. ENTW_ORT=steil (reihe, hof, klein): another property.
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_entwuerfe
import sys, os, json, time, subprocess
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import lib
from planer_bild import bild as foto
port = sys.argv[1]
ORT = os.environ.get('ENTW_ORT', 'teich')
OUT = lib.out('planer_entwuerfe'); ck = lib.Checks('planer_entwuerfe'); errs = []
PAKET = subprocess.run(['node', '--input-type=module', '-e', "import { ENTWMUSTER } from './src/grund/entwuerfe/entw_muster.js'; console.log(JSON.stringify(ENTWMUSTER.ORTE[process.argv[1]].paket()))", ORT],
                       cwd=os.path.join(HIER, '..'), capture_output=True, text=True, check=True).stdout
KARTEN = "[...document.querySelectorAll('.gg-card')].map(k => ({ t: k.innerText.replace(/\\s+/g, ' ').trim(), n: k.querySelectorAll('svg *').length || (k.querySelector('img') || {}).naturalWidth || 0 }))"  # (n: the leaves of its plan; the gardens of planer_vorschlaege.py bring it as a picture)
WARNT = "[...GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.k + ': ' + w.text), ...GPLAN.warnings.filter(w => w.level === 'warn').map(w => w.key + ': ' + w.text)]"
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=PAKET, content_type='application/json'))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='load')
    pg.wait_for_function('window.PAV_LOADED', timeout=120000)
    pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000)
    def warte(js, s=150):
        t = time.time()
        while time.time() - t < s:
            if pg.evaluate(js): return round(time.time() - t, 1)
            pg.wait_for_timeout(400)
        return None
    # nobody has touched anything: the plans come by themselves
    t = warte("document.querySelectorAll('.gg-card').length > 10 && [...document.querySelectorAll('.gg-card')].every(k => /€/.test(k.innerText))")
    K = pg.evaluate(KARTEN)
    ck('every garden is drawn on this plot, beside the page', t is not None and all(k['n'] > 30 for k in K), f'{len(K)} cards after {t} s: ' + ' | '.join(k['t'] for k in K)[:300])
    ck('nothing on the cards belongs to another garden', not any(w in json.dumps(K, ensure_ascii=False) for w in ('Bach', 'undefined', 'NaN')), '')
    foto(pg, OUT, f'{ORT}-regal')
    def lege(name):
        pg.evaluate('window.VOR = JSON.stringify(GBAU.state.items)')
        pg.evaluate("n => { const k = [...document.querySelectorAll('.gg-card')].find(k => k.innerText.trim().startsWith(n)); const b = k.querySelector('button') || k; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.click(); }", name)
        t = warte("!GGIDEEN.laeuft && GBAU.state.items.length > 8 && JSON.stringify(GBAU.state.items) !== window.VOR && !(window.GB3D && GB3D.steigt())", 60)
        pg.wait_for_timeout(2500)
        w = pg.evaluate(WARNT)
        ck(f'{name}: lies there, no adviser warns', t is not None and not w, f"{pg.evaluate('GBAU.state.items.length')} things after {t} s; " + ' | '.join(w)[:500])
        foto(pg, OUT, f'{ORT}-{name.lower()}')
    lege('Rosengarten')
    # the library is awake since the click: now the eight styles
    t = warte("GGIDEEN.regal.stileFertig")
    K = pg.evaluate(KARTEN)
    ck('the eight styles come after them', t is not None and len(K) >= 19, f'{len(K)} cards after {t} s')
    lege('Landhausgarten')
    ck('the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
    ck.errors(errs, ['404']); ctx.close()
ck.done()

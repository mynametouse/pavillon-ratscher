# the adviser of the 3D garden speaks the law of the state the garden lies in (viz3/planer/naht_klima.py, src/grund/klima/ortsrecht.js): hedge, garden house, tree.
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_klima_3d
import sys, os, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_bild import bild as foto
port = sys.argv[1]
OUT = lib.out('planer_klima_3d'); ck = lib.Checks('planer_klima_3d'); errs = []
SAG = "() => GBAU.warnings.map(w => [w.lvl, w.k, w.text + ' ' + w.grund])"
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=l-form&gg&novoegel', wait_until='load')
    pg.wait_for_function('window.PAV_LOADED', timeout=120000)
    pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000)
    # Bavaria (the example's own state): a high hedge one metre from the western border, a sauna two and a half
    pg.evaluate("GBAU.add('hecke', -16.7, 0, { az: 0, o: { w: 4, h: 2.4 } }); GBAU.add('sauna', -14.2, 11, { az: 90 })")
    def sagt(k, wort=''):  # the adviser thinks a moment after a change: waits for this word, at most 8 s
        for _ in range(32):
            w = next((w for w in pg.evaluate(SAG) if w[1] == k), ['', k, 'nothing said about it'])
            if wort and wort in w[2] or not wort and not w[0]: break
            pg.wait_for_timeout(250)
        return w
    h = sagt('hecke-grenze', 'in Bayern'); ck('Bavaria: a hedge over two metres keeps two metres', h[0] == 'warn' and 'in Bayern' in h[2] and '2 m' in h[2] and 'AGBGB' in h[2], h[2])
    s = sagt('grenze-3m', 'Bayern'); ck('Bavaria: a sauna has a stove, so three metres', s[0] == 'warn' and '3 m Abstand' in s[2] and 'BayBO' in s[2], s[2])
    g = sagt('aussenbereich', 'Bayern'); ck('Bavaria: this sauna needs no permit in the village', g[0] == 'gut' and '75 m³' in g[2] and 'Bauamt' in g[2], g[2])
    alles = json.dumps(pg.evaluate(SAG), ensure_ascii=False); ck('nobody speaks of Thuringia', not re.search('Thüring|Hildburghausen|undefined|NaN', alles), alles[:400])
    pg.locator('[data-gg=hinweise]').first.dispatch_event('click'); pg.wait_for_timeout(500); foto(pg, OUT, 'bayern')
    # the same things in another state: the packet says where
    pg.evaluate("GRUNDSTUECK.ort.bundesland = 'BW'; GBAU.add('hecke', 0, -8, { az: 0, o: { w: 2, h: 1 } })")
    h = sagt('hecke-grenze', 'in Baden'); ck('Baden-Württemberg: its own number for the same hedge', h[0] == 'warn' and '1,1 m' in h[2] and 'NRG' in h[2], h[2])
    pg.evaluate("GRUNDSTUECK.ort.bundesland = 'HH'; GBAU.remove ? GBAU.remove(GBAU.state.items.at(-1).id) : 0; GBAU.add('hecke', 0, -8, { az: 0, o: { w: 2, h: 1 } })")
    h = sagt('hecke-grenze'); ck('Hamburg has no such law: no word about the hedge', h[0] == '', h[2][:300])
    pg.evaluate("GRUNDSTUECK.ort.bundesland = 'BY'")
    # a tree
    pg.evaluate('GPLAN.loadData()'); pg.wait_for_function('GPLAN.data.db', timeout=60000)
    pg.evaluate("GPLAN.add('rotbuche', -16.6, -6)")
    pg.wait_for_function("GPLAN.warnings.some(w => w.key === 'grenze')", timeout=60000)
    w = pg.evaluate("GPLAN.warnings.filter(w => w.key === 'grenze').map(w => w.text + ' ' + w.why)"); ck('Bavaria: a beech keeps two metres', len(w) == 1 and 'in Bayern mindestens 2,0 m' in w[0] and 'AGBGB' in w[0] and 'ThürNRG' not in w[0], json.dumps(w, ensure_ascii=False)[:400])
    ck('the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
    ck.errors(errs, ['404']); ctx.close()
ck.done()

# the plants of the 3D garden, seen from where it lies (viz3/planer/naht_klima.py, src/grund/klima/standort*.js): the shelf, the three questions about the soil, the adviser,
# and the sixty species of arten_neu.js drawn in 3D.
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_klima_pflanzen
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_klima_pflanzen'); ck = lib.Checks('planer_klima_pflanzen'); errs = []
KARTEN = "[...document.querySelectorAll('#ggbib .gg-card')]"
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); E = pg.evaluate
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg', wait_until='load')
    pg.wait_for_function('window.PAV_LOADED', timeout=120000)
    pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000)
    def tu(s, bis=None, welcher='first'):  # a click, then what is to be there after it (the shelf draws itself with the next picture, and that may take seconds)
        getattr(pg.locator(s), welcher).dispatch_event('click')
        if not bis: return pg.wait_for_timeout(350)
        try: pg.wait_for_function(bis, timeout=20000)
        except Exception: pass  # (the check behind it tells)
    KOPF = "(document.querySelector('.gp-so') || {}).innerText || ''"
    # ---- the shelf ----
    E('GPLAN.loadData()'); pg.wait_for_function('GPLAN.data.db', timeout=20000)
    tu('#ggbib .gg-regale [data-fach=pflanzen]', KOPF)
    n = E('GPLAN.data.db.list.length'); ck('sixty species more', n == 197 and E("GPLAN.data.db.byId.has('birke')"), n)
    kopf = E(KOPF); ck('the head tells climate and soil', all(w in kopf for w in ['Winterhärtezone 7b', 'Sandboden', 'passen']), kopf)
    s = E(KARTEN + ".map(k => (k.querySelector('.gp-pa') || {}).className || '')"); ck('every card has its sign', len(s) > 8 and sum(1 for x in s if x) >= len(s) - 1, s[:12])
    tu('#ggbib .gg-liste [data-gruppe=Blumen]', '!document.querySelector(".gp-so") && !!document.querySelector(".gp-so-z")'); s = E("[...document.querySelectorAll('#ggbib .gg-card .gp-pa')].filter(k => k.offsetParent).map(k => k.textContent)"); r = ['passt', 'knapp', 'passt nicht']
    ck('what suits comes first', len(s) > 8 and s == sorted(s, key=r.index), s)
    pg.wait_for_timeout(700); pg.screenshot(path=os.path.join(OUT, 'regal.png'))
    E("document.querySelector('#ggbib .gg-liste .gg-card').scrollIntoView({ block: 'end' })"); neu = E("GPLAN.data.db.list.slice(-60).map(p => p.name)")
    b = E("[...document.querySelectorAll('#ggbib .gg-card')].filter(k => k.offsetParent).map(k => [k.querySelector('b').textContent, !!k.querySelector('.gg-bild svg, .gg-bild img')])"); ck('a new species has a picture, too', any(x[0] in neu for x in b) and all(x[1] for x in b), [x for x in b if not x[1]][:6])
    tu('[data-so=ja]', 'document.querySelector("[data-so=ja]").getAttribute("aria-pressed") === "true"'); s = E("[...document.querySelectorAll('#ggbib .gg-card .gp-pa')].map(k => k.textContent)"); ck('only what suits', len(s) > 8 and set(s) == {'passt'}, sorted(set(s)))
    tu('[data-so=ja]', 'document.querySelector("[data-so=ja]").getAttribute("aria-pressed") === "false"')
    # ---- the soil: three questions ----
    tu('#ggbib .gg-liste [data-gruppe=Blumen]', KOPF)  # (back to the groups: there is the head again)
    tu('[data-so=boden]', f"({KOPF}).includes('Frage 1 von 3')"); ck('the first question', 'Frage 1 von 3' in E(KOPF))
    pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(OUT, 'frage.png'))
    for i, a in enumerate(['haelt', 'immer']): tu(f'[data-so="a:{a}"]', f"({KOPF}).includes('Frage {i + 2} von 3')")
    tu('.gp-so-a [data-so]', f"!/Frage \\d/.test({KOPF})", 'last')
    kopf = E(KOPF); art = E('GRUNDSTUECK.boden.art')
    ck('… and the garden has another soil', art in ('ton', 'lehm') and 'boden.' in kopf, [art, kopf])
    ck('it stays with the garden, under its own name', E("Object.keys(localStorage).filter(k => /boden-v1$/.test(k))") == ['gp-beispiel-eben-boden-v1'], E("Object.keys(localStorage).filter(k => /boden/.test(k))"))
    # ---- the adviser, and the card of a chosen plant ----
    E("GPLAN.add('rosmarin', 2, -4)"); pg.wait_for_function("GPLAN.warnings.some(w => w.key === 'frost')", timeout=8000)
    w = E("GPLAN.warnings.map(w => w.text + ' ' + w.why)"); ck('rosemary freezes here', any('Rosmarin: Verträgt nur bis −8 °C' in x and 'Winterhärtezone 7b' in x for x in w), w)
    ck('nobody speaks of the valley', not any(x in ' '.join(w) for x in ['Auenlehm', 'im Tal', 'Im Tal', 'undefined', 'NaN']), w)
    # ---- the new species in 3D ----
    neu = E("GPLAN.data.db.list.slice(-60).map(p => p.id)")
    E("L => L.forEach((id, i) => GPLAN.add(id, -9 + (i % 10) * 2, -9 + Math.floor(i / 10) * 3))", neu); E("GBAU.view('3d')"); pg.wait_for_timeout(2500)
    ck('all sixty stand in the garden', E('GPLAN.items ? GPLAN.items.length : GPLAN.state.items.length') >= 61, E('Object.keys(GPLAN).join(" ")')[:600])
    t = E("(document.querySelector('#ggeig .gp-pa-s, .gg-eig .gp-pa-s, .gp-pa-s') || {}).textContent || ''"); ck('the card of the chosen plant tells whether it suits', t.startswith('Passt hier'), t)
    pg.screenshot(path=os.path.join(OUT, 'garten.png'))
    ck('the guard had nothing to stop', E('GP_WACHE.verstoesse.length') == 0)
    ck.errors(errs, ['404']); ctx.close()
ck.done()

# the general garden planner: a garden planned in 3D, sent as a link, opened by a friend in another browser – the whole way (src/grund/ablage/teilen_fenster.js, planer/laden.js).
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_teilen_3d          (needs the website's pictures and models: tests.txt, #website)
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_bild import bild as foto
port = sys.argv[1]
OUT = lib.out('planer_teilen_3d'); ck = lib.Checks('planer_teilen_3d'); errs = []
def bild(pg, name): foto(pg, OUT, name)
def seite(b, **kw):
    pg = b.new_context(viewport={'width': 1280, 'height': 631}, **kw).new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); return pg
def drin(pg):
    pg.wait_for_url('**/garten.html?g=*', timeout=30000); pg.wait_for_function('window.PAV_LOADED', timeout=60000)
    pg.goto(pg.url + '&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=60000); pg.wait_for_timeout(1200)

with lib.browser() as b:
    pg = seite(b, permissions=['clipboard-read', 'clipboard-write']); pg.goto(f'http://localhost:{port}/planer/'); pg.click('.gp-beispiel[data-b=hang] .gp-auf', timeout=20000); drin(pg)
    pg.evaluate("(() => { const [x, y] = SITE.start.pos; GBAU.add('gartenbank', x, y, 0); })()"); pg.wait_for_timeout(700)
    pg.click('[data-entw=A]'); pg.click('[data-akt=teilen]'); pg.wait_for_selector('dialog[open] [data-tu=link]:not([disabled])'); pg.wait_for_timeout(300); bild(pg, '1-teilen')
    ck('„Garten teilen“ opens the window with link and file over the garden', 'Garten am Hang' in pg.inner_text('dialog[open]') and pg.locator('dialog[open] .gp-knopf').count() == 2, pg.inner_text('dialog[open]'))
    pg.click('dialog[open] [data-tu=link]'); pg.wait_for_selector('.gp-meldung'); bild(pg, '2-kopiert'); link = pg.evaluate('navigator.clipboard.readText()')
    ck('the link leads to the first page of the planner', link.startswith(f'http://localhost:{port}/planer/#garten=1.') and len(link) < 3200, f'{len(link)} {link[:70]}') # (2 900 letters since the neighbours have trees, 28.12.2026)
    ck('nothing of the other garden in the store', pg.evaluate("Object.keys(localStorage).every(k => k.startsWith('gp-')) && GP_WACHE.verstoesse.length === 0"), pg.evaluate("Object.keys(localStorage).filter(k => !k.startsWith('gp-'))"))
    pg.goto(link); pg.wait_for_selector('dialog.gp-gast[open]', timeout=20000); ck('who opens his own link has this garden already', 'Du hast ihn schon' in pg.inner_text('dialog[open]'), pg.inner_text('dialog[open]')); pg.context.close()

    pg = seite(b); pg.goto(link); pg.wait_for_selector('dialog.gp-gast[open]', timeout=20000); bild(pg, '3-der-link-beim-freund')
    ck('the friend sees what is planned before he opens it: the bench in the drawing', 'neu-ding' in pg.evaluate("decodeURIComponent(document.querySelector('dialog.gp-gast .gp-plan img').src)"))
    pg.keyboard.press('Enter'); pg.wait_for_url('**/garten.html?g=*', timeout=30000); pg.wait_for_function('window.PAV_LOADED', timeout=60000)
    erst = pg.evaluate('GGTEILEN.gast'); drin(pg); bild(pg, '3-beim-freund'); ck('… he has come to look: no welcome stands before it the first time', erst is True and pg.evaluate('GGTEILEN.gast') is False, erst)
    ck('the friend stands in the same garden, the bench is there', pg.evaluate("GRUNDSTUECK.name") == 'Garten am Hang' and pg.evaluate("GBAU.state.items.map(i => i.typ).join()") == 'gartenbank', pg.evaluate('JSON.stringify(GBAU.state.items)')[:300])
    pg.goto(f'http://localhost:{port}/planer/'); pg.wait_for_selector('.gp-blatt', timeout=20000); ck('… and it lies among his gardens', pg.locator('.gp-blatt').count() == 1)
    KARTE = "(() => { const i = document.querySelector('.gp-blatt .gp-plan img'); return i ? decodeURIComponent(i.src) : ''; })()"
    try: pg.wait_for_function(KARTE + ".includes('neu-ding')", timeout=10000)
    except Exception: pass
    bild(pg, '4-seine-gaerten'); ck('… its card shows what is planned: the bench', 'neu-ding' in pg.evaluate(KARTE), pg.evaluate(KARTE)[:200])
    ck('nothing of the other garden in his store', pg.evaluate("Object.keys(localStorage).every(k => k.startsWith('gp-')) && GP_WACHE.verstoesse.length === 0")); pg.context.close()

    # what one reads where there is no garden to show (planer/laden.js halte): never the bar of the loading page for ever
    FENSTER = '.gp-ueber dialog[open]'
    pg = seite(b); pg.goto(f'http://localhost:{port}/planer/garten.html?g=g-woanders'); pg.wait_for_selector(FENSTER, timeout=20000); bild(pg, '5-nur-die-adresse')
    ck('who got the address of a garden instead of its link reads what to do', 'Garten teilen' in pg.inner_text(FENSTER) and not pg.is_visible('#lb-bar'), pg.inner_text(FENSTER))
    ck('… and can read it: dark on light', pg.evaluate("getComputedStyle(document.querySelector('.gp-ueber dialog[open] p')).color.match(/\\d+/g).every(v => +v < 120)"))
    pg.keyboard.press('Enter'); pg.wait_for_selector('.gp-beispiel', timeout=20000); ck('… one key and he is at his gardens', pg.url.endswith('/planer/'), pg.url); pg.context.close()
    pg = b.new_context(viewport={'width': 1280, 'height': 631}).new_page()
    pg.add_init_script("{ const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }")
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang'); pg.wait_for_selector('.o3 h2', timeout=40000); t = pg.inner_text('.o3')
    ck('a browser that draws no 3D says so, and what helps', all(w in t for w in ('kein 3D-Bild', 'Grafikbeschleunigung', 'Meine Gärten')) and pg.locator('.o3 [data-o3=nochmal]').count() == 1 and pg.locator(FENSTER).count() == 0, t); pg.context.close()
    ck.errors(errs); ck.done()

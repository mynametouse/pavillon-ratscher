# the general garden planner where the browser or the network does not play along: a store that is full, one that is closed, the same garden in two windows, reloaded in
# the moment after a change, the way back, no connection
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_technik        one part only: planer_technik:ablage, :fenster
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = sys.argv[2:] or ['ablage', 'fenster']
OUT = lib.out('planer_technik'); ck = lib.Checks('planer_technik'); errs = []; U = f'http://localhost:{port}/planer/'
# everything the store takes is taken, the welcome has been seen before
VOLL = """try { if (!sessionStorage.voll) { sessionStorage.voll = 1; localStorage.setItem('gp-willkommen', '1'); let n = 131072, i = 0;
  while (n > 64) try { localStorage.setItem('gp-fuell-' + i++, 'x'.repeat(n)); } catch (e) { n = n / 2 | 0; } } } catch (e) {}"""
ZU = "for (const k of ['localStorage', 'indexedDB']) Object.defineProperty(window, k, { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } });"
def seite(b, js=''):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); M.route(ctx); ctx.add_init_script(js) if js else None; pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); return ctx, pg
def drin(pg):
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.GGNEU", timeout=150000); pg.wait_for_timeout(800)
    # (only windows and stores are looked at from here on: nothing has to be drawn any more)
    pg.evaluate("() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; }")
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
def pflanz(pg, typ='gartenbank', x=1, y=3): return pg.evaluate("([t, x, y]) => { GBAU.mehrere(add => add({ typ: t, x, y, az: 180, o: {} })); return GBAU.state.items.length; }", [typ, x, y])
def sagt(pg, wort, s=45): # (as long as a machine without a graphics card may take to get to it; it is over as soon as the words are there)
    for _ in range(s * 4):
        t = pg.evaluate("document.body.innerText")
        if wort in t: return True
        pg.wait_for_timeout(250)
    return False
typen = "GBAU.state.items.map(i => i.typ).join()"

with lib.browser() as b:
    if 'ablage' in nur:
        ctx, pg = seite(b, VOLL); pg.goto(U + 'garten.html?beispiel=eben&gg&novoegel', wait_until='commit')
        try: drin(pg); auf = True
        except Exception as e: auf = False; errs.append(str(e)[:200])
        ck('a full store: the garden opens all the same', auf, pg.evaluate("document.body.innerText")[:300])
        if auf: ck('… one can plan in it, and it says that nothing is kept here', pflanz(pg) == 1 and sagt(pg, 'hebt den Plan gerade nicht auf'), pg.evaluate("JSON.stringify(SAVE.problems.slice(-2))"))
        # (the hint that comes by itself 2.5 s after the start used to take its place at once, core/meldung.js)
        if auf: pg.wait_for_timeout(3000); ck('… and no hint pushes that away', sagt(pg, 'hebt den Plan gerade nicht auf', 1), pg.evaluate("document.getElementById('toast').innerText"))
        ctx.close()
        ctx, pg = seite(b, ZU); pg.goto(U); pg.wait_for_selector('.gp-beispiel .gp-auf', timeout=20000)
        ck('a closed store: the first page stands and says that nothing is kept', sagt(pg, 'hebt hier nichts auf'), pg.evaluate("document.body.innerText")[:300])
        pg.goto(U + 'garten.html?beispiel=eben&gg&novoegel', wait_until='commit')
        try: drin(pg); auf = True
        except Exception as e: auf = False; errs.append(str(e)[:200])
        ck('… and the garden opens, one can plan in it', auf and pflanz(pg) == 1, pg.evaluate("document.body.innerText")[:300]); ctx.close()
    if 'fenster' in nur:
        ctx, pg = seite(b); pg.goto(U); pg.wait_for_selector('.gp-beispiel .gp-auf', timeout=20000); pg.locator('.gp-beispiel[data-b=hang] .gp-auf').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000)
        pg.goto(pg.url + '&gg&novoegel', wait_until='commit'); drin(pg); id = pg.evaluate('GRUNDSTUECK.id'); pflanz(pg); pg.wait_for_function('window.PLANER_GESICHERT', timeout=30000)
        # the shelf in a second window: the garden gets another name while it stands open in 3D
        # (the examples under it come late, as with a slow connection: the page is drawn once more for them, and that must not take the field away while somebody types)
        zwei = ctx.new_page(); spaet = []; zwei.route('**/beispiele/*.json', lambda r: spaet.append(r)); zwei.goto(U); blatt = f'.gp-blatt[data-id="{id}"]'; zwei.wait_for_selector(blatt, timeout=20000)
        zwei.click(blatt + ' .gp-mehr'); zwei.get_by_text('Umbenennen', exact=True).first.click(); zwei.wait_for_timeout(200); zwei.keyboard.press('Control+A'); zwei.keyboard.type('Hang')
        n = len(spaet); [r.continue_() for r in spaet]; zwei.unroute('**/beispiele/*.json'); zwei.wait_for_timeout(1500); zwei.keyboard.type('wiese'); zwei.keyboard.press('Enter'); zwei.wait_for_timeout(600)
        ck('renamed on the shelf', n > 0 and 'Hangwiese' in zwei.inner_text(blatt), f'{n} {zwei.inner_text(blatt)}'); ck('… and the examples that came meanwhile are shown after it', zwei.locator('.gp-beispiel').count() == n, zwei.locator('.gp-beispiel').count())
        pg.bring_to_front(); s0 = pg.evaluate('window.PLANER_GESICHERT || 0'); n = pflanz(pg, 'sandkasten', 2, 6); pg.wait_for_function('s => (window.PLANER_GESICHERT || 0) !== s', arg=s0, timeout=30000)
        zwei.bring_to_front(); zwei.reload(); zwei.wait_for_selector(blatt, timeout=20000); zwei.wait_for_timeout(500)
        ck('planned on in 3D: the new name stays', 'Hangwiese' in zwei.inner_text(blatt), zwei.inner_text(blatt)); zwei.close()
        # reloaded in the same moment as the change
        pg.evaluate("GBAU.mehrere(add => add({ typ: 'gartenbank', x: -2, y: 4, az: 90, o: {} }))"); pg.reload(wait_until='commit'); drin(pg)
        ck('reloaded in the moment after a change: everything is there', pg.evaluate(typen) == 'gartenbank,sandkasten,gartenbank', pg.evaluate(typen))
        ck('… under its new name', pg.title() == 'Hangwiese', pg.title())
        pg.goto(U); pg.wait_for_selector(blatt, timeout=20000); pg.go_back(wait_until='commit'); drin(pg); ck('to the shelf and back with the key of the browser', pg.evaluate(typen).count(',') == 2, pg.url)
        # the connection goes while one plans
        ctx.set_offline(True); pg.wait_for_timeout(300); n = pflanz(pg, 'gartenbank', 3, 3); s0 = pg.evaluate('window.PLANER_GESICHERT || 0')
        for f in ('Ecken', 'Pflanzen', 'Dinge', 'Heute'): pg.evaluate("t => [...document.querySelectorAll('#ggbib button')].find(b => b.innerText.trim() === t && b.getClientRects().length).click()", f); pg.wait_for_timeout(250)
        pg.wait_for_function('s => (window.PLANER_GESICHERT || 0) !== s', arg=s0, timeout=30000); ck('without a connection one plans on, and it is kept', n == 4 and pg.evaluate('SAVE.problems.length') == 0, pg.evaluate('JSON.stringify(SAVE.problems)')[:300])
        ctx.set_offline(False); ck('nothing of the other garden in the store', pg.evaluate("Object.keys(localStorage).filter(k => !k.startsWith('gp-')).length") == 0 and pg.evaluate('GP_WACHE.verstoesse.length') == 0); ctx.close()
ck.errors([e for e in errs if 'Access is denied' not in e]); ck.done()

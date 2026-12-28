# the garden at the main address (src/grund/ablage/zurueck.js, docs/planer/von-falko.md F1, F4): who opens the planner out of its main menu (…/planer/?von=ratscher) finds that garden
# as the first card of „Meine Gärten“, with its picture, and a line that leads back in the menu of the 3D garden – from then on in this browser, in every tab; the word leaves the
# address at once, and it speaks English, too. Who comes without the word finds nothing of it anywhere – friends who get only the planner.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_zurueck
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
U = f'http://localhost:{port}/planer/'; OUT = lib.out('planer_zurueck'); ck = lib.Checks('planer_zurueck'); errs = []
SATZ = 'Zurück zu Falkos Garten'
KARTE = ['Ratscher', 'Falkos Garten']
DA = "() => [...document.querySelectorAll('a')].filter(a => new URL(a.href).pathname === '/' && a.getClientRects().length).map(a => a.innerText.trim() + ' ' + a.getAttribute('href'))"  # every link one sees that leads to the other garden
IM3D = """() => { const m = document.getElementById('menu'), a = m && m.querySelector('[data-gp-zurueck]'); if (!a) return null; const h = m.hidden; m.hidden = false; const s = { da: a.getClientRects().length > 0, ziel: a.getAttribute('href'), text: a.innerText.trim() }; m.hidden = h; return s; }"""
def seite(b):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); return ctx, pg
def regal(pg, q=''):
    pg.goto(U + q); pg.locator('.gp-neu').wait_for(timeout=30000)
def garten(pg):
    # (the module that shows the line runs with the program of the garden, long before the garden stands: nothing is waited for that needs a graphics card)
    pg.goto(U + 'garten.html?beispiel=eben&gg&novoegel', wait_until='commit'); pg.wait_for_function('window.PAV_LOADED', timeout=180000); return pg.evaluate(IM3D)
with lib.browser() as b:
    ctx, pg = seite(b)
    bild = []; pg.on('request', lambda r: 'garten.jpg' in r.url and bild.append(r.url))
    regal(pg, '?von=ratscher'); pg.locator('.gp-beispiel').first.wait_for(); L = pg.evaluate(DA)
    ck('out of the other garden: it is the first card of „Meine Gärten“', len(L) == 1 and all(w in L[0] for w in KARTE) and L[0].endswith('../?modus=garten') and pg.locator('.gp-reihe > *').first.get_attribute('class').endswith('gp-daheim')
       and pg.locator('h2').inner_text() == 'Meine Gärten', json.dumps(L, ensure_ascii=False))
    ck('its picture comes from the main address, not from a copy here', any(u.endswith('/modus/garten.jpg') and '/planer/' not in u for u in bild), str(bild)[:200]); pg.screenshot(path=os.path.join(OUT, 'start.png'))
    ck('the word leaves the address, so no copied link takes it along', pg.url == U, pg.url)
    pg.locator('.gp-neu').click(); pg.wait_for_url('**/neu.html*'); regal(pg)
    ck('it is still there after another page', len(pg.evaluate(DA)) == 1)
    p2 = ctx.new_page(); regal(p2); ck('… and in another tab of this browser', len(p2.evaluate(DA)) == 1); p2.close()
    pg.evaluate("SPRACHE.schalte('en')"); pg.wait_for_function("!document.querySelector('.gp-daheim').innerText.includes('Falkos')", timeout=15000)
    ck('in English', 'Falko’s garden' in pg.evaluate(DA)[0], pg.evaluate(DA)[0]); pg.evaluate("localStorage.removeItem('gp-sprache')")
    M = garten(pg); ck('the menu of the 3D garden has it, too', bool(M) and M['da'] and M['ziel'] == '../' and SATZ in M['text'], json.dumps(M, ensure_ascii=False))
    regal(pg); pg.locator('.gp-daheim').click(); pg.wait_for_url(f'http://localhost:{port}/?modus=garten*', wait_until='commit', timeout=60000); ck('a click leads to the other garden, in the same tab', len(ctx.pages) == 1); ctx.close()
    # a friend
    ctx, pg = seite(b); regal(pg); A = pg.evaluate(DA); regal(pg, '?von=anderswo'); A += pg.evaluate(DA)
    ck('without the word nothing of it on the first page', not A and not any(w in pg.inner_text('body') for w in ('Falko', 'Ratscher')), json.dumps(A)); M = garten(pg)
    ck('… nor in the menu of the 3D garden', bool(M) and not M['da'], json.dumps(M)); ctx.close()
    ck.errors(errs); ck.done()

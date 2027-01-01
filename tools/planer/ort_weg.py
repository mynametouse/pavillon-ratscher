# Walks like somebody with an address: search, border, what was found, 3D, a template; pictures and the packet go to out/ort_weg/.
# bash tools/browser_lock.sh python3 tools/planer/ort_weg.py <port> <prefix> <lat,lon or address> [template name]      (real services: public places only, a few at a time)
# (the packet is somebody's ground: it stays in out/, never into the repo; tempo_vorlage.py and tempo_profil.py take it from there)
import sys, time, json
import os; W = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, W + '/viz3/test'); import lib
os.makedirs(W + '/out/ort_weg', exist_ok=True)
port, vor, wo = sys.argv[1:4]; vorl = sys.argv[4] if len(sys.argv) > 4 else ''
lib.ARGS = list(lib.ARGS) + (['--proxy-server=' + os.environ['HTTPS_PROXY']] if os.environ.get('HTTPS_PROXY') else []); t0 = time.time(); U = lambda s: print(f'{time.time() - t0:5.1f} s  {s}', flush=True)
WARNT = "[...GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.k + ': ' + w.text), ...GPLAN.warnings.filter(w => w.level === 'warn').map(w => w.key + ': ' + w.text)]"
with lib.browser() as b:
    cx = b.new_context(bypass_csp=True, ignore_https_errors=True, viewport={'width': 1280, 'height': 720}); E = []; F = []; pg = cx.new_page(); pg.set_default_timeout(90000)
    for h in ('overpass.private.coffee', 'ovp.dresel.systems'): cx.route(f'https://{h}/**', lambda r: r.continue_(url='https://overpass.kumi.systems/api/interpreter'))
    pg.on('pageerror', lambda e: E.append(str(e)[:300])); pg.on('response', lambda r: r.status >= 400 and F.append((r.status, r.url.split('?')[0][-70:]))); B = lambda n: pg.screenshot(path=f'{W}/out/ort_weg/{vor}-{n}.png')
    import re
    if re.match(r'^[0-9.]+,[0-9.]+$', wo): pg.goto(f'http://localhost:{port}/planer/neu.html#ort={wo},19.4')
    else: pg.goto(f'http://localhost:{port}/planer/neu.html'); pg.wait_for_function('window.PLANER'); pg.locator('input').first.fill(wo); pg.keyboard.press('Enter')
    pg.wait_for_function("window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()", timeout=40000); pg.wait_for_timeout(1500); U('found: ' + pg.evaluate("location.hash")); B(1)
    if not pg.evaluate('PLANER.grenze.stand().zu'):
        r = pg.evaluate("(r => [r.x, r.y, r.width, r.height])(PLANER.karte.el.getBoundingClientRect())"); pg.mouse.click(r[0] + r[2] / 2, r[1] + r[3] / 2)
    pg.wait_for_function('(g => g.zu && !g.sucht && !g.wartet)(PLANER.grenze.stand())', timeout=40000); pg.wait_for_timeout(1200); U('border: ' + str(pg.evaluate("PLANER.grenze.stand().P.length")) + ' points'); B(2)
    pg.get_by_role('button', name='Das ist mein').first.click(); pg.wait_for_function('PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=90000); pg.wait_for_timeout(2500); U('found round it: ' + pg.inner_text('#tafel')[:700].replace('\n', ' | ')); B(3)
    pg.get_by_role('button', name='in 3D öffnen').click(); t1 = time.time(); pg.wait_for_url('**/garten.html?g=*'); u = pg.url; pg.wait_for_timeout(2500); B(4); pg.goto(u + ('&' if '?' in u else '?') + 'gg&novoegel')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.ENTEIN && ENTEIN.stand.plaetze.length", timeout=150000); U(f'3D after {time.time() - t1:.1f} s'); pg.wait_for_timeout(3000); B(5)
    print('   ', pg.evaluate("JSON.stringify({ haus: GRUNDSTUECK.bestand.filter(h => h.typ === 'haus').map(h => [h.quelle, h.dach, h.traufe, h.first]), sonst: GRUNDSTUECK.bestand.filter(h => h.typ !== 'haus').map(h => h.typ).join(' '), rund: Object.fromEntries(Object.entries(GRUNDSTUECK.umgebung).map(([k, v]) => [k, v && v.length || v])), w: GP_WACHE.verstoesse.length })")[:900])
    open(f'{W}/out/ort_weg/{vor}.json', 'w').write(pg.evaluate('JSON.stringify(GRUNDSTUECK)'))
    if vorl:
        t1 = time.time(); c = pg.locator('.gg-card', has_text=vorl).first; c.scroll_into_view_if_needed(); c.click(); pg.wait_for_function("ENTEIN.stand.gezeigt && !GGIDEEN.laeuft && !ENTEIN.stand.wird && GBAU.state.items.length > 5 && !(window.GB3D && GB3D.steigt())", polling=300, timeout=200000); w = pg.evaluate(WARNT); U(f'template after {time.time() - t1:.1f} s, {len(w)} hints: ' + ' | '.join(w)[:500]); pg.wait_for_timeout(1500); B(7)
    pg.evaluate("() => { const P = GRUNDSTUECK.grenze, X = P.map(p => p[0]), Y = P.map(p => p[1]), x = (Math.min(...X) + Math.max(...X)) / 2, y = (Math.min(...Y) + Math.max(...Y)) / 2, d = Math.max(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)); GAME.view(x, y - d * .9, KERN.ground(x, y) + d * .8, 0, -42, 55); }"); pg.wait_for_timeout(1500); B(6)
    if vorl:
        pg.evaluate("() => { const p = GGFERTIG.platz(0); if (!p) return; GAME.setView3(false, true, true); GAME.view(p.x, p.y, KERN.ground(p.x, p.y) + 1.65, p.yaw, -4, 62); }"); pg.wait_for_timeout(1500); B(8)
    print('errors', E[:5]); print('missing', sorted(set(F))[:10])

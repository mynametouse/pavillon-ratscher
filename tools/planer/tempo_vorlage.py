# How long a template takes on a plot, and how long the page stands still meanwhile; nothing is drawn. On a built planner: cd viz3/dist && python3 -m http.server <port>, then
# bash tools/browser_lock.sh python3 tools/planer/tempo_vorlage.py <port> <packet.json> <card, e.g. Naturgarten> [seconds] [hart]     hart: as on a machine with a graphics card
import sys, json, re, time
import os; W = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, W + '/viz3/test'); import lib
port, pfad, karte = sys.argv[1:4]; grenze = int(sys.argv[4]) if len(sys.argv) > 4 else 150; P = open(pfad).read(); t0 = time.time(); U = lambda *s: print(f'{time.time() - t0:6.1f} s ', *s, flush=True)
with lib.browser() as b:
    cx = b.new_context(viewport={'width': 1280, 'height': 720}); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort()); pg = cx.new_page(); E = []; pg.on('pageerror', lambda e: E.append(str(e)[:300])); pg.on('console', lambda m: E.append(m.text[:200]) if m.type == 'error' else None)
    pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=P, content_type='application/json'))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.ENTEIN && ENTEIN.stand.plaetze.length", timeout=150000, polling=300); U('there')
    pg.evaluate("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()")
    pg.evaluate("""() => { window.LANG = []; new PerformanceObserver(l => { for (const e of l.getEntries()) LANG.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); }""")
    if len(sys.argv) > 5: U('soft was', pg.evaluate('GLINFO.soft')); pg.evaluate('GLINFO.soft = false')
    c = pg.locator('.gg-card', has_text=karte).first; c.scroll_into_view_if_needed(); t1 = pg.evaluate('performance.now()'); c.click(); U('clicked')
    S = "(() => { const e = ENTEIN.stand; return JSON.stringify({ gezeigt: !!e.gezeigt, wird: e.wird, laeuft: GGIDEEN.laeuft, steigt: !!(window.GB3D && GB3D.steigt()), n: GBAU.state.items.length, satz: (document.querySelector('.gg-melde, .gg-toast, #ggmeld') || {}).innerText }); })()"
    alt = ''
    while time.time() - t0 < grenze:
        s = pg.evaluate(S)
        if s != alt: U(s[:260]); alt = s
        q = json.loads(s)
        if q['gezeigt'] and not q['laeuft'] and not q['wird'] and q['n'] > 5 and not q['steigt']: break
        pg.wait_for_timeout(400)
    U('end', pg.evaluate('JSON.stringify(GBENTWURF.stand)')); L = pg.evaluate(f"LANG.filter(q => q[0] > {t1})"); print('long tasks', len(L), 'sum', sum(q[1] for q in L), 'longest', sorted((q[1] for q in L), reverse=True)[:12]); print('errors', E[:4])

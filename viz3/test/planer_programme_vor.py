# planer/ladegewicht: the drawing programs of a garden are made while somebody is still on the first page (planer/programme_vor.js, tools/planer/programme.py, docs/planer/tempo.md)
#   liste    the tool writes the programs of three gardens down (Chromium; its page is read by every other part)
#   weg      from the first page into a garden: everything its first picture waits for is in the list and is found again, in a garden the list was not made of and with another card, window and
#            hour as well – letter for letter, for a browser finds nothing else again (Chromium)
#   nicht    a phone, a browser of another family, a computer without a graphics card, somebody who saves data or sees the simple view: no list is fetched, nothing is made
#   BROWSER=webkit python3 viz3/test/run.py --serve planer_programme_vor:nicht
import sys, os, json, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HIER, '..', '..'); sys.path[:0] = [HIER, os.path.join(ROOT, 'tools', 'planer')]
import lib, programme
port = int(sys.argv[1]); CHROMIUM = os.environ.get('BROWSER', 'chromium') == 'chromium'; nur = lib.parts(('liste', 'weg', 'nicht')); PLANER = os.path.join(HIER, '..', 'dist', 'planer'); LISTE = os.path.join(PLANER, 'programme.json')
ck = lib.Checks('planer_programme_vor'); errs = []; seite = f'http://localhost:{port}/planer/'
if CHROMIUM and ('liste' in nur or 'weg' in nur):
    r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'planer', 'programme.py'), PLANER], capture_output=True, text=True); J = json.load(open(LISTE, encoding='utf8')) if os.path.exists(LISTE) else {}; P = programme.entpacke(J) if J else []
    ck('the tool writes down what the gardens ask for', r.returncode == 0 and len(P) > 40, (r.stdout + r.stderr)[-400:])
    gross = [len(f) > 60000 for v, f, b in P]; ck('… the dearest of every garden first: ground, paving and trees', sum(gross[:9]) == 9 and len(P[0][1]) > 100000, [len(f) // 1000 for v, f, b in P][:12])
    ck('… each once, on no more than 400 kB', len({(v, f) for v, f, b in P}) == len(P) and os.path.getsize(LISTE) < 4e5, os.path.getsize(LISTE))
# how long the driver takes for a text that it knows and for one with a line more, in a context like the garden's
KENNT = """([L, E]) => { const gl = document.createElement('canvas').getContext('webgl2', { antialias: false }), T = [[], []]; for (const e of E) gl.getExtension(e);
  for (const [v, f, b] of L) for (const neu of [0, 1]) { const p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, neu ? t + '\\n// another' : t); gl.compileShader(s); gl.attachShader(p, s); }
    for (const [i, n] of b) gl.bindAttribLocation(p, i, n); const t = performance.now(); gl.linkProgram(p); gl.getProgramParameter(p, gl.LINK_STATUS); T[neu].push(performance.now() - t); } return T.map(t => t.sort((a, b) => a - b)[t.length >> 1]); }"""
if 'weg' in nur and CHROMIUM and P:
    DA = {v + '\0' + f for v, f, b in P}
    with lib.browser() as b:
        ctx = b.new_context(viewport=dict(width=1280, height=631)); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.goto(seite + '?programme=an'); pg.wait_for_function('window.PROGRAMMEVOR && PROGRAMMEVOR.stand.fertig', timeout=180000, polling=200)
        s = pg.evaluate('PROGRAMMEVOR.stand'); ck('the first page makes all of them, and each is a good one', s['gut'] == s['alle'] == len(P) and not s['warum'], s); ck('… the store of the other garden stays shut', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
        pg.goto(seite + 'beispiele/'); alt, neu = pg.evaluate(KENNT, [[x for x in P if len(x[1]) > 60000][:9], J['e']]); ck('the next page of this browser finds them again', alt < 0.5 * neu, f'{alt:.1f} ms, one with a line more {neu:.1f} ms'); ctx.close()
        # (the programs themselves are counted in a browser that draws nothing and makes them beside the page, as Windows does)
        for was, garten, karte, fenster, dpr, vor in [('a garden the list was not made of', 'schrebergarten', None, (1280, 631), 1.5, ''), ('a large screen, a strong card', 'hang', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)', (1920, 940), 1, ''), ('a small screen, at night', 'eben', None, (1366, 640), 1, "localStorage.setItem('gp-beispiel-eben-light2', 'night');")]:
            L, N, E = programme.sammle(b, port, garten, karte=karte, fenster=fenster, dpr=dpr, vor=vor, wirt='localhost', dann=lambda pg: vor and ck('… it is night there', pg.evaluate('DN.mode') == 'night')); fehlt = [f'{len(k[1]) // 1000}k' for k in N if k[0] + '\0' + k[1] not in DA]; g = [k for k in N if len(k[1]) > 60000]
            ck(f'{was}: the first picture finds its large programs in the list', len(g) >= 7 and sum(k[0] + '\0' + k[1] not in DA for k in g) <= 1, f'{len(g)} large, missing {fehlt}'); ck(f'{was}: … and asks for the same extensions', E == J['e'], E)
if 'nicht' in nur:
    with lib.browser() as b:
        handy = dict(viewport=dict(width=390, height=780), has_touch=True, **({} if os.environ.get('BROWSER') == 'firefox' else {'is_mobile': True}))
        for was, k, vor, warum in [('a phone', handy, '', 'not here'), ('a computer without a graphics card', {}, '', 'no graphics card' if CHROMIUM else 'not here'), ('somebody who saves data', {}, "Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: true }) })", 'not here'),
                                  ('somebody who sees the simple view', {}, "localStorage.setItem('gp-einfach-v1', JSON.stringify({ at: Date.now(), hand: 1 }))", 'not here')]:
            ctx = b.new_context(**{'viewport': dict(width=1280, height=631), **k}); pg = ctx.new_page(); L = []; pg.on('request', lambda r: L.append(r.url)); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); vor and pg.add_init_script(vor)
            pg.goto(seite); pg.wait_for_function('window.PROGRAMMEVOR && PROGRAMMEVOR.stand.fertig', timeout=60000, polling=100); s = pg.evaluate('PROGRAMMEVOR.stand'); ck(f'{was}: nothing is made and no list fetched', s['da'] == 0 and s['warum'] == warum and not [u for u in L if 'programme.json' in u], s); ctx.close()
ck.errors(errs); ck.done()

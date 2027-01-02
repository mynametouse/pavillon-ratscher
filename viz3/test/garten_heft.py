# echt-bauen heft: the building booklet opened from the garden (gg/gg_heft.js, gbau/gb_heft*.js). The winter garden at the bungalow is planned
# and chosen; its properties have the button „Bauheft“ (gg/gg_schau.js); a click opens a window that fills with A4 pages: every step once,
# nothing runs over a page, every picture there, no script in it, no second WebGL context. „Als Datei sichern“ gives one file with all of it.
# A window closed while it is being drawn does no harm; on a phone the pictures are half as big and no photographs are taken. Two pages as
# pictures in out/garten_heft/. What stands in the booklet is tested without a browser: viz3/test/unit/garten_heft.test.mjs.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9172 --serve garten_heft
import sys, os, re, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_heft')
ck = lib.Checks('garten_heft')

# the winter garden at the south wall of the bungalow, as ?szenario=wintergarten sets it (gg/gg_schau.js), without the film
SETZE = """(() => {
  const b = GPLAN.site().buildings.filter(q => q.key === 'bungalow')[0], n0 = b.foot.length, o = { w: 3.6, d: 3.1 };
  const c = [b.foot.reduce((s, p) => s + p[0] / n0, 0), b.foot.reduce((s, p) => s + p[1] / n0, 0)];
  let best = null;
  b.foot.forEach((p, i) => { const q = b.foot[(i + 1) % n0], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; if ((m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
    if (l > 1.5 && (!best || -n[1] > best.s)) best = { s: -n[1], m, n }; });
  return GBAU.add('anbau-wintergarten', best.m[0] + best.n[0] * (o.d / 2 + 0.02), best.m[1] + best.n[1] * (o.d / 2 + 0.02),
    { az: (Math.atan2(best.n[0], best.n[1]) * 180 / Math.PI + 90 + 360) % 360, o });
})()"""
# what runs over: the pages, the steps, the columns of a step
MESSEN = """() => {
  const out = [], mm = 96 / 25.4;
  document.querySelectorAll('.inhaltsbereich').forEach((b, i) => { if (b.scrollHeight > b.clientHeight + 2) out.push('Seite ' + (i + 2) + ': ' + ((b.scrollHeight - b.clientHeight) / mm).toFixed(1) + ' mm'); });
  for (const a of document.querySelectorAll('.schritt:not(.frei)')) if (a.scrollHeight > a.clientHeight + 2) out.push(a.id + ': ' + ((a.scrollHeight - a.clientHeight) / mm).toFixed(1) + ' mm');
  return { zu: out, seiten: document.querySelectorAll('.seite').length, schritte: document.querySelectorAll('article.schritt[id]').length,
    ids: new Set([...document.querySelectorAll('article.schritt[id]')].map(e => e.id)).size, bilder: document.querySelectorAll('svg.bild').length,
    fehlt: /Bild [a-z0-9]+ fehlt\\./.test(document.body.textContent), script: document.scripts.length, foto: document.querySelectorAll('.foto img').length,
    titel: document.title, h1: (document.querySelector('.deckel h1') || {}).textContent || '' };
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.garten(pg, port, '?gg=1')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def bis(js, sek=60):
        """steps the garden until js is true (the frame loop rests in the tests)"""
        t = time.time()
        while time.time() - t < sek:
            if E('!!(' + js + ')'):
                return True
            steps(2)
            time.sleep(0.2)
        return False

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("""(() => { window.GLN = 0; const g = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (/webgl/.test(t)) window.GLN++; return g.call(this, t, ...a); }; })()""")
        E("KERN.scenario('gartenbau').run()")
        ck('the workplace is on and knows the houses', bis("window.GG && GG.on && GPLAN.site().buildings.some(q => q.key === 'bungalow')"))
        i = E(SETZE)
        ck('the winter garden is planned', bis(f"GB3D.LIVE.get({i})"), i)
        E(f"GBAU.select({i})")
        steps(6)
        ck('its properties offer „Bauheft“', bis("document.querySelector('[data-schau=\"heft\"]')", 30))
        w = J(f"(() => {{ const W = GGHEFT.plan({i}); return {{ n: W.schritte.length, name: W.name, form: GB3D.LIVE.get({i}).B.o.form || '' }}; }})()")
        print('plan', json.dumps(w, ensure_ascii=False), flush=True)

        # ---- the booklet in its window
        t0 = time.time()
        with pg.expect_popup(timeout=60000) as pi:
            E("document.querySelector('[data-schau=\"heft\"]').click()")
        h = pi.value
        h.on('pageerror', lambda e: errs.append('PAGEERR Heft ' + str(e)))
        h.wait_for_function("document.querySelectorAll('.seite').length > 0", timeout=420000, polling=500)
        S = J("GGHEFT.S")
        print('fertig nach %.0f s' % (time.time() - t0), json.dumps(S), flush=True)
        m = h.evaluate(MESSEN)
        print('heft', json.dumps(m, ensure_ascii=False), flush=True)
        ck('the booklet is there with its pages', m['seiten'] == S['seiten'] and m['seiten'] >= 30 and m['h1'] == w['name'], f"{m['seiten']} Seiten, {m['h1']}")
        ck('every step once', m['schritte'] == w['n'] and m['ids'] == w['n'], f"{m['schritte']} von {w['n']}")
        ck('nothing runs over a page', not m['zu'], ' | '.join(m['zu'][:6]))
        ck('every picture is drawn', m['bilder'] >= S['bilder'] >= w['n'] and not m['fehlt'], f"{m['bilder']} im Heft, {S['bilder']} gezeichnet")
        ck('photographs of the garden are in it', m['foto'] == S['fotos'] >= 1, m['foto'])
        ck('no script in the page, no second WebGL context', m['script'] == 0 and E("window.GLN") == 0 and not E("GAME.R.getContext().isContextLost()"), E("window.GLN"))
        for name, sel in (('titel', '.seite'), ('schritte', '.seite:has(#schritt-18)')):
            try:
                h.locator(sel).first.screenshot(path=os.path.join(OUT, name + '.png'), timeout=40000)
                print('shot', name, flush=True)
            except Exception as e:
                print('note no picture', name, repr(e)[:160], flush=True)
        # ---- (2.1.2027) the same window as narrow as a phone: a page is as wide as the screen, below it three buttons one can hit; on paper it is A4 as before
        h.set_viewport_size({'width': 375, 'height': 629}); h.wait_for_timeout(500)
        q = h.evaluate("(() => { const s = document.querySelector('.seite').getBoundingClientRect(), K = [...document.querySelectorAll('.leiste button')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()); return [document.documentElement.scrollWidth, Math.round(s.left), Math.round(s.right), K.length, Math.min(...K.map(k => k.height)), Math.round(Math.max(...K.map(k => k.right))), Math.round(Math.min(...K.map(k => k.top)))]; })()")
        ck('on a phone a page is as wide as the screen, „Zurück“ and „Drucken“ below it', q[0] <= 375 and 0 <= q[1] <= 12 and 363 <= q[2] <= 375 and q[3] == 3 and q[4] >= 44 and q[5] <= 375 and q[6] > 500, json.dumps(q))
        try: h.screenshot(path=os.path.join(OUT, 'handy.png'), timeout=40000)
        except Exception as e: print('note no picture', repr(e)[:160], flush=True)
        h.set_viewport_size({'width': 1280, 'height': 800}); h.wait_for_timeout(300)
        # ---- one file to take along
        with h.expect_download(timeout=60000) as di:
            h.click('[data-heft="datei"]')
        f = os.path.join(OUT, 'heft.html')
        di.value.save_as(f)
        t = open(f, encoding='utf-8').read()
        # without its pictures (base64 is a run of random letters: any short word turns up in some megabytes of it)
        text = re.sub(r'data:image/[a-z]+;base64,[A-Za-z0-9+/=]+', 'BILD', t)
        d = {'name': di.value.suggested_filename.startswith('Bauheft-'), 'schritte': text.count('id="schritt-') == w['n'], 'bilder': text.count('BILD') >= S['bilder'],
             'keine_knoepfe': 'data-heft' not in text, 'kein_script': '<script' not in text, 'nichts_von_aussen': 'http' not in text and 'url(' not in text.replace('url(#', '')}
        ck('one file with everything in it, nothing from outside', all(d.values()), f"{di.value.suggested_filename}, {len(t) / 1048576:.1f} MB, " + json.dumps(d))
        os.remove(f)
        h.close()

        # ---- closed while it is being drawn
        with pg.expect_popup(timeout=60000) as pi:
            E(f"GGHEFT.oeffne({i})")
        pi.value.close()
        t0 = time.time()
        while time.time() - t0 < 60 and not E("GGHEFT.S.weg"):
            time.sleep(0.5)
        ck('a window closed too early does no harm', E("GGHEFT.S.weg") == 1, json.dumps(J("GGHEFT.S")))

        # ---- on a phone: half the size, no photographs, no new shader program
        k = pg.evaluate(f"""async () => {{ const p0 = GAME.R.info.programs.length, E = await GGHEFT.machen({i}, {{ klein: true }}), L = [...E.bilder.values()].join('').match(/data:image\\/png;base64,[^"]+/g);
          const M = await Promise.all(L.slice(0, 6).map(u => new Promise(r => {{ const q = new Image(); q.onload = () => r(q.width * q.height); q.src = u; }})));
          return {{ mb: E.html.length / 1048576, px: Math.max(...M), n: L.length, fotos: GGHEFT.S.fotos, neu: GAME.R.info.programs.length - p0, ms: GGHEFT.S.ms }}; }}""")
        ck('on a phone: small pictures, no photographs, no new program', k['px'] < 420000 and k['fotos'] == 0 and k['neu'] == 0 and k['mb'] < 3, json.dumps(k))
    except Exception as e:
        ck('the test ran to its end', False, repr(e)[:700])
    ck.errors(errs)
ck.done()

# The pictures of the product film (docs/planer/produktfilm.md), drawn by the general planner itself on GitHub's machines. No test. A public place only: a museum's garden in Murnau.
#   film_produkt:karte            the way from the address to the plot; everything the official services answered is kept beside it (out/film_produkt/murnau.zip), so that it can be drawn again anywhere
#   film_produkt:probe/<garden>,<garden>      stills of whole gardens from every place somebody may stand, by day, in the low sun, in the evening
#   film_produkt:<scene>[/from-to[-step]]     a scene of tools/film/szenen/produkt_szenen.js
#   film_produkt:p<n>[/from-to[-step]]        a scene of the short film „Wozu Pflöcke?“ (pflock.js), in the example garden `eben`: nothing of the offices is needed
#   film_produkt:qa, qb                       an allotment before and after, in the example `schrebergarten`
import base64, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

SZENEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools', 'film', 'szenen')
ZUFALL = "(() => { let a = 20261231; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()"
ORT, STELLE = 'Kottmüllerallee 6, Murnau', (47.6747069, 11.1965919, 19)  # (the search of OpenStreetMap turns GitHub's machines away now and then: the place is known, the way to it is the same)
OUT = lib.out('film_produkt'); T0 = time.time(); BEISPIELE = ('eben', 'schrebergarten')  # (the planner's own invented plots: nothing of the offices is needed)
VOLL = "header.kopf, #tafel, .gk-knoepfe, .gk-modus { display: none !important } main { display: block !important } #bild { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important }"


def sag(*a): print(f'[{time.time() - T0:4.0f} s]', *a, flush=True)


def seite(b, w, h, dpr=1.0, har=None):
    kw = dict(record_har_path=har, record_har_url_filter=re.compile('^https://'), record_har_content='attach') if har else {}
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, locale='de-DE', timezone_id='Europe/Berlin', bypass_csp=True, service_workers='block', **kw)
    c.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false }); try { sessionStorage.setItem('pav-soft', '1'); } catch (e) {}"); c.add_init_script(ZUFALL)
    if os.environ.get('HAR') and 'flug' not in sys.argv: c.route_from_har(os.environ['HAR'], url=re.compile('^https://'), not_found='abort')
    pg = c.new_page(); pg.set_default_timeout(180000)
    pg.on('pageerror', lambda e: sag('PAGEERR', str(e)[:300])); pg.on('console', lambda m: print(m.text, flush=True) if m.text.startswith('FILM') else None)
    return c, pg


def bis(pg, js, s=150):
    try: pg.wait_for_function(js, timeout=s * 1000, polling=250); return True
    except Exception: sag('note not in', s, 's:', js[:110]); return False


def suche(pg, port):
    """the plot on the map, chosen as somebody chooses it: a click into it"""
    pg.goto(f'http://localhost:{port}/planer/neu.html#ort={STELLE[0]},{STELLE[1]},{STELLE[2]}', wait_until='load'); bis(pg, 'window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()', 60); pg.wait_for_timeout(1500)
    r = pg.evaluate("(([lat, lon]) => { const [x, y] = PLANER.karte.aufBild([lon, lat]), q = PLANER.karte.el.getBoundingClientRect(); return [q.left + x, q.top + y]; })([%s, %s])" % STELLE[:2]); da = False
    for i in range(4):
        pg.mouse.click(r[0], r[1] + 14 * i); da = bis(pg, 'PLANER.grenze.stand().zu && !PLANER.sammler.laedt()', 25)
        if da: break
    pg.evaluate("PLANER.S.ort = 'Murnau am Staffelsee'"); pg.wait_for_timeout(1500); sag('place', da, pg.evaluate("JSON.stringify([PLANER.S.ort, PLANER.S.bundesland, PLANER.grenze.stand().flaeche, PLANER.grenze.stand().P.length, PLANER.karte.ort()])"))


def funde(pg):
    pg.click('button:has-text("Das ist mein Grundstück")'); bis(pg, "PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht", 180); pg.wait_for_timeout(9000)
    # (the ways it finds in the photograph are left out: the lawn of the film has been an empty one since its first cut)
    w = pg.locator('#tafel button:has-text("Weglassen")')
    for i in range(w.count()): w.first.click(); pg.wait_for_timeout(600)
    sag('found', pg.evaluate("document.getElementById('tafel').innerText.replace(/\\s+/g, ' ').slice(0, 400)"))


def garten(pg, tier='hoch'):
    pg.evaluate("t => { try { localStorage.setItem('gp-' + PLANER.S.id + '-tier', t); } catch (e) {} }", tier)
    pg.click('button:has-text("Passt so, in 3D öffnen")'); pg.wait_for_url('**/garten.html?g=*', timeout=120000); bis(pg, "window.PAV_LOADED && window.GG && GG.on", 420); pg.wait_for_timeout(5000)
    try: pg.locator('#gpankunft [data-an=selbst]').click(timeout=30000)
    except Exception: sag('note no greeting')
    kit(pg); sag('garden open', pg.evaluate("JSON.stringify([PF.leinwand().width, PF.leinwand().height, GAME.RENDER.tier, SITE.start, SITE.garden.length])"))


def paket(pg, port, datei, tier='hoch'):
    """the same garden opened again from what was found on the map (film_produkt:karte kept it), without the map"""
    pg.goto(f'http://localhost:{port}/planer/neu.html', wait_until='load'); bis(pg, 'window.PLANER && PLANER.ABLAGE', 40)
    id = pg.evaluate("""async ([p, t]) => { const r = await PLANER.ABLAGE.schreib(p); const id = r.id || p.id; localStorage.setItem('gp-' + id + '-tier', t); return id; }""", [json.load(open(datei, encoding='utf-8')), tier])
    pg.goto(f'http://localhost:{port}/planer/garten.html?g={id}'); bis(pg, "window.PAV_LOADED && window.GG && GG.on", 420); pg.wait_for_timeout(4000)
    try: pg.locator('#gpankunft [data-an=selbst]').click(timeout=20000)
    except Exception: sag('note no greeting')
    kit(pg); sag('garden open', pg.evaluate("JSON.stringify([PF.leinwand().width, PF.leinwand().height, GAME.RENDER.tier, SITE.start, SITE.garden.length])")); sag('drawn by', pg.evaluate("(() => { const g = GAME.R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; })()"))


def beispiel(pg, port, id='eben', tier='hoch'):
    """one of the planner's own examples: an invented plot"""
    pg.add_init_script(f"try {{ localStorage.setItem('gp-beispiel-{id}-tier', '{tier}'); }} catch (e) {{}}"); pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={id}'); bis(pg, "window.PAV_LOADED && window.GG && GG.on", 420); pg.wait_for_timeout(3000)
    try: pg.locator('#gpankunft [data-an=selbst]').click(timeout=20000)
    except Exception: sag('note no greeting')
    kit(pg); sag('garden open', pg.evaluate("JSON.stringify([PF.leinwand().width, PF.leinwand().height, GAME.RENDER.tier])"))


def kit(pg):
    for f in ('produkt.js', 'produkt_szenen.js', 'pflock.js'):
        if os.path.exists(os.path.join(SZENEN, f)): pg.evaluate(open(os.path.join(SZENEN, f), encoding='utf-8').read() + '\n;0')


def jpg(pg, name, js='PF.schuss()', arg=None):
    d = pg.evaluate(js, arg); f = os.path.join(OUT, name + '.jpg'); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(base64.b64decode(d.split(',')[1]))


# the way down: from the whole country to the plot, the place moves to the middle while one falls
WEG = "(a, T, k) => { const z = a.zoom + (20 - a.zoom) * k, W = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI, o = 2 ** (a.zoom - z) * (1 - Math.min(1, k * 1.15) ** 2), y = W(T.lat) + (W(a.lat) - W(T.lat)) * o; return [T.lon + (a.lon - T.lon) * o, (2 * Math.atan(Math.exp(y * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI, z]; }"


def karte(b, port):
    c, pg = seite(b, 1280, 720, 1.5, os.path.join(OUT, 'murnau.zip')); a = {'lon': 10.35, 'lat': 51.1, 'zoom': 5.9}; suche(pg, port); pg.screenshot(path=os.path.join(OUT, 'k1_grenze.jpg'), type='jpeg', quality=92)
    z = pg.evaluate('PLANER.karte.ort()'); json.dump({'anfang': a, 'ziel': z, 'grenze': pg.evaluate('JSON.parse(JSON.stringify(PLANER.S))')}, open(os.path.join(OUT, 'ort.json'), 'w'), ensure_ascii=False)
    # the whole way down, filling the window: every tile of it is fetched once
    st = pg.add_style_tag(content=VOLL); pg.wait_for_timeout(1200)
    for i in range(61):
        k = i / 60; pg.evaluate(f"([a, T, k]) => {{ const [lon, lat, z] = ({WEG})(a, T, k); PLANER.karte.zeige(lon, lat, z, {{ sofort: true }}); }}", [a, z, k]); zoom = pg.evaluate('PLANER.karte.ort().zoom')
        bis(pg, 'PLANER.karte.fertig()', 12)
        if i % 6 == 0: pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, f'k2_flug_{i:02d}.jpg'), type='jpeg', quality=90); sag('way', i, round(zoom, 1))
    st.evaluate('e => e.remove()'); pg.evaluate('T => PLANER.karte.zeige(T.lon, T.lat, T.zoom, { sofort: true })', z); pg.wait_for_timeout(1500)
    funde(pg); pg.screenshot(path=os.path.join(OUT, 'k3_funde.jpg'), type='jpeg', quality=92); json.dump(pg.evaluate("JSON.parse(JSON.stringify(PLANER.teil.paket()))"), open(os.path.join(OUT, 'paket.json'), 'w'), ensure_ascii=False)
    garten(pg, 'schnell'); pg.screenshot(path=os.path.join(OUT, 'k4_garten.jpg'), type='jpeg', quality=92, timeout=90000)
    pg.wait_for_timeout(25000)
    json.dump(pg.evaluate("Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))"), open(os.path.join(OUT, 'speicher.json'), 'w'), ensure_ascii=False); c.close(); sag('kept', os.path.getsize(os.path.join(OUT, 'murnau.zip')) // 1000, 'kB')


def flug(b, port):
    """the way down once more, picture by picture, from the offices themselves: no border yet, nothing but the map"""
    c, pg = seite(b, 1280, 720, 1.5); pg.goto(f'http://localhost:{port}/planer/neu.html', wait_until='load'); bis(pg, 'window.PLANER && PLANER.karte.fertig()', 40); pg.add_style_tag(content=VOLL + ' .gk-quellen a { text-decoration: none !important } .gk-hinweis { display: none !important }'); pg.wait_for_timeout(1500)
    a, T, N = {'lon': 10.35, 'lat': 51.1, 'zoom': 5.9}, {'lon': STELLE[1], 'lat': STELLE[0]}, 135; os.makedirs(os.path.join(OUT, 'flug'), exist_ok=True)
    for n in range(N):
        k, r = n / (N - 1), 0.22; v = 1 / (1 - r); u = (v * k * k) / (2 * r) if k < r else 1 - (v * (1 - k) ** 2) / (2 * r) if k > 1 - r else v * (k - r / 2)
        pg.evaluate(f"([a, T, k]) => {{ const [lon, lat, z] = ({WEG})(a, T, k); PLANER.karte.zeige(lon, lat, z, {{ sofort: true }}); }}", [a, T, u]); da = False
        try: pg.wait_for_function('PLANER.karte.fertig()', timeout=20000, polling=80); da = True
        except Exception: pass
        pg.wait_for_timeout(350); pg.screenshot(path=os.path.join(OUT, 'flug', f'{n:04d}.jpg'), type='jpeg', quality=94)
        if n % 10 == 0 or not da: sag('way', n, round(pg.evaluate('PLANER.karte.ort().zoom'), 1), '' if da else 'not whole')
    c.close()


def probe(b, port, L):
    c, pg = seite(b, 1280, 720); suche(pg, port); funde(pg); garten(pg); pg.evaluate("window.FREEZE = true"); pg.evaluate("PF.sommer()"); pg.evaluate("PF.licht()")
    if 'leer' in L:
        for m, n in ((960, 'tag'), (1225, 'gold')):
            pg.evaluate(f"(async () => {{ PF.uhr({m}); await PF.licht(); }})()")
            for i, (d, w, h) in enumerate(((-14, 0, 9), (0, 0, 1.6), (10, 6, 1.6), (18, -10, 14))):
                jpg(pg, f'leer/{n}_{i}', "([d, w, h]) => { const p = { x: SITE.start.pos[0], y: SITE.start.pos[1], yaw: SITE.start.yaw || 0 }, a = PF.vor(p, d, w), M = SITE.garden.reduce((s, q) => [s[0] + q[0] / SITE.garden.length, s[1] + q[1] / SITE.garden.length], [0, 0]); return PF.foto(...a, PF.g(...a) + h, ...M, PF.g(...M) + 1, 55); }", [d, w, h])
    for id in [q for q in L if q != 'leer']:
        try: pg.evaluate('id => PF.garten(id)', id)
        except Exception as e: sag('note', id, repr(e)[:200]); continue
        pg.evaluate("GG.ansicht('vogel'); 0"); pg.evaluate("PF.warte(() => !GGANSICHT.fliegt, 20)"); pg.evaluate("(async () => { PF.uhr(960); await PF.licht(); await PF.laden(); })()"); jpg(pg, f'{id}/0_vogel')
        pl = pg.evaluate("[0, 1].map(i => GGFERTIG.platz(i)).filter(Boolean)"); sag(id, json.dumps(pl), pg.evaluate("GBAU.state.items.map(i => i.typ + (i.o && i.o.moebel ? ':' + i.o.moebel.map(m => m.d).join('+') : '')).slice(0, 60).join(' ')")[:900])
        for m, n in ((990, 'tag'), (1236, 'gold'), (1310, 'abend')):
            if n == 'abend': pg.evaluate("GGFERTIG.abend(true); window.GGABEND && GGABEND.sofort(); 0")
            pg.evaluate(f"(async () => {{ PF.uhr({m}); await PF.licht(); }})()")
            for i, p in enumerate(pl):
                for j, (d, w, h, dreh, fov) in enumerate(((0, 0, 1.6, 0, 58), (-2.5, 0.8, 1.1, 0, 50))):
                    if n != 'tag' and j: continue
                    jpg(pg, f'{id}/{n}_{i}{j}', "([p, d, w, h, dreh, fov]) => { const a = PF.vor(p, d, w), z = PF.vor({ ...p, yaw: p.yaw + dreh }, 9, 0); return PF.foto(...a, PF.g(...a) + h, ...z, PF.g(...a) + h - 0.9, fov); }", [p, d, w, h, dreh, fov])
            sag(id, n)
        pg.evaluate("GGFERTIG.abend(false); 0")
    c.close()


def hole(b, port):
    """the package of the garden in Murnau: the way over the map walked once (from what was kept, HAR), as somebody does it"""
    c, pg = seite(b, 1280, 720, 1.5); suche(pg, port); funde(pg); garten(pg, 'schnell'); pg.wait_for_timeout(6000); p = pg.evaluate('JSON.parse(JSON.stringify(GRUNDSTUECK))'); f = os.path.join(os.environ.get('RUNNER_TEMP', '/tmp'), 'murnau.json'); json.dump(p, open(f, 'w'), ensure_ascii=False)
    h = p['bestand'][0]; sag('package', p['name'], h.get('traufe'), h.get('first'))
    if not h.get('traufe') or h['traufe'] < 5: raise SystemExit('the house has not its true height')
    try: c.close()
    except Exception: pass
    return f


def held(b, port, L, datei):
    """stills from the main camera, large: the empty lawn, whole gardens, ten years; beside each how far every point lies from the house (…_m.png)"""
    c, pg = seite(b, 2560, 1440); paket(pg, port, datei); pg.evaluate("window.FREEZE = true"); pg.evaluate("PF.sommer()"); E = pg.evaluate; bild = lambda n: (jpg(pg, 'held/' + n, "() => PF.linse(PF.HELD(), 25, 0.003, 6, null, 0.95)"), sag('still', n))
    def maske(n): d = E("PF.ferne(PF.HELD(), 0, -4, 60)"); open(os.path.join(OUT, 'held', n + '_m.png'), 'wb').write(base64.b64decode(d.split(',')[1]))
    def zeit(m): E("async m => { PF.uhr(m); await PF.licht(); await PF.laden(); }", m)
    os.makedirs(os.path.join(OUT, 'held'), exist_ok=True)
    for q in L:
        if q == 'leer':
            for m in (600, 385): zeit(m); bild(f'leer_{m}')
            maske('leer')
        elif q == 'jahre':
            E("PF.garten('naturgarten')"); zeit(600); E("GGJAHRE.zeige(true); PF.step(8, .05); 0")
            for i, (t, w) in enumerate(((0, ''), (0.35, ''), (0.62, 'schnee'), (0.88, 'sonnig'), (1, ''), (2, ''), (3, ''), (4, ''), (5, ''), (6, ''), (8, ''), (10, ''))):
                E("async ([t, w]) => { if (w) { WETTER.preset(w); WETTER.snap(); } GGJAHRE.zeit(t); DN.update(true); PF.step(w === 'schnee' ? 120 : 24, 0.06); await PF.licht(); await PF.laden(); }", [t, w]); bild(f'jahr_{i:02d}')
            E("GGJAHRE.zeige(false); 0")
        else:
            id, _, m = q.partition('@'); E('id => PF.garten(id)', id); E('GGFERTIG.abend(false); 0'); zeit(int(m or 600)); bild(f'{id}_{m or 600}'); maske(f'{id}_{m or 600}')
    c.close()


def szenen(b, port, L, datei):
    c, pg = seite(b, int(os.environ.get('BREIT', 1600)), int(os.environ.get('BREIT', 1600)) * 9 // 16); beispiel(pg, port, datei) if datei in BEISPIELE else paket(pg, port, datei); pg.evaluate("window.FREEZE = true"); pg.evaluate("PF.sommer()"); pg.evaluate(f"PF.mal = {float(os.environ.get('MAL', 1))}")
    for q in L:
        name, _, teil = q.partition('/'); N = pg.evaluate(f"PF.zahl('{name}')"); von, bis_, je = [int(v) for v in (teil.split('-') + ['1'])[:3]] if teil else (0, N - 1, 1); t0 = time.time(); pg.evaluate(f"PF.oeffne('{name}', {von})"); sag('scene', name, von, bis_, 'open after', round(time.time() - t0), 's'); t0 = time.time()
        for i, n in enumerate(range(von, min(bis_, N - 1) + 1, je)):
            jpg(pg, f'{name}/{n:04d}', f'PF.bild({n})')
            if pg.evaluate('!!PF.offen.marken'): M = pg.evaluate(f"(() => {{ const k = {n} / {max(1, N - 1)}; PF.stell(...PF.offen.kam(k).slice(0, 7)); return PF.offen.marken(k); }})()"); open(os.path.join(OUT, name, f'{n:04d}.json'), 'w').write(json.dumps(M))
            if pg.evaluate('!!PF.offen.fern'): d = pg.evaluate(f"PF.ferne(PF.offen.kam({n} / {max(1, N - 1)}).slice(0, 7), ...(Array.isArray(PF.offen.fern) ? PF.offen.fern : [0, -4, 60]))"); os.makedirs(os.path.join(OUT, name + '_m'), exist_ok=True); open(os.path.join(OUT, name + '_m', f'{n:04d}.png'), 'wb').write(base64.b64decode(d.split(',')[1]))
            if i in (0, 4) or i % 25 == 24: sag(name, n, round((time.time() - t0) / (i + 1), 1), 's a picture')
        if pg.evaluate('!!PF.offen.punkt'): json.dump([(pg.evaluate(f"(PF.frei(...PF.offen.kam({j} / {max(1, N - 1)}).slice(0, 7)), PF.offen.punkt({j} / {max(1, N - 1)}))")) for j in range(N)], open(os.path.join(OUT, f'{name}_punkt.json'), 'w'))
        if name == 'd':
            for n in range(von, min(bis_, N - 1) + 1):
                d = pg.evaluate(f"PF.ferne(PF.offen.kam({n} / {max(1, N - 1)}).slice(0, 7), 0, -4, 160)"); os.makedirs(os.path.join(OUT, 'd_m'), exist_ok=True); open(os.path.join(OUT, 'd_m', f'{n:04d}.png'), 'wb').write(base64.b64decode(d.split(',')[1]))
                if n == von: json.dump([pg.evaluate(f"PF.offen.kam({j} / {max(1, N - 1)})") for j in range(N)], open(os.path.join(OUT, 'd_kamera.json'), 'w'))
    c.close()


def main():
    port, was = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'karte')
    with lib.browser() as b:
        if was == 'karte': karte(b, port)
        elif was == 'flug': flug(b, port)
        elif was.startswith('probe/'): probe(b, port, was[6:].split(','))
        else:
            datei = 'eben' if re.match(r'p\d', was) else 'schrebergarten' if re.match(r'q\w', was) else os.environ.get('PAKET') or hole(b, port)
            if was.startswith('held/'): held(b, port, was[5:].split(','), datei)
            else: szenen(b, port, was.split(','), datei)
    print('RESULT film_produkt: fertig nach', round(time.time() - T0), 's', flush=True)


if __name__ == '__main__': main()

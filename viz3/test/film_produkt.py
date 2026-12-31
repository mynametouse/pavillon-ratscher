# The pictures of the product film (docs/planer/produktfilm.md), drawn by the general planner itself on GitHub's machines. No test. A public place only: a museum's garden in Murnau.
#   film_produkt:karte            the way from the address to the plot; everything the official services answered is kept beside it (out/film_produkt/murnau.zip), so that it can be drawn again anywhere
#   film_produkt:probe/<garden>,<garden>      stills of whole gardens from every place somebody may stand, by day, in the low sun, in the evening
#   film_produkt:<scene>[/from-to]            a scene of tools/film/szenen/produkt_szenen.js
import base64, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

SZENEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools', 'film', 'szenen')
ZUFALL = "(() => { let a = 20261231; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()"
ORT, STELLE = 'Kottmüllerallee 6, Murnau', (47.6747069, 11.1965919, 19)  # (the search of OpenStreetMap turns GitHub's machines away now and then: the place is known, the way to it is the same)
OUT = lib.out('film_produkt'); T0 = time.time()
VOLL = "header.kopf, #tafel, .gk-knoepfe, .gk-modus { display: none !important } main { display: block !important } #bild { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important }"


def sag(*a): print(f'[{time.time() - T0:4.0f} s]', *a, flush=True)


def seite(b, w, h, dpr=1.0, har=None):
    kw = dict(record_har_path=har, record_har_url_filter=re.compile('^https://'), record_har_content='attach') if har else {}
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, locale='de-DE', timezone_id='Europe/Berlin', bypass_csp=True, service_workers='block', **kw)
    c.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false }); try { sessionStorage.setItem('pav-soft', '1'); } catch (e) {}"); c.add_init_script(ZUFALL)
    if os.environ.get('HAR'): c.route_from_har(os.environ['HAR'], url=re.compile('^https://'), not_found='abort')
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
    sag('found', pg.evaluate("document.getElementById('tafel').innerText.replace(/\\s+/g, ' ').slice(0, 400)"))


def garten(pg, tier='hoch'):
    pg.evaluate("t => { try { localStorage.setItem('gp-' + PLANER.S.id + '-tier', t); } catch (e) {} }", tier)
    pg.click('button:has-text("Passt so, in 3D öffnen")'); pg.wait_for_url('**/garten.html?g=*', timeout=120000); bis(pg, "window.PAV_LOADED && window.GG && GG.on", 420); pg.wait_for_timeout(5000)
    try: pg.locator('#gpankunft [data-an=selbst]').click(timeout=30000)
    except Exception: sag('note no greeting')
    for f in ('produkt.js', 'produkt_szenen.js'):
        if os.path.exists(os.path.join(SZENEN, f)): pg.evaluate(open(os.path.join(SZENEN, f), encoding='utf-8').read() + '\n;0')
    sag('garden open', pg.evaluate("JSON.stringify([PF.leinwand().width, PF.leinwand().height, GAME.RENDER.tier, SITE.start, SITE.garden.length])"))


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


def main():
    port, was = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'karte')
    with lib.browser() as b:
        if was == 'karte': karte(b, port)
        elif was.startswith('probe/'): probe(b, port, was[6:].split(','))
    print('RESULT film_produkt: fertig nach', round(time.time() - T0), 's', flush=True)


if __name__ == '__main__': main()

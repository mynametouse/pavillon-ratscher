# the aerial photo in the 3D garden of any property („Vergleichen: Luftbild“, gg/gg_luftbild.js through planer/naht_karte.py, src/grund/welt/luftbild.js): a property of one's own from the made-up map,
# opened in 3D. The photo is asked for when it is wanted and not before; it lies where it belongs, its source beside it; the border is put right against it and stays so; no photo: a sentence.
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_karte_3d       (needs the website's files in viz3/dist)
import sys, os, re, json, math, time, base64, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
from planer_bild import bild as foto
port = sys.argv[1]; nur = lib.parts(['foto', 'ohne', 'anders', 'haus', 'gross', 'nah', 'regen', 'regen-ohne', 'schutz', 'boden', 'dach'])
OUT = lib.out('planer_karte_3d'); ck = lib.Checks('planer_karte_3d'); errs = []; fremd = []
def bild(pg, name): foto(pg, OUT, name)
def seite(b, aus=()):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); G = M.route(ctx, aus); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); pg.on('request', lambda r: '/luftbild/' in r.url and 'localhost' in r.url and fremd.append(r.url)); return ctx, pg, G
def garten(pg, url):
    pg.goto(url); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.GG && GG.on", timeout=120000); pg.wait_for_timeout(900)
def eigen(pg):
    pg.goto(f'http://localhost:{port}/planer/neu.html#ort=50.9836,11.0276,18.8'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()', timeout=20000)
    pg.mouse.click(820, 330); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000); pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function('PLANER.S.schritt === 3')
    return pg.evaluate("(async () => { const r = await PLANER.sichern(); return r; })()") if pg.evaluate('!!PLANER.sichern') else None
fotos = lambda G: [u for art, u in G if art == 'luftbild']
# the photo of the land round the property: the map fetches it ahead while somebody reads its last step (grund/daten/frisch_vorab.js) and the garden takes it from there. Whoever clicks sooner cuts it off, then the garden asks
land = lambda G: [u for u in fotos(G) if 'WIDTH=1600' in u]
einmal = lambda F: 1 <= len(F) <= 2
def im_plan(pg): # the plan stands still: 400 ms and six pictures. GitHub's computer without a graphics card draws one in seconds, the first ones of a garden most of all
    t0 = time.time(); pg.wait_for_function("""(() => { const P = GAME.P, k = [P.mode, P.tx, P.ty, P.th].join(), S = window.__plan || {}; if (P.mode !== 'top' || (window.GGANSICHT && GGANSICHT.fliegt) || S.k !== k) window.__plan = { k, t: performance.now(), n: 0 }; return ++window.__plan.n > 6 && performance.now() - window.__plan.t > 400; })()""", timeout=150000)
    if time.time() - t0 > 10: print(f'note the plan stood still after {time.time() - t0:.0f} s')
# the land round the property (welt/luftboden.js) comes by itself, after the garden
umland = lambda pg: pg.wait_for_function('window.LUFTBODEN && LUFTBODEN.zustand().fertig', timeout=40000) and pg.evaluate('LUFTBODEN.zustand()')
# the colour of the page round a point of the ground, 10 m beyond the west side of the property, seen in the plan
FARBE = """async b => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data, s = [0, 0, 0];
  for (let k = 0; k < d.length; k++) if (k % 4 < 3) s[k % 4] += d[k]; return s.map(v => Math.round(v / (d.length / 4))); }"""
def rand(pg):
    p = pg.evaluate("""(() => { const g = GBLAGE.garten, x = Math.min(...g.map(p => p[0])) - 10, y = g.reduce((a, p) => a + p[1], 0) / g.length, S = document.querySelector('#stage canvas').getBoundingClientRect(); SITEPLAN.ground({ clientX: 9, clientY: 9 });
      const v = new THREE.Vector3(x, KERN.ground(x, y) || 0, -y).project(GAME.cam); return [S.left + (v.x + 1) / 2 * S.width, S.top + (1 - v.y) / 2 * S.height]; })()""")
    return pg.evaluate(FARBE, base64.b64encode(pg.screenshot(clip={'x': p[0] - 10, 'y': p[1] - 10, 'width': 20, 'height': 20})).decode())
# the colour there once it differs from a as much as wie(d) says – a slow computer draws the plan anew after a while
def warte(pg, a, wie, zeit=90):
    ende = time.time() + zeit; c = None
    while c is None or (not wie(max(abs(x - y) for x, y in zip(a, c))) and time.time() < ende): pg.wait_for_timeout(500); c = rand(pg)
    return c
# the made-up photo has squares of 16 m (planer_karte_muster.foto), the lighter ones where the numbers of column and row are not both even or both odd: every place that is not near an edge of one shows its own
def lage(pg):
    o = pg.evaluate('GRUNDSTUECK.ort'); k = math.cos(math.radians(o['lat'])); falsch, n = [], 0
    mx, my = M.R * math.radians(o['lon']), M.R * math.log(math.tan(math.pi / 4 + math.radians(o['lat']) / 2))
    for x, y in [(x, y) for x in range(-100, 101, 9) for y in range(-100, 101, 9) if max(abs(x), abs(y)) > 60]:
        u, v = (mx + x / k) / 1.59 / 16, (my + y / k) / 1.59 / 16 # (over so few metres Web Mercator is the metre, stretched; the earth's flattening makes up 30 cm here)
        if min(u % 1, 1 - u % 1, v % 1, 1 - v % 1) < .12: continue
        n += 1; f = pg.evaluate('([x, y]) => LUFTBODEN.farbe(x, y)', [x, y]); hell = (math.floor(u) & 1) ^ (math.floor(v) & 1)
        if abs(f[1] - (138 if hell else 131)) > 3: falsch.append([x, y, f]) # (124 in the photo: what is darker than its middle comes up to it, LUFTREIN.schatten)
    return n > 60 and not falsch, [n, falsch[:6]]
# round every corner of the border, metre by metre: how many places lie more than 0.9 m from it, and those of them where the photo counts on the property or does not count beyond it
DECKT = """(() => { const g = GBLAGE.garten, falsch = []; let n = 0; for (const c of g) for (let a = -4; a <= 4; a += .5) for (let b = -4; b <= 4; b += .5) { const x = c[0] + a, y = c[1] + b; let drin = false, weit = 9;
  g.forEach((p, i) => { const q = g[(i + 1) % g.length], u = q[0] - p[0], v = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * u + (y - p[1]) * v) / (u * u + v * v))); weit = Math.min(weit, Math.hypot(p[0] + u * t - x, p[1] + v * t - y)); if (p[1] > y !== q[1] > y && x < p[0] + (u * (y - p[1])) / v) drin = !drin; });
  if (weit < .9) continue; n++; const f = LUFTBODEN.farbe(x, y)[3]; if (drin ? f > 40 : f < 215) falsch.push([+x.toFixed(1), +y.toFixed(1), drin, f]); } return [n, falsch.length, falsch.slice(0, 4)]; })()"""
# the picture's corners against the ground: SITEPLAN.ground of a corner on the page is that corner in the world
ECKEN = """(() => { const K = LUFTWELT.kasten, i = document.querySelector('.gg-luft-bild'), m = new DOMMatrix(getComputedStyle(i).transform), s = document.querySelector('#stage').getBoundingClientRect(), w = i.naturalWidth, h = i.naturalHeight;
  return [[0, 0, K.x0, K.y1], [w, 0, K.x1, K.y1], [0, h, K.x0, K.y0], [w, h, K.x1, K.y0]].map(([u, v, x, y]) => { const p = m.transformPoint(new DOMPoint(u, v)), g = SITEPLAN.ground({ clientX: s.left + p.x, clientY: s.top + p.y }); return +Math.hypot(g[0] - x, g[1] - y).toFixed(2); }); })()"""

with lib.browser() as b:
    if 'foto' in nur:
        ctx, pg, G = seite(b); eigen(pg); pg.get_by_role('button', name='In 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000)
        garten(pg, pg.url + '&gg&novoegel'); u = umland(pg); F = land(G); q = urllib.parse.parse_qs(urllib.parse.urlparse((F or ['?'])[0]).query)
        ck('the land round the property comes by itself, once the garden stands: one photo, of the state it lies in', u['da'] and u['an'] and einmal(F) and all('geoportal-th' in f for f in F) and q['WIDTH'] == q['HEIGHT'] == ['1600'], [u, F])
        g = pg.evaluate("GBLAGE.garten.map(p => p.slice(0, 2))"); m = [sum(p[i] for p in g) / len(g) for i in (0, 1)]; ck('on the property the ground stays the garden\'s, beyond the border the photo counts, and not at the edge of the picture', pg.evaluate("([m, g]) => [LUFTBODEN.farbe(...m)[3], Math.min(...g.map(p => { const d = Math.hypot(p[0] - m[0], p[1] - m[1]), k = (d + 4) / d; return LUFTBODEN.farbe(m[0] + (p[0] - m[0]) * k, m[1] + (p[1] - m[1]) * k)[3]; })), LUFTBODEN.farbe(m[0] - 119, m[1])[3] < 8]", [m, g]) == [0, 255, True], [m, g])
        ck('it lies where it belongs, north is north', *lage(pg))
        t = pg.locator('#geoattr'); ck('its source stands at the edge of the page, and that the border is official', t.is_visible() and 'Umgebung: Luftbild Mai 2024 © GDI-Th, CC BY 4.0' in t.inner_text() and 'Grenze: amtlich, © GDI-Th, CC BY 4.0' in t.inner_text() and t.locator('a[href*=creativecommons]').count() == 1, t.inner_text()); bild(pg, '0-umland')
        r = pg.evaluate("(() => { const a = document.querySelector('#geoattr').getBoundingClientRect(); return ['#ggbib', '#ggtop', '#ggeig', '#gghebel'].filter(s => { const e = document.querySelector(s), b = e && e.getBoundingClientRect(); return b && b.width && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; }); })()"); ck('… and covers nothing', r == [], r)
        # everybody whose data the garden stands on: one click away (every licence wants that), and the escape key closes the list and nothing else
        Q, k = t.get_by_role('button', name='Quellen'), pg.locator('#gpquellen'); ck('the list of sources waits behind a button', Q.count() == 1 and not k.count()); Q.click(); w = k.inner_text() if k.count() else ''; bild(pg, '0-quellen')
        ck('„Quellen“ names them all: the parcels, the photo, the soil, the areas, each with its licence and its day', k.is_visible() and all(x in w for x in ('© GDI-Th', '© GeoBasis-DE / BKG', 'BÜK200, © BGR', 'WasserBLIcK/BfG', 'CC BY 4.0', 'Luftbild', 'Stand ')) and k.locator('li').count() == pg.evaluate('QUELLENTAFEL.liste().length') >= 6, w)
        ck('… its links say where they lead, and lead there in a tab of their own', k.locator('a').count() >= 2 and k.locator('a').evaluate_all("L => L.every(a => a.href.startsWith('https://') && new URL(a.href).hostname.endsWith(a.textContent.trim()) && a.target === '_blank' && /noopener/.test(a.rel))"), k.locator('a').evaluate_all('L => L.map(a => a.outerHTML)'))
        r = pg.evaluate("(() => { const a = document.querySelector('#gpquellen').getBoundingClientRect(), b = document.querySelector('#geoattr').getBoundingClientRect(); return [a.left >= 0, a.top >= 0, a.right <= innerWidth, a.bottom <= b.top + 1, document.querySelector('#gpquellen').scrollWidth <= document.querySelector('#gpquellen').clientWidth]; })()"); ck('… it stands above the line, whole on the page', r == [True] * 5, r)
        pg.evaluate("GG.bibliothek.zeige('bau')"); pg.keyboard.press('Escape'); ck('… the escape key closes it and gives the button back', not k.is_visible() and pg.evaluate("document.activeElement?.dataset.quellen !== undefined"), pg.evaluate('document.activeElement?.outerHTML'))
        Q.click(); ck('… it opens again, and a click beside it closes it', k.is_visible()); pg.mouse.click(900, 300); ck('… (closed)', not k.is_visible())
        pg.evaluate("GG.ansicht('plan', { ganz: true })"); im_plan(pg); a = rand(pg); t.locator('[data-umland]').click(); c = warte(pg, a, lambda d: d > 8); ck('one click puts it away, one brings it back', max(abs(x - y) for x, y in zip(a, c)) > 8 and not pg.evaluate('LUFTBODEN.zustand().an') and 'zeigen' in t.inner_text() and 'Luftbild Mai' not in t.inner_text(), [a, c, t.inner_text()])
        t.locator('[data-umland]').click(); c = warte(pg, a, lambda d: d < 3)
        ck('… as it was', max(abs(x - y) for x, y in zip(a, c)) < 3 and pg.evaluate('LUFTBODEN.zustand().an'), [a, c])
        pg.evaluate("GG.ansicht('vogel')"); pg.wait_for_timeout(1200); n = len(fotos(G)); pg.evaluate("GG.bibliothek.zeige('bestand')"); pg.wait_for_selector('[data-heute=luft]', timeout=15000); pg.wait_for_timeout(600); bild(pg, '1-regal')
        ck('the sharper photo of the plan is not asked for before it is wanted', len(fotos(G)) == n, fotos(G)[n:])
        ck('the shelf „Heute“ leads to it, with a small plan of this garden', pg.locator('[data-heute=luft] svg polygon').count() >= 1 and 'Stimmt hier alles?' in pg.locator('[data-heute=luft]').inner_text())
        pg.locator('[data-heute=luft]').click(); im_plan(pg); pg.wait_for_function('GGLUFT.zustand().zeigt', timeout=30000); pg.wait_for_timeout(900); z = pg.evaluate('GGLUFT.zustand()'); bild(pg, '2-foto')
        ck('one click: the plan with the photo under it', z['an'] and z['da'] and z['zeigt'] and z['panel'], json.dumps(z))
        F = fotos(G)[n:]; q = urllib.parse.parse_qs(urllib.parse.urlparse(F[0]).query)
        ck('asked once, of the state the property lies in', len(F) == 1 and 'geoportal-th' in F[0] and q['LAYERS'] == ['th_dop'], F)
        e = pg.evaluate(ECKEN); ck('it lies where it belongs: the corners within 60 cm', max(e) < 0.6, e)
        pg.evaluate('GAME.P.tx += 5; GAME.P.ty -= 4; GAME.P.th *= 0.75; 0'); e = [99]
        for _ in range(60): # (the photo moves along with the plan's next picture: a slow computer needs more than half a second for that one)
            pg.wait_for_timeout(250); e = pg.evaluate(ECKEN)
            if max(e) < 0.6: break
        ck('… and stays there when the plan is moved and zoomed', max(e) < 0.6, e)
        t = pg.locator('#ggluft'); ck('source and licence stand beside it', 'GDI-Th' in t.inner_text() and 'CC BY 4.0' in t.inner_text() and t.locator('a[href*=creativecommons]').count() == 1, t.inner_text())
        ck('… and when it was taken', 'Luftbild Mai 2024' in t.inner_text() and [a for a, _ in G].count('tag') >= 1, t.inner_text())
        ck('nothing of the other garden in the words', not any(w in t.inner_text() + t.inner_html() for w in ('April 2024', 'Echten Platz', 'Alte Lage')), t.inner_text())
        r = t.locator('[data-luft-mix]'); r.evaluate("e => { e.value = 100; e.dispatchEvent(new Event('input', { bubbles: true })); }"); ck('the slider goes from the model to the photo', pg.evaluate("document.querySelector('.gg-luft-bild').style.opacity") == '1')
        ck('the cards of the shelf show the photo now', pg.evaluate("GGLUFT.linienBild('grenze')").count('<image href="blob:') == 1)
        # the border: a corner dragged by hand, kept when the page is opened again
        pg.evaluate("GGLUFT.was('grenze')"); pg.evaluate("GG.ansicht('plan', { ganz: true })"); im_plan(pg); pg.wait_for_timeout(700); alt = pg.evaluate('GBLAGE.garten.map(p => p.slice())')
        k = pg.evaluate("""(() => { const E = [...document.querySelectorAll('#topsvg .gg-luft-e')].map(c => { const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); return E.find(p => document.elementFromPoint(...p)?.closest('#topsvg, canvas')) || E[0]; })()""")
        pg.mouse.move(*k); pg.mouse.down(); pg.mouse.move(k[0] + 14, k[1] + 9, steps=5); pg.mouse.up(); pg.wait_for_timeout(500); neu = pg.evaluate('GBLAGE.garten.map(p => p.slice())'); bild(pg, '3-grenze')
        d = [round(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** .5, 2) for p, q in zip(alt, neu)]; ck('one corner of the border was put right', len(alt) == len(neu) and sum(v > .2 for v in d) == 1, d)
        try: pg.wait_for_function('(() => (' + DECKT + ')[1] === 0)()', timeout=10000, polling=500) # (it follows twice a second, on a slow computer more slowly)
        except Exception: pass
        r = pg.evaluate(DECKT); ck('… and the photo round the property goes along with it', max(d) > 1 and r[0] > 500 and r[1] == 0, [d, r])
        t = pg.locator('#geoattr'); pg.wait_for_function("document.querySelector('#geoattr').textContent.includes('von Hand geändert')", timeout=8000); ck('… the line says that the border was changed by hand', 'Grenze: amtlich, von Hand geändert' in t.inner_text(), t.inner_text())
        pg.wait_for_function('window.PLANER_GESICHERT', timeout=30000); garten(pg, pg.url); ck('… and is still there when the garden is opened again', pg.evaluate('GBLAGE.garten.map(p => p.slice())') == neu)
        ck('nothing of the other garden in the store', pg.evaluate("Object.keys(localStorage).filter(k => !k.startsWith('gp-')).length") == 0 and pg.evaluate('GP_WACHE.verstoesse.length') == 0); G.los(); ctx.close()
    if 'ohne' in nur:
        # no photo comes: a sentence, a second try, and the plan can be worked on
        ctx, pg, G = seite(b, aus=('luftbild',)); eigen(pg); pg.get_by_role('button', name='In 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); garten(pg, pg.url + '&gg&novoegel'); u = umland(pg); n = len(fotos(G))
        t = pg.locator('#geoattr').inner_text(); ck('no photo of the land round it: the garden stands as before, only the border is named', not u['da'] and t.startswith('Grenze: amtlich') and 'Umgebung' not in t and 'Luftbild' not in t, [u, t])
        pg.evaluate("GGLUFT.oeffne('grenze')"); im_plan(pg); pg.wait_for_function("(document.querySelector('.gg-luft-satz') || {}).textContent?.includes('antwortet')", timeout=30000); t = pg.locator('#ggluft').inner_text(); bild(pg, '4-kein-foto')
        ck('the service is down: it says so and offers another try', 'Das Luftbild in Thüringen antwortet gerade nicht.' in t and 'Noch einmal' in t and not pg.evaluate('GGLUFT.zustand().zeigt'), t)
        ck('the border can be put right all the same', pg.locator('#topsvg .gg-luft-e').count() >= 4)
        a = len(fotos(G)); pg.locator('[data-luft=nochmal]').click(); pg.wait_for_timeout(900); ck('… and the other try asks again', len(fotos(G)) > a > n, [n, a, len(fotos(G))])
        # an invented garden has none
        a = len(fotos(G)); garten(pg, f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel'); ck('… nor does an invented garden ask for one', not umland(pg)['da'] and len(fotos(G)) == a, fotos(G)[a:]); pg.evaluate("GGLUFT.oeffne('baum')"); im_plan(pg); pg.wait_for_selector('.gg-luft-satz', timeout=15000); pg.wait_for_timeout(500); bild(pg, '5-erfunden')
        ck('an invented garden has no photo and says so', 'erfunden' in pg.locator('.gg-luft-satz').inner_text() and len(fotos(G)) == a and pg.locator('[data-luft=nochmal]').count() == 0, pg.locator('#ggluft').inner_text())
        ck('its houses, those next door, its ways and its brook are drawn over the plan', all(pg.locator('#topsvg .gg-luft-' + k).count() for k in ('haus', 'nb', 'weg', 'bach', 'baum'))); G.los(); ctx.close()
    if 'anders' in nur:
        # the service wants to be asked another way and says so (grund/karte/auskunft.js): the photo comes, where it belongs
        ctx, pg, G = seite(b, aus=('luftbild-anders',)); eigen(pg); pg.get_by_role('button', name='In 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); garten(pg, pg.url + '&gg&novoegel'); u = umland(pg); F = land(G); n = len(fotos(G))   # (the map found the way, this page knows it from there)
        ck('a service that wants to be asked another way: the land round the property comes all the same, asked once, where it belongs', u['da'] and einmal(F) and all('CRS=EPSG:4326' in f for f in F) and lage(pg)[0], [u, F, lage(pg)])
        pg.evaluate("GGLUFT.oeffne('dinge')"); im_plan(pg); pg.wait_for_function('GGLUFT.zustand().zeigt', timeout=30000); pg.wait_for_timeout(600); F = fotos(G)[n:]; e = pg.evaluate(ECKEN); bild(pg, '8-anders')
        ck('… and the photo under the plan, asked the right way at once', len(F) == 1 and 'CRS=EPSG:4326' in F[0] and max(e) < 0.6, [F, e]); G.los(); ctx.close()
    if 'haus' in nur:
        # the houses of the packet are things of today: put right on the photo's plan, moved, turned and taken away in a draft
        ctx, pg, G = seite(b); garten(pg, f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel'); pg.evaluate("GGLUFT.oeffne('dinge')"); im_plan(pg)
        D = pg.evaluate("GBBEST.dinge().map(d => [d.key, d.name, d.art])"); ck('both houses of the garden are things of today', len(D) == 2 and all(a == 'haus' for _, _, a in D), D)
        FUSS = "k => GPLAN.site().buildings.find(b => b.key === k)?.foot.map(p => p.map(v => +v.toFixed(2)))"
        ORT = "k => { const r = GBBEST.ding('h:' + k).r.c, S = document.querySelector('#stage canvas').getBoundingClientRect(); SITEPLAN.ground({ clientX: 9, clientY: 9 }); const p = new THREE.Vector3(r[0], KERN.ground(r[0], r[1]) || 0, -r[1]).project(GAME.cam); return [S.left + (p.x + 1) / 2 * S.width, S.top + (1 - p.y) / 2 * S.height]; }"
        k = [k for k, n, a in D if n == 'Garage'][0][2:]; f0 = pg.evaluate(FUSS, k); p = pg.evaluate(ORT, k); wpp = pg.evaluate('SITEPLAN.wpp()')
        ck('its walls stand where the packet has them', max(abs(a - b) for q, r in zip(sorted(f0), sorted(pg.evaluate("k => GRUNDSTUECK.bestand.find(d => d.id === k).grundriss", k))) for a, b in zip(q, r)) < .02, f0)
        pg.mouse.click(*p); im_plan(pg); ck('a click on it chooses it', pg.evaluate("GG.sel && GG.sel.art + ':' + GG.sel.id") == 'heute:' + k, pg.evaluate('JSON.stringify(GG.sel)')); p = pg.evaluate(ORT, k); wpp = pg.evaluate('SITEPLAN.wpp()')
        pg.mouse.move(*p); pg.wait_for_timeout(100); pg.mouse.down(); pg.mouse.move(p[0] + 3 / wpp, p[1] - 2 / wpp, steps=8); pg.wait_for_timeout(100); pg.mouse.up(); pg.wait_for_timeout(700); f1 = pg.evaluate(FUSS, k); bild(pg, '6-haus-gezogen')
        d = [[round(b - a, 2) for a, b in zip(q, r)] for q, r in zip(f0, f1)]; ck('dragged on the plan it stands three metres further east and two north, for the adviser, too', all(abs(x - 3) < .3 and abs(y - 2) < .3 for x, y in d), [d, p, wpp, pg.evaluate('JSON.stringify(GG.sel)')])
        U = pg.evaluate("[...document.querySelectorAll('#topsvg .gg-luft-haus, #topsvg .gg-luft-ding')].map(e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })"); p = pg.evaluate(ORT, k)
        ck('each house has one outline, that of the garage goes along with it', len(U) == 2 and sum(max(abs(u[0] - p[0]), abs(u[1] - p[1])) < 4 for u in U) == 1, [U, p])
        ck('… in the garden of today, not in the draft', pg.evaluate("k => !!SITEPLAN.siteState().heute?.ding?.[k] && !GBBEST.aend('h:' + k)", k), pg.evaluate("JSON.stringify(SITEPLAN.siteState().heute || null)"))
        w = pg.evaluate("k => { const H = HEUTE.get(k), v = new THREE.Vector3(); H.root.updateMatrixWorld(true); let n = 0; H.root.traverse(o => o.isMesh && n++); return [n, H.col[1] - H.col[0], GAME.COL.slice(...H.col).every(c => c[9])]; }", k); ck('its walls stop a walker at the new place', w[0] > 0 and w[1] >= 4 and w[2], w)
        pg.keyboard.press('Control+z'); pg.wait_for_timeout(500); ck('one step of „Rückgängig“ takes it back', pg.evaluate(FUSS, k) == f0, pg.evaluate(FUSS, k))
        # without the photo: the draft's
        pg.evaluate("GGLUFT.zeige(false)"); pg.wait_for_timeout(400); pg.evaluate("k => GBAU.bestand('h:' + k, { dx: -2, dy: 0, da: 15 })", k); pg.wait_for_timeout(500); f2 = pg.evaluate(FUSS, k); ck('moved and turned in the draft', f2 != f0 and bool(pg.evaluate("k => GBBEST.aend('h:' + k)", k)), f2)
        pg.evaluate("k => GBAU.bestand('h:' + k, { weg: true })", k); pg.wait_for_timeout(500); ck('taken away in the draft: the adviser no longer counts it', pg.evaluate(FUSS, k) is None and not pg.evaluate("k => HEUTE.get(k).root.visible", k))
        pg.evaluate("k => GBAU.bestand('h:' + k, null)", k); pg.wait_for_timeout(400); ck('… and back', pg.evaluate(FUSS, k) == f0)
        # the shelf „Heute“ names each building once
        pg.evaluate("GG.ansicht('vogel')"); pg.evaluate("GG.bibliothek.zeige('bestand', 'Gebäude')"); pg.wait_for_timeout(1500); bild(pg, '7-regal-haeuser')
        t = [x.strip() for x in pg.locator('#ggbib .gg-card b').all_inner_texts()]; ck('the shelf „Heute“ has each building once, none of the neighbours', t.count('Haus') == 1 and t.count('Garage') == 1 and not any('Nachbarhaus' in x for x in t), t)
        r = pg.evaluate("[...document.querySelectorAll('#ggbib svg polygon[stroke-dasharray]')].map(q => { const a = q.closest('svg').getBoundingClientRect(), b = q.getBoundingClientRect(); return [b.x - a.x, b.y - a.y, a.right - b.right, a.bottom - b.bottom].map(Math.round); })")  # (light on the photo, dark on the drawn plan, in dashes on both)
        ck('the small plans of the shelf show the whole border', len(r) >= 2 and all(min(q) > 0 for q in r), r); G.los(); ctx.close()
    if 'gross' in nur:
        # a property as large as a park: the whole of it is seen in the plan and from above, and one can step back until the streets round it are seen
        ctx, pg, G = seite(b); pg.goto(f'http://localhost:{port}/planer/neu.html#ort=50.9836,11.0276,18.8'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()', timeout=20000)
        pg.evaluate("PLANER.grenze.setze({ P: [[-90, -50], [80, -60], [95, 45], [-85, 60]], zu: true, S: [], hand: true, o: { lat: 50.9836, lon: 11.0276 } })"); pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function('PLANER.S.schritt === 3')
        pg.get_by_role('button', name='In 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); garten(pg, pg.url + '&gg&novoegel'); u = umland(pg)
        ECKE = """(() => { SITEPLAN.ground({ clientX: 9, clientY: 9 }); GAME.cam.updateMatrixWorld(); return GBLAGE.garten.map(q => { const v = new THREE.Vector3(q[0], KERN.ground(q[0], q[1]) || 0, -q[1]).project(GAME.cam); return [+v.x.toFixed(2), +v.y.toFixed(2)]; }); })()"""
        drin = lambda E: all(abs(x) < 1 and abs(y) < 1 for x, y in E)
        pg.evaluate("GG.ansicht('vogel', { ganz: true })"); pg.wait_for_function("GAME.P.mode === 'orbit' && !GGANSICHT.fliegt", timeout=30000); pg.wait_for_timeout(900); E = pg.evaluate(ECKE); bild(pg, '9-gross-oben'); ck('the whole of a large property is seen from above', drin(E), E)
        pg.evaluate("GG.ansicht('plan', { ganz: true })"); im_plan(pg); E = pg.evaluate(ECKE); bild(pg, '9-gross-plan'); ck('… and in the plan', drin(E), E)
        pg.evaluate("GG.ansicht('vogel', { ganz: true })"); pg.wait_for_function("GAME.P.mode === 'orbit' && !GGANSICHT.fliegt", timeout=30000); pg.wait_for_timeout(500); pg.mouse.move(700, 330)
        for _ in range(12): pg.mouse.wheel(0, 400); pg.wait_for_timeout(60)
        pg.wait_for_timeout(600); r = pg.evaluate('GAME.P.r'); bild(pg, '9-gross-weit'); ck('the wheel steps back until the land round it is seen', r > 250, r); g = pg.evaluate("GBLAGE.garten.map(p => [p[0] * 1.15, p[1] * 1.3]).map(p => LUFTBODEN.farbe(...p))")
        ck('its photo reaches beyond it on every side', u['da'] and all(f and f[3] > 240 for f in g), [u, g]); G.los(); ctx.close()
    if 'nah' in nur:
        # the ground beyond the border at one's feet (grund/welt/nahfoto_glsl.js). A photo of its own: two greens (one colour alone counts as no photo), a grey way of 6 m from south to north, a red smear beside it
        ctx, pg, G = seite(b); grau, rot = (150, 148, 142), (168, 72, 50); Z = [b''.join(bytes(rot if 600 <= i < 640 and voll else grau if 480 <= i < 520 else (96 + i // 100 % 2 * 6, 124 + i // 100 % 2 * 6, 72)) for i in range(1600)) for voll in (0, 1)]
        eigen(pg); ctx.route(lambda u: 'REQUEST=GetMap' in u and 'WIDTH=1600&' in u, lambda r: r.fulfill(status=200, body=M.png(1600, 1600, [Z[700 <= j < 900] for j in range(1600)]), content_type='image/png', headers={'Access-Control-Allow-Origin': '*'}))
        pg.get_by_role('button', name='In 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); garten(pg, pg.url + '&gg&novoegel'); umland(pg); pg.wait_for_function('DETAIL.ready', timeout=60000); pg.wait_for_timeout(1500)
        ORTE = "(() => { const f = LUFTBODEN.farbe, wo = (y, ja) => { const X = []; for (let x = -110; x < 0; x += .05) { const c = f(x, y); if (c && ja(c)) X.push(x); } return [X[0], X[X.length - 1]]; }; return { weg: wo(-30, c => c[2] > 100), rot: wo(0, c => c[0] > 150 && c[1] < 110) }; })()"
        o = pg.evaluate(ORTE); ck('the made-up way and the smear lie beyond the border', 5 < o['weg'][1] - o['weg'][0] < 7 and 5 < o['rot'][1] - o['rot'][0] < 7, o)
        # the ground in front of the eye, seen from 1.7 m, read place by place (metres → colour, the mean of 3 x 3 pixels)
        SIEH = """([x, y, h, X, Y]) => { const c = document.querySelector('#stage canvas'), gl = c.getContext('webgl2'), b = new Uint8Array(c.width * c.height * 4), v = new THREE.Vector3(); window.FREEZE = true; GAME.view(x, y, KERN.ground(x, y) + h, 0, h > 9 ? -89 : -52, 60); GAME.shot(); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, b);
          return Y.map(q => X.map(p => { v.set(p, KERN.ground(p, q), -q).project(GAME.cam); const i = Math.round((v.x + 1) / 2 * c.width), j = Math.round((v.y + 1) / 2 * c.height), s = [0, 0, 0]; if (i < 1 || j < 1 || i > c.width - 2 || j > c.height - 2) return null; for (const k of [-1, 0, 1]) for (const l of [-1, 0, 1]) for (const m of [0, 1, 2]) s[m] += b[((j + l) * c.width + i + k) * 4 + m] / 9; return s; })); }"""
        x = o['weg'][1]; X = [x - 1.5 + .02 * i for i in range(151)]; Y = [-29 + .05 * j for j in range(41)]; F = pg.evaluate(SIEH, [x, -30, 1.7, X, Y]); bild(pg, '10-weg')
        q = lambda c: c[1] / max(c[0], c[2]); im_mittel = lambda P: sum(P) / len(P); stein = [c for z in F for c in z[8:45]]; gras = [c for z in F for c in z[105:143]]; koern = lambda P: (lambda m: im_mittel([(c[1] - m) ** 2 for c in P]) ** .5 / m)(im_mittel([c[1] for c in P]))
        s, g = im_mittel([q(c) for c in stein]), im_mittel([q(c) for c in gras]); gr = lambda c: q(c) > (s + g) / 2
        ck('at one\'s feet a grey way is stone with hardly a tuft on it, and what is green is grass', s < 1 and g > 1.05 and im_mittel([gr(c) for c in stein]) < .04, [s, g, im_mittel([gr(c) for c in stein])])
        z = pg.evaluate("[BWHALM.U.uBwF.value.w, BWHALM.U.tBwF.value?.image.width]"); ck('… the blades ask the same photo where they may stand', z == [1, 1600], z)
        WAS = f'(() => {{ return [{x - 3}, {x + 3}].map(x => BWKARTE.ruleAt(x, -30) & 31); }})()'; z = [pg.evaluate(WAS), pg.evaluate('LUFTBODEN.an(false)') or pg.evaluate(WAS), pg.evaluate('LUFTBODEN.an(true)') or pg.evaluate(WAS)]
        ck('… and no flower stands on that way as long as the photo is shown', z[0] == z[2] and z[0][0] == 0 and z[0][1] > 0 and z[1][0] == z[0][1], z)
        ck('… both with a grain, no smear', koern(stein) > .03 and koern(gras) > .03, [koern(stein), koern(gras)])
        K = [.02 * sum(not gr(c) for c in z) for z in F]; m = im_mittel(K); k = im_mittel([(v - m) ** 2 for v in K]) ** .5; ck('… and its edge runs along tufts, not along a ruler', .04 < k < .4 and abs(m - 1.5) < .3, [m, k])
        x = sum(o['rot']) / 2; unten = pg.evaluate(SIEH, [x, -2, 1.7, [x - .5 + .1 * i for i in range(11)], [-1 + .1 * i for i in range(15)]]); bild(pg, '10-rot'); oben = pg.evaluate(SIEH, [x, 0, 60, [x - 1, x, x + 1], [-2, 0, 2]]); bild(pg, '10-oben'); t = lambda F: (lambda P: sum(c[0] for c in P) / sum(c[1] for c in P))([c for z in F for c in z])
        ck('a red smear is ground at one\'s feet, and red as in the photo from above', t(unten) < 1.35 and t(oben) > 1.6, [t(unten), t(oben)]); G.los(); ctx.close()
    if {'regen', 'regen-ohne', 'schutz', 'boden', 'dach'} & set(nur):
        # where the water stands in a heavy rain (grund/welt/regen.js): the example on a slope, as if it stood in Weimar's park. A made-up federal map: a pool of 16 m on the property, a ditch west of it
        # (the page draws only once it is told to: it loads in a third of the time, and what these windows say needs no picture)
        def echt(pg, dazu=None, **ort):
            pg.add_init_script('window.FREEZE = true')
            D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../planer/beispiele/hang.json'), encoding='utf8')); D['ort'].update(ort); D.update(dazu or {}); D['quellen'] = [{'was': 'Grundstück', 'von': 'Amt', 'lizenz': 'frei', 'stand': '', 'link': ''}]
            pg.route('**/beispiele/hang.json', lambda r: r.fulfill(status=200, body=json.dumps(D), content_type='application/json'))
        HANG = f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel'; regen = lambda G: [u for art, u in G if art == 'regen']; satz = lambda pg: pg.locator('#ggregen').inner_text().replace('\u00a0', ' ')
        da = lambda pg, w: pg.wait_for_function("w => (document.querySelector('#ggregen') || {}).textContent?.replace(/\\u00a0/g, ' ').includes(w)", arg=w, timeout=30000)
        def werkzeug(pg):
            pg.locator('#ggtop [data-gg=werkzeuge]').click(); pg.locator('#ggpop [data-w=starkregen]').click()
    if 'regen' in nur:
        ctx, pg, G = seite(b); echt(pg); garten(pg, HANG); pg.evaluate("window.FREEZE = false; GG.ansicht('plan', { ganz: true })"); im_plan(pg)
        ck('nobody is asked about heavy rain before it is wanted', not regen(G), regen(G))
        pg.locator('#ggtop [data-gg=werkzeuge]').click(); t = pg.locator('#ggpop [data-w=starkregen]'); ck('it stands among the tools that check something, with a word on what it does', 'Starkregen' in t.inner_text() and 'Wo bei viel Regen Wasser steht' in t.inner_text(), t.inner_text()); bild(pg, '11-werkzeuge'); t.click()
        da(pg, 'deines Grundstücks'); im_plan(pg); t = satz(pg); m = re.search(r'Auf ([\d.]+) m² deines Grundstücks \((\d+) %\) steht Wasser, an der tiefsten Stelle 30 bis 50 cm\.', t)
        ck('one click: how much of the property is wet, and how deep', bool(m) and 170 < int(m[1]) < 215, t)
        ck('… what to do with it, and what the colours of the plan mean', 'Dorthin passt ein Teich' in t and pg.locator('#ggregen .gp-regen-skala i').count() == 6, t)
        ck('… how hard it rains for that, what it is reckoned without, and whose map it is', all(w in t for w in ('einmal in 100 Jahren', 'ohne Kanal', '© BKG', 'dl-de/by-2-0')) and pg.locator('#ggregen a[href*=govdata]').count() == 1 and pg.locator('#ggregen a[href*=datenquellen_hwk]').count() == 1, t)
        q = urllib.parse.parse_qs(urllib.parse.urlparse(regen(G)[0]).query); ck('asked once, for the land round the property', len(regen(G)) == 1 and q['layers'] == ['tiefe_agw'] and 480 <= int(q['width'][0]) <= 640, regen(G))
        # (on a slope it lies on the plane nearest to the garden's ground, in perspective: looked at where the garden is – its corners and its middle)
        EK = "(() => { const c = document.querySelector('.gp-regen-bild'), m = new DOMMatrix(c.style.transform), s = document.querySelector('#stage').getBoundingClientRect(), K = REGENWELT.kasten, F = SITE.garden, M = [0, 1].map(k => F.reduce((a, q) => a + q[k] / F.length, 0)); return [...F, M].map(([x, y]) => { const p = m.transformPoint(new DOMPoint((x - K[0]) / (K[2] - K[0]) * c.width, (K[3] - y) / (K[3] - K[1]) * c.height)), g = SITEPLAN.ground({ clientX: s.left + p.x / p.w, clientY: s.top + p.y / p.w }); return +Math.hypot(g[0] - x, g[1] - y).toFixed(2); }); })()"
        e = pg.evaluate(EK); ck('in the plan it lies where it belongs', max(e) < .6, e); bild(pg, '11-regen-plan')
        pg.evaluate('GAME.P.tx += 6; GAME.P.ty -= 5; GAME.P.th *= 0.7; 0'); e = [99]
        for _ in range(60):
            pg.wait_for_timeout(250); e = pg.evaluate(EK)
            if max(e) < .6: break
        ck('… and stays there when the plan is moved and zoomed', max(e) < .6, e)
        # a place clicked in the plan
        ORT = "([x, y]) => { SITEPLAN.ground({ clientX: 9, clientY: 9 }); GAME.cam.updateMatrixWorld(); const S = document.querySelector('#stage canvas').getBoundingClientRect(), v = new THREE.Vector3(x, KERN.ground(x, y) || 0, -y).project(GAME.cam); return [S.left + (v.x + 1) / 2 * S.width, S.top + (1 - v.y) / 2 * S.height]; }"
        M0 = pg.evaluate("(() => { const K = REGENWELT.kasten; return [(K[0] + K[2]) / 2, (K[1] + K[3]) / 2]; })()"); pg.evaluate("GG.ansicht('plan', { ganz: true })"); im_plan(pg); pg.wait_for_timeout(400)
        pg.mouse.click(*pg.evaluate(ORT, [M0[0] + 8, M0[1] + 1])); da(pg, 'Hier 10 bis 30 cm'); pg.mouse.click(*pg.evaluate(ORT, [M0[0] + 2, M0[1] - 12])); da(pg, 'Hier bleibt es trocken'); ck('a click in the plan says how deep it is there', pg.locator('#topsvg .gp-regen-pkt').count() == 1, satz(pg))
        # the harder rain, and back
        pg.locator('#ggregen [data-regen=extrem]').click(); da(pg, '100 Liter'); da(pg, '50 cm bis 1 m'); t = satz(pg); ck('the extreme rain: more water, another map', len(regen(G)) == 2 and 'tiefe_extrem' in regen(G)[1], [t, regen(G)])
        pg.locator('#ggregen [data-regen=selten]').click(); da(pg, 'einmal in 100 Jahren'); pg.wait_for_timeout(300); ck('… and back without asking again', len(regen(G)) == 2 and '30 bis 50 cm' in satz(pg))
        # from above and on foot: water over the ground
        pg.evaluate("GG.ansicht('vogel', { ganz: true })"); pg.wait_for_function("GAME.P.mode === 'orbit' && !GGANSICHT.fliegt", timeout=30000); pg.wait_for_function('REGENWELT.zustand().steht', timeout=30000); pg.wait_for_timeout(600); bild(pg, '11-regen-vogel')
        z = pg.evaluate("([x, y]) => { const W = REGENWELT.netz, p = W.geometry.attributes.position, c = W.geometry.attributes.color; let da = 0, hoch = 0, tief = 9; for (let i = 0; i < p.count; i++) { if (Math.hypot(p.getX(i) - x - 2, -p.getZ(i) - y) > 6) continue; const t = p.getY(i) - FORMEN.grund(p.getX(i), -p.getZ(i)); da++; hoch = Math.max(hoch, t); tief = Math.min(tief, t); } return { sieht: W.visible, da, hoch, tief, bild: getComputedStyle(document.querySelector('.gp-regen-bild')).display, dreiecke: W.geometry.index.count / 3 }; }", M0)
        ck('from above water stands on the ground, as deep as the map says', z['sieht'] and z['da'] > 60 and .05 < z['tief'] and .25 < z['hoch'] < .7 and z['bild'] == 'none' and pg.locator('#ggregen .gp-regen-skala').count() == 0, z)
        # what is planned there
        pg.evaluate("([x, y]) => { window.__a = GBAU.add('laube', x + 2, y, { az: 90, genau: true }); window.__b = GBAU.add('laube', x + 2, y - 14, { az: 90, genau: true }); }", M0); pg.wait_for_function("GBAU.warnings.some(w => w.id === window.__b)", timeout=30000)
        w = pg.evaluate("GBAU.warnings.filter(w => w.k === 'starkregen').map(w => [w.id === window.__a, w.lvl, w.text])"); ck('a hut in the water gets a hint, the one beside it none', len(w) == 1 and w[0][0] and w[0][1] == 'hint' and 'Bei Starkregen steht hier Wasser' in w[0][2], w)
        # away again
        pg.locator('#ggregen [data-weg]').click(); pg.wait_for_timeout(400); ck('closed: the garden is as it was', pg.evaluate("!REGENWELT.zustand().an && !REGENWELT.netz") and not pg.locator('#ggregen').is_visible())
        ck('nothing of the other garden in the store', pg.evaluate('GP_WACHE.verstoesse.length') == 0); G.los(); ctx.close()
    if 'regen-ohne' in nur:
        # what stands in the water is known from the packet, nobody is asked for it. Then the service is down: a sentence and another try
        NASS = {'jahre': 100, 'stand': '2026-12-28', 'flaechen': [{'ab': .1, 'umriss': [[-6, -6], [6, -6], [6, 6], [-6, 6]]}, {'ab': .3, 'umriss': [[-4, -4], [4, -4], [4, 4], [-4, 4]]}]}
        ctx, pg, G = seite(b, aus=('regen',)); echt(pg, {'nass': NASS}); garten(pg, HANG)
        pg.evaluate("window.__a = GBAU.add('laube', 0, 0, { az: 90, genau: true }); window.__b = GBAU.add('laube', 0, -14, { az: 90, genau: true }); 0"); pg.wait_for_function("GBAU.warnings.some(w => w.id === window.__b)", timeout=30000)
        w = pg.evaluate("GBAU.warnings.filter(w => w.k === 'starkregen').map(w => [w.id === window.__a, w.text])"); ck('the adviser knows the wet places from the packet, without asking anybody', len(w) == 1 and w[0][0] and '30 bis 50 cm' in w[0][1] and not regen(G), [w, regen(G)])
        werkzeug(pg); da(pg, 'antwortet gerade nicht'); n = len(regen(G)); bild(pg, '11-regen-aus'); pg.locator('#ggregen [data-regen=nochmal]').click(); pg.wait_for_timeout(900); ck('the service is down: it says so, another try asks again', len(regen(G)) > n >= 1, [n, len(regen(G))]); G.los(); ctx.close()
        # Bavaria has no such map yet
        ctx, pg, G = seite(b, aus=('regen',)); echt(pg, bundesland='BY', lat=48.15, lon=11.59); garten(pg, HANG); werkzeug(pg); da(pg, 'Für Bayern gibt es diese Karte noch nicht'); ck('where there is no such map it says so and shows the way to the one there is', pg.locator('#ggregen a[href*="lfu.bayern.de"]').count() == 1 and pg.locator('#ggregen [data-regen=nochmal]').count() == 0, satz(pg)); bild(pg, '11-regen-bayern'); G.los(); ctx.close()
        # an invented garden
        ctx, pg, G = seite(b); pg.add_init_script('window.FREEZE = true'); garten(pg, HANG); werkzeug(pg); da(pg, 'gibt es nicht wirklich'); ck('an invented garden: it says why there is no map, and asks nobody', not regen(G), satz(pg)); G.los(); ctx.close()
    if 'schutz' in nur:
        # protected areas (grund/welt/schutz.js): the upper half of the example on a slope lies in one, its foot in a flood plain, all of it in a water protection area. A development plan
        # reaches in from the east. The packet says so, nobody is asked
        S = {'stand': '2026-12-28', 'gebiete': [{'art': 'lsg', 'name': 'Musteraue', 'anteil': .45, 'flaechen': [{'umriss': [[-22, 2], [-10, 5], [10, 1], [24, 4], [24, 32], [-22, 32]]}]}, {'art': 'usg', 'name': '', 'anteil': .3, 'flaechen': [{'umriss': [[-22, -32], [24, -32], [24, -8], [-22, -8]]}]}, {'art': 'wsg', 'name': 'Musterquelle', 'zone': 'III a', 'anteil': 1}]}
        BP = {'stand': '2026-12-28', 'plaene': [{'art': 'voll', 'nr': '27', 'name': 'Am Musterhang', 'jahr': 1998, 'anteil': .4, 'flaechen': [{'umriss': [[4, -32], [24, -32], [24, 32], [4, 32]]}], 'seite': 'https://www.bauportal-mv.de/x'}]}
        ctx, pg, G = seite(b); echt(pg, {'schutz': S, 'bplan': BP}, bundesland='SN'); garten(pg, HANG); pg.evaluate("window.FREEZE = false; GG.ansicht('plan', { ganz: true })"); im_plan(pg); pg.wait_for_selector('.gp-schutz-linie text', state='attached', timeout=30000)
        w = pg.evaluate("(() => { const g = document.querySelectorAll('.gp-schutz-linie g'), p = document.querySelector('.gp-schutz-linie path:not(.u)').getBoundingClientRect(), t = document.querySelector('.gp-schutz-linie text').getBoundingClientRect(); return { n: g.length, wort: g[0].textContent, nass: [g[1].getAttribute('class'), g[1].textContent], plan: g[2] && [g[2].getAttribute('class'), g[2].textContent], breit: p.width, ueber: p.top + p.height / 2 - (t.top + t.height / 2) }; })()")
        ck('the plan shows where the protected part begins, its name on that side', w['n'] == 3 and w['wort'] == 'Landschaftsschutzgebiet' and w['nass'] == ['w', 'Überschwemmungsgebiet'] and w['breit'] > 150 and w['ueber'] > 3, w)
        ck('… and the edge of the development plan, with its number', w['plan'] == ['p', 'Bebauungsplan 27'], w)
        ck('nothing is said as long as nothing is planned', not pg.evaluate("GBAU.warnings.length"))
        pg.evaluate("window.__a = GBAU.add('pergola', -4, 11, { az: 180, genau: true }); window.__b = GBAU.add('pergola', 8, -10, { az: 180, genau: true }); 0"); pg.wait_for_function("GBAU.warnings.some(w => w.k === 'wasserschutz')", timeout=30000)
        w = pg.evaluate("GBAU.warnings.filter(w => w.k === 'bplan').map(w => [w.id, w.lvl, w.text])"); ck('… of the plan once, as one thing stands where it holds', w == [[None, 'hint', 'Für einen Teil des Grundstücks gilt: Bebauungsplan 27 „Am Musterhang“. Sieh vor dem Bauen hinein.']], w)
        LI = "(() => [...document.querySelectorAll('#ggpop .gg-hl li')].map(l => [l.textContent, ...[...l.querySelectorAll('a')].map(a => [a.textContent, a.href, a.target, a.rel])]))()"; pg.locator('#ggtop [data-gg=hinweise]').click(); pg.wait_for_selector('#ggpop .gg-hl li'); w = pg.evaluate(LI); bild(pg, '12-schutz-hinweise'); a = [l for l in w if len(l) > 1]
        ck('… and in the list of all hints a link leads to the plan; no other has one', len(w) >= 4 and len(a) == 1 and 'Bebauungsplan 27' in a[0][0] and a[0][1:] == [['Im Bauportal ansehen', 'https://www.bauportal-mv.de/x', '_blank', 'noopener']], w)
        w = pg.evaluate("GBAU.warnings.map(w => (GBAU.warnLi(w).match(/<a [^>]*>[^<]*<.a>/) || [''])[0])"); ck('… so in the panel', sum('bauportal' in s for s in w) == 1 and sum(not s for s in w) == len(w) - 1, w); pg.keyboard.press('Escape')
        w = pg.evaluate("GBZONEN.feld({ typ: 'pergola' }, [], GPLAN.site(), { plants: [] }).gruende"); ck('… it colours no place for the place finder: what it orders there nobody but its text knows', not any('Bebauungsplan' in str(g) for g in w), w)
        w = pg.evaluate("GBAU.warnings.filter(w => /schutz|hochwasser/.test(w.k)).map(w => [w.id === window.__a ? 'a' : w.id === window.__b ? 'b' : w.id, w.lvl, w.k, w.text])"); t = ' '.join(q[3] for q in w)
        ck('the adviser: a hint for what stands in the protected part, a warning for what stands in the flood plain, a hint for the whole plan about the water', [q[:3] for q in w] == [['a', 'hint', 'schutzgebiet'], ['b', 'warn', 'hochwasser'], [None, 'hint', 'wasserschutz']] and 'Steht im Landschaftsschutzgebiet „Musteraue“' in t and 'im Wasserschutzgebiet „Musterquelle“, Zone III a' in t, w); bild(pg, '12-schutz-plan')
        w = pg.evaluate("(() => { const F = GBZONEN.feld({ typ: 'pergola' }, [], GPLAN.site(), { plants: [] }), n = {}; F.lv.forEach((l, i) => { const k = l > 1 ? F.gruende[F.grund[i]] : l ? 'passt' : ''; n[k] = (n[k] || 0) + 1; }); return n; })()")
        ck('the place finder: yellow in the protected part, green outside of it', w.get('im Landschaftsschutzgebiet', 0) > 100 and w.get('im Überschwemmungsgebiet', 0) > 100 and w.get('passt', 0) > 300, w)
        ck('nothing of the other garden in the store', pg.evaluate('GP_WACHE.verstoesse.length') == 0); G.los(); ctx.close()
    if 'dach' in nur:
        # the colours of the roofs (grund/welt/dachfarbe.js): on the photo they are red and grey by turns, one lies in the shade. So are the houses that stand in the 3D garden, the property's own and those
        # next door; the photo comes once and is the ground afterwards. What the shelf keeps knows nothing of it
        ROT, GRAU, DUNKEL = (176, 146, 132), (138, 138, 142), (38, 48, 66); O = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../planer/beispiele/hang.json'), encoding='utf8'))
        H = [h['grundriss'] for h in [d for d in O['bestand'] if d['typ'] == 'haus'] + O['umgebung']['haeuser'][:5]]; soll = [ROT, GRAU, GRAU, ROT, ROT, GRAU, DUNKEL]
        M.BELAG[:] = [(O['ort']['lat'], O['ort']['lon'], [([[-120, 28], [120, 22], [120, 29], [-120, 35]], (150, 150, 150)), *zip(H, soll)])]
        ctx, pg, G = seite(b); echt(pg); garten(pg, HANG); w = pg.evaluate("[...GRUNDSTUECK.bestand.filter(d => d.typ === 'haus'), ...GRUNDSTUECK.umgebung.haeuser.slice(0, 5)].map(h => [h.dachfarbe, !!h.dachfarbeGeschaetzt])")
        rot = lambda h: ((lambda r, b: r / b)(*(int(h[i:i + 2], 16) for i in (1, 5)))); ck('each house has the colour its roof has in the photo', all(c and (rot(c) > 1.5 if s == ROT else rot(c) < 1.1) and not g for (c, g), s in zip(w[:6], soll)), w)
        Q = [[sum(p[k] for p in P) / 4 for k in (0, 1)] for P in H]; nah = min(range(6), key=lambda i: math.dist(Q[i], Q[6]))
        ck('… the one in the shade that of the nearest roof one sees, and says so', w[6] == [w[nah][0], True], [nah, w])
        pg.evaluate("window.FREEZE = false; GG.ansicht('plan', { ganz: true })"); u = umland(pg); F = fotos(G); ck('one photo for the roofs and for the ground', len(F) == 1 and u['da'], [len(F), u]); im_plan(pg); bild(pg, '14-dach')
        # the sunnier side of each roof as the plan shows it
        AUF = "([x, y, z]) => { const v = new THREE.Vector3(x, (KERN.ground(x, y) || 0) + z, -y).project(GAME.cam), S = document.querySelector('#stage canvas').getBoundingClientRect(); return [S.left + (v.x + 1) / 2 * S.width, S.top + (1 - v.y) / 2 * S.height]; }"
        gesehen = []
        for P, m, s in zip(H, Q, soll):
            T = []
            for a, c in ((0, 1), (2, 3), (1, 2), (3, 0)):
                q = [m[k] * .5 + (P[a][k] + P[c][k]) * .25 for k in (0, 1)]; x, y = pg.evaluate(AUF, [*q, 5])
                if 300 < x < 1000 and 90 < y < 560: f = pg.evaluate(FARBE, base64.b64encode(pg.screenshot(clip={'x': x - 4, 'y': y - 4, 'width': 8, 'height': 8})).decode()); T.append((sum(f), round(f[0] / max(1, f[2]), 2)))
            if T: gesehen.append((max(T)[1], 'rot' if s == ROT else 'grau'))
        ck('… and one sees it from above', len({s for _, s in gesehen}) == 2 and min([v for v, s in gesehen if s == 'rot'] or [0]) > 1.25 * max([v for v, s in gesehen if s == 'grau'] or [9]), gesehen)
        ck('named among the sources', pg.evaluate("GRUNDSTUECK.quellen.filter(q => q.was === 'Dachfarben').length") == 1); M.BELAG.clear(); G.los(); ctx.close()
    if 'boden' in nur:
        # the soil (grund/karte/bodenkarte.js): a garden from before the federal map was asked. The plants' shelf asks it, once, and says so; three answers of one's own go before it, what the map knows of lime and water stays
        ctx, pg, G = seite(b); echt(pg, {'boden': None}, bundesland='SN'); garten(pg, HANG); pg.evaluate("window.FREEZE = false; GPLAN.loadData()"); pg.wait_for_function('GPLAN.data.db', timeout=60000)
        KOPF = "((document.querySelector('.gp-so') || {}).innerText || '').replace(/\\u00a0/g, ' ')"; warte_auf = lambda s: pg.wait_for_function(f"({KOPF}).includes({json.dumps(s, ensure_ascii=False)})", timeout=60000, polling=200)
        frage = lambda: [u for a, u in G if a == 'boden']; vorher = len(frage()); pg.locator('#ggbib .gg-regale [data-fach=pflanzen]').dispatch_event('click'); warte_auf('Bodenkarte'); k = pg.evaluate(KOPF); bild(pg, '13-boden')
        ck('the shelf says what the federal soil map knows, and that it is a map', vorher == 0 and 'Dein Boden laut Bodenkarte: Lehmboden, kalkhaltig. Das Grundwasser steht hier oft hoch.' in k and 'Boden prüfen' in k, k)
        pg.evaluate("GPLAN.add('lavendel', 2, -4); GPLAN.add('kulturheidelbeere', 5, -4); 0"); pg.wait_for_function("GPLAN.warnings.some(w => /keine Nässe/.test(w.text))", timeout=60000, polling=200); w = [x.replace('\u00a0', ' ') for x in pg.evaluate("GPLAN.warnings.map(w => w.text + ' | ' + w.why)")]
        ck('… and the adviser what that means for a lavender and a blueberry', any('Lavendel: Verträgt keine Nässe' in x and 'Grundwasser steht hier oft hoch' in x for x in w) and any('kalkhaltig: nur im Moorbeet' in x and 'laut Bodenkarte' in x for x in w), w)
        q = pg.evaluate("GRUNDSTUECK.quellen.filter(q => q.was === 'Boden').map(q => q.von)"); s = pg.evaluate("Object.keys(localStorage).filter(k => /boden/.test(k))"); ck('its source is named, nothing is kept as if it had been answered', len(q) == 1 and 'BGR' in q[0] and s == [], [q, s])
        def tu(s, bis, welcher='first'): getattr(pg.locator(s), welcher).dispatch_event('click'); bis and warte_auf(bis)
        tu('[data-so=boden]', 'Frage 1 von 3'); tu('[data-so="a:haelt"]', 'Frage 2 von 3'); tu('[data-so="a:immer"]', 'Frage 3 von 3'); tu('.gp-so-a [data-so]', None, 'last'); pg.wait_for_function("GRUNDSTUECK.boden.quelle === 'Fingerprobe'", timeout=30000); o = pg.evaluate('GRUNDSTUECK.boden')
        s = pg.evaluate("Object.keys(localStorage).filter(k => /boden/.test(k))"); ck('three answers of one’s own go before the map; what only the map knows stays', o['art'] in ('ton', 'lehm') and o['kalk'] and o['nass'] == 'grund' and s == ['gp-beispiel-hang-boden-v1'] and len(frage()) == 1, [o, s, len(frage())])
        ck('nothing of the other garden in the store', pg.evaluate('GP_WACHE.verstoesse.length') == 0); G.los(); ctx.close()
ck('the photo of the other garden is never loaded', not fremd, fremd); ck.errors(errs); ck.done()

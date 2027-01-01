# trees, hedges and sheds out of the state's own heights in the third step (grund/karte/hochfund.js, oberflaeche.js, wipfel.js): a made-up property in a public park in Dresden, the
# laser's picture out of planer_karte_muster.py. The photo there shows nothing but stripes: all that is found, the heights have found
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_karte_hoehen
import sys, os, re, math, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
from planer_bild import bild as foto
port = sys.argv[1]; nur = sys.argv[2:] or ['da', 'fehlt', 'ohne-foto', 'woanders', 'meter']
OUT = lib.out('planer_karte_hoehen'); ck = lib.Checks('planer_karte_hoehen'); errs = []
def bild(pg, name): foto(pg, OUT, name)
def schritt3(b, aus=(), lat=51.0375, lon=13.7628):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); G = M.route(ctx, aus); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300]))
    pg.goto(f'http://localhost:{port}/planer/neu.html#ort={lat},{lon},18.8'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig()', timeout=20000)
    pg.evaluate("o => PLANER.grenze.setze({ P: [[-15, -20], [15, -20], [15, 20], [-15, 20]], zu: true, S: [], hand: true, o })", {'lat': lat, 'lon': lon}); pg.get_by_role('button', name='Das ist mein Grundstück').click()
    pg.wait_for_function('PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=60000); pg.wait_for_timeout(400); return ctx, pg, G
DINGE = "PLANER.teil.funde.zustand().dinge"
def eigene(G, art):
    """what the step asks for itself. A square is the garden's piece, fetched in advance while somebody looks at what was found (daten/frisch_vorab.js). An address asked twice counts twice"""
    L = [u for a, u in G if a == art]; mass = lambda u: [int(n) for n in re.findall(r'(?:WIDTH=|HEIGHT=|SCALESIZE=x\(|,y\()(\d+)', u)[:2]]; E = [u for u in L if abs(mass(u)[0] - mass(u)[1]) > 2]
    return E + [u for i, u in enumerate(L) if u in L[:i] and u not in E]
def naechste(pg):
    """from the question about the border to what the photo leaves uncertain (one question at a time: grund/baeume/funde.js)"""
    for _ in range(4):
        if pg.locator('.gp-fu-karte').is_visible() or not pg.locator('[data-tu=frage]').count(): return
        pg.click('[data-tu=frage]')
BLAU = """async b => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data;
  let n = 0; for (let k = 0; k < d.length; k += 4) n += d[k + 2] > d[k] + 20; return n / (d.length / 4); }"""
def blau(pg, w, s, o, n):
    """how much of a box on the map (metres) is blue: the made-up photo is all green"""
    a, c = pg.evaluate("K => { const r = PLANER.karte.el.getBoundingClientRect(), Z = PLANER.teil.funde.zustand(); return K.map(p => { const [x, y] = Z.auf(...p); return [x + r.left, y + r.top]; }); }", [[w, n], [o, s]])
    return round(pg.evaluate(BLAU, base64.b64encode(pg.screenshot(clip={'x': a[0], 'y': a[1], 'width': c[0] - a[0], 'height': c[1] - a[1]})).decode()), 3)
bei = lambda L, x, y: next((d for d in L if 'x' in d and math.hypot(d['x'] - x, d['y'] - y) < 1.2), {})
def klick(pg, x, y):
    p = pg.evaluate("([x, y]) => { const r = PLANER.karte.el.getBoundingClientRect(), p = PLANER.teil.funde.zustand().auf(x, y); return [p[0] + r.left, p[1] + r.top]; }", [x, y]); pg.mouse.move(p[0] - 3, p[1] - 2); pg.mouse.move(*p); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(120)

with lib.browser() as b:
    if 'da' in nur:
        ctx, pg, G = schritt3(b); L = pg.evaluate(DINGE); bild(pg, '1-gefunden'); art = [a for a, _ in G]
        ck('the heights are asked for once, with the day they were flown', len(eigene(G, 'hoehen')) == 1 and sum(a == 'hoehe-punkt' and 'aktualitaet' in u for a, u in G) == 1, [u for a, u in G if a.startswith('hoehe')])
        a, t, s = bei(L, -6, 8), bei(L, 8, 11), bei(L, -9, -5)
        ck('a bare tree the photo does not show stands there, as wide and tall as measured', a.get('typ') == 'baum' and a['quelle'] == 'hoehen' and abs(a['krone'] - 8) < 1 and abs(a['hoehe'] - 11) < .5 and a.get('gemessen') == 2024 and 'geschaetzt' not in a and a['sicher'] > .8, a)
        ck('… one taller than the picture can say was asked about', t.get('hoehe') == 21.4 and t.get('gemessen') == 2024 and sum(a == 'hoehe-punkt' and 'aktualitaet' not in u for a, u in G) == 7, t)
        ck('… what is low is a bush, and less sure than a tree', s.get('typ') == 'strauch' and abs(s['hoehe'] - 2.1) < .3 and s['sicher'] < .7, s)
        h = [d for d in L if d['typ'] == 'hecke']; ck('the hedge along the border is one, with its height', len(h) == 1 and abs(h[0]['hoehe'] - 1.7) < .25 and math.dist(h[0]['linie'][0], h[0]['linie'][-1]) > 24, h)
        k = [d for d in L if d['typ'] == 'haus']; ck('a shed that no map knows', len(k) == 1 and k[0].get('funktion') == 'schuppen' and abs(k[0]['first'] - 2.5) < .2 and abs(sum(p[0] for p in k[0]['grundriss']) / 4 - 9) < .3, k)
        # the fullest everyday case in a laptop's window: a protected area with a long name and a flood plain, no house, something uncertain, OpenStreetMap still on its way
        pg.wait_for_function("document.querySelectorAll('.gp-schutz summary').length === 2"); pg.evaluate("PLANER.teil.funde.notiz('Weitere Bäume und Zäune kommen gleich dazu.', true)"); pg.wait_for_timeout(150); bild(pg, '1-voll')
        mass = "(() => { const t = document.querySelector('.gp-fu'), da = s => !!document.querySelector(`[data-tu=${s}]`); return [t.scrollHeight, t.clientHeight, document.querySelector('.gp-schutz summary').textContent, da('keins'), da('alleja') && !document.querySelector('.gp-fu-karte').hidden]; })()"
        voll = pg.evaluate(mass); ck('no map knows a house here: that is asked first, and the panel has room for all of it: nothing to scroll', voll[0] <= voll[1] and 'Musterhochflächen' in voll[2] and voll[3:] == [True, False], voll)
        pg.click('[data-tu=keins]'); naechste(pg); pg.wait_for_timeout(150); bild(pg, '1-unsicher'); voll = pg.evaluate(mass); ck('… none stands here: what is uncertain is asked in its turn, and there is room for that, too', voll[0] <= voll[1] and voll[3:] == [False, True], voll)
        text = pg.inner_text('#tafel'); ck('the panel says how the heights were found, and when; nobody is sent to look for bare trees', 'Höhen 2024 vom Flugzeug aus gemessen.' in text and 'schau genau hin' not in text, text)
        a = pg.locator('.gp-schutz details'); t = a.locator('summary').all_inner_texts(); w = [u for a, u in G if a == 'wasser']; ck('… the flood plain at its foot is said, too: closed, one question and one picture', len(t) == 2 and t[1] == 'Zum Teil im Überschwemmungsgebiet' and not a.nth(1).locator('p').first.is_visible() and ['identify' in u for u in w] == [True, False], [t, w])
        nass = lambda: [blau(pg, -13, -17, 8, -9.3), blau(pg, -13, -8.5, 6, -7.5), blau(pg, -6, -6.7, 6, 2), blau(pg, 17, -17, 24, -6)]; w = nass(); ck('… its edge is on the photo, and nothing else as long as the box is closed', w[1] > .06 and w[0] == w[2] == w[3] == 0, w)
        a.nth(1).locator('summary').click(); pg.wait_for_timeout(250); w = nass(); t = a.nth(1).locator('p').first.inner_text(); bild(pg, '1-hochwasser'); ck('… with a click what that means there', 'Etwa 30 % deines Grundstücks gehören dazu, auf dem Bild schraffiert.' in t and 'Mauern' in t and 'Wasserbehörde' in t and a.nth(1).locator('a').first.get_attribute('href').endswith('whg_2009/__78a.html'), t)
        ck('… and that part is hatched in blue, the dry part and the neighbour’s land are not', w[0] > .08 and w[2] == w[3] == 0, w); a.nth(1).locator('summary').click(); pg.wait_for_timeout(250); w = nass(); ck('… until the box is closed again', w[0] == 0 and w[1] > .06, w)
        p = pg.evaluate("PLANER.teil.funde.zustand().auf(-6, 8)"); r = pg.evaluate("(() => { const r = PLANER.karte.el.getBoundingClientRect(); return [r.left, r.top]; })()"); x, y = p[0] + r[0], p[1] + r[1]
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 30, y + 4, steps=5); pg.wait_for_timeout(150); pg.mouse.up(); pg.wait_for_timeout(120); q = pg.evaluate("[PLANER.teil.funde.zustand().wahl, PLANER.teil.funde.zustand().auf(-6, 8)[0]]")
        ck('pulling at a tree nobody chose moves the map', q[0] is None and 20 < q[1] - p[0] < 40, [p, q])
        klick(pg, -6, 8); text = pg.inner_text('#tafel'); bild(pg, '2-baum'); fuss = pg.evaluate("(() => { const b = document.querySelector('.gp-fu-weiter').getBoundingClientRect(), o = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return [b.top, b.bottom, o && o.className]; })()")
        ck('… and with a tree chosen the way on stays in sight, whatever stands above it', fuss[1] <= 631 and 'gp-fu-weiter' in fuss[2], fuss)
        ck('a click on the tree says where it is from and that its height was measured', 'amtlichen Höhendaten' in text and 'Höhe 2024 vom Flugzeug aus gemessen' in text and 'geschätzt' not in text, text)
        P = pg.evaluate('PLANER.teil.funde.paket()'); q = [q for q in P['quellen'] if 'Laser' in q['was']]; ck('the packet names the source: whose, which licence, when', len(q) == 1 and q[0]['von'] == 'GeoSN' and 'dl-de' in q[0]['lizenz'] and '2024' in q[0]['stand'] and q[0]['link'].startswith('https://'), P['quellen'])
        n = [t for t in (P.get('umgebung') or {}).get('baeume', []) if math.hypot(t[0] - 10, t[1] - 22) < 1.5]; t = bei(L, 8, 11)
        ck('two very tall ones, crown at crown, are two: the shaded relief was asked for, once', len(eigene(G, 'relief')) == 1 and len(n) == 1 and n[0][3] == 21.4 and all(9 < k < 12.5 for k in (n[0][2], t['krone'])), [n, t, [u for a, u in G if a == 'relief']])
        n = [t for t in (P.get('umgebung') or {}).get('baeume', []) if math.hypot(t[0] - 29, t[1]) < 1.2]; ck('the neighbour’s tree goes along, as tall as it is', len(n) == 1 and abs(n[0][3] - 12) < .5, n)
        # taken away and set again by hand: the crown under the click is the measured one
        pg.keyboard.press('Delete'); pg.wait_for_timeout(150); weg = not bei(pg.evaluate(DINGE), -6, 8); pg.click('[data-wz=baum]'); klick(pg, -5, 9); d = bei(pg.evaluate(DINGE), -6, 8); pg.keyboard.press('Escape')
        ck('taken away it is gone; a click into its crown sets it again, measured', weg and d.get('quelle') == 'hand' and abs(d['hoehe'] - 11) < .5 and d.get('gemessen') == 2024 and 'geschaetzt' not in d, d)
        G.los(); ctx.close()
    if 'fehlt' in nur:
        ctx, pg, G = schritt3(b, aus=('hoehen',)); L = pg.evaluate(DINGE); text = pg.inner_text('#tafel'); bild(pg, '3-dienst-fehlt')
        ck('the service of the heights is down: the step goes on as if there were none', not any(d.get('quelle') == 'hoehen' for d in L) and 'Höhendaten' not in text and 'ließ sich nicht lesen' not in text and not any('Laser' in q['was'] for q in pg.evaluate('PLANER.teil.funde.paket().quellen')), text); G.los(); ctx.close()
    if 'ohne-foto' in nur:
        ctx, pg, G = schritt3(b, aus=('luftbild',)); L = pg.evaluate(DINGE); text = pg.inner_text('#tafel'); bild(pg, '4-kein-foto')
        ck('no photo comes: what the heights know is there all the same', bei(L, -6, 8).get('quelle') == 'hoehen' and 'ließ sich nicht lesen' not in text, [text, L]); G.los(); ctx.close()
    if 'woanders' in nur:
        ctx, pg, G = schritt3(b, lat=50.9836, lon=11.0276); ck('a state that gives no such heights is not asked', not any(a.startswith('hoehe') for a, _ in G) and pg.evaluate(DINGE) is not None, [a for a, _ in G]); G.los(); ctx.close()
    if 'meter' in nur:
        # North Rhine-Westphalia: numbers in cells of a metre, the surface and the ground, one file each. The trees are in them, a hedge and a shed are too small
        ctx, pg, G = schritt3(b, lat=M.NRW[1], lon=M.NRW[0]); L = pg.evaluate(DINGE); naechste(pg); text = pg.inner_text('#tafel'); bild(pg, '5-meter'); w = eigene(G, 'hoehen')
        ck('cells of a metre: the surface and the ground are asked for, once each', len(w) == 2 and sum('nw_dom' in u for u in w) == sum('nw_dgm' in u for u in w) == 1, w)
        a, t = bei(L, -6, 8), bei(L, 8, 11); ck('… a bare tree stands there, as wide and tall as measured, a very tall one, too', a.get('quelle') == t.get('quelle') == 'hoehen' and a['gemessen'] is t['gemessen'] is True and abs(a['hoehe'] - 11) < .6 and abs(a['krone'] - 8) < 1 and 20 < t['hoehe'] < 22 and 'geschaetzt' not in a, [a, t])
        ck('… what a cell of a metre cannot show is not made up', not any(d.get('quelle') == 'hoehen' and d['typ'] != 'baum' for d in L), L)
        q = [q for q in pg.evaluate('PLANER.teil.funde.paket().quellen') if 'Laser' in q['was']]; ck('… and the panel and the packet say where it is from', 'Höhen vom Flugzeug aus gemessen.' in text and len(q) == 1 and q[0]['von'] == 'Geobasis NRW' and 'zero' in q[0]['lizenz'] and q[0]['link'].startswith('https://'), [text, q]); G.los(); ctx.close()
ck.errors(errs); ck.done()

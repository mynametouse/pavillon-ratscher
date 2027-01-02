# the general garden planner, step „Das habe ich gefunden“ (viz3/src/grund/baeume/funde.js) with a real mouse and real keys, on an invented aerial photo whose truth is known
# (…/planer/probe/baeume.html, viz3/planer/probe/baeume.js). ?finder=wahrheit: the suggestions are the truth itself, every fourth one uncertain, so that this test looks at the
# page and not at how well the finder does; the finder has a look at the same photo at the end.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_baeume
import sys, os, json, math, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_baeume'); ck = lib.Checks('planer_baeume'); errs = []; fehlt = []
with lib.browser() as b:
    pg = b.new_page(viewport={'width': 1280, 'height': 631})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.on('response', lambda r: fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
    bild = lambda name: pg.screenshot(path=os.path.join(OUT, name + '.png'))
    def oeffne(q):
        pg.goto(f'http://localhost:{port}/planer/probe/baeume.html{q}', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=30000)
        pg.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    Z = lambda: pg.evaluate("(() => { const z = PROBE.funde.zustand(); return { wahl: z.wahl, werkzeug: z.werkzeug, dinge: z.dinge, aussen: z.aussen, knoepfe: z.knoepfe, mass: z.mass, sucht: z.sucht, ausfall: z.ausfall }; })()")
    def auf(x, y):  # metres of the property → the page
        return pg.evaluate("([x, y]) => { const r = PROBE.karte.el.getBoundingClientRect(), p = PROBE.funde.zustand().auf(x, y); return [p[0] + r.left, p[1] + r.top]; }", [x, y])
    def ruhe(): pg.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    def klick(x, y, n=1): p = auf(x, y); pg.mouse.move(*p); pg.mouse.click(*p, click_count=n); ruhe()
    def zieh(a, z):
        p, q = auf(*a), auf(*z); pg.mouse.move(*p); pg.mouse.down()
        for i in range(1, 7): pg.mouse.move(p[0] + (q[0] - p[0]) * i / 6, p[1] + (q[1] - p[1]) * i / 6)
        pg.mouse.up(); ruhe()
    gewaehlt = lambda: next((d for d in Z()['dinge'] if d['id'] == Z()['wahl']), None)
    ding = lambda i: next((d for d in Z()['dinge'] if d['id'] == i), None)
    unsicher = lambda: [d for d in Z()['dinge'] if d.get('sicher', 1) < .5]
    satz = lambda: pg.inner_text('.gp-fu-zahl').replace('\u00a0', ' ')
    # (the third: the button to go on is in sight and on top, however much there is to say above it)
    platz = lambda: pg.evaluate("(() => { const e = document.querySelector('.gp-fu'), d = document.documentElement, k = document.querySelector('[data-tu=weiter]'), r = k.getBoundingClientRect(); return [e.scrollWidth <= e.clientWidth, d.scrollWidth <= innerWidth, r.bottom <= innerHeight && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === k]; })()")
    enge = []

    # ---- what was found lies on the photo ----
    oeffne('?finder=wahrheit')
    s = Z(); alle = len(s['dinge']); u0 = unsicher()
    ck('something found, some of it uncertain, the neighbours only to look at', alle > 6 and len(u0) >= 3 and len(s['aussen']) > 0, f"{alle} things, {len(u0)} uncertain, {len(s['aussen'])} outside")
    ck('one question at a time: first what stands along the border', pg.locator('[data-frage=ringsum]').is_visible() and not pg.locator('[data-tu=reihe]').is_visible() and 'Frage 1 von 3' in pg.inner_text('.gp-fr-n')); bild('0_frage'); enge.append(platz()); pg.click('[data-tu=frage]'); ruhe()
    ck('… then what the photo leaves uncertain, with the way on to the next in its own row', pg.locator('.gp-fu-karte [data-tu=frage]').is_visible() and pg.locator('.gp-fr-n').count() == 0)
    ck('the panel counts it', 'Bäume' in satz() and f'Bei {len(u0)} bin ich nicht sicher' in pg.inner_text('.gp-fu-karte'), satz())
    farben = pg.evaluate("(() => { const c = document.querySelector('main canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 404) s.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); return s.size; })()")
    ck('drawn on the photo', farben > 40, farben); bild('1_gefunden'); enge.append(platz())

    # ---- one after the other: Enter, Entf, and the two round buttons ----
    pg.click('[data-tu=reihe]'); ruhe(); erst = gewaehlt()
    ck('one after the other: an uncertain one is chosen', bool(erst) and erst['sicher'] < .5); bild('2_reihe'); enge.append(platz())
    pg.keyboard.press('Enter'); ruhe(); zweit = gewaehlt()
    ck('Enter: right, and on to the next', ding(erst['id'])['sicher'] == 1 and zweit and zweit['id'] != erst['id'] and zweit['sicher'] < .5)
    pg.keyboard.press('Delete'); ruhe()
    ck('Entf: away, and on', ding(zweit['id']) is None and len(unsicher()) == len(u0) - 2)
    dritt = gewaehlt(); k = next((q for q in Z()['knoepfe'] if q['was'] == 'weg'), None)
    ck('the chosen one has its two buttons on the photo', bool(k) and any(q['was'] == 'ja' for q in Z()['knoepfe']))
    if k: r = pg.evaluate("(() => { const r = PROBE.karte.el.getBoundingClientRect(); return [r.left, r.top]; })()"); pg.mouse.click(r[0] + k['x'], r[1] + k['y']); ruhe()
    ck('✕ on the photo takes it away', dritt and ding(dritt['id']) is None)
    pg.keyboard.press('Control+z'); ruhe(); ck('Strg+Z brings it back', dritt and ding(dritt['id']) is not None)
    pg.keyboard.press('Control+y'); ruhe(); ck('Strg+Y takes it away again', dritt and ding(dritt['id']) is None)
    pg.keyboard.press('Escape'); ruhe(); ck('Esc: nothing chosen', Z()['wahl'] is None)

    # ---- the crown pulled, the tree moved ----
    baeume = sorted([d for d in Z()['dinge'] if d['typ'] == 'baum' and d.get('sicher', 1) >= .5 and d['quelle'] == 'luftbild' and d['sicher'] < 1], key=lambda d: -d['krone'])
    frei = lambda d: all(q['id'] == d['id'] or 'x' not in q or math.hypot(q['x'] - d['x'], q['y'] - d['y']) > (q['krone'] + d['krone']) / 2 + 1 for q in Z()['dinge'])
    t = next((d for d in baeume if frei(d)), baeume[0]); klick(t['x'], t['y'])
    ck('a click chooses the tree', Z()['wahl'] == t['id']); bild('3_baum')
    zieh((t['x'] + t['krone'] / 2, t['y']), (t['x'] + t['krone'] / 2 + 1, t['y'])); d = ding(t['id'])
    ck('its rim pulled by 1 m: the crown 2 m wider, confirmed, the height goes along', abs(d['krone'] - t['krone'] - 2) < .25 and d['sicher'] == 1 and d['hoehe'] > t['hoehe'], f"{t['krone']} → {d['krone']}, height {t['hoehe']} → {d['hoehe']}")
    zieh((t['x'], t['y']), (t['x'] + 1.5, t['y'] - 1)); d = ding(t['id'])
    ck('its middle pulled: it stands there', abs(d['x'] - t['x'] - 1.5) < .1 and abs(d['y'] - t['y'] + 1) < .1)
    pg.keyboard.press('ArrowRight'); ruhe(); ck('an arrow pushes it by 10 cm', abs(ding(t['id'])['x'] - d['x'] - .1) < .001)
    for _ in range(3): pg.click('[data-tu=zurueck]')
    ruhe(); d = ding(t['id']); ck('three steps back: as it was found', d['krone'] == t['krone'] and d['x'] == t['x'] and d['sicher'] == t['sicher'])
    p = auf(t['x'], t['y']); pg.mouse.move(*p); pg.mouse.down(); pg.mouse.move(p[0] + 30, p[1], steps=3); w = ding(t['id'])['x']; pg.keyboard.press('Control+z'); pg.keyboard.press('Escape'); pg.mouse.up(); ruhe()
    ck('Esc in the middle of a drag: as it was', w > t['x'] + 1 and ding(t['id']) == d, f"{t['x']} → {w} → {ding(t['id'])['x']}")
    p0 = auf(0, 0); q = auf(*pg.evaluate("(() => { const K = PROBE.paket.grenze; return [Math.min(...K.map(p => p[0])) - 6, Math.min(...K.map(p => p[1])) + 3]; })()")); pg.mouse.move(*q); pg.mouse.down(); pg.mouse.move(q[0] + 60, q[1] - 30, steps=4); pg.mouse.up(); ruhe(); p1 = auf(0, 0)
    ck('the map itself can still be dragged', abs(p1[0] - p0[0] - 60) < 2 and abs(p1[1] - p0[1] + 30) < 2, f'{p0} → {p1}')
    pg.mouse.move(q[0], q[1]); pg.mouse.down(); pg.mouse.move(q[0] - 60, q[1] + 30, steps=4); pg.mouse.up(); ruhe()

    # ---- kind and height in the panel ----
    if Z()['wahl'] != t['id']: klick(t['x'], t['y'])
    pg.select_option('[data-feld=art]', 'birke'); ruhe(); d = ding(t['id'])
    ck('a kind chosen, the estimated height follows', d['art'] == 'birke' and d['sicher'] == 1 and d.get('geschaetzt') is True, json.dumps(d, ensure_ascii=False))
    pg.focus('input[data-feld=hoehe]'); [pg.keyboard.press('ArrowRight') for _ in range(4)]; ruhe(); d2 = ding(t['id'])
    ck('the height set with the slider is no longer an estimate', d2['hoehe'] >= d['hoehe'] + 1.2 and 'geschaetzt' not in d2, f"{d['hoehe']} → {d2['hoehe']}"); enge.append(platz())
    pg.keyboard.press('Escape'); ruhe()

    # ---- set what is missing ----
    G = pg.evaluate('PROBE.paket.grenze'); K = [min(p[0] for p in G), max(p[0] for p in G), min(p[1] for p in G), max(p[1] for p in G)]
    # a place on the lawn where nothing stands
    leer = pg.evaluate("""(k => { const D = PROBE.funde.zustand().dinge, w = (d, x, y) => d.x !== undefined ? Math.hypot(d.x - x, d.y - y) - d.krone / 2 : Math.min(...(d.linie || d.grundriss || d.umriss).map((p, i, L) => { const q = L[(i + 1) % L.length], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y); }));
      let b = null, m = -1; for (let x = k[0] + 4; x < k[1] - 4; x += .5) for (let y = k[2] + 4; y < k[3] - 4; y += .5) { const n = Math.min(...D.filter(d => d.typ !== 'flaeche').map(d => w(d, x, y))); if (n > m) { m = n; b = [x, y]; } } return [...b, m]; })""", K)
    x, y, weit = leer; vor = {d['id'] for d in Z()['dinge']}; neue = lambda: [d for d in Z()['dinge'] if d['id'] not in vor]
    pg.click('[data-wz=baum]'); weg = next((q for q in pg.evaluate('PROBE.funde.paket()').get('entfernt', []) if q['typ'] == 'baum'), None)
    klick(x, y); ck('tool „Baum“: a click sets one', len(neue()) == 1 and neue()[0]['quelle'] == 'hand' and neue()[0]['sicher'] == 1, json.dumps(neue(), ensure_ascii=False)); bild('4_baum_gesetzt'); enge.append(platz())
    pg.keyboard.press('Control+z'); ruhe()
    zieh((x, y), (x + 1.2, y)); n = neue(); ck('pressed and pulled: as wide as one pulls, the tool stays in the hand', len(n) == 1 and abs(n[0]['krone'] - 2.4) < .2 and Z()['werkzeug'] == 'baum', json.dumps(n, ensure_ascii=False))
    r = n[0]['krone'] / 2; oben = 27 / Z()['mass']; klick(x, y + r + oben); n2 = neue()
    ck('the next click close above it sets the next one, no button lies in the way', len(n2) == 2 and not Z()['knoepfe'], json.dumps([n2, Z()['knoepfe']], ensure_ascii=False)); pg.keyboard.press('Control+z'); pg.keyboard.press('Control+z'); ruhe()
    o = next(d for d in Z()['dinge'] if d['typ'] == 'baum' and d['quelle'] == 'luftbild' and d['sicher'] < 1); n0 = len(Z()['dinge']); klick(o['x'], o['y'])
    ck('a click with the tool on a tree that is there already: yes to it, not a second one', len(Z()['dinge']) == n0 and ding(o['id'])['sicher'] == 1); pg.keyboard.press('Control+z'); ruhe()
    if weg: klick(weg['x'], weg['y']); n = neue(); ck('a click into a crown of the photo that is not on the list: its place', len(n) == 1 and math.hypot(n[0]['x'] - weg['x'], n[0]['y'] - weg['y']) < 1.5, json.dumps([weg, n], ensure_ascii=False)); pg.keyboard.press('Control+z'); ruhe()
    pg.click('[data-wz=hecke]'); a = min(2.5, max(1.2, weit * .6)); L = [(x - a, y), (x, y + .8), (x + a, y)]
    for q in L[:2]: klick(*q); time.sleep(.35)
    p = auf(*L[2]); pg.mouse.move(*p); bild('5_hecke'); pg.mouse.dblclick(*p); ruhe(); n = neue()
    ck('tool „Hecke“: click by click, a double click ends it', len(n) == 1 and n[0]['typ'] == 'hecke' and len(n[0]['linie']) == 3 and all(math.hypot(n[0]['linie'][i][0] - L[i][0], n[0]['linie'][i][1] - L[i][1]) < .3 for i in range(3)), json.dumps(n, ensure_ascii=False))
    time.sleep(.4); klick(*L[2]); st = pg.evaluate('PROBE.funde.zustand().strich'); ck('… and a click on its end begins the next one there', len(neue()) == 1 and bool(st) and len(st) == 1 and Z()['wahl'] is None, json.dumps(st))
    pg.keyboard.press('Escape'); pg.keyboard.press('Escape'); klick(*L[1]); k = Z()['knoepfe']; m = pg.evaluate("([x, y]) => PROBE.funde.zustand().auf(x, y)", L[1])
    ck('chosen again: its button stands beside it, not on it', len(k) == 1 and 18 < math.hypot(k[0]['x'] - m[0], k[0]['y'] - m[1]) < 75, json.dumps([k, m]))
    pg.click('[data-wz=zaun]'); s0 = [G[0], G[1]]; m = [(s0[0][0] * .6 + s0[1][0] * .4), (s0[0][1] * .6 + s0[1][1] * .4)]; vor |= {d['id'] for d in neue()}
    p = auf(*m); time.sleep(.4); pg.mouse.dblclick(*p); ruhe(); n = neue()
    ck('tool „Zaun“: a double click on a side of the border takes the whole side', len(n) == 1 and n[0]['typ'] == 'zaun' and len(n[0]['linie']) == 2 and all(math.hypot(n[0]['linie'][i][0] - s0[i][0], n[0]['linie'][i][1] - s0[i][1]) < .02 for i in (0, 1)), json.dumps(n, ensure_ascii=False)); vor |= {d['id'] for d in n}
    pg.click('[data-wz=weg]'); time.sleep(.4); p = auf(x - a, y - 1); pg.mouse.move(*p); pg.mouse.down(); pg.mouse.move(p[0] + 30, p[1], steps=3); pg.keyboard.press('Escape'); pg.mouse.up(); ruhe()
    ck('Esc while a line is being pulled: none of it stays, the tool does', not neue() and Z()['werkzeug'] == 'weg' and not pg.evaluate('PROBE.funde.zustand().strich'))
    time.sleep(.4); zieh((x - a, y - 1), (x + a, y - 1)); n = neue()
    ck('tool „Weg“: pressed and pulled gives a straight one', len(n) == 1 and n[0]['typ'] == 'weg' and len(n[0]['linie']) == 2, json.dumps(n, ensure_ascii=False)); pg.keyboard.press('Control+z'); ruhe()
    pg.click('[data-wz=schuppen]'); klick(x, y); n = neue(); fl = lambda P: abs(sum(P[i][0] * P[(i + 1) % 4][1] - P[(i + 1) % 4][0] * P[i][1] for i in range(4)) / 2)
    ck('tool „Schuppen“: a click sets 3 × 2,5 m', len(n) == 1 and n[0].get('funktion') == 'schuppen' and abs(fl(n[0]['grundriss']) - 7.5) < .1, json.dumps(n, ensure_ascii=False)); bild('6_schuppen'); enge.append(platz())
    if n:
        P = n[0]['grundriss']; c = [sum(q[i] for q in P) / 4 for i in (0, 1)]; e = P[1]; zieh(e, (e[0] + (e[0] - c[0]) * .5, e[1] + (e[1] - c[1]) * .5)); d = ding(n[0]['id'])
        ck('its corner pulled: larger, the corner opposite stays', fl(d['grundriss']) > 10 and math.hypot(d['grundriss'][3][0] - P[3][0], d['grundriss'][3][1] - P[3][1]) < .02, json.dumps(d['grundriss']))
    pg.keyboard.press('Escape'); pg.keyboard.press('Escape'); ruhe(); ck('Esc puts the tool away, then the choice', Z()['werkzeug'] is None and Z()['wahl'] is None)

    # ---- a house that no map knows: new, or only planned ----
    vor |= {d['id'] for d in neue()}; da = {d['id'] for d in Z()['dinge']}; karte = lambda: ' '.join(pg.inner_text('.gp-fu-karte').replace('\u00a0', ' ').split())
    pg.click('[data-wz=haus]'); klick(x, y); n = neue(); h = n[0] if n else {}; seiten = lambda d: [round(math.hypot(d['grundriss'][i + 1][0] - d['grundriss'][i][0], d['grundriss'][i + 1][1] - d['grundriss'][i][1]), 1) for i in (0, 1)]
    ck('tool „Haus“: a click sets 11 × 9 m, chosen, and the tool is done', len(n) == 1 and h.get('funktion') == 'wohnhaus' and seiten(h) == [11, 9] and Z()['wahl'] == h['id'] and Z()['werkzeug'] is None, json.dumps(n, ensure_ascii=False)); bild('6b_haus'); enge.append(platz())
    ck('its panel says how large it is and how far from the border', bool(re.search(r'99 m², \d+(,\d)? m (zur|über der) Grenze', karte())), karte()[:200])
    weg = da - {d['id'] for d in Z()['dinge']}; ck('no plant of the photo stands in it any more', not any(d['typ'] in ('baum', 'strauch') and d['quelle'] != 'hand' and math.hypot(d['x'] - x, d['y'] - y) < 4.4 for d in Z()['dinge']), f'{len(weg)} below it')
    pg.fill('[data-feld=mass0]', '12.4'); pg.keyboard.press('Tab'); ruhe(); d = ding(h['id']); ck('a side typed in: 12,4 m, the middle stays', seiten(d) == [12.4, 9] and math.hypot(*[sum(q[i] for q in d['grundriss']) / 4 - (x, y)[i] for i in (0, 1)]) < .05, json.dumps(d['grundriss']))
    pg.select_option('[data-feld=etagen]', label='2 Etagen'); ruhe(); d = ding(h['id']); ck('two floors: higher walls, the roof on them as steep as before', d['traufe'] == 5.8 and abs(d['first'] - d['traufe'] - (h['first'] - h['traufe'])) < .05, json.dumps([d['traufe'], d['first']]))
    # its doors: a click on a wall of the chosen house (where no plant stands before it) is one for a door, pulled there it moves with them
    d = ding(h['id']); P = d['grundriss']; zei = [[t['x'], t['y']] for t in pg.evaluate('PROBE.funde.zustand().tueren.zeichen')]
    orte = [[P[i][k] + (P[(i + 1) % 4][k] - P[i][k]) * f for k in (0, 1)] for i in range(4) for f in (.25, .75)]; kro = [q for q in Z()['dinge'] if q.get('krone')]; orte = [o for o in orte if all(math.hypot(o[0] - q['x'], o[1] - q['y']) > q['krone'] / 2 + .6 for q in kro)]; w = max(orte, key=lambda o: min([math.hypot(o[0] - z[0], o[1] - z[1]) for z in zei] or [9]))
    form = lambda o: (pg.mouse.move(*auf(*o)), ruhe(), pg.evaluate("PROBE.karte.el.style.cursor"))[2]; m = [sum(q[i] for q in P) / 4 for i in (0, 1)]
    ck('over the chosen house the pointer moves it, over its wall it sets a door', form(m) == 'move' and form(w) == 'pointer', json.dumps([form(m), form(w)])); bild('6c_wand')
    klick(*w); frage = lambda: ' '.join(pg.inner_text('.gp-tw').split()) if pg.locator('.gp-tw').count() else ''
    ck('a click on it asks which door is there', frage().startswith('Welche Tür ist hier?') and Z()['wahl'] is None, frage()); pg.click('[data-tuer=neben]'); ruhe(); t = [q for q in ding(h['id']).get('tueren', []) if q['art'] == 'neben']
    ck('… and there it is', len(t) == 1 and math.hypot(t[0]['x'] - w[0], t[0]['y'] - w[1]) < .3, json.dumps(ding(h['id']).get('tueren')))
    for k in range(4): # (a spot of it where nothing else lies: the shed and the hedge of before stand in its middle)
        i = [m[j] + (P[k][j] - m[j]) * .62 for j in (0, 1)]; klick(*i)
        if Z()['wahl'] == h['id']: break
        pg.keyboard.press('Escape'); ruhe()
    zieh(i, (i[0] + 1, i[1] - 1.5)); d2 = ding(h['id']); t2 = [q for q in d2.get('tueren', []) if q['art'] == 'neben']
    ck('the house moved: the door goes along', Z()['wahl'] == h['id'] and len(t2) == 1 and math.hypot(t2[0]['x'] - t[0]['x'] - 1, t2[0]['y'] - t[0]['y'] + 1.5) < .3 and math.hypot(d2['grundriss'][0][0] - P[0][0] - 1, d2['grundriss'][0][1] - P[0][1] + 1.5) < .3, json.dumps([t, t2]))
    pg.select_option('[data-feld=funktion]', 'garage'); ruhe(); d = ding(h['id']); ck('a garage instead: a flat roof, low', d['funktion'] == 'garage' and d['dach'] == 'flach' and d['first'] == 2.7 and 'tueren' not in d and not pg.locator('[data-feld=etagen]').count(), json.dumps(d))
    pg.keyboard.press('Delete'); ruhe(); ck('taken away, what grew there is back', ding(h['id']) is None and {d['id'] for d in Z()['dinge']} == da, json.dumps(sorted(da ^ {d['id'] for d in Z()['dinge']})))
    pg.keyboard.press('Escape'); pg.keyboard.press('Escape'); ruhe()

    # ---- on ----
    offen = len(unsicher()); ck('the page says what becomes of the open ones', (('kommen mit' in pg.inner_text('.gp-fu-unten')) or ('kommt mit' in pg.inner_text('.gp-fu-unten'))) == (offen > 0), pg.inner_text('.gp-fu-unten'))
    pg.click('[data-tu=weiter]'); ruhe(); bild('7_fertig')
    r = pg.evaluate("(() => { const p = PROBE.fertig, r = PROBE.lies(p); return { fehler: r.fehler, hinweise: r.hinweise, p }; })()"); P = r['p']
    ck('„Weiter“ hands over a packet that is in order', not r['fehler'] and not r['hinweise'], json.dumps([r['fehler'], r['hinweise']], ensure_ascii=False))
    ck('in it: everything on the list, the uncertain still marked; what was taken away beside it; the neighbours’ trees', sum(d.get('sicher', 1) < .5 for d in P['bestand']) == offen > 0 and 'offen' not in P and len(P['entfernt']) >= 2 and len(P.get('umgebung', {}).get('baeume', [])) > 0, f"{len(P['bestand'])} things, {len(P.get('offen', []))} open, {len(P['entfernt'])} away, {len(P['umgebung']['baeume'])} outside")
    # … and taken up again, with the finder looking once more: nothing twice, nothing back
    pg.evaluate("PROBE.noch(PROBE.fertig)"); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=20000); ruhe(); s = Z()
    sig = lambda D: sorted((d['typ'], d['id']) for d in D if d.get('sicher', 1) == 1)
    ck('taken up again: what was confirmed is there once, what was taken away stays away', len(s['dinge']) == len(P['bestand']) and sig(s['dinge']) == sig(P['bestand']), f"{len(s['dinge'])} statt {len(P['bestand'])}"); ck('… and what was uncertain is open again', len(unsicher()) == offen, f'{len(unsicher())} statt {offen}')

    # ---- a plot without a house: the page asks ----
    ohne = "(() => { const p = JSON.parse(JSON.stringify(PROBE.fertig)); p.bestand = p.bestand.filter(d => d.typ !== 'haus' || /schuppen/.test(d.funktion || '')); PROBE.noch(p); })()"; frage = lambda: ' '.join(pg.inner_text('[data-frage=haus]').split()) if pg.locator('[data-frage=haus]').count() else ''
    ck('with a house nobody is asked for one', not frage()); pg.evaluate(ohne); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=20000); ruhe()
    ck('no house on the plot: is there one? That first, what is uncertain waits', 'Neubauten fehlen dort oft noch' in frage() and not pg.locator('.gp-fu-karte').is_visible() and unsicher(), frage()[:200]); bild('13_kein_haus'); enge.append(platz())
    pg.click('[data-tu=keins]'); ruhe(); ck('none stands here: the next question', not frage() and pg.locator('[data-tu=reihe]:visible, [data-frage]:visible').count() == 1, pg.inner_text('.gp-fu')[:200]); pg.evaluate(ohne); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=20000); ruhe()
    ck('a new one: one button', pg.locator('[data-tu=haus]').count() == 1); pg.click('[data-tu=haus]'); ruhe(); ck('… takes the tool, and how it is drawn is what the card says', Z()['werkzeug'] == 'haus' and not frage() and 'Zieh es in seiner Größe auf' in karte(), karte()[:160]); bild('14_haus_ziehen'); enge.append(platz())
    klick(x, y); pg.keyboard.press('Escape'); ruhe(); ck('once it stands the question is gone', not frage() and any(d.get('funktion') == 'wohnhaus' for d in Z()['dinge']), karte()[:160])

    # ---- without a photo everything can still be set by hand ----
    oeffne('?unterlage=0'); s = Z(); ck('no photo: a sentence says so', bool(s['ausfall']) and s['ausfall'] in pg.inner_text('.gp-fu-karte'), s['ausfall'])
    pg.click('[data-wz=baum]'); klick(K[0] + 5, K[2] + 5); ck('… and a tree can be set all the same', any(d['quelle'] == 'hand' for d in Z()['dinge']))
    pg.keyboard.press('Escape'); pg.keyboard.press('Escape'); pg.evaluate('PROBE.unterlage()'); pg.click('[data-tu=nochmal]'); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=20000); s = Z()
    ck('… and looked for once more when the photo is there: found, and the tree set by hand is still there', not s['ausfall'] and any(d['quelle'] == 'luftbild' for d in s['dinge']) and any(d['quelle'] == 'hand' for d in s['dinge']))
    # ---- what stands along the border, and which roof the house has where no office says so (nachfrage.js) ----
    oeffne('?unterlage=0'); F = lambda: pg.evaluate('PROBE.funde.zustand().fragen'); H = lambda t='hecke': [d for d in Z()['dinge'] if d['typ'] == t and d['quelle'] == 'hand']; s = F()
    ck('asked what stands along the border where nothing is known of it', s['fragt'] and pg.locator('[data-frage=ringsum] button').count() == 4, json.dumps(s)); bild('9_grenze'); enge.append(platz())
    pg.click('[data-ring=hecke]'); ruhe(); h = H(); ck('one answer: a hedge along every such side', len(h) == len(s['offen']) >= 3 and all(d['sicher'] == 1 and d['breite'] == .8 for d in h), json.dumps([s, len(h)]))
    ck('… and it is said how one side is changed', pg.locator('[data-frage=ringsum]').count() == 0 and 'Eingetragen' in pg.inner_text('.gp-fu-fragen')); bild('10_hecke')
    m = [(h[0]['linie'][0][i] + h[0]['linie'][1][i]) / 2 for i in (0, 1)]; klick(*m); ck('a click chooses the hedge of one side', Z()['wahl'] == h[0]['id'])
    pg.select_option('[data-feld=typ]', 'zaun'); ruhe(); d = ding(h[0]['id']); ck('… which is a fence after all', d['typ'] == 'zaun' and d['hoehe'] == 1.2 and 'breite' not in d, json.dumps(d))
    pg.keyboard.press('Delete'); ruhe(); g = pg.evaluate('PROBE.paket.grenze'); i = min(range(len(g)), key=lambda i: math.hypot((g[i][0] + g[(i + 1) % len(g)][0]) / 2 - m[0], (g[i][1] + g[(i + 1) % len(g)][1]) / 2 - m[1])); m = [(g[i][k] * .6 + g[(i + 1) % len(g)][k] * .4) for k in (0, 1)]
    klick(*m); t = pg.inner_text('[data-frage=ringsum]') if pg.locator('[data-frage=ringsum]').count() else ''; ck('taken away, a click on that side of the border asks about it alone', 'an dieser Seite' in t and ' m lang' in t, t); bild('11_seite')
    pg.click('[data-ring=mauer]'); ruhe(); ck('… a wall there, the other hedges stay', len(H('mauer')) == 1 and len(H()) == len(h) - 1); pg.keyboard.press('Control+z'); ruhe(); ck('Strg+Z takes it back', not H('mauer'))
    klick(*m); pg.keyboard.press('Escape'); ruhe(); ck('Esc lets the side go', F()['seite'] is None and pg.locator('[data-frage=ringsum]').count() == 0)
    pg.evaluate("(() => { const p = PROBE.funde.paket(), h = p.bestand.find(d => d.typ === 'haus'); delete h.dach; delete h.flaechen; h.quelle = 'osm'; return PROBE.noch(p); })()"); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=20000); ruhe()
    ck('taken up again nobody is asked twice', not F()['fragt'] and len(H()) == len(h) - 1); pg.click('[data-tu=frage]') if pg.locator('[data-frage=dach]').count() == 0 else 0; ruhe(); ck('a house whose roof nobody knows: asked with four pictures', pg.locator('[data-frage=dach] button').count() == 4); bild('12_dach'); enge.append(platz())
    pg.click('[data-dach=flach]'); ruhe(); ck('one click, and it is flat', any(d['typ'] == 'haus' and d.get('dach') == 'flach' for d in Z()['dinge']) and pg.locator('[data-frage=dach]').count() == 0)
    # ---- the roof of the shed: which one, and where it falls to, with drawings of it; the answer is in the packet at once. No more than three questions in all (nachfrage.js, daten/kleindach.js) ----
    oeffne('?finder=wahrheit'); SCHUPPEN = """() => { const p = structuredClone(PROBE.paket), c = Math.cos(.35), s = Math.sin(.35);
      p.bestand.push({ id: 'haus2', typ: 'haus', funktion: 'schuppen', grundriss: [[-2, -1.4], [2, -1.4], [2, 1.4], [-2, 1.4]].map(([x, y]) => [9 + x * c - y * s, -9 + x * s + y * c]), dach: 'pult', dachGeschaetzt: true, hoeheGeschaetzt: true, traufe: 2.3, first: 2.7, quelle: 'basemap', sicher: .6 }); return PROBE.noch(p); }"""
    pg.evaluate(SCHUPPEN); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=20000); ruhe(); K1 = '[data-frage=klein]'; S = lambda: ding('haus2'); n = lambda: pg.inner_text('.gp-fr-n').split('\n')[0] if pg.locator('.gp-fr-n').count() else ''
    ck('with a shed: still three questions, the border first', pg.locator('[data-frage=ringsum]').is_visible() and n() == 'Frage 1 von 3', n()); pg.click('[data-tu=frage]'); ruhe()
    ck('… then the roof of the shed, with three drawings and a way to say one does not know', 'Welches Dach hat der Schuppen?' in pg.inner_text(K1) and pg.locator(K1 + ' .gp-fr-bild').count() == 3 and pg.locator(K1 + ' button').count() == 4 and n() == 'Frage 2 von 3', pg.inner_text(K1)); bild('14_schuppen'); enge.append(platz())
    pg.click('[data-klein=pult]'); ruhe(); d = S(); ck('a pent roof: it has one at once, and the next question is where it falls to, four drawings of this very shed', d['dach'] == 'pult' and d['geaendert'] and 'dachGeschaetzt' not in d and 'Wohin fällt das Dach ab?' in pg.inner_text(K1) and pg.locator(K1 + ' [data-wohin]').count() == 4, json.dumps(d)); bild('15_wohin'); enge.append(platz())
    w = [float(e.get_attribute('data-wohin')) for e in pg.locator('[data-wohin]').all()]; ck('… the ways lie as on the photo, the one up it first', abs((w[0] + 180) % 360 - 180) <= 45 and all(abs((b - a) % 360 - 90) < .2 for a, b in zip(w, w[1:])), w)
    pg.locator('[data-wohin]').nth(1).click(); ruhe(); d = S(); ck('one click: there is the low side', abs((d['az'] + 90 - w[1] + 180) % 360 - 180) < .2 and d['first'] > d['traufe'] and pg.locator(K1).count() == 0 and 'Eingetragen' in pg.inner_text('.gp-fu-fragen'), json.dumps([d, w])); bild('16_eingetragen')
    pg.keyboard.press('Control+z'); ruhe(); ck('Strg+Z takes the side back …', abs((S()['az'] + 90 - w[1] + 180) % 360 - 180) > 1); pg.keyboard.press('Control+z'); ruhe(); ck('… and once more the roof: it is asked about again', S().get('dachGeschaetzt') and 'geaendert' not in S() and pg.locator('[data-klein=sattel]').count() + pg.locator('[data-tu=frage]').count() > 0)
    for _ in range(3): pg.click('[data-tu=frage]') if not pg.locator('[data-klein=sattel]').count() else 0; ruhe()
    pg.click('[data-klein=sattel]'); ruhe(); ck('a gable: how its ridge runs, two drawings', pg.locator(K1 + ' [data-wohin]').count() == 2 and 'First' in pg.inner_text(K1)); pg.click(K1 + ' [data-klein=weissnicht]'); ruhe(); ck('… not known: the usual one, and nobody asks again', S()['dach'] == 'sattel' and pg.locator(K1).count() == 0)
    p = pg.evaluate("PROBE.funde.zustand().auf(9, -9)"); klick(9, -9); ck('a click on the shed: its card', Z()['wahl'] == 'haus2'); az = S()['az']; pg.click('[data-tu=drehen]'); ruhe(); ck('… with a button that turns the roof', abs(abs(S()['az'] - az) - 90) < .2, [az, S()['az']]); bild('17_drehen'); enge.append(platz()); pg.keyboard.press('Escape'); ruhe()
    pg.click('[data-tu=frage]') if not pg.locator('[data-frage=ringsum]').count() else 0; ruhe(); ck('one answered, two are left', n() == 'Frage 1 von 2', n()); pg.click('[data-ring=zaun]'); ruhe(); ck('… the last one: what the photo leaves uncertain', pg.locator('[data-tu=reihe]').is_visible() and not n()); pg.click('[data-tu=alleja]'); ruhe()
    ck('three were answered: no fourth comes, the door keeps its sign on the photo', pg.locator('.gp-fu-fragen section').count() == 0 and not n() and len(pg.evaluate('PROBE.funde.zustand().tueren.zeichen')) > 0, pg.inner_text('.gp-fu')[:300])
    pg.evaluate(SCHUPPEN); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=20000); ruhe(); pg.click('[data-tu=frage]'); ruhe(); pg.click(K1 + ' [data-klein=weissnicht]'); ruhe(); d = S(); ck('„Weiß nicht“: nothing is made up, the official roof may still come, and nobody is asked again', d['dachGefragt'] and d['dachGeschaetzt'] and 'geaendert' not in d and pg.locator(K1).count() == 0, json.dumps(d))
    # ---- the finder itself looks at the photo ----
    t0 = time.time(); oeffne(''); s = Z(); ck('the finder’s own suggestions', any(d.get('quelle') == 'luftbild' for d in s['dinge']) and not s['ausfall'], f"{len([d for d in s['dinge'] if d.get('quelle') == 'luftbild'])} on the property, {time.time() - t0:.1f} s with the page"); bild('8_finder')
    # ---- one click: what the photo has wrongly suggested goes, a tree that nobody has marked is set, elsewhere a small choice asks (tippen.js) ----
    b = max([d for d in s['dinge'] if d['typ'] == 'baum' and d.get('quelle') == 'luftbild'], key=lambda d: d['krone']); mag = pg.evaluate("(() => { const r = PROBE.karte.el.getBoundingClientRect(); return [r.left, r.top]; })()")
    knopf = lambda: next((q for q in Z()['knoepfe'] if q.get('id')), None); hin = lambda x, y: (pg.mouse.move(*auf(x, y)), ruhe()); form = lambda: pg.evaluate('PROBE.karte.el.style.cursor'); was = lambda: [e.get_attribute('data-was') for e in pg.locator('.gp-fu-was [data-was]').all()]
    hin(b['x'], b['y']); k = knopf(); c = pg.evaluate('([x, y]) => PROBE.funde.zustand().auf(x, y)', [b['x'], b['y']]); r = b['krone'] / 2 * Z()['mass']
    ck('the mouse over a find of the photo: a ✕ on its rim', bool(k) and k['id'] == b['id'] and k['was'] == 'weg' and abs(math.hypot(k['x'] - c[0], k['y'] - c[1]) - r) < 9 and Z()['wahl'] is None, json.dumps([k, c, r])); bild('14_weg')
    n0 = len(s['dinge']); pg.mouse.move(mag[0] + k['x'], mag[1] + k['y'], steps=6); ruhe(); ck('… it stays while the mouse is on its way there', (knopf() or {}).get('id') == b['id'] and form() == 'pointer')
    pg.mouse.click(mag[0] + k['x'], mag[1] + k['y']); ruhe(); ck('one click: it is gone, nothing else is', ding(b['id']) is None and len(Z()['dinge']) == n0 - 1 and Z()['wahl'] is None)
    o = (b['x'] + .1 * b['krone'], b['y'] - .05 * b['krone']); hin(*o); ck('the tree is on the photo all the same: the pointer says that it can be set', form() == 'copy' and not knopf(), form())
    klick(*o); n = gewaehlt(); ck('one click, and it is there: on the list, chosen, as wide as the photo shows it', bool(n) and n['typ'] == 'baum' and n['quelle'] == 'hand' and n['sicher'] == 1 and math.hypot(n['x'] - b['x'], n['y'] - b['y']) < .35 * b['krone'] and .55 < n['krone'] / b['krone'] < 1.8, json.dumps([b, n], ensure_ascii=False)); bild('15_dazu')
    ck('… and the panel says what it is, where it goes away again', 'Von dir gesetzt' in pg.inner_text('.gp-fu-karte') and not was()); pg.keyboard.press('Control+z'); ruhe(); ck('Strg+Z takes it back', len(Z()['dinge']) == n0 - 1); time.sleep(.7)
    klick(*o, n=2); ck('a double click means the map: nothing is set', len(Z()['dinge']) == n0 - 1 and Z()['wahl'] is None and not was(), json.dumps([len(Z()['dinge']), n0, Z()['wahl']])); time.sleep(.7)
    LEER = '''() => { const z = PROBE.funde.zustand(), G = PROBE.paket.grenze, K = [0, 1].map(i => G.map(q => q[i])), D = [...z.dinge, ...PROBE.wahrheit], innen = (x, y) => { let d = false; for (let a = G.length - 1, b = 0; b < G.length; a = b++) if (G[a][1] > y !== G[b][1] > y && x < ((G[b][0] - G[a][0]) * (y - G[a][1])) / (G[b][1] - G[a][1]) + G[a][0]) d = !d; return d; },
      weit = (d, x, y) => d.x !== undefined ? Math.hypot(d.x - x, d.y - y) - d.krone / 2 : Math.min(...(d.linie || d.grundriss || d.umriss).flatMap((q, i, P) => { const p = P[i ? i - 1 : P.length - 1]; return [0, .25, .5, .75].map(t => Math.hypot(q[0] + (p[0] - q[0]) * t - x, q[1] + (p[1] - q[1]) * t - y)); })); let best = null;
      for (let x = Math.min(...K[0]) + 2; x < Math.max(...K[0]); x++) for (let y = Math.min(...K[1]) + 2; y < Math.max(...K[1]); y++) if (innen(x, y)) { const w = Math.min(...D.map(d => weit(d, x, y)), ...G.map((q, i) => { const p = G[i ? i - 1 : G.length - 1]; return Math.min(...[0, .2, .4, .6, .8].map(t => Math.hypot(q[0] + (p[0] - q[0]) * t - x, q[1] + (p[1] - q[1]) * t - y))); })); if (!best || w > best[0]) best = [w, x, y]; } return best; }'''
    w, x, y = pg.evaluate(LEER); klick(x, y); ck('a click on the lawn: what stands here? Four to choose from, nothing set', was() == ['baum', 'strauch', 'hecke', 'schuppen'] and 'Was steht hier?' in pg.inner_text('.gp-fu-was') and len(Z()['dinge']) == n0 - 1, json.dumps([w, x, y, was()])); bild('16_frage')
    q = pg.locator('.gp-fu-was').bounding_box(); m = auf(x, y); ck('… beside the place, all of it in sight', bool(q) and q['x'] >= mag[0] and q['y'] >= mag[1] and abs(q['x'] + q['width'] / 2 - m[0]) < 130 and (q['y'] + q['height'] <= m[1] or q['y'] >= m[1]), json.dumps([q, m]))
    pg.keyboard.press('Escape'); ruhe(); ck('Esc: gone', not was()); klick(x, y); klick(x + 1.5, y); ck('… and by a click beside it, which asks nothing new', not was() and len(Z()['dinge']) == n0 - 1)
    time.sleep(.7); klick(x, y); pg.click('.gp-fu-was [data-was=strauch]'); ruhe(); n = gewaehlt(); ck('„Strauch“: there it is', bool(n) and n['typ'] == 'strauch' and math.hypot(n['x'] - x, n['y'] - y) < .6 and not was(), json.dumps(n, ensure_ascii=False))
    time.sleep(.7); klick(x - 2, y); ck('something is chosen: a click beside it only lets go of it', Z()['wahl'] is None and not was()); time.sleep(.7)
    klick(x - 2, y); pg.click('.gp-fu-was [data-was=hecke]'); ruhe(); st = pg.evaluate('PROBE.funde.zustand().strich'); ck('„Hecke“: its tool is in the hand, the first point is there', Z()['werkzeug'] == 'hecke' and bool(st) and len(st) == 1 and math.hypot(st[0][0] - x + 2, st[0][1] - y) < 1.2, json.dumps(st)); pg.keyboard.press('Escape'); pg.keyboard.press('Escape'); ruhe()
    aussen = pg.evaluate('(() => { const G = PROBE.paket.grenze; return [Math.min(...G.map(q => q[0])) - 6, (Math.min(...G.map(q => q[1])) + Math.max(...G.map(q => q[1]))) / 2]; })()'); klick(*aussen); ck('a click beyond the border asks nothing', not was() and Z()['werkzeug'] is None)
    ck('nothing to scroll sideways; the button to go on always in sight', all(q[0] and q[1] and q[2] for q in enge), json.dumps(enge))
    ck('nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
    ck('nothing is missing', not fehlt, json.dumps(fehlt[:6]))
    ck.errors(errs); ck.done()

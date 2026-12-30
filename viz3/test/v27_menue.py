# v27-menue (docs/features/natur-ordnung.md; Falko, 23.12.2026, 17:33: „bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken … Bäume aller Couleur
# möchte ich setzen können, um erstmal den heutigen Stand hinzubekommen“): how he finds it, in the window of his laptop, 1280 × 631.
#   regal   the shelf „Heute“: the way to the aerial photo on top, five tiles; one card for a tree that stands already, its kinds open at once, in parts
#   suche   „Baum setzen“, „Bestand“, a kind of tree (the plant first, beside it the one that stands already), the neighbours
#   luft    a click on the photo's card: plan, photo, „Bäume“, the kinds open; a crown dragged without choosing it first, undone; a kind set with a click, the photo
#           off and on; a tree outside the garden, a neighbour's building; kept after loading anew
#   nachbarn  a card for every building next door, with its piece of the aerial photo; chosen there, looked at on the photo, dragged, undone
#   neu     „Was ist neu?“ leads there
# Pictures in out/v27_menue/ (page_shot: optional on machines without a graphics card).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9231 --serve v27_menue
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('v27_menue')
ck = lib.Checks('v27_menue')
W, H = 1280, 631

with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier='schnell')
    pg.set_default_timeout(120000)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')') or 'null')

    def steps(n=4, dt=0.05):
        for _ in range(n): E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n): E("new Promise(r => requestAnimationFrame(() => r()))")

    def settle(n=4): steps(n); raf()

    def lande():
        settle(4)
        for _ in range(60):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt) || !!document.body.dataset.ggFlug"): break
            settle(2)

    def bild(name):
        steps(3); raf(3); time.sleep(0.4); raf()
        lib.page_shot(pg, OUT, name)

    # what a person sees of the library: its headings with number and picture, the cards and kinds inside the list
    SEHEN = """(() => { const l = document.querySelector('#ggbib .gg-liste'), b = l.getBoundingClientRect(), da = e => !!e && e.getClientRects().length > 0,
      ganz = e => { const a = e.getBoundingClientRect(); return da(e) && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
      return { fach: GG.bibliothek.fachId, gruppe: GG.bibliothek.gruppe, rollt: l.scrollHeight - l.clientHeight,
        kacheln: [...l.querySelectorAll('h5[data-gruppe]')].filter(da).map(e => [e.dataset.gruppe, +e.dataset.n, ganz(e), !!e.querySelector('.gg-gb *')]),
        karten: [...l.querySelectorAll('.gg-card')].filter(da).map(c => [c.querySelector('b').textContent, ganz(c), !!c.querySelector('.gg-da')]),
        teile: [...l.querySelectorAll('[data-teil]')].filter(da).map(c => [c.textContent, c.getAttribute('aria-selected') === 'true', c.scrollWidth <= c.clientWidth + 1]),
        arten: [...l.querySelectorAll('.gg-arten .gg-art')].filter(da).map(c => [c.getAttribute('aria-label'), ganz(c), !!c.querySelector('.gg-bild *')]) }; })()"""
    seite = lambda x, y: J(f"(() => {{ SITEPLAN.ground({{ clientX: 640, clientY: 300 }}); GAME.cam.updateMatrixWorld(); const p = new THREE.Vector3({x}, 0.05, {-y}).project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }})()")

    def ziehe(a, z, n=8):
        p, q = seite(*a), seite(*z)
        pg.mouse.move(*p); steps(1); pg.mouse.down()
        for k in range(1, n + 1): pg.mouse.move(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n); steps(1)
        pg.mouse.up(); settle(4)

    BAUM = lambda i: J(f"(b => b && {{ x: +b.x.toFixed(2), y: +b.y.toFixed(2), r: +b.r.toFixed(2), h: +b.h.toFixed(1), name: b.name, wo: b.wo || '', weg: !!b.weg }})(GBBEST.baum({i}))")
    # the trees one can point at here: their crown free of the windows and of a neighbour's crown, seen by the plan itself
    FREI = """(o => { const s = document.querySelector('#stage canvas'), r = s.getBoundingClientRect(), L = GGBEST.baeume({ kasten: [-60, 60, -56, 64] }).filter(b => !b.weg && !b.fehlt), out = [];
      SITEPLAN.ground({ clientX: 640, clientY: 300 }); GAME.cam.updateMatrixWorld();
      for (const b of L) { if (o.wo && (b.wo || 'garten') !== o.wo) continue; if (L.some(q => q !== b && Math.hypot(q.x - b.x, q.y - b.y) < q.r + 0.3)) continue;
        const p = new THREE.Vector3(b.x, 0.05, -b.y).project(GAME.cam), x = r.left + (p.x + 1) / 2 * r.width, y = r.top + (1 - p.y) / 2 * r.height;
        if (x < 340 || x > r.right - 360 || y < 200 || y > r.bottom - 110 || document.elementFromPoint(x, y) !== s) continue; out.push([b.idx, +b.x.toFixed(2), +b.y.toFixed(2), +b.r.toFixed(2)]); } return out; })"""

    TEILE = []

    def teil(f):
        name = f.__name__
        if not only or name in only: TEILE.append((name, f))
        return f

    def foto_an(wie='GGLUFT.nurBaeume'):
        for _ in range(90):
            settle(2); time.sleep(0.12)
            if E(f"!!(window.GGLUFT && {wie} && GGLUFT.zustand().zeigt) && !(window.GGANSICHT && GGANSICHT.fliegt)"): return True
        return False

    try:
        lib.garten(pg, port, '?modus=garten&gg=1&lage=echt')  # (as on the page itself: at the real place the neighbours' buildings are things of their own)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gg-regal-v1')")
        settle(8)
        pg.wait_for_function("GPLAN.ready", timeout=120000)
        lande()
        rufe0 = E("(GAME.shot(), GAME.R.info.render.calls)")
        print('draw calls of the garden of today:', rufe0, flush=True)

        @teil
        def regal():
            lib.regal(pg, 'heute'); settle(3); time.sleep(0.8); raf()
            s = J(SEHEN); bild('01_heute')
            g = [k[0] for k in s['kacheln']]
            ck('„Heute“: trees first, then buildings, border and fences, small things, the neighbours – as tiles in sight, each with its picture, nothing to scroll',
               g[:4] == ['Bäume von heute', 'Gebäude', 'Grenze und Zäune', 'Kleines von heute'] and set(g[4:]) <= {'Nachbarn', 'Richtiggestellt'} and all(k[1] >= 1 and k[2] and k[3] for k in s['kacheln']) and s['rollt'] <= 2, json.dumps(s['kacheln'], ensure_ascii=False) + ' ' + str(s['rollt']))
            f = J("(e => { const i = e && e.querySelector('img'), r = e && e.getBoundingClientRect(); return e && { text: e.textContent, w: i.naturalWidth, h: Math.round(r.height), oben: Math.round(r.top) }; })(document.querySelector('#ggbib .gg-heute-luft'))")
            ck('above them the way to the aerial photo, with its picture', bool(f) and f['w'] > 200 and 60 <= f['h'] <= 130 and 'Luftbild' in f['text'], json.dumps(f, ensure_ascii=False))
            n = E("GGBEST.baeume().filter(b => !b.weg && !b.fehlt).length")
            ck('the tile of the trees counts the trees that stand there', s['kacheln'][0][1] == n, json.dumps([s['kacheln'][0], n], ensure_ascii=False))
            pg.click('#ggbib h5[data-gruppe="Bäume von heute"]'); settle(3); time.sleep(0.6); raf()
            s = J(SEHEN); bild('02_baeume')
            ck('its one card has all kinds open at once, in parts: broadleaf, conifers, fruit, shrubs', s['karten'][0][0] == 'Baum, der schon da steht' and [t[0] for t in s['teile']] == ['Laub', 'Nadel', 'Obst', 'Strauch'] and all(t[2] for t in s['teile'])
               and sum(1 for a in s['arten'] if a[1]) >= 6 and all(a[2] for a in s['arten']) and len(s['karten']) <= 8, json.dumps([s['karten'], s['teile'], len(s['arten']), sum(1 for a in s['arten'] if a[1])], ensure_ascii=False))
            alle = []
            for t in ('laub', 'nadel', 'obst', 'strauch'):
                pg.click(f'#ggbib [data-teil={t}]'); settle(2); q = J(SEHEN); alle += [a[0] for a in q['arten']]
                if t == 'obst': bild('03_obst')
            ck('every kind there is stands in one of the parts, once', sorted(alle) == sorted(J("Object.values(GBBESTREIN.ARTEN).map(a => a.name)")) and len(alle) >= 40, f'{len(alle)} {alle}')
            pg.click('#ggbib [data-teil=laub]'); settle(2); pg.click('#ggbib .gg-arten .gg-art[aria-label="Birke"]'); settle(3)
            a = J("GG.armiert"); ck('a click on „Birke“ has it in the hand', a == {'art': 'heutebaum', 'id': 'birch'}, json.dumps(a))
            pg.keyboard.press('Escape'); settle(3); ck('Esc lets go', J("GG.armiert") is None, json.dumps(J("GG.armiert")))
            E("GG.bibliothek.zeige('bestand')"); settle(2)

        @teil
        def suche():
            def finde(q):
                E(f"GG.bibliothek.suche({json.dumps(q)})"); settle(2); raf()
                return J("[...document.querySelectorAll('#ggbib .gg-liste h5, #ggbib .gg-liste .gg-card, #ggbib .gg-liste .gg-fk')].map(e => e.tagName === 'H5' ? '# ' + e.textContent : e.querySelector('b').textContent + (e.querySelector('.gg-da') ? ' *' : ''))")
            for q in ('Baum setzen', 'Bestand'):
                r = finde(q); ck(f'„{q}“ leads to the card of the trees that stand already', r[1:2] == ['Baum, der schon da steht'], json.dumps(r[:5], ensure_ascii=False))
            r = finde('Winterlinde'); bild('04_suche_linde')
            ck('a kind of tree: first the plant, right beside it the one that stands already, and it says so', r[1:3] == ['Winterlinde', 'Winterlinde *'], json.dumps(r[:6], ensure_ascii=False))
            r = finde('Birke'); ck('„Birke“: no plant of the library – the one that stands already comes first', 'Birke *' in r[1:3], json.dumps(r[:6], ensure_ascii=False))
            r = finde('Eiche'); ck('„Eiche“ is a tree, not the tool „Vergleichen“', not any(x.startswith('Vergleichen') for x in r) and any(x.endswith('*') for x in r), json.dumps(r[:6], ensure_ascii=False))
            nb = J("GBBEST.dinge({ nachbar: true }).filter(d => d.nachbar || /^h:nb-/.test(d.key)).map(d => d.name)")
            if nb:
                r = finde('Nachbar'); ck('„Nachbar“: their buildings first', r[1] in nb, json.dumps([r[:6], nb], ensure_ascii=False))
                r = finde('Hubert'); ck('„Hubert“: his workshops', any('Hubert' in x for x in r[1:3]), json.dumps(r[:6], ensure_ascii=False))
                r = finde('Ronald'); ck('„Ronald“: his yard', any('Ronald' in x for x in r[1:3]), json.dumps(r[:6], ensure_ascii=False))
            else: print('note: no building of the neighbours is a thing of its own in this state', flush=True)
            # v27b (Falko, 23.12.2026: „Wie kann ich denn die Grenzen verschieben? Das habe ich noch nicht rausgefunden“)
            for q, name, was in (('Grenze', 'Grenze verschieben', 'grenze'), ('Zaun versetzen', 'Zäune versetzen', 'zaun')):
                r = finde(q); ck(f'„{q}“ leads to „{name}“', r[1:2] == [name], json.dumps(r[:5], ensure_ascii=False))
                pg.click('#ggbib .gg-liste .gg-card'); da = foto_an(f"GGLUFT.an && GGLUFT.zustand().was === '{was}'"); w = J("({ m: GAME.P.mode, was: GGLUFT.zustand().was, griffe: document.querySelectorAll('#topsvg .gg-luft-e').length })")
                bild('04b_' + was); ck(f'… a click: the photo under the plan, „{name.split()[0]}“ chosen, corners to take', da and w['m'] == 'top' and w['was'] == was and w['griffe'] >= 4, json.dumps([da, w])); E('GGLUFT.zeige(false); 0'); settle(2)
            finde(''); settle(2)

        @teil
        def luft():
            lib.regal(pg, 'heute'); settle(3)
            if not E("!!(e => e && e.getClientRects().length)(document.querySelector('#ggbib .gg-heute-luft'))"): pg.click('#ggbib .gg-regale [data-fach=heute]'); settle(3)
            pg.click('#ggbib .gg-heute-luft'); an = foto_an()
            z = J("({ m: GAME.P.mode, was: GGLUFT.zustand().was, text: (document.querySelector('#ggluft p') || {}).textContent, chips: [...document.querySelectorAll('#ggluft [data-luft-was]')].map(c => [c.textContent, c.getAttribute('aria-pressed') === 'true', Math.round(c.getBoundingClientRect().top)]) })")
            s = J(SEHEN); bild('05_luftbild_baeume')
            ck('a click on the photo’s card: into the plan, the photo on, „Bäume“ chosen, one sentence says what to do', an and z['m'] == 'top' and z['was'] == 'baum' and [c[0] for c in z['chips']] == ['Häuser und Dinge', 'Bäume', 'Zäune', 'Grenze'] and [c[1] for c in z['chips']] == [False, True, False, False]
               and z['text'] == 'Stimmt ein Baum nicht, zieh ihn. Fehlt einer, wähl die Art und setz ihn hin.', json.dumps([an, z], ensure_ascii=False))
            ck('on the left the kinds lie open', s['gruppe'] == 'Bäume von heute' and len(s['arten']) >= 5, json.dumps([s['gruppe'], s['teile'], len(s['arten'])], ensure_ascii=False))
            k = J("({ kreise: document.querySelectorAll('#topsvg .gg-luft-baum.nur').length, staemme: document.querySelectorAll('#topsvg .gg-luft-stamm').length, da: GGBEST.baeume({ kasten: [-64, 64, -60, 68] }).filter(b => !b.weg && !b.fehlt).length })")
            ck('every tree in the picture has its crown and its trunk', k['kreise'] >= 15 and k['staemme'] == k['kreise'] and k['kreise'] <= k['da'], json.dumps(k))
            L = J(FREI + "({ wo: 'garten' })") or J(FREI + "({})")
            i, x, y, r = max(L, key=lambda q: q[3]); a0 = BAUM(i); best0 = J("GBAU.state.best || {}")
            p = seite(x + r * 0.55, y); pg.mouse.move(p[0] - 3, p[1]); steps(1); time.sleep(0.06); pg.mouse.move(*p); settle(2)
            h = J("({ an: document.querySelectorAll('#topsvg .gg-luft-baum.an').length, zeiger: getComputedStyle(document.querySelector('#stage canvas')).cursor, sel: GG.sel })")
            ck('the crown under the pointer is drawn full before one presses', h['an'] == 1 and h['zeiger'] == 'move' and not h['sel'], json.dumps(h))
            ziehe([x + r * 0.55, y], [x + r * 0.55 + 3, y - 2]); a1 = BAUM(i); bild('06_gezogen')
            weit = ((a1['x'] - a0['x'] - 3) ** 2 + (a1['y'] - a0['y'] + 2) ** 2) ** 0.5
            ck('dragged at its crown the tree goes along, without choosing it first: it stands there in the garden of today, the draft knows nothing of it', weit < 0.35 and J("GBAU.state.best || {}") == best0 and J("GG.sel") == {'art': 'baum', 'id': i}, json.dumps([a0, a1, round(weit, 2), J("GG.sel")]))
            E("GG.verlauf.zurueck()"); settle(4); a2 = BAUM(i)
            ck('one step of „Rückgängig“ takes it back', a2 == a0, json.dumps([a0, a2]))
            # a click beside every crown lets go; on a house it does not take the house
            E("GG.waehle(null)"); g = J("GEOH.bldRects(BUILD.greenhouse)[0].c"); p = seite(*g); pg.mouse.click(*p); settle(3)
            ck('only trees: a click on the greenhouse does not take it', not J("GG.sel") or J("GG.sel")['art'] == 'baum', json.dumps(J("GG.sel")))
            # one is missing: a kind from the left, a click
            E("GG.waehle(null)"); pg.click('#ggbib [data-teil=laub]'); settle(2); pg.click('#ggbib .gg-arten .gg-art[aria-label="Birke"]'); settle(3)
            n0 = E("GGBEST.baeume().length"); F = J("""(() => { const s = document.querySelector('#stage canvas'), L = GGBEST.baeume({ kasten: [-64, 64, -60, 68] }), g = GBLAGE.garten, R = GPLAN.RULES, B = GPLAN.site().buildings, out = [];
              for (let x = -30; x <= 40; x += 2.5) for (let y = -45; y <= 45; y += 2.5) if (R.inPoly(x, y, g) && R.edgeDist(x, y, g) > 3 && !L.some(b => Math.hypot(b.x - x, b.y - y) < b.r + 2.4) && !B.some(b => R.inPoly(x, y, b.foot) || R.edgeDist(x, y, b.foot) < 2)) out.push([x, y]); return out; })()""")
            F = [q for q in F if (lambda p: 350 < p[0] < 900 and 210 < p[1] < 500)(seite(*q))]
            p = seite(*F[0]); pg.mouse.move(p[0] - 4, p[1]); steps(1); time.sleep(0.06); pg.mouse.move(*p); settle(2)
            g = E("document.querySelectorAll('#topsvg .gg-luft-baum.neu').length"); bild('07_birke_in_der_hand')
            pg.mouse.click(*p); settle(4); n1 = E("GGBEST.baeume().length"); neu = J("GGBEST.baeume().map(b => [b.idx, b.name, +b.x.toFixed(1), +b.y.toFixed(1)]).sort((a, b) => b[0] - a[0])[0]")
            ck('a kind in the hand shows its crown at the pointer; a click sets the tree there', g == 1 and n1 == n0 + 1 and neu[1] == 'Birke' and abs(neu[2] - F[0][0]) < 0.3 and abs(neu[3] - F[0][1]) < 0.3, json.dumps([g, n0, n1, neu, F[0]], ensure_ascii=False))
            ck('still „Bäume“, still the photo', E("GGLUFT.nurBaeume"), json.dumps(J("GGLUFT.zustand()"))[:300])
            hand = J("GG.armiert"); print('in the hand after the click:', json.dumps(hand), flush=True)
            # … put right right away, with or without a kind in the hand
            ziehe([neu[2], neu[3]], [neu[2] + 1.5, neu[3] + 1]); b1 = BAUM(neu[0])
            ck('it can be dragged at once', abs(b1['x'] - neu[2] - 1.5) < 0.3 and abs(b1['y'] - neu[3] - 1) < 0.3 and E("GGBEST.baeume().length") == n1 and J("GG.armiert") == hand, json.dumps([neu, b1, J("GG.armiert")], ensure_ascii=False))
            if hand:
                pg.keyboard.press('Escape'); settle(2)
                ck('Esc puts the kind away, the photo stays', J("GG.armiert") is None and E("GGLUFT.nurBaeume"), json.dumps([J("GG.armiert"), E("GGLUFT.an")]))
            # a tree outside the garden (the neighbours', the wood's)
            L = [q for q in (J(FREI + "({ wo: 'nachbar' })") + J(FREI + "({ wo: 'umgebung' })")) if q[3] > 1]
            if L:
                j, x, y, r = L[0]; c0 = BAUM(j); ziehe([x, y], [x - 2, y + 1.5]); c1 = BAUM(j); bild('08_baum_der_nachbarn')
                ck('a tree of the neighbours goes the same way', abs(c1['x'] - c0['x'] + 2) < 0.35 and abs(c1['y'] - c0['y'] - 1.5) < 0.35, json.dumps([c0, c1], ensure_ascii=False))
            else: j = None; print('note: no tree outside the garden can be taken in this state', flush=True)
            # the photo off: the garden of today has it all; loaded anew it stands there
            E("GGLUFT.zeige(false)"); settle(4); ck('the photo off: no crown is drawn, the trees stand where they were put', E("document.querySelectorAll('#topsvg .gg-luft-baum').length") == 0 and BAUM(neu[0]) == b1, json.dumps(BAUM(neu[0])))
            pg.reload(); pg.wait_for_function("window.GAME && window.GBBEST && window.GG && GPLAN.ready", timeout=300000); settle(8); lande()
            da = J("GGBEST.baeume().map(b => [b.name, +b.x.toFixed(1), +b.y.toFixed(1)])")
            ck('loaded anew: the birch stands where it was put' + (' – and the neighbours’ tree too' if j is not None else ''), any(q[0] == 'Birke' and abs(q[1] - b1['x']) < 0.11 and abs(q[2] - b1['y']) < 0.11 for q in da) and (j is None or BAUM(j) == c1), json.dumps([b1, da[-3:], j is not None and BAUM(j)], ensure_ascii=False))

        @teil
        def nachbarn():
            HAUS = lambda k: J(f"(d => d && {{ c: d.r.c.map(v => +v.toFixed(2)), az: d.r.az }})(GBBEST.dinge({{ nachbar: true }}).find(d => d.key === {json.dumps(k)}))")
            E("GGLUFT.zeige(false); GG.waehle(null); GG.ansicht('vogel')"); lande()
            lib.regal(pg, 'heute', 'Nachbarn'); settle(3); time.sleep(0.6); raf()
            k = J("[...document.querySelectorAll('#ggbib .gg-card.nb')].filter(c => c.getClientRects().length).map(c => { const b = c.querySelector('b'); return [b.textContent, b.scrollHeight <= b.clientHeight + 1, !!c.querySelector('.gg-bild svg'), !!c.querySelector('.gg-bild svg image')]; })"); bild('10_nachbarn')
            ck('every building next door has its card: its name in full, nearly all with their piece of the photo', len(k) >= 10 and all(q[1] and q[2] for q in k) and sum(1 for q in k if q[3]) >= len(k) - 3, json.dumps(k, ensure_ascii=False))
            pg.click('#ggbib .gg-card.nb:has(b:text-is("Huberts Werkstatt"))'); lande(); bild('11_huberts_werkstatt')
            s = J("[GG.sel, GG.ansichtNow()]"); ck('a click flies there and has it chosen', s == [{'art': 'heute', 'id': 'nb-werkstatt'}, 'vogel'], json.dumps(s))
            best = J("GBAU.state.best || {}"); pg.click('#ggeig [data-luft-hin]')
            for _ in range(90):
                settle(2); time.sleep(0.12)
                if E("GGLUFT.richtig && GGLUFT.zustand().zeigt && !(window.GGANSICHT && GGANSICHT.fliegt)"): break
            z = J("[GGLUFT.zustand().was, GG.sel]"); bild('12_auf_dem_luftbild')
            ck('„Im Luftbild ansehen“: there it lies on the photo, still chosen, „Häuser und Dinge“ can be dragged', z == ['dinge', {'art': 'heute', 'id': 'nb-werkstatt'}], json.dumps(z))
            h0 = HAUS('h:nb-werkstatt'); ziehe(h0['c'], [h0['c'][0] + 2, h0['c'][1] - 1]); h1 = HAUS('h:nb-werkstatt'); bild('13_gerueckt')
            ck('dragged it stands two metres further on, everywhere, and the draft knows nothing of it', abs(h1['c'][0] - h0['c'][0] - 2) < 0.3 and abs(h1['c'][1] - h0['c'][1] + 1) < 0.3 and J("GBAU.state.best || {}") == best, json.dumps([h0, h1]))
            E("GG.verlauf.zurueck()"); settle(4); ck('one step of „Rückgängig“ takes it back', HAUS('h:nb-werkstatt') == h0, json.dumps([h0, HAUS('h:nb-werkstatt')]))
            E("GG.waehle(null); GGLUFT.zeige(false)"); settle(2)

        @teil
        def neu():
            # (run alone nothing has been planned here yet, and a newcomer is not offered what is new)
            E("SAVE.set('pav-gg-neu-v1', { v: 1, n: 'V43' })"); E("GGNEU.zeige()"); settle(3)
            if E("document.querySelector('#ggneu-t').textContent") != 'Was ist neu?': pg.click('#ggneu [data-neu=w]'); settle(3)
            lib.until(pg, "[...document.querySelectorAll('#ggneu img')].every(i => i.complete)", 60)
            n = J("({ v: GGNEU.VERSION, k: [...document.querySelectorAll('#ggneu .gg-neu-e')].map(c => [c.querySelector('b').textContent, (c.querySelector('img') || {}).naturalWidth || (c.querySelector('svg image') ? 999 : 0)]) })"); bild('09_was_ist_neu')
            # (the newest version has its own cards: one of them leads into the workshop, to the film of the boards)
            W = next((k[0] for k in n['k'] if 'Bretter' in k[0]), '')
            ck('„Was ist neu?“ names it, every card has its picture', n['v'] >= 'V52' and W and len(n['k']) == 6 and all(k[1] >= 200 for k in n['k']), json.dumps(n, ensure_ascii=False))
            pg.click(f'#ggneu .gg-neu-e:has-text("{W}")'); settle(4)
            for _ in range(120):
                if E("!!(window.GGFBLOCK && GGFBLOCK.S.an)"): break
                settle(2); time.sleep(0.12)
            ck('its card leads there: the film of the boards begins, nothing before it', E("GGFBLOCK.S.an && !document.querySelector('#ggneu:not([hidden])')"), json.dumps(J("[!!window.GGFBLOCK && GGFBLOCK.S.an]")))
            pg.keyboard.press('Escape'); settle(4); E("GGFBLOCK.S.an && GGFBLOCK.zu(); GGWB.oeffne('einrichten'); 0"); settle(4)
            for _ in range(60):
                if E("!!window.GGWB && GGWB.an && GGWB.S.E && !GGWB.S.baut && document.querySelectorAll('#ggwb [data-wean]').length > 20"): break
                settle(2); time.sleep(0.12)
            ck('and the workshop from above, with a tick for every machine', E("GGWB.an && GGWB.S.schritt === 'einrichten' && GGWOBEN.S.an && document.querySelectorAll('#ggwb [data-wean]').length > 20 && !document.querySelector('#ggneu:not([hidden])')"), json.dumps(J("[GGWB.an, GGWB.S.schritt, document.querySelectorAll('#ggwb [data-wean]').length]")))
            E("GGWB.zu()"); settle(2)

        import traceback
        for name, f in TEILE:
            print('---', name, flush=True)
            try: f()
            except Exception as ex: traceback.print_exc(); ck(f'ran through: {name}', False, repr(ex)[:300]); E("GG.arm(null); GG.waehle(null); window.GGNEU && GGNEU.zu()")
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
    pg.close(); ck.errors(errs); ck.done()

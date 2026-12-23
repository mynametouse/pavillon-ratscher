# natur-wege: ways drawn by hand in „Garten planen“ – with the real mouse (pg.mouse, pg.keyboard), the garden at its real place (?lage=echt). Falko,
# 22.12.2026: „die Kieswege sollen rund sein können … Rundungen sollen … sich ergeben, auch beim Ziehen der Wege“.
#   ziehen   the plan: a card of the shelf „Flächen & Wege“, the mouse held down, a trembling hand: one round gravel path stands there, one step of
#            „Rückgängig“; no lawn inside its outline, lawn beside it; the scene is not drawn anew while the hand draws
#   punkte   a point dragged, a new one from the dot between two, Entf, Alt + click makes a corner, the width at the band, the whole way moved
#   klicks   point by point: Rücktaste, double click, Eingabe, Esc
#   vogel    the same in the Vogelblick
#   gabel    a way that begins on another takes hold of it and widens; where two ways cross no edging stands on the other; bark that ends on gravel
#            thins out over its edge
#   tuer     a way drawn up to a door takes hold of it: straight up to it, a broad step before it
#   wiese    a path mown through a high meadow: what grows there is not on the path
#   form     „ruhiger“, „geschwungener“, Belag and Rand in the properties
#   bilder   every covering and edging, from above and from eye height (pictures to look at)
#   gezeichnet  the garden as it was drawn (?lage=alt): the doors and a way up to one of them once more
# Pictures in out/natur_wege/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9201 --serve natur_wege            (some: natur_wege:ziehen+punkte)
import sys, os, time, json, math, base64, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('natur_wege')
ck = lib.Checks('natur_wege')

HELP = """window.TW = {
  r() { return document.querySelector('#stage canvas').getBoundingClientRect(); },
  pix(x, y) { const c = GAME.cam, m = TW.r(); c.updateMatrixWorld(); const v = new THREE.Vector3(x, (KERN.ground(x, y) || 0) + 0.05, -y).project(c); return [m.left + (v.x + 1) / 2 * m.width, m.top + (1 - v.y) / 2 * m.height]; },
  frei(px, py) { const e = document.elementFromPoint(px, py); return !!e && e.tagName === 'CANVAS'; },
  wege: () => GBAU.state.items.filter(q => q.typ === 'weg-frei').map(q => { const F = GGZEICHNEN.fuer(q.id), B = GBAU.built(q); return { id: q.id, x: q.x, y: q.y, b: F.b, n: F.punkte.length, p: F.punkte, belag: F.o.belag, rand: F.o.rand, muend: F.o.muend, lang: B.facts.lang, name: B.facts.name, ecken: F.punkte.filter(e => e[2] === 1).length }; }),
  // the sharpest bend of the smooth line, in degrees over 40 cm
  knick(id) { const F = GGZEICHNEN.fuer(id), L = GBFORM.kurve(F.punkte, false, 0.2); let m = 0; for (let i = 2; i < L.length - 2; i++) { const a = Math.atan2(L[i][1] - L[i - 2][1], L[i][0] - L[i - 2][0]), b = Math.atan2(L[i + 2][1] - L[i][1], L[i + 2][0] - L[i][0]); let d = Math.abs(b - a) * 57.3; if (d > 180) d = 360 - d; m = Math.max(m, d); } return m; },
  leer() { GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); if (window.GG) GG.waehle(null); },
  d: k => { const e = document.querySelector('#gggriff .gg-zei-' + k); return e ? (e.getAttribute('d') || '').length : 0; },
  stand: () => ({ typ: GGZEICHNEN.S.typ, strich: !!GGZEICHNEN.S.strich, sel: GBAU.ui.sel, arm: GBAU.ui.arm, n: GBAU.state.items.length, undo: GBAU.ui.undo.length, cur: document.body.dataset.ggzei || '', hin: (document.getElementById('gghin') || {}).textContent || '', band: TW.d('band'), pkt: TW.d('pkt'), fehler: GGZEICHNEN.S.fehler || GGGRIFF.S.fehler || '' }),
  // the picture with what is drawn over it
  async bild() { GAME.shot(); const cv = document.querySelector('#stage canvas'), W = cv.clientWidth, H = cv.clientHeight, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(cv, 0, 0, W, H);
    const PR = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'stroke-opacity', 'opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'paint-order', 'display', 'visibility'];
    for (const svg of [document.getElementById('topsvg'), document.getElementById('ggmasse'), document.querySelector('#gggriff svg')]) { if (!svg || !svg.childNodes.length || getComputedStyle(svg).display === 'none') continue;
      const k = svg.cloneNode(true), A = svg.querySelectorAll('*'), B = k.querySelectorAll('*'); A.forEach((el, i) => { const cs = getComputedStyle(el); B[i].setAttribute('style', PR.map(q => q + ':' + cs.getPropertyValue(q)).join(';')); });
      k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', W); k.setAttribute('height', H); k.setAttribute('viewBox', '0 0 ' + W + ' ' + H); k.removeAttribute('hidden'); k.removeAttribute('id'); k.removeAttribute('class');
      try { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k)); await img.decode(); g.drawImage(img, 0, 0, W, H); } catch (e) {} }
    return c.toDataURL('image/jpeg', 0.9); },
  // a stretch of open lawn w × h metres clear of what stands today, nearest to (x0, y0)
  platz(w, h, x0, y0) { const s = GPLAN.site(), frei = (x, y) => GBREGELN.inP([x, y], s.boundary) && !s.buildings.some(b => GBREGELN.inP([x, y], b.foot)) && !(s.trees || []).some(t => Math.hypot(t[0] - x, t[1] - y) < 1.4) && Math.abs(KERN.ground(x, y) || 0) < 0.05;
    let best = null; for (let y = -50; y <= 40; y += 1) for (let x = -30; x <= 30; x += 1) { let ok = true; for (let dy = -h / 2; dy <= h / 2 && ok; dy += 1) for (let dx = -w / 2; dx <= w / 2 && ok; dx += 1) ok = frei(x + dx, y + dy); if (!ok) continue; const d = Math.hypot(x - x0, y - y0); if (!best || d < best.d) best = { x, y, d }; } return best; },
};"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 768, errs, tier='mittel')
    pg.emulate_media(reduced_motion='reduce')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=3, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def ruhe(s=0.3):
        time.sleep(s)
        steps(3)
        # the vegetation's map of the site is worked out a few milliseconds a frame: here to its end, so that no blade stands on a new way
        E("(() => { let n = 0; try { while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && n < 20000) { BWKARTE.tick(); n++; } } catch (e) {} return n; })()")
        steps(3)
        raf()

    def bild(name, ui=True):
        try:
            steps(2)
            data = E("TW.bild()") if ui else E("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9); })()")
            open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(data.split(',')[1]))
            print('shot', name, flush=True)
        except Exception as ex:
            print('note no picture', name, repr(ex)[:160], flush=True)

    def teil(name, fn):
        if only and name not in only:
            return
        t0 = time.time()
        try:
            fn()
        except Exception as ex:
            import traceback
            traceback.print_exc()
            ck('the part „' + name + '“ ran through', False, repr(ex)[:400])
        print('part', name, round(time.time() - t0), 's', flush=True)

    stand = lambda: J("TW.stand()")
    wege = lambda: J("TW.wege()")
    px = lambda p: J(f"TW.pix({p[0]}, {p[1]})")

    def ansicht(v, x, y, r=26, th=26):
        E(f"GG.ansicht('{v}', {{ x: {x}, y: {y} }})")
        steps(4)
        raf(3)
        for _ in range(100):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
                break
            E("GAME.step(0.05)")
        if v == 'vogel':
            E(f"GAME.orbit(118, 42, {r}, [{x}, {y}, 1])")
        elif v == 'plan':
            E(f"GAME.P.tx = {x} - 1; GAME.P.ty = {y}; GAME.P.th = {th}")
        steps(4)
        raf()
        E("GAME.shot()")

    def hand(L, zitter=1.4, seed=1, druck=True, halt=None):
        """the real mouse along site points L, pressed, with a trembling hand (pixels)"""
        rnd = random.Random(seed)
        P = [px(p) for p in L]
        for p in P:
            if not E(f"TW.frei({p[0]}, {p[1]})"):
                print('note not on the free picture', p, flush=True)
        pg.mouse.move(*P[0])
        steps(1)
        pg.mouse.down()
        for i in range(1, len(P)):
            a, c = P[i - 1], P[i]
            n = max(2, int(math.hypot(c[0] - a[0], c[1] - a[1]) / 9))
            for k in range(1, n + 1):
                pg.mouse.move(a[0] + (c[0] - a[0]) * k / n + rnd.uniform(-zitter, zitter), a[1] + (c[1] - a[1]) * k / n + rnd.uniform(-zitter, zitter))
            if halt and i == len(P) // 2:
                raf(2)
                halt()
        raf(2)
        if druck:
            pg.mouse.up()
        steps(3)
        raf(2)

    def karte(text):
        # the real card of the library
        # (natur-ordnung: ways, beds, lawns, water … are the groups of the shelf „Wege“, each a tile until it is opened)
        E("GG.bibliothek.zeige('flaechen')")
        raf(2)
        E(f"(() => {{ const c = [...document.querySelectorAll('#ggbib .gg-card')].find(c => c.querySelector('b').textContent === {json.dumps(text)}), h = c && c.closest('.gg-grid').previousElementSibling; if (h && h.dataset.gruppe) GG.bibliothek.zeige('wege', h.dataset.gruppe); }})()")
        steps(1)
        raf(3)
        i = E(f"(() => {{ const L = [...document.querySelectorAll('#ggbib .gg-card')]; return L.findIndex(c => c.querySelector('b').textContent === {json.dumps(text)}); }})()")
        if i < 0:
            return False
        try:
            pg.locator('#ggbib .gg-card').nth(i).click(timeout=15000)
        except Exception as ex:
            print('note pressed through the DOM', text, repr(ex)[:90], flush=True)
            E(f"document.querySelectorAll('#ggbib .gg-card')[{i}].click()")
        steps(2)
        raf(2)
        return True

    def start(q):
        lib.boot(pg, port, q)
        E(HELP)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        for _ in range(30):
            steps(2)
            if E("!!(window.GG && GG.on)"):
                break
            time.sleep(0.5)
        E("(window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)), 0")
        E("TW.leer()")
        steps(4)

    start('?gg&lage=echt&bauphase=0')
    Q = J("TW.platz(14, 9, -2, -14)") or J("TW.platz(11, 7, -2, -14)") or {'x': -2, 'y': -14}
    CX, CY = Q['x'], Q['y']
    print('open lawn at', CX, CY, flush=True)
    ck('the workplace runs with the drawing tool', E("!!(window.GG && GG.on && GGZEICHNEN.S.an)"))
    S_KURVE = [(CX - 6 + 12 * i / 14, CY + 2.4 * math.sin(i / 14 * 2 * math.pi)) for i in range(15)]

    # ------------------------------------------------------------------ a gravel path drawn in the plan
    def ziehen():
        ansicht('plan', CX, CY)
        ck('the library offers the free paths, one card per covering', karte('Kiesweg'), E("[...document.querySelectorAll('#ggbib .gg-card b')].map(e => e.textContent).slice(0, 12).join(', ')"))
        s = stand()
        ck('its card arms the tool, the pointer is a pen, the hint says how', s['typ'] == 'weg-frei' and 'gedrückt' in s['hin'], s)
        u0, zwischen = s['undo'], {}

        def halb():
            zwischen.update(stand())
            zwischen['bilder'] = E("window.DIRTY && DIRTY.frame")
            zwischen['korn'] = J("(() => { const p = document.querySelector('#gggriff .gg-zei-korn'), b = document.querySelector('#ggzeikorn image'); return [(p.getAttribute('d') || '').length, b.getAttribute('href') || '', document.querySelector('#ggzeikorn').getAttribute('patternTransform') || '']; })()")
            bild('01_ziehen')
            # (the picture above leaves out what an SVG only refers to – the grain: here the screen itself)
            try:
                q = px((CX - 1, CY + 0.6))
                pg.screenshot(path=os.path.join(OUT, '01b_band_echt.png'), clip={'x': max(0, q[0] - 330), 'y': max(0, q[1] - 170), 'width': 640, 'height': 340}, timeout=60000, animations='allow')
                print('shot 01b_band_echt', flush=True)
            except Exception as ex:
                print('note no screenshot', repr(ex)[:160], flush=True)

        hand(S_KURVE, halt=halb)
        ck('while the hand draws the band follows it', zwischen.get('band', 0) > 200, zwischen)
        ck('… and shows already what it is made of', zwischen['korn'][0] > 200 and zwischen['korn'][1].endswith('natur/kies_col.webp') and 'matrix' in zwischen['korn'][2], zwischen['korn'])
        time.sleep(0.6)
        ck('let go, the band is gone a moment later', E("document.querySelectorAll('#gggriff .gg-zei-nach').length") == 0)
        s, W = stand(), wege()
        print('note built in ms', E("GGZEICHNEN.S.ms"), 'triangles', E("[...GB3D.LIVE.values()].map(L => L.tris).join()"), flush=True)
        ck('let go, one path stands there: Kiesweg, chosen, the tool laid away', len(W) == 1 and s['n'] == 1 and W[0]['name'] == 'Kiesweg' and s['sel'] == W[0]['id'] and not s['typ'], [s, W])
        ck('one step of „Rückgängig“', s['undo'] == u0 + 1, [u0, s['undo']])
        w = W[0]
        k = E(f"TW.knick({w['id']})")
        ck('it is round: few points, no kink although the hand trembled', w['n'] <= 14 and k < 32 and w['ecken'] == 0, [w['n'], round(k, 1)])
        ab = max(min(math.hypot(q[0] - p[0], q[1] - p[1]) for p in J(f"GBFORM.kurve(GGZEICHNEN.fuer({w['id']}).punkte, false, 0.1)")) for q in S_KURVE)
        ck('and it lies where the hand drew it', ab < 0.35, round(ab, 2))
        ck('as long as drawn', abs(w['lang'] - 17.0) < 2.5, w['lang'])
        ruhe(0.4)
        m = J(f"(() => {{ const F = GGZEICHNEN.fuer({w['id']}), L = GBFORM.kurve(F.punkte, false, 0.3), q = L[Math.floor(L.length / 2)], f = GRASS.footRects().filter(r => r.r.P); return {{ in: f.some(r => GRASS.imFleck(r.r, q[0], q[1])), neben: f.some(r => GRASS.imFleck(r.r, q[0] + 1.6, q[1] + 1.6)), n: f.length }}; }})()")
        ck('no lawn on it, lawn beside it', m['in'] and not m['neben'], m)
        bild('02_kiesweg_plan')
        E("GG.waehle(null)")
        bild('03_kiesweg_plan_frei', ui=False)
        pg.keyboard.press('Control+z')
        steps(4)
        ck('Strg+Z takes it away', len(wege()) == 0, stand())
        pg.keyboard.press('Control+y')
        steps(4)
        ck('Strg+Y brings it back', len(wege()) == 1, stand())

    def einer(belag='kies', rand='weich', L=None, b=1.2, muend='ohne'):
        L = L or S_KURVE[::2]
        return E(f"GGZEICHNEN.neu('weg-frei', {json.dumps([list(p) for p in L])}, {{ belag: '{belag}', rand: '{rand}'{'' if muend == 'ohne' else ', muend: ' + json.dumps(muend)} }}, {{ b: {b} }})")

    griffe = lambda: J("GGZEICHNEN.griffe()")

    def zieh(a, c, n=8, taste=None):
        if taste:
            pg.keyboard.down(taste)
        pg.mouse.move(*a)
        steps(1)
        raf()
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n)
            raf(1)
        pg.mouse.up()
        if taste:
            pg.keyboard.up(taste)
        steps(3)
        raf(2)

    # ------------------------------------------------------------------ its points
    def punkte():
        E("TW.leer()")
        ansicht('plan', CX, CY)
        i = einer()
        E(f"GG.waehle('bau', {i})")
        steps(3)
        raf(2)
        g, w, u0 = griffe(), wege()[0], stand()['undo']
        ck('chosen, its points, the dots between them and the two squares of the width show', g and len(g['punkte']) == w['n'] and len(g['mitten']) >= w['n'] - 3 and len(g['breite']) == 2, g)
        a = g['punkte'][3]
        pg.mouse.move(*a)
        steps(2)
        raf(2)
        ck('over a point the pointer is a hand', stand()['cur'] == 'punkt', stand())
        zieh(a, [a[0] + 26, a[1] - 44])
        w2, s = wege()[0], stand()
        dist = math.hypot(w2['p'][3][0] - w['p'][3][0], w2['p'][3][1] - w['p'][3][1])
        ck('a point dragged goes along, the others stay, one step', w2['n'] == w['n'] and dist > 0.8 and max(math.hypot(w2['p'][j][0] - w['p'][j][0], w2['p'][j][1] - w['p'][j][1]) for j in range(w['n']) if j != 3) < 0.02 and s['undo'] == u0 + 1, [dist, u0, s['undo']])
        bild('04_punkt_gezogen')
        g = griffe()
        m = g['mitten'][1]
        zieh(m, [m[0] + 8, m[1] + 40])
        w3 = wege()[0]
        ck('the dot between two points dragged makes a new point', w3['n'] == w['n'] + 1, [w['n'], w3['n']])
        pg.keyboard.press('Delete')
        steps(3)
        ck('Entf takes the chosen point out again – the way stays', wege() and wege()[0]['n'] == w['n'], [stand(), w['n']])
        g = griffe()
        pg.keyboard.down('Alt')
        pg.mouse.click(*g['punkte'][2])
        pg.keyboard.up('Alt')
        steps(3)
        raf()
        ck('Alt + click makes the point a corner', wege()[0]['ecken'] == 1, wege()[0]['ecken'])
        bild('05_ecke')
        pg.keyboard.down('Alt')
        pg.mouse.click(*griffe()['punkte'][2])
        pg.keyboard.up('Alt')
        steps(3)
        ck('… and round again', wege()[0]['ecken'] == 0, wege()[0]['ecken'])
        g = griffe()
        a, c = g['breite']
        d = math.hypot(a[0] - c[0], a[1] - c[1])
        zieh(a, [a[0] + (a[0] - c[0]) / d * 14, a[1] + (a[1] - c[1]) / d * 14])
        w4 = wege()[0]
        ck('a square at the band changes the width', w4['b'] > 1.6 and w4['n'] == w['n'], w4['b'])
        # the whole way: beside its line, off its handles
        E(f"GG.waehle('bau', {i})")
        steps(2)
        q = J(f"(() => {{ const F = GGZEICHNEN.fuer({i}), L = GBWEG.zug(GBFORM.kurve(F.punkte, false, 0.2)), a = L.bei(L.L * 0.34); return TW.pix(a.p[0] + a.n[0] * F.b * 0.36, a.p[1] + a.n[1] * F.b * 0.36); }})()")
        zieh(q, [q[0] + 30, q[1] + 24])
        w5 = wege()[0]
        dx = [round(w5['p'][j][0] - w4['p'][j][0], 2) for j in range(w5['n'])]
        ck('dragged beside its line the whole way moves', max(dx) - min(dx) < 0.03 and abs(dx[0]) > 0.5, dx)
        ck('no error in the tool', not stand()['fehler'], stand()['fehler'])

    # ------------------------------------------------------------------ point by point
    def klicks():
        E("TW.leer()")
        ansicht('plan', CX, CY)
        karte('Rindenmulchweg')
        P = [(CX - 5, CY - 2), (CX - 2, CY + 1.5), (CX + 1, CY - 1), (CX + 4.5, CY + 2)]
        for p in P[:3]:
            pg.mouse.click(*px(p))
            time.sleep(0.45)
            steps(1)
        pg.mouse.move(*px((CX + 3, CY + 1)))
        raf(2)
        s = stand()
        ck('three clicks, three points, the band goes on to the pointer', s['strich'] and s['band'] > 100 and E("GGZEICHNEN.S.strich.p.length") == 3, s)
        bild('06_klick_fuer_klick')
        pg.keyboard.press('Backspace')
        steps(1)
        ck('Rücktaste takes the last point back', E("GGZEICHNEN.S.strich.p.length") == 2, stand())
        pg.mouse.click(*px(P[2]))
        time.sleep(0.45)
        pg.mouse.dblclick(*px(P[3]))
        steps(3)
        raf(2)
        W = wege()
        ck('a double click ends it: a bark path through four points', len(W) == 1 and W[0]['n'] == 4 and W[0]['belag'] == 'mulch' and not stand()['typ'], [W, stand()])
        karte('Kiesweg')
        pg.mouse.click(*px((CX - 5, CY + 3)))
        time.sleep(0.45)
        pg.mouse.click(*px((CX - 1, CY + 3.5)))
        time.sleep(0.45)
        pg.keyboard.press('Escape')
        steps(2)
        s = stand()
        ck('Esc drops the line, the tool stays in the hand', not s['strich'] and s['typ'] == 'weg-frei' and s['n'] == 1, s)
        pg.mouse.click(*px((CX - 5, CY + 3)))
        time.sleep(0.45)
        pg.mouse.click(*px((CX - 1, CY + 3.5)))
        time.sleep(0.45)
        pg.keyboard.press('Enter')
        steps(3)
        ck('Eingabe ends a line too', len(wege()) == 2, stand())

    # ------------------------------------------------------------------ the Vogelblick
    def vogel():
        E("TW.leer()")
        ansicht('vogel', CX, CY, r=24)
        karte('Natursteinweg')
        k0 = J("[GAME.P.az, GAME.P.el, GAME.P.r]")
        L = [(CX - 4 + 8 * i / 12, CY + 1.6 * math.sin(i / 12 * 2 * math.pi)) for i in range(13)]
        hand(L, halt=lambda: bild('07_vogel_ziehen'))
        W = wege()
        ck('in the Vogelblick a way is drawn the same way and the view stays', len(W) == 1 and W[0]['belag'] == 'platten' and J("[GAME.P.az, GAME.P.el, GAME.P.r]") == k0, [W, k0, J("[GAME.P.az, GAME.P.el, GAME.P.r]")])
        ab = max(min(math.hypot(q[0] - p[0], q[1] - p[1]) for p in J(f"GBFORM.kurve(GGZEICHNEN.fuer({W[0]['id']}).punkte, false, 0.1)")) for q in L) if W else 9
        ck('where the hand drew it', ab < 0.4, round(ab, 2))
        ruhe(0.4)
        bild('08_vogel_naturstein')
        g = griffe()
        a = g['punkte'][1]
        w = W[0]
        zieh(a, [a[0] + 10, a[1] + 46])
        ck('its points are dragged there too', math.hypot(wege()[0]['p'][1][0] - w['p'][1][0], wege()[0]['p'][1][1] - w['p'][1][1]) > 0.4, stand())

    # ------------------------------------------------------------------ forks and crossings
    def gabel():
        E("TW.leer()")
        ansicht('plan', CX, CY)
        a = einer('kies', 'stein', [(CX - 6, CY - 1), (CX - 2, CY - 0.4), (CX + 2, CY - 1.2), (CX + 6, CY - 0.6)])
        steps(3)
        E("GG.waehle(null)")
        karte('Kiesweg')
        hand([(CX - 0.4, CY - 0.75), (CX + 0.2, CY + 1.2), (CX + 1.6, CY + 2.8), (CX + 3.6, CY + 3.4)])
        W = [w for w in wege() if w['id'] != a]
        ck('a way begun on another takes hold of it and widens there', len(W) == 1 and W[0]['muend'] == 'anfang', W)
        w = J(f"(() => {{ const F = GGZEICHNEN.fuer({a}), Z = GBFORM.kurve(F.punkte, false, 0.1); const s = GGZEICHNEN.fuer({W[0]['id']}).punkte[0]; return Math.min(...Z.map(p => Math.hypot(p[0] - s[0], p[1] - s[1]))); }})()") if W else 9
        ck('its beginning lies on the middle of the other', w < 0.12, round(w, 3))
        einer('kies', 'stein', [(CX - 4, CY - 3.6), (CX - 3.2, CY - 1), (CX - 4, CY + 2), (CX - 3, CY + 3.6)])
        steps(3)
        ruhe(0.3)
        n = E("""(() => { let auf = 0, alle = 0; const L = [...GB3D.LIVE.values()]; for (const A of L) for (const e of A.own.filter(q => /^weg_feld/.test(q.m))) { const p = e.g.attributes.position; for (let i = 0; i < p.count; i += 12) { const w = GB3D.toSite(A.r, p.getX(i), -p.getZ(i)); alle++; if (p.getY(i) > -0.2 && L.some(B => B !== A && GBFORM.abstand(B.B.foot.form.map(q => GB3D.toSite(B.r, q[0], q[1])), w[0], w[1]) > 0.2)) auf++; } } return [auf, alle]; })()""")
        ck('where ways cross no field stone stands on the other', n[1] > 100 and n[0] == 0, n)
        E("GG.waehle(null)")
        bild('09_gabel_kreuzung', ui=False)
        E(f"GAME.view({CX - 5.5}, {CY - 4}, 1.65, 35, -22, 60)")
        bild('10_gabel_augenhoehe', ui=False)
        # another covering that ends on it: its cover thins out over the edge, the gravel runs on
        m = einer('mulch', 'weich', [(CX + 5, CY + 3.4), (CX + 3.6, CY + 1.4), (CX + 3.1, CY - 0.95)], b=1.0)
        s1 = einer('platten', 'weich', [(CX - 5.6, CY + 3), (CX - 5.2, CY + 1), (CX - 5, CY - 0.8)], b=1.0)
        steps(4)
        ruhe(0.3)
        # the cover deep inside the gravel is gone (its alpha is the distance from its edge: below 0.5 none is left); of the slabs none whose middle lies on it
        AUF = '''(id => { const A = GB3D.LIVE.get(id), W = [...GB3D.LIVE.values()].find(q => q.B.o.rand === 'stein' && q.it.id === %d), P = W.B.foot.form.map(q => GB3D.toSite(W.r, q[0], q[1])); let n = 0, deckt = 0, platten = 0, liegen = 0;
          const tief = (x, z) => { const w = GB3D.toSite(A.r, x, -z); return GBFORM.abstand(P, w[0], w[1]); };
          for (const e of A.own) { const p = e.g.attributes.position, c = e.g.attributes.color, k = e.g.userData.stk;
            if (/^weg_(mulch|erde)$/.test(e.m)) for (let i = 0; i < p.count; i++) if (tief(p.getX(i), p.getZ(i)) > 0.45) { n++; deckt = Math.max(deckt, c.getW(i)); }
            if (/^weg_platte/.test(e.m)) for (let i = 0; i < k.length; ) { let j = i, x = 0, z = 0, y = -9; for (; j < k.length && k[j] === k[i]; j++) for (let v = j * 3; v < j * 3 + 3; v++) { x += p.getX(v); z += p.getZ(v); y = Math.max(y, p.getY(v)); } const m = (j - i) * 3; if (tief(x / m, z / m) > 0.08) { platten++; if (y > -0.3) liegen++; } i = j; } }
          return { n, deckt: +deckt.toFixed(2), platten, liegen }; })(%d)'''
        u = [J(AUF % (a, i)) for i in (m, s1)]
        ck('bark and slabs that end on a gravel path thin out over its edge, no slab lies with its middle on it', all(q['n'] > 0 and q['deckt'] < 0.5 for q in u) and u[1]['platten'] > 0 and u[1]['liegen'] == 0, u)
        E("GG.waehle(null)")
        E(f"GAME.setView3 && GAME.setView3(false, true); GAME.view({CX + 5.4}, {CY + 2.2}, 1.65, 218, -30, 60)")
        bild('11_mulch_auf_kies', ui=False)
        E(f"GAME.view({CX - 6.6}, {CY + 1.8}, 1.65, 145, -34, 60)")
        bild('12_platten_auf_kies', ui=False)

    # ------------------------------------------------------------------ up to a door
    def tuer(name='13_tuer'):
        E("TW.leer()")
        D = J("GGZEICHNEN.tueren.map(d => ({ id: d.id, p: d.p, v: d.v }))")
        ck('the doors of today are known, each on its wall', len(D) >= 4 and all(abs(math.hypot(*d['v']) - 1) < 0.01 for d in D), D)
        # (the start is today: the garage on its slab, no pavilion – its door is there, on the slab's edge)
        g = [d for d in D if d['id'] == 'heute:garage']
        z = J("GPLAN.site().buildings.filter(b => b.key === 'pavillon').map(b => b.platte)") if g else []
        ck('the garage has its door on the edge of its slab, nothing needs the pavilion', len(g) == 1 and bool(z) and abs(E(f"GBFORM.abstand({json.dumps(z[0])}, {g[0]['p'][0]}, {g[0]['p'][1]})")) < 0.25, [g, z])
        s = J("GPLAN.site().buildings.map(b => b.foot)")
        # the one with the most free ground before it
        frei = J('''GGZEICHNEN.tueren.map(d => { const s = GPLAN.site(); let n = 0; for (let t = 0.6; t < 6; t += 0.3) { const x = d.p[0] + d.v[0] * t, y = d.p[1] + d.v[1] * t; if (!GBREGELN.inP([x, y], s.boundary) || s.buildings.some(b => GBREGELN.inP([x, y], b.foot))) break; n++; } return n; })''')
        d = D[max(range(len(D)), key=lambda i: frei[i])]
        p, v = d['p'], d['v']
        n = (-v[1], v[0])
        print('door', d, 'free steps', max(frei), flush=True)
        ansicht('plan', p[0] + v[0] * 2.5, p[1] + v[1] * 2.5, th=16)
        karte('Kiesweg')
        L = [(p[0] + v[0] * t + n[0] * w, p[1] + v[1] * t + n[1] * w) for t, w in ((4.8, 1.3), (3.6, 1.2), (2.4, 0.8), (1.4, 0.45), (0.5, 0.25))]
        hand(L)
        W = wege()
        o = J(f"GGZEICHNEN.fuer({W[0]['id']}).o.tuer || ''") if W else ''
        e = W[0]['p'] if W else [[0, 0], [0, 0]]
        u = (e[-1][0] - e[-2][0], e[-1][1] - e[-2][1])
        l = math.hypot(*u) or 1
        ck('a way drawn up to a door takes hold of it and comes straight up to it', len(W) == 1 and o == 'ende' and math.hypot(e[-1][0] - p[0], e[-1][1] - p[1]) < 0.12 and (u[0] * v[0] + u[1] * v[1]) / l < -0.99, [o, e[-2:], d])
        ck('the list has the step before it', 'Antrittsplatte' in E("GBAU.listText()"))
        ruhe(0.4)
        E("GG.waehle(null)")
        q = (p[0] + v[0] * 3.4 + n[0] * 1.6, p[1] + v[1] * 3.4 + n[1] * 1.6)
        az = math.degrees(math.atan2(p[0] - q[0], p[1] - q[1]))
        E(f"GAME.setView3 && GAME.setView3(false, true); GAME.view({q[0]}, {q[1]}, 1.65, {az}, -24, 62)")
        bild(name, ui=False)

    # … and in the garden as it was drawn, not at its real place: the same doors, each on its wall, a way up to one of them
    def gezeichnet():
        start('?gg&lage=alt&bauphase=0')
        ck('?lage=alt: everything stands as drawn', J("LAGE.nach(3, 5)") == [3, 5], J("LAGE.nach(3, 5)"))
        tuer('17_tuer_wie_gezeichnet')

    # ------------------------------------------------------------------ a path mown through a high meadow
    def wiese():
        E("TW.leer()")
        ansicht('plan', CX, CY)
        if not E("!!GBKAT.typ('wiese-frei')"):
            return print('note no free meadow in this build', flush=True)
        w = E(f"GGZEICHNEN.neu('wiese-frei', {json.dumps([[CX - 6, CY - 3], [CX, CY - 4], [CX + 6, CY - 2.6], [CX + 5.4, CY + 3], [CX - 1, CY + 3.8], [CX - 6, CY + 2.6]])}, {{ wiese: 'hoch' }})")
        i = einer('gras', 'weich', b=1.1)
        steps(6)
        ruhe(0.4)
        z = J('''((w, i) => { const M = GB3D.LIVE.get(w), A = GB3D.LIVE.get(i), P = A.B.foot.form.map(q => GB3D.toSite(A.r, q[0], q[1])), e = M.own.find(q => q.m === 'gruen'); let auf = 0, weg = 0, alle = 0;
          if (e) { const p = e.g.attributes.position; for (let j = 0; j < p.count; j += 3) { const q = GB3D.toSite(M.r, p.getX(j), -p.getZ(j)), s = GBFORM.abstand(P, q[0], q[1]); if (s < 0.3) continue; alle++; if (p.getY(j) > -0.5) auf++; else weg++; } } return { auf, weg, alle, n: GBWEG3D.S.pflanzen }; })(%d, %d)''' % (w, i))
        ck('what grows in the meadow does not stand on the path mown through it', z['alle'] > 50 and z['auf'] < 0.12 * z['alle'], z)
        E("GG.waehle(null)")
        q = J(f"(() => {{ const F = GGZEICHNEN.fuer({i}), L = GBWEG.zug(GBFORM.kurve(F.punkte, false, 0.2)), a = L.bei(0.2), c = L.bei(3.4); return [a.p, Math.atan2(c.p[0] - a.p[0], c.p[1] - a.p[1]) * 57.2958]; }})()")
        E(f"GAME.setView3 && GAME.setView3(false, true); GAME.view({q[0][0]}, {q[0][1]}, 1.7, {q[1]}, -16, 62)")
        bild('14_pfad_durch_wiese', ui=False)
        ansicht('vogel', CX, CY, r=16)
        bild('15_pfad_durch_wiese_oben', ui=False)

    # ------------------------------------------------------------------ the properties
    def form():
        E("TW.leer()")
        ansicht('plan', CX, CY)
        i = einer()
        E(f"GG.waehle('bau', {i})")
        steps(3)
        raf(3)
        l0 = wege()[0]['lang']
        E("document.querySelector('#ggeig [data-zei=\"schwung\"]').click()")
        steps(3)
        raf(3)
        l1 = wege()[0]['lang']
        E("document.querySelector('#ggeig [data-zei=\"ruhig\"]').click()")
        steps(3)
        raf(3)
        l2 = wege()[0]['lang']
        ck('„geschwungener“ and „ruhiger“ do what they say', l1 > l0 * 1.01 and l2 < l1, [l0, l1, l2])
        txt = E("document.querySelector('#ggeig').innerText")
        # (its headings are written in capitals by the style sheet: „BREITE“, „MASSE“)
        gr = txt.lower().replace('ß', 'ss')
        ck('the properties: length, width, covering, edging – no box measures', 'm lang' in gr and 'breite' in gr and 'belag' in gr and 'rand' in gr and 'masse' not in gr and 'grösse' not in gr, txt[:400])
        E("document.querySelector('#ggeig [data-set=\"rand\"][data-v=\"stein\"]').click()")
        steps(3)
        raf(2)
        E("document.querySelector('#ggeig [data-set=\"belag\"][data-v=\"mulch\"]').click()")
        steps(3)
        w = wege()[0]
        ck('Belag and Rand are chosen by a click', w['belag'] == 'mulch' and w['rand'] == 'stein', w)
        t = E("GBAU.listText()")
        ck('the list has cubic metres, edging and fleece', 'm³' in t and 'Feldsteine' in t and 'Wegevlies' in t, t[:600])

    # ------------------------------------------------------------------ to look at
    def bilder():
        E("GBWEG3D.bereit.then(() => 1)")
        # out of the walker's own eyes, in the light of an afternoon (the look is what these pictures are for)
        E("GAME.setView3 && GAME.setView3(false, true); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15.3 * 60; DN.update(true)")
        lib.settle_light(pg)
        for n, (belag, rand) in enumerate([('kies', 'weich'), ('kies', 'stein'), ('splitt', 'stahl'), ('mulch', 'weich'), ('mulch', 'holz'), ('platten', 'weich'), ('platten', 'klinker'), ('tritt', 'weich'), ('bohlen', 'weich'), ('gras', 'weich')]):
            E("TW.leer()")
            i = einer(belag, rand, b=0.55 if belag == 'tritt' else 1.2)
            E("GG.waehle(null)")
            for _ in range(30):
                steps(2)
                if E("GBWEG3D.bereit.then(() => 1)") and not E("GBWEG3D.S.laden.length > GBWEG3D.S.bilder + GBWEG3D.S.fehlt.length"):
                    break
                time.sleep(0.3)
            ruhe(0.6)
            q = J(f"(() => {{ const F = GGZEICHNEN.fuer({i}), L = GBWEG.zug(GBFORM.kurve(F.punkte, false, 0.2)), a = L.bei(0.4), c = L.bei(3.4); return [a.p, c.p, Math.atan2(c.p[0] - a.p[0], c.p[1] - a.p[1]) * 57.2958]; }})()")
            E(f"GAME.view({q[0][0]}, {q[0][1]}, 1.68, {q[2]}, -24, 62)")
            bild(f'2{n}_{belag}_{rand}_auge', ui=False)
            # crouching beside it, looking over its edge
            E(f"GAME.view({q[1][0]} + 0.9 * Math.cos({q[2]} / 57.2958), {q[1][1]} - 0.9 * Math.sin({q[2]} / 57.2958), 0.75, {q[2]} - 48, -32, 50)")
            bild(f'2{n}_{belag}_{rand}_nah', ui=False)
        print('missing pictures', E("GBWEG3D.S.fehlt.join(',')"), flush=True)

    for nm, fn in (('ziehen', ziehen), ('punkte', punkte), ('klicks', klicks), ('vogel', vogel), ('gabel', gabel), ('tuer', tuer), ('wiese', wiese), ('form', form), ('bilder', bilder), ('gezeichnet', gezeichnet)):
        teil(nm, fn)
    ck.errors(errs)
    ck.done()

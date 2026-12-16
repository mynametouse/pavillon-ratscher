# garten-griff3: a look with the real mouse at how grabbing, moving, turning, resizing and staking feel in the three views of „Garten
# gestalten“ (Plan, Vogelblick, Zu Fuß) on the tier „mittel“ – no verdicts, only notes: every line „PROBE <what> <json>“ says what the hand
# did and what the page answered (where the thing went against where the pointer was, the cursor, the hint line, what a key did).
# The rough spots found here are listed in docs/features/garten-griff3.md; what was fixed is checked by viz3/test/garten_griff3.py.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9081 --serve garten_griff3_probe
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_griff3_probe')
ck = lib.Checks('garten_griff3_probe')

HELP = """window.TP = {
  mitte() { const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height, r.left, r.top]; },
  // a site point on the page (pixels)
  pix(x, y, z) { const c = GAME.cam; c.updateMatrixWorld(); const v = new THREE.Vector3(x, z == null ? (KERN.ground(x, y) || 0) : z, -y).project(c), m = TP.mitte(); return [m[4] + (v.x + 1) / 2 * m[2], m[5] + (1 - v.y) / 2 * m[3]]; },
  // the ground point under a pixel of the page (the level z)
  boden(px, py, z) { const c = GAME.cam, m = TP.mitte(); c.updateMatrixWorld(); const o = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld),
      d = new THREE.Vector3((px - m[4]) / m[2] * 2 - 1, -((py - m[5]) / m[3]) * 2 + 1, 0.5).unproject(c).sub(o), t = ((z || 0) - o.y) / d.y; return [o.x + d.x * t, -(o.z + d.z * t)]; },
  items: () => GBAU.state.items.map(q => ({ id: q.id, typ: q.typ, x: q.x, y: q.y, az: q.az, w: GBAU.built(q).o.w, d: GBAU.built(q).o.d })),
  it: id => { const q = GBAU.state.items.find(e => e.id === id); return q ? { id: q.id, typ: q.typ, x: q.x, y: q.y, az: q.az, w: GBAU.built(q).o.w, d: GBAU.built(q).o.d } : null; },
  // where a thing is drawn just now (its group in the scene) – while it is dragged the plan's item may lag
  live: id => { const L = GB3D.LIVE.get(id); return L ? [+L.group.position.x.toFixed(3), +(-L.group.position.z).toFixed(3)] : null; },
  // the two ends of a line piece
  enden: q => { const r = q.az * Math.PI / 180, ux = Math.sin(r) * q.w / 2, uy = Math.cos(r) * q.w / 2; return [[q.x - ux, q.y - uy], [q.x + ux, q.y + uy]]; },
  stand: () => ({ arm: window.GG ? GG.armiert : GBAU.ui.arm, sel: window.GG ? GG.sel : GBAU.ui.sel, v: window.GG ? GG.ansichtNow() : GBAU.ui.view, n: GBAU.state.items.length,
    cur: document.querySelector('#stage canvas').style.cursor, curS: document.getElementById('stage').style.cursor, curC: getComputedStyle(document.querySelector('#stage canvas')).cursor,
    hin: (document.getElementById('gghin') && !document.getElementById('gghin').hidden ? document.getElementById('gghin').textContent : ''),
    geist: GGGEIST.S.an ? { x: GGGEIST.S.x, y: GGGEIST.S.y, az: GGGEIST.S.az, lv: GGGEIST.S.lv, mass: GGGEIST.S.mass, zeile: GGGEIST.S.zeile } : null,
    pflock: GGGRIFF.S.pflock ? JSON.parse(JSON.stringify(GGGRIFF.S.pflock)) : null, undo: GBAU.ui.undo.length, zug: !!GGGRIFF.S.zug, drag: !!GBAU.ui.drag,
    rast: window.GGMASSE ? GGMASSE.linien.map(l => l.art + (l.text ? ':' + l.text : '')) : [] }),
  leer() { GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); if (window.GG) GG.waehle(null); },
  // the canvas with what is drawn over it (the plan's outlines, the measures, the handle's marks, the label and the hint as text)
  async bild() { GAME.shot(); const cv = document.querySelector('#stage canvas'), W = cv.clientWidth, H = cv.clientHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(cv, 0, 0, W, H);
    const PR = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'stroke-opacity', 'opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'paint-order', 'display', 'visibility'];
    for (const svg of [document.getElementById('topsvg'), document.getElementById('ggmasse'), document.querySelector('#gggriff svg')]) { if (!svg || !svg.childNodes.length || getComputedStyle(svg).display === 'none') continue;
      const k = svg.cloneNode(true), A = svg.querySelectorAll('*'), B = k.querySelectorAll('*');
      A.forEach((el, i) => { const cs = getComputedStyle(el); B[i].setAttribute('style', PR.map(q => q + ':' + cs.getPropertyValue(q)).join(';')); });
      k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', W); k.setAttribute('height', H); k.setAttribute('viewBox', '0 0 ' + W + ' ' + H); k.removeAttribute('hidden'); k.removeAttribute('id'); k.removeAttribute('class');
      try { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k)); await img.decode(); g.drawImage(img, 0, 0, W, H); } catch (e) {} }
    const r0 = cv.getBoundingClientRect(), text = (el, bg) => { if (!el || el.hidden || getComputedStyle(el).display === 'none') return; const r = el.getBoundingClientRect(); if (r.width < 4) return;
      g.fillStyle = bg; g.fillRect(r.left - r0.left, r.top - r0.top, r.width, r.height); g.fillStyle = '#111'; g.font = '12px sans-serif'; g.textBaseline = 'middle';
      const t = el.innerText.replace(/\\s+/g, ' ').trim(); g.fillText(t.slice(0, Math.floor(r.width / 5.6)), r.left - r0.left + 6, r.top - r0.top + r.height / 2); };
    text(document.querySelector('#gggriff .gg-griff-schild'), 'rgba(255,255,255,.9)'); text(document.getElementById('gghin'), 'rgba(255,240,200,.92)'); text(document.querySelector('#gggriff .gg-griff-hin'), 'rgba(255,240,200,.92)');
    return c.toDataURL('image/jpeg', 0.88); },
};"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    pg.emulate_media(reduced_motion='reduce')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def landen(n=100):
        k = 0
        while k < n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1

    def bild(name):
        try:
            steps(2)
            data = E("TP.bild()")
            open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(data.split(',')[1]))
            print('shot', name, flush=True)
        except Exception as ex:
            print('note no picture', name, repr(ex)[:160], flush=True)

    def note(was, **kw):
        print('PROBE ' + was + ' ' + json.dumps(kw, ensure_ascii=False), flush=True)

    def stand():
        steps(2)
        raf()
        return J("TP.stand()")

    def px(x, y, z=None):
        return J(f"TP.pix({x}, {y}{'' if z is None else ', ' + str(z)})")

    def klick(x, y, z=None, **kw):
        p = px(x, y, z)
        pg.mouse.move(p[0], p[1])
        steps(3)
        pg.mouse.click(p[0], p[1], **kw)
        steps(3)
        return p

    def zieh(p0, p1, n=8, alt=False, messen=None):
        """the real mouse from p0 to p1 (page pixels) in n steps; messen(k): called after every step, its values are returned"""
        out = []
        pg.mouse.move(p0[0], p0[1])
        steps(2)
        if alt:
            pg.keyboard.down('Alt')
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n)
            steps(1)
            if messen:
                out.append(messen(k))
        pg.mouse.up()
        if alt:
            pg.keyboard.up('Alt')
        steps(3)
        return out

    def teil(name, fn):
        try:
            fn()
        except Exception as ex:
            import traceback
            traceback.print_exc()
            note('ABBRUCH ' + name, fehler=repr(ex)[:400])

    def arm(id):
        E(f"GG.arm('bau', '{id}')")
        steps(3)
        raf()

    def ansicht(v, x=2, y=-18):
        E(f"GG.ansicht('{v}', {{ x: {x}, y: {y} }})")
        steps(4)
        raf(3)
        landen()
        if v == 'vogel':
            E(f"GAME.orbit(118, 42, 26, [{x}, {y}, (KERN.ground({x}, {y}) || 0) + 1])")
        elif v == 'plan':
            E(f"GAME.P.tx = {x}; GAME.P.ty = {y}; GAME.P.th = 30")
        steps(4)
        raf()
        E("GAME.shot()")

    lib.boot(pg, port, '?gg')
    E(HELP)
    E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site'); localStorage.removeItem('pav-gg-schnell-v1')")
    E("KERN.scenario('gartenbau').run()")
    steps(10)
    time.sleep(1.0)
    for _ in range(20):
        steps(2)
        if E("!!(window.GG && GG.on)"):
            break
        time.sleep(0.5)
    E("(window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)), 0")
    E("TP.leer()")
    steps(4)
    X0, Y0 = 2, -18
    note('start', stand=stand(), tier=E("localStorage.getItem('pav-tier')"))

    # ------------------------------------------------------------------ Vogelblick
    def vogel_setzen():
        ansicht('vogel')
        arm('gartenbank')
        p = px(X0, Y0)
        pg.mouse.move(p[0] - 40, p[1] - 30)
        steps(2)
        pg.mouse.move(p[0], p[1])
        s = stand()
        note('vogel: a bench armed, the pointer over the lawn', zeiger=[X0, Y0], geist=s['geist'], cursor=[s['cur'], s['curS'], s['curC']], hin=s['hin'])
        bild('v01_arm')
        pg.mouse.click(p[0], p[1])
        s = stand()
        it = J("TP.items()")
        note('vogel: a click sets it', items=it, arm=s['arm'], sel=s['sel'], cursor=[s['cur'], s['curC']], hin=s['hin'])
        bild('v02_gesetzt')
        # still armed: drag the bench just set
        bid = it[-1]['id']
        g0 = [it[-1]['x'], it[-1]['y']]
        q0, q1 = px(g0[0], g0[1], 0.3), px(g0[0] + 3, g0[1] + 1, 0.3)
        cam0 = J("[GAME.P.az, GAME.P.el]")
        zieh(q0, q1, 6)
        s = stand()
        note('vogel: still armed, dragging the bench just set', vorher=g0, nachher=J(f"TP.it({bid})"), n=s['n'], kamera_gedreht=J("[GAME.P.az, GAME.P.el]") != cam0, arm=s['arm'])
        E(f"GAME.orbit(118, 42, 26, [{X0}, {Y0}, (KERN.ground({X0}, {Y0}) || 0) + 1])")
        steps(3)
        pg.keyboard.press('q')
        s = stand()
        note('vogel: Q', arm=s['arm'], sel=s['sel'], hin=s['hin'])
        # hover, then drag: where is the bench after every step against where the pointer is
        it = J(f"TP.it({bid})")
        q0 = px(it['x'], it['y'], 0.3)
        pg.mouse.move(q0[0], q0[1])
        steps(3)
        time.sleep(0.12)
        steps(2)
        s = stand()
        note('vogel: the pointer rests on the bench', cursor=[s['cur'], s['curC']], hin=s['hin'])
        q1 = [q0[0] + 150, q0[1] + 40]
        gp0 = J(f"TP.boden({q0[0]}, {q0[1]}, 0.3)")
        spur = zieh(q0, q1, 10, messen=lambda k: J(f"[TP.live({bid}), TP.boden({q0[0] + 150 * k / 10}, {q0[1] + 40 * k / 10}, 0.3), document.querySelector('#stage canvas').style.cursor, GGMASSE.linien.length]"))
        ab = [[round(l[0][0] - (it['x'] + l[1][0] - gp0[0]), 2), round(l[0][1] - (it['y'] + l[1][1] - gp0[1]), 2)] if l[0] else None for l in spur]
        s = stand()
        note('vogel: the bench dragged 150 px', abweichung_m=ab, cursor_beim_ziehen=[l[2] for l in spur][:3], rast=[l[3] for l in spur], ende=J(f"TP.it({bid})"), sel=s['sel'], hin=s['hin'])
        bild('v03_gezogen')
        # a click 8 px beside the bench's edge
        it = J(f"TP.it({bid})")
        E("GG.waehle(null)")
        steps(2)
        e1 = px(it['x'] + it['w'] / 2, it['y'], 0.0)
        e0 = px(it['x'], it['y'], 0.0)
        dxp, dyp = e1[0] - e0[0], e1[1] - e0[1]
        L = max(1.0, (dxp * dxp + dyp * dyp) ** 0.5)
        for off in (4, 8, 14):
            E("GG.waehle(null)")
            steps(2)
            pg.mouse.click(e1[0] + dxp / L * off, e1[1] + dyp / L * off)
            s = stand()
            note('vogel: a click %d px beside the bench' % off, sel=s['sel'])
        # R and the ring
        E(f"GG.waehle('bau', {bid})")
        steps(3)
        raf()
        az0 = J(f"TP.it({bid})")['az']
        pg.keyboard.press('r')
        s = stand()
        kn = J("GGGRIFF.S.knopf")
        note('vogel: R on the chosen bench', az0=az0, az1=J(f"TP.it({bid})")['az'], knopf=kn, hin=s['hin'])
        if kn:
            pg.mouse.move(kn[0], kn[1])
            steps(2)
            time.sleep(0.1)
            steps(1)
            c = J("[document.querySelector('#stage canvas').style.cursor, getComputedStyle(document.querySelector('#stage canvas')).cursor]")
            zieh(kn, [kn[0] + 60, kn[1] + 50], 6)
            note('vogel: the ring\'s knob dragged', cursor_am_knopf=c, az=J(f"TP.it({bid})")['az'])
        bild('v04_ring')

    def vogel_gross():
        E("TP.leer()")
        ansicht('vogel')
        a = E(f"GBAU.add('laube', {X0}, {Y0}, {{}})")
        bnk = E(f"GBAU.add('gartenbank', {X0 + 4}, {Y0}, {{}})")
        E("GG.waehle(null)")
        steps(6)
        E(f"GAME.orbit(118, 42, 14, [{X0 + 2}, {Y0}, (KERN.ground({X0}, {Y0}) || 0) + 1])")
        steps(4)
        # near view: the bench dragged slowly past the hut – how far does it stick to a snap (in pixels)
        it = J(f"TP.it({bnk})")
        q0 = px(it['x'], it['y'], 0.3)
        gp0 = J(f"TP.boden({q0[0]}, {q0[1]}, 0.3)")
        n = 30
        spur = zieh(q0, [q0[0] + 120, q0[1] + 60], n, messen=lambda k: J(f"[TP.live({bnk}), TP.boden({q0[0] + 120 * k / n}, {q0[1] + 60 * k / n}, 0.3), GGMASSE.linien.map(l => l.art)]"))
        ab = []
        for l in spur:
            if not l[0]:
                continue
            ex, ey = it['x'] + l[1][0] - gp0[0], it['y'] + l[1][1] - gp0[1]
            a0, a1 = px(ex, ey, 0.3), px(l[0][0], l[0][1], 0.3)
            ab.append([round(((a0[0] - a1[0]) ** 2 + (a0[1] - a1[1]) ** 2) ** 0.5), ','.join(l[2])])
        note('vogel nah (r 14 m): the bench dragged past the hut – pixels between the pointer\'s wish and where it stands, and what held it', px_und_rast=ab, max_px=max([q[0] for q in ab] or [0]))
        bild('v05_rasten')
        # the hut taken at its roof
        it = J(f"TP.it({a})")
        q0 = px(it['x'], it['y'], 2.0)
        spur = zieh(q0, [q0[0] - 90, q0[1] + 30], 6, messen=lambda k: J(f"TP.live({a})"))
        note('vogel: the hut dragged at its roof', vorher=[it['x'], it['y']], spur=spur, ende=J(f"TP.it({a})"))

    def vogel_zaun():
        E("TP.leer()")
        ansicht('vogel')
        arm('zaun')
        s = stand()
        note('vogel: a fence armed', hin=s['hin'], cursor=[s['cur'], s['curC']])
        P = [(X0 - 4, Y0 - 3), (X0 + 2.37, Y0 - 3.21), (X0 + 2.61, Y0 + 2.43), (X0 - 3.3, Y0 + 2.9)]
        klick(*P[0])
        s = stand()
        note('vogel: the first click of the fence', pflock=s['pflock'], hin=s['hin'], n=s['n'])
        p = px(*P[1])
        pg.mouse.move(p[0], p[1])
        s = stand()
        note('vogel: the rubber band', geist=s['geist'], hin=s['hin'])
        bild('v06_zaun_band')
        for q in P[1:]:
            klick(*q)
        s = stand()
        it = J("TP.items()")
        luecken = []
        for i in range(1, len(it)):
            e0, e1 = J(f"TP.enden({json.dumps(it[i - 1])})"), J(f"TP.enden({json.dumps(it[i])})")
            luecken.append(round(((e0[1][0] - e1[0][0]) ** 2 + (e0[1][1] - e1[0][1]) ** 2) ** 0.5 * 100, 1))
        note('vogel: a fence over three corners', klicks=P, items=it, luecken_cm=luecken, pflock=s['pflock'], hin=s['hin'], undo=s['undo'])
        bild('v07_zaun')
        n0 = s['n']
        pg.keyboard.press('Backspace')
        s = stand()
        note('vogel: Rücktaste while staking', n_vorher=n0, n=s['n'], pflock=s['pflock'], arm=s['arm'])
        n0 = s['n']
        pg.keyboard.press('Enter')
        s = stand()
        note('vogel: Enter while staking', n_vorher=n0, n=s['n'], pflock=s['pflock'], arm=s['arm'])
        p = px(X0 - 5, Y0 + 5)
        pg.mouse.move(p[0], p[1])
        steps(2)
        pg.mouse.dblclick(p[0], p[1])
        s = stand()
        note('vogel: a double click while staking', n_vorher=n0, n=s['n'], pflock=s['pflock'], arm=s['arm'])
        n0 = s['n']
        pg.keyboard.press('Escape')
        s = stand()
        note('vogel: Esc while staking', n_vorher=n0, n=s['n'], pflock=s['pflock'], arm=s['arm'], hin=s['hin'])
        pg.keyboard.press('Escape')
        s = stand()
        note('vogel: Esc again', n=s['n'], pflock=s['pflock'], arm=s['arm'])
        n0 = s['n']
        pg.keyboard.press('Control+z')
        s = stand()
        note('vogel: Strg+Z after staking', n_vorher=n0, n=s['n'])
        # a gate onto the first fence piece
        it = J("TP.items()")
        if it:
            f = it[0]
            arm('gartentor')
            p = px(f['x'] + 0.25, f['y'] + 0.2)
            pg.mouse.move(p[0], p[1])
            s = stand()
            note('vogel: a gate over a fence piece', zaun=f, geist=s['geist'], hin=s['hin'])
            bild('v08_tor_vorschau')
            pg.mouse.click(p[0], p[1])
            s = stand()
            note('vogel: the gate set on the fence', items=J("TP.items()"), arm=s['arm'])
            bild('v09_tor')
            pg.keyboard.press('q')
            steps(2)

    def vogel_wasser():
        E("TP.leer()")
        ansicht('vogel')
        arm('wasserlauf')
        P = [(X0 - 5, Y0 - 2), (X0 - 0.63, Y0 - 3.47), (X0 + 3.18, Y0 + 0.36), (X0 + 9.4, Y0 + 0.9)]
        for q in P:
            klick(*q)
        s = stand()
        it = J("TP.items()")
        luecken = []
        for i in range(1, len(it)):
            e0, e1 = J(f"TP.enden({json.dumps(it[i - 1])})"), J(f"TP.enden({json.dumps(it[i])})")
            luecken.append(round(((e0[1][0] - e1[0][0]) ** 2 + (e0[1][1] - e1[0][1]) ** 2) ** 0.5 * 100, 1))
        ende = J(f"TP.enden({json.dumps(it[-1])})")[1] if it else None
        note('vogel: a brook over three corners', klicks=P, items=it, luecken_cm=luecken, ende=ende, letzter_klick=P[-1], hin=s['hin'])
        bild('v10_bach')
        pg.keyboard.press('q')
        pg.keyboard.press('q')
        steps(2)
        # an area: lawn between two corners; cancel halfway
        arm('rasen')
        s = stand()
        note('vogel: a lawn armed', hin=s['hin'])
        klick(X0 - 6, Y0 + 3)
        p = px(X0 - 2, Y0 + 6)
        pg.mouse.move(p[0], p[1])
        s = stand()
        note('vogel: the lawn\'s first corner set', pflock=s['pflock'], geist=s['geist'], hin=s['hin'])
        bild('v11_rasen')
        n0 = s['n']
        pg.keyboard.press('Escape')
        s = stand()
        note('vogel: Esc halfway through the lawn', n_vorher=n0, n=s['n'], pflock=s['pflock'], arm=s['arm'], hin=s['hin'])
        if not s['arm']:
            arm('rasen')
        klick(X0 - 6, Y0 + 3)
        klick(X0 - 2, Y0 + 6)
        s = stand()
        note('vogel: the lawn set', items=[q for q in J("TP.items()") if q['typ'] == 'rasen'], arm=s['arm'], sel=s['sel'], pflock=s['pflock'])
        pg.keyboard.press('q')
        steps(2)

    # ------------------------------------------------------------------ the plan
    def plan():
        E("TP.leer()")
        ansicht('plan')
        s = stand()
        note('plan: start', v=s['v'], cursor=[s['cur'], s['curS'], s['curC']])
        arm('gartenbank')
        p = px(X0, Y0, 0)
        pg.mouse.move(p[0], p[1])
        s = stand()
        note('plan: a bench armed', hin=s['hin'], cursor=[s['cur'], s['curS'], s['curC']], geist=s['geist'], hover=J("GBAU.ui.hover"))
        bild('p01_arm')
        pg.mouse.click(p[0], p[1])
        s = stand()
        it = J("TP.items()")
        note('plan: a click sets the bench', items=it, arm=s['arm'], sel=s['sel'], hin=s['hin'])
        p2 = px(X0 + 3, Y0 + 2, 0)
        pg.mouse.click(p2[0], p2[1])
        s = stand()
        note('plan: a second click beside it', n=s['n'], arm=s['arm'], sel=s['sel'])
        if not it:
            return
        bid = it[0]['id']
        q = J(f"TP.it({bid})")
        q0 = px(q['x'], q['y'], 0)
        pg.mouse.move(q0[0], q0[1])
        s = stand()
        note('plan: the pointer rests on the bench', cursor=[s['cur'], s['curS'], s['curC']])
        gp0 = J(f"TP.boden({q0[0]}, {q0[1]}, 0)")
        spur = zieh(q0, [q0[0] + 120, q0[1] - 50], 10, messen=lambda k: J(f"[TP.live({bid}), TP.boden({q0[0] + 120 * k / 10}, {q0[1] - 50 * k / 10}, 0), document.getElementById('stage').style.cursor]"))
        ab = [[round(l[0][0] - (q['x'] + l[1][0] - gp0[0]), 2), round(l[0][1] - (q['y'] + l[1][1] - gp0[1]), 2)] if l[0] else None for l in spur]
        s = stand()
        note('plan: the bench dragged 120 px', abweichung_m=ab, cursor=[l[2] for l in spur][:2], ende=J(f"TP.it({bid})"), sel=s['sel'], undo=s['undo'])
        bild('p02_gezogen')
        # a fence in the plan
        arm('zaun')
        s = stand()
        note('plan: a fence armed', hin=s['hin'], cursor=[s['cur'], s['curS'], s['curC']])
        n0 = s['n']
        p = px(X0 - 6, Y0 - 5, 0)
        pg.mouse.move(p[0], p[1])
        steps(2)
        pg.mouse.click(p[0], p[1])
        s = stand()
        note('plan: the first click with the fence', n_vorher=n0, n=s['n'], arm=s['arm'], pflock=s['pflock'], hin=s['hin'], items=[q for q in J("TP.items()") if q['typ'] == 'zaun'])
        p = px(X0, Y0 - 6, 0)
        pg.mouse.move(p[0], p[1])
        s = stand()
        bild('p03_zaun')
        pg.mouse.click(p[0], p[1])
        s2 = stand()
        note('plan: the second click with the fence', geist=s['geist'], n=s2['n'], arm=s2['arm'], pflock=s2['pflock'], items=[q for q in J("TP.items()") if q['typ'] == 'zaun'])
        pg.keyboard.press('Escape')
        pg.keyboard.press('Escape')
        steps(2)
        # a lawn in the plan, then its handles
        arm('rasen')
        p = px(X0 - 6, Y0 + 4, 0)
        pg.mouse.move(p[0], p[1])
        steps(2)
        pg.mouse.click(p[0], p[1])
        s = stand()
        ra = [q for q in J("TP.items()") if q['typ'] == 'rasen']
        note('plan: a click with the lawn', arm=s['arm'], sel=s['sel'], items=ra, pflock=s['pflock'])
        pg.keyboard.press('Escape')
        steps(2)
        if ra:
            r = ra[-1]
            E(f"GG.waehle('bau', {r['id']})")
            steps(3)
            raf()
            h0 = px(r['x'] + r['w'] / 2, r['y'], 0)
            pg.mouse.move(h0[0], h0[1])
            steps(2)
            raf()
            c = J("[document.getElementById('stage').style.cursor, getComputedStyle(document.querySelector('#stage canvas')).cursor]")
            zieh(h0, [h0[0] + 60, h0[1]], 6)
            note('plan: the lawn\'s right handle dragged 60 px', cursor=c, vorher=r, nachher=J(f"TP.it({r['id']})"))
            bild('p04_griff')

    # ------------------------------------------------------------------ on foot
    def fuss():
        E("TP.leer()")
        E("GG.ansicht('fuss')")
        steps(4)
        landen()
        E(f"(() => {{ const P = GAME.P; P.x = {X0}; P.y = {Y0 - 8}; P.feet = KERN.ground(P.x, P.y) || 0; P.yaw = 0; P.body = 0; P.pitch = -14; P.vz = 0; GAME.setView3(false); }})()")
        steps(4)
        arm('gartenbank')
        m = E("TP.mitte()")
        pg.mouse.move(m[0], m[1] + 60)
        s = stand()
        note('fuss: a bench armed', hin=s['hin'], geist=s['geist'], cursor=[s['cur'], s['curC']], lock=E("!!document.pointerLockElement"))
        bild('f01_arm')
        pg.mouse.click(m[0], m[1] + 60)
        s = stand()
        note('fuss: a click sets it', items=J("TP.items()"), arm=s['arm'], hin=s['hin'])
        pg.keyboard.press('q')
        steps(2)
        arm('hecke')
        pg.mouse.move(m[0] - 150, m[1] + 80)
        steps(2)
        pg.mouse.click(m[0] - 150, m[1] + 80)
        pg.mouse.move(m[0] + 150, m[1] + 80)
        s = stand()
        note('fuss: a hedge, the start set', pflock=s['pflock'], geist=s['geist'], hin=s['hin'])
        bild('f02_hecke')
        pg.mouse.click(m[0] + 150, m[1] + 80)
        s = stand()
        note('fuss: the hedge set', items=[q for q in J("TP.items()") if q['typ'] == 'hecke'], pflock=s['pflock'], arm=s['arm'])
        pg.keyboard.press('Backspace')
        s = stand()
        note('fuss: Rücktaste', n=s['n'], pflock=s['pflock'])
        pg.keyboard.press('q')
        pg.keyboard.press('q')
        steps(2)

    teil('vogel_setzen', vogel_setzen)
    teil('vogel_gross', vogel_gross)
    teil('vogel_zaun', vogel_zaun)
    teil('vogel_wasser', vogel_wasser)
    teil('plan', plan)
    teil('fuss', fuss)
    f = J("[GGGRIFF.S.fehler, GGGEIST.S.fehler]")
    note('ende', fehler=f)
    ck('the look with the real mouse ran through', True, '')
    ck.errors(errs)
    ck.done()

# garten-griff3: grabbing, moving and staking in „Garten gestalten“ without friction – checks with the real mouse (pg.mouse, pg.keyboard) on
# the tier „mittel“, with the workplace (?gg). Falko, 15.12.2026: „Greifen und Abstecken hakt“, „super einfach und effizient zu steuern“.
#   zaun   a fence staked out in the Vogelblick: the pointer's arrow, the hint, the corner marks, directions that catch (the compass, square
#          to the piece before), pieces that meet exactly, Rücktaste takes back corner after corner, the shape closes at its start, a double
#          click and Eingabe end a line, Alt leaves the hand free, a line goes on exactly where another ends; a brook over three corners
#   neu    the thing just set can be taken at once (a press on it drags it, a click on it chooses it), a small thing is taken a few pixels
#          beside it, the arrow says grab / grabbing, snapping holds a thing for eight pixels – not for 30 cm however near the camera is
#   tor    a gate set or dragged onto a fence takes its place in the line: the fence is shortened or split, one step of „Rückgängig“ –
#          in the Vogelblick and in the plan; Alt leaves it free
#   griffe the Vogelblick has the handles that change a thing's size (they were the plan's alone)
#   linie  a staked line moved as a whole: „Ganze Linie“ in the properties, then a drag moves all pieces, Entf removes all – one step each;
#          in the Vogelblick and in the plan
#   plan   the plan: what is staked out is staked there too (it was set as one piece of the usual length); the arrow over a thing
#   fuss   on foot: Rücktaste takes a hedge's corner back
# Pictures in out/garten_griff3/ (the canvas with what is drawn over it).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9081 --serve garten_griff3            (some: garten_griff3:zaun+plan)
import sys, os, time, json, math, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('garten_griff3')
ck = lib.Checks('garten_griff3')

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
    pflock: GGGRIFF.S.pflock ? JSON.parse(JSON.stringify(GGGRIFF.S.pflock)) : null, fang: GGGRIFF.S.fang ? JSON.parse(JSON.stringify(GGGRIFF.S.fang)) : null, neu: GGGRIFF.S.neu ? GGGRIFF.S.neu.id : 0, marken: TP.marken(), undo: GBAU.ui.undo.length, zug: !!GGGRIFF.S.zug, drag: !!GBAU.ui.drag,
    rast: window.GGMASSE ? GGMASSE.linien.map(l => l.art + (l.text ? ':' + l.text : '')) : [] }),
  // a free rectangle of lawn (w × h metres, sides east–west and north–south) inside the boundary, three metres clear of the buildings
  // of today, off the trunks, on level ground: its middle, nearest to (x0, y0)
  platz(w, h, x0, y0) { const s = GPLAN.site(), frei = (x, y) => GBREGELN.inP([x, y], s.boundary) && !s.buildings.some(b => GBREGELN.inP([x, y], b.foot)) && !(s.trees || []).some(t => Math.hypot(t[0] - x, t[1] - y) < 1.6) && Math.abs(KERN.ground(x, y) || 0) < 0.05;
    let best = null; for (let y = -45; y <= 40; y += 1) for (let x = -20; x <= 25; x += 1) { let ok = true;
        for (let dy = -h / 2 - 3; dy <= h / 2 + 3 && ok; dy += 1) for (let dx = -w / 2 - 3; dx <= w / 2 + 3 && ok; dx += 1) ok = frei(x + dx, y + dy);
        if (!ok) continue; const d = Math.hypot(x - x0, y - y0); if (!best || d < best.d) best = { x, y, d }; } return best; },
  // what is drawn over the picture for the hand: the lengths of the paths (0: not drawn)
  marken() { const d = c => { const e = document.querySelector('#gggriff ' + c); return e ? (e.getAttribute('d') || '').length : 0; };
    return { ecken: d('.gg-griff-ecken'), ringe: (((document.querySelector('#gggriff .gg-griff-ecken') || { getAttribute: () => '' }).getAttribute('d') || '').match(/M/g) || []).length, fuehr: d('.gg-griff-fuehr'), fang: d('.gg-griff-fang'), umriss: d('.gg-griff-s'), ring: d('.gg-griff-r'), schweb: d('.gg-griff-hv') }; },
  aufBild(px, py) { const e = document.elementFromPoint(px, py); return !!e && e.tagName === 'CANVAS'; },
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
    # camera flights between the views are cuts here: the pictures and the pixels of the clicks are steady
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

    def stand(ruhe=0.0):
        # (what the pointer is over is looked up every 70 ms at most: a moment, then a frame)
        steps(2)
        if ruhe:
            time.sleep(ruhe)
            steps(2)
        raf()
        return J("TP.stand()")

    def px(x, y, z=None):
        return J(f"TP.pix({x}, {y}{'' if z is None else ', ' + str(z)})")

    def zeig(x, y, z=None):
        p = px(x, y, z)
        if not E(f"TP.aufBild({p[0]}, {p[1]})"):
            print('note the point is not on the free picture', x, y, p, flush=True)
        pg.mouse.move(p[0], p[1])
        steps(3)
        return p

    def klick(x, y, z=None):
        p = zeig(x, y, z)
        pg.mouse.click(p[0], p[1])
        steps(3)
        return p

    def zieh(p0, p1, n=8, messen=None):
        """the real mouse from p0 to p1 (page pixels) in n steps; messen(k): called after every step, its values are returned"""
        out = []
        pg.mouse.move(p0[0], p0[1])
        steps(2)
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n)
            steps(1)
            if messen:
                out.append(messen(k))
        pg.mouse.up()
        steps(3)
        return out

    def druck(sel):
        # a real click on a button; where a runner without a graphics card holds the compositor back, through the DOM (garten_umbau)
        try:
            pg.click(sel, timeout=20000)
        except Exception as ex:
            print('note pressed through the DOM', sel, repr(ex)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")
        steps(3)
        raf()

    def teil(name, fn):
        if only and name not in only:
            return
        try:
            fn()
        except Exception as ex:
            import traceback
            traceback.print_exc()
            ck('the part „' + name + '“ ran through', False, repr(ex)[:400])

    def arm(id):
        E(f"GG.arm({'null' if id is None else repr('bau') + ', ' + repr(id)})")
        steps(3)
        raf()

    def kamera(x=None, y=None, r=26):
        # the Vogelblick as the checks expect it (it turns to what is chosen or changed – every click's pixel is worked out anew, but
        # the points must stay on the free part of the picture)
        x, y = (CX if x is None else x), (CY if y is None else y)
        E(f"GAME.orbit(118, 42, {r}, [{x}, {y}, (KERN.ground({x}, {y}) || 0) + 1])")
        steps(3)

    kam = lambda: J("[GAME.P.az, GAME.P.el, GAME.P.r, GAME.P.tgt]")

    def ansicht(v, x, y, r=26):
        E(f"GG.ansicht('{v}', {{ x: {x}, y: {y} }})")
        steps(4)
        raf(3)
        landen()
        if v == 'vogel':
            kamera(x, y, r)
        elif v == 'plan':
            E(f"GAME.P.tx = {x}; GAME.P.ty = {y}; GAME.P.th = 30")
        steps(4)
        raf()
        E("GAME.shot()")

    items = lambda typ=None: [q for q in J("TP.items()") if typ is None or q['typ'] == typ]
    dist = lambda a, c: math.hypot(a[0] - c[0], a[1] - c[1])

    def enden(q):
        r = math.radians(q['az'])
        ux, uy = math.sin(r) * q['w'] / 2, math.cos(r) * q['w'] / 2
        return [[q['x'] - ux, q['y'] - uy], [q['x'] + ux, q['y'] + uy]]

    def luecken(L):
        return [round(dist(enden(L[i - 1])[1], enden(L[i])[0]) * 1000, 2) for i in range(1, len(L))]

    lib.garten(pg, port, '?gg')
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
    # (agent klar folds long shelves and some sections of the properties: everything open, so that real clicks still hit)
    E("(window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)), 0")
    E("TP.leer()")
    steps(4)
    # the lawn between the wooden house and the garage: clear of buildings, trunks and beds, four metres inside the boundary
    CX, CY = -3, -14
    ck('the workplace runs with the handle', E("!!(window.GG && GG.on && GGGRIFF.an)"), '')

    # ------------------------------------------------------------------ a fence staked out in the Vogelblick
    def zaun():
        ansicht('vogel', CX, CY)
        # the materials of a fence and of a brook exist before the count (what is staked later must not bring a program of its own)
        v1, v2 = E(f"GBAU.add('zaun', {CX + 5}, {CY + 5}, {{ az: 90, o: {{ w: 1.5 }} }})"), E(f"GBAU.add('wasserlauf', {CX + 5}, {CY - 5}, {{ az: 90, o: {{ w: 1.5 }} }})")
        steps(6)
        E("GAME.shot()")
        E(f"GBAU.remove({v1}); GBAU.remove({v2}); GG.waehle(null)")
        steps(4)
        E("GAME.shot()")
        A, B, C, D = (CX - 4, CY - 3), (CX + 2.3, CY - 3.2), (CX + 2.5, CY + 2.4), (CX - 3.3, CY + 3.0)
        # (… and what shows while something is armed – the preview, the place finder's colours – has been drawn once)
        for t in ('wasserlauf', 'zaun'):
            arm(t)
            zeig(*A)
            steps(4)
            E("GAME.shot()")
        prog0 = E("GAME.R.info.programs.length")
        # what the handle costs per frame while a line is staked out (KERN's own timing of every tick)
        E("KERN.profile(true)")
        zeig(*A)
        s = stand()
        ck('a fence armed: the arrow is a crosshair, the hint says that a click sets the start and Esc lets go',
           s['curC'] == 'crosshair' and 'Anfang' in s['hin'] and 'Esc' in s['hin'] and 'Staketenzaun' in s['hin'], json.dumps([s['curC'], s['hin']], ensure_ascii=False))
        klick(*A)
        zeig(*B)
        s = stand()
        g = s['geist'] or {}
        ck('the first click marks the start (nothing is set); the hint now names corner, double click, Eingabe, Rücktaste and Alt',
           s['n'] == 0 and s['pflock'] and dist(s['pflock']['start'], A) < 0.06 and all(w in s['hin'] for w in ('Ecke', 'Doppelklick', 'Eingabe', 'Rücktaste', 'Alt')) and len(s['hin']) < 112,
           json.dumps([s['n'], s['pflock'], s['hin'], len(s['hin'])], ensure_ascii=False))
        ck('the rubber band: its length and its direction in the label; two degrees off east it is caught by the compass – a guide line shows it; the start has its mark',
           'm lang' in g.get('mass', '') and 'nach Osten' in g.get('mass', '') and '°' not in g.get('mass', '') and g.get('az') == 90 and s['fang'] and s['fang']['art'] == 'winkel' and s['fang']['az'] == 90
           and s['marken']['fuehr'] > 10 and s['marken']['ringe'] == 1, json.dumps([g, s['fang'], s['marken']], ensure_ascii=False))
        bild('a1_band')
        klick(*B)
        zeig(*C)
        s = stand()
        ck('the next piece, two degrees off north: caught square to the piece before – „rechter Winkel“; two corner marks',
           'rechter Winkel' in (s['geist'] or {}).get('mass', '') and (s['fang'] or {}).get('was') == 'recht' and s['marken']['ringe'] == 2, json.dumps([s['geist'], s['fang'], s['marken']], ensure_ascii=False))
        bild('a2_ecke')
        klick(*C)
        zeig(*D)
        s = stand()
        L = items('zaun')
        soll = round(180 - abs((math.degrees(math.atan2(D[0] - (CX + 2.3), D[1] - (CY + 2.4))) - 0 + 540) % 360 - 180))
        ck('a third piece six degrees off: free – the label names the corner\'s angle', s['fang'] is None and ('Ecke %d°' % soll) in (s['geist'] or {}).get('mass', ''), json.dumps([s['geist'], soll], ensure_ascii=False))
        klick(*D)
        L = items('zaun')
        lk = luecken(L)
        ck('three pieces: the first exactly east from the start, the second exactly north, each as long as the hand asked (to 10 cm)',
           len(L) == 3 and L[0]['az'] == 90 and L[1]['az'] == 0 and abs(L[0]['w'] - 6.3) < 0.051 and abs(L[1]['w'] - 5.4) < 0.051 and dist(enden(L[0])[0], A) < 0.06, json.dumps(L))
        ck('the pieces meet exactly: less than a millimetre between an end and the next start (it was up to 14 cm)', len(lk) == 2 and max(lk) < 1.0, 'mm: ' + json.dumps(lk))
        # Rücktaste: corner after corner
        u0 = E("GBAU.ui.undo.length")
        pg.keyboard.press('Backspace')
        s1 = stand()
        pg.keyboard.press('Backspace')
        s2 = stand()
        ck('Rücktaste takes back the last corner: its piece is gone, the line goes on from the corner before; again: the corner before that',
           s1['n'] == 2 and s1['pflock'] and dist(s1['pflock']['a'], enden(L[1])[1]) < 1e-3 and s2['n'] == 1 and dist(s2['pflock']['a'], enden(L[0])[1]) < 1e-3 and s2['arm'] == {'art': 'bau', 'id': 'zaun'}
           and E("GBAU.ui.undo.length") == u0 - 2, json.dumps([s1['n'], s1['pflock'], s2['n'], s2['pflock'], u0, E("GBAU.ui.undo.length")]))
        pg.keyboard.press('Backspace')
        s3 = stand()
        pg.keyboard.press('Backspace')
        s4 = stand()
        ck('… down to the start, then the start itself; the fence stays armed', s3['n'] == 0 and s3['pflock'] and dist(s3['pflock']['a'], A) < 0.06 and s4['pflock'] is None and s4['arm'] == {'art': 'bau', 'id': 'zaun'},
           json.dumps([s3['n'], s3['pflock'], s4['pflock'], s4['arm']]))
        # the whole shape, closed at its start – with a „Rückgängig“ in between: the line goes on from the corner before
        for q in (A, B, C):
            klick(*q)
        e1 = enden(items('zaun')[0])[1]
        pg.keyboard.press('Control+z')
        s = stand()
        ck('Strg+Z while staking takes the last corner back like Rücktaste: the line goes on from the corner before',
           s['n'] == 1 and s['pflock'] and dist(s['pflock']['a'], e1) < 1e-3 and len(s['pflock']['teile']) == 1 and s['pflock']['vor'] == 90, json.dumps([s['n'], s['pflock']]))
        kamera()
        for q in (C, D):
            klick(*q)
        pa = px(*A)
        pg.mouse.move(pa[0] + 5, pa[1] - 4)
        s = stand()
        ck('back near the start the hand is caught by it (a ring shows it)', (s['fang'] or {}).get('was') == 'Anfang' and s['marken']['fang'] > 10 and s['marken']['ringe'] == 4, json.dumps([s['fang'], s['marken']]))
        bild('a3_schliessen')
        pg.mouse.click(pa[0] + 5, pa[1] - 4)
        s = stand()
        L = items('zaun')
        ck('a click there closes the shape: four pieces, the last ends at the start (to the 10 cm a piece\'s length has), the line is done, the fence still armed',
           len(L) == 4 and dist(enden(L[3])[1], A) < 0.075 and max(luecken(L)) < 1.0 and s['pflock'] is None and s['arm'] == {'art': 'bau', 'id': 'zaun'}, json.dumps([L, luecken(L), s['pflock']]))
        bild('a4_zaun')
        k0 = kam()
        pg.keyboard.press('Control+z')
        steps(3)
        n1, k1 = len(items('zaun')), kam()
        pg.keyboard.press('Control+y')
        steps(3)
        k2 = kam()
        if k1 != k0 or k2 != k1:
            print('note the camera moved with Strg+Z / Strg+Y', json.dumps([k0, k1, k2]), flush=True)
        ck('every corner is one step of „Rückgängig“', n1 == 3 and len(items('zaun')) == 4, str(n1))
        kamera()
        # a double click ends a line, Eingabe too – no stub is left
        Ep, F, G = (CX - 5, CY - 4.6), (CX - 1, CY - 4.6), (CX + 2.5, CY - 4.9)
        klick(*Ep)
        klick(*F)
        pG = zeig(*G)
        pg.mouse.dblclick(pG[0], pG[1])
        s = stand()
        L = items('zaun')
        ck('a double click sets the last corner and ends the line – nothing more (it set a stub of the least length before, or went on)',
           len(L) == 6 and s['pflock'] is None and s['arm'] == {'art': 'bau', 'id': 'zaun'}, json.dumps([len(L), s['pflock']]))
        H, I = (CX - 5, CY + 4.6), (CX - 1.5, CY + 4.6)
        if kam() != k0:
            print('note the camera moved while staking', json.dumps([k0, kam()]), flush=True)
        kamera()
        klick(*H)
        klick(*I)
        zeig(CX + 1, CY + 4.2)
        pg.keyboard.press('Enter')
        s = stand()
        ck('Eingabe ends the line where it stands', len(items('zaun')) == 7 and s['pflock'] is None and s['arm'] == {'art': 'bau', 'id': 'zaun'}, json.dumps([len(items('zaun')), s['pflock']]))
        # a line goes on exactly where another ends; Alt leaves the hand free
        kamera()
        e6 = enden(items('zaun')[6])[1]
        p = px(*e6)
        pg.mouse.move(p[0] + 6, p[1] + 4)
        s = stand()
        pg.mouse.click(p[0] + 6, p[1] + 4)
        s2 = stand()
        ck('six pixels beside the end of the fence that stands the hand is caught by it: the new line starts exactly there',
           (s['fang'] or {}).get('was') == 'Ende' and s2['pflock'] and dist(s2['pflock']['start'], e6) < 1e-6, json.dumps([s['fang'], s2['pflock'], e6]))
        K = (e6[0] + 3.0, e6[1] - 0.12)
        zeig(*K)
        s = stand()
        pg.keyboard.down('Alt')
        sa = stand()
        pg.keyboard.up('Alt')
        sb = stand()
        ck('Alt held leaves the hand free (the direction is the hand\'s own), let go it is caught again',
           (s['fang'] or {}).get('az') == 90 and sa['fang'] is None and sa['geist'] and sa['geist']['az'] != 90 and (sb['fang'] or {}).get('az') == 90, json.dumps([s['fang'], sa['fang'], sa['geist'], sb['fang']]))
        pg.keyboard.press('Escape')
        s = stand()
        pg.keyboard.press('Escape')
        s2 = stand()
        ck('Esc drops the piece in hand and ends the line (what is set stays), a second Esc lets go of the fence',
           s['pflock'] is None and s['arm'] == {'art': 'bau', 'id': 'zaun'} and s2['arm'] is None and len(items('zaun')) == 7 and s2['curC'] != 'crosshair', json.dumps([s['pflock'], s['arm'], s2['arm'], s2['curC']]))
        # a brook over three corners: several pieces a leg, all meeting; every leg as long as the hand asked
        E("TP.leer()")
        steps(3)
        kamera()
        arm('wasserlauf')
        P = [(CX - 5, CY - 2), (CX - 0.6, CY - 3.5), (CX + 2.2, CY + 1.4), (CX - 3.6, CY + 3.3)]
        for q in P:
            klick(*q)
        s = stand()
        L = items('wasserlauf')
        lk = luecken(L)
        legs, a, i = [], list(P[0]), 0
        for q in P[1:]:
            want = dist(a, q)
            got = 0.0
            while i < len(L) and got < want - 0.08:
                got += L[i]['w']
                i += 1
            legs.append([round(want, 2), round(got, 2)])
            a = enden(L[i - 1])[1]
        ck('a brook over three corners: its pieces (at most 4 m each) meet exactly – no kink',
           len(L) >= 5 and max(lk) < 1.0 and all(q['w'] <= 4.0 for q in L), 'mm: ' + json.dumps(lk) + ' ' + json.dumps([q['w'] for q in L]))
        ck('every leg ends where the hand was: its pieces add up to the leg\'s length, to 5 cm (equal pieces rounded each by itself were up to 5 cm per piece off)',
           i == len(L) and all(abs(w - g) <= 0.07 for w, g in legs), json.dumps(legs))
        bild('a5_bach')
        pr = J("(() => { const t = KERN.profile() || {}, o = {}; for (const k of ['gg/gg_griff', 'gg/gg_geist', 'gg/gg_masse']) if (t[k]) o[k] = [+(t[k].ms / Math.max(1, t[k].n)).toFixed(3), t[k].n]; KERN.profile(false); return o; })()")
        ck('the handle\'s work per frame while staking stays small (ms per frame, frames): under 5 ms on this machine without a graphics card',
           'gg/gg_griff' in pr and pr['gg/gg_griff'][0] < 5 and pr['gg/gg_griff'][1] > 50, json.dumps(pr))
        pg.keyboard.press('Escape')
        pg.keyboard.press('Escape')
        steps(3)
        E("GAME.shot()")
        ck('staking brought no shader program of its own', E("GAME.R.info.programs.length") == prog0, f'{prog0} -> ' + str(E("GAME.R.info.programs.length")))
        # an area: the hint names the keys that work here (R turns it in the Vogelblick – the wheel zooms); Rücktaste takes the corner back
        arm('rasen')
        klick(CX - 5, CY - 4)
        zeig(CX - 1, CY - 1)
        s = stand()
        pg.keyboard.press('Backspace')
        s2 = stand()
        ck('a lawn: after its first corner the hint says that R turns it (the wheel zooms here) and how to go back; Rücktaste takes the corner back',
           s['pflock'] and s['pflock']['art'] == 'flaeche' and 'R dreht' in s['hin'] and 'Mausrad' not in s['hin'] and 'Rücktaste' in s['hin'] and s2['pflock'] is None and s2['arm'] == {'art': 'bau', 'id': 'rasen'},
           json.dumps([s['pflock'], s['hin'], s2['pflock']], ensure_ascii=False))
        arm(None)
        E("TP.leer()")
        steps(3)

    # ------------------------------------------------------------------ the thing just set; small things; the arrow; snapping
    def neu():
        E("TP.leer()")
        ansicht('vogel', CX, CY)
        arm('gartenbank')
        Q = (CX - 1, CY + 1)
        zeig(*Q)
        s = stand()
        ck('a bench armed in the Vogelblick: its preview under the pointer, the arrow a crosshair', s['geist'] and s['curC'] == 'crosshair', json.dumps([s['geist'], s['curC']]))
        pq = klick(*Q)
        s = stand(0.12)
        bank = (items('gartenbank') or [{}])[-1]
        ck('a click sets it; it stays armed – and the bench just set, still under the pointer, shows that it can be taken: its outline, the arrow a hand, no red preview in it',
           s['n'] == 1 and s['arm'] == {'art': 'bau', 'id': 'gartenbank'} and s['neu'] == bank.get('id') and s['curC'] == 'grab' and s['geist'] is None and s['marken']['umriss'] > 20 and 'ziehen' in s['hin'],
           json.dumps([s['n'], s['arm'], s['neu'], s['curC'], s['geist'], s['marken'], s['hin']], ensure_ascii=False))
        bild('b1_eben_gesetzt')
        cam0 = J("[GAME.P.az, GAME.P.el]")
        g0 = J(f"TP.boden({pq[0]}, {pq[1]}, 0.3)")
        g1 = J(f"TP.boden({pq[0] + 110}, {pq[1] + 36}, 0.3)")
        mitte = zieh(pq, [pq[0] + 110, pq[1] + 36], 8, messen=lambda k: J("[document.querySelector('#stage canvas').style.cursor, !!GGGRIFF.S.zug]") if k == 4 else None)
        s = stand()
        b2 = J(f"TP.it({bank.get('id', 0)})") or {}
        ck('a press on it drags it at once – by what the pointer moved; the camera does not turn, nothing else is set, the bench stays armed',
           abs(b2.get('x', 0) - bank['x'] - (g1[0] - g0[0])) < 0.36 and abs(b2.get('y', 0) - bank['y'] - (g1[1] - g0[1])) < 0.36 and dist([b2.get('x', 0), b2.get('y', 0)], [bank['x'], bank['y']]) > 1.5
           and J("[GAME.P.az, GAME.P.el]") == cam0 and s['n'] == 1 and s['arm'] == {'art': 'bau', 'id': 'gartenbank'} and mitte[3] == ['grabbing', True],
           json.dumps([bank, b2, g0, g1, mitte[3], s['n'], s['arm']]))
        zeig(b2['x'] - 3, b2['y'] - 1.5)
        s = stand(0.12)
        ck('away from it the preview of the next one is back, the arrow a crosshair', s['geist'] is not None and s['curC'] == 'crosshair', json.dumps([s['geist'], s['curC']]))
        klick(b2['x'], b2['y'], 0.3)
        s = stand(0.12)
        ck('a click on the bench just set sets no second one onto it: it is chosen, the type let go',
           s['n'] == 1 and s['arm'] is None and s['sel'] == {'art': 'bau', 'id': bank['id']}, json.dumps([s['n'], s['arm'], s['sel']]))
        # the arrow without anything armed: grab over a thing and over the ring's knob, grabbing while it is dragged
        kamera()
        zeig(b2['x'], b2['y'], 0.3)
        s = stand(0.12)
        kn = J("GGGRIFF.S.knopf")
        c_kn = None
        if kn:
            pg.mouse.move(kn[0], kn[1])
            c_kn = stand(0.12)['curC']
        p0 = px(b2['x'], b2['y'], 0.3)
        spur = zieh(p0, [p0[0] - 60, p0[1] - 20], 6, messen=lambda k: E("document.querySelector('#stage canvas').style.cursor"))
        ck('the arrow says what a press would do: a hand over the bench and over the ring\'s knob, a closed hand while it is dragged',
           s['curC'] == 'grab' and c_kn == 'grab' and spur[2:] == ['grabbing'] * 4, json.dumps([s['curC'], c_kn, spur]))
        # a small thing from far above: a click a few pixels beside it takes it
        b3 = J(f"TP.it({bank['id']})")
        E("GG.waehle(null)")
        steps(3)
        r = math.radians(b3['az'])
        ende = [b3['x'] + math.sin(r) * b3['w'] / 2, b3['y'] + math.cos(r) * b3['w'] / 2]
        e0, e1 = px(b3['x'], b3['y'], 0.0), px(ende[0], ende[1], 0.0)
        Lp = max(1.0, dist(e0, e1))
        ux, uy = (e1[0] - e0[0]) / Lp, (e1[1] - e0[1]) / Lp
        sels = []
        for off in (9, 40):
            E("GG.waehle(null)")
            steps(2)
            pg.mouse.move(e1[0] + ux * off, e1[1] + uy * off)
            steps(2)
            pg.mouse.click(e1[0] + ux * off, e1[1] + uy * off)
            sels.append(stand()['sel'])
        ck('a click nine pixels beside the bench takes it (it missed before); forty pixels away it does not',
           sels[0] == {'art': 'bau', 'id': bank['id']} and sels[1] != {'art': 'bau', 'id': bank['id']}, json.dumps(sels))
        # snapping from near: the bench dragged slowly past a hut – it never stands farther from the hand's wish than a snap's reach
        E("TP.leer()")
        hut = E(f"GBAU.add('laube', {CX - 2}, {CY}, {{}})")
        bnk = E(f"GBAU.add('gartenbank', {CX + 2}, {CY}, {{}})")
        E("GG.waehle(null)")
        steps(6)
        E(f"GAME.orbit(118, 42, 14, [{CX}, {CY}, (KERN.ground({CX}, {CY}) || 0) + 1])")
        steps(4)
        it = J(f"TP.it({bnk})")
        q0 = px(it['x'], it['y'], 0.3)
        gp0 = J(f"TP.boden({q0[0]}, {q0[1]}, 0.3)")
        n = 30
        spur = zieh(q0, [q0[0] + 120, q0[1] + 60], n, messen=lambda k: J(f"[TP.live({bnk}), TP.boden({q0[0] + 120 * k / n}, {q0[1] + 60 * k / n}, 0.3), GGMASSE.linien.map(l => l.art)]"))
        ab = []
        for l in spur:
            if not l[0]:
                continue
            a0, a1 = px(it['x'] + l[1][0] - gp0[0], it['y'] + l[1][1] - gp0[1], 0.3), px(l[0][0], l[0][1], 0.3)
            ab.append([round(dist(a0, a1)), ','.join(l[2])])
        mx = max([q[0] for q in ab] or [99])
        ck('from near (the camera 14 m away) a snap holds the bench for a few pixels, not for 30 cm (26 pixels before): it never stands more than 20 pixels from where the hand wants it, and it still snaps',
           len(ab) >= 25 and mx <= 20 and any(q[1] for q in ab), 'max %d px ' % mx + json.dumps(ab))
        bild('b2_rasten')
        E("TP.leer()")
        steps(3)

    # ------------------------------------------------------------------ a gate takes its place in a fence line
    def kette(L, achse):
        """line pieces along x (achse 0) or y (1): sorted, the largest gap between an end and the next start in mm, the first and the last end"""
        E2 = sorted([sorted(enden(q), key=lambda e: e[achse]) for q in L], key=lambda e: e[0][achse])
        gaps = [round(dist(E2[i - 1][1], E2[i][0]) * 1000, 2) for i in range(1, len(E2))]
        return (max(gaps) if gaps else 0.0), E2[0][0], E2[-1][1]

    def tor():
        E("TP.leer()")
        ansicht('vogel', CX, CY)
        z1 = E(f"GBAU.add('zaun', {CX}, {CY - 2}, {{ az: 90, o: {{ w: 6 }} }})")
        E("GG.waehle(null)")
        steps(6)
        arm('gartentor')
        zeig(CX + 0.4, CY - 1.7)
        s = stand()
        g = s['geist'] or {}
        ck('a gate held 30 cm beside a fence: its preview stands in the fence\'s line, turned along it; label and hint say so',
           abs(g.get('y', 0) - (CY - 2)) < 1e-6 and g.get('az') in (90, 270) and 'reiht sich ein' in g.get('mass', '') and 'Staketenzaun' in g.get('mass', '') and 'Zaun' in s['hin'] and 'Alt' in s['hin'],
           json.dumps([g, s['hin']], ensure_ascii=False))
        bild('e1_tor_vorschau')
        pg.keyboard.down('Alt')
        sa = stand()
        pg.keyboard.up('Alt')
        steps(2)
        ck('Alt held: the gate stands free where the hand is', sa['geist'] and abs(sa['geist']['y'] - (CY - 1.7)) < 0.06, json.dumps(sa['geist']))
        klick(CX + 0.4, CY - 1.7)
        s = stand()
        Z, T = items('zaun'), items('gartentor')
        k = kette(Z + T, 0) if Z and T else (99, [0, 0], [0, 0])
        ck('a click sets it into the line: the fence is split – fence, gate, fence run through from the old start to the old end without a gap, no part shorter than a fence may be',
           len(Z) == 2 and len(T) == 1 and T[0]['az'] in (90, 270) and abs(T[0]['y'] - (CY - 2)) < 1e-6 and k[0] < 1.0 and dist(k[1], [CX - 3, CY - 2]) < 1e-3 and dist(k[2], [CX + 3, CY - 2]) < 1e-3
           and abs(Z[0]['w'] + Z[1]['w'] + T[0]['w'] - 6) < 1e-6 and min(Z[0]['w'], Z[1]['w']) >= 1.5 and abs(T[0]['x'] - (CX + 0.4)) < 0.36, json.dumps([Z, T, k]))
        bild('e2_tor_im_zaun')
        pg.keyboard.press('Escape')
        steps(2)
        pg.keyboard.press('Control+z')
        steps(3)
        Z1, T1 = items('zaun'), items('gartentor')
        pg.keyboard.press('Control+y')
        steps(3)
        ck('one step of „Rückgängig“ takes the gate out and makes the fence whole again; „Wiederholen“ brings both back',
           len(Z1) == 1 and Z1[0]['w'] == 6 and Z1[0]['x'] == CX and not T1 and len(items('zaun')) == 2 and len(items('gartentor')) == 1, json.dumps([Z1, T1]))
        # the gate pushed along its own fence, then pulled out of it: the fence closes behind it
        kamera()
        E("GG.waehle(null)")
        steps(3)
        T = items('gartentor')[0]
        zieh(px(T['x'], T['y'], 0.5), px(T['x'] - 1.6, T['y'] + 0.1, 0.5), 8)
        Z, T2 = items('zaun'), items('gartentor')
        k = kette(Z + T2, 0) if Z and T2 else (99, [0, 0], [0, 0])
        ck('the gate pushed 1,6 m along its fence: the fence closes where it stood and opens where it stands now – still fence, gate, fence from the old start to the old end',
           len(Z) == 2 and len(T2) == 1 and k[0] < 1.0 and dist(k[1], [CX - 3, CY - 2]) < 1e-3 and dist(k[2], [CX + 3, CY - 2]) < 1e-3 and abs(T2[0]['x'] - (T['x'] - 1.6)) < 0.45 and min(q['w'] for q in Z) >= 1.5,
           json.dumps([T, Z, T2, k]))
        kamera()
        E("GG.waehle(null)")
        steps(3)
        T2 = T2[0] if T2 else T
        zieh(px(T2['x'], T2['y'], 0.5), px(T2['x'] + 0.5, T2['y'] + 2.5, 0.5), 8)
        Z, T3 = items('zaun'), items('gartentor')
        ck('pulled out of the line onto the lawn: the fence is one piece of 6 m again, the gate stands free',
           len(Z) == 1 and abs(Z[0]['w'] - 6) < 1e-6 and abs(Z[0]['x'] - CX) < 1e-3 and len(T3) == 1 and abs(T3[0]['y'] - (CY + 0.5)) < 0.45, json.dumps([Z, T3]))
        pg.keyboard.press('Control+z')
        steps(3)
        ck('… one step of „Rückgängig“: the gate back in its line', len(items('zaun')) == 2 and abs(items('gartentor')[0]['y'] - (CY - 2)) < 1e-6, json.dumps(items()))
        # a gate that stands, dragged onto another fence
        E("TP.leer()")
        z2 = E(f"GBAU.add('lattenzaun', {CX + 3}, {CY}, {{ az: 0, o: {{ w: 5 }} }})")
        t2 = E(f"GBAU.add('gartentor', {CX - 3}, {CY + 1}, {{ az: 90 }})")
        E("GG.waehle(null)")
        steps(6)
        kamera()
        p0, p1 = px(CX - 3, CY + 1, 0.5), px(CX + 3.3, CY + 0.3, 0.5)
        mitte = zieh(p0, p1, 8, messen=lambda k: J(f"[TP.live({t2}), GGGEIST.S.mass]") if k == 8 else None)
        s = stand()
        Z, T = items('lattenzaun'), items('gartentor')
        k = kette(Z + T, 1) if Z and T else (99, [0, 0], [0, 0])
        ck('a gate dragged onto a fence: while it is held there it stands in the line (the label says so); let go, the fence is split round it',
           mitte[7] and abs(mitte[7][0][0] - (CX + 3)) < 1e-3 and 'reiht sich ein' in (mitte[7][1] or '') and len(Z) == 2 and len(T) == 1 and abs(T[0]['x'] - (CX + 3)) < 1e-6 and T[0]['az'] in (0, 180)
           and k[0] < 1.0 and dist(k[1], [CX + 3, CY - 2.5]) < 1e-3 and dist(k[2], [CX + 3, CY + 2.5]) < 1e-3, json.dumps([mitte[7], Z, T, k], ensure_ascii=False))
        pg.keyboard.press('Control+z')
        steps(3)
        Z1, T1 = items('lattenzaun'), items('gartentor')
        ck('the drag with the split is one step: one „Rückgängig“ puts the gate back and makes the fence whole', len(Z1) == 1 and Z1[0]['w'] == 5 and len(T1) == 1 and abs(T1[0]['x'] - (CX - 3)) < 1e-6 and T1[0]['az'] == 90, json.dumps([Z1, T1]))
        # the plan: a wide gate set onto a fence, a small gate dragged onto one
        E("TP.leer()")
        z3 = E(f"GBAU.add('zaun', {CX - 1}, {CY + 3}, {{ az: 90, o: {{ w: 8 }} }})")
        z4 = E(f"GBAU.add('jaegerzaun', {CX - 1}, {CY - 3}, {{ az: 90, o: {{ w: 6 }} }})")
        t4 = E(f"GBAU.add('gartentor', {CX + 4}, {CY}, {{ az: 0 }})")
        E("GG.waehle(null)")
        steps(4)
        ansicht('plan', CX, CY)
        arm('einfahrtstor')
        klick(CX, CY + 3.2, 0)
        s = stand()
        Z, T = items('zaun'), items('einfahrtstor')
        k = kette(Z + T, 0) if Z and T else (99, [0, 0], [0, 0])
        ck('the plan: a wide gate set onto a fence takes its place in the line too (3,3 m of the 8 m; both parts at least 1,5 m); it is chosen, nothing stays armed',
           len(Z) == 2 and len(T) == 1 and abs(T[0]['y'] - (CY + 3)) < 1e-6 and k[0] < 1.0 and dist(k[1], [CX - 5, CY + 3]) < 1e-3 and dist(k[2], [CX + 3, CY + 3]) < 1e-3 and min(q['w'] for q in Z) >= 1.5
           and s['arm'] is None and s['sel'] == {'art': 'bau', 'id': T[0]['id']}, json.dumps([Z, T, k, s['arm'], s['sel']]))
        # (the mode's own pile of „Rückgängig“ keeps at most 40 steps: it starts empty for this count)
        E("GBAU.ui.undo.length = 0")
        u0 = E("GBAU.ui.undo.length")
        p0, p1 = px(CX + 4, CY, 0), px(CX - 1.3, CY - 2.8, 0)
        zieh(p0, p1, 8)
        s = stand()
        Z, T = items('jaegerzaun'), [q for q in items('gartentor') if q['id'] == t4]
        k = kette(Z + T, 0) if Z and T else (99, [0, 0], [0, 0])
        ck('the plan: a gate dragged onto a fence stands in its line and the fence is split – one step of „Rückgängig“',
           len(Z) == 2 and len(T) == 1 and abs(T[0]['y'] - (CY - 3)) < 1e-6 and T[0]['az'] in (90, 270) and k[0] < 1.0 and dist(k[1], [CX - 4, CY - 3]) < 1e-3 and dist(k[2], [CX + 2, CY - 3]) < 1e-3
           and E("GBAU.ui.undo.length") == u0 + 1, json.dumps([Z, T, k, u0, E("GBAU.ui.undo.length")]))
        bild('e3_plan_tor')
        if T:
            zieh(px(T[0]['x'], T[0]['y'], 0), px(T[0]['x'] + 1.5, T[0]['y'] + 2.5, 0), 8)
        Z = items('jaegerzaun')
        ck('the plan: pulled out again, the fence closes behind the gate: one piece of 6 m', len(Z) == 1 and abs(Z[0]['w'] - 6) < 1e-6 and abs(Z[0]['x'] - (CX - 1)) < 1e-3, json.dumps(Z))
        pg.keyboard.press('Control+z')
        steps(3)
        pg.keyboard.press('Control+z')
        steps(3)
        Z1 = items('jaegerzaun')
        ck('… and back: the fence whole, the gate where it stood', len(Z1) == 1 and Z1[0]['w'] == 6 and J(f"TP.it({t4})")['x'] == CX + 4, json.dumps(Z1))
        E("TP.leer()")
        steps(3)

    # ------------------------------------------------------------------ the handles in the Vogelblick
    def griffe():
        E("TP.leer()")
        ansicht('vogel', CX, CY)
        ra = E(f"GBAU.add('rasen', {CX}, {CY}, {{ az: 90, o: {{ w: 4, d: 3 }} }})")
        steps(6)
        E(f"GG.waehle('bau', {ra})")
        steps(4)
        raf()
        kamera()
        # the handle in the middle of the east side (the lawn's own x axis runs east)
        h0 = px(CX + 2, CY, 0.06)
        pg.mouse.move(h0[0] - 30, h0[1] - 30)
        steps(2)
        pg.mouse.move(h0[0], h0[1])
        stand(0.12)
        c = J("[document.getElementById('stage').style.cursor, document.querySelector('#stage canvas').style.cursor, GGMASSE.amGriff, document.querySelectorAll('#ggmasse .gg-masse-g').length, document.querySelectorAll('#ggmasse .gg-masse-an').length]")
        ck('Vogelblick: the chosen lawn has its handles (they were the plan\'s alone); over one it lights up and the arrow shows the way it moves',
           c[0].endswith('-resize') and c[1] == '' and c[2] and c[3] >= 4 and c[4] == 1, json.dumps(c))
        bild('f1_griffe')
        g0, g1 = J(f"TP.boden({h0[0]}, {h0[1]}, 0)"), J(f"TP.boden({h0[0] + 70}, {h0[1] + 25}, 0)")
        E("GBAU.ui.undo.length = 0")
        cam0, u0 = kam(), E("GBAU.ui.undo.length")
        mitte = zieh(h0, [h0[0] + 70, h0[1] + 25], 8, messen=lambda k: J("[GGMASSE.zieht, !!document.querySelector('#ggmasse .gg-masse-n'), !!GGGRIFF.S.zug]") if k == 6 else None)
        r = J(f"TP.it({ra})")
        soll = 4 + (g1[0] - g0[0])
        ck('dragging it changes the width by what the pointer moved eastwards over the ground; the west side and the depth stay, the camera does not turn, the thing itself is not dragged; one step',
           abs(r['w'] - soll) < 0.16 and r['w'] > 5 and abs((r['x'] - r['w'] / 2) - (CX - 2)) < 1e-3 and r['d'] == 3 and r['y'] == CY and kam() == cam0 and mitte[5] == [True, True, False]
           and E("GBAU.ui.undo.length") == u0 + 1, json.dumps([r, soll, mitte[5], u0, E("GBAU.ui.undo.length")]))
        bild('f2_groesser')
        pg.keyboard.press('Control+z')
        steps(3)
        r2 = J(f"TP.it({ra})")
        ck('„Rückgängig“ brings the old size back', r2['w'] == 4 and r2['x'] == CX, json.dumps(r2))
        # the lawn itself is still dragged by a press inside it, away from the handles
        kamera()
        E(f"GG.waehle('bau', {ra})")
        steps(3)
        p0 = px(CX - 0.5, CY + 0.4, 0.06)
        zieh(p0, [p0[0] - 50, p0[1] + 20], 6)
        r3 = J(f"TP.it({ra})")
        ck('a press inside it, away from the handles, still moves the whole lawn (its size stays)', r3['w'] == 4 and r3['d'] == 3 and dist([r3['x'], r3['y']], [CX, CY]) > 0.5, json.dumps(r3))
        E("TP.leer()")
        steps(3)

    # ------------------------------------------------------------------ a staked line moved as a whole
    def linie():
        E("TP.leer()")
        ansicht('vogel', CX, CY)
        E("""window.TP.stecke = (typ, pts) => { const T = GBKAT.typ(typ), ids = []; let a = pts[0];
          for (let i = 1; i < pts.length; i++) { const st = GGGRIFFREIN.linie(a, pts[i], T.lim.w);
            for (const q of st) ids.push(GBAU.add(typ, q.x, q.y, { az: q.az, o: { w: q.w }, genau: true })); a = GGGRIFFREIN.linienEnde(a, st); }
          return ids; }; 0""")
        ids = J(f"TP.stecke('zaun', [[{CX - 4}, {CY - 3}], [{CX + 1}, {CY - 3}], [{CX + 1}, {CY + 1}], [{CX - 2}, {CY + 1}]])")
        einzeln = E(f"GBAU.add('zaun', {CX - 5}, {CY + 4}, {{ az: 90, o: {{ w: 3 }} }})")
        E("GG.waehle(null)")
        steps(6)
        kamera()
        vor = {i: J(f"TP.it({i})") for i in ids}
        m = vor[ids[1]]
        klick(m['x'], m['y'], 0.5)
        s = stand()
        sec = J("(() => { const e = document.querySelector('#ggeig section[data-teil=\"griff3-linie\"]'); return e ? e.textContent : null; })()")
        ck('a piece of a staked fence chosen: its properties offer „Ganze Linie“ with the line\'s pieces and length (the fence standing apart is not counted)',
           s['sel'] == {'art': 'bau', 'id': ids[1]} and sec and 'Ganze Linie' in sec and '3 Stücke' in sec and '12,0 m' in sec, json.dumps([s['sel'], sec], ensure_ascii=False))
        druck('#ggeig [data-griff3-linie]')
        s = stand()
        ck('„Ganze Linie“: the chip is on, all three pieces are outlined, the hint says that dragging moves all and Entf removes all',
           J("GGGRIFF.linieVon(%d).length" % ids[1]) == 3 and E("GGGRIFF.inLinie(%d) && GGGRIFF.inLinie(%d) && !GGGRIFF.inLinie(%d)" % (ids[0], ids[2], einzeln))
           and E("!!document.querySelector('#ggeig [data-griff3-linie][aria-pressed=\"true\"]')") and 'Ganze Linie' in s['hin'] and 'alle' in s['hin'] and s['marken']['umriss'] > 150,
           json.dumps([s['hin'], s['marken']], ensure_ascii=False))
        bild('g1_ganze_linie')
        # drag the middle piece: all three go along, by the same way, in steps of 10 cm
        kamera()
        p0 = px(m['x'], m['y'], 0.5)
        zieh(p0, [p0[0] + 90, p0[1] + 40], 8)
        nach = {i: J(f"TP.it({i})") for i in ids}
        d = [[round(nach[i]['x'] - vor[i]['x'], 4), round(nach[i]['y'] - vor[i]['y'], 4)] for i in ids]
        L = [nach[i] for i in ids]
        ck('dragging one piece moves the whole line: every piece by the same way (steps of 10 cm, more than a metre), the corners still meet, the fence standing apart stays',
           all(q == d[0] for q in d) and math.hypot(*d[0]) > 1 and all(abs(v * 10 - round(v * 10)) < 1e-6 for v in d[0]) and max(luecken(L)) < 1.0
           and J(f"TP.it({einzeln})")['x'] == CX - 5, json.dumps([d, luecken(L)]))
        bild('g2_linie_gezogen')
        pg.keyboard.press('Control+z')
        steps(3)
        zur = {i: J(f"TP.it({i})") for i in ids}
        ck('one „Rückgängig“ puts the whole line back (the move was one step)', all(zur[i]['x'] == vor[i]['x'] and zur[i]['y'] == vor[i]['y'] for i in ids), json.dumps(zur))
        # Entf removes the whole line in one step
        E(f"GG.waehle('bau', {ids[1]})")
        steps(3)
        raf()
        if not E("GGGRIFF.inLinie(%d)" % ids[0]):
            druck('#ggeig [data-griff3-linie]')
        pg.keyboard.press('Delete')
        steps(3)
        n1 = len(items('zaun'))
        pg.keyboard.press('Control+z')
        steps(3)
        ck('Entf with the whole line taken removes all its pieces (the fence apart stays); one „Rückgängig“ brings them back', n1 == 1 and len(items('zaun')) == 4, json.dumps([n1, len(items('zaun'))]))
        # the plan: the same
        ansicht('plan', CX, CY)
        klick(m['x'], m['y'], 0)
        steps(2)
        raf()
        if not E("GGGRIFF.inLinie(%d)" % ids[0]):
            druck('#ggeig [data-griff3-linie]')
        E("GBAU.ui.undo.length = 0")
        u0 = E("GBAU.ui.undo.length")
        p0 = px(m['x'], m['y'], 0)
        zieh(p0, [p0[0] + 60, p0[1] - 30], 8)
        nach = {i: J(f"TP.it({i})") for i in ids}
        d = [[round(nach[i]['x'] - vor[i]['x'], 4), round(nach[i]['y'] - vor[i]['y'], 4)] for i in ids]
        ck('the plan: with „Ganze Linie“ dragging one piece moves all by the same way; the corners still meet; one step',
           E("GGGRIFF.inLinie(%d)" % ids[2]) and all(q == d[0] for q in d) and math.hypot(*d[0]) > 1 and max(luecken([nach[i] for i in ids])) < 1.0 and E("GBAU.ui.undo.length") == u0 + 1,
           json.dumps([d, u0, E("GBAU.ui.undo.length")]))
        bild('g3_plan_linie')
        pg.keyboard.press('Control+z')
        steps(3)
        E("TP.leer()")
        steps(3)

    # ------------------------------------------------------------------ the plan
    def plan():
        E("TP.leer()")
        bnk = E(f"GBAU.add('gartenbank', {CX + 3}, {CY + 3}, {{}})")
        E("GG.waehle(null)")
        steps(4)
        ansicht('plan', CX, CY)
        zeig(CX + 3, CY + 3, 0)
        s = stand()
        p0 = px(CX + 3, CY + 3, 0)
        spur = zieh(p0, [p0[0] + 50, p0[1] + 20], 5, messen=lambda k: E("document.getElementById('stage').style.cursor"))
        ck('the plan: the arrow is a hand over a planned thing and a closed hand while it is dragged', s['curS'] == 'grab' and spur[-1] == 'grabbing', json.dumps([s['curS'], spur]))
        E("GG.waehle(null)")
        steps(2)
        arm('zaun')
        A, B, C = (CX - 4, CY - 3), (CX + 0.4, CY - 3.1), (CX + 0.5, CY + 1.6)
        zeig(A[0], A[1], 0)
        s = stand()
        ck('a fence armed in the plan: the hint says that a click sets the start (the fence was set as one piece of 6 m at once before)', 'Anfang' in s['hin'] and s['curC'] == 'crosshair', json.dumps([s['hin'], s['curC']], ensure_ascii=False))
        klick(A[0], A[1], 0)
        zeig(B[0], B[1], 0)
        s = stand()
        ck('the first click marks the start and sets nothing; the rubber band follows the pointer with its length',
           s['n'] == 1 and s['pflock'] and s['arm'] == {'art': 'bau', 'id': 'zaun'} and s['geist'] and '4,4 m lang' in s['geist']['mass'], json.dumps([s['n'], s['pflock'], s['geist']], ensure_ascii=False))
        bild('c1_plan_band')
        klick(B[0], B[1], 0)
        klick(C[0], C[1], 0)
        s = stand()
        L = items('zaun')
        ck('two more clicks: two pieces as long as staked, exactly east and exactly north, meeting exactly; the fence stays armed',
           len(L) == 2 and abs(L[0]['w'] - 4.4) < 0.051 and abs(L[1]['w'] - 4.6) < 0.051 and L[0]['az'] == 90 and L[1]['az'] == 0 and max(luecken(L)) < 1.0 and s['arm'] == {'art': 'bau', 'id': 'zaun'},
           json.dumps([L, luecken(L), s['arm']]))
        pg.keyboard.press('Backspace')
        s1 = stand()
        klick(C[0], C[1], 0)
        pg.keyboard.press('Enter')
        s2 = stand()
        ck('Rücktaste and Eingabe work in the plan as in the other views', s1['n'] == 2 and s2['n'] == 3 and s2['pflock'] is None and s2['arm'] == {'art': 'bau', 'id': 'zaun'}, json.dumps([s1['n'], s2['n'], s2['pflock']]))
        bild('c2_plan_zaun')
        pg.keyboard.press('Escape')
        steps(2)
        # an area between two corners
        arm('rasen')
        klick(CX - 5, CY + 2, 0)
        klick(CX - 2, CY + 4.5, 0)
        s = stand()
        R = items('rasen')
        ck('a lawn is staked in the plan between two corners (3 × 2,5 m – it was set 6 × 4 m at once)', len(R) == 1 and abs(R[0]['w'] - 3) < 0.11 and abs(R[0]['d'] - 2.5) < 0.11 and abs(R[0]['x'] - (CX - 3.5)) < 0.11, json.dumps(R))
        pg.keyboard.press('Escape')
        steps(2)
        # a single thing: as ever – a click sets it, it is chosen, nothing armed
        arm('hochbeet')
        klick(CX + 4, CY - 4, 0)
        s = stand()
        hb = items('hochbeet')
        ck('a single thing in the plan as ever: a click sets it, it is chosen and can be dragged, nothing stays armed',
           len(hb) == 1 and s['arm'] is None and s['sel'] == {'art': 'bau', 'id': hb[0]['id']}, json.dumps([hb, s['arm'], s['sel']]))
        E("TP.leer()")
        steps(3)

    # ------------------------------------------------------------------ on foot
    def fuss():
        E("TP.leer()")
        E("GG.ansicht('fuss')")
        steps(4)
        landen()
        E(f"(() => {{ const P = GAME.P; P.x = {CX}; P.y = {CY - 9}; P.feet = KERN.ground(P.x, P.y) || 0; P.yaw = 0; P.body = 0; P.pitch = -16; P.vz = 0; GAME.setView3(false); }})()")
        steps(4)
        arm('hecke')
        m = E("TP.mitte()")
        pg.mouse.move(m[0] - 140, m[1] + 70)
        steps(3)
        pg.mouse.click(m[0] - 140, m[1] + 70)
        steps(2)
        pg.mouse.move(m[0] + 140, m[1] + 74)
        s = stand()
        a0 = (s['pflock'] or {}).get('a')
        ck('on foot: a hedge\'s start set; the hint names Rücktaste and Q (Esc belongs to the mouse there)', s['pflock'] and 'Rücktaste' in s['hin'] and 'Q' in s['hin'] and 'm lang' in (s['geist'] or {}).get('mass', ''),
           json.dumps([s['pflock'], s['hin'], s['geist']], ensure_ascii=False))
        bild('d1_fuss_hecke')
        pg.mouse.click(m[0] + 140, m[1] + 74)
        s1 = stand()
        h = items('hecke')
        pg.keyboard.press('Backspace')
        s2 = stand()
        ck('the hedge is set where it was staked (its start exactly at the first click); Rücktaste takes it back and the line starts again at its start',
           len(h) == 1 and a0 and dist(enden(h[0])[0], a0) < 1e-3 and s2['n'] == 0 and s2['pflock'] and dist(s2['pflock']['a'], a0) < 1e-6, json.dumps([h, a0, s2['n'], s2['pflock']]))
        pg.keyboard.press('q')
        pg.keyboard.press('q')
        steps(2)
        ck('Q ends the line, a second Q lets go', stand()['arm'] is None, '')

    teil('zaun', zaun)
    teil('neu', neu)
    teil('tor', tor)
    teil('griffe', griffe)
    teil('linie', linie)
    teil('plan', plan)
    teil('fuss', fuss)
    f = J("[GGGRIFF.S.fehler, GGGEIST.S.fehler]")
    ck('no error was caught in the handle or the preview', f == ['', ''], json.dumps(f))
    E("GBAU.exit()")
    steps(4)
    st = J("({ layer: !!document.getElementById('gggriff'), an: GGGRIFF.an, cur: document.querySelector('#stage canvas').style.cursor, pflock: GGGRIFF.S.pflock, neu: GGGRIFF.S.neu })")
    ck('after „Beenden“ nothing of it is left: no layer, no arrow, no line in hand', not st['layer'] and not st['an'] and st['cur'] == '' and st['pflock'] is None and st['neu'] is None, json.dumps(st))
    ck.errors(errs)
    ck.done()

# feat/garten-masse: measures in the garden mode (gbau/gb_masse.js, gg/gg_masse.js) – with the real mouse, through the mode as it is
# (?szenario=gartenbau). Sections:
#   masse   nothing before the mode; the chosen thing's labels in the plan equal GBREGELN.polyDist, are seen, follow a drag; their colour
#           is the adviser's
#   griffe  eight handles; a side dragged 1 m makes the thing 1 m wider and leaves the other side; a corner; the type's limits; a thing
#           turned; one step of „Rückgängig“ per drag; Esc gives up; small on the screen: no handles, the thing is still taken whole
#   rasten  the 3-m line while dragging in the plan (with the lead's hook in gb_modus.js – stood in for here until it is merged),
#           guide lines, the angle
#   messen  plan: point after point, legs, the sum, corners and the foot of the perpendicular catch; bird's view; on foot the tape (E)
#   gg      with the real frame (gg/gg_rahmen.js, page loaded with ?modus=garten&gg=1 – runs alone): the tool „Messen“, the keys handed
#           over, the hint line, the frame's selection, a plant, a building of today, the pavilion as pseudo things (the same distances, no
#           handles), a handle drag as one step of its history, no label under a panel; bird's view, on foot
#   kosten  what the per-frame callback costs in the three views
#   ende    after „Beenden“ nothing is left
# Pictures in out/garten_masse/ (page pictures *.png).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9073 --serve garten_masse          (some: garten_masse:masse+griffe;
#   the frame: garten_masse:gg)
import sys, os, time, json, math, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('garten_masse')
ck = lib.Checks('garten_masse')
de = lambda v, n=1: f'{v:.{n}f}'.replace('.', ',')


def meter(d):
    # as GBMASSE.meter: two decimals where one would round up to a whole or half metre
    r = round(d * 10) / 10
    return de(math.floor(d * 100 + 1e-7) / 100, 2) if r > d + 1e-6 and abs(r * 2 - round(r * 2)) < 1e-9 else de(d)

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    # the section gg needs the page with the frame (?gg; under a test it is off without it) – it runs alone
    GGM = 'gg' in only
    lib.garten(pg, port, '?modus=garten&gg=1' if GGM else '')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def landen(n=100):
        # the camera flight between the views (gg/gg_ansicht.js, about 0.7 s, driven by GAME.step under a test) must end before a
        # point is projected or clicked: a click in the flight ends it and acts on the camera it was flying to – at another pixel
        k = 0
        while k < n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1
        if k >= n:
            print('note the camera flight did not end', flush=True)
        return k

    MISS = [0]

    def bild(name):
        # a picture for the eye, never a check: the canvas with the overlay drawn onto it (made on the page – this always works), and
        # the page with its panels where the machine manages a screenshot (a runner without a graphics card often does not: after two
        # misses no more are tried)
        try:
            data = E("TM.bild()")
            open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(data.split(',')[1]))
            print('shot', name, flush=True)
        except Exception as ex:
            print('note no picture', name, repr(ex)[:160], flush=True)
        if hasattr(lib, 'page_shot'):
            lib.page_shot(pg, OUT, name)
        elif MISS[0] < 2:
            try:
                pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=40000)
            except Exception as ex:
                MISS[0] += 1
                print('note no page picture', name, repr(ex)[:100], flush=True)

    def page_shot(name, render=True):
        steps(2)
        bild(name)

    def run(name, fn):
        if only and name not in only:
            return
        try:
            fn()
        except Exception as ex:
            ck('section ran: ' + name, False, repr(ex)[:600])

    def drag(p0, p1, n=8, wait=0.05, hold=None):
        """the real mouse from p0 to p1 in n steps; hold(): called before the button is let go"""
        pg.mouse.move(p0[0], p0[1])
        time.sleep(0.05)
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n)
            time.sleep(wait)
        r = hold() if hold else None
        pg.mouse.up()
        time.sleep(0.2)
        return r

    # helpers on the page: a site point on the screen, the labels, the numbers the adviser's geometry gives, a free place in the garden
    E("""window.TM = {
      it: id => GBAU.state.items.find(i => i.id === id),
      // the camera as the view asks for it (the frame loop stands still under a test), then the overlay
      neu() { if (GAME.P.mode === 'top') { SITEPLAN.ground({ clientX: 0, clientY: 0 }); GAME.cam.updateMatrixWorld(); SITEPLAN.drawOverlay(); } },
      box: () => document.querySelector('#stage canvas').getBoundingClientRect(),
      px(x, y, z) { TM.neu(); const v = new THREE.Vector3(x, z == null ? 0.06 : z, -y).project(GAME.cam), r = TM.box();
        return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; },
      // outside the plan: on the ground, with the camera of the last picture
      px3(x, y) { const v = new THREE.Vector3(x, (KERN.ground(x, y) || 0) + 0.04, -y).project(GAME.cam), r = TM.box();
        return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height, v.z]; },
      foot: it => GBREGELN.corners(it, GBREGELN.wallRect(GBAU.built(it))),
      pills: root => [...document.querySelectorAll((root || '#topsvg') + ' .gg-masse-p')].map(g => { const r = g.getBoundingClientRect(), s = TM.box(); return {
        t: g.querySelector('text').textContent, cls: g.getAttribute('class').replace('gg-masse-p', '').trim(), fill: getComputedStyle(g.querySelector('rect')).fill,
        ink: getComputedStyle(g.querySelector('text')).fill, font: getComputedStyle(g.querySelector('text')).fontSize,
        seen: r.width > 20 && r.height > 10 && r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1,
        r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] }; }),
      n: (sel, root) => document.querySelectorAll((root || '#topsvg') + ' ' + sel).length,
      soll(id) { const it = TM.it(id), F = TM.foot(it), s = GPLAN.site(); let bau = null;
        for (const b of s.buildings) { const d = GBREGELN.overlap(F, b.foot) ? 0 : GBREGELN.polyDist(F, b.foot); if (!bau || d < bau.d) bau = { d, name: b.name, g: b.g }; }
        let teil = null;
        for (const o of GBAU.state.items) { if (o === it || GBAU.built(o).facts.flaeche) continue; const d = GBREGELN.polyDist(F, TM.foot(o)); if (!teil || d < teil.d) teil = { d, name: GBAU.built(o).facts.name }; }
        return { grenze: GBREGELN.polyDist(F, s.boundary), bau, teil, x: it.x, y: it.y }; },
      // a free place for a thing of this type: inside, `frei` metres from the boundary, the nearest building of today lo … hi metres away,
      // no trunk in it, nothing planned within 6 m
      ort(typ, az, frei, lo, hi) { const s = GPLAN.site(), xs = s.boundary.map(p => p[0]), ys = s.boundary.map(p => p[1]), items = GBAU.state.items.map(i => ({ id: i.id, typ: i.typ, x: i.x, y: i.y, az: i.az, o: i.o }));
        for (const baum of [4.5, 3, 0])
          for (let y = Math.ceil(Math.min(...ys)) + 2; y < Math.max(...ys) - 2; y += 1)
            for (let x = Math.ceil(Math.min(...xs)) + 2; x < Math.max(...xs) - 2; x += 1) {
              const it = { typ, x, y, az, o: {} }, A = GBMASSE.abstaende(it, items, s), F = GBMASSE.ecken(it);
              if (!A.grenze || A.grenze.aussen || A.grenze.d < frei || !A.bau || A.bau.ueber || A.bau.d < lo || A.bau.d > hi) continue;
              if (A.teil && A.teil.d < 6) continue;
              if (s.trees.some(t => Math.hypot(t[0] - x, t[1] - y) < baum) || F.some(p => s.brook(p[0], p[1]) < 6)) continue;
              return [x, y];
            }
        return null; },
      // the middle of the longest side of the boundary, its direction and the normal that looks into the garden
      seite() { const g = GPLAN.site().boundary; let best = null; for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (!best || L > best.L) best = { L, p, q }; } const m = [(best.p[0] + best.q[0]) / 2, (best.p[1] + best.q[1]) / 2], t = [(best.q[0] - best.p[0]) / best.L, (best.q[1] - best.p[1]) / best.L];
        let n = [-t[1], t[0]]; if (!GBREGELN.inP([m[0] + n[0] * 2.4, m[1] + n[1] * 2.4], g)) n = [t[1], -t[0]];
        return { m, t, n, az: ((Math.atan2(t[0], t[1]) * 180) / Math.PI + 360) % 360 }; },
      griff(id, sx, sy) { const it = TM.it(id), h = GBMASSE.griffe(it, GBKAT.typ(it.typ).lim, GBAU.built(it)).find(q => q.g[0] === sx && q.g[1] === sy); return h ? h.p : null; },
      zeig(x, y, th) { GAME.P.th = th; GAME.P.tx = x; GAME.P.ty = y; TM.neu(); },
      // one frame, then the canvas with the SVG overlays (the plan's, ours outside the plan) drawn onto it: their elements with the
      // styles the page gives them (an SVG drawn as a picture knows no style sheet; its type is the machine's, not the page's)
      async bild() { GAME.shot(); const cv = document.querySelector('#stage canvas'), W = cv.clientWidth, H = cv.clientHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d'); g.drawImage(cv, 0, 0, W, H);
        const PR = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'stroke-opacity', 'opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'paint-order', 'display', 'visibility'];
        for (const id of ['topsvg', 'ggmasse']) { const svg = document.getElementById(id); if (!svg || !svg.childNodes.length || getComputedStyle(svg).display === 'none') continue;
          const k = svg.cloneNode(true), A = svg.querySelectorAll('*'), B = k.querySelectorAll('*');
          A.forEach((el, i) => { const cs = getComputedStyle(el); B[i].setAttribute('style', PR.map(q => q + ':' + cs.getPropertyValue(q)).join(';')); });
          k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', W); k.setAttribute('height', H); k.setAttribute('viewBox', '0 0 ' + W + ' ' + H); k.removeAttribute('hidden'); k.removeAttribute('id');
          const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k)); await img.decode(); g.drawImage(img, 0, 0, W, H); }
        return c.toDataURL('image/jpeg', 0.9); },
      leer() { GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); },
      // the labels that lie under a panel of the workplace (or of the old windows)
      unter(root) { const R = [...document.querySelectorAll('#ggtop,#ggbib,#ggeig,#ggwerk,#gghin,#gghebel,#ggpop,#gbau,#gbbar,#gplan')].filter(e => !e.hidden && getComputedStyle(e).display !== 'none')
          .map(e => e.getBoundingClientRect()).filter(r => r.width > 4 && r.height > 4);
        return TM.pills(root).filter(p => R.some(r => p.r[0] < r.right - 1 && p.r[2] > r.left + 1 && p.r[1] < r.bottom - 1 && p.r[3] > r.top + 1)).map(p => p.t); },
    }""")

    def modus():
        if not E("GBAU.on"):
            E("KERN.scenario('gartenbau').run()")
            steps(10)
            time.sleep(1.0)
            steps(4)
            pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=60000)
        # every section begins clean: nothing measured, nothing chosen, nothing planned, the plan
        E("GGMASSE.messen(false); GGMASSE.raste(null); TM.leer(); GBAU.select(0); GBAU.setKat('bauten'); if (GAME.P.mode !== 'top') GBAU.view('plan')")
        steps(4)
        landen()

    def masse():
        st = J("({ on: GGMASSE.on, svg: document.querySelectorAll('.gg-masse').length, lage: !!document.getElementById('ggmasse'), gb: GBAU.on, tick: KERN.ticks().includes('gg/gg_masse') })")
        ck('nothing before the mode: no labels, no overlay, no per-frame callback, GGMASSE off',
           not st['on'] and st['svg'] == 0 and not st['lage'] and not st['gb'] and not st['tick'], json.dumps(st))
        modus()
        # an arbour with a veranda at a free place: well inside the boundary, a building of today a few metres away
        o = J("TM.ort('laube-veranda', 180, 4.5, 2, 6)")
        a = E(f"GBAU.add('laube-veranda', {o[0]}, {o[1]}, {{ az: 180 }})")
        E(f"TM.zeig({o[0]} + 3, {o[1]} + 1, 40)")
        steps(6)
        time.sleep(0.4)
        E("GBAU.recheck(); TM.neu()")
        L = J("TM.pills()")
        S = J(f"TM.soll({a})")
        want = [meter(S['grenze']) + ' m zur Grenze', meter(S['bau']['d']) + ' m ' + ('zur ' if S['bau']['g'] == 'f' else 'zum ') + S['bau']['name']]
        ck('the chosen thing\'s labels in the plan: to the boundary and to the nearest building of today, the numbers of GBREGELN.polyDist',
           [l['t'] for l in L] == want and S['grenze'] >= 4.5 and 2 <= S['bau']['d'] <= 6, json.dumps([L, S], ensure_ascii=False)[:900])
        ck('the label to the boundary is green (3 m and more), the other white; small mono type; both are seen and do not cover each other',
           len(L) == 2 and L[0]['cls'] == 'gg-masse-ok' and L[0]['fill'] == 'rgb(47, 122, 69)' and L[0]['ink'] == 'rgb(255, 255, 255)' and L[1]['cls'] == ''
           and L[1]['fill'] == 'rgb(255, 255, 255)' and L[1]['font'] == '11px' and all(l['seen'] for l in L)
           and (L[0]['r'][2] <= L[1]['r'][0] or L[1]['r'][2] <= L[0]['r'][0] or L[0]['r'][3] <= L[1]['r'][1] or L[1]['r'][3] <= L[0]['r'][1]), json.dumps(L, ensure_ascii=False))
        A = J(f"(() => {{ const A = GGMASSE.abstaende(TM.it({a})); return {{ text: A.text, stufe: A.stufe, d: A.grenze.d, n: Math.hypot(A.grenze.a[0] - A.grenze.b[0], A.grenze.a[1] - A.grenze.b[1]) }}; }})()")
        ck('GGMASSE.abstaende(item): the same numbers, both end points, one line of text for the properties',
           A['text'] == ' · '.join(want) and A['stufe'] == 'ok' and abs(A['d'] - S['grenze']) < 1e-9 and abs(A['n'] - A['d']) < 1e-4, json.dumps(A, ensure_ascii=False))
        page_shot('a_masse_plan')
        # dragged with the real mouse: the labels follow before the button is let go
        p0 = J(f"TM.px(TM.it({a}).x, TM.it({a}).y)")
        p1 = J(f"TM.px(TM.it({a}).x - 1.0, TM.it({a}).y - 0.6)")

        def held():
            r = {'L': J("TM.pills()"), 'S': J(f"TM.soll({a})"), 'drag': E("!!GBAU.ui.drag")}
            bild('b_masse_ziehen')
            return r
        # (Alt: nothing snaps – the place is the pointer's, with or without the mode's snapping hook)
        pg.keyboard.down('Alt')
        h = drag(p0, p1, 6, 0.05, held)
        pg.keyboard.up('Alt')
        steps(4)
        ck('while it is dragged the labels follow: the numbers of the place it is at',
           h['drag'] and abs(h['S']['x'] - S['x'] + 1.0) < 0.11 and abs(h['S']['y'] - S['y'] + 0.6) < 0.11 and len(h['L']) >= 2 and h['L'][0]['t'] == meter(h['S']['grenze']) + ' m zur Grenze'
           and h['L'][1]['t'].startswith(meter(h['S']['bau']['d']) + ' m ') and h['L'][0]['t'] != L[0]['t'], json.dumps(h, ensure_ascii=False)[:600])
        # the adviser's colours: a sauna 1 m from the boundary is not allowed there (red), a tool shed is (amber); a short line's label
        # stands beyond its end, seen (the page hides its own class „hint“ in the plan – ours are prefixed)
        ids = J("""(() => { const s = TM.seite(); return [GBAU.add('sauna', s.m[0] + s.n[0] * 2.1 - s.t[0] * 4, s.m[1] + s.n[1] * 2.1 - s.t[1] * 4, { az: s.az }),
          GBAU.add('schuppen', s.m[0] + s.n[0] * 1.75 + s.t[0] * 4, s.m[1] + s.n[1] * 1.75 + s.t[1] * 4, { az: s.az })]; })()""")
        steps(4)
        time.sleep(0.4)
        E("GBAU.recheck()")
        res = []
        for i in ids:
            E(f"GBAU.select({i}); TM.zeig(TM.it({i}).x - 3, TM.it({i}).y, 30)")
            steps(3)
            E("TM.neu()")
            res.append({'L': J("TM.pills()")[:1], 'S': J(f"TM.soll({i})")['grenze'], 'W': J(f"GBAU.warnings.filter(w => w.id === {i} && /^grenze/.test(w.k)).map(w => [w.k, w.lvl])")})
            page_shot('c_masse_grenze_' + ('sauna' if i == ids[0] else 'schuppen'))
        sa, sc = res
        ck('a sauna 1 m from the boundary: the label is red as the adviser warns; a tool shed there: amber, a hint – both seen',
           sa['L'][0]['cls'] == 'gg-masse-warn' and sa['L'][0]['fill'] == 'rgb(179, 38, 30)' and sa['W'] == [['grenze-3m', 'warn']] and sa['L'][0]['t'] == meter(sa['S']) + ' m zur Grenze'
           and sc['L'][0]['cls'] == 'gg-masse-hint' and sc['L'][0]['fill'] == 'rgb(244, 227, 200)' and sc['W'] == [['grenze-ok', 'hint']] and 0.5 < sa['S'] < 2 and 0.5 < sc['S'] < 2
           and sa['L'][0]['seen'] and sc['L'][0]['seen'], json.dumps(res, ensure_ascii=False)[:900])
        E("GBAU.select(0)")
        steps(2)
        ck('nothing chosen: no labels', E("TM.n('.gg-masse-p') + TM.n('.gg-masse-g')") == 0, '')
        E("TM.leer()")

    def griffe():
        modus()
        o = J("TM.ort('laube', 90, 6, 3, 12)")
        a = E(f"GBAU.add('laube', {o[0]}, {o[1]}, {{ az: 90 }})")
        E(f"TM.zeig({o[0]} + 3, {o[1]}, 30)")
        steps(4)
        E("TM.neu()")
        st = J(f"({{ n: TM.n('.gg-masse-g'), w: GBAU.built(TM.it({a})).o.w, d: GBAU.built(TM.it({a})).o.d, undo: GBAU.ui.undo.length, builds: GB3D.S.builds, F: TM.foot(TM.it({a})) }})")
        # over a handle: it lights up, the pointer shows the way
        hp = J(f"TM.griff({a}, 1, 0)")
        p0 = J(f"TM.px({hp[0]}, {hp[1]})")
        pg.mouse.move(p0[0] - 30, p0[1] - 40)
        pg.mouse.move(p0[0], p0[1])
        time.sleep(0.1)
        hov = J("({ cur: document.getElementById('stage').style.cursor, an: TM.n('.gg-masse-g.gg-masse-an') })")
        ck('eight handles on the chosen thing; over one it lights up and the pointer shows the way it moves',
           st['n'] == 8 and hov == {'cur': 'ew-resize', 'an': 1}, json.dumps([st['n'], hov]))
        page_shot('d_griffe')
        # the right side dragged 1 m outwards (east): 1 m wider, the left side stays; the new outline at once, built anew only now and then
        p1 = J(f"TM.px({hp[0]} + 1.0, {hp[1]})")
        E("window.TMG = 0; window.TMS = 0; KERN.on('gbau:geaendert', () => window.TMG++); KERN.on('gbau:schritt', () => window.TMS++); 0")

        def held():
            r = J(f"({{ neu: TM.n('.gg-masse-n'), pills: TM.pills().map(p => p.t), zieht: GGMASSE.zieht, builds: GB3D.S.builds, w: GBAU.built(TM.it({a})).o.w, hx: GB3D.info({a}).foot.hx, ev: window.TMG, undo: GBAU.ui.undo.length }})")
            bild('e_griffe_ziehen')
            return r
        h = drag(p0, p1, 10, 0.04, held)
        steps(3)
        s2 = J(f"({{ w: GBAU.built(TM.it({a})).o.w, d: GBAU.built(TM.it({a})).o.d, undo: GBAU.ui.undo.length, builds: GB3D.S.builds, F: TM.foot(TM.it({a})), hx: GB3D.info({a}).foot.hx, zieht: GGMASSE.zieht, sel: GBAU.ui.sel }})")
        dist = lambda p, q: math.hypot(p[0] - q[0], p[1] - q[1])
        ck('a side handle dragged 1 m: the thing is 1 m wider (also in 3D), its depth as it was, the other side where it was',
           abs(s2['w'] - st['w'] - 1.0) < 1e-9 and s2['d'] == st['d'] and abs(s2['hx'] - s2['w'] / 2) < 1e-9 and dist(s2['F'][0], st['F'][0]) < 0.002 and dist(s2['F'][3], st['F'][3]) < 0.002
           and abs(dist(s2['F'][1], st['F'][1]) - 1.0) < 0.002 and s2['sel'] == a and not s2['zieht'], json.dumps([st, s2])[:700])
        ev = J("[window.TMG, window.TMS]")
        ck('while dragging: the new outline and its size at once, the thing in the 3D garden follows (built anew at most every 120 ms), nothing recorded yet; at the end one change and one step of „Rückgängig“ for the whole drag',
           h['neu'] == 1 and h['zieht'] and any(t.startswith(de(st['w'] + 1.0) + ' × ' + de(st['d']) + ' m') for t in h['pills']) and h['hx'] > st['w'] / 2 + 0.2 and h['ev'] == 0 and h['undo'] == st['undo']
           and 1 <= s2['builds'] - st['builds'] <= 7 and s2['undo'] == st['undo'] + 1 and ev[0] == 1 and ev[1] <= 1, json.dumps([h, st['builds'], s2['builds'], st['undo'], s2['undo'], ev], ensure_ascii=False))
        E("GBAU.undo()")
        steps(3)
        s3 = J(f"({{ w: GBAU.built(TM.it({a})).o.w, x: TM.it({a}).x, y: TM.it({a}).y, undo: GBAU.ui.undo.length }})")
        ck('„Rückgängig“ once: the size and the place of before', s3 == {'w': st['w'], 'x': o[0], 'y': o[1], 'undo': st['undo']}, json.dumps(s3))
        # a corner (front right) 0.7 m east, 0.5 m north: both sizes, the corner opposite stays
        E(f"GBAU.select({a}); TM.neu()")
        hp = J(f"TM.griff({a}, 1, 1)")
        drag(J(f"TM.px({hp[0]}, {hp[1]})"), J(f"TM.px({hp[0]} + 0.7, {hp[1]} + 0.5)"), 8, 0.04)
        steps(3)
        s4 = J(f"({{ w: GBAU.built(TM.it({a})).o.w, d: GBAU.built(TM.it({a})).o.d, F: TM.foot(TM.it({a})), x: TM.it({a}).x }})")
        ck('a corner handle changes both sizes, the corner opposite stays',
           abs(s4['w'] - st['w'] - 0.7) < 1e-9 and abs(s4['d'] - st['d'] - 0.5) < 1e-9 and dist(s4['F'][0], st['F'][0]) < 0.002, json.dumps(s4))
        # far beyond the type's limit: it stops there and says so; Esc gives the drag up
        lim = J(f"GBKAT.typ('laube').lim")
        hp = J(f"TM.griff({a}, 1, 0)")
        u0 = E("GBAU.ui.undo.length")

        def held2():
            r = J("TM.pills().map(p => [p.t, p.cls])")
            pg.keyboard.press('Escape')
            time.sleep(0.2)
            return r
        h2 = drag(J(f"TM.px({hp[0]}, {hp[1]})"), J(f"TM.px({hp[0]} + 6, {hp[1]})"), 8, 0.05, held2)
        steps(3)
        s5 = J(f"({{ w: GBAU.built(TM.it({a})).o.w, hx: GB3D.info({a}).foot.hx, x: TM.it({a}).x, undo: GBAU.ui.undo.length, zieht: GGMASSE.zieht, o: TM.it({a}).o }})")
        ck('at the type\'s limit the handle stops and says so; Esc gives the drag up – size and place of before (also in 3D), nothing recorded',
           any(t[0] == de(lim['w'][1]) + ' × ' + de(s4['d']) + ' m · größer geht nicht' and t[1] == 'gg-masse-hint' for t in h2) and abs(s5['w'] - s4['w']) < 1e-9
           and abs(s5['hx'] - s4['w'] / 2) < 1e-9 and abs(s5['x'] - s4['x']) < 1e-9 and s5['undo'] == u0 and not s5['zieht'], json.dumps([h2, s5, s4['w']], ensure_ascii=False))
        # a thing turned by 30°: the back side 0.6 m out – deeper, the front stays
        E(f"GBAU.remove({a})")
        b2 = E(f"GBAU.add('laube', {o[0]}, {o[1]}, {{ az: 30 }})")
        steps(3)
        E("TM.neu()")
        f0 = J(f"({{ d: GBAU.built(TM.it({b2})).o.d, F: TM.foot(TM.it({b2})) }})")
        hp = J(f"TM.griff({b2}, 0, -1)")
        v = [-math.cos(math.radians(30)), math.sin(math.radians(30))]
        drag(J(f"TM.px({hp[0]}, {hp[1]})"), J(f"TM.px({hp[0] - v[0] * 0.6}, {hp[1] - v[1] * 0.6})"), 8, 0.04)
        steps(3)
        f1 = J(f"({{ d: GBAU.built(TM.it({b2})).o.d, F: TM.foot(TM.it({b2})), x: TM.it({b2}).x }})")
        ck('a thing turned by 30°: the back side dragged 0.6 m out makes it 0.6 m deeper, the front stays',
           abs(f1['d'] - f0['d'] - 0.6) < 1e-9 and dist(f1['F'][2], f0['F'][2]) < 0.002 and dist(f1['F'][3], f0['F'][3]) < 0.002 and abs(dist(f1['F'][0], f0['F'][0]) - 0.6) < 0.002, json.dumps([f0, f1])[:500])
        page_shot('f_griffe_gedreht')
        # a fence has two handles (its depth is fixed); far out nothing has handles – and a thing is still taken whole
        z = E(f"GBAU.add('zaun', {o[0]}, {o[1]} - 5, {{ az: 90 }})")
        steps(2)
        E("TM.neu()")
        nz = E("TM.n('.gg-masse-g')")
        E(f"GBAU.select({b2}); TM.zeig({o[0]}, {o[1]}, 160)")
        steps(2)
        E("TM.neu()")
        nf = E("TM.n('.gg-masse-g')")
        c = J(f"TM.px(TM.it({b2}).x, TM.it({b2}).y)")
        x0 = E(f"TM.it({b2}).x")
        moved = drag(c, [c[0] + 12, c[1]], 4, 0.04, lambda: E("!!GBAU.ui.drag && !GGMASSE.zieht"))
        steps(2)
        ck('a fence has two handles (its length); small on the screen a thing has none and is taken whole',
           nz == 2 and nf == 0 and moved and E(f"TM.it({b2}).x") > x0 + 0.5, json.dumps([nz, nf, moved]))
        E("TM.leer()")

    def rasten():
        modus()
        # the lead's hook in gb_modus.js (HOOK.move calls GGMASSE.raste / rasteWinkel) – until it is merged the test stands in for it
        haken = E("SITEPLAN.hooks.some(h => h.move && /GGMASSE\\s*\\.\\s*raste/.test(String(h.move)))")
        if not haken:
            E("""for (const h of SITEPLAN.hooks) { if (!h.move || h._tm) continue; const m = h.move; h._tm = 1; h.move = (e, gp) => { m(e, gp); const d = GBAU.ui.drag, it = d && d.moved && TM.it(d.id);
              if (!it) return; if (d.rot) it.az = GGMASSE.rasteWinkel(it, it.az, { frei: e.altKey }).az; else { const s = GGMASSE.raste(it, it.x, it.y, { frei: e.altKey }); it.x = s.x; it.y = s.y; }
              GB3D.move(it.id, it.x, it.y, it.az); SITEPLAN.drawOverlay(); }; }""")
        print('hook of the lead in gb_modus.js:', haken, flush=True)
        s = J("TM.seite()")
        # an arbour 3.4 m inside the longest side of the boundary, parallel to it
        hy = E("GBBAU.build('laube', {}).foot.hy")
        c = [s['m'][0] + s['n'][0] * (3.4 + hy), s['m'][1] + s['n'][1] * (3.4 + hy)]
        a = E(f"GBAU.add('laube', {c[0]}, {c[1]}, {{ az: {s['az']} }})")
        E(f"TM.zeig(TM.it({a}).x - 3, TM.it({a}).y, 30)")
        steps(3)
        E("TM.neu()")
        d0 = J(f"TM.soll({a})")['grenze']
        p0 = J(f"TM.px(TM.it({a}).x, TM.it({a}).y)")
        p1 = J(f"TM.px(TM.it({a}).x - {s['n'][0]} * (TM.soll({a}).grenze - 2.86), TM.it({a}).y - {s['n'][1]} * (TM.soll({a}).grenze - 2.86))")

        def held():
            r = J(f"({{ d: TM.soll({a}).grenze, g3: TM.n('.gg-masse-f-grenze3'), pills: TM.pills().map(p => [p.t, p.cls, p.seen]), lin: GGMASSE.linien.map(l => l.art) }})")
            bild('g_rasten_3m')
            return r
        h = drag(p0, p1, 8, 0.05, held)
        steps(4)
        time.sleep(0.3)
        E("GBAU.recheck()")
        d1 = J(f"TM.soll({a})")['grenze']
        W = J(f"GBAU.warnings.filter(w => w.id === {a} && /^grenze/.test(w.k)).map(w => w.k)")
        ck('dragged to 2.9 m from the boundary the arbour snaps to the 3-m line: 3.00 m, the guide line and its label while dragging, no warning after',
           3 <= h['d'] < 3.001 and 3 <= d1 < 3.001 and h['g3'] == 1 and any(p[0] == '3,0 m zur Grenze' and p[1] == 'gg-masse-rst' and p[2] for p in h['pills'])
           and 'grenze3' in h['lin'] and W == [] and d0 > 3.3 and E("GGMASSE.linien.length") == 0, json.dumps([d0, h, d1, W], ensure_ascii=False)[:700])
        # Alt: free
        p0 = J(f"TM.px(TM.it({a}).x, TM.it({a}).y)")
        p1 = J(f"TM.px(TM.it({a}).x - {s['n'][0]} * 0.24, TM.it({a}).y - {s['n'][1]} * 0.24)")
        pg.keyboard.down('Alt')
        hf = drag(p0, p1, 6, 0.05, lambda: J(f"({{ d: TM.soll({a}).grenze, lin: GGMASSE.linien.length }})"))
        pg.keyboard.up('Alt')
        steps(2)
        ck('with Alt held nothing snaps (0.24 m nearer to the boundary it stays there)', hf['lin'] == 0 and 2.6 < hf['d'] < 2.9, json.dumps(hf))
        # for the others: the same through the API – a thing not yet set, the angle, the lines until raste(null)
        r = J(f"""(() => {{ const s = TM.seite(), hy = GBBAU.build('sauna', {{}}).foot.hy, x = s.m[0] + s.n[0] * (3.2 + hy) + s.t[0] * 9, y = s.m[1] + s.n[1] * (3.2 + hy) + s.t[1] * 9,
          it = {{ typ: 'sauna', x, y, az: s.az, o: {{}} }}, q = GGMASSE.raste(it, x, y), n = GGMASSE.linien.length, A = GGMASSE.abstaende(Object.assign({{}}, it, {{ x: q.x, y: q.y }}));
          GGMASSE.raste(null); const w = GGMASSE.rasteWinkel(it, s.az + 3.4), w2 = GGMASSE.rasteWinkel(it, s.az + 9, {{ weit: 0.01 }}), w3 = GGMASSE.rasteWinkel(it, s.az + 9, {{ frei: true }}); GGMASSE.raste(null);
          return {{ art: q.art, d: A.grenze.d, stufe: A.stufe, text: A.text, n, n0: GGMASSE.linien.length, w: [w.art, Math.abs(w.az - s.az) < 0.02 || Math.abs(Math.abs(w.az - s.az) - 360) < 0.02], w2: [w2.art, w2.az % 15], w3: Math.abs(w3.az - (s.az + 9) % 360) < 1e-6 }}; }})()""")
        ck('GGMASSE.raste / rasteWinkel for a thing not yet set: the 3-m line, parallel to the boundary within 5°, else steps of 15°, free with frei; raste(null) takes the lines away',
           'grenze3' in r['art'] and 3 <= r['d'] < 3.001 and r['stufe'] == 'ok' and r['text'].startswith('3,0 m zur Grenze') and r['n'] >= 2 and r['n0'] == 0
           and r['w'][0] in ('grenze', 'teil') and r['w'][1] and r['w2'] == ['raster', 0] and r['w3'], json.dumps(r, ensure_ascii=False))
        E("TM.leer()")

    def messen():
        modus()
        E("GBAU.select(0)")
        s = J("TM.seite()")
        o = J("TM.ort('laube', 90, 6, 3, 12)")
        E(f"TM.zeig({o[0]} + 3, {o[1]}, 30)")
        steps(3)
        pg.mouse.move(*J(f"TM.px({o[0]}, {o[1]})"))
        pg.keyboard.press('m')
        time.sleep(0.2)
        st = J("({ misst: GGMASSE.misst, cur: document.getElementById('stage').style.cursor, body: document.body.dataset.ggmessen, menu: !document.getElementById('menu') || document.getElementById('menu').hidden })")
        ck('M starts measuring (the menu stays shut), the pointer is a cross', st['misst'] and st['cur'] == 'crosshair' and st['body'] == '1', json.dumps(st))
        # three points on the open lawn (Alt: nothing catches): 4 m east, then 3 m north
        P3 = [[o[0], o[1]], [o[0] + 4, o[1]], [o[0] + 4, o[1] + 3]]
        pg.keyboard.down('Alt')
        for q in P3:
            pg.mouse.click(*J(f"TM.px({q[0]}, {q[1]})"))
            time.sleep(0.25)
        pg.keyboard.up('Alt')
        pg.mouse.move(*J(f"TM.px({o[0]} + 1, {o[1]} + 4.5)"))
        time.sleep(0.15)
        M = J("GGMASSE.messung()")
        L = J("TM.pills().map(p => [p.t, p.cls, p.seen])")
        ok = len(M['punkte']) == 3 and all(abs(M['punkte'][i][0] - P3[i][0]) < 0.06 and abs(M['punkte'][i][1] - P3[i][1]) < 0.06 for i in range(3))
        ck('the plan: three clicks are three points where they were set, two legs of 4 m and 3 m with their lengths, the sum; the loose end follows the pointer',
           ok and abs(M['teile'][0] - 4) < 0.1 and abs(M['teile'][1] - 3) < 0.1 and [de(M['teile'][0], 2) + ' m', ''] in [l[:2] for l in L] and [de(M['teile'][1], 2) + ' m', ''] in [l[:2] for l in L]
           and any(l[1] == 'gg-masse-sum' and l[0].startswith('zusammen ') for l in L) and all(l[2] for l in L) and E("TM.n('.gg-masse-lose')") == 1 and E("TM.n('.gg-masse-k')") >= 4,
           json.dumps([M, L], ensure_ascii=False)[:700])
        page_shot('h_messen_plan')
        pg.keyboard.press('Enter')
        time.sleep(0.15)
        fest = J("({ fest: GGMASSE.messung().fest, lose: TM.n('.gg-masse-lose'), n: GGMASSE.messung().punkte.length })")
        # a corner of a building of today catches; from there to the boundary the foot of the perpendicular: the shortest way
        cq = J("""(() => { const s = GPLAN.site(), bd = s.boundary; let best = null;
          for (const b of s.buildings) for (const c of b.foot) { let d = 1e9, f = null;
            for (let i = 0; i < bd.length; i++) { const p = bd[i], q = bd[(i + 1) % bd.length], ux = q[0] - p[0], uy = q[1] - p[1], t = ((c[0] - p[0]) * ux + (c[1] - p[1]) * uy) / (ux * ux + uy * uy);
              if (t < 0.02 || t > 0.98) continue; const g = [p[0] + ux * t, p[1] + uy * t], dd = Math.hypot(g[0] - c[0], g[1] - c[1]); if (dd < d) { d = dd; f = g; } }
            // a corner whose nearest way to the boundary is square to one of its sides, with nothing else to catch nearby
            const frei = s.buildings.every(o => o.foot.every(k => k === c || Math.hypot(k[0] - c[0], k[1] - c[1]) > 1.2)) && bd.every(k => !f || Math.hypot(k[0] - f[0], k[1] - f[1]) > 1.5)
              && s.trees.every(t => !f || (Math.hypot(t[0] - f[0], t[1] - f[1]) > 1.5 && Math.hypot(t[0] - c[0], t[1] - c[1]) > 1.5));
            if (f && frei && d > 3 && d < 14 && (!best || d < best.d)) best = { c, f, d, name: b.name }; }
          return best; })()""")
        E(f"TM.zeig({(cq['c'][0] + cq['f'][0]) / 2}, {(cq['c'][1] + cq['f'][1]) / 2}, 34)")
        steps(2)
        pc = J(f"TM.px({cq['c'][0]}, {cq['c'][1]})")
        pf = J(f"TM.px({cq['f'][0]}, {cq['f'][1]})")
        pg.mouse.move(pc[0] + 5, pc[1] - 4)
        time.sleep(0.1)
        ring = E("TM.n('.gg-masse-k.gg-masse-fang')")
        pg.mouse.click(pc[0] + 5, pc[1] - 4)
        time.sleep(0.25)
        pg.mouse.move(pf[0] + 4, pf[1] + 5)
        time.sleep(0.1)
        pg.mouse.click(pf[0] + 4, pf[1] + 5)
        time.sleep(0.25)
        M2 = J("GGMASSE.messung()")
        L2 = J("TM.pills().map(p => p.t)")
        ck('Enter keeps the line; the next click begins anew. A building\'s corner catches the tape, at the boundary the foot of the perpendicular: its shortest distance, to the centimetre',
           fest == {'fest': True, 'lose': 0, 'n': 3} and ring == 1 and len(M2['punkte']) == 2 and math.hypot(M2['punkte'][0][0] - cq['c'][0], M2['punkte'][0][1] - cq['c'][1]) < 1e-6
           and abs(M2['teile'][0] - cq['d']) < 1e-6 and de(cq['d'], 2 if cq['d'] < 9.995 else 1) + ' m' in L2, json.dumps([fest, ring, cq, M2, L2], ensure_ascii=False)[:800])
        page_shot('i_messen_ecke')
        # Esc: first the line is done, then measuring ends
        pg.keyboard.press('Escape')
        time.sleep(0.15)
        e1 = J("({ misst: GGMASSE.misst, fest: GGMASSE.misst && GGMASSE.messung().fest })")
        pg.keyboard.press('Escape')
        time.sleep(0.15)
        e2 = J("({ misst: GGMASSE.misst, svg: TM.n('.gg-masse-b'), cur: document.getElementById('stage').style.cursor, act: KERN.acts().some(a => a.id === 'ggmasse:band') })")
        ck('Esc: first the line is done and stays, then measuring ends – nothing of it is left', e1 == {'misst': True, 'fest': True} and e2 == {'misst': False, 'svg': 0, 'cur': '', 'act': False}, json.dumps([e1, e2]))
        # the bird's view: two clicks on the ground, 5 m apart
        E("GBAU.view('3d')")
        steps(6)
        landen()
        g0 = E(f"KERN.ground({o[0]}, {o[1]}) || 0")
        E(f"GAME.orbit(200, 42, 24, [{o[0]}, {o[1]}, {g0} + 0.5])")
        steps(2)
        E("GAME.shot()")
        E("GGMASSE.messen(true)")
        A, B = [o[0] - 2, o[1] - 1], [o[0] + 2, o[1] + 2]
        pa, pb = J(f"TM.px3({A[0]}, {A[1]})"), J(f"TM.px3({B[0]}, {B[1]})")
        pg.keyboard.down('Alt')
        pg.mouse.click(pa[0], pa[1])
        time.sleep(0.25)
        pg.mouse.click(pb[0], pb[1])
        time.sleep(0.25)
        pg.keyboard.up('Alt')
        steps(2)
        M3 = J("GGMASSE.messung()")
        L3 = J("TM.pills('#ggmasse').map(p => [p.t, p.seen])")
        ov = J("({ lage: !!document.getElementById('ggmasse'), band: TM.n('.gg-masse-b', '#ggmasse'), top: getComputedStyle(document.getElementById('topsvg')).display, mode: GAME.P.mode })")
        ck('the bird\'s view: two clicks on the ground are two points of the terrain, 5 m apart; the tape and its length lie over the picture',
           len(M3['punkte']) == 2 and math.hypot(M3['punkte'][0][0] - A[0], M3['punkte'][0][1] - A[1]) < 0.12 and math.hypot(M3['punkte'][1][0] - B[0], M3['punkte'][1][1] - B[1]) < 0.12
           and abs(M3['teile'][0] - 5) < 0.15 and abs(M3['punkte'][0][2] - E(f"KERN.ground({A[0]}, {A[1]}) || 0")) < 0.05 and ov['lage'] and ov['band'] >= 1 and ov['mode'] == 'orbit'
           and any(l[0] == de(M3['teile'][0], 2) + ' m' and l[1] for l in L3), json.dumps([M3, L3, ov], ensure_ascii=False)[:600])
        page_shot('j_messen_vogel')
        # the camera turns: the tape stays on the ground (its points move on the screen with it)
        d0 = J("[...document.querySelectorAll('#ggmasse .gg-masse-k')].map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')])")
        E(f"GAME.orbit(240, 42, 24, [{o[0]}, {o[1]}, {g0} + 0.5])")
        steps(2)
        d1 = J("[...document.querySelectorAll('#ggmasse .gg-masse-k')].map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')])")
        pa2 = J(f"TM.px3({M3['punkte'][0][0]}, {M3['punkte'][0][1]})")
        box = J("(() => { const r = TM.box(); return [r.left, r.top]; })()")
        ck('the camera turns: the overlay follows it, the points stay on their places on the ground',
           len(d1) == 2 and math.hypot(d1[0][0] - d0[0][0], d1[0][1] - d0[0][1]) > 20 and math.hypot(d1[0][0] + box[0] - pa2[0], d1[0][1] + box[1] - pa2[1]) < 2.5, json.dumps([d0, d1, pa2]))
        E("GGMASSE.messen(false)")
        # on foot: the tape. E lays its start where one looks, it follows the look, E again keeps it
        E("GBAU.view('walk')")
        steps(4)
        landen()
        E(f"GAME.P.x = {o[0]}; GAME.P.y = {o[1]}; GAME.P.feet = KERN.ground({o[0]}, {o[1]}) || 0; GAME.P.yaw = 20; GAME.P.body = 20; GAME.P.pitch = -22; GAME.setView3 && GAME.setView3(false)")
        steps(6)
        E("GGMASSE.messen(true)")
        steps(4)
        lab0 = E("PLAY.best && PLAY.best.label()")
        pg.keyboard.press('e')
        time.sleep(0.25)
        steps(3)
        m1 = J("GGMASSE.messung()")
        lab1 = E("PLAY.best && PLAY.best.label()")
        E("GAME.P.yaw = 62; GAME.P.body = 62")
        steps(4)
        E("GAME.shot()")
        steps(2)
        L4 = J("TM.pills('#ggmasse').map(p => [p.t, p.cls, p.seen])")
        lose = E("TM.n('.gg-masse-lose', '#ggmasse')")
        page_shot('k_messen_fuss')
        pg.keyboard.press('e')
        time.sleep(0.25)
        steps(3)
        m2 = J("GGMASSE.messung()")
        lab2 = E("PLAY.best && PLAY.best.label()")
        L5 = J("TM.pills('#ggmasse').map(p => [p.t, p.cls, p.seen])")
        # the eye is 1.62 m up and looks 22° down: about 4 m ahead; turned by 42°: a chord of about 2.9 m
        r0 = math.hypot(m1['punkte'][0][0] - o[0], m1['punkte'][0][1] - o[1]) if m1['punkte'] else 0
        ck('on foot: E lays the tape\'s start where one looks (about 4 m ahead), the loose end follows the look with its length, E again keeps it',
           lab0 == 'Maßband anlegen' and len(m1['punkte']) == 1 and not m1['fest'] and 3.2 < r0 < 5 and lab1 == 'Maßband festhalten' and lose >= 1 and len(L4) == 1 and L4[0][2]
           and len(m2['punkte']) == 2 and m2['fest'] and 2.2 < m2['teile'][0] < 3.7 and lab2 == 'Neu messen' and L5 and L5[0][0].startswith(de(m2['teile'][0], 2) + ' m') and L5[0][1] == 'gg-masse-rst',
           json.dumps([lab0, m1, lab1, lose, L4, m2, lab2, L5, r0], ensure_ascii=False)[:800])
        pg.keyboard.press('e')
        time.sleep(0.25)
        steps(2)
        m3 = J("GGMASSE.messung()")
        pg.keyboard.press('m')
        time.sleep(0.2)
        steps(2)
        e3 = J("({ misst: GGMASSE.misst, act: KERN.acts().some(a => a.id === 'ggmasse:band'), kids: document.getElementById('ggmasse') ? document.getElementById('ggmasse').childNodes.length : 0 })")
        ck('E once more begins a new tape; M ends measuring – the action is gone, the overlay empty',
           len(m3['punkte']) == 1 and not m3['fest'] and e3 == {'misst': False, 'act': False, 'kids': 0}, json.dumps([m3, e3]))
        E("GBAU.view('plan')")
        steps(4)

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def rend():
        steps(2)
        raf()
        E("TM.neu()")

    def gg():
        # the real frame (gg/gg_rahmen.js – the page was loaded with ?modus=garten&gg=1): the tool, the keys, the hint line, its selection,
        # its one history, its panels
        steps(6)
        raf()
        st = J("({ on: !!(window.GG && GG.on), gb: GBAU.on, body: document.body.dataset.gg })")
        ck('the frame is on with the mode (?gg)', st['on'] and st['gb'] and st['body'] == '1', json.dumps(st))
        pg.click('#gghebel [data-v=plan]')
        landen()
        steps(4)
        raf()
        modus()
        raf()
        o = J("TM.ort('laube', 90, 6, 3, 12)")
        E(f"TM.zeig({o[0]} + 2, {o[1]}, 30)")
        steps(2)
        raf()
        chip = "document.querySelector('#ggwerk [data-w=messen]')"
        # (natur-ordnung: in the window „Werkzeuge“ until it is on, then a chip under the picture)
        w0 = J(f"[GG.funktionen().find(f => f.id === 'messen').name, String(GG.werkzeugAn('messen')), !{chip}]")
        lib.werkzeug(pg, 'messen')
        raf()
        hin = "(document.getElementById('gghin').hidden ? '' : document.getElementById('gghin').textContent)"
        w1 = J(f"[GGMASSE.misst, {chip}.getAttribute('aria-pressed'), {hin}]")
        ck('the frame shows the tool „Messen“ in the plan; a click on it switches measuring on and the hint line says how',
           w0 == ['Messen', 'false', True] and w1[0] and w1[1] == 'true' and w1[2].startswith('Messen:'), json.dumps([w0, w1], ensure_ascii=False))
        sel0 = J("GG.sel")
        # (no flight running: the pixels are those of the plan's camera; Alt: nothing catches the tape)
        landen()
        fl = E("!!(window.GGANSICHT && GGANSICHT.fliegt)")
        pg.keyboard.down('Alt')
        for q in ([o[0], o[1]], [o[0] + 4, o[1]]):
            pg.mouse.click(*J(f"TM.px({q[0]}, {q[1]})"))
            time.sleep(0.25)
        pg.keyboard.up('Alt')
        M = J("GGMASSE.messung()")
        pg.keyboard.press('Enter')
        raf()
        f1 = J("GGMASSE.messung().fest")
        pg.keyboard.press('Escape')
        raf()
        # (natur-ordnung: a tool that is off has no chip under the picture any more)
        e1 = J(f"[GGMASSE.misst, (c => c && c.getAttribute('aria-pressed'))({chip}), {hin}]")
        pg.keyboard.press('m')
        raf()
        m1 = E("GGMASSE.misst")
        pg.keyboard.press('m')
        raf()
        m2 = J(f"[GGMASSE.misst, {hin}]")
        ck('with the frame: a click in the plan is a point of the tape (nothing chosen), 4 m; Enter keeps the line, Esc ends measuring and clears the hint; M on and off',
           not fl and len(M['punkte']) == 2 and abs(M['teile'][0] - 4) < 0.1 and J("GG.sel") == sel0 and f1 and e1 == [False, None, ''] and m1 and m2 == [False, ''],
           json.dumps([fl, M, f1, e1, m1, m2], ensure_ascii=False)[:600])
        # a thing chosen with a click: its labels and handles; no label under a panel of the workplace
        a = E(f"GBAU.add('laube', {o[0]}, {o[1]}, {{ az: 90 }})")
        E("GBAU.select(0)")
        steps(2)
        raf()
        c = J(f"TM.px({o[0]}, {o[1]})")
        pg.mouse.click(c[0], c[1])
        time.sleep(0.2)
        steps(2)
        raf()
        E("TM.neu()")
        s1 = J("({ sel: GG.sel, n: TM.n('.gg-masse-g'), L: TM.pills().map(p => [p.t, p.seen]), unter: TM.unter(), eig: !document.getElementById('ggeig').hidden })")
        ck('a thing chosen in the frame: its labels (seen, none under a panel of the workplace) and its eight handles',
           s1['sel'] == {'art': 'bau', 'id': a} and s1['n'] == 8 and len(s1['L']) >= 2 and all(l[1] for l in s1['L']) and s1['unter'] == [], json.dumps(s1, ensure_ascii=False))
        bild('gg_a_plan')
        # a handle dragged 1 m: one step of the frame's history – „Rückgängig“ once gives size and place of before, „Wiederholen“ the new
        E("window.TMS = 0; window.TMG = 0; KERN.on('gbau:schritt', () => window.TMS++); KERN.on('gbau:geaendert', () => window.TMG++); 0")
        cur = f"[GBAU.built(TM.it({a})).o.w, TM.it({a}).x, TM.it({a}).y]"
        v0 = J(cur)
        hp = J(f"TM.griff({a}, 1, 0)")

        def held():
            r = J("TM.unter()")
            bild('gg_b_griff')
            return r
        un = drag(J(f"TM.px({hp[0]}, {hp[1]})"), J(f"TM.px({hp[0]} + 1.0, {hp[1]})"), 10, 0.04, held)
        steps(3)
        raf()
        v1 = J(cur)
        ev = J("[window.TMS, window.TMG]")
        pg.click('#ggtop [data-gg=undo]')
        steps(2)
        raf()
        v2 = J(cur)
        pg.click('#ggtop [data-gg=redo]')
        steps(2)
        raf()
        v3 = J(cur)
        ck('with the frame a handle drag is one step of its one history: „Rückgängig“ once gives size and place of before, „Wiederholen“ the new; no label under a panel while dragging',
           abs(v1[0] - v0[0] - 1) < 1e-9 and ev == [1, 1] and v2 == v0 and v3 == v1 and un == [], json.dumps([v0, v1, ev, v2, v3, un]))
        # Esc while a handle is held goes to us (the frame's keys hand it over): the drag is given up, the thing stays chosen
        hp = J(f"TM.griff({a}, 1, 0)")

        def held2():
            r = E("GGMASSE.zieht")
            pg.keyboard.press('Escape')
            time.sleep(0.2)
            return r
        z = drag(J(f"TM.px({hp[0]}, {hp[1]})"), J(f"TM.px({hp[0]} + 2.0, {hp[1]})"), 8, 0.04, held2)
        steps(2)
        raf()
        v4 = J(f"[{cur}, GG.sel, GGMASSE.zieht]")
        ck('Esc while a handle is held (through the frame\'s keys): the drag is given up, the thing stays chosen',
           z and v4[0] == v3 and v4[1] == {'art': 'bau', 'id': a} and not v4[2], json.dumps([z, v4]))
        # the bird's view: the chosen thing's labels over the picture, none under a panel; the tool is there too
        pg.click('#gghebel [data-v=vogel]')
        landen()
        steps(6)
        raf()
        E("GAME.shot()")
        steps(2)
        s2 = J(f"({{ v: GG.ansichtNow(), L: TM.pills('#ggmasse').map(p => [p.t, p.seen]), unter: TM.unter('#ggmasse'), chip: !!{chip} }})")
        ck('the bird\'s view in the frame: the chosen thing\'s labels lie over the picture, seen and under no panel; the tool „Messen“ is there',
           s2['v'] == 'vogel' and len(s2['L']) >= 1 and all(l[1] for l in s2['L']) and s2['unter'] == [] and s2['chip'], json.dumps(s2, ensure_ascii=False))
        bild('gg_c_vogel')
        # on foot: M, then E lays the tape where one looks (the frame hands E over while measuring); the hint is the tape's
        pg.click('#gghebel [data-v=fuss]')
        landen()
        steps(6)
        # looking a little down, so the look meets the ground a few metres ahead
        E("GAME.P.pitch = -20")
        steps(2)
        raf()
        pg.keyboard.press('m')
        raf()
        f0 = J(f"[GGMASSE.misst, {hin}, GG.ansichtNow()]")
        pg.keyboard.press('e')
        time.sleep(0.25)
        steps(2)
        f2 = J("GGMASSE.messung()")
        pg.keyboard.press('m')
        raf()
        ck('on foot in the frame: M measures (the hint speaks of the tape), E lays its start, M ends',
           f0[0] and f0[1].startswith('Maßband:') and f0[2] == 'fuss' and f2 and len(f2['punkte']) == 1 and not E("GGMASSE.misst"), json.dumps([f0, f2], ensure_ascii=False))
        pg.click('#gghebel [data-v=plan]')
        landen()
        steps(4)
        # a plant, a building of today, the pavilion, chosen as pseudo things (A-2026-12-20-011): the same distances as a planned thing, no handles
        apfel = J("(GPLAN.data.db.list.map(p => p.id).find(p => p.startsWith('apfel')) || GPLAN.data.db.list[0].id)")
        b0 = J("(() => { const b = GPLAN.site().buildings.find(q => q.key !== 'pavillon'); return { k: b.key, n: b.name }; })()")
        E(f"GPLAN.add('{apfel}', 3, -13)")
        rend()
        z1 = J("({ sel: GG.sel, n: TM.n('.gg-masse-g'), L: TM.pills().map(p => [p.t, p.seen]), unter: TM.unter() })")
        ck('a plant in the frame: its distances to the boundary and the nearest building of today, seen, under no panel – and no handles (it is not planned)', z1['sel'] == {'art': 'pflanze', 'id': 0} and z1['n'] == 0 and len(z1['L']) >= 1 and all(l[1] for l in z1['L']) and any('Grenze' in l[0] for l in z1['L']) and z1['unter'] == [], json.dumps(z1, ensure_ascii=False))
        bild('gg_d_pflanze')
        E(f"GG.waehle('bestand', '{b0['k']}')")
        rend()
        z2 = J("({ sel: GG.sel, n: TM.n('.gg-masse-g'), L: TM.pills().map(p => [p.t, p.seen]), unter: TM.unter() })")
        ck('a building of today in the frame: its distances, itself is not counted, seen, under no panel, no handles', z2['sel'] == {'art': 'bestand', 'id': b0['k']} and z2['n'] == 0 and len(z2['L']) >= 1 and all(l[1] for l in z2['L']) and any('Grenze' in l[0] for l in z2['L']) and not any(b0['n'] in l[0] for l in z2['L']) and z2['unter'] == [], json.dumps(z2, ensure_ascii=False))
        bild('gg_e_bestand')
        E("GAME.setPhase(GAME.PHASES.length - 1); GG.waehle('pavillon', 'pavillon')")
        rend()
        z3 = J("({ sel: GG.sel, n: TM.n('.gg-masse-g'), L: TM.pills().map(p => [p.t, p.seen]), unter: TM.unter() })")
        ck('the pavilion in the frame: its distances, itself is not counted, seen, under no panel, no handles', z3['sel'] == {'art': 'pavillon', 'id': 'pavillon'} and z3['n'] == 0 and len(z3['L']) >= 1 and all(l[1] for l in z3['L']) and any('Grenze' in l[0] for l in z3['L']) and not any('Pavillon' in l[0] for l in z3['L']) and z3['unter'] == [], json.dumps(z3, ensure_ascii=False))
        bild('gg_f_pavillon')
        E("GG.waehle(null); GPLAN.remove(0); GAME.setPhase(0); 0")
        E("TM.leer()")

    def kosten():
        # what the per-frame callback costs (KERN.profile): idle in the plan, in the bird's view while the camera turns round the tape,
        # on foot with the tape open while the look turns; and no draw call, no shader program of ours
        modus()
        o = J("TM.ort('laube', 90, 6, 3, 12)")
        a = E(f"GBAU.add('laube', {o[0]}, {o[1]}, {{ az: 90 }})")
        progs0 = E("(GAME.R.info.programs || []).length")

        def prof(n, vor=''):
            E("KERN.profile(true)")
            for i in range(n):
                if vor:
                    E(vor.replace('%i', str(i)))
                E("GAME.step(0.05)")
            r = J("(KERN.profile() || {})['gg/gg_masse'] || { ms: 0, n: 0 }")
            E("KERN.profile(false)")
            return round(r['ms'] / max(1, r['n']), 4), r['n']
        plan = prof(20)
        E("GBAU.view('3d')")
        steps(4)
        g0 = E(f"KERN.ground({o[0]}, {o[1]}) || 0")
        E(f"GGMASSE.messen(true); GGMASSE.punkt({o[0]} - 4, {o[1]} - 3); GGMASSE.punkt({o[0]} + 5, {o[1]} + 2); GGMASSE.punkt({o[0]} + 5, {o[1]} + 9)")
        vogel = prof(20, f"GAME.orbit(200 + %i * 3, 40, 26, [{o[0]}, {o[1]}, {g0} + 0.5])")
        E("GGMASSE.messen(false); GBAU.view('walk')")
        steps(4)
        E(f"GAME.P.x = {o[0]} - 6; GAME.P.y = {o[1]} - 4; GAME.P.feet = KERN.ground({o[0]} - 6, {o[1]} - 4) || 0; GAME.P.pitch = -15; GAME.setView3 && GAME.setView3(false); GGMASSE.messen(true)")
        steps(3)
        E("GGMASSE.punkt(GAME.P.x + 2, GAME.P.y + 2)")
        fuss = prof(20, "GAME.P.yaw = 10 + %i * 4")
        E("GGMASSE.messen(false); GBAU.view('plan')")
        steps(3)
        progs1 = E("(GAME.R.info.programs || []).length")
        print('cost of the per-frame callback gg/gg_masse (ms per frame, frames): plan idle', plan, '· bird\'s view, camera turning round a tape of three points and a chosen thing', vogel,
              '· on foot, tape open, look turning', fuss, '· shader programs', progs0, '->', progs1, flush=True)
        ck('the per-frame callback is cheap: under 0.2 ms idle in the plan, under 4 ms while the overlay is drawn anew every frame',
           plan[0] < 0.2 and vogel[0] < 4 and fuss[0] < 4 and plan[1] >= 20, json.dumps([plan, vogel, fuss, progs0, progs1]))
        E("TM.leer()")

    def ende():
        modus()
        E("GBAU.add('laube', 2, -24, { az: 90 }); GGMASSE.messen(true); GGMASSE.punkt(2, -20); GGMASSE.punkt(5, -20)")
        steps(3)
        E("GBAU.exit()")
        steps(4)
        st = J("""({ on: GGMASSE.on, misst: GGMASSE.misst, svg: document.querySelectorAll('.gg-masse').length, lage: !!document.getElementById('ggmasse'), tick: KERN.ticks().includes('gg/gg_masse'),
          act: KERN.acts().some(a => a.id === 'ggmasse:band'), cur: document.getElementById('stage').style.cursor, body: document.body.dataset.ggmessen || '', n: GB3D.S.n })""")
        ck('after „Beenden“ nothing of the measures is left: no labels, no overlay, no per-frame callback, no action; what was planned stays',
           st == {'on': False, 'misst': False, 'svg': 0, 'lage': False, 'tick': False, 'act': False, 'cur': '', 'body': '', 'n': 1}, json.dumps(st))
        E("TM.leer()")

    if GGM:
        run('gg', gg)
    else:
        run('masse', masse)
        run('griffe', griffe)
        run('rasten', rasten)
        run('messen', messen)
        run('kosten', kosten)
        run('ende', ende)
    ck.errors(errs)
ck.done()

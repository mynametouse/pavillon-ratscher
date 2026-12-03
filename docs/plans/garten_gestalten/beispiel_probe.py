# base pictures and data for the mock-ups: thumbnails, a sensible plan, walk pictures with and without a building, cut-away views
import sys, json, time, os
sys.path.insert(0, '/home/claude/wt-gbau/viz3/test')
import lib
port = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'm')
os.makedirs(OUT, exist_ok=True)
DATA = {}
def save(): json.dump(DATA, open(os.path.join(OUT, 'data.json'), 'w'), ensure_ascii=False)
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1440, 860, errs, tier='hoch')
    lib.boot(pg, port, '?modus=garten')
    E = pg.evaluate
    def steps(n=8):
        for i in range(n): E("GAME.step(0.05)")
    def J(s): return json.loads(E("JSON.stringify(" + s + ")"))
    def shot(name):
        lib.shot(pg, OUT, name, 0.92)
        DATA.setdefault('cam', {})[name] = J("REV.cam()"); save()
    E("""window.REV = {
      it: typ => GBAU.state.items.find(i => i.typ === typ),
      cam() { const c = GAME.cam, cv = document.querySelector('#stage canvas'); c.updateMatrixWorld(); return { v: Array.from(c.matrixWorldInverse.elements), p: Array.from(c.projectionMatrix.elements), W: cv.clientWidth, H: cv.clientHeight }; },
      g: (x, y) => KERN.ground(x, y) || 0,
    }""")
    steps(10)
    E("GBAU.setKat('bauten'); GBAU.view('plan')"); steps(6)
    pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=60000)
    # ---- thumbnails
    th = {}
    for typ in ['sauna', 'sauna-veranda', 'laube', 'laube-veranda', 'blockhaus', 'kubus', 'pulthaus', 'orangerie', 'gewaechshaus', 'schuppen', 'pergola', 'sitzpavillon', 'holzlager',
                'hochbeet', 'badezuber', 'feuerstelle', 'sitzplatz', 'gartenbank', 'teich', 'kompost', 'dusche']:
        try:
            i = E(f"GBAU.add('{typ}', 8, -29, {{}})")
            if not i: print('no type', typ, flush=True); continue
            E(f"GBAU.select({i}); GBAU.view('3d')"); steps(8); time.sleep(0.3); steps(2)
            lib.shot(pg, OUT, 't_' + typ, 0.9)
            th[typ] = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), B = GBAU.built(it), S = GBLISTE.summe(B); return {{ name: B.facts.name, w: B.o.w, d: B.o.d, ver: B.foot.ver, alles: S.alles, eigen: S.eigen, m3: S.m3 }}; }})()")
            E(f"GBAU.remove({i})"); steps(2)
        except Exception as e:
            print('thumb failed', typ, str(e)[:200], flush=True)
    DATA['thumbs'] = th; save(); print('thumbs', th, flush=True)
    # ---- the plan
    E("GBAU.addGroup('naturgarten', -4.8, -8, 0)")
    E("GBAU.addGroup('saunaplatz', 8, -29, 270)")
    E("GBAU.add('orangerie', 11, -17, {})"); E("GBAU.add('gemuese', 11.5, -22.6, {})")
    pl = J("GPLAN.data.db.list.map(p => [p.id, p.name || '', p.schicht || ''])")
    print('pflanzen', len(pl), pl[:8], flush=True)
    ap = [p[0] for p in pl if p[0].startswith('apfel')]
    zw = [p[0] for p in pl if 'zwetsch' in p[0] or 'pflaume' in p[0]]
    try:
        if ap: E(f"GPLAN.add('{ap[0]}', -5.5, 9)"); E(f"GPLAN.add('{ap[-1]}', -5.8, 3.5)")
        if zw: E(f"GPLAN.add('{zw[0]}', 10.5, -8.5)")
        E("GPLAN.setAge(10); GPLAN.setShow(true)")
    except Exception as e:
        print('plants failed', str(e)[:300], flush=True)
    lau = E("GBAU.add('laube-veranda', -6.0, -24, { az: 180 })")
    E("GBAU.select(0); GBAU.view('plan')"); steps(10); time.sleep(0.5); steps(4)
    DATA['plan'] = J("{ tx: GAME.P.tx, ty: GAME.P.ty, th: GAME.P.th }")
    shot('plan')
    # closer: the garden fills the height
    E("GAME.P.th = 78; GAME.P.tx = 1.5; GAME.P.ty = -3"); steps(4)
    shot('plan_nah')
    E("GAME.P.th = 44; GAME.P.tx = 1.0; GAME.P.ty = -22"); steps(4)
    shot('plan_sued')
    site = J("(() => { const s = GPLAN.site(); return { boundary: s.boundary, buildings: s.buildings.map(b => ({ key: b.key, name: b.name, foot: b.foot })), paths: s.paths, bridge: s.bridge, trees: s.trees.map(t => [t[0], t[1], t[2], t[3]]) }; })()")
    DATA['site'] = site
    DATA['items'] = J("GBAU.state.items.map(it => { const B = GBAU.built(it), S = GBLISTE.summe(B); return { id: it.id, typ: it.typ, name: B.facts.name, x: it.x, y: it.y, az: it.az, w: B.o.w, d: B.o.d, ver: B.foot.ver, hx: B.foot.hx, hy: B.foot.hy, door: B.foot.door || null, wall: GBREGELN.corners(it, GBREGELN.wallRect(B)), full: GBREGELN.corners(it, [-B.foot.hx, B.foot.hx, -B.foot.hy, B.foot.hy + B.foot.ver]), front: GBREGELN.frontDeg(it), alles: S.alles, eigen: S.eigen, m3: S.m3, klein: !!B.facts.klein, fl: !!B.facts.flaeche, g: REV.g(it.x, it.y), dB: GBREGELN.polyDist(GBREGELN.corners(it, GBREGELN.wallRect(B)), GPLAN.site().boundary) }; })")
    DATA['plants'] = J("GPLAN.state.items.map(it => ({ id: it.id, x: it.x, y: it.y }))")
    # zones on a half-metre grid: boundary distance, brook distance, buildings
    DATA['zones'] = J("""(() => { const s = GPLAN.site(), bd = s.boundary, xs = bd.map(p => p[0]), ys = bd.map(p => p[1]), x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)), st = 0.5, rows = [];
      for (let y = y0; y <= y1; y += st) { let r = ''; for (let x = x0; x <= x1; x += st) { if (!GPLAN.RULES.inPoly(x, y, bd)) { r += '.'; continue; } const e = GPLAN.RULES.edgeDist(x, y, bd), br = s.brook(x, y); let inB = false; for (const b of s.buildings) if (GPLAN.RULES.inPoly(x, y, b.foot)) { inB = true; break; }
        r += inB ? 'b' : br < 5 ? 'W' : e < 3 ? 'g' : br < 10 ? 'w' : 'f'; } rows.push(r); }
      return { x0, y0, st, rows, ground: REV.g(1, -3) }; })()""")
    save()
    # ---- bird's views
    E("GBAU.select(0); GBAU.ui.focus = null; GBAU.view('3d')"); steps(12); time.sleep(0.5); steps(3)
    shot('vogel_garten')
    g0 = E("REV.g(-2, -24)")
    E(f"GAME.orbit(118, 38, 30, [-2, -24, {g0} + 1])"); steps(6); shot('vogel_sued_a')
    E(f"GAME.orbit(205, 34, 32, [0, -22, {g0} + 1])"); steps(6); shot('vogel_sued_b')
    # ---- on foot, third person: with the arbour, then without (same pose: no step in between)
    def stand(x, y, yaw, pitch=-4, third=True):
        E(f"GBAU.view('walk'); GAME.P.x = {x}; GAME.P.y = {y}; GAME.P.feet = REV.g({x}, {y}); GAME.P.yaw = {yaw}; GAME.P.body = {yaw}; GAME.P.pitch = {pitch}; GAME.setView3 && GAME.setView3({'true' if third else 'false'})")
        steps(16); time.sleep(0.4); steps(4)
    lit = J(f"GBAU.state.items.find(q => q.id === {lau})")
    for nm, (x, y, yaw, third) in {'fuss_a': (3.6, -24.4, 270, True), 'fuss_b': (2.6, -27.5, 290, True), 'fuss_c': (2.4, -24.2, 270, False)}.items():
        try:
            if not E(f"!!GBAU.state.items.find(q => q.id === {lau})"):
                lau = E("GBAU.add('laube-veranda', -6.0, -24, { az: 180 })")
            stand(x, y, yaw, -4, third)
            shot(nm + '_mit')
            E(f"GBAU.remove({lau})")
            shot(nm + '_ohne')
        except Exception as e:
            print('walk failed', nm, str(e)[:300], flush=True)
    lau = E("GBAU.add('laube-veranda', -6.0, -24, { az: 180 })")
    DATA['laube'] = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {lau}), B = GBAU.built(it); return {{ id: it.id, x: it.x, y: it.y, az: it.az, g: REV.g(it.x, it.y), wall: GBREGELN.corners(it, GBREGELN.wallRect(B)), full: GBREGELN.corners(it, [-B.foot.hx, B.foot.hx, -B.foot.hy, B.foot.hy + B.foot.ver]), first: B.facts.first || B.facts.h || 0, facts: B.facts }}; }})()")
    save()
    # ---- inside: the arbour and the buildings of today, for comparison
    try:
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {lau}), B = GBAU.built(it), r = GB3D.rotOf(it), p = GB3D.toSite(r, 0.2, B.foot.hy - 0.55), P = GAME.P; GBAU.view('walk');
          P.x = p[0]; P.y = p[1]; P.feet = REV.g(p[0], p[1]) + 0.25; P.yaw = (GBREGELN.frontDeg(it) + 180) % 360; P.pitch = -12; P.body = P.yaw; GAME.setView3(false); }})()""")
        steps(10); shot('in_laube')
    except Exception as e:
        print('in laube failed', str(e)[:200], flush=True)
    for spot in ('bungalow', 'holzhaus', 'atelier', 'wohnwagen'):
        try:
            E(f"GAME.go('{spot}'); GAME.setView3(false)"); steps(12); time.sleep(0.4); steps(3)
            shot('in_' + spot)
            print('spot', spot, J("{ x: GAME.P.x, y: GAME.P.y, yaw: GAME.P.yaw, acts: PLAY.candidates().map(a => { try { return a.label(); } catch (e) { return null; } }).filter(Boolean).slice(0, 12) }"), flush=True)
        except Exception as e:
            print('spot failed', spot, str(e)[:160], flush=True)
    # ---- cut-away views (the renderer clips everything above the walls); last, it recompiles every shader
    try:
        g1 = E("REV.g(-6, -24)")
        for nm, (tx, ty, az, el, r, cut) in {'schnitt_laube': (-6.0, -24.0, 110, 62, 8.5, 2.15), 'schnitt_laube_b': (-6.0, -24.0, 60, 50, 9.5, 2.15)}.items():
            E(f"GAME.R.clippingPlanes = [{{ normal: {{ x: 0, y: -1, z: 0 }}, constant: {g1} + {cut}, isPlane: true }}]")
            E(f"GAME.orbit({az}, {el}, {r}, [{tx}, {ty}, {g1} + 0.9])"); steps(4)
            E("GAME.shot()"); time.sleep(1); shot(nm)
        hb = [b for b in site['buildings'] if b['key'] in ('holzhaus', 'bungalow')]
        for bq in hb[:3]:
            cx = sum(p[0] for p in bq['foot']) / len(bq['foot']); cy = sum(p[1] for p in bq['foot']) / len(bq['foot'])
            gq = E(f"REV.g({cx}, {cy})")
            E(f"GAME.R.clippingPlanes = [{{ normal: {{ x: 0, y: -1, z: 0 }}, constant: {gq} + 2.2, isPlane: true }}]")
            E(f"GAME.orbit(200, 60, 11, [{cx}, {cy}, {gq} + 0.9])"); steps(4)
            E("GAME.shot()"); time.sleep(1); shot('schnitt_' + bq['key'] + '_' + str(round(cx)))
    except Exception as e:
        print('cut failed', str(e)[:300], flush=True)
    print('errs', errs[:6], flush=True)
    save()

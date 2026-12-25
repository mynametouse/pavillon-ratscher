# garten-buendel-fern (16.12.2026, Block 3b „Zeichenaufrufe bündeln“): small things far away cost no draw call in the orbit and plan
# views (render/fern.js FERN, render/fern_rein.js; CULL.update in core/assets.js calls it), and the parts of each door and of the band
# saw's head are merged per material inside their moving group (render/fern_buendel.js). Two boots: ?nobuendelfern (as before) and with
# it. The views of viz3/test/aufrufe.py (the garden of today in the Vogelblick 74 m and 30 m, an idea of 32 things in the Vogelblick 74 m
# and 30 m and in the plan 92 m): calls, shadow calls, programs, geometries, the same picture (mean absolute difference of the JPGs, where
# they differ); walking through the garden and into the workshop: the same calls except the merged doors and saw; a thing of today chosen
# by a real click in the Vogelblick at 74 m (the one whose largest piece is smallest on screen); a door opened and closed by a click on
# foot after the Vogelblick; the saw's head runs along the track and its unit goes down with its merged parts; the cost of a decision.
# (since 22.12.2026 both boots with ?nofarbbuendel: render/farb_buendel.js draws most of the small meshes together, near and far – here only
# what FERN itself saves is looked at.)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve garten_buendel_fern[:mittel|:schnell]
# Pictures in out/garten_buendel_fern[_<tier>]/: <view>_ohne.jpg (?nobuendelfern), <view>_fern.jpg, <view>_diff.jpg (difference × 4).
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TIER = (sys.argv[2] if len(sys.argv) > 2 else 'mittel').split(',')[0] or 'mittel'
OUT = lib.out('garten_buendel_fern' + ('' if TIER == 'mittel' else '_' + TIER))
ck = lib.Checks('garten_buendel_fern')

HELP = r"""window.FBF = {
  img: {},
  own(o) { for (let a = o; a; a = a.parent) if (a.isSkinnedMesh || a.isBone) return 'figur';
    for (let a = o; a; a = a.parent) { const u = a.userData || {}, nm = a.name || '';
      if (u.door) return 'tuer'; if (nm === 'saw') return 'saege'; if (u.gbau != null || nm.startsWith('gbau:')) return 'gbau'; if (u.heute != null) return 'heute';
      if (nm.startsWith('stil:') || nm.startsWith('kombi')) return 'stil'; if (u.bldRoot) return 'bld'; if (u.mergeRoot) return 'merge'; }
    return o.isInstancedMesh ? 'inst' : 'sonst'; },
  run() { CULL.scanT = CULL.fullT = 0; GAME.shot(); // the list as after a few seconds in this view (CULL scans every 2–6 s)
    const R = GAME.R, T = { M: [0, 0], S: [0, 0] }, by = { M: {}, S: {} }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, k = scene ? 'M' : 'S';
      T[k][0]++; T[k][1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1);
      const w = FBF.own(object); by[k][w] = (by[k][w] || 0) + 1;
      return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { M: T.M, S: T.S, by, progs: R.info.programs.length, geos: R.info.memory.geometries, culled: CULL.n, fern: window.FERN ? FERN.stat() : null }; },
  fern(on) { if (!window.FERN) return; FERN.S.on = !!on; FERN.S.last.set(1e9, 0, 0); CULL.last.set(1e9, 0, 0); GAME.render(); },
  shot(tag) { GAME.shot(); const u = document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9); FBF.img[tag] = u; return u; },
  async diff(a, b) {
    const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
    const [A, B] = await Promise.all([load(FBF.img[a]), load(FBF.img[b])]), w = A.width, h = A.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d', { willReadFrequently: true });
    q.drawImage(A, 0, 0); const da = q.getImageData(0, 0, w, h).data; q.drawImage(B, 0, 0); const db = q.getImageData(0, 0, w, h).data;
    const out = q.createImageData(w, h), cells = {}; let s = 0, big = 0;
    for (let i = 0; i < da.length; i += 4) {
      const d = (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / 3; s += d;
      const v = Math.min(255, d * 4); out.data[i] = out.data[i + 1] = out.data[i + 2] = v; out.data[i + 3] = 255;
      if (d > 40) { big++; const p = i >> 2, k = ((p % w) >> 6) * 64 + ',' + ((p / w / 64) | 0) * 64; cells[k] = (cells[k] || 0) + 1; } }
    q.putImageData(out, 0, 0);
    return { mean: +(s / (w * h)).toFixed(3), big, cells: Object.entries(cells).sort((x, y) => y[1] - x[1]).slice(0, 6), url: c.toDataURL('image/jpeg', 0.9) }; },
  // a point of the site on the page (pixels)
  scr(v) { GAME.cam.updateMatrixWorld(); const p = v.clone().project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect();
    return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; },
  // the first pixel around v (page pixels, rings up to 10 px) where a ray of the camera meets first something test(object) accepts
  such(v, roots, test, far) { const [x0, y0] = FBF.scr(v), rc = new THREE.Raycaster(), cv = document.querySelector('#stage canvas').getBoundingClientRect(), ndc = new THREE.Vector2();
    if (far) rc.far = far;
    for (let r = 0; r <= 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = x0 + dx, y = y0 + dy; ndc.set((x - cv.left) / cv.width * 2 - 1, -(y - cv.top) / cv.height * 2 + 1); rc.setFromCamera(ndc, GAME.cam);
      const h = rc.intersectObjects(roots, true).filter(q => q.object.visible)[0]; if (h && test(h.object)) return [x, y]; }
    return null; },
  // the thing of today (visible) whose largest piece is smallest on screen, with some pieces culled: its key and where to click it: on that
  // largest piece (it stays; a smaller one may be culled at the next decision, and the click then meets the lawn – two of four runs, 22.12.2026)
  ziel() { const C = GAME.cam, sk = GAME.R.domElement.height / 2 / Math.tan(C.fov * Math.PI / 360), roots = [], best = [];
    // (since V25 the machines of the workshop are things of today too – they stand in the workshop's group, some without one of their own: gg/gg_bestand.js leaves them out as well)
    const HT = [...HEUTE.values()].filter(H => !H.werk && H.root && H.root.visible);
    for (const H of HT) roots.push(H.root);
    for (const H of HT) { const E = CULL.list.filter(e => { for (let a = e.o; a; a = a.parent) if (a === H.root) return true; return false; });
      const big = E.find(e => e.big); if (!big || !E.some(e => e.far) || !big.o.visible) continue;
      const c = big.c.clone().applyMatrix4(big.o.matrixWorld);
      best.push({ key: H.key, o: big.o, px: big.r * sk / c.distanceTo(C.position), c, n: E.length, far: E.filter(e => e.far).length }); }
    best.sort((a, b) => a.px - b.px);
    for (const b of best) { const at = FBF.such(b.c, roots, o => o === b.o);
      if (at) return { key: b.key, px: +b.px.toFixed(2), n: b.n, far: b.far, at }; }
    return null; },
  // where on the page a click meets door k first (within 4 m, as game/input.js)
  tuer(k) { const D = DOORS[k], bx = new THREE.Box3().setFromObject(D.group), c = bx.getCenter(new THREE.Vector3());
    return FBF.such(c, Object.values(DOORS).map(q => q.group).filter(Boolean), o => o.userData.door === k, 4); },
}"""

VIEWS = (
    ('heute_vogel_74', "GAME.setPhase(0); GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])", 10),
    ('heute_vogel_30', "GAME.orbit(205, 35, 30, [2, -5, 1])", 8),
    ('idee', None, 0),
    ('idee_vogel_74', "GBAU.ui.focus = null; GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])", 10),
    ('idee_vogel_30', "GAME.orbit(205, 35, 30, [2, -5, 1])", 8),
    ('idee_plan_92', "GBAU.view('plan')", 8),
)
WALK = (('fuss_garten', "GAME.view(2, -14, 1.62, 0, -4)"),
        ('fuss_werkstatt', "GAME.view(0.8, -35.2, 1.62 + GAME.floorAt(0.8, -35.2, 0.5), 205, -6)"))


def boot(b, errs, query):
    pg = lib.page(b, 1280, 760, errs, tier=TIER)
    lib.garten(pg, port, '?gg&nofarbbuendel' + query)
    pg.evaluate(HELP)
    # both boots at the same hour of the same day (the sun, the shadows and where people walk follow the game clock)
    pg.evaluate("if (window.CLOCK) { if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; if (window.DN) DN.update(true); } 0")
    lib.settle_light(pg)
    return pg


def measure(pg, tag, imgs, off=False, idee_a=None):
    """the views and walking in one boot: counts per view, pictures saved as <view>_<tag>.jpg and kept in imgs; off: also the counts with
    FERN switched off at run time (the same frame, the same people and cars – what FERN alone saves)"""
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    res = {}
    steps(8)
    for v, js, n in VIEWS:
        if v == 'idee':
            if idee_a is None:
                th = J("GBIDEEN.THEMEN.filter(t => t.stuecke.every(e => typeof GBIDEEN.STUECK[e[0]] === 'function')).map(t => t.id)")
                idee = json.loads(E(f"GGIDEEN.neu({{ thema: '{th[0]}', seed: 11, dichte: 0.6 }}).then(i => JSON.stringify(i))"))
                J("GGIDEEN.zeige(GGIDEEN.idee)")
            else:
                # the same idea as in the first boot (the generator may place differently while data still loads)
                idee = idee_a
                J(f"GGIDEEN.zeige({json.dumps(idee_a)})")
            steps(12); time.sleep(0.8); steps(6)
            res['idee'] = idee
            print('IDEE', tag, len(idee['items']), 'Dinge', len(idee['pflanzen']), 'Pflanzen', J("GBAU.state.items.length"), flush=True)
            continue
        E(js); steps(n); time.sleep(0.3)
        if v == 'idee_plan_92':
            time.sleep(0.3); E("GAME.P.th = 92; GAME.P.tx = 2; GAME.P.ty = -3"); steps(6)
        else:
            steps(4)
        # Block 3b together (lead, 16.12.2026): FERN switches small pieces between layers as the view changes; render/schatten_wahl.js
        # (buendel-schatten) drops a shadow bundle whose parts switched and builds it anew once the thing has stood still 1.5 s – the
        # shadow pass is counted as the view is seen while it stands (FERN decides, then the bundles of then)
        E("CULL.scanT = CULL.fullT = 0; GAME.shot(); if (window.SCHATTENWAHL && SCHATTENWAHL.fertig) SCHATTENWAHL.fertig(); 0")
        r = J("FBF.run()")
        url = E(f"FBF.shot('{v}')")
        imgs[v] = url
        open(os.path.join(OUT, v + '_' + tag + '.jpg'), 'wb').write(base64.b64decode(url.split(',')[1]))
        if off:
            E("FBF.fern(false)")
            r['off'] = J("FBF.run()")
            r['progOff'] = E("GAME.R.info.programs.length")
            u2 = E(f"FBF.shot('{v}_aus')")
            open(os.path.join(OUT, v + '_fernaus.jpg'), 'wb').write(base64.b64decode(u2.split(',')[1]))
            E("FBF.fern(true)")
            J("FBF.run()")
            r['progOn2'] = E("GAME.R.info.programs.length")
            # FERN alone, in the same frame (no one walked on): the difference
            E(f"FBF.img['{v}_an'] = FBF.img['{v}']; 0")
            dF = json.loads(E(f"FBF.diff('{v}_an', '{v}_aus').then(r => JSON.stringify(r))"))
            open(os.path.join(OUT, v + '_diff_fern.jpg'), 'wb').write(base64.b64decode(dF.pop('url').split(',')[1]))
            r['diffF'] = dF
            E(f"delete FBF.img['{v}_an']; delete FBF.img['{v}_aus']; 0")
        res[v] = r
        print('VIEW', tag, v, json.dumps({'calls': r['M'][0], 'shCalls': r['S'][0], 'tris': r['M'][1], 'progs': r['progs'], 'geos': r['geos'], 'culled': r['culled'], 'by': r['by']['M'], 'fern': r['fern']}), flush=True)
    for v, js in WALK:
        E(js); steps(4)
        r = J("FBF.run()")
        res[v] = r
        open(os.path.join(OUT, v + '_' + tag + '.jpg'), 'wb').write(base64.b64decode(E(f"FBF.shot('{v}')").split(',')[1]))
        print('WALK', tag, v, json.dumps({'calls': r['M'][0], 'shCalls': r['S'][0], 'culled': r['culled'], 'by': r['by']['M']}), flush=True)
    return res


with lib.browser() as b:
    errs = []
    try:
        # ---- before: ?nobuendelfern (no culling by size, nothing merged)
        imgsA = {}
        pgA = boot(b, errs, '&nobuendelfern')
        ck('?nobuendelfern: FERN off and nothing merged', pgA.evaluate("!FERN.on && !FERNBUENDEL.on && FERNBUENDEL.vorher === 0"), pgA.evaluate("JSON.stringify(FERNBUENDEL)"))
        A = measure(pgA, 'ohne', imgsA)
        pgA.close()
        # ---- after
        imgsB = {}
        pg = boot(b, errs, '')
        E = pg.evaluate
        J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

        def steps(n=4, dt=0.05):
            for _ in range(n):
                E(f"GAME.step({dt})")

        progs0 = E("GAME.R.info.programs.length")
        FB = J("FERNBUENDEL")
        print('FERNBUENDEL', json.dumps(FB), flush=True)
        ck('FERN is on (render/fern.js), the doors and the saw merged at load (render/fern_buendel.js)', E("FERN.on && FERN.PX === 1.9") and FB['on'] and FB['tueren'] >= 8 and FB['saege'] >= 10
           and FB['nachher'] < FB['vorher'], json.dumps(FB))
        ck('merging at load is quick (under 150 ms here)', FB['ms'] < 150, json.dumps(FB['ms']))
        B = measure(pg, 'fern', imgsB, off=True, idee_a=A['idee'])
        RES = {}
        for v, _, _ in VIEWS:
            if v == 'idee':
                continue
            E(f"FBF.img['a'] = {json.dumps(imgsA[v])}; FBF.img['b'] = {json.dumps(imgsB[v])}; 0")
            d = json.loads(E("FBF.diff('a', 'b').then(r => JSON.stringify(r))"))
            open(os.path.join(OUT, v + '_diff.jpg'), 'wb').write(base64.b64decode(d.pop('url').split(',')[1]))
            a, bb = A[v], B[v]
            # what is saved, free of people and cars that move on between the two boots: FERN in the same frame (on/off), the merging by
            # the doors and the saw (they stand still) – before (?nobuendelfern) and after with FERN off
            ts = lambda x: x['by']['M'].get('tuer', 0) + x['by']['M'].get('saege', 0)
            gm = ts(a) - ts(bb['off'])
            gf = bb['off']['M'][0] - bb['M'][0]
            RES[v] = {'calls': [a['M'][0], bb['M'][0]], 'shCalls': [a['S'][0], bb['S'][0]], 'tris': [a['M'][1], bb['M'][1]], 'programs': [a['progs'], bb['progs']],
                      'geos': [a['geos'], bb['geos']], 'diff': d, 'diffF': bb['diffF'], 'by': [a['by']['M'], bb['by']['M']], 'gain': [gm, gf, gm + gf],
                      'shGain': (a['S'][0] - bb['off']['S'][0]) + (bb['off']['S'][0] - bb['S'][0])}
            print('VERGLEICH', v, json.dumps(RES[v]), flush=True)
        E("FBF.img = {}; 0")
        g = {k: v['gain'][2] for k, v in RES.items()}
        print('GEWINN (merging, FERN, both)', json.dumps({k: v['gain'] for k, v in RES.items()}), flush=True)
        ck('Vogelblick 74 m (the garden of today): at least 150 calls fewer', g['heute_vogel_74'] >= 150, json.dumps([RES['heute_vogel_74']['calls'], g['heute_vogel_74']]))
        ck('the plan 92 m with the idea: at least 150 calls fewer', g['idee_plan_92'] >= 150, json.dumps([RES['idee_plan_92']['calls'], g['idee_plan_92']]))
        ck('Vogelblick 74 m with the idea (32 planned things, never culled): at least 130 calls fewer', g['idee_vogel_74'] >= 130, json.dumps([RES['idee_vogel_74']['calls'], g['idee_vogel_74']]))
        ck('Vogelblick 30 m: fewer calls', all(g[k] > 0 for k in ('heute_vogel_30', 'idee_vogel_30')), json.dumps([RES['heute_vogel_30']['calls'], RES['idee_vogel_30']['calls']]))
        ck('the shadow pass: never more calls', all(v['shCalls'][1] <= v['shCalls'][0] for v in RES.values()), json.dumps({k: v['shCalls'] for k, v in RES.items()}))
        gb = {k: [B[k]['off']['by']['M'].get('gbau', 0), B[k]['by']['M'].get('gbau', 0), A[k]['by']['M'].get('gbau', 0)] for k in RES}
        ck('the planned things draw exactly as before (gbau: never culled – the same calls with FERN off and on in the same frame – and never merged here)',
           all(x[0] == x[1] for x in gb.values()), json.dumps(gb))
        # before/after across the two boots: the garden of today (doors, saw and the culling together); in the idea's views the
        # planner's plants grow another random shape in each boot – there only FERN in the same frame below counts
        ck('the same picture before (?nobuendelfern) and after, the garden of today: mean absolute difference of the JPGs under 0.6 (where: <view>_diff.jpg; people, animals and their tracks move on between the boots)',
           all(RES[k]['diff']['mean'] < 0.6 for k in ('heute_vogel_74', 'heute_vogel_30')), json.dumps({k: [v['diff']['mean'], v['diff']['big'], v['diff']['cells'][:3]] for k, v in RES.items()}))
        ck('the same picture with FERN on and off in the same frame: mean absolute difference under 0.3 in every view (where: <view>_diff_fern.jpg)',
           all(v['diffF']['mean'] < 0.3 for v in RES.values()), json.dumps({k: [v['diffF']['mean'], v['diffF']['big'], v['diffF']['cells'][:3]] for k, v in RES.items()}))
        # programs: the count of a page depends on what has loaded by then (people, animals, weather) – across the two boots it is only
        # printed; in the same boot FERN on, off (everything drawn) and on again: back on needs no program the full picture did not need
        pr = {k: [B[k]['progs'], B[k]['progOff'], B[k]['progOn2'], A[k]['progs']] for k in RES}
        print('PROGRAMME (an, aus, wieder an; vorher im ersten Start)', json.dumps(pr), flush=True)
        ck('no new shader program: FERN on again after off needs none the full picture did not need (same boot); no geometry kept twice (geometries on the graphics chip never more than before)',
           all(x[2] == x[1] for x in pr.values()) and all(v['geos'][1] <= v['geos'][0] for v in RES.values()), json.dumps([pr, {k: v['geos'] for k, v in RES.items()}]))
        # walking: the same calls except the merged doors and the saw; FERN not active on foot
        wk = {}
        for v, _ in WALK:
            a, bb = A[v]['by']['M'], B[v]['by']['M']
            rest = {k: [a.get(k, 0), bb.get(k, 0)] for k in set(a) | set(bb) if k not in ('tuer', 'saege', 'figur')}
            wk[v] = {'calls': [A[v]['M'][0], B[v]['M'][0]], 'tuer': [a.get('tuer', 0), bb.get('tuer', 0)], 'saege': [a.get('saege', 0), bb.get('saege', 0)], 'rest': rest}
        print('WALKVERGLEICH', json.dumps(wk), flush=True)
        ck('walking through the garden and in the workshop: everything but the merged doors and saw draws as before (nameless meshes within 6 calls, instanced ones within 12: people, animals and cars move on between the boots – the instanced ones come and go four at a time, 184 to 196 in five runs; what stands in a closed house one is far from is left out on foot too since „altlasten“: FERN.gehend); doors and saw fewer',
           all(all(x[1] - x[0] <= {'sonst': 6, 'inst': 12}.get(kk, 0) and (x[0] - x[1] <= {'sonst': 6, 'inst': 12}.get(kk, 0) or kk in ('bld', 'stil', 'sonst')) for kk, x in v['rest'].items()) and v['tuer'][1] <= v['tuer'][0] and v['saege'][1] <= v['saege'][0]
               for v in wk.values()), json.dumps(wk))
        on, off = [], []
        for v, js in WALK:
            E(js); steps(3)
            E("FBF.fern(true)"); steps(1); on.append(J("FBF.run()")['M'][0])
            E("FBF.fern(false)"); steps(1); off.append(J("FBF.run()")['M'][0])
            E("FBF.fern(true)"); steps(1)
        # (altlasten: walking leaves out what stands in a closed house one is far from, FERN.gehend – in the garden fewer calls, under the open lean-to the same)
        ck('on foot FERN decides nothing by the size on screen: never more calls than with it switched off at run time, in the open workshop the same (within 4: people and birds move on between the two)', all(x - y <= 4 for x, y in zip(on, off)) and abs(on[1] - off[1]) <= 4 and not J("FERN.stat()")['aktiv'], json.dumps([on, off]))
        # the cost of one decision (every entry of CULL's list measured anew)
        E("GAME.orbit(205, 40, 74, [2, -5, 1])"); steps(2); E("GAME.shot()")
        ms = J("(() => { const t = []; for (let i = 0; i < 5; i++) { FERN.S.last.set(1e9, 0, 0); const t0 = performance.now(); FERN.update(GAME.cam.position); t.push(performance.now() - t0); } return t.map(v => +v.toFixed(2)); })()")
        st = J("FERN.stat()")
        print('FERN', json.dumps(st), 'ms', ms, flush=True)
        ck('one decision is cheap (under 8 ms here in software rendering; it runs only when the view moved or every 0.4 s)', min(ms) < 8, json.dumps([ms, st]))
        # ---- the saw at work: the head runs along the track, the unit goes down – the merged parts go along
        saw = J("""(() => { const S = WORKS.machines.find(q => q.key === 'saw').state, ms = [S.head, S.unit].map(g => g.children.filter(o => o.userData.fernBuendel));
          const w = o => { o.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).toArray().map(v => +v.toFixed(3)); };
          const h0 = w(ms[0][0]), u0 = w(ms[1][0]); const s0 = S.head.position.z, y0 = S.unit.position.y;
          S.head.position.z -= 1.2; S.unit.position.y -= 0.2; const h1 = w(ms[0][0]), u1 = w(ms[1][0]); S.head.position.z = s0; S.unit.position.y = y0; S.head.updateMatrixWorld(true);
          return { merged: [ms[0].length, ms[1].length], hubs: S.wheels.every(o => o.parent === S.unit && !o.userData.fernBuendel), h0, h1, u0, u1 }; })()""")
        ck('the saw at work: its merged head and unit move with the head along the track and with the unit down; the hubs turn on their own',
           saw['merged'][0] >= 1 and saw['merged'][1] >= 1 and saw['hubs'] and abs(saw['h1'][2] - saw['h0'][2] + 1.2) < 1e-3 and abs(saw['u1'][1] - saw['u0'][1] + 0.2) < 1e-3
           and abs(saw['u1'][2] - saw['u0'][2] + 1.2) < 1e-3, json.dumps(saw))
        # ---- a thing of today chosen by a real click in the Vogelblick at 74 m
        E("KERN.scenario('gartenbau').run()"); steps(10); time.sleep(1.0); steps(4)
        E("GG.ansicht('vogel')"); steps(6)
        k = 0
        while k < 100 and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)"); k += 1
        E("GAME.orbit(205, 40, 74, [2, -5, 1])"); steps(6)
        E("FBF.fern(true)"); steps(2); E("GAME.shot()")
        # (once the thing keeps its place on the page: the picture's middle may still move after the panels opened)
        z = None
        for _ in range(30):
            z, z0 = J("FBF.ziel()"), z
            if z and z0 and z['key'] == z0['key'] and max(abs(z['at'][0] - z0['at'][0]), abs(z['at'][1] - z0['at'][1])) < 0.3: break
            steps(6); time.sleep(0.2)
        sel = None
        if z:
            pg.mouse.move(z['at'][0], z['at'][1]); steps(1)
            pg.mouse.click(z['at'][0], z['at'][1]); steps(3)
            E("new Promise(r => requestAnimationFrame(() => r()))"); steps(2)
            sel = J("GG.sel")
        ck('a thing of today is chosen by a click in the Vogelblick at 74 m – the one whose largest piece is smallest on screen, some of its pieces culled (its largest piece stays)',
           z and sel == {'art': 'heute', 'id': z['key']}, json.dumps([z, sel]))
        lib.page_shot(pg, OUT, 'klick_heute_74')
        E("GAME.shot()")
        ck('the chosen thing of today: none of its pieces culled', z and E(f"CULL.list.filter(e => e.far && e.heute && e.heute.userData.heute === {json.dumps(z['key'])}).length") == 0, json.dumps(J("FERN.stat()")))
        # ---- a door opened and closed by a click on foot, after the Vogelblick culled its small parts (the garden mode ended: on foot the
        # game's own click opens doors)
        E("window.GBAU && GBAU.exit && GBAU.exit()"); steps(4)
        E("GAME.orbit(205, 40, 74, [2, -5, 1])"); steps(2); E("GAME.shot()")
        fern74 = J("FERN.stat()")
        door = J("""(() => Object.keys(DOORS).filter(k => { const D = DOORS[k]; if (D.kind !== 'hinge' || D.gbau || !D.group) return false;
            for (let a = D.group; a; a = a.parent) if (!a.visible) return false; return Math.hypot(D.pos[0] - 2, D.pos[1] + 5) < 30; })
          .map(k => { const D = DOORS[k], m = []; D.group.traverse(o => { if (o.isMesh) m.push(!!o.userData.fernBuendel); });
            return { k, pos: D.pos, a: D.a, z: D.z, z1: D.z1, merged: m.filter(Boolean).length, meshes: m.length }; }))()""")
        # (the doors of buildings first: before an open wardrobe the figure one looks over stands in the way of the second click)
        door.sort(key=lambda d: (d['k'].startswith('schrank'), -d['merged']))

        def klick(k, wo, soll):
            # (a press of more than 0.4 s is no click for the page, game/input.js: on a slow machine it is given again)
            for _ in range(4):
                if not wo: return wo
                pg.mouse.click(wo[0], wo[1]); steps(30)
                if E(f"DOORS[{json.dumps(k)}].target") == soll: return wo
                wo = J(f"FBF.tuer({json.dumps(k)})")
            return wo
        opened = None
        for d in door[:6]:
            for side in (1, -1):
                nx, ny = -d['a'][1] * side, d['a'][0] * side
                x, y = d['pos'][0] + nx * 1.7, d['pos'][1] + ny * 1.7
                zc = d['z'] + min(1.1, (d['z1'] - d['z']) * 0.55)
                E(f"GAME.view({x}, {y}, {d['z']} + 1.62, 0, 0)")
                E(f"(() => {{ const P = GAME.P, dx = {d['pos'][0]} - {x}, dy = {d['pos'][1]} - {y}; P.yaw = Math.atan2(dx, dy) * 180 / Math.PI; P.pitch = Math.atan2({zc} - ({d['z']} + 1.62), Math.hypot(dx, dy)) * 180 / Math.PI; }})()")
                steps(3); E("GAME.shot()")
                at = J(f"FBF.tuer({json.dumps(d['k'])})")
                if not at:
                    continue
                t0 = E(f"DOORS[{json.dumps(d['k'])}].target")
                klick(d['k'], at, 1)
                t1 = J(f"[DOORS[{json.dumps(d['k'])}].target, +DOORS[{json.dumps(d['k'])}].t.toFixed(2)]")
                open(os.path.join(OUT, 'tuer_auf.jpg'), 'wb').write(base64.b64decode(E("FBF.shot('t')").split(',')[1]))
                at2 = J(f"FBF.tuer({json.dumps(d['k'])})")
                klick(d['k'], at2, 0)
                t2 = J(f"[DOORS[{json.dumps(d['k'])}].target, +DOORS[{json.dumps(d['k'])}].t.toFixed(2)]")
                opened = {'k': d['k'], 'merged': d['merged'], 'meshes': d['meshes'], 't0': t0, 'auf': t1, 'zu': t2, 'at': [at, at2]}
                break
            if opened:
                break
        print('TUER', json.dumps(opened), flush=True)
        ck('a door of today (its parts merged) opened and closed by a click on foot, after the Vogelblick', opened and opened['merged'] > 0 and opened['t0'] == 0
           and opened['auf'][0] == 1 and opened['auf'][1] > 0.9 and opened['zu'][0] == 0 and opened['zu'][1] < 0.1, json.dumps([opened, len(door), fern74]))
        print('PROGRAMME Ende', json.dumps([progs0, E("GAME.R.info.programs.length")]), flush=True)
        print('AUFRUFE_FERN ' + json.dumps({'tier': TIER, 'views': {k: {kk: v[kk] for kk in ('calls', 'shCalls', 'tris', 'programs', 'geos', 'gain', 'shGain')} for k, v in RES.items()}, 'walk': wk,
                                             'fernbuendel': FB}), flush=True)
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, repr(ex)[:300])
    ck.errors(errs)
    ck.done()

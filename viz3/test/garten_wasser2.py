# garten-wasser2: what a brook and a pond still need – checks in the browser.
#   - the shelf „Flächen & Wege“ shows the spring stone with its picture; it is staked out as an area
#   - a spring stone at a brook's first stake: a boulder on a bed of pebbles, water on its crown and round its foot, level with
#     the brook; the brook's tip no longer misses a spring, the spring's tip sizes the pump for the brook
#   - the plan's list carries exactly one pump, a hose and a basin for the brook – the spring stone's
#   - its four sizes are its classes (a real click on the size in the properties): another pump, another price
#   - the boulder stops the walker
#   - a weir step, staked across the brook: at a joint and in the middle of a piece the water above it stands higher by its fall
#     (on the garden's level ground too), the spring stone and a footbridge rise with it; the step's stones stand, its own
#     sheet of water falls at its line
#   - a brook that ends in a pond lies at the pond's level, and never below it (staked up the bank of the garden's ditch)
#   - a footbridge with stone steps: the walker crosses it, also when it is lifted; stepping stones stand out of a pond's water
#   - at a sharp bend and at a brook's mouth no bank stone of one water stands in the water of the other
#   - no new shader program; what it costs to draw
# Pictures of the scene are the canvas (lib.shot → out/garten_wasser2/*.jpg): GitHub's runners hold page screenshots back.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9085 --serve garten_wasser2
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_wasser2')
ck = lib.Checks('garten_wasser2')

HELP = """window.W2 = {
  // staked out as the handle does it (gg/gg_griff.js pflockSetze): pieces along the line, the next line starts where the last ends
  stecke(typ, pts, o) { const T = GBKAT.typ(typ), ids = []; let a = pts[0];
    for (let i = 1; i < pts.length; i++) { const st = GGGRIFFREIN.linie(a, pts[i], T.lim.w);
      for (const q of st) ids.push(GBAU.add(typ, q.x, q.y, { az: q.az, o: Object.assign({}, o || {}, { w: q.w }) }));
      a = GGGRIFFREIN.linienEnde(a, st); }
    return ids; },
  // a thing as it is drawn: its level, per material the mesh's material name, its program, triangles, the lowest and highest
  // world height of its vertices
  ding(id) { const L = GB3D.LIVE.get(id); if (!L || !L.own) return null; const ms = []; L.group.traverse(x => { if (x.isMesh) ms.push(x); });
    return { lvl: L.lvl, lvl0: L.lvl0, gz: L.gz, tris: L.tris, meshes: ms.length, x: L.it.x, y: L.it.y, first: L.B.facts.first, cols: L.B.cols.length,
      teile: L.own.map(e => { const p = e.g.attributes.position; let lo = 1e9, hi = -1e9; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + L.gz; lo = Math.min(lo, y); hi = Math.max(hi, y); }
        const me = ms.find(x => x.geometry === e.g), m = me && me.material, P = m && GAME.R.properties.get(m);
        return { m: e.m, name: m ? m.name : null, prog: P && P.currentProgram ? P.currentProgram.id : null, tris: p.count / 3, lo: +lo.toFixed(3), hi: +hi.toFixed(3), cast: !!(me && me.castShadow) }; }) }; },
  // the garden brook's own material and program
  bach() { let b = null; GAME.scene.traverse(x => { const m = x.material; if (b || !m || Array.isArray(m) || !m.normalMap || typeof m.customProgramCacheKey !== 'function' || (m.userData && m.userData.wasser)) return;
      try { if (m.customProgramCacheKey() === 'brook') b = m; } catch (e) {} });
    const P = b && GAME.R.properties.get(b); return b ? { prog: P && P.currentProgram ? P.currentProgram.id : null } : null; },
  // one picture drawn: draw calls and triangles of all passes
  kosten() { const I = GAME.R.info; GAME.shot(); I.autoReset = false; I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles, progs: I.programs.length }; I.autoReset = true; return o; },
  // the world heights (mm) of a thing's vertices of one material: [[height, number of vertices], …] from the lowest up
  hoehen(id, m) { const L = GB3D.LIVE.get(id), e = L && L.own.find(q => q.m === m); if (!e) return null; const p = e.g.attributes.position, H = new Map();
    for (let i = 0; i < p.count; i++) { const h = Math.round((p.getY(i) + L.gz) * 1000); H.set(h, (H.get(h) || 0) + 1); }
    return [...H].sort((a, b) => a[0] - b[0]); },
  // the lowest and highest vertex of the materials whose key matches
  spanne(id, re) { const L = GB3D.LIVE.get(id); let lo = 1e9, hi = -1e9; for (const e of L.own) if (new RegExp(re).test(e.m)) { const p = e.g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) + L.gz; lo = Math.min(lo, y); hi = Math.max(hi, y); } }
    return [+lo.toFixed(3), +hi.toFixed(3)]; },
  // the stones and pebbles of water a that lie in the water discs of water b (5 cm inside their rims): how many of their
  // vertices, and how many of those stand out of b's water
  imWasserVon(a, b) { const A = GB3D.LIVE.get(a), B = GB3D.LIVE.get(b), D = B.B.parts.filter(p => p.scheibe && /^w_(bach|wasser)$/.test(p.m)).map(p => [...GB3D.toSite(B.r, p.c[0], p.c[1]), p.r]);
    const zw = B.lvl + 0.05; let drin = 0, ueber = 0;
    for (const e of A.own) if (/^w_stein/.test(e.m)) { const p = e.g.attributes.position;
      for (let i = 0; i < p.count; i++) { const q = GB3D.toSite(A.r, e.base[i * 3], -e.base[i * 3 + 2]);
        if (D.some(d => Math.hypot(q[0] - d[0], q[1] - d[1]) < d[2] - 0.05)) { drin++; if (p.getY(i) + A.gz > zw - 0.02) ueber++; } } }
    return { drin, ueber }; },
  wasserMesh(id) { const L = GB3D.LIVE.get(id), e = L.own.find(q => q.m === 'w_bach'), me = L.group.children.find(x => x.geometry === e.g), uv = e.g.attributes.uv; let a = 1e9, b = -1e9;
    for (let i = 0; i < uv.count; i++) { a = Math.min(a, uv.getX(i)); b = Math.max(b, uv.getX(i)); } return { order: me.renderOrder, u: [+a.toFixed(3), +b.toFixed(3)], name: me.material.name }; },
  // The garden's ground is level; only the brook's ditch cuts into it (as viz3/test/garten_wasser.py): a – on the lawn, 5 m from
  // the ditch's bottom; b – on the bottom; c – on the bottom 4 m further along the ditch
  graben() { const tief = (x0, y0, r) => { let best = null; for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, x = x0 + Math.sin(a) * r, y = y0 + Math.cos(a) * r, z = KERN.ground(x, y);
        if (Number.isFinite(z) && (!best || z < best[2])) best = [x, y, z]; } return best; };
    let b = null; for (let x = 0; x <= 60; x += 0.25) { const z = KERN.ground(x, 6); if (Number.isFinite(z) && (!b || z < b[2])) b = [x, 6, z]; }
    if (!b || b[2] > -0.8) return null;
    for (let i = 0; i < 3; i++) { const q = tief(b[0], b[1], 0.4); if (q && q[2] < b[2] - 1e-3) b = q; }
    const c = tief(b[0], b[1], 4); if (!c || c[2] > -0.8) return null;
    const ux = (c[0] - b[0]) / 4, uy = (c[1] - b[1]) / 4;
    const a = [[b[0] - uy * 5, b[1] + ux * 5], [b[0] + uy * 5, b[1] - ux * 5]].find(p => Math.abs(KERN.ground(p[0], p[1])) < 0.02);
    return a ? { a: a.map(v => +v.toFixed(2)), b: [+b[0].toFixed(2), +b[1].toFixed(2)], c: [+c[0].toFixed(2), +c[1].toFixed(2)], zb: +b[2].toFixed(2) } : null; },
  // for the log: every program first used from now on – its material, drawn for a shadow (no scene) or not, for one of our things or not
  wache() { if (window.W2W) return 0; const R = GAME.R, o = R.renderBufferDirect, W = (window.W2W = { known: new Set(R.info.programs.map(p => p.id)), neu: [] });
    R.renderBufferDirect = function (c, sc, g, m, obj) { const r = o.apply(this, arguments);
      try { const P = R.properties.get(m), id = P && P.currentProgram ? P.currentProgram.id : null;
        if (id != null && !W.known.has(id)) { W.known.add(id); let q = obj, unser = false; const ch = []; while (q) { if (q.userData && q.userData.gbau != null) unser = true; if (ch.length < 5) ch.push(q.name || q.type); q = q.parent; }
          W.neu.push({ id, mat: m.type, schatten: !sc, unser, at: m.alphaTest || 0, inst: !!(obj && obj.isInstancedMesh), wo: ch.join(' < ') }); } } catch (e) {}
      return r; };
    return 0; },
  steh(x, y, yaw, pitch) { const P = GAME.P; if (P.mode !== 'walk') GBAU.view('walk'); P.x = x; P.y = y; P.feet = KERN.ground(x, y) || 0; P.yaw = yaw; P.body = yaw; P.pitch = pitch; P.vz = 0; GAME.setView3 && GAME.setView3(false); },
}"""

with lib.browser() as b:
    errs = []
    # (tier „mittel“: what Falko's laptop draws)
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def berater():
        # the adviser checks 120 ms after the last change (gb_modus.js changed → recheck): wait for it before reading its notes
        time.sleep(0.5)
        raf(1)
        return J("GBAU.warnings.map(w => [w.id, w.lvl, w.k, w.text, w.grund])")

    def blick(az, el, dist, x, y, z=0.3):
        E(f"GAME.orbit({az}, {el}, {dist}, [{x}, {y}, {z}])")
        steps(8)
        E("GAME.shot()")

    def druck(sel):
        # a real click; pressed through the DOM when the machine holds the page's frames back (viz3/test/garten_umbau.py)
        try:
            pg.click(sel, timeout=20000)
        except Exception as e:
            print('note pressed through the DOM', sel, repr(e)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        # ---- the shelf
        # (natur-ordnung: the waters are one group of the shelf „Wege“)
        lib.regal(pg, 'wege', 'Teich und Wasser')
        raf()
        time.sleep(1.5)
        cards = J("[...document.querySelectorAll('#ggbib .gg-card')].map(c => [c.querySelector('b').textContent, !!c.querySelector('.gg-bild img'), (c.querySelector('.gg-bild img') || {}).naturalWidth || 0, c.innerText.replace(/\\s+/g, ' ').slice(0, 90)])")
        namen = [c[0] for c in cards]
        got = [c for c in cards if c[0] == 'Quellstein']
        ck('„Teich und Wasser“ shows the spring stone after the brook, with its picture from the model and its price',
           len(got) == 1 and got[0][1] and got[0][2] == 400 and '€' in got[0][3] and 'Bachlauf' in namen and namen.index('Quellstein') > namen.index('Bachlauf'),
           json.dumps(got, ensure_ascii=False) + ' ' + json.dumps(namen, ensure_ascii=False)[:300])
        lib.page_shot(pg, OUT, 'a_regal')
        # (natur-ordnung: stepping stones are a way – the card of the ones drawn by hand, on it the button „gerade“ that stakes them out; a picture is loaded
        # when its group is open)
        lib.regal(pg, 'wege', 'Wege')
        raf()
        time.sleep(1.5)
        cards = [c for c in cards if c[0] != 'Trittsteine'] + J("[...document.querySelectorAll('#ggbib .gg-card')].filter(c => c.querySelector('b').textContent === 'Trittsteine').map(c => [c.querySelector('b').textContent, !!c.querySelector('.gg-bild img'), (c.querySelector('.gg-bild img') || {}).naturalWidth || 0, c.innerText.replace(/\\s+/g, ' ').slice(0, 90)])")
        pa = J("['quellstein', 'wasserlauf', 'teich-rund'].map(id => GGGRIFF.pflockArt({ art: 'bau', id }))")
        ck('the spring stone is staked out as an area (two corners: its size is its class), a brook as a line', pa == ['flaeche', 'linie', 'flaeche'], json.dumps(pa))
        # ---- a brook of two lines on the lawn (inside the plot: the adviser has nothing else to say there)
        P = [(-8, -9), (-4.5, -8), (-2, -5.5)]
        pts = lambda Q: json.dumps([list(q) for q in Q])
        blick(215, 34, 12, -5, -7.5)
        p0 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
        ids0 = J("GAME.R.info.programs.filter(p => !p.pavAnkunft).map(p => p.id)")
        E("W2.wache()")
        lauf = J(f"W2.stecke('wasserlauf', {pts(P)}, {{}})")
        steps(6)
        E("GG.waehle(null)")
        blick(215, 34, 12, -5, -7.5)
        k0 = J("W2.kosten()")
        tip = berater()
        fehlt = [w for w in tip if w[2] == 'bachlauf']
        ck('a brook without a spring stone: the tip of every piece says that one is missing – and that pump, hose and basin come with it',
           len(fehlt) == len(lauf) and all('ein Quellstein fehlt noch' in w[3] and 'kommen mit einem Quellstein in die Materialliste' in w[4] for w in fehlt), json.dumps([w[3][-60:] for w in fehlt], ensure_ascii=False))
        txt0 = E("GBAU.listText()")
        ck('… and the plan’s list has no pump yet', 'umpe' not in txt0 and 'Teichfolie' in txt0, txt0[:200])
        # ---- the spring stone at the first stake
        q = E(f"GBAU.add('quellstein', {P[0][0]} - 0.3, {P[0][1]} - 0.1, {{}})")
        steps(6)
        E("GG.waehle(null)")
        blick(235, 30, 5.2, P[0][0] + 0.6, P[0][1] + 0.1, 0.2)
        lib.shot(pg, OUT, 'b_quelle_am_bach')
        blick(215, 34, 12, -5, -7.5)
        k1 = J("W2.kosten()")
        lib.shot(pg, OUT, 'c_bach_mit_quelle')
        D, L0 = J(f"W2.ding({q})"), J(f"W2.ding({lauf[0]})")
        bp = J("W2.bach()")
        T = {t['m']: t for t in D['teile']}
        ck('the spring stone lies level, at the level of the brook’s first piece: bed, boulder, water – nothing follows the ground',
           all(m.startswith('w_') for m in T) and abs(D['lvl'] - L0['lvl']) < 1e-6 and abs(T['w_ufer']['lo'] - (D['lvl'] + 0.03)) < 2e-3 and abs(T['w_ufer']['hi'] - T['w_ufer']['lo']) < 1e-3,
           json.dumps([D['lvl'], L0['lvl'], T.get('w_ufer')]))
        ck('a boulder of 60 cm, two thirds of it above the pebbles; water wells on its crown and lies round its foot – the brook’s running water',
           0.3 < T['w_nass']['hi'] - D['lvl'] < 0.5 and T['w_nass']['lo'] < D['lvl'] + 0.03 and abs(T['w_bach']['hi'] - T['w_nass']['hi']) < 0.03 and T['w_bach']['lo'] < D['lvl'] + 0.06
           and T['w_bach']['name'] == 'bachwasser' and bool(bp) and T['w_bach']['prog'] == bp['prog'] and not T['w_bach']['cast'] and T['w_nass']['cast'],
           json.dumps([T.get('w_nass'), T.get('w_bach'), bp, D['first']]))
        p1 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
        ck('no new shader program; every part is drawn', p1 == p0 and all(t['prog'] is not None for t in D['teile']), json.dumps([p0, p1, [[t['m'], t['prog']] for t in D['teile']]]))
        ck('what it costs: seven draw calls of its own (one per material), under 5000 triangles', D['meshes'] <= 7 and D['tris'] < 5000 and k1['calls'] - k0['calls'] <= 16,
           json.dumps({'meshes': D['meshes'], 'tris': D['tris'], 'vorher': k0, 'nachher': k1}))
        tip = berater()
        lt = [w for w in tip if w[2] == 'bachlauf']
        qt = [w for w in tip if w[0] == q]
        ck('with the spring stone: no piece misses one any more – pump, hose and basin stand in its list',
           len(lt) == len(lauf) and all('fehlt' not in w[3] and 'stehen beim Quellstein dieses Laufs in der Materialliste' in w[4] for w in lt), json.dumps([w[3][-50:] for w in lt], ensure_ascii=False))
        ck('the spring’s note sizes the pump for this brook: 0,5 m of water ask for 4800 to 7200 litres an hour – 6000 fits; hose and basin in numbers',
           len(qt) == 1 and qt[0][1] == 'gut' and qt[0][2] == 'quellstein' and 'passt – 6000 Liter in der Stunde, nötig sind 4800 bis 7200' in qt[0][3] and 'Schlauch: 32 mm' in qt[0][4] and 'das Becken fasst 240 Liter' in qt[0][4],
           json.dumps(qt, ensure_ascii=False)[:500])
        txt = E("GBAU.listText()")
        ck('the plan’s list: exactly one pump for the whole brook, with hose, basin and stone',
           txt.lower().count('pumpe') == 1 and 'Bachlaufpumpe 6000 l/h (65 W) – 1 Stück' in txt and 'Spiralschlauch 32 mm – 10,0 m' in txt and 'Wasserbecken 240 l mit Abdeckgitter' in txt and 'Quellstein 60 cm, gebohrt' in txt,
           txt[txt.find('Quellstein'):][:420])
        # ---- its size is its class: a real click on the smallest size in the properties
        E(f"GG.waehle('bau', {q})")
        # (garten-klar: rows behind a fold-out are opened before a real click – the sizes stand on top, this only guards)
        E("window.GG && GG.falt && GG.falt.setze && (GG.falt.setze('eig:mehr', true), GG.neu())")
        raf()
        time.sleep(0.4)
        chips = J("[...document.querySelectorAll('#ggeig [data-gr]')].map(c => [c.textContent, c.dataset.gr, c.getAttribute('aria-pressed')])")
        ck('the properties offer its four sizes: allein, für ein Rinnsal, für einen Bach (chosen), für einen breiten Bach',
           [c[0] for c in chips] == ['allein', 'für ein Rinnsal', 'für einen Bach', 'für einen breiten Bach'] and [c[2] for c in chips] == ['false', 'false', 'true', 'false'], json.dumps(chips, ensure_ascii=False))
        lib.page_shot(pg, OUT, 'd_eigenschaften')
        druck('#ggeig [data-gr="1,1"]')
        steps(4)
        raf()
        tip = berater()
        qt = [w for w in tip if w[0] == q and w[2] == 'quellstein']
        txt2 = E("GBAU.listText()")
        o = J(f"GBAU.built(GBAU.state.items.find(i => i.id === {q})).o")
        ck('the smallest size at the same brook: its small pump is in the list now, and the adviser says which size the brook needs',
           o['w'] == 1 and o['d'] == 1 and 'Quellsteinpumpe 600 l/h (8 W) – 1 Stück' in txt2 and txt2.lower().count('pumpe') == 1 and len(qt) == 1 and qt[0][1] == 'hint'
           and 'die Pumpe in der Liste schafft 600' in qt[0][3] and 'Größe „für einen Bach“ wählen' in qt[0][3], json.dumps([o['w'], o['d'], qt], ensure_ascii=False)[:400])
        druck('#ggeig [data-gr="1.4,1.4"]')
        steps(4)
        E("GG.waehle(null)")
        # ---- the boulder stops the walker: from 2 m south of it straight north (yaw 0) for two seconds
        E(f"W2.steh({D['x']}, {D['y']} - 2, 0, -12)")
        steps(4)
        w0 = J("GAME.step(0.05)")
        w1 = J("GAME.step(2.0, 1)")
        ck('the boulder stops the walker (two seconds of walking towards it end before it)', w1['y'] > w0['y'] + 0.8 and w1['y'] < D['y'] - 0.3, json.dumps([w0, w1, D['y']]))
        lib.shot(pg, OUT, 'e_zu_fuss')
        # ---- alone on the lawn, in its smallest size
        allein = E("GBAU.add('quellstein', -6, -12, { o: { w: 1, d: 1 } })")
        steps(6)
        E("GG.waehle(null)")
        blick(240, 28, 4.2, -6, -12, 0.15)
        lib.shot(pg, OUT, 'f_allein')
        A = J(f"W2.ding({allein})")
        at = [w for w in berater() if w[0] == allein]
        ck('a spring stone alone: the smallest size on the level of the lawn, a boulder of 40 cm; the adviser: the water runs in a circle',
           abs(A['lvl']) < 0.02 and 0.2 < A['first'] < 0.36 and len(at) == 1 and at[0][1] == 'tipp' and '600 Liter in der Stunde, 8 W' in at[0][3] and 'Becken fasst 90 Liter' in at[0][4],
           json.dumps([A['lvl'], A['first'], at], ensure_ascii=False)[:400])
        # =================================================================================================================
        # weir step, brook into pond, footbridge, stepping stones
        E(f"GBAU.remove({allein})")
        steps(4)
        # (the cards as read from the shelf at the start)
        # (natur-ordnung: the straight stepping stones are a choice on the card of the path of stepping stones, in the shelf of the ways)
        neu = [c for c in cards if c[0] in ('Staustufe', 'Holzsteg')]
        pa = J("['staustufe', 'holzsteg', 'trittsteine'].map(id => GGGRIFF.pflockArt({ art: 'bau', id }))")
        ck('the shelf shows weir step, footbridge and stepping stones with their pictures; all three are staked out as lines',
           len(neu) == 2 and all(c[1] and c[2] == 400 for c in neu) and pa == ['linie', 'linie', 'linie'], json.dumps([neu, pa], ensure_ascii=False))
        hoch = lambda H, z: sum(n for h, n in H if abs(h - z) <= 2)                 # vertices at a height (mm)
        teil = lambda H, z: hoch(H, z) / max(1, sum(n for h, n in H))
        # ---- before any step: the brook's water lies 5 cm over the lawn, one height per piece
        H0 = [J(f"W2.hoehen({i}, 'w_bach')") for i in lauf]
        ck('before a step is set: the water of both pieces at one height, 5 cm over the lawn', all(len(H) == 1 and H[0][0] == 50 for H in H0), json.dumps(H0))
        # ---- a step at the joint of the two pieces, staked across from bank to bank
        s1 = J("W2.stecke('staustufe', [[-4.17, -8.34], [-4.87, -7.64]], {})")
        steps(6)
        E("GG.waehle(null)")
        blick(300, 24, 3.4, P[1][0], P[1][1], 0.15)
        lib.shot(pg, OUT, 'g_stufe_an_der_fuge')
        blick(110, 14, 3.2, P[1][0], P[1][1], 0.1)
        lib.shot(pg, OUT, 'h_stufe_von_unten')
        H = [J(f"W2.hoehen({i}, 'w_bach')") for i in lauf]
        ck('a weir step at the joint, 10 cm: on level ground the upper piece’s water stands a hand higher (150 mm), the lower piece’s stays (50 mm); only the half discs that reach across the step’s line differ',
           len(s1) == 1 and teil(H[0], 150) > 0.75 and teil(H[1], 50) > 0.75 and all(set(h for h, n in Hh) <= {50, 150} for Hh in H) and hoch(H[0], 50) > 0 and hoch(H[1], 150) > 0,
           json.dumps(H))
        S1 = J(f"W2.ding({s1[0]})")
        sw = J(f"W2.hoehen({s1[0]}, 'w_bach')")
        wehr = J(f"W2.spanne({s1[0]}, '^w_wehr')")
        gi = J(f"W2.hoehen({s1[0]}, 'w_gischt')")
        wm, w0 = J(f"W2.wasserMesh({s1[0]})"), J(f"W2.wasserMesh({lauf[0]})")
        ck('the step itself: its sheet of water lies at the upper height above its line and a hand lower below it, drawn after the brook’s with the brook’s own picture; its stones stand from under the lower water to over the upper; the foam lies on the lower water only',
           abs(S1['lvl'] - 0.1) < 1e-6 and set(h for h, n in sw) == {51, 151} and hoch(sw, 51) == hoch(sw, 151) and wehr[0] < 0.0 and 0.16 < wehr[1] < 0.36
           and set(h for h, n in gi) == {58} and wm['order'] == 1 and w0['order'] == 0 and wm['name'] == 'bachwasser',
           json.dumps([S1['lvl'], sw, wehr, gi, wm, w0]))
        Dq = J(f"W2.ding({q})")
        ck('the spring stone rises with its brook: it stands at the upper level now (on its mound), the boulder still stops the walker there',
           abs(Dq['lvl'] - 0.1) < 1e-6 and abs({t['m']: t for t in Dq['teile']}['w_ufer']['lo'] - 0.13) < 2e-3 and J(f"GB3D.LIVE.get({q}).B.cols[0][5]") > 0.45, json.dumps([Dq['lvl'], Dq['gz']]))
        # ---- a second step in the middle of the second piece, 15 cm
        s2 = J("W2.stecke('staustufe', [[-2.93, -7.07], [-3.57, -6.43]], { h: 0.15 })")
        steps(6)
        E("GG.waehle(null)")
        blick(300, 22, 3.4, -3.25, -6.75, 0.1)
        lib.shot(pg, OUT, 'i_stufe_mitten_im_stueck')
        blick(205, 30, 9, -5, -7.6, 0.2)
        lib.shot(pg, OUT, 'j_zwei_stufen')
        H = [J(f"W2.hoehen({i}, 'w_bach')") for i in lauf]
        ck('a second step in the middle of the lower piece, 15 cm: that piece is cut in two – 50 mm below it, 200 mm above; the upper piece stands another hand higher (300 mm); the spring at 25 cm',
           len(s2) == 1 and teil(H[1], 50) > 0.2 and teil(H[1], 200) > 0.3 and set(h for h, n in H[1]) <= {50, 200, 300} and teil(H[0], 300) > 0.75 and set(h for h, n in H[0]) <= {200, 300}
           and abs(J(f"GB3D.LIVE.get({q}).lvl") - 0.25) < 1e-6, json.dumps(H))
        tip = berater()
        st = {w[0]: w for w in tip if w[2] == 'staustufe'}
        ck('the adviser: each step with its fall, the brook’s whole fall for the pump',
           s1[0] in st and s2[0] in st and '10 cm Fall' in st[s1[0]][3] and '15 cm Fall' in st[s2[0]][3] and 'Der Lauf hat 2 Stufen mit zusammen 25 cm Fall' in st[s2[0]][3]
           and not any(w[2] == 'stufe-laengs' for w in tip) and any(w[0] == q and 'Förderhöhe: die 2 Staustufen des Laufs heben die Quelle um 25 cm' in w[4] for w in tip),
           json.dumps([st.get(s1[0], [])[3:4], st.get(s2[0], [])[3:4]], ensure_ascii=False))
        # ---- the brook runs on into a pond
        lauf3 = J(f"W2.stecke('wasserlauf', [[{P[2][0]}, {P[2][1]}], [0.2, -4.8]], {{}})")
        teich = E("GBAU.add('teich-rund', 1.4, -4.2, {})")
        steps(6)
        E("GG.waehle(null)")
        blick(330, 30, 6.5, 0.4, -4.6, 0.1)
        lib.shot(pg, OUT, 'k_muendung')
        Lt, Ll = J(f"W2.ding({teich})"), J(f"W2.ding({lauf3[0]})")
        mt = [w for w in berater() if w[2] == 'bach-muendung']
        ck('a brook that ends in a pond: its last piece lies at the pond’s level; the adviser says so at that piece, and that the pond takes what runs on',
           len(lauf3) == 1 and abs(Ll['lvl'] - Lt['lvl']) < 1e-6 and len(mt) == 1 and mt[0][0] == lauf3[0] and mt[0][1] == 'gut'
           and any(w[0] == q and 'der Teich, in den der Lauf mündet, nimmt das auf' in w[4] for w in berater()), json.dumps([Ll['lvl'], Lt['lvl'], mt], ensure_ascii=False)[:300])
        # ---- a footbridge over the upper piece (lifted with its water), one with a handrail over the lower piece
        st1 = J("W2.stecke('holzsteg', [[-5.97, -9.46], [-6.53, -7.54]], {})")
        st2 = J("W2.stecke('holzsteg', [[-1.72, -6.78], [-3.28, -5.22]], { h: 0.9 })")
        steps(6)
        E("GG.waehle(null)")
        blick(240, 22, 5.5, -6.25, -8.5, 0.4)
        lib.shot(pg, OUT, 'l_steg')
        blick(160, 22, 5.5, -2.5, -6, 0.4)
        lib.shot(pg, OUT, 'm_steg_mit_handlauf')
        B1, B2 = J(f"W2.ding({st1[0]})"), J(f"W2.ding({st2[0]})")
        ck('two footbridges, staked from bank to bank: the one over the dammed piece is lifted with its water (25 cm), the one below the steps lies on the banks; planks, beams, bearings – level, the timber throws shadows',
           len(st1) == 1 and len(st2) == 1 and abs(B1['lvl'] - 0.25) < 1e-6 and abs(B2['lvl']) < 1e-6 and all(m['m'].startswith('w_') for m in B1['teile'] + B2['teile'])
           and all(next(m for m in Bx['teile'] if m['m'] == 'w_holz')['cast'] for Bx in (B1, B2)) and B2['cols'] == 2 and B1['cols'] == 0,
           json.dumps([B1['lvl'], B2['lvl'], B1['cols'], B2['cols'], [m['m'] for m in B1['teile']]]))
        # the walker crosses the lifted bridge: from the lawn before its first end along its axis
        E("W2.steh(-5.69, -10.42, 343.7, -14)")
        steps(4)
        weg = [J("GAME.step(0.05)")] + [J("GAME.step(0.1, 1)") for _ in range(20)]
        fh = [w['feet'] for w in weg]
        ck('walking over the lifted bridge: up the stone step, over the deck half a metre above the lawn, down again on the far bank',
           fh[0] == 0 and abs(max(fh) - 0.5) < 0.02 and any(abs(f - 0.375) < 0.02 for f in fh) and fh[-1] == 0 and weg[-1]['y'] > -7.3 and abs(weg[-1]['x'] - (-6.9)) < 0.6,
           json.dumps([[w['x'], w['y'], w['feet']] for w in weg[::2]]))
        E("W2.steh(-5.3, -10.5, 320, -10)")
        steps(4)
        lib.shot(pg, OUT, 'n_zu_fuss_am_steg')
        # … and the one with the handrail: straight along it between the rails
        E("W2.steh(-1.15, -7.35, 315, -14)")
        steps(4)
        weg = [J("GAME.step(0.05)")] + [J("GAME.step(0.1, 1)") for _ in range(20)]
        fh = [w['feet'] for w in weg]
        ck('walking over the bridge with the handrail: between the rails over the deck (25 cm), onto the far bank',
           abs(max(fh) - 0.25) < 0.02 and fh[-1] == 0 and weg[-1]['x'] < -3.4 and weg[-1]['y'] > -5.1, json.dumps([[w['x'], w['y'], w['feet']] for w in weg[::2]]))
        # ---- stepping stones through the pond
        tr = J("W2.stecke('trittsteine', [[1.4, -6.5], [1.4, -1.9]], {})")
        steps(6)
        E("GG.waehle(null)")
        blick(200, 32, 6.5, 1.4, -4.2, 0.1)
        lib.shot(pg, OUT, 'o_trittsteine')
        Tr = J(f"W2.ding({tr[0]})")
        tw = J(f"W2.hoehen({teich}, 'w_wasser')")
        tops = J(f"W2.spanne({tr[0]}, '^w_stein[13]$')")
        E("W2.steh(1.4, -4.2, 0, -30)")
        steps(4)
        auf = J("GAME.step(0.1)")
        ck('stepping stones through the pond: lifted 6 cm, their tops 5 to 6 cm over the pond’s water; the walker stands on one',
           len(tr) == 1 and abs(Tr['lvl'] - (Lt['lvl'] + 0.06)) < 1e-6 and len(tw) == 1 and 40 < tops[1] * 1000 - tw[0][0] < 70 and abs(auf['feet'] - tops[1]) < 0.02,
           json.dumps([Tr['lvl'], Lt['lvl'], tw, tops, auf]))
        tip = berater()
        ck('the adviser: the footbridges’ beams, the stones’ pace and that they lead through water; nothing is said to be wrong',
           any(w[0] == st1[0] and 'Tragbalken 8/14 cm' in w[3] for w in tip) and any(w[0] == st2[0] and 'Handlauf in 90 cm Höhe' in w[3] for w in tip)
           and any(w[0] == tr[0] and 'sie führen durchs Wasser' in w[3] for w in tip) and not any(w[2] in ('steg-trocken', 'steg-kurz', 'grenze-aussen') for w in tip),
           json.dumps([[w[0], w[1], w[2]] for w in tip if w[1] != 'tipp'], ensure_ascii=False)[:400])
        txt = E("GBAU.listText()")
        ck('the list: the bridges’ timber by the piece, the steps’ stones, the stepping slabs – still one pump',
           'Steg: Tragbalken 8/14, 2,00 m' in txt and 'Steg: Handlauf' in txt and 'Feldsteine für die Staustufe' in txt and 'Trittplatten aus Naturstein, 40 bis 50 cm' in txt and txt.lower().count('pumpe') == 1,
           txt[txt.find('Holzsteg'):][:300])
        k2 = J("W2.kosten()")
        kost = {n: [J(f"W2.ding({i})")[k] for k in ('meshes', 'tris')] for n, i in (('staustufe', s1[0]), ('holzsteg', st1[0]), ('holzsteg mit handlauf', st2[0]), ('trittsteine', tr[0]))}
        ck('what they cost: a weir step 7 draw calls, a footbridge 6, stepping stones 3 – under 2500 triangles each',
           kost['staustufe'][0] <= 7 and kost['holzsteg'][0] <= 6 and kost['trittsteine'][0] <= 3 and all(v[1] < 2500 for v in kost.values()), json.dumps([kost, k2]))
        # ---- a brook with a right-angled bend; the mouth in the pond: no stone of one water stands out of the other's
        eck = J("W2.stecke('wasserlauf', [[-8, -14.5], [-5, -14.5], [-5, -17.5]], { d: 1.3 })")
        steps(6)
        E("GG.waehle(null)")
        blick(200, 40, 6.5, -5.2, -15.2, 0.1)
        lib.shot(pg, OUT, 'q_knick')
        V = [J(f"W2.imWasserVon({eck[0]}, {eck[1]})"), J(f"W2.imWasserVon({eck[1]}, {eck[0]})"), J(f"W2.imWasserVon({lauf3[0]}, {teich})"), J(f"W2.imWasserVon({teich}, {lauf3[0]})")]
        ck('a bend of 90°: the bank stones of each piece that lie in the other’s water are under it (none stands out) – and at the brook’s mouth the pond’s stones do not lie across it',
           len(eck) == 2 and V[0]['drin'] + V[1]['drin'] > 60 and V[2]['drin'] + V[3]['drin'] > 60 and all(v['ueber'] == 0 for v in V), json.dumps(V))
        p2 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
        ck('still no new shader program after all of them', p2 == p0, json.dumps([p0, p2, J("window.W2W ? W2W.neu : []")]))
        # ---- never below the pond: a brook staked from the bottom of the garden's ditch up to a pond on the lawn
        # (the picture there shows parts of the world not drawn before – their programs are new; ours must not be)
        G = J("W2.graben()")
        if ck('a line up falling ground is found: along the bottom of the ditch and up to the lawn', bool(G), json.dumps(G)):
            ax = [G['b'][0] + (G['a'][0] - G['b'][0]) * 0.86, G['b'][1] + (G['a'][1] - G['b'][1]) * 0.86]
            auf = J(f"W2.stecke('wasserlauf', {json.dumps([G['c'], G['b'], ax])}, {{ d: 0.7 }})")
            tue = E(f"GBAU.add('teich-rund', {G['a'][0]}, {G['a'][1]}, {{ o: {{ w: 2, d: 2 }} }})")
            steps(6)
            E("GG.waehle(null)")
            blick(200, 28, 12, G['b'][0], G['b'][1], 0)
            lib.shot(pg, OUT, 'p_graben_hinauf')
            LL = [J(f"GB3D.LIVE.get({i}).lvl0") for i in auf], [J(f"GB3D.LIVE.get({i}).lvl") for i in auf]
            tl = J(f"GB3D.LIVE.get({tue}).lvl")
            ck('a brook staked from the ditch up to a pond on the lawn: no piece lies below the pond – the pieces in the ditch (their own ground a metre lower) are lifted to it',
               len(auf) >= 2 and all(z >= tl - 1e-6 for z in LL[1]) and min(LL[0]) < tl - 0.5 and abs(tl) < 0.1, json.dumps([LL, tl]))
        fremd = J(f"""(() => {{ const alt = new Set({json.dumps(ids0)}), out = [];
          for (const L of GB3D.LIVE.values()) L.group.traverse(x => {{ if (!x.isMesh) return; const P = GAME.R.properties.get(x.material), id = P && P.currentProgram ? P.currentProgram.id : null;
            if (id != null && !alt.has(id)) out.push([L.it.typ, x.material.name, id]); }});
          return out; }})()""")
        ck('every one of our things draws with a program that was there before anything was set', not fremd, json.dumps(fremd)[:300])
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

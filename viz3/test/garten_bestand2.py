# garten-bestand2: the garden of today put right, part 2 – checks with a real mouse and keys.
# Falko, 10.12.2026: the model's stock is not always the real garden; he wants to put it right with a few clicks and have it kept –
# „überall als neues Heute“ (every draft, „Vorher“, the game). Since V20v a tree can be moved, since V20w a moved thing taken over.
#   - „Steht nicht (mehr)“: a tree, a small thing or a building of today that does not exist in reality – one click in its properties
#     takes it out of today, everywhere (no change of the draft); chosen as what does not stand, „Steht doch“ brings it back; undo
#   - a tree's height and crown: − / + in its properties, drawn larger from its foot, for the advisers too; quick clicks are one step
#   - „Hier steht ein Baum“: a kind from the shelf „Richtigstellen“, set with a click in the plan or the Vogelblick – stock like the
#     others (the site's list, the advisers' site, a trunk that stops the walker, shadow, felled in a draft, the leaves of the season)
#   - everything is the plan of the site's: kept in this browser at once, carried by the published plan, there after loading anew –
#     outside the garden mode too; broken values are left out; no new shader program
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9083 --serve garten_bestand2
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_bestand2')
ck = lib.Checks('garten_bestand2')

HELP = """window.RI = {
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  baum(i) { const b = GBBEST.baum(i); return b ? { x: b.x, y: b.y, xs: b.xs, ys: b.ys, r: b.r, h: b.h, h0: b.h0, r0: b.r0, weg: b.weg, richtig: b.richtig, gross: b.gross, fehlt: b.fehlt, neu: b.neu, name: b.name,
      liste: SITE.trees[i].slice(0, 5) } : null; },
  // its instances: where they stand, how wide and high they are drawn (the first: the bark of a kit tree), whether nothing is drawn, and whether every mesh that draws them has the tree's foot and top inside its bounding sphere
  inst(i) { const R = BAUMREG.get(i); if (!R) return null; const m = new THREE.Matrix4(), p = new THREE.Vector3(), b = GBBEST.baum(i); let drin = true, oben = false; const L = R.inst.map(([im, j]) => { im.getMatrixAt(j, m); const e = m.elements;
      for (const q of im.parent ? im.parent.children : RI.netze(im, j)) { if (!q.isInstancedMesh || (im.parent && q.instanceMatrix !== im.instanceMatrix) || !q.boundingSphere) continue;
        if (q.boundingSphere.distanceToPoint(p.set(e[12], e[13], e[14])) > 0.05) drin = false; if (b && q.boundingSphere.distanceToPoint(p.set(e[12], b.h * 0.85, e[14])) <= 0.05) oben = true; }
      return [Math.round(e[12] * 100) / 100, Math.round(-e[14] * 100) / 100, Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6])]; });
    drin = drin && oben;
    return { n: L.length, x: L.length ? L[0][0] : null, y: L.length ? L[0][1] : null, sx: L.length ? L[0][2] : null, sy: L.length ? L[0][3] : null, leer: L.every(q => q[2] === 0 && q[3] === 0), drin }; },
  // the box round everything that draws the tree (each instance's own geometry, where it is drawn): [x0, x1, y0 (up), y1, z0, z1] and how many instances
  kasten(i) { const R = BAUMREG.get(i); if (!R) return null; const m = new THREE.Matrix4(), B = new THREE.Box3(), b = new THREE.Box3(); for (const [im, j] of R.inst) { if (!im.geometry.boundingBox) im.geometry.computeBoundingBox();
      im.getMatrixAt(j, m); b.copy(im.geometry.boundingBox).applyMatrix4(m); B.union(b); } return { n: R.inst.length, k: [B.min.x, B.max.x, B.min.y, B.max.y, B.min.z, B.max.z].map(v => Math.round(v * 1000) / 1000) }; },
  col(i) { const R = BAUMREG.get(i), e = R && R.col != null ? GAME.COL[R.col] : null; return e ? { x: Math.round((e[0] + e[1]) * 50) / 100, y: Math.round((e[2] + e[3]) * 50) / 100, rad: Math.round((e[1] - e[0]) * 500) / 1000, aus: e[7] >= 1e8 } : null; },
  site(i) { const b = GBBEST.baum(i); const q = b && GPLAN.site().trees.find(q => Math.abs(q[0] - b.x) < 0.011 && Math.abs(q[1] - b.y) < 0.011); return q ? [q[2], q[3]] : null; },
  lager() { try { const st = JSON.parse(localStorage.getItem('pav-site') || 'null'); return st && st.heute ? st.heute : null; } catch (e) { return 'kaputt'; } },
  // free lawn in the garden: well inside the boundary, away from buildings, trees, paths and the brook
  frei() { const S = GPLAN.site(), R = GPLAN.RULES, out = []; for (let y = -34; y <= 20; y += 2) for (let x = -6; x <= 10; x += 2) {
      if (!R.inPoly(x, y, S.boundary) || R.edgeDist(x, y, S.boundary) < 4) continue;
      if (S.buildings.some(b => R.inPoly(x, y, b.foot) || R.edgeDist(x, y, b.foot) < 4)) continue;
      if (SITE.trees.some(t => Math.hypot(t[0] - x, t[1] - y) < 5) || S.brook(x, y) < 5) continue;
      if (S.paths.some(P => P.some(p => Math.hypot(p[0] - x, p[1] - y) < 2.5))) continue;
      if (GGBEST.dingBei(x, y) != null || GBBEST.dinge().some(d => Math.hypot(d.r.c[0] - x, d.r.c[1] - y) < 4)) continue;
      out.push([x, y]); } return out; },
  // v27-arten: the added trees of a kind share six meshes (bark and leaves, near, middle, far: gbau/gb_baumart.js); a tree's place is kept in one that is never drawn.
  // The meshes of its kind that draw it now:
  netze(leit, j) { GBBAUMART.jetzt(); const A = leit.instanceMatrix.array, o = j * 16, N = TREEG.children.find(q => q.name === 'Bestand: gesetzte Bäume');
    return (N ? N.children : []).filter(q => { if (!q.name.startsWith(leit.name + ', ')) return false; const B = q.instanceMatrix.array; for (let k = 0; k < q.count; k++) if (Math.abs(B[k * 16 + 12] - A[o + 12]) < 1e-3 && Math.abs(B[k * 16 + 14] - A[o + 14]) < 1e-3) return true; return false; }); },
  // an added tree: how many meshes its kind has, whether they are in the garden's tree group, how many draw it, whether those cast a shadow, the cards of its leaves that are drawn (-1: all),
  // whether it is bare, the picture on its cards, its colour
  neu(i) { const R = BAUMREG.get(i); if (!R || !R.inst.length) return null; const [leit, j] = R.inst[0], da = RI.netze(leit, j), N = TREEG.children.find(q => q.name === 'Bestand: gesetzte Bäume'),
      ms = (N ? N.children : []).filter(q => q.name.startsWith(leit.name + ', ')), laub = ms.filter(q => q.material && q.material.userData && q.material.userData.leaf), z = GBBAUMART.zustand().arten[GBBEST.baum(i).art] || {};
    return { n: ms.length, inGruppe: !!N && !leit.parent, sichtbar: da.filter(q => q.visible).length, schatten: da.every(q => q.castShadow), laub: laub.length,
      karten: laub.map(q => Number.isFinite(q.geometry.drawRange.count) ? q.geometry.drawRange.count : -1), voll: laub.map(q => q.geometry.index.count), phase: z.phase, bild: z.bild, farbe: z.farbe,
      zwilling: laub.every(q => /[(]season, village[)]$/.test(q.geometry.name || '')) }; },
  ding(k) { const H = HEUTE.get(k), d = GBBEST.dinge({ alle: true }).find(q => q.key === 'h:' + k); let aus = 0, n = 0; for (let j = H.col[0]; j < H.col[1]; j++) if (GAME.COL[j]) { n++; if (GAME.COL[j][7] >= 1e8) aus++; }
    return { sichtbar: H.root.visible, col: [n, aus], fehlt: d.fehlt, weg: d.weg, inListe: GBBEST.dinge().some(q => q.key === 'h:' + k), c: d.r.c, innen: GBBEST.inWeg(d.r.c[0], d.r.c[1]) }; },
  bau(k) { const B = BUILD[k]; return { weg: !!B.weg, sichtbar: B.root.visible, site: GPLAN.site().buildings.some(b => b.key === k), fehlt: GBBEST.fehlt(k), dx: B.dx, dy: B.dy, basis: GBBEST.basis(k), aend: GBBEST.aend(k) }; },
  // what was put right without the buildings a published plan of the site has moved (the website's own plan may be there)
  kor() { return GGBEST.liste().filter(q => q.art !== 'bau' || q.fehlt); },
  prog() { GAME.shot(); return GAME.R.info.programs.length; },
  // draw calls and triangles of a frame (the second of two: the first may carry a new shadow map)
  kosten() { const R = GAME.R; GAME.shot(); R.info.autoReset = false; R.info.reset(); GAME.shot(); const o = { calls: R.info.render.calls, tris: R.info.render.triangles }; R.info.autoReset = true; return o; },
  eig() { const e = document.querySelector('#ggeig'); return { kopf: (e.querySelector('.gg-eh b') || {}).textContent || '', klein: (e.querySelector('.gg-eh small') || {}).textContent || '', h4: [...e.querySelectorAll('h4')].map(q => q.textContent),
      kn: [...e.querySelectorAll('[data-gbest]')].map(q => q.dataset.gbest + (q.disabled ? '!' : '')), wert: Object.fromEntries([...e.querySelectorAll('[data-gbest-wert]')].map(q => [q.dataset.gbestWert, q.textContent])), text: e.textContent }; },
}"""

with lib.browser() as b:
    errs = []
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

    def landen(n=120):
        k = 0
        while k < n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1

    def sicht(v):
        E(f"GGANSICHT.geh('{v}', {{ sofort: true, ganz: true }})")
        steps(8)
        landen()
        raf(2)

    def planAuf(x, y, th=26):
        sicht('plan')
        E(f"GAME.P.tx = {x}; GAME.P.ty = {y}; GAME.P.th = Math.min(GAME.P.th, {th})")
        steps(3)
        raf(2)

    def drag(p0, p1, n=6):
        lib.erst_klick(pg, p0)
        steps(1)
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n, steps=2)
            steps(1)
        pg.mouse.up()
        steps(4)
        raf(2)

    def druck(sel):
        # a real click; pressed through the DOM when the page's compositor is held back (GitHub's machines without a graphics card)
        try:
            pg.click(sel, timeout=20000)
        except Exception as e:
            print('note pressed through the DOM', sel, repr(e)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")
        steps(4)
        raf(2)

    # v27-arten: a kind chosen in a list of the properties
    def waehl(sel, wert):
        pg.select_option(sel, wert, timeout=20000)
        steps(4)
        raf(2)

    def gruppeAuf(g):
        E("GG.bibliothek.zeige('bestand')")
        steps(2)
        raf(2)
        sel = f'#ggbib h5[data-gruppe="{g}"]'
        if E(f"(h => !!h && h.classList.contains('zu'))(document.querySelector({json.dumps(sel)}))"):
            druck(sel)

    def taste(k):
        pg.keyboard.press(k)
        steps(4)
        raf(2)

    nah = lambda a, b, tol=0.08: a is not None and b is not None and abs(a - b) <= tol

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        E("window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        N0 = E("GBBEST.N0")
        BLD0 = J("SITEPLAN.siteState().bld")
        T = J("GGBEST.baeume().map(b => ({ idx: b.idx, h: b.h, r: b.r, x: b.x, y: b.y, name: b.name, ph: SITE.trees[b.idx][5] == null ? null : SITE.trees[b.idx][5] }))")
        # (not the trees that go with a construction phase: they are hidden in the finished garden)
        gross = sorted([q for q in T if q['h'] >= 6 and q['ph'] is None], key=lambda q: -q['h'])
        t, u = gross[0], gross[1]
        i, k = t['idx'], u['idx']
        ck('the garden of today as the model has it: big trees, nothing put right, the site’s list as long as the site has trees',
           len(T) >= 3 and N0 == E("SITE.trees.length") and J("GBBEST.grundState()") == [] and J("GBBEST.grundDingState()") == {} and J("RI.lager()") is None and J("RI.kor()") == [],
           json.dumps([len(T), N0, t, u]))

        # ================= 1 „Steht nicht (mehr)“ =================
        # ---- a tree: chosen with a tap at its trunk in the plan, one click in its properties
        planAuf(u['x'], u['y'])
        p0 = J(f"RI.scr({u['x']}, {u['y']}, 0)")
        pg.mouse.click(p0[0], p0[1])
        steps(3)
        raf(2)
        e0 = J("RI.eig()")
        k0 = J(f"({{ i: RI.inst({k}), c: RI.col({k}), s: RI.site({k}), n: GPLAN.site().trees.length }})")
        ck('a tree of today chosen in the plan: its properties put it right – place („Verschieben“), height and crown (− / +), „Steht nicht (mehr)“ – and fell it in the draft',
           J("GG.sel") == {'art': 'baum', 'id': k} and e0['h4'] == ['Richtigstellen', 'In diesem Entwurf'] and e0['klein'] == 'steht heute im Garten' and k0['i']['drin']
           and all(q in e0['kn'] for q in ['zieh', 'h-', 'h+', 'r-', 'r+', 'fehlt']) and 'überall' in e0['text'] and not k0['i']['leer'] and not k0['c']['aus'] and k0['s'],
           json.dumps([e0, k0], ensure_ascii=False))
        lib.page_shot(pg, OUT, 'a_baum_eigenschaften')
        lib.until(pg, "!BODENECHT.jetzt().offen", 60)
        nb0 = E("BODENECHT.jetzt().n")
        druck('#ggeig [data-gbest="fehlt"]')
        k1 = J(f"({{ b: RI.baum({k}), i: RI.inst({k}), c: RI.col({k}), s: RI.site({k}), n: GPLAN.site().trees.length, sel: GG.sel, best: GBAU.state.best, lager: RI.lager(), garten: GGBEST.baeume().some(q => q.idx === {k}), liste: RI.kor(), bei: GGBEST.baumBei({u['x']}, {u['y']}) }})")
        e1 = J("RI.eig()")
        ck('„Steht nicht (mehr)“ on the tree: nothing of it is drawn, no trunk stops the walker, the advisers’ site has one tree less; it is no tree of the garden any more (shelf, tap in the plan); the draft is untouched; this browser’s plan of the site has it, named by its place',
           k1['b']['fehlt'] and not k1['b']['weg'] and k1['i']['leer'] and k1['c']['aus'] and k1['s'] is None and k1['n'] == k0['n'] - 1 and k1['best'] == {} and not k1['garten'] and k1['bei'] is None
           and k1['lager'] == {'baum': [[k1['b']['xs'], k1['b']['ys'], 0, 0, 0, 0, 1]]} and [q['key'] for q in k1['liste']] == [f'b:{k}'] and k1['liste'][0]['was'] == 'steht nicht (mehr)',
           json.dumps(k1, ensure_ascii=False))
        ck('it is now chosen as what does not stand: the properties say so, that it holds in every draft, „Vorher“ and the game, and offer „Steht doch“; the plan shows where the model had it',
           k1['sel'] == {'art': 'fehlt', 'id': f'b:{k}'} and e1['kopf'] == u['name'] and e1['klein'] == 'steht nicht (mehr)' and 'doch' in e1['kn'] and 'in jedem Entwurf' in e1['text']
           and E("!!document.querySelector('#topsvg .gg-best-weg.fehlt')") and E("document.querySelector('#topsvg').textContent.includes('steht nicht (mehr)')"),
           json.dumps(e1, ensure_ascii=False))
        lib.until(pg, "!BODENECHT.jetzt().offen", 60)
        ck('the ground under the trees is repainted at once: when the tree does not stand the map of the ground is worked out again, so the litter under the crown follows (garden/boden_echt.js); the worn disc in the ground waits for the reload',
           E("BODENECHT.jetzt().n") > nb0, json.dumps(J("BODENECHT.jetzt()")))
        lib.page_shot(pg, OUT, 'b_baum_steht_nicht')
        taste('Control+z')
        k2 = J(f"({{ b: RI.baum({k}), i: RI.inst({k}), c: RI.col({k}), s: RI.site({k}), sel: GG.sel, lager: RI.lager() }})")
        taste('Control+y')
        k3 = J(f"({{ b: RI.baum({k}), i: RI.inst({k}), sel: GG.sel }})")
        ck('„Rückgängig“ brings the tree back – drawn as before, its trunk, the site, nothing kept – and it is chosen as a tree again; „Wiederholen“ takes it out again',
           not k2['b']['fehlt'] and not k2['i']['leer'] and nah(k2['i']['sy'], k0['i']['sy'], 1e-4) and not k2['c']['aus'] and k2['s'] and k2['sel'] == {'art': 'baum', 'id': k} and k2['lager'] is None
           and k3['b']['fehlt'] and k3['i']['leer'] and k3['sel'] == {'art': 'fehlt', 'id': f'b:{k}'},
           json.dumps([k2, k3]))
        # everywhere: another draft, „Vorher“
        E("GG.entwurf.zeige('B')")
        steps(6)
        kB = J(f"({{ i: RI.inst({k}), c: RI.col({k}) }})")
        E("GGANSICHT.vorher(true)")
        steps(3)
        kV = J(f"({{ i: RI.inst({k}), c: RI.col({k}) }})")
        E("GGANSICHT.vorher(false)")
        steps(3)
        E("GG.entwurf.zeige('A')")
        steps(6)
        ck('it holds everywhere: draft B and „Vorher“ show the garden without that tree', kB['i']['leer'] and kB['c']['aus'] and kV['i']['leer'] and kV['c']['aus'], json.dumps([kB, kV]))
        # chosen again from the list of what was put right (what a card of it does), then „Steht doch“ with the mouse
        E(f"GGBEST.zeige('b:{k}')")
        steps(3)
        raf(2)
        druck('#ggeig [data-gbest="doch"]')
        k4 = J(f"({{ b: RI.baum({k}), i: RI.inst({k}), c: RI.col({k}), sel: GG.sel, lager: RI.lager() }})")
        ck('„Steht doch“ brings it back for good', not k4['b']['fehlt'] and not k4['i']['leer'] and not k4['c']['aus'] and k4['sel'] == {'art': 'baum', 'id': k} and k4['lager'] is None, json.dumps(k4))

        # ---- a small thing: the water tank; the white bench with its seat
        E("GG.waehle('heute', 'tank')")
        steps(3)
        raf(2)
        d0 = J("RI.ding('tank')")
        ed = J("RI.eig()")
        ck('a small thing of today has two sections: „Im Entwurf verändern“ (the draft’s) and „Richtigstellen“ (today’s: „Steht nicht (mehr)“)',
           ed['h4'] == ['Im Entwurf verändern', 'Richtigstellen'] and ed['kn'] == ['zieh', 'l', 'r', 'weg', 'fehlt'] and 'Gibt es das in echt gar nicht (mehr)?' in ed['text'], json.dumps(ed, ensure_ascii=False))
        druck('#ggeig [data-gbest="fehlt"]')
        d1 = J("({ d: RI.ding('tank'), sel: GG.sel, best: GBAU.state.best, lager: RI.lager(), e: RI.eig() })")
        E("GG.entwurf.zeige('B')")
        steps(6)
        E("GGANSICHT.vorher(true)")
        steps(3)
        dV = J("RI.ding('tank')")
        E("GGANSICHT.vorher(false)")
        steps(3)
        E("GG.entwurf.zeige('A')")
        steps(6)
        ck('„Steht nicht (mehr)“ on the water tank: its group is hidden, its colliders are off, it is no thing of today any more; kept in the plan of the site, the draft untouched; chosen as what does not stand; draft B with „Vorher“ shows the garden without it',
           d0['sichtbar'] and d0['col'][1] == 0 and not d0['fehlt'] and d0['inListe']
           and not d1['d']['sichtbar'] and d1['d']['col'][0] == d1['d']['col'][1] and d1['d']['fehlt'] and not d1['d']['weg'] and not d1['d']['inListe'] and d1['d']['innen']
           and d1['sel'] == {'art': 'fehlt', 'id': 'h:tank'} and d1['best'] == {} and d1['lager'] == {'ding': {'tank': {'dx': 0, 'dy': 0, 'da': 0, 'weg': True}}}
           and d1['e']['klein'] == 'steht nicht (mehr)' and 'doch' in d1['e']['kn'] and not dV['sichtbar'],
           json.dumps([d0, d1, dV], ensure_ascii=False))
        # the bench was put right before (V20w): that is kept while it does not stand, and it is back there with „Steht doch“
        E("SITEPLAN.applySite(Object.assign(SITEPLAN.siteState(), { heute: { ding: { tank: { weg: true }, bank: { dx: 1.5, dy: -0.5, da: 30 } } } }))")
        steps(3)
        b0 = J("RI.ding('bank')")
        E("GGBEST.stehtNicht('h:bank')")
        steps(3)
        b1 = J("({ d: RI.ding('bank'), lager: RI.lager(), basis: GBBEST.basis('h:bank') })")
        E("GGBEST.stehtNicht('h:bank', false)")
        steps(3)
        b2 = J("({ d: RI.ding('bank'), lager: RI.lager() })")
        ck('the white bench, put right before, does not stand: hidden, nothing to do at its place; where it was put right is kept and it stands there again with „Steht doch“',
           b0['sichtbar'] and not b1['d']['sichtbar'] and b1['d']['innen'] and b1['lager']['ding']['bank'] == {'dx': 1.5, 'dy': -0.5, 'da': 30, 'weg': True} and b1['basis'] == {'dx': 1.5, 'dy': -0.5, 'da': 30}
           and b2['d']['sichtbar'] and not b2['d']['innen'] and nah(b2['d']['c'][0], b0['c'][0], 0.011) and b2['lager']['ding'] == {'bank': {'dx': 1.5, 'dy': -0.5, 'da': 30}, 'tank': {'dx': 0, 'dy': 0, 'da': 0, 'weg': True}},
           json.dumps([b0, b1, b2]))
        E("GGBEST.grundZurueck('h:bank')")
        steps(3)

        # ---- a building: the greenhouse; the workshop cannot go
        E("GG.waehle('bestand', 'greenhouse')")
        steps(3)
        raf(2)
        g0 = J("RI.bau('greenhouse')")
        druck('#ggeig [data-gbest="fehlt"]')
        g1 = J("({ g: RI.bau('greenhouse'), sel: GG.sel, best: GBAU.state.best, lager: RI.lager(), bld: SITEPLAN.siteState().bld, e: RI.eig() })")
        ck('„Steht nicht (mehr)“ on the greenhouse: away like one torn down, but in the plan of the site, not in the draft; the advisers’ site has no greenhouse; chosen as what does not stand',
           not g0['weg'] and g0['site'] and g1['g']['weg'] and not g1['g']['sichtbar'] and not g1['g']['site'] and g1['g']['fehlt'] and g1['best'] == {} and g1['lager']['ding'].get('bau:greenhouse') == {'weg': True}
           and g1['bld'] == BLD0 and g1['sel'] == {'art': 'fehlt', 'id': 'greenhouse'} and g1['e']['kopf'] == 'Gewächshaus' and 'doch' in g1['e']['kn'],
           json.dumps([g0, g1], ensure_ascii=False))
        # a plan of the site that moves it while it does not stand: it stays away, and stands at the new place once it stands again
        gb = g0['basis']
        ziel = {'dx': round(gb['dx'] + 1, 2), 'dy': round(gb['dy'] + 0.5, 2), 'da': gb['da']}
        E(f"(() => {{ const st = SITEPLAN.siteState(); st.bld = Object.assign({{}}, st.bld, {{ greenhouse: {json.dumps(ziel)} }}); SITEPLAN.applySite(st); }})()")
        steps(3)
        g2 = J("RI.bau('greenhouse')")
        E("GBAU.bestand('greenhouse', { dx: 2, dy: 0 })")
        steps(3)
        g3 = J("RI.bau('greenhouse')")
        E("GBAU.bestand('greenhouse', null)")
        E("GG.waehle('fehlt', 'greenhouse')")
        steps(3)
        raf(2)
        druck('#ggeig [data-gbest="doch"]')
        g4 = J("({ g: RI.bau('greenhouse'), sel: GG.sel, lager: RI.lager(), bld: SITEPLAN.siteState().bld })")
        ck('the plan of the site moves the greenhouse while it does not stand, a draft moves it too: it stays away and the plan keeps its own place; with „Steht doch“ it stands where the plan puts it',
           g2['weg'] and g2['basis'] == ziel and g3['weg'] and g3['basis'] == ziel
           and not g4['g']['weg'] and g4['g']['sichtbar'] and g4['g']['site'] and nah(g4['g']['dx'], g0['dx'] + 1, 0.011) and g4['bld'].get('greenhouse') == ziel and g4['sel'] == {'art': 'bestand', 'id': 'greenhouse'}
           and 'bau:greenhouse' not in g4['lager']['ding'],
           json.dumps([g2, g3, g4]))
        # „Zurück zum Grundstand“ of a building: where the model has it; then as the plan of the site had it at the start
        E("GGBEST.grundZurueck('greenhouse')")
        steps(3)
        g5 = J("({ g: RI.bau('greenhouse'), bld: SITEPLAN.siteState().bld })")
        E(f"(() => {{ const st = SITEPLAN.siteState(); st.bld = {json.dumps(BLD0)}; SITEPLAN.applySite(st); }})()")
        steps(3)
        E("GG.waehle('bestand', 'werkstatt')")
        steps(2)
        raf(2)
        ew = J("RI.eig()")
        maschinen = "WPLATZ.liste().filter(e => !e.weg).length"
        m0 = E(maschinen)
        E("GGBEST.stehtNicht('werkstatt')")
        steps(2)
        w1, m1 = E("!!GBBEST.fehlt('werkstatt')"), E(maschinen)
        E("GGBEST.stehtNicht('werkstatt', false)")
        steps(2)
        w2, m2 = E("!!GBBEST.fehlt('werkstatt')"), E(maschinen)
        # (since V25 the shelter goes by itself and its machines stay: BUILD.werkstatt.nurHaus)
        ck('the workshop of today: its building can be taken out of today, its machines stay where they are; „Steht doch“ brings it back; „Zurück zum Grundstand“ had put the greenhouse where the model has it',
           'fehlt' in ew['kn'] and 'zieh' in ew['kn'] and w1 and not w2 and m0 > 2 and m1 == m0 == m2 and 'greenhouse' not in g5['bld'] and g5['g']['dx'] == 0 and g5['g']['dy'] == 0
           and J("SITEPLAN.siteState().bld") == BLD0 and nah(J("RI.bau('greenhouse')")['dx'], g0['dx'], 0.011),
           json.dumps([ew['kn'], [m0, m1, m2], [w1, w2], g5]))

        # ================= 2 the size of a tree =================
        planAuf(t['x'], t['y'])
        E(f"GG.waehle('baum', {i})")
        steps(3)
        raf(2)
        s0 = J(f"({{ b: RI.baum({i}), i: RI.inst({i}), c: RI.col({i}), s: RI.site({i}), e: RI.eig() }})")

        def schnell(sel, n):
            # n clicks with the real mouse, one right after the other (no frames in between): they are one step of „Rückgängig“
            r = J(f"(q => {{ const r = q.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})(document.querySelector({json.dumps(sel)}))")
            for _ in range(n):
                pg.mouse.click(r[0], r[1])
            steps(4)
            raf(2)

        schnell('#ggeig [data-gbest="h+"]', 3)
        s1 = J(f"({{ b: RI.baum({i}), i: RI.inst({i}), c: RI.col({i}), s: RI.site({i}), e: RI.eig(), lager: RI.lager(), best: GBAU.state.best }})")
        fh = s1['b']['h'] / s0['b']['h']
        kit = lambda h: round(min(0.28, 0.06 + h * 0.012), 3)
        ck('„Höhe +“ three times on the tallest tree: three metres higher – drawn that much higher from its foot and no wider, in the site’s list and the advisers’ site; the properties show it; kept in the plan of the site, the draft untouched',
           nah(s1['b']['h'], s0['b']['h'] + 3, 1e-6) and s1['b']['gross'] and nah(s1['i']['sy'] / s0['i']['sy'], fh, 1e-3) and nah(s1['i']['sx'] / s0['i']['sx'], 1, 1e-3) and nah(s1['i']['x'], s0['i']['x'], 0.011) and s1['i']['drin']
           and s1['b']['liste'][3] == s1['b']['h'] and s1['s'] == [s1['b']['r'], s1['b']['h']] and s1['best'] == {}
           and s1['lager'].get('baum') == [[s1['b']['xs'], s1['b']['ys'], 0, 0, s1['b']['h'], s1['b']['r']]] and s1['e']['wert']['h'].startswith(str(int(s1['b']['h']))),
           json.dumps([s0['b'], s1['b'], s0['i'], s1['i'], s1['s'], s1['lager'], s1['e']['wert']]))
        taste('Control+z')
        s3 = J(f"({{ b: RI.baum({i}), i: RI.inst({i}), lager: RI.lager() }})")
        ck('the three clicks that followed each other at once are one step: „Rückgängig“ gives the tree the size the site has – drawn as built',
           not s3['b']['gross'] and s3['b']['h'] == s0['b']['h'] and s3['b']['r'] == s0['b']['r'] and nah(s3['i']['sy'], s0['i']['sy'], 1e-5) and nah(s3['i']['sx'], s0['i']['sx'], 1e-5) and not (s3['lager'] or {}).get('baum'),
           json.dumps(s3))
        taste('Control+y')
        schnell('#ggeig [data-gbest="r+"]', 2)
        s2 = J(f"({{ b: RI.baum({i}), i: RI.inst({i}), s: RI.site({i}), e: RI.eig() }})")
        import math
        viertel = lambda r: math.floor((r + 0.25) * 4 + 0.5) / 4
        # (natur-baeume, 23.12.2026: trees lean a little now. A leaning trunk made wider on the ground grows longer by a hair – half a millimetre on
        # these 22 m; „as high as before“ is meant to 2 mm)
        ck('„Krone +“ twice: the crown is a metre wider (its radius two quarters of a metre, on the quarters) – drawn that much wider, as high as before',
           nah(s2['b']['r'], viertel(viertel(s0['b']['r'])), 1e-6) and s2['b']['r'] > s0['b']['r'] + 0.3 and nah(s2['i']['sx'] / s0['i']['sx'], s2['b']['r'] / s0['b']['r'], 1e-3) and nah(s2['i']['sy'], s1['i']['sy'], 2e-5) and s2['i']['drin'] and s2['s'] == [s2['b']['r'], s2['b']['h']],
           json.dumps([s2['b'], s2['i'], s2['e']['wert']]))
        sicht('vogel')
        E(f"GAME.orbit(215, 24, 46, [{t['x']}, {t['y']}, 7])")
        steps(6)
        raf(2)
        lib.shot(pg, OUT, 'c_baum_groesser')
        lib.page_shot(pg, OUT, 'c_baum_groesser_seite')
        E(f"GBBEST.grund([])")
        steps(3)
        lib.shot(pg, OUT, 'c_baum_wie_gebaut')
        E(f"GBBEST.baumGroesse({i}, {s2['b']['h']}, {s2['b']['r']})")
        steps(3)
        # the crown follows the height: as low as it goes, the crown stays in the tree's shape; the trunk of a kit tree gets thinner
        E(f"GBBEST.baumGroesse({i}, 6, null)")
        steps(3)
        raf(2)
        E("GG.neu()")
        raf(2)
        s4 = J(f"({{ b: RI.baum({i}), i: RI.inst({i}), c: RI.col({i}), band: GBBEST.baumBand({i}), e: RI.eig() }})")
        ck('made much lower, the crown goes along as far as the tree’s shape asks (the − of the crown stops there); a kit tree’s trunk is as thick as its height asks',
           s4['b']['h'] == 6 and s4['b']['r'] <= s4['band']['r'][1] + 1e-6 and s4['b']['r'] < s0['b']['r'] and nah(s4['i']['sy'] / s0['i']['sy'], 6 / s0['b']['h'], 1e-3) and s4['i']['drin']
           and (s0['c']['rad'] != kit(s0['b']['h']) or s4['c']['rad'] == kit(6)) and ('r+!' in s4['e']['kn']) != ('r-!' in s4['e']['kn']),
           json.dumps([s4['b'], s4['i'], s4['c'], s0['c'], s4['band'], s4['e']['kn']]))
        E(f"GGBEST.richte({i}, {{ dx: 2, dy: 1 }})")
        steps(3)
        raf(2)
        e5 = J("RI.eig()")
        druck('#ggeig [data-gbest="zur"]')
        s5 = J(f"({{ b: RI.baum({i}), i: RI.inst({i}), c: RI.col({i}), lager: RI.lager() }})")
        ck('moved as well: „Zurück zum Grundstand“ gives it the place and the size the site has',
           'zur' in e5['kn'] and not s5['b']['gross'] and not s5['b']['richtig'] and nah(s5['i']['sy'], s0['i']['sy'], 1e-5) and nah(s5['i']['x'], s0['i']['x'], 0.011) and s5['c']['rad'] == s0['c']['rad'] and not (s5['lager'] or {}).get('baum'),
           json.dumps(s5))

        # ---- an old apple tree: a model of several parts with a crown of leaf cards over it – all of it grows from the foot
        ap = [q for q in T if q['name'] == 'Apfelbaum' and q['ph'] is None]
        if ap:
            ai = ap[0]['idx']
            m0 = J(f"({{ k: RI.kasten({ai}), b: RI.baum({ai}), c: RI.col({ai}) }})")
            E(f"GBBEST.baumGroesse({ai}, {m0['b']['h'] + 2}, {round(m0['b']['r'] * 1.2, 2)})")
            steps(3)
            m1 = J(f"({{ k: RI.kasten({ai}), b: RI.baum({ai}), c: RI.col({ai}) }})")
            E(f"GBBEST.baumGroesse({ai}, null, null)")
            steps(3)
            m2 = J(f"RI.kasten({ai})")
            fh, fw = m1['b']['h'] / m0['b']['h'], m1['b']['r'] / m0['b']['r']
            k0, k1, fx, fz = m0['k']['k'], m1['k']['k'], m0['b']['x'], -m0['b']['y']
            ck('an old apple tree (a model with a crown of leaves over its boughs) made 2 m higher and a fifth wider: every part grows from its foot – the box round all of them is that much higher and wider, the ground stays the ground; as the site has it again, it is drawn as built',
               m0['k']['n'] >= 2 and m1['k']['n'] == m0['k']['n'] and nah(k1[3], k0[3] * fh, 0.02) and nah(k1[2], k0[2] * fh, 0.02)
               and nah(k1[0] - fx, (k0[0] - fx) * fw, 0.02) and nah(k1[1] - fx, (k0[1] - fx) * fw, 0.02) and nah(k1[4] - fz, (k0[4] - fz) * fw, 0.02) and nah(k1[5] - fz, (k0[5] - fz) * fw, 0.02)
               and m1['c']['rad'] == m0['c']['rad'] and m2['k'] == k0,
               json.dumps([m0, m1, m2, fh, fw]))
        else:
            ck('an old apple tree of today is in the garden', False, json.dumps([q['name'] for q in T]))

        # ================= 3 „Hier steht ein Baum“ =================
        F = J("RI.frei()")
        weit = lambda p, L: all(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 >= 8 for q in L)
        f1 = F[0]
        ARTEN = J("Object.values(GBBESTREIN.ARTEN).map(A => A.name)")
        f2 = next((p for p in F if weit(p, [f1])), F[len(F) // 2])
        f3 = next((p for p in F if weit(p, [f1, f2])), F[-1])
        pg.wait_for_function('window.GBBILD && GBBILD.bereit', timeout=30000)
        r0 = J("GGBEST.regal().map(e => [e.name, e.zeile, e.gruppe, e.art || '', /gbau\\/bilder\\/[a-z]+-[a-z0-9-]+\\.jpg$|^data:image\\/svg|^<svg/.test(e.bild || '')])")
        # (v27-arten: forty-six kinds instead of five, each with a picture – the planner's or its outline)
        ck('the entries for the shelf „Bestand“ (GGBEST.regal): every kind of tree and shrub there is, each with a picture, and what was put right (the water tank that does not stand, with its own picture)',
           len(ARTEN) >= 40 and [q[0] for q in r0[:len(ARTEN)]] == ARTEN and all(q[2] == 'Hier steht ein Baum' and q[3] == 'heutebaum' and q[1] and q[4] for q in r0[:len(ARTEN)])
           and ['Wassertank', 'steht nicht (mehr)', 'Richtiggestellt', 'richtig', True] in r0[len(ARTEN):] and len(F) >= 3,
           json.dumps([r0, len(F), f1, f2, f3], ensure_ascii=False))
        planAuf(f1[0], f1[1])
        # a tree of today chosen: „Fehlt im Modell ein Baum? Baum ergänzen …“ shows the kinds; „Erle“ is armed
        E(f"GG.waehle('baum', {i})")
        steps(3)
        raf(2)
        druck('#ggeig [data-gbest="arten"]')
        arten = J("[...document.querySelectorAll('#ggeig [data-gbest-setz] option')].filter(o => o.value).map(o => o.textContent)")
        waehl('#ggeig [data-gbest-setz]', 'alder')
        a0 = J("({ arm: GG.armiert, hin: document.querySelector('#gghin').textContent, n: SITE.trees.length, arten: " + json.dumps(arten) + " })")
        lib.page_shot(pg, OUT, 'd_baum_setzen')
        prog0 = E("RI.prog()")
        q1 = J(f"RI.scr({f1[0]}, {f1[1]}, 0)")
        pg.mouse.click(q1[0], q1[1])
        steps(4)
        raf(2)
        n1 = N0
        # v27-arten: the kind stays in the hand (the next click sets the next one), nothing is chosen; Esc puts it away, then the tree is chosen with a click like any other
        hand = J("({ arm: GG.armiert, sel: GG.sel })")
        taste('Escape')
        E(f"GG.waehle('baum', {n1})")
        steps(3)
        raf(2)
        a1 = J(f"({{ b: RI.baum({n1}), i: RI.inst({n1}), c: RI.col({n1}), s: RI.site({n1}), m: RI.neu({n1}), sel: GG.sel, arm: GG.armiert, n: SITE.trees.length, best: GBAU.state.best, lager: RI.lager(), garten: GGBEST.baeume().some(q => q.idx === {n1}), e: RI.eig(), prog: RI.prog() }})")
        ck('„Baum ergänzen …“ in a tree’s properties offers every kind; „Erle“ taken is armed, the line under the bar says how large it will be and what a click does',
           sorted(a0['arten']) == sorted(ARTEN) and a0['arm'] == {'art': 'heutebaum', 'id': 'alder'} and a0['hin'].startswith('Erle, groß: 14 m hoch') and 'Klick setzt den Baum' in a0['hin'] and 'Mausrad' in a0['hin'],
           json.dumps(a0, ensure_ascii=False))
        ck('a click in the plan sets the alder: the site’s next tree, where the pointer was, as large as an alder is – drawn by meshes of the garden’s tree group that cast shadows (three levels of bark and crown, one of each showing), with a trunk that stops the walker, in the advisers’ site, a tree of the garden; kept in the plan of the site, the draft untouched; nothing is armed any more and the new tree is chosen',
           a1['b'] and a1['b']['neu'] and a1['b']['name'] == 'Erle' and nah(a1['b']['x'], f1[0], 0.35) and nah(a1['b']['y'], f1[1], 0.35) and a1['b']['h'] == 14 and a1['n'] == a0['n'] + 1 == N0 + 1
           and a1['i']['n'] == 1 and nah(a1['i']['x'], a1['b']['x'], 0.011) and a1['i']['drin'] and a1['m']['n'] == 6 and a1['m']['inGruppe'] and a1['m']['sichtbar'] == 2 and a1['m']['schatten'] and a1['m']['laub'] == 3 and a1['m']['zwilling']
           and a1['c'] and nah(a1['c']['x'], a1['b']['x'], 0.011) and not a1['c']['aus'] and a1['s'] == [a1['b']['r'], 14] and a1['garten'] and a1['best'] == {}
           and a1['lager'].get('baum') == [['neu', 0, a1['b']['x'], a1['b']['y'], 'alder', 14, a1['b']['r']]] and hand['arm'] == {'art': 'heutebaum', 'id': 'alder'} and hand['sel'] is None and a1['arm'] is None and a1['sel'] == {'art': 'baum', 'id': n1}
           and a1['e']['klein'] == 'von dir ergänzt' and 'entf' in a1['e']['kn'] and 'fehlt' not in a1['e']['kn'],
           json.dumps([hand, a1], ensure_ascii=False))
        ck('no new shader program for the added tree (the same picture of the plan before and after)', a1['prog'] <= prog0, json.dumps([prog0, a1['prog']]))
        # ---- dragged in the plan, pushed with the arrow keys, made higher
        bx, by = a1['b']['x'], a1['b']['y']
        q0 = J(f"RI.scr({bx}, {by}, 0)")
        q2 = J(f"RI.scr({bx + 1.5}, {by + 1}, 0)")
        drag(q0, q2, 6)
        a2 = J(f"({{ b: RI.baum({n1}), i: RI.inst({n1}), c: RI.col({n1}), lager: RI.lager() }})")
        taste('ArrowRight')
        druck('#ggeig [data-gbest="h+"]')
        a3 = J(f"({{ b: RI.baum({n1}), i: RI.inst({n1}), s: RI.site({n1}), lager: RI.lager() }})")
        ck('the added tree follows a drag in the plan and the arrow keys like the others, and „Höhe +“ makes it a metre higher – its place and size are its entry in the plan of the site',
           nah(a2['b']['x'] - bx, 1.5, 0.3) and nah(a2['b']['y'] - by, 1, 0.3) and nah(a2['i']['x'], a2['b']['x'], 0.011) and nah(a2['c']['x'], a2['b']['x'], 0.011)
           and nah(a3['b']['x'] - a2['b']['x'], 0.1, 0.011) and a3['b']['h'] == 15 and nah(a3['i']['sy'] / a2['i']['sy'], 15 / 14, 1e-3) and a3['s'] == [a3['b']['r'], 15]
           and a3['lager']['baum'] == [['neu', 0, a3['b']['x'], a3['b']['y'], 'alder', 15, a3['b']['r']]],
           json.dumps([a2, a3]))
        # ---- the kind is changed: the properties offer the other kinds, one click changes the kind
        aw = J("(s => ({ ist: s.value, arten: [...s.options].map(o => o.textContent) }))(document.querySelector('#ggeig [data-gbest-artsel]'))")
        ck('the properties of the added tree say what it is, the alder, and offer every other kind',
           aw['ist'] == 'alder' and sorted(aw['arten']) == sorted(ARTEN), json.dumps(aw, ensure_ascii=False))
        ar = J(f"RI.baum({n1})")
        prog3 = E("RI.prog()")
        E(f"GGBEST.artWandeln({n1}, 'spruce')")
        steps(3)
        t0 = J(f"({{ b: RI.baum({n1}), m: RI.neu({n1}), c: RI.col({n1}), s: RI.site({n1}), band: GBBEST.baumBand({n1}), lager: RI.lager().baum, site: SITE.trees[{n1}], prog: RI.prog() }})")
        ck('an added tree changes its kind: the spruce stands where the alder stood, as high as before, its crown in the band of the spruce at that height, its meshes rebuilt, its trunk, its entry in the plan of the site – no new shader program',
           t0['b'] and t0['b']['name'] == 'Fichte' and t0['b']['h'] == ar['h'] == 15
           and t0['band']['r'][0] - 1e-6 <= t0['b']['r'] <= t0['band']['r'][1] + 1e-6
           and t0['m']['n'] == 6 and t0['m']['inGruppe'] and t0['s'] == [t0['b']['r'], 15] and not t0['c']['aus'] and t0['site'][4] == 'spruce'
           and t0['lager'][0] == ['neu', 0, t0['b']['x'], t0['b']['y'], 'spruce', 15, t0['b']['r']] and t0['prog'] <= prog3,
           json.dumps([ar, t0, prog3], ensure_ascii=False))
        taste('Control+z')
        t1 = J(f"({{ b: RI.baum({n1}), lager: RI.lager().baum }})")
        taste('Control+y')
        taste('Control+z')
        t3 = J(f"({{ b: RI.baum({n1}), lager: RI.lager().baum }})")
        ck('„Rückgängig“ takes the kind back (the alder, as high and as wide as before, in the same place), and after „Wiederholen“ it is taken back for the rest of the test',
           t1['b'] and t1['b']['name'] == 'Erle' and t1['b']['h'] == ar['h'] and t1['b']['r'] == ar['r']
           and t1['lager'][0] == ['neu', 0, ar['x'], ar['y'], 'alder', ar['h'], ar['r']]
           and t3['b']['name'] == 'Erle' and t3['b']['h'] == ar['h'] and t3['b']['r'] == ar['r'] and t3['lager'][0] == t1['lager'][0],
           json.dumps([t1, t3], ensure_ascii=False))
        # ---- felled in the draft: only there
        druck('#ggeig [data-gbaum="weg"]')
        w1 = J(f"({{ i: RI.inst({n1}), c: RI.col({n1}), best: GBAU.state.best, s: RI.site({n1}) }})")
        # a kind change of a felled added tree: the garden of today gets the new kind, the draft keeps its felling
        waehl('#ggeig [data-gbest-artsel]', 'spruce')
        steps(3)
        fx = J(f"({{ b: RI.baum({n1}), i: RI.inst({n1}), c: RI.col({n1}), best: GBAU.state.best, lager: RI.lager().baum }})")
        ck('a felled added tree changes its kind in the garden of today and stays felled in this draft: the new kind with a valid crown in the stored list, the felling of the draft untouched, the tree hidden here',
           w1['i']['leer'] and fx['b'] and fx['b']['name'] == 'Fichte' and fx['b']['weg'] and fx['best'] == {'baeume': [n1]}
           and fx['c']['aus'] and fx['i']['leer'] and fx['lager'][0] == ['neu', 0, fx['b']['x'], fx['b']['y'], 'spruce', fx['b']['h'], fx['b']['r']],
           json.dumps([w1, fx], ensure_ascii=False))
        E(f"GGBEST.artWandeln({n1}, 'alder')")
        steps(3)
        E("GG.entwurf.zeige('B')")
        steps(6)
        w2 = J(f"({{ i: RI.inst({n1}), c: RI.col({n1}), s: RI.site({n1}) }})")
        E("GG.entwurf.zeige('A')")
        steps(6)
        E("GGANSICHT.vorher(true)")
        steps(3)
        w3 = J(f"RI.inst({n1})")
        E("GGANSICHT.vorher(false)")
        steps(3)
        E(f"GBAU.baum({n1}, false)")
        steps(3)
        ck('it can be felled in a draft like the other trees of today: gone in this draft, standing in draft B and in „Vorher“',
           w1['i']['leer'] and w1['c']['aus'] and w1['best'] == {'baeume': [n1]} and w1['s'] is None and not w2['i']['leer'] and not w2['c']['aus'] and w2['s'] and not w3['leer'], json.dumps([w1, w2, w3]))
        # ---- the Vogelblick: a birch set with a click on the ground
        sicht('vogel')
        E(f"GAME.orbit(200, 48, 34, [{f2[0]}, {f2[1]}, 1])")
        steps(6)
        raf(2)
        prog1 = E("RI.prog()")
        # (v27-menue: the kinds – some forty-five now – are one card of the group „Bäume von heute“, open at once, in parts; the broadleaf trees are the first part)
        gruppeAuf('Bäume von heute')
        druck('#ggbib [data-teil="laub"]')
        bk = J("[...document.querySelectorAll('#ggbib .gg-arten .gg-art')].map(c => [c.getAttribute('aria-label'), !!c.querySelector('.gg-bild img, .gg-bild svg')])")
        druck('#ggbib .gg-arten .gg-art[aria-label="Laubbaum"]')
        bArm = J("GG.armiert")
        E("GG.arm(null)")
        ck('the shelf „Heute“ has one card for a tree that stands already, its kinds open, each with a picture; a click on „Laubbaum“ arms it',
           len(bk) >= 3 and all(q[1] for q in bk) and {'Laubbaum', 'Weide'} & {q[0] for q in bk} and bArm == {'art': 'heutebaum', 'id': 'tree'}, json.dumps([bk, bArm], ensure_ascii=False))
        E(f"GG.waehle('baum', {n1})")
        steps(3)
        raf(2)
        druck('#ggeig [data-gbest="arten"]')
        waehl('#ggeig [data-gbest-setz]', 'birch')
        v0 = J(f"RI.scr({f2[0]}, {f2[1]}, 0)")
        pg.mouse.click(v0[0], v0[1])
        steps(4)
        raf(2)
        n2 = N0 + 1
        taste('Escape')
        v1 = J(f"({{ b: RI.baum({n2}), m: RI.neu({n2}), c: RI.col({n2}), sel: GG.sel, arm: GG.armiert, n: SITE.trees.length, prog: RI.prog(), lager: RI.lager() }})")
        ck('a click on the ground in the Vogelblick sets the birch there: the site’s next tree, drawn, with a trunk; Esc puts the kind away; no new shader program',
           v1['b'] and v1['b']['name'] == 'Birke' and nah(v1['b']['x'], f2[0], 0.6) and nah(v1['b']['y'], f2[1], 0.6) and v1['m']['n'] == 6 and v1['m']['sichtbar'] == 2 and not v1['c']['aus']
           and v1['arm'] is None and v1['n'] == N0 + 2 and v1['prog'] <= prog1 and len(v1['lager']['baum']) == 2,
           json.dumps(v1, ensure_ascii=False))
        lib.shot(pg, OUT, 'e_birke_im_vogelblick')
        lib.page_shot(pg, OUT, 'e_birke_im_vogelblick_seite')
        E(f"GAME.orbit(200, 20, 30, [{a3['b']['x']}, {a3['b']['y']}, 6])")
        steps(6)
        raf(2)
        lib.shot(pg, OUT, 'f_erle_von_nah')
        lib.page_shot(pg, OUT, 'f_erle_von_nah_seite')
        # a click on the added tree in the Vogelblick chooses it (its meshes are known) – from steeply above, into its crown
        E("GG.waehle(null)")
        E(f"GAME.orbit(200, 62, 36, [{a3['b']['x']}, {a3['b']['y']}, 3])")
        steps(6)
        raf(2)
        st = J(f"RI.scr({a3['b']['x']}, {a3['b']['y']}, 6)")
        pg.mouse.click(st[0], st[1])
        steps(3)
        raf(2)
        time.sleep(0.1)
        steps(2)
        ck('a click on the alder in the Vogelblick chooses it', J("GG.sel") == {'art': 'baum', 'id': n1}, json.dumps(J("GG.sel")))
        # ---- v27-arten: at the neighbours' too (one step, taken back again) – not on a building, not beyond 400 m
        E("GG.arm('heutebaum', 'apple')")
        o3 = J("[GGBEST.setzeBaum([-44, -8]), SITE.trees.length, GBBEST.baum(SITE.trees.length - 1)]")
        taste('Control+z')
        o1 = E("GGBEST.setzeBaum([420, 0])")
        o2 = E("(() => { const b = GPLAN.site().buildings.find(q => q.key === 'bungalow') || GPLAN.site().buildings[0], c = b.foot.reduce((s, p) => [s[0] + p[0] / b.foot.length, s[1] + p[1] / b.foot.length], [0, 0]); return GGBEST.setzeBaum(c); })()")
        E("GG.arm(null)")
        steps(2)
        ck('beyond the garden, on the neighbour’s meadow, a tree of today is set, too; 420 m away and on a building none', o3[0] is True and o3[1] == N0 + 3 and nah(o3[2]['x'], -44, 0.1) and nah(o3[2]['y'], -8, 0.1)
           and o1 is False and o2 is False and E("SITE.trees.length") == N0 + 2, json.dumps([o1, o2, o3]))
        # ---- the leaves of the season: bare in winter, back in summer; the conifer keeps its needles
        E(f"GAME.orbit(200, 40, 40, [{f3[0]}, {f3[1]}, 4])")
        steps(6)
        prog2 = E("RI.prog()")
        E("GG.arm('heutebaum', 'spruce')")
        E(f"GGBEST.setzeBaum([{f3[0]}, {f3[1]}])")
        steps(3)
        n3 = N0 + 2
        l0 = J(f"({{ erle: RI.neu({n1}), birke: RI.neu({n2}), fichte: RI.neu({n3}), prog: RI.prog(), zeit: LAUBJAHR.jetzt().doy }})")
        lib.shot(pg, OUT, 'g_fichte')
        lib.page_shot(pg, OUT, 'g_fichte_seite')
        # ---- what the three added trees cost in a frame of the Vogelblick (all three in view): with them, without them, with them again
        mx, my = (f1[0] + f2[0] + f3[0]) / 3, (f1[1] + f2[1] + f3[1]) / 3
        E(f"GAME.orbit(200, 42, 70, [{mx}, {my}, 3])")
        steps(6)
        c1 = J("RI.kosten()")
        E("window.__L = GBBEST.grundState(); GBBEST.grund(window.__L.filter(e => e[0] !== 'neu'))")
        steps(3)
        c0 = J("RI.kosten()")
        E("GBBEST.grund(window.__L)")
        steps(3)
        c2 = J(f"({{ k: RI.kosten(), m: RI.neu({n1}), n: SITE.trees.length }})")
        print('cost of three added trees in a frame of the Vogelblick:', json.dumps({'with': c1, 'without': c0, 'again': c2['k']}), flush=True)
        ck('three added trees cost a few draw calls and the triangles of three trees in a frame – no more; taken out and laid on again they are drawn as before',
           0 < c1['calls'] - c0['calls'] <= 24 and 0 < c1['tris'] - c0['tris'] < 600000
           # (the rest of the picture moves a little from frame to frame – a call or a few triangles)
           and abs(c2['k']['calls'] - c1['calls']) <= 2 and abs(c2['k']['tris'] - c1['tris']) < 2000 and c2['m']['n'] == 6 and c2['n'] == N0 + 3, json.dumps([c0, c1, c2]))
        E("GGSONNE.jahreszeit('winter')")
        steps(16)
        raf(2)
        l1 = J(f"({{ erle: RI.neu({n1}), birke: RI.neu({n2}), fichte: RI.neu({n3}), zeit: LAUBJAHR.jetzt().doy, alt: LAUBJAHR.blatt('alder').karten }})")
        E(f"GAME.orbit(200, 30, 40, [{a3['b']['x']}, {a3['b']['y']}, 5])")
        steps(6)
        raf(2)
        lib.shot(pg, OUT, 'h_winter')
        lib.page_shot(pg, OUT, 'h_winter_seite')
        E("GGSONNE.jahreszeit('sommer')")
        steps(16)
        raf(2)
        l2 = J(f"({{ erle: RI.neu({n1}), birke: RI.neu({n2}), fichte: RI.neu({n3}), zeit: LAUBJAHR.jetzt().doy, geteilt: ['alder', 'aspen'].map(k => LAUBJAHR.blatt(k).geteilt.karten) }})")
        # (v27-arten: bare trees show their twigs like the garden's own – a part of the cards with the picture of twigs, no leaf)
        reisig = lambda q: q['phase'] == 'kahl' and q['bild'] == 'laub_reisig' and all(0 < c < v for c, v in zip(q['karten'], q['voll']))
        ck('the added trees wear the season like the garden’s own: in winter the alder and the birch are bare twigs, in summer all their leaves are there again; the spruce keeps its needles; the shared leaf cards of the kinds are not touched',
           all(c == -1 for c in l0['erle']['karten']) and reisig(l1['erle']) and reisig(l1['birke']) and all(c == -1 for c in l1['fichte']['karten'])
           and all(c == -1 for c in l2['erle']['karten']) and all(c == -1 for c in l2['birke']['karten']) and l0['zeit'] != l1['zeit'] and l0['erle']['zwilling'] and l0['birke']['zwilling']
           and l2['geteilt'] == [True, True],
           json.dumps([l0, l1, l2]))
        ck('the spruce – a kind the garden has no kit tree of – brings no new shader program either', l0['prog'] <= prog2, json.dumps([prog2, l0['prog']]))
        # ---- taken out again; its number is not given again
        E(f"GG.waehle('baum', {n3})")
        steps(2)
        raf(2)
        druck('#ggeig [data-gbest="entf"]')
        x1 = J(f"({{ b: RI.baum({n3}), reg: BAUMREG.has({n3}), n: SITE.trees.length, sel: GG.sel, lager: RI.lager().baum, gruppe: TREEG.children.length }})")
        E("GG.arm('heutebaum', 'apple')")
        E(f"GGBEST.setzeBaum([{f3[0]}, {f3[1]}])")
        steps(3)
        E("GG.arm(null)")
        x2 = J(f"({{ n: SITE.trees.length, platz: SITE.trees[{n3}], b: RI.baum({n3 + 1}), lager: RI.lager().baum }})")
        taste('Control+z')
        x3 = J(f"({{ n: SITE.trees.length, lager: RI.lager().baum }})")
        taste('Control+z')
        x4 = J(f"({{ b: RI.baum({n3}), m: RI.neu({n3}), c: RI.col({n3}), n: SITE.trees.length, lager: RI.lager().baum }})")
        ck('„Wieder entfernen“ takes the spruce out of today: no tree, no meshes, the site’s list is shorter; the next tree set gets a new number (the old place in the list is a place holder far away); „Rückgängig“ twice: the apple tree is gone, the spruce stands again',
           x1['b'] is None and not x1['reg'] and x1['n'] == N0 + 2 and x1['sel'] is None and x1['lager'][-1] == ['nr', 3] and len(x1['lager']) == 3
           and x2['n'] == N0 + 4 and x2['platz'][0] > 1e5 and x2['b'] and x2['b']['name'] == 'Apfelbaum' and x2['lager'][-1][:2] == ['neu', 3]
           and x3['n'] == N0 + 2 and x3['lager'][-1] == ['nr', 3] and x4['b'] and x4['b']['name'] == 'Fichte' and x4['m']['n'] == 6 and not x4['c']['aus'] and x4['n'] == N0 + 3 and len(x4['lager']) == 3,
           json.dumps([x1, x2, x3, x4], ensure_ascii=False))

        # ================= 4 the list, the published plan, loaded anew =================
        E(f"GGBEST.stehtNicht('b:{k}')")
        E(f"GBBEST.baumGroesse({i}, {s0['b']['h'] + 2}, null)")
        E("SITEPLAN.sichere()")
        steps(3)
        L = J("RI.kor().map(q => [q.key, q.name, q.was])")
        rg = J("GGBEST.regal().filter(e => e.gruppe === 'Richtiggestellt').length")
        nL = E("GGBEST.liste().length")
        ck('the list of what was put right: the water tank and the tree that do not stand, the tree made higher, the three trees added – each an entry for the shelf',
           ['h:tank', 'Wassertank', 'steht nicht (mehr)'] in L and [f'b:{k}', u['name'], 'steht nicht (mehr)'] in L and any(q[0] == f'b:{i}' and 'm hoch' in q[2] for q in L)
           and [q[0] for q in L if q[2].startswith('ergänzt')] == [f'b:{n1}', f'b:{n2}', f'b:{n3}'] and len(L) == 6 and rg == nL,
           json.dumps([L, rg], ensure_ascii=False))
        # the group „Richtiggestellt“ of the shelf „Bestand“: a card chooses what it names
        gruppeAuf('Richtiggestellt')
        rk = J("[...document.querySelectorAll('#ggbib h5[data-gruppe=\"Richtiggestellt\"] + .gg-grid .gg-card')].length")
        lib.page_shot(pg, OUT, 'i_regal_bestand_richtiggestellt')
        druck('#ggbib .gg-card[title^="Wassertank – steht nicht"]')
        c1 = J("GG.sel")
        druck('#ggbib .gg-card[title^="Erle – ergänzt"]')
        c2 = J("GG.sel")
        ck('the shelf „Bestand“ lists what was put right as cards of the group „Richtiggestellt“; a card chooses what it names: the tank as what does not stand, the alder as a tree',
           rk == nL and c1 == {'art': 'fehlt', 'id': 'h:tank'} and c2 == {'art': 'baum', 'id': n1}, json.dumps([rk, nL, c1, c2]))
        # the plan to publish carries it all; a plan without any puts everything back, the published one brings it again; one from before leaves it
        pl = J("SITEPLAN.fullState()")
        soll = J(f"({{ k: RI.baum({k}), i: RI.baum({i}), a: RI.baum({n1}), v: RI.baum({n2}), f: RI.baum({n3}), tank: RI.ding('tank').fehlt, liste: GBBEST.grundState(), ding: GBBEST.grundDingState(), n: SITE.trees.length }})")
        E("SITEPLAN.applyFull({ v: 1, hv: 1, ts: 5, site: { v: 1, bld: {}, fences: null } })")
        steps(4)
        p1 = J(f"({{ k: RI.baum({k}), i: RI.baum({i}), a: RI.baum({n1}), tank: RI.ding('tank'), liste: GBBEST.grundState(), n: SITE.trees.length, kor: GBBEST.korrekturen().length, lager: RI.lager(), ki: RI.inst({k}), sel: GG.sel }})")
        E("SITEPLAN.applyFull(" + json.dumps(pl) + ")")
        steps(4)
        p2 = J(f"({{ k: RI.baum({k}), i: RI.baum({i}), a: RI.baum({n1}), v: RI.baum({n2}), f: RI.baum({n3}), tank: RI.ding('tank').fehlt, liste: GBBEST.grundState(), ding: GBBEST.grundDingState(), n: SITE.trees.length, m: RI.neu({n1}), ki: RI.inst({k}), lager: RI.lager() }})")
        E("SITEPLAN.applyFull({ v: 1, ts: 6, site: { v: 1, bld: {}, fences: null } })")
        steps(4)
        p3 = J("({ liste: GBBEST.grundState(), ding: GBBEST.grundDingState() })")
        ck('the plan to publish carries it all (site.heute); a published plan without anything puts the garden back as the model has it – the trees stand, the added ones are gone, the tank stands –, the plan brings everything again, and a plan from before trees could be put right leaves it',
           pl.get('hv') == 1 and pl['site']['heute'] == {'baum': soll['liste'], 'ding': soll['ding']} and soll['ding'] == {'tank': {'dx': 0, 'dy': 0, 'da': 0, 'weg': True}} and len(soll['liste']) == 5
           and not p1['k']['fehlt'] and not p1['ki']['leer'] and not p1['i']['gross'] and p1['a'] is None and p1['tank']['sichtbar'] and not p1['tank']['fehlt'] and p1['liste'] == [] and p1['n'] == N0 and p1['kor'] == 0 and p1['lager'] is None
           and {q: p2[q] for q in ['k', 'i', 'a', 'v', 'f', 'tank', 'liste', 'ding', 'n']} == soll and p2['m']['n'] == 6 and p2['ki']['leer'] and p2['lager'] == pl['site']['heute']
           and p3['liste'] == soll['liste'] and p3['ding'] == soll['ding'],
           json.dumps([pl['site'], p1, p2, p3], ensure_ascii=False)[:1500])
        # broken values of a plan: left out, nothing breaks
        xs, ys = soll['i']['xs'], soll['i']['ys']
        E(f"""SITEPLAN.applyFull({{ v: 1, hv: 1, ts: 7, site: {{ v: 1, bld: {{}}, fences: null, heute: {{ baum: [['neu', 0, 'x', 1, 'alder', 3, 3], ['neu', 1, 2, -20, 'palme', 5, 2], ['neu', 2, 1e9, 0, 'apple', 5, 2], [{xs}, {ys}, 0, 0, 'a', 'b', 1],
          [{xs}, {ys}, 0, 0, 900, 0.01], ['nr', 'viele'], [], null, 7, ['neu']], ding: {{ tank: {{ weg: 'ja' }}, 'bau:werkstatt': {{ weg: true }}, 'bau:gibtsnicht': {{ weg: true }}, unsinn: 4, bank: [1, 2] }} }} }} }})""")
        steps(4)
        p4 = J(f"({{ liste: GBBEST.grundState(), ding: GBBEST.grundDingState(), i: RI.baum({i}), band: GBBEST.baumBand({i}), n: SITE.trees.length, w: GBBEST.fehlt('werkstatt'), tank: RI.ding('tank').fehlt }})")
        ck('a plan with broken values: unknown kinds, broken numbers, places far outside and nonsense are left out (the workshop’s building may go, as every building may); a height beyond the limits becomes the highest a tree can be, with a crown in its shape – nothing breaks',
           p4['n'] == N0 and p4['ding'] == {'bau:werkstatt': {'weg': True}} and p4['w'] and not p4['tank'] and p4['i']['h'] == 35 and p4['band']['r'][0] - 1e-6 <= p4['i']['r'] <= p4['band']['r'][1] + 1e-6
           and p4['liste'] == [[xs, ys, 0, 0, 35, p4['i']['r']]],
           json.dumps(p4))
        E("SITEPLAN.applyFull(" + json.dumps(dict(pl, ts=8)) + ")")
        steps(4)
        # ---- loaded anew, outside the garden mode: everything stands as it was put right, and the added trees wear the season
        lib.garten(pg, port, '')
        E("window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)")
        E(HELP)
        steps(8)
        n = J(f"""({{ modus: !!(window.GG && GG.on), k: RI.baum({k}), ki: RI.inst({k}), kc: RI.col({k}), i: RI.baum({i}), ii: RI.inst({i}), a: RI.baum({n1}), am: RI.neu({n1}), ac: RI.col({n1}), as: RI.site({n1}), v: RI.baum({n2}), f: RI.baum({n3}),
          tank: RI.ding('tank'), liste: GBBEST.grundState(), ding: GBBEST.grundDingState(), n: SITE.trees.length, kor: GBBEST.korrekturen().filter(q => q.art !== 'bau').length,
          boden: HEUTEFIX.gemalt().map(t => [t[0], t[1], t[2], t[3]]), orte: HEUTEFIX.orte().length }})""")
        bo = n['boden']
        hat = lambda b: any(abs(q[0] - b['x']) < 0.011 and abs(q[1] - b['y']) < 0.011 for q in bo)
        ck('… and the ground was painted under the trees as they stand: nothing under the tree that does not stand, a disc under each tree added, the one made higher as wide as its crown; the tufts keep their count (every tree draws random numbers there)',
           not hat(n['k']) and hat(n['a']) and hat(n['v']) and hat(n['f']) and len(bo) == n['orte'] - 1 + 3
           and any(abs(q[0] - n['i']['x']) < 0.011 and q[2] == n['i']['r'] and q[3] == n['i']['h'] for q in bo) and n['orte'] == N0,
           json.dumps([bo, n['orte']]))
        ck('the page loaded anew, outside the garden mode: the tree that does not stand is not drawn and has no trunk, the other is as high as it was put right, the three added trees stand – meshes, trunk, the site’s list, the advisers’ site –, the water tank is gone',
           not n['modus'] and n['k']['fehlt'] and n['ki']['leer'] and n['kc']['aus'] and n['i']['h'] == soll['i']['h'] and nah(n['ii']['sy'] / s0['i']['sy'], soll['i']['h'] / s0['b']['h'], 1e-3)
           and n['a'] == soll['a'] and n['v'] == soll['v'] and n['f'] == soll['f'] and n['am']['n'] == 6 and n['am']['inGruppe'] and not n['ac']['aus'] and n['as'] == [soll['a']['r'], soll['a']['h']]
           and not n['tank']['sichtbar'] and n['tank']['fehlt'] and n['liste'] == soll['liste'] and n['ding'] == soll['ding'] and n['n'] == soll['n'] and n['kor'] == 6,
           json.dumps(n, ensure_ascii=False)[:1500])
        E("LAUBJAHR.setze(20)")
        steps(14)
        z1 = J(f"({{ a: RI.neu({n1}), v: RI.neu({n2}), f: RI.neu({n3}) }})")
        E("LAUBJAHR.setze(180)")
        steps(14)
        z2 = J(f"({{ a: RI.neu({n1}), v: RI.neu({n2}) }})")
        ck('after loading anew the added trees wear the season too: bare on a day in January, in full leaf on a day in June – the spruce in needles all the time',
           reisig(z1['a']) and reisig(z1['v']) and all(c == -1 for c in z1['f']['karten']) and all(c == -1 for c in z2['a']['karten']) and all(c == -1 for c in z2['v']['karten'])
           and z1['a']['zwilling'] and z2['a']['n'] == 6,
           json.dumps([z1, z2]))
        E(f"GAME.orbit(200, 26, 44, [{soll['a']['x']}, {soll['a']['y']}, 5])")
        steps(6)
        lib.shot(pg, OUT, 'j_neu_geladen')
        E("localStorage.removeItem('pav-site'); localStorage.removeItem('pav-gbau-v1')")
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

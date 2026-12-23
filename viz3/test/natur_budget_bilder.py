# natur-budget: the pictures – the same house in all four levels side by side and from near, on the open meadow, as Falko sees the garden
# (`?gg&lage=echt&modus=garten`). No checks of taste, but: every level builds, no program breaks, the costs of drawing are written down.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9213 --serve natur_budget_bilder
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_budget_bilder')
ck = lib.Checks('natur_budget_bilder')
BLICK = 50  # the camera looks to the north-east, the sun of the afternoon behind it (tools/garten/bilder.py found the place)

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1400, 820, errs, tier='hoch')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    try:
        steps(8)
        E("localStorage.removeItem('pav-gbau-v1'); GGZONEN.schalte(false); window.GBKARTEN && GBKARTEN.lade().then(() => 1); 0")
        E("GBAU.view('3d'); GAME.setView3 && GAME.setView3(false); 0")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15.4 * 60; DN.update(true); 0")
        lib.settle_light(pg)
        # (the meadow after the hay: short, so that nothing hides a foundation)
        E("window.BEWUCHS && BEWUCHS.set && BEWUCHS.set({ doy: 174 }); 0")
        steps(4)
        E("""window.BUD = (() => {
          const P0 = window.LAGE && LAGE.nach ? LAGE.nach(30, -19) : [30, -19], rad = d => (d * Math.PI) / 180, S = { ids: [] };
          const F = [Math.sin(rad(50)), Math.cos(rad(50))], Q = [F[1], -F[0]]; // where the camera looks, and to its right
          const gnd = (x, y) => { const z = KERN.ground(x, y); return Number.isFinite(z) ? z : 0; };
          // does something stand within r metres of a point: the boxes of everything drawn that rises over the ground (the neighbour's sheds, a
          // tractor), the walker's colliders are among them; trunks and walls of the village
          const K = [], bb = new THREE.Box3();
          GAME.scene.updateMatrixWorld();
          GAME.scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return;
            for (let q = o; q; q = q.parent) if (!q.visible) return;
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
            const w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z;
            if (!(w < 60 && d < 60) || bb.max.y < gnd((bb.min.x + bb.max.x) / 2, -(bb.min.z + bb.max.z) / 2) + 0.5) return;
            K.push([bb.min.x, bb.max.x, -bb.max.z, -bb.min.z]); });
          const belegt = (x, y, r) => K.some(e => x > e[0] - r && x < e[1] + r && y > e[2] - r && y < e[3] + r) || !!(window.WCOL && WCOL.pushCircle && WCOL.pushCircle([x, y], r));
          // the free place nearest to P0 for four houses in a row, with a free view of them
          let P = P0, best = 1e9;
          for (let a = -44; a <= 30; a += 2) for (let b = -10; b <= 26; b += 2) {
            const d = Math.hypot(a, b * 1.4); if (d >= best) continue;
            const pt = (q, f) => [P0[0] + Q[0] * (a + q) + F[0] * (b + f), P0[1] + Q[1] * (a + q) + F[1] * (b + f)];
            const z = [-10, -5, 0, 5, 10].map(q => KERN.ground(...pt(q, 0)));
            if (Math.max(...z) - Math.min(...z) > 0.7 || !z.every(Number.isFinite)) continue;
            if ([-10.5, -7, -3.5, 0, 3.5, 7, 10.5].some(q => belegt(...pt(q, 0), 3.4)) || [-6, -3, 0, 3, 6].some(q => belegt(...pt(q, -7), 2.2)) || [-2, 2].some(q => belegt(...pt(q, -13), 2))) continue;
            best = d; P = pt(0, 0);
          }
          // the levels of a building in a row across the view, each turned a little so that its front and its side show
          function reihe(typ, o, bl, ab, dreh, nur) {
            weg();
            const L = GBBUDGET.stufen(typ, o), r = [Math.cos(rad(bl)), -Math.sin(rad(bl))], K = nur == null ? L.map((s, i) => i) : [nur];
            S.ids = K.map((i, k) => { const q = (k - (K.length - 1) / 2) * ab;
              return GBAU.add(typ, P[0] + r[0] * q, P[1] + r[1] * q, { az: (bl + 180 - dreh + 90 + 360) % 360, o: Object.assign({}, o, L[i].o, { budget: { e: L[i].eur } }) }); });
            GG.waehle && GG.waehle(null);
            return S.ids.length;
          }
          function weg() { for (const i of S.ids) GBAU.remove(i); S.ids = []; }
          function kamera(bl, el, dist, z, seite = 0) {
            const r = [Math.cos(rad(bl)), -Math.sin(rad(bl))], x = P[0] + r[0] * seite, y = P[1] + r[1] * seite;
            GAME.orbit((bl + 180) % 360, el, dist, [x, y, gnd(P[0], P[1]) + z]);
          }
          const info = () => S.ids.map(i => { const q = GB3D.info(i); return [q.meshes, q.tris]; });
          return { reihe, weg, kamera, info, P, weit: best };
        })(); 0""")

        print('note place', json.dumps(J('[BUD.P, BUD.weit]')), flush=True)

        def warte():
            steps(3)
            E("(() => { let n = 0; try { while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && n < 20000) { BWKARTE.tick(); n++; } } catch (e) {} return n; })()")
            steps(3)

        def bild(name, bl, el, dist, z, seite=0):
            E(f"BUD.kamera({bl}, {el}, {dist}, {z}, {seite}); 0")
            steps(3)
            lib.shot(pg, OUT, name, 0.9)

        kosten = {}
        for typ, o, ab, dist in [('laube', '{}', 5.6, 17), ('laube', "{ farbe: 'natur' }", 5.6, 17), ('kubus', '{}', 5.8, 17), ('pulthaus', '{}', 6.4, 19)]:
            n = E(f"BUD.reihe('{typ}', {o}, {BLICK}, {ab}, 30)")
            warte()
            name = typ + ('_natur' if 'natur' in o else '')
            kosten[name] = J('BUD.info()')
            ck(f'{name}: four levels stand', n == 4, str(n))
            bild('reihe_' + name, BLICK, 13, dist, 1.5)
            if typ == 'laube' and o == '{}':
                bild('reihe_oben', BLICK, 34, dist, 1.2)
                # the same row from behind and from the eaves' side
                bild('reihe_hinten', (BLICK + 150) % 360, 12, dist, 1.4)
        print('note meshes and triangles of the levels', json.dumps(kosten), flush=True)
        # one by one, from near: the whole house, then a corner of its roof and wall
        for i, name in enumerate(['1_einfach', '2_solide', '3_hochwertig', '4_besonders']):
            E(f"BUD.reihe('laube', {{}}, {BLICK}, 5, 32, {i})")
            warte()
            bild('laube_' + name, BLICK, 12, 6.4, 1.45)
            bild('laube_' + name + '_nah', BLICK - 6, 11, 3.3, 1.9, -0.9)
            if i in (0, 3):
                bild('laube_' + name + '_fuss', BLICK, 9, 2.7, 0.45, 0.6)
        for i, name in [(0, '1_einfach'), (3, '4_besonders')]:
            E(f"BUD.reihe('laube', {{}}, {BLICK}, 5, 32, {i})")
            warte()
            bild('innen_' + name, BLICK + 148 + 40, 7, 1.35, 1.45)
        for typ, i in [('kubus', 2), ('pulthaus', 3)]:
            E(f"BUD.reihe('{typ}', {{}}, {BLICK}, 5, 32, {i})")
            warte()
            bild(f'{typ}_{i + 1}', BLICK, 22 if typ == 'kubus' else 13, 7.4, 1.5)
        # the panel as it stands beside the house
        a = E("GBBUDGET.stufen('laube', {}).length && GBAU.add('laube', BUD.P[0], BUD.P[1], { az: 288 })")
        E(f"BUD.weg(); GG.waehle('bau', {a}); GGBUDGET.stufe({a}, 'hochwertig'); GG.waehle('bau', {a}); 0")
        steps(4)
        E("(() => { const d = document.querySelector('#ggeig .gg-budget-d'); if (d) d.open = true; })()")
        steps(2)
        lib.page_shot(pg, OUT, 'tafel')
        ok, r = lib.check_gl(pg)
        ck('no shader with too many textures, none broken', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'bad', 'broken')}))
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('ran through', False, repr(ex)[:300])
    ck.errors(errs)
ck.done()

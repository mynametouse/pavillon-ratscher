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
          // the open meadow behind the neighbour's sheds: 8 m to the left of the pictures' place, 15 m further on (looked up in the pictures)
          const P = [P0[0] - Q[0] * 8 + F[0] * 15, P0[1] - Q[1] * 8 + F[1] * 15];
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
          // standing inside, in the corner left (s −1) or right (1) of the door (as viz3/test/garten_innen.py does it); yaw 180: to the back wall
          function innen(yaw, pitch, s = -1) {
            const L = GB3D.LIVE.get(S.ids[0]), R = L.B.innen.raum, q = GB3D.toSite(L.r, s * (R.hw - 0.35), R.hd - 0.35), W = GAME.P;
            GBAU.view('walk'); W.x = q[0]; W.y = q[1]; W.feet = L.gz + R.zf; W.yaw = (((yaw + L.it.az - 90) % 360) + 360) % 360; W.body = W.yaw; W.pitch = pitch; W.vz = 0;
            GAME.setView3 && GAME.setView3(false);
          }
          return { reihe, weg, kamera, info, innen, P };
        })(); 0""")

        print('note place', json.dumps(J('BUD.P')), flush=True)

        def warte():
            steps(3)
            E("(() => { let n = 0; try { while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && n < 20000) { BWKARTE.tick(); n++; } } catch (e) {} return n; })()")
            steps(3)

        def bild(name, bl, el, dist, z, seite=0):
            E(f"BUD.kamera({bl}, {el}, {dist}, {z}, {seite}); 0")
            steps(3)
            lib.shot(pg, OUT, name, 0.9)

        kosten = {}
        for typ, o, ab, dist in [('laube', '{}', 5.6, 17), ('laube', "{ farbe: 'natur' }", 5.6, 17), ('kubus', '{}', 5.8, 17), ('pulthaus', '{}', 6.4, 19), ('sitzpavillon', '{}', 6.2, 19)]:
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
            # into the room, along the wall beside the door, and from the other side: the door from inside, the jacket on its peg
            for k, (yaw, s) in enumerate([(140, -1), (215, -1), (282, 1)]):
                E(f"BUD.innen({yaw}, -9, {s}); 0")
                steps(5)
                lib.shot(pg, OUT, f'innen_{name}_{k + 1}', 0.9)
            E("GBAU.view('3d'); GAME.setView3 && GAME.setView3(false); 0")
            steps(4)
        for typ, i in [('kubus', 2), ('pulthaus', 3)]:
            E(f"BUD.reihe('{typ}', {{}}, {BLICK}, 5, 32, {i})")
            warte()
            bild(f'{typ}_{i + 1}', BLICK, 22 if typ == 'kubus' else 13, 7.4, 1.5)
        # the panel as it stands beside the house
        a = E("GBBUDGET.stufen('laube', {}).length && GBAU.add('laube', BUD.P[0], BUD.P[1], { az: 288 })")
        E(f"GG.falt.setze('eig:budget', true); BUD.weg(); GG.waehle('bau', {a}); GGBUDGET.stufe({a}, 'hochwertig'); GG.waehle('bau', {a}); 0")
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

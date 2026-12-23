# natur-spass: funny things one can really build and use (gbau/gb_spass*.js, gg/gg_spass*.js) in the garden as Falko sees it (?lage=echt). Every part
# sets its thing on free ground, uses it with the real E, Q and Esc, and takes pictures from near and far and in movement. Parts: seilbahn, katapult,
# schaukel, kino, boule, bruecke, …
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9211 --serve natur_spass:seilbahn+katapult
# Pictures in out/natur_spass/.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('natur_spass')
ck = lib.Checks('natur_spass')
HELP = """window.TS = {
  // free ground for a thing: a grid over the garden in the drawing's metres, the first place without a warning (the fewest else)
  platz(typ, o, azs, x0, x1, y0, y1, dx = 1, dy = 2) {
    const B = GBBAU.build(typ, o), site = GPLAN.site(); let b = null;
    for (const a of azs) for (let y = y0; y <= y1; y += dy) for (let x = x0; x <= x1; x += dx) {
      const p = LAGE.nach(x, y), az = (((LAGE.an ? LAGE.az(a) : a) % 360) + 360) % 360,
        it = { id: 9999, typ, x: p[0], y: p[1], az, B };
      const n = GBREGELN.check([it], site, { plants: site.trees.map(t => ({ x: t[0], y: t[1], r: t[2] * 0.4, tree: true, name: 'Baum' })) }).filter(w => w.lvl === 'warn').length;
      if (!b || n < b.n) b = { n, x: p[0], y: p[1], az };
      if (!n) return b;
    }
    return b;
  },
  setz(typ, o, q) { const id = GBAU.add(typ, q.x, q.y, { az: q.az, o }); GG.waehle(null); return id; },
  X: id => GGSPASS.ding(id),
  // the walker at a point of the thing's own frame, looking at another
  hin(id, lx, ly, tx, ty, h) { const L = GB3D.LIVE.get(id), a = GB3D.toSite(L.r, lx, ly), b = GB3D.toSite(L.r, tx, ty), P = GAME.P;
    P.x = a[0]; P.y = a[1]; P.feet = L.gz + (h || 0); P.vz = 0; P.air = false; P.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI; P.body = P.yaw; P.pitch = -4; },
  // a camera of our own: from a point of the thing's frame (x, y, height) to another
  kam(id, a, b, fov) { const L = GB3D.LIVE.get(id), p = GB3D.toSite(L.r, a[0], a[1]), q = GB3D.toSite(L.r, b[0], b[1]), dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), P = GAME.P;
    TS.alt = { x: P.x, y: P.y, feet: P.feet, yaw: P.yaw, pitch: P.pitch, cam: P.cam };
    P.cam = null; const v = window.CAM3 && CAM3.want; CAM3.want = false;
    GAME.view(p[0], p[1], L.gz + a[2], Math.atan2(dx, dy) * 180 / Math.PI, Math.atan2(b[2] - a[2], d) * 180 / Math.PI, fov || 55);
    TS.alt.v = v; },
  zurueck() { Object.assign(GAME.P, TS.alt); CAM3.want = TS.alt.v; },
  // the best of several places for the camera round a thing: l metres off, h high, looking at z – the one from which most of the points q are seen
  rund(id, z, l, h, azs, q) { const L = GB3D.LIVE.get(id), T = THREE, ray = new T.Raycaster(); ray.camera = GAME.cam; let b = null;
    for (const w of azs) {
      const a = [z[0] + l * Math.cos(w * Math.PI / 180), z[1] + l * Math.sin(w * Math.PI / 180), h],
        v = p => { const s = GB3D.toSite(L.r, p[0], p[1]); return new T.Vector3(s[0], L.gz + p[2], -s[1]); }, A = v(a); let n = 0;
      for (const p of q || [z]) {
        const Z = v(p), d = Z.clone().sub(A), e = d.length(); ray.set(A, d.normalize()); ray.far = Math.max(0.1, e - 0.5); ray.near = 0.05;
        const hit = ray.intersectObjects(GAME.scene.children.filter(o => o.visible && o !== L.group && !/gbau:|figur|veg|gras/i.test(o.name || '')), true).find(i => i.object.visible && i.object.isMesh);
        if (!hit) n++;
      }
      if (!b || n > b.n) b = { n, a };
      if (n === (q || [z]).length) break;
    }
    return b.a; },
  uhr(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; DN.update(true); },
  // how far the last bones of the fingers are from the middle of what the hands hold: [left, right], metres
  faust() { const F = AVATAR.fig, A = GGSPASS.arm, v = new THREE.Vector3(), d = (s, z, r) => z ? +Math.max(...['Index', 'Middle', 'Ring', 'Pinky'].map(n => { F.B[s + 'Hand' + n + '3'].getWorldPosition(v).sub(z);
      if (r) v.addScaledVector(r, -v.dot(r)); return v.length(); })).toFixed(3) : null;
    F.g.updateMatrixWorld(true); return [d('Left', A.l && A.L, A.dl), d('Right', A.r && A.R, A.dr)]; },
  // what a thing costs in this view: draw calls and triangles with it less those without it
  kosten(id) { const L = GB3D.LIVE.get(id), R = GAME.R, mess = () => { GAME.shot(); const ar = R.info.autoReset; R.info.autoReset = false; R.info.reset(); GAME.shot(); const o = [R.info.render.calls, R.info.render.triangles]; R.info.autoReset = ar; return o; };
    const a = mess(); L.group.visible = false; const b = mess(); L.group.visible = true; GAME.shot(); return [a[0] - b[0], a[1] - b[1]]; }, // (no step in between: who is out of sight is taken off the list of things in use)
  taste: () => (PLAY.best ? PLAY.best.label() : null),
  leer() { GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); GG.waehle(null); },
};"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0', figures=True)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')') or 'null')

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def warte(js, s=30):
        return lib.until(pg, js, s)

    def bild(name):
        lib.shot(pg, OUT, name)

    def seite(name):
        lib.page_shot(pg, OUT, name) or lib.shot(pg, OUT, name)

    # in these pictures the thing's draw calls are counted, standing still and in use (docs/features/natur-spass.md)
    KOSTEN = {'70_murmel', '78_murmel_kanon', '80_rad', '84_rad_laeuft_12', '10_seilbahn_ganz', '18_seilbahn_faehrt_aussen', '20_katapult', '25_katapult_wurf_1', '30_schaukel', '34_schaukel_folge_1',
              '41_kino_tag', '45_kino_abend', '50_boule', '54_boule_fliegt', '60_bruecke', '62_bruecke_geht'}

    # a picture from outside while somebody uses the thing (the camera goes back afterwards)
    def von_aussen(i, a, z, name, fov=55):
        E(f"TS.kam({i}, {json.dumps(a)}, {json.dumps(z)}, {fov})")
        lib.shot(pg, OUT, name)
        if name in KOSTEN:
            print('kosten', name, json.dumps(J(f"TS.kosten({i})")), flush=True)
        E("TS.zurueck()")

    def teil(name):
        return not only or name in only

    try:
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15.5 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        if not E("!!(window.GG && GG.on)"):
            E("KERN.scenario('gartenbau').run()")
        steps(10)
        lib.settle_light(pg)
        E(HELP)
        E("TS.leer()")
        r = J("({ n: GG.regale.findIndex(r => r.id === 'spass'), e: (GG.regale.find(r => r.id === 'spass') || { eintraege: () => [] }).eintraege().map(e => [e.id, e.name, e.zeile, e.bild.slice(0, 40)]) })")
        ck('a shelf of its own, every card with a name, a size and a price', r['n'] >= 0 and len(r['e']) >= 2 and all('€' in e[2] and e[3] for e in r['e']), json.dumps(r, ensure_ascii=False))
        E("GG.bibliothek.zeige('spass')")
        steps(3)
        if not only or 'seilbahn' in only:
            seite('00_regal')

        # ------------------------------------------------------------------ the zip line ------------------------------------------------------------------
        if teil('seilbahn'):
            q = J("TS.platz('seilbahn', { w: 20 }, [180, 0, 170, 190], -11, 6, -18, 12)")
            i = E(f"TS.setz('seilbahn', {{ w: 20 }}, {json.dumps(q)})")
            steps(8)
            time.sleep(0.6)
            steps(6)
            W = J(f"GBAU.warnings.filter(w => w.id === {i}).map(w => [w.lvl, w.k, w.text])")
            print('place', json.dumps(q), json.dumps(W, ensure_ascii=False), flush=True)
            sp = J(f"GB3D.LIVE.get({i}).B.spass")
            E("GBAU.view('walk')")
            steps(12)
            a, l, h = sp['a'], sp['l'], sp['podest'][2]
            von_aussen(i, [a[0] - 1.5, -9.5, 2.6], [a[0] + l * 0.45, 0, 1.7], '10_seilbahn_ganz', 62)
            von_aussen(i, [a[0] + 5.2, 4.4, 1.7], [a[0] + 0.6, 0, 2.1], '11_seilbahn_start')
            von_aussen(i, [a[0] + l - 5.5, -3.2, 1.7], [a[0] + l, 0, 1.9], '12_seilbahn_ende')
            von_aussen(i, [a[0] + 2.6, -1.5, h + 1.9], [a[0] + 1.1, 0.05, h + 1.25], '13_seilbahn_sitz', 50)
            # up the ladder by oneself: from the grass onto the deck
            E(f"TS.hin({i}, {a[0] + 0.78}, 3.1, {a[0] + 0.78}, 0, 0)")
            z = J("GAME.step(9, 1)")
            f = J("[GAME.P.x, GAME.P.y, GAME.P.feet]")
            ck('one climbs the ladder onto the deck', abs(f[2] - h) < 0.12, json.dumps([z, f, h]))
            if abs(f[2] - h) > 0.12:
                E(f"TS.hin({i}, {sp['podest'][0]}, 0, {a[0] + l}, 0, {h})")
            E(f"(() => {{ const L = GB3D.LIVE.get({i}); GAME.P.yaw = L.it.az; GAME.P.pitch = -6; }})()")
            steps(10)
            l0 = E("TS.taste()")
            ck('up there E offers the ride, below it does not', l0 == 'Aufsitzen und losfahren', str(l0))
            seite('14_seilbahn_oben')
            frei = J("(() => { const b = document.querySelector('#doorbtn'), r = b && b.getBoundingClientRect(), e = r && r.width ? document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) : null; return [!!(e && e.closest('#doorbtn')), r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null, e ? e.id || e.className : null]; })()")
            ck('the button for E stands free above the tools and the quick bar', frei[0], json.dumps(frei))
            pg.keyboard.press('e')
            steps(12)
            s1 = J("({ sitzt: !!PLAY.seat, nutzt: GGSPASS.S.nutzt, hin: document.querySelector('#ggstage .gg-hint, .gg-hin') ? 1 : 0 })")
            bild('15_seilbahn_sitzt')
            von_aussen(i, [a[0] + 3.4, 3.2, 2.2], [a[0] + 1.1, 0, h + 0.9], '16_seilbahn_sitzt_aussen')
            spur, k = [], 0
            t = 0
            while t < 40 and E("!!PLAY.seat"):
                steps(6)
                t += 0.3
                r = J(f"(() => {{ const X = TS.X({i}), F = X.z.F, P = GAME.P; return {{ x: +F.x.toFixed(2), v: +F.v.toFixed(2), phi: +F.phi.toFixed(2), auge: P.cam ? +(P.cam.z - X.L.gz).toFixed(2) : null }}; }})()")
                spur.append(r)
                if k == 0 and r['x'] > l * 0.45:
                    k = 1
                    bild('17_seilbahn_faehrt')
                    fa = J("TS.faust()")
                    ck('both fists lie round the bar', None not in fa and max(fa) < 0.05, json.dumps(fa))
                    von_aussen(i, [a[0] + r['x'] + 1.6, 0.95, r['auge'] + 0.25], [a[0] + r['x'], 0, r['auge'] + 0.12], '1c_seilbahn_haende', 44)
                    von_aussen(i, [a[0] + l * 0.5, -6.5, 1.5], [a[0] + r['x'], 0, 1.5], '18_seilbahn_faehrt_aussen')
                if k == 1 and abs(r['phi']) > 0.3 and r['x'] > l * 0.6:
                    k = 2
                    von_aussen(i, [a[0] + r['x'] + 0.3, -5.2, 1.4], [a[0] + r['x'], 0, 1.4], '19_seilbahn_bremst')
            print('ride', json.dumps(spur), flush=True)
            v = max(s['v'] for s in spur) if spur else 0
            auge = [s['auge'] for s in spur if s['auge']]
            ck('the ride: seated, fast by the slope alone, the eye never under a metre, slowed by the coil, over by itself',
               s1['sitzt'] and s1['nutzt'] == 'seilbahn' and 2.5 < v < 6 and auge and min(auge) > 1.05 and max(s['x'] for s in spur) < l - 1 and not E("!!PLAY.seat"), json.dumps([v, min(auge) if auge else 0, t]))
            f = J("[GAME.P.feet, KERN.ground(GAME.P.x, GAME.P.y), GGSPASS.S.nutzt]")
            ck('one stands on the grass afterwards', abs(f[0] - f[1]) < 0.1 and f[2] is None, json.dumps(f))
            warte('GGSPASS.LAUF.size === 0', 60)
            ck('nothing runs any more when the seat hangs still', E("GGSPASS.LAUF.size") == 0, '')
            # Esc in the middle of a ride; the seat fetched back
            E(f"TS.hin({i}, {sp['podest'][0]}, 0, {a[0] + l}, 0, {h})")
            steps(10)
            l1 = E("TS.taste()")
            pg.keyboard.press('e')
            warte(f"GGSPASS.LAUF.size === 0 && TS.X({i}).z.x <= {sp['von'] + 0.01}", 30)
            steps(8)
            l2 = E("TS.taste()")
            pg.keyboard.press('e')
            steps(50)
            mitte = E("!!PLAY.seat")
            pg.keyboard.press('Escape')
            steps(6)
            z = J("({ sitz: !!PLAY.seat, n: GGSPASS.S.nutzt, menue: !!(HUD && HUD.open), gg: GG.on })")
            ck('the seat comes back on its rope; Esc ends a ride at once, no menu opens', l1 == 'Sitz heranholen' and l2 == 'Aufsitzen und losfahren' and mitte and not z['sitz'] and z['n'] is None and not z['menue'] and z['gg'], json.dumps([l1, l2, mitte, z]))
            steps(90)
            # from above: the plan and the Vogelblick
            E("GG.ansicht('plan')")
            steps(20)
            seite('1a_seilbahn_plan')
            E(f"GG.waehle('bau', {i}); GG.ansicht('vogel')")
            steps(40)
            seite('1b_seilbahn_vogel')
            E("TS.leer()")
            steps(6)

        # a thing set down on the open lawn; the walker's view on
        def stelle(typ, o, azs, box=(-6, 2, -16, -5)):
            q = J(f"TS.platz('{typ}', {json.dumps(o)}, {json.dumps(azs)}, {box[0]}, {box[1]}, {box[2]}, {box[3]})")
            i = E(f"TS.setz('{typ}', {json.dumps(o)}, {json.dumps(q)})")
            steps(8)
            time.sleep(0.6)
            steps(6)
            print('place', typ, json.dumps(q), json.dumps(J(f"GBAU.warnings.filter(w => w.id === {i}).map(w => [w.lvl, w.k, w.text])"), ensure_ascii=False), flush=True)
            sp = J(f"GB3D.LIVE.get({i}).B.spass")
            E("GBAU.view('walk')")
            steps(10)
            return i, sp

        def rund(i, z, l, h, azs, name, fov=50, q=None):
            a = J(f"TS.rund({i}, {json.dumps(z)}, {l}, {h}, {json.dumps(azs)}, {json.dumps(q)})")
            von_aussen(i, a, z, name, fov)

        def vor(name):
            return J(f"(() => {{ const r = GAME.R.info.render; return {{ calls: r.calls, tris: r.triangles, prog: GAME.R.info.programs.filter(p => !p.pavAnkunft).length }}; }})()")

        # ------------------------------------------------------------------ the giant swing ------------------------------------------------------------------
        if teil('schaukel'):
            i, sp = stelle('riesenschaukel', {}, [90, 0, 270, 180])
            u = sp['u']
            rund(i, [0, 0, 2.1], 7.6, 1.7, [32, 148, 212, 328], '30_schaukel', 55, [[0, 0, 0.6], [0, 0, u]])
            rund(i, [0, 0, 0.9], 2.6, 1.5, [40, 140, 220, 320], '31_schaukel_sitz', 45)
            rund(i, [1.2, 0, u - 0.3], 2.7, 2.6, [40, 320, 140, 220], '32_schaukel_kopf', 45)
            E(f"TS.hin({i}, 0, -1.1, 0, 3, 0)")
            steps(8)
            l0 = E("TS.taste()")
            pg.keyboard.press('e')
            steps(14)
            ck('E sits one down on the board', l0 == 'Schaukeln' and E("!!PLAY.seat") and E("GGSPASS.S.nutzt") == 'riesenschaukel', str(l0))
            bild('33_schaukel_sitzt')
            fa = J("TS.faust()")
            ck('both fists lie round the ropes', None not in fa and max(fa) < 0.05, json.dumps(fa))
            von_aussen(i, [0.95, 1.25, sp['sitz'] + 1.0], [0, 0, sp['sitz'] + 0.62], '37_schaukel_haende', 40)
            # in rhythm with the real keys: W forward, S back
            taste, k, hoch, bilder = None, 0, 0, 0
            # (from a standstill to 40° it takes a grown-up about ten times to and fro, half a minute)
            for n in range(600):
                r = J(f"(() => {{ const S = TS.X({i}).z.S; return {{ phi: S.phi, w: S.w, hoch: S.hoch }}; }})()")
                hoch = max(hoch, r['hoch'])
                want = 'w' if r['w'] > 0.03 else 's' if r['w'] < -0.03 else taste
                if want != taste:
                    if taste: pg.keyboard.up(taste)
                    if want: pg.keyboard.down(want)
                    taste = want
                steps(1, 0.05)
                if r['hoch'] > 0.6 and bilder < 6 and (n % 9 == 0):
                    von_aussen(i, [7.4, 0.6, 1.6], [0, 0, 1.9], f'34_schaukel_folge_{bilder + 1}', 56)
                    if bilder == 3: bild('35_schaukel_ich')
                    bilder += 1
                if bilder >= 6 and hoch > 0.8 and r['w'] > 0.5 and abs(r['phi']) < 0.25:
                    break
            if taste: pg.keyboard.up(taste)
            ck('in rhythm it goes high, from a standstill', hoch > 0.75, json.dumps([round(hoch, 2), n]))
            pg.keyboard.press('q')
            steps(3)
            von_aussen(i, [7.4, 2.4, 1.6], [0, 2.4, 1.2], '36_schaukel_sprung', 56)
            warte("!GAME.P.air", 10)
            steps(4)
            sp1 = J("[GGSPSCHWUNG.LETZTE, GAME.P.feet, KERN.ground(GAME.P.x, GAME.P.y), !!PLAY.seat]")
            ck('Q in full swing: one flies on and lands on the grass', sp1[0]['sprung'] > 0.5 and abs(sp1[1] - sp1[2]) < 0.12 and not sp1[3], json.dumps(sp1))
            for _ in range(60):
                E("GAME.step(1)")
                if E("GGSPASS.LAUF.size") == 0:
                    break
            ck('the empty board swings itself out, then nothing runs', E("GGSPASS.LAUF.size") == 0, '')
            E("TS.leer()")
            steps(6)

        # ------------------------------------------------------------------ the open-air cinema ------------------------------------------------------------------
        if teil('kino'):
            # the film as a sheet: sixteen pictures of it
            data = E('''(() => { const F = GGSPFILM, c = document.createElement('canvas'), z = document.createElement('canvas'); c.width = F.W; c.height = F.H; z.width = F.W * 4; z.height = F.H * 5;
              const q = c.getContext('2d'), r = z.getContext('2d');
              [2.3, 6.6, 10, 14, 19, 23, 25.6, 31, 35, 37.6, 38.2, 38.9, 41, 45, 50, 54, 58, 61, 63.6, 65.6].forEach((t, i) => { F.bild(q, t); r.drawImage(c, (i % 4) * F.W, Math.floor(i / 4) * F.H); });
              return z.toDataURL('image/png'); })()''')
            import base64
            open(os.path.join(OUT, '40_film.png'), 'wb').write(base64.b64decode(data.split(',')[1]))
            i, sp = stelle('freiluftkino', {}, [90, 270, 0, 180])
            sg, pj = sp['segel'], sp['projektor']
            rund(i, [0, 0, 1.3], 8.4, 2.4, [58, 122, 90, 40, 140], '41_kino_tag', 55, [[sg[0], sg[1], sg[2]], [0, 0.6, 0.4]])
            rund(i, [pj[0], pj[1], pj[2]], 1.5, 1.5, [40, 140, 320, 220], '42_kino_projektor', 45)
            rund(i, [0, sp['plaetze'][0][1], 0.3], 3, 1.3, [60, 120, 30, 150], '43_kino_stroh', 45)
            # at dusk
            E("TS.uhr(21.9)")
            lib.settle_light(pg)
            steps(10)
            sx, sy = sp['plaetze'][2][0], sp['plaetze'][2][1]
            E(f"TS.hin({i}, {sx}, {sy + 0.75}, {sg[0]}, {sg[1]}, 0)")
            steps(8)
            l0 = E("TS.taste()")
            pg.keyboard.press('e')
            steps(16)
            n0 = J("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
            pg.keyboard.press('e')
            steps(4)
            lauf = J("({ sitzt: !!PLAY.seat, laeuft: !!GGSPFILM.S.laeuft, n: GGSPFILM.dunkel() })")
            ck('sit down on the straw, E starts the film from there', l0 == 'Auf den Strohballen setzen' and lauf['sitzt'] and lauf['laeuft'], json.dumps([l0, lauf]))
            # the picture looks at the audience, its left at their left (updateWorldMatrix: its parents too – between E and this no picture may have been drawn yet)
            seite_ = J(f'''(() => {{ const X = TS.X({i}), s = X.sp.segel, F = X.z.film, v = p => {{ const q = GB3D.toSite(X.L.r, p[0], p[1]); return new THREE.Vector3(q[0], X.L.gz + p[2], -q[1]); }}, A = v([0, X.sp.plaetze[0][1], 1.2]);
              return [0.6, 0, -0.6].map(d => {{ const r = new THREE.Raycaster(A, v([s[0] + d, s[1], s[2]]).sub(A).normalize()); r.camera = GAME.cam; F.m.updateWorldMatrix(true, false); const h = r.intersectObject(F.m)[0]; return h ? +h.uv.x.toFixed(2) : null; }}); }})()''')
            ck('the film lies on the sail towards the audience, not mirrored', None not in seite_ and seite_[0] < 0.4 < seite_[1] < 0.6 < seite_[2], json.dumps(seite_))
            for t in [2.6, 6.8, 13, 31, 38.8, 55]:
                E(f"TS.X({i}).z.stelle = {t}; GGSPFILM.stopp(TS.X({i})); GGSPFILM.start(TS.X({i}))")
                steps(24)
                if t in (13, 31, 55):
                    bild(f'44_kino_film_{int(t)}')
                if t == 31:
                    von_aussen(i, [0.5, sg[1] + 2.5, 1.45], [0, sg[1], sg[2]], '48_kino_leinwand', 58)
                    von_aussen(i, [2.9, pj[1] + 1.6, 1.9], [0, sg[1] + 1, 1.35], '45_kino_abend', 60)
                    von_aussen(i, [-3.4, sg[1] + 1.4, 1.5], [0.4, pj[1] - 1.4, 0.8], '46_kino_publikum', 60)
            n1 = J("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
            ms = E("GGSPFILM.S.ms")
            ck('no new shader program for it (two of the smoke at most), the picture painted in a few milliseconds', n1 - n0 <= 2 and ms < 60, json.dumps([n0, n1, ms]))
            E("TS.uhr(23.2)")
            lib.settle_light(pg)
            steps(8)
            von_aussen(i, [2.9, pj[1] + 1.6, 1.9], [0, sg[1] + 1, 1.35], '47_kino_nacht', 60)
            # to its end by itself
            E(f"TS.X({i}).z.stelle = GGSPFILM.DAUER - 5; GGSPFILM.stopp(TS.X({i})); GGSPFILM.start(TS.X({i}))")
            warte("!GGSPFILM.S.laeuft", 40)
            ck('at its end the projector stops, nothing runs', E("GGSPASS.LAUF.size") == 0 and E(f"!TS.X({i}).z.film"), '')
            pg.keyboard.press('q')
            steps(12)
            ck('Q: one stands up again', not E("!!PLAY.seat"), '')
            E("TS.uhr(15.5)")
            lib.settle_light(pg)
            E("TS.leer()")
            steps(6)

        # ------------------------------------------------------------------ boule ------------------------------------------------------------------
        if teil('boule'):
            i, sp = stelle('boulebahn', {}, [180, 0, 90, 270], (-6, 2, -15, -8))
            kr, br, bk = sp['kreis'], sp['brett'], sp['bank'][0]
            rund(i, [0, 0.5, 0.2], 7.4, 2.6, [250, 290, 230, 310, 70, 110], '50_boule', 55, [[0, 3, 0.2], [0, -3, 0.2]])
            rund(i, [br[0], br[1], 0.35], 1.25, 0.95, [150, 210, 120, 240], '51_boule_kugeln', 45)
            E(f"TS.hin({i}, {kr[0]}, {kr[1] - 0.05}, 0, 5, 0)")
            steps(8)
            l0 = E("TS.taste()")
            pg.keyboard.press('e')
            steps(4)
            ck('in the circle E begins a game', l0 == 'Boule spielen' and E("GGSPASS.S.nutzt") == 'boulebahn', str(l0))
            # the small one, then six balls: held for so long, thrown rolled, half high, high
            for n, (halt, art) in enumerate([(0.75, 0), (0.78, 0), (0.7, 0), (0.7, 1), (0.8, 2), (0.76, 0), (0.95, 0)]):
                while E(f"TS.X({i}).z.art || 0") != art:
                    pg.keyboard.press('q')
                    steps(1)
                E(f"GAME.P.yaw = TS.X({i}).az - 90 + {[-1.5, 0.6, -2.2, 1.6, -0.4, 1.0, -0.8][n]}")
                pg.keyboard.down('e')
                steps(int(halt / 0.05))
                if n == 1:
                    bild('52_boule_holt_aus')
                    von_aussen(i, [2.6, kr[1] + 0.6, 1.5], [0, kr[1], 0.9], '53_boule_holt_aus_aussen', 50)
                pg.keyboard.up('e')
                steps(6)
                if n == 1:
                    von_aussen(i, [3.4, kr[1] + 2.4, 1.3], [0, kr[1] + 1.5, 0.8], '54_boule_fliegt', 55)
                warte("GGSPASS.LAUF.size === 0", 30)
                steps(2)
            Q = J(f"TS.X({i}).z.Q.map(k => [+k.x.toFixed(2), +k.y.toFixed(2), k.da])")
            st = J("GGSPKUGEL.S")
            m = Q[0]
            print('boule', json.dumps(Q), json.dumps(st), flush=True)
            von_aussen(i, [m[0] + 0.9, m[1] - 1.5, 1.25], [m[0], m[1], 0.05], '55_boule_liegt', 45)
            ck('seven throws lie on the court, one is told who is nearest', st['wuerfe'] == 7 and st['stand'] is not None and all(q[2] for q in Q), json.dumps(st))
            pg.keyboard.press('e')
            warte("GGSPASS.LAUF.size === 0", 20)
            ck('E gathers them up again', E(f"TS.X({i}).z.nr") == 0, '')
            pg.keyboard.press('Escape')
            steps(4)
            ck('Esc ends the game, no menu', E("GGSPASS.S.nutzt") is None and not E("!!(HUD && HUD.open)"), '')
            E("TS.leer()")
            steps(6)

        # ------------------------------------------------------------------ the wobbly bridge ------------------------------------------------------------------
        if teil('bruecke'):
            i, sp = stelle('wackelbruecke', {}, [180, 0], (-6, 2, -14, -7))
            a, l = sp['a'], sp['l']
            rund(i, [0, 0, 1.2], 7.4, 1.9, [60, 120, 240, 300], '60_bruecke', 58, [[-3, 0, 1.2], [3, 0, 1.2]])
            rund(i, [0, 0, a[2]], 2.4, a[2] + 0.9, [50, 130, 230, 310], '61_bruecke_nah', 50)
            E(f"TS.hin({i}, {a[0] - 0.7}, 0, {a[0] + l}, 0, {a[2]})")
            steps(6)
            hub = []
            for n in range(150):
                E("GAME.step(0.05, 1)")
                r = J(f"(() => {{ const X = TS.X({i}), B = X.z.B, u = GGSPSTEG.drauf(X); return [u === null ? null : +u.toFixed(2), +(GAME.P.feet - X.L.gz).toFixed(3), +B.unruhe.toFixed(3)]; }})()")
                hub.append(r)
                auf = len([h for h in hub if h[0] is not None])
                if r[0] is not None and auf in (18, 22, 26, 30):
                    von_aussen(i, [1.2, -6.4, 1.9], [0, 0, 1.3], '62_bruecke_geht' + ('' if auf == 18 else f'_{auf}'), 52)
                if r[0] is not None and r[0] > l * 0.62:
                    break
            drauf = [h for h in hub if h[0] is not None]
            ck('on the walkway every step moves it, the floor goes along', len(drauf) > 10 and max(h[2] for h in drauf) > 0.03 and E("GGSPSTEG.S.max") > 0.02, json.dumps(drauf[::6]))
            bild('63_bruecke_ich')
            E(f"TS.hin({i}, {a[0] - 0.7}, 0, {a[0] + l}, 0, {a[2]})")
            warte("GGSPASS.LAUF.size === 0", 60)
            ck('left alone it comes to rest and nothing runs', E("GGSPASS.LAUF.size") == 0, '')
            E("TS.leer()")
            steps(6)

        # ------------------------------------------------------------------ the marble run ------------------------------------------------------------------
        if teil('murmel'):
            i, sp = stelle('murmelbahn', {}, [90, 270, 0, 180], (-5, 3, -16, -6))
            pl = sp['plan']
            mitte = (pl['xT'] + pl['xE']) / 2
            rund(i, [0.3, 0, 0.95], 6.6, 1.9, [90, 78, 102, 66, 114], '70_murmel', 58, [[pl['xa'], 0, 1.4], [pl['xE'], pl['yT'], 0.5]])
            rund(i, [pl['xb'] + 0.1, 0, 1.25], 2.7, 1.75, [80, 100, 60, 120], '71_murmel_rinnen', 50)
            rund(i, [pl['xF'] + 0.2, pl['yT'], pl['zH']], 1.15, pl['zH'] + 0.75, [70, 100, 50, 120], '72_murmel_schale', 48)
            rund(i, [mitte, pl['yT'], pl['z1'] - 0.3], 1.7, 1.35, [60, 90, 120, 45], '73_murmel_staebe', 48)
            rund(i, [pl['xE'] + 0.15, pl['yT'], 0.35], 1.3, 0.95, [60, 90, 30, 120], '74_murmel_ende', 46)
            E(f"TS.hin({i}, {pl['tor'] - 0.05}, 0.95, {pl['tor'] - 0.05}, 0, 0)")
            steps(8)
            l0 = E("TS.taste()")
            n0 = J("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
            pg.keyboard.press('e')
            steps(4)
            ck('E pulls the cord, a ball starts', l0 == 'Kugel loslassen' and E("GGSPMURMEL.S.los") == 1 and E("GGSPASS.LAUF.size") == 1, str(l0))
            t = lambda: J(f"TS.X({i}).z.K.map(k => [k.st, +k.t.toFixed(2)])")
            # the first one along its way: near the logs, in the bowl, on the bars – picture by picture
            L = J(f"(() => {{ const L = GBSPMURMEL.laufVon(TS.X({i}).sp.plan); return {{ dauer: L.dauer, schale: L.schale, treppe: L.treppe }}; }})()")
            bis = lambda z: warte(f"TS.X({i}).z.K[0].t > {z} || TS.X({i}).z.K[0].st === 'liegt'", 40)
            wo = lambda: J(f"GBSPMURMEL.wo(TS.X({i}).z.L, TS.X({i}).z.K[0].t)")
            bis(1.9)
            p = wo()
            von_aussen(i, [p[0] + 0.5, 1.25, p[2] + 0.35], p[:3], '75_murmel_rollt', 44)
            bis(L['schale'][0] + 0.7)
            for n in range(3):
                von_aussen(i, [pl['xF'] + 0.35, 0.75, pl['zH'] + 0.62], [pl['xF'], pl['yT'], pl['zH'] + 0.04], f'76_murmel_schale_{n + 1}', 40)
                steps(3, 0.05)
            l1 = E("TS.taste()")
            pg.keyboard.press('e')
            bis(L['treppe'][0] + 1.5)
            for n in range(4):
                p = wo()
                von_aussen(i, [p[0] + 0.42, 0.62, p[2] + 0.34], p[:3], f'77_murmel_staebe_{n + 1}', 40)
                steps(2, 0.03)
            von_aussen(i, [mitte + 1.4, 2.2, 1.65], [mitte - 0.2, pl['yT'], 0.75], '78_murmel_kanon', 50)
            warte("GGSPASS.LAUF.size === 0", 60)
            z = J(f"({{ K: TS.X({i}).z.K.map(k => k.st), S: GGSPMURMEL.S, ton: GGSPKLANG.S.gespielt.slice(-12) }})")
            ck('the second one follows as a canon; every bar sounds for each of them, the bell, the pail – then nothing runs',
               l1 == 'Noch eine hinterher' and z['S']['toene'] == 2 * pl['n'] and z['S']['angekommen'] == 2 and z['S']['kanon'] == 1 and z['K'].count('liegt') == 2 and 'glocke' in z['ton'] and 'eimer' in z['ton'], json.dumps([l1, z]))
            von_aussen(i, [sp['eimer'][0] + 0.2, sp['eimer'][1] + 0.3, 1.0], [sp['eimer'][0], sp['eimer'][1], 0.12], '79_murmel_eimer', 36)
            n1 = J("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
            ck('no new shader program while they run', n1 - n0 <= 1, json.dumps([n0, n1]))
            E(f"TS.hin({i}, {sp['eimer'][0]}, {sp['eimer'][1] + 0.8}, {sp['eimer'][0]}, {sp['eimer'][1]}, 0)")
            steps(8)
            l2 = E("TS.taste()")
            pg.keyboard.press('e')
            warte(f"TS.X({i}).z.K.every(k => k.st === 'wartet') && GGSPASS.LAUF.size === 0", 30)
            ck('the pail is carried up again, all six wait at the gate', l2 == 'Kugeln nach oben tragen' and E(f"TS.X({i}).z.K.filter(k => k.u === k.soll).length") == 6, str(l2))
            E("GG.ansicht('plan')")
            steps(20)
            seite('7a_murmel_plan')
            E("TS.leer()")
            steps(6)

        # ------------------------------------------------------------------ the water wheel with its chimes ------------------------------------------------------------------
        if teil('rad'):
            i, sp = stelle('glockenrad', {}, [90, 270, 0, 180], (-5, 3, -15, -6))
            pl, ha = sp['plan'], sp['hahn']
            C = [pl['xw'], pl['yA'], pl['zA']]
            rund(i, [0, 0.2, 1.05], 4.6, 1.75, [60, 45, 75, 120, 135, 105], '80_rad', 55, [[pl['xw'], pl['yA'] + 0.6, 0.9], [0.5, pl['yA'], 1.6]])
            rund(i, C, 2.1, 1.3, [160, 140, 175, 125], '81_rad_nah', 52)
            rund(i, [0.35, pl['yA'], pl['zD'] + 0.2], 1.55, 1.75, [70, 90, 50, 110], '82_rad_walze', 48)
            rund(i, [pl['xg'], pl['yA'], pl['zD'] - 0.12], 0.95, 1.2, [115, 95, 80, 60], '83_rad_kammrad', 46)
            E(f"TS.hin({i}, {ha[0] - 0.75}, {ha[1] - 0.25}, {ha[0]}, {ha[1]}, 0)")
            steps(8)
            l0 = E("TS.taste()")
            n0 = J("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
            pg.keyboard.press('e')
            spur = []
            for n in range(80):  # (twenty seconds: with the water the right way round it runs a quarter too fast at first and takes ten to calm down)
                steps(5)
                spur.append(J(f"(() => {{ const Z = TS.X({i}).z; return [+Z.front.toFixed(2), +Z.S.w.toFixed(2), GGSPRAD.S.toene]; }})()"))
                if n in (6, 12, 13, 14, 15):
                    von_aussen(i, [C[0] - 1.25, C[1] + 1.75, 1.35], [C[0], C[1] + 0.15, 0.95], f'84_rad_laeuft_{n}', 50)
            print('wheel', json.dumps(spur), flush=True)
            w = [q[1] for q in spur]
            los = next((k for k, q in enumerate(spur) if q[1] > 0.02), None)
            da = next((k for k, q in enumerate(spur) if q[0] >= 1), None)
            ck('E opens the tap: water down the flume, the wheel hesitates, then settles at its own pace, the hammers play',
               l0 == 'Wasser aufdrehen' and da is not None and los is not None and da < los and 0.85 < w[-1] < 1.2 and abs(w[-1] - w[-8]) < 0.05 and spur[-1][2] > 6, json.dumps([l0, da, los, w[-1], spur[-1][2]]))
            t = J("GGSPRAD.S.gespielt")
            soll = 'C D E F G G G G A F c A G'.split()
            ck('it is the tune, from its beginning', t[:min(len(t), 13)] == soll[:min(len(t), 13)], ' '.join(t))
            for n in range(4):
                von_aussen(i, [0.95, pl['yA'] + 0.95, pl['zD'] + 0.62], [0.36, pl['yA'], pl['zD'] + 0.36], f'85_rad_haemmer_{n + 1}', 42)
                steps(2, 0.045)
            von_aussen(i, [C[0] - 0.95, C[1] + 0.2, pl['zL'] + 0.42], [C[0], C[1] - 0.05, pl['zL'] - 0.05], '86_rad_rinne', 46)
            von_aussen(i, [C[0] - 0.7, C[1] + 1.35, 0.75], [C[0], C[1] + 0.45, 0.5], '87_rad_tropfen', 46)
            n1 = J("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
            r = vor('x')
            ck('no new shader program while it runs', n1 - n0 <= 1, json.dumps([n0, n1, r]))
            steps(6)
            l1 = E("TS.taste()")
            pg.keyboard.press('e')
            warte("GGSPASS.LAUF.size === 0", 60)
            ck('the tap closed it runs dry, stops, and nothing runs any more', l1 == 'Wasser abdrehen' and E("GGSPASS.LAUF.size") == 0 and E(f"TS.X({i}).z.S.w") == 0 and E(f"TS.X({i}).teile('lauf').every(m => !m.visible)"), str(l1))
            E("GG.ansicht('plan')")
            steps(20)
            seite('8a_rad_plan')
            E("TS.leer()")
            steps(6)

        # ------------------------------------------------------------------ the pumpkin trebuchet ------------------------------------------------------------------
        if teil('katapult'):
            q = J("TS.platz('katapult', {}, [270, 90, 180, 0], -6, 2, -16, -5)")
            i = E(f"TS.setz('katapult', {{}}, {json.dumps(q)})")
            steps(8)
            time.sleep(0.6)
            steps(6)
            print('place', json.dumps(q), json.dumps(J(f"GBAU.warnings.filter(w => w.id === {i}).map(w => [w.lvl, w.k, w.text, w.grund])"), ensure_ascii=False), flush=True)
            sp = J(f"GB3D.LIVE.get({i}).B.spass")
            E("GBAU.view('walk')")
            steps(10)
            von_aussen(i, [4.6, 2.4, 1.7], [0, 0, 1.4], '20_katapult')
            von_aussen(i, [-2.4, -2.6, 1.6], [0, 0.1, 0.8], '21_katapult_nah')
            E(f"TS.hin({i}, 0.1, {sp['winde'][1] - 0.75}, 0, 1, 0)")
            steps(8)
            l0 = E("TS.taste()")
            pg.keyboard.press('e')
            steps(30)
            halb = J(f"({{ st: TS.X({i}).z.st, hold: !!PLAY.hold }})")
            for _ in range(14):
                if E("GGSPASS.arm.an && GGSPASS.arm.zu > 0.98"):
                    break
                steps(1, 0.05)
            fa = J("TS.faust()")
            ck('both fists lie round the handles of the winch', None not in fa and max(fa) < 0.05, json.dumps(fa))
            von_aussen(i, [3.4, -1.2, 1.5], [0, -0.2, 0.9], '22_katapult_winden')
            von_aussen(i, [1.5, -2.1, 1.25], [0, sp['winde'][1] - 0.15, 0.85], '28_katapult_winde_nah', 46)
            warte(f"TS.X({i}).z.st === 'bereit'", 20)
            steps(6)
            ck('E loads: the arm comes down click by click, the pumpkin lies in the sling', l0 == 'Kürbis laden' and halb['hold'] and E(f"TS.X({i}).z.st") == 'bereit' and E(f"!!TS.X({i}).z.K"), json.dumps([l0, halb]))
            seite('23_katapult_geladen')
            von_aussen(i, [2.7, -1.9, 1.2], [0, -0.7, 0.45], '24_katapult_geladen_nah', 50)
            # aiming: the frame follows the look; a stone more with Q
            k0 = E(f"GGSPWURF.kurs(TS.X({i}))")
            E("GAME.P.yaw += 14")
            steps(40)
            k1 = E(f"GGSPWURF.kurs(TS.X({i}))")
            pg.keyboard.press('q')
            steps(4)
            n1 = E(f"TS.X({i}).z.n")
            ck('the look turns the frame, Q puts more stones in', abs((k1 - k0) - 14) < 1.5 and n1 == 3, json.dumps([k0, k1, n1]))
            pg.keyboard.press('e')
            # the shot, picture by picture
            pz = J(f"(() => {{ const W = GBSPASS.katapultWeit(TS.X({i}).L.B.o, 3); return {{ weit: W.weit, los: GBSPREIN.schuss(Object.assign({{}}, W.M, {{ los: W.los }})).los.t }}; }})()")
            t, nr = 0, 0
            while t < 1.6:
                steps(1, 0.05)
                t += 0.05
                if nr < 5 and t > [0.3, 0.55, pz['los'] - 0.06, pz['los'] + 0.06, pz['los'] + 0.35][nr]:
                    von_aussen(i, [7.5, -0.5, 1.6], [0, -0.4, 2.6], f'25_katapult_wurf_{nr + 1}', 62)
                    nr += 1
            bild('26_katapult_flug')
            warte("GGSPWURF.S.wuerfe === 1", 15)
            w = J("GGSPWURF.S")
            steps(10)
            print('throw', json.dumps(w), json.dumps(pz), flush=True)
            ck('the pumpkin flies as far as the physics says (or into something on its way)', w['wuerfe'] == 1 and (w['treffer'] or abs(w['weit'] - pz['weit']) < 1.2), json.dumps([w, pz]))
            L = w['letzter']
            E(f"(() => {{ const P = GAME.P; TS.alt = {{ x: P.x, y: P.y, feet: P.feet, yaw: P.yaw, pitch: P.pitch, cam: P.cam, v: CAM3.want }}; CAM3.want = false; GAME.view({L['x']} - 1.3, {L['y']} - 1.1, {L['z']} + 1.35, 50, -36, 50); }})()")
            bild('27_katapult_geplatzt')
            E("TS.zurueck()")
            fl = J("GGSPWURF.bester()")
            ck('its distance is kept, a flag stands there', w['treffer'] != '' or (fl and abs(fl['w'] - w['weit']) < 0.06), json.dumps(fl))
            warte(f"TS.X({i}).z.st === 'ruhe'", 40)
            steps(10)
            ck('the arm comes to rest, nothing runs, E loads again', E("GGSPASS.LAUF.size") == 0 and E("TS.taste()") == 'Kürbis laden' and E("GGSPASS.S.nutzt") is None, str(E("TS.taste()")))
            # loaded, then Esc: unloaded without a shot
            pg.keyboard.press('e')
            warte(f"TS.X({i}).z.st === 'bereit'", 20)
            pg.keyboard.press('Escape')
            warte(f"TS.X({i}).z.st === 'ruhe'", 20)
            ck('Esc unloads it again', E("GGSPWURF.S.wuerfe") == 1 and E(f"!TS.X({i}).z.K") and not E("!!(HUD && HUD.open)"), '')
            E("GG.ansicht('plan')")
            steps(20)
            seite('2a_katapult_plan')
            E("TS.leer()")
            steps(6)
        g = lib.check_gl(pg, 16)
        ck('no shader takes more than 16 textures, none is broken', g[0], json.dumps(g[1])[:300])
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('ran through', False, repr(ex)[:300])
    ck.errors(errs)
    ck.done()

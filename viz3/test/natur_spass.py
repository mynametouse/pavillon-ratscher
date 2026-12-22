# natur-spass: funny things one can really build and use (gbau/gb_spass*.js, gg/gg_spass*.js) in the garden as Falko sees it (?lage=echt). Every part
# sets its thing on free ground, uses it with the real E, Q and Esc, and takes pictures from near and far. Parts: seilbahn, katapult, …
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

    # a picture from outside while somebody uses the thing (the camera goes back afterwards)
    def von_aussen(i, a, z, name, fov=55):
        E(f"TS.kam({i}, {json.dumps(a)}, {json.dumps(z)}, {fov})")
        lib.shot(pg, OUT, name)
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
            steps(80)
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

        # ------------------------------------------------------------------ the pumpkin trebuchet ------------------------------------------------------------------
        if teil('katapult'):
            q = J("TS.platz('katapult', {}, [270, 90, 180, 0], -9, 6, -30, 10)")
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
            von_aussen(i, [3.4, -1.2, 1.5], [0, -0.2, 0.9], '22_katapult_winden')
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

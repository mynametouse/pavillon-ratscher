# v25-roboter: the garden's helpers at work (pflege/rob_*.js, gbau/gb_mehr_pflege.js) in the garden as Falko sees it today (?lage=echt, phase 0).
# maeher: the robot mower at its station under the small green roof, on its lanes, the stripes on the lawn from the ground and from above, home when it
# rains and at dusk, waiting for feet.
#   python3 viz3/test/run.py --port 9331 --serve natur_roboter:maeher
# Pictures in out/natur_roboter/.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('natur_roboter')
ck = lib.Checks('natur_roboter')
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
  // what a thing costs in this view: draw calls and triangles with it less those without it
  kosten(id) { const L = GB3D.LIVE.get(id), R = GAME.R, mess = () => { GAME.shot(); const ar = R.info.autoReset; R.info.autoReset = false; R.info.reset(); GAME.shot(); const o = [R.info.render.calls, R.info.render.triangles]; R.info.autoReset = ar; return o; };
    const a = mess(); L.group.visible = false; const b = mess(); L.group.visible = true; GAME.shot(); return [a[0] - b[0], a[1] - b[1]]; }, // (no step in between: who is out of sight is taken off the list of things in use)
  taste: () => (PLAY.best ? PLAY.best.label() : null),
  // a day of the year (Thursday, 2 July 2026) and an hour of it, the clock stands still
  tag(m, d, h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; DN.e0 = Date.UTC(2026, m - 1, d) / 864e5 - Math.floor(CLOCK.t / 1440); DN.update(true); },
  // the draft is quiet and every mower knows its lawn
  bereit: () => [...ROBLEBEN.DA.values()].length > 0 && [...ROBLEBEN.DA.values()].every(T => T.F && T.Z.P && !T.arbeit),
  // the walker l metres off a point of the world, looking at it from the side w (degrees from north)
  bei(x, y, w, l, h, fov) { const a = w * Math.PI / 180, px = x + Math.sin(a) * l, py = y + Math.cos(a) * l, P = GAME.P, z = KERN.ground(x, y);
    P.x = px; P.y = py; P.feet = KERN.ground(px, py); P.vz = 0; P.air = false; P.cam = null; if (window.CAM3) CAM3.want = false;
    GAME.view(px, py, KERN.ground(px, py) + h, Math.atan2(x - px, y - py) * 180 / Math.PI, Math.atan2(z + 0.15 - KERN.ground(px, py) - h, l) * 180 / Math.PI, fov || 55); },
  leer() { GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); GG.waehle(null); },
};"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=os.environ.get('TIER', 'mittel'))
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')') or 'null')

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def bild(name):
        lib.shot(pg, OUT, name)

    def kosten(i, name):
        print('kosten', name, json.dumps(J(f"TS.kosten({i})")), flush=True)

    # a picture of a thing from a point of its own frame
    def von(i, a, z, name, fov=50):
        E(f"TS.kam({i}, {json.dumps(a)}, {json.dumps(z)}, {fov})")
        bild(name)

    def fuss(x, y):
        E(f"GG.ansicht('fuss', {{ x: {x}, y: {y} }})")
        steps(6)

    def teil(name):
        return not only or name in only

    try:
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.setRate && CLOCK.setRate('stop')")
        if not E("!!(window.GG && GG.on)"):
            E("KERN.scenario('gartenbau').run()")
        steps(10)
        E(HELP)
        E("TS.leer(); TS.tag(7, 2, 11.5); PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 21, hell: 0.9 })")
        steps(6)
        lib.settle_light(pg)

        if teil('maeher'):
            q = J("(p => p && ({ x: p.x, y: p.y, az: p.az }))(VSPLATZ.dock(VSSUI.graph()))")
            ck('a place for its station at the edge of the lawn', bool(q), q)
            i = E(f"GBAU.add('vs-maeher', {q['x']}, {q['y']}, {{ az: {q['az']}, o: {{ produkt: 'frei' }} }})")
            E("GG.waehle(null)")
            t0 = time.time()
            for _ in range(400):
                steps(5)
                if E("TS.bereit()"):
                    break
            g = J(f"ROBLEBEN.gebiet({i})")
            print('Rasen', json.dumps(g), 'nach', round(time.time() - t0, 1), 's, längster Schritt', E("ROBLEBEN.S.ms"), 'ms', flush=True)
            ck('it knows its lawn, in lanes', g and g['m2'] > 60 and g['bahnen'] > 10, g)
            E("(async () => { await ROBBILD.bereit; return 0; })()")
            print('Bild', json.dumps(J("ROBBILD.S")), flush=True)
            z = J(f"(Z => ({{ x: Z.x, y: Z.y, az: Z.az, tut: Z.tut, t: Z.t }}))(ROBLEBEN.S.maeher[{i}])")
            ck('before noon it is out on the lawn', z['tut'] == 'maehen' and z['t'] > 100, z)
            # from above: the stripes, today's across yesterday's
            for name, r, el in (('01_vogel', 34, 52), ('02_vogel_nah', 17, 38)):
                E(f"GAME.orbit({q['az'] + 300}, {r}, {el}, [{z['x']}, {z['y']}, 0.3])")
                steps(3)
                bild(name)
            # on foot
            fuss(z['x'] + 2.5, z['y'] + 2.5)
            steps(20)
            for name, w, l, h, fov in (('10_faehrt', 40, 2.4, 1.6, 50), ('11_faehrt_nah', 150, 1.05, 0.62, 50), ('12_faehrt_vorn', 0, 1.3, 0.5, 45)):
                z = J(f"(Z => ({{ x: Z.x, y: Z.y, az: Z.az }}))(ROBLEBEN.S.maeher[{i}])")
                E(f"TS.bei({z['x']}, {z['y']}, {z['az'] + w}, {l}, {h}, {fov})")
                bild(name)
            kosten(i, 'faehrt')
            z = J(f"(Z => ({{ x: Z.x, y: Z.y, az: Z.az }}))(ROBLEBEN.S.maeher[{i}])")
            for name, w, l in (('13_streifen_laengs', 180, 7), ('14_streifen_quer', 100, 6)):
                E(f"TS.bei({z['x']}, {z['y']}, {z['az'] + w}, {l}, 1.62, 60)")
                bild(name)
            # it drives while one looks
            a = J(f"(Z => ({{ x: Z.x, y: Z.y, weg: Z.weg }}))(ROBLEBEN.S.maeher[{i}])")
            E(f"TS.bei({a['x']}, {a['y']}, 90, 5, 1.62, 55)")
            steps(80)
            c = J(f"(Z => ({{ x: Z.x, y: Z.y, weg: Z.weg, tut: Z.tut }}))(ROBLEBEN.S.maeher[{i}])")
            ck('four seconds: a good metre further, no jump', 0.3 < c['weg'] - a['weg'] < 1.7, (a, c))
            ck('… inside the plot, not in the brook', E(f"(z => GBREGELN.inP([z.x, z.y], GPLAN.site().boundary) && GPLAN.site().brook(z.x, z.y) > 2.5)(ROBLEBEN.S.maeher[{i}])"))
            # feet in front of it
            E(f"(Z => {{ const a = Z.az * Math.PI / 180; GAME.P.x = Z.x + Math.sin(a) * 0.7; GAME.P.y = Z.y + Math.cos(a) * 0.7; }})(ROBLEBEN.S.maeher[{i}])")
            steps(20)
            a = J(f"(Z => ({{ w: Z.wartet, weg: Z.weg }}))(ROBLEBEN.S.maeher[{i}])")
            steps(10)
            ck('it waits for the feet in front of it', a['w'] > 0.4 and E(f"ROBLEBEN.S.maeher[{i}].weg") == a['weg'], a)
            # rain: home, nose first
            E(f"(Z => {{ GAME.P.x = Z.x + 4; GAME.P.y = Z.y + 4; }})(ROBLEBEN.S.maeher[{i}]); PFPLAN.quelle.wetter = () => ({{ regen: 1.2, nass: 0.7, temp: 15, hell: 0.3 }})")
            E(f"(() => {{ for (let k = 0; k < 4000 && ROBLEBEN.S.maeher[{i}].tut !== 'laden'; k++) ROBLEBEN.schritt(0.1); return 0; }})()")
            z = J(f"(Z => ({{ x: Z.x, y: Z.y, az: Z.az, tut: Z.tut }}))(ROBLEBEN.S.maeher[{i}])")
            ck('when it rains it goes home', z['tut'] == 'laden', z)
            for name, a, y, fov in (('20_station', [1.15, 1.75, 1.05], [0, -0.05, 0.22], 42), ('21_station_nah', [0.5, 1.15, 0.8], [0, 0.0, 0.18], 45), ('22_station_seite', [-1.5, 0.35, 0.55], [0, 0, 0.25], 45), ('23_station_weit', [2.6, 5.2, 1.62], [0, 0, 0.3], 50), ('24_dach', [0.55, 0.9, 1.15], [0, 0, 0.45], 45)):
                von(i, a, y, name, fov)
            kosten(i, 'station')
            E("TS.tag(7, 2, 21.6)")
            steps(4)
            lib.settle_light(pg)
            von(i, [1.15, 1.75, 1.05], [0, -0.05, 0.22], '25_station_abend', 42)
            ck('at dusk it stays at home', E(f"PFPLAN.fuer({i}).an") is False, J(f"PFPLAN.fuer({i})"))
            E(f"GBAU.remove({i})")
            steps(60)
            ck('taken away: its lawn grows again', E("Object.keys(ROBLEBEN.S.maeher).length") == 0)
        ck('no errors on the page', not errs, errs[:4])
    except Exception as e:  # noqa: BLE001 – the pictures so far are worth having
        import traceback
        traceback.print_exc()
        ck('the test ran to its end', False, str(e)[:300])
    ck.done()

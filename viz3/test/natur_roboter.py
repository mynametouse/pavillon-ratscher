# v25-roboter: the garden's helpers at work (pflege/rob_*.js, gbau/gb_mehr_pflege.js) in the garden as Falko sees it today (?lage=echt, phase 0).
# maeher: the robot mower at its station under the small green roof, on its lanes, the stripes on the lawn from the ground and from above, home when it
# rains and at dusk, waiting for feet.
# beet: the bed robot – planted, one picture out of each of its rounds, dark earth where it watered, home in the rain.
# wasser: the valve box shut and open, its valves, the mast in the wind, micro sprinklers over a vegetable bed, the wet earth under them.
# ernte: the net under a real tree of today, then under a planned apple tree in September, apples that roll into the crate. glas: the greenhouse that opens its sashes in the heat and shuts them at night.
# arm: the trial arm – reaches for a tomato, turns it off, lays it into its crate; the red button, the crate; folded at night.
# karre: the wheelbarrow comes along, stays where it is told to. trommel: a push at the crank, it swings out.
# huehner: hens in their run, a handful of grain, eggs, up the ramp at dusk, the hatch shut.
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
      const p = LAGE.nach(x, y), az = (((LAGE.an ? LAGE.az(a) : a) % 360) + 360) % 360;
      if (GBAU.state.items.some(i => Math.hypot(i.x - p[0], i.y - p[1]) < 3.6)) continue; // (not on what stands there already)
      const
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
    P.cam = null; const v = window.CAM3 && CAM3.want; CAM3.want = CAM3.on = false; // (no step in between: the figure's camera is switched off by hand)
    GAME.view(p[0], p[1], L.gz + a[2], Math.atan2(dx, dy) * 180 / Math.PI, Math.atan2(b[2] - a[2], d) * 180 / Math.PI, fov || 55);
    TS.alt.v = v; const F = window.AVATAR && AVATAR.fig; if (F && F.g) F.g.visible = false; }, // (the walker himself is not in the picture)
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
  leer() { GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); while (GPLAN.state.items.length) GPLAN.remove(GPLAN.state.items.length - 1); GG.waehle(null); },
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
        steps(50)  # (it flies there)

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
        # ---------------------------------------------------------------- the bed robot ----------------------------------------------------------------
        if teil('beet'):
            E("TS.leer(); TS.tag(7, 2, 11); PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 21, hell: 0.9 })") # (the mower's part ends in the rain)
            o = dict(w=3.4, bett='hoch')
            q = J(f"TS.platz('pf-beetroboter', {json.dumps(o)}, [90, 0, 60, 120], -9, 6, -16, 12, 1, 2)")
            i = E(f"TS.setz('pf-beetroboter', {json.dumps(o)}, {json.dumps(q)})")
            steps(10)
            E("(async () => { await ROBBILD.bereit; return 0; })()")
            E("(async () => { for (let k = 0; k < 100 && !GBKARTEN.bereit; k++) await new Promise(r => setTimeout(r, 200)); return 0; })()")
            steps(10)
            ck('the bed robot stands on free ground', q and q['n'] == 0, q)
            ck('… its bed is planted', E(f"(P => P.filter(p => p.t === 'pflanze').length + P.filter(p => p.t === 'gruen').reduce((s, p) => s + p.liste.length, 0))(GB3D.LIVE.get({i}).B.parts)") > 20)
            E("(async () => { if (window.GBSTAUDE) await GBSTAUDE.fertig(); return 0; })()")
            fuss(q['x'] + 2.5, q['y'] + 2.5)
            E(f"TS.hin({i}, 0.6, 2.4, 0.6, 0)")
            steps(4)
            von(i, [2.3, 2.5, 1.75], [0.1, 0, 0.55], '30_beet', 45)
            kosten(i, 'beet')
            # its rounds: a picture in the middle of each
            sicht = []
            for was, sek, name, a, z, fov in (
                ('giessen', 24, '31_giesst', None, None, 45), ('hacken', 21, '32_hackt', None, None, 45),
                ('messen', 24.5, '33_misst', None, None, 45), ('saeen', 14, '34_saat', None, None, 45), ('giessen', 3.3, '35_regal', [-0.75, 0.75, 1.2], [-1.5, 0.05, 0.62], 45)):
                E(f"ROBBEETLEBEN.runde({i}, '{was}')")
                E(f"(() => {{ for (let k = 0; k < {int(sek * 20)}; k++) ROBBEETLEBEN.schritt(0.05); return 0; }})()")
                p = J(f"(q => ({{ x: q.x, y: q.y, z: q.z, tut: q.tut, werk: q.werk }}))(ROBBEETLEBEN.DA.get({i}).q)")
                if a:
                    von(i, a, z, name, fov)
                else:
                    # on until it is at work
                    for _ in range(500):
                        if p['tut'] in ('giesst', 'hackt', 'misst', 'sät'):
                            break
                        E(f"ROBBEETLEBEN.schritt(0.05)")
                        p = J(f"(q => ({{ x: q.x, y: q.y, z: q.z, tut: q.tut, werk: q.werk }}))(ROBBEETLEBEN.DA.get({i}).q)")
                    E(f"(() => {{ for (let k = 0; k < 16; k++) ROBBEETLEBEN.schritt(0.05); return 0; }})()")
                    von(i, [p['x'] + 0.55, p['y'] + 0.95, 1.2], [p['x'], p['y'], 0.5], name, fov)
                print('Runde', was, json.dumps(p), flush=True)
                # (what stands in the garden, not what the runtime holds: gb_3d.js builds a thing with plants anew without a word)
                sicht.append(J(f"(g => {{ const L = []; g.traverse(m => L.push(m)); const p = L.find(m => m.userData.vsb === 'portal'); return {{ x: p ? p.position.x : 0, nass: L.some(m => m.userData.vsb === 'strahl' && m.visible) }}; }})(GB3D.LIVE.get({i}).group)"))
            ck('the portal that one sees drives along the bed, and water falls when it waters', max(e['x'] for e in sicht) - min(e['x'] for e in sicht) > 0.2 and sicht[0]['nass'] and not sicht[1]['nass'], sicht)
            E(f"(() => {{ for (let k = 0; k < 2400; k++) ROBBEETLEBEN.schritt(0.05); return 0; }})()")
            von(i, [0.9, 1.7, 1.65], [0.2, -0.1, 0.45], '36_nass', 50)
            n = J(f"(T => ({{ nass: T.nass.reduce((a, b) => a + (b > 0.4 ? 1 : 0), 0) / T.nass.length, was: T.was }}))(ROBBEETLEBEN.DA.get({i}))")
            ck('it has watered: dark earth round the plants, dry between them', 0.05 < n['nass'] < 0.7, n)
            von(i, [2.75, -1.1, 1.15], [1.5, -0.25, 0.4], '37_kasten', 42)
            # what it looks like standing in front of it
            E(f"TS.hin({i}, 0.4, 1.9, 0.2, 0)")
            von(i, [0.4, 1.9, 1.62], [0.0, 0.0, 0.6], '38_davor', 65)
            E("PFPLAN.quelle.wetter = () => ({ regen: 1.2, nass: 0.7, temp: 15, hell: 0.3 })")
            E(f"(() => {{ for (let k = 0; k < 900; k++) ROBBEETLEBEN.schritt(0.05); return 0; }})()")
            ck('in the rain it waits at its place, nothing in its hand', E(f"(T => !T.q.werk && Math.abs(T.q.x - T.M.start[0]) < 0.01)(ROBBEETLEBEN.DA.get({i}))"), J(f"ROBBEETLEBEN.DA.get({i}).q"))
            E("PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 21, hell: 0.9 })")
        # ---------------------------------------------------------------- watering ----------------------------------------------------------------
        if teil('wasser'):
            E("TS.leer(); TS.tag(7, 2, 11)")
            P = {}
            for typ, o, azs in (('pf-ventile', dict(kreise='6'), [90, 60, 120]), ('gemuese', dict(w=3.4, d=1.4), [90]), ('pf-fuehler', {}, [200])):
                q = J(f"TS.platz('{typ}', {json.dumps(o)}, {azs}, -9, 6, -16, 12, 1, 2)")
                P[typ] = (E(f"TS.setz('{typ}', {json.dumps(o)}, {json.dumps(q)})"), q)
                steps(3)
            q = P['gemuese'][1]
            P['pf-mikro'] = (E(f"TS.setz('pf-mikro', {{ w: 3.2, d: 1.2 }}, {json.dumps(q)})"), q)
            steps(8)
            E("(async () => { await ROBBILD.bereit; return 0; })()")
            ck('box, mast and sprinklers stand', all(v[1] and v[1]['n'] == 0 for k, v in P.items()), P)
            i, q = P['pf-ventile']
            fuss(q['x'] + 1.5, q['y'] + 1.5)
            E(f"TS.hin({i}, 0.1, 1.2, 0, 0)")
            steps(12)
            von(i, [0.7, 1.75, 1.3], [0, 0, 0.35], '40_truhe_zu', 42)
            ck('… at the button: its lid', 'Ventilkasten' in (E("TS.taste()") or ''), E("TS.taste()"))
            E(f"ROBWASSERLEBEN.deckel({i}, true); ROBWASSERLEBEN.probe(20)")
            steps(50)
            E(f"TS.hin({i}, 0.1, 1.2, 0, 0)")
            von(i, [0.45, 1.25, 1.45], [0, 0, 0.42], '41_truhe', 45)
            von(i, [0.14, 0.52, 0.98], [-0.1, -0.04, 0.36], '42_ventile', 48)
            kosten(i, 'truhe')
            i, q = P['pf-fuehler']
            for name, a, z, fov in (('43_mast', [1.1, 1.9, 1.62], [0, 0, 1.0], 55), ('44_mast_nah', [0.6, 0.9, 1.65], [0, 0.02, 1.5], 45)):
                von(i, a, z, name, fov)
            i, q = P['pf-mikro']
            E(f"TS.hin({i}, 0.3, -2.0, 0, 0)")
            steps(4)
            von(i, [1.3, -1.9, 1.4], [0.2, 0, 0.3], '45_mikro_trocken', 50)
            E("ROBWASSERLEBEN.probe(20)")
            E("(() => { for (let k = 0; k < 500; k++) ROBWASSERLEBEN.schritt(0.05); return 0; })()")
            von(i, [1.3, -1.9, 1.4], [0.2, 0, 0.3], '46_mikro', 50)
            von(i, [0.75, -1.25, 0.95], [0.2, 0, 0.45], '47_mikro_nah', 50)
            ck('the earth under them is wet', E(f"ROBWASSERLEBEN.DA.get({i}).feucht") > 0.4)
            ck('… and their fine rain is seen', E(f"GB3D.LIVE.get({i}).group.children.filter(m => m.name === 'rob regen' && m.visible).length") == 1)
        # ---------------------------------------------------------------- the harvest net under the old apple tree ----------------------------------------------------------------
        if teil('ernte'):
            E("TS.leer(); TS.tag(9, 17, 14)")
            o = dict(w=3.6, d=3.8)
            # under a real tree of today: the one with the most room round it, its trunk in the net's opening
            q = J("""(() => { const S = GPLAN.site(), o = GBKAT.opts('pf-netz', {}), M = ROBERNTE.masse(o); let b = null;
              for (const t of S.trees) for (const az of [0, 45, 90, 135, 180, 225, 270, 315]) { const a = az * Math.PI / 180, r = { c: Math.sin(a), s: Math.cos(a), cx: 0, cy: 0 }, d = GB3D.toSite(r, M.stamm[0], M.stamm[1]),
                x = t[0] - d[0], y = t[1] - d[1], n = GBREGELN.check([{ id: 9999, typ: 'pf-netz', x, y, az, B: GBBAU.build('pf-netz', o) }], S, { plants: [] }).filter(w => w.lvl === 'warn').length;
                if (!b || n < b.n) b = { x, y, az, n, baum: [t[0], t[1], t[2]] }; } return b; })()""")
            ck('a tree of today takes the net without a warning', q and q['n'] == 0, q)
            # the pictures: under an apple tree of the plan, ten years old, on free ground (the branches of today's trees hang down to the grass)
            q = J(f"TS.platz('pf-netz', {json.dumps(o)}, [90, 0, 60, 120, 270], -9, 6, -16, 12, 1, 2)")
            i = E(f"TS.setz('pf-netz', {json.dumps(o)}, {json.dumps(q)})")
            steps(4)
            E(f"(M => {{ const L = GB3D.LIVE.get({i}), p = GB3D.toSite(L.r, M.stamm[0], M.stamm[1]); GPLAN.setShow(true); GPLAN.setAge(10); GPLAN.add('apfel-rebella', p[0], p[1], {{ quiet: true }}); GPLAN.changed && GPLAN.changed({{ now: true }}); }})(ROBERNTE.masse(GBKAT.opts('pf-netz', {json.dumps(o)})))")
            steps(8)
            E("(async () => { await ROBBILD.bereit; return 0; })()")
            fuss(q['x'] + 3, q['y'] + 3)
            E(f"TS.hin({i}, 0.9, 2.9, 0, 0)")
            steps(6)
            von(i, [2.9, 4.1, 1.9], [0, 0.2, 0.75], '50_netz', 55)
            von(i, [1.35, 2.75, 1.25], [0.15, 1.3, 0.3], '51_kiste', 45)
            E(f"ROBERNTELEBEN.falle({i}, 7)")
            E("(() => { for (let k = 0; k < 46; k++) ROBERNTELEBEN.schritt(0.05); return 0; })()")
            von(i, [1.7, 2.6, 1.75], [0, 0.4, 0.75], '52_rollt', 55)
            n = E(f"ROBERNTELEBEN.DA.get({i}).F.length")
            ck('shaken: apples are on their way', n >= 3, n)
            v = E(f"ROBERNTELEBEN.DA.get({i}).voll")
            E("(() => { for (let k = 0; k < 240; k++) ROBERNTELEBEN.schritt(0.05); return 0; })()")
            ck('… and in the crate', E(f"ROBERNTELEBEN.DA.get({i}).voll") > v + 0.05 or v > 0.93, v)
            kosten(i, 'netz')
        # ---------------------------------------------------------------- the greenhouse that airs itself ----------------------------------------------------------------
        if teil('glas'):
            E("TS.leer(); TS.tag(7, 2, 13); PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 27, hell: 0.95 })")
            q = J("TS.platz('gewaechshaus', {}, [90, 0, 45], -9, 6, -16, 12, 1, 2)")
            i = E(f"TS.setz('gewaechshaus', {{ klima: 'wachs' }}, {json.dumps(q)})")
            steps(8)
            E("(async () => { await ROBBILD.bereit; if (window.GBSTAUDE) await GBSTAUDE.fertig(); return 0; })()")
            fuss(q['x'] + 4, q['y'] + 4)
            E(f"TS.hin({i}, 0.9, 3.4, 0, 0)")
            steps(20)
            g = J(f"(T => T && ({{ offen: T.offen, tuch: T.tuch }}))(ROBGLASLEBEN.DA.get({i}))")
            ck('in the heat its sashes are open, the cloth drawn', g and g['offen'] > 0.8, g)
            von(i, [3.6, 3.6, 3.1], [0, 0, 1.9], '55_glas_offen', 45)
            von(i, [0.25, 0.9, 1.9], [0.35, -0.6, 2.5], '56_glas_innen', 70)
            von(i, [0.1, 1.0, 1.75], [-0.7, -0.4, 0.45], '58_glas_tropf', 60)
            E("PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 9, hell: 0.2 }); CLOCK.t += 9 * 60; DN.update(true)")
            E("(() => { for (let k = 0; k < 900; k++) ROBGLASLEBEN.schritt(0.05); return 0; })()")
            g = J(f"(T => T && ({{ offen: T.offen, tuch: T.tuch }}))(ROBGLASLEBEN.DA.get({i}))")
            ck('in the cool of the evening they are shut again', g and g['offen'] < 0.05 and g['tuch'] == 0, g)
            E("CLOCK.t -= 9 * 60; DN.update(true); PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 9, hell: 0.9 })")
            steps(3)
            von(i, [3.6, 3.6, 3.1], [0, 0, 1.9], '57_glas_zu', 45)
        # ---------------------------------------------------------------- the hens ----------------------------------------------------------------
        if teil('huehner'):
            E("TS.leer(); TS.tag(5, 14, 10.5); PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 17, hell: 0.9 })")
            q = J("TS.platz('pf-huehner', {}, [90, 0, 60, 120, 180, 270], -9, 6, -16, 12, 1, 2)")
            i = E(f"TS.setz('pf-huehner', {{}}, {json.dumps(q)})")
            steps(8)
            E("(async () => { await ROBBILD.bereit; return 0; })()")
            fuss(q['x'] + 5, q['y'] + 5)
            E(f"TS.hin({i}, 0.3, 3.6, 0.2, 0)")
            steps(20)
            H = lambda: J(f"(T => T && ({{ auf: T.auf, hell: T.hell, eier: T.eier, H: T.H.map(h => ({{ x: +h.x.toFixed(2), y: +h.y.toFixed(2), z: +h.z.toFixed(2), az: Math.round(h.az), tut: h.tut, auf: h.auf }})) }}))(ROBHUEHNERLEBEN.DA.get({i}))")
            lauf = lambda s: E(f"(() => {{ for (let k = 0; k < {int(s * 20)}; k++) ROBHUEHNERLEBEN.schritt(0.05); return 0; }})()")
            z = H()
            ck('by day the hatch is up and four hens are out', z and z['auf'] == 1 and len(z['H']) == 4 and not any(h['auf'] for h in z['H']), z)
            von(i, [3.3, 4.3, 1.75], [-0.1, 0, 0.55], '60_huehner', 48)
            von(i, [1.6, 2.1, 1.5], [-0.8, 0.0, 0.75], '61_huehner_klappe', 50)
            # two minutes of their life: nobody through the wire, nobody through a post or the bucket
            r = J(f"""(() => {{ const T = ROBHUEHNERLEBEN.DA.get({i}), R = ROBHUEHNER, b = {{ aus: 0, drin: 0, weg: 0, sprung: 0, tut: {{}} }}; let p = T.H.map(h => [h.x, h.y]); const t0 = performance.now();
              for (let k = 0; k < 2400; k++) {{ ROBHUEHNERLEBEN.schritt(0.05); T.H.forEach((h, j) => {{ const l = Math.hypot(h.x - p[j][0], h.y - p[j][1]); b.weg += l; if (l > 0.12) b.sprung++; p[j] = [h.x, h.y]; b.tut[h.tut] = (b.tut[h.tut] || 0) + 1;
                if (h.auf) return; if (h.x < R.RAND.x0 - 0.02 || h.x > R.RAND.x1 + 0.02 || h.y < R.RAND.y0 - 0.02 || h.y > R.RAND.y1 + 0.02) b.aus++; if (R.HIND.some(q => Math.hypot(h.x - q[0], h.y - q[1]) < q[2] - 0.05)) b.drin++; }}); }}
              b.ms = (performance.now() - t0) / 2400; return b; }})()""")
            ck('two minutes: they walk about, inside the run, round what stands there', r['weg'] > 6 and not r['aus'] and not r['drin'] and not r['sprung'], r)
            h = H()['H'][0]
            von(i, [h['x'] + 0.75, h['y'] + 0.75, 0.6], [h['x'], h['y'], 0.2], '62_huhn_nah', 45)
            kosten(i, 'huehner')
            # a handful of grain
            E(f"TS.hin({i}, 0.3, 1.75, 0.3, 0)")
            steps(12)
            ck('… at the fence: a handful of grain', 'Körner' in (E("TS.taste()") or ''), E("TS.taste()"))
            E(f"ROBHUEHNERLEBEN.streuen({i}, [0.45, 1.75])")
            lauf(5)
            z = H()
            ck('they come running', sum(1 for h in z['H'] if h['tut'] == 'frisst') >= 3, z)
            von(i, [0.6, 2.0, 1.45], [0.4, 0.7, 0.12], '63_koerner', 50)
            # the nest
            E(f"TS.hin({i}, -1.78, 1.55, -1.78, 0)")
            steps(12)
            ck('… at the nest: the eggs', 'Eier' in (E("TS.taste()") or '') or H()['eier'] == 0, E("TS.taste()"))
            n = H()['eier']
            E(f"ROBHUEHNERLEBEN.sammle({i})")
            lauf(1.2)
            von(i, [-1.7, 1.42, 1.62], [-1.79, 0.66, 0.66], '64_nest', 45)
            lauf(6)
            ck('… taken out', n > 0 and H()['eier'] == 0, n)
            # dusk: one after the other up the ramp, then the hatch comes down
            E("TS.uhr(20.95)")
            E(f"TS.hin({i}, 0.9, 3.0, 0, 0)")
            steps(14)
            z = H()
            E("CLOCK.t += 35; DN.update(true)")
            # (they come from where they are, each in her own time: looked at when the first is on the ramp)
            for _ in range(30):
                lauf(1.5)
                y = H()
                if any(h['auf'] for h in y['H']): break
            lib.settle_light(pg)
            von(i, [1.5, 1.9, 1.35], [-0.5, 0.0, 0.5], '65_abend', 50)
            lauf(70)
            w = H()
            ck('at dusk they go in, one after the other, then the hatch comes down', z['auf'] == 1 and any(h['auf'] for h in y['H']) and not all(h['auf'] == 'stange' for h in y['H']) and y['auf'] == 1 and all(h['auf'] == 'stange' for h in w['H']) and w['auf'] == 0, [z, y, w])
            von(i, [1.5, 1.9, 1.35], [-0.6, 0.0, 0.6], '66_zu', 50)
            E("TS.uhr(11)")
            lauf(2)
            ck('in the morning they are out again', H()['auf'] == 1, H())
        # ---------------------------------------------------------------- the picking arm ----------------------------------------------------------------
        if teil('arm'):
            E("TS.leer(); TS.tag(8, 20, 11); PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 23, hell: 0.9 })")
            q = J("TS.platz('pf-erntearm', {}, [90, 0, 60, 120, 180, 270], -9, 6, -16, 12, 1, 2)")
            i = E(f"TS.setz('pf-erntearm', {{}}, {json.dumps(q)})")
            steps(8)
            E("(async () => { await ROBBILD.bereit; if (window.GBSTAUDE) await GBSTAUDE.fertig(); return 0; })()")
            fuss(q['x'] + 4, q['y'] + 4)
            E(f"TS.hin({i}, 0.2, 2.6, 0.2, 0)")
            steps(10)
            H = lambda: J(f"(T => T && ({{ x: +T.q.x.toFixed(3), r: +T.q.r.toFixed(3), z: +T.q.z.toFixed(3), tut: T.tut, i: T.i, hat: T.hat, korb: T.korb, reif: T.reif.reduce((a, b) => a + b, 0), halt: T.halt }}))(ROBARMLEBEN.DA.get({i}))")
            lauf = lambda s: E(f"(() => {{ for (let k = 0; k < {int(s * 20)}; k++) ROBARMLEBEN.schritt(0.05); return 0; }})()")
            # on until the moment asked for: its fingers round a tomato, the tomato over the crate
            bis = lambda was: E(f"(() => {{ const T = ROBARMLEBEN.DA.get({i}); for (let k = 0; k < 900; k++) {{ if ({was}) return k; ROBARMLEBEN.schritt(0.025); }} return -1; }})()")
            z = H()
            ck('in August it is at work, tomatoes hang there', z and z['tut'] == 'erntet' and z['reif'] > 5, z)
            von(i, [2.3, 2.9, 1.65], [0.05, 0, 0.8], '70_arm', 45)
            ck('it closes its fingers round one', bis("T.hat && T.weg && T.t > T.weg.find(e => e[2] === 'greift')[0] + 0.05") >= 0, H())
            z = H()
            von(i, [z['x'] + 1.05, 1.2, 1.4], [z['x'] + 0.05, 0, 0.95], '71_greift', 45)
            von(i, [z['x'] + 0.5, 0.42, z['z'] + 0.22], [z['x'], -0.02, z['z']], '72_hand', 45)
            ck('… and carries it over the crate', bis("T.hat && T.weg && T.t > T.weg.find(e => e[2] === 'legt')[0] - 0.42") >= 0, H())
            z = H()
            von(i, [z['x'] + 0.95, 1.25, 1.35], [z['x'] + 0.22, 0.15, 0.7], '73_legt', 45)
            n = z['korb']
            lauf(30)
            z = H()
            ck('half a minute later three more lie in it', z['korb'] >= n + 2, [n, z])
            kosten(i, 'arm')
            E(f"TS.hin({i}, 1.12, 1.35, 1.12, 0)")
            steps(12)
            t1 = E("TS.taste()")
            E(f"ROBARMLEBEN.halt({i}, true)")
            a = H()
            lauf(2)
            ck('the red button stops it', 'Knopf' in (t1 or '') and H()['x'] == a['x'] and H()['z'] == a['z'], [t1, a, H()])
            E(f"ROBARMLEBEN.halt({i}, false); TS.uhr(22.5)")
            lauf(25)
            z = H()
            ck('at night it is folded', z['tut'] == 'ruht' and abs(z['r'] - 0.3) < 0.01, z)
            E("TS.tag(1, 14, 12)")
            lauf(2)
            # (its plants change with the week: the thing is built anew when their models are there – then one more step of the page, as in every picture)
            E("GBSTAUDE.fertig().then(() => 1, () => 1)")
            steps(6)
            w = J(f"(T => {{ const a = T.m.reif[0].geometry.attributes.position.array; return {{ neu: T.L === GB3D.LIVE.get({i}), drin: T.L.group.children.includes(T.m.reif[0]), zeit: T.zeit, warum: PFPLAN.fuer({i}).warum, zu: a[0] === a[3] && a[1] === a[4] && a[2] === a[5] }}; }})(ROBARMLEBEN.DA.get({i}))")
            ck('in January no tomato hangs in the air', w['neu'] and w['drin'] and w['zu'], w)
            von(i, [2.3, 2.9, 1.65], [0.05, 0, 0.8], '74_winter', 45)
            w = J(f"(T => {{ const L = GB3D.LIVE.get({i}), m = L.group.children.find(q => q.userData.vsb === 'reif'), a = m.geometry.attributes.position.array; return {{ neu: T.L === L, zu: a[0] === a[3] && a[1] === a[4] && a[2] === a[5] }}; }})(ROBARMLEBEN.DA.get({i}))")
            ck('… and so it is in the picture', w['zu'], w)
        # ---------------------------------------------------------------- the barrow that comes along ----------------------------------------------------------------
        if teil('karre'):
            E("TS.leer(); TS.tag(7, 2, 16); PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 21, hell: 0.9 })")
            q = J("TS.platz('pf-karre', {}, [90, 0, 45], -7, 5, -14, 4, 1, 2)")
            i = E(f"TS.setz('pf-karre', {{}}, {json.dumps(q)})")
            steps(6)
            E("(async () => { await ROBBILD.bereit; return 0; })()")
            fuss(q['x'] + 2, q['y'] + 2)
            K = lambda: J(f"(T => T && ({{ x: +T.Z.x.toFixed(2), y: +T.Z.y.toFixed(2), az: Math.round(T.Z.az), v: +T.Z.v.toFixed(2), folgt: T.folgt, d: +Math.hypot(GAME.P.x - T.Z.x, GAME.P.y - T.Z.y).toFixed(2), heim: +Math.hypot(T.heim[0] - T.Z.x, T.heim[1] - T.Z.y).toFixed(2) }}))(ROBKARRELEBEN.DA.get({i}))")
            von(i, [1.25, 1.5, 1.2], [0, 0, 0.4], '80_karre', 45)
            von(i, [-0.95, -1.35, 1.2], [0, -0.1, 0.4], '81_karre_hinten', 45)
            E(f"TS.hin({i}, 0.9, 0.9, 0, 0)")
            steps(8)
            ck('beside the barrow: it can come along', 'Karre mitnehmen' in (E("TS.taste()") or ''), E("TS.taste()"))
            E(f"ROBKARRELEBEN.komm({i}, true)")
            # a walk: towards the middle of the garden, then round a bend
            E("(() => { const m = LAGE.nach(0, -5), P = GAME.P; P.yaw = Math.atan2(m[0] - P.x, m[1] - P.y) * 180 / Math.PI; P.body = P.yaw; return 0; })()")
            weg = []
            for turn in (0, 0, 0, 0.35, 0.35, 0):
                E(f"GAME.step(1, 1, {turn})")
                weg.append(K())
            ck('it comes along, a good metre behind', weg[-1]['heim'] > 2.5 and all(0.9 < w['d'] < 4.5 for w in weg), weg)
            a = K()
            z = J("[GAME.P.x, GAME.P.y]")
            E(f"(() => {{ const T = ROBKARRELEBEN.DA.get({i}), P = GAME.P, w = Math.atan2(P.x - T.Z.x, P.y - T.Z.y), c = Math.cos(w), s = Math.sin(w), p = [T.Z.x + s * 1.9 + c * 1.5, T.Z.y + c * 1.9 - s * 1.5]; if (window.AVATAR && AVATAR.fig) AVATAR.fig.g.visible = false; CAM3.want = false; GAME.view(p[0], p[1], KERN.ground(p[0], p[1]) + 1.3, Math.atan2(T.Z.x - p[0], T.Z.y - p[1]) * 180 / Math.PI, -20, 50); P.x = p[0]; }})()")
            bild('82_karre_folgt')
            E(f"GAME.P.x = {z[0]}; GAME.P.y = {z[1]}")
            steps(90)
            b_ = K()
            ck('who stands still has it standing behind him', b_['v'] < 0.05 and 1.0 < b_['d'] < 2.4, b_)
            E(f"ROBKARRELEBEN.komm({i}, false)")
            E("GAME.step(2, 1)")
            c = K()
            ck('left behind it stays', abs(c['x'] - b_['x']) < 0.15 and abs(c['y'] - b_['y']) < 0.15 and c['d'] > b_['d'] + 1, c)
        # ---------------------------------------------------------------- the compost drum ----------------------------------------------------------------
        if teil('trommel'):
            E("TS.leer(); TS.tag(7, 2, 16); PFPLAN.quelle.wetter = () => ({ regen: 0, nass: 0, temp: 21, hell: 0.9 })")
            q = J("TS.platz('pf-trommel', {}, [90, 0, 45], -7, 5, -14, 4, 1, 2)")
            i = E(f"TS.setz('pf-trommel', {{}}, {json.dumps(q)})")
            steps(6)
            E("(async () => { await ROBBILD.bereit; return 0; })()")
            fuss(q['x'] + 2, q['y'] + 2)
            von(i, [1.25, 1.75, 1.5], [0, 0, 0.55], '85_trommel', 45)
            E(f"TS.hin({i}, 0.35, 1.1, 0.3, 0)")
            steps(8)
            ck('at the crank: turn it', E("TS.taste()") == 'Trommel drehen', E("TS.taste()"))
            E(f"ROBTROMMELLEBEN.stoss({i})")
            Z = lambda: J(f"ROBTROMMELLEBEN.DA.get({i}).Z")
            E("(() => { for (let k = 0; k < 14; k++) ROBTROMMELLEBEN.schritt(0.05); return 0; })()")
            a = Z()
            von(i, [1.25, 1.75, 1.5], [0, 0, 0.55], '86_trommel_dreht', 45)
            E("(() => { for (let k = 0; k < 500; k++) ROBTROMMELLEBEN.schritt(0.05); return 0; })()")
            ck('it goes round and swings out with the hatch on top', a['a'] > 1.5 and Z()['a'] == 0 and Z()['w'] == 0, [a, Z()])
        ck('no errors on the page', not errs, errs[:4])
    except Exception as e:  # noqa: BLE001 – the pictures so far are worth having
        import traceback
        traceback.print_exc()
        ck('the test ran to its end', False, str(e)[:300])
    ck.done()

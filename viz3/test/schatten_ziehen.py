# schatten-ziehen (E5.3, 24.12.2026): how expensive is the sun's shadow pass while a planned garden bench is dragged
# in the Vogelblick – a measurement, no thresholds (the numbers for the E5.3 decision; the laptop's time for this case
# is not measured yet, G-042). With and without the bundles (SCHATTENWAHL.set({ buendel }), the rest of the change stays
# on), dragged slowly (a step and a picture after every move) and quickly (all moves, then one step and a picture).
# Vorbild: viz3/test/garten_buendel_schatten.py (the BS hook, the bench, the Vogelblick).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8951 --serve schatten_ziehen
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TIER = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] in ('hoch', 'mittel', 'schnell') else 'mittel'
OUT = lib.out('garten_schatten_ziehen' + ('' if TIER == 'mittel' else '_' + TIER))
ck = lib.Checks('schatten_ziehen')

# the laptop's graphics (Dell Latitude 7290, Intel UHD 620): the app then stands as on the laptop (tier "mittel")
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGLRenderingContext); pat(window.WebGL2RenderingContext); })();"""

# the sun's shadow pass, counted: its draw calls and triangles (BS.c) and the passes themselves, timed (BS.sm)
HELP = r"""window.BS = {
  c: { calls: 0, tris: 0 }, sm: { n: 0, ms: 0 },
  sun() { return GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow); },
  hook() { if (BS.hooked) return; BS.hooked = true; const R = GAME.R, rbd = R.renderBufferDirect, SC = BS.sun().shadow.camera;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      if (camera === SC && !scene && !(group && group.count < 0)) { const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0;
        BS.c.calls++; BS.c.tris += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); }
      return rbd.call(this, camera, scene, geometry, material, object, group); };
    const sm = R.shadowMap, r0 = sm.render;
    sm.render = function (lights, scn, camera) { const due = sm.needsUpdate && lights.indexOf(BS.sun()) >= 0, t0 = performance.now();
      try { return r0.call(sm, lights, scn, camera); } finally { if (due) { BS.sm.n++; BS.sm.ms += performance.now() - t0; } } }; },
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  it: id => { const i = GBAU.state.items.find(q => q.id === id); return i ? [i.x, i.y] : null; },
  reset() { BS.c.calls = 0; BS.c.tris = 0; BS.sm.n = 0; BS.sm.ms = 0; },
}"""

res = {'tier': TIER, 'zug': {}}
A = (3, -27)
B = (5, -25.5)

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=TIER)
    pg.add_init_script(GPU)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    try:
        lib.garten(pg, port, '?gg&wetter=klar')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        for _ in range(10):
            E("GAME.step(0.05)")
        time.sleep(1.0)
        st = J("({ tier: GAME.RENDER ? GAME.RENDER.tier : null, map: BS.sun().shadow.mapSize.x, half: BS.sun().shadow.camera.right, an: SCHATTENWAHL.state().an, buendel: SCHATTENWAHL.state().buendel.an })")
        print('stand', json.dumps(st), flush=True)
        ck(f'the tier "{TIER}" stands (map {st["map"]}², box ±{st["half"]} m), the change is on',
           st['map'] == {'hoch': 4096, 'mittel': 2048, 'schnell': 1024}[TIER] and st['an'] is True, json.dumps(st))
        # the bench to drag (a planned garden bench, as in the brief's example)
        bid = E("GBAU.add('gartenbank', 3, -27, {})")
        for _ in range(4):
            E("GAME.step(0.05)")
        E("GAME.orbit(205, 50, 40, [3, -27, 0.4])")
        for _ in range(6):
            E("GAME.step(0.05)")
        E("GAME.shot(); BS.hook(); 0")
        lib.shot(pg, OUT, 'bank_start')

        def zug(mode, frm, to, langsam, n=10):
            """One drag: set the mode, reset the counters, move the bench from frm to to (slowly or quickly), read the numbers."""
            E("SCHATTENWAHL.schalte(true); SCHATTENWAHL.set({ buendel: " + mode + " }); GAME.shot(); BS.reset(); 0")
            p0 = J(f"BS.scr({frm[0]}, {frm[1]}, 0.3)")
            p1 = J(f"BS.scr({to[0]}, {to[1]}, 0.3)")
            wo0 = J(f"BS.it({bid})")
            pg.mouse.move(p0[0], p0[1])
            pg.mouse.down()
            for k in range(1, n + 1):
                pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n, steps=2)
                if langsam:
                    E("GAME.step(0.05); GAME.shot()")
                    time.sleep(0.12)
            pg.mouse.up()
            E("GAME.step(0.05); GAME.shot()")
            r = J("({ n: BS.sm.n, calls: BS.c.calls, tris: BS.c.tris, ms: +BS.sm.ms.toFixed(1), half: BS.sun().shadow.camera.right, map: BS.sun().shadow.mapSize.x })")
            r['wo'] = J(f"BS.it({bid})")
            r['proKarte'] = {'calls': round(r['calls'] / max(1, r['n']), 1), 'ms': round(r['ms'] / max(1, r['n']), 1)}
            r['bewegt'] = r['wo'] and wo0 and (abs(r['wo'][0] - wo0[0]) + abs(r['wo'][1] - wo0[1])) > 0.3
            return r

        # the four measurements: with/without the bundles, dragged slowly/quickly (the bench goes back and forth)
        for mode, name in (('true', 'mit'), ('false', 'ohne')):
            for langsam, name2 in ((True, 'langsam'), (False, 'schnell')):
                frm, to = (A, B) if langsam else (B, A)
                r = zug(mode, frm, to, langsam)
                res['zug'][f'{name}_{name2}'] = r
                print('zug', name, name2, json.dumps(r), flush=True)
        E("GAME.shot()")
        lib.shot(pg, OUT, 'bank_ende')
    except Exception as ex:
        ck('the run came to its end', False, repr(ex)[:300])

    z = res.get('zug', {})
    for k in ('mit_langsam', 'mit_schnell', 'ohne_langsam', 'ohne_schnell'):
        r = z.get(k)
        ck(f'{k}: measured (shadow maps {r["n"] if r else "?"}, {r["proKarte"]["calls"] if r else "?"} calls and {r["proKarte"]["ms"] if r else "?"} ms per map), the bench went along',
           r is not None and r['n'] >= 1 and r['calls'] >= 1 and r['ms'] >= 0 and r['bewegt'], json.dumps(r))
    ck('the slow drag drew as many shadow maps as the quick one or more (it renders on every move)',
       z.get('mit_langsam', {}).get('n', 0) >= z.get('mit_schnell', {}).get('n', 0) and z.get('ohne_langsam', {}).get('n', 0) >= z.get('ohne_schnell', {}).get('n', 0),
       json.dumps({k: v.get('n') for k, v in z.items()}))
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
    pg.close()

json.dump(res, open(os.path.join(OUT, 'schatten_ziehen.json'), 'w'), indent=1)
sys.exit(ck.done())

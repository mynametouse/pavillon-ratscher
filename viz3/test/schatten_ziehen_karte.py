# schatten-ziehen-karte (22.12.2026, E5.3 „Schatten beim Ziehen“): a guard (Wächter) for the sun shadow map while a
# planned bench is dragged in the Vogelblick (40 m). The map after the drag is the map without the drag (the bench placed
# directly at the same final position), texel for texel within the known tolerance of the „klein“ mechanism, and the bench
# followed the mouse. The Wächter for the later core change (partial redraw of the shadow map): if the map drifts, this
# catches it before it goes live.
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TIER = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] in ('hoch', 'mittel', 'schnell') else 'mittel'
OUT = lib.out('schatten_ziehen_karte')
ck = lib.Checks('schatten_ziehen_karte')

# the renderer's name says „Intel UHD Graphics 620“ (the laptop's graphics): the tier then has its own shadow map size
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGLRenderingContext); pat(window.WebGL2RenderingContext); })();"""

HELP = r"""window.SZ = {
  map: {},
  sun() { return GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow); },
  // one fresh frame with a new shadow map; read the sun's map back and the pass's „klein“ count (the known tolerance)
  pass(key) { if (window.SCHATTEN && SCHATTEN.settle) SCHATTEN.settle(); GAME.R.shadowMap.needsUpdate = true; GAME.shot();
    const L = SZ.sun().shadow, N = L.mapSize.x; let buf = null;
    if (L.map) { buf = new Uint8Array(N * N * 4); GAME.R.readRenderTargetPixels(L.map, 0, 0, N, N, buf); }
    SZ.map[key] = buf; const letzt = (window.SCHATTENWAHL && SCHATTENWAHL.state().letzt) || null;
    return { map: N, klein: letzt ? (letzt.klein || 0) : null, half: letzt ? letzt.half : null }; },
  clear: key => { SZ.map[key] = null; },
  // the sun's map texel for texel (depth ≈ r·256 + g, equal within 2/65536 of the depth range – a few mm): how many differ,
  // how many lost their caster (a: shadow, b: cleared), how many gained one (a: cleared, b: shadow)
  mapdiff(a, b) { const A = SZ.map[a], B = SZ.map[b]; if (!A || !B) return null; const L = SZ.sun().shadow, N = L.mapSize.x, tx = (L.camera.right - L.camera.left) / N;
    let d = 0, lost = 0, gained = 0, x0 = N, y0 = N, x1 = -1, y1 = -1;
    for (let i = 0, p = 0; i < A.length; i += 4, p++) { if (Math.abs((A[i] * 256 + A[i + 1]) - (B[i] * 256 + B[i + 1])) <= 2) continue; d++;
      const ca = A[i] & A[i + 1] & A[i + 2] & A[i + 3], cb = B[i] & B[i + 1] & B[i + 2] & B[i + 3];
      if (ca !== 255 && cb === 255) lost++; if (ca === 255 && cb !== 255) gained++;
      const x = p % N, y = (p / N) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { texel: +tx.toFixed(4), diff: d, lost, gained, lostM2: +(lost * tx * tx).toFixed(3), box: d ? [x0, y0, x1, y1] : null }; },
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  it: id => { const i = GBAU.state.items.find(q => q.id === id); return i ? [i.x, i.y] : null; },
}"""

res = {'tier': TIER}
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=TIER)
    pg.add_init_script(GPU)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    A = (3, -27)     # the bench's start position
    B = (5, -25.5)   # the bench's final position (and the gold-standard placement)
    try:
        lib.garten(pg, port, '?gg&wetter=klar')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        # fix the sun at 13:00 (the comparison is only valid at one sun position – every map at the same time of day)
        E("if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        lib.settle_light(pg)
        # the Vogelblick over the bench (40 m, box ±32 m), the same view for every map
        E("GBAU.ui.focus = null; GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        E(f"GAME.orbit(205, 50, 40, [{A[0]}, {A[1]}, 0.4])")
        steps(8)
        lib.settle_light(pg, 4)
        st = J("({ map: SZ.sun().shadow.mapSize.x, an: (window.SCHATTENWAHL && SCHATTENWAHL.state().an) })")
        print('stand', json.dumps(st), flush=True)
        ck(f'the tier „{TIER}“ has its own shadow map and the shadow choice is on',
           st['map'] == {'hoch': 4096, 'mittel': 2048, 'schnell': 1024}[TIER] and st['an'] is True, json.dumps(st))

        # 1. the garden without the bench (baseline)
        o = J("SZ.pass('ohne')")
        # 2. the gold standard: the bench placed directly at the final position, no drag
        zid = E(f"GBAU.add('gartenbank', {B[0]}, {B[1]}, {{}})")
        steps(4)
        lib.settle_light(pg, 4)
        z = J("SZ.pass('ziel')")
        # the bench casts a shadow: the map with it differs from without (a real shadow, not „klein“ noise)
        kd0 = J("SZ.mapdiff('ohne', 'ziel')")
        ck('the planned bench casts a shadow (the map with it differs from the map without)',
           kd0 is not None and kd0['diff'] >= 20, json.dumps({'kd0': kd0}))
        E("SZ.clear('ohne')")
        E(f"GBAU.remove({zid})")
        steps(4)
        lib.settle_light(pg, 4)

        # 3. the drag: the bench at the start position, then dragged with the mouse to the final position
        sid = E(f"GBAU.add('gartenbank', {A[0]}, {A[1]}, {{}})")
        steps(4)
        lib.settle_light(pg, 4)
        p0 = J(f"SZ.scr({A[0]}, {A[1]}, 0.3)")
        p1 = J(f"SZ.scr({B[0]}, {B[1]}, 0.3)")
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for k in range(1, 11):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / 10, p0[1] + (p1[1] - p0[1]) * k / 10, steps=2)
            E("GAME.step(0.05); GAME.shot()")
            time.sleep(0.12)
        pg.mouse.up()
        E("GAME.step(0.05); GAME.shot()")
        lib.settle_light(pg, 4)
        g = J("SZ.pass('gezogen')")
        wo = J(f"SZ.it({sid})")
        res['maps'] = {'ohne': o, 'ziel': z, 'gezogen': g}
        res['wo'] = wo
        print('maps', json.dumps(res['maps']), flush=True)
        print('wo', json.dumps(wo), flush=True)

        # the Wächter: the map after the drag is the map without the drag (the bench at the same final position),
        # texel for texel within the known tolerance of the „klein“ mechanism
        klein = max(z.get('klein') or 0, g.get('klein') or 0)
        kd = J("SZ.mapdiff('ziel', 'gezogen')")
        ck('the shadow map after the drag is the map without the drag (bench at the same place), texel for texel within the „klein“ tolerance',
           kd is not None and kd['diff'] <= 9 * klein + 400 and kd['lost'] <= 9 * klein + 64 and kd['gained'] <= 9 * klein + 64,
           json.dumps({'kd': kd, 'klein': klein}))
        # the bench followed the mouse to the final position
        ck('the planned bench followed the mouse to the final position',
           wo is not None and abs(wo[0] - B[0]) < 0.3 and abs(wo[1] - B[1]) < 0.3,
           json.dumps({'wo': wo, 'ziel': [B[0], B[1]]}))
        ok, gl = lib.check_gl(pg)
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs")
    except Exception as ex:
        ck('the run came to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
    pg.close()
json.dump(res, open(os.path.join(OUT, 'schatten_ziehen_karte.json'), 'w'), indent=1)
sys.exit(ck.done())

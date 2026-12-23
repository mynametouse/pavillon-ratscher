# natur-haus2 (22.12.2026): the wooden house, the carport, the old tin garage and the workshop of today, close: pictures from given places in
# each building's own frame (viz3/extra/natur-haus2/views.json: v the eye, z where it looks, f the vertical field of view, h the hour, ph the phase,
# tor: the garage's leaves open) – so they hold at the garden's real place as in the drawing.
#   python3 viz3/test/natur_haus2.py PORT [bilder,…]        pictures in out/natur_haus2/
import sys, os, json, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ALLE = ['bilder']
WAS = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else ALLE) if a in ALLE] or ALLE
OUT = lib.out('natur_haus2')
ck = lib.Checks('natur_haus2')
VIEWS = json.load(open(os.path.join(lib.ROOT, 'viz3', 'extra', 'natur-haus2', 'views.json')))
HELP = r"""
window.__H = (() => {
  // a point of a building's own frame → the site
  const w = (b, x, y) => {
    if (b === 'garage') return LAGE.nach(x, y);
    if (b === 'werkstatt') return BUILD.werkstatt.tf(x, y);
    const q = BUILD[b].descs[0].b, a = q.az * Math.PI / 180;
    return [q.c[0] + x * Math.sin(a) - y * Math.cos(a), q.c[1] + x * Math.cos(a) + y * Math.sin(a)];
  };
  const blick = (b, v, z, f) => {
    const p = w(b, v[0], v[1]), q = w(b, z[0], z[1]), dx = q[0] - p[0], dy = q[1] - p[1], D = Math.hypot(dx, dy);
    window.FOVX = f;
    GAME.view(p[0], p[1], v[2], Math.atan2(dx, dy) * 180 / Math.PI, Math.atan2(z[2] - v[2], D) * 180 / Math.PI, f);
  };
  const kosten = () => { const I = GAME.R.info; I.autoReset = false; I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles, programs: I.programs.length,
      buendel: I.programs.filter(p => p.cacheKey.includes('|fb')).length, netze: window.FARBBUENDEL ? FARBBUENDEL.S.netze : 0 }; // (render/farb_buendel.js builds its nets when the picture rests: the programs grow with them)
     I.autoReset = true; return o; };
  return { w, blick, kosten };
})(); 0
"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?bauphase=0&lage=echt')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    zeit = lambda h: (E(f"if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h * 60}; DN.update(true); 0"), lib.settle_light(pg))
    E(HELP)
    E("GAME.setView3 && GAME.setView3(false); document.querySelectorAll('#toast,#hud,#topbar,#minimap,#joy,.hud').forEach(e => e.style.visibility = 'hidden'); 0")
    print('date', E("new Date(2026, 0, 1).toDateString() + ' ' + JSON.stringify([CLOCK.t, window.PHASE])"), flush=True)

    def bilder():
        h0 = None; tor = 0
        for v in VIEWS:
            h = v.get('h', 13.5)
            if h != h0: zeit(h); h0 = h
            if v.get('tor', 0) != tor:
                tor = v.get('tor', 0)
                E("(() => { for (const L of GARAGE.GAR.alt.leaves) { L.want = %d; } for (let i = 0; i < 40; i++) GAME.step(0.06); })(); 0" % tor)
            E(f"__H.blick('{v['b']}', {json.dumps(v['v'])}, {json.dumps(v['z'])}, {v['f']}); for (let i = 0; i < 4; i++) GAME.step(0.25); 0")
            time.sleep(0.4); E("GAME.step(0.05); 0")
            k = J('__H.kosten()'); print('    ', v['n'], json.dumps(k), flush=True)
            lib.shot(pg, OUT, v['n'], 0.9)
        ck('pictures taken', True, f'{len(VIEWS)}')
        # a model with bones was drawn at the world's origin instead of on its bench (core/assets.js ohneKnochen)
        falsch = J("""(() => { const T = window.THREE, out = []; for (const it of window.GLB_PLACED || []) { if (it.kind !== 'glb' || !it.root || it.removed) continue;
          let k = 0; it.root.traverse(o => { if (o.isSkinnedMesh) k++; }); const c = new T.Box3().setFromObject(it.root).getCenter(new T.Vector3());
          if (k || Math.hypot(c.x - it.x, -c.z - it.y) > 0.35) out.push([it.type, it.bld, k, +(c.x - it.x).toFixed(2), +(-c.z - it.y).toFixed(2)]); } return out; })()""")
        ck('every model stands where it was put', not falsch, json.dumps(falsch)[:300])

    for name in WAS:
        try: globals()[name]()
        except Exception as ex: traceback.print_exc(); ck(f'{name} ran through', False, repr(ex)[:300])
ck.errors(errs)
ck.done()

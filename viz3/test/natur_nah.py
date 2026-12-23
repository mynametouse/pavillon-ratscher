# natur-nah (23.12.2026): what one sees from 30 cm to 1 m – screws, joints, moss, webs, dew (render/nah.js, gbau/gb_nah.js). Pictures of the same
# places without (vorher) and with the layer (nachher), and what it costs. Views: viz3/extra/natur-nah/views.json – v the eye, z where it looks, both in
# the frame of a planned thing (d), of a building of today (b) or in site metres of the drawing (s); f the vertical field of view, h the hour.
#   python3 viz3/test/natur_nah.py PORT [bilder|vorher|kosten,…][,nur=haus+deck][,tier=mittel]        pictures in out/natur_nah/
import sys, os, json, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
toks = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
opts = dict(a.split('=', 1) for a in toks if '=' in a)
WAS = [a for a in toks if '=' not in a] or ['bilder', 'phase', 'kosten']
TIER = opts.get('tier', 'mittel')
NUR = [s for s in opts.get('nur', '').split('+') if s]
OUT = lib.out('natur_nah')
ck = lib.Checks('natur_nah')
J0 = json.load(open(os.path.join(lib.ROOT, 'viz3', 'extra', 'natur-nah', 'views.json')))
VIEWS = [v for v in J0['views'] if not NUR or any(v['n'].startswith(n) for n in NUR)]
# the renderer's name as on the laptop: the tier then has its own shadow map, the soft filter and the far shadows (viz3/test/garten_echt_blick.py)
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGL2RenderingContext); pat(window.WebGLRenderingContext); })()"""
HELP = r"""
window.__N = (() => {
  const ids = {};
  const w = (v, p) => {
    if (v.d) { const L = GB3D.LIVE.get(ids[v.d]); return [...GB3D.toSite(GB3D.rotOf(L.it), p[0], p[1]), L.gz + p[2]]; }
    if (v.b) { const q = BUILD[v.b].descs[0].b, a = q.az * Math.PI / 180;
      return [q.c[0] + p[0] * Math.sin(a) - p[1] * Math.cos(a), q.c[1] + p[0] * Math.cos(a) + p[1] * Math.sin(a), p[2]]; }
    if (v.w) return p;
    const q = LAGE.nach(p[0], p[1]); return [q[0], q[1], KERN.ground(q[0], q[1]) + p[2]];
  };
  const blick = v => {
    const p = w(v, v.v), q = w(v, v.z), dx = q[0] - p[0], dy = q[1] - p[1], D = Math.hypot(dx, dy);
    window.FOVX = v.f;
    GAME.view(p[0], p[1], p[2], Math.atan2(dx, dy) * 180 / Math.PI, Math.atan2(q[2] - p[2], D) * 180 / Math.PI, v.f);
  };
  // before a web of the thing d: half a metre from its hub, on the side from which the sun shines through it
  const netz = (d, i, ab, f) => {
    const q = NAH.stand().quellen.find(e => e.id === 'ding:' + ids[d]), L = q ? q.netze : [], w = L[Math.min(i, L.length - 1)];
    if (!w) return null;
    const sun = GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow), s = sun.position.clone().sub(sun.target.position).normalize(), k = w.n[0] * s.x - w.n[1] * s.z > 0 ? -1 : 1;
    return { w: 1, v: [w.c[0] + w.n[0] * ab * k, w.c[1] + w.n[1] * ab * k, w.c[2] + w.n[2] * ab * k - 0.06], z: w.c, f, zahl: L.length };
  };
  const bau = L => { for (const [k, typ, x, y, az, o] of L) { const p = LAGE.nach(x, y); ids[k] = GBAU.add(typ, p[0], p[1], { az: LAGE.az(az), o }); } return Object.keys(ids).length; };
  // one frame, counted: draw calls and triangles of the picture, programs, textures
  const kosten = () => {
    const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, r = I[scene ? 'M' : 'S'];
      r[0]++; r[1] += Math.round((group ? group.count : Math.min(n, geometry.drawRange.count)) / 3) * (object.isInstancedMesh || geometry.isInstancedBufferGeometry ? (geometry.instanceCount !== undefined && geometry.isInstancedBufferGeometry ? geometry.instanceCount : object.count) : 1);
      return rbd.call(this, camera, scene, geometry, material, object, group);
    };
    try { GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { rufe: I.M[0], dreiecke: I.M[1], programme: R.info.programs.filter(p => !p.pavAnkunft).length, texturen: R.info.memory.textures, geometrien: R.info.memory.geometries };
  };
  // how long one picture takes, the graphics finished (a pixel is read back): the shortest of n, the rest is the busy machine
  const zeit = n => {
    const gl = GAME.R.getContext(), b = new Uint8Array(4); let m = 1e9;
    for (let i = 0; i < n; i++) { const a = performance.now(); GAME.shot(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); m = Math.min(m, performance.now() - a); }
    return +m.toFixed(1);
  };
  return { ids, w, blick, netz, bau, kosten, zeit };
})(); 0
"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=TIER)
    pg.add_init_script(GPU)
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0&wetter=klar')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=4, dt=0.05):
        for _ in range(n): E(f'GAME.step({dt}); 0')
    def zeit(h):
        E(f"if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h * 60}; DN.update(true); 0"); lib.settle_light(pg)
    E(HELP)
    E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site'); KERN.scenario('gartenbau').run(); 0")
    steps(10); time.sleep(1.0)
    n = E('__N.bau(' + json.dumps(J0['dinge']) + ')')
    E('GG.waehle(null); GG.arm && GG.arm(null); 0')
    steps(8); time.sleep(1.0); steps(4)
    ck('planned things stand', n == len(J0['dinge']) and E('GB3D.LIVE.size') >= n, f"{n}, live {E('GB3D.LIVE.size')}")
    HAT = E('!!window.NAH')
    res = {'tier': J('({ t: GAME.RENDER.tier, soft: GLINFO.soft })'), 'views': {}}
    def fuss(v):
        p = J('__N.w(' + json.dumps(v) + ', ' + json.dumps(v['v']) + ')')
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p[0]}, y: {p[1]} }}); 0"); steps(3)
        E("GAME.setView3 && GAME.setView3(false); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
    def nimm(v, an, suf):
        if HAT: E(f"NAH.schalte({'true' if an else 'false'}); 0")
        E('__N.blick(' + json.dumps(v) + '); 0'); steps(3)
        E('__N.blick(' + json.dumps(v) + '); 0')
        if HAT and an: E('NAH.fertig(); 0')
        steps(2); E('__N.blick(' + json.dumps(v) + '); 0')
        if E("!!(window.SCHATTEN && SCHATTEN.settle)"): E('SCHATTEN.settle(); 0')
        k = J('__N.kosten()')
        if v.get('zeit'): k['ms'] = E('__N.zeit(5)')
        lib.shot(pg, OUT, v['n'] + suf, 0.92)
        return k

    def bilder(nur_vorher=False):
        h0 = None
        for v in VIEWS:
            if v['h'] != h0: zeit(v['h']); h0 = v['h']
            if 'netz' in v:
                if not HAT: continue
                L = J(f"(() => {{ const L = GB3D.LIVE.get(__N.ids['{v['netz']}']); return [L.it.x, L.it.y]; }})()")
                E(f"NAH.schalte(true); GGANSICHT.geh('fuss', {{ sofort: true, x: {L[0]}, y: {L[1]} }}); 0"); steps(4); E('NAH.fertig(); 0')
                q = J(f"__N.netz('{v['netz']}', {v.get('i', 0)}, {v.get('ab', 0.5)}, {v['f']})")
                if not q: print('note no web at', v['netz'], flush=True); continue
                v = dict(v, **q)
            if 'ameisen' in v:
                if not HAT: continue
                q = J(f"(() => {{ const q = LAGE.nach({v['ameisen'][0]}, {v['ameisen'][1]}), p = NAH.strasse(q[0], q[1]); return p && [p[0], p[1], KERN.ground(p[0], p[1])]; }})()")
                if not q: print('note no ants near', flush=True); continue
                v = dict(v, w=1, v=[q[0] - 0.22, q[1] - 0.24, q[2] + 0.3], z=[q[0], q[1], q[2]])
            if HAT and 'probe' in v: E('NAH.wetter(' + json.dumps(v['probe']) + '); 0')
            fuss(v)
            r = {'vorher': nimm(v, False, '_vorher')}
            if HAT and not nur_vorher: r['nachher'] = nimm(v, True, '_nachher')
            if HAT and 'probe' in v: E('NAH.wetter(null); 0')
            res['views'][v['n']] = r
            print('    ', v['n'], json.dumps(r), flush=True)
        ck('pictures taken', len(res['views']) >= len(VIEWS) - 3, f"{len(res['views'])} of {len(VIEWS)}")
    def vorher(): bilder(True)
    def phase():
        # today (?bauphase=0) the garage at the south end does not stand yet: nothing of the layer may hang where it will be one day
        if not HAT: return
        p = J("(() => { const B = BUILD.garage, q = B.rects[0]; return B.tf(q.c0[0], q.c0[1]); })()")
        E(f"NAH.schalte(true); GGANSICHT.geh('fuss', {{ sofort: true, x: {p[0] + 2.6}, y: {p[1] + 2.6} }}); 0"); steps(4); E('NAH.fertig(); 0')
        L = J("NAH.stand().quellen.filter(q => q.id === 'haus:garage').map(q => q.n)")
        ck('phase 0: nothing on the garage of later phases', E('PHASE') == 0 and len(L) == 1 and L[0] <= 0, f"details {L}, phase {E('PHASE')}")
    def kosten():
        if HAT: print('NAH', json.dumps(J('NAH.stand()')), flush=True)
        ok, gl = lib.check_gl(pg)
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs, max {gl['maxFrag']} fragment / {gl['maxVert']} vertex samplers")

    for name in WAS:
        try: globals()[name]()
        except Exception as ex: traceback.print_exc(); ck(f'{name} ran through', False, repr(ex)[:300])
    json.dump(res, open(os.path.join(OUT, 'natur_nah.json'), 'w'), indent=1)
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
ck.done()

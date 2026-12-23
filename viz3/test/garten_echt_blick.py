# garten-echt: how the garden mode looks on one graphics tier – the pictures behind docs/features/garten-echt.md.
# Falko, 15.12.2026, after trying the mode on his laptop (Dell Latitude 7290, onboard graphics: tier „mittel“ or „schnell“):
# „Sieht nicht echt genug aus“. One furnished garden (the template „Feierabendplatz“, a garden house, a fence with a gate, a hedge, a
# pond, beds, a few planned plants, the things of today around), seen from the three views (Plan, Vogelblick, Zu Fuß), at noon and in
# the evening of 1 June, on the tier given – drawn as a graphics card draws it: the test browser has none, and without one the page
# takes a 1024² shadow map with the plain filter and leaves the far shadows out on every tier. So the renderer's name is replaced
# before the page loads; the tier then has its own shadow map (4096² / 2048² / 1024², soft filter) and far shadows, as on the laptop.
# With every picture what it costs (draw calls, triangles of the picture and of the shadow map, programs, textures).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9088 --serve garten_echt_blick:mittel
#   argument: <hoch|mittel|schnell>[,aus][,wetter=klar][,w=1280][,h=760][,dpr=1][,nur=vogel+fuss][,zeit=13+19.5][,name=…]
#     wetter: a preset of wetter/wx_data.js – klar (the sun out: cast shadows), bedeckt (the light of a grey day: no cast shadows)
#     aus: with ?noecht – the garden as it was before feat/garten-echt (the „before“ pictures of the same views)
#     vorschlag: with the two changes proposed to the lead (docs/features/garten-echt.md „Für den Lead“), set by hand for each
#       picture: the sun's shadow box as wide as the Vogelblick is far (game/game.js), and on „schnell“ the still picture shown
#       at the size it is computed at (render/render.js) – what those diffs would look like
# Pictures: out/garten_echt_blick/<name>/<view>_<hour>.jpg, numbers: <name>.json. As a test it checks only that every view was drawn
# without page errors and that the tier is the one asked for.
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
arg = sys.argv[2] if len(sys.argv) > 2 else 'mittel'
toks = [a for a in arg.split(',') if a]
opts = dict(a.split('=', 1) for a in toks if '=' in a)
flags = [a for a in toks if '=' not in a]
TIER = next((a for a in flags if a in ('hoch', 'mittel', 'schnell')), 'mittel')
AUS = 'aus' in flags
VOR = 'vorschlag' in flags
WX = opts.get('wetter', 'klar')
NAME = opts.get('name', TIER + ('' if WX == 'klar' else '-' + WX) + ('-aus' if AUS else '') + ('-vorschlag' if VOR else ''))
W, H, DPR = int(opts.get('w', 1280)), int(opts.get('h', 760)), float(opts.get('dpr', 1))
NUR = [s for s in opts.get('nur', '').split('+') if s]
ZEIT = [float(s) for s in opts.get('zeit', '13+19.5').split('+') if s]
OUT = lib.out(os.path.join('garten_echt_blick', NAME))
ck = lib.Checks('garten_echt_blick')

# the renderer's name as on the laptop (render/render.js GLINFO and foto/schatten_glsl.js read it once at load)
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGL2RenderingContext); pat(window.WebGLRenderingContext); })()"""

# one frame, counted: draw calls and triangles of the picture (scene given) and of the shadow pass (as viz3/test/fotoref.py)
COUNT = r"""
(() => {
  const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect;
  R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0,
      r = I[scene ? 'M' : 'S'];
    r[0]++;
    r[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1);
    return rbd.call(this, camera, scene, geometry, material, object, group);
  };
  const t0 = performance.now();
  try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
  const img = document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9);
  return JSON.stringify({ img, m: { calls: I.M[0], tris: I.M[1], shCalls: I.S[0], shTris: I.S[1], ms: Math.round(performance.now() - t0),
    programs: R.info.programs.length, textures: R.info.memory.textures, geometries: R.info.memory.geometries } });
})()
"""

STAND = """JSON.stringify((() => { const R = GAME.R, c = R.domElement, sun = GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow), RE = GAME.RENDER,
  S = window.SCHATTEN && SCHATTEN.state ? SCHATTEN.state() : null;
  return { tier: RE.tier, pr: R.getPixelRatio(), bild: [c.width, c.height], dpr: window.devicePixelRatio, schattenkarte: sun ? sun.shadow.mapSize.x : null,
    filter: { 0: 'einfach', 1: 'PCF', 2: 'PCF weich', 3: 'VSM' }[R.shadowMap.type], radius: sun ? sun.shadow.radius : null, ao: !!(RE.ao && RE.ao.enabled),
    smaa: !!RE.smaa, aniso: R.capabilities.getMaxAnisotropy(), lodK: window.VEG ? VEG.lodK : null, ferne: S ? { on: S.on, mode: S.mode, ok: S.ok } : null,
    gpu: window.GLINFO ? GLINFO.renderer.slice(0, 60) : '', soft: window.GLINFO ? GLINFO.soft : null, belichtung: +R.toneMappingExposure.toFixed(3),
    sonne: sun ? +sun.intensity.toFixed(2) : null, wetter: window.WETTER && WETTER.state ? (w => ({ src: w.src, preset: w.preset, decke: +w.cur.cover.toFixed(2), vorSonne: +(+w.sky.mask || 0).toFixed(2) }))(WETTER.state()) : null,
    ziel: RE.composer ? [RE.composer.renderTarget1.width, RE.composer.renderTarget1.height, RE.composer._pixelRatio] : null,
    echt: window.GBECHT && GBECHT.S ? GBECHT.S : null }; })())"""

# the lead's proposed changes, by hand (see „vorschlag“ above). BOX: the sun's shadow box round the Vogelblick's target, half as wide as
# 0.7 × the camera's distance (16 … 64 m, in steps of 4 m as garden/env.js sunFollow) – set after the last step, for this one frame.
# SCHARF: the canvas at the composer's own pixel ratio (the still picture is computed at that size on every tier)
BOX = """(() => { const P = GAME.P, sun = GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow); if (P.mode !== 'orbit' || !sun) return 0;
  const half = Math.ceil(Math.min(64, Math.max(16, P.r * 0.7)) / 4) * 4, sc = sun.shadow.camera; if (half <= 16) return 16;
  sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.far = 140 + (half - 16) * 3.4; sc.updateProjectionMatrix(); sun.shadow.normalBias = 0.025 * half / 16;
  const c = new THREE.Vector3(Math.round(P.tgt[0] * 2) / 2, 3, -Math.round(P.tgt[1] * 2) / 2), d = sun.position.clone().sub(sun.target.position).normalize();
  sun.position.copy(c).addScaledVector(d, 70 + (half - 16) * 1.6); sun.target.position.copy(c); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); return half; })()"""
SCHARF = """(() => { const R = GAME.R, C = GAME.RENDER.composer; if (!C || R.getPixelRatio() >= C._pixelRatio) return R.getPixelRatio();
  R.setPixelRatio(C._pixelRatio); const st = document.getElementById('stage'); R.setSize(st.clientWidth, st.clientHeight, false); return R.getPixelRatio(); })()"""

# the furnished garden: what stands where (site coordinates, metres; x east, y north)
GARTEN = """(() => { const ids = {};
  ids.feier = GBAU.addGroup('feierabend', -4.5, -26, 90);
  ids.zaun = GBAU.add('zaun', -6.2, -11.5, { az: 90 });
  ids.tor = GBAU.add('gartentor', -2.55, -11.5, { az: 90 });
  ids.hecke = GBAU.add('hecke', 1.4, -11.5, { az: 90 });
  ids.teich = GBAU.add('teich', -5.6, -4.6, { az: 90 });
  ids.bank = GBAU.add('gartenbank', -5.6, -1.9, { az: 90 });
  ids.haus = GBAU.add('laube', -4.8, 6.2, { az: 180 });
  ids.hochbeet = GBAU.add('hochbeet', -4.4, 10.2, { az: 90 });
  ids.gemuese = GBAU.add('gemuese', 9.5, -16.5, { az: 90 });
  ids.sitz = GBAU.add('sitzplatz', 10.5, -22, {});
  ids.pult = GBAU.add('pulthaus', 10.2, -28.5, { az: 0 });
  return ids; })()"""
PFLANZEN = [('apfel-rebella', -7.6, -20.2), ('zwetsche-wangenheim', 7.5, -13.6), ('johannisbeere-rot', -8.2, -13.2), ('johannisbeere-rot', -6.8, -13.3),
            ('hasel', 12.6, -13.5), ('quitte', -7.2, -8.6), ('schafgarbe', -3.4, -6.4), ('rhabarber', 7.6, -18.6)]

# the views: (name, kind, …) – plan: tx, ty, th | vogel: az, el, r, target | fuss: x, y, yaw, pitch, fov
VIEWS = [
    ('plan_ganz', 'plan', None),
    ('plan_nah', 'plan', (-3.5, -19, 36)),
    ('vogel_ganz', 'vogel', (250, 38, 68, [2, -4, 1])),
    ('vogel_feier', 'vogel', (305, 27, 21, [-4.5, -21.5, 1])),
    ('vogel_teich', 'vogel', (235, 31, 15, [-5.4, -3.2, 0.6])),
    ('fuss_laube', 'fuss', (-8.0, -19.8, 150, -4, 60)),
    ('fuss_feuer', 'fuss', (-1.2, -13.3, 222, -7, 60)),
    ('fuss_teich', 'fuss', (-2.9, -8.4, 322, -9, 60)),
    ('fuss_zaun', 'fuss', (-4.6, -8.6, 172, -8, 60)),
    ('fuss_wand', 'fuss', (-6.6, -23.6, 140, -24, 50)),
    ('fuss_haus', 'fuss', (-1.6, 9.4, 222, -6, 60)),
]
if NUR: VIEWS = [v for v in VIEWS if any(v[0].startswith(n) for n in NUR)]

res = {'name': NAME, 'tier': TIER, 'wetter': WX, 'aus': AUS, 'size': [W, H, DPR], 'views': {}}
done = 0
with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier=TIER, device_scale_factor=DPR)
    pg.add_init_script(GPU)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    try:
        lib.garten(pg, port, f'?gg&wetter={WX}' + ('&noecht' if AUS else ''))
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E("KERN.scenario('gartenbau').run()")
        E("window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)")   # (agent klar: every fold-out open)
        steps(10)
        time.sleep(1.0)
        E("GAME.setView3 && GAME.setView3(false)")
        ids = J(GARTEN)
        pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=90000)
        have = set(J("GPLAN.data.db.list.map(p => p.id)"))
        for pid, x, y in PFLANZEN:
            if pid in have: E(f"GPLAN.add('{pid}', {x}, {y})")
        E("GG.waehle(null); GG.arm && GG.arm(null)")
        steps(10)
        time.sleep(1.5)
        steps(6)
        st = J("JSON.parse(" + STAND + ")")
        if VOR: print('vorschlag: canvas at pixel ratio', E(SCHARF), 'was', st['pr'], flush=True)
        res['stand'] = st
        print('stand', json.dumps(st), flush=True)
        ck(f'the tier is „{TIER}“, drawn as on a graphics card (its own shadow map, the soft filter)', st['tier'] == TIER and st['soft'] is False and st['filter'] == 'PCF weich'
           and st['schattenkarte'] == {'hoch': 4096, 'mittel': 2048, 'schnell': 1024}[TIER], json.dumps(st))
        n_ding = E("GB3D.LIVE.size")
        ck('the furnished garden stands', n_ding >= 14, f'{n_ding} planned things, ids {json.dumps(ids)[:200]}')
        res['dinge'] = J("[...GB3D.LIVE.values()].map(L => ({ typ: L.it.typ, tris: L.tris, meshes: L.group.children.length }))")
        for hour in ZEIT:
            E(f"if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {hour * 60}; DN.update(true)")
            lib.settle_light(pg)
            res.setdefault('licht', {})[str(hour)] = J("JSON.parse(" + STAND + ")")
            print('licht', hour, json.dumps({k: res['licht'][str(hour)][k] for k in ('sonne', 'wetter', 'belichtung')}), flush=True)
            for name, kind, a in VIEWS:
                if kind == 'plan':
                    E("GGANSICHT.geh('plan', { sofort: true, ganz: true })")
                    steps(3)
                    if a: E(f"GAME.P.tx = {a[0]}; GAME.P.ty = {a[1]}; GAME.P.th = {a[2]}")
                    else: E("GG.planRahmen && GG.planRahmen()")
                elif kind == 'vogel':
                    E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
                    steps(3)
                    E(f"GAME.orbit({a[0]}, {a[1]}, {a[2]}, {json.dumps(a[3])})")
                else:
                    E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {a[0]}, y: {a[1]} }})")
                    steps(3)
                    E("GAME.setView3 && GAME.setView3(false)")
                    E(f"GAME.view({a[0]}, {a[1]}, KERN.ground({a[0]}, {a[1]}) + 1.65, {a[2]}, {a[3]}, {a[4]})")
                steps(8)
                time.sleep(0.6)
                steps(2)
                if kind == 'fuss': E(f"GAME.view({a[0]}, {a[1]}, KERN.ground({a[0]}, {a[1]}) + 1.65, {a[2]}, {a[3]}, {a[4]}); 0")
                lib.settle_light(pg, 6)
                if E("!!(window.SCHATTEN && SCHATTEN.settle)"): E("SCHATTEN.settle(); 0")
                kasten = E(BOX) if VOR and kind == 'vogel' else None
                r = json.loads(E(COUNT))
                if kasten: r['m']['kasten'] = kasten
                m = r['m']
                key = f'{name}_{str(hour).replace(".0", "").replace(".", "")}'
                open(os.path.join(OUT, key + '.jpg'), 'wb').write(base64.b64decode(r['img'].split(',')[1]))
                res['views'][key] = m
                done += 1
                print('view', key, json.dumps(m), flush=True)
        res['stand2'] = J("JSON.parse(" + STAND + ")")
        ck('every view was drawn', done == len(VIEWS) * len(ZEIT), f'{done} of {len(VIEWS) * len(ZEIT)}')
        ok, gl = lib.check_gl(pg)
        res['gl'] = {'programs': gl['programs'], 'maxFrag': gl['maxFrag'], 'maxVert': gl['maxVert'], 'bad': gl['bad'], 'broken': gl['broken']}
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs, max {gl['maxFrag']} fragment / {gl['maxVert']} vertex samplers")
    except Exception as ex:
        ck('the run came to its end', False, repr(ex)[:300])
    json.dump(res, open(os.path.join(OUT, NAME + '.json'), 'w'), indent=1)
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

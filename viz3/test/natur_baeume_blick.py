# natur-baeume: the garden's trees as Falko sees them – pictures from fixed places, to compare before and after (docs/features/natur-baeume.md).
# Falko, 22.12.2026: „die Bäume sollen auch schön aussehen. Jetzt sehen alle etwas trist und langweilig aus.“ The garden mode at the garden's
# real place (?gg&lage=echt, the garden of today), drawn as on his laptop (the renderer's name replaced: tier „mittel“ with its own shadow map
# and soft filter, as viz3/test/garten_echt_blick.py). With every picture its cost (draw calls and triangles of the picture and the shadow map).
#   bash tools/browser_lock.sh python3 viz3/test/natur_baeume_blick.py 9207 name=vorher
#   arguments: [name=<folder>] [nur=<view>+<view>] [bild=<day>-<hour>+…] [tier=mittel] [w=1280] [h=760] [frage=<more of the address>] [seite=live]
#     day: juni mai oktober herbst winter april (or a number: the day of the year); hour: 13, 19.5 …
#     seite=live: the published page instead of this build – the garden before, counted with the same village, forest and light around it
# Pictures: out/natur_baeume_blick/<name>/<view>_<day>_<hour>.jpg, the numbers in kosten.json there.
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
opts = dict(a.split('=', 1) for a in ','.join(sys.argv[2:]).split(',') if '=' in a)
NAME = opts.get('name', 'jetzt')
TIER = opts.get('tier', 'mittel')
W, H = int(opts.get('w', 1280)), int(opts.get('h', 760))
OUT = lib.out(os.path.join('natur_baeume_blick', NAME))
ck = lib.Checks('natur_baeume_blick')
TAGE = {'april': 108, 'mai': 125, 'juni': 152, 'sommer': 172, 'oktober': 290, 'herbst': 301, 'november': 311, 'winter': 15}
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGL2RenderingContext); pat(window.WebGLRenderingContext); })()"""
COUNT = r"""(() => {
  const R = GAME.R, I = { M: [0, 0], S: [0, 0], B: [0, 0], G: [0, 0] }, rbd = R.renderBufferDirect, laub = new Set(), T = window.TREES_TEST || null;
  R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const dr = geometry.drawRange, n0 = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0,
      n = Math.max(0, Math.min(n0, dr.count) - dr.start), r = I[scene ? 'M' : 'S'], tr = Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1);
    r[0]++; r[1] += tr;
    let p = object, baum = false; while (p) { if (p === window.TREEG) { baum = true; break; } p = p.parent; }
    if (scene && (baum || (window.RATSCHER && RATSCHER.mid && RATSCHER.mid.includes(object)))) { I.B[0]++; I.B[1] += tr; }
    if (scene && baum) { I.G[0]++; I.G[1] += tr; }
    return rbd.call(this, camera, scene, geometry, material, object, group);
  };
  const t0 = performance.now();
  try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
  const img = document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.92);
  return JSON.stringify({ img, m: { calls: I.M[0], tris: I.M[1], baumCalls: I.B[0], baumTris: I.B[1], gartenCalls: I.G[0], gartenTris: I.G[1], shCalls: I.S[0], shTris: I.S[1], ms: Math.round(performance.now() - t0),
    programs: R.info.programs.length, textures: R.info.memory.textures, geometries: R.info.memory.geometries } });
})()"""
# kinds in a row on the open field north of the garden, drawn with the page's own light, shadows and season: each as high as it grows
REIHE = r"""(([X, Y, stufe, arten]) => {
  const T = LAUBJAHR.kit(), sc = TREEG.parent, L = arten.split('+').filter(k => T[k] && T[k].lg), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), out = [];
  (window.NBR || []).forEach(o => { sc.remove(o); o.dispose(); }); window.NBR = [];
  const h = k => T[k].hoch || 8, r = k => (T[k].R * h(k)) / T[k].H + 0.4; let x = X - L.reduce((s, k) => s + r(k), 0);
  L.forEach((k, i) => { const K = T[k], f = h(k) / K.H, BL = LAUBJAHR.blatt(k) || {}, F = BL.zeigt || BL.faktor || [1, 1, 1], S = LAUBJAHR.jetzt().arten[k], LS = LAUBJAHR.stoff(k); x += r(k);
    M.compose(new THREE.Vector3(x, KERN.ground(x, Y) - 0.03, -Y), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.7), new THREE.Vector3(f, f, f));
    for (const [g, m] of [[[K.bg, K.bgMid, K.bgFar][stufe], K.bark], [[K.lg, K.lgFar || K.lg, K.lgFar2 || K.lg][stufe], LS]]) { if (m === LS && S && !S.sichtbar && !BL.reisig) continue; const im = new THREE.InstancedMesh(g, m, 1); im.setMatrixAt(0, M); im.setColorAt(0, m === LS ? new THREE.Color(F[0], F[1], F[2]) : new THREE.Color(1, 1, 1)); im.frustumCulled = false; im.castShadow = m !== LS || !BL.reisig; im.receiveShadow = true; if (m === LS) im.customDepthMaterial = K.depth; sc.add(im); window.NBR.push(im); }
    out.push([k, Math.round(x), h(k)]); x += r(k); });
  GAME.R.shadowMap.needsUpdate = true; return JSON.stringify(out); })"""
BAEUME = 'birke+kirsche+weide+pine+ash+oakA'
# the views: fuss (x, y, yaw, pitch, fov, eye) in the world's metres (x east, y north), vogel (az, el, r, target)
VIEWS = {
    'norden': ('fuss', (-3.0, 3.0, 28, 9, 62, 1.65)),  # the trees by the brook from the lawn
    'erle': ('fuss', (-1.5, -7.5, 66, 17, 62, 1.65)),  # the tall alder behind the washhouse
    'apfel': ('fuss', (-9.6, -15.0, 250, 6, 58, 1.65)),  # the old apple tree, 9 m
    'apfel_nah': ('fuss', (-14.2, -16.6, 249, 12, 62, 1.65)),  # … 4 m
    'kirsche': ('fuss', (-9.2, -20.5, 187, 11, 60, 1.65)),  # the big cherry, 14 m
    'suedwest': ('fuss', (-6.0, -10.0, 214, 5, 62, 1.65)),  # the south end with its hedges
    'hecke': ('fuss', (-15.5, -13.5, 292, 2, 60, 1.65)),  # the hedge belt, 6 m
    'bach': ('fuss', (4.5, 12.5, 18, 9, 62, 1.65)),  # the trees over the brook, near
    'gegen': ('fuss', (4.0, 8.0, 318, 10, 62, 1.65)),  # against the evening sun
    'krone': ('fuss', (8.0, 17.0, 60, 38, 62, 1.65)),  # up into a crown
    'stamm': ('fuss', (9.6, 2.2, 50, -4, 58, 1.65)),  # the alder's foot, 3 m
    'reihe': ('fuss', (0.0, 42.0, 0, 9, 74, 1.65), (0, 70, 0, BAEUME)),  # the trees of the kit beside each other, 28 m away
    'reihe_fern': ('fuss', (0.0, 42.0, 0, 5, 40, 1.65), (0, 106, 1, BAEUME)),  # … 64 m, the middle level
    'straeucher': ('fuss', (0.0, 54.0, 0, 3, 62, 1.65), (0, 64, 0, 'bushA+bushB+bushC+bushD')),  # the hedge's four, 10 m
    'vogel': ('vogel', (250, 38, 68, [0, -6, 1])),
    'vogel_tief': ('vogel', (205, 20, 58, [-4, -8, 3])),
    'vogel_nord': ('vogel', (20, 24, 52, [2, 4, 3])),
}
nur = [v for v in opts.get('nur', '').split('+') if v] or list(VIEWS)
bilder = [b for b in opts.get('bild', 'juni-13').split('+') if b]
res, done = {}, 0
with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier=TIER)
    pg.add_init_script(GPU)
    E = pg.evaluate

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    try:
        FRAGE = '?gg&lage=echt&bauphase=0&wetter=klar' + ('&' + opts['frage'] if opts.get('frage') else '')
        if opts.get('seite') == 'live':
            pg.goto('https://mynametouse.github.io/pavillon-ratscher/index.html' + FRAGE, timeout=300000, wait_until='domcontentloaded')
            pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
            time.sleep(3)
            E("window.FREEZE = true")
        else:
            lib.boot(pg, port, FRAGE)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("GAME.setView3 && GAME.setView3(false); window.GG && GG.waehle && GG.waehle(null)")
        E("document.querySelectorAll('#toast').forEach(e => (e.style.visibility = 'hidden'))")
        for bl in bilder:
            tag, h = bl.split('-', 1)
            doy = TAGE.get(tag) or int(tag)
            # the date of the scenario's year (2026), the hour; noon first: the day's sky and light are worked out anew
            E(f"DN.e0 = Math.round(Date.UTC(2026, 0, {doy}) / 864e5) - Math.floor(CLOCK.t / 1440); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {float(h) * 60}; if (!DN.active) GAME.setMode('auto'); DN.update(true); 0")
            steps(6)
            time.sleep(1.5)  # (a picture the day asks for the first time – blossom, fruit, bare twigs – is loaded)
            lib.settle_light(pg)
            steps(4)
            print('tag', tag, E("LAUBJAHR.tag()"), h, flush=True)
            for name in nur:
                kind, a, *mehr = VIEWS[name]
                if mehr or E("!!(window.NBR && NBR.length)"):
                    print('reihe', E(f"({REIHE})({json.dumps(mehr[0])})") if mehr else E("(NBR.forEach(o => { TREEG.parent.remove(o); o.dispose(); }), NBR = [], 'weg')"), flush=True)
                if kind == 'vogel':
                    E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0")
                    steps(3)
                    E(f"GAME.orbit({a[0]}, {a[1]}, {a[2]}, {json.dumps(a[3])}); 0")
                else:
                    E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {a[0]}, y: {a[1]} }}); 0")
                    steps(3)
                    E("GAME.setView3 && GAME.setView3(false); 0")
                    E(f"GAME.view({a[0]}, {a[1]}, KERN.ground({a[0]}, {a[1]}) + {a[5]}, {a[2]}, {a[3]}, {a[4]}); 0")
                steps(6)
                time.sleep(0.4)
                steps(2)
                if kind == 'fuss':
                    E(f"GAME.view({a[0]}, {a[1]}, KERN.ground({a[0]}, {a[1]}) + {a[5]}, {a[2]}, {a[3]}, {a[4]}); 0")
                lib.settle_light(pg, 4)
                if E("!!(window.SCHATTEN && SCHATTEN.settle)"):
                    E("SCHATTEN.settle(); 0")
                r = json.loads(E(COUNT))
                key = f'{name}_{tag}_{h.replace(".", "")}'
                open(os.path.join(OUT, key + '.jpg'), 'wb').write(base64.b64decode(r['img'].split(',')[1]))
                res[key] = r['m']
                done += 1
                print('view', key, json.dumps(r['m']), flush=True)
                json.dump(res, open(os.path.join(OUT, 'kosten.json'), 'w'), indent=1)
        ck('every view was drawn', done == len(nur) * len(bilder), f'{done} of {len(nur) * len(bilder)}')
        ok, gl = lib.check_gl(pg)
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs, max {gl['maxFrag']} / {gl['maxVert']}")
    except Exception as ex:
        ck('the run came to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

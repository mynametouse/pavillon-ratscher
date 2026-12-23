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
import natur_baeume_ansichten as NBA
from natur_baeume_ansichten import GPU, TAGE, VIEWS

port = sys.argv[1]
opts = dict(a.split('=', 1) for a in ','.join(sys.argv[2:]).split(',') if '=' in a)
NAME = opts.get('name', 'jetzt')
TIER = opts.get('tier', 'mittel')
W, H = int(opts.get('w', 1280)), int(opts.get('h', 760))
OUT = lib.out(os.path.join('natur_baeume_blick', NAME))
ck = lib.Checks('natur_baeume_blick')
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
nur = [v for v in opts.get('nur', '').split('+') if v] or list(VIEWS)
bilder = [b for b in opts.get('bild', 'juni-13').split('+') if b]
res, done = {}, 0
with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier=TIER)
    pg.add_init_script(GPU)
    E = pg.evaluate

    try:
        FRAGE = '?gg&lage=echt&bauphase=0&wetter=klar' + ('&' + opts['frage'] if opts.get('frage') else '')
        if opts.get('seite') == 'live':
            pg.goto('https://mynametouse.github.io/pavillon-ratscher/index.html' + FRAGE, timeout=300000, wait_until='domcontentloaded')
            pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
            time.sleep(3)
            E("window.FREEZE = true")
        else:
            lib.boot(pg, port, FRAGE)
        NBA.garten(pg)
        for bl in bilder:
            tag, h = bl.split('-', 1)
            doy = TAGE.get(tag) or int(tag)
            NBA.tag(pg, doy, h)
            print('tag', tag, E("LAUBJAHR.tag()"), h, flush=True)
            for name in nur:
                mehr = VIEWS[name][2:]
                if mehr or E("!!(window.NBR && NBR.length)"):
                    print('reihe', E(f"({REIHE})({json.dumps(mehr[0])})") if mehr else E("(NBR.forEach(o => { TREEG.parent.remove(o); o.dispose(); }), NBR = [], 'weg')"), flush=True)
                NBA.blick(pg, name)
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

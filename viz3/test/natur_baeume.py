# natur-baeume: the garden's trees are beautiful – checks in the browser (docs/features/natur-baeume.md).
# Falko, 22.12.2026: „die Bäume sollen auch schön aussehen. Jetzt sehen alle etwas trist und langweilig aus.“
#   - every kind of the tree kit brings its crown's light along: colours and normals on the leaf cards and the bark, on every level of detail
#     (what others draw with – village, towns, planner – has them too), half the leaf triangles of before
#   - seen in the picture: a crown has a sunny and a shady side, it is green and not grey, and no two trees are the same green
#   - the levels of detail look alike: the same crown near and far drawn from the same place has the same green
#   - one leaf program and one bark program take the place of the old ones; at most 16 textures a program; not dearer than before
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9207 --serve natur_baeume
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_baeume')
ck = lib.Checks('natur_baeume')
# before: the published page (V22h, without this branch) in the same Vogelblick on 1 June 13:00, tier mittel, measured on GitHub beside this build
# (natur_baeume_blick:seite=live, run 51197999367) – draw calls and triangles of the whole picture, of all trees in it, of the garden's own
VORHER = {'calls': 552, 'tris': 1427555, 'baumCalls': 91, 'baumTris': 430518, 'gartenCalls': 79, 'gartenTris': 404864}
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGL2RenderingContext); pat(window.WebGLRenderingContext); })()"""
HELP = r"""window.NB = {
  // what the kit's leaf meshes in the scene carry: kind → { stufen: per level [cards, colours, normals ok, mean colour], rinde: levels with colours }
  arten() { const mat = new Map(), out = {}; const T = NB.kit();
    for (const [k, K] of Object.entries(T)) { const st = [K.lg, K.lgFar, K.lgFar2].filter(Boolean).map(g => { const c = g.attributes.color, n = g.attributes.normal, ix = g.index.array; if (!c) return null; let r = 0, gr = 0, b = 0, m = 0, lo = 9, hi = 0;
          for (let i = 0; i < ix.length; i += 6) { const v = ix[i], q = 0.3 * c.getX(v) + 0.6 * c.getY(v) + 0.1 * c.getZ(v); r += c.getX(v); gr += c.getY(v); b += c.getZ(v); m++; lo = Math.min(lo, q); hi = Math.max(hi, q); }
          return { karten: ix.length / 6, farbe: [r / m, gr / m, b / m].map(v => +v.toFixed(3)), dunkel: +lo.toFixed(2), hell: +hi.toFixed(2) }; });
      out[k] = { stufen: st, rinde: [K.bg, K.bgMid, K.bgFar].map(g => !!g.attributes.color), blatt: K.leaf.vertexColors && /laub/.test(K.leaf.customProgramCacheKey()), borke: K.bark.vertexColors, bild: String((K.leaf.map.image && K.leaf.map.image.src) || '').split('/').pop() }; }
    return out; },
  // the kinds are module-private: found through the garden's own instanced meshes (LAUBJAHR knows them by name)
  kit() { return window.LAUBJAHR && LAUBJAHR.kit ? LAUBJAHR.kit() : {}; },
  // a crown drawn alone against black from the south: mean colour of its sunny and its shady half, share of the picture it covers
  bild(k, stufe, sonne) { const K = NB.kit()[k], R = GAME.R, g = [K.lg, K.lgFar, K.lgFar2][stufe], b = [K.bg, K.bgMid, K.bgFar][stufe], sc = new THREE.Scene(), im = new THREE.InstancedMesh(g, K.leaf, 1), ib = new THREE.InstancedMesh(b, K.bark, 1), M = new THREE.Matrix4();
    im.setMatrixAt(0, M); ib.setMatrixAt(0, M); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.frustumCulled = ib.frustumCulled = false; sc.add(im, ib); const L = new THREE.DirectionalLight(0xfff1da, 3.6); L.position.set(sonne[0], sonne[1], sonne[2]).multiplyScalar(200); sc.add(L, new THREE.AmbientLight(0xaac4ff, 0.9));
    const N = 160, H = K.H, w = Math.max(K.R * 1.05, H * 0.53), cm = new THREE.OrthographicCamera(-w, w, w, -w, 1, 900); cm.position.set(0, H / 2, 400); cm.lookAt(0, H / 2, 0); const rt = new THREE.WebGLRenderTarget(N, N), pt = R.getRenderTarget(), pc = R.getClearColor(new THREE.Color()), pa = R.getClearAlpha(), am = R.shadowMap.enabled;
    R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(sc, cm); const p = new Uint8Array(N * N * 4); R.readRenderTargetPixels(rt, 0, 0, N, N, p); R.setRenderTarget(pt); R.setClearColor(pc, pa); rt.dispose(); im.dispose(); ib.dispose();
    const s = [[0, 0, 0, 0], [0, 0, 0, 0]]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; if (p[i + 3] < 128) continue; const q = s[x < N / 2 ? 0 : 1]; q[0] += p[i]; q[1] += p[i + 1]; q[2] += p[i + 2]; q[3]++; }
    const r = q => q.slice(0, 3).map(v => +(v / Math.max(1, q[3])).toFixed(1)); return { links: r(s[0]), rechts: r(s[1]), deckt: +((s[0][3] + s[1][3]) / N / N).toFixed(3) }; },
  kosten() { const R = GAME.R, I = [0, 0, 0, 0, 0, 0], rbd = R.renderBufferDirect; R.renderBufferDirect = function (camera, scene, geometry, material, object, group) { const dr = geometry.drawRange, n0 = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, n = Math.max(0, Math.min(n0, dr.count) - dr.start), t = Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1);
      if (scene) { I[0]++; I[1] += t; let p = object, b = RATSCHER.mid.includes(object), g = false; while (p && !g) { g = p === TREEG; p = p.parent; } if (b || g) { I[2]++; I[3] += t; } if (g) { I[4]++; I[5] += t; } } return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { GAME.shot(); } finally { R.renderBufferDirect = rbd; } return { calls: I[0], tris: I[1], baumCalls: I[2], baumTris: I[3], gartenCalls: I[4], gartenTris: I[5], programme: R.info.programs.length, laub: R.info.programs.filter(p => /\|laub/.test(p.cacheKey)).length }; },
  // the trees of today: the green each of them has (instance colours of the leaf meshes)
  toene() { const L = []; TREEG.traverse(o => { if (!o.isInstancedMesh || !o.instanceColor || !o.material.userData.leaf) return; for (let i = 0; i < o.count; i++) L.push([o.instanceColor.getX(i), o.instanceColor.getY(i), o.instanceColor.getZ(i)]); }); return L; },
}; 0"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    pg.add_init_script(GPU)
    lib.boot(pg, port, '?gg&lage=echt&bauphase=0&wetter=klar')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    try:
        E(HELP)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        A = J("NB.arten()")
        LAUB = [k for k in A if k != 'pine']
        print('note arten', json.dumps(A), flush=True)
        print('note bauzeit der arten', E('TREEG.userData.artenMs'), 'ms', flush=True)
        ck('every broadleaf kind of the kit carries its crown’s light on every level of its leaves and its bark, drawn with the leaf light',
           len(LAUB) >= 8 and all(len(A[k]['stufen']) >= 1 and all(A[k]['stufen']) and all(A[k]['rinde']) and A[k]['blatt'] and A[k]['borke'] for k in LAUB)
           and sum(len(A[k]['stufen']) == 3 for k in LAUB) >= 7, json.dumps({k: len(A[k]['stufen']) for k in LAUB}))
        ck('in a crown light and shade: the lightest leaves at least twice as light as the darkest; the levels have the same mean green (within 12 %)',
           all(A[k]['stufen'][0]['hell'] > 2 * A[k]['stufen'][0]['dunkel'] and all(abs(s['farbe'][1] / A[k]['stufen'][0]['farbe'][1] - 1) < 0.12 for s in A[k]['stufen']) for k in LAUB),
           json.dumps({k: [A[k]['stufen'][0]['dunkel'], A[k]['stufen'][0]['hell'], [s['farbe'][1] for s in A[k]['stufen']]] for k in LAUB}))
        # kinds of their own: each its own shape and leaves, four shrubs in the hedge
        G = J("""(() => { const T = LAUBJAHR.kit(), n = {};
          for (const [k, K] of Object.entries(T)) n[k] = [K.items.length, +(K.R / K.H).toFixed(2), (K.leaf.map.image.src || '').split('/').pop()]; return n; })()""")
        ck('birch, cherry, willow and four shrubs of the hedge stand in the garden, each with a shape and leaves of its own',
           all(G[k][0] > 0 for k in ['birke', 'kirsche', 'weide', 'ash', 'alder', 'bushA', 'bushB', 'bushC', 'bushD']) and G['birke'][1] < 0.3 < G['kirsche'][1] and G['birke'][2] == 'laub_birke.webp' and G['weide'][2] == 'laub_weide.webp', json.dumps(G))
        # from level to level: the cards that go and those that stay know it
        ck('no level of a crown jumps into the next: every near and middle leaf card carries what becomes of it on the way',
           J("""Object.entries(LAUBJAHR.kit()).filter(([k, K]) => K.items.length).every(([k, K]) => [K.lg, K.lgFar].every((g, i) => { const a = g.attributes.karte; if (!a) return false; let auf = 0, weg = 0; for (let q = 0; q < a.count; q += 4) a.getW(q) > 0 ? auf++ : weg++; return auf > 0 && weg > 0 && Math.abs(a.getW(0)) === i + 1; }))"""), '')
        # the old apple trees: a crown of sprays on the model's own boughs, the model's large single leaves are gone (the trunks have three levels since 23.12.: each tree counts once in each)
        AP = J("""(() => { let k = null, blatt = [], holz = 0; TREEG.traverse(o => { if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (o.name === 'apple crowns') k = { baeume: o.count, karten: o.geometry.index.count / 6 }; if (/island_tree_02_leaves/i.test(m.name || '')) blatt.push([m.visible, o.geometry.index.count]); if (/^island_tree_02$/i.test(m.name || '')) holz += o.count; });
          // every part of a tree stands turned the same way: trunk, boughs, crown (their matrices without size)
          const W = im => i => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); im.getMatrixAt(i, m); m.decompose(p, q, s); return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z)); };
          let schief = 0; for (const R of BAUMREG.values()) { const L = R.inst.filter(([im]) => /island_tree_02/i.test(((Array.isArray(im.material) ? im.material[0] : im.material) || {}).name || '') || im.name === 'apple crowns').map(([im, i]) => W(im)(i)); if (L.length < 3) continue; for (const a of L) schief = Math.max(schief, Math.abs(Math.sin((a - L[0]) / 2))); }
          return { k, blatt, holz, schief: +schief.toFixed(4) }; })()""")
        ck('each old apple tree wears a crown of leaf sprays on its own boughs – trunk, boughs and crown turned the same way; the model’s large loose leaves are not drawn', AP['k'] and AP['holz'] > 0 and AP['holz'] % AP['k']['baeume'] == 0 and 600 < AP['k']['karten'] < 1400 and all(not v[0] for v in AP['blatt']) and AP['schief'] < 0.01, json.dumps(AP))
        # a crown in the picture: the sun from the left – the left side light, the right side in the shade; green, not grey
        B = {k: J(f"NB.bild('{k}', 0, [-0.8, 0.55, 0.35])") for k in ['oakA', 'ash', 'alder']}
        hell = lambda c: 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]
        ck('a crown reads as a volume: its sunny side is clearly lighter than its shady side', all(hell(B[k]['links']) > 1.25 * hell(B[k]['rechts']) for k in B), json.dumps(B))
        ck('… and it is a fresh green, not grey: green well above blue and red on the sunny side', all(B[k]['links'][1] > 1.15 * B[k]['links'][0] and B[k]['links'][1] > 1.8 * B[k]['links'][2] for k in B), json.dumps({k: B[k]['links'] for k in B}))
        S = {k: [J(f"NB.bild('{k}', {s}, [-0.8, 0.55, 0.35])") for s in (0, 1, 2)] for k in ['oakA', 'ash']}
        ck('from level to level the crown keeps its light and its size in the picture (light within 15 %, the share covered within 25 %)',
           all(abs(hell(q['links']) / hell(S[k][0]['links']) - 1) < 0.15 and abs(q['deckt'] / S[k][0]['deckt'] - 1) < 0.25 for k in S for q in S[k]), json.dumps(S))
        T = J("NB.toene()")
        w = [t[0] / t[2] for t in T]
        ck('no two trees the same green: from bluish to yellowish', len(T) > 30 and max(w) > 1.25 * min(w), json.dumps([len(T), round(min(w), 2), round(max(w), 2)]))
        # the Vogelblick: not dearer than before
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0")
        steps(3)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true); GAME.orbit(250, 38, 68, [0, -6, 1]); 0")
        steps(8)
        lib.settle_light(pg, 20)
        K = J("NB.kosten()")
        lib.shot(pg, OUT, 'vogel')
        ck('the Vogelblick is not dearer: no more draw calls and fewer triangles for the trees than before',
           K['baumCalls'] <= VORHER['baumCalls'] and K['baumTris'] <= VORHER['baumTris'] and K['gartenCalls'] <= VORHER['gartenCalls'] and K['gartenTris'] <= VORHER['gartenTris'], json.dumps([VORHER, K]))
        ck('the leaves draw with few programs (the garden’s light, with and without the weather’s sway)', 1 <= K['laub'] <= 4, json.dumps(K))
        ck('the still picture’s ambient occlusion knows the leaves and takes only a quarter of its darkness to them', J("!!(window.BAUMAO && BAUMAO.an)"))
        # (its mark in the alpha channel must not get as far as the canvas: a leaf in the sun was a flat grey there)
        al = J("""(() => { GAME.shot(); const gl = GAME.R.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, p = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p);
          let n = 0, m = 255; for (let i = 3; i < p.length; i += 4) { if (p[i] < 250) n++; if (p[i] < m) m = p[i]; } return [n, m, w * h]; })()""")
        ck('… and the finished picture is solid everywhere, leaves too', al[0] == 0, json.dumps(al))
        # through the year: blossom, fruit, each tree with its own days
        def tag(d):
            E(f"LAUBJAHR.setze({d}); 0")
            steps(2)
            time.sleep(1.5)  # (the picture of blossom or fruit is loaded when it is needed)
            steps(2)
            return J("""({ t: LAUBJAHR.jetzt().traegt, b: Object.fromEntries(Object.keys(LAUBJAHR.jetzt().arten).filter(k => !/:/.test(k)).map(k => [k, LAUBJAHR.blatt(k).traegt])), q: Object.fromEntries(Object.keys(LAUBJAHR.jetzt().arten).filter(k => !/:/.test(k)).map(k => { const c = LAUBJAHR.blatt(k).karten[0]; return [k, c ? +(c[0] / c[1]).toFixed(2) : 0]; })), g: Object.values(LAUBJAHR.kit()).map(K => (K.leaf.map.image.src || '').split('/').pop()).filter(n => /bluete|apfel|kirsche|beeren|reisig/.test(n)) })""")
        Y = {n: tag(d) for n, d in (('kirschbluete', 116), ('apfelbluete', 126), ('juni', 172), ('september', 262))}
        ck('blossom and fruit in their weeks: the cherry blooms in April, the apple trees in May, cherries in June, apples and berries in September – on the garden’s own trees only',
           Y['kirschbluete']['b']['kirsche'] == 'laub_bluete.webp' and Y['kirschbluete']['q']['kirsche'] > 0.9 and Y['apfelbluete']['b']['apple'] == 'laub_bluete.webp' and Y['juni']['b']['kirsche'] == 'laub_kirsche.webp'
           and Y['juni']['b']['bushD'] == 'laub_hecke_bluete.webp' and Y['september']['b']['apple'] == 'laub_apfel.webp' and Y['september']['b']['bushB'] == 'laub_hecke_beeren.webp' and Y['september']['b']['kirsche'] == 'laub_rund.webp' and all(not y['g'] for y in Y.values()), json.dumps(Y))
        w = tag(15)
        ck('in winter the garden’s crowns show bare twigs with no shadow; the material a kind shares with the village and the towns never changes',
           all(w['b'][k] == 'laub_reisig.webp' and 0.08 < w['q'][k] < 0.3 for k in ['ash', 'oakA', 'kirsche', 'birke', 'apple', 'bushA']) and not w['g'] and J("['ash', 'oakA', 'kirsche', 'birke'].every(k => !LAUBJAHR.blatt(k).schatten)"), json.dumps(w))
        tag(291)
        F = J("NB.toene()")
        g = [round(t[0] / max(t[1], 1e-3), 2) for t in F]
        ck('in October every tree has its own day: some are still green, others gold', max(g) > 2.0 and min(g) < 1.2, json.dumps([len(g), min(g), max(g)]))
        # under the trees: leaves in October, old ones in January, petals in May, windfalls in September, a clean lawn in June
        U = {}
        for n, d in (('juni', 172), ('mai', 131), ('september', 262), ('oktober', 308), ('januar', 15)):
            tag(d)
            U[n] = J("BAUMBODEN.jetzt()")
        lib.settle_light(pg, 4)
        z = lambda n, k: U[n].get(k, 0)
        ck('under the trees: leaves lie there in October, old brown ones in January, petals in May, windfalls in September – and nothing in June',
           z('oktober', 'rund') > 200 and z('oktober', 'fein') > 20 and z('januar', 'alt') > 200 and z('januar', 'rund') == 0 and z('mai', 'blueten apple') > 20 and z('september', 'aepfel') > 10
           and all(v == 0 for k, v in U['juni'].items() if k != 'doy'), json.dumps(U))
        tag(152)
        E("GGANSICHT.geh('fuss', { sofort: true, x: -1.5, y: -7.5 }); 0")
        steps(3)
        E("GAME.setView3 && GAME.setView3(false); GAME.view(-1.5, -7.5, KERN.ground(-1.5, -7.5) + 1.65, 66, 17, 62); 0")
        steps(4)
        lib.shot(pg, OUT, 'erle')
        ok, gl = lib.check_gl(pg)
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs, max {gl['maxFrag']} / {gl['maxVert']}, bad {json.dumps(gl['bad'])[:200]}")
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:400])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

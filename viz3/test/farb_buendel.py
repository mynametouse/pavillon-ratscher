# farb-buendel (22.12.2026): what a picture costs before the graphics chip does anything. Many small meshes drawn as one net, the colour and
# roughness of each in the net's vertices (render/farb_buendel.js FARBBUENDEL); the matrices of what stands still not worked out anew
# (core/matrizen.js MATRIZEN); the values all materials share handed to a shader once per picture (render/werte.js WERTE).
# The picture must be the same: in every state (a thing moved, hidden, recoloured, given another material, a door open, another building
# phase, on foot, at night) the same moment is drawn twice – with the nets and with every mesh on its own (FARBBUENDEL.blind, WERTE off) –
# and compared pixel by pixel. Besides: the calls, that a moved thing goes back into its net, that the ray still meets the things
# themselves, that the matrices are three's own numbers, that nothing is left behind when it is switched off.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve farb_buendel
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('farb_buendel')
ck = lib.Checks('farb_buendel')

HELP = r"""window.FBT = {
  pix() { GAME.shot(); const c = document.querySelector('#stage canvas'), k = FBT.c || (FBT.c = document.createElement('canvas')); k.width = c.width; k.height = c.height;
    const q = k.getContext('2d', { willReadFrequently: true }); q.drawImage(c, 0, 0); return q.getImageData(0, 0, k.width, k.height).data; },
  calls() { const R = GAME.R, ar = R.info.autoReset; R.info.autoReset = false; R.info.reset(); GAME.shot(); const n = R.info.render.calls; R.info.autoReset = ar; return n; },
  // the same moment with the nets and with every mesh on its own → [pixels that differ clearly, calls with, calls without]
  // (v26-zusammen: the trees drawn in one call as well, render/instanzen.js – their cells are skipped by WERTE: with that alone off they were drawn twice)
  gleich() { const A = FBT.pix(), n1 = FBT.calls(); FARBBUENDEL.blind(true); const w = WERTE.S.an, z = !!window.INSTANZEN && INSTANZEN.S.an; if (z) INSTANZEN.schalte(false); WERTE.schalte(false); const B = FBT.pix(), n2 = FBT.calls();
    FARBBUENDEL.blind(false); WERTE.schalte(w); if (z) INSTANZEN.schalte(true); GAME.shot(); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])) > 20) n++;
    return [n, n1, n2]; },
  // three's own way to the world matrices, against what is there → [objects, wrong ones]
  matrizen() { GAME.scene.updateMatrixWorld(); let n = 0; const L = []; const rec = (o, up) => { const l = o.matrixAutoUpdate ? new THREE.Matrix4().compose(o.position, o.quaternion, o.scale) : o.matrix, w = o.matrixWorldAutoUpdate ? (up ? new THREE.Matrix4().multiplyMatrices(up, l) : l.clone()) : o.matrixWorld; n++;
      if (o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender && !o.isCamera) for (let i = 0; i < 16; i++) if (Math.abs(w.elements[i] - o.matrixWorld.elements[i]) > 1e-6 * Math.max(1, Math.abs(w.elements[i]))) { L.push(o.name || o.type); break; }
      for (const c of o.children) rec(c, w); }; rec(GAME.scene, null); return [n, L.length, L.slice(0, 5)]; },
  // a thing of today whose meshes are in nets and in view (its group)
  ding(f) { const V = new THREE.Vector3(), fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(GAME.cam.projectionMatrix, GAME.cam.matrixWorldInverse));
    for (const g of GAME.scene.children) { if (!(g.name || '').startsWith('heute:') || !g.visible) continue; const M = []; g.traverse(o => { const x = o.isMesh && FARBBUENDEL.teil(o); if (x && x.st === 0) M.push(o); }); if (!M.length || (f && !f(g, M))) continue;
      if (M.some(o => fr.intersectsSphere(new THREE.Sphere().copy(o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).applyMatrix4(o.matrixWorld)))) { FBT.g = g; FBT.M = M; return [g.name, M.length]; } } return null; },
  st: () => FBT.M.map(o => { const x = FARBBUENDEL.teil(o); return x ? x.st : 9; }),
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1100, 660, errs, tier='schnell')
    lib.boot(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f'GAME.step({dt})')

    def ruhe(sec=16):
        # until what is due has gone into the nets (the walk through the scene runs every few seconds, the picture must rest)
        t0 = time.time(); alt = None; still = 0
        while time.time() - t0 < sec:
            steps(1); time.sleep(0.35)
            n = J('[FARBBUENDEL.S.gebaut, FARBBUENDEL.faellig()]')
            still = still + 1 if n == alt and n[1] == 0 else 0
            alt = n
            if still > 14: break

    def gleich(was, limit=120):
        r = J('FBT.gleich()')
        ck(f'{was}: the same picture with the nets and with every mesh on its own', r[0] <= limit, f'{r[0]} pixels differ clearly, {r[1]} calls with, {r[2]} without')
        return r

    try:
        E(HELP + '; 0')
        S = J('FARBBUENDEL.S')
        ck('nets built at the start, none broken', S['an'] and S['da'] and S['netze'] > 20 and S['teile'] > 300 and not S['err'], json.dumps(S))
        E("GAME.setPhase(0); GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])"); steps(8); ruhe()
        r = gleich('Vogelblick 74 m')
        ck('at most 66 % of the calls in the Vogelblick', r[1] <= 0.66 * r[2], json.dumps(r))
        E("GAME.orbit(150, 14, 14, [6, -14, 1])"); steps(8)
        r = gleich('close to the caravan', 120)
        ck('at most 70 % of the calls close by', r[1] <= 0.7 * r[2], json.dumps(r))
        E("GAME.orbit(300, 12, 12, [8, 9, 1])"); steps(6); gleich('at the wooden house', 320)  # (two panes in the very same plane there flicker into each other, with and without the nets)
        w = J('WERTE.pruefe()'); ck('what is handed over once per shader is the same for all its materials', w['n'] > 500 and not w['falsch'], json.dumps([w['n'], w['falsch'][:6]]))
        m = J('FBT.matrizen()'); ck("the matrices are three's own numbers", m[0] > 2000 and m[1] == 0, json.dumps(m))

        # a thing of today: moved, back in its net, hidden, recoloured, another material, taken out, on another layer
        E("GAME.orbit(205, 35, 34, [2, -5, 1])"); steps(8)
        d = J("FBT.ding((g, M) => M.some(o => FARBBUENDEL.teil(o).N.eins === false))")
        ck('a thing of today stands in the nets', bool(d), json.dumps(d))
        raus = J('FARBBUENDEL.S.raus')
        E("FBT.g.position.x += 1.2; FBT.g.rotation.y += 0.4; GAME.shot(); 0")
        ck('moved: drawn on its own at once', J('FBT.st()').count(2) == d[1] and J('FARBBUENDEL.S.raus') >= raus + d[1], json.dumps(J('FBT.st()')))
        gleich('a thing moved')
        t0 = time.time()
        while time.time() - t0 < 8 and any(x == 2 for x in J('FBT.st()')):
            steps(1); time.sleep(0.3); E('GAME.shot()')
        ck('at rest: back in its net', not any(J('FBT.st()')), json.dumps(J('FBT.st()')))
        gleich('the moved thing back in its net')
        E("FBT.g.visible = false; GAME.shot(); 0"); ck('hidden: a hole in the net', all(x == 1 for x in J('FBT.st()')), json.dumps(J('FBT.st()')))
        gleich('a thing hidden')
        E("FBT.g.visible = true; GAME.shot(); 0"); ck('shown again: back without waiting', not any(J('FBT.st()')), json.dumps(J('FBT.st()')))
        gleich('shown again')
        fa = J('FARBBUENDEL.S.farben')
        E("FBT.o = FBT.M.find(o => FARBBUENDEL.teil(o).N.eins === false); FBT.f0 = FBT.o.material.color.getHex(); FBT.o.material.color.setHex(0xc02018); FBT.o.material.roughness = 0.3; GAME.shot(); 0")
        ck('recoloured: the new colour in the net', J('FARBBUENDEL.S.farben') > fa and J('FARBBUENDEL.teil(FBT.o).st') == 0, json.dumps(J('FARBBUENDEL.S')))
        gleich('a material recoloured')
        E("FBT.o.material.color.setHex(FBT.f0); GAME.shot(); 0")
        E("FBT.m0 = FBT.o.material; FBT.o.material = FBT.o.material.clone(); FBT.o.material.color.setHex(0x2040c0); GAME.shot(); 0")
        ck('another material: out of the net', J('FARBBUENDEL.teil(FBT.o)') is None, '')
        gleich('another material')
        E("FBT.o.material = FBT.m0; GAME.scene.remove(FBT.g); GAME.shot(); 0"); gleich('taken out of the scene')
        E("GAME.scene.add(FBT.g); GAME.shot(); 0"); gleich('back in the scene')
        E("FBT.g.traverse(o => o.layers.set(21)); GAME.shot(); 0"); gleich('on another layer')
        E("FBT.g.traverse(o => o.layers.set(0)); FBT.g.position.x -= 1.2; FBT.g.rotation.y -= 0.4; GAME.shot(); 0"); ruhe()
        ck('later all of it in nets again', not any(J('FBT.st()')), json.dumps(J('FBT.st()')))
        # ---- a lamp: dark it may lie in a net with others, lit it must glow itself (23.12.: every bulb of the garden stayed dark) ----
        E("GARTEN.set('aussen', false, true); GARTEN.set('bungalow', false, true); GAME.shot(); 0"); steps(4); ruhe(8)
        E("GARTEN.set('aussen', true, true); GARTEN.set('bungalow', true, true); GAME.shot(); GAME.shot(); 0")  # (the nets are looked through before a picture is drawn)
        n = J("""['aussen', 'bungalow'].map(k => { const l = GARTEN.lamps.find(q => q.key === k); let n = 0, z = 0; if (!l || !l.mat) return [k, 0, 0];
          GAME.scene.traverse(o => { if (o.isMesh && o.material === l.mat) { n++; const x = FARBBUENDEL.teil(o); if (x && x.st === 0 && !x.N.eins) z++; } }); return [k, n, z, l.mat.emissiveIntensity]; })""")
        ck('a lit lamp glows itself: it left the common net', all(x[1] > 0 and x[2] == 0 and x[3] > 0 for x in n), json.dumps(n))
        E("GARTEN.set('aussen', false, true); GARTEN.set('bungalow', false, true); GAME.shot(); 0"); steps(2)
        gleich('everything in place again')
        # the ray meets the thing itself, never a net
        h = J("""(() => { const o = FBT.o, g = o.geometry, c = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), rc = new THREE.Raycaster(), p = GAME.cam.position; rc.camera = GAME.cam; rc.set(p, c.sub(p).normalize());
          const L = rc.intersectObjects(GAME.scene.children, true); return [L.length, L.some(x => x.object.name === 'farb:netz'), L.some(x => x.object.parent === FBT.g || FBT.M.includes(x.object))]; })()""")
        ck('the ray meets the things themselves', h[0] > 0 and not h[1], json.dumps(h))

        # a door in motion, the finished pavilion, on foot, at night
        k = E("Object.keys(DOORS).find(k => DOORS[k].group && DOORS[k].kind !== 'machine' && !DOORS[k].gbau && (() => { let n = 0; DOORS[k].group.traverse(o => { const x = o.isMesh && FARBBUENDEL.teil(o); if (x && x.st === 0) n++; }); return n > 1; })())")
        if k:
            E(f"DOORS[{json.dumps(k)}].target = 1"); steps(4); gleich('a door opening (' + k + ')'); steps(40); gleich('the door open'); E(f"DOORS[{json.dumps(k)}].target = 0"); steps(40)
        ck('a door with its parts in nets found', bool(k), str(k))
        E("GAME.setPhase(30)"); steps(6); gleich('the finished pavilion, just shown'); ruhe(24)
        r = gleich('the finished pavilion in nets')
        ck('there too at most 66 % of the calls', r[1] <= 0.66 * r[2], json.dumps(r))
        for ort, was in (('eingang', 'on foot in front of the door'), ('lounge', 'in the lounge'), ('werkstatt', 'in the workshop'), ('bungalow', 'in front of the bungalow'), ('garten', 'in the garden')):
            E(f"GAME.go('{ort}')"); steps(16); gleich(was)
        E("GAME.setMode('night')"); steps(12); gleich('at night')
        E("GAME.go('lounge')"); steps(12); gleich('at night in the lounge')
        m = J('FBT.matrizen()'); ck("the matrices are still three's own numbers", m[1] == 0, json.dumps(m))
        S = J('FARBBUENDEL.S'); ck('a look at all the parts takes no time to speak of', S['msBlick'] < 4 and not S['err'], json.dumps(S))

        # off: nothing left behind
        E("GAME.setMode('auto'); FARBBUENDEL.schalte(false); 0"); steps(2)
        n = J("(() => { let n = 0; GAME.scene.traverse(o => { if (o.boundingSphere === FARBBUENDEL.AUS || o.name === 'farb:netz') n++; }); return n; })()")
        ck('switched off: no mesh left parked, no net left', n == 0 and J('FARBBUENDEL.S.netze') == 0, str(n))
        E("FARBBUENDEL.schalte(true); 0"); steps(2)
        gleich('switched on again')
        lib.shot(pg, OUT, 'am_ende')
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, repr(ex)[:300])
    ck.errors(errs)
    ck.done()

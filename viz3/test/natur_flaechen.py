# natur-flaechen (22.12.2026): beds, meadows … with a natural outline, planted in drifts, at the garden's real place (?gg&lage=echt&modus=garten).
# Falko: „Rundungen … auch die sonstigen Teile wie Beete, Blumenwiesen und so weiter“. One add sets a finished thing with an outline of its own; the lawn
# ends at that outline and not at a rectangle; the plants are real small models in one draw call per bed, with one new shader program for all; a
# bed in winter is another picture than in June; one walks on them; moving and removing leaves nothing behind. Pictures: out/natur_flaechen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9202 --serve natur_flaechen          (:beet, :wiese, :teich, :huegel+platz … these sections)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].replace('+', ',').split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_flaechen')
ck = lib.Checks('natur_flaechen')
T0 = time.time()
HELP = r"""window.NF = {
  zaehle() { const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, r = I[scene ? 'M' : 'S'];
      r[0]++; r[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { calls: I.M[0], tris: I.M[1], shCalls: I.S[0], shTris: I.S[1], programs: R.info.programs.filter(p => !p.pavAnkunft).length }; },
  // what grows just inside and just outside an outline: the class of the vegetation's map (0: nothing), all round
  rand(id, ein) { const L = GB3D.LIVE.get(id), P = GBFORM.welt(L.it, L.B.foot.form), o = [];
    for (let i = 0; i < P.length; i += 3) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if (!GBFORM.drin(P, a[0] + nx * 0.05, a[1] + ny * 0.05)) { nx = -nx; ny = -ny; } o.push(BWKARTE.codeAt(a[0] + nx * ein, a[1] + ny * ein) & 31); } return o; },
  // the picture as it is now, looked at place by place: inside an outline (further than ein metres) and round it (further than aus, up to 1.6 m) → for each
  // [places, median brightness 0 … 255, median blue − green, share of bright or coloured places – flowers]
  farben(id, ein, aus, tief = 0) { const L = GB3D.LIVE.get(id), P = GBFORM.welt(L.it, L.B.foot.form), K = GBFORM.kasten(P), r = [[], []], tv = TREEG.visible; TREEG.visible = false; GAME.R.shadowMap.needsUpdate = true; GAME.shot(); GAME.cam.updateMatrixWorld(); // (without the trees: their crowns hide half of it from above, and their shade lies on a meadow and not on the lawn beside it)
    const c = document.querySelector('#stage canvas'), k = document.createElement('canvas'), g = k.getContext('2d'); k.width = c.width; k.height = c.height; g.drawImage(c, 0, 0); TREEG.visible = tv; GAME.R.shadowMap.needsUpdate = true; const D = g.getImageData(0, 0, k.width, k.height).data, st = Math.max(0.13, Math.sqrt((K[1] - K[0]) * (K[3] - K[2])) / 40);
    // round it only the lawn counts that one sees: not the trodden way that runs past (natur-boden, brown is no flower), not what stands there today nor what it hides
    // (the shed and the saw in the slanting view), not the strip behind the far edge – the meadow's own flowers stand before it
    const C = GAME.cam.position, VOR = [], kug = new THREE.Sphere(), ray = new THREE.Raycaster(); ray.camera = GAME.cam;
    GAME.scene.traverseVisible(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return; for (let q = o; q; q = q.parent) if (q === L.group) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); kug.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (kug.radius < 20 && Math.hypot(kug.center.x - (K[0] + K[1]) / 2, -kug.center.z - (K[2] + K[3]) / 2) < 30) VOR.push(o); });
    const sieht = (X, Y) => { const p = new THREE.Vector3(X, KERN.ground(X, Y, -100), -Y), h = p.clone().sub(C), l = h.length(), f = Math.hypot(h.x, h.z) || 1;
      for (let s = 0.2; s < 1.7; s += 0.3) if (GBFORM.drin(P, X - (h.x / f) * s, Y + (h.z / f) * s)) return false;
      ray.set(C, h.normalize()); ray.far = l - 0.25; return !ray.intersectObjects(VOR, false).length; };
    for (let X = K[0] - 1.6; X < K[1] + 1.6; X += st) for (let Y = K[2] - 1.6; Y < K[3] + 1.6; Y += st) { const d = GBFORM.abstand(P, X, Y); if (d < ein && (d > -aus || d < -1.6)) continue;
      if (d <= 0 && (((window.BODENECHT && BODENECHT.an(X, Y)) || [0, 0])[1] > 0.2 || BWKARTE.dingAt(X, Y) > 0 || !sieht(X, Y))) continue;
      const v = new THREE.Vector3(X, KERN.ground(X, Y, -100) - (d > 0 ? tief : 0), -Y).project(GAME.cam); if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.95) continue;
      const o = (Math.floor((1 - v.y) / 2 * k.height) * k.width + Math.floor((v.x + 1) / 2 * k.width)) * 4; r[d > 0 ? 0 : 1].push([(D[o] + D[o + 1] + D[o + 2]) / 3, D[o + 2] - D[o + 1], D[o + 2] > D[o + 1] * 0.78 || D[o] > D[o + 1] * 1.12 ? 1 : 0]); }
    const m = (L, j) => L.map(q => q[j]).sort((a, b) => a - b)[L.length >> 1]; return r.map(L => [L.length, Math.round(m(L, 0)), m(L, 1), +(L.reduce((a, q) => a + q[2], 0) / L.length).toFixed(3)]); },
  dinge: () => [...GB3D.LIVE.values()].map(L => ({ typ: L.it.typ, id: L.it.id, tris: Math.round(L.tris), netze: L.group.children.map(c => (c.material.name || '?') + ' ' + Math.round((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3)) })),
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    def bild(name, v):
        E(v + '; 0'); steps(3); E(v + '; 0'); lib.shot(pg, OUT, name); print('shot', name, round(time.time() - T0), 's', flush=True)
    def fuss(x, y, yaw, pitch, fov=60, h=1.6): return f"GAME.view({x}, {y}, KERN.ground({x}, {y}) + {h}, {yaw}, {pitch}, {fov})"
    def ansicht(v, x=None, y=None):
        E(f"GGANSICHT.geh('{v}', {{ sofort: true{'' if x is None else f', x: {x}, y: {y}'}, ganz: true }}); GAME.setView3 && GAME.setView3(false); 0"); steps(6)
    E(HELP)
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
    E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60; DN.update(true); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
    steps(6); lib.settle_light(pg)
    print(J("({ tier: GAME.RENDER.tier, on: GG.on, doy: GBKARTEN.doy(), az: GBLAGE.achse, n: GBAU.state.items.length })"), round(time.time() - T0), 's', flush=True)
    # an open place on the lawn: nothing of today in the grass there (planting holes, paths have no blades), far from trees and buildings
    fr = J("""(() => { const S = GPLAN.site(), T = (window.SITE.trees || []).map(GBLAGE.baum).filter(Boolean), out = [], inP = GBREGELN.inP;
      for (let x = -30; x < 34; x += 1) for (let y = -44; y < 34; y += 1) {
        let ok = true; for (let i = -4; ok && i <= 4; i += 2) for (let j = -5; ok && j <= 5; j += 2.5) { const p = [x + i, y + j]; if (!inP(p, S.boundary) || S.buildings.some(b => b.foot && inP(p, b.foot))) ok = false; }
        if (!ok) continue; let leer = 0; for (let i = -3.6; i <= 3.6; i += 0.6) for (let j = -3; j <= 3; j += 0.6) if (!(BWKARTE.codeAt(x + i, y + j) & 31)) leer++;
        let d = 1e9; for (const t of T) d = Math.min(d, Math.hypot(t[0] - x, t[1] - y)); for (const h of HEUTE.values()) if (h.r0) d = Math.min(d, Math.hypot(h.r0.c[0] - x, h.r0.c[1] - y)); out.push([x, y, +d.toFixed(1), leer]); }
      return out.sort((a, b) => a[3] - b[3] || b[2] - a[2]).slice(0, 5); })()""")
    x, y = (fr[0][0], fr[0][1]) if fr else (-5, -20); print('place', fr, flush=True)
    ansicht('fuss', x - 1.5, y - 7); E("NF.zaehle()")
    def teil(name, f):
        if NUR and name not in NUR: return
        n0 = len(errs); print('---', name, flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))
    def leer():
        E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); 0"); steps(6)
    def setz(typ, X, Y, o='{}', az=90):
        i = E(f"GBAU.add('{typ}', {X}, {Y}, {{ az: {az}, o: {o} }})"); E("GG.waehle && GG.waehle(null); GG.arm && GG.arm(null); 0"); steps(30); time.sleep(0.6); steps(30); return i

    def beet():
        E(fuss(x - 1.5, y - 4.2, 14, -14) + '; 0'); steps(3); a = J("NF.zaehle()")
        i = setz('beet-frei', x, y)
        it = J(f"GBAU.state.items.find(q => q.id === {i})"); B = J(f"(() => {{ const L = GB3D.LIVE.get({i}); return {{ n: L.B.foot.form && L.B.foot.form.length, info: L.B.extra, grund: L.B.facts.grund, w: L.B.o.w, d: L.B.o.d }}; }})()")
        c = J("NF.zaehle()"); print('     ', json.dumps([a, c, J("NF.dinge()"), J("GBGRUEN3D.S"), J("GB3D.S")]), flush=True)
        ck('one add sets a finished bed: an outline of its own, planted', it and B['n'] and B['n'] > 20 and B['info']['pflanzen'] > 30 and len(B['info']['arten']) >= 8, json.dumps(B))
        ck('few new programs (the soil of the ways, the plants and their shadow), a handful of draw calls', c['programs'] - a['programs'] <= 5 and c['calls'] - a['calls'] <= 12, json.dumps([a, c]))  # (V23c: 11, the plants near as models and far as pictures, natur-stauden; V23b: 9 – soil, mulch, rim and plants, the lawn's photo behind them drawn anew)
        # (the vegetation's map follows in slices: waited for, and said how long it took)
        for k in range(40):
            inn, aus = J(f"NF.rand({i}, 0.3)"), J(f"NF.rand({i}, -0.35)")
            if all(v == 0 for v in inn): break
            steps(20); time.sleep(0.4)
        print('      the lawn gave way after', 60 + 20 * k, 'steps', flush=True)
        ck('no blade inside the outline, the lawn just outside it, all round', all(v == 0 for v in inn) and sum(1 for v in aus if v > 0) >= 0.9 * len(aus), json.dumps([inn, aus]))
        bild('beet_fuss', fuss(x - 1.5, y - 4.2, 14, -14)); bild('beet_nah', fuss(x + 0.6, y - 2.4, 0, -34)); bild('beet_tief', fuss(x - 0.8, y - 2.5, 16, -8, 60, 0.7))
        ansicht('vogel'); bild('beet_vogel', f"GAME.orbit(200, 38, 9, [{x}, {y}, 0.3])"); bild('beet_oben', f"GAME.orbit(180, 80, 9, [{x}, {y}, 0.3])")
        ansicht('fuss', x - 1.5, y - 4.2); leer()

    def maus():
        # the card taken, a double click on the lawn: a finished bed stands there; held and drawn: the outline of the hand
        ansicht('vogel'); E(f"GAME.orbit(180, 62, 16, [{x}, {y}, 0]); 0"); steps(3)
        def seite(X, Y): return J(f"(() => {{ GAME.cam.updateMatrixWorld(); const p = new THREE.Vector3({X}, 0, {-Y}).project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }})()")
        E("GGZEICHNEN.starte('beet-frei', { pflanzung: 'praerie' }, { karte: { id: 'praerie', name: 'Präriebeet' } }); 0"); steps(2)
        p = seite(x - 2.5, y - 2); pg.mouse.move(p[0] - 5, p[1]); steps(1); pg.mouse.dblclick(*p); steps(8)
        L = J("GBAU.state.items.map(i => ({ typ: i.typ, n: i.o.f && i.o.f.p.length, pf: i.o.pflanzung, x: i.x, y: i.y }))")
        ck('a double click sets a finished bed of the chosen card there', len(L) == 1 and L[0]['typ'] == 'beet-frei' and L[0]['n'] >= 7 and L[0]['pf'] == 'praerie' and abs(L[0]['x'] - x + 2.5) < 0.8, json.dumps(L))
        # (what was set is chosen, and the view went to it: back over the place)
        E("GG.waehle && GG.waehle(null); 0"); steps(20); E(f"GAME.orbit(180, 62, 16, [{x}, {y}, 0]); 0"); steps(3); E("GGZEICHNEN.starte('wiese-frei', { wiese: 'mohn' }, {}); 0"); steps(2); import math
        W = [(x + 3 + 2.4 * math.cos(a / 16 * 6.283) * (1.15 if a % 5 else 0.85), y + 1 + 3.0 * math.sin(a / 16 * 6.283)) for a in range(17)]
        q = seite(*W[0]); pg.mouse.move(*q); steps(1); warum = [q, J(f"(() => {{ const e = document.elementFromPoint({q[0]}, {q[1]}); return [e && (e.id || e.className || e.tagName), GGZEICHNEN.S.typ, GGZEICHNEN.S.an]; }})()")]; pg.mouse.down()
        for w in W[1:]: q = seite(*w); pg.mouse.move(q[0], q[1], steps=3); steps(1)
        warum.append(J("(() => { const T = GGZEICHNEN.S.strich; return T && [T.zieht, T.roh.length, T.p.length]; })()")); pg.mouse.up(); steps(10); time.sleep(0.4); steps(10); warum.append(J("[...document.querySelectorAll('#toast')].map(e => e.textContent)"))
        L = J("GBAU.state.items.map(i => ({ typ: i.typ, n: i.o.f && i.o.f.p.length, w: i.o.w, d: i.o.d, wiese: i.o.wiese }))"); print('     ', warum, flush=True)
        ck('drawn with the mouse held: a poppy meadow with that outline', len(L) == 2 and L[1]['typ'] == 'wiese-frei' and L[1]['wiese'] == 'mohn' and 3.5 < L[1]['w'] < 7.5 and 4.5 < L[1]['d'] < 7.5, json.dumps(L))
        E("GG.waehle && GG.waehle(null); 0"); steps(20); bild('maus_vogel', f"GAME.orbit(195, 40, 13, [{x}, {y}, 0.2])"); ansicht('fuss', x - 1.5, y - 7); leer()

    def wiese():
        i = setz('wiese-frei', x, y)
        inn, aus = J(f"NF.rand({i}, 0.3)"), J(f"NF.rand({i}, -0.35)")
        # (31: the sward of a hay meadow without its flowers – the flowers are the meadow's own, bewuchs/bw_phaeno.js)
        ck('the meadow grows inside its outline, the lawn outside', all(v == 31 for v in inn) and sum(1 for v in aus if v in (1, 18)) >= 0.85 * len(aus), json.dumps([inn, aus]))
        print('     ', json.dumps([J("NF.zaehle()"), J("NF.dinge()"), J("GBGRUEN3D.S")]), flush=True)
        bild('wiese_fuss', fuss(x - 1.5, y - 5.2, 14, -12)); bild('wiese_nah', fuss(x + 0.5, y - 2.3, 0, -34)); bild('wiese_tief', fuss(x - 0.8, y - 3.2, 12, -4, 60, 0.7))
        ansicht('vogel'); bild('wiese_vogel', f"GAME.orbit(200, 38, 12, [{x}, {y}, 0.3])"); ansicht('fuss', x - 1.5, y - 5.2); leer()
        # large ones, as in the style gardens: from above a light haze of flowers – not a mat, dark against the lawn; many flowers, few triangles
        a = J("NF.zaehle()"); I = [setz('wiese-frei', x - 3, y + 1, json.dumps({'w': 13, 'd': 8, 'wiese': 'hoch'})), setz('wiese-frei', x + 3, y - 9, json.dumps({'w': 12, 'd': 7, 'wiese': 'bunt'}))]; c = J("NF.zaehle()")
        ansicht('vogel'); bild('wiese_gross_vogel', f"GAME.orbit(200, 34, 34, [{x}, {y - 3}, 0])"); hell = [J(f"NF.farben({k}, 0.8, 0.8)") for k in I]
        print('     ', json.dumps([a, c, J("NF.dinge()"), hell]), flush=True)
        ck('a large meadow from above: as light as the lawn round it, its flowers seen', all(h[0][1] > 0.86 * h[1][1] and h[0][3] > h[1][3] + 0.03 for h in hell), json.dumps(hell))
        ck('… for few triangles and draw calls', c['tris'] - a['tris'] < 130000 and c['calls'] - a['calls'] <= 10 and c['programs'] - a['programs'] <= 1, json.dumps([a, c]))
        ansicht('fuss', x + 2, y - 14); bild('wiese_gross_fuss', fuss(x + 2, y - 14.6, 4, -9)); bild('wiese_gross_drin', fuss(x + 3, y - 10.4, 10, -20)); leer()

    def jahr():
        # the other plantings and edgings (before the year: an autumn and a winter let the wild boars at the lawn), then the same bed and meadow through the year
        for k, (st, rd) in enumerate((('praerie', 'stein'), ('stauden', 'klinker'), ('stauden', 'holz'), ('leer', 'stahl'))):
            setz('beet-frei', x + (-4 if k % 2 == 0 else 3), y - 4.5 + (k // 2) * 5, json.dumps({'pflanzung': st, 'rand': rd}))
        bild('raender_fuss', fuss(x - 4.5, y - 8, 8, -16)); bild('raender_nah', fuss(x - 3, y - 6.6, -10, -36)); ansicht('vogel'); bild('raender_vogel', f"GAME.orbit(190, 48, 15, [{x}, {y - 2}, 0.3])"); ansicht('fuss', x - 1.5, y - 7); leer()
        i = setz('beet-frei', x - 0.5, y - 3.4); j = setz('wiese-frei', x + 0.5, y + 2.4); t0 = E("CLOCK.t"); zahl = {}
        for name, tag in (('juli', 205), ('september', 262), ('januar', 20), ('april', 112)):
            E(f"CLOCK.t = Math.floor({t0} / 1440) * 1440 + ({tag} - 152) * 1440 + 14 * 60; DN.update(true); 0"); steps(12); time.sleep(0.4); steps(12); lib.settle_light(pg)
            # (natur-stauden: the plants come from a worker – until they are there a bed set a moment ago is bare earth – and the near ones stand in one net,
            # GBSTAUDE.S.tris; the thing itself holds only the earth and three cards a plant)
            E(fuss(x - 1.8, y - 7.6, 14, -13) + '; 0'); da = E("Promise.race([GBSTAUDE.fertig().then(() => true), new Promise(f => setTimeout(() => f(false), 90000))])"); steps(4); E("GBSTAUDE.waehle(true); 0"); steps(2)
            zahl[name] = [da, J("GBSTAUDE.S.tris")] + J("NF.dinge().map(d => d.tris)"); bild('jahr_' + name, fuss(x - 1.8, y - 7.6, 14, -13))
        ck('the bed changes with the year: fullest in summer, bare or dry in January', all(v[0] for v in zahl.values()) and zahl['januar'][1] >= 0 and zahl['juli'][1] > max(2000, zahl['januar'][1] * 1.3), json.dumps(zahl))
        E(f"CLOCK.t = {t0}; DN.update(true); 0"); steps(12); lib.settle_light(pg); leer()

    def huegel():
        # the lawn itself rises: the ground under the walker, a bench stands on it, a bed and a path lie over it; no edge at its rim; gone, the ground is as it was
        g0 = J(f"[[0,0],[2.2,1],[-2,-1.2],[4.5,0],[0,4.2]].map(d => KERN.ground({x} + d[0], {y} + d[1]))"); E(fuss(x - 1.5, y - 7, 12, -9) + '; 0'); steps(3); a = J("NF.zaehle()")
        i = setz('huegel-frei', x, y, "{ h: 0.6 }"); M = J("GBHUEGEL3D.LAGE.map(m => ({ h: m.F.hoch, m3: m.F.m3, steil: m.F.steil }))"); c = J("NF.zaehle()")
        g1 = J(f"[[0,0],[2.2,1],[-2,-1.2],[4.5,0],[0,4.2]].map(d => KERN.ground({x} + d[0], {y} + d[1]))")
        print('     ', json.dumps([M, [round(q - p, 3) for p, q in zip(g0, g1)], a, c, J("NF.dinge()")]), flush=True)
        ck('the ground rises under the mound and stays level beyond its rim', len(M) == 1 and 0.45 < g1[0] - g0[0] < 0.7 and all(abs(g1[k] - g0[k]) < 0.002 for k in (3, 4)), json.dumps([g0, g1]))
        # its skin is drawn with the garden's own ground: no program more, and it lies on the ground everywhere (never under it)
        h = J(f"(() => {{ const L = GB3D.LIVE.get({i}), me = L.group.children.find(q => q.userData.gbau && q.material === GBHUEGEL3D.boden()), p = me && me.geometry.attributes.position, v = new THREE.Vector3(); let lo = 1e9, hi = -1e9; if (p) {{ L.group.updateMatrixWorld(true); for (let k = 0; k < p.count; k++) {{ v.fromBufferAttribute(p, k).applyMatrix4(me.matrixWorld); const d = v.y - KERN.ground(v.x, -v.z); lo = Math.min(lo, d); hi = Math.max(hi, d); }} }} return p ? [lo, hi, p.count] : null; }})()")
        ck('its skin is the garden\'s ground, laid on its heights', h and h[0] > -0.004 and h[1] < 0.02 and c['programs'] - a['programs'] <= 1, json.dumps([h, a['programs'], c['programs']]))
        bild('huegel_fuss', fuss(x - 1.5, y - 7, 12, -9)); bild('huegel_tief', fuss(x - 4.5, y - 3.8, 50, -3, 60, 0.6))
        # what stands on it stands on it
        b = setz('gartenbank', x, y + 0.2, '{}', 200); z = J(f"[GB3D.LIVE.get({b}).gz, KERN.ground({x}, {y + 0.2})]")
        ck('a bench set on the mound stands on it', z and abs(z[0] - z[1]) < 0.02 and z[0] - g0[0] > 0.4, json.dumps(z))
        bild('huegel_bank', fuss(x - 3.4, y - 5.4, 32, -10)); ansicht('vogel'); bild('huegel_vogel', f"GAME.orbit(215, 26, 13, [{x}, {y}, 0.3])"); ansicht('fuss', x - 1.5, y - 7); leer()
        g2 = J(f"[[0,0],[2.2,1],[-2,-1.2],[4.5,0],[0,4.2]].map(d => KERN.ground({x} + d[0], {y} + d[1]))")
        ck('taken away: the ground is as it was', all(abs(p - q) < 1e-6 for p, q in zip(g0, g2)) and not J("GBHUEGEL3D.LAGE.length"), json.dumps([g0, g2]))
        for k, de in enumerate(('wiese', 'beet')):
            setz('huegel-frei', x + (-3.6 if k == 0 else 3.6), y, json.dumps({'decke': de, 'h': 0.6}))
        bild('huegel_decken', fuss(x - 1, y - 8.5, 6, -11)); ansicht('vogel'); bild('huegel_decken_vogel', f"GAME.orbit(200, 32, 17, [{x}, {y}, 0.3])"); ansicht('fuss', x - 1.5, y - 7); leer()

    def teich():
        # dug into the closed ground: one looks into it (basin, water, plants before the ground, a lid that keeps the ground away), wades in it, no blade in it
        wo = [[0, 0], [1.2, 0.4], [-1.3, 0], [4.4, 0], [0, 4.2]]
        H = lambda z='': J(f"{json.dumps(wo)}.map(d => KERN.ground({x} + d[0], {y} + d[1]{z}))")
        E(fuss(x - 1.5, y - 5, 14, -14) + '; 0'); steps(3); g0, h0, a = H(), H(', -100'), J("NF.zaehle()")
        i = setz('teich-frei', x, y); g1, h1, c = H(), H(', -100'), J("NF.zaehle()")
        print('     ', json.dumps([[round(q - p, 3) for p, q in zip(g0, g1)], a, c, J("NF.dinge()"), J(f"(() => {{ const L = GB3D.LIVE.get({i}); return [L.relief, L.lvl, L.B.info, L.B.extra]; }})()"), J("GB3D.S")]), flush=True)
        ck('one wades: the ground lies up to a knee lower in the pond, beyond the rim it is as it was', J("GBTEICH3D.LAGE.length") == 1 and -0.75 < g1[0] - g0[0] < -0.12 and all(abs(g1[k] - g0[k]) < 0.002 for k in (3, 4)), json.dumps([g0, g1]))
        ck('the blades of the lawn keep their height', all(abs(p - q) < 1e-6 for p, q in zip(h0, h1)), json.dumps([h0, h1]))
        inn, aus = J(f"NF.rand({i}, 0.3)"), J(f"NF.rand({i}, -0.35)")
        ck('no blade in the pond, the lawn just outside it', all(v == 0 for v in inn) and sum(1 for v in aus if v > 0) >= 0.85 * len(aus), json.dumps([inn, aus]))
        ck('few new programs, a handful of draw calls', c['programs'] - a['programs'] <= 9 and c['calls'] - a['calls'] <= 24, json.dumps([a, c]))  # (its plants near by are plants and no pictures since V64; 16 to 19 on GitHub's machines, depending on what else has just come into the picture)
        bild('teich_fuss', fuss(x - 1.5, y - 5, 14, -14)); bild('teich_nah', fuss(x - 0.4, y - 2.9, 6, -30)); bild('teich_tief', fuss(x - 2.6, y - 3.2, 38, -9, 60, 0.7))
        ansicht('vogel'); bild('teich_vogel', f"GAME.orbit(200, 36, 9, [{x}, {y}, 0])")
        # from above: what one sees inside the outline is water, stones, leaves – not the lawn that would close over it
        bild('teich_oben', f"GAME.orbit(180, 82, 9, [{x}, {y}, 0])")
        Q = J(f"NF.farben({i}, 0.75, 0.7, 0.07)")
        # (seen on 23.12.: water, pale pebbles and lily pads together are 87 of the lawn's 116 – the colour tells them apart, −11 against −61)
        ck('one looks into the pond: darker and much less green than the lawn round it', Q[0][0] > 20 and Q[0][1] < 0.9 * Q[1][1] and Q[0][2] > Q[1][2] + 25, json.dumps(Q))
        ansicht('fuss', x - 1.5, y - 5)
        # in winter: dry reeds, no pads
        t0 = E("CLOCK.t"); E(f"CLOCK.t = Math.floor({t0} / 1440) * 1440 + (20 - 152) * 1440 + 13 * 60; DN.update(true); 0"); steps(12); time.sleep(0.4); steps(12); lib.settle_light(pg); bild('teich_januar', fuss(x - 1.5, y - 5, 14, -14))
        E(f"CLOCK.t = {t0}; DN.update(true); 0"); steps(12); lib.settle_light(pg); leer(); g2 = H()
        ck('taken away: the ground is as it was', all(abs(p - q) < 1e-6 for p, q in zip(g0, g2)) and not J("GBTEICH3D.LAGE.length"), json.dumps([g0, g2]))
        setz('teich-frei', x - 3.4, y, json.dumps({'ufer': 'kies'})); setz('teich-frei', x + 3.4, y + 0.6, json.dumps({'ufer': 'wild'}), 60)
        bild('teich_ufer', fuss(x - 1, y - 7, 6, -13)); ansicht('vogel'); bild('teich_ufer_vogel', f"GAME.orbit(195, 34, 14, [{x}, {y}, 0])"); ansicht('fuss', x - 1.5, y - 7); leer()

    def platz():
        # places to sit and a lawn with outlines of their own, one after the other
        for k, o in enumerate(({'belag': 'platten'}, {'belag': 'kies', 'rand': 'stein'}, {'belag': 'holz'}, {'belag': 'splitt', 'rand': 'stahl'})):
            setz('platz-frei', x + (-3.4 if k % 2 == 0 else 3.4), y - 3.2 + (k // 2) * 5.6, json.dumps(o))
        z = J(f"[KERN.ground({x} - 3.4, {y} + 2.4), KERN.ground({x} - 3.4, {y} + 2.4, 9)]"); print('     ', json.dumps([J("NF.zaehle()"), J("NF.dinge()"), z]), flush=True)
        bild('platz_fuss', fuss(x + 0.4, y - 7, 0, -16)); bild('platz_nah', fuss(x - 2.2, y - 5.6, -24, -32)); bild('platz_deck', fuss(x - 0.4, y - 1.2, -36, -22)); ansicht('vogel'); bild('platz_vogel', f"GAME.orbit(195, 46, 17, [{x}, {y - 0.6}, 0])"); ansicht('fuss', x - 1.5, y - 7); leer()
        # the other plantings
        for k, st in enumerate(('schatten', 'kraeuter', 'steingarten', 'gemuese')):
            setz('beet-frei', x + (-3.4 if k % 2 == 0 else 3.4), y - 3.2 + (k // 2) * 5.6, json.dumps({'pflanzung': st, 'rand': 'stein' if st == 'steingarten' else 'weich'}))
        bild('arten_fuss', fuss(x + 0.4, y - 7, 0, -16)); bild('arten_schatten', fuss(x - 2.4, y - 5.7, -16, -30)); bild('arten_kraeuter', fuss(x + 3.4, y - 5.8, 0, -30)); bild('arten_steingarten', fuss(x - 3.4, y - 0.2, 0, -30)); bild('arten_gemuese', fuss(x + 3.4, y - 0.2, 0, -30))
        ansicht('vogel'); bild('arten_vogel', f"GAME.orbit(195, 46, 17, [{x}, {y - 0.6}, 0])"); ansicht('fuss', x - 1.5, y - 7); leer()
        for k, st in enumerate(('rosen', 'weiss', 'falter', 'bauern')):
            setz('beet-frei', x + (-3.4 if k % 2 == 0 else 3.4), y - 3.2 + (k // 2) * 5.6, json.dumps({'pflanzung': st}))
        t0 = E("CLOCK.t"); E(f"CLOCK.t = Math.floor({t0} / 1440) * 1440 + (208 - 152) * 1440 + 15 * 60; DN.update(true); 0"); steps(12); time.sleep(0.4); steps(12); lib.settle_light(pg)
        bild('neue_fuss', fuss(x + 0.4, y - 7, 0, -16)); bild('neue_rosen', fuss(x - 2.4, y - 5.7, -16, -30)); bild('neue_weiss', fuss(x + 3.4, y - 5.8, 0, -30)); bild('neue_falter', fuss(x - 3.4, y - 0.2, 0, -30)); bild('neue_bauern', fuss(x + 3.4, y - 0.2, 0, -30))
        E(f"CLOCK.t = {t0}; DN.update(true); 0"); steps(12); lib.settle_light(pg); leer()
        setz('rasen-frei', x, y - 2.4); setz('beet-frei', x, y + 3.4, json.dumps({'pflanzung': 'graeser'})); bild('rasen_fuss', fuss(x + 0.2, y - 6, 0, -22)); bild('rasen_nah', fuss(x + 0.4, y - 4, 0, -48, 60, 1.1)); leer()
        # how long large ones take: what a plan is built from, and the sketch under the mouse
        z = J("""[['beet-frei', 5.2, 2.8], ['beet-frei', 12, 8], ['beet-frei', 40, 40], ['wiese-frei', 12, 8], ['wiese-frei', 60, 60], ['teich-frei', 12, 7], ['huegel-frei', 40, 40]].map(([t, w, d]) => {
          const f = { p: GBFORM.rund(w, d, 3, {}), zu: true }, r = [t, w, d]; for (const skizze of [false, true]) { const ms = []; for (let i = 0; i < 3; i++) { const T = performance.now(), B = GBBAU.build(t, { f, skizze: skizze || undefined, hoehe: 0.4 + i * 0.001 }); for (const p of B.parts) if (p.t === 'gruen' || p.t === 'bausatz') GBWIESE3D.geo(p).dispose(); ms.push(Math.round(performance.now() - T)); } r.push(Math.min(...ms)); } return r; })""")
        print('      ms: ', json.dumps(z), flush=True)
        ck('large areas are built in a blink (bed 12 × 8 m, bed 40 × 40 m, meadow 60 × 60 m)', z[1][3] < 300 and z[2][3] < 900 and z[4][3] < 600, json.dumps(z))
        ck('while the mouse draws: a light sketch', all(r[4] < 160 for r in z), json.dumps(z))

    try:
        if NUR == ['jahr']: teil('jahr', jahr)
        if 'huegel' in NUR: teil('huegel', huegel)
        if 'teich' in NUR: teil('teich', teich)
        if 'platz' in NUR: teil('platz', platz)
        teil('beet', beet)
        teil('wiese', wiese)
        teil('maus', maus)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()

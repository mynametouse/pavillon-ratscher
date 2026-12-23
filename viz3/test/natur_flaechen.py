# natur-flaechen (22.12.2026): beds, meadows … with a natural outline, planted in drifts, at the garden's real place (?gg&lage=echt&modus=garten).
# Falko: „Rundungen … auch die sonstigen Teile wie Beete, Blumenwiesen und so weiter“. One add sets a finished thing with an outline of its own; the lawn
# ends at that outline and not at a rectangle; the plants are real small models in one draw call per bed, with one new shader program for all; a
# bed in winter is another picture than in June; one walks on them; moving and removing leaves nothing behind. Pictures: out/natur_flaechen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9202 --serve natur_flaechen          (:beet, :wiese … one section)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_flaechen')
ck = lib.Checks('natur_flaechen')
T0 = time.time()
HELP = r"""window.NF = {
  zaehle() { const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, r = I[scene ? 'M' : 'S'];
      r[0]++; r[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { calls: I.M[0], tris: I.M[1], shCalls: I.S[0], shTris: I.S[1], programs: R.info.programs.length }; },
  // what grows just inside and just outside an outline: the class of the vegetation's map (0: nothing), all round
  rand(id, ein) { const L = GB3D.LIVE.get(id), P = GBFORM.welt(L.it, L.B.foot.form), o = [];
    for (let i = 0; i < P.length; i += 3) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if (!GBFORM.drin(P, a[0] + nx * 0.05, a[1] + ny * 0.05)) { nx = -nx; ny = -ny; } o.push(BWKARTE.codeAt(a[0] + nx * ein, a[1] + ny * ein) & 31); } return o; },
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
        ck('few new programs (the soil of the ways, the plants and their shadow), a handful of draw calls', c['programs'] - a['programs'] <= 5 and c['calls'] - a['calls'] <= 8, json.dumps([a, c]))
        inn, aus = J(f"NF.rand({i}, 0.3)"), J(f"NF.rand({i}, -0.35)")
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

    def jahr():
        # the other plantings and edgings (before the year: an autumn and a winter let the wild boars at the lawn), then the same bed and meadow through the year
        for k, (st, rd) in enumerate((('praerie', 'stein'), ('stauden', 'klinker'), ('stauden', 'holz'), ('leer', 'stahl'))):
            setz('beet-frei', x + (-4 if k % 2 == 0 else 3), y - 4.5 + (k // 2) * 5, json.dumps({'pflanzung': st, 'rand': rd}))
        bild('raender_fuss', fuss(x - 4.5, y - 8, 8, -16)); bild('raender_nah', fuss(x - 3, y - 6.6, -10, -36)); ansicht('vogel'); bild('raender_vogel', f"GAME.orbit(190, 48, 15, [{x}, {y - 2}, 0.3])"); ansicht('fuss', x - 1.5, y - 7); leer()
        i = setz('beet-frei', x - 0.5, y - 3.4); j = setz('wiese-frei', x + 0.5, y + 2.4); t0 = E("CLOCK.t"); zahl = {}
        for name, tag in (('juli', 205), ('september', 262), ('januar', 20), ('april', 112)):
            E(f"CLOCK.t = Math.floor({t0} / 1440) * 1440 + ({tag} - 152) * 1440 + 14 * 60; DN.update(true); 0"); steps(12); time.sleep(0.4); steps(12); lib.settle_light(pg)
            zahl[name] = J("NF.dinge().map(d => d.tris)"); bild('jahr_' + name, fuss(x - 1.8, y - 7.6, 14, -13))
        ck('the bed changes with the year: fullest in summer, bare or dry in January', zahl['juli'][0] > zahl['januar'][0] * 1.3, json.dumps(zahl))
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

    try:
        if NUR == ['jahr']: teil('jahr', jahr)
        if NUR == ['huegel']: teil('huegel', huegel)
        teil('beet', beet)
        teil('wiese', wiese)
        teil('maus', maus)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()

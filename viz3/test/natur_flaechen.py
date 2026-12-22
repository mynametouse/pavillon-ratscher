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
    # an open place on the lawn: free all round, far from trees
    fr = J("""(() => { const S = GPLAN.site(), T = (window.SITE.trees || []).map(GBLAGE.baum).filter(Boolean), out = [], inP = GBREGELN.inP;
      for (let x = -30; x < 34; x += 1) for (let y = -44; y < 34; y += 1) {
        let ok = true; for (let i = -6; ok && i <= 6; i += 2) for (let j = -7; ok && j <= 7; j += 2) { const p = [x + i, y + j]; if (!inP(p, S.boundary) || S.buildings.some(b => b.foot && inP(p, b.foot))) ok = false; }
        if (!ok) continue; let d = 1e9; for (const t of T) d = Math.min(d, Math.hypot(t[0] - x, t[1] - y)); out.push([x, y, +d.toFixed(1)]); } return out.sort((a, b) => b[2] - a[2]).slice(0, 5); })()""")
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

    def wiese():
        i = setz('wiese-frei', x, y)
        inn, aus = J(f"NF.rand({i}, 0.3)"), J(f"NF.rand({i}, -0.35)")
        ck('the meadow grows inside its outline, the lawn outside', all(v == 4 for v in inn) and sum(1 for v in aus if v in (1, 18)) >= 0.85 * len(aus), json.dumps([inn, aus]))
        print('     ', json.dumps([J("NF.zaehle()"), J("NF.dinge()"), J("GBGRUEN3D.S")]), flush=True)
        bild('wiese_fuss', fuss(x - 1.5, y - 5.2, 14, -12)); bild('wiese_nah', fuss(x + 0.5, y - 2.3, 0, -34)); bild('wiese_tief', fuss(x - 0.8, y - 3.2, 12, -4, 60, 0.7))
        ansicht('vogel'); bild('wiese_vogel', f"GAME.orbit(200, 38, 12, [{x}, {y}, 0.3])"); ansicht('fuss', x - 1.5, y - 5.2); leer()

    try:
        teil('beet', beet)
        teil('wiese', wiese)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()

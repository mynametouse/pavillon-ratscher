# natur-flaechen (22.12.2026): beds, meadows … with a natural outline, planted in drifts, at the garden's real place (?gg&lage=echt&modus=garten).
# Falko: „Rundungen … auch die sonstigen Teile wie Beete, Blumenwiesen und so weiter“. One add sets a finished thing with an outline of its own; the lawn
# ends at that outline and not at a rectangle; the plants are real small models in one draw call per bed, with one new shader program for all; a
# bed in winter is another picture than in June; one walks on them; moving and removing leaves nothing behind. Pictures: out/natur_flaechen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9202 --serve natur_flaechen          (:beet, :wiese … one section)
import sys, os, json, time, base64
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
        if (!ok) continue; let d = 1e9; for (const t of T) d = Math.min(d, Math.hypot(t[0] - x, t[1] - y)); for (const h of HEUTE.values()) if (h.r0) d = Math.min(d, Math.hypot(h.r0.c[0] - x, h.r0.c[1] - y)); out.push([x, y, +d.toFixed(1)]); } return out.sort((a, b) => b[2] - a[2]).slice(0, 5); })()""")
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
        E("GGZEICHNEN.starte('wiese-frei', { wiese: 'mohn' }, {}); 0"); steps(2); import math
        W = [(x + 3 + 2.4 * math.cos(a / 16 * 6.283) * (1.15 if a % 5 else 0.85), y + 1 + 3.0 * math.sin(a / 16 * 6.283)) for a in range(17)]
        q = seite(*W[0]); pg.mouse.move(*q); steps(1); pg.mouse.down()
        for w in W[1:]: q = seite(*w); pg.mouse.move(q[0], q[1], steps=3); steps(1)
        pg.mouse.up(); steps(10); time.sleep(0.4); steps(10)
        L = J("GBAU.state.items.map(i => ({ typ: i.typ, n: i.o.f && i.o.f.p.length, w: i.o.w, d: i.o.d, wiese: i.o.wiese }))")
        ck('drawn with the mouse held: a poppy meadow with that outline', len(L) == 2 and L[1]['typ'] == 'wiese-frei' and L[1]['wiese'] == 'mohn' and 3.5 < L[1]['w'] < 7.5 and 4.5 < L[1]['d'] < 7.5, json.dumps(L))
        E("GG.waehle && GG.waehle(null); 0"); steps(20); bild('maus_vogel', f"GAME.orbit(195, 40, 13, [{x}, {y}, 0.2])"); ansicht('fuss', x - 1.5, y - 7); leer()

    def wiese():
        i = setz('wiese-frei', x, y)
        inn, aus = J(f"NF.rand({i}, 0.3)"), J(f"NF.rand({i}, -0.35)")
        ck('the meadow grows inside its outline, the lawn outside', all(v == 4 for v in inn) and sum(1 for v in aus if v in (1, 18)) >= 0.85 * len(aus), json.dumps([inn, aus]))
        print('     ', json.dumps([J("NF.zaehle()"), J("NF.dinge()"), J("GBGRUEN3D.S")]), flush=True)
        bild('wiese_fuss', fuss(x - 1.5, y - 5.2, 14, -12)); bild('wiese_nah', fuss(x + 0.5, y - 2.3, 0, -34)); bild('wiese_tief', fuss(x - 0.8, y - 3.2, 12, -4, 60, 0.7))
        ansicht('vogel'); bild('wiese_vogel', f"GAME.orbit(200, 38, 12, [{x}, {y}, 0.3])"); ansicht('fuss', x - 1.5, y - 5.2); leer()

    def jahr():
        # the same bed and the same meadow through the year, and the other plantings and edgings
        i = setz('beet-frei', x - 0.5, y - 3.4); j = setz('wiese-frei', x + 0.5, y + 2.4); t0 = E("CLOCK.t"); zahl = {}
        for name, tag in (('juli', 205), ('september', 262), ('januar', 20), ('april', 112)):
            E(f"CLOCK.t = Math.floor({t0} / 1440) * 1440 + ({tag} - 152) * 1440 + 14 * 60; DN.update(true); 0"); steps(12); time.sleep(0.4); steps(12); lib.settle_light(pg)
            zahl[name] = J("NF.dinge().map(d => d.tris)"); bild('jahr_' + name, fuss(x - 1.8, y - 7.6, 14, -13))
        ck('the bed changes with the year: fullest in summer, bare or dry in January', zahl['juli'][0] > zahl['januar'][0] * 1.3, json.dumps(zahl))
        E(f"CLOCK.t = {t0}; DN.update(true); 0"); steps(12); lib.settle_light(pg); leer()
        for k, (st, rd) in enumerate((('praerie', 'stein'), ('stauden', 'klinker'), ('stauden', 'holz'), ('leer', 'stahl'))):
            setz('beet-frei', x + (-4 if k % 2 == 0 else 3), y - 4.5 + (k // 2) * 5, json.dumps({'pflanzung': st, 'rand': rd}))
        bild('raender_fuss', fuss(x - 4.5, y - 8, 8, -16)); bild('raender_nah', fuss(x - 3, y - 6.6, -10, -36)); ansicht('vogel'); bild('raender_vogel', f"GAME.orbit(190, 48, 15, [{x}, {y - 2}, 0.3])"); ansicht('fuss', x - 1.5, y - 7); leer()

    def karten():
        # the pictures of the library: every card of my types, 400 × 300, at most 30 kB, seen from the front left a little above (for viz3/extra/garten-bilder)
        ziel = os.path.join(OUT, 'karten'); os.makedirs(ziel, exist_ok=True)
        E("CLOCK.t += 9 * 1440; CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60 + 20; DN.update(true); 0"); steps(4); lib.settle_light(pg); klein = []
        L = J("GBKAT.TYPEN.filter(T => /^(beet|wiese|rasen|platz|teich|huegel)-frei$/.test(T.id)).flatMap(T => [{ key: 'bau-' + T.id, typ: T.id, o: {} }, ...(T.karten || []).map(c => ({ key: 'bau-' + T.id + '-' + c.id, typ: T.id, o: c.o }))])")
        for c in L:
            i = setz(c['typ'], x, y, json.dumps(c['o'])); m = J(f"(() => {{ const B = GB3D.LIVE.get({i}).B; return [B.o.w, B.o.d, B.top || 0.5]; }})()")
            R, el, bl = 1.02 * max(m[0], m[1] * 1.25) + 1.6, 27, 24; import math
            cx, cy = x - math.sin(math.radians(bl)) * R * math.cos(math.radians(el)) * 1.32, y - math.cos(math.radians(bl)) * R * math.cos(math.radians(el)) * 1.32; h = R * math.sin(math.radians(el)) * 1.32 + 0.2
            v = f"GAME.view({cx}, {cy}, KERN.ground({x}, {y}) + {h}, {bl}, {-el}, 32)"; E(v + '; 0'); steps(3); E(v + '; 0'); E('GAME.shot()')
            u = E("(() => { const c = document.querySelector('#stage canvas'), k = document.createElement('canvas'), H = c.height, W = Math.round(H * 4 / 3); k.width = 400; k.height = 300; const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, (c.width - W) / 2, 0, W, H, 0, 0, 400, 300); let q = 0.88, u; do { u = k.toDataURL('image/jpeg', q); q -= 0.03; } while ((u.length - 23) * 0.75 > 29500 && q > 0.4); return u; })()")
            d = base64.b64decode(u.split(',')[1]); open(os.path.join(ziel, c['key'] + '.jpg'), 'wb').write(d); klein.append(len(d)); print('card', c['key'], len(d), flush=True); leer()
        ck('a picture for every card, at most 30 kB', len(klein) == len(L) and max(klein) <= 30000, json.dumps(klein))

    try:
        if NUR == ['karten']: karten()
        if NUR == ['jahr']: teil('jahr', jahr)
        teil('beet', beet)
        teil('wiese', wiese)
        teil('maus', maus)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()

# natur-stauden (23.12.2026): the plants of the beds near and far. Falko: „absolutes Top-Niveau …, was Detailliertheit und wirklich auch Details der Objekte angeht“.
# Near (up to about 8 m) every plant is a small model out of its own leaves and petals, all of them in one draw call; farther the same plant is three
# cards with its own picture; both sides of the change ask the same noise. Pictures: out/natur_stauden/ (40 cm, 1.5 m, 5 m, 15 m, against the sun, the kinds
# one by one, through the year). Measured: draw calls, triangles, milliseconds with and without the near models.
#   python3 viz3/test/run.py --serve natur_stauden          (:beet, :arten, :alt, :jahr … one section)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_stauden')
ck = lib.Checks('natur_stauden')
T0 = time.time()
HELP = r"""window.NS = {
  zaehle() { const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      let n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0; if (geometry.drawRange.count !== Infinity) n = Math.min(n, geometry.drawRange.count);
      const r = I[scene ? 'M' : 'S']; r[0]++; r[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { calls: I.M[0], tris: I.M[1], shCalls: I.S[0], shTris: I.S[1], programs: R.info.programs.filter(p => !p.pavAnkunft).length }; },
  // a frame, drawn to its end (a pixel read back), the middle of n
  ms(n = 7) { const gl = GAME.R.getContext(), px = new Uint8Array(4), L = []; for (let i = 0; i < n; i++) { const a = performance.now(); GAME.shot(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); L.push(performance.now() - a); } return +L.sort((a, b) => a - b)[n >> 1].toFixed(1); },
  // plants of our own in a row on the lawn round (x, y), every kind on its best day (in bloom, else in fruit, else in full leaf)
  tag(a) { let b = 160, w = -1; for (let t = 60; t < 330; t += 5) { const z = GBSTAUDEBAU.zustand(a, 1, t); if (!z) continue; const v = 2 * z.bl + 1.6 * z.sa * (z.tr < 0.3) + z.g - z.tr; if (v > w + 0.02) { w = v; b = t; } } return b; },
  schau(x, y, arten, ab) { NS.weg(); const G = arten.map((a, i) => GBSTAUDE.geo([{ art: a, c: [x + (i - (arten.length - 1) / 2) * ab, y, 0], s: 1, k: 11 + i * 7 }], NS.tag(a), true)), g = GBSTAUDE.fuege(G);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + KERN.ground(p.getX(i), -p.getZ(i)));
    const m = GBSTAUDE.netz(new THREE.Mesh(g, GBSTAUDE.material())); m.frustumCulled = false; GAME.scene.add(m); m.updateMatrixWorld(true); GBSTAUDE.dazu(m); NS.m = m; return arten.map(a => a + ' ' + NS.tag(a)); },
  weg() { if (NS.m) { GBSTAUDE.weg(NS.m); NS.m.parent.remove(NS.m); NS.m.geometry.dispose(); NS.m = null; } },
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    def warte():
        # everything the garden asked the worker for has come
        steps(4)
        ok = E("Promise.race([GBSTAUDE.fertig(), new Promise(f => setTimeout(() => f(false), 90000))])"); steps(4); return ok
    def bild(name, v):
        # (nine steps at rest: only then the band of noise between model and picture is closed, as for someone who stands and looks)
        E(v + '; 0'); steps(3); E(v + '; 0'); E("GBSTAUDE.waehle(true); GAME.R.shadowMap.needsUpdate = true; 0"); steps(9); E(v + '; 0'); lib.shot(pg, OUT, name); print('shot', name, round(time.time() - T0), 's', json.dumps(J("({ nah: GBSTAUDE.S.nah, tris: GBSTAUDE.S.tris, ms: GBSTAUDE.S.ms })")), flush=True)
    def fuss(x, y, yaw, pitch, fov=60, h=1.6): return f"GAME.view({x}, {y}, KERN.ground({x}, {y}) + {h}, {yaw}, {pitch}, {fov})"
    def ansicht(v, x=None, y=None):
        E(f"GGANSICHT.geh('{v}', {{ sofort: true{'' if x is None else f', x: {x}, y: {y}'}, ganz: true }}); GAME.setView3 && GAME.setView3(false); 0"); steps(6)
    E(HELP)
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
    E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60; DN.update(true); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
    steps(6); lib.settle_light(pg)
    print(J("({ tier: GAME.RENDER.tier, on: GG.on, doy: GBKARTEN.doy(), S: GBSTAUDE.S })"), round(time.time() - T0), 's', flush=True)
    fr = J("""(() => { const S = GPLAN.site(), T = (window.SITE.trees || []).map(GBLAGE.baum).filter(Boolean), out = [], inP = GBREGELN.inP;
      for (let x = -30; x < 34; x += 1) for (let y = -44; y < 34; y += 1) {
        let ok = true; for (let i = -6; ok && i <= 6; i += 2) for (let j = -7; ok && j <= 7; j += 2) { const p = [x + i, y + j]; if (!inP(p, S.boundary) || S.buildings.some(b => b.foot && inP(p, b.foot))) ok = false; }
        if (!ok) continue; let d = 1e9; for (const t of T) d = Math.min(d, Math.hypot(t[0] - x, t[1] - y)); for (const h of HEUTE.values()) if (h.r0) d = Math.min(d, Math.hypot(h.r0.c[0] - x, h.r0.c[1] - y)); out.push([x, y, +d.toFixed(1)]); } return out.sort((a, b) => b[2] - a[2]).slice(0, 5); })()""")
    x, y = (fr[0][0], fr[0][1]) if fr else (-5, -20); print('place', fr, flush=True)
    ansicht('fuss', x - 1.5, y - 7); E("NS.zaehle()")
    def teil(name, f):
        if NUR and name not in NUR: return
        n0 = len(errs); print('---', name, flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:600] for e in neu[:4]]))
    def leer():
        E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); 0"); steps(6)
    def setz(typ, X, Y, o='{}', az=90):
        i = E(f"GBAU.add('{typ}', {X}, {Y}, {{ az: {az}, o: {o} }})"); E("GG.waehle && GG.waehle(null); GG.arm && GG.arm(null); 0"); steps(6); warte(); return i

    def beet():
        # a bed in a free form, kneeling, standing, walking past, from the house
        a = J("NS.zaehle()"); setz('beet-frei', x, y); S = J("GBSTAUDE.S"); print('     ', json.dumps(S), flush=True)
        ck('the kinds of the bed have come from the worker, no fallback', S['bereit'] >= 8 and S['offen'] == 0 and not S['fehler'], json.dumps(S))
        for name, v in (('beet_40cm', fuss(x - 0.9, y - 1.62, 20, -24, 55, 0.72)), ('beet_1m5', fuss(x - 0.6, y - 2.9, 12, -26, 55, 1.55)), ('beet_5m', fuss(x - 1.5, y - 6.2, 14, -12)), ('beet_15m', fuss(x - 3, y - 15.5, 11, -4)), ('beet_uebergang', fuss(x - 1.2, y - 8.8, 8, -7, 40))): bild(name, v)
        E(fuss(x - 0.6, y - 2.9, 12, -26, 55, 1.55) + '; 0'); steps(3); E("GBSTAUDE.waehle(true); 0"); c = J("NS.zaehle()"); t1 = E("NS.ms()"); tr = J("GBSTAUDE.S")
        E("GBSTAUDE.schalte(false); GBSTAUDE.waehle(true); 0"); steps(2); bild('beet_1m5_nur_karten', fuss(x - 0.6, y - 2.9, 12, -26, 55, 1.55)); d = J("NS.zaehle()"); t0 = E("NS.ms()"); E("GBSTAUDE.schalte(true); GBSTAUDE.waehle(true); 0"); steps(2)
        print('      cost', json.dumps({'ohne Beet': a, 'nah': c, 'nur Karten': d, 'ms nah': t1, 'ms Karten': t0, 'S': tr}), flush=True)
        ck('one draw call for all near plants, at most 60,000 triangles', c['calls'] - d['calls'] <= 1 and 5000 < tr['tris'] <= 60000, json.dumps([c, d, tr]))
        bl = J("[...GB3D.LIVE.values()].flatMap(L => L.group.children).filter(c => c.geometry && c.geometry.userData.blueten).map(c => [c.geometry.userData.blueten.length, c.geometry.userData.blueten[0]])")
        ck('open flowers handed to the insects', bl and max(e[0] for e in bl) > 10, json.dumps(bl)[:400])
        ansicht('vogel'); bild('beet_vogel', f"GAME.orbit(200, 38, 9, [{x}, {y}, 0.3])"); bild('beet_oben', f"GAME.orbit(180, 80, 9, [{x}, {y}, 0.3])"); ansicht('fuss', x - 1.5, y - 4.2)
        # against the light: the leaves glow
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 18.6 * 60; DN.update(true); 0"); steps(6); lib.settle_light(pg); sd = J("(() => { const l = window.SUNDIR || (GAME.sunDir && GAME.sunDir()) || null; return l; })()"); print('      sun', sd, flush=True)
        bild('beet_gegenlicht', fuss(x + 2.6, y - 0.4, -88, -12, 50, 0.85)); E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60; DN.update(true); 0"); steps(6); lib.settle_light(pg); leer()

    def arten():
        # every kind with a kit of its own beside others of its height, on its best day, from as near as one stands before it
        L = J("Object.entries(GBSTAUDEBAU.ARTEN).filter(([a, A]) => !A.gruen).sort((a, b) => a[1].hoch - b[1].hoch).map(([a, A]) => [a, A.hoch, A.breit])"); print('     ', len(L), 'kinds with a kit of their own', flush=True)
        ck('at least sixty kinds with a kit of their own', len(L) >= 60, str(len(L)))
        voll = J("GBSTAUDE.S.voll")
        for i in range(0, len(L), 5):
            q = L[i:i + 5]; ab = max(0.24, max(e[2] for e in q) * 0.78); h = max(e[1] for e in q); d = max(0.62, h * 0.95 + 0.3, ab * len(q) * 0.62); hc = h * 0.72 + 0.3
            print('     ', J(f"NS.schau({x}, {y}, {json.dumps([e[0] for e in q])}, {ab})"), flush=True); ok = warte(); E("GBSTAUDE.waehle(true); 0")
            import math
            bild('arten_%02d_' % (i // 5) + '_'.join(e[0] for e in q)[:70], fuss(x, y - d, 0, -math.degrees(math.atan2(hc - h * 0.42, d)), 62, hc))
            if not ok: ck('the worker keeps up', False, str(q))
        S = J("GBSTAUDE.S"); print('     ', json.dumps(S), flush=True)
        ck('a place on the sheet for every kind, no fault in the worker', S['voll'] == voll and not S['fehler'], json.dumps(S))
        E("NS.weg(); 0"); steps(2)

    def alt():
        # the older kinds of beds, the raised bed, the rose arch: the same plants
        for i, (t, o) in enumerate((('stauden', '{}'), ('gemuese', '{}'), ('hochbeet', '{}'), ('rosenbogen', '{}'))):
            setz(t, x + (i % 2) * 4 - 2, y + (i // 2) * 4 - 1, o)
        bild('alt_stauden', fuss(x - 2.4, y - 3.6, 8, -24)); bild('alt_gemuese', fuss(x + 1.6, y - 3.6, 8, -24)); bild('alt_hinten', fuss(x - 0.5, y - 5.6, 6, -10)); leer()

    def jahr():
        i = setz('beet-frei', x, y); t0 = E("CLOCK.t")
        for name, tag in (('april', 112), ('august', 225), ('oktober', 288), ('januar', 20)):
            E(f"CLOCK.t = Math.floor({t0} / 1440) * 1440 + ({tag} - 152) * 1440 + 14 * 60; DN.update(true); 0"); steps(8); warte(); lib.settle_light(pg); bild('jahr_' + name, fuss(x - 0.8, y - 3.6, 12, -20))
        E(f"CLOCK.t = {t0}; DN.update(true); 0"); steps(8); warte(); leer()

    try:
        teil('beet', beet)
        teil('arten', arten)
        teil('alt', alt)
        teil('jahr', jahr)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()

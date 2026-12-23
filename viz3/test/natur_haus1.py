# natur-haus1 (Falko, 22.12.2026): the bungalow, the greenhouse and the washhouse of today – nothing runs across under the front gable, what carries the
# porch is there, doors swing free, today and in later phases; pictures from eye height by day and in the evening; what the three cost.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9205 --serve natur_haus1[:nogeo,tier=mittel,only=bilder+maengel]
# Pictures in out/natur_haus1/
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
arg = sys.argv[2] if len(sys.argv) > 2 else ''
opts = dict(a.split('=', 1) if '=' in a else (a, '1') for a in arg.split(',') if a)
ONLY = set(opts.get('only', '').split('+')) - {''}
OUT = lib.out('natur_haus1')
ck = lib.Checks('natur_haus1')
errs = []
want = lambda k: not ONLY or k in ONLY
# a building's own frame (x along its heading, y to its left) → the garden; the camera from a point to a point in it
HELP = """window.H1 = (() => {
  const T = GAME.THREE || window.THREE, V = (x, y, z) => new T.Vector3(x, z, -y), RC = new T.Raycaster();
  const desc = k => BUILD[k].descs[0].b;
  const W = (k, lx, ly) => { const b = desc(k), a = b.az * Math.PI / 180; return [b.c[0] + lx * Math.sin(a) - ly * Math.cos(a), b.c[1] + lx * Math.cos(a) + ly * Math.sin(a)]; };
  const da = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const netze = (k, tuer) => { const L = []; BUILD[k].root.traverse(o => { if (o.isMesh && da(o) && (tuer || !o.userData.door)) L.push(o); }); return L; };
  return { W,
    blick(k, e, t, fov) { const p = W(k, e[0], e[1]), q = W(k, t[0], t[1]), dx = q[0] - p[0], dy = q[1] - p[1]; GAME.view(p[0], p[1], e[2], Math.atan2(dx, dy) * 180 / Math.PI, Math.atan2(t[2] - e[2], Math.hypot(dx, dy)) * 180 / Math.PI, fov || 60); GAME.step(0.05); return p; },
    // what a ray from a to b (building frame) meets first: metres from a, or null
    strahl(k, a, b) { const p = W(k, a[0], a[1]), q = W(k, b[0], b[1]), A = V(p[0], p[1], a[2]), B = V(q[0], q[1], b[2]), d = B.clone().sub(A), l = d.length(); RC.set(A, d.normalize()); RC.far = l; RC.layers.enableAll(); const h = RC.intersectObjects(netze(k), false)[0]; return h ? h.distance : null; },
    kosten() { const I = GAME.R.info, eins = () => { I.autoReset = false; I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles }; I.autoReset = true; const T = [0, 0, 0].map(() => { const t = performance.now(); GAME.shot(); return performance.now() - t; }); o.ms = Math.round(T.sort((p, q) => p - q)[1]); return o; };
      const a = eins(), R = ['bungalow', 'greenhouse', 'washhouse'].map(k => BUILD[k].root); R.forEach(r => (r.visible = false)); const b = eins(); R.forEach(r => (r.visible = true));
      return { all: a, ohne: b, haus1: { calls: a.calls - b.calls, tris: a.tris - b.tris, ms: a.ms - b.ms }, programme: I.programs.length, texturen: I.memory.textures }; } }; })()"""

with lib.browser() as b:
    pg = lib.page(b, int(opts.get('w', 1100)), int(opts.get('h', 700)), errs, tier=opts.get('tier', 'mittel'))
    lib.boot(pg, port, '?lage=echt&bauphase=0' + ('&nogeo=1' if 'nogeo' in opts else ''))
    E = pg.evaluate
    J = lambda js: json.loads(E(f'JSON.stringify({js})'))
    E("document.querySelectorAll('.ov,#doorbtn,#act2,#joy,header,#ppanel,#talkbtn,#npcsub,#toast').forEach(e => e.style.visibility = 'hidden'); window.CAM3 && (CAM3.want = false)")
    E(HELP)

    def uhr(h):
        E(f"if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h} * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)

    def bild(name, k, e, t, fov=60, n=3):
        E(f"H1.blick('{k}', {json.dumps(e)}, {json.dumps(t)}, {fov})")
        for _ in range(n): E('GAME.step(0.05)')
        lib.shot(pg, OUT, name)

    # ---- the front gable: nothing across, today and later; what carries the porch is there ----
    if want('maengel'):
        for ph in (0, 1, 12, 30):
            E(f'GAME.setPhase({ph})'); E('GAME.step(0.05)')
            # rays up from 1.4 m under the porch: free up to the timber under the boards (the roof's plane 2.15 + (2.5 − |y|) · 0.42, 32 cm for rafters and
            # purlin); the lamp by the door hangs at the wall. And across from side to side below it
            r = J("""(() => { const D = (y) => 2.15 + (2.5 - Math.abs(y)) * 0.42, aus = []; let n = 0;
              for (const x of [2.9, 3.2, 3.45, 3.6, 3.66, 3.72]) for (let y = -2.3; y <= 2.31; y += 0.23) { const d = H1.strahl('bungalow', [x, y, 1.4], [x, y, 3.4]); n++; if (d === null || 1.4 + d < D(y) - 0.32) aus.push([x, +y.toFixed(2), d && +(1.4 + d).toFixed(2)]); }
              const quer = [1.75, 1.8, 1.86, 1.9].map(z => [3.2, 3.5, 3.66].map(x => H1.strahl('bungalow', [x, -2.3, z], [x, 2.3, z]))).flat().filter(d => d !== null).length;
              return { n, aus, quer }; })()""")
            ck(f'phase {ph}: nothing hangs across under the front gable – free up to rafters and purlins, free from side to side', not r['aus'] and r['quer'] == 0, json.dumps(r))
        E('GAME.setPhase(0)')
        r = J("""({ first: H1.strahl('bungalow', [3.0, 0, 2.5], [3.0, 0, 3.2]), pfetteW: H1.strahl('bungalow', [3.4, 2.45, 1.6], [3.4, 2.45, 2.3]), pfetteO: H1.strahl('bungalow', [3.4, -2.45, 1.6], [3.4, -2.45, 2.3]), sparren: H1.strahl('bungalow', [3.1, 1.2, 2.2], [3.1, 1.2, 3.0]), feld: H1.strahl('bungalow', [3.4, 1.2, 2.2], [3.4, 1.2, 3.0]) })""")
        ck('the porch is carried: the ridge purlin and the two plates run out of the house, rafters on them, boards between the rafters', all(v is not None for v in r.values()) and abs(2.5 + r['first'] - 2.91) < 0.03 and abs(1.6 + r['pfetteW'] - 1.93) < 0.03 and abs(1.6 + r['pfetteO'] - 1.93) < 0.03 and r['feld'] - r['sparren'] > 0.08, json.dumps(r))
        # the leaves of the house doors swing without touching anything of their building (points of the leaf from step to step)
        t = J("""(() => { const T = window.THREE, out = {}; for (const [k, key] of [['bungalow', 'bungalowN'], ['bungalow', 'bungalowS'], ['greenhouse', 'greenhouse'], ['washhouse', 'washhouse']]) { const D = DOORS[key], R = new T.Raycaster(), L = []; BUILD[k].root.traverse(o => { if (o.isMesh && !o.userData.door && o.visible) L.push(o); }); R.layers.enableAll(); let n = 0; const wo = [];
            const at = (u, z, t) => { const a = D.theta + D.sign * t * Math.PI / 2 * 0.97, s = D.sign * 0.035; return new T.Vector3(D.hx + Math.cos(a) * u - Math.sin(a) * s, z, -(D.hy + Math.sin(a) * u + Math.cos(a) * s)); };
            for (const u of [0.35, 0.6, 0.9]) for (const f of [0.08, 0.5, 0.75, 0.95]) { let p = at(u * D.w, D.z + f * (D.z1 - D.z), 0.12); for (let t = 0.2; t <= 1.001; t += 0.08) { const q = at(u * D.w, D.z + f * (D.z1 - D.z), t), d = q.clone().sub(p); R.set(p, d.clone().normalize()); R.far = d.length(); const h = R.intersectObjects(L, false)[0]; if (h) { n++; wo.push([u, f, +t.toFixed(2)]); } p = q; } } out[key] = [n, wo.slice(0, 4)]; } return out; })()""")
        ck('the leaves of the four doors swing free of shutters, posts and things', all(v[0] == 0 for v in t.values()), json.dumps(t))
    # ---- pictures ----
    if want('bilder'):
        E('GAME.setPhase(0)')
        uhr(14.5)
        for v in [
            ('vorn', 'bungalow', [6.9, 1.5, 1.65], [2.5, -0.1, 1.55], 60),
            ('vorn_ost', 'bungalow', [7.0, -4.6, 1.65], [2.0, -0.6, 1.6], 60),
            ('vorn_west', 'bungalow', [6.4, 4.4, 1.65], [2.2, 0.4, 1.6], 60),
            ('vorn_unten', 'bungalow', [4.6, -1.4, 1.2], [2.9, 0.6, 2.5], 75),
            ('west', 'bungalow', [2.4, 6.4, 1.65], [-0.2, 2.5, 1.4], 60),
            ('hinten', 'bungalow', [-6.4, 1.8, 1.65], [-2.5, -0.6, 1.4], 62),
            ('ost_schleppdach', 'bungalow', [2.9, -7.0, 1.6], [-0.4, -4.4, 1.0], 62),
            ('gewaechshaus', 'greenhouse', [3.4, 2.2, 1.65], [0, 0, 1.0], 55),
            ('gewaechshaus_innen', 'greenhouse', [0.85, 0.0, 1.62], [-0.9, 0.0, 0.8], 80),
            ('waschhaus', 'washhouse', [-4.6, 1.6, 1.65], [-1.0, 0, 1.1], 52),
            ('waschhaus_hinten', 'washhouse', [3.4, 3.4, 1.65], [0, 0, 1.2], 55),
        ]: bild(*v)
        k = J('H1.kosten()')
        print('KOSTEN', json.dumps(k), flush=True)
        for v in [
            ('nah_tuer', 'bungalow', [5.0, 0.95, 1.5], [2.7, 0.35, 0.95], 60),
            ('nah_wanne', 'bungalow', [4.5, -1.0, 1.35], [2.8, -1.75, 0.35], 56),
            ('nah_klotz', 'bungalow', [-5.3, -0.5, 1.45], [-3.2, -1.75, 0.5], 58),
            ('innen_tuer', 'bungalow', [2.15, 0.0, 1.62], [-1.6, 0.1, 1.15], 76),
            ('innen_kueche', 'bungalow', [0.3, 0.1, 1.6], [1.95, 1.95, 1.05], 64),
            ('innen_kueche_nah', 'bungalow', [1.2, 1.15, 1.5], [2.05, 2.2, 1.12], 60),
            ('innen_sofa', 'bungalow', [0.15, -0.2, 1.5], [-1.4, 1.9, 0.72], 60),
            ('innen_couchtisch', 'bungalow', [-0.6, 0.35, 1.2], [-1.32, 1.15, 0.52], 56),
            ('innen_tisch', 'bungalow', [-0.05, -0.55, 1.5], [0.78, -1.5, 0.85], 58),
            ('innen_garderobe', 'bungalow', [0.9, -0.35, 1.5], [2.0, -2.3, 1.1], 64),
            ('innen_regal', 'bungalow', [0.1, -2.0, 1.45], [1.35, -2.95, 0.72], 62),
            ('innen_bett', 'bungalow', [0.25, -1.3, 1.55], [-1.7, -3.0, 0.72], 66),
            ('innen_katze', 'bungalow', [-0.1, -2.0, 1.4], [-0.78, -2.95, 0.72], 34),
            ('innen_nordwand', 'bungalow', [0.4, -0.9, 1.55], [2.4, -0.75, 1.35], 62),
            ('innen_radio', 'bungalow', [-0.95, 0.35, 1.45], [-2.35, 1.0, 1.0], 58),
            ('innen_ofen', 'bungalow', [-0.4, 0.5, 1.4], [0.15, 2.2, 0.75], 60),
            ('gewaechshaus_nah', 'greenhouse', [0.62, 0.05, 1.5], [-0.85, -0.05, 0.72], 62),
            ('waschhaus_innen', 'washhouse', [-0.86, 0.35, 1.62], [0.4, -0.8, 0.85], 74),
        ]: bild(*v)
        print('KOSTEN innen', json.dumps(J('H1.kosten()')), flush=True)
        # the eye in the room: by day it opens (render/modes.js), outside before the door it is as ever
        E("H1.blick('bungalow', [6.9, 1.5, 1.65], [2.5, -0.1, 1.55], 60)"); E('GAME.shot()')
        e0 = J('GAME.R.toneMappingExposure')
        E("H1.blick('bungalow', [0.3, 0.1, 1.6], [1.95, 1.95, 1.05], 64)"); E('GAME.shot()')
        e1 = J('GAME.R.toneMappingExposure')
        ck('by day the eye opens in the room and not before the door', 1.3 * e0 < e1 < 1.9 * e0, json.dumps([e0, e1]))
        uhr(20.4)
        bild('abend_vorn', 'bungalow', [7.4, 3.0, 1.65], [2.4, 0.2, 1.5], 60)
        # late in the evening with the lamps on: the light in the windows, the room by lamplight, by the fire
        uhr(22.2)
        an = lambda: J("FENSTERLICHT.L.filter(e => e.me.visible).length")
        boden = lambda: J("[...FENSTERLICHT.GRUND.values()].filter(e => e.me.visible).length")
        E('GAME.step(0.4); GAME.step(0.4)')
        aus0 = an() + boden()
        E("GARTEN.set('bungalow', true, true); GAME.step(0.4); GAME.step(0.4)")
        an1 = an()
        gr1 = boden()
        E("PLAY.acts().find(a => a.id === 'garten:vorhang:sofa').run()")
        for _ in range(6): E('GAME.step(0.4)')
        zu = J("(() => { const h = e => e.me.visible ? e.me.material.color.r : 0, L = FENSTERLICHT.L; return { sofa: h(L.find(e => e.vorhang === 'sofa')), hinten: h(L.find(e => e.vorhang === 'hinten')) }; })()")
        E("PLAY.acts().find(a => a.id === 'garten:vorhang:sofa').run()")
        for _ in range(6): E('GAME.step(0.4)')
        ck('at night the lamp’s light falls out of the windows, by day and without a lamp none does; drawn curtains keep it in', aus0 == 0 and an1 >= 7 and gr1 == 1 and 0 < zu['hinten'] and zu['sofa'] < zu['hinten'] * 0.25, json.dumps([aus0, an1, gr1, zu]))
        for v in [
            ('nacht_vorn', 'bungalow', [7.0, 4.6, 1.65], [2.2, 0.6, 1.3], 60),
            ('nacht_west', 'bungalow', [1.4, 7.0, 1.65], [0.2, 2.5, 1.0], 62),
            ('nacht_innen', 'bungalow', [2.15, 0.0, 1.62], [-1.6, 0.1, 1.15], 76),
            ('nacht_sofa', 'bungalow', [0.15, -0.2, 1.5], [-1.4, 1.9, 0.72], 60),
            ('nacht_kueche', 'bungalow', [0.3, 0.1, 1.6], [1.95, 1.95, 1.05], 64),
        ]: bild(*v)
        # candles only: the table, the sills
        E("GARTEN.set('bungalow', false, true); PLAY.acts().find(a => a.id === 'garten:kerzen').run(); GAME.step(0.4); GAME.step(0.4)")
        for v in [
            ('nacht_kerzen', 'bungalow', [-0.1, -0.5, 1.45], [0.78, -1.55, 0.98], 60),
            ('nacht_vorn_kerzen', 'bungalow', [6.2, -2.6, 1.6], [2.4, -0.6, 1.2], 58),
        ]: bild(*v)
        E("PLAY.acts().find(a => a.id === 'garten:kerzen').run()")
        # the lanterns before the door
        E("GARTEN.set('sturmlaterne', true, true); GARTEN.set('lichterkette', true, true); GAME.step(0.4); GAME.step(0.4)")
        bild('nacht_terrasse', 'bungalow', [6.0, 2.2, 1.6], [2.8, 0.5, 1.0], 62)
        E("GARTEN.set('sturmlaterne', false, true); GARTEN.set('lichterkette', false, true); GAME.step(0.1)")
        # the string of bulbs in the greenhouse: the whole house glows; the lantern in the washhouse
        n0 = an()
        E("GARTEN.set('gewaechshaus', true, true); GAME.step(0.4); GAME.step(0.4)")
        n1 = an()
        ck('the string of bulbs makes the greenhouse glow, with a pool of light around it', n1 == n0 + 2, json.dumps([n0, n1]))
        bild('nacht_gewaechshaus', 'greenhouse', [4.6, 2.9, 1.65], [0, 0, 1.0], 52)
        bild('nacht_gewaechshaus_innen', 'greenhouse', [0.85, 0.0, 1.62], [-0.9, 0.0, 0.8], 80)
        E("GARTEN.set('gewaechshaus', false, true); GARTEN.set('waschlaterne', true, true); GAME.step(0.4); GAME.step(0.4)")
        bild('nacht_waschhaus', 'washhouse', [-4.6, 1.6, 1.65], [-1.0, 0, 1.1], 52)
        E("GARTEN.set('waschlaterne', false, true); GAME.step(0.1)")
        E('GAME.setPhase(30)')
        uhr(14.5)
        bild('spaeter_vorn', 'bungalow', [8.2, 2.4, 1.65], [2.4, 0.0, 1.6], 58)
    ck.errors(errs)
ck.done()

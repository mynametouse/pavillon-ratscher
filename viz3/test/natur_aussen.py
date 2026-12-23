# natur-aussen (Falko, 22.12.2026: „mehr Interieur, Exterieur, Gartengestaltungsmöglichkeiten aller Couleur … möglichst sehr realistisch“; 23.12.2026:
# „schöne Dekorationen in der Nacht, also auch Beleuchtung … das flackernde Lagerfeuer … stimmungsvolle Kerzen, stimmungsvolle Lichter“): the things for
# outside of gg/gg_dinge_*.js in the garden of today (?modus=garten, no pavilion), set as a visitor sets them. Sections (each a job of its own on Actions):
#   stehen   (default) every thing alone on the lawn: it loads, throws a shadow, has its soft shade, keeps its triangles; a picture from near (t_…)
#   abend    a corner of the garden round a fire: by day, at dusk, at night; the lights come on by themselves, the switch turns all of them off and on,
#            what stands near a lamp is lit and what stands far is not (measured in the picture), a fire is laid and lit with E, one sits down (e_…)
#   haus     lamps and garlands at the bungalow and the wooden house in the evening (h_…)
#   kette    strings of lights from point to point: from the shelf's card, at a house, a tree, posts of their own; a table under them (k_…)
#   nah      every thing that burns or shines, lit, from near (l_…)
#   nur=a+b  only these things: by day and lit (t_…, l_…);   neu=licht+feuer   only the things of these kinds
# Pictures in out/natur_aussen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9212 --serve natur_aussen[:abend]
import sys, os, time, json, math, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = sys.argv[2] if len(sys.argv) > 2 else ''
OUT = lib.out('natur_aussen')
ck = lib.Checks('natur_aussen')
W, H = 960, 640

HELF = """window.NA = {
  dinge: () => GGDINGE.liste.filter(d => d.neu),
  // a thing alone in the garden, as gg/gg_einrichten.js sets it; its front looks to the compass direction `front`
  setz(d, x, y, front) { const m = GBINNEN.ding(d).mass, r1 = v => Math.round(v * 10) / 10;
    return GBAU.add('ding', r1(x), r1(y), { az: (((Math.round(front) + 90) % 360) + 360) % 360, o: { w: r1(Math.max(0.3, m[0] + 0.2)), d: r1(Math.max(0.3, m[2] + 0.2)), h: r1(Math.max(0.2, m[1])), moebel: [{ d, x: 0, y: 0, az: 90 }] } }); },
  zu: (x, y, tx, ty) => (Math.atan2(tx - x, ty - y) * 180) / Math.PI,
  // the freest spot of the lawn: far from buildings, trees, paths, the brook and the boundary
  frei() { const S = GPLAN.site(), R = GPLAN.RULES, b = S.boundary; let best = null, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of b) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let x = x0; x <= x1; x += 0.5) for (let y = y0; y <= y1; y += 0.5) { if (!R.inPoly(x, y, b)) continue;
      let d = R.edgeDist(x, y, b) - 0.5;
      for (const h of S.buildings) d = Math.min(d, R.inPoly(x, y, h.foot) ? -1 : R.edgeDist(x, y, h.foot));
      for (const t of S.trees) d = Math.min(d, Math.hypot(x - (t.x ?? t[0]), y - (t.y ?? t[1])) - 0.6);
      if (S.brook) d = Math.min(d, S.brook(x, y) - 2);
      if (!best || d > best[2]) best = [x, y, +d.toFixed(2)]; }
    return best; },
  // a look at (x, y, z) from the compass direction `von`, `el` degrees above, r metres away
  blick(x, y, z, von, el, r, fov) { const a = (von * Math.PI) / 180, e = (el * Math.PI) / 180, X = x + Math.sin(a) * Math.cos(e) * r, Y = y + Math.cos(a) * Math.cos(e) * r, Z = z + Math.sin(e) * r;
    window.FOVX = fov; GAME.view(X, Y, Math.max(Z, (KERN.ground(X, Y) || 0) + 0.12), (von + 180) % 360, (-Math.atan2(Z - z, Math.hypot(X - x, Y - y)) * 180) / Math.PI, fov); DIRTY.shadow = true; DIRTY.frame = true; },
  zeit(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; DN.update(true); },
  // a building of today: a point of its own frame (x along its heading – the front –, y to its left) in the garden
  am(k, lx, ly) { const b = BUILD[k].descs[0].b, a = (b.az * Math.PI) / 180; return [b.c[0] + lx * Math.sin(a) - ly * Math.cos(a), b.c[1] + lx * Math.cos(a) + ly * Math.sin(a)]; },
  az: k => BUILD[k].descs[0].b.az,
  // the place nearest to (lx, ly) in a building's frame where a round of r metres is free: no bush or low tree of today in it, no wall, not the slab at the
  // gate, not the brook, nothing put there by this before → [lx, ly, how far it had to go] or null
  belegt: [],
  // the things of today that stand on the lawn, as rounds [x, y, r]
  heute: () => [...(window.HEUTE ? HEUTE.values() : [])].flatMap(h => { if (!h.root || !h.root.visible) return []; const b = new THREE.Box3().setFromObject(h.root); if (b.isEmpty()) return [];
    const r = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2; return r < 2.5 && b.max.y - b.min.y > 0.5 ? [[(b.min.x + b.max.x) / 2, -(b.min.z + b.max.z) / 2, r]] : []; }),
  busch: () => (window.BAUMLISTE || (GPLAN.site().trees || []).map(t => ({ x: t[0], y: t[1], r: t[2], h: t[3] }))).filter(t => t.phEnd == null || (window.PHASE | 0) < t.phEnd).map(t => [t.x, t.y, t.h > 5 ? 0.8 : Math.max(0.6, t.r || 1)]),
  platz(k, lx, ly, r) { const S = GPLAN.site(), R = GPLAN.RULES, B = [...NA.busch(), ...NA.heute()]; let best = null;
    for (let dx = -8; dx <= 8; dx += 0.5) for (let dy = -8; dy <= 8; dy += 0.5) { const w = Math.hypot(dx, dy); if (best && w >= best[2]) continue; const [x, y] = NA.am(k, lx + dx, ly + dy);
      if (!R.inPoly(x, y, S.boundary) || R.edgeDist(x, y, S.boundary) < r * 0.7) continue;
      if (S.buildings.some(h => R.inPoly(x, y, h.foot) || R.edgeDist(x, y, h.foot) < r + 0.3)) continue;
      if (S.bridge && (R.inPoly(x, y, S.bridge) || R.edgeDist(x, y, S.bridge) < r)) continue;
      if (S.brook && S.brook(x, y) < (S.ditch || 2) + r) continue;
      if (B.some(t => Math.hypot(x - t[0], y - t[1]) < r + t[2]) || NA.belegt.some(q => Math.hypot(x - q[0], y - q[1]) < r + q[2])) continue;
      best = [lx + dx, ly + dy, +w.toFixed(1)]; }
    if (best) NA.belegt.push([...NA.am(k, best[0], best[1]), r]); return best; },
  // where to stand d metres from (lx, ly) so that no bush is in the way, the house behind it if possible → [lx, ly]
  stand(k, lx, ly, d) { const S = GPLAN.site(), R = GPLAN.RULES, z = NA.am(k, lx, ly), B = [...NA.busch(), ...NA.heute(), ...NA.belegt.filter(q => Math.hypot(q[0] - z[0], q[1] - z[1]) > 0.3)]; let best = null;
    for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; let gut = Math.cos(a - 0.5);
      for (const q of [0.35, 0.55, 0.75, 1]) { const [x, y] = NA.am(k, lx + Math.cos(a) * d * q, ly + Math.sin(a) * d * q);
        if (B.some(t => Math.hypot(x - t[0], y - t[1]) < t[2] + 0.2) || S.buildings.some(h => R.inPoly(x, y, h.foot))) gut -= 3; }
      if (!best || gut > best[2]) best = [lx + Math.cos(a) * d, ly + Math.sin(a) * d, gut]; }
    return best; },
  // the tin garage of today on its slab: its middle, and the side of it that looks towards (x, y): a point `ab` metres before that wall
  garage(x, y, ab) { const r = GRASS.platz(), a = (r.az * Math.PI) / 180, U = [[Math.sin(a), Math.cos(a), r.hx], [-Math.sin(a), -Math.cos(a), r.hx], [-Math.cos(a), Math.sin(a), r.hy], [Math.cos(a), -Math.sin(a), r.hy]];
    const u = U.sort((p, q) => q[0] * (x - r.c[0]) + q[1] * (y - r.c[1]) - p[0] * (x - r.c[0]) - p[1] * (y - r.c[1]))[0]; return { c: r.c, n: [u[0], u[1]], p: [r.c[0] + u[0] * (u[2] + ab), r.c[1] + u[1] * (u[2] + ab)] }; },
  // a thing hung on the wall a ray from p to q (site metres [x, y, z]) meets – the way the pointer does it → { id, p } or null
  hang(d, p, q) { const T = window.THREE, o = new T.Vector3(p[0], p[2], -p[1]), e = new T.Vector3(q[0], q[2], -q[1]).sub(o).normalize(), rc = new T.Raycaster(o, e), g = GGWAND.unter(rc, GGDINGE.finde(d));
    return g ? { id: GGEINR.setzeFrei(d, g[0], g[1], 0, g.wand), p: g.map(v => +v.toFixed(2)), az: Math.round(g.wand.az), z: +g.wand.z.toFixed(2) } : null; },
  // the picture's colour round a point of the garden: [r, g, b] 0 … 1 over 13 × 13 pixels
  farbe(x, y, z) { GAME.shot(); const cv = document.querySelector('#stage canvas'), c = GAME.cam; c.updateMatrixWorld(); const v = new THREE.Vector3(x, z ?? ((KERN.ground(x, y) || 0) + 0.02), -y).project(c);
    const X = Math.round((v.x + 1) / 2 * cv.width), Y = Math.round((1 - v.y) / 2 * cv.height), q = document.createElement('canvas'); q.width = q.height = 13; const g = q.getContext('2d', { willReadFrequently: true });
    g.drawImage(cv, X - 6, Y - 6, 13, 13, 0, 0, 13, 13); const d = g.getImageData(0, 0, 13, 13).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += d[i + j] / 255 / 169; return [...s.map(w => +w.toFixed(4)), X, Y]; },
  progs: () => (GAME.R.info.programs || []).length,
  sig: mt => [mt.type, !!mt.map, !!mt.normalMap, !!mt.roughnessMap, !!mt.metalnessMap, !!mt.aoMap, !!mt.emissiveMap, !!mt.alphaMap, !!mt.transparent, mt.alphaTest > 0, !!mt.vertexColors, mt.side, JSON.stringify(mt.userData.svDim || null), JSON.stringify(mt.userData.grime || null), !!mt.userData.svPatched, !!mt.flatShading].join('|'),
  arten(ohne) { const s = {}; GAME.scene.traverse(o => { if (!o.isMesh) return; let g = o; while (g && !(g.name && g.name.startsWith('gginnen:'))) g = g.parent; if (!!g === !!ohne) return; for (const m of [].concat(o.material)) if (m) s[NA.sig(m)] = (m.name || m.type) + (m.transparent ? ' transp' : '') + (m.side === 2 ? ' double' : ''); }); return s; },
}; 0"""


def main():
    with lib.browser() as b:
        errs = []
        pg = lib.page(b, W, H, errs, tier=os.environ.get('TIER', 'mittel'))
        lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
        E = pg.evaluate
        J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

        def steps(n=4, dt=0.05):
            for _ in range(n):
                E(f"GAME.step({dt})")

        def warte(cond, s=60):
            t0 = time.time()
            while time.time() - t0 < s:
                steps(2)
                if E(f"!!({cond})"):
                    return True
                time.sleep(0.3)
            return False

        SEC = ARG if ARG in ('abend', 'haus', 'nah', 'kette') else 'stehen'

        def karte():
            """the map of where grass grows is worked out a few milliseconds a frame after every change: here at once"""
            E("(() => { let n = 0; while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && n < 20000) { BWKARTE.tick(); n++; } return n; })()")

        def bild(name, x, y, z, von, el, r, fov=50):
            karte()
            E(f"NA.blick({x}, {y}, {z}, {von}, {el}, {r}, {fov})")
            steps(1, 0.04)
            E(f"NA.blick({x}, {y}, {z}, {von}, {el}, {r}, {fov})")
            lib.shot(pg, OUT, name)

        def auge(name, x, y, tx, ty, tz, fov=62, h=1.62):
            """the eye of somebody standing at (x, y), looking at (tx, ty, tz over the ground there)"""
            E(f"""(() => {{ const zx = (KERN.ground({x}, {y}) || 0) + {h}, zt = (KERN.ground({tx}, {ty}) || 0) + {tz}, dx = {tx} - {x}, dy = {ty} - {y}; window.FOVX = {fov};
              GAME.view({x}, {y}, zx, (Math.atan2(dx, dy) * 180) / Math.PI, (Math.atan2(zt - zx, Math.hypot(dx, dy)) * 180) / Math.PI, {fov}); DIRTY.shadow = true; DIRTY.frame = true; }})()""")
            steps(1, 0.04)
            karte()
            E('window.GGABEND && GGABEND.sofort && GGABEND.sofort()')
            lib.shot(pg, OUT, name)

        def fuss(x, y, yaw=0, pitch=-8):
            E(f"GG && GG.ansicht && GG.ansicht('fuss'); GBAU.view('walk'); (() => {{ const P = GAME.P; P.mode = 'walk'; P.x = {x}; P.y = {y}; P.feet = KERN.ground({x}, {y}) || 0; P.yaw = {yaw}; P.body = {yaw}; P.pitch = {pitch}; }})()")

        def alle_da(s=60):
            return warte("GBAU.state.items.every(it => { const i = GGINNEN.info(it.id); return !i || i.da === i.n; })", s)

        def setze(liste, X, Y):
            """[(thing, dx, dy, its front looks to … or None: to (X, Y))] → its ids by name"""
            ids = {}
            for i, (d, dx, dy, fr) in enumerate(liste):
                f = fr if fr is not None else E(f"NA.zu({X + dx}, {Y + dy}, {X}, {Y})")
                if not E(f"!!GGDINGE.finde('{d}')"):
                    print('note no such thing', d, flush=True)
                    continue
                ids[d if d not in ids else d + str(i)] = E(f"NA.setz('{d}', {X + dx}, {Y + dy}, {f})")
            alle_da()
            steps(6)
            return ids

        lampen = lambda: J("GBAU.state.items.filter(it => it.typ === 'ding').map(it => ({ d: it.o.moebel[0].d, id: it.id, an: (GGNUTZEN.lampen(it.id)[0] || {}).an }))")
        abend = lambda: J("({ an: GGABEND.an, hand: GGABEND.hand, lampen: GGABEND.S.lampen, felder: GGABEND.S.felder, reicht: +NAHV[3].toFixed(2), erste: [...NAHV.slice(4, 12)].map(v => +v.toFixed(2)), punkte: GGSCHEIN.S.n, an2: GGSCHEIN.S.an, feuer: [...GGFEUER.Q.values()].filter(q => q.brennt).length })")

        try:
            E("localStorage.removeItem('pav-gbau-v1')")
            steps(10)
            time.sleep(1.0)
            E(HELF)
            E("document.querySelectorAll('.ov,#doorbtn,#act2,#joy,header,#ppanel,#talkbtn,#npcsub,#toast').forEach(e => e.style.visibility = 'hidden'); window.GGZONEN && GGZONEN.schalte && GGZONEN.schalte(false)")
            E("window.NAHV = GGABEND.V")
            E("NA.zeit(15.3); CLOCK.setRate && CLOCK.setRate('stop')")
            lib.settle_light(pg)
            E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); GAME.setView3 && GAME.setView3(false)")
            steps(4)
            alle = J("NA.dinge().map(d => ({ id: d.id, name: d.name, kat: d.kat, mass: d.mass, klein: !!d.klein, daemmer: !!d.daemmer, wand: !!d.wand, hoch: d.hoch || 0, nutzen: (d.nutzen || []).map(n => n.art) }))")
            # (the things of the ready-made corners, sz-…, are natur-szenen's: their own test places them)
            alle = [d for d in alle if not d['id'].startswith('sz-')]
            if ARG.startswith('neu='):
                k = ARG[4:].split('+')
                nur = [d for d in alle if d['kat'] in k]
            elif ARG.startswith('nur='):
                nur = [d for d in alle if d['id'] in ARG[4:].split('+')]
            else:
                nur = alle
            C = J("NA.frei()")
            X, Y = C[0], C[1]
            GZ = E(f"KERN.ground({X}, {Y}) || 0")
            print('the freest spot', C, 'ground', GZ, '· things', len(alle), '· pictures of', len(nur), '· section', SEC, '· phase', E('window.PHASE'), flush=True)

            if SEC == 'stehen':
                vorher = J("NA.arten(true)")
                schlecht, tris, neu_art = [], {}, {}
                for d in nur:
                    if d['wand'] and d['hoch']:
                        continue
                    iid = E(f"NA.setz('{d['id']}', {X}, {Y}, 200)")
                    ok = warte(f"(() => {{ const i = GGINNEN.info({iid}); return i && i.n === 1 && i.da === 1; }})()", 40)
                    r = J(f"""(() => {{ const L = GB3D.LIVE.get({iid}), t = GGINNEN.dinge({iid})[0], i = GGINNEN.info({iid}); let sch = 0; if (t && t.g) t.g.traverse(m => {{ if (m.isMesh && m.castShadow) sch++; }});
                        return {{ da: i ? i.da : 0, tris: i && i.tris, meshes: i && i.meshes, sch, echt: L.group.children.filter(c => c.userData && c.userData.echt).length, name: L.B.facts.name }}; }})()""")
                    tris[d['id']] = r['tris']
                    gross = max(d['mass']) >= 0.3
                    # (the telescope stands on three thin legs: nothing that shades the ground)
                    if not ok or r['name'] != d['name'] or (gross and not r['sch']) or (d['mass'][1] > 0.12 and gross and not d['wand'] and not r['echt'] and d['id'] != 'sz-fernrohr'):
                        schlecht.append([d['id'], ok, r])
                    neu = J("NA.arten(false)")
                    neu_art.update({k: v + ' (' + d['id'] + ')' for k, v in neu.items() if k not in vorher and k not in neu_art})
                    m = d['mass']
                    rad = math.hypot(m[0], m[1], m[2]) / 2
                    bild('t_' + d['id'], X, Y, GZ + m[1] * 0.48, 200 + 32, 14 if m[1] > 0.5 else 26, rad / math.sin(math.radians(17)) * 0.98 + 0.05, 34)
                    if d['id'] == 'blumenampel':
                        # the two sheets of leaves and flowers the plants wear
                        for i, u in enumerate(E("(() => { const o = new Map(); GAME.scene.traverse(m => { const c = m.isMesh && m.material && m.material.alphaTest > 0.3 && m.material.map && m.material.map.image; if (c && c.width >= 512 && c.width === c.height && c.toDataURL && !o.has(c)) o.set(c, c.toDataURL('image/png')); }); return [...o.values()].slice(0, 4); })()")):
                            open(os.path.join(OUT, f'bogen_{i}.png'), 'wb').write(base64.b64decode(u.split(',')[1]))
                    E(f"GBAU.remove({iid})")
                    steps(2)
                ck('every thing stands on the lawn: loaded, called by its name, with its shadow and its soft shade on the ground', not schlecht, json.dumps(schlecht)[:900])
                print('TRIS', json.dumps(tris), 'sum', sum(v or 0 for v in tris.values()), flush=True)
                print('NEWMAT', len(neu_art), json.dumps(neu_art)[:1500], flush=True)
                if nur is alle:
                    return

            if SEC == 'abend':
                # ---- a corner of the garden as somebody would make it: chairs round a fire, a string of lights behind, lanterns, a lounger aside ----
                ecke = [
                    ('feuerkorb', 0, 0, 200), ('lehnsessel', -1.55, -1.0, None), ('lehnsessel', -0.35, -1.9, None), ('sitzkloetze', 1.5, -1.0, None), ('stammbank', 0.5, 1.75, None),
                    ('lichterkette-pfosten', -0.2, 2.9, 180), ('laterne-haken', -2.4, 0.6, 180), ('laternen-gruppe', -1.0, -2.75, 200), ('fackeln', 3.0, 1.2, 180), ('leuchtkugeln', -3.1, -1.6, 200),
                    ('schwedenfeuer', 3.1, -1.4, 200), ('wegleuchten', 0.4, -3.7, 180),
                ]
                ids = setze(ecke, X, Y)
                fuss(X - 0.3, Y - 2.9)
                steps(4)
                blicke = {'a': (205, 9, 8.5, 0.9, 50), 'b': (250, 5, 6.0, 0.8, 52), 'c': (160, 24, 12.0, 0.5, 42)}
                for n, (von, el, r, z, fov) in blicke.items():
                    bild('e_tag_' + n, X, Y, GZ + z, von, el, r, fov)
                kosten = "({ calls: GAME.R.info.render.calls, tris: GAME.R.info.render.triangles, programs: NA.progs() })"
                st0 = abend()
                print('CORNER by day', E('NA.progs()'), json.dumps(st0), flush=True)
                ck('by day the lights are out by themselves', st0['an'] is False and st0['feuer'] == 0 and st0['reicht'] == 0, json.dumps(st0))
                p0 = E('NA.progs()')
                # ---- dusk ----
                E("NA.zeit(21.95)")
                lib.settle_light(pg)
                fuss(X - 0.3, Y - 2.9, 5)
                steps(30)
                an = {q['d']: q.get('an') for q in lampen()}
                st = abend()
                ck('at dusk the lights of the garden come on by themselves: solar lamps, torches, lanterns – and the fires one sits at burn',
                   st['an'] is True and st['hand'] is None and all(an.get(k) for k in ('fackeln', 'laternen-gruppe', 'laterne-haken', 'leuchtkugeln', 'wegleuchten', 'lichterkette-pfosten')) and st['feuer'] >= 2 and st['reicht'] > 4 and st['punkte'] > 20,
                   json.dumps([an, st]))
                for n, (von, el, r, z, fov) in {**blicke, 'd': (190, 6, 3.4, 0.7, 50)}.items():
                    bild('e_abend_' + n, X, Y, GZ + z, von, el, r, fov)
                print('CORNER in the evening', json.dumps(J(kosten)), flush=True)
                # ---- night: what the lamps do to the ground and to what stands there, measured in the picture ----
                E("NA.zeit(23.2)")
                lib.settle_light(pg)
                steps(10)
                for n, (von, el, r, z, fov) in {**blicke, 'd': (190, 6, 3.4, 0.7, 50), 'e': (232, 7, 4.6, 0.6, 46)}.items():
                    bild('e_nacht_' + n, X, Y, GZ + z, von, el, r, fov)
                bild('e_nacht_weit', X, Y, GZ + 0.6, 215, 14, 24, 50)
                E(f"NA.blick({X}, {Y}, {GZ} + 0.3, 200, 38, 10, 60)")
                an1 = J(f"({{ feuer: NA.farbe({X} + 0.55, {Y} - 0.75), rand: NA.farbe({X} - 1.0, {Y} - 1.0) }})")
                E("GGABEND.alle(false)")
                steps(24)
                st = abend()
                an0 = J(f"({{ feuer: NA.farbe({X} + 0.55, {Y} - 0.75), rand: NA.farbe({X} - 1.0, {Y} - 1.0) }})")
                bild('e_nacht_aus', X, Y, GZ + 0.9, 205, 9, 8.5, 50)
                ck('the switch: all lights out – no flame, no glow, nothing lit any more', st['an'] is False and st['punkte'] == 0 and st['reicht'] == 0 and st['feuer'] == 0, json.dumps(st))
                hell = lambda q: q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11
                ck('the lawn next to the fire is lit, and warm', hell(an1['feuer']) > hell(an0['feuer']) * 1.8 and an1['feuer'][0] > an1['feuer'][2] * 1.5, json.dumps([an1, an0]))
                E("GGABEND.alle(true)")
                steps(24)
                st = abend()
                ck('… and all of them on again', st['an'] is True and st['hand'] is True and st['punkte'] > 20 and st['feuer'] >= 2, json.dumps(st))
                E("GGABEND.alle(null)")
                ok, rep = lib.check_gl(pg)
                ck('every shader program within 16 textures, none broken', ok, json.dumps({k: rep[k] for k in ('programs', 'maxFrag', 'bad', 'broken')})[:300])
                ck('one program for all flames, halos and sparks, no more', E('NA.progs()') - p0 <= 3, f"{p0} → {E('NA.progs()')}")
                # ---- by hand: torches with E at noon, a fire laid and lit ----
                E("NA.zeit(13)")
                lib.settle_light(pg)
                steps(12)
                f = ids['fackeln']
                fuss(X + 3.0, Y + 1.2 - 0.75, 0, -5)
                steps(8)
                lbl = E("PLAY.best ? PLAY.best.label() : null")
                pg.keyboard.press('e')
                steps(8)
                ck('E lights the torches', bool(lbl) and 'Fackeln' in str(lbl) and E(f"(GGNUTZEN.lampen({f})[0] || {{}}).an === true"), f"label {lbl}")
                fk = [k for k in J("[...GGFEUER.Q.keys()]")]
                for k in fk:
                    E(f"GGFEUER.einlegen('{k}'); GGFEUER.anzuenden('{k}')")
                steps(16)
                fe = J(f"({{ n: GGFEUER.Q.size, brennt: [...GGFEUER.Q.values()].filter(q => q.brennt).length, punkte: GGSCHEIN.S.n, t: GGSCHEIN.U.uT.value, arten: (GGDINGE.lichter('feuerkorb') || {{ punkte: [] }}).punkte.map(q => q.a) }})")
                ck('a fire laid and lit by hand burns: flames, their glow', fe['brennt'] == fe['n'] >= 2 and fe['punkte'] > 6 and 'feuer' in fe['arten'] and fe['t'] > 0, json.dumps(fe))
                # ---- one sits down in the armchair ----
                s = ids['lehnsessel']
                pl = J(f"(() => {{ const L = GB3D.LIVE.get({s}), n = GBINNEN.nutzenR(L.B.innen.raum, L.B.innen.liste)[0], p = GB3D.toSite(L.r, n.x, n.y); return {{ x: p[0], y: p[1], eye: n.eye, yaw: (n.yaw + L.it.az - 90 + 720) % 360 }}; }})()")
                a = math.radians(pl['yaw'])
                fuss(pl['x'] + math.sin(a) * 0.8, pl['y'] + math.cos(a) * 0.8, (pl['yaw'] + 180) % 360, -20)
                steps(8)
                lbl = E("PLAY.best ? PLAY.best.label() : null")
                pg.keyboard.press('e')
                steps(12)
                se = J("PLAY.seat ? { kind: PLAY.seat.kind, eye: +PLAY.seat.eye.toFixed(2) } : null")
                ck('E sits down in the armchair', bool(lbl) and 'Hinsetzen' in str(lbl) and bool(se) and se['kind'] == 'sit', f"label {lbl} seat {json.dumps(se)}")
                E("NA.zeit(22.4)")
                lib.settle_light(pg)
                steps(20)
                lib.shot(pg, OUT, 'e_sitzt')
                E("if (PLAY.seat && PLAY.stand) PLAY.stand(); for (const it of GBAU.state.items.slice()) GBAU.remove(it.id)")
                steps(12)
                st = abend()
                ck('nothing burns on when all is taken away', st['punkte'] == 0 and st['lampen'] == 0 and st['reicht'] == 0, json.dumps(st))

            if SEC == 'haus':
                # ---- the bungalow and the wooden house on a summer evening: lamps at their walls, a wreath, a laid table, an arch of roses ----
                G = lambda k, x, y: J(f"(() => {{ const p = NA.am('{k}', {x}, {y}); return [p[0], p[1], KERN.ground(p[0], p[1]) || 0]; }})()")
                # held to a window, to a slat of its shutter, into the open door: a lamp goes to the bare wall beside it, a flower box under the window – never „geht nicht“
                fe = J("(() => { const W = GBHUELLE.waende('bungalow').find(w => w.ops.some(o => o.s > 0.5) && w.ops.some(o => o.s < 0.3)), o = W.ops.find(q => q.s > 0.5), t = W.ops.find(q => q.s < 0.3), l = Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]), e = [(W.b[0] - W.a[0]) / l, (W.b[1] - W.a[1]) / l], m = (o.a0 + o.a1) / 2 - W.a0; return { p: [W.a[0] + e[0] * m, W.a[1] + e[1] * m], e, n: W.n, b: o.a1 - o.a0, s: o.s, h: o.h, tuer: [t.a0 - (o.a0 + o.a1) / 2, t.a1 - (o.a0 + o.a1) / 2] }; })()")
                zb = E(f"KERN.ground({fe['p'][0]} + {fe['n'][0]}, {fe['p'][1]} + {fe['n'][1]}) || 0")
                nebenan = {}
                for name, d, u_, hoch in (('fenster', 'wandlaterne', 0.0, 1.5), ('leuchte', 'wandleuchte', 0.0, 1.4), ('kasten', 'blumenkasten', 0.0, 1.35), ('laden', 'wandlaterne', fe['b'] / 2 + 0.23, 1.42), ('tuer', 'wandlaterne', sum(fe['tuer']) / 2, 1.5), ('offen', 'wandlaterne', sum(fe['tuer']) / 2, 1.5)):
                    if name == 'offen':
                        E("GAME.setDoorNow('bungalowN', true)")
                        steps(4)
                    q = [fe['p'][k] + fe['e'][k] * u_ for k in (0, 1)]
                    h_ = J(f"NA.hang('{d}', [{q[0]} + {fe['n'][0]} * 3, {q[1]} + {fe['n'][1]} * 3, {zb + hoch}], [{q[0]}, {q[1]}, {zb + hoch}])")
                    nebenan[name] = h_ and {'u': round((h_['p'][0] - fe['p'][0]) * fe['e'][0] + (h_['p'][1] - fe['p'][1]) * fe['e'][1], 2), 'z': h_['z'], 'id': h_['id']}
                    if h_:
                        E(f"GBAU.remove({h_['id']})")
                E("GAME.setDoorNow('bungalowN', false)")
                steps(4)
                print('AT THE WINDOW', json.dumps(nebenan), json.dumps(fe), flush=True)
                ck('held to a window, a shutter, a door open or shut: the lamps hang beside it, the flower box under the window', all(nebenan.values()) and all(abs(nebenan[k]['u']) > fe['b'] / 2 + 0.07 or nebenan[k]['z'] > fe['h'] - 0.1 for k in ('fenster', 'leuchte', 'laden')) and all(not (fe['tuer'][0] - 0.05 < nebenan[k]['u'] < fe['tuer'][1] + 0.05) for k in ('tuer', 'offen')) and abs(nebenan['kasten']['u']) < 0.25 and nebenan['kasten']['z'] + 0.34 < fe['s'] + 0.2, json.dumps(nebenan))
                haengt = {}
                for name, k, ding, a, b_ in (
                    ('links', 'bungalow', 'wandlaterne', (8.5, 0.5, 1.7), (2.0, 0.5, 1.9)),
                    ('rechts', 'bungalow', 'wandlaterne', (8.5, -0.68, 1.7), (2.0, -0.68, 1.9)),
                    ('kasten1', 'bungalow', 'blumenkasten', (8.5, 1.45, 1.0), (2.0, 1.45, 1.0)),
                    ('kasten2', 'bungalow', 'blumenkasten', (8.5, -1.44, 1.0), (2.0, -1.44, 1.0)),
                    ('ampel', 'holzhaus', 'wandampel', (7.5, 0.0, 1.75), (0.0, 0.0, 1.75)),
                    ('kranz', 'bungalow', 'tuerkranz', (8.5, -0.1, 1.75), (2.0, -0.1, 1.75)),
                    ('holz1', 'holzhaus', 'wandleuchte', (7.5, 1.0, 1.7), (0.0, 1.0, 1.9)),
                    ('holz2', 'holzhaus', 'wandleuchte', (7.5, -1.0, 1.7), (0.0, -1.0, 1.9)),
                ):
                    p, q = G(k, a[0], a[1]), G(k, b_[0], b_[1])
                    haengt[name] = J(f"NA.hang('{ding}', [{p[0]}, {p[1]}, {p[2]} + {a[2]}], [{q[0]}, {q[1]}, {q[2]} + {b_[2]}])")
                # … and today's garage on the slab: two lanterns on the wall that looks to the lawn
                ga = J(f"NA.garage({X}, {Y}, 2.0)")
                for i, d in enumerate((-1.1, 1.1)):
                    a = (ga['p'][0] - ga['n'][1] * d, ga['p'][1] + ga['n'][0] * d)
                    q = (a[0] - ga['n'][0] * 3, a[1] - ga['n'][1] * 3)
                    haengt[f'garage{i}'] = J(f"NA.hang('wandlaterne', [{a[0]}, {a[1]}, (KERN.ground({a[0]}, {a[1]}) || 0) + 1.7], [{q[0]}, {q[1]}, (KERN.ground({a[0]}, {a[1]}) || 0) + 1.7])")
                print('HANG', json.dumps(haengt), flush=True)
                ck('lamps and a wreath take hold of the walls of the houses, at the height one points to', all(haengt[k] and haengt[k]['id'] and 0.4 < haengt[k]['z'] < 2.4 for k in ('links', 'rechts', 'kranz', 'kasten1', 'kasten2', 'ampel', 'garage0', 'garage1')), json.dumps(haengt))
                # the wreath hangs on the front door: it goes with the leaf when that opens, and back with it
                wo = f"GB3D.LIVE.get({(haengt['kranz'] or {}).get('id') or -1})"
                w0 = J(f"{wo} ? {wo}.group.position.toArray() : null")
                E("GAME.setDoorNow('bungalowN', true)")
                steps(4)
                w1 = J(f"{wo} ? {wo}.group.position.toArray() : null")
                E("GAME.setDoorNow('bungalowN', false)")
                steps(4)
                w2 = J(f"{wo} ? {wo}.group.position.toArray() : null")
                ck('the wreath goes with the door when it opens, and back', bool(w0) and math.dist(w0, w1) > 0.2 and abs(w0[1] - w1[1]) < 0.001 and math.dist(w0, w2) < 0.002, json.dumps([w0, w1, w2]))
                warn = J("GBREGELN.check(GBAU.state.items.map(it => Object.assign({}, it, { B: GBAU.built(it) })), GPLAN.site(), { inPoly: GPLAN.RULES.inPoly, edgeDist: GPLAN.RULES.edgeDist, plants: [] }).filter(n => n.lvl === 'warn').map(n => n.k)")
                ck('the adviser does not complain that they touch the house', not [k for k in warn if k.startswith('ueber')], json.dumps(warn))
                fr = E("(NA.az('bungalow') + 0) % 360")
                # the laid table, the fire with its seats and the arch on free lawn: not in the bushes of today, not on the slab at the gate
                frei = {n: J(f"NA.platz('bungalow', {x}, {y}, {r})") or [x, y, 0] for n, x, y, r in (('feuer', 8.4, 2.2, 2.0), ('tisch', 7.2, -0.6, 1.6), ('bogen', 10.6, 2.2, 1.2))}
                (fx, fy), (tx_, ty_), (bx, by) = (frei[n][:2] for n in ('feuer', 'tisch', 'bogen'))
                print('FREE', json.dumps(frei), flush=True)
                for d, x, y, f in (
                    ('tafel', tx_, ty_, fr + 90), ('rosenbogen-alt', bx, by, fr), ('sonnenblumen-eimer', 4.4, 1.9, fr), ('fasshortensie', 4.3, -2.9, fr), ('blumenampel', 4.7, 2.7, fr),
                    ('laternen-gruppe', 4.3, -1.7, fr), ('insektenhaus', 6.6, 5.0, fr - 60), ('kraeuterkisten', 4.5, 3.6, fr), ('strauss-wiese', 5.1, 1.2, fr), ('leuchtgraeser', 9.4, 4.0, fr),
                    ('lagerfeuer', fx, fy, fr), ('sitzkloetze', fx + 1.2, fy + 0.7, fr + 200), ('stammbank', fx - 1.4, fy + 0.4, fr + 90), ('kerzenkranz', 5.4, -1.0, fr), ('terrakotta-gruppe', 4.5, 0.75, fr), ('stiefelblumen', 5.3, 1.75, fr),
                ):
                    if not E(f"!!GGDINGE.finde('{d}')"):
                        continue
                    p = G('bungalow', x, y)
                    E(f"NA.setz('{d}', {p[0]}, {p[1]}, {f})")
                alle_da()
                steps(6)
                sicht = {
                    'vorn': ((13.6, 0.6), (4.0, 0.0, 1.3), 58), 'seite': ((10.2, 5.6), (4.6, -0.6, 1.1), 60),
                    'tuer': ((6.4, 0.9), (3.0, 0.3, 1.6), 62), 'topf': ((6.6, 3.0), (4.4, 1.7, 0.55), 62), 'platte': ((13.8, 3.0), (10.4, 2.1, 0.3), 56),
                }
                for n, (ax, ay), z_, d_, fov in (('tisch', (tx_, ty_), 0.75, 3.3, 56), ('bogen', (bx, by), 1.25, 4.0, 56), ('feuer', (fx, fy), 0.45, 3.4, 60)):
                    e_ = J(f"NA.stand('bungalow', {ax}, {ay}, {d_})")
                    sicht[n] = ((e_[0], e_[1]), (ax, ay, z_), fov)
                p = G('bungalow', 9.0, 0.5)
                fuss(p[0] + 30, p[1])
                for zeit, h in (('tag', 16.5), ('abend', 21.8), ('nacht', 23.0)):
                    E(f"NA.zeit({h})")
                    lib.settle_light(pg)
                    fuss(p[0], p[1], 0)
                    steps(26)
                    E(f"GAME.P.x = {p[0] + 24}")
                    if zeit != 'tag':
                        print(zeit, json.dumps(abend()), flush=True)
                    for n, ((ex, ey), (tx, ty, tz), fov) in sicht.items():
                        a, b_ = G('bungalow', ex, ey), G('bungalow', tx, ty)
                        auge(f'h_{zeit}_{n}', a[0], a[1], b_[0], b_[1], tz, fov)
                    a, b_ = G('holzhaus', 8.0, 1.2), G('holzhaus', 0.0, 0.0)
                    auge(f'h_{zeit}_holzhaus', a[0], a[1], b_[0], b_[1], 1.4, 60)
                    w = J(f"NA.garage({X}, {Y}, 4.6)")
                    auge(f'h_{zeit}_garage', w['p'][0] - w['n'][1] * 1.6, w['p'][1] + w['n'][0] * 1.6, w['c'][0], w['c'][1], 1.3, 60)
                ck('at night the lamps at the wall burn and light it', E("[...GGNUTZEN.LAMPEN.values()].filter(l => l.an).length") >= 8, E("[...GGNUTZEN.LAMPEN.values()].filter(l => l.an).length"))
                # what the evening costs: the same still picture with the things and without them (hidden), each drawn twice – the second one counts
                zaehl = "(() => { const I = GAME.R.info; I.autoReset = false; GAME.shot(); I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles }; I.autoReset = true; return o; })()"
                c0 = J(zaehl)
                E("(() => { window.NAZU = []; for (const l of GB3D.LIVE.values()) if (l.group.visible) { l.group.visible = false; NAZU.push(l.group); } GAME.scene.traverse(o => { if (o.name === 'gg-schein' && o.visible) { o.visible = false; NAZU.push(o); } }); })()")
                c1 = J(zaehl)
                E("for (const g of NAZU) g.visible = true")
                c2 = J(zaehl)
                print('COST of the evening at the house', json.dumps({'with': c0, 'without': c1, 'again': c2, 'things': E('GBAU.state.items.length'), 'lamps': E('GGABEND.S.lampen')}), flush=True)
                E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id)")
                steps(8)

            if SEC == 'kette':
                # ---- strings of lights from point to point (gbau/gb_kette.js, gg/gg_dinge_kette.js) ----
                regal = J("(() => { const L = GG.regale.find(r => r.id === 'einrichtung').eintraege(), K = L.filter(e => String(e.id).startsWith('lichterkette-frei:')); if (!K.length) return null; K[0].klick(); const an = GGZEICHNEN.S.typ; GGZEICHNEN.legWeg(); return { n: K.length, an, gruppe: K[0].gruppe, zeile: K[0].zeile, neben: L[L.indexOf(K[0]) + K.length] && L[L.indexOf(K[0]) + K.length].gruppe }; })()")
                ck('on the shelf „Einrichtung“ the strings stand with the lamps; a click on the card begins to draw one', bool(regal) and regal['n'] == 7 and regal['an'] == 'lichterkette-frei' and regal['neben'] == 'Licht', json.dumps(regal))
                # a wall of a house of today and a tree before it, a few metres apart
                paar = J("""(() => { let best = null; const S = GPLAN.site(); for (const k of GBHUELLE.keys()) for (const w of GBHUELLE.waende(k)) { const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
                    if (Math.hypot(w.a[0] - w.b[0], w.a[1] - w.b[1]) < 2) continue; for (const t of S.trees) { const dx = t[0] - m[0], dy = t[1] - m[1], l = Math.hypot(dx, dy), c = (dx * w.n[0] + dy * w.n[1]) / l;
                    if (l > 3.5 && l < 14 && c > 0.4 && (t[3] || 5) > 3.4) { const q = c * 6 - Math.abs(l - 7); if (!best || q > best.q) best = { q, k, m: [m[0] + w.n[0] * 0.5, m[1] + w.n[1] * 0.5], n: w.n, t: [t[0], t[1], t[3]], l }; } } } return best; })()""")
                print('PAIR', json.dumps(paar), flush=True)
                zieh = lambda art, pts: E(f"GGZEICHNEN.neu('lichterkette-frei', {json.dumps(pts)}, {{ kette: '{art}' }}, {{ b: 0.2 }})")
                steht = lambda i: J(f"({{ st: GGKETTE.stand({i}), S: GGKETTE.S, seil: (() => {{ const e = GGKETTE.DA.get({i}), s = e && e.St.find(q => q.um); if (!s) return null; const w = s.um.map(p => Math.atan2(p[1] - s.y, p[0] - s.x) * 57.296).sort((a, b) => a - b); return [w.length, Math.round(Math.max(...w.map((a, k) => (k ? a - w[k - 1] : a - w[w.length - 1] + 360)))), +Math.max(...s.um.map(p => Math.hypot(p[0] - s.x, p[1] - s.y))).toFixed(3)]; }})(), tris: (() => {{ let n = 0; const g = GGKETTE.gruppe({i}); if (g) g.traverse(o => {{ if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }}); return Math.round(n); }})() }})")
                ids = {}
                if paar:
                    ids['haus-baum'] = zieh('birnen', [paar['m'], [paar['t'][0] + 0.3, paar['t'][1] + 0.2]])
                    fuss(paar['m'][0] + paar['n'][0] * 3, paar['m'][1] + paar['n'][1] * 3)
                    steps(14)
                    st = steht(ids['haus-baum'])
                    print('HOUSE TO TREE', json.dumps(st), flush=True)
                    ck('drawn from a house to a tree it hangs on a hook in the wall and on a rope round the trunk as it is', st['st'] and st['st'][0] == 'wand' and st['st'][-1] == 'baum' and st['seil'] and st['seil'][0] >= 6 and st['seil'][1] < 80 and st['seil'][2] < 0.6, json.dumps(st))
                    # lanterns hung in the boughs of that tree
                    ids['im-baum'] = zieh('baum', [[paar['t'][0] - 0.7, paar['t'][1] - 0.5], [paar['t'][0] + 0.8, paar['t'][1] + 0.4]])
                    steps(14)
                    st = steht(ids['im-baum'])
                    print('IN THE TREE', json.dumps(st), flush=True)
                # from the wall of today's garage over the lawn and back to its other corner
                ga = J(f"NA.garage({X}, {Y}, 0.4)")
                gp = lambda q, t: [ga['p'][0] + ga['n'][0] * q - ga['n'][1] * t, ga['p'][1] + ga['n'][1] * q + ga['n'][0] * t]
                ids['garage'] = zieh('birnen', [gp(0, -1.6), gp(4.2, -2.4), gp(4.2, 2.4), gp(0, 1.6)])
                steps(14)
                st = steht(ids['garage'])
                print('GARAGE', json.dumps(st), flush=True)
                ck('from the garage of today and back: hooks in its wall at both ends, posts on the lawn', st['st'] and st['st'][0] == 'wand' and st['st'][-1] == 'wand' and st['st'].count('pfosten') >= 2, json.dumps(st))
                # a table under strings that go to and fro over it, lampions, lanterns, a garland and pennants round it
                R = min(4.2, max(3.0, C[2] - 0.6))
                netz = [
                    ('birnen', [[X - R, Y - 2.6], [X + R, Y - 1.4]]), ('birnen', [[X + R, Y - 1.4], [X - R, Y + 0.4]]), ('birnen', [[X - R, Y + 0.4], [X + R, Y + 1.8]]),
                    ('lampions', [[X - R, Y - 2.6], [X - R, Y + 0.4], [X - R + 0.4, Y + 3.4]]), ('laternen', [[X + R, Y - 1.4], [X + R, Y + 1.8]]),
                    ('laub', [[X - R + 0.4, Y + 3.4], [X + 0.4, Y + 3.9]]), ('wimpel', [[X + 0.4, Y + 3.9], [X + R, Y + 1.8]]), ('punkte', [[X - 1.6, Y - 4.2], [X + 2.2, Y - 4.0]]),
                ]
                for i, (art, pts) in enumerate(netz):
                    ids[f'{art}{i}'] = zieh(art, pts)
                for d, dx, dy, f in (('tafel', 0, 0, 90), ('laternen-gruppe', -2.6, -1.5, 200), ('feuerkorb', 2.7, 3.0, 200)):
                    E(f"NA.setz('{d}', {X + dx}, {Y + dy}, {f})")
                alle_da()
                fuss(X, Y - 3.4)
                steps(16)
                L = {k: steht(i) for k, i in ids.items()}
                print('STRINGS', json.dumps(L), flush=True)
                ck('every string stands: held by posts, a wall, a tree, not too heavy', all(v['st'] and (len(v['st']) >= 2 or k == 'im-baum') and 400 < v['tris'] < 9000 for k, v in L.items()), json.dumps({k: [v['st'], v['tris']] for k, v in L.items()})[:900])
                ck('by day they are out', E("[...GGKETTE.DA.values()].every(e => !e.an)"))
                dreh = "(() => { const e = [...GGKETTE.DA.values()].find(q => q.sp.length && Math.hypot(q.g.matrixWorld.elements[12] - GAME.cam.position.x, q.g.matrixWorld.elements[14] - GAME.cam.position.z) < 9); return e ? e.sp.map(q => +(2 * Math.asin(Math.hypot(q[0].quaternion.x, q[0].quaternion.y, q[0].quaternion.z)) * 57.3).toFixed(3)) : null; })()"
                w0 = J(dreh)
                steps(9)
                w1 = J(dreh)
                ck('the strings swing a little in the wind, never far', w0 is not None and w0 != w1 and max(w1) < 9, json.dumps([w0, w1])[:300])
                sicht = {'weit': ((-1.2, -9.2), (0.2, 0.6, 1.5), 58), 'tisch': ((-2.7, -4.0), (0.3, 0.4, 1.35), 66), 'unten': ((-1.9, -1.6), (1.6, 1.2, 1.75), 70), 'laub': ((0.2, 1.4), (-0.7, 3.8, 1.9), 52),
                         'wimpel': ((0.6, 1.2), (2.4, 2.9, 1.9), 52), 'lampions': ((-1.3, -1.6), (-4.0, 0.6, 1.95), 52), 'laternen': ((1.7, -0.2), (4.0, 0.3, 1.75), 50), 'punkte': ((0.0, -6.0), (0.4, -4.1, 1.9), 46)}
                for zeit, h in (('tag', 16.5), ('abend', 21.85), ('nacht', 23.1)):
                    E(f"NA.zeit({h})")
                    lib.settle_light(pg)
                    fuss(X, Y - 3.4)
                    steps(26)
                    E(f"GAME.P.x = {X + 30}")
                    for n, ((ex, ey), (tx, ty, tz), fov) in sicht.items():
                        if zeit == 'abend' and n not in ('weit', 'tisch', 'unten'):
                            continue
                        auge(f'k_{zeit}_{n}', X + ex, Y + ey, X + tx, Y + ty, tz, fov)
                    fuss(*gp(6.5, 0.5))
                    steps(16)
                    E(f"GAME.P.x = {ga['p'][0] + 30}")
                    a, b_ = gp(8.4, 1.2), gp(0.4, 0.0)
                    auge(f'k_{zeit}_garage', a[0], a[1], b_[0], b_[1], 1.5, 60)
                    if paar:
                        mx, my = (paar['m'][0] + paar['t'][0]) / 2, (paar['m'][1] + paar['t'][1]) / 2
                        dx, dy = paar['t'][0] - paar['m'][0], paar['t'][1] - paar['m'][1]
                        l = math.hypot(dx, dy)
                        fuss(mx, my)
                        steps(20)
                        E(f"GAME.P.x = {mx + 30}")
                        for s, w in ((1, 'a'), (-1, 'b')):
                            auge(f'k_{zeit}_haus_{w}', mx + s * dy / l * (2 + l * 0.7), my - s * dx / l * (2 + l * 0.7), mx, my, 1.9, 60)
                        if zeit != 'abend':
                            auge(f'k_{zeit}_baum', paar['t'][0] + dy / l * 5.2 - dx / l * 1.5, paar['t'][1] - dx / l * 5.2 - dy / l * 1.5, paar['t'][0], paar['t'][1], 2.2, 60)
                            auge(f'k_{zeit}_stamm', paar['t'][0] - dx / l * 1.5, paar['t'][1] - dy / l * 1.5, paar['t'][0], paar['t'][1], 2.35, 40)
                            auge(f'k_{zeit}_wand', paar['m'][0] + paar['n'][0] * 1.6 + 0.4, paar['m'][1] + paar['n'][1] * 1.6, paar['m'][0], paar['m'][1], 2.2, 40)
                ck('in the evening they shine by themselves and light the ground', E("GGABEND.an && [...GGKETTE.DA.values()].filter(e => e.LI).every(e => e.an)") and abend()['lampen'] > 20, json.dumps(abend()))
                E("GGABEND.alle(false)")
                steps(10)
                ck('„Alle Lichter an“ off: the strings go dark too', E("[...GGKETTE.DA.values()].every(e => !e.an)"))
                E("GGABEND.alle(null)")
                # taken away: nothing of them stays behind
                n0 = E("GAME.R.info.memory.geometries")
                E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id)")
                steps(14)
                ck('taken away, nothing of them stays', E("(() => { let n = 0; GAME.scene.traverse(o => { if (String(o.name).startsWith('gg-kette:')) n++; }); return GGKETTE.DA.size === 0 && n === 0; })()") and E("GAME.R.info.memory.geometries") < n0, json.dumps([n0, E("GAME.R.info.memory.geometries")]))

            if SEC == 'nah' or ARG.startswith('nur=') or ARG.startswith('neu='):
                # ---- the evening from near: every thing that shines or burns, lit ----
                E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); NA.zeit(22.75)")
                lib.settle_light(pg)
                n = 0
                nur = [d for d in nur if not d['hoch']]
                for d in nur:
                    if not ({'licht', 'feuer'} & set(d['nutzen'])):
                        continue
                    iid = E(f"NA.setz('{d['id']}', {X}, {Y}, 200)")
                    warte(f"(() => {{ const i = GGINNEN.info({iid}); return i && i.da === 1; }})()", 40)
                    m = d['mass']
                    fuss(X, Y - m[2] / 2 - 1.6)
                    steps(9)
                    E(f"for (const l of GGNUTZEN.lampen({iid})) GGNUTZEN.schalte(l.key, true); for (const [k, q] of GGFEUER.Q) if (q.id === {iid} && !q.brennt) {{ GGFEUER.einlegen(k); GGFEUER.anzuenden(k); }}")
                    steps(14)
                    if E('GGSCHEIN.S.n') > 0:
                        n += 1
                    rad = math.hypot(m[0], m[1], m[2]) / 2
                    bild('l_' + d['id'], X, Y, GZ + m[1] * 0.48, 232, 14 if m[1] > 0.5 else 26, rad / math.sin(math.radians(17)) * 1.15 + 0.2, 34)
                    E(f"GBAU.remove({iid})")
                    steps(3)
                ck('every lamp and every fire shows its flame or its glow', n == sum(1 for d in nur if {'licht', 'feuer'} & set(d['nutzen'])), n)
        except Exception as ex:
            import traceback
            traceback.print_exc()
            ck('the test ran to its end', False, repr(ex)[:300])
            try:
                lib.shot(pg, OUT, 'x_fehler')
            except Exception:
                pass
        ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))


main()
sys.exit(ck.done())

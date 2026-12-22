# lage (22.12.2026): the pavilion and the old garage turned to their real place (?lage=echt) behave as they do in the drawing: the page is loaded
# twice, without and with the turn, and the same things are measured in the drawing's own coordinates (LAGE.nach on the way in, LAGE.zurueck on the
# way out) – walks through rooms, doors, stairs, ladders and hatches in both variants, rays from inside and outside to every wall and piece of
# furniture, lamps, furniture of the planner, the garage's leaves and mower. Both must give the same numbers. Pictures of both: out/lage_pavillon.
#   bash tools/browser_lock.sh python3 viz3/test/lage_pavillon.py <port> [bild] [query, e.g. nogeo=1]
# (bild: pictures of the turned one after the numbers, bildalt: of both – each takes some 20 s in SwiftShader)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; BILD = 'bild' in sys.argv or 'bildalt' in sys.argv; ALT = 'bildalt' in sys.argv; EXTRA = next((a for a in sys.argv[2:] if '=' in a), '')
out = lib.out('lage_pavillon'); ck = lib.Checks('lage_pavillon')
JS = r"""(() => { const L = window.LAGE, P = GAME.P, r3 = v => +v.toFixed(3); const T = window.LT = {};
  T.at = (x, y, z, yaw) => { const p = L.nach(x, y); P.mode = 'walk'; P.x = p[0]; P.y = p[1]; P.feet = z; P.vz = 0; P.yaw = L.az(yaw); P.pitch = 0; P.stance = 'stand'; };
  T.wo = () => { const p = L.zurueck(P.x, P.y); return [r3(p[0]), r3(p[1]), r3(P.feet)]; };
  T.geh = (sec, yaw) => { if (yaw != null) P.yaw = L.az(yaw); GAME.sim(1, 0, 0, sec); return T.wo(); };
  T.weg = (x, y, z, yaw, sec) => { T.at(x, y, z, yaw); return T.geh(sec); };
  T.wendel = (secs, r0) => { const SC = GEO.SC; for (let t = 0; t < secs; t += 0.05) { const q = L.zurueck(P.x, P.y), dx = q[0] - SC[0], dy = q[1] - SC[1], r = Math.hypot(dx, dy), phi = Math.atan2(dy, dx);
      const dir = phi + Math.PI / 2 + Math.max(-0.6, Math.min(0.6, (r - r0) * 1.5)); P.yaw = L.az(90 - dir * 180 / Math.PI); GAME.sim(1, 0, 0, 0.05); } return T.wo(); };
  T.boden = () => { const o = []; for (let x = -2; x <= 5.5; x += 0.5) for (let y = -1.5; y <= 5.5; y += 0.5) for (const z of [0, GEO.zF, GEO.zO, GEO.zD]) { const p = L.nach(x + 0.03, y + 0.07); o.push(r3(GAME.floorAt(p[0], p[1], z))); } return o; };
  T.strahlen = () => { GAME.scene.updateMatrixWorld(true); const c = L.nach(2, 2), M = []; const s = new THREE.Sphere(), rc = new THREE.Raycaster(), m = new THREE.Vector3(c[0], 3, -c[1]);
    GAME.scene.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || (o.isInstancedMesh && o.count > 900) || !o.geometry || !o.geometry.attributes.position) return; for (let a = o; a; a = a.parent) if (!a.visible) return; if (/^farb/.test(o.name || '')) return;
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (s.radius < 30 && s.center.distanceTo(m) < s.radius + 7) M.push(o); });
    const o = []; const von = [[2.2, 2.2, GEO.zF + 1.3], [1.2, 2.3, GEO.zO + 1.3], [2.6, 0.4, GEO.zD + 1.2], [8.5, 3.0, 1.6], [-4.5, -4.0, 3.0], [2, 9, 4.5]];
    for (const [x, y, z] of von) { const p = L.nach(x, y); for (let i = 0; i < 60; i++) { const h = 1 - 2 * (i + 0.5) / 60, r = Math.sqrt(1 - h * h), a = i * 2.39996; const q = L.nach(x + r * Math.cos(a), y + r * Math.sin(a));
        rc.set(new THREE.Vector3(p[0], z, -p[1]), new THREE.Vector3(q[0] - p[0], h, -(q[1] - p[1])).normalize()); rc.far = 14; const t = rc.intersectObjects(M, false)[0];
        if (!t) { o.push([99, '']); continue; } const w = L.zurueck(t.point.x, -t.point.z), innen = w[0] > -1.6 && w[0] < 7 && w[1] > -1.6 && w[1] < 5.5 && t.point.y > 0.03; o.push(innen ? [r3(t.distance), (t.object.material.name || t.object.material.type || '') + ''] : [98, '']); } }
    return { n: M.length, o }; };
  T.lampen = () => LIGHTS.map(l => { const w = new THREE.Vector3().setFromMatrixPosition(l.matrixWorld), p = L.zurueck(w.x, -w.z); return [r3(p[0]), r3(p[1]), r3(w.y)]; });
  T.moebel = () => (GLB_PLACED || []).filter(i => Math.hypot(...(q => [q[0] - 2, q[1] - 2])(L.zurueck(i.x, i.y))) < 6).map(i => { const p = L.zurueck(i.x, i.y), w = new THREE.Vector3(); let c = null; if (i.root) { i.root.updateWorldMatrix(true, true); new THREE.Box3().setFromObject(i.root).getCenter(w); const q = L.zurueck(w.x, -w.z); c = [r3(q[0]), r3(q[1])]; }
      return [i.key, r3(p[0]), r3(p[1]), r3(i.z), c && c[0], c && c[1], i.registered ? 1 : 0]; });
  T.tueren = () => Object.entries(DOORS).filter(([k, d]) => d.pos && Math.hypot(...(q => [q[0] - 2, q[1] - 2])(L.zurueck(d.pos[0], d.pos[1]))) < 6.5).map(([k, d]) => { const p = L.zurueck(d.pos[0], d.pos[1]); return [k, r3(p[0]), r3(p[1])]; });
  T.blick = (x, y, z, yaw, pitch, fov) => { const p = L.nach(x, y); GAME.view(p[0], p[1], z, L.az(yaw), pitch, fov || 66); };
})()"""
def messen(pg, echt):
    J = lambda js: pg.evaluate(js); R = {}
    pg.evaluate(JS); n = J('GAME.PHASES.length - 1'); G = J('window.GEO')
    J(f'GAME.setPhase({n})')
    for _ in range(4): J('GAME.step(0.05)')
    # doors stay still for the walks (figures would push the walker): only the model
    for v in ('B', 'A'):
        J(f"GAME.setVariant('{v}'); GAME.doorsAll(false)"); G = J('window.GEO'); w = {}
        zF, zO, zD = G['zF'], G['zO'], G['zD']; dy = sum(G['DOORY']) / 2
        W = lambda k, *a: w.__setitem__(k, J(f"LT.weg({','.join(str(q) for q in a)})"))
        if v == 'B':
            L1, L2 = G['LAD1'], G['LAD2']; x1 = (L1['x0'] + L1['x1']) / 2; x2 = (L2['x0'] + L2['x1']) / 2
            W('Haustür zu', 6.5, dy, 0, -90, 2.0); J("GAME.setDoorNow('eg', true)"); W('Haustür offen', 6.5, dy, 0, -90, 2.4)
            J("GAME.setDoorNow('hatch', true)"); W('Leiter hoch', x1, L1['y1'] + 0.35, zF, 180, 9.0); J("GAME.setDoorNow('hatch', false)"); W('Luke zu', x1, 1.0, zO, 0, 1.0); W('Leiter unter der Luke', x1, L1['y1'] + 0.35, zF, 180, 9.0)
            J("GAME.setDoorNow('roofhatch', true)"); W('Dachleiter hoch', x2, L2['y0'] - 0.35, zO, 0, 11.0); W('Dachluke offen, Deckel', 5.4, 3.1, zD, -90, 1.5); J("GAME.setDoorNow('roofhatch', false)"); W('über die Dachluke', 4.2, 4.4, zD, 180, 1.5)
            w['Luken nah'] = J(f"(() => {{ LT.at({x1}, 0.1, {zO}, 0); const a = GAME.nearDoor(); LT.at({x2}, 4.2, {zD}, 0); return [a, GAME.nearDoor()]; }})()")
        else:
            SC, PA = G['SC'], G['PASS']
            W('Turmtür zu', 8.0, dy, 0, -90, 2.0); J("GAME.setDoorNow('tower', true)"); W('Turmtür offen', 8.0, dy, 0, -90, 1.6); J("GAME.setDoorNow('eg', true)"); w['weiter'] = J("LT.geh(2.2)")
            J(f"LT.at({SC[0] + 0.45}, {PA['y0'] + 0.3}, {G['zT0']}, 180); LT.geh(0.5)"); w['Wendeltreppe'] = J("LT.wendel(9.0, 0.6)")
            J("GAME.setDoorNow('ogE', true)"); W('OG-Tür', SC[0] + 0.3, PA['y0'] + 0.35, zO, -90, 1.2); J(f"LT.at({SC[0] + 0.25}, {PA['y0'] - 0.25}, {zO}, -90)"); w['Wendeltreppe 2'] = J("LT.wendel(9.5, 0.6)")
            J("GAME.setDoorNow('box', true)"); W('Dachtür', SC[0] + 0.4, dy, zD, -90, 2.5)
        # (not between the chairs: furniture nobody moved keeps a wider box along the drawing's axes, turned ones have their real size – more room there)
        W('Ofen', 2.0, 2.9, zF, -60, 1.5); W('OG Nord', 1.0, 3.0, zO, 20, 3.0); W('OG Süd', 2.6, 2.6, zO, 200, 3.0)
        W('Dach West', 2.0, 3.4, zD, -90, 4.0); W('Dach Ost', 2.0, 4.2, zD, 90, 5.0); W('unter dem Haus außen', -3.0, 1.0, 0, 90, 3.0)
        w['Boden'] = J('LT.boden()'); w['Lampen'] = J('LT.lampen()'); w['Möbel'] = J('LT.moebel()'); w['Türen'] = J('LT.tueren()'); w['Strahlen'] = J('LT.strahlen()'); w['Einrichtung geändert'] = J("Object.keys(PLANNER.layoutState().moved).length")
        R[v] = w
    J("GAME.setVariant('B'); GAME.doorsAll(false); GAME.setPhase(0)")
    for _ in range(4): J('GAME.step(0.05)')
    g = {}
    g['zu'] = J("LT.weg(2.0, 7.0, 0, 180, 2.5)"); J("GPLAY.slide(GARAGE.leaves[0], 1, true); GPLAY.slide(GARAGE.leaves[1], 1, true)")
    for _ in range(30): J('GAME.step(0.05)')
    g['offen'] = J("LT.weg(1.4, 7.0, 0, 180, 2.5)"); g['innen Ost'] = J("LT.weg(1.6, 1.6, 0.15, 90, 2.0)"); g['außen West'] = J("LT.weg(-3.0, 2.0, 0, 90, 2.0)")
    g['Mäher'] = J("(() => { const p = LAGE.zurueck(GPLAY.M.x, GPLAY.M.y), h = GARAGE.home(0), q = LAGE.zurueck(h.petrol[0], h.petrol[1]), c = LAGE.zurueck(GPLAY.CANT.pos[0], GPLAY.CANT.pos[1]); return [p[0], p[1], ((GPLAY.M.az + LAGE.PHI) % 360 + 360) % 360, q[0], q[1], c[0], c[1]].map(v => +v.toFixed(2)); })()")
    g['drin'] = J("[[2, 2], [0.3, 0.3], [-0.4, 2], [3.7, 3.7]].map(p => GARAGE.inside(...LAGE.nach(...p)))"); g['Boden'] = J('LT.boden()'); g['Strahlen'] = J('LT.strahlen()')
    R['Garage'] = g
    return R
def bilder(pg, art):
    J = lambda js: pg.evaluate(js); n = J('GAME.PHASES.length - 1'); G = J('window.GEO'); zF, zO, zD = G['zF'], G['zO'], G['zD']
    J("GAME.setMode('day'); document.querySelectorAll('.ov').forEach(e => e.style.visibility = 'hidden')")
    J("LT.lampen()")
    for ph, L in ((0, (('garage', 'LT.blick(5.5, 9.5, 1.65, 205, -2)'), ('garage_innen', 'LT.blick(2.2, 3.6, 1.8, 190, -12, 80)'))), (14, (('aussen', 'LT.blick(9.5, -5.5, 2.4, -48, 6)'), ('rohbau_innen', f'LT.blick(3.2, 3.2, {zF + 1.5}, 225, -4, 80)'))),
                  (n, (('aussen_so', 'LT.blick(10.5, -5.5, 2.2, -50, 8)'), ('aussen_nw', 'LT.blick(-6.5, 9.0, 2.2, 130, 8)'), ('oben', 'LT.blick(2, 2.01, 22, 0, -89, 60)'), ('bibliothek', f'LT.blick(3.3, 3.08, {zF + 1.6}, 235, -8, 72)'), ('leiter', f'LT.blick(1.2, 2.9, {zF + 1.6}, 125, 2, 78)'), ('lounge', f'LT.blick(2.6, 2.3, {zO + 1.6}, -92, -6, 74)'), ('werkraum', f'LT.blick(0.2, 3.6, {zO + 1.6}, 130, -8, 78)'), ('dach', f'LT.blick(3.0, 4.6, {zD + 1.6}, 200, -14, 78)')))):
        J(f'GAME.setPhase({ph})')
        for _ in range(3): J('GAME.step(0.05)')
        for k, js in L:
            J(js); J('GAME.shot()'); lib.shot(pg, out, f'{art}_{ph:02d}_{k}', 0.9)
def gleich(a, b, eps):
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool): return abs(a - b) <= eps
    if isinstance(a, list) and isinstance(b, list): return len(a) == len(b) and all(gleich(x, y, eps) for x, y in zip(a, b))
    return a == b
def vergleichen(D):
    for teil in ('B', 'A', 'Garage'):
        A, E = D.get('alt', {}).get(teil), D.get('echt', {}).get(teil)
        if not A or not E: ck(f'{teil} gemessen', False); continue
        for k in A:
            a, e = A[k], E[k]
            if k == 'Strahlen':
                L = [(i, x, y) for i, (x, y) in enumerate(zip(a['o'], e['o'])) if x[0] < 90 or y[0] < 90]; bad = [q for q in L if abs(q[1][0] - q[2][0]) > 0.03]
                ck(f'{teil}: Strahlen auf Wände und Möbel gleich lang', len(bad) <= len(L) * 0.03, f"{len(L) - len(bad)} von {len(L)}, Netze {a['n']}/{e['n']}, anders {bad[:8]}")
            elif k in ('Boden', 'Möbel', 'Türen', 'Lampen'):
                bad = [(x, y) for x, y in zip(a, e) if not gleich(x, y, 0.02)]; ck(f'{teil}: {k} gleich', len(a) == len(e) and len(bad) == 0, f'{len(a)} Stück, anders {len(bad)}: {bad[:6]}')
            else: ck(f'{teil}: {k}', gleich(a, e, 0.12), f'{a} | {e}')
with lib.browser() as b:
    D = {}
    for art, q in (('alt', ''), ('echt', 'lage=echt')):
        errs = []; pg = lib.page(b, 900, 560, errs, tier='schnell'); lib.boot(pg, port, '?' + '&'.join(x for x in (q, EXTRA) if x))
        time.sleep(3); t0 = time.time()
        try: D[art] = messen(pg, art == 'echt')
        except Exception as e: print('Abbruch', art, repr(e)[:600], flush=True)
        print(art, 'gemessen', round(time.time() - t0), 's', flush=True); json.dump(D, open(os.path.join(out, 'messung.json'), 'w'))
        if art == 'echt': vergleichen(D)
        if BILD and (ALT or art == 'echt'): bilder(pg, art)
        print(art, 'errors', [e for e in errs if '404' not in e][:6], flush=True)
        if art == 'echt': ck.errors(errs)
        pg.close()
ck.done()

# V25 maschinen (Falko, 23.12.2026: „Detailverliebtheit ist wirklich enorm wichtig“; „die Blockbandsäge … würde ich gern individuell einstellen können, so wie
# alle anderen Geräte“): the machines of gbau/gb_mehr_werkstatt.js in the garden of today (?modus=garten, phase 0), set as a visitor sets them.
#   stehen     (default) every machine alone on the lawn: on the shelf, inside its box, few triangles, few meshes, a picture from near (t_…) and one from very near (n_…)
#   werkstatt  a whole workshop side by side: draw calls and triangles with it and without it, pictures from far, at eye level, in the evening (w_…)
#   halle      a workshop under its own roof: chips lie on the floor there, every machine stands on the floor; pictures into it and in it (h_…)
#   fenster    the shelf, the properties of a machine (its data, its lacquer), the duct on the hand, watching it being set up (u_…)
#   nur=a+b    only these machines;   saege   the band sawmill in its lengths and stands (s_…)
# Pictures in out/v25_maschinen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9212 --serve v25_maschinen[:werkstatt]
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = sys.argv[2] if len(sys.argv) > 2 else ''
OUT = lib.out('v25_maschinen')
ck = lib.Checks('v25_maschinen')
W, H = 1100, 700

HELF = """window.MA = {
  // the front of the machine looks to the compass direction `front`
  setz(id, x, y, front, o) { const r1 = v => Math.round(v * 10) / 10; return GBAU.add(id, r1(x), r1(y), { az: (((Math.round(front) + 90) % 360) + 360) % 360, o: o || {} }); },
  // the freest spot of the lawn: far from buildings, trees, the brook and the boundary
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
  info(id) { const L = GB3D.LIVE.get(id), M = []; let tris = 0; L.group.traverse(m => { if (m.isMesh && m.userData.gbau) { const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n; M.push((m.material.name || m.material.type) + ' ' + n + (m.castShadow ? ' S' : '')); } });
    const b = new THREE.Box3(); L.group.traverse(m => { if (m.isMesh && m.userData.gbau && !/klar/.test(m.material.name || '')) b.expandByObject(m); }); const s = b.getSize(new THREE.Vector3());
    return { tris, M, gross: [s.x, s.y, s.z].map(v => +v.toFixed(2)), h: +L.B.o.h, name: L.B.facts.name, echt: L.group.children.filter(c => c.userData && c.userData.echt).length }; },
  // everything one picture draws, all passes and the shadow map
  zahl() { GAME.step(0.02); const R = GAME.R.info; R.autoReset = false; R.reset(); DIRTY.shadow = true; DIRTY.frame = true; GAME.shot(); const q = { calls: R.render.calls, tris: R.render.triangles, progs: (R.programs || []).length }; R.autoReset = true; return q; },
}; 0"""

# the whole workshop: (type, x, y, front looks to 0 … 360 as turned from the row, choices)
REIHE = [
    ('ws-kragarm', -5.2, -2.6, 0, {'l': 3}),
    ('ws-kappsaege', -1.4, -2.7, 0, {'links': 2, 'rechts': 1}),
    ('ws-bandsaege', 1.6, -2.6, 0, {'rolle': 50}),
    ('ws-absaugung', 3.2, -2.8, 0, {}),
    ('ws-hobel', 5.4, -2.5, 0, {}),
    ('ws-tischkreissaege', -3.6, 1.2, 180, {}),
    ('ws-leimtisch', -0.8, 1.6, 180, {'zwingen': 6, 'l': 2}),
    ('ws-trommelschleifer', 2.0, 1.4, 180, {}),
    ('ws-hobelbank', 4.6, 1.7, 180, {}),
    ('ws-trockenregal', 6.8, 1.6, 180, {}),
    ('ws-packtisch', 6.9, -0.6, 270, {}),
    ('ws-kompressor', -5.9, 1.3, 180, {}),
    # the duct over their heads: from the extractor to the table saw (its points in the row's own frame, round the middle of its box)
    ('ws-rohr', -0.5, 0.1, 0, {'f': {'p': [[3.1, -2.2], [3.1, 2.2], [-3.1, 2.2]], 'b': 0.16}}),
]

# in a hall of 9 × 5 m (werkschuppen, natur-werkstatt) or, where that is not there yet, in a plain house of 6 × 5 m: (type, x, y, turned, choices)
HALLE = [
    ('ws-kragarm', 2.75, -1.95, 0, {'l': 3}),
    ('ws-kappsaege', -1.2, -1.95, 0, {'links': 1, 'rechts': 1}),
    ('ws-absaugung', -3.7, -1.85, 0, {}),
    ('ws-tischkreissaege', -1.9, 0.55, 0, {}),
    ('ws-trommelschleifer', 0.8, 0.45, 0, {}),
    ('ws-leimtisch', 3.2, 0.7, 90, {'l': 1.6, 'zwingen': 6}),
    ('ws-packtisch', -3.95, 0.7, 270, {'l': 1.6}),
    ('ws-rohr', -1.45, -0.55, 0, {'dn': '125', 'h': 2.1, 'f': {'p': [[-1.55, -0.55], [-1.55, 0.55], [1.55, 0.55]], 'b': 0.16}}),
]
HAUS = [
    ('ws-kappsaege', 0.3, -1.8, 0, {'links': 1, 'rechts': 1}),
    ('ws-absaugung', -2.35, -1.7, 0, {'groesse': 1}),
    ('ws-tischkreissaege', -1.1, 0.6, 0, {'breit': 0}),
    ('ws-hobelbank', 1.7, 0.7, 90, {'l': 1.5}),
]


def fenster():
    with lib.browser() as b:
        errs = []
        pg = lib.page(b, 1280, 631, errs, tier=os.environ.get('TIER', 'mittel'))
        pg.set_default_timeout(120000)
        lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
        E = pg.evaluate
        J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

        def settle(n=4, dt=0.05):
            for _ in range(n):
                E(f"GAME.step({dt})")
            for _ in range(2):
                E("new Promise(r => requestAnimationFrame(() => r()))")

        def bild(name):
            settle(3)
            time.sleep(0.4)
            settle(1)
            lib.page_shot(pg, OUT, name)

        def teil(name, fn):
            """one part of the way through the windows: if it breaks off, the next ones are still looked at"""
            try:
                fn()
            except Exception as ex:
                import traceback

                traceback.print_exc()
                ck(name + ': the test ran to its end', False, repr(ex)[:300])
                try:
                    lib.page_shot(pg, OUT, 'x_' + name)
                except Exception:
                    pass

        S = {}

        def regal():
            E("localStorage.removeItem('pav-gbau-v1')")
            E("KERN.scenario('gartenbau').run()")
            settle(10)
            E(HELF)
            E("MA.zeit(14.6); CLOCK.setRate && CLOCK.setRate('stop')")
            lib.settle_light(pg)
            settle(4)
            # ---- the shelf: search in everyday words, all of the workshop side by side
            E("GG.bibliothek.zeige('technik')")
            settle(4)
            bild('u_regal')
            E("GG.bibliothek.suche('absauganlage')")
            settle(3)
            q = J("[...document.querySelectorAll('#ggbib .gg-card')].slice(0, 6).map(e => e.textContent)")
            ck('the search knows „Absauganlage“', any('Absaugung' in t for t in q), json.dumps(q, ensure_ascii=False))
            E("GG.bibliothek.suche('')")
            # ---- chosen: its data, its choices, no measures to type
            C = J("MA.frei()")
            i = E(f"MA.setz('ws-tischkreissaege', {C[0]}, {C[1]}, 176, {{}})")
            S.update(C=C, i=i)
            E("GG.ansicht('vogel')")
            settle(10)
            E(f"GG.waehle('bau', {i})")
            E(f"MA.blick({C[0]}, {C[1]}, (KERN.ground({C[0]}, {C[1]}) || 0) + 0.6, 200, 26, 4.4, 44)")
            settle(6)
            t = E("(document.getElementById('ggeig') || {}).textContent || ''")
            ck('its window says what it draws, needs, weighs and costs, and offers its choices', all(k in t for k in ('2,1 kW', '620 m³/h', '145 kg', 'Bauart', 'Verbreiterung', 'Resedagrün')) and 'Maße' not in t, t[:700])
            bild('u_eigenschaften')
            n = E("(() => { const b = [...document.querySelectorAll('#ggeig button')].find(e => e.textContent.trim() === 'Resedagrün'); if (!b) return 'kein Knopf'; b.click(); return ''; })()")
            settle(6)
            o = J(f"GBAU.state.items.find(q => q.id === {i}).o")
            ck('one click and it wears another lacquer', n == '' and o.get('lack') == 'gruen', json.dumps([n, o]))
            bild('u_gruen')

        def rohr():
            # ---- the duct is drawn: its card takes the pencil
            C = S['C']
            E("GBAU.arm('ws-rohr')")
            settle(2)
            ck('the card of the duct begins to draw', E("window.GGZEICHNEN && GGZEICHNEN.S.typ") == 'ws-rohr', E("window.GGZEICHNEN && GGZEICHNEN.S.typ"))
            E("GGZEICHNEN.legWeg && GGZEICHNEN.legWeg()")
            r = E(f"GGZEICHNEN.neu('ws-rohr', [[{C[0] - 3}, {C[1] - 1.6}], [{C[0] + 0.4}, {C[1] - 1.6}], [{C[0] + 0.4}, {C[1] + 1.4}]], {{}}, {{ b: 0.16 }})")
            settle(6)
            v = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {r}), L = GB3D.LIVE.get({r}); return {{ p: L.B.o.f.p, teile: L.B.parts.map(p => p.bt), lang: L.B.facts.lang }}; }})()")
            ck('drawn from point to point: corners stay corners, two gates', len(v['p']) == 3 and all(q[2] == 1 for q in v['p']) and 'Schieber' in v['teile'] and abs(v['lang'] - 6.4) < 0.3, json.dumps(v))
            bild('u_rohr')

        def zu_fuss():
            # ---- on foot before it: the button offers to switch it on, the blade turns and runs on
            i = S['i']
            E("GG.ansicht('fuss')")
            settle(12)
            E("MODLAUF.sammle()")
            fehlt = J("Object.entries(MODLAUF.ART).flatMap(([id, A]) => { const T = GBKAT.typ(id), N = new Set(GBBAU.build(id, {}).parts.filter(p => p.m.startsWith('vsb:')).map(p => p.m.split(':')[1])); return [...(T && T.masch ? [] : [id]), ...Object.keys(A.los).filter(l => !N.has(l)).map(l => id + ' ' + l), ...[...N].filter(l => !A.los[l] && l !== 'schlitten').map(l => id + ' still ' + l)]; })")
            ck('every piece that can move has its movement, every movement its piece', not fehlt, json.dumps(fehlt))
            E(f"(() => {{ const Z = MODLAUF.S.da.get({i}), [x, y] = GB3D.toSite(Z.L.r, Z.op[0], Z.op[1] + 0.35), z = KERN.ground(x, y) || 0; GAME.P.x = x; GAME.P.y = y; GAME.view(x, y, z + 1.65, (Math.atan2(Z.L.it.x - x, Z.L.it.y - y) * 180 / Math.PI + 360) % 360, -32, 62); }})()")
            settle(6)
            a = J("KERN.acts().filter(a => String(a.id).startsWith('maschine:')).map(a => a.label())")
            ck('before the saw the button says „Einschalten · Tischkreissäge“', 'Einschalten · Tischkreissäge' in a, json.dumps(a, ensure_ascii=False))
            q0 = J(f"GB3D.LIVE.get({i}).group.children.filter(m => m.userData.vsb).map(m => m.quaternion.toArray())")
            E(f"MODLAUF.schalte({i}, true)")
            for _ in range(30):
                E("GAME.step(0.05)")
            q1 = J(f"GB3D.LIVE.get({i}).group.children.filter(m => m.userData.vsb).map(m => m.quaternion.toArray())")
            um = J(f"(() => {{ const m = GB3D.LIVE.get({i}).group.children.find(m => m.userData.vsb), b = new THREE.Box3().setFromObject(m), g = GB3D.LIVE.get({i}).group, c = g.worldToLocal(b.getCenter(new THREE.Vector3())), c0 = m.geometry.boundingBox.getCenter(new THREE.Vector3()); return c.distanceTo(c0); }})()")
            ck('switched on the blade turns, round its own middle', len(q0) >= 1 and q0 != q1 and um < 0.02, json.dumps([q0, q1, um]))
            bild('u_zu_fuss')
            E(f"MODLAUF.schalte({i}, false)")
            for _ in range(100):
                E("GAME.step(0.05)")
            ck('switched off it runs out and rests', J("MODLAUF.S.an") == 0, E("MODLAUF.S.an"))

        def zuschauen():
            i = S['i']
            E("GG.ansicht('vogel')")
            settle(12)
            # ---- watched while it is set up
            an = E(f"GGSCHAU.starte({i}, {{ art: 'zuschauen', schritt: 2 }}) !== false && GGSCHAU.an")
            lib.until(pg, "GGSCHAU.an && GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da())", 90)
            settle(4)
            s = J("({ n: GGSCHAU.B.N, teile: GGSCHAU.B.W.teile.map(t => t.name), titel: GGSCHAU.B.W.schritte.map(q => q.titel) })")
            ck('it can be watched: at least five steps with its own pieces', bool(an) and s['n'] >= 5 and 'Sägeblatt' in s['teile'], json.dumps(s, ensure_ascii=False))
            for k, name in ((2, 'u_schau_tisch'), (3, 'u_schau_blatt')):
                E(f"(() => {{ const B = GGSCHAU.B; B.zu({k}); B.spiel(true); B.springe && B.springe(); }})()")
                for _ in range(45):
                    E("GAME.step(0.1)")
                bild(name)
            E("GGSCHAU.ende()")
            settle(4)

        for name, fn in (('regal', regal), ('rohr', rohr), ('zu_fuss', zu_fuss), ('zuschauen', zuschauen)):
            teil(name, fn)
        ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))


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

        def karte():
            """the map of where grass grows is worked out a few milliseconds a frame after every change: here at once"""
            E("(() => { let n = 0; while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && n < 20000) { BWKARTE.tick(); n++; } return n; })()")

        def bild(name, x, y, z, von, el, r, fov=40):
            karte()
            for _ in range(2):
                E(f"MA.blick({x}, {y}, {z}, {von}, {el}, {r}, {fov})")
                steps(1, 0.04)
            E(f"MA.blick({x}, {y}, {z}, {von}, {el}, {r}, {fov})")
            lib.shot(pg, OUT, name)

        try:
            E("localStorage.removeItem('pav-gbau-v1')")
            steps(10)
            time.sleep(1.0)
            E(HELF)
            E("document.querySelectorAll('.ov,#doorbtn,#act2,#joy,header,#ppanel,#talkbtn,#npcsub,#toast').forEach(e => e.style.visibility = 'hidden'); window.GGZONEN && GGZONEN.schalte && GGZONEN.schalte(false)")
            E("MA.zeit(14.6); CLOCK.setRate && CLOCK.setRate('stop')")
            lib.settle_light(pg)
            E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); GAME.setView3 && GAME.setView3(false)")
            steps(4)
            T = J("GBKAT.TYPEN.filter(t => t.gruppe === 'Werkstatt' && t.id.startsWith('ws-')).map(t => ({ id: t.id, name: t.name, w: t.def.w, d: t.def.d, h: t.def.h, karte: !t.ohneKarte }))")
            C = J("MA.frei()")
            X, Y = C[0], C[1]
            GZ = E(f"KERN.ground({X}, {Y}) || 0")
            print('the freest spot', C, 'ground', GZ, '· machines', len(T), '· phase', E('window.PHASE'), flush=True)

            def nah(t, name, von, o=None, x=X, y=Y):
                """a machine alone: from a few steps away, then from a metre and a half"""
                iid = E(f"MA.setz('{t['id']}', {x}, {y}, {von - 24}, {json.dumps(o or {})})")
                steps(6)
                r = J(f"MA.info({iid})")
                w, d, h = r['gross'][0], r['gross'][2], r['gross'][1]
                gz = E(f"KERN.ground({x}, {y}) || 0")
                rad = math.hypot(max(w, d), h) / 2
                bild('t_' + name, x, y, gz + h * 0.46, von, 17, rad / math.sin(math.radians(20)) * 0.98 + 0.3)
                bild('n_' + name, x, y, gz + min(1.0, h * 0.62), von + 10, 24, max(1.7, rad * 1.15), 44)
                return iid, r

            if ARG == 'saege':
                t = next(q for q in T if q['id'] == 'ws-blockbandsaege')
                for name, o in (('kurz', {'l': 2.5, 'durch': 50}), ('vier', {'l': 4}), ('heute', {'l': 7}), ('fuesse', {'l': 5.5, 'stand': 'fuesse', 'antrieb': 'strom'}), ('wagen', {'l': 5, 'stand': 'fahrgestell', 'durch': 90})):
                    iid, r = nah(t, 'saege_' + name, 200, o)
                    print('SAEGE', name, json.dumps(r, ensure_ascii=False), flush=True)
                    ck('the sawmill ' + name + ' stands with few triangles', r['tris'] <= 12200, r['tris'])
                    E(f"GBAU.remove({iid})")
            elif ARG == 'halle':
                A = 200
                a = math.radians(A)
                neu = E("!!GBKAT.typ('werkschuppen')")
                h = E(f"MA.setz('werkschuppen', {X}, {Y}, {A}, {{ w: 9, d: 5, h: 2.6, zu: 'drei', licht: 'halb', boden: 'platten' }})" if neu else f"MA.setz('pulthaus', {X}, {Y}, {A}, {{ w: 6, d: 5, h: 2.6, innen: 'leer', fenster: 'zwei' }})")
                steps(6)
                # (the two planting holes and the young trees of today move aside, as the adviser offers it)
                for _ in range(3):
                    weg = J(f"GBPLATZ.raeumen({h})")
                    steps(4)
                    if not weg:
                        break
                    print('CLEARED', weg['text'], flush=True)
                davor = J(f"(() => {{ const L = GB3D.LIVE.get({h}), f = L.B.foot, R = L.r; return GBBEST.dinge().filter(d => {{ if (!d || d.weg || d.fehlt || !d.r || d.r.hx > 4 || d.r.hy > 4) return false; const x = d.r.c[0] - R.cx, y = d.r.c[1] - R.cy, u = x * R.c + y * R.s, v = y * R.c - x * R.s; return Math.abs(u) < f.hx && v > f.hy + f.ver && v < f.hy + f.ver + 3; }}).map(d => d.name); }})()")
                ck('what stood in the way is not put before the open side of the hall', not davor, json.dumps(davor, ensure_ascii=False))
                ids = []
                for typ, dx, dy, fr, o in (HALLE if neu else HAUS):
                    x = X + dx * math.cos(a) + dy * math.sin(a)
                    y = Y - dx * math.sin(a) + dy * math.cos(a)
                    ids.append(E(f"MA.setz('{typ}', {x}, {y}, {A + fr}, {json.dumps(o)})"))
                drau = E(f"MA.setz('ws-hobel', {X + 7.5 * math.cos(a)}, {Y - 7.5 * math.sin(a)}, {A}, {{}})")
                steps(12)
                r = J(f"[...{json.dumps(ids)}, {drau}].map(i => {{ const L = GB3D.LIVE.get(i), it = GBAU.state.items.find(q => q.id === i); return [it.typ, !!(it.o && it.o.spaene), +(L.group.position.y - (KERN.ground(it.x, it.y) || 0)).toFixed(3)]; }})")
                # the top of the hall's own floor over the lawn
                boden = J(f"(() => {{ const L = GB3D.LIVE.get({h}), P = L.B.parts.filter(p => /^(Bodenplatte|Gehwegplatte|Kiesboden)$/.test(p.bt) && p.a); return P.length ? L.group.position.y + Math.max(...P.map(p => p.a[5])) - ({GZ}) : null; }})()")
                print('HALL', 'werkschuppen' if neu else 'pulthaus', json.dumps(r), flush=True)
                ck('under the roof every machine lets its chips lie, on the lawn none', all(q[1] for q in r[:-1] if q[0] != 'ws-rohr') and not r[-1][1], json.dumps(r))
                ck('every machine stands on the floor, the one outside on the lawn', all((abs(q[2] - boden) < 0.004 if boden is not None else q[2] > 0.02) for q in r[:-1]) and abs(r[-1][2]) < 0.02, json.dumps([boden, r]))
                # (the afternoon sun comes in under the eave)
                E("MA.zeit(16.4)")
                lib.settle_light(pg)
                steps(3)
                bild('h_vorn', X, Y, GZ + 1.15, A - 10, 9, 7.4, 58)
                bild('h_innen', X - 0.6 * math.cos(a), Y + 0.6 * math.sin(a), GZ + 1.05, A - 44, 12, 3.4 if neu else 2.5, 76)
                bild('h_innen2', X + 1.2 * math.cos(a), Y - 1.2 * math.sin(a), GZ + 1.0, A + 46, 12, 3.2 if neu else 2.4, 76)
                bild('h_aussen', X, Y, GZ + 0.7, A - 6, 22, 13, 44)
                bild('h_saege', X - 1.9 * math.cos(a) + 0.55 * math.sin(a), Y + 1.9 * math.sin(a) + 0.55 * math.cos(a), GZ + 0.8, A - 22, 20, 2.6, 50)
                # the sheets off, as while one furnishes it (gg/gg_werkstatt.js)
                E(f"GB3D.LIVE.get({h}).group.traverse(m => {{ if (m.isMesh && (m.userData.dachhaut || {json.dumps(not neu)})) {{ m.visible = false; m.layers.mask = 0; }} }}); 0")
                steps(4)
                bild('h_ohne_dach', X, Y, GZ + 0.8, A + 12, 46, 9.5, 52)
            elif ARG != 'werkstatt':
                nur = ARG[4:].split('+') if ARG.startswith('nur=') else None
                v0 = J('MA.zahl()')
                print('BEFORE', json.dumps(v0), flush=True)
                schlecht, liste = [], {}
                for t in T:
                    if nur and t['id'] not in nur:
                        continue
                    iid, r = nah(t, t['id'][3:], 200)
                    liste[t['id']] = {'tris': r['tris'], 'M': r['M'], 'gross': r['gross']}
                    if r['tris'] > 12500 or len([m for m in r['M'] if 'mw' in m]) > 5 or r['name'] != t['name'] or not any(m.endswith('S') for m in r['M']):
                        schlecht.append([t['id'], r])
                    # it is as large as it says (chips on the floor and a cable may lie beside it)
                    if abs(r['gross'][1] - t['h']) > 0.32:
                        schlecht.append([t['id'], 'height', r['gross'], t['h']])
                    E(f"GBAU.remove({iid})")
                    steps(3)
                v1 = J('MA.zahl()')
                print('LISTE', json.dumps(liste, ensure_ascii=False), flush=True)
                print('AFTER', json.dumps(v1), flush=True)
                ck('every machine stands: its name, its size, few triangles, few meshes, a shadow', not schlecht, json.dumps(schlecht, ensure_ascii=False)[:1500])
                ck('all machines together brought at most three new programs', v1['progs'] - v0['progs'] <= 3, [v0['progs'], v1['progs']])
                ck('those with a model are on the shelf', all(t['karte'] for t in T if t['id'] in ('ws-blockbandsaege', 'ws-kappsaege', 'ws-tischkreissaege', 'ws-trommelschleifer', 'ws-absaugung', 'ws-leimtisch', 'ws-hobelbank')), [t['id'] for t in T if not t['karte']])
            else:
                ohne = J('MA.zahl()')
                A = 200  # the open side looks to the camera
                a = math.radians(A)
                ids = []
                for typ, dx, dy, fr, o in REIHE:
                    # dx along the row, dy towards the camera
                    x = X + dx * math.cos(a) + dy * math.sin(a)
                    y = Y - dx * math.sin(a) + dy * math.cos(a)
                    ids.append(E(f"MA.setz('{typ}', {x}, {y}, {A + fr}, {json.dumps(o)})"))
                steps(12)
                bild('w_weit', X, Y, GZ + 0.7, A, 24, 13.5, 46)
                mit = J('MA.zahl()')
                for i in ids:
                    E(f"GB3D.LIVE.get({i}) && (GB3D.LIVE.get({i}).group.visible = false)")
                steps(6)
                ohne2 = J('MA.zahl()')
                for i in ids:
                    E(f"GB3D.LIVE.get({i}) && (GB3D.LIVE.get({i}).group.visible = true)")
                steps(6)
                print('WORKSHOP', json.dumps({'ohne': ohne, 'mit': mit, 'ausgeblendet': ohne2, 'dinge': len(ids)}), flush=True)
                ck('a whole workshop costs few draw calls', 0 < mit['calls'] - ohne2['calls'] <= 90, [mit['calls'], ohne2['calls']])
                bild('w_links', X - 2.6 * math.cos(a), Y + 2.6 * math.sin(a), GZ + 0.8, A - 34, 10, 6.4, 52)
                bild('w_rechts', X + 3.0 * math.cos(a), Y - 3.0 * math.sin(a), GZ + 0.8, A + 32, 11, 6.4, 52)
                bild('w_oben', X, Y, GZ + 0.3, A, 58, 14, 46)
                E("MA.zeit(20.6)")
                lib.settle_light(pg)
                steps(4)
                bild('w_abend', X, Y, GZ + 0.8, A - 14, 12, 9.5, 50)
        except Exception as ex:
            import traceback

            traceback.print_exc()
            ck('the test ran to its end', False, repr(ex)[:300])
            try:
                lib.shot(pg, OUT, 'x_fehler')
            except Exception:
                pass
        ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))


(fenster if ARG == 'fenster' else main)()
sys.exit(ck.done())

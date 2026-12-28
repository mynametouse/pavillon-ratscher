#!/usr/bin/env python3
"""Falko's garden as one packet of the general planner (docs/BASIS.md: his garden is one of many; the format: docs/planer/paket.md, viz3/src/grund/grund_schema.js).

    bash tools/browser_lock.sh python3 viz3/extra/ratscher-paket/paket.py          → viz3/gaerten/ratscher.json   (needs viz3/dist and shapely; --port N, default 9371)

Everything is read from the running page as it stands without any draft (?lage=echt, today's garage), so the packet follows when something is put right there: the border, the buildings with
their outlines (gplan/gplan.js site()), the shape of their roofs measured on the 3D models themselves, from above, trees, fences with their gates, paths, the brook, the small things of today, the
neighbours' buildings, the ground. Nothing private: only what the public page shows anyway, no address, no parcel, the place to two decimals.
Fields the planner does not read yet are written all the same (docs/planer/paket.md, section 2): haus.modell with haus.stellung { x, y, az } (the building block's own middle and heading:
the outline alone does not say which side is the front), haus.teilVon, wasser.tiefe / .stand / .oben, dinge, start, teile.
"""
import json, math, os, subprocess, sys, time
import numpy as np
from shapely.geometry import LineString, Point, Polygon

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'viz3', 'test'))
import lib
ZIEL = os.path.join(ROOT, 'viz3', 'gaerten', 'ratscher.json')
PORT = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 9371
ORT = {'lat': 50.47, 'lon': 10.78, 'land': 'DE', 'bundesland': 'TH', 'hoehe': 400, 'zeitzone': 'Europe/Berlin'}
# what the site plan calls a tree → the planner's word (site.js kinds; „tree“ is a broadleaf nobody has named)
ART = {'willow': 'weide', 'alder': 'erle', 'apple': 'apfel', 'cherry': 'kirsche', 'spruce': 'fichte', 'birch': 'birke', 'oak': 'eiche', 'ash': 'esche', 'pine': 'kiefer', 'walnut': 'walnuss'}
FUNKTION = {'garage': 'garage', 'carport': 'carport', 'bungalow': 'wohnhaus', 'holzhaus': 'gartenhaus', 'greenhouse': 'gewaechshaus', 'washhouse': 'nebengebaeude', 'werkstatt': 'werkstatt'}

HOLE = r"""(() => {
  const S = GPLAN.site(), rund = v => Math.round(v * 1000) / 1000, weg = m => m.userData && (m.userData.geist || m.userData.unsichtbar);
  // the highest point of what is built over each cell of a grid: the roof, seen from above, measured from the ground there. Trees, grass and people are no roof: many of a kind, or with holes
  const NETZE = []; GAME.scene.updateMatrixWorld(true);
  GAME.scene.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.geometry.attributes.position || weg(m)) return;
    for (let q = m; q; q = q.parent) if (!q.visible) return;
    const S = [].concat(m.material); if (S.every(q => q.alphaTest > 0)) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const B = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); NETZE.push([m, B.min.x, B.max.x, -B.max.z, -B.min.z, B.max.y, m.matrixWorld.elements]);
  });
  const oben = (K, s) => {
    const nx = Math.ceil((K[1] - K[0]) / s) + 1, ny = Math.ceil((K[3] - K[2]) / s) + 1, z = new Float32Array(nx * ny).fill(-1), g = KERN.ground((K[0] + K[1]) / 2, (K[2] + K[3]) / 2);
    const p = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const [m, x0, x1, y0, y1, zo, e] of NETZE) {
      if (x1 < K[0] || x0 > K[1] || y1 < K[2] || y0 > K[3] || zo < g + 0.8) continue;
      const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count;
      for (let t = 0; t + 2 < n; t += 3) {
        for (let c = 0; c < 3; c++) { const v = I ? I.getX(t + c) : t + c, x = P.getX(v), y = P.getY(v), q = P.getZ(v); p[c][0] = e[0] * x + e[4] * y + e[8] * q + e[12]; p[c][1] = -(e[2] * x + e[6] * y + e[10] * q + e[14]); p[c][2] = e[1] * x + e[5] * y + e[9] * q + e[13] - g; }
        const [a, b, c] = p; if (Math.max(a[0], b[0], c[0]) < K[0] || Math.min(a[0], b[0], c[0]) > K[1] || Math.max(a[1], b[1], c[1]) < K[2] || Math.min(a[1], b[1], c[1]) > K[3]) continue;
        const i0 = Math.max(0, Math.ceil((Math.min(a[0], b[0], c[0]) - K[0]) / s)), i1 = Math.min(nx - 1, Math.floor((Math.max(a[0], b[0], c[0]) - K[0]) / s)),
          j0 = Math.max(0, Math.ceil((Math.min(a[1], b[1], c[1]) - K[2]) / s)), j1 = Math.min(ny - 1, Math.floor((Math.max(a[1], b[1], c[1]) - K[2]) / s)),
          d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (Math.abs(d) < 1e-9) continue;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = K[0] + i * s, y = K[2] + j * s, u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
          if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
          const h = u * a[2] + v * b[2] + (1 - u - v) * c[2]; if (h < 15 && h > z[j * nx + i]) z[j * nx + i] = h; // (the sky is a mesh, too)
        }
      }
    }
    return { K, s, nx, ny, z: [...z].map(rund) };
  };
  const kasten = F => [Math.min(...F.map(p => p[0])) - 0.3, Math.max(...F.map(p => p[0])) + 0.3, Math.min(...F.map(p => p[1])) - 0.3, Math.max(...F.map(p => p[1])) + 0.3];
  const ecken = r => { const a = r.az * Math.PI / 180, u = [Math.sin(a), Math.cos(a)], v = [Math.cos(a), -Math.sin(a)]; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [r.c[0] + v[0] * r.hx * i + u[0] * r.hy * j, r.c[1] + v[1] * r.hx * i + u[1] * r.hy * j]); };
  // (the workshop's ground in the site plan is the hall that is only planned: today it is the lean-to and the annex under one row of posts, WORKS.daecher())
  const rand = r => { const a = r.az * Math.PI / 180, u = [Math.sin(a), Math.cos(a)], v = [-Math.cos(a), Math.sin(a)]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [r.c[0] + u[0] * r.hx * i + v[0] * r.hy * j, r.c[1] + u[1] * r.hx * i + v[1] * r.hy * j]); };
  // where a building made by hand stands and how it is turned: its own middle and the heading of its own x (the long side as it is built) – the outline alone does not say which side is the front
  const steht = k => { const P = S.buildings.find(b => b.key === k).foot; if (k === 'garage') return [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2, (Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]) * 180 / Math.PI + 360) % 360]; // (BUILD.garage is where the plan moves it to)
    const B = BUILD[k], d = B && B.descs[0], [x, y] = d ? d.b.c : B.tf(B.pivot[0], B.pivot[1]); return [x, y, (((d ? d.b.az : 90 - B.da) % 360) + 360) % 360]; };
  const W0 = S.buildings.find(b => b.key === 'werkstatt'), bauten = S.buildings.filter(b => b.key !== 'werkstatt').concat(W0 ? WORKS.daecher().map(r => ({ key: 'werkstatt', name: W0.name, h: W0.h, foot: rand(r) })) : []);
  const D = [...HEUTE.keys()].map(k => HEUTE.get(k)).filter(q => q.r0);
  return JSON.stringify({
    grenze: S.boundary,
    bauten: bauten.map(b => ({ key: b.key, name: b.name, h: b.h, foot: b.foot, steht: steht(b.key), dach: oben(kasten(b.foot), 0.1) })),
    nachbarn: D.filter(q => q.key.startsWith('nb-')).map(q => ({ key: q.key, name: q.name, foot: ecken(q.r0), steht: [q.r0.c[0], q.r0.c[1], ((q.r0.az % 360) + 360) % 360], dach: oben(kasten(ecken(q.r0)), 0.15) })),
    dinge: D.filter(q => !q.key.startsWith('nb-')).map(q => ({ key: q.key, name: q.name, art: q.art, r: q.r0 })),
    baeume: SITE.trees.map((t, i) => [...GBLAGE.baum(t, i), t[5] == null ? null : t[5]]),
    zaeune: FENCES.map(f => ({ id: f.id, kind: f.kind, linie: f.pts, tor: f.gate, h: f.kind === 'wood' ? 1.0 : 1.25 })).concat(HEUTE.get('zaun') ? [(() => {
      // the chain-link fence along the field path, on the far side of the brook, with its double gate at the bridge (garden/garten_heute.js, „the fence along the field path“: the same line and measures)
      const T = STREAM, P = t => T.wpt(t, T.cOff(t) - T.WT - 0.08), t0 = 17.9, t1 = 44.1, L = []; for (let i = 0; i <= 30; i++) L.push(P(t0 + ((t1 - t0) * i) / 30));
      let tor = 0; for (let t = t0; t < T.TB; t += 0.05) { const a = P(t), b = P(Math.min(T.TB, t + 0.05)); tor += Math.hypot(b[0] - a[0], b[1] - a[1]); }
      return { id: 'feldweg', kind: 'mesh', linie: L, tor, torB: 3, h: 1.3 }; })()] : []),
    wege: S.paths, wegB: S.pathW,
    bach: (() => { const L = []; for (let t = STREAM.tLim[0]; t <= STREAM.tLim[1] + 1e-6; t += 2) L.push(STREAM.wpt(t, STREAM.cOff(t))); return L; })(),
    bachMass: { oben: STREAM.WT, tief: STREAM.D, wasser: STREAM.WW, spiegel: STREAM.WZ }, bruecke: S.bridge, feldweg: STREAM.AX, start: [GAME.P.x, GAME.P.y, GAME.P.yaw],
    boden: (() => { const F = (x0, y0, s, nx, ny) => { const z = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z.push(Math.round(KERN.ground(x0 + i * s, y0 + j * s) * 100)); return { x0, y0, schritt: s, nx, ny, z }; };
      const K = kasten(S.boundary), x0 = Math.floor(K[0] - 8), y0 = Math.floor(K[2] - 8); return Object.assign(F(x0, y0, 0.5, Math.ceil((K[1] + 16 - x0) / 0.5) + 1, Math.ceil((K[3] + 8 - y0) / 0.5) + 1), { fern: F(-300, -300, 5, 121, 121) }); })(),
  });
})()"""


r2 = lambda v: round(float(v), 2)
pkte = lambda L: [[r2(p[0]), r2(p[1])] for p in L]
stellung = lambda q: {'x': r2(q[0]), 'y': r2(q[1]), 'az': round(q[2] % 360, 1)}


def dachform(D, foot):
    """eaves, ridge, shape and the ridge's heading, fitted to the heights of the model over its own outline: level, one slope, or two that meet"""
    P = Polygon(foot).buffer(-0.12)
    x = D['K'][0] + np.arange(D['nx']) * D['s']; y = D['K'][2] + np.arange(D['ny']) * D['s']
    Z = np.array(D['z']).reshape(D['ny'], D['nx']); L = [(a, b, Z[j, i]) for j, b in enumerate(y) for i, a in enumerate(x) if Z[j, i] > 0.8 and P.contains(Point(a, b))]
    if len(L) < 20: return None
    L = np.array(L); L = L[L[:, 2] > np.median(L[:, 2]) - 1.5]     # (gutters, sills, a table under the roof's edge)
    if np.median(L[:, 2]) < 1.6 and Polygon(foot).area > 6: return None     # (no roof: what stands there is lower than a door)
    tief = float(np.percentile(L[:, 2], 3))
    f = np.array(foot); m = f.mean(0); e = [f[1] - f[0], f[2] - f[1]]; lang = 0 if np.hypot(*e[0]) >= np.hypot(*e[1]) else 1
    best = None
    U = [q / np.hypot(*q) for q in e]; hw = [np.hypot(*q) / 2 for q in e]; xy = L[:, :2] - m
    def pruef(name, A, rest):
        nonlocal best
        k, *_ = np.linalg.lstsq(A, L[:, 2], rcond=None); d = A @ k - L[:, 2]; g = np.abs(d) < max(0.12, 2.2 * np.median(np.abs(d))); k, *_ = np.linalg.lstsq(A[g], L[g, 2], rcond=None)
        err = float(np.median(np.abs(A @ k - L[:, 2]))) + rest['strafe']
        if best is None or err < best[0]: best = (err, name, k, rest)
    eins = np.ones(len(L)); u, v = xy @ U[0], xy @ U[1]
    pruef('flach', np.c_[eins], {'strafe': 0.03})
    pruef('pult', np.c_[eins, u, v], {'strafe': 0.012})
    for i, (q, w) in enumerate(((v, 0), (u, 1))):                    # the ridge runs along U[w]
        for o in np.linspace(-0.3, 0.3, 13) * hw[1 - w]: pruef('sattel', np.c_[eins, -np.abs(q - o)], {'strafe': 0.0, 'w': w, 'o': o})
    err, name, k, q = best; az = lambda d: round(math.degrees(math.atan2(d[0], d[1])) % 180, 1)
    if name == 'pult':
        steil = math.hypot(k[1], k[2]); hub = abs(k[1]) * hw[0] + abs(k[2]) * hw[1]
        if hub * 2 < 0.12: name = 'flach'
        else:
            fall = (U[0] * k[1] + U[1] * k[2]) / steil
            return {'dach': 'pult', 'traufe': r2(max(tief - 0.1, k[0] - hub)), 'first': r2(k[0] + hub), 'az': az([fall[1], -fall[0]]), 'hoch': round(math.degrees(math.atan2(fall[0], fall[1])) % 360, 1)}
    if name == 'sattel' and k[1] * hw[1 - q['w']] > 0.1:
        w = 1 - q['w']; return {'dach': 'sattel', 'traufe': r2(max(tief - 0.1, k[0] - k[1] * (hw[w] + abs(q['o'])))), 'first': r2(k[0]), 'az': az(U[q['w']])}
    h = float(np.median(L[:, 2])); return {'dach': 'flach', 'traufe': r2(h - 0.05), 'first': r2(h), 'az': az(U[lang])}


def main():
    if not os.path.exists(os.path.join(ROOT, 'viz3', 'dist', 'index.html')): sys.exit('viz3/dist is missing: python3 viz3/build.py --fast')
    s = subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'csp', 'cspserve.py'), str(PORT), os.path.join(ROOT, 'viz3', 'dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        with lib.browser() as b:
            pg = lib.page(b, 900, 600, [], tier='schnell'); lib.garten(pg, PORT, '?gg&lage=echt&modus=garten')
            for _ in range(300):
                if pg.evaluate("!!(window.GG && GG.on && GPLAN.ready && window.HEUTE)"): break
                pg.wait_for_timeout(150); pg.evaluate("GAME.step(0.05); 0")
            pg.evaluate("for (let i = 0; i < 20; i++) GAME.step(0.05); 0"); R = json.loads(pg.evaluate(HOLE))
    finally: s.terminate()

    grenze = Polygon(R['grenze']); innen = lambda p, d=0.3: grenze.buffer(d).contains(Point(p[0], p[1]))
    bestand, U, n = [], {'radius': 150, 'haeuser': [], 'baeume': [], 'wege': [], 'wasser': []}, {}
    for q in R['bauten']:
        n[q['key']] = i = n.get(q['key'], 0) + 1; D = dachform(q['dach'], q['foot'])
        h = {'id': q['key'] if i == 1 else f"{q['key']}-anbau{i - 1}", 'typ': 'haus', 'name': q['name'] if i == 1 else q['name'] + ', Anbau', 'funktion': FUNKTION.get(q['key'], 'nebengebaeude'),
             'grundriss': pkte(q['foot']), **(D or {'dach': 'unbekannt'})}
        h.update({'teilVon': q['key']} if i > 1 else {'modell': q['key'], 'stellung': stellung(q['steht'])})
        bestand.append(h)
    for q in R['nachbarn']:
        D = dachform(q['dach'], q['foot'])
        U['haeuser'].append({'id': q['key'], 'typ': 'haus', 'name': q['name'], 'grundriss': pkte(q['foot']), **(D or {'dach': 'unbekannt'}), 'modell': q['key'], 'stellung': stellung(q['steht'])})
    for i, t in enumerate(R['baeume']):
        x, y, r, h, art, phase = t[0], t[1], t[2], t[3], t[4], t[-1]
        if innen((x, y), 1.0): bestand.append({'id': f'baum{i + 1}', 'typ': 'baum', 'x': r2(x), 'y': r2(y), 'krone': r2(2 * r), 'hoehe': r2(h), **({'art': ART[art]} if art in ART else {})})
        else: U['baeume'].append([r2(x), r2(y), r2(2 * r), r2(h)] + ([ART[art]] if art in ART else []))
    for f in R['zaeune']:
        bestand.append({'id': 'zaun-' + f['id'], 'typ': 'zaun', 'linie': pkte(LineString(f['linie']).simplify(0.03).coords), 'hoehe': f['h'], 'breite': 0.05, 'art': 'maschendraht' if f['kind'] == 'mesh' else 'latten', **({'tor': r2(f['tor'])} if f['tor'] else {}), **({'tore': [{'bei': r2(f['tor']), 'b': f['torB'], 'art': 'doppelt'}]} if f.get('torB') else {})})
    for i, w in enumerate(R['wege']): bestand.append({'id': f'weg{i + 1}', 'typ': 'weg', 'linie': pkte(w), 'breite': R['wegB'], 'belag': 'erde'})
    m = R['bachMass']; b = LineString(R['bach']).simplify(0.08)
    bestand.append({'id': 'bach', 'typ': 'wasser', 'art': 'bach', 'linie': pkte(b.coords), 'breite': m['wasser'], 'oben': m['oben'], 'tiefe': m['tief'], 'stand': r2(m['tief'] + m['spiegel'])})
    B = np.array(R['bruecke']); bestand.append({'id': 'bruecke', 'typ': 'weg', 'umriss': pkte(B), 'belag': 'holz', 'art': 'bruecke'})
    U['wege'].append({'id': 'feldweg', 'typ': 'weg', 'linie': pkte(R['feldweg']), 'breite': 3, 'belag': 'erde'})
    dinge = []
    for q in R['dinge']:
        if q['key'] == 'zaun': continue       # (a fence: above)
        r = q['r']; a = math.radians(r['az']); u, v = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a))
        if q['key'] == 'terrasse':
            bestand.append({'id': 'terrasse', 'typ': 'flaeche', 'art': 'terrasse', 'name': q['name'], 'umriss': pkte([(r['c'][0] + v[0] * r['hx'] * i + u[0] * r['hy'] * j, r['c'][1] + v[1] * r['hx'] * i + u[1] * r['hy'] * j) for i, j in ((1, 1), (1, -1), (-1, -1), (-1, 1))])}); continue
        dinge.append({'id': q['key'], 'typ': 'ding', 'was': q['key'], 'art': q['art'], 'name': q['name'], 'x': r2(r['c'][0]), 'y': r2(r['c'][1]), 'az': round(r['az'] % 360, 1), 'b': r2(2 * r['hx']), 't': r2(2 * r['hy'])})
    P = {'v': 1, 'id': 'ratscher', 'name': 'Ratscher', 'ort': ORT, 'grenze': pkte(R['grenze']), 'gelaende': R['boden'], 'bestand': bestand, 'umgebung': U,
         'dinge': dinge, 'start': {'x': r2(R['start'][0]), 'y': r2(R['start'][1]), 'az': round(R['start'][2] % 360, 1)}, 'teile': ['werkstatt', 'dorf', 'pavillon', 'spiel'],
         'quellen': [{'was': 'Grenze, Häuser, Bäume, Zäune, Wege, Bach', 'von': 'eigene Aufnahme, aus dem Modell dieses Gartens gelesen', 'lizenz': 'eigene Daten', 'stand': time.strftime('%Y-%m-%d'), 'link': ''}]}
    os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
    zeile = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    with open(ZIEL, 'w', encoding='utf8') as f:       # (one thing a line, so that a change is to be seen in git)
        t = []
        for k, v in P.items():
            if isinstance(v, list) and v and isinstance(v[0], dict): t.append(f'"{k}":[\n  ' + ',\n  '.join(map(zeile, v)) + '\n ]')
            elif k == 'umgebung': t.append('"umgebung":{\n  ' + ',\n  '.join(f'"{a}":' + ('[\n   ' + ',\n   '.join(map(zeile, c)) + '\n  ]' if isinstance(c, list) else zeile(c)) for a, c in v.items()) + '\n }')
            else: t.append(f'"{k}":{zeile(v)}')
        f.write('{\n ' + ',\n '.join(t) + '\n}\n')
    js = f"import {{ GRUND as G }} from 'file://{ROOT}/viz3/src/grund/grund_schema.js'; import fs from 'fs'; const r = G.lies(fs.readFileSync('{ZIEL}', 'utf8')); console.log(JSON.stringify({{ fehler: r.fehler, hinweise: r.hinweise, flaeche: r.paket && Math.round(G.inhalt(r.paket.grenze)), bestand: r.paket && r.paket.bestand.length }}));"
    e = json.loads(subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout)
    print(os.path.relpath(ZIEL, ROOT), os.path.getsize(ZIEL) // 1000, 'kB', json.dumps(e, ensure_ascii=False))
    for h in [q for q in bestand if q['typ'] == 'haus'] + U['haeuser']: print(f"  {h['name']:34} {h['dach']:9} Traufe {h.get('traufe', '–')} First {h.get('first', '–')} az {h.get('az', '–')}")
    return 1 if e['fehler'] or e['hinweise'] else 0


if __name__ == '__main__': sys.exit(main())

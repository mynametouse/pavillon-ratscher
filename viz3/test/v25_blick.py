# v25-blick (23.12.2026): the garden outside, looked at like a photographer – the garden of today, ready-made gardens, a style garden, new houses and the devices of the
# supply, by day, in the evening and in the snow, near and far, at the garden's real place. The places stand in viz3/extra/natur-blick/views.json:
#   teil the part or parts it belongs to (tor: between the garden's gate and the brook)
#   g   what is laid out: '' the garden of today, a ready-made garden (GGFERTIG), 'stil:<id>' a style garden (GBIDEEN.erzeuge), 'bau:<types>' things set on the free lawn
#   p, z   the eye and what it looks at: [x, y, metres above the ground there] on the site · 'platz:<n>', 'weg:<share>' a garden's own place, its main path at a share of its
#   length · 'orbit:az,el,r[,x,y]' from above · 'bau:<i>' in the frame of thing i (p, z then x right, y out of the front, z up)
#   wer: [px, py] a dark pixel – whose is it? (into the log)
#       'pflanzen:<ids>' planned trees and shrubs ten years old; q: p, z are measured from plant q
#   js a line run in the page before the picture – it must come out true ·
#   f the vertical field of view · h the hour · j the season (sommer; winter: December without snow) · t the mood of the menu (GGSTIMMUNG: abend, lampen, schnee …)
# Pictures: out/v25_blick/<name>.jpg; each one's draw calls and triangles stand in the log and in out/v25_blick/kosten.json.
#   python3 viz3/test/run.py --serve v25_blick            (:heute, :gaerten, :bauten  one part)
import sys, os, json, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
TEILE = ['heute', 'gaerten', 'bauten', 'bluete', 'tor']
WAS = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else TEILE) if a in TEILE] or TEILE
OUT = lib.out('v25_blick')
ck = lib.Checks('v25_blick')
VIEWS = [v for v in json.load(open(os.path.join(lib.ROOT, 'viz3', 'extra', 'natur-blick', 'views.json'))) if set(v['teil'].split()) & set(WAS)]
T0 = time.time()
KOSTEN = {}
HELP = r"""window.VB = {
  zaehle() { const R = GAME.R, I = [0, 0], rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0;
      if (scene) { I[0]++; I[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : geometry.isInstancedBufferGeometry ? geometry.instanceCount : 1); }
      return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { calls: I[0], tris: I[1], programs: R.info.programs.filter(p => !p.pavAnkunft).length }; },
  // v26-blick: whose is this pixel? The meshes are hidden half by half: the half without which the picture changes most round (px, py) holds what one sees there
  wer(px, py, r = 2) { const R = GAME.R, gl = R.getContext(), k = R.getPixelRatio(), h = R.domElement.height, n = Math.max(2, Math.round(2 * r * k)), L = [], log = [];
    const lies = () => { const P = new Uint8Array(4 * n * n); GAME.shot(); gl.readPixels(Math.round(px * k - n / 2), Math.round(h - 1 - py * k - n / 2), n, n, gl.RGBA, gl.UNSIGNED_BYTE, P); return P; };
    const P0 = lies(), ohne = H => { const da = H.map(o => o.visible); H.forEach(o => (o.visible = false)); const P = lies(); H.forEach((o, i) => (o.visible = da[i])); let d = 0; for (let i = 0; i < P.length; i++) d += Math.abs(P[i] - P0[i]); return Math.round(d / (n * n)); };
    GAME.scene.traverseVisible(o => { if (o.isMesh && (o.layers.mask & 1)) L.push(o); }); let A = L;
    while (A.length > 1 && log.length < 14) { const m = A.length >> 1, a = ohne(A.slice(0, m)), b = ohne(A.slice(m)); log.push([A.length, a, b]); A = a >= b ? A.slice(0, m) : A.slice(m); }
    const o = A[0], w = []; for (let q = o; q && q !== GAME.scene; q = q.parent) w.push(q.name || q.type); const m = [].concat(o.material)[0], b = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox);
    return { name: w.join(' < '), stoff: (m && (m.name || (m.map && m.map.name))) || '', farbe: m && m.color && m.color.getHexString(), ecken: o.geometry.attributes.position.count, kasten: [...b.min.toArray(), ...b.max.toArray()].map(v => +v.toFixed(2)), ort: o.getWorldPosition(o.position.clone()).toArray().map(v => +v.toFixed(2)), P0: [...P0.slice(0, 3)], log }; },
  uhr(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + Math.round(h * 60); DN.update(true); return 0; },
  blick(p, z, f) { const g = (a, b) => { const q = KERN.ground(a, b); return Number.isFinite(q) ? q : 0; }, dx = z[0] - p[0], dy = z[1] - p[1], e = g(p[0], p[1]) + p[2], t = g(z[0], z[1]) + z[2];
    GAME.view(p[0], p[1], e, (Math.atan2(dx, dy) * 180) / Math.PI, (Math.atan2(t - e, Math.hypot(dx, dy)) * 180) / Math.PI, f); return 0; },
  bau(i, p, z, f) { const L = GB3D.LIVE.get(i), a = GB3D.toSite(L.r, p[0], p[1]), b = GB3D.toSite(L.r, z[0], z[1]), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    GAME.view(a[0], a[1], L.gz + p[2], (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI, (Math.atan2(z[2] - p[2], d) * 180) / Math.PI, f); return 0; },
  // the widest way of a draft, s of its length from the gate, and where it leads
  weg(s) { const W = GBAU.state.items.filter(it => it.typ === 'weg-frei' && it.o.f).map(it => ({ b: it.o.f.b, L: GBFORM.welt(it, GBFORM.kurve(it.o.f.p, false, 0.5)) })).sort((a, b) => b.b * GBFORM.laenge(b.L) - a.b * GBFORM.laenge(a.L))[0];
    if (!W) return null; const G = GBFORM.laenge(W.L), a = GBNATUR.bei(W.L, G * s).p, b = GBNATUR.bei(W.L, Math.min(G, G * s + 5)).p; return { x: a[0], y: a[1], yaw: (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI }; },
  // a free place on the lawn: r metres to every house, tree and thing
  frei(r) { const S = GPLAN.site(), T = (window.SITE.trees || []).map(GBLAGE.baum).filter(Boolean), inP = GBREGELN.inP; let best = null;
    for (let x = -14; x < 11; x += 1) for (let y = -22; y < 20; y += 1) { let ok = true;
      for (let i = -r; ok && i <= r; i += r / 2) for (let j = -r; ok && j <= r; j += r / 2) { const p = [x + i, y + j]; if (!inP(p, S.boundary) || S.buildings.some(b => b.foot && inP(p, b.foot))) ok = false; }
      if (!ok) continue; const d = Math.min(99, ...T.map(q => Math.hypot((q.x ?? q[0]) - x, (q.y ?? q[1]) - y))); if (!best || d > best[2]) best = [x, y, d]; } return best; },
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')

    def steps(n=6, dt=0.05):
        for _ in range(n): E(f'GAME.step({dt})')

    def raf(n=2):
        for _ in range(n): E('new Promise(r => requestAnimationFrame(() => r()))')

    def warte(js, s=150):
        t0 = time.time()
        while time.time() - t0 < s:
            if E(js): return round(time.time() - t0, 1)
            steps(2); raf(1); time.sleep(0.3)
        return None

    stand = {'g': None, 'h': None, 't': None, 'j': None, 'ids': []}

    def lege(g):
        if stand['g'] == g: return
        E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); GPLAN.plannedClear && GPLAN.plannedClear(); 0"); steps(4)
        stand['ids'] = []
        if g.startswith('bau:'):
            x, y, _ = J('VB.frei(5)') or (-5, -12, 0)
            L = g[4:].split('+')
            for i, q in enumerate(L):
                typ, _, az = q.partition('@')
                stand['ids'].append(E(f"GBAU.add('{typ}', {x + (i - (len(L) - 1) / 2) * 5.5}, {y}, {{ az: {az or 200}, o: {{}} }})"))
            E("GG.waehle && GG.waehle(null); GG.arm && GG.arm(null); 0"); steps(16); time.sleep(1.2); steps(24)
            print('     set', g, json.dumps([x, y, stand['ids']]), flush=True)
        elif g.startswith('pflanzen:'):  # v26-blick: planned trees and shrubs as they stand after ten years, in a row on the free lawn
            warte('GPLAN.ready', 90); x, y, _ = J('VB.frei(5)') or (-5, -12, 0); L = g[9:].split(',')
            stand['orte'] = [[round(x + (i - (len(L) - 1) / 2) * 5.5, 2), y] for i in range(len(L))]
            E(f"GPLAN.plannedSet({json.dumps([{'id': q, 'x': o[0], 'y': o[1]} for q, o in zip(L, stand['orte'])])}.map(e => ({{ ...e, jahr: GPLAN.year() - 10 }}))); 0"); steps(10); raf(3); time.sleep(0.8); steps(14)
        elif g.startswith('stil:'):
            E("GPLAN.loadData && GPLAN.loadData(); 0"); warte('GPLAN.ready', 90)
            E(f"GGIDEEN.zeige(GBIDEEN.erzeuge({{ gestalt: '{g[5:]}', seed: 2, organ: true, zeit: 60000 }}), {{ still: true, bleib: true }}); 0"); steps(10); raf(3); time.sleep(0.8); steps(14)
        elif g:
            warte('GPLAN.ready', 90); r = E(f"GGFERTIG.zeige('{g}').then(r => JSON.stringify(r))"); steps(10); raf(3); time.sleep(0.8); steps(14)
            print('     garden', g, r[:120] if r else r, flush=True)
        stand['g'] = g

    def licht(v):
        t, h, j = v.get('t', ''), v.get('h', 15.5), v.get('j', 'sommer')
        if (t, h, j) == (stand['t'], stand['h'], stand['j']): return
        if stand['t'] and t != stand['t']: E("GGSTIMMUNG.zurueck(); 0"); steps(4)
        if t: E(f"GGSTIMMUNG.waehle('{t}'); 0"); steps(6)
        else: E(f"GGSONNE.jahreszeit('{j}'); VB.uhr({h}); 0")
        steps(8); lib.settle_light(pg); steps(14)
        E('window.GGABEND && GGABEND.sofort && GGABEND.sofort(); 0'); steps(6)
        stand['t'], stand['h'], stand['j'] = t, h, j

    def bild(v):
        lege(v.get('g', '')); licht(v)
        p, z, f = v['p'], v.get('z'), v.get('f', 58)
        if isinstance(p, str) and p.startswith('orbit:'):
            a = [float(q) for q in p[6:].split(',')]
            E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(4)
            js = f'GAME.orbit({a[0]}, {a[1]}, {a[2]}, [{a[3] if len(a) > 3 else 0}, {a[4] if len(a) > 4 else -2}, 0.5])'
        elif isinstance(p, str) and p == 'start':
            js = "GGANSICHT.geh('vogel', { sofort: true, ganz: true })"
        else:
            if isinstance(p, str) and p.split(':')[0] in ('platz', 'weg'):
                a = J(f"{'GGFERTIG.platz' if p.startswith('platz') else 'VB.weg'}({p.split(':')[1]})")
                if not a: print('     no place', v['n'], flush=True); return
                E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {a['x']}, y: {a['y']}, yaw: {a['yaw']} }}); 0")
                js = f"GAME.view({a['x']}, {a['y']}, KERN.ground({a['x']}, {a['y']}) + {v.get('eye', 1.62)}, {a['yaw'] + v.get('dreh', 0)}, {v.get('neig', -8)}, {f})"
            elif v.get('q') is not None:  # beside planned plant q
                o = stand['orte'][v['q']]; p, z = [o[0] + p[0], o[1] + p[1], p[2]], [o[0] + z[0], o[1] + z[1], z[2]]
                E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p[0]}, y: {p[1]} }}); 0")
                js = f'VB.blick({json.dumps(p)}, {json.dumps(z)}, {f})'
            elif v.get('i') is not None:
                q = J(f"(() => {{ const L = GB3D.LIVE.get({stand['ids'][v['i']]}); return GB3D.toSite(L.r, {p[0]}, {p[1]}); }})()")
                E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {q[0]}, y: {q[1]} }}); 0")
                js = f"VB.bau({stand['ids'][v['i']]}, {json.dumps(p)}, {json.dumps(z)}, {f})"
            else:
                E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p[0]}, y: {p[1]} }}); 0")
                js = f'VB.blick({json.dumps(p)}, {json.dumps(z)}, {f})'
            E('GAME.setView3 && GAME.setView3(false); 0')
        if v.get('js'): ck(v['n'] + ': ' + v['js'][:90], bool(E(v['js'])), E("JSON.stringify(window.LAUBFALL && LAUBFALL.S)"))
        E(js + '; 0'); steps(22); time.sleep(0.4); E(js + '; 0'); steps(6); E(js + '; 0')  # (the maps of the lawn, the leaves of trees come within a second)
        if v.get('wer'): print('     dark at', v['wer'], json.dumps(J(f"VB.wer({v['wer'][0]}, {v['wer'][1]}, 1)")), flush=True)
        E("document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
        KOSTEN[v['n']] = k = J('VB.zaehle()')
        lib.shot(pg, OUT, v['n'], 0.9)
        print('shot', v['n'], json.dumps(k), round(time.time() - T0), 's', flush=True)

    try:
        E(HELP)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1'); 0")
        if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
        steps(12); lib.until(pg, "BWKARTE.site.px && BWBLUME.arten", 90); lib.settle_light(pg)
        n = 0
        for v in VIEWS:
            try: bild(v); n += 1
            except Exception as ex: traceback.print_exc(); ck(f"{v['n']}: taken", False, repr(ex)[:300])
        json.dump(KOSTEN, open(os.path.join(OUT, 'kosten.json'), 'w'), indent=1)
        ck('every picture taken', n == len(VIEWS), f'{n} of {len(VIEWS)}')
        ok, gl = lib.check_gl(pg)
        ck('no broken shader, at most 16 textures', ok, json.dumps([gl['maxFrag'], gl['maxVert'], gl['bad'], gl['broken']])[:600])
    except Exception as ex:
        traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
ck.errors(errs)
ck.done()

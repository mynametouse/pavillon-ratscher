# garten-buendel-schatten (16.12.2026, Block 3b „Zeichenaufrufe bündeln“): a cheaper sun shadow map in „Garten gestalten“
# (render/schatten_wahl.js, SCHATTENWAHL). In the browser as on the laptop's graphics (the renderer's name says „Intel UHD Graphics 620“:
# the tier has its own shadow map, the soft filter and the far tiles – see garten_echt.py), tier „mittel“ (argument: mittel | schnell):
#   - the sun's shadow pass with the change and without (SCHATTENWAHL.schalte, the same as ?nobuendelschatten) in the Vogelblick over
#     the whole garden (74 m) and close (30 m), in the plan (92 m) and on foot in the garden – calls and triangles, fewer with it
#   - the same picture: three shots per view (without, without again – the noise of the frame itself –, with); the mean absolute
#     difference of the pixels, where it differs (a box), at 13:00 and at 17:30 (long shadows; at 19:30 the test pictures showed
#     hardly any direct sun on the garden) – and the map itself, read back and compared texel for texel
#   - a planned bench dragged with the mouse in the Vogelblick: how many shadow maps were drawn, their calls and milliseconds, with and
#     without; the bench went along
#   - no new shader program; ?nobuendelschatten switches the whole change off
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9083 --serve garten_buendel_schatten
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TIER = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] in ('hoch', 'mittel', 'schnell') else 'mittel'
OUT = lib.out('garten_buendel_schatten' + ('' if TIER == 'mittel' else '_' + TIER))
ck = lib.Checks('garten_buendel_schatten')

GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGLRenderingContext); pat(window.WebGL2RenderingContext); })();"""

HELP = r"""window.BS = {
  c: { calls: 0, tris: 0 }, img: {}, map: {}, sm: { n: 0, ms: 0 },
  sun() { return GAME.scene.children.find(o => o.isDirectionalLight && o.castShadow); },
  // the draws of the sun's own shadow pass, counted (render/schatten_wahl.js hands on what it does not leave out); the passes timed
  hook() { if (BS.hooked) return; BS.hooked = true; const R = GAME.R, rbd = R.renderBufferDirect, SC = BS.sun().shadow.camera;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      if (camera === SC && !scene && !(group && group.count < 0)) { const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0;
        BS.c.calls++; BS.c.tris += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); }
      return rbd.call(this, camera, scene, geometry, material, object, group); };
    const sm = R.shadowMap, r0 = sm.render;
    sm.render = function (lights, scn, camera) { const due = sm.needsUpdate && lights.indexOf(BS.sun()) >= 0, t0 = performance.now();
      try { return r0.call(sm, lights, scn, camera); } finally { if (due) { BS.sm.n++; BS.sm.ms += performance.now() - t0; } } }; },
  // one picture with a new shadow map (with or without the change): its calls, and the pixels kept for the comparison
  pass(an, key) { BS.hook(); SCHATTENWAHL.schalte(an); if (an && SCHATTENWAHL.fertig) SCHATTENWAHL.fertig(); if (window.SCHATTEN && SCHATTEN.settle) SCHATTEN.settle();
    const ids = new Set(GAME.R.info.programs.map(p => p.id));
    BS.c.calls = BS.c.tris = 0; BS.sm.n = 0; BS.sm.ms = 0; GAME.R.shadowMap.needsUpdate = true; GAME.shot(); const ms = BS.sm.n ? +(BS.sm.ms / BS.sm.n).toFixed(2) : null;
    // programs this very frame compiled (name and the start of three's key: which material, which variant)
    // (three's key starts with the shader's id: 'depth' for the depth material of a shadow map, 'basic' for a MeshBasicMaterial)
    const neu = GAME.R.info.programs.filter(p => !ids.has(p.id)).map(p => String(p.cacheKey || '').split(',')[0] + ' ' + (p.name || '') + ' ' + String(p.cacheKey || '').slice(0, 400));
    const cv = document.querySelector('#stage canvas'), c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height;
    const g = c2.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0); BS.img[key] = g.getImageData(0, 0, c2.width, c2.height);
    const L = BS.sun().shadow, N = L.mapSize.x; if (L.map) { const buf = new Uint8Array(N * N * 4); GAME.R.readRenderTargetPixels(L.map, 0, 0, N, N, buf); BS.map[key] = buf; }
    return { calls: BS.c.calls, tris: BS.c.tris, ms, neu, programs: GAME.R.info.programs.length, geos: GAME.R.info.memory.geometries, half: L.camera.right,
      map: L.mapSize.x, W: SCHATTENWAHL.state().letzt, jpg: c2.toDataURL('image/jpeg', 0.9) }; },
  // the mean absolute difference of two pictures (0–255 over r, g, b), the share of pixels that differ visibly (> 24) and where they lie
  diff(a, b) { const A = BS.img[a].data, B = BS.img[b].data, w = BS.img[a].width, h = BS.img[a].height; let s = 0, n = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let i = 0, p = 0; i < A.length; i += 4, p++) { const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); s += d;
      if (d > 72) { n++; const x = p % w, y = (p / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    return { mean: +(s / (3 * w * h)).toFixed(3), visible: n, share: +(n / (w * h) * 100).toFixed(3), box: n ? [x0, y0, x1, y1] : null }; },
  // the sun's own map itself (its part of the atlas), texel by texel: how many differ, how many lost their caster (cleared: 255 × 4)
  mapdiff(a, b) { const A = BS.map[a], B = BS.map[b]; if (!A || !B) return null; const L = BS.sun().shadow, N = L.mapSize.x, tx = (L.camera.right - L.camera.left) / N;
    let d = 0, lost = 0, x0 = N, y0 = N, x1 = -1, y1 = -1;
    // (depth ≈ r/256 + g/256² + …: equal within 2/65536 of the depth range – a few mm; the bundles' nets are the same triangles,
    // their corners only computed in another order)
    for (let i = 0, p = 0; i < A.length; i += 4, p++) { if (Math.abs((A[i] * 256 + A[i + 1]) - (B[i] * 256 + B[i + 1])) <= 2) continue; d++;
      const ca = A[i] & A[i + 1] & A[i + 2] & A[i + 3], cb = B[i] & B[i + 1] & B[i + 2] & B[i + 3]; if (ca !== 255 && cb === 255) lost++;
      const x = p % N, y = (p / N) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { texel: +tx.toFixed(4), diff: d, lost, lostM2: +(lost * tx * tx).toFixed(3), box: d ? [x0, y0, x1, y1] : null }; },
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  it: id => { const i = GBAU.state.items.find(q => q.id === id); return i ? [i.x, i.y] : null; },
}"""

res = {'tier': TIER, 'views': {}, 'zug': {}}
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=TIER)
    pg.add_init_script(GPU)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def save(name, jpg):
        open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(jpg.split(',')[1]))

    def vergleich(key):
        """three shots: without, without again (the frame's own noise), with – the counts and the comparison"""
        # (compared is a garden at rest: a finished one comes up in steps since V26 – things rise, plants follow –, and what still moves is another map each
        # time. Without the change the map drawn twice must be the same texel for texel; it is waited for, half a minute at most)
        for versuch in range(12):
            a = J(f"BS.pass(false, 'a')")
            a2 = J(f"BS.pass(false, 'a2')")
            kr = J("BS.mapdiff('a', 'a2')")
            if kr and kr['diff'] == 0:
                break
            print('note still moving', key, versuch, json.dumps(kr), flush=True)
            steps(10)
            time.sleep(1.5)
        m = J(f"BS.pass(true, 'm')")
        save(key + '_ohne', a['jpg'])
        save(key + '_mit', m['jpg'])
        d = J("BS.diff('a', 'm')")
        d0 = J("BS.diff('a', 'a2')")
        kd = J("BS.mapdiff('a', 'm')")
        kd0 = J("BS.mapdiff('a', 'a2')")
        E("BS.map = {}; BS.img = {}; 0")
        v = {'ohne': {k: a[k] for k in ('calls', 'tris', 'ms', 'programs', 'geos', 'half', 'map')}, 'mit': {k: m[k] for k in ('calls', 'tris', 'ms', 'programs', 'geos')},
             'weg': m['W'], 'diff': d, 'rauschen': d0, 'karte': kd, 'karte0': kd0, 'programme': [a['programs'], a2['programs'], m['programs']],
             'neu': {'ohne': a['neu'], 'ohne2': a2['neu'], 'mit': m['neu']}}
        res['views'][key] = v
        print('view', key, json.dumps(v), flush=True)
        return v

    try:
        lib.garten(pg, port, '?gg&wetter=klar')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        st = J("({ tier: GAME.RENDER ? GAME.RENDER.tier : null, soft: !!(window.GLINFO && GLINFO.soft), map: BS.sun().shadow.mapSize.x, an: SCHATTENWAHL.state().an, kasten: [GBECHT.kasten(74), GBECHT.kasten(30)], schatten: window.SCHATTEN ? SCHATTEN.state().on : null })")
        print('stand', json.dumps(st), flush=True)
        ck(f'the tier „{TIER}“ drawn as on a graphics card (its own shadow map; the far tiles where the tier has them); the change is on',
           st['soft'] is False and st['map'] == {'hoch': 4096, 'mittel': 2048, 'schnell': 1024}[TIER] and st['an'] is True, json.dumps(st))
        hours = (13, 17.5)
        th = J("GBIDEEN.THEMEN.filter(t => t.stuecke.every(e => typeof GBIDEEN.STUECK[e[0]] === 'function')).map(t => t.id)")
        for hour in hours:
            E(f"if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {hour * 60}; DN.update(true)")
            lib.settle_light(pg)
            hh = str(hour).replace('.5', '30').replace('.0', '')
            if hour == hours[0]:
                # the garden of today (phase 0) from 74 m, as the measurement of the brief
                E("GAME.setPhase(0); GBAU.view('3d'); GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
                steps(3)
                E("GAME.orbit(205, 40, 74, [2, -5, 1])")
                steps(8)
                lib.settle_light(pg, 6)
                vergleich(f'heute_vogel74_{hh}')
                # an idea of 32 planned things and 4 plants („wellness“, seed 11 – viz3/test/aufrufe.py)
                idee = json.loads(E(f"GGIDEEN.neu({{ thema: '{th[0]}', seed: 11, dichte: 0.6 }}).then(i => JSON.stringify(i))"))
                J("GGIDEEN.zeige(GGIDEEN.idee)")
                steps(12)
                time.sleep(0.8)
                lib.until(pg, "!(window.GB3D && GB3D.steigt && GB3D.steigt())", 60)
                steps(6)
                res['idee'] = [th[0], len(idee['items']), len(idee['pflanzen'])]
                print('idee', json.dumps(res['idee']), flush=True)
            for name, kind, a in (('vogel74', 'vogel', (205, 40, 74, [2, -5, 1])), ('vogel30', 'vogel', (205, 35, 30, [2, -5, 1])),
                                  ('plan92', 'plan', (2, -3, 92)), ('fuss', 'fuss', (4.5, -14, 200, -8, 62))):
                if kind == 'plan':
                    E("GBAU.ui.focus = null; GGANSICHT.geh('plan', { sofort: true, ganz: true })")
                    steps(3)
                    E(f"GAME.P.tx = {a[0]}; GAME.P.ty = {a[1]}; GAME.P.th = {a[2]}")
                elif kind == 'vogel':
                    E("GBAU.ui.focus = null; GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
                    steps(3)
                    E(f"GAME.orbit({a[0]}, {a[1]}, {a[2]}, {json.dumps(a[3])})")
                else:
                    E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {a[0]}, y: {a[1]} }})")
                    steps(3)
                    E("GAME.setView3 && GAME.setView3(false)")
                    E(f"GAME.view({a[0]}, {a[1]}, KERN.ground({a[0]}, {a[1]}) + 1.65, {a[2]}, {a[3]}, {a[4]})")
                steps(8)
                time.sleep(0.4)
                steps(2)
                if kind == 'fuss': E(f"GAME.view({a[0]}, {a[1]}, KERN.ground({a[0]}, {a[1]}) + 1.65, {a[2]}, {a[3]}, {a[4]}); 0")
                lib.settle_light(pg, 6)
                vergleich(f'idee_{name}_{hh}')
        V = res['views']
        for key, v in V.items():
            o, m, d, d0 = v['ohne'], v['mit'], v['diff'], v['rauschen']
            fewer = m['calls'] < o['calls'] if ('vogel74' in key or 'plan92' in key) else m['calls'] <= o['calls']
            # (the bundles' nets are geometries of their own: one per bundle and side – a few dozen, never the scene's count again)
            nets = (v['weg'] or {}).get('buendel', 0)
            ck(f'{key}: the sun\'s shadow pass draws fewer calls with the change ({o["calls"]} → {m["calls"]}, box ±{o["half"]} m), no depth program compiled in its frame (the change draws only depth), geometries +{m["geos"] - o["geos"]}',
               fewer and not [n for n in v['neu']['mit'] if n.split(' ')[0] in ('depth', 'basic')]
               and m['geos'] <= o['geos'] + max(20, 2 * nets), json.dumps([o, m, v['weg'], v['programme'], v['neu']]))
            # the same picture: what differs is a few tiny shadows – far below the frame's own noise plus a little
            ck(f'{key}: the same picture (mean difference {d["mean"]} of 255, the frame itself {d0["mean"]}; visibly different pixels {d["share"]} %)',
               d['mean'] <= d0['mean'] + 0.35 and d['share'] <= d0['share'] + 0.25, json.dumps([d, d0]))
            # the map itself: drawn twice without, it is the same texel for texel; with, only what the small casters covered (each under
            # two texels across: at most 3 × 3 texels) – the empty instanced meshes drew nothing anyway
            km, k0 = v['karte'], v['karte0']
            kl = (v['weg'] or {}).get('klein', 0)
            # (the bundles draw the same triangles: at most a texel at an edge here and there may flip)
            ck(f'{key}: the shadow map differs only where the small casters were ({km["diff"] if km else "?"} texels, {km["lostM2"] if km else "?"} m² of shadow gone, texel {km["texel"] if km else "?"} m)',
               km is not None and k0 is not None and k0['diff'] == 0 and km['lost'] <= 9 * kl + 64 and km['diff'] <= 9 * kl + 400, json.dumps([km, k0, kl]))
        g = lambda k: V.get(k, {}).get('mit', {}).get('calls', 1e9)
        res['ziel'] = {'plan92': [V['idee_plan92_13']['ohne']['calls'], g('idee_plan92_13')], 'vogel74': [V['heute_vogel74_13']['ohne']['calls'], g('heute_vogel74_13')]}
        print('ziel', json.dumps(res['ziel']), flush=True)

        # ---- what the bundles must follow: a door opened and shut again, the construction phase, the season – each time the map with
        # the bundles (built anew where a thing changed) is the map without, texel for texel
        E("GBAU.ui.focus = null; GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        E("GAME.orbit(205, 40, 74, [2, -5, 1])")
        steps(8)
        doors = J("Object.keys(window.DOORS || {}).slice(0, 40)")
        tueren = [d for d in ('holzhaus', 'caravan', 'bungalow', 'greenhouse') if d in doors][:2] or doors[:2]
        for name, js in ((f'tuer_auf', ';'.join(f"GAME.setDoorNow('{d}', 1)" for d in tueren)), ('tuer_zu', ';'.join(f"GAME.setDoorNow('{d}', 0)" for d in tueren)),
                         ('phase30', "GAME.setPhase(30)"), ('winter', "GGSONNE.jahreszeit('winter')"), ('sommer', "GGSONNE.jahreszeit('sommer')")):
            st0 = J("SCHATTENWAHL.state().buendel")
            E(js + '; 0')
            steps(6)
            lib.settle_light(pg, 4)
            a = J("BS.pass(false, 'a')")
            m = J("BS.pass(true, 'm')")
            kd = J("BS.mapdiff('a', 'm')")
            E("BS.map = {}; BS.img = {}; 0")
            st1 = J("SCHATTENWAHL.state().buendel")
            w = m['W'] or {}
            res['folgt_' + name] = {'karte': kd, 'calls': [a['calls'], m['calls']], 'weg': w, 'buendel': [st0['n'], st1['n'], st1['verworfen'] - st0['verworfen']]}
            print('folgt', name, json.dumps(res['folgt_' + name]), flush=True)
            ck(f'{name} ({tueren if "tuer" in name else ""}): the map with the bundles is the map without ({kd["diff"] if kd else "?"} texels differ), fewer calls ({a["calls"]} → {m["calls"]})',
               kd is not None and kd['lost'] <= 9 * w.get('klein', 0) + 64 and kd['diff'] <= 9 * w.get('klein', 0) + 400 and m['calls'] < a['calls'], json.dumps(res['folgt_' + name]))

        # ---- a planned bench dragged with the mouse in the Vogelblick: the shadow maps on the way
        E("GBAU.ui.focus = null; GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        bid = E("GBAU.add('gartenbank', 3, -27, {})")
        steps(4)
        E("GAME.orbit(205, 50, 40, [3, -27, 0.4])")
        steps(6)
        E("GAME.shot()")

        def zug(an, frm, to, n=10):
            E(f"SCHATTENWAHL.schalte({'true' if an else 'false'}); GAME.shot(); BS.c.calls = BS.c.tris = 0; BS.sm.n = 0; BS.sm.ms = 0; 0")
            p0 = J(f"BS.scr({frm[0]}, {frm[1]}, 0.3)")
            p1 = J(f"BS.scr({to[0]}, {to[1]}, 0.3)")
            pg.mouse.move(p0[0], p0[1])
            pg.mouse.down()
            for k in range(1, n + 1):
                pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n, steps=2)
                E("GAME.step(0.05); GAME.shot()")
                time.sleep(0.12)
            pg.mouse.up()
            E("GAME.step(0.05); GAME.shot()")
            r = J("({ n: BS.sm.n, calls: BS.c.calls, tris: BS.c.tris, ms: +BS.sm.ms.toFixed(1), half: BS.sun().shadow.camera.right })")
            r['wo'] = J(f"BS.it({bid})")
            r['proZug'] = {'calls': round(r['calls'] / max(1, r['n'])), 'ms': round(r['ms'] / max(1, r['n']), 1)}
            return r

        p0 = E("GAME.R.info.programs.length")
        mit = zug(True, (3, -27), (5, -25.5))
        ohne = zug(False, (5, -25.5), (3, -27))
        res['zug'] = {'mit': mit, 'ohne': ohne}
        print('zug', json.dumps(res['zug']), flush=True)
        ck('a planned bench dragged with the mouse in the Vogelblick (40 m): it went along both times, and every shadow map on the way cost fewer calls with the change',
           mit['wo'] and abs(mit['wo'][0] - 3) > 0.5 and ohne['wo'] and abs(ohne['wo'][0] - 5) > 0.5 and mit['n'] >= 1 and ohne['n'] >= 1
           and mit['proZug']['calls'] < ohne['proZug']['calls'], json.dumps(res['zug']))
        p1 = E("GAME.R.info.programs.length")
        ck('no new shader program from the change: in every view the same with and without (above), and around the two drags', p1 == p0, f'{p0} → {p1}')
        ok, gl = lib.check_gl(pg)
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs")
    except Exception as ex:
        ck('the run came to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
    pg.close()

    # ---- the emergency brake: ?nobuendelschatten leaves the whole change out
    try:
        errs2 = []
        pg2 = lib.page(b, 900, 560, errs2, tier=TIER)
        lib.garten(pg2, port, '?gg&nobuendelschatten')
        aus = json.loads(pg2.evaluate("(() => { GAME.R.shadowMap.needsUpdate = true; GAME.shot(); return JSON.stringify(SCHATTENWAHL.state()); })()"))
        ck('?nobuendelschatten: off from the start, no pass of the sun touched', aus['an'] is False and aus['n'] == 0, json.dumps(aus))
        ck.errors(errs2, ignore=('Texture marked for update', 'Failed to load resource'))
    except Exception as ex:
        ck('the second page (?nobuendelschatten) came to its end', False, repr(ex)[:300])
json.dump(res, open(os.path.join(OUT, 'garten_buendel_schatten.json'), 'w'), indent=1)
sys.exit(ck.done())

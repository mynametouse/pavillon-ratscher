# garten-tempo (V20u): where the time goes in „Garten gestalten“ – a measurement, not a pass/fail test (SwiftShader draws on the
# processor, so the absolute times are not those of a laptop; the counts, the kinds of frames and the JS time per pointer move are).
#   load: seconds until the model shows, bytes by folder (raw and gzip for text)
#   views: draw calls, triangles and the time of one full frame in Plan, Vogelblick, Zu Fuß – empty draft and with an idea in it
#   drags: a real mouse drag with the frame loop running – pointer moves, frames drawn by kind (motion = cheap, still = full),
#          shadow maps drawn, JS time per move, the most expensive functions and modules (Chrome DevTools profile)
#   bash tools/browser_lock.sh python3 viz3/test/garten_tempo.py 8966 [tier] [tag]      → out/garten_tempo/<tag>.json
import sys, os, json, time, gzip, bisect, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
tier = sys.argv[2] if len(sys.argv) > 2 else 'mittel'
tag = sys.argv[3] if len(sys.argv) > 3 else 'lauf'
Q = sys.argv[4] if len(sys.argv) > 4 else ''          # more of the query, e.g. '&tex2=0' (the live site's textures)
OUT = lib.out('garten_tempo')
DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
# the bundle is inlined in index.html: the module of a line is the last marker „// src/…“ above it
marks = []
for i, ln in enumerate(open(os.path.join(DIST, 'index.html'), encoding='utf-8', errors='replace'), 1):
    if ln.startswith('// src/') and ln.rstrip().endswith('.js'):
        marks.append((i, ln[7:].strip()))
LINES = [m[0] for m in marks]


def mod(url, line):
    if 'index.html' not in url:
        return (url.split('/')[-1] or 'intern')[:28]
    k = bisect.bisect_right(LINES, line) - 1
    return marks[k][1] if k >= 0 else 'three'


def agg(prof, top=10):
    nodes = {n['id']: n for n in prof['nodes']}
    self_t = collections.Counter()
    dt = prof['timeDeltas']
    for i, sid in enumerate(prof['samples']):
        self_t[sid] += dt[i] / 1000.0
    fn, md, idle, gc = collections.Counter(), collections.Counter(), 0, 0
    for nid, n in nodes.items():
        t = self_t[nid]
        if not t:
            continue
        cf = n['callFrame']
        name = cf['functionName'] or '(anonym)'
        if name in ('(idle)', '(program)'):
            idle += t
            continue
        if name == '(garbage collector)':
            gc += t
            continue
        m = mod(cf['url'], cf['lineNumber'] + 1)
        fn[name + ' @' + m] += t
        md[m] += t
    return {'js_ms': round(sum(fn.values())), 'gc_ms': round(gc), 'fn': [(k, round(v)) for k, v in fn.most_common(top)],
            'mod': [(k, round(v)) for k, v in md.most_common(16)]}


HELP = """window.TMP = {
  n: { motion: 0, still: 0, other: 0, shadow: 0, raf: 0, move: 0 }, on: false,
  start() { const N = TMP.n; for (const k in N) N[k] = 0; TMP.on = true; TMP.t0 = performance.now();
    if (!TMP.hooked) { TMP.hooked = true;
      const old = GAME.RENDER.draw; GAME.RENDER.draw = kind => { if (TMP.on) { N[kind === 'motion' ? 'motion' : kind === 'still' ? 'still' : 'other']++; if (GAME.R.shadowMap.needsUpdate) N.shadow++; } return old ? old(kind) : false; };
      addEventListener('pointermove', () => { if (TMP.on) N.move++; }, true);
      const tick = () => { if (TMP.on) N.raf++; requestAnimationFrame(tick); }; requestAnimationFrame(tick); } },
  stop() { TMP.on = false; return Object.assign({ ms: Math.round(performance.now() - TMP.t0) }, TMP.n); },
  // one full frame: draw calls, triangles, milliseconds until the pixels are there
  bild() { const R = GAME.R, I = R.info, gl = R.getContext(), px = new Uint8Array(4); I.autoReset = false; GAME.shot(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    I.reset(); const t = performance.now(); GAME.shot(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ms = performance.now() - t;
    const o = { calls: I.render.calls, tris: I.render.triangles, ms: Math.round(ms) }; I.autoReset = true; return o; },
  // what the camera sees: draw calls and triangles by the first named ancestors (frustum test as the renderer's; no occlusion)
  was(tief = 2) { const cam = GAME.cam; cam.updateMatrixWorld(); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const by = {}, sp = new THREE.Sphere(); let C = 0, T = 0;
    GAME.scene.traverseVisible(o => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.layers.test(cam.layers)) return; const g = o.geometry; if (!g) return;
      if (o.frustumCulled) { if (!g.boundingSphere) g.computeBoundingSphere(); if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); sp.copy(o.boundingSphere); } else sp.copy(g.boundingSphere); sp.applyMatrix4(o.matrixWorld); if (!fr.intersectsSphere(sp)) return; }
      let n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0; if (g.drawRange && isFinite(g.drawRange.count)) n = Math.min(n, g.drawRange.count);
      const inst = o.isInstancedMesh ? o.count : 1; if (!n || !inst) return; const tris = n / 3 * inst, calls = Array.isArray(o.material) ? g.groups.length || 1 : 1;
      const names = []; for (let p = o; p && p !== GAME.scene; p = p.parent) if (p.name) names.unshift(p.name); const m = [].concat(o.material)[0];
      const k = (names.slice(0, tief).join(' > ') || '(' + (m && m.name ? 'mat ' + m.name : o.isInstancedMesh ? 'instanced' : 'ohne Namen') + ')').slice(0, 60);
      const e = by[k] || (by[k] = { calls: 0, tris: 0 }); e.calls += calls; e.tris += tris; C += calls; T += tris; });
    const L = Object.entries(by).map(([k, e]) => [k, e.calls, Math.round(e.tris / 1000)]);
    return { calls: C, ktris: Math.round(T / 1000), nachCalls: L.slice().sort((a, b) => b[1] - a[1]).slice(0, 14), nachTris: L.slice().sort((a, b) => b[2] - a[2]).slice(0, 10) }; },
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
}"""

res = {'tier': tier, 'tag': tag}
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 700, errs, tier=tier)
    cdp = pg.context.new_cdp_session(pg)
    cdp.send('Network.enable')
    urls, size = {}, collections.Counter()
    cdp.on('Network.requestWillBeSent', lambda e: urls.__setitem__(e['requestId'], e['request']['url']))
    cdp.on('Network.loadingFinished', lambda e: size.__setitem__(urls.get(e['requestId'], '?'), e['encodedDataLength']))
    NUR = os.environ.get('TEMPO_NUR', '')           # 'laden': only the load, with a profile of the main thread
    if NUR == 'laden':
        cdp.send('Profiler.enable')
        cdp.send('Profiler.setSamplingInterval', {'interval': 1000})
        cdp.send('Profiler.start')
    t0 = time.time()
    lib.garten(pg, port, '?gg' + Q, freeze=False)
    res['load_s'] = round(time.time() - t0)
    if NUR == 'laden':
        a = agg(cdp.send('Profiler.stop')['profile'], 30)
        cdp.send('Profiler.disable')
        res['load_prof'] = a
        print('load profile: JS', a['js_ms'], 'ms, GC', a['gc_ms'], 'ms', flush=True)
        print('   mod', a['mod'], flush=True)
        for k, v in a['fn']:
            print(f'   {v:6d} ms  {k}', flush=True)
    by, gz, n = collections.Counter(), collections.Counter(), 0
    for u, s in size.items():
        p = u.split('/index.html')[0].split(f'localhost:{port}/')[-1].split('?')[0]
        top = p.split('/')[0] if '/' in p else p
        by[top] += s
        n += 1
        f = os.path.join(DIST, p)
        if p.endswith(('.js', '.json', '.html', '.geojson', '.txt', '.svg')) and os.path.isfile(f):
            gz[top] += len(gzip.compress(open(f, 'rb').read(), 6))
        else:
            gz[top] += s
    res['bytes'] = {'requests': n, 'raw_mb': round(sum(by.values()) / 1e6, 1), 'gzip_mb': round(sum(gz.values()) / 1e6, 1),
                    'top': [(k, round(v / 1e6, 2), round(gz[k] / 1e6, 2)) for k, v in by.most_common(12)],
                    'files': [(u.split(f'localhost:{port}/')[-1][:60], round(s / 1e6, 2)) for u, s in size.most_common(14)]}
    print('load', res['load_s'], 's', json.dumps(res['bytes']), flush=True)
    if NUR == 'laden':
        print(pg.evaluate("JSON.stringify(window.LOADLOG && LOADLOG.zeiten ? LOADLOG.zeiten() : (window.__cbprof || null))")[:3000], flush=True)
        json.dump(res, open(os.path.join(OUT, tag + '.json'), 'w'), indent=1)
        sys.exit(0)
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))
    E(HELP)
    E("window.FREEZE = true")
    E("KERN.scenario('gartenbau').run()")           # the mode „Garten gestalten“ (the workplace)
    for _ in range(10):
        E("GAME.step(0.05)")
    time.sleep(1.0)
    res['info'] = J("({ tier: GAME.RENDER.tier, soft: GLINFO.soft, px: [GAME.R.domElement.width, GAME.R.domElement.height], progs: GAME.R.info.programs.length })")

    def steps(n=6):
        for _ in range(n):
            E("GAME.step(0.05)")

    def landen():
        k = 0
        while k < 120 and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1

    def views(name):
        o = {}
        for v in ('plan', 'vogel', 'fuss'):
            E(f"GGANSICHT.geh('{v}', {{ sofort: true, ganz: true }})")
            steps(8)
            landen()
            time.sleep(1.0)
            steps(2)
            o[v] = J("TMP.bild()")
            E("GAME.R.shadowMap.needsUpdate = true")
            o[v]['mitSchatten'] = J("TMP.bild()")
            o[v]['was'] = J("TMP.was()")
            print('view', name, v, 'frame', o[v]['calls'], 'calls', o[v]['tris'], 'tris', o[v]['ms'], 'ms · with shadow map', o[v]['mitSchatten']['calls'], o[v]['mitSchatten']['tris'], flush=True)
            print('   by calls', o[v]['was']['calls'], o[v]['was']['nachCalls'], flush=True)
            print('   by ktris', o[v]['was']['ktris'], o[v]['was']['nachTris'], flush=True)
        res['views_' + name] = o

    views('leer')
    # an idea in a draft: a whole garden of planned things
    E("GGIDEEN.neu({ thema: 'wellness', seed: 11, dichte: 0.6 }).then(i => !!i)")
    r = J("GGIDEEN.zeige(GGIDEEN.idee, { still: true, bleib: true })")
    steps(10)
    res['idee'] = J("({ teile: GBAU.state.items.length, pflanzen: (window.GPLAN && GPLAN.state && GPLAN.state.plants ? GPLAN.state.plants.length : null) })")
    views('idee')

    def drag(name, view, pick, moves=12, pause=40):
        """a real drag with the loop running; pick: JS giving the world point [x, y, z] to grab"""
        E(f"GGANSICHT.geh('{view}', {{ sofort: true, ganz: true }})")
        steps(8)
        landen()
        p = J(pick)
        if not p:
            res['drag_' + name] = None
            print('drag', name, 'nothing to grab', flush=True)
            return
        s = J(f"TMP.scr({p[0]}, {p[1]}, {p[2] if len(p) > 2 else 0})")
        E("window.FREEZE = false")
        pg.wait_for_timeout(1500)
        cdp.send('Profiler.enable')
        cdp.send('Profiler.setSamplingInterval', {'interval': 500})
        pg.mouse.move(s[0], s[1])
        pg.wait_for_timeout(200)
        cdp.send('Profiler.start')
        E("TMP.start()")
        pg.mouse.down()
        for k in range(1, moves + 1):
            pg.mouse.move(s[0] + 90 * k / moves, s[1] + 50 * k / moves)
            pg.wait_for_timeout(pause)
        cnt = J("TMP.stop()")
        pg.mouse.up()
        prof = cdp.send('Profiler.stop')['profile']
        cdp.send('Profiler.disable')
        pg.wait_for_timeout(600)
        E("window.FREEZE = true")
        a = agg(prof)
        cnt['js_per_move'] = round(a['js_ms'] / max(1, cnt['move']), 1)
        res['drag_' + name] = {'n': cnt, 'prof': a}
        print('drag', name, json.dumps(cnt), flush=True)
        print('   mod', a['mod'], flush=True)
        print('   fn ', a['fn'][:8], flush=True)
        E("GBAU.undo && 0")

    BAU = "(() => { const it = GBAU.state.items.find(i => GBKAT.typ(i.typ) && GBKAT.typ(i.typ).art === 'bau') || GBAU.state.items[0]; if (!it) return null; GBAU.select(it.id); return [it.x, it.y, 0]; })()"
    drag('plan_bau', 'plan', BAU)
    drag('vogel_bau', 'vogel', BAU)
    lib.shot(pg, OUT, tag + '-vogel')
    res['errs'] = errs[:6]
json.dump(res, open(os.path.join(OUT, tag + '.json'), 'w'), indent=1)
print('errors', errs[:6])

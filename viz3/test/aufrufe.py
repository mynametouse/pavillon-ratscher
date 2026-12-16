# aufrufe (16.12.2026, Block 3b „Zeichenaufrufe bündeln“): who costs the draw calls in „Garten gestalten“ – the picture and the sun's
# shadow pass of one frame, grouped by the mesh's owner (the scene's child it hangs under and its next named level; nameless owners by
# material and place: 'garten' within 35 m of the garden's middle, 'nah' within 120 m, 'fern' beyond, 'inst' instanced). A measuring
# helper, not a test (it checks nothing): the garden of today and then an idea (gbau/gb_ideen.js, theme 1, seed 11) in the Vogelblick
# over the whole garden (74 m), close (30 m) and in the plan.
#   bash tools/browser_lock.sh python3 viz3/test/aufrufe.py <port> [mittel|schnell|hoch] [query, e.g. ?nocull]
# Prints '== <view> …' with the top owners ('M' picture, 'S' shadow pass: calls, triangles, instanced calls, owner) and one line
# 'AUFRUFE {json}' with the totals per view. Starts its own test server on <port> when none answers.
import sys, os, json, time, subprocess, socket
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = int(sys.argv[1]); TIER = sys.argv[2] if len(sys.argv) > 2 else 'mittel'; Q = sys.argv[3] if len(sys.argv) > 3 else ''
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

def port_open(p):
    with socket.socket() as s:
        s.settimeout(1); return s.connect_ex(('127.0.0.1', p)) == 0

HELP = r"""window.PC = {
  own(o) { const ch = []; let q = o; while (q && q.parent && q.parent !== GAME.scene) { ch.push(q); q = q.parent; } if (q) ch.push(q);
    const top = ch[ch.length - 1], nm = x => x ? (x.name || (x.userData && (x.userData.kind || x.userData.tag)) || '') : '';
    let sec = ''; for (let i = ch.length - 2; i >= 0; i--) { if (nm(ch[i])) { sec = nm(ch[i]); break; } }
    if (nm(top)) return nm(top) + (sec ? ' > ' + sec : '');
    const m = Array.isArray(o.material) ? o.material[0] : o.material, w = new THREE.Vector3(); o.getWorldPosition(w);
    const d = Math.hypot(w.x - 2, -w.z + 5), bin = o.isInstancedMesh ? 'inst' : d < 35 ? 'garten' : d < 120 ? 'nah' : 'fern';
    return 'anon ' + top.type + (sec ? ' > ' + sec : '') + ' [' + ((m && (m.name || m.type)) || '?') + '] ' + bin; },
  run() { const R = GAME.R, G = { M: {}, S: {} }, T = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect, mats = { M: new Set(), S: new Set() };
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, k = scene ? 'M' : 'S',
        tr = Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1), key = PC.own(object);
      const g = G[k][key] || (G[k][key] = [0, 0, 0]); g[0]++; g[1] += tr; if (object.isInstancedMesh) g[2]++;
      T[k][0]++; T[k][1] += tr; mats[k].add(material.uuid);
      return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    const top = (k, n) => Object.entries(G[k]).sort((a, b) => b[1][0] - a[1][0]).slice(0, n).map(([key, v]) => [key, v[0], v[1], v[2]]);
    return { M: T.M, S: T.S, matsM: mats.M.size, matsS: mats.S.size, progs: R.info.programs.length, topM: top('M', 40), topS: top('S', 20) }; },
}"""

TOT = {}
def report(tag, r):
    TOT[tag] = {'calls': r['M'][0], 'tris': r['M'][1], 'shCalls': r['S'][0], 'shTris': r['S'][1], 'programs': r['progs']}
    print('== ' + tag + f" [{TIER}{(' ' + Q) if Q else ''}] picture {r['M'][0]} calls / {r['M'][1]} tris, {r['matsM']} materials; shadow {r['S'][0]} calls / {r['S'][1]} tris, {r['matsS']} materials; programs {r['progs']}", flush=True)
    for k, c, t, inst in r['topM']: print(f"   M {c:5d} {t:9d}  {inst:3d}i  {k}", flush=True)
    for k, c, t, inst in r['topS']: print(f"   S {c:5d} {t:9d}  {inst:3d}i  {k}", flush=True)

srv = None
if not port_open(port):
    srv = subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'csp', 'cspserve.py'), str(port), os.path.join(ROOT, 'viz3', 'dist')],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        if port_open(port): break
        time.sleep(0.2)
try:
    with lib.browser() as b:
        errs = []
        pg = lib.page(b, 1280, 760, errs, tier=TIER)
        lib.boot(pg, port, '?gg' + (('&' + Q.lstrip('?&')) if Q else ''))
        E = pg.evaluate
        J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))
        def steps(n=4, dt=0.05):
            for _ in range(n): E(f"GAME.step({dt})")
        E(HELP)
        steps(8)
        E("GAME.setPhase(0); GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])"); steps(10); time.sleep(0.5); steps(4)
        report('heute vogel 74', J("PC.run()"))
        E("GAME.orbit(205, 35, 30, [2, -5, 1])"); steps(8)
        report('heute vogel 30', J("PC.run()"))
        th = J("GBIDEEN.THEMEN.filter(t => t.stuecke.every(e => typeof GBIDEEN.STUECK[e[0]] === 'function')).map(t => t.id)")
        idee = json.loads(E(f"GGIDEEN.neu({{ thema: '{th[0]}', seed: 11, dichte: 0.6 }}).then(i => JSON.stringify(i))"))
        J("GGIDEEN.zeige(GGIDEEN.idee)"); steps(12); time.sleep(0.8); steps(6)
        print('IDEE', th[0], len(idee['items']), 'Dinge', len(idee['pflanzen']), 'Pflanzen', flush=True)
        E("GBAU.ui.focus = null; GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])"); steps(10); time.sleep(0.5); steps(4)
        report('idee vogel 74', J("PC.run()"))
        E("GAME.orbit(205, 35, 30, [2, -5, 1])"); steps(8)
        report('idee vogel 30', J("PC.run()"))
        E("GBAU.view('plan')"); steps(8); time.sleep(0.5); E("GAME.P.th = 92; GAME.P.tx = 2; GAME.P.ty = -3"); steps(6)
        report('idee plan 92', J("PC.run()"))
        print('AUFRUFE ' + json.dumps({'tier': TIER, 'query': Q, 'views': TOT}), flush=True)
        bad = [e for e in errs if '404' not in e]
        if bad: print('PAGEERRS', bad[:5], flush=True)
finally:
    if srv: srv.terminate()

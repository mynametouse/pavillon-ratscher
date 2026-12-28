# buildings made by hand as blocks (garden/koerper/bau.js; Falko, 28.12.2026: his garden is „einer von vielen allgemeinen Gärten“): the washhouse stands in this garden as ever, and the same
# block builds a second one wherever it is asked for – turned, on higher ground, with its walls, floors, its door and its lantern; moved afterwards like every building
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9354 --serve koerper
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; OUT = lib.out('koerper'); ck = lib.Checks('koerper')
WO = dict(x=-9.0, y=-15.0, az=40, z=0.3)
with lib.browser() as b:
    errs = []; pg = lib.page(b, 1280, 631, errs, tier=os.environ.get('TIER', 'schnell')); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    lib.garten(pg, port, '?gg&lage=echt&modus=garten&nogrow')
    # (the box round it with the barrel, the wood and the ivy at its walls: its middle is not quite the house's)
    E("""window.masse = g => { let B = null; g.updateWorldMatrix(true, true);
          g.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); B = B ? B.union(q) : q; } }); return [B.min.x, B.max.x, -B.max.z, -B.min.z, B.min.y, B.max.y].map(v => Math.round(v * 100) / 100); }; 0""")
    eins = "({ m: masse(BUILD.washhouse.root), tor: DOORS.washhouse.pos, c: BUILD.washhouse.descs[0].b, n: GAME.COL.length })"
    A = J(eins); ck('the washhouse of this garden stands where the site plan says', abs(A['c']['c'][0] - (A['m'][0] + A['m'][1]) / 2) < 1.2 and abs(A['c']['c'][1] - (A['m'][2] + A['m'][3]) / 2) < 1.2, json.dumps(A))
    K = J("(() => { const K = KOERPER.da.get('washhouse').baue(%s); window.K2 = K; return { key: K.key, m: masse(K.gruppe), stoss: K.stoss.map(c => [c[4], c[5], c[6]]), boeden: K.boeden.map(w => w[4]), tuer: K.tueren.map(d => [d.key, d.z, d.pos]), lampen: K.lampen.map(l => [l.key, l.z, l.sw[2], l.room(K.b.c[0], K.b.c[1], 2.4)]), n: GAME.COL.length }; })()" % json.dumps({**WO, 'key': 'probe'}))
    ck('a second one is built where it is asked for', abs((K['m'][0] + K['m'][1]) / 2 - WO['x']) < 1.2 and abs((K['m'][2] + K['m'][3]) / 2 - WO['y']) < 1.2, json.dumps(K['m']))
    ck('… as high above its ground as the first', abs((K['m'][5] - WO['z']) - A['m'][5]) < 0.05 and abs((K['m'][4] - WO['z']) - A['m'][4]) < 0.05, json.dumps([A['m'], K['m']]))
    ck('… with its walls, floors, its door and its lantern on that height', len(K['stoss']) == K['n'] - A['n'] >= 9 and all(q[0] >= WO['z'] - 0.11 for q in K['stoss']) and all(WO['z'] < q <= WO['z'] + 0.12 for q in K['boeden']) and K['tuer'][0][0] == 'probe' and abs(K['tuer'][0][1] - WO['z'] - 0.11) < 0.01 and K['lampen'][0][0] == 'probe-laterne' and abs(K['lampen'][0][1] - WO['z'] - 1.98) < 0.01 and K['lampen'][0][3] is True, json.dumps(K))
    B = J(eins); ck('the first one is as it was', B['m'] == A['m'] and B['tor'] == A['tor'], json.dumps([A, B]))
    # nobody walks through its wall: from the back (its own +x side has no door) and through the shut door
    E("GAME.go('garten'); GAME.step(0.05); 0")
    a = math.radians(WO['az']); u = (math.sin(a), math.cos(a))
    for name, s in (('the back wall', 1), ('the shut door', -1)):
        t = J("(() => { const P = GAME.P; P.x = %f; P.y = %f; P.feet = %f; P.yaw = %f; GAME.sim(1, 0, 0, 3); return ((P.x - %f) * %f + (P.y - %f) * %f) * %d; })()" % (WO['x'] + u[0] * s * 2.6, WO['y'] + u[1] * s * 2.6, WO['z'], (WO['az'] + (180 if s > 0 else 0)) % 360, WO['x'], u[0], WO['y'], u[1], s))
        ck(f'{name} holds', 1.0 < t < 2.6, t)
    E("K2.setze(2.5, 1, 30); 0"); M = J('masse(K2.gruppe)')
    ck('moved and turned like every building, still on its height', abs((M[0] + M[1]) / 2 - WO['x'] - 2.5) < 1.2 and abs((M[2] + M[3]) / 2 - WO['y'] - 1) < 1.2 and abs(M[4] - K['m'][4]) < 0.02 and abs(J('K2.b.az') - 10) < 0.01, json.dumps(M))
    E("K2.setze(0, 0, 0); 0")
    E('(() => { GAME.view(%f, %f, 1.9, 60, -6); for (let i = 0; i < 6; i++) GAME.step(0.05); })()' % (WO['x'] - 6.2, WO['y'] - 3.6))
    lib.shot(pg, OUT, 'zwei')
    ck.errors(errs)
ck.done()

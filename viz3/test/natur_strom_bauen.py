# natur-strom: the electrical devices built by oneself („Selbst bauen“, gg/gg_mitbau.js): on foot from the first step to the last with nothing but the button, a runner
# that walks to the marker and presses E. The stand of squared timber comes piece by piece, the switchboard in its cupboard, the post with sockets – also
# from the far side of it, where a work once ended before it began. While the site is open nothing is measured at the device.
# A page of its own: the four people take their memory. Pictures in out/natur_strom_bauen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve natur_strom_bauen
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_strom_bauen')
ck = lib.Checks('natur_strom_bauen')

# n ticks of 0.05 s: go to the marker by the way the builders go, look at it, press the button
LAUF = """(n => { const M = GGMIT.M, i0 = M.i, P = GAME.P, A = GGMIT.AKT, R = GGSCHREIN, B = GGSCHAU.B, L = window.LAUF || (window.LAUF = { weg: null, k: '', e: 0 });
  for (let j = 0; j < n; j++) {
    GAME.step(0.05); if (!GGMIT.M || GGMIT.M.i !== i0) break; if (PLAY.hold) continue; const p = GGMIT.M.tat && A.pos(); if (!p) continue;
    if (Math.hypot(p[0] - P.x, p[1] - P.y) < A.r() * 0.6) { P.yaw = Math.atan2(p[0] - P.x, p[1] - P.y) * 180 / Math.PI; if (PLAY.best && PLAY.best.id === 'mit:tun' && GGMIT.M.tat.geht) { PLAY.primary(); L.e++; L.weg = null; } continue; }
    const a = B.vonOrt(P.x, P.y), z = B.vonOrt(p[0], p[1]), k = z.map(v => v.toFixed(2)).join();
    if (!L.weg || L.k !== k) { L.weg = { w: R.wegAus(R.pfad(GGMIT.M.F, a, z, []).p), s: 0 }; L.k = k; }
    L.weg.s += 0.125; const q = B.zuOrt(...R.aufWeg(L.weg.w, L.weg.s, [0, 0])); P.yaw = P.body = Math.atan2(q[0] - P.x, q[1] - P.y) * 180 / Math.PI; P.x = q[0]; P.y = q[1]; }
  const m = GGMIT.M; return JSON.stringify({ i: m && m.i, e: L.e, tat: m && m.tat && m.tat.label }); })"""
# the far side of what the work goes to, the button once or twice
FERN = """(() => { const u = GGMIT.M.mein; if (!u || !u.an) return null; const B = GGSCHAU.B, z = u.Z[0], a = u.an, l = Math.hypot(a[0] - z.x, a[1] - z.y) || 1, P = GAME.P,
  w = B.zuOrt(a[0] + (a[0] - z.x) / l * 0.8, a[1] + (a[1] - z.y) / l * 0.8); o = B.zuOrt(a[0], a[1]), hin = () => (P.yaw = Math.atan2(o[0] - P.x, o[1] - P.y) * 180 / Math.PI); P.x = w[0]; P.y = w[1]; hin(); GAME.step(0.05); let n = 0, k = 0;
  for (; k < 240 && u.stand !== 'fertig'; k++) { hin(); if (!PLAY.hold && PLAY.best && PLAY.best.id === 'mit:tun') { PLAY.primary(); n++; } GAME.step(0.05); } return [u.art, u.stand, n, k]; })()"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=os.environ.get('TIER', 'schnell'))
    lib.boot(pg, port, '?gg=1&lage=echt&bauphase=0')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))
    E("KERN.scenario('gartenbau').run(); CLOCK.t = 1440 * 150 + 720; window.GGLEBEN && GGLEBEN.einstellung && GGLEBEN.einstellung('probe', false); 0")

    def steps(n=4):
        for _ in range(n):
            E("GAME.step(0.05)")
        for _ in range(2):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    steps(8)
    for typ, x, y, az, o in (('vs-modul', -8.8, 5.6, 293, dict(anz='2')), ('vs-zentrale', 9.5, 4.9, 293.6, dict(sys='48')), ('vs-dose', -5.6, 9, 293, {})):
        d = E("GBAU.add('%s', %s, %s, { az: %s, o: %s })" % (typ, x, y, az, json.dumps(o)))
        steps(6)
        E("GGSCHAU.starte(%d, { art: 'selbst', schritt: 0 }); 0" % d)
        steps(8)
        T = J("GGSCHAU.B.W.schritte.map(s => s.titel)")
        haengt, e0 = [], J("(window.LAUF || {}).e || 0")
        for i in range(len(T)):
            for k in range(60):
                z = json.loads(E(LAUF + '(30)'))
                if z['i'] != i:
                    break
            else:
                haengt.append((T[i], z['tat']))
                E("GGMIT.lassSchritt(); 0")
                steps(40)
        ck('%s: %d steps by hand, none of them sticks' % (typ, len(T)), not haengt and E("GGMIT.M.i") == len(T), (haengt, E("GGMIT.M.i"), T))
        lib.page_shot(pg, OUT, typ[3:])
        if typ == 'vs-modul':
            ck('… the stand of timber piece by piece: sleepers, posts, beams, braces, ballast', len(T) == 10 and J("['Schwelle', 'Pfosten', 'Balken', 'Strebe', 'Ballast'].every(n => GGSCHAU.B.W.teile.some(t => t.name.startsWith(n)))"), J("GGSCHAU.B.W.teile.map(t => t.name)"))
        ck('… meanwhile nothing is measured there', not E("KERN.acts().some(a => a.id === 'vsm:%d' && a.label())" % d))
        E("GGSCHAU.ende(); 0")
        steps(4)
        if typ != 'vs-dose':
            E("GBAU.remove(%d); 0" % d)
            steps(2)
    E("GGSCHAU.starte(%d, { art: 'selbst', schritt: 3 }); 0" % d)
    steps(8)
    E("(() => { for (let i = 0; i < 9 && GGMIT.M.mein && GGMIT.M.mein.art === 'teil'; i++) GGMIT.lass(); return 0; })()")
    steps(6)
    r = J(FERN)
    ck('from the far side of the post the screws go in as well, with one press', r and r[1] == 'fertig' and r[2] <= 2, r)
    E("GGSCHAU.ende(); 0")
    steps(4)
    ck('closed: the garden is as before', not E("GGSCHAU.an") and E("GB3D.LIVE.get(%d).group.visible" % d))
    ck.errors(errs)
ck.done()

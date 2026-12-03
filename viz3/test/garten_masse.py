# feat/garten-masse: measures in the garden mode (gbau/gb_masse.js, gg/gg_masse.js) – with the real mouse, through the mode as it is
# (?szenario=gartenbau). Nothing before the mode; the chosen thing's labels in the plan equal GBREGELN.polyDist and follow a drag;
# their colour is the adviser's; nothing left after „Beenden“. Pictures in out/garten_masse/ (page pictures *.png).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9073 --serve garten_masse          (sections: garten_masse:masse)
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('garten_masse')
ck = lib.Checks('garten_masse')
de = lambda v, n=1: f'{v:.{n}f}'.replace('.', ',')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1440, 860, errs, tier='mittel')
    lib.boot(pg, port)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def page_shot(name):
        steps(2)
        E("GAME.shot(); TM.neu()")
        pg.screenshot(path=os.path.join(OUT, name + '.png'))
        print('shot', name, flush=True)

    def run(name, fn):
        if only and name not in only:
            return
        try:
            fn()
        except Exception as ex:
            ck('section ran: ' + name, False, repr(ex)[:500])

    # helpers on the page: a site point on the screen, the labels of the plan, the numbers the adviser's geometry gives
    E("""window.TM = {
      it: id => GBAU.state.items.find(i => i.id === id),
      // the camera as the view asks for it (the frame loop stands still under a test), then the overlay
      neu() { SITEPLAN.ground({ clientX: 0, clientY: 0 }); GAME.cam.updateMatrixWorld(); if (GAME.P.mode === 'top') SITEPLAN.drawOverlay(); },
      px(x, y) { TM.neu(); const v = new THREE.Vector3(x, 0.06, -y).project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect();
        return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; },
      foot: it => GBREGELN.corners(it, GBREGELN.wallRect(GBAU.built(it))),
      labels: () => [...document.querySelectorAll('#topsvg .gg-masse-p')].map(g => ({ t: g.querySelector('text').textContent, cls: g.getAttribute('class').replace('gg-masse-p', '').trim(),
        fill: getComputedStyle(g.querySelector('rect')).fill, ink: getComputedStyle(g.querySelector('text')).fill, font: getComputedStyle(g.querySelector('text')).fontSize })),
      soll(id) { const it = TM.it(id), F = TM.foot(it), s = GPLAN.site(); let bau = null;
        for (const b of s.buildings) { const d = GBREGELN.overlap(F, b.foot) ? 0 : GBREGELN.polyDist(F, b.foot); if (!bau || d < bau.d) bau = { d, name: b.name, g: b.g }; }
        let teil = null;
        for (const o of GBAU.state.items) { if (o === it || GBAU.built(o).facts.flaeche) continue; const d = GBREGELN.polyDist(F, TM.foot(o)); if (!teil || d < teil.d) teil = { d, name: GBAU.built(o).facts.name }; }
        return { grenze: GBREGELN.polyDist(F, s.boundary), bau, teil, x: it.x, y: it.y }; },
    }""")

    def masse():
        st = J("({ on: GGMASSE.on, svg: document.querySelectorAll('.gg-masse').length, lage: !!document.getElementById('ggmasse'), gb: GBAU.on })")
        ck('nothing before the mode: no labels, no overlay, GGMASSE off', not st['on'] and st['svg'] == 0 and not st['lage'] and not st['gb'], json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=60000)
        # the arbour of the target picture: south of the garage, its veranda to the west
        a = E("GBAU.add('laube-veranda', -6.0, -24, { az: 180 })")
        E("GAME.P.th = 46; GAME.P.tx = 3.5; GAME.P.ty = -22")
        steps(6)
        time.sleep(0.4)
        E("GBAU.recheck(); TM.neu()")
        L = J("TM.labels()")
        S = J(f"TM.soll({a})")
        want = [de(S['grenze']) + ' m zur Grenze', de(S['bau']['d']) + ' m ' + ('zur ' if S['bau']['g'] == 'f' else 'zum ') + S['bau']['name']]
        ck('the chosen thing\'s labels in the plan: to the boundary and to the nearest building of today, the numbers of GBREGELN.polyDist',
           [l['t'] for l in L] == want and GBREGELN_ok(S), json.dumps([L, S], ensure_ascii=False)[:600])
        ck('the label to the boundary is green (3 m and more), the other white; small mono type',
           len(L) == 2 and L[0]['cls'] == 'ok' and L[0]['fill'] == 'rgb(47, 122, 69)' and L[0]['ink'] == 'rgb(255, 255, 255)' and L[1]['cls'] == ''
           and L[1]['fill'] == 'rgb(255, 255, 255)' and L[1]['font'] == '11px', json.dumps(L, ensure_ascii=False))
        A = J(f"(() => {{ const A = GGMASSE.abstaende(TM.it({a})); return {{ text: A.text, stufe: A.stufe, d: A.grenze.d, n: Math.hypot(A.grenze.a[0] - A.grenze.b[0], A.grenze.a[1] - A.grenze.b[1]) }}; }})()")
        ck('GGMASSE.abstaende(item): the same numbers, both end points, one line of text for the properties',
           A['text'] == ' · '.join(want) and A['stufe'] == 'ok' and abs(A['d'] - S['grenze']) < 1e-9 and abs(A['n'] - A['d']) < 1e-4, json.dumps(A, ensure_ascii=False))
        page_shot('a_masse_plan')
        # dragged with the real mouse: the labels follow before the button is let go
        p0 = J(f"TM.px(TM.it({a}).x, TM.it({a}).y)")
        p1 = J(f"TM.px(TM.it({a}).x - 1.6, TM.it({a}).y - 1.2)")
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for k in range(1, 7):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / 6, p0[1] + (p1[1] - p0[1]) * k / 6)
            time.sleep(0.05)
        L2 = J("TM.labels()")
        S2 = J(f"TM.soll({a})")
        drag = E("!!GBAU.ui.drag")
        pg.screenshot(path=os.path.join(OUT, 'b_masse_ziehen.png'))
        pg.mouse.up()
        steps(4)
        time.sleep(0.3)
        ck('while it is dragged the labels follow: the numbers of the place it is at',
           drag and abs(S2['x'] - S['x'] + 1.6) < 0.11 and abs(S2['y'] - S['y'] + 1.2) < 0.11 and len(L2) >= 2 and L2[0]['t'] == de(S2['grenze']) + ' m zur Grenze'
           and L2[1]['t'].startswith(de(S2['bau']['d']) + ' m '), json.dumps([L2, S2], ensure_ascii=False)[:500])
        # the adviser's colours: a sauna 1 m from the boundary is not allowed there (red), a tool shed is (amber)
        ids = J("""(() => { const g = GPLAN.site().boundary; let best = null; for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (!best || L > best.L) best = { L, p, q }; } const m = [(best.p[0] + best.q[0]) / 2, (best.p[1] + best.q[1]) / 2], n = [-(best.q[1] - best.p[1]) / best.L, (best.q[0] - best.p[0]) / best.L];
          let s = 1; if (!GBREGELN.inP([m[0] + n[0] * 2.4, m[1] + n[1] * 2.4], g)) s = -1;
          const az = ((Math.atan2(best.q[0] - best.p[0], best.q[1] - best.p[1]) * 180) / Math.PI + 360) % 360, t = [(best.q[0] - best.p[0]) / best.L, (best.q[1] - best.p[1]) / best.L];
          return [GBAU.add('sauna', m[0] + n[0] * s * 2.1 - t[0] * 4, m[1] + n[1] * s * 2.1 - t[1] * 4, { az }), GBAU.add('schuppen', m[0] + n[0] * s * 1.75 + t[0] * 4, m[1] + n[1] * s * 1.75 + t[1] * 4, { az })]; })()""")
        steps(4)
        time.sleep(0.4)
        E("GBAU.recheck()")
        res = []
        for i in ids:
            E(f"GBAU.select({i}); GAME.P.th = 30; GAME.P.tx = TM.it({i}).x + 4; GAME.P.ty = TM.it({i}).y")
            steps(3)
            E("TM.neu()")
            res.append({'L': J("TM.labels()"), 'S': J(f"TM.soll({i})"), 'W': J(f"GBAU.warnings.filter(w => w.id === {i} && /^grenze/.test(w.k)).map(w => [w.k, w.lvl])")})
        page_shot('c_masse_grenze')
        sa, sc = res
        ck('a sauna 1 m from the boundary: the label is red as the adviser warns; a tool shed there: amber, a hint',
           sa['L'][0]['cls'] == 'warn' and sa['L'][0]['fill'] == 'rgb(179, 38, 30)' and sa['W'] == [['grenze-3m', 'warn']] and sa['L'][0]['t'] == de(sa['S']['grenze']) + ' m zur Grenze'
           and sc['L'][0]['cls'] == 'hint' and sc['W'] == [['grenze-ok', 'hint']] and 0.5 < sa['S']['grenze'] < 2 and 0.5 < sc['S']['grenze'] < 2, json.dumps(res, ensure_ascii=False)[:700])
        E("GBAU.select(0)")
        steps(2)
        n0 = E("document.querySelectorAll('#topsvg .gg-masse').length")
        E("GBAU.exit()")
        steps(4)
        st = J("({ on: GGMASSE.on, svg: document.querySelectorAll('.gg-masse').length, lage: !!document.getElementById('ggmasse'), n: GB3D.S.n })")
        ck('nothing chosen: no labels; after „Beenden“ nothing of the measures is left, the things stay', n0 == 0 and not st['on'] and st['svg'] == 0 and not st['lage'] and st['n'] == 3, json.dumps([n0, st]))
        E("GBAU.state.items.slice().forEach(i => GBAU.remove(i.id))")

    def GBREGELN_ok(S):
        return S['grenze'] > 3 and S['bau']['d'] > 0.3

    run('masse', masse)
    ck.errors(errs)
ck.done()

# luftbild 2 (22.12.2026, gg/gg_luftbild.js): the plot's border and the fences of today moved in the plan (Falko, 21:24: „Ich brauche eine
# Möglichkeit Gebäude zu verschieben und auch Zäune. Die Grundstückgrenze selbst allerdings auch um sie genau zu korrigieren“). Real mouse and keys:
# a corner of the border dragged, a side dragged (a new corner), pushed with the arrow keys, taken out with Entf
# area and lengths; the planner's border, its picture of the site and the plan of the site follow at once; „Rückgängig“; a fence's corner,
# a new fence, wood, a gate, away; everything there again after the page was loaded anew, the lawn's outline too; back to the given border.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve garten_grenze
# Pictures in out/garten_grenze/.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('garten_grenze')
ck = lib.Checks('garten_grenze')
Q = '?gg&lage=echt&modus=garten&luftbild&bauphase=0'
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell'); lib.boot(pg, port, Q); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    def bereit():
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
        for _ in range(60):
            steps(3); E("new Promise(r => requestAnimationFrame(() => r()))"); E('GAME.shot()'); time.sleep(0.15) # (the flight into the plan runs with the page's own frames)
            if E("GGLUFT.an && GGLUFT.zustand().zeigt && !(window.GGANSICHT && GGANSICHT.fliegt)"): break
        steps(6)
    def seite(x, y): return J(f"(() => {{ GAME.cam.updateMatrixWorld(); const p = new THREE.Vector3({x}, 0.05, {-y}).project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }})()")
    def ziehe(a, z, n=8):
        p, q = seite(*a), seite(*z)
        pg.mouse.move(*p); steps(1); pg.mouse.down()
        for k in range(1, n + 1): pg.mouse.move(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n); steps(1)
        pg.mouse.up(); steps(3)
    L = lambda: J("GGLUFT.zuege().map(z => z.P)")
    G = lambda: J("GBLAGE.garten")
    gespeichert = lambda: J("JSON.parse(localStorage.getItem('pav-site') || 'null')")
    dist = lambda a, c: ((a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2) ** 0.5
    try:
        bereit()
        # ---------------- the border ----------------
        pg.click('#ggluft [data-luft-was=grenze]'); steps(4)
        P0, g0 = L()[0], G(); z = J("GGLUFT.zustand()"); lib.page_shot(pg, OUT, '1_grenze')
        ck('„Grenze“: its corners are handles, area and girth in the bar', 8 <= len(P0) <= 45 and 'm²' in z['masse'] and E("document.querySelectorAll('#topsvg .gg-luft-e').length") == len(P0) and E("document.querySelectorAll('#topsvg text.gg-luft-l').length") >= 4, json.dumps([len(P0), z]))
        S = [seite(*p) for p in P0]; r = J("(q => [q('#ggluft').bottom, q('#gghebel').top])(s => document.querySelector(s).getBoundingClientRect())")
        ck('the whole border lies between the bar and the lever', min(q[1] for q in S) > r[0] - 6 and max(q[1] for q in S) < r[1] + 6, json.dumps([r, [[round(v) for v in q] for q in S]]))
        # a corner in the free part of the picture (not under a panel)
        FREI = """((x, y) => { const e = document.elementFromPoint(x, y); return !!e && e.tagName === 'CANVAS'; })"""
        def freieEcke(P):
            for i, p in sorted(enumerate(P), key=lambda t: t[1][1]):
                s = seite(*p)
                if all(E(f"{FREI}({s[0] + d[0]}, {s[1] + d[1]})") for d in ((0, 0), (20, 0), (0, 20), (-20, -20))): return i
        i = freieEcke(P0); a = P0[i]; ziehe(a, [a[0] - 1.6, a[1] + 0.8]); P1, g1 = L()[0], G()
        s1 = gespeichert(); steps(2)
        j = min(range(len(P1)), key=lambda k: dist(P1[k], [a[0] - 1.6, a[1] + 0.8]))
        ck('a corner dragged: it stands there, in the planner, too, and is kept in this browser', dist(P1[j], [a[0] - 1.6, a[1] + 0.8]) < 0.25 and len(g1) == len(P1) and s1['heute']['grenze'].get('echt') and len(P1) == len(P0), json.dumps([a, P1[j], len(P0), len(P1), len(g1)]))
        si = J("GPLAN.site ? GPLAN.site().boundary.length : null")
        ck("the planner's picture of the site has the new border", si is None or si == len(P1), str(si))
        lib.page_shot(pg, OUT, '2_gezogen')
        for _ in range(3): pg.keyboard.press('ArrowUp'); steps(1)
        steps(2); P2 = L()[0]; d2 = max(dist(p, q) for p, q in zip(P1, P2))
        ck('three pushes with the arrow keys move it by 30 cm', abs(d2 - 0.3) < 0.02, f'{d2:.3f}')
        E("GG.verlauf.zurueck()"); steps(3); P3 = L()[0]
        ck('one step of „Rückgängig“ takes the pushes back', max(dist(p, q) for p, q in zip(P1, P3)) < 0.002 and len(P3) == len(P1), '')
        # a side: a new corner
        k = next((k for k in range(len(P3)) if dist(P3[k], P3[(k + 1) % len(P3)]) > 5 and E(f"{FREI}(...{json.dumps(seite((P3[k][0] + P3[(k + 1) % len(P3)][0]) / 2, (P3[k][1] + P3[(k + 1) % len(P3)][1]) / 2))})")), None)
        m = [(P3[k][0] + P3[(k + 1) % len(P3)][0]) / 2, (P3[k][1] + P3[(k + 1) % len(P3)][1]) / 2]
        ziehe(m, [m[0] + 1.0, m[1] + 1.0]); P4 = L()[0]
        ck('a drag at a side sets a new corner', len(P4) == len(P3) + 1 and min(dist(p, [m[0] + 1, m[1] + 1]) for p in P4) < 0.25, json.dumps([k, len(P3), len(P4)]))
        pg.keyboard.press('Delete'); steps(3); P5 = L()[0]
        ck('Entf takes the chosen corner out', len(P5) == len(P3), json.dumps(len(P5)))
        # ---------------- the fences ----------------
        pg.click('#ggluft [data-luft-was=zaun]'); steps(4); F0 = L(); lib.page_shot(pg, OUT, '3_zaun')
        ck("„Zäune“: today's fence with its corners", len(F0) >= 1 and len(F0[0]) >= 3, json.dumps([len(f) for f in F0]))
        i = freieEcke(F0[0]); a = F0[0][i]; ziehe(a, [a[0] + 1.6, a[1] - 1.2]); F1 = L() # (well over the few pixels that still count as a tap)
        ck('a corner of the fence dragged: the fence is built anew there', dist(F1[0][i], [a[0] + 1.6, a[1] - 1.2]) < 0.25 and dist(J("FENCES[0].pts")[i], F1[0][i]) < 0.02 and gespeichert()['fences'], json.dumps([a, F1[0][i]]))
        tor = J("FENCES[0].gate"); ck('its gate is still there', tor is not None and E("!!DOORS.ronaldgate"), str(tor))
        pg.click('#ggluft [data-luft=zneu]'); steps(4); F2 = L()
        ck('„Neuer Zaun“: 5 m in the middle of the picture', len(F2) == len(F1) + 1 and abs(dist(*F2[-1]) - 5) < 0.02, json.dumps(F2[-1]))
        pg.click('#ggluft [data-luft=zart]'); steps(3); pg.click('#ggluft [data-luft=ztor]'); steps(3)
        f = J("(f => ({ kind: f.kind, gate: f.gate }))(FENCES[FENCES.length - 1])"); ck('of wood, with a gate', f['kind'] == 'wood' and f['gate'] is not None, json.dumps(f))
        lib.page_shot(pg, OUT, '4_neuer_zaun')
        # ---------------- the page loaded anew ----------------
        want = [G(), L()]; lib.boot(pg, port, Q); bereit() # (the same page: what the browser keeps is there)
        g = G(); L2 = J("SITEPLAN.zaeune().map(f => f.pts)"); st = J("STREAM.GARTEN")
        ck('after loading anew: the border and the fences as they were put right; the lawn is laid along the new border',
           len(g) == len(want[0]) and max(dist(p, q) for p, q in zip(g, want[0])) < 0.01 and len(L2) == len(want[1]) and max(dist(p, q) for f, h in zip(L2, want[1]) for p, q in zip(f, h)) < 0.02
           and len(st) == len(g) and max(dist(p, q) for p, q in zip(g, st)) < 0.01, json.dumps([len(g), len(want[0]), len(st), [len(f) for f in L2]]))
        pg.click('#ggluft [data-luft-was=zaun]'); steps(3)
        n = len(L2); q = L2[-1]; pg.mouse.click(*seite((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2)); steps(3); pg.click('#ggluft [data-luft=zweg]'); steps(3)
        ck('a fence chosen at its line and taken away', len(L()) == n - 1, json.dumps([n, len(L())]))
        pg.click('#ggluft [data-luft-was=grenze]'); steps(3); pg.click('#ggluft [data-luft=gzur]'); steps(3)
        ck('„Zurück zur Vorlage“: the given border again', len(G()) == len(g0) and max(dist(p, q) for p, q in zip(G(), g0)) < 0.01 and not (gespeichert().get('heute') or {}).get('grenze'), json.dumps(len(G())))
        pg.click('#ggluft [data-luft-was=dinge]'); steps(3); ck('„Häuser und Dinge“ again: dragging puts houses right', E("GGLUFT.richtig") and E("document.querySelectorAll('#topsvg .gg-luft-e').length") == 0, '')
        p = seite(*J('LAGE.C')); pg.mouse.move(*p); steps(1); pg.mouse.down(); pg.mouse.up(); steps(2)
        t = E("[...document.querySelectorAll('.toast')].map(e => e.textContent).join(' ')"); ck('the garage on the slab says why it does not move', 'Garage bleibt stehen' in t, t[:160])
        lib.page_shot(pg, OUT, '5_dinge')
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
    pg.close()
    ck.errors(errs); ck.done()

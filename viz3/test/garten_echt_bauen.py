# echt-bauen, all topics together: the four annexes at the bungalow's south gable as they stand, then people building different things – a
# veranda, a garden house, a dry-stone wall, a pond – each at a few steps, in the workplace of the garden mode (`?gg=1`). Every kind of
# the catalogue that has a building plan is started once and jumps to its end. Pictures in out/garten_echt_bauen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9171 --serve garten_echt_bauen
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_echt_bauen')
ck = lib.Checks('garten_echt_bauen')
# the middle of the south gable, outwards, along it to the west
M, N, U = (8.84, 5.81), (-0.1045, -0.9945), (-0.9945, 0.1045)

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 768, errs, tier='mittel')
    lib.boot(pg, port, '?gg=1')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def shot(name):
        steps(2)
        E("new Promise(r => requestAnimationFrame(() => r()))")
        lib.page_shot(pg, OUT, name)

    def sehen(i):
        # the finished thing from three sides, without panels
        d = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {i}); return {{ x: it.x, y: it.y }}; }})()")
        for k, (g, el, r) in enumerate([(186, 8, 8.5), (150, 16, 9.5), (222, 14, 9.0)]):
            E(f"GAME.orbit({g}, {el}, {r}, [{d['x']}, {d['y']}, 1.4])")
            steps(6)
            lib.shot(pg, OUT, f'{NAME}_{k}')

    def schau(i, name, wann):
        E(f"GGSCHAU.starte({i}, {{ art: 'zuschauen' }})")
        E("KERN.until(() => GGSCHAU.an && GGSCHAU.B && GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da()), 90)")
        w = J("({ n: GGSCHAU.B.N, teile: GGSCHAU.B.W.teile.length, not: !!GGSCHAU.B.W.not })")
        for k, t in wann:
            s = max(0, min(w['n'] - 1, int(round(k * (w['n'] - 1))) if isinstance(k, float) else k))
            E(f"(() => {{ const B = GGSCHAU.B; B.zu({s}); B.spiel(true); B.springe(); }})()")
            for _ in range(int(t / 0.1)):
                E("GAME.step(0.1)")
            E("GGSCHAU.B.springe()")
            shot(f'{name}_schritt{s + 1:02d}')
        E("GGSCHAU.ende()")
        steps(4)
        return w

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        # ---- the four annexes at the south gable, set as Falko sets them: from the library near the wall ----
        for typ in ['anbau-wintergarten', 'anbau-raum', 'anbau-veranda', 'anbau-vordach']:
            NAME = typ[6:]
            i = E(f"GBAU.add('{typ}', {M[0] + N[0] * 1.7}, {M[1] + N[1] * 1.7}, {{}})")
            steps(8)
            E("window.GBPLATZ && GBPLATZ.raeumen(" + str(i) + "); GG.waehle(null)")
            steps(4)
            d = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), B = GBAU.built(it); return {{ form: B.o.form || '', w: B.o.w, d: B.o.d, teile: B.parts.length, werk: !!(window.GBWERK && GBWERK.planVon(B)), warn: GBAU.ui.warns.filter(w => w.id === {i} && w.lvl === 'warn').map(w => w.k) }}; }})()")
            print(NAME, json.dumps(d, ensure_ascii=False), flush=True)
            ck(f'{NAME} at the south gable: a saddle roof under the verge, with a building plan', d['form'] == 'giebel' and d['werk'], json.dumps(d))
            sehen(i)
            if typ == 'anbau-veranda':
                w = schau(i, 'veranda', [(9, 5), (12, 6), (25, 5)])
                ck('the veranda is built with a plan of its own', w['n'] >= 20 and not w['not'], json.dumps(w))
            E(f"GBAU.remove({i})")
            steps(3)
        # ---- other things being built, on open ground in the south ----
        for typ, name, wann in [('laube', 'laube', [(0.2, 5), (0.42, 5), (0.6, 5), (0.85, 5)]), ('trockenmauer', 'trockenmauer', [(0.35, 5), (0.7, 5)]), ('teich', 'teich', [(0.4, 5), (0.8, 5)])]:
            if not E(f"!!GBKAT.typ('{typ}')"):
                print('no kind', typ, flush=True)
                continue
            i = E(f"GBAU.add('{typ}', 3.5, -28, {{ az: 180 }})")
            steps(6)
            w = schau(i, name, wann)
            print(name, json.dumps(w), flush=True)
            ck(f'{name}: built by people with a plan of its own', w['n'] >= 3 and not w['not'], json.dumps(w))
            E(f"GBAU.remove({i})")
            steps(3)
        # ---- every kind of the catalogue: its plan can be made and shown from the first to the last step ----
        r = J("""(() => { const out = { mit: 0, ohne: [], fehler: [] };
          for (const T of GBKAT.TYPEN) { try { const B = GBBAU.build(T.id, {}), W = GGSCHAU.plan(B); if (!W) { out.ohne.push(T.id); continue; } if (W.not) out.ohne.push(T.id + '*'); else out.mit++; } catch (e) { out.fehler.push(T.id + ': ' + e.message); } }
          return out; })()""")
        print('plans', json.dumps(r, ensure_ascii=False), flush=True)
        ck('every kind of the catalogue can be planned without an error', not r['fehler'] and r['mit'] >= 30, json.dumps(r, ensure_ascii=False)[:600])
        okgl, gl = lib.check_gl(pg, 16)
        ck('no broken shader', okgl, json.dumps(gl)[:300])
    except Exception as ex:
        ck('the test ran through', False, repr(ex)[:600])
        try:
            shot('fehler')
        except Exception:
            pass
    ck.errors(errs)
ck.done()

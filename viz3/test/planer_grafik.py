# planer/grafik: what the graphics card gets, and what happens when it gives up (docs/planer/grafik.md)
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_grafik        one part only: planer_grafik:programme
import sys, os
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HIER, os.path.join(HIER, '..', '..', 'tools', 'planer')]
import lib, glsl
port = int(sys.argv[1]); TEILE = sys.argv[2:] or ['programme']; ck = lib.Checks('planer_grafik'); errs = []
ORT = f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel'

def programme(b):
    """no surface works through lines that can do nothing here, and none is so large that a driver gives up (28.12.2026: a new laptop's did, over the ground)"""
    pg = lib.page(b, 900, 560, errs); pg.add_init_script(glsl.LAUSCHER); pg.goto(ORT); pg.wait_for_function('window.PAV_LOADED', timeout=120000); pg.wait_for_function('DETAIL.ready', timeout=120000)
    L = pg.evaluate('GLSL.map(p => p.f)'); G = sorted(((glsl.groesse(f), i) for i, f in enumerate(L)), reverse=True); boden = [f for f in L if 'vec4 gPaint' in f]
    ck('there is one program for the ground', len(set(boden)) == 1, str(len(boden)))
    ck('no program reads light baked for a house that does not stand here', not [f for f in L if 'uGIA' in f or 'uSVOn' in f], str(sum('uGIA' in f for f in L)))
    ck('no lamp is dimmed round the pavilion of the other garden', not [f for f in L if 'svLeakF' in f], str(sum('svLeakF' in f for f in L)))
    haupt = glsl.funktionen(boden[0])[0]['main'][0][1] if boden else ''
    ck('the grain of the land is reckoned once for a place', haupt.count('landKorn(') == 1 and 'landDetail(' not in haupt, str([haupt.count('landKorn('), haupt.count('landDetail(')]))
    f = sorted(((n, w) for t in L if glsl.groesse(t) > 9000 for w, n in glsl.frueh(t).items() if n > 2 and w != 'textureCubeUV'), reverse=True)   # (three's own, called three times, holds)
    ck('no large program calls a function that leaves early more than twice (on Windows the compiler runs out of its stack)', not f, str(f[:4]))
    ck('the largest program stays below 27000 characters', G[0][0] <= 27000, str([g for g, _ in G[:5]])); pg.context.close()

with lib.browser() as b:
    for t in TEILE: globals()[t](b)
ck.errors(errs, ['404']); ck.done()

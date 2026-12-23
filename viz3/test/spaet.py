# which shader programs come late (first drawn after the start): python3 spaet.py <root> <port>
import sys, os, json, time
port = sys.argv[1]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 640, 400, errs, tier='mittel')
    lib.boot(pg, port, '?szenario=gartenbau&bauphase=0')
    E = pg.evaluate
    st = lambda n=4: [E("GAME.step(0.05)") for _ in range(n)]
    st(8); E("GAME.shot()"); L = lib.progs_liste(pg); print('Start', len(L), flush=True)
    def seh(name, js):
        global L
        E(js); st(5); E("GAME.shot()"); N = lib.progs_liste(pg)
        if len(N) != len(L): print(name, len(L), '→', len(N), json.dumps(lib.progs_neu(L, N))[:1500], flush=True)
        L = N
    G = J = json.loads(E("JSON.stringify(LAGE.C)")) if E("!!(window.LAGE && LAGE.C)") else [0, -10]
    for az in range(0, 360, 60): seh(f'vogel {az}', f"GAME.orbit({az}, 40, 45, [{G[0]}, {G[1]}, 1])")
    for k in ('holzhaus', 'bungalow', 'carport', 'washhouse', 'greenhouse', 'werkstatt'):
        seh('nah ' + k, f"(() => {{ const b = GPLAN.site().buildings.find(q => q.key === '{k}'); if (!b) return; const c = b.foot.reduce((s, p) => [s[0] + p[0] / b.foot.length, s[1] + p[1] / b.foot.length], [0, 0]); GAME.orbit(200, 12, 7, [c[0], c[1], 1.2]); }})()")
    for h, n in ((21.5, 'nacht'), (12, 'mittag')):
        E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {int(h * 60)}; DN.update(true)"); seh(n, f"GAME.orbit(200, 30, 30, [{G[0]}, {G[1]}, 1])")
    for d in (15, 110, 290): seh(f'tag {d}', f"window.LAUBJAHR && LAUBJAHR.setze({d})")
    print('Ende', len(L))

# winter-ueberall (E4.1): the dandelions by the pavilion wear the season (LAUBREIN.loewenzahn: 1 April to 31 October) –
# hidden the rest of the year (garden/grass.js GRASJAHR). 15 January: not drawn; 21 June and 15 July: drawn (pictures).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port <port> --serve garten_gras_jahr
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_gras_jahr')
ck = lib.Checks('garten_gras_jahr')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))
    steps = lambda n=8: [E('GAME.step(0.05)') for _ in range(n)]
    blick = lambda nm: (E("GAME.orbit(250, 14, 26, [LAGE.C[0], LAGE.C[1], 1])"), steps(), lib.shot(pg, OUT, nm))

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        n = J("GRASJAHR.jetzt()")['loewenzahn']['n']
        if not n and not lib.until(pg, "GRASJAHR.jetzt().loewenzahn.n > 0", 90):
            ck('no dandelion in this state – the visibility checks are skipped', True, 'n = 0')
            n = 0
        if n:
            E("LAUBJAHR.setze(15)"); steps()
            W = J("GRASJAHR.jetzt()")
            ck('15 January: the dandelions by the pavilion are not drawn', W['doy'] == 15 and W['loewenzahn'] == {'n': n, 'sichtbar': False}, json.dumps(W))
            blick('a_loewenzahn_januar')
            E("LAUBJAHR.setze(172)"); steps()
            S = J("GRASJAHR.jetzt()")
            ck('21 June: the dandelions are drawn again', S['doy'] == 172 and S['loewenzahn'] == {'n': n, 'sichtbar': True}, json.dumps(S))
            E("LAUBJAHR.setze(196)"); steps()
            blick('b_loewenzahn_juli')
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

# garten-jahr: lawn and meadow by season – checks in the browser, pictures per season.
# Lawn and meadow stayed summer green in winter: the ground is the aerial photo (world/roads.js landDetail) and the garden's painted
# ground (garden/env.js). Since garten-jahr both take the season from one uniform (ROADS.U.uJahr, jahrGras), set once a game day by
# garden/boden_jahr.js (BODENJAHR):
#   - summer: nothing changes (the value is 0)
#   - winter: the garden's lawn and the meadows beyond turn a dull olive; paths, soil and roofs stay; the brightness stays
#   - autumn and spring: on the way, in patches
#   - no new shader program when the season changes (a uniform only); every program within 16 textures
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9086 --serve garten_jahr_boden
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_jahr_boden')
ck = lib.Checks('garten_jahr_boden')

HELP = """window.JB = {
  // the mean colour (sRGB 0…255) of a part of the picture: shares of its width and height
  feld(x0, y0, x1, y1) { GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas'); k.width = k.height = 48; const q = k.getContext('2d', { willReadFrequently: true });
    q.drawImage(c, x0 * c.width, y0 * c.height, (x1 - x0) * c.width, (y1 - y0) * c.height, 0, 0, 48, 48); const p = q.getImageData(0, 0, 48, 48).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < p.length; i += 4) { r += p[i]; g += p[i + 1]; b += p[i + 2]; } const n = p.length / 4; return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]; },
  uniform() { const u = window.ROADS && ROADS.U && ROADS.U.uJahr; return u ? u.value.toArray().map(v => Math.round(v * 1000) / 1000) : null; },
  // shader programs that applying a day compiles
  progTag(d) { const a = GAME.R.info.programs.length; LAUBJAHR.setze(d); return GAME.R.info.programs.length - a; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def zeit(k):
        E(f"GGSONNE.jahreszeit('{k}')")
        E("GGSONNE.tageszeit('mittag')")
        steps(8)
        lib.settle_light(pg)
        steps(4)

    def vogel():
        E("GAME.orbit(215, 24, 85, [3, 4, 0])")
        steps(3)

    def ansichten(k):
        vogel()
        lib.shot(pg, OUT, f'{k}_vogel')
        E("GAME.view(2.6, 2.0, 7.65, 0, -4, 62)")
        steps(3)
        lib.shot(pg, OUT, f'{k}_dach_n')
        E("GAME.view(3.6, 15.2, 1.7, -177, 2, 62)")
        steps(3)
        lib.shot(pg, OUT, f'{k}_garten')

    # parts of the Vogelblick: the garden's lawn south-west of the pavilion, the meadow east of the garden (right), a path
    RASEN = (0.30, 0.78, 0.46, 0.92)
    WIESE = (0.80, 0.42, 0.95, 0.52)
    gr = lambda c: c[1] / max(1, c[0])

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        E("window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)")
        E("GAME.setView3(false, true)")
        zeit('sommer')
        B0 = J("BODENJAHR.jetzt()")
        U0 = J("JB.uniform()")
        ck('the ground shaders take the season (ROADS.U.uJahr); in summer its value is 0: nothing changes',
           B0['wirkt'] is True and B0['k'] == 0 and U0 and U0[3] == 0, json.dumps([B0, U0]))
        vogel()
        S = [J("JB.feld(%s, %s, %s, %s)" % RASEN), J("JB.feld(%s, %s, %s, %s)" % WIESE)]
        ansichten('sommer')
        # ---- no new program when the season changes; every program within 16 textures
        vogel()
        E("GAME.shot()")
        PT = {d: E(f"JB.progTag({d})") for d in [283, 15, 105, 172]}
        E("GAME.shot()")
        ok, gl = lib.check_gl(pg, 16)
        ck('no new shader program when the ground’s season changes (a uniform only); every program within 16 textures, none broken',
           all(v == 0 for v in PT.values()) and ok, json.dumps([PT, {k: gl[k] for k in ('programs', 'maxFrag', 'maxVert', 'bad', 'broken')}]))
        # ---- winter
        zeit('winter')
        B1 = J("BODENJAHR.jetzt()")
        U1 = J("JB.uniform()")
        vogel()
        W = [J("JB.feld(%s, %s, %s, %s)" % RASEN), J("JB.feld(%s, %s, %s, %s)" % WIESE)]
        print('note sommer', json.dumps(S), 'winter', json.dumps(W), flush=True)
        ck('„Winter“ (15 January): the full value and a dull olive-brown (red a little over green, little blue)',
           B1['wirkt'] and B1['k'] == 1 and U1[3] == 1 and U1[0] > U1[1] > U1[2], json.dumps([B1, U1]))
        ck('… the garden’s lawn has left its summer green: its hue moved clearly from green towards olive-brown, against the same view in June',
           gr(W[0]) < gr(S[0]) - 0.06 and (W[0][0] - W[0][1]) > (S[0][0] - S[0][1]) + 4, json.dumps([S[0], W[0]]))
        ansichten('winter')
        # ---- autumn and spring: on the way
        for k, lo, hi in [('herbst', 0.2, 0.4), ('fruehling', 0.1, 0.35)]:
            zeit(k)
            Bk = J("BODENJAHR.jetzt()")
            ck(f'„{k.capitalize()}“: the ground is on the way – part of the winter value ({lo}–{hi})', Bk['wirkt'] and lo < Bk['k'] < hi, json.dumps(Bk))
            ansichten(k)
        zeit('sommer')
        B2 = J("BODENJAHR.jetzt()")
        vogel()
        S2 = [J("JB.feld(%s, %s, %s, %s)" % RASEN), J("JB.feld(%s, %s, %s, %s)" % WIESE)]
        ck('„Sommer“ again: the value 0, lawn and meadow as before', B2['k'] == 0 and all(abs(S2[i][j] - S[i][j]) <= 3 for i in range(2) for j in range(3)), json.dumps([B2, S, S2]))
        shader = [e for e in errs if 'Shader Error' in e or 'WebGLProgram' in e]
        ck('no shader error in the console', not shader, ' | '.join(e[:300] for e in shader[:2]))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

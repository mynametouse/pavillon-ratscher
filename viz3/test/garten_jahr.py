# garten-jahr: the seasons beyond the garden's own trees – checks in the browser, pictures of the whole picture per season.
# Falko, 15.12.2026: „Sieht nicht echt genug aus“. Since V21a the garden's trees follow the game's date; around them the picture
# broke: the village's trees (world/ratscher.js) wore June all year, lawn and meadow stayed summer green in January.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9086 --serve garten_jahr
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_jahr')
ck = lib.Checks('garten_jahr')

# the views: [name, x, y, eye above the ground, yaw (0 north, 90 east), pitch, fov]
BLICKE = [
    ['garten', 3.6, 15.2, 1.7, -177, 2, 62],
    ['dach_n', 2.6, 2.0, 7.65, 0, -4, 62],
    ['dach_o', 2.6, 2.0, 7.65, 90, -4, 62],
    ['dach_s', 2.6, 2.0, 7.65, 180, -4, 62],
    ['dach_w', 2.6, 2.0, 7.65, 270, -4, 62],
]

HELP = """window.JA = {
  // what the village draws its trees with: 3D leaf meshes by kind and level, far cards by picture
  dorf() { const R = RATSCHER, o = { nah: {}, netze: 0, fern: { netze: R.trees.length, karten: 0, art: {} }, mat: null };
    const art = m => Object.keys(TREES).find(k => TREES[k] && TREES[k].leaf === m) || null;
    for (const im of R.mid) { const k = art(im.material); if (!k) continue; const K = TREES[k], st = im.geometry === K.lgFar ? 1 : im.geometry === K.lgFar2 ? 2 : im.geometry === K.lg ? 0 : 9;
      o.netze++; const q = o.nah[k] || (o.nah[k] = { netze: 0, baeume: 0, stufen: {} }); q.netze++; q.stufen[st] = (q.stufen[st] || 0) + 1; if (st === 1 || st === 9) q.baeume += im.count; }
    for (const im of R.trees) { const a = im.geometry.attributes.aKind; if (!a) continue; o.fern.karten += a.count; for (let i = 0; i < a.count; i++) { const v = Math.round(a.getX(i)); o.fern.art[v] = (o.fern.art[v] || 0) + 1; } }
    const m = R.trees[0] && R.trees[0].material; if (m) o.mat = { alphaTest: m.alphaTest, farbe: m.color.getHex(), bild: m.map && m.map.image ? [m.map.image.width, m.map.image.height] : null };
    return o; },
  programme: () => GAME.R.info.programs.length,
  boden() { const o = { wx: window.WXBODEN ? { n: WXBODEN.count(), S: WXBODEN.S } : null, bw: null }; try { o.bw = BEWUCHS.state(); } catch (e) { o.bw = String(e); } return o; },
  datum: () => DN.dateStr(CLOCK.t, true),
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def bilder(zeit):
        for name, x, y, z, yaw, pitch, fov in BLICKE:
            E(f"GAME.view({x}, {y}, {z}, {yaw}, {pitch}, {fov})")
            steps(3)
            lib.shot(pg, OUT, f'{zeit}_{name}')
        E("GAME.orbit(215, 24, 85, [3, 4, 0])")
        steps(3)
        lib.shot(pg, OUT, f'{zeit}_vogel')

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        D0 = J("JA.dorf()")
        P0 = E("JA.programme()")
        print('note dorf', json.dumps(D0), flush=True)
        print('note boden', json.dumps(J("JA.boden()"))[:3000], flush=True)
        ck('the village draws 3D trees near the garden and far cards beyond', D0['netze'] > 0 and D0['fern']['karten'] > 1000, json.dumps([D0['netze'], D0['fern']['karten']]))
        for zeit in ['sommer', 'herbst', 'winter', 'fruehling']:
            E(f"GGSONNE.jahreszeit('{zeit}')")
            E("GGSONNE.tageszeit('mittag')")
            steps(8)
            lib.settle_light(pg)
            steps(4)
            print('note', zeit, E("JA.datum()"), json.dumps(J("LAUBJAHR.jetzt().arten"))[:1500], flush=True)
            bilder(zeit)
        P1 = E("JA.programme()")
        ck('no new shader program through the year', P1 == P0, f'{P0} -> {P1}')
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

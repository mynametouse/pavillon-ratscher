# feat/einrichtung-draussen (Falko, 20.12.2026: „Obwohl es hier die Kategorie ‚draußen‘ gibt, können diese Objekte (wie z. B.
# Hängematten) nur innen platziert werden“): a thing for outdoors stands on free ground – in the Vogelblick the preview follows the pointer
# over the lawn and a click sets it, on foot it stands where the crosshair meets the ground; once set it is a thing of its own in the
# garden (gbau/gb_katalog.js 'ding'), chosen by its outline like any planned thing.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8951 --serve einrichtung_draussen
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('einrichtung_draussen')
ck = lib.Checks('einrichtung_draussen')
X, Y = 8.0, -16.0

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.boot(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def schirm(x, y):
        return J(f"(() => {{ const v = new THREE.Vector3({x}, KERN.ground({x}, {y}), {-y}).project(GAME.cam), c = document.querySelector('canvas'), r = c.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }})()")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        E("0")
        # ---- the Vogelblick over the lawn: the preview follows the pointer, a click sets the thing on its own
        E(f"GG.ansicht('vogel', {{ x: {X}, y: {Y} }})")
        steps(40)
        time.sleep(1.0)
        steps(10)
        E("GG.arm('moebel', 'haengematte')")
        steps(4)
        pt = schirm(X, Y)
        pg.mouse.move(pt[0], pt[1])
        steps(6)
        raf(2)
        g = J("GGEINR.geist()")
        ck('Vogelblick: the hammock follows the pointer over the lawn', bool(g and g.get('frei') and abs(g['x'] - X) < 1.5 and abs(g['y'] - Y) < 1.5), json.dumps(g))
        pg.mouse.click(pt[0], pt[1])
        steps(10)
        time.sleep(0.6)
        steps(10)
        D = J("GBAU.state.items.filter(i => i.typ === 'ding').map(i => ({ id: i.id, x: i.x, y: i.y, d: i.o.moebel && i.o.moebel[0] && i.o.moebel[0].d }))")
        ok = len(D) == 1 and D[0]['d'] == 'haengematte' and abs(D[0]['x'] - X) < 1.5 and abs(D[0]['y'] - Y) < 1.5
        ck('a click sets it on the lawn: a thing of its own in the garden', ok, json.dumps(D))
        A = D[0]['id'] if D else 0
        steps(10)
        raf(2)
        sh = J(f"(() => {{ const E = GGINNEN.ALL.get({A}); return E ? {{ things: E.things.length, sichtbar: !!(E.group && E.group.parent), name: GB3D.LIVE.get({A}).B.facts.name }} : null; }})()")
        ck('it is drawn (the thing in its own group) and called by its name', bool(sh and sh['things'] == 1 and sh['sichtbar'] and sh['name'] == 'Hängematte im Gestell'), json.dumps(sh))
        lib.page_shot(pg, OUT, 'a_vogel')
        # ---- chosen like any planned thing: by its outline, nothing armed
        E("GG.arm(null)")
        steps(4)
        pt = schirm(D[0]['x'], D[0]['y']) if D else pt
        pg.mouse.click(pt[0], pt[1])
        steps(6)
        s = J("GG.sel")
        ck('a click on it chooses it as a planned thing', bool(s and s.get('art') == 'bau' and s.get('id') == A), json.dumps(s))
        # ---- on foot: the preview where the crosshair meets the ground, a click sets a second one
        E(f"GG.ansicht('fuss', {{ x: {X + 6}, y: {Y + 5} }})")
        steps(40)
        time.sleep(1.0)
        steps(10)
        E("GAME.P.pitch = -30")
        E("GG.arm('moebel', 'liegestuhl')")
        steps(8)
        raf(2)
        g2 = J("GGEINR.geist()")
        ck('on foot: the preview stands on the ground before the walker', bool(g2 and g2.get('frei')), json.dumps(g2))
        c = J("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        pg.mouse.click(c[0], c[1])
        steps(8)
        n2 = J("GBAU.state.items.filter(i => i.typ === 'ding').map(i => i.o.moebel[0].d)")
        ck('a click sets it there', sorted(n2) == ['haengematte', 'liegestuhl'], json.dumps(n2))
        lib.page_shot(pg, OUT, 'b_fuss')
        # ---- „Rückgängig“ takes it back
        E("GBAU.undo()")
        steps(6)
        n3 = J("GBAU.state.items.filter(i => i.typ === 'ding').length")
        ck('„Rückgängig“ takes the last one back', n3 == 1, n3)
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

# feat/garten-gestalt (Falko, 19.12.2026): the eight design styles in the shelf „Ideen“ – a card per style with a sketch, a click lays the
# whole garden in its style into a draft on the garden of today (phase 0, from above), nothing the app's advisers warn about; „Noch eine“
# draws the next garden in the same style. Pictures of every style from above in out/garten_gestalt/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9075 --serve garten_gestalt
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_gestalt')
ck = lib.Checks('garten_gestalt')
MIT_DEM_DING = {'aussenbereich', 'ofen', 'feuer-regel', 'frost'}
PFL_MIT = {'frost', 'boden', 'schutz'}

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def warte(js, s=120):
        t0 = time.time()
        while time.time() - t0 < s:
            if E(js):
                return round(time.time() - t0, 1)
            steps(2)
            raf(1)
            time.sleep(0.3)
        return None

    def berater():
        st = J("""({ warn: GBAU.warnings.filter(w => w.lvl === 'warn' || w.lvl === 'hint').map(w => w.lvl + ' ' + w.k + ': ' + w.text),
              pw: GPLAN.warnings.map(w => w.level + ' ' + w.key + ': ' + w.text) })""")
        bad = [w for w in st['warn'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in MIT_DEM_DING]
        badp = [w for w in st['pw'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in PFL_MIT]
        return bad + badp

    try:
        lib.garten(pg, port, '?modus=garten&gg=1')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1')")
        steps(6)
        raf()
        E("GG.bibliothek.zeige('ideen')")
        raf(3)
        dt = warte("GGIDEEN.regal.stile >= 8", 300)
        raf(2)
        n = E("document.querySelectorAll('#ggbib .gg-card').length")
        ck('the eight styles appear as cards with a sketch, before everything else', dt is not None and n >= 8, f'{n} cards after {dt} s')
        lib.page_shot(pg, OUT, '0_regal')
        stile = J("GBIDEEN.D.GESTALT.map(g => g.id)")
        alle_ok = True
        for i, sid in enumerate(stile):
            E(f"GGIDEEN.stilKarte({i})")
            steps(8)
            raf(3)
            st = J("""({ r: GGIDEEN.regal, cur: GBAU.state.entw.cur, n: GBAU.state.items.length, pf: (GPLAN.state && GPLAN.state.plants ? GPLAN.state.plants.length : -1),
                   phase: window.PHASE | 0, ansicht: GG.ansichtNow() })""")
            bad = berater()
            ok = st['n'] >= 10 and st['phase'] == 0 and st['ansicht'] == 'vogel' and st['r']['letzte'] and st['r']['letzte']['gestalt'] == sid and not bad
            alle_ok = alle_ok and ok
            ck(f'style {sid}: the whole garden in a draft, phase 0, from above, nothing the advisers warn about', ok,
               json.dumps({'n': st['n'], 'pf': st['pf'], 'cur': st['cur'], 'gezeigt': st['r']['gezeigt'], 'bad': bad[:3]}, ensure_ascii=False))
            lib.shot(pg, OUT, f'{i + 1}_{sid}', 0.9)
        # „Noch eine“: the next garden in the style of the last card
        vorher = J("GGIDEEN.regal.letzte")
        pg.click('#ggbib .gg-ideen-noch')
        dt = warte("!GGIDEEN.laeuft && GGIDEEN.regal.karten >= 1", 120)
        steps(6)
        raf(2)
        nach = J("GGIDEEN.regal.letzte")
        ck('„Noch eine“ draws the next garden in the same style (the curated ones first)', dt is not None and nach and nach['gestalt'] == vorher['gestalt'] and nach['seed'] != vorher['seed'],
           json.dumps({'vorher': vorher, 'nach': nach}))
        lib.shot(pg, OUT, '9_noch_eine', 0.9)
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, str(e)[:300])
    ck.errors(errs)
    ck.done()

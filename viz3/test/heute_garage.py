# heute: the planner starts from the garden of today – the old tin garage on its slab, not the large pavilion (Falko, 23.12.2026 01:27: „der
# große zweistöckige Pavillon … existiert noch nicht und soll in der Standardvariante auch nicht angezeigt werden, sondern nur optional
# hinzugefügt werden können … grundsätzlich wollen wir vom jetzigen Heute-Stand ausgehen, wo die Garage noch da steht“). With a real mouse:
#   - the shelf „Bestand“ begins with the garage, nowhere in the planner a „Pavillon“; what the advisers read has the garage on the slab
#   - a click on it in the Vogelblick chooses it; its properties can move, turn, take away, replace and paint it
#   - dragged, the garage of the draft goes along with the pointer from the slab; one undo brings today's garage back
#   - turned by 15° and back it is today's garage again; taken away the slab is free to build on
#   - a warning beside it names the garage; an add-on at it says that a tin wall carries nothing
#   - the large house is the last card of the ideas and shows the garage no more while it stands; its card takes it away again
# Pictures in out/heute_garage/.   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9078 --serve heute_garage
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('heute_garage')
ck = lib.Checks('heute_garage')
HELP = """window.HG = {
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  platte: () => GBLAGE.poly([[0, 0], [4, 0], [4, 4], [0, 4]]),
  c: () => { const P = HG.platte(); return [0, 1].map(i => P.reduce((s, p) => s + p[i] / 4, 0)); },
  mitte: () => { const R = GEOH.bldRects(BUILD.garage); return [0, 1].map(i => R.reduce((s, r) => s + r.c[i], 0) / R.length); },
  st: () => ({ stand: GARAGE.stand, alt: GARAGE.alt.visible, aend: GBBEST.aend('garage'), sel: GG.sel, site: GPLAN.site().buildings.map(b => b.key) }),
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0&wetter=klar')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def landen(n=100):
        while n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            n -= 1

    def blick(az=205, el=38, r=22):
        E(f"(() => {{ const c = HG.c(); GAME.orbit({az}, {el}, {r}, [c[0], c[1], KERN.ground(c[0], c[1]) + 1]); }})()")
        steps(8)

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1')")
        E(HELP)
        steps(10)
        time.sleep(1)
        steps(4)
        raf()
        # ---- the shelf, the words, what the advisers read
        s0 = J("HG.st()")
        E("GG.bibliothek.zeige('bestand')")
        raf(3)
        namen = J("[...document.querySelectorAll('#ggbib .gg-card b')].map(q => q.textContent)")
        text = E("document.body.innerText")
        lib.page_shot(pg, OUT, '1_regal')
        ck('the shelf „Bestand“ begins with the garage; what the advisers read has it on the slab, no pavilion',
           namen[:1] == ['Garage'] and namen.count('Garage') == 1 and 'garage' in s0['site'] and 'pavillon' not in s0['site'], json.dumps([namen[:9], s0], ensure_ascii=False))
        ck('no word of the pavilion on the screen of the planner', 'Pavillon' not in text.replace('Sitzpavillon', ''), str([z for z in text.split('\n') if 'Pavillon' in z][:4]))
        # ---- a click on it in the Vogelblick
        E("GG.ansicht('vogel')")
        landen()
        blick()
        p = J("HG.scr(...HG.c(), KERN.ground(...HG.c()) + 2.3)")
        pg.mouse.click(p[0], p[1])
        time.sleep(0.6)
        steps(3)
        raf(3)
        sel = J("GG.sel")
        lib.shot(pg, OUT, '2_heute')
        lib.page_shot(pg, OUT, '2_gewaehlt')
        kn = J("[...document.querySelectorAll('#ggeig [data-gbest]')].map(q => q.dataset.gbest)")
        kopf = E("(document.querySelector('#ggeig') || {}).innerText || ''")
        ck('a click on it in the Vogelblick chooses the garage; it can be moved, turned, taken away, replaced and painted',
           sel == {'art': 'bestand', 'id': 'garage'} and {'zieh', 'l', 'r', 'weg', 'ers'} <= set(kn) and 'garage' in kopf.lower() and 'umbauen' in kopf.lower(), json.dumps([sel, kn, kopf[:200]], ensure_ascii=False))
        # ---- a drag from the slab
        c0 = J("HG.c()")
        p0 = J("HG.scr(...HG.c(), KERN.ground(...HG.c()))")
        z = [c0[0] - 5, c0[1] - 6]
        p1 = J(f"HG.scr({z[0]}, {z[1]}, KERN.ground({z[0]}, {z[1]}))")
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for i in range(1, 7):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * i / 6, p0[1] + (p1[1] - p0[1]) * i / 6)
            steps(2)
        pg.mouse.up()
        steps(6)
        raf(2)
        s1, m1 = J("HG.st()"), J("HG.mitte()")
        blick(r=30)
        lib.shot(pg, OUT, '3_gezogen')
        ck('dragged from the slab: the garage of the draft stands where the pointer let go, the old one is off the slab',
           s1['stand'] == 'neu' and not s1['alt'] and abs(m1[0] - z[0]) < 1.2 and abs(m1[1] - z[1]) < 1.2, json.dumps([s1, m1, z]))
        E("GG.verlauf.zurueck()")
        steps(6)
        s2 = J("HG.st()")
        ck('one undo: today’s garage on its slab', s2['stand'] == '' and s2['alt'] and s2['aend'] is None, json.dumps(s2))
        # ---- turned and back
        E("GG.waehle('bestand', 'garage')")
        raf(3)
        E("document.querySelector('#ggeig [data-gbest=l]').click()")
        steps(5)
        raf(2)
        s3, m3 = J("HG.st()"), J("HG.mitte()")
        E("document.querySelector('#ggeig [data-gbest=r]').click()")
        steps(5)
        raf(2)
        s4 = J("HG.st()")
        ck('turned by 15° it stands on the slab still; turned back it is today’s garage again',
           s3['stand'] == 'neu' and abs(m3[0] - c0[0]) < 0.3 and abs(m3[1] - c0[1]) < 0.3 and s4['stand'] == '' and s4['aend'] is None, json.dumps([s3, m3, c0, s4]))
        # ---- a warning beside it, an add-on at it
        i = E(f"GBAU.add('schuppen', {c0[0]}, {c0[1]}, {{ az: 0 }})")
        steps(4)
        time.sleep(0.5)
        steps(3)
        w = J(f"GBAU.warnings.filter(q => q.id === {i}).map(q => q.text)")
        E(f"GBAU.remove({i})")
        ck('a shed set on it: the adviser names the garage', any('Garage' in t for t in w) and not any('Pavillon' in t for t in w), json.dumps(w, ensure_ascii=False))
        an = J("GBPASSUNG.haeuser([], 0, null).filter(h => h.key === 'garage').map(h => [h.name, h.W.map(q => q.art)])")
        ck('its walls are tin: nothing is hung on them', len(an) == 1 and an[0][1] == ['blech'] * 4, json.dumps(an))
        # ---- taken away: the slab is free
        E("GG.waehle('bestand', 'garage')")
        raf(3)
        E("document.querySelector('#ggeig [data-gbest=weg]').click()")
        steps(5)
        raf(2)
        i = E(f"GBAU.add('sitzplatz', {c0[0]}, {c0[1]}, {{ az: 0 }})")
        steps(4)
        time.sleep(0.5)
        steps(3)
        s5, w = J("HG.st()"), J(f"GBAU.warnings.filter(q => q.id === {i} && q.lvl === 'warn').map(q => q.text)")
        blick(r=20)
        lib.shot(pg, OUT, '4_platte_frei')
        ck('taken away: the slab may be built on, no warning', s5['stand'] == 'weg' and not s5['alt'] and 'garage' not in s5['site'] and 'pavillon' not in s5['site'] and not w, json.dumps([s5, w], ensure_ascii=False))
        E(f"GBAU.remove({i})")
        E("GBAU.bestand('garage', null)")
        steps(5)
        # ---- the large house: tried out, and gone again
        E("GG.bibliothek.zeige('ideen')")
        raf(4)
        K = "[...document.querySelectorAll('#ggbib .gg-card')].pop()"
        E(K + '.click()')
        steps(6)
        raf(3)
        s6 = [E("window.PHASE | 0"), J("GPLAN.site().buildings.map(q => q.key)")]
        landen()
        blick(r=34)
        lib.shot(pg, OUT, '5_haus_als_idee')
        E(K + '.click()')
        steps(6)
        raf(2)
        s7 = [E("window.PHASE | 0"), J("HG.st()")]
        ck('the large house: one click tries it out, the next brings the garage back', s6[0] > 20 and 'pavillon' in s6[1] and s7[0] == 0 and s7[1]['alt'] and 'pavillon' not in s7[1]['site'], json.dumps([s6, s7]))
        ok, gl = lib.check_gl(pg)
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs, max {gl['maxFrag']} / {gl['maxVert']}")
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('the test ran to its end', False, repr(ex)[:400])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

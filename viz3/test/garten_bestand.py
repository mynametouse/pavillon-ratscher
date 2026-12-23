# garten-bestand (V20s): the buildings of today changed in a draft of „Garten gestalten“ (gbau/gb_bestand.js GBBEST, gg/gg_bestand.js
# GGBEST) with a real mouse and keys. Nothing at the start; a building chosen in the library has the section „Im Entwurf verändern“;
# „Abreißen“ takes the carport away – hidden with its door leaves and models, every collider and floor of it off, its doors off, no action
# inside it, not in the site the advisers read, the plan's dashed outline; the shelf still lists it and „Wieder aufbauen“ / one undo
# bring it back exactly as it was. „Verschieben“: the greenhouse dragged in the plan with the mouse (one undo step), R turns it; a drag in
# the Vogelblick; „Ersetzen …“ puts a log house in the wooden house's place (middle, direction, size; one undo takes both back). The
# change is the draft's: another draft shows the garden of today, „Vorher“ too; it is saved with the plan and comes back after a reload
# while the plan of the site (pav-site) never takes it. An idea with „Bestand darf weichen“ plans on the free ground and its draft has
# those buildings taken away; the ideas read the garden of today whatever draft is shown. Pictures in out/garten_bestand/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9071 --serve garten_bestand
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_bestand')
ck = lib.Checks('garten_bestand')

# what stands for a building of today: hidden or not, its colliders and floors (how many, how many off, a fingerprint of where they are),
# its doors, its footprint, the site the advisers read, the action inside it
HELP = """window.GBT = {
  R: k => BUILD[k].rects.map(q => ({ c: BUILD[k].tf(q.c0[0], q.c0[1]), az: q.az0 - BUILD[k].da, hx: q.hx, hy: q.hy })),
  st(k) { const B = BUILD[k], own = new Set(B.rots.map(r => r.o)); let col = 0, off = 0, walk = 0, woff = 0, fp = '';
    for (const e of GAME.COL) if (e && e[9] && own.has(e[9])) { col++; if (e[7] >= 1e8) off++; fp += e.slice(0, 8).join(',') + ';'; }
    for (const e of GAME.WALK) if (e && e[9] && own.has(e[9])) { walk++; if (e[6] >= 1e8) woff++; }
    const R = GBT.R(k), c = R[0].c, rot = B.rots.map(r => [r.o.cx, r.o.cy, r.o.c, r.o.s].map(v => Math.round(v * 1000) / 1000).join(',')).join('|');
    return { weg: !!B.weg, vis: B.root.visible, dx: B.dx, dy: B.dy, da: B.da, col, off, walk, woff, rot, fp,
      doors: B.doors.map(q => DOORS[q.key] ? { k: q.key, on: !(DOORS[q.key].ph >= 1e8), vis: DOORS[q.key].group ? DOORS[q.key].group.visible : null } : null).filter(Boolean),
      c: c.map(v => Math.round(v * 100) / 100), az: R[0].az, site: GPLAN.site().buildings.some(q => q.key === k), inWeg: GBBEST.inWeg(c[0], c[1]), aend: GBBEST.aend(k) }; },
  // a point of the site on the screen (page pixels)
  // (the frame loop stands still under a test: the camera of the view is set first – the plan's or the Vogelblick's, as SITEPLAN.ground does)
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    MISS = []

    def click(sel):
        """a real click; where something lies over the control, a click by script (counted)"""
        try:
            pg.click(sel, timeout=5000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[:120])
            E("document.querySelector(%s).click()" % json.dumps(sel))
        raf()

    def landen(n=100):
        # the camera flight between the views (gg/gg_ansicht.js) ends before a point is projected or clicked
        k = 0
        while k < n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1
        return k

    def blick(k, az=210, el=32, r=24):
        E(f"""(() => {{ const c = GBT.R('{k}')[0].c, g = KERN.ground(c[0], c[1]) || 0; GAME.orbit({az}, {el}, {r}, [c[0], c[1], g + 1]); }})()""")
        steps(8)

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        site0 = E("localStorage.getItem('pav-site')")
        E(HELP)
        st = J("({ n: GBBEST.S.n, best: GBBEST.alle(), weg: GBBEST.KEYS.filter(k => BUILD[k] && BUILD[k].weg), api: !!window.GGBEST && typeof GBAU.bestand === 'function' })")
        ck('nothing at the start: no change applied, nothing taken away; the interface is there', st['n'] == 0 and st['best'] == {} and st['weg'] == [] and st['api'], json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        ck('the workplace is on with the mode', E("!!(window.GG && GG.on)"))
        progs0 = E("(GAME.R.info.programs || []).length")
        # ---- the carport taken away with the button of its section
        cp0 = J("GBT.st('carport')")
        E("GG.waehle('bestand', 'carport'); GG.ansicht('vogel')")
        steps(6)
        raf()
        blick('carport')
        lib.shot(pg, OUT, 'a1_carport')
        sec = J("""(() => { const s = document.querySelector('#ggeig section[data-teil="bestand-aendern"]'); return s ? { h: s.querySelector('h4').textContent, knoepfe: [...s.querySelectorAll('[data-gbest]')].map(b => b.dataset.gbest), note: s.querySelector('.gg-note').textContent } : null; })()""")
        ck('a building of today chosen: the section „Im Entwurf verändern“ with Verschieben, turning, Abreißen, Ersetzen',
           sec and sec['h'] == 'Im Entwurf verändern' and {'zieh', 'l', 'r', 'weg', 'ers'} <= set(sec['knoepfe']) and 'nur für diesen Entwurf' in sec['note'], json.dumps(sec, ensure_ascii=False))
        lib.page_shot(pg, OUT, 'a0_abschnitt')
        click('#ggeig [data-gbest="weg"]')
        steps(6)
        cp1 = J("GBT.st('carport')")
        lib.shot(pg, OUT, 'a2_carport_weg')
        act = J("""(() => { const c = GBT.R('carport')[0].c; const A = KERN.acts().filter(a => { try { const p = typeof a.pos === 'function' ? a.pos() : a.pos; return p && GBT.R('carport').some(r => GEOH.inRect(r, p[0], p[1])); } catch (e) { return false; } });
          return { n: A.length, inWeg: GBBEST.inWeg(c[0], c[1]) }; })()""")
        ck('„Abreißen“: hidden, every collider and floor of it off, its doors off and hidden, not in the site, no action inside it',
           cp1['weg'] and not cp1['vis'] and cp1['col'] > 0 and cp1['off'] == cp1['col'] and cp1['woff'] == cp1['walk'] and all(not d['on'] for d in cp1['doors'])
           and all(d['vis'] in (False, None) for d in cp1['doors']) and not cp1['site'] and cp1['inWeg'] and cp1['aend'] == {'dx': 0, 'dy': 0, 'da': 0, 'weg': True},
           json.dumps([cp1['col'], cp1['off'], cp1['walk'], cp1['woff'], cp1['doors'], cp1['site'], act]))
        lib.page_shot(pg, OUT, 'a3_abschnitt_weg')
        sec2 = J("""(() => { const s = document.querySelector('#ggeig section[data-teil="bestand-aendern"]'); return s ? [...s.querySelectorAll('[data-gbest]')].map(b => b.dataset.gbest) : null; })()""")
        ck('taken away it stays chosen: „Wieder aufbauen“', sec2 == ['auf'], json.dumps(sec2))
        # one undo: exactly as before
        E("GG.verlauf.zurueck()")
        steps(4)
        cp2 = J("GBT.st('carport')")
        ck('one undo: the carport stands as before – visible, colliders, floors and doors as they were',
           not cp2['weg'] and cp2['vis'] and cp2['off'] == 0 and cp2['woff'] == 0 and cp2['fp'] == cp0['fp'] and cp2['site'] and not cp2['inWeg']
           and [d['on'] for d in cp2['doors']] == [d['on'] for d in cp0['doors']], json.dumps([cp2['off'], cp2['woff'], cp2['fp'] == cp0['fp'], cp2['doors']]))
        E("GG.verlauf.vor()")
        steps(4)
        ck('redo takes it away again', J("GBT.st('carport').weg"))
        # ---- the greenhouse dragged in the plan with the mouse
        gh0 = J("GBT.st('greenhouse')")
        E("GG.waehle('bestand', 'greenhouse'); GG.ansicht('plan')")
        steps(8)
        landen()
        raf(3)
        E(f"""(() => {{ const c = GBT.R('greenhouse')[0].c; GAME.P.tx = c[0]; GAME.P.ty = c[1]; GAME.P.th = Math.min(GAME.P.th, 30); }})()""")
        steps(4)
        raf(2)
        # V20u: „Verschieben“ is on with the choice (no click on the switch)
        steps(2)
        on = J("({ an: GGBEST.S.an, pressed: document.querySelector('#ggeig [data-gbest=\"zieh\"]').getAttribute('aria-pressed') })")
        c = J("GBT.st('greenhouse').c")
        p0 = J(f"GBT.scr({c[0]}, {c[1]}, 0)")
        p1 = J(f"GBT.scr({c[0] + 3}, {c[1] - 2}, 0)")
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for t in (0.25, 0.5, 0.75, 1.0):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, steps=2)
            steps(1)
        mid = J("({ zieht: !!GGBEST.zieht, dx: BUILD.greenhouse.dx })")
        pg.mouse.up()
        steps(4)
        raf(2)
        gh1 = J("GBT.st('greenhouse')")
        lib.page_shot(pg, OUT, 'b1_plan_verschoben')
        g1 = gh1['aend'] or {'dx': 0, 'dy': 0, 'da': 0, 'weg': False}
        ck('„Verschieben“ on, the greenhouse dragged in the plan with the mouse: it follows while held, the draft has the change, the colliders moved',
           on == {'an': 'greenhouse', 'pressed': 'true'} and mid['zieht'] and gh1['aend'] and abs(g1['dx'] - 3) < 0.35 and abs(g1['dy'] + 2) < 0.35
           and gh1['rot'] != gh0['rot'] and gh1['site'] and not gh1['weg'], json.dumps([on, mid, gh1['aend'], p0, p1]))
        pg.keyboard.press('r')
        steps(4)
        gh2 = J("GBT.st('greenhouse')")
        ck('R turns it by 15°', gh2['aend'] and abs(gh2['aend']['da'] - 15) < 0.01, json.dumps(gh2['aend']))
        pg.keyboard.press('Escape')
        steps(2)
        # V20u: moving goes with the choice – Esc lets go of both; chosen again it can be dragged again
        ck('Esc lets go of the choice, and of moving with it', J("({ an: GGBEST.S.an, sel: GG.sel })") == {'an': None, 'sel': None})
        E("GG.waehle('bestand', 'greenhouse')")
        steps(2)
        E("GG.verlauf.zurueck()")
        steps(3)
        ck('one undo per change: the turn back, the drag still there', J("GBT.st('greenhouse').aend") == {'dx': g1['dx'], 'dy': g1['dy'], 'da': 0, 'weg': False}, json.dumps(J("GBT.st('greenhouse').aend")))
        # ---- the Vogelblick: dragging the chosen building there too
        E("GG.ansicht('vogel')")
        steps(6)
        landen()
        raf(2)
        blick('greenhouse', 200, 50, 26)
        if J("GGBEST.S.an") != 'greenhouse':
            E("GG.waehle('bestand', 'greenhouse')")
            steps(2)
        c = J("GBT.st('greenhouse').c")
        p0 = J(f"GBT.scr({c[0]}, {c[1]}, 0.3)")
        p1 = J(f"GBT.scr({c[0] - 2}, {c[1] + 1}, 0.3)")
        a0 = J("GBT.st('greenhouse').aend") or {'dx': 0, 'dy': 0, 'da': 0, 'weg': False}
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for t in (0.3, 0.6, 1.0):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, steps=2)
            steps(1)
        pg.mouse.up()
        steps(4)
        a1 = J("({ aend: GBT.st('greenhouse').aend, cam: [GAME.P.az, GAME.P.el] })")
        lib.shot(pg, OUT, 'b2_vogel_verschoben')
        ck('in the Vogelblick the same drag moves it (the camera stays)', a1['aend'] and abs(a1['aend']['dx'] - a0['dx'] + 2) < 0.6 and abs(a1['aend']['dy'] - a0['dy'] - 1) < 0.6,
           json.dumps([a0, a1]))
        pg.keyboard.press('Escape')
        steps(2)
        # ---- the wooden house replaced by a log house
        E("GG.waehle('bestand', 'holzhaus')")
        steps(4)
        blick('holzhaus', 160, 30, 22)
        lib.shot(pg, OUT, 'c1_holzhaus')
        n0 = E("GBAU.state.items.length")
        click('#ggeig [data-gbest="ers"]')
        steps(2)
        typen = J("[...document.querySelectorAll('#ggeig [data-gbest-typ]')].map(b => b.dataset.gbestTyp)")
        lib.page_shot(pg, OUT, 'c0_ersetzen')
        U = J("GGBEST.umriss('holzhaus')")
        click('#ggeig [data-gbest-typ="blockhaus"]')
        steps(10)
        rp = J("""(() => { const it = GBAU.state.items[GBAU.state.items.length - 1]; return { n: GBAU.state.items.length, it: { typ: it.typ, x: it.x, y: it.y, az: it.az, w: it.o.w, d: it.o.d }, weg: !!BUILD.holzhaus.weg, sel: GG.sel }; })()""")
        lib.shot(pg, OUT, 'c2_blockhaus')
        ck("„Ersetzen …“: a list of types; the log house stands in the wooden house's middle and direction, in its size as far as the type allows; the wooden house is gone; the new one chosen",
           'blockhaus' in typen and len(typen) >= 10 and rp['n'] == n0 + 1 and rp['it']['typ'] == 'blockhaus' and rp['weg'] and abs(rp['it']['x'] - U['x']) < 0.15 and abs(rp['it']['y'] - U['y']) < 0.15
           and min(abs(((rp['it']['az'] - U['az']) % 180 + 180) % 180), 180 - abs(((rp['it']['az'] - U['az']) % 180 + 180) % 180)) in (0, 90) and rp['sel']['art'] == 'bau',
           json.dumps([U, rp, typen[:4]]))
        E("GG.verlauf.zurueck()")
        steps(6)
        ck('one undo takes both back: no log house, the wooden house stands', J("({ n: GBAU.state.items.length, weg: !!BUILD.holzhaus.weg })") == {'n': n0, 'weg': False})
        E("GG.verlauf.vor()")
        steps(6)
        # ---- the small things of today are known to the adviser (V21o): a laube on the table, the table away, undo
        n0 = E("GBAU.state.items.length")
        tisch = J("(() => { const d = GBBEST.dinge().find(q => q.key === 'h:tisch'); return d ? { name: d.name, x: d.r.c[0], y: d.r.c[1] } : null; })()")
        ck("the small things of today exist (for the adviser)", tisch is not None, json.dumps(tisch, ensure_ascii=False))
        lid = E("GBAU.add('laube', %s, %s)" % (tisch['x'], tisch['y']))
        time.sleep(0.25)  # the recheck waits 120 ms
        nm = tisch['name']
        w0 = J("GBAU.warnings.filter(w => w.k === 'heute-klein' && w.id === %d).map(w => ({ lvl: w.lvl, text: w.text, grund: w.grund }))" % lid)
        lib.shot(pg, OUT, 'e_laube_auf_tisch')
        ck("a laube on today's table: the adviser names the table and says what to do",
           len(w0) == 1 and w0[0]['lvl'] == 'hint' and nm in w0[0]['text']
           and w0[0]['grund'] == 'Im Entwurf anklicken und verschieben oder entfernen. In echt vorher umräumen.',
           json.dumps(w0, ensure_ascii=False))
        E("GBAU.bestand('h:tisch', { weg: true })")
        time.sleep(0.25)
        w1 = J("GBAU.warnings.filter(w => w.k === 'heute-klein').length")
        ck("the table removed in the draft: the hint is gone", w1 == 0, str(w1))
        E("GBAU.undo()")
        time.sleep(0.25)
        w2 = J("GBAU.warnings.filter(w => w.k === 'heute-klein' && w.id === %d).length" % lid)
        ck("one undo: the table stands again, the hint is back", w2 == 1, str(w2))
        E("GBAU.remove(%d)" % lid)
        time.sleep(0.25)
        e0 = J("({ n: GBAU.state.items.length, k: GBAU.warnings.filter(w => w.k === 'heute-klein').length })")
        ck("the laube removed again: no hint, the draft unchanged", e0 == {'n': n0, 'k': 0}, json.dumps(e0))

        # ---- a tree of today felled, one undo, felled again
        T = J("GGBEST.baeume().map(b => ({ idx: b.idx, h: b.h, r: b.r, x: b.x, y: b.y }))")
        t = sorted(T, key=lambda q: -q['h'])[0]
        nt0 = E("GPLAN.site().trees.length")
        E(f"GG.waehle('baum', {t['idx']})")
        steps(3)
        sec3 = J("""(() => { const s = document.querySelector('#ggeig section[data-teil="baum-heute"]'); return s ? [...s.querySelectorAll('[data-gbaum]')].map(b => b.dataset.gbaum) : null; })()""")
        click('#ggeig [data-gbaum="weg"]')
        steps(4)
        TB = f"""(() => {{ const R = BAUMREG.get({t['idx']}), m = new THREE.Matrix4(); return {{ zero: R.inst.length > 0 && R.inst.every(([im, i]) => {{ im.getMatrixAt(i, m); return Math.abs(m.determinant()) < 1e-9; }}),
          col: R.col == null || GAME.COL[R.col][7] >= 1e8, n: GPLAN.site().trees.length, best: GBAU.state.best.baeume || [] }}; }})()"""
        tb = J(TB)
        ck("a tree of today chosen (the shelf lists the garden's trees): „Fällen“ – no crown, no trunk, not in the site; the draft has it",
           len(T) >= 3 and sec3 == ['weg'] and tb['zero'] and tb['col'] and tb['n'] == nt0 - 1 and tb['best'] == [t['idx']], json.dumps([len(T), sec3, tb, nt0]))
        E("GG.verlauf.zurueck()")
        steps(3)
        tb2 = J(TB)
        ck('one undo: the tree stands again', not tb2['zero'] and tb2['n'] == nt0 and tb2['best'] == [], json.dumps(tb2))
        E("GG.verlauf.vor()")
        steps(3)
        # ---- the draft's alone: another draft, „Vorher“, saving, the plan of the site
        best = J("GBAU.state.best")
        E("GG.entwurf.zeige('B')")
        steps(6)
        b1 = J("({ best: GBAU.state.best, weg: GBBEST.KEYS.filter(k => BUILD[k] && BUILD[k].weg), dx: BUILD.greenhouse.dx })")
        E("GG.entwurf.zeige('A')")
        steps(6)
        a2 = J("({ best: GBAU.state.best, weg: GBBEST.KEYS.filter(k => BUILD[k] && BUILD[k].weg).sort() })")
        ck("the change is the draft's: draft B shows the garden of today, back in A it is there again",
           b1['best'] == {} and b1['weg'] == [] and b1['dx'] == gh0['dx'] and a2['best'] == best and a2['weg'] == ['carport', 'holzhaus'], json.dumps([b1, a2, best]))
        E("GGANSICHT.vorher(true)")
        steps(3)
        v1 = J("GBBEST.KEYS.filter(k => BUILD[k] && BUILD[k].weg)")
        E("GGANSICHT.vorher(false)")
        steps(3)
        v2 = J("GBBEST.KEYS.filter(k => BUILD[k] && BUILD[k].weg).sort()")
        ck('„Vorher“ shows the buildings of today, „Nachher“ the draft', v1 == [] and v2 == ['carport', 'holzhaus'], json.dumps([v1, v2]))
        sv = J("JSON.parse(localStorage.getItem('pav-gbau-v1')).best")
        ck('saved with the plan (pav-gbau-v1), never in the plan of the site (pav-site)', sv == best and E("localStorage.getItem('pav-site')") == site0, json.dumps(sv))
        # ---- an idea that may take buildings away; the ideas read the garden of today
        s0 = J("GGIDEEN.site0().buildings.map(b => b.key).sort()")
        ck('the ideas read the garden of today whatever the draft shows', 'carport' in s0 and 'holzhaus' in s0, json.dumps(s0))
        idee = E("""(async () => { const i = await GGIDEEN.neu({ themen: { wellness: 1 }, dichte: 0.5, seed: 11, bestand: true });
          return i ? { best: i.best, text: i.text, n: i.items.length, frei: i.items.filter(it => Object.keys(i.best || {}).filter(k => BUILD[k]).some(k => GBT.R(k).some(r => GEOH.inRect(r, it.x, it.y)))).length } : null; })()""")
        z = J("(() => { const r = GGIDEEN.zeige(GGIDEEN.idee, { bleib: true, still: true }); return Object.assign(r, { best: GBAU.state.best, weg: GBBEST.KEYS.filter(k => BUILD[k] && BUILD[k].weg).sort() }); })()")
        steps(10)
        E("GG.ansicht('vogel', { ganz: true })")
        steps(12)
        lib.shot(pg, OUT, 'd_idee')
        # (the draft keeps a change cleaned up: { dx, dy, da, weg }; garten-bestand V20t: the small things cleared away are 'h:' + key)
        ib = {k: bool(v.get('weg')) for k, v in ((idee or {}).get('best') or {}).items()}
        # (the sacks and tarpaulins at the workshop of today go for every garden: gb_ideen_blick.js IMMER)
        zb = {k: bool(v.get('weg')) for k, v in (z.get('best') or {}).items() if k != 'h:kram'}
        bk = sorted(k for k in ib if not k.startswith('h:'))
        ck('„Bestand darf weichen“: the idea goes without one or two smaller buildings, says so, and its draft has them taken away',
           idee and 1 <= len(bk) <= 2 and idee['text'].startswith('Ohne ') and z['ok'] and zb == ib and all(ib.values())
           and z['weg'] == bk, json.dumps([idee, z], ensure_ascii=False))
        # ---- after a reload the draft's change is there again
        E("GG.entwurf.zeige('A')")
        steps(4)
        pg.reload(wait_until='domcontentloaded')
        pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
        time.sleep(3)
        E("window.FREEZE = true")
        E(HELP)
        steps(6)
        r1 = J("({ best: GBAU.state.best, weg: GBBEST.KEYS.filter(k => BUILD[k] && BUILD[k].weg).sort(), dx: BUILD.greenhouse.dx, site: localStorage.getItem('pav-site') })")
        ck("after a reload the draft's change is there again – outside the mode too; the plan of the site unchanged",
           r1['best'] == best and r1['weg'] == ['carport', 'holzhaus'] and r1['site'] == site0, json.dumps(r1))
        progs1 = E("(GAME.R.info.programs || []).length")
        print('programs', progs0, '->', progs1, flush=True)
        if MISS:
            print('clicks by script:', MISS, flush=True)
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('section ran: garten_bestand', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()

# garten-bestand (V20t): the small things of today changed in a draft of „Garten gestalten“ (garden/heute_reg.js HEUTE,
# gbau/gb_bestand.js GBBEST, gg/gg_bestand.js GGBEST) with a real mouse and keys. Every small thing of Falko's photos is a thing of its
# own (one group, merged per thing, its colliders, floors and seats); the shelf „Bestand“ lists them under „Kleines von heute“; chosen,
# the table has the section „Im Entwurf verändern“; „Verschieben“ and a drag in the Vogelblick move it (its colliders as turned boxes at
# the new place, one undo step), R turns it; the white bench moved takes its seat along, taken away it is hidden, without collider and
# seat, dashed in the plan – „Wieder hinstellen“ brings it back; the fence at the field path can only be taken away; the slab terrace
# moved keeps the grass out where it lies; a tap in the plan chooses a young tree; undo leaves the colliders exactly as they were; „Vorher“
# shows the garden of today; an idea with „Bestand darf weichen“ clears what stands where it plans; after a reload the draft's changes
# are back. Pictures in out/garten_heute/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9071 --serve garten_heute
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_heute')
ck = lib.Checks('garten_heute')

# a small thing as it stands: group visible, where its group and colliders are (a fingerprint), its footprint now
HELP = """window.GHT = {
  H: k => HEUTE.get(k),
  cols: k => { const H = HEUTE.get(k); return GAME.COL.slice(H.col[0], H.col[1]); },
  fp: k => GHT.cols(k).map(e => [e[0], e[1], e[2], e[3], e[4], e[5], e[7], e[9] ? [e[9].cx, e[9].cy, e[9].c, e[9].s].map(v => Math.round(v * 1000) / 1000) : null].join(',')).join(';'),
  // the middle of a collider in the world (a turned box: its local middle turned and moved)
  mitte: e => { const lx = (e[0] + e[1]) / 2, ly = (e[2] + e[3]) / 2, r = e[9]; return r ? [r.cx + lx * r.c - ly * r.s, r.cy + lx * r.s + ly * r.c] : [lx, ly]; },
  st(k) { const H = HEUTE.get(k), C = GHT.cols(k), d = GBBEST.dinge().find(q => q.key === 'h:' + k);
    return { vis: H.root.visible, pos: H.root.position.toArray().map(v => Math.round(v * 100) / 100), rot: Math.round(H.root.rotation.y * 1800 / Math.PI) / 10,
      col: C.length, off: C.filter(e => e[7] >= 1e8).length, mitte: C.length ? GHT.mitte(C[0]).map(v => Math.round(v * 100) / 100) : null,
      r: d ? { c: d.r.c.map(v => Math.round(v * 100) / 100), az: Math.round(d.r.az * 10) / 10 } : null, weg: d ? d.weg : null, aend: GBBEST.aend('h:' + k) }; },
  // a point of the site on the screen (page pixels) with the camera of the view
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  sitz: key => { const s = GARTEN.seats.find(q => q.key === key); return s ? { c: s.b.c.map(v => Math.round(v * 100) / 100), az: Math.round(s.b.az * 10) / 10 } : null; },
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

    def landen(n=100):
        # the camera flight between the views (gg/gg_ansicht.js) ends before a point is projected or clicked
        k = 0
        while k < n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1
        return k

    MISS = []

    def click(sel):
        """a real click; where something lies over the control, a click by script (counted)"""
        try:
            pg.click(sel, timeout=8000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[:120])
            E("document.querySelector(%s).click()" % json.dumps(sel))
        raf()

    def drag(p0, p1, n=4):
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n, steps=2)
            steps(1)
        pg.mouse.up()
        steps(4)
        raf(2)

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E(HELP)
        L = J("[...HEUTE.values()].filter(H => !H.werk).map(H => { let m = 0; H.root.traverse(o => { if (o.isMesh) m++; }); return { k: H.key, m, col: H.col[1] - H.col[0], seats: H.seats.length, hx: H.r0.hx, hy: H.r0.hy, fest: H.fest, merged: H.root.children.every(o => !o.isMesh || o.userData.merged || o.userData.noMerge) }; })")
        keys = [q['k'] for q in L]
        tisch = next((q for q in L if q['k'] == 'tisch'), None)
        bank = next((q for q in L if q['k'] == 'bank'), None)
        # (V26: the sacks and tarpaulins at the workshop are one of them, without a mesh of their own – werk/platz_kram.js; pots, young trees and the terrace have wear and
        # leaves of their own since V25: a dozen meshes at most)
        ck('every small thing of today is a thing of its own: a group with a few meshes, a footprint, the table with its colliders, the bench with its seat',
           len(L) >= 15 and all(0 < q['m'] <= 12 or q['k'] == 'kram' for q in L) and all(q['hx'] > 0.1 and q['hy'] > 0.1 for q in L) and tisch and tisch['col'] >= 1 and bank and bank['seats'] == 1
           and {'terrasse', 'zaun', 'trittsteine', 'tank', 'liegestuhl', 'jung-apple'} <= set(keys) and {q['k'] for q in L if q['fest']} == {'zaun', 'trittsteine', 'kram'}, json.dumps(L, ensure_ascii=False)[:900])
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        progs0 = E("(GAME.R.info.programs || []).length")
        # ---- the shelf „Bestand“: the group „Kleines von heute“; a card chooses the table
        click('#ggbib .gg-regale [data-regal=bestand]')
        raf(2)
        gr = J("""[...document.querySelectorAll('#ggbib h5')].map(h => h.textContent)""")
        karten = J("""[...document.querySelectorAll('#ggbib .gg-card')].map(b => b.querySelector('b').textContent)""")
        ck('the shelf „Bestand“ lists the small things of today in a group of their own',
           'Kleines von heute' in gr and 'Tisch mit Stühlen und Schirm' in karten and 'Weiße Bank' in karten and 'Plattenterrasse am Bach' in karten, json.dumps([gr, karten[:30]], ensure_ascii=False))
        i = karten.index('Tisch mit Stühlen und Schirm') if 'Tisch mit Stühlen und Schirm' in karten else 0
        # garten-klar (16.12.2026): „Bestand“ is a long shelf – its groups after the buildings are one line each (the heading with the
        # number of its cards) until the heading is clicked; a real click opens „Kleines von heute“
        zu = E("(h => !!h && h.classList.contains('zu') && +h.dataset.n >= 3)(document.querySelector('#ggbib h5[data-gruppe=\"Kleines von heute\"]'))")
        click('#ggbib h5[data-gruppe="Kleines von heute"]')
        raf(2)
        ck('garten-klar: the group „Kleines von heute“ is folded until its heading is clicked', zu and E("!document.querySelector('#ggbib h5[data-gruppe=\"Kleines von heute\"]').classList.contains('zu')"))
        click(f'#ggbib .gg-card >> nth={i}')
        steps(6)
        landen()
        steps(4)
        raf(2)
        sec = J("""(() => { const s = document.querySelector('#ggeig section[data-teil="heute"]'); return s ? { h: s.querySelector('h4').textContent, b: [...s.querySelectorAll('[data-gbest]')].map(b => b.dataset.gbest), t: s.textContent } : null; })()""")
        ck('the table chosen from the shelf: the Vogelblick, its section „Im Entwurf verändern“ with Verschieben, turning, Entfernen',
           J("GG.sel") == {'art': 'heute', 'id': 'tisch'} and E("GG.ansichtNow()") == 'vogel' and sec and sec['h'] == 'Im Entwurf verändern'
           and sec['b'] == ['zieh', 'l', 'r', 'weg'] and 'Steht, wo es heute steht' in sec['t'], json.dumps([J("GG.sel"), sec], ensure_ascii=False))
        lib.page_shot(pg, OUT, 'a0_tisch')
        # ---- „Verschieben“ and a drag in the Vogelblick
        t0 = J("GHT.st('tisch')")
        fp0 = E("GHT.fp('tisch')")
        # V20u: „Verschieben“ is on with the choice (no click on the switch)
        steps(2)
        E("GAME.orbit(200, 55, 20, [9.3, 3.7, 1])")
        steps(6)
        pa = E("GAME.shot(), (GAME.R.info.programs || []).length")
        c = t0['r']['c']
        p0 = J(f"GHT.scr({c[0]}, {c[1]}, 0.5)")
        p1 = J(f"GHT.scr({c[0] + 2}, {c[1] - 1}, 0.5)")
        drag(p0, p1)
        t1 = J("GHT.st('tisch')")
        a1 = t1['aend'] or {'dx': 0, 'dy': 0, 'da': 0, 'weg': False}
        lib.shot(pg, OUT, 'a1_tisch_gezogen')
        ck('„Verschieben“ on, the table dragged in the Vogelblick: the draft has the change, the group and its colliders are at the new place',
           J("GGBEST.S.an") == 'h:tisch' and abs(a1['dx'] - 2) < 0.45 and abs(a1['dy'] + 1) < 0.45 and abs(t1['pos'][0] - a1['dx']) < 0.02
           and t1['mitte'] and abs(t1['mitte'][0] - (t0['mitte'][0] + a1['dx'])) < 0.05 and abs(t1['mitte'][1] - (t0['mitte'][1] + a1['dy'])) < 0.05,
           json.dumps([t0, t1]))
        pg.keyboard.press('r')
        steps(4)
        t2 = J("GHT.st('tisch')")
        ck('R turns it by 15° about its turning point: group, footprint and colliders', t2['aend'] and t2['aend']['da'] == 15 and abs(t2['rot'] - 15) < 0.2
           and abs(t2['r']['az'] - (t0['r']['az'] - 15)) < 0.2, json.dumps(t2))
        pg.keyboard.press('Escape')
        steps(2)
        E("GG.verlauf.zurueck()")
        steps(2)
        E("GG.verlauf.zurueck()")
        steps(3)
        ck('two undo steps: the table stands where it stood, its colliders exactly as before', J("GHT.st('tisch')")['aend'] is None and E("GHT.fp('tisch')") == fp0
           and J("GHT.st('tisch')")['pos'] == [0, 0, 0])
        pb = E("GAME.shot(), (GAME.R.info.programs || []).length")
        ck('moving and turning compiles no shader (the same picture, the same programs)', pb == pa, f'{pa} -> {pb}')
        # ---- the white bench: moved, its seat goes along; taken away and back
        s0 = J("GHT.sitz('weisse-bank')")
        E("GG.waehle('heute', 'bank')")
        steps(3)
        E("GBAU.bestand('h:bank', { dx: -2, dy: 1.5, da: -30 })")
        steps(3)
        s1 = J("GHT.sitz('weisse-bank')")
        ck('the bench moved and turned: its seat goes along (place and direction)', s0 and s1 and abs(s1['c'][0] - s0['c'][0] + 2) < 0.6 and abs(s1['c'][1] - s0['c'][1] - 1.5) < 0.6
           and abs(((s1['az'] - s0['az']) % 360 + 360) % 360 - 30) < 0.2, json.dumps([s0, s1]))
        click('#ggeig [data-gbest="weg"]')
        steps(4)
        bw = J("GHT.st('bank')")
        seatOff = E("(() => { const s = GARTEN.seats.find(q => q.key === 'weisse-bank'); return GBBEST.inWeg(s.b.c[0], s.b.c[1]); })()")
        b2 = J("""[...document.querySelectorAll('#ggeig section[data-teil="heute"] [data-gbest]')].map(b => b.dataset.gbest)""")
        E("GG.ansicht('plan')")
        steps(4)
        landen()
        steps(2)
        E("SITEPLAN.drawOverlay()")
        raf(2)
        txt = J("[...document.querySelectorAll('#topsvg .gg-best-weg-t')].map(t => t.textContent)")
        lib.page_shot(pg, OUT, 'b1_plan_bank_weg')
        ck('„Entfernen“: the bench hidden, its colliders off, its seat gone; dashed in the plan; „Wieder hinstellen“ and „Zurück“ offered',
           not bw['vis'] and bw['col'] > 0 and bw['off'] == bw['col'] and seatOff and 'Weiße Bank – entfernt' in txt and b2 == ['auf', 'zur'], json.dumps([bw, seatOff, txt, b2], ensure_ascii=False))
        click('#ggeig [data-gbest="auf"]')
        steps(3)
        bz = J("GHT.st('bank')")
        ck('„Wieder hinstellen“: the bench stands again where the draft moved it', bz['vis'] and bz['off'] == 0 and bz['aend'] == {'dx': -2, 'dy': 1.5, 'da': -30, 'weg': False}, json.dumps(bz))
        # ---- a tap in the plan chooses a small thing (the young apple tree in the meadow)
        tk = J("GHT.st('jung-apple')")
        E(f"GAME.P.tx = {tk['r']['c'][0]}; GAME.P.ty = {tk['r']['c'][1]}; GAME.P.th = 24")
        steps(3)
        raf(2)
        q = J(f"GHT.scr({tk['r']['c'][0]}, {tk['r']['c'][1]}, 0)")
        pg.mouse.click(q[0], q[1])
        steps(3)
        raf(2)
        ck('a tap in the plan chooses a small thing of today (the young apple tree)', J("GG.sel") == {'art': 'heute', 'id': 'jung-apple'}, json.dumps([J("GG.sel"), q]))
        pg.keyboard.press('Delete')
        steps(3)
        ja = J("GHT.st('jung-apple')")
        E("GG.verlauf.zurueck()")
        steps(3)
        jb = J("GHT.st('jung-apple')")
        ck('Entf removes the chosen small thing, one undo brings it back', ja['weg'] and not ja['vis'] and not jb['weg'] and jb['vis'], json.dumps([ja, jb]))
        # ---- the fence at the field path: only taken away
        E("GG.waehle('heute', 'zaun')")
        steps(2)
        raf()
        zb = J("""[...document.querySelectorAll('#ggeig section[data-teil="heute"] [data-gbest]')].map(b => b.dataset.gbest)""")
        moved = E("GBAU.bestand('h:zaun', { dx: 2 })")
        ck('the fence at the field path can only be taken away (no moving, not even by a call)', zb == ['weg'] and not moved and J("GHT.st('zaun')")['aend'] is None, json.dumps([zb, moved]))
        # ---- the slab terrace moved: the grass stays out where it lies, its place of today grows again
        E("GBAU.bestand('h:terrasse', { dx: 1.5, dy: -7, da: 0 })")
        steps(4)
        tr = J("(() => { const R = GRASS.footRects(), d = GBBEST.dinge().find(q => q.key === 'h:terrasse'); return { verlegt: GBBEST.terrasseVerlegt(), bare: R.some(q => GEOH.inRect(q.r, d.r.c[0], d.r.c[1])) }; })()")
        ck('the slab terrace moved: the grass is kept out where it lies now, its place of today is free again', tr == {'verlegt': True, 'bare': True}, json.dumps(tr))
        E("GG.waehle('heute', 'terrasse'); GG.ansicht('vogel')")
        steps(6)
        landen()
        steps(6)
        lib.shot(pg, OUT, 'c1_terrasse_verlegt')
        # ---- „Vorher“: the garden of today
        E("GGANSICHT.vorher(true)")
        steps(3)
        v1 = J("({ bank: GHT.st('bank').pos, terr: GBBEST.terrasseVerlegt() })")
        E("GGANSICHT.vorher(false)")
        steps(3)
        v2 = J("({ bank: GHT.st('bank').aend, terr: GBBEST.terrasseVerlegt() })")
        ck('„Vorher“ shows the small things of today, „Nachher“ the draft', v1 == {'bank': [0, 0, 0], 'terr': False} and v2['terr'] and v2['bank'] and v2['bank']['dx'] == -2, json.dumps([v1, v2]))
        # ---- an idea with „Bestand darf weichen“ clears what stands where it plans
        idee = None
        for seed in (23, 5, 41, 8, 77):
            idee = E(f"""(async () => {{ const i = await GGIDEEN.neu({{ themen: {{ wellness: 1, selbstversorger: 1 }}, dichte: 0.7, seed: {seed}, bestand: true }});
              return i ? {{ best: i.best, text: i.text, n: i.items.length }} : null; }})()""")
            if idee and any(k.startswith('h:') for k in (idee['best'] or {})):
                break
        hk = [k for k in ((idee or {}).get('best') or {}) if k.startswith('h:')]
        ck('an idea with „Bestand darf weichen“ clears the small things where it plans (its draft has them taken away) and says so',
           idee and hk and all(idee['best'][k] == {'weg': True} for k in hk) and 'Weggeräumt: ' in idee['text'], json.dumps(idee, ensure_ascii=False)[:600])
        # ---- saved with the draft, back after a reload
        best = J("GBAU.state.best")
        sv = J("JSON.parse(localStorage.getItem('pav-gbau-v1')).best")
        progs1 = E("(GAME.R.info.programs || []).length")
        pg.reload(wait_until='domcontentloaded')
        pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
        time.sleep(3)
        E("window.FREEZE = true")
        E(HELP)
        steps(6)
        r1 = J("({ best: GBAU.state.best, bank: GHT.st('bank'), terr: GBBEST.terrasseVerlegt() })")
        ck("saved with the draft; after a reload the bench and the terrace stand where the draft put them",
           sv == best and r1['best'] == best and r1['bank']['aend'] == {'dx': -2, 'dy': 1.5, 'da': -30, 'weg': False} and r1['terr'] and r1['bank']['vis'], json.dumps([best, r1]))
        print('programs', progs0, '->', progs1, flush=True)
        if MISS:
            print('clicks by script:', MISS, flush=True)
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('section ran: garten_heute', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()

# v25-werkstatt: today's workshop set up in „Garten gestalten“ (werk/platz_stueck.js, werk/platz.js, gg/gg_werkstatt.js) with a real mouse. The workshop chosen
# lists its machines and benches, the roof's sheets are off; the band mill chosen: rails of another length („Kürzer: 4 m“), one „Rückgängig“; the table saw tapped
# in the plan and dragged out of the lean-to: net, collider, switch and the game's station go along, on foot one works there; „Alles wie heute“. Then the game: a
# log on the shortened, turned mill is clamped, planned and cut. Pictures in out/natur_werkstatt/.
#   python3 viz3/test/natur_werkstatt.py PORT
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_werkstatt')
ck = lib.Checks('natur_werkstatt')

HELP = """window.WST = {
  tf: (x, y) => BUILD.werkstatt.tf(x, y),
  // a point of the site on the screen (page pixels)
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  // the garden mode's camera on the workshop: az from where one looks (against the building), el, distance; the point as built
  blick(az, el, r, x = -2.4, y = -38.2, z = 0.6) { const p = this.tf(x, y); GAME.orbit(az - BUILD.werkstatt.da, el, r, [p[0], p[1], z]); GAME.step(0.05); },
  // on foot: at a place as built, looking at another
  steh(x0, y0, x1, y1, z1, fov) { const a = this.tf(x0, y0), b = this.tf(x1, y1); this.seh(a, b, z1, fov); },
  seh(a, b, z1, fov) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
    GAME.view(a[0], a[1], 1.62 + GAME.floorAt(a[0], a[1], 0.5), yaw, Math.atan2(z1 - 1.62, d) * 180 / Math.PI, fov || 66); GAME.P.body = yaw; GAME.step(0.05); },
  E: k => WPLATZ.eintrag(k),
  // net, collider, footprint of a piece: how far their middles are apart
  gleich(k) { const S = WSTUECK.von(k), E = WPLATZ.eintrag(k), F = GAME.COL[S.cols[0]][9]; S.g && S.g.updateMatrixWorld(true);
    return { kasten: Math.hypot(F.cx - E.x, F.cy - E.y), dreh: Math.abs((((E.az + BUILD.werkstatt.da + (S.ch ? S.ch.da : 0) - S.az) % 360) + 540) % 360 - 180) }; },
  calls() { GAME.shot(); return [GAME.R.info.render.calls, GAME.R.info.render.triangles]; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='mittel')
    lib.boot(pg, port, '?gg&bauphase=0&nogeo=1')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def landen(n=100):
        k = 0
        while k < n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1

    MISS = []

    def click(sel):
        """a real click; where something lies over the control, a click by script (counted)"""
        try:
            pg.click(sel, timeout=5000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[:120])
            E("document.querySelector(%s).click()" % json.dumps(sel))
        raf()
        steps(2)

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        ck('the workplace is on, construction phase 0', J("({ on: GG.on, ph: PHASE })") == {'on': True, 'ph': 0})
        # ---------------- the workshop chosen: what stands in it, the sheets of the roof off
        E("GG.waehle('bestand', 'werkstatt'); GG.ansicht('vogel')")
        steps(6)
        landen()
        raf(3)
        L = J("({ dach: GGWERK.dach, knoepfe: [...document.querySelectorAll('#ggeig [data-gw-st]')].map(q => q.textContent), liste: WPLATZ.liste().map(q => q.key) })")
        ck('„Einrichten“ lists the machines and benches of today, the roof is open', L['dach'] and len(L['knoepfe']) >= 11 and 'Blockbandsäge' in L['knoepfe'] and 'Tischkreissäge' in L['knoepfe'], json.dumps(L, ensure_ascii=False))
        E("WST.blick(20, 42, 17)")
        steps(4)
        c0 = J("WST.calls()")
        lib.shot(pg, OUT, 'a1_heute_offen')
        lib.page_shot(pg, OUT, 'a0_einrichten')
        # ---------------- the band mill: shorter rails with one click, one step back
        click('#ggeig [data-gw-st="h:ws-saege"]')
        raf(3)
        s = J("({ sel: GG.sel, l: WST.E('h:ws-saege').w, text: (document.querySelector('#ggeig section[data-teil=\"werk-groesse\"]') || {}).textContent || '' })")
        ck('the mill chosen: 7 m rails, logs up to 5.8 m, „Kürzer: 4 m“', s['sel'] == {'art': 'heute', 'id': 'ws-saege'} and s['l'] == 7 and 'Stämme bis 5,8 m' in s['text'] and 'Kürzer: 4 m' in s['text'], json.dumps(s, ensure_ascii=False))
        k0 = J("(() => { const E = WST.E('h:ws-saege'), a = E.az * Math.PI / 180; return [E.x + Math.sin(a) * E.w / 2, E.y + Math.cos(a) * E.w / 2]; })()")
        click('#ggeig [data-gw="kurz"]')
        raf(3)
        s = J("(() => { const E = WST.E('h:ws-saege'), a = E.az * Math.PI / 180, S = WORKS.machines.find(m => m.key === 'saw').state; return { l: E.w, ende: [E.x + Math.sin(a) * E.w / 2, E.y + Math.cos(a) * E.w / 2], max: S.stamm().max, bett: S.bett0.visible, gl: WST.gleich('h:ws-saege'), best: GBAU.state.best }; })()")
        ck('4 m rails: the end with the head stays, logs up to 2.8 m, collider and net agree',
           s['l'] == 4 and abs(s['ende'][0] - k0[0]) < 0.02 and abs(s['ende'][1] - k0[1]) < 0.02 and s['max'] == 2.8 and not s['bett'] and s['gl']['kasten'] < 0.01 and s['gl']['dreh'] < 0.01, json.dumps(s))
        E("WST.blick(40, 24, 13, -1.8, -36.6)")
        steps(4)
        lib.shot(pg, OUT, 'a2_saege_4m')
        lib.page_shot(pg, OUT, 'a3_saege_4m_seite')
        E("GG.verlauf.zurueck()")
        steps(3)
        z = J("WST.E('h:ws-saege').w")
        E("GG.verlauf.vor()")
        steps(3)
        ck('one „Rückgängig“ brings the 7 m back, once more forward the 4 m', z == 7 and J("WST.E('h:ws-saege').w") == 4, str(z))
        # what it stands on
        click('#ggeig [data-gw-o="stand:fahrgestell"]')
        E("GGBEST.drehe('h:ws-saege', 90)")
        steps(3)
        E("WST.blick(40, 24, 13, -1.8, -36.6)")
        steps(3)
        lib.shot(pg, OUT, 'a4_fahrgestell_gedreht')
        ck('on a chassis and turned by 90°: collider and net agree', J("WST.gleich('h:ws-saege').kasten") < 0.01 and J("WST.gleich('h:ws-saege').dreh") < 0.01)
        # a click in the Vogelblick on the mill chooses it
        E("GG.waehle(null)")
        steps(2)
        raf(2)
        ck('nothing chosen: the roof is closed again', not E("GGWERK.dach"))
        p = J("(() => { const S = WORKS.machines.find(m => m.key === 'saw').state, v = new THREE.Vector3(S.xc, 0.42, -(S.ys + S.yn) / 2 - 0.3); S.g.updateMatrixWorld(true); S.g.localToWorld(v); return WST.scr(v.x, -v.z, v.y); })()")
        pg.mouse.click(p[0], p[1])
        steps(3)
        raf(3)
        ck('a click on the mill in the Vogelblick chooses it, not the whole workshop', J("GG.sel") == {'art': 'heute', 'id': 'ws-saege'}, json.dumps([J("GG.sel"), p]))
        # ---------------- the plan: the table saw tapped under the open roof and dragged out
        E("GG.waehle('bestand', 'werkstatt'); GG.ansicht('plan')")
        steps(8)
        landen()
        raf(3)
        E("(() => { const c = WST.tf(-2.4, -38.0); GAME.P.tx = c[0]; GAME.P.ty = c[1]; GAME.P.th = 13; })()")
        steps(4)
        raf(2)
        lib.page_shot(pg, OUT, 'b1_plan')
        e0 = J("(() => { const E = WST.E('h:ws-kreissaege'); return [E.x, E.y, E.az]; })()")
        p0 = J(f"WST.scr({e0[0]}, {e0[1]}, 0)")
        pg.mouse.click(p0[0], p0[1])
        steps(3)
        raf(3)
        ck('a tap in the plan on the table saw chooses it (the workshop was chosen before)', J("GG.sel") == {'art': 'heute', 'id': 'ws-kreissaege'}, json.dumps(J("GG.sel")))
        ziel = J("WST.tf(-6.4, -35.4)")
        p1 = J(f"WST.scr({ziel[0]}, {ziel[1]}, 0)")
        st0 = J("({ op: WERK.ST.saw.op, tuer: DOORS.tablesaw.pos })")
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for t in (0.2, 0.4, 0.6, 0.8, 1.0):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, steps=2)
            steps(1)
        lib.page_shot(pg, OUT, 'b2_ziehen')
        pg.mouse.up()
        steps(4)
        raf(3)
        s = J("(() => { const E = WST.E('h:ws-kreissaege'); return { ort: [E.x, E.y], op: WERK.ST.saw.op, soll: E.op, tuer: DOORS.tablesaw.pos, gl: WST.gleich('h:ws-kreissaege'), netze: WSTUECK.von('h:ws-kreissaege').g.children.length, ms: WLOESEN.ms }; })()")
        ck('dragged: net, collider, switch and the game\'s station went along',
           abs(s['ort'][0] - ziel[0]) < 0.12 and abs(s['ort'][1] - ziel[1]) < 0.12 and s['gl']['kasten'] < 0.01 and s['op'] != st0['op'] and s['tuer'] != st0['tuer'] and s['netze'] > 3, json.dumps(s))
        t = J("[...document.querySelectorAll('#ggeig .gg-note.warn')].map(q => q.textContent)")
        print('note Hinweise', json.dumps(t, ensure_ascii=False), flush=True)
        b2 = J("({ da: GGWERK.boden.visible, n: GGWERK.boden.children.length })")
        ck('while it is chosen the floor it needs lies on the ground', b2['da'] and b2['n'] >= 2, json.dumps(b2))
        # the bench at the back turned to the front, the drum sander to the west, the annex' bench away
        E("""WPLATZ.setzeAlle([
          { key: 'h:ws-bank-weiss', ...((p) => ({ x: p[0], y: p[1] }))(WST.tf(-2.3, -39.1)) },
          { key: 'h:ws-bank-anbau', weg: true },
          { key: 'h:ws-schleifer', ...((p) => ({ x: p[0], y: p[1] }))(WST.tf(0.2, -39.6)), az: WST.E('h:ws-schleifer').az + 90 }], 'Umgestellt')""")
        steps(4)
        E("GG.ansicht('vogel')")
        steps(6)
        landen()
        E("WST.blick(15, 40, 16, -2.6, -37.6)")
        steps(4)
        lib.shot(pg, OUT, 'b3_umgestellt')
        c1 = J("WST.calls()")
        print('note Zeichenaufrufe', c0, c1, flush=True)
        ck('taken apart it costs at most 130 calls more', c1[0] - c0[0] <= 130, json.dumps([c0, c1]))
        n = J("GBAU.state.best")
        E("GG.verlauf.zurueck()")
        steps(3)
        ck('several pieces moved at once are one step of „Rückgängig“', 'h:ws-bank-anbau' in n and 'h:ws-bank-anbau' not in J("GBAU.state.best") and 'h:ws-kreissaege' in J("GBAU.state.best"))
        E("GG.verlauf.vor()")
        steps(3)
        # ---------------- on foot: the saw stands where the draft has it
        E("GG.ansicht('fuss')")
        steps(6)
        landen()
        E("(() => { const E = WST.E('h:ws-kreissaege'), a = E.az * Math.PI / 180, q = [E.op[0] + (E.op[0] - E.x) * 1.4, E.op[1] + (E.op[1] - E.y) * 1.4]; WST.seh(q, [E.x, E.y], 0.7, 62); })()")
        steps(4)
        lib.shot(pg, OUT, 'c1_zu_fuss')
        E("WST.steh(-2.6, -33.6, -2.4, -39.0, 0.9, 74)")
        steps(4)
        lib.shot(pg, OUT, 'c2_blick_hinein')
        # saved with the plan
        sp = J("JSON.parse(localStorage.getItem('pav-gbau-v1')).best || {}") if E("!!localStorage.getItem('pav-gbau-v1')") else {}
        ck('saved with the draft: place, turn and length', (sp.get('h:ws-saege') or {}).get('o', {}).get('l') == 4 and 'h:ws-kreissaege' in sp, json.dumps(sp))
        # ---------------- everything as today
        E("GG.waehle('bestand', 'werkstatt'); GG.ansicht('vogel')")
        steps(6)
        landen()
        raf(3)
        click('#ggeig [data-gw="heute"]')
        s = J("({ best: GBAU.state.best, l: WST.E('h:ws-saege').w, op: WERK.ST.saw.op, tuer: DOORS.tablesaw.pos })")
        ck('„Alles wie heute“: every piece back in its place', not [k for k in s['best'] if k.startswith('h:ws-')] and s['l'] == 7 and s['op'] == st0['op'] and max(abs(a - q) for a, q in zip(s['tuer'], st0['tuer'])) < 1e-6, json.dumps(s))
        E("WST.blick(20, 42, 17)")
        steps(4)
        lib.shot(pg, OUT, 'd1_wieder_heute')
    except Exception as ex:
        ck('the test ran through', False, repr(ex)[:300])
        lib.page_shot(pg, OUT, 'z_fehler')
    if MISS:
        print('note clicks by script:', MISS, flush=True)
    ck.errors(errs)
ck.done()

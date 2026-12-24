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
  calls() { const I = GAME.R.info; I.autoReset = false; I.reset(); GAME.shot(); const o = [I.render.calls, I.render.triangles]; I.autoReset = true; return o; },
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
        # from the workshop's own book into the garden mode: the workshop is chosen there
        E("WUI.book(true)")
        raf(2)
        lib.page_shot(pg, OUT, 'a_buch')
        click('#werkbuch .um')
        steps(6)
        raf(2)
        s = J("({ on: GG.on, sel: GG.sel, buch: document.querySelector('#werkbuch').hidden, v: GAME.P.mode })")
        ck('„Werkstatt umstellen“ in the workshop book opens the garden mode with it chosen', s == {'on': True, 'sel': {'art': 'bestand', 'id': 'werkstatt'}, 'buch': True, 'v': 'orbit'}, json.dumps(s))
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
        # V29 (Falko, 24.12.2026): in the garden mode it is the small one that stands there, on its stones, a single piece of rail
        ck('the mill chosen: the small one, 1.5 m of rails, for blocks', s['sel'] == {'art': 'heute', 'id': 'ws-saege'} and s['l'] == 1.5 and 'Klein, für Blöcke' in s['text'] and 'bis 36 cm' in s['text'] and 'Kürzer' not in s['text'], json.dumps(s, ensure_ascii=False))
        k0 = J("(() => { const E = WST.E('h:ws-saege'), a = E.az * Math.PI / 180; return [E.x + Math.sin(a) * E.w / 2, E.y + Math.cos(a) * E.w / 2]; })()")
        ck('… net and collider agree, no tarpaulin over it', J("WST.gleich('h:ws-saege').kasten") < 0.01 and not E("WORKS.machines.find(m => m.key === 'saw').state.cover.visible"), json.dumps(J("WST.gleich('h:ws-saege')")))
        E("WST.blick(40, 20, 9, -1.8, -37.6)")
        steps(4)
        lib.shot(pg, OUT, 'a1_saege_klein')
        click('#ggeig [data-gw="block"]')
        time.sleep(1.2)
        steps(8)
        a = J("[GGFBLOCK.S.an, (GGFBLOCK.S.ort || {}).key]")
        E("GGFBLOCK.zu(); 0")
        time.sleep(0.8)
        steps(6)
        ck('„Vom Block zum Brett“ starts from the mill itself and gives the garden back', a == [True, 'h:ws-saege'] and not E("GGFBLOCK.S.an"), json.dumps(a))
        E("GG.waehle('heute', 'ws-saege')")
        raf(3)
        click('#ggeig [data-gw-o="bau:gross"]')
        raf(3)
        s = J("(() => { const E = WST.E('h:ws-saege'), a = E.az * Math.PI / 180; return { l: E.w, ende: [E.x + Math.sin(a) * E.w / 2, E.y + Math.cos(a) * E.w / 2], text: (document.querySelector('#ggeig section[data-teil=\"werk-groesse\"]') || {}).textContent || '' }; })()")
        ck('the large one for logs: 7 m rails, logs up to 5.8 m, „Kürzer: 4 m“, the end with the head where it was', s['l'] == 7 and 'Stämme bis 5,8 m' in s['text'] and 'Kürzer: 4 m' in s['text'] and abs(s['ende'][0] - k0[0]) < 0.02 and abs(s['ende'][1] - k0[1]) < 0.02, json.dumps(s, ensure_ascii=False))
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
        # it really is that short: taken over as today, one step back
        click('#ggeig [data-gbest="heute"]')
        steps(3)
        raf(2)
        s = J("({ l: WST.E('h:ws-saege').w, best: GBAU.state.best['h:ws-saege'] || null, heute: (GBBEST.grundDingState()['ws-saege'] || {}).o || null })")
        ck('„Als Heute übernehmen“: the mill of today is 4 m long, the draft changes nothing of it', s == {'l': 4, 'best': None, 'heute': {'bau': 'gross', 'l': 4, 'durch': 70, 'antrieb': 'benzin', 'stand': 'kloetze'}}, json.dumps(s))
        E("GG.verlauf.zurueck()")
        steps(3)
        s = J("({ best: (GBAU.state.best['h:ws-saege'] || {}).o || null, heute: GBBEST.grundDingState()['ws-saege'] || null })")
        ck('… and one step back: a change of the draft again', s == {'best': {'bau': 'gross', 'l': 4, 'durch': 70, 'antrieb': 'benzin', 'stand': 'kloetze'}, 'heute': None}, json.dumps(s))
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
        # an opening of 90 cm, an electric motor: drawn from the one model of all mills
        E("GGWERK.groesse('h:ws-saege', { l: 5, durch: 90, antrieb: 'strom', stand: 'fuesse' })")
        steps(3)
        raf(2)
        E("WST.blick(60, 16, 7.5, -1.6, -36.2, 0.9)")
        steps(3)
        lib.shot(pg, OUT, 'a5_saege_90cm_strom')
        s = J("({ o: WST.E('h:ws-saege').o, gl: WST.gleich('h:ws-saege'), d: WST.E('h:ws-saege').d })")
        ck('opening and engine to choose: the mill grows wider, net and collider agree', s['o']['durch'] == 90 and s['d'] > 2 and s['gl']['kasten'] < 0.01, json.dumps(s))
        E("GGWERK.groesse('h:ws-saege', { l: 4, durch: 70, antrieb: 'benzin', stand: 'fahrgestell' })")
        steps(3)
        # ---------------- the plan: the table saw tapped under the open roof and dragged out
        E("GG.waehle('bestand', 'werkstatt'); GG.ansicht('plan')")
        steps(8)
        landen()
        raf(3)
        E("(() => { const c = WST.tf(-3.4, -37.4); GAME.P.tx = c[0]; GAME.P.ty = c[1]; GAME.P.th = 13; })()")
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
        # what draws copies of the nets (render/farb_buendel.js) has let go of the machines that were taken out: none is drawn in both places
        d = J("(() => { const L = []; BUILD.werkstatt.root.traverse(o => { const g = o.isMesh && o.userData.wsOrt && o.geometry, t = g && window.FARBBUENDEL && FARBBUENDEL.teil(o); const n = g && (g.index || g.attributes.position).count; if (t && t.ni !== n) L.push([o.name, t.ni, n]); }); return L; })()")
        ck('a machine that was moved is not drawn where it stood any more', d == [], json.dumps(d))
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
        # ---------------- a bench in other measures, a machine of the library in the place of today's
        E("GG.ansicht('vogel'); GG.waehle('heute', 'ws-bank-weiss')")
        steps(6)
        landen()
        raf(3)
        for _ in range(3):
            click('#ggeig [data-gw="w+"]')
        click('#ggeig [data-gw="h+"]')
        s = J("(() => { const S = WSTUECK.von('h:ws-bank-weiss'), E = WST.E('h:ws-bank-weiss'), e = GAME.COL[S.cols[0]]; return { w: E.w, h: E.h, kasten: [e[1] - e[0], e[3] - e[2], e[5]], neu: !!S.neu, gl: WST.gleich('h:ws-bank-weiss'), at: WERK.ST.bench.at[2] }; })()")
        ck('the white bench longer and higher: its collider and the work height go along', s['w'] > 1.9 and s['h'] > 0.86 and s['neu'] and abs(max(s['kasten'][:2]) - s['w']) < 1e-6 and abs(s['kasten'][2] - s['h']) < 1e-6 and s['at'] > 0.86, json.dumps(s))
        E("GG.waehle('heute', 'ws-schleifer')")
        raf(3)
        click('#ggeig [data-gw="tausch"]')
        click('#ggeig [data-gw-typ="ws-trommelschleifer"]')
        steps(4)
        raf(3)
        time.sleep(0.3)
        s = J("({ sel: GG.sel, typ: (GBAU.state.items.find(q => q.id === (GG.sel || {}).id) || {}).typ, weg: GBBEST.weg('h:ws-schleifer'), fehlt: WORKS.fehlt('sander'), op: WERK.ST.sander.op })")
        ck('„Andere Ausführung“: a drum sander of the library stands in its place, chosen – the game works at it', s['sel']['art'] == 'bau' and s['typ'] == 'ws-trommelschleifer' and s['weg'] and not s['fehlt'] and s['op'], json.dumps(s))
        t = J("(document.querySelector('#ggeig') || {}).textContent || ''")
        ck('a machine in the workshop is no clash of two buildings, no coloured ground hides the floor', 'überschneide' not in t and not E("GGZONEN.zustand().sichtbar"), t[:300])
        lib.page_shot(pg, OUT, 'c3_andere_ausfuehrung')
        # ---------------- everything as today
        E("GG.waehle('bestand', 'werkstatt'); GG.ansicht('vogel')")
        steps(6)
        landen()
        raf(3)
        click('#ggeig [data-gw="heute"]')
        s = J("({ best: GBAU.state.best, l: WST.E('h:ws-saege').w, op: WERK.ST.saw.op, tuer: DOORS.tablesaw.pos })")
        ck('„Alles wie heute“: every piece back in its place', not [k for k in s['best'] if k.startswith('h:ws-')] and s['l'] == 1.5 and s['op'] == st0['op'] and max(abs(a - q) for a, q in zip(s['tuer'], st0['tuer'])) < 1e-6, json.dumps(s))
        E("WST.blick(20, 42, 17)")
        steps(4)
        lib.shot(pg, OUT, 'd1_wieder_heute')
        # ---------------- the lean-to rebuilt: a building of the draft in its measures, the machines stay
        # (the sheets, boards and clear sheets of its roof: there, and not drawn)
        DACH = "(() => { const L = GB3D.LIVE.get(GBAU.state.items.find(WPLATZ.istBau).id), D = L.group.children.filter(m => m.userData.dachhaut); return [D.length > 0, D.every(m => !m.visible && !m.layers.mask)]; })()"
        click('#ggeig [data-gw="umbau"]')
        steps(6)
        raf(3)
        s = J("({ sel: GG.sel, items: GBAU.state.items.map(q => q.typ + ' ' + q.o.w), weg: GBBEST.weg('werkstatt'), stk: WPLATZ.liste().filter(q => !q.weg).length, bau: WPLATZ.gebaeude(), posten: GAME.COL.filter(e => e && e[8] === 1 && e[7] >= 1e8).length })")
        ck('„Unterstand umbauen“: two bays of the draft in its place, today’s posts gone, all twelve pieces there',
           s['sel']['art'] == 'bau' and s['items'] == ['werkschuppen 5', 'werkschuppen 1.8'] and s['weg'] and s['stk'] == 12 and s['posten'] > 5 and s['bau']['l'] > 6.5, json.dumps(s))
        t = J("(document.querySelector('#ggeig') || {}).textContent || ''")
        ck('hall and annex wall to wall: no clash, nothing weak in snow or storm', 'überschneide' not in t and 'schwache Stelle' not in t, t[:600])
        E("WST.blick(20, 30, 15)")
        steps(4)
        lib.page_shot(pg, OUT, 'e1_umbau')
        ck('the roof of the rebuilt lean-to is open', J(DACH) == [True, True], json.dumps(J(DACH)))
        E("(() => { const id = GG.sel.id; GBAU.setze(id, { w: 6.5, d: 3.5, h: 2.3, zu: 'drei' }); })()")
        steps(5)
        raf(3)
        E("GG.waehle(null)")
        steps(3)
        E("WST.blick(28, 14, 12, -2.6, -38.4, 1.0)")
        steps(4)
        lib.shot(pg, OUT, 'e2_groesser_vorn_offen')
        E("GG.verlauf.zurueck(); GG.verlauf.zurueck()")
        steps(4)
        ck('two steps back: today’s lean-to stands again', J("({ n: GBAU.state.items.length, weg: GBBEST.weg('werkstatt') })") == {'n': 0, 'weg': False})
        # ---------------- a closed hall, everything set in the order of the work
        E("GG.waehle('bestand', 'werkstatt')")
        raf(3)
        click('#ggeig [data-gw="halle"]')
        steps(6)
        raf(3)
        ck('the roof of the new hall is open while one furnishes it', J(DACH) == [True, True], json.dumps(J(DACH)))
        click('#ggeig [data-gw="gut"]')
        for _ in range(60):
            time.sleep(0.25)
            if E("Object.keys(GBAU.state.best).filter(k => k.startsWith('h:ws-')).length") > 3:
                break
        steps(4)
        raf(3)
        s = J("(() => { const G = WPLATZ.gebaeude(), L = WPLATZ.liste(); return { innen: L.filter(E => WPREIN.innen([E.x, E.y], G.innen[0])).map(E => E.name), eng: WPLATZ.pruefe().filter(w => w.was === 'koerper' || w.was === 'person').map(w => w.text), saege: (E => WPREIN.innen([E.x, E.y], G.innen[0]))(WST.E('h:ws-saege')), tore: (G.tore || []).length }; })()")
        ck('„Neue Halle“ and „Gute Aufstellung“: benches and machines inside with room to stand, the band mill outside, one gate', len(s['innen']) >= 7 and not s['eng'] and not s['saege'] and s['tore'] == 1, json.dumps(s, ensure_ascii=False))
        E("WST.blick(20, 48, 17, -2.2, -37.4)")
        steps(4)
        time.sleep(0.6)
        steps(2)
        lib.page_shot(pg, OUT, 'f1_halle_offen')
        ck('it stays open while the pieces are set anew', J(DACH) == [True, True], json.dumps(J(DACH)))
        # the hall moved and turned: what stands in it goes along
        r = J("""(() => { const H = () => GBAU.state.items.find(WPLATZ.istBau),
          K = WPLATZ.liste().filter(E => !E.weg && WPREIN.innen([E.x, E.y], WPLATZ.gebaeude().innen[0])).map(E => E.key),
          rel = () => K.map(k => { const E = WPLATZ.eintrag(k); return WPREIN.lokal(H(), E.x, E.y); }), weit = (a, b) => Math.max(...a.map((q, i) => Math.hypot(q[0] - b[i][0], q[1] - b[i][1])));
          const a = rel(), it = H(); GBAU.setze(it.id, { x: it.x + 1.2, y: it.y + 0.6, az: it.az + 15 }); const b = rel(); GG.verlauf.zurueck(); const c = rel();
          return { n: K.length, mit: weit(a, b), zurueck: weit(a, c) }; })()""")
        ck('the hall moved and turned: the machines in it go along, one step brings all back', r['n'] >= 7 and r['mit'] < 0.03 and r['zurueck'] < 1e-6, json.dumps(r))
        E("GG.waehle(null)")
        steps(3)
        ck('… and closed again when nothing is chosen', J(DACH) == [True, False], json.dumps(J(DACH)))
        E("WST.blick(28, 13, 15, -2.2, -37.2, 1.2)")
        steps(4)
        lib.shot(pg, OUT, 'f2_halle')
        E("GG.ansicht('fuss')")
        steps(6)
        landen()
        E("(() => { const it = GBAU.state.items.find(WPLATZ.istBau), G = WPLATZ.gebaeude(), T = G.tore[0], a = WPREIN.welt(it, (T[0] + T[1]) / 2, 1.9), b = WPREIN.welt(it, -1.2, -2); WST.seh(a, b, 1.1, 78); })()")
        steps(4)
        lib.shot(pg, OUT, 'f3_halle_innen')
        c2 = J("WST.calls()")
        print('note Zeichenaufrufe in der Halle', c2, flush=True)
        # ---------------- the evening: the floodlight of the lean-to hangs in the hall now
        E("(() => { const it = GBAU.state.items.find(WPLATZ.istBau), a = WPREIN.welt(it, 2.6, 0.9), b = WPREIN.welt(it, -2.6, -1.2); WST.seh(a, b, 1.0, 80); })()")
        E("if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 22 * 60 + 30; DN && DN.update && DN.update(true)")
        lib.settle_light(pg)
        steps(12)
        l = J("(() => { const v = WLAMP.light.getWorldPosition(new THREE.Vector3()), G = WPLATZ.gebaeude(); return { an: WLAMP.S.on, drin: WPREIN.innen([v.x, -v.z], G.innen[0]) }; })()")
        ck('in the evening the lamp burns in the new hall', l == {'an': True, 'drin': True}, json.dumps(l))
        lib.shot(pg, OUT, 'f4_halle_abend')
        # ---------------- closed and opened again: everything stands where it stood
        ORT = "WPLATZ.liste().map(E => [E.key, +E.x.toFixed(2), +E.y.toFixed(2), Math.round(E.az), +E.weg]).concat([[WPLATZ.gebaeude().key, WERK.ST.saw.op.map(v => +v.toFixed(2))]])"
        vor = J(ORT)
        frei = J("(() => { const it = GBAU.state.items.find(WPLATZ.istBau), D = Object.values(DOORS).find(d => d.gbau === it.id); return { da: !!D, art: D && D.kind, offen: D && D.target }; })()")
        ck('its gate slides and stands open', frei['da'] and frei['art'] == 'slide' and frei['offen'] == 1, json.dumps(frei))
        lib.boot(pg, port, '?gg&bauphase=0&nogeo=1')
        E(HELP)
        # (V29: the band mill is the small one in the garden mode only – the game saws its logs on the large one, the end with the head at the same place)
        if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
        steps(6)
        time.sleep(0.5)
        steps(4)
        nach = J(ORT)
        anders = [[a, q] for a, q in zip(vor, nach) if a != q]
        ck('after a reload the hall, the machines and the stations of the game stand where the draft has them', len(vor) == len(nach) and not anders, json.dumps(anders))
    except Exception as ex:
        ck('the test ran through', False, repr(ex)[:300])
        lib.page_shot(pg, OUT, 'z_fehler')
    if MISS:
        print('note clicks by script:', MISS, flush=True)
    ck.errors(errs)
ck.done()

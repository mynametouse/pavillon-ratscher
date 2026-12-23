# feat/garten-innen, furnishing in „Garten gestalten“ (gg/gg_einrichten.js) with a real mouse and keys: the section of a chosen arbour
# (sets as chips, things and cost, notes, „Einrichten“); a set chosen and undone; „Einrichten“ – the arbour close by without roof, the
# shelf „Einrichtung“; a card arms a thing, clicks into the room set it (it stays armed), Esc ends; a click chooses a thing, its
# section; R turns, the arrows move it, „An die Wand“, swapping, Entf, Ctrl+Z; dragging; a note when the door is blocked; the sauna's
# upper bench; on foot the preview at the crosshair, the wheel turns it, a click sets it, a click chooses; drafts and a reload keep it.
# Pictures in out/garten_innen_ein/ (3D *.jpg; page pictures *.png, optional).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9079 --serve garten_innen_ein
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_innen_ein')
ck = lib.Checks('garten_innen_ein')

HELP = """window.GI = {
  it: id => GBAU.state.items.find(q => q.id === id),
  L: id => GB3D.LIVE.get(id),
  liste: id => GB3D.LIVE.get(id).B.innen.liste,
  // a point of the building's frame (z above its floor) on the screen, in page pixels
  scr(id, x, y, z) { const L = GB3D.LIVE.get(id), p = GB3D.toSite(L.r, x, y), v = new THREE.Vector3(p[0], L.gz + L.B.innen.raum.zf + (z || 0), -p[1]);
    GAME.cam.updateMatrixWorld(); v.project(GAME.cam); const r = document.querySelector('#stage canvas').getBoundingClientRect();
    return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  cam() { if (GAME.P.mode === 'orbit') GAME.orbit(GAME.P.az, GAME.P.el, GAME.P.r, GAME.P.tgt); },
  stell(id, x, y, yawLocal, pitch) { const L = GB3D.LIVE.get(id), p = GB3D.toSite(L.r, x, y), P = GAME.P; P.x = p[0]; P.y = p[1];
    P.feet = L.gz + L.B.innen.raum.zf; P.yaw = (((yawLocal + L.it.az - 90) % 360) + 360) % 360; P.body = P.yaw; P.pitch = pitch || -6; P.vz = 0; GAME.setView3 && GAME.setView3(false); },
  undo: () => GBAU.state.items.length,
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

    def warte(cond, s=90):
        t0 = time.time()
        while time.time() - t0 < s:
            steps(2)
            if E(f"!!({cond})"):
                return True
            time.sleep(0.4)
        return False

    MISS = []

    def click(sel):
        """a real click; where something lies over the control, a click by script (counted)"""
        try:
            pg.click(sel, timeout=5000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[:120])
            E("document.querySelector(%s).click()" % json.dumps(sel))
        steps(2)

    def neu():
        steps(2)
        E("GG.neu()")
        time.sleep(0.15)
        steps(1)

    def loaded(i):
        return warte(f"(() => {{ const x = GGINNEN.info({i}); return x && x.n > 0 && x.da === x.n && x.wait === 0; }})()")

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 11 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        ck('the workplace is on', E("!!(window.GG && GG.on)"), '')
        a = E("GBAU.add('laube', -6, -24, { az: 180 })")
        E(f"GG.waehle('bau', {a})")
        loaded(a)
        neu()
        # the properties draw their sections on the next frame: wait for the sets
        warte("!!document.querySelector('#ggeig [data-teil=innen] [data-satz]')", 30)
        sec = J("""(() => { const s = document.querySelector('#ggeig [data-teil="innen"]'); return s ? { chips: [...s.querySelectorAll('[data-satz]')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')),
          kosten: [...s.querySelectorAll('.gb-facts')].map(e => e.textContent).filter(t => /Ding/.test(t)).join(' | '), ein: !!s.querySelector('[data-in="ein"]'), ok: !!s.querySelector('.gg-note.ok') } : null; })()""")
        lib.page_shot(pg, OUT, 'a0_abschnitt')
        ck('the arbour\'s section „Einrichtung“: the three sets (Gemütlich chosen), things and cost beside the building\'s, all fits, „Einrichten“',
           sec and sec['chips'] == ['Schlicht', 'Gemütlich*', 'Leer'] and 'Dinge' in sec['kosten'] and '€' in sec['kosten'] and sec['ein'] and sec['ok'], json.dumps(sec, ensure_ascii=False))
        n0 = len(J(f"GI.liste({a})"))
        # garten-klar (15.12.2026): „Einrichtung“ is a fold-out of the properties now – one line with the set and the number of things
        # until it is clicked; a real click on that line opens it, and it stays open from then on
        zu = J("""(() => { const d = document.querySelector('#ggeig [data-teil="innen"] details.gg-falt'); return d ? { open: d.open, zeile: d.querySelector('summary').textContent } : null; })()""")
        click('#ggeig [data-teil="innen"] summary')
        ck('garten-klar: the section is one line („Einrichtung“, the set, the things) until it is clicked, then it is open',
           zu and not zu['open'] and 'Einrichtung' in zu['zeile'] and 'Gemütlich' in zu['zeile'] and 'Dinge' in zu['zeile'] and E("""document.querySelector('#ggeig [data-teil="innen"] details.gg-falt').open"""), json.dumps(zu, ensure_ascii=False))
        click('#ggeig [data-satz="schlicht"]')
        steps(8)
        s1 = J(f"{{ satz: GI.L({a}).B.innen.satz, n: GI.liste({a}).length, einr: GI.it({a}).o.einr }}")
        pg.keyboard.press('Control+z')
        steps(8)
        s2 = J(f"{{ satz: GI.L({a}).B.innen.satz, n: GI.liste({a}).length }}")
        ck('a set chosen with a click, and back with one Ctrl+Z', s1['satz'] == 'schlicht' and s1['einr'] == 'schlicht' and s1['n'] < n0 and s2['satz'] == 'gemuetlich' and s2['n'] == n0, json.dumps([n0, s1, s2]))
        # ---- „Einrichten“: close by, without roof, the shelf
        neu()
        click('#ggeig [data-in="ein"]')
        steps(6)
        warte("!!document.querySelector('#ggbib .gg-regale .gg-chip.on[data-regal=einrichtung]') && !document.body.dataset.ggFlug && GAME.P.mode === 'orbit'", 20)
        E("GI.cam()")
        # (the view by the camera: after the workplace's opening flight GG.ansichtNow() can still say „plan“ while the camera is in the Vogelblick)
        cut = J(f"""(() => {{ const L = GI.L({a}), g = L.group.children.find(c => c.name === 'gginnen-schnitt:{a}'), own = L.group.children.filter(c => c !== g && !(c.name || '').startsWith('gginnen'));
          return {{ id: GGEINR.id, v: {{ top: 'plan', orbit: 'vogel', walk: 'fuss' }}[GAME.P.mode], frame: GG.ansichtNow(), cut: !!g, meshes: g ? g.children.length : 0, ownSeen: own.filter(c => c.visible).length, regal: ((document.querySelector('#ggbib .gg-regale .gg-chip.on') || {{}}).dataset || {{}}).regal, r: GAME.P.r, el: GAME.P.el,
            dach: L.B.parts.filter(p => p.ph === 4 || p.ph === 5).length, kopf: (document.querySelector('#ggbib .gg-kopf') || {{}}).textContent || '' }}; }})()""")
        lib.shot(pg, OUT, 'a1_einrichten_von_oben')
        lib.page_shot(pg, OUT, 'a1_einrichten_seite')
        ck('„Einrichten“: the arbour close by in the Vogelblick, without roof (stand-ins, its own meshes rest), the shelf „Einrichtung“ for this arbour',
           cut['id'] == a and cut['v'] == 'vogel' and cut['cut'] and cut['meshes'] >= 5 and cut['ownSeen'] == 0 and cut['regal'] == 'einrichtung' and cut['r'] < 14 and cut['el'] > 45
           and 'Gartenlaube' in cut['kopf'] and cut['dach'] > 0, json.dumps(cut, ensure_ascii=False))
        # ---- a card arms a thing; clicks into the room set it; it stays armed; Esc ends
        cards = J("[...document.querySelectorAll('#ggbib .gg-card')].map(c => c.querySelector('b').textContent)")
        ck('the shelf lists things that fit (chairs, tables, lamps …)', 'Hocker' in cards and 'Esstisch' in cards and 'Lampe' in cards and len(cards) >= 15, json.dumps(cards, ensure_ascii=False))
        # (natur-ordnung: a long shelf shows its groups as tiles; v26-menue: the stools are one card among „Sitzen und Tische“, the wooden one its first kind)
        SITZEN = '#ggbib h5[data-gruppe="Sitzen und Tische"]'
        zu = E("s => (h => !!h && h.classList.contains('zu') && +h.dataset.n >= 3)(document.querySelector(s))", SITZEN)
        click(SITZEN)
        steps(2)
        ck('the kinds of things are tiles, a click on „Sitzen und Tische“ opens it', zu and E("s => !document.querySelector(s).classList.contains('zu')", SITZEN))
        idx = E("[...document.querySelectorAll('#ggbib .gg-card')].findIndex(c => c.querySelector('b').textContent === 'Hocker')")
        click(f'#ggbib .gg-card >> nth={idx}')
        arm = J("GG.armiert")
        hin = E("(document.getElementById('gghin') || {}).textContent || ''")
        R = J(f"GI.L({a}).B.innen.raum")
        L0 = J(f"GI.liste({a})")
        # two free spots on the floor: in front of the door way's side, away from the table
        spots = [(R['hw'] - 0.4, 0.05), (-R['hw'] + 0.45, 0.25)]
        put = []
        az0 = E("GAME.P.az")
        for (x, y) in spots:
            E("GI.cam()")
            sx, sy = J(f"GI.scr({a}, {x}, {y}, 0)")
            pg.mouse.click(sx, sy)
            steps(4)
            put.append(J(f"GI.liste({a})"))
        # (natur-ordnung, 23.12.2026: the view was not told that the pointer is up again – the room turned with the mouse on its way to the second spot, and
        # the second stool stood a metre off its click whenever a frame came in between, run 51233548944)
        az1 = E("GAME.P.az")
        ck('the room stands still while the mouse goes from one spot to the next', abs(az1 - az0) < 0.01, json.dumps([az0, az1]))
        lib.shot(pg, OUT, 'a2_hocker_gesetzt')
        last = put[-1]
        new = [e for e in last if e['d'] == 'hocker' and e not in L0]
        ck('a card arms the stool; two clicks into the room set two stools near the clicks; still armed; the hint says what happens',
           arm == {'art': 'moebel', 'id': 'hocker'} and 'Holzhocker' in hin and len(put[0]) == len(L0) + 1 and len(last) == len(L0) + 2 and len(new) == 2
           and all(min(abs(e['x'] - x) + abs(e['y'] - y) for (x, y) in spots) < 0.35 for e in new) and E("!!(GG.armiert && GG.armiert.art === 'moebel')"),
           json.dumps({'arm': arm, 'hin': hin, 'new': new}, ensure_ascii=False))
        pg.keyboard.press('Escape')
        steps(2)
        ck('Esc ends setting', E("!GG.armiert"), '')
        # ---- a click chooses a thing; its section; R, arrows, to the wall, swap, Entf, undo
        i = len(last) - 1
        e0 = last[i]
        E("GI.cam()")
        sx, sy = J(f"GI.scr({a}, {e0['x']}, {e0['y']}, 0.3)")
        pg.mouse.click(sx, sy)
        steps(3)
        neu()
        sel = J("GG.sel")
        sect = J("""(() => { const s = document.querySelector('#ggeig [data-teil="moebel"]'); return s ? { name: (s.querySelector('.gg-eh b') || {}).textContent, tausch: [...s.querySelectorAll('[data-tausch]:not([aria-pressed=true])')].map(b => b.dataset.tausch) } : null; })()""")
        lib.page_shot(pg, OUT, 'a3_hocker_gewaehlt')
        ck('a click on the stool chooses it; its section names it and offers similar things to swap',
           sel == {'art': 'moebel', 'id': f'{a}:{i}'} and sect and sect['name'] == 'Holzhocker' and len(sect['tausch']) >= 2, json.dumps([sel, sect], ensure_ascii=False))
        h0 = E("GBAU.ui.undo.length")
        pg.keyboard.press('r')
        steps(3)
        e1 = J(f"GI.liste({a})[{i}]")
        pg.keyboard.press('ArrowRight')
        steps(3)
        e2 = J(f"GI.liste({a})[{i}]")
        neu()
        click('#ggeig [data-teil="moebel"] [data-m="wand"]')
        steps(3)
        e3 = J(f"GI.liste({a})[{i}]")
        neu()
        tz = sect['tausch'][0]
        click(f'#ggeig [data-teil="moebel"] [data-tausch="{tz}"]')
        steps(3)
        e4 = J(f"GI.liste({a})[{i}]")
        h1 = E("GBAU.ui.undo.length")
        ck('R turns it 15°, an arrow moves it 10 cm, „An die Wand“ puts its back to the nearest wall, a chip swaps it – one undo step each',
           (e1['az'] - e0['az']) % 360 == 15 and abs(abs(e2['x'] - e1['x']) + abs(e2['y'] - e1['y']) - 0.1) < 0.011
           and min(abs(abs(e3['x']) - R['hw']), abs(abs(e3['y']) - R['hd'])) < 0.4 and e4['d'] == tz and h1 - h0 == 4, json.dumps([e0, e1, e2, e3, e4, h0, h1]))
        n1 = len(J(f"GI.liste({a})"))
        pg.keyboard.press('Delete')
        steps(4)
        n2 = len(J(f"GI.liste({a})"))
        sel2 = J("GG.sel")
        pg.keyboard.press('Control+z')
        steps(4)
        n3 = len(J(f"GI.liste({a})"))
        ck('Entf removes it (the arbour is chosen again), Ctrl+Z brings it back', n2 == n1 - 1 and sel2 == {'art': 'bau', 'id': a} and n3 == n1, json.dumps([n1, n2, n3, sel2]))
        # ---- dragging a chosen thing
        Lnow = J(f"GI.liste({a})")
        j = next(k for k, e in enumerate(Lnow) if e['d'] == 'hocker')
        E(f"GG.waehle('moebel', '{a}:{j}')")
        steps(3)
        E("GI.cam()")
        x0, y0 = J(f"GI.scr({a}, {Lnow[j]['x']}, {Lnow[j]['y']}, 0.3)")
        tx, ty = J(f"GI.scr({a}, {Lnow[j]['x']} - 0.5 * Math.sign({Lnow[j]['x']} || 1), 0.2, 0)")
        u0 = E("GBAU.ui.undo.length")
        pg.mouse.move(x0, y0)
        pg.mouse.down()
        for k in range(1, 9):
            pg.mouse.move(x0 + (tx - x0) * k / 8, y0 + (ty - y0) * k / 8)
            steps(1)
        pg.mouse.up()
        steps(4)
        ej = J(f"GI.liste({a})[{j}]")
        u1 = E("GBAU.ui.undo.length")
        lib.shot(pg, OUT, 'a4_gezogen')
        ck('dragging the chosen stool moves it (one undo step), the camera stays', abs(ej['x'] - Lnow[j]['x']) > 0.25 and u1 - u0 == 1, json.dumps([Lnow[j], ej, u0, u1]))
        # ---- a note: a chair right inside the door
        E(f"GG.arm('moebel', 'holzstuhl')")
        steps(2)
        E("GI.cam()")
        sx, sy = J(f"GI.scr({a}, 0, {R['hd']} - 0.3, 0)")
        pg.mouse.click(sx, sy)
        steps(4)
        pg.keyboard.press('Escape')
        E(f"GG.waehle('bau', {a})")
        neu()
        warn = J("""[...document.querySelectorAll('#ggeig [data-teil="innen"] .gb-warns li')].map(l => l.textContent)""")
        lib.page_shot(pg, OUT, 'a5_tuer_versperrt')
        ck('a chair right inside the door: the section warns „versperrt den Eingang“ with its reason', any('versperrt den Eingang' in w for w in warn), json.dumps(warn, ensure_ascii=False))
        pg.keyboard.press('Control+z')
        steps(4)
        # ---- the sauna: a head rest onto the upper bench from above
        s = E("GBAU.add('sauna', 8, -29, { az: 270 })")
        E(f"GG.waehle('bau', {s})")
        loaded(s)
        E(f"GGEINR.start({s})")
        steps(4)
        warte("!document.body.dataset.ggFlug && GAME.P.mode === 'orbit'", 20)
        E("GI.cam()")
        RS = J(f"GI.L({s}).B.innen.raum")
        B = RS['baenke']
        E("GG.arm('moebel', 'kopfstuetze')")
        steps(2)
        xk = -0.3 if RS['ofen']['x'] > 0 else 0.3
        sx, sy = J(f"GI.scr({s}, {xk}, {B['u0'] + B['ud'] / 2}, {B['zo']})")
        pg.mouse.click(sx, sy)
        steps(4)
        ks = [e for e in J(f"GI.liste({s})") if e['d'] == 'kopfstuetze']
        lib.shot(pg, OUT, 'b1_sauna_von_oben')
        pg.keyboard.press('Escape')
        ck('the sauna from above: a head rest clicked onto the upper bench lies on it', any(abs(e['z'] - B['zo']) < 0.02 and abs(e['x'] - xk) < 0.3 for e in ks), json.dumps(ks))
        # ---- on foot: the preview at the crosshair, the wheel turns it, a click sets it; a click chooses
        E(f"GG.waehle('bau', {a})")
        E("GG.ansicht('fuss')")
        steps(4)
        warte("!document.body.dataset.ggFlug && GAME.P.mode === 'walk'", 20)
        E(f"GI.stell({a}, 0.3, {R['hd']} - 0.45, 200, -38)")
        steps(4)
        E("GG.arm('moebel', 'laterne')")
        ok = warte("!!(GGEINR.geist() && GGEINR.geist().da)", 40)
        g0 = J("GGEINR.geist()")
        lib.shot(pg, OUT, 'c1_zu_fuss_vorschau')
        cv = J("(() => { const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        pg.mouse.move(cv[0], cv[1])
        pg.mouse.wheel(0, 120)
        steps(3)
        g1 = J("GGEINR.geist()")
        nf = len(J(f"GI.liste({a})"))
        pg.mouse.click(cv[0], cv[1])
        steps(4)
        lf = J(f"GI.liste({a})")
        ck('on foot: the lantern stands as a preview where one looks, the wheel turns it 15°, a click sets it there',
           ok and g0 and g1 and (g1['az'] - g0['az']) % 360 == 15 and len(lf) == nf + 1 and lf[-1]['d'] == 'laterne' and abs(lf[-1]['x'] - g1['x']) < 0.05, json.dumps([g0, g1, lf[-1]]))
        pg.keyboard.press('Escape')
        steps(3)
        # a click chooses the thing in the crosshair
        tgt = lf[-1]
        E(f"""(() => {{ const L = GI.L({a}), z = L.B.innen.raum.zf, p = GB3D.toSite(L.r, {tgt['x']}, {tgt['y']}), P = GAME.P; const dx = p[0] - P.x, dy = p[1] - P.y, h = Math.hypot(dx, dy);
          P.yaw = Math.atan2(dx, dy) * 180 / Math.PI; P.pitch = Math.atan2(L.gz + z + {tgt.get('z', 0)} + 0.1 - (P.feet + 1.62), h) * 180 / Math.PI; }})()""")
        steps(3)
        E("GAME.shot()")
        if E("!!GG.armiert"):
            E("GG.arm(null)")
        pg.mouse.click(cv[0], cv[1])
        steps(3)
        selF = J("GG.sel")
        ck('on foot a click on a thing in the crosshair chooses it', selF and selF['art'] == 'moebel' and selF['id'].startswith(f'{a}:'), json.dumps(selF))
        # ---- drafts and a reload keep the list
        E("GG.ansicht('vogel')")
        steps(3)
        mine = J(f"GI.it({a}).o.moebel")
        k = E("(() => { const k = GBAU.ALLE.find(q => !GBAU.draftUsed(q)); GBAU.draft(k); return k; })()")
        steps(4)
        E("GBAU.draft('A')")
        steps(6)
        back = J(f"GI.it({a}).o.moebel")
        ck('another draft and back: the arbour keeps its own list', mine and back == mine, f'{len(mine or [])} {len(back or [])}')
        E("GBAU.exit()")
        steps(4)
        st = J("{ cut: (() => { let n = 0; GAME.scene.traverse(o => { if ((o.name || '').startsWith('gginnen-schnitt') || o.name === 'gginnen-geist') n++; }); return n; })(), id: GGEINR.id }")
        ck('after „Beenden“ no stand-in and no preview is left, the roofs are back', st['cut'] == 0 and st['id'] == 0, json.dumps(st))
        pg.reload(wait_until='domcontentloaded')
        pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
        time.sleep(3)
        E("window.FREEZE = true")
        E(HELP)
        steps(6)
        after = J(f"(() => {{ const it = GBAU.state.items.find(q => q.typ === 'laube'); return it ? it.o.moebel : null; }})()")
        ck('a reload keeps it: the arbour comes back with its own list', after == mine, f'{len(after or [])} {len(mine or [])}')
        if MISS:
            print('clicks by script', MISS, flush=True)
        ck('real clicks reached their controls', len(MISS) <= 1, json.dumps(MISS)[:300])
        print('COST', json.dumps({'einr': J("GGEINR.S"), 'innen': J("GGINNEN.S")}), flush=True)
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('test ran through', False, str(e)[:300])
    ck.errors(errs)
ck.done()

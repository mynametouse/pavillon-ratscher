# feat/garten-sonne: the sun map inside the frame GG (`?gg`, gg/gg_sonne.js): the tool „Sonnenkarte“ in the row of tools, clicked with the
# mouse → the map in the plan and its panel; the month chips (Juni, Dezember) with the mouse – a long and a short day; a click in the plan
# → „Hier … h Sonne am 21. … (…)“ in the panel and at the place; a planned sauna south of the place takes its sun and gives it back when it
# is moved north of it (worked out again by itself); „ohne“ leaves what is planned out; the years: a planned tree in 20 years shades more; the
# Vogelblick: the map as one mesh on the terrain; season and evening at one click (the button in the bar, Winter + Abend is dark, Sommer,
# „Zurück zu heute“); the tool off: nothing shown; „Beenden“: back to today, nothing left. Pictures (optional by design)
# in out/garten_sonne/.
#   PAV_LOCK_WAIT=3600 bash tools/browser_lock.sh python3 viz3/test/run.py --port 9080 --serve garten_sonne
import sys, os, time, json, base64, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_sonne')
ck = lib.Checks('garten_sonne')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))
    Z = lambda: J('GGSONNE.zustand()')

    def steps(n=5, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        # an animation frame, but never waiting long for one (on Actions the page sometimes paints late)
        for _ in range(n):
            E("Promise.race([new Promise(r => requestAnimationFrame(() => r())), new Promise(r => setTimeout(r, 400))])")

    def settle(n=4):
        steps(n); raf()

    def warte(js, limit=80):
        """steps with a little real time between them (the map is worked out a moment after a change) until js is true"""
        for i in range(limit):
            steps(1)
            if E(js):
                return i + 1
            time.sleep(0.1)
        return -1

    def page_shot(name):
        steps(3); raf()
        lib.page_shot(pg, OUT, name)

    def planbild(name):
        """the plan as the eye sees it without a page screenshot (those time out on Actions): the 3D picture with the map's canvas
        and the ring laid over it the way the page lays them – optional, never a check"""
        try:
            data = E("""(() => { GAME.shot(); const gl = document.querySelector('#stage canvas'), mp = document.querySelector('.gg-sonne-bild'),
                a = gl.getBoundingClientRect(), k = gl.width / a.width, c = document.createElement('canvas'), x = c.getContext('2d');
              c.width = gl.width; c.height = gl.height; x.drawImage(gl, 0, 0);
              if (mp && mp.style.display !== 'none') { const b = (mp.offsetParent || mp.parentNode).getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(mp).transform);
                x.setTransform(k, 0, 0, k, (b.left - a.left) * k, (b.top - a.top) * k); x.transform(m.a, m.b, m.c, m.d, m.e, m.f); x.imageSmoothingEnabled = true; x.drawImage(mp, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); }
              const z = GGSONNE.zustand(), q = z.punkt && GGSONNE.schirm(z.punkt.x, z.punkt.y);
              if (q) { x.lineWidth = 2.5 * k; x.strokeStyle = '#1d1d1b'; x.beginPath(); x.arc((q[0] - a.left) * k, (q[1] - a.top) * k, 7 * k, 0, 7); x.stroke();
                x.font = (13 * k) + 'px sans-serif'; x.fillStyle = '#1d1d1b'; x.fillText(z.satz, (q[0] - a.left + 12) * k, (q[1] - a.top + 4) * k); }
              return c.toDataURL('image/jpeg', 0.86); })()""")
            open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(data.split(',')[1]))
            print('shot', name, flush=True)
        except Exception as e:
            print('note no picture', name, repr(e)[:160], flush=True)

    def box(sel):
        return J(f"(() => {{ const e = document.querySelector('{sel}'); if (!e || e.hidden || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }})()")

    def klick(sel):
        """a real mouse click in the middle of an element (None when it is not there)"""
        r = box(sel)
        if not r:
            return False
        pg.mouse.click((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)
        settle()
        return True

    def chip(sel, soll):
        # the frame draws its row of tools again in an animation frame of its own (GG.neu): polled by time, never longer than 20 s
        try:
            # (natur-ordnung: the row under the picture holds only what is on – off means its chip is gone)
            pg.wait_for_function(f"(() => {{ const b = document.querySelector('{sel}'); return '{soll}' === 'false' ? !b : !!b && b.getAttribute('aria-pressed') === '{soll}'; }})()",
                                 timeout=20000, polling=200)
        except Exception as e:
            print('note chip not redrawn', sel, soll, repr(e)[:120], flush=True)

    def px(x, y):
        """the screen point of a site point in the plan view"""
        return J(f"(() => {{ const P = GAME.P, st = document.getElementById('stage'), H = st.clientHeight, W = st.clientWidth, m = P.th / H, r = st.getBoundingClientRect(); return [r.left + W / 2 + ({x} - P.tx) / m, r.top + H / 2 - ({y} - P.ty) / m]; }})()")

    meet = lambda a, c: a and c and not (a[2] <= c[0] or c[2] <= a[0] or a[3] <= c[1] or c[3] <= a[1])
    # a view is there when the camera's flight to it is over (gg/gg_ansicht.js: until then the camera is between two views)
    RUHE = "!(window.GGANSICHT && GGANSICHT.fliegt)"
    PLAN_DA = "GG.ansichtNow() === 'plan' && GAME.P.mode === 'top' && " + RUHE

    try:
        lib.garten(pg, port, '?modus=garten&gg=1')
        E("localStorage.removeItem('pav-gbau-v1')")
        settle(10)
        pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=120000)
        settle(4)
        # the frame may open in the Vogelblick: the plan by the lever
        if E("GG.ansichtNow()") != 'plan':
            klick('#gghebel [data-v=plan]')
        warte(PLAN_DA, 80)
        settle(4)
        # natur-ordnung (23.12.2026): the tools stand in one window, „Werkzeuge“, each with its sentence
        # (the first click after the start: on a slow runner the page was still busy after 30 s, run 51236177020 – as in garten_wasser)
        pg.click('#ggtop [data-gg=werkzeuge]', timeout=120000); settle()
        w = J("(() => { const b = document.querySelector('#ggpop [data-w=sonne]'); const z = GGSONNE.zustand(); return { on: GG.on, view: GG.ansichtNow(), b: !!b, text: b ? b.textContent : '', pressed: b ? b.getAttribute('aria-pressed') : null, an: z.an, rech: z.stat.rechnungen, bild: document.querySelectorAll('.gg-sonne-bild').length, pan: document.querySelectorAll('.gg-sonne-pan').length }; })()")
        pg.keyboard.press('Escape'); settle()
        ck('the frame is on (plan); the tool „Sonnenkarte“ stands in the window „Werkzeuge“, off; nothing worked out, nothing drawn',
           w['on'] and w['view'] == 'plan' and w['b'] and w['text'] == 'Sonne' and w['pressed'] == 'false' and not w['an'] and w['rech'] == 0
           and w['bild'] == 0 and w['pan'] == 0, json.dumps(w, ensure_ascii=False))

        # ---- the tool with the mouse: on – the map in the plan, the panel with the game's month
        lib.werkzeug(pg, 'sonne'); settle()
        chip('#ggwerk [data-w=sonne]', 'true')
        z = Z()
        gm = E("new Date(GPLAN.gameDay() * 864e5).getUTCMonth() + 1")
        chips = J("[...document.querySelectorAll('#ggsonne [data-sonne-monat]')].map(b => [b.textContent, b.getAttribute('aria-pressed')])")
        ck('a click on the tool: on – the map lies in the plan, the panel shows the game’s month',
           z['an'] and z['bild'] and z['panel'] and z['monat'] == gm and z['zellen'] > 1500 and z['hindernisse'] > 20
           and [c[0] for c in chips if c[0] in ('März', 'Juni', 'September', 'Dezember')] == ['März', 'Juni', 'September', 'Dezember']
           and sum(1 for c in chips if c[1] == 'true') == 1, json.dumps([z['monat'], gm, z['zellen'], z['hindernisse'], chips, z['stat']], ensure_ascii=False))
        pan, bib, top, werk, hebel = box('#ggsonne'), box('#ggbib'), box('#ggtop'), box('#ggwerk'), box('#gghebel')
        ck('the panel: at the top left of the picture, meeting none of bar, library, tools and lever',
           pan and not any(meet(pan, q) for q in (bib, top, werk, hebel)) and pan[0] < 640 and pan[1] < 200, json.dumps([pan, bib, top, werk, hebel]))

        # ---- the months with the mouse: June – a long day; December – a short one, far less sun
        klick('#ggsonne [data-sonne-monat="6"]')
        zj = Z()
        klick('#ggsonne [data-sonne-monat="12"]')
        zd = Z()
        ck('June: a day of 14,5–16,5 h with the sun over 3°, much sun on the open lawn',
           zj['monat'] == 6 and 14.5 < zj['max'] < 16.5 and zj['hoch'] > zj['max'] - 0.3 and zj['mittel'] > 7, json.dumps([zj['max'], zj['mittel'], zj['hoch']]))
        ck('December: a day of 6–8 h, on average far less sun than in June; the chip says so',
           zd['monat'] == 12 and 6 < zd['max'] < 8.2 and zd['mittel'] < zj['mittel'] - 4
           and E("document.querySelector('#ggsonne [data-sonne-monat=\"12\"]').getAttribute('aria-pressed')") == 'true',
           json.dumps([zd['max'], zd['mittel']]))
        # the budget: the whole plot and a day in ≤ 300 ms (the best of the runs so far – the first one also warms the page up, and
        # this machine is shared)
        ck('worked out within the budget (≤ 300 ms for the whole plot and a day)', 0 < zd['stat']['bestMs'] <= 300, json.dumps(zd['stat']))
        planbild('a_plan_dezember')
        page_shot('a_plan_dezember_seite')

        # ---- a click in the plan at an open place (the sunniest cell with sunny neighbours in the middle of the plot)
        klick('#ggsonne [data-sonne-monat="3"]')
        # the place: among the sunny cells with sunny neighbours, the first one that lies in the free part of the plan (not under a panel)
        g = J("""(() => { const K = GGSONNE.karte, L = [], P = GAME.P, st = document.getElementById('stage'), H = st.clientHeight, W = st.clientWidth, m = P.th / H, r = st.getBoundingClientRect();
          for (let j = 3; j < K.ny - 3; j++) for (let i = 3; i < K.nx - 3; i++) { let ok = true, s = 0;
            for (let dj = -2; dj <= 2 && ok; dj++) for (let di = -2; di <= 2 && ok; di++) { const c = (j + dj) * K.nx + i + di; if (K.innen[c] !== 1) ok = false; else s += K.h[c]; }
            const x = K.x0 + (i + 0.5) * K.st, y = K.y0 + (j + 0.5) * K.st; if (ok && y > -36 && y < -12) L.push([s, x, y]); }
          L.sort((a, b) => b[0] - a[0]);
          for (const [s, x, y] of L) { const q = GGSONNE.schirm(x, y), sx = q ? q[0] : r.left + W / 2 + (x - P.tx) / m, sy = q ? q[1] : r.top + H / 2 - (y - P.ty) / m, e = document.elementFromPoint(sx, sy);
            if (e && (e === st || st.contains(e)) && sx > 340 && sy > 340 && sy < H - 130) return [x, y]; }
          return L.length ? [L[0][1], L[0][2]] : null; })()""")
        p = J(f"GGSONNE.schirm({g[0]}, {g[1]})") or px(g[0], g[1])
        hit = E(f"(() => {{ const e = document.elementFromPoint({p[0]}, {p[1]}); return e ? (e.id || e.className || e.tagName) + '' : ''; }})()")
        print('place', g, 'screen', p, 'element', hit, flush=True)
        pg.mouse.move(p[0], p[1]); steps(1)
        pg.mouse.down(); pg.mouse.up(); settle()
        z = Z()
        wert = E(f"GGSONNE.wert({g[0]}, {g[1]})")
        satz = E("(document.querySelector('#ggsonne .gg-sonne-satz') || {}).textContent || ''")
        ring = E("document.querySelectorAll('#topsvg .gg-sonne-pkt').length")
        ck('a click in the plan: „Hier … h Sonne am 21. März (…)“ in the panel, a ring at the place; the hours of that place',
           z['satz'].startswith('Hier ') and 'am 21. März' in z['satz'] and '(' in z['satz'] and satz == z['satz'] and ring == 1
           and z['punkt'] and abs(z['punkt']['x'] - g[0]) < 0.6 and abs(z['punkt']['y'] - g[1]) < 0.6 and abs(z['punkt']['h'] - wert) < 0.75,
           json.dumps([g, z['satz'], z['punkt'], wert, ring], ensure_ascii=False))
        planbild('b_plan_klick')

        # ---- a planned sauna 2.5 m south of the place: the place loses its sun; moved 15 m north of it: it comes back (no button pressed)
        h0 = z['punkt']['h']
        sid = E(f"GBAU.add('sauna', {g[0]}, {g[1] - 2.5}, {{ az: 270 }})")
        n1 = warte(f"(() => {{ const z = GGSONNE.zustand(); return !!z.punkt && z.punkt.h < {h0} - 2; }})()")
        z1 = Z()
        ck('a planned sauna 2,5 m south of the place: it loses its sun – the map is worked out again by itself',
           isinstance(sid, (int, float)) and n1 > 0 and z1['punkt']['h'] < h0 - 2, json.dumps([sid, h0, z1['punkt'], n1, z1['stat']['rechnungen']]))
        E(f"GBAU.setOpt({sid}, 'y', {g[1] + 15})")
        n2 = warte(f"(() => {{ const z = GGSONNE.zustand(); return !!z.punkt && z.punkt.h > {h0} - 0.3; }})()")
        ck('the sauna moved 15 m to the north of the place: the sun comes back', n2 > 0 and Z()['punkt']['h'] > h0 - 0.3, json.dumps([Z()['punkt'], n2]))
        E(f"GBAU.setOpt({sid}, 'y', {g[1] - 2.5})")
        warte(f"(() => {{ const z = GGSONNE.zustand(); return !!z.punkt && z.punkt.h < {h0} - 2; }})()")
        klick('#ggsonne [data-sonne-geplant="0"]')
        zo = Z()
        klick('#ggsonne [data-sonne-geplant="1"]')
        zm = Z()
        ck('„ohne“: what is planned is left out (the place has its sun again); „mit Geplantem“: the sauna shades again',
           not zo['geplant'] and zo['punkt']['h'] > h0 - 0.3 and zm['geplant'] and zm['punkt']['h'] < h0 - 2, json.dumps([zo['punkt'], zm['punkt']]))

        # ---- the years: a planned apple tree 4 m south of a sunny place – young it shades little, in 20 years much more
        E(f"GBAU.remove({sid})")
        warte(f"(() => {{ const z = GGSONNE.zustand(); return !!z.punkt && z.punkt.h > {h0} - 0.3; }})()")
        pid = E("(() => { const L = GPLAN.data.db.list; const p = L.find(q => q.schicht === 'baum' && (q.hoehe_m || [0, 0])[1] >= 5) || L[0]; return p.id; })()")
        ix = E(f"GPLAN.add('{pid}', {g[0]}, {g[1] - 4})")
        warte("GGSONNE.zustand().hindernisse > 0")
        time.sleep(0.4); steps(2)
        klick('#ggsonne [data-sonne-jahre="0"]')
        y0 = Z()['punkt']['h']
        klick('#ggsonne [data-sonne-jahre="20"]')
        y20 = Z()
        ck('a planned tree: in 20 years it takes much more sun from the place than today; the chip says so',
           isinstance(ix, (int, float)) and ix >= 0 and y20['jahre'] == 20 and y20['punkt']['h'] < y0 - 1
           and E("document.querySelector('#ggsonne [data-sonne-jahre=\"20\"]').getAttribute('aria-pressed')") == 'true',
           json.dumps([pid, ix, y0, y20['punkt'], h0], ensure_ascii=False))
        planbild('c_plan_20_jahre')
        klick('#ggsonne [data-sonne-jahre="0"]')

        # ---- the Vogelblick: one mesh on the terrain, the plan's picture hidden, the panel still there
        klick('#gghebel [data-v=vogel]'); settle(6)
        warte("GGSONNE.zustand().netz && " + RUHE, 80)
        zv = Z()
        ck('Vogelblick: the map lies on the terrain as one mesh, the plan’s picture is hidden, the panel stays',
           zv['netz'] and not zv['bild'] and zv['panel'] and zv['stat']['tris'] > 500, json.dumps([zv['netz'], zv['bild'], zv['panel'], zv['stat']]))
        lib.shot(pg, OUT, 'd_vogel')
        page_shot('d_vogel_seite')
        klick('#gghebel [data-v=plan]'); settle(6)
        warte("GGSONNE.zustand().bild && " + PLAN_DA, 80)
        ck('back in the plan: the picture again, no mesh', Z()['bild'] and not Z()['netz'])

        # ---- season and evening at one click: the button in the bar, its menu; Winter, Abend (dark: said in the hint), Sommer, back
        vor = J("({ d: DN.dateStr(CLOCK.t, true), t: CLOCK.t, e: DN.e0 })")
        kn = box('#ggtop [data-knopf=jahreszeit]')
        uhr = E("(document.querySelector('#ggtop [data-knopf=jahreszeit] .gg-zeit') || {}).textContent || ''")
        # (natur-ordnung: season and clock are one button – both set the light)
        ck('the season\'s button sits in the bar and says the day and the time', kn and re.search(r'\d\d:\d\d', uhr), json.dumps([kn, uhr]))
        klick('#ggtop [data-knopf=jahreszeit]')
        warte("GGSONNE.zeit().offen", 30)
        mz = box('#ggzeit')
        # (natur-aussen, V23b: „Nacht“ has come as the fourth hour)
        ck('a click opens its menu under the button: four seasons, four times of day, „Zurück zu heute“ (not yet: nothing changed)',
           mz and kn and mz[1] >= kn[3] and E("document.querySelectorAll('#ggzeit [data-zeit]').length") == 4 and E("document.querySelectorAll('#ggzeit [data-stunde]').length") == 4
           and E("document.querySelector('#ggzeit [data-heute]').disabled") is True, json.dumps([mz, kn]))
        klick('#ggzeit [data-zeit=winter]')
        klick('#ggzeit [data-stunde=abend]')
        zt = J("GGSONNE.zeit()")
        # (planer/schoenheit 8: the window is two strips now, gg/gg_jahrtag.js. Beside the hour stands from when to when there is sun, and the strip is night there)
        sagt = J("GGJAHRTAG.zustand().sagt")
        ck('Winter, Abend: the game is on 15 January at 19:30 – dark, the window says when the sun has set',
           zt['zeit'] == 'winter' and zt['stunde'] == 'abend' and '15. Januar' in zt['datum'] and zt['uhr'] == '19:30' and sagt['tag'] == '15. Januar' and sagt['stunde'] == '19:30 Uhr'
           and re.search(r'^Sonne von 8:\d\d bis 16:\d\d', sagt['sonne']) and E("DN.sky(DN.jdOf(CLOCK.t)).sunEl") < -6, json.dumps([zt, sagt], ensure_ascii=False))
        klick('#ggzeit [data-zeit=sommer]')
        zs = J("GGSONNE.zeit()")
        ck('Sommer: 21 June, still 19:30 – the sun is up, no word of darkness; the button names it',
           '21. Juni' in zs['datum'] and zs['uhr'] == '19:30' and zs['notiz'] == '' and 'Sommer · Abend' in (E("(document.querySelector('#ggtop [data-knopf=jahreszeit]') || {}).textContent || ''")),
           json.dumps(zs, ensure_ascii=False))
        page_shot('e_jahreszeit')
        klick('#ggzeit [data-heute]')
        zh = J("GGSONNE.zeit()")
        nach = J("({ d: DN.dateStr(CLOCK.t, true), t: CLOCK.t, e: DN.e0 })")
        ck('„Zurück zu heute“: date and clock as before', nach['t'] == vor['t'] and nach['e'] == vor['e'] and not zh['heute'] and zh['zeit'] == '',
           json.dumps([vor, nach, zh], ensure_ascii=False))
        pg.keyboard.press('Escape'); settle()
        if E("GGSONNE.zeit().offen"):
            klick('#ggzeit [data-zu]')
        ck('Esc (or „Fertig“) closes the menu', not E("GGSONNE.zeit().offen"))

        # ---- the tool off with the mouse: nothing shown, nothing worked out any more
        lib.werkzeug(pg, 'sonne'); settle()
        chip('#ggwerk [data-w=sonne]', 'false')
        r0 = Z()['stat']['rechnungen']
        E(f"GBAU.add('schuppen', {g[0] + 5}, {g[1]}, {{ az: 0 }})")
        time.sleep(0.6); steps(4)
        zf = Z()
        ck('the tool off: no picture, no panel, no ring; a change of the plan works out nothing',
           not zf['an'] and not zf['bild'] and not zf['panel'] and zf['stat']['rechnungen'] == r0 and E("document.querySelectorAll('#topsvg .gg-sonne-pkt').length") == 0,
           json.dumps([zf['an'], zf['bild'], zf['panel'], zf['stat']['rechnungen'], r0]))

        # ---- „Beenden“ in the bar: nothing left
        lib.werkzeug(pg, 'sonne'); settle()
        chip('#ggwerk [data-w=sonne]', 'true')
        # (v25-erleben: the planner has an hour of its own to plan by – leaving it, the game's own comes back: gg/gg_tageslicht.js)
        vor = J("({ t: window.GGTAGLICHT && GGTAGLICHT.S.vor ? GGTAGLICHT.S.vor.t : CLOCK.t, e: DN.e0 })")
        E("GGSONNE.jahreszeit('winter')"); settle()
        E("document.querySelector('#ggtop [data-gg=ende]').click()"); settle(6)
        nach = J("({ t: CLOCK.t, e: DN.e0 })")
        # (after „Beenden“ the game walks again and its clock runs on a little)
        ck('„Beenden“ with a season set: back to today', nach['e'] == vor['e'] and abs(nach['t'] - vor['t']) < 2, json.dumps([vor, nach]))
        st = J("""(() => { let mesh = 0; GAME.scene.traverse(o => { if (o.name === 'gg-sonne') mesh++; });
          return { gg: !!GG.on, an: GGSONNE.an, bild: document.querySelectorAll('.gg-sonne-bild').length, pan: document.querySelectorAll('.gg-sonne-pan').length, menu: document.querySelectorAll('.gg-sonne-zeit').length, mesh }; })()""")
        ck('„Beenden“: the mode ends, nothing of the sun map is left', st == {'gg': False, 'an': False, 'bild': 0, 'pan': 0, 'menu': 0, 'mesh': 0}, json.dumps(st))
        E("localStorage.removeItem('pav-gbau-v1')")
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
    ck.errors(errs)
ck.done()

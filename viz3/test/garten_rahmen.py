# Garten gestalten, the workplace of the garden mode (gg/gg_rahmen.js, gg_bibliothek.js, gg_eigenschaften.js): with `?gg` under a test the
# mode shows one bar, the library, the properties and the lever Plan · Vogelblick · Zu Fuß instead of the old bar and windows. Tested with
# a real mouse and keys: a card of the library arms a thing, a click in the plan sets it, the properties change it; plants from the same
# library; one undo and redo over buildings and plants; the views keep the plan's zoom and the walker's place; on foot „Hier setzen“ and
# the action; what stands today can be chosen in the plan but not dragged; the pavilion's phases; drafts with names and their plants;
# the small windows; the search; the contract for the other modules (window.GGQ: shelf, section, button, tool, key, events); the game's
# keys stay away; leaving gives the game its corner back; `?gartenalt=1` keeps the old windows. Pictures in out/garten_rahmen/.
# natur-ordnung (23.12.2026; Falko: „super einfach … übersichtlich … ohne überladen zu wirken“): the shelves handed in are shown as seven, a long one with its
# groups as tiles first; the mode opens on „Gärten“; the buttons and tools of the modules stand in the window „Werkzeuge“. What the test asks of the workplace is the
# same as before, the way there is the new one (lib.regal, lib.werkzeug).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8965 --serve garten_rahmen
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_rahmen')
ck = lib.Checks('garten_rahmen')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=5, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def settle(n=4):
        steps(n); raf()

    def page_shot(name):
        steps(4); time.sleep(0.2); steps(2); raf()
        lib.page_shot(pg, OUT, name)

    def px(x, y):
        """the screen point of a site point in the plan view"""
        return J(f"(() => {{ const P = GAME.P, st = document.getElementById('stage'), H = st.clientHeight, W = st.clientWidth, m = P.th / H, r = st.getBoundingClientRect(); return [r.left + W / 2 + ({x} - P.tx) / m, r.top + H / 2 - ({y} - P.ty) / m]; }})()")

    def tap(x, y):
        p = px(x, y)
        pg.mouse.move(p[0], p[1]); pg.mouse.down(); pg.mouse.up(); settle()

    def view(v):
        pg.click(f'#gghebel [data-v={v}]'); settle(5); raf()

    def vis(i):
        return E(f"(() => {{ const e = document.getElementById('{i}'); return !!e && getComputedStyle(e).display !== 'none'; }})()")

    items = lambda: J("GBAU.state.items.map(i => [i.id, i.typ, i.x, i.y, i.az])")
    plants = lambda: J("GPLAN.state.items.map(i => [i.id, i.x, i.y])")

    try:
        # ---- the workplace comes with the mode ----
        lib.garten(pg, port, '?modus=garten&gg=1')
        E("(() => { window.__ev = []; for (const k of ['gg:modus', 'gg:auswahl', 'gg:arm', 'gg:ansicht']) KERN.on(k, d => __ev.push(k + ' ' + JSON.stringify(d))); })()")
        settle(10)
        ck('the workplace is on with the mode', E("GG.on && document.body.dataset.gg === '1'"))
        ck('bar, library and lever show; the old bar, the old windows and the game\'s corner are away',
           all(vis(i) for i in ('ggtop', 'ggbib', 'gghebel')) and not any(vis(i) for i in ('gbbar', 'gbau', 'gplan', 'hudtr', 'ggeig', 'ggpop')),
           str({i: vis(i) for i in ('ggtop', 'ggbib', 'gghebel', 'gbbar', 'gbau', 'gplan', 'hudtr', 'ggeig', 'ggpop')}))
        o = J("[GG.ansichtNow(), GAME.P.mode, GAME.P.r]")
        ck('it begins in the Vogelblick over the whole garden', o[0] == 'vogel' and o[1] == 'orbit' and o[2] >= 60, str(o))
        sh = J("GG.regale.map(r => r.id)")
        OWN = ['ecken', 'bauten', 'ausstattung', 'flaechen', 'hecken', 'pflanzen', 'bestand']
        ck('the shelves: corners, buildings, equipment, areas, hedges, plants, what stands today (other modules may add theirs, e.g. the ideas first)',
           [x for x in sh if x in OWN] == OWN, str(sh))
        # eight shelves in one row, each with a sign and a word (V24: „Technik“ – power, water, heat); every shelf handed in feeds one of them
        r7 = J("[...document.querySelectorAll('#ggbib .gg-regale [data-fach]')].map(b => [b.dataset.fach, b.textContent.trim(), !!b.querySelector('svg'), Math.round(b.getBoundingClientRect().top)])")
        ck('one sees eight shelves in one row: Gärten, Ecken, Bauten, Wege, Pflanzen, Dinge, Technik, Heute; it opens on the ready-made gardens',
           [q[1] for q in r7] == ['Gärten', 'Ecken', 'Bauten', 'Wege', 'Pflanzen', 'Dinge', 'Technik', 'Heute'] and all(q[2] for q in r7) and len(set(q[3] for q in r7)) == 1
           and E("GG.bibliothek.fachId") == 'gaerten' and all(E(f"!!GGORD.fach(GGORD.fachVon('{x}'))") for x in sh), json.dumps(r7, ensure_ascii=False))
        lib.regal(pg, 'bauten'); raf()
        cards = J("[...document.querySelectorAll('#ggbib .gg-card')].map(c => [c.querySelector('b').textContent, c.querySelector('small').textContent, !!c.querySelector('.gg-bild svg, .gg-bild img')])")
        # (every house, lean-to, sauna, glass house and open building of the catalogue; the tub and the shower stand with the sauna, the kit's beginnings under
        # „Selbst bauen“)
        soll = J("GBKAT.TYPEN.filter(T => ['Häuser', 'Anbauten', 'Sauna', 'Glashäuser', 'Offene Bauten'].includes(T.gruppe) || ['badezuber', 'dusche'].includes(T.id)).map(T => T.name)")
        # (v26-menue: a building with kinds – Gartenlaube, Sauna, Dusche – is one card under the name of its family)
        soll = sorted(set(E("L => L.map(n => { const T = GBKAT.TYPEN.find(T => T.name === n), f = GGFAM.von({ art: 'bau', id: T.id }); return f ? f.name : n; })", soll)))
        da = [c for c in cards if c[0] in soll]
        ck('Bauten: a card for every kind of building of the catalogue, each once, with a picture, size and price',
           sorted(c[0] for c in da) == soll and len(soll) >= 12 and all(c[2] and ' m · ' in c[1] and '€' in c[1] for c in da), str([len(cards), len(soll), cards[:3]]))
        page_shot('01_start')

        # ---- a card arms, the plan sets, the properties change ----
        HAUS1 = '#ggbib h5[data-gruppe="Häuser"] + .gg-grid .gg-card >> nth=0'
        lib.regal(pg, 'bauten', 'Häuser'); raf()
        pg.click(HAUS1); settle()
        a = J("[GG.armiert, GBAU.ui.arm, document.getElementById('gghin').hidden, document.getElementById('gghin').textContent, GG.ansichtNow()]")
        ck('a click on a card arms it; the hint names it; from the Vogelblick the plan comes by itself',
           a[0] == {'art': 'bau', 'id': 'laube'} and a[1] == 'laube' and not a[2] and 'Gartenlaube' in a[3] and a[4] == ('vogel' if E("!!window.GGGRIFF") else 'plan'), str(a))
        pg.keyboard.press('Escape'); raf()
        ck('Esc lets go of it', E("!GG.armiert && !GBAU.ui.arm && document.getElementById('gghin').hidden"))
        pg.click(HAUS1); raf()
        view('plan'); raf()
        fr = J("(() => { const P = GAME.P, st = document.getElementById('stage'), H = st.clientHeight, W = st.clientWidth, m = P.th / H; const X = x => W / 2 + (x - P.tx) / m, Y = y => H / 2 - (y - P.ty) / m; return [X(-14), X(18), Y(40), Y(-46), document.getElementById('ggbib').getBoundingClientRect().right, W, H, P.mode]; })()")
        ck('the plan shows the whole garden in the free part of the picture (beside the library, under the bar, over the lever)',
           fr[7] == 'top' and fr[0] >= fr[4] and fr[1] <= fr[5] and fr[2] >= 60 and fr[3] <= fr[6] - 60, str([round(v) if isinstance(v, (int, float)) else v for v in fr]))
        tap(1.4, -15.6)
        it = items()
        ck('a click in the plan sets the armed thing there, chosen and no longer armed',
           len(it) == 1 and it[0][1] == 'laube' and abs(it[0][2] - 1.4) < 0.4 and abs(it[0][3] + 15.6) < 0.4 and E("GG.sel && GG.sel.art === 'bau' && !GG.armiert"), str(it) + ' ' + str(J("GG.sel")))
        ck('the properties appear for it: name, size, turning, roof, colour, cost',
           vis('ggeig') and all(E(f"!!document.querySelector('#ggeig {q}')") for q in ('.gg-eh b', '[data-gr]', '[data-rot]', '[data-set=dach]', '[data-set=farbe]', '.gb-cost')),
           E("document.getElementById('ggeig').innerText.slice(0, 160)"))
        page_shot('02_plan_gesetzt')
        ck('„Mehr einstellen“ holds the rest (sizes in numbers, door, windows, foundation)',
           E("(() => { const d = document.querySelector('#ggeig .gg-mehr'); return !!d && !d.open && !!d.querySelector('[data-num=w]') && !!d.querySelector('[data-set=tuer]') && !!d.querySelector('[data-set=fund]'); })()"))
        # (with styles – gg/gg_stile.js – roof, cladding and colour are under „Mehr einstellen“ too)
        E("document.querySelector('#ggeig .gg-mehr summary').click()"); raf()
        pg.click('#ggeig [data-set=farbe][data-v=blau]'); raf()
        pg.click('#ggeig [data-set=dach][data-v=pult]'); raf()
        o = J("GBAU.state.items[0].o")
        ck('a colour and a roof chosen in the properties change the thing', o.get('farbe') == 'blau' and o.get('dach') == 'pult', str(o))
        pg.fill('#ggeig [data-num=w]', '3.6'); pg.keyboard.press('Tab'); raf()
        ck('a width typed in changes it; „Mehr einstellen“ stays open', E("GBAU.built(GBAU.state.items[0]).o.w === 3.6 && document.querySelector('#ggeig .gg-mehr').open"))
        r = J("[document.activeElement.tagName, document.activeElement.dataset.num || '']"); ck('… and Tab leads on into the next size, though the properties were drawn anew', r[0] == 'INPUT' and r[1] not in ('', 'w'), str(r))
        pg.keyboard.press('r'); raf()
        ck('R turns the chosen thing by 15°', E("GBAU.state.items[0].az") == (it[0][4] + 15) % 360, str(E("GBAU.state.items[0].az")))
        bar = J("[document.querySelector('#ggtop [data-gg=kosten]').textContent, document.querySelector('#ggtop [data-gg=undo]').disabled, document.querySelector('#ggtop [data-gg=redo]').disabled]")
        ck('the bar shows the plan\'s cost; undo is possible, redo not yet', '€' in bar[0] and not bar[1] and bar[2], str(bar))

        # ---- plants from the same library ----
        pg.click('#ggbib [data-regal=pflanzen]'); raf()
        pg.wait_for_function("GPLAN.ready && document.querySelectorAll('#ggbib .gg-card').length > 40", timeout=60000)
        n_all = E("document.querySelectorAll('#ggbib .gg-card').length")
        # (natur-ordnung: grouped by what they are for – fruit trees, berries, vegetables … –, each group a tile; the row of layers said the same a second time)
        pg.click('#ggbib h5[data-gruppe="Obstbäume"]'); raf()
        n_tree = E("document.querySelectorAll('#ggbib h5[data-gruppe=\"Obstbäume\"] + .gg-grid .gg-card').length")
        # counted against the data base itself (137 plants since 23.12.2026)
        # (v26-menue: the sorts of a fruit – four apples, five pears – are one card)
        # (v27-zusammen: the five cards „Gilden“ are gone – what grows together stands in the shelf „Ecken“ as eight islands, feat/natur-stimmig)
        soll = J("(K => [K.length, K.filter(e => e.obst).length])(GGFAM.karten(GPLAN.data.db.list.map(p => ({ id: p.id, art: 'pflanze', name: p.name, obst: GGORD.pflanze(p) === 'obst' }))))")
        ck('the plants: all of the data base; a tile opens one group, the others step back', n_all >= 49 and [n_all, n_tree] == soll
           and E("[...document.querySelectorAll('#ggbib h5[data-gruppe]')].filter(h => h.getClientRects().length > 0).length") == 1, f'{n_all} {n_tree} {soll}')
        pg.click('#ggbib .gg-card >> nth=0'); raf()
        pid = E("GG.armiert && GG.armiert.id")
        tap(6.5, -22); tap(9.5, -27)
        pl = plants()
        ck('an armed plant is set with every click in the plan and stays armed',
           len(pl) == 2 and all(p[0] == pid for p in pl) and E("GG.armiert && GG.armiert.art === 'pflanze'") and E("GG.sel && GG.sel.art === 'pflanze' && GG.sel.id === 1"), str(pl))
        pg.keyboard.press('Escape'); raf()
        ck('Esc ends the setting, the plant set last stays chosen', E("!GG.armiert && GG.sel && GG.sel.art === 'pflanze'"))
        ck('the properties of a plant: name, size now and grown, planting year, the adviser',
           all(E(f"!!document.querySelector('#ggeig {q}')") for q in ('.gg-eh b', '.gb-facts', '[data-pf=\"y+\"]', '[data-pf=del]')) and E("!!document.querySelector('#ggeig .gb-warns, #ggeig .gg-note')"),
           E("document.getElementById('ggeig').innerText.slice(0, 200)"))
        y0 = E("GPLAN.state.items[1].jahr")
        pg.click('#ggeig [data-pf="y+"]'); raf()
        ck('the planting year moves a year', E("GPLAN.state.items[1].jahr") == y0 + 1)
        page_shot('03_plan_pflanze')
        tap(1.4, -15.6)
        ck('a click on the hut chooses it – one selection for buildings and plants', E("GG.sel && GG.sel.art === 'bau' && GPLAN.ui.sel < 0"), str(J("GG.sel")))
        tap(9.5, -27)
        ck('and a click on the tree chooses the tree', E("GG.sel && GG.sel.art === 'pflanze' && !GBAU.ui.sel"), str(J("GG.sel")))

        # ---- one undo and redo for everything ----
        n = 0
        while not E("document.querySelector('#ggtop [data-gg=undo]').disabled") and n < 30:
            pg.keyboard.press('Control+z'); raf(); n += 1
        ck('Strg+Z takes everything back, buildings and plants in the order they came', n >= 7 and not items() and not plants(), f'{n} steps, {items()} {plants()}')
        m = 0
        while not E("document.querySelector('#ggtop [data-gg=redo]').disabled") and m < 30:
            pg.click('#ggtop [data-gg=redo]'); raf(); m += 1
        o = J("GBAU.state.items.length ? GBAU.state.items[0].o : {}")
        ck('the bar\'s redo brings all of it back', m == n and len(items()) == 1 and len(plants()) == 2 and o.get('farbe') == 'blau' and o.get('w') == 3.6 and E("GPLAN.state.items[1].jahr") == y0 + 1, f'{m} {o}')

        # ---- the views keep their place ----
        tap(-9, 30)
        E("GAME.P.th = 30; GAME.P.tx = 3; GAME.P.ty = -18")
        view('vogel')
        ck('Vogelblick', J("[GG.ansichtNow(), GAME.P.mode]") == ['vogel', 'orbit'])
        view('plan'); raf()
        p = J("[GAME.P.th, GAME.P.tx, GAME.P.ty]")
        ck('back in the plan it shows what it showed (zoom and centre kept)', abs(p[0] - 30) < 0.01 and abs(p[1] - 3) < 0.01 and abs(p[2] + 18) < 0.01, str(p))
        view('plan'); raf()
        ck('„Plan“ pressed in the plan shows the whole garden again', E("GAME.P.th") > 80, str(E("GAME.P.th")))
        tap(1.4, -15.6)
        view('vogel')
        t = J("GAME.P.tgt")
        ck('with a thing chosen the Vogelblick looks at it', abs(t[0] - 1.4) < 0.5 and abs(t[1] + 15.6) < 0.5, str(t))
        page_shot('04_vogel_auswahl')
        view('fuss')
        w = J("[GG.ansichtNow(), GAME.P.mode, Math.hypot(GAME.P.x - 1.4, GAME.P.y + 15.6)]")
        ck('Zu Fuß stands before the chosen thing', w[0] == 'fuss' and w[1] == 'walk' and 2 < w[2] < 9, str(w))
        ck('what is planned stands in the garden in every view (buildings and planned plants)', E("GB3D.LIVE.size === 1 && GPLAN.state.show === true && GPLAN.ui.open && GPLAN.entries().filter(e => e.vis).length === 2"))
        page_shot('05_fuss')

        # ---- on foot: set what is armed ----
        E("GG.waehle(null); GAME.P.x = -4; GAME.P.y = -24; GAME.P.yaw = 180")
        E("GG.arm('bau', 'gartenbank')"); settle()
        # garten-griff: with gg/gg_griff.js the preview stands where the crosshair meets the ground; its action „… hier setzen“ (gg:griff)
        # takes the place of the frame's gg:hier, E sets it there, and it stays armed (Q lets go)
        for _ in range(40):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt)"): break
            settle(2)
        c = J("(() => { const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        pg.mouse.move(c[0], c[1]); settle()
        act = E("(() => { const a = KERN.acts().find(q => q.id === (window.GGGRIFF ? 'gg:griff' : 'gg:hier')); return a ? a.label() : null; })()")
        ck('on foot the armed thing is the action: „Gartenbank hier setzen“', act == 'Gartenbank hier setzen', str(act))
        page_shot('06_fuss_arm')
        pg.keyboard.press('e'); settle()
        it = items()
        ck('E sets it ahead, where its preview stood', len(it) == 2 and it[1][1] == 'gartenbank' and it[1][3] < -24.5 and abs(it[1][2] + 4) < 1.5, str(it))
        pg.keyboard.press('q'); settle()
        fp = J("[GAME.P.x, GAME.P.y]")
        E("GG.waehle(null)"); raf()
        view('plan'); view('fuss')
        f2 = J("[GAME.P.x, GAME.P.y]")
        ck('from the plan back on foot: where the walk was left', abs(fp[0] - f2[0]) < 0.3 and abs(fp[1] - f2[1]) < 0.3, f'{fp} {f2}')
        # Tab changes the view; the game's own keys stay away
        v0 = E("GG.ansichtNow()")
        pg.keyboard.press('Tab'); settle(); v1 = E("GG.ansichtNow()")
        pg.keyboard.press('Tab'); settle(); v2 = E("GG.ansichtNow()")
        ck('Tab goes through the views', [v0, v1, v2] == ['fuss', 'plan', 'vogel'], str([v0, v1, v2]))
        # (natur-menue, 23.12.2026: G is the frame's own key now – „Nur der Garten“, test/natur_menue.py)
        for k in ('j', 'i', 'k', 't', 'h', 'n', 'p', '1', '5'):
            pg.keyboard.press(k)
        settle()
        ck('keys of the game (journal, inventory, book …) do nothing in the mode',
           E("!HUD.invOpen && !HUD.open && (!document.getElementById('quests') || document.getElementById('quests').hidden) && !HUD.panelOpen() && GG.on && GG.ansichtNow() === 'vogel'"))
        # garten-griff: 1–8 are the quick bar's keys in the mode (1, 5 armed a thing) – let go of it
        E("GG.arm(null)"); raf()

        # ---- what stands today: chosen, a drag on it moves it in the draft (V20u; until then: to choose, not to drag); the pavilion's phases ----
        view('plan'); view('plan'); raf()
        b0 = J("[BUILD.bungalow.dx, BUILD.bungalow.dy]")
        bc = J("GG.bestand('bungalow').c")
        tap(bc[0], bc[1])
        ck('a click on a building of today chooses it', J("GG.sel") == {'art': 'bestand', 'id': 'bungalow'} and 'Bungalow' in E("document.querySelector('#ggeig .gg-eh b').textContent"), str(J("GG.sel")))
        p = px(bc[0], bc[1])
        pg.mouse.move(p[0], p[1]); pg.mouse.down(); pg.mouse.move(p[0] + 60, p[1] + 30, steps=4); pg.mouse.up(); settle()
        b1 = J("[BUILD.bungalow.dx, BUILD.bungalow.dy]")
        ae = J("GBBEST.aend('bungalow')")
        E("GG.verlauf.zurueck()"); settle()
        b2 = J("[BUILD.bungalow.dx, BUILD.bungalow.dy]")
        ck('V20u: dragging on the chosen building moves it in the draft (one step of „Rückgängig“ brings it back)',
           ae and (abs(b1[0] - b0[0]) > 0.3 or abs(b1[1] - b0[1]) > 0.3) and b2 == b0 and J("GBBEST.aend('bungalow')") is None, str([b0, b1, ae, b2]))
        # (the pavilion is an idea for the garden of today: put up for this part, V26)
        E("GAME.setPhase(GAME.PHASES.length - 1)"); settle()
        pg.click('#ggbib [data-regal=bestand]'); raf()
        nb = E("document.querySelectorAll('#ggbib .gg-card').length")
        # (natur-ordnung: the buildings are the first tile of „Heute“)
        lib.regal(pg, 'heute', 'Gebäude'); raf()
        pg.click('#ggbib h5[data-gruppe="Gebäude"] + .gg-grid .gg-card >> nth=0'); settle(5)
        ck('the shelf „Bestand“: the pavilion and the buildings; the pavilion chosen shows in the Vogelblick with its phases',
           nb >= 5 and J("GG.sel") == {'art': 'pavillon', 'id': 'pavillon'} and E("GG.ansichtNow() === 'vogel' && !!document.querySelector('#ggeig [data-pav=ph]') && !!document.querySelector('#ggeig [data-pav=var]')"), f'{nb} {J("GG.sel")}')
        ph0 = E("PHASE")
        E("document.querySelector('#ggeig [data-pav=go][data-i=\"0\"]').click()"); settle()
        ph1 = E("PHASE")
        ck('„Heute“ shows the garden of today (phase 0), the properties follow', ph1 == 0 and E("document.querySelector('#ggeig [data-pav=ph]').value === '0'"), f'{ph0} → {ph1}')
        page_shot('07_pavillon_heute')
        E(f"document.querySelector('#ggeig [data-pav=go][data-i=\"{ph0}\"]').click()"); settle()
        pg.click('#ggeig [data-eig=zu]'); raf()
        E("GAME.setPhase(0)"); settle()
        ck('× lets go of the selection, the properties close', E("!GG.sel") and not vis('ggeig'))

        # ---- drafts: a name, a copy, emptied and brought back ----
        pg.click('#ggtop [data-gg=entwplus]'); raf()
        pg.fill('#ggpop [data-entwname]', 'Laube am Weg'); pg.keyboard.press('Tab'); raf()
        ck('a draft has a name, the bar shows it', E("GBAU.draftName('A') === 'Laube am Weg' && document.querySelector('#ggtop [data-entw=A]').textContent.includes('Laube am Weg')"))
        page_shot('08_entwurf')
        pg.click('#ggpop [data-akt=entwkopie]'); settle()
        d = J("[GBAU.state.entw.cur, GBAU.state.items.length, GPLAN.plannedGet().length, GBAU.draftName(GBAU.state.entw.cur)]")
        ck('a copy becomes the next free draft with the same things and plants', d[0] == 'B' and d[1] == 2 and d[2] == 2 and d[3] == 'Laube am Weg', str(d))
        E("document.querySelector('#ggtop [data-gg=entwplus]').click()"); raf()
        if not vis('ggpop'):
            E("document.querySelector('#ggtop [data-gg=entwplus]').click()"); raf()
        # V67: the window is drawn anew while its name is being written (a price has come, a minute has passed; here the draft gets a name from elsewhere): the field keeps the words and the
        # keys. The rest of „Am Hang“ had been shortcuts: G put all menus away
        pg.click('#ggpop [data-entwname]'); pg.keyboard.press('Control+a'); pg.keyboard.type('Am H'); lage = lambda: J("[!!(window.GGNUR && GGNUR.an), GG.ansichtNow(), document.activeElement.tagName, document.activeElement.value, !!document.activeElement.__alt]"); E("document.activeElement.__alt = true; 0"); v0 = lage()
        E("GBAU.draftName('B', 'Von woanders'); GG.neu(); 0"); raf(); raf(); pg.keyboard.type('ang'); r = lage()
        ck('a window drawn anew while one writes in it keeps the field, its words and the keys', v0 == [False, r[1], 'INPUT', 'Am H', True] and r == [False, v0[1], 'INPUT', 'Am Hang', False], str([v0, r]))
        pg.keyboard.press('Tab'); raf(); ck('… and what was written is the name', E("GBAU.draftName('B')") == 'Am Hang', str(E("GBAU.draftName('B')")))
        E("GBAU.draftName('B', 'Laube am Weg'); GG.neu(); 0"); raf()
        pg.click('#ggpop [data-akt=entwweg]'); settle()
        ck('„Diesen Entwurf leeren“ takes buildings and planned plants away', not items() and E("GPLAN.plannedGet().length") == 0)
        pg.keyboard.press('Escape'); raf()
        pg.keyboard.press('Control+z'); settle()
        ck('one Strg+Z brings both back', len(items()) == 2 and E("GPLAN.plannedGet().length") == 2, f'{len(items())} {E("GPLAN.plannedGet().length")}')
        E("GBAU.remove(GBAU.state.items[1].id)"); raf()
        pg.click('#ggtop [data-entw=A]'); settle()
        d = J("[GBAU.state.entw.cur, GBAU.state.items.length, GPLAN.plannedGet().length]")
        ck('draft A still has its own things', d == ['A', 2, 2], str(d))

        # ---- the small windows ----
        # a sauna close to the boundary: the adviser has something to say
        E("(() => { const B = GPLAN.site().boundary, c = B.reduce((s, p) => [s[0] + p[0] / B.length, s[1] + p[1] / B.length], [0, 0]), m = [(B[0][0] + B[1][0]) / 2, (B[0][1] + B[1][1]) / 2], d = Math.hypot(c[0] - m[0], c[1] - m[1]); return GBAU.add('sauna', m[0] + ((c[0] - m[0]) / d) * 1.6, m[1] + ((c[1] - m[1]) / d) * 1.6, {}); })()")
        settle(6); time.sleep(0.5); settle(3)
        h = J("[GG.hinweisGruppen().filter(g => !g.rat).length, document.querySelector('#ggtop [data-gg=hinweise]').textContent, GG.hinweisGruppen().length]")  # (V48: one matter once, its places behind it; V65: the chip counts what is a remark, tips stand below in the window)
        pg.click('#ggtop [data-gg=hinweise]'); raf()
        nh = E("document.querySelectorAll('#ggpop .gg-hl li').length")
        ck('the adviser\'s chip counts warnings and hints of buildings and plants; its window lists them, and the tips below', h[0] >= 1 and str(h[0]) in h[1] and nh == h[2], f'{h} {nh}')
        page_shot('09_hinweise')
        E("document.querySelector('#ggpop .gg-hl button').click()"); raf()
        ck('a hint clicked chooses what it is about', E("!!GG.sel"), str(J("GG.sel")))
        pg.click('#ggtop [data-gg=listen]'); raf()
        # (V23a, 23.12.2026: „Gartenplan drucken“ has come as the first of six; V23b: the budget below has a button of its own, „Geld verteilen“ – counted are the lists;
        #  v26-praxis: the calendar below them, twelve months and three lists, has gone to „Gartenjahr“, one button leads there – the seventh)
        # (V67: „Womit anfangen?“ has come as the eighth)
        # (V64: the calm list goes by groups – alike things in one line, the plants a group of their own)
        ck('„Plan & Listen“: the four lists, what is in the plan, the drafts side by side',
           E("['massplan', 'holz', 'pflanz', 'kauf'].every(a => !!document.querySelector('#ggpop .gg-akt button[data-akt=' + a + ']')) && document.querySelectorAll('#ggpop .gg-akt button[data-akt]').length <= 8 && !document.querySelector('#ggpop [data-kalmon]') && [...document.querySelectorAll('#ggpop .gg-imp [data-zeig]')].filter(b => b.dataset.zeig.startsWith('bau:')).flatMap(b => b.dataset.zeig.slice(4).split(',')).length === GBAU.state.items.length && !!document.querySelector('#ggpop .gg-vgl')"))
        page_shot('10_listen')
        pg.keyboard.press('Escape'); raf()
        ck('Esc closes the small window first', not vis('ggpop') and E("!!GG.sel"))

        # ---- the search over all shelves ----
        pg.keyboard.press('b'); raf()
        ck('B jumps into the search', E("document.activeElement === document.querySelector('#ggbib input')"))
        pg.keyboard.type('sauna'); raf()
        names = J("[...document.querySelectorAll('#ggbib .gg-card b')].map(b => b.textContent)")
        # (since V20q the shelf „Einrichtung“ of feat/garten-innen is searched too: the sauna's furniture comes after the buildings)
        ck('the search finds over all shelves (the template and the sauna, one card with its kinds, first; then the furniture)',
           {'Saunaplatz', 'Sauna'} <= set(names[:4]) and names.count('Sauna') == 1 and len(names) <= 16, str(names))
        # (natur-ordnung: everyday words, plurals, a slip of the finger – and the tools)
        FUND = "[[...document.querySelectorAll('#ggbib .gg-card b')].map(b => b.textContent), [...document.querySelectorAll('#ggbib [data-fund] b')].map(b => b.textContent), document.querySelector('#ggbib .gg-liste').innerText.slice(0, 60)]"
        fu = {}
        for w in ('huette', 'Stühle', 'Gewachshuas', 'messen', 'Weihnachten'):
            pg.fill('#ggbib input', w); raf(); fu[w] = J(FUND)
        ck('the search understands „huette“, „Stühle“, „Weihnachten“, a slip of the finger („Gemeint ist wohl …“) and finds the tools',
           'Gartenlaube' in fu['huette'][0] and 'Holzstuhl' in fu['Stühle'][0] and 'Gewächshaus' in fu['Gewachshuas'][0] and 'Gemeint' in fu['Gewachshuas'][2]
           and fu['messen'][1][:1] == ['Messen'] and len(fu['Weihnachten'][0]) >= 1, json.dumps({k: [v[0][:5], v[1], v[2]] for k, v in fu.items()}, ensure_ascii=False))
        pg.fill('#ggbib input', 'sauna'); raf()
        pg.keyboard.press('Enter'); raf()
        ck('Enter arms the first found', J("GG.armiert") == {'art': 'bau', 'id': 'v:saunaplatz'}, str(J("GG.armiert")))
        E("GG.arm(null); GG.bibliothek.zeige('bauten')"); raf()
        # natur-ordnung: a tool found in the search is switched by Enter
        pg.keyboard.press('b'); raf(); pg.keyboard.type('messen'); raf(); pg.keyboard.press('Enter'); raf()
        ck('„messen“ and Enter: the tape is on, its chip stands under the picture – a click ends it', E("GG.werkzeugAn('messen') && !!document.querySelector('#ggwerk [data-w=messen]')"))
        pg.click('#ggwerk [data-w=messen]'); raf()
        ck('… and off: nothing stands there any more', E("!GG.werkzeugAn('messen') && !document.querySelector('#ggwerk [data-w=messen]')"))

        # ---- the contract for the other modules ----
        E("""(() => { window.__t = { n: 0, w: false };
          (window.GGQ = window.GGQ || []).push(G => {
            G.bibliothek.regal({ id: 'probe', name: 'Probe', order: 1, eintraege: () => [{ id: 'x1', name: 'Probe-Ding', zeile: 'nur ein Test', klick: () => { __t.n++; } }] });
            G.eigenschaften.teil({ id: 'probe', order: 40, fuer: s => s.art === 'bau', html: s => '<button type="button" data-probe>Probe ' + s.id + '</button>', klick: t => { if (t.closest('[data-probe]')) __t.n += 10; } });
            G.leiste.knopf({ id: 'probe', order: 5, html: () => 'Probe', klick: () => { __t.n += 100; }, an: () => false });
            G.werkzeug({ id: 'probe', name: 'Probe-Werkzeug', order: 5, an: () => __t.w, schalte: v => { __t.w = v; } });
            G.taste('k', () => { __t.n += 1000; return true; });
          }); })()""")
        raf()
        E("GG.waehle('bau', GBAU.state.items[0].id)"); raf()
        # (natur-ordnung: a shelf nobody knows stands under its own name on „Dinge“, a button and a tool in the window „Werkzeuge“)
        lib.regal(pg, 'dinge', 'Probe'); raf()
        pg.click('#ggbib h5[data-gruppe="Probe"] + .gg-grid .gg-card >> nth=0'); raf()
        pg.click('#ggeig [data-probe]'); raf()
        pg.click('#ggtop [data-gg=werkzeuge]'); pg.click('#ggpop [data-knopf=probe]'); raf()
        pg.click('#ggtop [data-gg=werkzeuge]'); pg.click('#ggpop [data-w=probe]'); raf()
        pg.keyboard.press('k'); raf()
        t = J("[__t.n, __t.w, document.querySelector('#ggwerk [data-w=probe]').getAttribute('aria-pressed'), GG.regale[0].id]")
        ck('window.GGQ: a shelf, a section of the properties, a button in the bar, a tool and a key registered later all work', t == [1111, True, 'true', 'probe'], str(t))
        ev = J("__ev")
        ck('events for the others: gg:auswahl, gg:arm, gg:ansicht',
           all(any(e.startswith(k) for e in ev) for k in ('gg:auswahl {"art":"bau"', 'gg:auswahl {"art":"pflanze"', 'gg:arm {"art":"bau","id":"laube"}', 'gg:arm {"art":"pflanze"', 'gg:ansicht {"v":"plan"}', 'gg:ansicht {"v":"fuss"}')), str(ev[:6]))
        ck.errors(errs)
        gl = lib.check_gl(pg)
        ck('textures per shader within the limit', gl[0], gl[1])

        # ---- leaving: the game has its corner back, the planned things stay ----
        pg.click('#ggtop [data-gg=ende]'); settle(6)
        ck('„Beenden“: the workplace is gone, the game\'s corner is back, the planner is closed, the planned things stand',
           E("!GG.on && !document.body.dataset.gg && !GPLAN.ui.open && GB3D.LIVE.size === GBAU.state.items.length && __ev[__ev.length - 1] === 'gg:modus {\"on\":false}'") and vis('hudtr') and not any(vis(i) for i in ('ggtop', 'ggbib', 'ggeig', 'gghebel', 'ggwerk', 'gghin', 'ggpop')),
           str(J("__ev.slice(-2)")))
        saved = J("(() => { const v = JSON.parse(localStorage.getItem('pav-gbau-v1')); return [v.items.length, v.entw.cur, v.entw.namen, Object.keys(v.entw.rest), (v.entw.rest.B.pfl || []).length]; })()")
        ck('saved: the things, the drafts with their names and plants', saved[0] == 3 and saved[1] == 'A' and saved[2].get('A') == 'Laube am Weg' and 'B' in saved[3] and saved[4] == 2, str(saved))

        # ---- the old windows on request ----
        pg.goto(f'http://localhost:{port}/index.html?modus=garten&gartenalt=1', timeout=300000, wait_until='domcontentloaded')
        pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
        time.sleep(2); E("window.FREEZE = true"); settle(8)
        ck('?gartenalt=1 keeps the old bar and windows', E("GBAU.on && !GG.on && !document.body.dataset.gg") and vis('gbbar') and not vis('ggtop'))
        ck('and the plan made in the workplace is there', len(items()) == 3 and E("GBAU.draftName('A')") == 'Laube am Weg')
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
        try:
            page_shot('99_fehler')
        except Exception:
            pass
    ck.done()

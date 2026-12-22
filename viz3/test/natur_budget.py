# natur-budget: what a planned building may cost and what it gets for it (gbau/gb_budget*.js, gg/gg_budget.js) in the workplace (`?gg=1`) with a real
# mouse: nothing at the start but the section registered (order 13); an arbour shows four levels with rising prices; „Besonders“ is one step of
# „Rückgängig“ and builds base, shutters, porch, copper; the slider changes the building while it is drawn and makes one step when let go; what was
# chosen by hand (a door) stays and shows a lock that opens on a click; a small sum buys a smaller house and says so, never a worse roof; the table of
# the four levels. Pictures in out/natur_budget/: four levels of one arbour side by side, each from near, other houses, the panel (*.png, optional).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9213 --serve natur_budget
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_budget')
ck = lib.Checks('natur_budget')
SEC = '#ggeig section[data-teil=budget]'

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg=1')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def settle(n=3):
        steps(n)
        raf()

    def page_shot(name):
        settle(2)
        lib.page_shot(pg, OUT, name)

    def click(sel):
        """a real click; where something lies over the control, a click by script"""
        try:
            pg.click(sel, timeout=5000)
        except Exception as ex:
            print('note click by script', sel, repr(ex)[:100], flush=True)
            E("document.querySelector(%s).click()" % json.dumps(sel))
        raf()

    def look(i, daz=35, el=14, k=2.1, z=1.15):
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), B = GBAU.built(it), g = KERN.ground(it.x, it.y) || 0;
          GAME.orbit(GBREGELN.frontDeg(it) + {daz}, {el}, Math.max(5, Math.max(B.o.w, B.o.d + B.foot.ver) * {k}), [it.x, it.y, g + {z}]); }})()""")
        steps(3)

    opts = lambda i: J(f"GBKAT.opts(GBAU.state.items.find(q => q.id === {i}).typ, GBAU.state.items.find(q => q.id === {i}).o)")
    # the section as the page shows it
    UI = f"""(() => {{ const s = document.querySelector('{SEC}'); if (!s) return null;
      const n = t => +String(t).replace(/[^0-9]/g, '');
      return {{ preise: [...s.querySelectorAll('[data-s] small')].map(q => n(q.textContent)), on: [...s.querySelectorAll('[data-s][aria-pressed=true]')].map(q => q.dataset.s),
        zahl: +s.querySelector('[data-bg=zahl]').value, wort: s.querySelector('.gg-budget-w').textContent, fest: [...s.querySelectorAll('[data-bg=loese]')].map(q => q.dataset.k),
        zeilen: s.querySelectorAll('.gg-budget-tab tr').length, order: [...document.querySelectorAll('#ggeig section.gg-teil')].map(q => q.dataset.teil) }}; }})()"""

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        st = J("({ teil: ((window.GG && GG.teile || []).find(t => t.id === 'budget') || {}).order, api: !!(window.GBBUDGET && window.GGBUDGET), sec: !!document.querySelector('section[data-teil=budget]'), n: GGBUDGET.S.vorschau })")
        ck('nothing at the start: the section registered (order 13), nothing shown, nothing built', st == {'teil': 13, 'api': True, 'sec': False, 'n': 0}, json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        settle(8)
        time.sleep(0.8)
        settle(4)
        E("window.__st = 0; KERN.on('gbau:schritt', () => window.__st++); 0")
        a = E("GBAU.add('laube', 2, -26, { az: 180 })")
        settle(4)
        E(f"GG.waehle('bau', {a})")
        settle(3)
        u = J(UI)
        ck('an arbour chosen: „Budget“ after „Stil“ and before the sizes, four prices that rise, no level on yet, the sum is what it costs now',
           u and [q for q in u['order'] if not q.startswith('assi')][:4] == ['bau', 'stile', 'budget', 'bau-rest'] and len(u['preise']) == 4 and u['preise'] == sorted(u['preise']) and u['preise'][3] > 2.5 * u['preise'][0]
           and u['zahl'] == E(f"GBLISTE.summe(GBAU.built(GBAU.state.items.find(q => q.id === {a}))).alles"), json.dumps(u, ensure_ascii=False))
        E("GBAU.view('3d')")
        settle(4)
        page_shot('01_panel')

        # ---- a level: one step, visible, the price of the list
        n0, p0 = E("__st"), J(f"GB3D.info({a})")
        click(f'{SEC} [data-s=besonders]')
        settle(3)
        o1, u1, p1 = opts(a), J(UI), J(f"GB3D.info({a})")
        ck('„Besonders“ clicked: base of stone, shutters, porch, copper, tiles, larch – in one step of „Rückgängig“',
           [o1.get('qSockel'), o1.get('qLaden'), o1.get('qRinne'), o1.get('deck'), o1.get('qHolz')] == ['stein', 'klapp', 'kupfer', 'ziegel', 'laerche'] and o1['veranda'] > 1 and E("__st") - n0 == 1, json.dumps(o1))
        ck('its chip is on and the sum is its price; the building costs exactly that in the list',
           u1['on'] == ['besonders'] and u1['zahl'] == u1['preise'][3] == E(f"GBLISTE.summe(GBAU.built(GBAU.state.items.find(q => q.id === {a}))).alles"), json.dumps(u1, ensure_ascii=False))
        print('note draw calls and triangles', json.dumps({'vorher': [p0['meshes'], p0['tris']], 'besonders': [p1['meshes'], p1['tris']]}), flush=True)
        page_shot('02_besonders')
        look(a)
        lib.shot(pg, OUT, 'a_besonders')

        # ---- the slider with a real mouse: the building follows while it is drawn, one step when let go
        E(f"GG.waehle('bau', {a})")
        settle(3)
        box = pg.query_selector(f'{SEC} [data-bg=regler]').bounding_box()
        n1, k0 = E("__st"), E(f"GB3D.LIVE.get({a}).key")
        y = box['y'] + box['height'] / 2
        pg.mouse.move(box['x'] + box['width'] * 0.92, y)
        pg.mouse.down()
        pg.mouse.move(box['x'] + box['width'] * 0.6, y, steps=4)
        raf()
        k1, n2 = E(f"GB3D.LIVE.get({a}).key"), E("__st")
        pg.mouse.move(box['x'] + box['width'] * 0.35, y, steps=4)
        raf()
        k2, wort = E(f"GB3D.LIVE.get({a}).key"), J(UI)['wort']
        ck('while it is drawn the building in the garden follows, the words too, no step yet', k1 != k0 and k2 != k1 and n2 == n1 and len(wort) > 10, wort[:160])
        pg.mouse.up()
        raf(3)
        settle(3)
        time.sleep(0.2)
        u2, o2 = J(UI), opts(a)
        ck('let go: one step, the plan holds what was shown', E("__st") - n1 == 1 and o2['budget']['e'] == u2['zahl'] and u2['zahl'] < u1['zahl'], json.dumps([E("__st") - n1, u2['zahl'], o2.get('budget')]))
        pg.keyboard.press('Control+z')
        settle(3)
        ck('Strg+Z: „Besonders“ again', opts(a) == o1)

        # ---- by hand: a door chosen stays, with a lock; the lock opens
        E(f"GBAU.setOpt({a}, 'tuer', 'einfach')")
        settle(3)
        u3 = J(UI)
        E(f"GGBUDGET.stufe({a}, 'hochwertig')")
        settle(3)
        u4, o4 = J(UI), opts(a)
        ck('a door set by hand has a lock and stays when the level changes', u3['fest'] == ['tuer'] and u4['fest'] == ['tuer'] and o4['tuer'] == 'einfach' and o4['qSockel'] == 'stein', json.dumps([u3['fest'], u4['fest'], o4['tuer']]))
        page_shot('03_schloss')
        click(f'{SEC} [data-bg=loese]')
        settle(3)
        ck('the lock clicked: the budget chooses the door again', J(UI)['fest'] == [] and opts(a)['tuer'] == 'glas', json.dumps(opts(a)['tuer']))

        # ---- a small sum: a smaller house, tight and firm, and it says so; far too little says what is missing
        E(f"GGBUDGET.setze({a}, 1400)")
        settle(3)
        u5, o5 = J(UI), opts(a)
        ck('1.400 €: the house gets smaller, says so, and its roof is tight', o5['w'] < 3 and 'kleiner' in u5['wort'] and o5['deck'] == 'pappe' and o5['budget']['gr'] == [3, 2.4], json.dumps([o5['w'], o5['d'], u5['wort']], ensure_ascii=False))
        E(f"GGBUDGET.setze({a}, 5000)")
        settle(2)
        o6 = opts(a)
        ck('5.000 €: the size wished is back', [o6['w'], o6['d']] == [3, 2.4] and 'gr' not in o6['budget'], json.dumps([o6['w'], o6['d'], o6['budget']]))
        E(f"GGBUDGET.setze({a}, 300)")
        settle(2)
        ck('300 €: it says what is missing', 'Es fehlen' in J(UI)['wort'], J(UI)['wort'])
        click(f'{SEC} .gg-budget-d > summary')
        settle(2)
        E(f"GGBUDGET.stufe({a}, 'solide')")
        settle(3)
        ck('„Was du dafür bekommst“: the four levels side by side', J(UI)['zeilen'] >= 9, json.dumps(J(UI)['zeilen']))
        page_shot('04_tabelle')
        E(f"GBAU.remove({a})")

        # ---- pictures: the four levels of one arbour side by side, each from near; other houses
        def reihe(typ, ys, x=2, o='{}'):
            return J(f"""(() => {{ const S = GBBUDGET.stufen('{typ}', {o}); return S.map((s, i) => GBAU.add('{typ}', {x}, {json.dumps(ys)}[i], {{ az: 180, o: Object.assign({{}}, {o}, s.o) }})); }})()""")
        ids = reihe('laube', [-20, -25.4, -30.8, -36.6])
        settle(5)
        E("(() => { const g = KERN.ground(2, -28) || 0; GAME.orbit(90, 9, 21, [2, -28.3, g + 1.2]); })()")
        steps(4)
        lib.shot(pg, OUT, 'vier_front')
        E("(() => { const g = KERN.ground(2, -28) || 0; GAME.orbit(62, 16, 22, [2, -28.3, g + 0.8]); })()")
        steps(3)
        lib.shot(pg, OUT, 'vier_schraeg')
        for n, i in zip(['1_einfach', '2_solide', '3_hochwertig', '4_besonders'], ids):
            look(i)
            lib.shot(pg, OUT, 'laube_' + n)
        look(ids[3], daz=-28, el=6, k=1.35, z=1.5)
        lib.shot(pg, OUT, 'laube_4_nah')
        inf = J("[%s].map(i => { const q = GB3D.info(i); return [q.meshes, q.tris]; })" % ','.join(map(str, ids)))
        print('note meshes and triangles of the four levels', json.dumps(inf), flush=True)
        for typ in ['pulthaus', 'kubus', 'blockhaus', 'schuppen']:
            for i in ids:
                E(f"GBAU.remove({i})")
            ids = reihe(typ, [-20, -26, -32, -38.4])
            settle(4)
            E("(() => { const g = KERN.ground(2, -28) || 0; GAME.orbit(66, 13, 24, [2, -29, g + 1]); })()")
            steps(3)
            lib.shot(pg, OUT, 'vier_' + typ)
        ok, r = lib.check_gl(pg)
        ck('no shader with too many textures, none broken', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'bad', 'broken')}))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()

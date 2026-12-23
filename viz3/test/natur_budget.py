# natur-budget: what a planned building may cost and what it gets for it (gbau/gb_budget*.js, gg/gg_budget.js) in the workplace (`?gg=1`) with a real
# mouse: nothing at the start but the section registered (order 12.5); an arbour shows four levels with rising prices; „Besonders“ is one step of
# „Rückgängig“ and builds base, shutters, porch, copper; the slider changes the building while it is drawn and makes one step when let go; what was
# chosen by hand (a door) stays and shows a lock that opens on a click; a small sum buys a smaller house and says so, never a worse roof; the table of
# the four levels. Pictures of the panel in out/natur_budget/ (*.png, optional); the houses side by side: natur_budget_bilder.py.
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
    lib.boot(pg, port, '?gg=1&bauphase=0')  # today's garden with the old garage: the large house on its slab is only an idea (Falko, 23.12.2026)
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
        ck('nothing at the start: the section registered (order 12.5), nothing shown, nothing built', st == {'teil': 12.5, 'api': True, 'sec': False, 'n': 0}, json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        settle(8)
        time.sleep(0.8)
        settle(4)
        E("window.__st = 0; KERN.on('gbau:schritt', () => window.__st++); 0")
        a = E("GBAU.add('laube', 2, -26, { az: 180 })")
        settle(4)
        E(f"GG.waehle('bau', {a})")
        settle(3)
        # (V23b: folded to one line at first, like „Stil“ – the panel has to do without scrolling at 1280 × 760)
        zu = J(f"(s => s && [s.querySelector('details').open, s.querySelector('summary').textContent])(document.querySelector('{SEC}'))")
        ck('at first „Budget“ is one line with the sum', bool(zu) and zu[0] is False and 'Budget' in zu[1] and '€' in zu[1], json.dumps(zu, ensure_ascii=False))
        ck('folded, it holds no levels yet: a click on a house does not wait for them', E(f"document.querySelectorAll('{SEC} [data-s]').length") == 0)
        click(f'{SEC} summary')
        settle(3)
        u = J(UI)
        # (natur-ordnung, 23.12.2026: size and turning come first now, then the folded sections; natur-last: this arbour stands in „Einfach“, so „Schnee und
        # Sturm“ says between them what does not hold)
        ck('an arbour chosen: „Budget“ right after „Stil“, four prices that rise, no level on yet, the sum is what it costs now',
           u and [q for q in u['order'] if not q.startswith(('assi', 'last'))][:4] == ['bau', 'bau-rest', 'stile', 'budget'] and len(u['preise']) == 4 and u['preise'] == sorted(u['preise']) and u['preise'][3] > 2.5 * u['preise'][0]
           and u['zahl'] == E(f"GBLISTE.summe(GBAU.built(GBAU.state.items.find(q => q.id === {a}))).alles"), json.dumps(u, ensure_ascii=False))
        E("GBAU.view('3d')")
        settle(4)
        page_shot('01_panel')

        # ---- a level: one step, visible, the price of the list
        n0, p0 = E("__st"), J(f"GB3D.info({a})")
        click(f'{SEC} [data-s=besonders]')
        settle(3)
        o1, u1, p1 = opts(a), J(UI), J(f"GB3D.info({a})")
        ck('„Besonders“ clicked: strips of concrete and a base of stone, shutters, porch, copper, plain tiles, larch – in one step of „Rückgängig“',
           [o1.get('fund'), o1.get('qSockel'), o1.get('qLaden'), o1.get('qRinne'), o1.get('qDeck'), o1.get('qHolz')] == ['streifen', 'stein', 'klapp', 'kupfer', 'biber', 'laerche'] and o1['veranda'] > 1 and E("__st") - n0 == 1, json.dumps(o1))
        ck('one sentence says what it costs, how long it lasts and what to do in ten years', 'Kostet' in u1['wort'] and 'Jahre' in u1['wort'] and 'in zehn Jahren' in u1['wort'], u1['wort'][:240])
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
        # (v25-praxis: the sum comes from the prices instead of standing here as 1400 – midway between the smallest arbour there is and the simplest of this size)
        klein = E("(() => { const o = { w: 3, d: 2.4 }; return Math.round((GBBUDGET.fuer('laube', o, 1).eur + GBBUDGET.stufen('laube', o)[0].eur) / 100) * 50; })()")
        E(f"GGBUDGET.setze({a}, {klein})")
        settle(3)
        u5, o5 = J(UI), opts(a)
        ck(f'{klein} €: the house gets smaller, says so, and its roof is tight', o5['w'] < 3 and 'kleiner' in u5['wort'] and o5['deck'] == 'pappe' and o5['budget']['gr'] == [3, 2.4], json.dumps([o5['w'], o5['d'], u5['wort']], ensure_ascii=False))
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
        t4 = E(f"document.querySelector('{SEC} .gg-budget-tab').textContent")
        ck('„Was du dafür bekommst“: the four levels side by side, with snow and storm', J(UI)['zeilen'] == 10 and 'Schnee' in t4 and 'Sturm' in t4, json.dumps(J(UI)['zeilen']))
        page_shot('04_tabelle')

        # ---- the whole garden's money in „Plan & Listen“: how far it goes, shared out in one step
        s2 = E("GBAU.add('schuppen', 2, -33, { az: 180 })")
        settle(4)
        E("GG.waehle(null); 0")
        click('#ggtop [data-gg=listen]')
        settle(2)
        GELD = """(() => { const g = document.querySelector('#ggpop .gg-geld'); if (!g) return null;
          return { summe: +g.querySelector('[data-bgg=summe]').value, zeilen: [...g.querySelectorAll('.gg-geld-l li')].map(l => [l.className, l.querySelector('b').textContent]), text: g.querySelector('.gg-geld-t').textContent }; })()"""
        g1 = J(GELD)
        ck('„Dein Geld“: the shed before the arbour, the sum is what both cost, it is enough for all',
           g1 and [z[1] for z in g1['zeilen']][:2] == ['Geräteschuppen', 'Gartenlaube'] and all(z[0] == 'ja' for z in g1['zeilen']) and 'reicht für alles' in g1['text'], json.dumps(g1, ensure_ascii=False))
        ck('only what one planned costs money: no pavilion, nothing that stands today', E("window.PHASE | 0") == 0 and len(g1['zeilen']) == 2
           and not any(w in z[1] for z in g1['zeilen'] for w in ('Pavillon', 'Dachterrasse', 'Garage', 'Bungalow')), json.dumps([E("window.PHASE | 0"), g1['zeilen']], ensure_ascii=False))
        page_shot('05_geld')
        # (v25-praxis: from the prices too, not 3600 – a little more than the simplest shed and the simplest arbour cost together)
        knapp = E("Math.ceil(['schuppen', 'laube'].reduce((s, t) => s + GBBUDGET.stufen(t, {})[0].eur, 0) * 1.05 / 100) * 100")
        E("(s => { const t = document.querySelector('#ggpop [data-bgg=summe]'); t.value = s; t.dispatchEvent(new Event('change', { bubbles: true })); })(%d)" % knapp)
        settle(2)
        g2 = J(GELD)
        ck(f'{knapp} €: it says how far that goes and what is missing', g2 and g2['summe'] == knapp and g2['zeilen'][0][0] == 'ja' and g2['zeilen'][1][0] != 'ja' and 'fehlen' in g2['text'], json.dumps(g2, ensure_ascii=False))
        v0, n5 = [opts(a), opts(s2)], E("__st")
        click('#ggpop [data-bgg=verteile]')
        settle(4)
        v1 = [opts(a), opts(s2)]
        both = E(f"[{a}, {s2}].reduce((s, i) => s + GBLISTE.summe(GBAU.built(GBAU.state.items.find(q => q.id === i))).alles, 0)")
        ck('„Geld verteilen“: both buildings get their share, together no more than there is', all(o.get('budget') for o in v1) and both <= knapp, json.dumps([both, [o.get('budget', {}).get('e') for o in v1]]))
        # (its place, whether or not its four seconds are over on a slow machine)
        t6 = J("""(() => { const t = document.getElementById('toast'), z = t.hidden; t.hidden = false;
          const a = t.getBoundingClientRect(), b = document.getElementById('ggpop').getBoundingClientRect(), g = document.getElementById('ggbib').getBoundingClientRect(); t.hidden = z; return [a.left, a.right, b.left, t.textContent, g.right]; })()""")
        # (natur-menue: beside a window as wide as this one the library is folded, the message stands in the middle of what is free)
        ck('the message says who got what, beside the window and not under it', t6[4] <= t6[0] < t6[1] <= t6[2] and 'Geräteschuppen: ' in t6[3], json.dumps(t6, ensure_ascii=False))
        page_shot('06_verteilt')
        pg.keyboard.press('Control+z')
        settle(4)
        ck('Strg+Z once: both as they were', [opts(a), opts(s2)] == v0, json.dumps([E("__st") - n5]))
        E(f"localStorage.removeItem('pav-gg-geld-v1'); GBAU.remove({s2}); GBAU.remove({a}); 0")

        # ---- out of the library (Falko, 23.12.2026: what one sets has to make sense): „Solide“ from the start, as on its card; card, bar and budget say
        # the same price. A building added without the library stays as it was: the arbour above had no level.
        E("GG.waehle(null); 0")
        lib.regal(pg, 'bauten', 'Häuser')
        settle(3)
        karte = E("([...document.querySelectorAll('#ggbib .gg-card')].find(q => q.textContent.includes('Kubus')) || { textContent: '' }).textContent")
        k = E("GBAU.add('kubus', 2, -26, { az: 180, stufe: true })")
        settle(4)
        E(f"GG.falt.setze('eig:budget', false); GG.waehle('bau', {k}); 0")
        settle(3)
        zeile = E(f"document.querySelector('{SEC} summary').textContent")
        leiste = E("document.querySelector('#ggtop').textContent")
        eur = f"{E(f'GBLISTE.summe(GBAU.built(GBAU.state.items.find(q => q.id === {k}))).alles'):,}".replace(',', '.') + ' €'
        ck('out of the library a cube stands in „Solide“: card, bar and budget line say the same price', eur in karte and eur in leiste and eur in zeile and 'Solide' in zeile,
           json.dumps([eur, karte, zeile, leiste[-120:]], ensure_ascii=False))
        w = J(f"GBLAST.von(GBAU.built(GBAU.state.items.find(q => q.id === {k}))).stufe")
        q = opts(k)
        ck('… it looks as on its card and bears snow and storm', w < 2 and [q['deck'], q['tuer'], q['fenster']] == ['gruen', 'glas', 'tief'], json.dumps([w, q['deck'], q['tuer'], q['fenster']]))
        click(f'{SEC} summary')
        settle(3)
        u7 = J(UI)
        ck('… opened: „Solide“ is on, nothing is locked', u7['on'] == ['solide'] and not u7['fest'] and f"{u7['zahl']:,}".replace(',', '.') + ' €' == eur, json.dumps([u7['on'], u7['zahl'], u7['fest'], u7['wort']], ensure_ascii=False))
        page_shot('07_bibliothek')
        # made larger it stays solid (its timbers go along), one step of „Rückgängig“, again one price everywhere
        zeile, n8 = (lambda: E(f"document.querySelector('{SEC} summary').textContent")), E("__st")
        E(f"GBAU.setze({k}, {{ w: 5, d: 4.4 }}); 0")
        settle(4)
        eur, w, u8 = f"{E(f'GBLISTE.summe(GBAU.built(GBAU.state.items.find(q => q.id === {k}))).alles'):,}".replace(',', '.') + ' €', J(f"GBLAST.von(GBAU.built(GBAU.state.items.find(q => q.id === {k}))).stufe"), J(UI)
        ck('made larger it stays „Solide“: it holds, one step, bar and budget line say the same price',
           w < 2 and E("__st") - n8 == 1 and eur in E("document.querySelector('#ggtop').textContent") and eur in zeile() and 'Solide' in zeile() and u8['on'] == ['solide'], json.dumps([w, eur, zeile(), u8['on'], u8['zahl']], ensure_ascii=False))
        # a sum of its own is not raised behind one's back: the folded line says by how much the building is over it
        E(f"GGBUDGET.stufe({k}, 'hochwertig'); GBAU.setze({k}, {{ w: 6, d: 5 }}); 0")
        settle(4)
        ck('a sum of its own stays: „… € drüber“', 'drüber' in zeile() and opts(k)['w'] == 6, zeile())
        E(f"GBAU.remove({k}); 0")

        ok, r = lib.check_gl(pg)
        ck('no shader with too many textures, none broken', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'bad', 'broken')}))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()

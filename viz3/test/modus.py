# feat/modus: the start screen (modus/modus.js) – at the start a choice of modes, already while loading (a choice made early starts once the
# model stands); every mode started from its tile with a real mouse and ended by the next (Offene Welt, Garten planen with its tab
# „Pavillon“, Grenzland, Zombie-Nacht, Ratscher von oben, Zukünfte erproben, Werkstatt Klingenholz); „Modus wechseln“ in the menu; each
# mode's lean menu; a mode left by its own button falls back to the open world; after a reload „Weiter“ with the last mode; ?modus=garten
# starts without the screen. Pictures in out/modus/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8965 --serve modus
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('modus')
ck = lib.Checks('modus')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    E = pg.evaluate

    def bild(path):
        """a picture for the eye, optional (lead, 17.12.2026): on Actions a page screenshot is sometimes held back beyond any time-out –
        also on src without any change (run 49928615696, modus and cockpit) – so a miss is a note, not a failure (as lib.page_shot)"""
        try:
            pg.screenshot(path=path, timeout=20000)
        except Exception as e:
            print('note no picture', os.path.basename(path), repr(e)[:120], flush=True)
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def page_shot(name):
        steps(3)
        E("GAME.shot()")
        bild(os.path.join(OUT, name + '.png'))
        print('shot', name, flush=True)

    def choose(m, how=None, wait=1.2):
        sel = f'#modus .md-tile[data-m={m}] ' + ('.md-alt' if how else '.md-go')
        pg.click(sel, no_wait_after=True)
        time.sleep(wait)
        steps(10)
        time.sleep(0.6)
        steps(6)

    def menu_state():
        return J("""(() => { const v = q => { const e = document.querySelector('#menu ' + q); return !!e && getComputedStyle(e).display !== 'none'; };
          const b = document.querySelector('#menu .mbody');
          return { open: HUD.open, passt: b.scrollHeight <= b.clientHeight + 2, mode: (document.querySelector('#mmodus b') || {}).textContent, orte: v('[data-go=orte]'), erleben: v('[data-go=erleben]'),
            gestalten: v('[data-go=gestalten]'), aufgaben: v('#questbtn'), nachbarn: v('[data-page=orte] .msec[aria-label=Nachbarn]') }; })()""")

    try:
        # ---- the first start: the screen while loading, a choice made early ----
        t0 = time.time()
        pg.goto(f'http://localhost:{port}/index.html?modus=wahl', timeout=300000, wait_until='domcontentloaded')
        pg.wait_for_function("!!document.querySelector('#modus .md-tile')", timeout=120000)
        time.sleep(1.0)
        st = J("""({ open: !document.getElementById('modus').hidden, tiles: document.querySelectorAll('#modus .md-tile').length, big: document.querySelectorAll('#modus .md-tile.big').length,
          cont: !!document.querySelector('#modus .md-cont'), load: !document.querySelector('#modus .md-load').hidden, loaded: !!window.PAV_LOADED,
          planer: (a => a && [a.getAttribute('href'), a.closest('.md-tile').previousElementSibling.dataset.m, a.target])(document.querySelector('#modus .md-tile[data-m=planer] a.md-go')),
          reihe: new Set([...document.querySelectorAll('#modus .md-tile.big')].map(t => Math.round(t.getBoundingClientRect().top))).size })""")
        bild(os.path.join(OUT, 'a_laden.png'))
        ck('at the start, while the model loads: the screen of eight tiles (four large, in one row), no „Weiter“ on a first visit, the loading under them',
           st['open'] and st['tiles'] == 8 and st['big'] == 4 and st['reihe'] == 1 and not st['cont'] and (st['load'] or st['loaded']), json.dumps(st))
        ck('V54: beside „Garten planen“ a real link to the general planner, in the same tab', st['planer'] == ['/planer/?von=ratscher', 'garten', ''], json.dumps(st['planer']))
        early = not st['loaded']
        pg.click('#modus .md-tile[data-m=garten] .md-go', no_wait_after=True)
        time.sleep(0.4)
        st = J("({ open: !document.getElementById('modus').hidden, wait: !!document.querySelector('#modus .md-tile.wait[data-m=garten]'), loaded: !!window.PAV_LOADED })")
        pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
        time.sleep(3)
        E("window.FREEZE = true")
        print('loaded', round(time.time() - t0), 's', flush=True)
        for i in range(30):
            steps(4)
            if E("!!(window.GBAU && GBAU.on)"):
                break
            time.sleep(0.3)
        steps(8)
        g = J("({ cur: MODUS.cur, on: GBAU.on, kat: GBAU.ui.kat, open: !document.getElementById('modus').hidden, h3: document.querySelector('#gbau h3').textContent })")
        # (v25-menue, Falko 23.12.2026: the large pavilion is only an idea to be added – its tab stands last and never opens by itself; it did before)
        tabs = J("[...document.querySelectorAll('#gbbar [data-kat]')].map(b => b.dataset.kat)")
        ck('a tile chosen while loading waits („startet, sobald geladen“) and starts once the model stands: the garden mode with the buildings, the pavilion as the last tab',
           (not early or (st['open'] and st['wait'])) and {k: g[k] for k in ('cur', 'on', 'kat', 'open')} == {'cur': 'garten', 'on': True, 'kat': 'bauten', 'open': False} and tabs == ['bauten', 'pflanzen', 'pavillon'], json.dumps([early, st, g, tabs]))
        E("document.querySelector('#gbbar [data-kat=pavillon]').click()")
        steps(6)
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        pics = E("Promise.all(MODUS.MODES.map(m => fetch('modus/' + m.id + '.jpg').then(r => r.ok && (r.headers.get('content-type') || '').startsWith('image')).catch(() => false)))")
        ck('every tile has its picture (modus/<id>.jpg)', isinstance(pics, list) and len(pics) == 7 and all(pics)
           and E("fetch('modus/planer.jpg').then(r => r.ok)") is True, json.dumps(pics))

        # ---- the tab „Pavillon“: phase, variant, façade ----
        # the panel's buttons by a DOM click (the mouse is tried on the start screen and in the menu)
        click = lambda q: E(f"document.querySelector({json.dumps(q)}).click()")
        click('#gbau [data-pav=go][data-i="0"]')
        steps(4)
        ph0 = E("window.PHASE")
        click('#gbau .gb-sec [data-pav=go]:last-of-type')
        steps(6)
        n = E("GBPAV.sections().slice(-1)[0][1]")
        ph = J("({ ph: window.PHASE, range: +document.querySelector('#gbau [data-pav=ph]').value, tabs: getComputedStyle(document.querySelector('#gbau .gb-tabs')).display, ohb: getComputedStyle(document.querySelector('#orbithud .ohb')).display })")
        page_shot('b_pavillon')
        click('#gbau [data-pav=var][data-v=A]')
        steps(4)
        va = E("document.body.dataset.variant")
        click('#gbau [data-pav=var][data-v=B]')
        steps(4)
        click('#gbau [data-pav=panel][data-id=facbtn]')
        steps(2)
        fa = J("({ away: document.getElementById('gbau').dataset.away || null, fac: !document.getElementById('facade').hidden })")
        click('#facade .x')
        steps(2)
        fb = J("({ away: document.getElementById('gbau').dataset.away || null, panel: !document.getElementById('gbau').hidden })")
        ck('the tab „Pavillon“: „Fertig“ shows the finished house (slider with it), the variant switches, the façade takes the place of the panel and gives it back; no second slider, no catalogue tabs',
           ph0 == 0 and ph['ph'] == n and ph['range'] == n and ph['tabs'] == 'none' and ph['ohb'] == 'none' and va == 'A' and E("document.body.dataset.variant") == 'B'
           and fa == {'away': '1', 'fac': True} and fb == {'away': None, 'panel': True}, json.dumps([ph, va, fa, fb]))

        # ---- the menu of the garden mode; „Modus wechseln“ ----
        pg.keyboard.press('Escape')
        time.sleep(0.4)
        m = menu_state()
        page_shot('c_menu_garten')
        ck('the menu of the garden mode: on top „Garten planen“; Gestalten and the places in the garden, no tasks, no neighbours; its start page fits',
           m['open'] and m['passt'] and m['mode'] == 'Garten planen' and m['gestalten'] and m['orte'] and not m['aufgaben'] and not m['nachbarn'], json.dumps(m))
        ck('… and the way to another garden beside „Modus wechseln“', J("[...document.querySelectorAll('#mmodus .mm-b')].map(b => [b.tagName, b.textContent, b.getAttribute('href')])")
           == [['A', 'Anderen Garten planen', '/planer/?von=ratscher'], ['BUTTON', 'Modus wechseln', None]], '')
        pg.click('#mmodus button.mm-b')
        time.sleep(0.5)
        st = J("({ open: !document.getElementById('modus').hidden, x: !!document.querySelector('#modus .md-x'), back: (document.querySelector('#modus .md-cont b') || {}).textContent, menu: HUD.open, now: !!document.querySelector('#modus .md-tile[data-m=garten] .md-q') })")
        page_shot('d_wechseln')
        pg.keyboard.press('Escape')
        time.sleep(0.3)
        closed = E("document.getElementById('modus').hidden && GBAU.on")
        ck('„Modus wechseln“ opens the screen in the game: close button, „Zurück zu“ the mode running, it is marked; Esc closes it and the mode goes on',
           st['open'] and st['x'] and st['back'] == 'Garten planen' and not st['menu'] and st['now'] and closed, json.dumps(st))

        # ---- every mode in turn: the one before ends ----
        FL = """({ cur: MODUS.cur, gl: !!(window.GLSTATE && GLSTATE.on), z: !!(window.ZSTATE && ZSTATE.on), st: !!(window.STRAT && STRAT.on),
          zk: !!(window.ZUKUNFT && ZUKUNFT.S.on), gb: !!GBAU.on, mode: GAME.P.mode, body: document.body.dataset.modus })"""
        seen = {}
        for mid, flag in [('welt', None), ('grenzland', 'gl'), ('zombie', 'z'), ('strategie', 'st'), ('zukunft', 'zk'), ('werkstatt', None), ('welt', None)]:
            E("MODUS.open()")
            time.sleep(0.3)
            choose(mid, wait=2.5 if mid in ('grenzland', 'zombie', 'zukunft') else 1.2)
            s = J(FL)
            others = [k for k in ('gl', 'z', 'st', 'zk', 'gb') if s[k] and k != flag]
            ok = s['cur'] == mid and s['body'] == mid and (flag is None or s[flag]) and not others
            seen[mid] = ok
            print(mid, json.dumps(s), flush=True)
            if mid == 'grenzland':
                pg.keyboard.press('Escape')
                time.sleep(0.4)
                mg = menu_state()
                pg.keyboard.press('Escape')
                time.sleep(0.2)
            if mid == 'werkstatt':
                near = E("Math.hypot(GAME.P.x - 0.8, GAME.P.y + 35.2) < 6")
                seen[mid] = ok and near
            if mid != 'zukunft':
                lib.shot(pg, OUT, 'm_' + mid)
        ck('every mode from its tile, the one before ends: Offene Welt, Grenzland, Zombie-Nacht, Ratscher von oben, Zukünfte erproben, Werkstatt (in the workshop), back to the open world',
           all(seen.values()) and len(seen) == 6, json.dumps(seen))
        ck('the menu of Grenzland: tasks, no places to jump to, no scenes, no planning',
           mg['mode'] == 'Grenzland' and mg['aufgaben'] and not mg['orte'] and not mg['erleben'] and not mg['gestalten'], json.dumps(mg))
        pg.keyboard.press('Escape')
        time.sleep(0.3)
        m = menu_state()
        scen = J("[...document.querySelectorAll('#scen-menu [data-scen]')].map(b => b.dataset.scen)")
        pg.keyboard.press('Escape')
        ck('the menu of the open world: places, neighbours, scenes and tasks, no planning; the modes are not among the scenes; its start page fits',
           m['mode'] == 'Offene Welt' and m['passt'] and m['orte'] and m['nachbarn'] and m['erleben'] and m['aufgaben'] and not m['gestalten']
           and not set(scen) & {'grenzland', 'grenzland2', 'zombie', 'strategie', 'zukunft', 'workshop', 'gartenbau', 'gartenplaner'} and len(scen) > 3, json.dumps([m, scen]))
        alt = E("!!document.querySelector('#modus .md-tile[data-m=zukunft] .md-alt')")

        # ---- a mode left by its own button falls back to the open world ----
        E("MODUS.open()")
        time.sleep(0.3)
        choose('garten')
        E("GBAU.exit()")
        steps(12)
        cur = E("MODUS.cur")
        ck('the garden mode ended by its own „Beenden“: the open world again; the second way into „Zukünfte erproben“ (the workshop) is there',
           cur == 'welt' and alt, json.dumps([cur, alt]))

        # ---- after a reload: „Weiter“ with the last mode ----
        pg.goto(f'http://localhost:{port}/index.html?modus=wahl', timeout=300000, wait_until='domcontentloaded')
        lib.boot(pg, port, '?modus=wahl')
        steps(4)
        st = J("({ open: !document.getElementById('modus').hidden, cont: (document.querySelector('#modus .md-cont b') || {}).textContent, small: (document.querySelector('#modus .md-cont small') || {}).textContent, n: MODUS.state.n })")
        bild(os.path.join(OUT, 'e_weiter.png'))
        pg.click('#modus .md-cont', no_wait_after=True)
        time.sleep(1.0)
        steps(8)
        w = J("({ cur: MODUS.cur, open: !document.getElementById('modus').hidden, mode: GAME.P.mode })")
        ck('after a reload: „Weiter · Offene Welt“ on top (the last mode); a click on it starts it',
           st['open'] and st['cont'] == 'Offene Welt' and st['small'] == 'Weiter' and st['n'] >= 8 and w == {'cur': 'welt', 'open': False, 'mode': 'walk'}, json.dumps([st, w]))

        # ---- ?modus=garten: straight into the mode ----
        lib.boot(pg, port, '?modus=garten')
        for i in range(20):
            steps(4)
            if E("!!(window.GBAU && GBAU.on)"):
                break
            time.sleep(0.3)
        st = J("({ open: !!document.getElementById('modus') && !document.getElementById('modus').hidden, cur: MODUS.cur, kat: GBAU.ui.kat })")
        ck('?modus=garten starts the garden mode without the screen', st == {'open': False, 'cur': 'garten', 'kat': 'bauten'}, json.dumps(st))
    except Exception as ex:
        ck('section ran: modus', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()

# feat/garten-stile: named styles of a planned thing in the properties of „Garten gestalten“ (gbau/gb_stile.js, gg/gg_stile.js) with the
# workplace (`?gg=1`) and a real mouse and keys: nothing at the start but the section registered (order 12); an arbour shows nine styles,
# „wie im Katalog“ and no style on; a click sets a style as one step of „Rückgängig“ (one gbau:schritt), its chip is on and the name shows;
# another style (roof form, door, windows), Strg+Z back to the first, Strg+Z back to the catalogue's look, Strg+Y again; a colour by hand
# is „eigener Stil“ with no chip on; a click on the style the thing has makes no step; a glass house gets only frame colours; a small thing
# has no section; the old window (?gartenalt) through GGSTILE. Pictures in out/garten_stile/ (3D *.jpg, the page *.png – optional).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve garten_stile
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_stile')
ck = lib.Checks('garten_stile')
SEC = '#ggeig section[data-teil=stile]'

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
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
        """a picture of the page for the eye – never a condition of a check"""
        settle(2)
        lib.page_shot(pg, OUT, name)

    MISS = []

    def click(sel):
        """a real click; where something lies over the control, a click by script (counted)"""
        try:
            pg.click(sel, timeout=5000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[:120])
            E("document.querySelector(%s).click()" % json.dumps(sel))
        raf()

    def look(i, daz=35, el=22, k=2.6):
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), B = GBAU.built(it), g = KERN.ground(it.x, it.y) || 0;
          GAME.orbit(GBREGELN.frontDeg(it) + {daz}, {el}, Math.max(6, Math.max(B.o.w, B.o.d + B.foot.ver) * {k}), [it.x, it.y, g + 1.2]); }})()""")
        steps(3)

    # the section as the page shows it: chips, the one on, the line under „Stil“
    UI = f"""(() => {{ const s = document.querySelector('{SEC}'); if (!s) return null;
      return {{ chips: [...s.querySelectorAll('[data-stil]')].map(b => b.dataset.stil), on: [...s.querySelectorAll('[data-stil].on')].map(b => b.dataset.stil),
        pressed: [...s.querySelectorAll('[data-stil][aria-pressed=true]')].map(b => b.dataset.stil), was: (s.querySelector('.gg-stile-was') || {{}}).textContent,
        svg: s.querySelectorAll('[data-stil] svg').length, order: [...document.querySelectorAll('#ggeig section.gg-teil')].map(q => q.dataset.teil) }}; }})()"""
    opts = lambda i: J(f"GBKAT.opts(GBAU.state.items.find(q => q.id === {i}).typ, GBAU.state.items.find(q => q.id === {i}).o)")

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        st = J("({ teil: ((window.GG && GG.teile || []).find(t => t.id === 'stile') || {}).order, gg: !!(window.GG && GG.on), api: !!(window.GBSTILE && window.GGSTILE && GBSTILE.fuer('laube').length >= 8), sec: !!document.querySelector('section[data-teil=stile]') })")
        ck('nothing at the start: the section registered with the frame (order 12), the styles there, nothing shown', st == {'teil': 12, 'gg': False, 'api': True, 'sec': False}, json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        settle(8)
        time.sleep(0.8)
        settle(4)
        ck('the workplace is on with the mode', E("!!(window.GG && GG.on)"))
        E("window.__st = 0; KERN.on('gbau:schritt', () => window.__st++); 0")
        a = E("GBAU.add('laube', 4, -30, { az: 180 })")
        settle(4)
        E(f"GG.waehle('bau', {a})")
        settle(3)
        u = J(UI)
        ck('an arbour chosen: the section „Stil“ right after the thing\'s own, nine styles each with a small house, „wie im Katalog“, none on',
           u and len(u['chips']) == 9 and u['svg'] == 9 and u['on'] == [] and u['was'] == 'wie im Katalog' and u['order'][:2] == ['bau', 'stile'], json.dumps(u, ensure_ascii=False))
        page_shot('01_stile_katalog')
        E(f"GBAU.view('3d')")
        settle(4)
        look(a)
        lib.shot(pg, OUT, 'a0_katalog')

        # ---- a style with one click: one step, the chip on, the name shown
        n0 = E("__st")
        click(f'{SEC} [data-stil=schwedenrot]')
        settle(2)
        o1 = opts(a)
        u = J(UI)
        ck('„Schwedenrot“ clicked: Falun red, vertical boards, black felt, a board door – in one step of „Rückgängig“',
           [o1['farbe'], o1['wand'], o1['deck'], o1['tuer']] == ['rot', 'deckel', 'pappe', 'einfach'] and E("__st") - n0 == 1, json.dumps(o1) + f' steps {E("__st") - n0}')
        ck('its chip is on, the line says „Schwedenrot“', u['on'] == ['schwedenrot'] and u['pressed'] == ['schwedenrot'] and u['was'] == 'Schwedenrot', json.dumps(u, ensure_ascii=False))
        look(a)
        lib.shot(pg, OUT, 'a1_schwedenrot')
        page_shot('02_schwedenrot')

        # ---- another style: roof form, door and windows change too
        click(f'{SEC} [data-stil=modern]')
        settle(2)
        o2 = opts(a)
        u = J(UI)
        ck('„Grau modern“: a mono-pitch roof of 10° in metal, grey vertical boards, a glass door and a band of windows; one more step',
           [o2['dach'], o2['neig'], o2['deck'], o2['farbe'], o2['wand'], o2['tuer'], o2['fenster']] == ['pult', 10, 'blech', 'grau', 'deckel', 'glas', 'band'] and E("__st") - n0 == 2 and u['on'] == ['modern'],
           json.dumps(o2) + ' ' + json.dumps(u['on']))
        look(a)
        lib.shot(pg, OUT, 'a2_modern')
        click(f'{SEC} [data-stil=modern]')
        settle(1)
        ck('a click on the style it has: no change, no empty step', E("__st") - n0 == 2 and opts(a) == o2, f'steps {E("__st") - n0}')

        # ---- Strg+Z, Strg+Z, Strg+Y with the keys
        pg.keyboard.press('Control+z')
        settle(2)
        u = J(UI)
        ck('Strg+Z: back to „Schwedenrot“ exactly, its chip on', opts(a) == o1 and u['on'] == ['schwedenrot'], json.dumps(opts(a)) + ' ' + json.dumps(u['on']))
        pg.keyboard.press('Control+z')
        settle(2)
        u = J(UI)
        ck('Strg+Z again: the catalogue\'s look, no style on', J(f"GBAU.state.items.find(q => q.id === {a}).o") == {} and u['on'] == [] and u['was'] == 'wie im Katalog', json.dumps(J(f"GBAU.state.items.find(q => q.id === {a}).o")) + ' ' + json.dumps(u, ensure_ascii=False))
        pg.keyboard.press('Control+y')
        settle(2)
        u = J(UI)
        ck('Strg+Y: „Schwedenrot“ again', opts(a) == o1 and u['on'] == ['schwedenrot'], json.dumps(u['on']))

        # ---- by hand: „eigener Stil“ (the colour row may sit under „Mehr einstellen“ once styles are on top)
        E("(() => { const b = document.querySelector('#ggeig [data-set=farbe][data-v=blau]'), d = b && b.closest('details'); if (d && !d.open) d.open = true; })()")
        raf()
        click('#ggeig [data-set=farbe][data-v=blau]')
        settle(2)
        u = J(UI)
        ck('a colour chosen by hand: „eigener Stil“, no chip on', opts(a)['farbe'] == 'blau' and u['on'] == [] and u['was'] == 'eigener Stil', json.dumps(u, ensure_ascii=False))
        click(f'{SEC} [data-stil=laerche]')
        settle(2)
        o3 = opts(a)
        ck('„Lärche natur“ on a saddle roof of 25°: natural larch, vertical boards, green shingles (no green roof that steep)',
           [o3['farbe'], o3['wand'], o3['deck']] == ['natur', 'deckel', 'schindel'] and J(UI)['on'] == ['laerche'], json.dumps(o3))
        lib.shot(pg, OUT, 'a3_laerche')

        # ---- a glass house: frame colours only
        g = E("GBAU.add('gewaechshaus', 12, -30, { az: 180 })")
        settle(3)
        E(f"GG.waehle('bau', {g})")
        settle(3)
        u = J(UI)
        ck('a glass house: five styles, its own white frame is „Weiß skandinavisch“', u and len(u['chips']) == 5 and u['on'] == ['skandi'], json.dumps(u, ensure_ascii=False))
        click(f'{SEC} [data-stil=geflammt]')
        settle(2)
        og = opts(g)
        ck('„Schwarz geflämmt“ on a glass house: a black frame, glass walls and roof stay', [og['farbe'], og['wand'], og['deck']] == ['schwarz', 'glas', 'glas'], json.dumps(og))
        look(g)
        lib.shot(pg, OUT, 'g1_glas_schwarz')

        # ---- a small thing: no section
        h = E("GBAU.add('hochbeet', 8, -36, { az: 180 })")
        settle(3)
        E(f"GG.waehle('bau', {h})")
        settle(3)
        ck('a raised bed has no styles: no section', J(UI) is None and E("!!document.querySelector('#ggeig section[data-teil=bau]')"))

        # ---- through the API (the old window, tests): GGSTILE
        r = J(f"[GGSTILE.anwenden({a}, 'waldhuette'), GGSTILE.erkenne({a}), GGSTILE.anwenden({a}, 'waldhuette'), GGSTILE.anwenden({h}, 'skandi'), GGSTILE.anwenden({a}, 'nichtda')]")
        ck('GGSTILE without the frame: applies, recognises, nothing twice, nothing for a raised bed or an unknown style', r == [True, 'waldhuette', False, False, False], json.dumps(r))
        E(f"GG.waehle('bau', {a})")
        settle(2)
        page_shot('03_waldhuette')
        ck('clicks went to the controls themselves (nothing lay over them)', not MISS, ' | '.join(MISS[:3]))
        ck.errors(errs)
        gl = lib.check_gl(pg)
        ck('textures per shader within the limit, no broken program', gl[0], json.dumps(gl[1])[:300])
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
        try:
            page_shot('99_fehler')
        except Exception:
            pass
    ck.done()

# v27-fenster: the window „Waldgarten“ (gg/gg_waldgarten.js) on a laptop, 1280 × 631, with the real mouse, in a small forest garden of 24 plants:
#   Miteinander  what goes well and what is missing, each with a picture; lines over the garden in the Vogelblick, in the plan, on foot; a plant clicked in the picture has its
#                own lines, the mouse on a line says its sentence, a click on a sentence goes on to that plant; „Setzen“ sets it, its lines are there, one step of „Rückgängig“
#   Essen        twelve plates with what one eats, three honest shares, a month by a click, the slider of the years
#   Tiere        who lives here, with a picture of it; one click puts there what somebody lacks
#   Aufbau       the section through the garden: every storey, what is missing as an outline
#   leer         the garden of today without a single planned plant: something to start with, nothing breaks
# and for all: the head and the tabs inside the window, nothing cut off, nothing over another window, the garden has its own year again afterwards.
# What needs no page is tested without one: viz3/test/unit/v27_waldgarten.test.mjs.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9251 --serve v27_waldgarten
# Pictures in out/v27_waldgarten/.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('v27_waldgarten')
ck = lib.Checks('v27_waldgarten')
W, H = 1280, 631
PFLANZEN = [['apfel-rebella', 1.5, -19], ['apfel-topaz', 8.5, -23.5], ['zwetsche-jojo', -4.5, -24.5], ['quitte', 4.6, -29.5], ['goumi', 5.2, -19.8], ['erbsenstrauch', -1.6, -22.4], ['hasel', -8.6, -31],
            ['johannisbeere-rot', 3.6, -16.4], ['johannisbeere-schwarz', -1.2, -16.6], ['stachelbeere', 10.2, -19.2], ['himbeere-herbst', 11, -27.4], ['aronia', -6.4, -20.4],
            ['beinwell-bocking-14', 2.9, -21.2], ['beinwell-bocking-14', 0.4, -21.4], ['schnittlauch', 1.2, -17.6], ['schnittlauch', 2.2, -17.8], ['minze', 6.6, -16.8], ['walderdbeere', 4.2, -21.4], ['walderdbeere', 4.9, -22.4],
            ['baerlauch', -7.4, -28.2], ['kartoffel', 7.4, -30.6], ['kartoffel', 8.2, -30.8], ['zwiebel', 6.6, -31.6], ['sonnenhut', -2.8, -19.2]]

with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier='mittel')
    pg.set_default_timeout(120000)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n): E(f"GAME.step({dt})")

    def raf(n=3):
        for _ in range(n): E("new Promise(r => requestAnimationFrame(() => r()))")

    def ruhe(n=4):
        steps(n); raf(); time.sleep(0.2); steps(1); raf()

    def lande():
        ruhe()
        for _ in range(60):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt) || !!document.body.dataset.ggFlug"): break
            steps(2); raf(1)
        ruhe(2)

    def bild(name):
        steps(2); raf(); time.sleep(0.25); raf()
        lib.page_shot(pg, OUT, name)

    # the window as one sees it: what sticks out, what is cut off, how far one would have to scroll
    MASS = """(() => { const e = document.getElementById('ggwaldgarten'); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(), I = e.querySelector('.gg-inhalt'), i = I.getBoundingClientRect(), k = e.querySelector('.gg-kopf').getBoundingClientRect(),
      raus = [...e.querySelectorAll('.gg-kopf>*, .gg-inhalt button, .gg-inhalt p, .gg-inhalt figure, .gg-inhalt svg, .gg-wald-jahr>*')].filter(q => q.getClientRects().length).filter(q => { const c = q.getBoundingClientRect(); return c.right > r.right - 1 || c.left < r.left; }).map(q => (q.className && q.className.baseVal === undefined ? q.className : q.tagName) + ' ' + q.textContent.slice(0, 30)),
      bilder = [...e.querySelectorAll('.gg-inhalt img')].map(q => q.complete && q.naturalWidth > 20);
      return { wo: [r.left, r.top, r.right, r.bottom].map(Math.round), rollt: Math.round(I.scrollHeight - I.clientHeight), breit: I.scrollWidth - I.clientWidth, raus, bilder: bilder.length, da: bilder.filter(Boolean).length, seite: e.dataset.seite, text: I.innerText.replace(/\\s+/g, ' ').slice(0, 700) }; })()"""

    def seite(s):
        pg.click(f'#ggwaldgarten [data-reiter="{s}"]'); lande(); time.sleep(0.6); ruhe(2)
        return J(MASS)

    # the pixel where a line of the picture can be met: its middle, if the pointer reaches it there
    LINIE = """(() => { for (const g of document.querySelectorAll('#ggwaldnetz [data-l]')) { const p = g.querySelector('.r'), n = p.getTotalLength(), q = p.getPointAtLength(n * 0.45), r = document.getElementById('ggwaldnetz').getBoundingClientRect(), x = r.left + q.x, y = r.top + q.y, e = document.elementFromPoint(x, y);
      if (n > 40 && e && e.closest && e.closest('[data-l]') === g) return { k: g.dataset.l, x, y, n: Math.round(n) }; } return null; })()"""

    try:
        lib.boot(pg, port, '?modus=garten&gg=1&bauphase=0')
        E("['pav-gbau-v1', 'pav-gg-reiter-v1', 'pav-gplan-v1'].forEach(k => localStorage.removeItem(k))")
        ersatz = E("!window.GPWALD")
        if ersatz: E(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures', 'wald_ersatz.js'), encoding='utf-8').read())
        print('note reckoning:', 'stand-in' if ersatz else 'GPWALD', flush=True)
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg); steps(12); raf()
        def rufe():
            E("GGANSICHT.geh('vogel', { ganz: true, sofort: true }); 0"); ruhe(6); return E("(() => { const I = GAME.R.info; I.autoReset = false; I.reset(); GAME.shot(); const n = I.render.calls; I.autoReset = true; return n; })()")
        a0 = E("GPLAN.state.age"); r0 = rufe(); r00 = rufe()
        lib.werkzeug(pg, 'miteinander'); lande(); lib.until(pg, "GGWALD.U.D", 60); ruhe(4); r01 = rufe(); pg.keyboard.press('Escape'); ruhe(3); r02 = rufe()
        print('render calls, whole garden of today: twice before', r0, r00, 'open', r01, 'closed', r02, flush=True); ck('the window costs the picture nothing, open or closed', max(r01, r02) <= max(r0, r00) + 6, f'{r0} {r00} {r01} {r02}')

        # ---- the garden of today, nothing planned
        lib.werkzeug(pg, 'miteinander'); lande()
        ck('the window opens by a click in „Werkzeuge“, the reckoning is there', lib.until(pg, "GGWALD.U.D", 60), json.dumps(J("GGWALD.zustand()")))
        ruhe(6); m = J(MASS); bild('0_leer_miteinander')
        ck('the garden of today: something is said, nothing sticks out', m and len(m['text']) > 40 and not m['raus'] and m['breit'] <= 1, json.dumps(m, ensure_ascii=False)[:700])
        # one click: an island of plants that belong together, its tree chosen, its lines there; one step back takes all of it
        kn = J("[...document.querySelectorAll('#ggwaldgarten [data-setz]')].map(b => b.dataset.setz)"); t0 = time.time(); pg.click('#ggwaldgarten [data-setz] >> nth=0'); lande(); ruhe(8); time.sleep(0.6); ruhe(2)
        z = J("Object.assign({ da: GPLAN.state.items.length, wirkt: GGWALD.U.wirkt, r: GAME.P.r, schritte: document.querySelectorAll('#ggwaldnetz [data-l]').length }, GGWALD.zustand())"); m = J(MASS); bild('0b_insel')
        ck('the empty garden: the first click sets a whole island, its tree has its lines, the window says what has changed', kn and kn[0].split(':')[0] in ('szene', 'gilde') and z['da'] >= 5 and z['wahl'].startswith('p:') and z['schritte'] >= 1 and z['wirkt'] and len(z['wirkt']['satz']) > 30 and not m['raus'],
           json.dumps([kn, z, m], ensure_ascii=False)[:900])
        pg.keyboard.press('Control+z'); ruhe(6); n0 = J("[GPLAN.state.items.length, GBAU.state.items.length]"); ck('one step back takes the whole island away', n0 == [0, 0], str(n0))
        m = seite('aufbau'); bild('0_leer_aufbau')
        pg.keyboard.press('Escape'); ruhe(3)
        ck('Esc closes it, the garden has its own year again', not E("GGWALD.an") and E("GPLAN.state.age") == a0, json.dumps([E("GGWALD.an"), E("GPLAN.state.age"), a0]))
        r1 = rufe(); print('render calls, whole garden of today: before', r0, 'after an island was set and taken back', r1, flush=True)

        # ---- a small forest garden
        E("%s.forEach(([id, x, y], i) => GPLAN.add(id, x, y, i ? { quiet: true } : {})); GPLAN.changed(); GG.waehle(null); 0" % json.dumps(PFLANZEN)); lande()
        lib.werkzeug(pg, 'miteinander'); lande(); lib.until(pg, "GGWALD.U.D && GGWALD.U.D.paare.length", 60); time.sleep(0.8); ruhe(4)
        lande(); z = J("GGWALD.zustand()"); m = J(MASS); bild('1_miteinander')
        ck('the picture goes to the plants when the window opens', E("GAME.P.mode") == 'orbit' and 12 < E("GAME.P.r") < 50, str(E("GAME.P.r")))
        print('reckoned', json.dumps(z), flush=True)
        ck('„Miteinander“: lines over the garden, sentences with pictures, all inside the window without scrolling', z['linien'] >= 5 and m['bilder'] >= 4 and m['da'] == m['bilder'] and not m['raus'] and m['breit'] <= 1 and m['rollt'] <= 4, json.dumps([z, m], ensure_ascii=False)[:900])
        ck('it takes no longer than a glance', z['n']['ms'] < 400, f"{z['n']['ms']:.0f} ms")
        l = J(LINIE)
        if l:
            pg.mouse.move(l['x'], l['y']); ruhe(2); t = J("(e => e && !e.hidden ? { t: e.textContent, r: (r => [r.left, r.top, r.right, r.bottom].map(Math.round))(e.getBoundingClientRect()) } : null)(document.getElementById('ggwaldtip'))"); bild('1b_linie')
        ck('the mouse on a line says its sentence, inside the picture', bool(l) and bool(t) and len(t['t']) > 12 and t['r'][2] <= W and t['r'][3] <= H, json.dumps([l, t if l else None], ensure_ascii=False)[:400])
        # the mouse on a sentence: the plants it is about have a ring and their names
        pg.hover('#ggwaldgarten .gg-wald-z.gut[data-keys]:not([data-keys=""])'); ruhe(2); k1 = J("[...document.querySelectorAll('#ggwaldnetz .m')].map(c => c.getAttribute('class'))"); bild('1c_satz')
        ck('the mouse on a sentence marks the plants it is about', len(k1) >= 1 and all('gut' in c for c in k1), json.dumps(k1))
        pg.mouse.move(900, 330); ruhe(2)
        # a plant chosen by a click on it in the picture
        E("GG.waehle('pflanze', 0)"); lande(); m = J(MASS); z = J("GGWALD.zustand()"); eig = J("(e => { const r = e.getBoundingClientRect(); return e.hidden ? null : [r.left, r.top, r.right, r.bottom].map(Math.round); })(document.getElementById('ggeig'))"); bild('2_apfel')
        ck('a plant chosen: its own lines, who helps it and whom it helps; of the properties only the name', z['wahl'] == 'p:0' and z['linien'] >= 2 and 'Das hilft' in m['text'] and not m['raus'] and eig and eig[3] - eig[1] < 100, json.dumps([z, eig, m], ensure_ascii=False)[:900])
        # names in the picture: none lies on another
        namen = J("(() => { const T = [...document.querySelectorAll('#ggwaldnetz text')].map(t => [t.textContent, t.getBoundingClientRect()]), L = []; for (let i = 0; i < T.length; i++) for (let k = 0; k < i; k++) { const a = T[i][1], b = T[k][1], w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 6 && h > 5) L.push([T[i][0], T[k][0], Math.round(w), Math.round(h)]); } return { n: T.length, L }; })()")
        ck('its name and those of its neighbours, none on another', namen['n'] >= 1 and not namen['L'], json.dumps(namen, ensure_ascii=False)[:400])
        n = E("document.querySelectorAll('#ggwaldgarten [data-zu]').length")
        if n: pg.click('#ggwaldgarten [data-zu] >> nth=0'); lande()
        z2 = J("GGWALD.zustand()"); ck('a click on a sentence goes on to that plant', n > 0 and z2['wahl'] and z2['wahl'] != 'p:0', json.dumps([n, z2]))
        # in the plan and on foot
        pg.click('#gghebel [data-v=plan]'); lande(); ruhe(6); p1 = J("({ n: document.querySelectorAll('#ggwaldnetz [data-l]').length, an: getComputedStyle(document.getElementById('ggwaldnetz')).display !== 'none' })"); bild('3_plan')
        ck('in the plan the lines lie over the same plants', p1['an'] and p1['n'] >= 1, json.dumps(p1))
        pg.click('#gghebel [data-v=fuss]'); lande(); ruhe(6); p2 = J("({ n: document.querySelectorAll('#ggwaldnetz [data-l]').length, an: getComputedStyle(document.getElementById('ggwaldnetz')).display !== 'none' })"); bild('3b_zu_fuss')
        ck('on foot as well', p2['an'], json.dumps(p2))
        pg.click('#gghebel [data-v=vogel]'); lande(); pg.keyboard.press('Escape'); ruhe(3)
        ck('Esc lets go of the plant first, the window stays', J("[GGWALD.an, GGWALD.zustand().wahl]") == [True, ''], json.dumps(J("GGWALD.zustand()")))

        # ---- „Setzen“: one click, a good place, its lines, one step back
        n0 = J("[GPLAN.state.items.length, GBAU.state.items.length]"); kn = J("[...document.querySelectorAll('#ggwaldgarten [data-setz]')].map(b => b.dataset.setz)")
        if kn:
            pg.click('#ggwaldgarten [data-setz] >> nth=0'); lande(); ruhe(8); n1 = J("[GPLAN.state.items.length, GBAU.state.items.length]"); z = J("GGWALD.zustand()"); warn = J("(GPLAN.warnings || []).filter(w => w.level === 'warn').map(w => w.text)"); ring = J("(() => { const m = document.querySelector('#ggwaldnetz .m'); if (!m) return null; const r = m.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; })()"); bild('4_gesetzt')
            ck('what was set has its ring in the free part of the picture', ring is None and z['wahl'] != '' or bool(ring) and 444 < ring[0] < W and 60 < ring[1] < H - 60, json.dumps([ring, z['wahl']]))
            pg.keyboard.press('Control+z'); ruhe(6); n2 = J("[GPLAN.state.items.length, GBAU.state.items.length]")
        ck('„Setzen“ puts it into the garden, the adviser has nothing against it, one step back takes it away', bool(kn) and sum(n1) > sum(n0) and n2 == n0 and not [w for w in warn if 'Grenz' in w], json.dumps([kn, n0, n1, n2, warn], ensure_ascii=False)[:600])

        # ---- the other pages
        E("GG.waehle(null)"); m = seite('essen'); bild('5_essen'); te = J("({ n: document.querySelectorAll('#ggwaldgarten [data-mon]').length, voll: [...document.querySelectorAll('#ggwaldgarten [data-mon]')].filter(b => b.querySelector('image')).length })")
        ck('„Essen“: twelve plates, food on most of them, three shares, nothing cut off', te['n'] == 12 and te['voll'] >= 5 and 'Energie' in m['text'] and 'Eiwei' in m['text'] and not m['raus'] and m['breit'] <= 1, json.dumps([te, m], ensure_ascii=False)[:900])
        weg = J("(() => { const I = document.querySelector('#ggwaldgarten .gg-inhalt').getBoundingClientRect(); return [...document.querySelectorAll('#ggwaldgarten .gg-inhalt [data-setz]')].map(b => { const r = b.closest('li').getBoundingClientRect(); return [b.dataset.setz, Math.round(r.top - I.top), Math.round(I.bottom - r.bottom)]; }); })()")
        ck('under the plates the way to more: up to three things to set, seen without scrolling', 2 <= len(weg) <= 3 and all(w[2] >= -2 for w in weg), json.dumps(weg))
        pg.click('#ggwaldgarten [data-mon="9"]'); ruhe(2); t9 = E("document.querySelector('#ggwaldgarten .gg-wald-monat').textContent"); ck('a click on September says what there is', t9.startswith('September'), t9)
        s5 = E("document.querySelector('#ggwaldgarten .gg-wald-satz').textContent"); r = pg.locator('#ggwaldgarten input[name=jahr]').bounding_box()
        pg.mouse.click(r['x'] + r['width'] * 0.97, r['y'] + r['height'] / 2); ruhe(3); time.sleep(0.5); ruhe(6); s20 = E("document.querySelector('#ggwaldgarten .gg-wald-satz').textContent"); bild('5b_essen_spaeter')
        ck('the slider: other years, other plates; the garden in the picture grows with it', s5 != s20 and E("GPLAN.state.age") >= 18, json.dumps([s5, s20, E("GPLAN.state.age")], ensure_ascii=False))
        m = seite('tiere'); lib.until(pg, "!document.querySelector('#ggwaldgarten [data-tierbild]:empty')", 30); time.sleep(0.5); raf(); m = J(MASS); bild('6_tiere')
        leer = J("[...document.querySelectorAll('#ggwaldgarten .gg-wald-tier')].filter(e => !e.firstElementChild).length")
        ck('„Tiere“: every one with its picture, nothing cut off', m['bilder'] >= 1 and m['da'] == m['bilder'] and not leer and not m['raus'], json.dumps([leer, m], ensure_ascii=False)[:700])
        pg.click('#ggwaldgarten [data-tier] >> nth=0'); ruhe(2); ck('a click on an animal says why it is here and what it does', len(E("(document.querySelector('#ggwaldgarten .gg-wald-monat') || {}).textContent || ''")) > 30, E("(document.querySelector('#ggwaldgarten .gg-wald-monat') || {}).textContent || ''"))
        m = seite('aufbau'); s = J("({ k: document.querySelectorAll('#ggwaldgarten .gg-wald-schnitt [data-k]').length, s: document.querySelectorAll('#ggwaldgarten .gg-wald-stock').length })"); bild('7_aufbau')
        ck('„Aufbau“: the section with its eight storeys and the plants of the garden', s['s'] == 8 and s['k'] >= 15 and not m['raus'], json.dumps([s, m], ensure_ascii=False)[:700])
        E("GGWALD.jahr(1)"); ruhe(6); bild('7b_aufbau_jahr1')

        # ---- a whole ready garden: beds, trees and things together (the forest garden, when it is there)
        E("GGWALD.jahr(5)"); pg.keyboard.press('Escape'); ruhe(3)
        E("window.__f = null; GGFERTIG.zeige('waldgarten').then(r => (r && r.ok ? r : GGFERTIG.zeige('tafelgarten'))).then(r => { window.__f = JSON.stringify(r || 1); }).catch(e => { window.__f = 'x' + e; }); 0"); lib.until(pg, 'window.__f', 240); ruhe(10); time.sleep(1); lande()
        a1 = E("GPLAN.state.age")  # (a ready garden brings its own year)
        lib.werkzeug(pg, 'miteinander'); lande(); lib.until(pg, "GGWALD.U.D && GGWALD.U.D.paare.length", 60); time.sleep(1); lande(); z = J("GGWALD.zustand()"); m = J(MASS); bild('8_fertig_miteinander')
        print('ready garden', str(E("window.__f"))[:120], json.dumps(z), flush=True)
        ck('a ready garden: its beds and trees have their lines, worked out within half a second', not str(E("window.__f")).startswith('x') and z['paare'] >= 3 and z['linien'] >= 3 and z['n']['ms'] < 600 and not m['raus'], json.dumps([z, m], ensure_ascii=False)[:900])
        m = seite('essen'); bild('8b_fertig_essen'); m2 = seite('tiere'); bild('8c_fertig_tiere'); m3 = seite('aufbau'); bild('8d_fertig_aufbau')
        ck('its other pages: nothing sticks out', not m['raus'] and not m2['raus'] and not m3['raus'], json.dumps([m['raus'], m2['raus'], m3['raus']], ensure_ascii=False)[:500])

        # ---- all in all
        E("GGWALD.jahr(5)"); pg.keyboard.press('Escape'); ruhe(4)
        ck('closed: no line, no tick, its own year', J("[GGWALD.an, KERN.ticks().includes('gg/gg_waldgarten_netz'), GPLAN.state.age]") == [False, False, a1], json.dumps([J("[GGWALD.an, GPLAN.state.age]"), a1]))
    except Exception as e:
        ck('the test ran through', False, repr(e)[:500])
        try: bild('99_fehler')
        except Exception: pass
    ck.errors(errs)
ck.done()

# feat/garten-zonen: the place finder inside the frame GG (`?gg`, gg/gg_rahmen.js): its switch in the row of tools over the lever, a card of
# the library arms a thing → the field, the legend at the bottom right (beside the properties while they show), a thing set and
# chosen → its field without itself; the switch off and on by a click; the Vogelblick; „Beenden“ in the bar → nothing left.
# Clicks go through the elements (JS), not Playwright's waits for a stable element: on Actions the page sometimes paints late. Pictures
# in out/garten_zonen_gg/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9072 --serve garten_zonen_gg
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_zonen_gg')
ck = lib.Checks('garten_zonen_gg')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    pg.set_default_timeout(120000)  # (right after the start a slow runner holds the page's frames back)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))
    Z = lambda: J('GGZONEN.zustand()')

    def steps(n=5, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        # an animation frame, but never waiting long for one (on Actions the page sometimes paints late)
        for _ in range(n):
            E("Promise.race([new Promise(r => requestAnimationFrame(() => r())), new Promise(r => setTimeout(r, 400))])")

    def settle(n=4):
        steps(n); raf()

    def fertig(limit=400):
        for i in range(limit):
            E("GAME.step(0.05)")
            if E("(() => { const z = GGZONEN.zustand(); return z.sichtbar && z.fertig; })()"):
                raf()
                return i + 1
        return -1

    def page_shot(name):
        steps(3); raf()
        if hasattr(lib, 'page_shot'):
            lib.page_shot(pg, OUT, name)
        else:
            try:
                E("GAME.shot()"); pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=40000)
            except Exception as e:
                print('note no picture', name, repr(e)[:120], flush=True)

    def chip(soll):
        """the frame draws its row of tools again in an animation frame of its own (GG.neu): wait until the chip says it, polled by time
        (on Actions the page sometimes paints late; never longer than 20 s)"""
        try:
            pg.wait_for_function(f"String(!!((GG.funktionen && GG.werkzeugAn('zonen')))) === '{soll}'",
                                 timeout=20000, polling=200)
        except Exception as e:
            print('note chip not redrawn', soll, repr(e)[:120], flush=True)

    def box(sel):
        return J(f"(() => {{ const e = document.querySelector('{sel}'); if (!e || e.hidden || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }})()")

    def px(x, y):
        """the screen point of a site point in the plan view"""
        return J(f"(() => {{ const P = GAME.P, st = document.getElementById('stage'), H = st.clientHeight, W = st.clientWidth, m = P.th / H, r = st.getBoundingClientRect(); return [r.left + W / 2 + ({x} - P.tx) / m, r.top + H / 2 - ({y} - P.ty) / m]; }})()")

    meet = lambda a, c: a and c and not (a[2] <= c[0] or c[2] <= a[0] or a[3] <= c[1] or c[3] <= a[1])

    try:
        lib.garten(pg, port, '?modus=garten&gg=1')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gg-zonen-v2')")
        settle(10)
        pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=120000)
        settle(4)
        # natur-ordnung (23.12.2026): the tools stand in the window „Werkzeuge“; under the picture only what is on and says something – the place finder while a
        # thing is in the hand
        E("document.querySelector('#ggtop [data-gg=werkzeuge]').click()"); settle()
        w = J("(() => { const b = document.querySelector('#ggpop [data-w=zonen]'); return { on: GG.on, b: !!b, text: b ? b.textContent : '', pressed: b ? b.getAttribute('aria-pressed') : null, chip: !!document.querySelector('#ggwerk [data-w=zonen]'), field: GGZONEN.zustand().sichtbar }; })()")
        pg.keyboard.press('Escape'); settle()
        # (v25-menue, lead 23.12.2026: off at first – the ground takes its colours only while something is set, dragged or turned)
        ck('the frame is on; the switch „Platz-Finder“ stands in the window „Werkzeuge“, off at first; nothing shown yet, no chip in the way',
           w['on'] and w['b'] and w['text'] == 'Platz' and w['pressed'] == 'false' and not w['chip'] and not w['field'], json.dumps(w))

        # ---- a card of the library arms the sauna: the field, the legend on the right under the bar
        # (since feat/garten-griff a thing armed in the Vogelblick is placed there – this part of the test works in the plan, so it goes there
        # first and waits for the camera flight to land)
        E("GG.ansicht('plan')")
        k = 0
        while k < 120 and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1
        settle()
        sauna = E("[...document.querySelectorAll('#ggbib .gg-card')].findIndex(c => (c.querySelector('b') || {}).textContent === 'Sauna')")
        if sauna < 0:
            E("GG.arm('bau', 'sauna')")
        else:
            E(f"document.querySelectorAll('#ggbib .gg-card')[{sauna}].click()")
        settle()
        n = fertig()
        z = Z()
        lg = box('#ggzonen')
        leg = J("(() => { const e = document.getElementById('ggzonen'); return { text: e ? e.textContent : '', sw: e ? e.querySelectorAll('[data-zonen=schalter]').length : -1 }; })()")
        ck('a card arms the sauna: its field in the plan, complete after a few frames',
           z['sichtbar'] and z['typ'] == 'sauna' and z['grund'] == 'arm' and z['fertig'] and z['bild'] and E("GG.ansichtNow()") == 'plan', json.dumps([z['typ'], z['grund'], n]))
        top, bib, eig, hebel, werk, hin = box('#ggtop'), box('#ggbib'), box('#ggeig'), box('#gghebel'), box('#ggwerk'), box('#gghin')
        ck('the legend: a small column at the bottom right, meeting none of bar, library, lever, tools and hint; no switch of its own (the frame has it)',
           lg and lg[2] <= 1281 and lg[2] > 1200 and lg[3] > 700 and lg[2] - lg[0] <= 151 and not any(meet(lg, q) for q in (top, bib, hebel, werk, hin))
           and leg['sw'] == 0 and 'hier passt es' in leg['text'], json.dumps([lg, top, bib, hebel, werk, hin, leg], ensure_ascii=False))
        page_shot('a_gg_plan_sauna')

        # ---- set it where it fits (a click in the plan), chosen: the properties show, the legend moves beside them
        g = J("""(() => { const F = GGZONEN.feld; let best = null, bd = Infinity;
          for (let j = 3; j < F.ny - 3; j++) for (let i = 3; i < F.nx - 3; i++) { let ok = true;
            for (let dj = -3; dj <= 3 && ok; dj++) for (let di = -3; di <= 3 && ok; di++) if (F.lv[(j + dj) * F.nx + i + di] !== 1) ok = false;
            const x = F.x0 + (i + 0.5) * F.st, y = F.y0 + (j + 0.5) * F.st, d = Math.hypot(x - 1, y + 8); if (ok && d < bd) { bd = d; best = [x, y]; } }
          return best; })()""")
        p = px(g[0], g[1])
        pg.mouse.move(p[0], p[1]); steps(2)
        zeiger = Z()['zeiger']
        pg.mouse.down(); pg.mouse.up(); settle()
        # (v25-menue: set, the colours fade within a second, the legend goes with them; for all the rest the switch is on)
        E("GG.arm(null)"); settle()
        for _ in range(12):
            steps(1); time.sleep(0.15)
        zf = Z()
        ck('set and chosen: the colours and their legend are gone after a moment', not zf['sichtbar'] and not zf['legende'] and not zf['bild'] and not zf['an'], json.dumps([zf['sichtbar'], zf['legende'], zf['bild'], zf['grund']]))
        lib.werkzeug(pg, 'zonen'); settle()
        n = fertig()
        z = Z()
        it = J("GBAU.state.items.map(i => [i.id, i.typ])")
        lg, eig = box('#ggzonen'), box('#ggeig')
        ck('set by a click where it fits (the label at the pointer said so); chosen: the field for it, without itself',
           zeiger == 'hier passt es' and len(it) == 1 and it[0][1] == 'sauna' and z['grund'] == 'wahl' and z['ohne'] == it[0][0]
           and J(f"GBZONEN.stufe(GGZONEN.feld, {g[0]}, {g[1]})")['lv'] == 1, json.dumps([zeiger, it, z['grund'], z['ohne']], ensure_ascii=False))
        hebel, werk, hin = box('#gghebel'), box('#ggwerk'), box('#gghin')
        # (v26-praxis: „Platz“ says at the top what the colours mean, and beside a tool only the name of what is chosen stays – the legend has the corner below it)
        ck('the properties show: the legend beside them or under their name, still clear of lever, tools and hint',
           eig and lg and not meet(lg, eig) and (lg[2] <= eig[0] + 1 or eig[3] - eig[1] < 100) and not any(meet(lg, q) for q in (hebel, werk, hin)), json.dumps([lg, eig, hebel, werk, hin]))
        page_shot('b_gg_plan_gewaehlt')

        # ---- the switch in the row of tools: off – nothing for the thing merely chosen; on again
        lib.werkzeug(pg, 'zonen'); settle()
        chip('false')
        z = Z()
        pr = 'true' if E("GG.werkzeugAn('zonen')") else 'false'
        ck('a click on the switch: off – the field of the chosen thing goes; the chip says so; remembered',
           not z['an'] and not z['sichtbar'] and pr == 'false' and json.loads(E("localStorage.getItem('pav-gg-zonen-v2')")) == {'v': 1, 'an': False}, json.dumps([z['an'], pr]))
        lib.werkzeug(pg, 'zonen'); settle()
        chip('true')
        fertig()
        ck('… and on again', Z()['an'] and Z()['sichtbar'] and E("GG.werkzeugAn('zonen')"))

        # ---- Vogelblick: the mesh, the switch still in the row
        E("document.querySelector('#gghebel [data-v=vogel]').click()"); settle(6)
        steps(6)
        E("GAME.shot()")
        z = Z()
        ck('Vogelblick: the field lies on the terrain, the switch is still there', z['netz'] and not z['bild'] and E("GG.werkzeugAn('zonen')"), json.dumps([z['netz'], z['bild']]))
        lib.shot(pg, OUT, 'c_gg_vogel')
        page_shot('c_gg_vogel_seite')

        # ---- „Beenden“ in the bar: nothing left
        E("document.querySelector('#ggtop [data-gg=ende]').click()"); settle(6)
        st = J("""(() => { let mesh = 0; GAME.scene.traverse(o => { if (o.name === 'gg-zonen') mesh++; });
          return { gg: !!GG.on, bild: document.querySelectorAll('.gg-zonen-bild').length, leg: document.querySelectorAll('.gg-zonen-leg').length, zeiger: document.querySelectorAll('.gg-zonen-zeiger').length, mesh }; })()""")
        ck('„Beenden“: the mode ends, nothing of the place finder is left', st == {'gg': False, 'bild': 0, 'leg': 0, 'zeiger': 0, 'mesh': 0}, json.dumps(st))
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gg-zonen-v2')")
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
    ck.errors(errs)
ck.done()

# luftbild (22.12.2026, gg/gg_luftbild.js): the official aerial photo over the plan, and today's garden put right against it. The address
# ?modus=garten&luftbild opens the garden mode in the plan with the photo; today's garage stands there, not the pavilion (Falko, 22.12.2026);
# the photo lies where it belongs (its corners against the plan's projection) and follows panning and zooming; the slider; a real drag of the
# greenhouse puts the garden of today right, not the draft, one step of „Rückgängig“; R turns it by 1°, the arrow keys push it by 10 cm as one
# step; without the photo a drag is the draft's again; the lines of the model over the photo; off and on; the model's houses against the photo.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve garten_luftbild
# Pictures in out/garten_luftbild/.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('garten_luftbild')
ck = lib.Checks('garten_luftbild')
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&luftbild&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    try:
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
        for _ in range(60):
            steps(3); E("new Promise(r => requestAnimationFrame(() => r()))"); E('GAME.shot()'); time.sleep(0.15) # (the flight into the plan runs with the page's own frames)
            if E("GGLUFT.an && GGLUFT.zustand().zeigt && !(window.GGANSICHT && GGANSICHT.fliegt)"): break
        steps(6); z = J("GGLUFT.zustand()")
        ck('?luftbild: the garden mode in the plan, the photo on, its panel open', z['an'] and z['da'] and z['zeigt'] and z['panel'] and E("GAME.P.mode") == 'top', json.dumps(z))
        ck("today's garden: the garage stands, not the pavilion; the plan says so", E("window.PHASE") == 0 and E("[...document.querySelectorAll('#topsvg text')].some(t => t.textContent === 'Garage')")
           and not E("[...document.querySelectorAll('#topsvg text')].some(t => t.textContent === 'Pavillon')"), json.dumps([E("window.PHASE"), E("[...document.querySelectorAll('#topsvg text')].map(t => t.textContent).slice(0, 24).join('|')")]))
        # the picture's corners against the ground: SITEPLAN.ground of a corner on the page is that corner in the world
        ECK = """(() => { SITEPLAN.ground({ clientX: 640, clientY: 400 }); const i = document.querySelector('.gg-luft-bild'), r = i.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(i).transform), s = document.querySelector('#stage').getBoundingClientRect();
          return [[0, 0, -64, 68], [i.naturalWidth, 0, 64, 68], [0, i.naturalHeight, -64, -60], [i.naturalWidth, i.naturalHeight, 64, -60]].map(([u, v, x, y]) => { const p = m.transformPoint(new DOMPoint(u, v)), g = SITEPLAN.ground({ clientX: s.left + p.x, clientY: s.top + p.y }); return +Math.hypot(g[0] - x, g[1] - y).toFixed(2); }); })()"""
        e0 = J(ECK); lib.page_shot(pg, OUT, '1_foto')
        E("GAME.P.tx += 6; GAME.P.ty -= 4; GAME.P.th *= 0.7; 0"); steps(4); e1 = J(ECK)
        ck('the photo lies on its place on the ground and stays there when the plan is moved and zoomed (corners within 0.6 m)', max(e0) < 0.6 and max(e1) < 0.6, json.dumps([e0, e1]))
        lib.page_shot(pg, OUT, '2_nah')
        # the slider
        E("(() => { const r = document.querySelector('[data-luft-mix]'); r.value = 25; r.dispatchEvent(new Event('input', { bubbles: true })); })()"); steps(2)
        o = E("document.querySelector('.gg-luft-bild').style.opacity"); ck('the slider goes from the model to the photo', o == '0.25', o)
        lib.page_shot(pg, OUT, '3_modell'); E("GGLUFT.mix(65)")
        n = J("({ haus: document.querySelectorAll('#topsvg .gg-luft-haus').length, nb: document.querySelectorAll('#topsvg .gg-luft-nb').length, bach: document.querySelectorAll('#topsvg .gg-luft-bach').length, baum: document.querySelectorAll('#topsvg .gg-luft-baum').length })")
        ck("the model of today in lines: houses, the neighbours' buildings, both banks of the brook, crowns", n['haus'] >= 6 and n['nb'] >= 15 and n['bach'] == 2 and n['baum'] >= 10, json.dumps(n))
        # a real drag: today is put right
        def ort(): return J("(() => { const R = GEOH.bldRects(BUILD.greenhouse)[0]; return { c: R.c.map(v => +v.toFixed(3)), az: +R.az.toFixed(2), site: (SITEPLAN.siteState().bld || {}).greenhouse || null, best: (GBAU.state.best || {}).greenhouse || null }; })()")
        def seite(x, y): return J(f"(() => {{ GAME.cam.updateMatrixWorld(); const p = new THREE.Vector3({x}, 0.05, {-y}).project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }})()")
        a = ort(); E("GG.waehle('bestand', 'greenhouse')"); steps(3)
        p = seite(*a['c']); q = seite(a['c'][0] + 1.5, a['c'][1] - 1.0)
        pg.mouse.move(*p); steps(1); pg.mouse.down()
        for k in range(1, 9): pg.mouse.move(p[0] + (q[0] - p[0]) * k / 8, p[1] + (q[1] - p[1]) * k / 8); steps(1)
        pg.mouse.up(); steps(4); d = ort()
        weit = ((d['c'][0] - a['c'][0] - 1.5) ** 2 + (d['c'][1] - a['c'][1] + 1.0) ** 2) ** 0.5
        ck('dragged over the photo the greenhouse stands there in the garden of today – the draft has no change of it', weit < 0.25 and d['site'] and not d['best'], json.dumps([a, d, round(weit, 3)]))
        lib.page_shot(pg, OUT, '4_gezogen')
        ck('its properties say so', E("(document.querySelector('#ggeig') || document.body).textContent.includes('Nach dem Luftbild richtigstellen')"), '')
        E("GG.verlauf.zurueck()"); steps(3); r = ort()
        ck('one step of „Rückgängig“ takes it back', r['c'] == a['c'] and r['site'] == a['site'], json.dumps([a, r]))
        # R: a degree; the arrow keys: 10 cm, together one step
        E("GG.waehle('bestand', 'greenhouse')"); steps(2); pg.keyboard.press('r'); steps(3); t = ort()
        ck('R turns by 1° against the photo', abs(abs((t['az'] - a['az'] + 180) % 360 - 180) - 1) < 0.02 and not t['best'], json.dumps([a['az'], t['az'], t['best']]))
        E("GG.verlauf.zurueck()"); steps(2); E("GG.waehle('bestand', 'greenhouse')"); steps(2)
        for _ in range(3): pg.keyboard.press('ArrowRight'); steps(1)
        steps(2); u = ort(); w = ((u['c'][0] - a['c'][0]) ** 2 + (u['c'][1] - a['c'][1]) ** 2) ** 0.5
        E("GG.verlauf.zurueck()"); steps(3); v = ort()
        ck('three pushes with the arrow keys: 30 cm, one step back', abs(w - 0.3) < 0.03 and v['c'] == a['c'], json.dumps([a['c'], u['c'], v['c'], round(w, 3)]))
        # the photo off: the draft's again
        E("GGLUFT.zeige(false)"); steps(3); E("GG.waehle('bestand', 'greenhouse')"); steps(2); pg.keyboard.press('ArrowRight'); steps(3); x = ort()
        ck('without the photo a push is the draft’s again', bool(x['best']) and x['site'] == a['site'] and not E("GGLUFT.zustand().zeigt"), json.dumps(x))
        E("GG.verlauf.zurueck()"); steps(2)
        # ---------------- a draft that has moved a house and built something: against the photo only the garden of today counts (V22h) ----------------
        def ziehe(a, z):
            p, q = seite(*a), seite(*z); pg.mouse.move(*p); steps(1); pg.mouse.down()
            for k in range(1, 9): pg.mouse.move(p[0] + (q[0] - p[0]) * k / 8, p[1] + (q[1] - p[1]) * k / 8); steps(1)
            pg.mouse.up(); steps(4)
        weg = lambda p, q: ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5
        E("GBAU.bestand('greenhouse', { dx: -3, dy: 1.2, da: 10 }); GBAU.add('laube', -5, -20, {}); GG.waehle(null)"); steps(4); w0 = ort(); n0 = E("GGANSICHT.gruppen()")
        E("GGLUFT.zeige(true)"); steps(4); w1 = ort(); n1 = E("GGANSICHT.gruppen()")
        ck("the photo on: the garden of today – the greenhouse where it stands, not where the draft put it, and nothing planned", weg(w0['c'], a['c']) > 2.5 and weg(w1['c'], a['c']) < 0.01 and n0 >= 1 and n1 == 0 and E("GGANSICHT.vorherAn"), json.dumps([w0['c'], w1['c'], a['c'], n0, n1]))
        E("GG.waehle('bestand', 'greenhouse')"); steps(3); ziehe(a['c'], [a['c'][0] - 1.2, a['c'][1] + 0.9]); w2 = ort()
        ck('put right by as much as it was dragged, today still shown', weg(w2['c'], [a['c'][0] - 1.2, a['c'][1] + 0.9]) < 0.25 and E("GGANSICHT.vorherAn") and w2['site'], json.dumps([w2, a['c']]))
        # (the card is written again when the building rests, not with every step of the hand)
        for _ in range(40):
            if E("document.querySelector('#ggeig').textContent.includes('Richtiggestellt')"): break
            steps(2); pg.wait_for_timeout(100)
        t = J("({ teile: [...document.querySelectorAll('#ggeig .gg-teil')].map(q => q.dataset.teil), text: document.querySelector('#ggeig').textContent })"); lib.page_shot(pg, OUT, '6_entwurf_weg')
        ck('its properties: only what is about today', 'bestand-aendern' in t['teile'] and set(t['teile']) <= {'bestand', 'bestand-aendern', 'heute-richtig'} and 'Abreißen' not in t['text'] and 'Richtiggestellt: 1,5' in t['text'], json.dumps(t, ensure_ascii=False)[:600])
        pg.keyboard.press('Delete'); steps(3); f1 = E("!!GBBEST.fehlt('greenhouse')"); E("GG.verlauf.zurueck()"); steps(3); f2 = E("!!GBBEST.fehlt('greenhouse')")
        ck('Entf: it does not stand in reality; „Rückgängig“ brings it back', f1 and not f2, json.dumps([f1, f2]))
        E("GGLUFT.zeige(false)"); steps(4); w3 = ort()
        ck('the photo off: the draft again, its change counted from the new place', weg(w3['c'], [w0['c'][0] - 1.2, w0['c'][1] + 0.9]) < 0.25 and E("GGANSICHT.gruppen()") == n0 and not E("GGANSICHT.vorherAn"), json.dumps([w3['c'], w0['c']]))
        # how well the model lies on the photo (from the analysis of 22.12.2026, world coordinates)
        E("GGLUFT.zeige(true); GGLUFT.mix(100)"); steps(4); lib.page_shot(pg, OUT, '5_nur_foto')
        E("GG.ansicht('vogel')"); steps(10); time.sleep(0.5); steps(6)
        z = J("GGLUFT.zustand()"); ck('in the Vogelblick the photo and its panel are away', not z['zeigt'] and not z['panel'], json.dumps(z))
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
    pg.close(); ck.errors(errs); ck.done()

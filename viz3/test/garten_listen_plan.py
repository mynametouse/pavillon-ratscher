# feat/garten-listen, step 3: the garden plan as a document to print (gg/gg_gartenplan.js) in the workplace of the garden mode (`?gg=1`).
# A plan with buildings of several years and states, an area and plants: „Gartenplan drucken“ in the window „Projekte“ with a real
# mouse opens the document in its own window (since V59 gg/gg_papier*.js) – title, draft; the plan with every planned thing and the drawing to build
# from; pictures (the whole garden from above, the biggest things), none of them empty; year for year what comes; the timetable; the list to order;
# the plants; the adviser's warnings and hints with their reasons and whom to ask; the camera is back where it was. Optional pictures in
# out/garten_listen_plan/ (the page as PNG and as PDF, the HTML).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9081 --serve garten_listen_plan
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_listen_plan')
ck = lib.Checks('garten_listen_plan')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def settle(n=4):
        steps(n)
        raf()

    MISS = []

    def click(sel):
        try:
            pg.click(sel, timeout=5000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[:120])
            E("document.querySelector(%s).click()" % json.dumps(sel))
        raf()

    # how much a picture (a data URL) varies: the standard deviation of its brightness on a small canvas
    VAR = """async u => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = 64; c.height = 40;
      const q = c.getContext('2d'); q.drawImage(im, 0, 0, 64, 40); const d = q.getImageData(0, 0, 64, 40).data; let s = 0, s2 = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; s += y; s2 += y * y; n++; }
      return { w: im.naturalWidth, h: im.naturalHeight, sd: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)), kb: Math.round(u.length / 1024) }; }"""

    try:
        lib.garten(pg, port, '?modus=garten&gg=1')
        E("localStorage.removeItem('pav-gbau-v1')")
        settle(10)
        ck('the module is there, nothing made before it is used', E("!!window.GGGARTENPLAN && GGGARTENPLAN.S.n === 0"))
        E("GBAU.clear(); GPLAN.plannedClear && GPLAN.plannedClear()")
        settle()
        H = E("GGPROJEKTE.heute()")
        a = E(f"GBAU.add('laube-veranda', 4, -30, {{ az: 180, o: {{ jahr: {H + 1} }} }})")
        sa = E("GBAU.add('sauna', 10, -26, {})")
        hb = E("GBAU.add('hochbeet', -3, -24, { az: 0, o: { stand: 'gebaut' } })")
        ki = E(f"GBAU.add('kies', 1, -36, {{ o: {{ jahr: {H + 2}, stand: 'idee' }} }})")
        E("GBAU.draftName('A', 'Laube und Sauna')")
        settle(6)
        pg.wait_for_function("GPLAN.ready", timeout=60000)
        E("(() => { const L = GPLAN.data.db.list; GPLAN.add(L.find(p => p.schicht === 'baum').id, 6.5, -21); GPLAN.add(L.find(p => p.schicht === 'strauch').id, -6, -27); })()")
        settle(4)
        E(f"GG.waehle('bau', {sa}); GG.ansicht('vogel', {{ ganz: true }})")
        settle(40)
        cam0 = J("({ m: GAME.P.mode, az: +GAME.P.az.toFixed(3), el: +GAME.P.el.toFixed(3), r: +GAME.P.r.toFixed(3), t: GAME.P.tgt.map(v => +v.toFixed(3)) })")
        lib.werkzeug(pg, 'projekte'); raf()  # (natur-ordnung: in the window „Werkzeuge“)
        knopf = E("!!document.querySelector('#ggproj [data-proj=plan]')")
        doc = ''
        try:
            with pg.expect_popup(timeout=120000) as pi_:
                # the pictures are made right after the window opened: no waiting after the click (on Actions they take long)
                pg.click('#ggproj [data-proj=plan]', timeout=120000, no_wait_after=True)
            pop = pi_.value
            pop.wait_for_load_state()
            # the pictures are rendered after the window opened (SwiftShader: seconds per picture)
            for _ in range(240):
                if E("GGPAPIER.S.fertig") > 0 and 'class="blatt' in pop.content():
                    break
                time.sleep(0.5)
            print('the document is there', flush=True)
            doc = pop.content()
            try:
                pop.set_viewport_size({'width': 900, 'height': 1200})
                pop.screenshot(path=os.path.join(OUT, 'z_gartenplan.png'), full_page=True, timeout=40000)
                print('shot z_gartenplan', flush=True)
            except Exception as ex:
                print('note no picture z_gartenplan', repr(ex)[:160], flush=True)
            try:
                pop.emulate_media(media='print')
                pop.pdf(path=os.path.join(OUT, 'gartenplan.pdf'), format='A4', print_background=True)
                print('pdf', os.path.getsize(os.path.join(OUT, 'gartenplan.pdf')), 'bytes', flush=True)
            except Exception as ex:
                print('note no pdf', repr(ex)[:160], flush=True)
            pop.close()
        except Exception as ex:
            print('popup', repr(ex)[:1200], flush=True)
        settle(2)
        cam1 = J("({ m: GAME.P.mode, az: +GAME.P.az.toFixed(3), el: +GAME.P.el.toFixed(3), r: +GAME.P.r.toFixed(3), t: GAME.P.tgt.map(v => +v.toFixed(3)) })")
        open(os.path.join(OUT, 'gartenplan.html'), 'w', encoding='utf-8').write(doc or E('GGPAPIER.html()'))
        print('doc', len(doc), 'chars', flush=True)
        # (V59: the document of the general planner, gg/gg_papier*.js – what is on its sheets and that nothing runs out of one: natur_papier.py, planer_papier.py)
        ck('„Gartenplan drucken“ in the window „Projekte“ opens the document in its own window: the garden, the draft with its name, sheets of A4',
           knopf and '<h1>Garten bei Ratscher</h1>' in doc and 'Entwurf A „Laube und Sauna“' in doc and '@page{size:A4' in doc and doc.count('class="blatt') >= 9, doc[:200])
        ck('the plan with every planned thing and its number, the drawing to build from with its grid, the measures and how far from the border',
           '<h2>Der Plan</h2>' in doc and 'Bauen und pflanzen' in doc and 'Ein Feld ist' in doc and all(n in doc for n in ('Laube mit Veranda', 'Saunahaus', 'Kiesfläche', 'Hochbeet')) and 'zur Grenze' in doc and '3,4 × 2,6 m, 3,3 m hoch' in doc, '')
        imgs = []
        k0 = 0
        while True:
            i = doc.find('src="data:image/jpeg', k0)
            if i < 0:
                break
            j = doc.find('"', i + 5)
            imgs.append(doc[i + 5:j])
            k0 = j
        stats = [E(VAR, u) for u in imgs]
        print('pictures', json.dumps(stats), flush=True)
        ck('pictures: the whole garden from above and the biggest things, none of them empty',
           4 <= len(imgs) <= 7 and all(s['sd'] > 6 and s['w'] >= 400 and s['kb'] > 10 for s in stats) and 'So wird es aussehen' in doc and 'Saunahaus, am Nachmittag' in doc,
           json.dumps(stats))
        ck('year for year what comes and what it costs, the steps in their order and in their years; the list to order by dealer; the plants',
           'Jahr für Jahr' in doc and all(f'>{H + k}<' in doc for k in range(3)) and 'So entsteht der Garten' in doc and 'jedes Stück in dem Jahr' in doc and f'{H + 2} ist der Garten fertig' in doc
           and 'Material zum Bestellen' in doc and 'Sägewerk, Holzhandel' in doc and 'Baumschule, Gärtnerei' in doc and 'Bäume und Sträucher' in doc, '')
        ck('the adviser\'s warnings and hints with their reasons, whom to ask about building law',
           'Gut zu wissen' in doc and 'keine Rechtsberatung' in doc and 'Bauamt des Landkreises Hildburghausen' in doc, '')
        ck('the camera is back where it was; the selection too', cam0 == cam1 and E(f"!!GG.sel && GG.sel.id === {sa}"), json.dumps([cam0, cam1]))
        ck('every click with the real mouse', not MISS, json.dumps(MISS)[:300])
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
    ck.errors(errs)
    ck.done()

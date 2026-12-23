# feat/garten-listen, step 3: the garden plan as a document to print (gg/gg_gartenplan.js) in the workplace of the garden mode (`?gg=1`).
# A plan with buildings of several years and states, an area and plants: „Gartenplan drucken“ in the window „Projekte“ with a real
# mouse opens the page in its own window – title, draft, date; the Maßplan's drawing with every planned thing and its table; pictures
# of the views (the whole garden from above, the biggest things from their freest side), none of them empty; the project list by year;
# the timber and material list; the plant and shopping lists; the adviser's warnings and hints with their reasons; the note „unverbindlich,
# keine Rechtsberatung – Bauamt Landkreis Hildburghausen“; A4 print CSS; the camera is back where it was. Optional pictures in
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
                if E("GGGARTENPLAN.S.fertig") > 0 and 'gp-recht' in pop.content():
                    break
                time.sleep(0.5)
            print('pictures in', E("GGGARTENPLAN.S.ms"), 'ms', flush=True)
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
        open(os.path.join(OUT, 'gartenplan.html'), 'w', encoding='utf-8').write(doc or E("GGGARTENPLAN.html({ datum: '9.12.2026' })"))
        print('doc', len(doc), 'chars', flush=True)
        ck('„Gartenplan drucken“ in the window „Projekte“ opens the page in its own window: title, draft with its name, date; print CSS for A4',
           knopf and '<h1>Gartenplan</h1>' in doc and 'Entwurf A „Laube und Sauna“' in doc and 'Stand ' in doc and '@page{size:A4' in doc and 'gp-druck' in doc, doc[:200])
        ck('the plan with measures: the Maßplan\'s drawing with every planned thing and its table, the drawing\'s styles inside the page',
           doc.count('<polygon class="neu') == 4 and '<th>Nr.</th>' in doc and '.gp-plan .neu{' in doc and 'zur Grenze' in doc, str(doc.count('<polygon class="neu')))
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
        ck('pictures of the views: the whole garden from above and the biggest things from their freest side, none of them empty',
           3 <= len(imgs) <= 4 and all(s['sd'] > 6 and s['w'] >= 400 and s['kb'] > 10 for s in stats) and 'Vogelblick über den ganzen Garten' in doc and 'Saunahaus – von seiner freiesten Seite' in doc,
           json.dumps(stats))
        ck('the project list by year with state and cost; the timber and material list; plants and shopping list',
           'Projekte nach Jahren' in doc and f'>{H} (dieses Jahr)<' in doc and f'>{H + 1}<' in doc and 'class="gp-st gebaut"' in doc and 'class="gp-st idee"' in doc
           and 'Holz- und Materialliste' in doc and 'Konstruktionsholz' in doc and 'Pflanzliste' in doc and 'Einkaufsliste' in doc, '')
        ck('the adviser\'s warnings and hints with their reasons, the note on building law',
           'Hinweise des Beraters' in doc and ('<ul class="gp-hin">' in doc or 'Nichts einzuwenden' in doc) and 'keine Rechtsberatung' in doc and 'Bauamt des Landkreises Hildburghausen' in doc, '')
        ck('the camera is back where it was; the selection too', cam0 == cam1 and E(f"!!GG.sel && GG.sel.id === {sa}"), json.dumps([cam0, cam1]))
        ck('every click with the real mouse', not MISS, json.dumps(MISS)[:300])
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
    ck.errors(errs)
    ck.done()

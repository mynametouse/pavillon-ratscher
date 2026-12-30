# V54 (Falko, 28.12.2026, 9:13: „… dass ich den allgemeinen Gartenplaner auch vom Privatgartenplaner starten möchte, also vom Hauptmenü starten können möchte … und alles testbar sein“; 9:18: „…
# wenn die Bibliothek erweitert wird zum Beispiel, soll die allen zur Verfügung stehen“)
#   start     the start page at 1280 × 631: four large tiles side by side, the second a real link to the general planner, there while the garden still loads
#   pflanzen  the sixty plants found for the general planner (src/grund/klima/arten_neu.js) in the garden's own library: each card with its picture, the perennials as the plants they
#             are, not as the same green clump; set with the mouse, kept, there again after a reload; „Was ist neu?“ leads to both
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9354 --serve natur_v54[:start|pflanzen]
import sys, os, json, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['start', 'pflanzen']
OUT = lib.out('natur_v54')
ck = lib.Checks('natur_v54')
NEU = json.loads(subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', "import { ARTENNEU as A } from 'file://" + lib.ROOT + "/viz3/src/grund/klima/arten_neu.js';"
                                 "console.log(JSON.stringify(A.arten.map(a => [a.id, a.name, a.darstellung.typ])))"], capture_output=True, text=True, check=True).stdout)

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier=os.environ.get('TIER', 'schnell')); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def bis(js, sek=60, n=3):
        for _ in range(int(sek / 0.15)):
            if J(js): return True
            pg.wait_for_timeout(150); steps(n)
        return False
    def seite(name):
        try: pg.screenshot(path=os.path.join(OUT, name), timeout=60000)
        except Exception as ex: print('note no picture', name, repr(ex)[:80], flush=True)
    # the planner itself is built elsewhere (viz3/planer): here a page that only says it is there
    pg.route('**/planer/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><meta charset=utf8><title>Planer</title><p id=da>da</p>'))

    if 'start' in ARG:
        for w, h in ((1280, 631), (1920, 1080), (1000, 700)):
            pg.set_viewport_size({'width': w, 'height': h})
            pg.goto(f'http://localhost:{port}/index.html?modus=wahl&bauphase=0', timeout=300000, wait_until='domcontentloaded')
            pg.wait_for_selector('#modus .md-tile', timeout=120000)
            pg.wait_for_function("(async () => { const i = new Image(); i.src = 'modus/planer.jpg'; await i.decode(); return i.naturalWidth > 300; })()", timeout=60000)
            r = J("""(() => { const T = [...document.querySelectorAll('#modus .md-tile.big')], B = T.map(t => t.getBoundingClientRect()), m = document.getElementById('modus');
              return { wer: T.map(t => t.dataset.m), oben: B.map(q => Math.round(q.top)), unten: Math.max(...B.map(q => q.bottom)), hoch: B.map(q => Math.round(q.height)), quer: m.scrollWidth - m.clientWidth,
                namen: T.map(t => t.querySelector('b')).filter(e => e.scrollWidth > e.clientWidth + 1).length, zeilen: T.map(t => Math.round(t.querySelector('b').getBoundingClientRect().height)) }; })()""")
            seite(f'start-{w}.png')
            ck(f'the start page at {w} × {h}: „Garten planen“, beside it „Anderen Garten planen“, then the world and Grenzland, all of one height, nothing cut off',
               r['wer'] == ['garten', 'planer', 'welt', 'grenzland'] and len(set(r['oben'])) == (1 if w > 1100 else 2) and r['quer'] <= 0 and r['namen'] == 0 and (w <= 1100 or len(set(r['hoch'])) == 1), json.dumps(r))
            if h == 631: ck('at 1280 × 631 the four large tiles are to be seen whole', r['unten'] <= h, str(r['unten']))
        pg.set_viewport_size({'width': 1280, 'height': 631})
        pg.goto(f'http://localhost:{port}/index.html?modus=wahl&bauphase=0', timeout=300000, wait_until='domcontentloaded')
        pg.wait_for_selector('#modus .md-tile', timeout=120000); geladen = E("!!window.PAV_LOADED")
        pg.click('#modus .md-tile[data-m=planer] a'); pg.wait_for_selector('#da', timeout=60000)
        ck('a click on it leads there in the same tab, while the garden still loads', pg.url.endswith('/planer/?von=ratscher'), f'{pg.url} geladen: {geladen}')
        pg.go_back(wait_until='domcontentloaded', timeout=300000); pg.wait_for_selector('#modus .md-tile', timeout=120000)
        ck('„Zurück“ of the browser brings the start page again', E("document.querySelectorAll('#modus .md-tile.big').length") == 4)

    if 'pflanzen' in ARG:
        lib.garten(pg, port, '?gg&modus=garten'); steps(6)
        bis("!!(window.GG && GG.on && GPLAN.ready && window.GBKARTEN && GBBILD.url('pflanze', 'hasel'))", 120)
        E("GBKARTEN.lade().then(() => { window.__atlas = 1; }); 0"); bis("window.__atlas === 1", 120)
        da = J("GPLAN.data.db.list.map(p => p.id)")
        ck('all of them stand in the library, none twice, none dropped by the check of the data', len(NEU) >= 60 and all(n[0] in da for n in NEU) and len(da) == len(set(da)) and J("GPLAN.data.errors.length") == 0,
           json.dumps([len(NEU), len(da), [n[0] for n in NEU if n[0] not in da], J("GPLAN.data.errors.slice(0, 3)")]))
        ohne = [n[0] for n in NEU if not E(f"GBBILD.url('pflanze', '{n[0]}')")]
        ck('each has the picture of its card', not ohne, json.dumps(ohne))
        kraut = J("(L => L.map(id => [id, GPLAN.G3.KARTE[id] || '', !!GPLAN.G3.KARTE[id] && GBSTAUDE.kennt(GPLAN.G3.KARTE[id])]))(" + json.dumps([n[0] for n in NEU if n[2] in ('staude', 'gras', 'zwiebel')]) + ")")
        ck('every perennial, grass, bulb and vegetable among them stands as a plant with a model', len(kraut) >= 25 and all(k[2] for k in kraut), json.dumps([k for k in kraut if not k[2]]))
        # ---- with the mouse, as one does it ----
        E("GG.ansicht('plan')"); bis("GG.ansichtNow() === 'plan'", 30); E("GAME.P.tx = 7; GAME.P.ty = -24; GAME.P.th = 26; 0"); steps(20)
        gesetzt = []
        for i, name in enumerate(('Pfingstrose', 'Fächerahorn', 'Kletterrose')):
            k = lib.karte(pg, name); ck(f'the search finds „{name}“', k >= 0, str(k))
            if k < 0: continue
            pg.click(f'#ggbib .gg-card >> nth={k}'); steps(3)
            n0 = E("GPLAN.state.items.length")
            for dx, dy in ((0, 0), (60, 40), (-70, 50), (90, -60)):
                pg.mouse.move(760 + i * 40 + dx, 330 + dy); steps(2); pg.mouse.down(); pg.mouse.up(); steps(4)
                if E("GPLAN.state.items.length") > n0: break
            gesetzt.append(E("GPLAN.state.items.length") - n0); pg.keyboard.press('Escape'); steps(3)
        ck('a click on the card and one into the plan set them', gesetzt == [1, 1, 1], json.dumps([gesetzt, J("GPLAN.state.items.map(i => i.p)")]))
        lib.karte(pg, ''); E("GG.waehle(null); GG.ansicht('vogel', { ganz: true })"); bis("GG.ansichtNow() === 'vogel'", 30); steps(20)
        ck('they stand in the garden', J("(G => { let n = 0; G && G.traverse(o => { if (o.isMesh && o.visible && (o.isInstancedMesh ? o.count > 0 : true)) n++; }); return n; })(GPLAN.G3.group)") >= 2, '')
        E("GAME.shot()"); seite('garten.png')
        vor = J("GPLAN.state.items.map(i => i.p)")
        # ---- „Was ist neu?“ ----
        E("SAVE.set('pav-gg-neu-v1', { v: 1, n: 'V43' }); GGNEU.zeige(); 0"); steps(3)
        lib.until(pg, "[...document.querySelectorAll('#ggneu img')].every(i => i.complete)", 60); seite('neu.png')
        r = J("[...document.querySelectorAll('#ggneu .gg-neu-e')].map(c => [c.querySelector('b').textContent, (c.querySelector('img') || {}).naturalWidth || 0])")
        # (V55: with the news of later versions before them; V59: the garden on paper)
        ck('„Was ist neu?“: six cards with their pictures, the other garden and the garden on paper among them', len(r) == 6 and {'Anderen Garten planen', 'Gartenplan zum Ausdrucken'} <= {q[0] for q in r} and all(q[1] >= 200 for q in r), json.dumps(r, ensure_ascii=False))
        pg.click('#ggneu .gg-neu-e:has-text("Gartenplan zum Ausdrucken")'); steps(4)
        ck('one leads to the plan and its lists', E("!!document.querySelector('#ggpop:not([hidden]) [data-akt=gartenplan]')"), ''); pg.keyboard.press('Escape'); steps(2)
        E("GGNEU.zeige(); 0"); steps(2); pg.click('#ggneu .gg-neu-e:has-text("Anderen Garten planen")', no_wait_after=True); pg.wait_for_selector('#da', timeout=60000)
        ck('one to the planner', pg.url.endswith('/planer/?von=ratscher'), pg.url)
        lib.garten(pg, port, '?gg&modus=garten'); steps(4); bis("!!(window.GG && GG.on && GPLAN.ready)", 120)
        ck('back in the garden everything planned stands where it was', J("GPLAN.state.items.map(i => i.p)") == vor and len(vor) == 3, json.dumps(J("GPLAN.state.items.map(i => i.p)")))
    ck.errors(errs)
ck.done()

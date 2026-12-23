# feat/garten-bilder: the pictures of the library in the page (gbau/gb_bilder.js, GBBILD; rendered by tools/garten/bilder.py). Nothing is
# asked for before the garden mode starts; with the mode the index arrives once; every entry the index names has a picture that loads at
# 400 × 300; what should have a picture and has none (GBBILD.fehlt) is what the files say; a gallery as a library would show them
# (out/garten_bilder/galerie.png – look at it); leaving and starting the mode again asks nothing anew. With the frame (?gg=1, the
# workplace of „Garten gestalten“): the library's cards and the walker's quick bar show the pictures (out/garten_bilder/bibliothek.png).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9071 --serve garten_bilder
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_bilder')
ck = lib.Checks('garten_bilder')
DIR = os.path.join(lib.ROOT, 'viz3', 'extra', 'garten-bilder', 'dist', 'gbau', 'bilder')
INDEX = json.load(open(os.path.join(DIR, 'index.json'), encoding='utf-8'))
# every entry of the catalogue, every plant and every guild has its picture (False while the increments of the brief were delivered)
VOLL = True

with lib.browser() as b:
    errs, reqs = [], []
    pg = lib.page(b, 1280, 760, errs)
    pg.on('request', lambda r: reqs.append(r.url.split('/gbau/bilder/')[1]) if '/gbau/bilder/' in r.url else None)
    lib.garten(pg, port)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=6):
        for _ in range(n):
            E("GAME.step(0.05)")

    try:
        st = J("({ has: !!window.GBBILD, stand: window.GBBILD && GBBILD.stand, url: window.GBBILD && GBBILD.url('bau', 'laube') })")
        ck('nothing at the start: the module is there, no request for a picture or the index, no URL',
           st['has'] and st['stand'] == {'st': 'none', 'n': 0} and st['url'] == '' and not reqs, json.dumps(st) + ' ' + str(reqs[:3]))
        E("KERN.scenario('gartenbau').run()")
        steps(8)
        pg.wait_for_function('GBBILD.bereit', timeout=30000)
        pg.wait_for_function('window.GPLAN && GPLAN.ready', timeout=60000)
        steps(4)
        st = J("({ stand: GBBILD.stand, alle: GBBILD.alle().map(e => e.art + '-' + e.id), fehlt: GBBILD.fehlt(), url: GBBILD.url('bau', 'laube'), nix: GBBILD.url('bau', 'gibt-es-nicht') })")
        # (v26-stimmig: the straight pieces of the first time, GGFAM.ALT, have no card any more and so no picture – they are left out here as in the unit test)
        alt = {'bau-' + k for k in J("Object.keys(GGFAM.ALT)")}
        want = sorted(k for k in st['alle'] if k not in INDEX)
        # without a photo so far, their cards show a drawn sign: the two beds of the forest garden (tools/garten/bilder.py takes its picture before their plants
        # stand, 24.12.2026: bare earth; delete the names when it waits for them)
        offen = {'bau-beet-frei-essbar', 'bau-beet-frei-waldboden'}
        ck('with the mode the index arrives: as many pictures as the files, a URL for a hut, none for what does not exist',
           st['stand'] == {'st': 'ok', 'n': len(INDEX)} and st['url'].endswith('gbau/bilder/bau-laube.jpg') and st['nix'] == '' and reqs == ['index.json'],
           json.dumps(st['stand']) + ' ' + st['url'] + ' ' + str(reqs[:4]))
        ck('what should have a picture: the catalogue (40 + 6), the plants and guilds, the buildings of today, the furniture (100); missing is what the files say' + (' – nothing' if VOLL else ''),
           len(st['alle']) >= 200 and sorted(st['fehlt']) == want and (not VOLL or not set(want) - alt - offen), f"{len(st['alle'])} entries, without a picture beside the {len(alt)} old pieces: {sorted(set(st['fehlt']) - alt)[:12]}")
        # pictures load in the page: one of each kind that is there, at 400 × 300
        keys = [k for k in ('bau-laube', 'bau-orangerie', 'vorlage-saunaplatz', 'bau-teich', 'pflanze-apfel-rebella', 'gilde-apfel-gilde') if k in INDEX]
        got = json.loads(E("""async keys => { const out = [];
          for (const k of keys) { const i = k.indexOf('-'), u = GBBILD.url(k.slice(0, i), k.slice(i + 1)), im = new Image();
            const ok = await new Promise(res => { im.onload = () => res(true); im.onerror = () => res(false); im.src = u; });
            out.push([k, ok ? im.naturalWidth : 0, ok ? im.naturalHeight : 0]); }
          return JSON.stringify(out); }""", keys))
        ck('pictures load in the page at 400 × 300', len(got) >= 3 and all(g[1] == 400 and g[2] == 300 for g in got), json.dumps(got))
        # a gallery as a library would show them: every picture the index names, with the entry's name
        n = E("""async () => { const g = document.createElement('div'); g.id = 'gbb-gal';
          g.style.cssText = 'position:absolute;left:0;top:0;width:1280px;z-index:99999;background:#f4f1ea;display:grid;grid-template-columns:repeat(8,1fr);gap:8px;padding:10px;box-sizing:border-box;font:12px/1.25 system-ui,sans-serif;color:#222';
          const L = GBBILD.alle().filter(e => GBBILD.url(e.art, e.id));
          g.innerHTML = L.map(e => `<figure style="margin:0;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px #0003"><img src="${GBBILD.url(e.art, e.id)}" alt="" style="display:block;width:100%;aspect-ratio:2/1;object-fit:cover"><figcaption style="padding:4px 6px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e.name}</figcaption></figure>`).join('');
          document.body.appendChild(g);
          const ims = [...g.querySelectorAll('img')];
          await Promise.all(ims.map(im => im.complete ? 0 : new Promise(res => { im.onload = im.onerror = res; })));
          return ims.filter(im => im.naturalWidth === 400 && im.naturalHeight === 300).length; }""")
        try:
            pg.locator('#gbb-gal').screenshot(path=os.path.join(OUT, 'galerie.png'), timeout=15000)
            print('shot galerie', flush=True)
        except Exception as ex:
            print('note: no gallery picture', repr(ex)[:200], flush=True)
        E("document.getElementById('gbb-gal').remove()")
        # (the garden of today has no pavilion yet: its picture waits for the finished garden)
        ohne = sorted(set(INDEX) - set(st['alle']))
        ck('the gallery: every picture the index names loads', n == len(INDEX) - len(ohne) and ohne == ['bestand-pavillon'], f'{n} of {len(INDEX)}, not shown today: {ohne}')
        # leaving the mode and starting it again asks nothing anew
        n0 = reqs.count('index.json')
        E("GBAU.exit()")
        steps(4)
        E("KERN.scenario('gartenbau').run()")
        steps(6)
        time.sleep(0.5)
        ck('the index is fetched once: leaving the mode and starting it again asks nothing anew',
           n0 == 1 and reqs.count('index.json') == 1 and E("GBBILD.bereit"), str(reqs.count('index.json')))
        E("GBAU.exit()")
        steps(3)
    except Exception as ex:
        ck('section ran: garten_bilder', False, repr(ex)[:400])
    # ---- with the frame: the library's cards carry the pictures (the frame starts under test only with ?gg=1) ----
    # GBBILD asks the frame to draw again (window.GGQ → GG.neu(), on the next animation frame) – counted here. Whether the cards are
    # drawn anew depends on animation frames: headless Chromium on GitHub Actions gives none while the test steps the world (page
    # screenshots time out there for the same reason), the chat machine does. So: hard checks on what GBBILD hands over (the request
    # to draw, the URL in every entry of every shelf), the drawn cards where frames come.
    try:
        reqs.clear()
        lib.garten(pg, port, '?gg=1')
        E("(GG => { const o = GG.neu; window.GBB_NEU = 0; GG.neu = (...a) => { if (window.GBBILD && GBBILD.bereit) window.GBB_NEU++; return o(...a); }; })(window.GG); 0")
        E("KERN.scenario('gartenbau').run()")
        steps(8)
        pg.wait_for_function('GBBILD.bereit', timeout=30000)
        pg.wait_for_function('window.GPLAN && GPLAN.ready', timeout=60000)
        steps(4)
        st = J(r"""(() => { const out = { on: !!(window.GG && GG.on), neu: window.GBB_NEU, regale: {} };
          for (const R of GG.regale) { let L = []; try { L = R.eintraege() || []; } catch (e) {}
            // (drawn signs are wanted for the trees of today, one by one – garten-bestand – and by kind, „steht schon da“ – v27-arten; the straight pieces of
            // the first time have no card any more – GGFAM.ALT; the ready-made corners bring their own photos, by day and in the evening – natur-szenen)
            const M = L.filter(e => !(e.sel && e.sel[0] === 'baum') && e.art !== 'heutebaum' && !(e.art === 'bau' && GGFAM.ALT[e.id]));
            out.regale[R.id] = [M.length, M.filter(e => /gbau\/(bilder|szenen)\/[a-z0-9-]+\.jpg/.test(e.bild || '')).length, M.filter(e => !/gbau\/(bilder|szenen)\/[a-z0-9-]+\.jpg/.test(e.bild || '')).map(e => e.id)]; }
          return out; })()""")
        R = st['regale']
        # cards with a drawn sign: the two beds (no photo yet, see above), the island at the brook (gg/gg_szenen_bild.js) and trees, border, fences of
        # today – no things but the way into the aerial photo
        gezeichnet = {'beet-frei:essbar', 'beet-frei:waldboden', 'szene:insel-bach', 'baum-luft', 'grenze-luft', 'zaun-luft'}
        mit = {k: v for k, v in R.items() if k in ('bauten', 'ausstattung', 'flaechen', 'hecken', 'pflanzen', 'bestand', 'ecken', 'einrichtung', 'moebel')}
        ck('with the frame: GBBILD asks it to draw again once the index is there, and every entry of its shelves carries its picture',
           st['on'] and st['neu'] >= 1 and len(mit) >= 6 and all(v[0] > 0 and len(set(v[2]) - gezeichnet) <= (1 if k == 'ecken' else 0) for k, v in mit.items()),
           json.dumps(st, ensure_ascii=False))
        # the quick bar of the walker (gg/gg_schnell.js, shown in the Vogelblick and on foot): its places show the pictures once the
        # index is there (it draws in the game's tick – stepped here)
        qb = None
        for i in range(30):
            steps(2)
            qb = J(r"""(() => { const b = document.querySelector('.gg-griff-schnell'); if (!b) return null; const im = [...b.querySelectorAll('img')];
              return { an: !!(window.GGSCHNELL && GGSCHNELL.an), plaetze: b.querySelectorAll('[data-sl]').length, bilder: im.filter(i => /gbau\/bilder\//.test(i.getAttribute('src'))).length }; })()""")
            if qb and qb['plaetze'] and qb['bilder'] >= min(6, qb['plaetze']):
                break
        if qb is None or not qb.get('an'):
            print('note: no quick bar in this view (garten-griff not there or not shown)', json.dumps(qb), flush=True)
        else:
            ck('the quick bar of the walker shows the pictures of its places', qb['plaetze'] >= 6 and qb['bilder'] >= 6, json.dumps(qb))
        # the drawn cards: GBBILD is ready (gbbild:bereit has come), then the frame redraws on its next animation frame – wait for two,
        # then for the pictures in the cards; where no frame comes in time, ask once more (GG.neu) before giving up
        # (natur-ordnung, 23.12.2026: the library begins with the ready-made gardens – the drawn pictures of the buildings are on the shelf „Bauten“)
        E("window.GG && GG.on && GG.bibliothek.zeige('bauten')")
        frames = "async () => await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))), new Promise(r => setTimeout(() => r(false), 10000))])"
        zweiter = False
        try:
            pg.wait_for_function('GBBILD.bereit', timeout=30000)
            if not E(frames):
                print('note: no animation frame within 10 s', flush=True)
            try:
                pg.wait_for_function("document.querySelectorAll('.gg-card .gg-bild img').length >= 6", timeout=20000)
            except Exception:
                E("GG.neu()")
                E(frames)
                pg.wait_for_function("document.querySelectorAll('.gg-card .gg-bild img').length >= 6", timeout=20000)
                zweiter = True
                print('note: the cards changed only after a second GG.neu()', flush=True)
            st = J(r"""(() => { const im = [...document.querySelectorAll('.gg-card .gg-bild img')]; return { imgs: im.length, ours: im.filter(i => /gbau\/bilder\//.test(i.getAttribute('src'))).length }; })()""")
            n = E(r"""async () => { const im = [...document.querySelectorAll('.gg-card .gg-bild img')].slice(0, 8);
              for (const i of im) { i.loading = 'eager'; if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 8000); }); }
              return im.filter(i => i.naturalWidth === 400 && i.naturalHeight === 300).length; }""")
            ck('the library\'s cards show the pictures (the first eight loaded at 400 × 300)', st['ours'] >= 6 and n >= 6, json.dumps(st) + f' loaded {n}' + (' – after a second GG.neu()' if zweiter else ''))
            E("GAME.shot()")
            try:
                pg.screenshot(path=os.path.join(OUT, 'bibliothek.png'), timeout=20000)
                print('shot bibliothek', flush=True)
            except Exception as ex:
                print('note: no page picture', repr(ex)[:200], flush=True)
        except Exception:
            print('note: no animation frame came (headless on GitHub Actions) – the drawn cards are not checked here', flush=True)
        E("GBAU.exit()")
        steps(3)
    except Exception as ex:
        ck('section ran: the library with pictures', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()

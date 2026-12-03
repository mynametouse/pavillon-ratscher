# feat/garten-bilder: the pictures of the library in the page (gbau/gb_bilder.js, GBBILD; rendered by tools/garten/bilder.py). Nothing is
# asked for before the garden mode starts; with the mode the index arrives once; every entry the index names has a picture that loads at
# 400 × 300; what should have a picture and has none (GBBILD.fehlt) is what the files say; a gallery as a library would show them
# (out/garten_bilder/galerie.png – look at it); leaving and starting the mode again asks nothing anew. With the frame (?gg=1, the
# workplace of „Garten gestalten“): the library's cards show the pictures (out/garten_bilder/bibliothek.png).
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
    lib.boot(pg, port)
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
        want = sorted(k for k in st['alle'] if k not in INDEX)
        ck('with the mode the index arrives: as many pictures as the files, a URL for a hut, none for what does not exist',
           st['stand'] == {'st': 'ok', 'n': len(INDEX)} and st['url'].endswith('gbau/bilder/bau-laube.jpg') and st['nix'] == '' and reqs == ['index.json'],
           json.dumps(st['stand']) + ' ' + st['url'] + ' ' + str(reqs[:4]))
        ck('what should have a picture: the catalogue (40 + 6), the plants and the guilds; missing is what the files say' + (' – nothing' if VOLL else ''),
           len(st['alle']) >= 90 and sorted(st['fehlt']) == want and (not VOLL or not want), f"{len(st['alle'])} entries, {len(st['fehlt'])} without a picture: {st['fehlt'][:6]}")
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
            pg.locator('#gbb-gal').screenshot(path=os.path.join(OUT, 'galerie.png'))
            print('shot galerie', flush=True)
        except Exception as ex:
            print('note: no gallery picture', repr(ex)[:200], flush=True)
        E("document.getElementById('gbb-gal').remove()")
        ck('the gallery: every picture the index names loads', n == len(INDEX), f'{n} of {len(INDEX)}')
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
    try:
        reqs.clear()
        lib.boot(pg, port, '?gg=1')
        E("KERN.scenario('gartenbau').run()")
        steps(8)
        pg.wait_for_function('GBBILD.bereit', timeout=30000)
        pg.wait_for_function('window.GPLAN && GPLAN.ready', timeout=60000)
        steps(4)
        # the frame draws its cards again when the index has arrived (GBBILD → window.GGQ → GG.neu(), on the next animation frame)
        try:
            pg.wait_for_function("document.querySelector('.gg-card .gg-bild img')", timeout=20000)
            von_selbst = True
        except Exception:
            von_selbst = False
            diag = J("(() => { let raf = false; requestAnimationFrame(() => (raf = true)); return { on: !!(window.GG && GG.on), ggq: typeof window.GGQ, isArr: Array.isArray(window.GGQ), url: GBBILD.url('bau', 'laube') }; })()")
            print('note: no picture in the cards by itself', json.dumps(diag), flush=True)
            E("GG.neu()")
            time.sleep(1.5)
        st = J(r"""(() => { const c = [...document.querySelectorAll('.gg-card')], im = c.map(k => k.querySelector('.gg-bild img')).filter(Boolean);
          return { on: !!(window.GG && GG.on), cards: c.length, imgs: im.length, ours: im.filter(i => /gbau\/bilder\/[a-z]+-[a-z0-9-]+\.jpg$/.test(i.getAttribute('src'))).length }; })()""")
        # the pictures in view are loaded (the rest lazily, when scrolled to)
        n = E(r"""async () => { const im = [...document.querySelectorAll('.gg-card .gg-bild img')].filter(i => /gbau\/bilder\//.test(i.src)).slice(0, 8);
          for (const i of im) { i.loading = 'eager'; if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 8000); }); }
          return im.filter(i => i.naturalWidth === 400 && i.naturalHeight === 300).length; }""")
        steps(2)
        E("GAME.shot()")
        try:
            pg.screenshot(path=os.path.join(OUT, 'bibliothek.png'), timeout=60000)
            print('shot bibliothek', flush=True)
        except Exception as ex:
            print('note: no page picture', repr(ex)[:200], flush=True)
        ck('with the frame: the library\'s cards show the pictures by themselves once the index is there (the first eight loaded at 400 × 300)',
           von_selbst and st['on'] and st['cards'] >= 6 and st['ours'] >= 6 and n >= 6 and reqs.count('index.json') == 1, json.dumps(st) + f' loaded {n}, by itself {von_selbst}')
        E("GBAU.exit()")
        steps(3)
    except Exception as ex:
        ck('section ran: the library with pictures', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()

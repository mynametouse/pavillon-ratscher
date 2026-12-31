# planer/ladegewicht: lighter versions of the website's pictures (planer/leicht.js, planer/leicht/, docs/planer/tempo.md „Leichte Bilder“)
#   frisch   each belongs to the picture the website has today (no browser). Red? python3 viz3/planer/leicht/machen.py, and look at what has changed
#   laptop   the garden asks for them instead of the originals; one that is broken and one that is missing are replaced by the picture itself, and nobody hears of it
#   handy    a phone gets half the size, the ground a quarter, and nothing is made smaller a second time
#   alt      a browser that cannot read them never asks for one
#   BROWSER=webkit python3 viz3/test/run.py --serve planer_leicht:laptop
import sys, os, json, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import lib
port = int(sys.argv[1]); nur = lib.parts(('frisch', 'laptop', 'handy', 'alt')); DIST = os.path.join(HIER, '..', 'dist'); LEICHT = os.path.join(HIER, '..', 'planer', 'leicht')
ck = lib.Checks('planer_leicht'); errs = []
if 'frisch' in nur:
    sys.path.insert(0, LEICHT); import machen
    D = json.load(open(machen.LISTE, encoding='utf8')); soll = machen.originale(DIST)
    v = machen.veraltet(DIST, D, soll); ck('every light picture is made from the picture the website has today', not v, v)
    ck('… more than a hundred of them', len(D) > 100, len(D))
    # and the check itself: an original that has changed is noticed, one that is new, and one whose settings are others
    E = json.loads(json.dumps(D)); E['tex/lawn_col.jpg']['sha'] = '0' * 12; del E['tex/slate_col.webp']; E['tree/oak_color.png']['wie'] = '0 1 4:2:0'
    ck('a changed, a new and a differently made one are noticed', set(machen.veraltet(DIST, E, soll)) == {'tex/lawn_col.jpg', 'tex/slate_col.webp', 'tree/oak_color.png'})
OHNE = "{ const q = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { ...q, set(v) { q.set.call(this, String(v).startsWith('data:image/avif') ? 'data:image/avif;base64,AAAA' : v); } }); }"


def garten(b, vor='', kaputt=(), fehlt=(), **k):
    """the garden „hang“ with an empty cache → (context, page, files asked for, warnings)"""
    ctx = b.new_context(**{'viewport': {'width': 800, 'height': 450}, **k}); pg = ctx.new_page(); L, W = [], []
    if vor: pg.add_init_script(vor)
    pg.add_init_script("try { localStorage.setItem('gp-willkommen', '1') } catch (e) {}")
    pg.on('request', lambda r: L.append(r.url.split(f':{port}/', 1)[-1].split('?')[0])); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: W.append(m.text[:200]) if m.type in ('warning', 'error') else None)
    for u in kaputt: ctx.route('**/leicht/' + u, lambda r: r.fulfill(body=b'not a picture', content_type='image/avif'))
    for u in fehlt: ctx.route('**/leicht/' + u, lambda r: r.fulfill(status=404, body=''))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel', wait_until='commit', timeout=60000)
    pg.wait_for_function('window.PAV_LOADED && window.DETAIL && DETAIL.ready && BILDER.offen() === 0 && !HOCH.S.wartet', timeout=240000, polling=500)
    return ctx, pg, L, W


# every surface that is seen: the file of its picture and how large it is
STOFFE = """() => { const M = {}; GAME.scene.traverseVisible(o => { for (const m of o.material ? [o.material].flat() : []) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) { const t = m[k], i = t && t.image, u = i && (i.currentSrc || i.src);
  if (u && !/^(data|blob):/.test(u)) M[u.split('/planer/').pop().replace(/^.*?:\\d+\\//, '')] = i.width; } }); return M; }"""
if set(nur) & {'laptop', 'handy', 'alt'}:
    liste = json.load(open(os.path.join(DIST, 'planer/leicht/liste.json')))
    doppelt = lambda L: sorted({u for u in L if u in liste and 'planer/leicht/' in ' '.join(q for q in L if os.path.splitext(u)[0] + '.avif' in q)})
    with lib.browser() as b:
        if 'laptop' in nur:
            kaputt, fehlt = '0/tex/plaster_ext_col.avif', '0/tex/rooftiles_nrm.avif'
            ctx, pg, L, W = garten(b, kaputt=[kaputt], fehlt=[fehlt]); an = pg.evaluate('LEICHT.an'); print('   this browser reads AVIF:', an)
            leicht = [u for u in L if '/leicht/' in u and u.endswith('.avif')]; S = pg.evaluate(STOFFE)
            if an:
                ck('the garden asks for the light pictures', len(leicht) > 40, len(leicht))
                ck('… and only the two that are broken or missing are fetched as they are', doppelt(L) == ['tex/plaster_ext_col.webp', 'tex/rooftiles_nrm.jpg'], doppelt(L))
                roh = sorted({u for u in L if u in liste and u not in doppelt(L) and not liste[u].startswith('o')}); ck('no picture comes past the list', not roh, roh)
            else: ck('a browser that cannot read them never asks for one', not leicht, leicht[:3])
            weg = [w for w in W if 'Datei fehlt' in w or 'leicht' in w and 'THREE' in w]; ck('nobody hears of it', not weg, weg[:3])
            ck('the walls wear their plaster', S.get('tex/plaster_ext_col.webp') == 1024, {k: v for k, v in S.items() if 'plaster' in k}); ctx.close()
        if 'handy' in nur:
            ctx, pg, L, W = garten(b, viewport={'width': 412, 'height': 839}, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/' + b.version + ' Mobile Safari/537.36') if b.browser_type.name != 'firefox' else (None,) * 4
            if ctx:
                an = pg.evaluate('LEICHT.an'); S = pg.evaluate(STOFFE); voll = sorted({u for u in L if '/leicht/0/' in u}); ck('a phone asks for no picture at full size', not an or not [u for u in voll if '/sky/' not in u], voll[:5])
                ck('… the ground at a quarter', not an or any('/leicht/2/tex/lawn_col' in u for u in L), [u for u in L if 'lawn_col' in u])
                gr = {k: v for k, v in S.items() if k.startswith('leicht/1/')}; ck('… and halves nothing a second time', not an or gr and all(v == (256 if '/natur/' in k or '/laub_' in k or '/linie/' in k else 512) for k, v in gr.items()), {k: v for k, v in gr.items() if v not in (256, 512)} or len(gr)); ctx.close()
        if 'alt' in nur:
            ctx, pg, L, W = garten(b, vor=OHNE); leicht = [u for u in L if u.endswith('.avif')]; ck('a browser that cannot read AVIF never asks for one', not leicht and not pg.evaluate('LEICHT.an'), leicht[:3])
            ck('… and has its garden', 'tex/rooftiles_col.jpg' in L and not [w for w in W if 'Datei fehlt' in w], W[:3]); ctx.close()
ck.errors(errs, ['404']); ck.done()

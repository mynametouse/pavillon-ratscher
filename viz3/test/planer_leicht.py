# planer/ladegewicht: lighter versions of the website's pictures (planer/leicht.js, planer/leicht/, docs/planer/tempo.md „Leichte Bilder“)
#   frisch   each belongs to the picture the website has today (no browser). Red? python3 viz3/planer/leicht/machen.py, and look at what has changed
#   live     going live nothing of the website lies beside the planner's folder but its page: the build finds out from git's list of files what the pictures are (no browser)
#   laptop   the garden asks for them instead of the originals; one that is broken and one that is missing are replaced by the picture itself, and nobody hears of it
#   handy    a phone gets half the size, the ground a quarter, and nothing is made smaller a second time; the light of the sky is broken here and the tree missing: both come as they are
#   alt      a browser that cannot read them never asks for one
#   spaet    photos of what nobody has placed are not fetched (grund/tempo/bilder.js); what is placed asks for its own, and a whole garden has them before it is shown
#   handy, spaet: … and until somebody taps or goes in, neither a recording (audio/ton_lager.js) nor the walking figure is fetched
#   wieder   whoever comes again gets the trees the first visit has grown out of the browser's store (boot/laden_vorrat.js), the same to the last bit; the store of Falko's garden stays shut
#   BROWSER=webkit python3 viz3/test/run.py --serve planer_leicht:laptop
import sys, os, re, json, shutil, subprocess, tempfile, time
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import lib
port = int(sys.argv[1]); nur = lib.parts(('frisch', 'live', 'laptop', 'handy', 'alt', 'spaet', 'wieder')); DIST = os.path.join(HIER, '..', 'dist'); LEICHT = os.path.join(HIER, '..', 'planer', 'leicht')
ck = lib.Checks('planer_leicht'); errs = []
if 'frisch' in nur:
    sys.path.insert(0, LEICHT); import machen
    D = json.load(open(machen.LISTE, encoding='utf8')); soll = machen.originale(DIST)
    v = machen.veraltet(DIST, D, soll); ck('every light picture is made from the picture the website has today', not v, v)
    ck('… more than a hundred of them', len(D) > 100, len(D))
    # and the check itself: an original that has changed is noticed, one that is new, and one whose settings are others
    E = json.loads(json.dumps(D)); E['tex/lawn_col.jpg']['sha'] = '0' * 12; del E['tex/slate_col.webp']; E['tree/oak_color.png']['wie'] = '0 1 4:2:0'
    ck('a changed, a new and a differently made one are noticed', set(machen.veraltet(DIST, E, soll)) == {'tex/lawn_col.jpg', 'tex/slate_col.webp', 'tree/oak_color.png'})
if 'live' in nur:
    # a website as planer-live.yml has it: a repository that names all of its files, without their contents
    sys.path.insert(0, LEICHT); import machen
    with tempfile.TemporaryDirectory() as T:
        g = lambda *a, ein='': subprocess.run(['git', '-C', T, '-c', 'user.name=t', '-c', 'user.email=t@localhost', *a], input=ein, check=True, capture_output=True, text=True).stdout
        soll = json.load(open(machen.LISTE, encoding='utf8')); V = {z.split()[0] for z in open(os.path.join(HIER, '../planer/vorrat.txt'), encoding='utf8') if z.strip() and z[0] != '#'}; weg = min(set(soll) - V); P = sorted({*soll, *V} - {weg})
        g('init', '-q'); N = g('hash-object', '--stdin-paths', ein='\n'.join(os.path.join(os.path.abspath(DIST), p) for p in P)).split(); N[P.index('tex/lawn_col.jpg')] = '1' * 40  # (one picture is another today, one is gone)
        g('update-index', '--add', '--index-info', ein=''.join(f'100644 {n}\t{p}\n' for n, p in zip(N, P))); g('update-ref', 'HEAD', g('commit-tree', '-m', 'x', g('write-tree', '--missing-ok').strip()).strip()); shutil.copy(os.path.join(DIST, 'index.html'), T)
        r = subprocess.run(['bash', os.path.join(HIER, '../planer/bauen.sh'), T + '/planer'], capture_output=True, text=True); ck('the planner is built beside a website without its pictures', r.returncode == 0, r.stderr[-600:])
        da = json.load(open(T + '/planer/leicht/liste.json')) if r.returncode == 0 else {}; ck('… with every light picture whose original is still the same', set(da) == set(soll) - {'tex/lawn_col.jpg', weg}, f'{len(da)} of {len(soll)}')
        ck('… all of them lie there', da and all(os.path.exists(f'{T}/planer/leicht/{t}/{machen.name(p)}') for p, e in da.items() for t in e.split('#')[0]))
        ck('… and it says which ones are left out', 'WARNING: 2 light pictures' in r.stderr and 'tex/lawn_col.jpg' in r.stderr and weg in r.stderr, r.stderr[-300:])
OHNE = "{ const q = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { ...q, set(v) { q.set.call(this, String(v).startsWith('data:image/avif') ? 'data:image/avif;base64,AAAA' : v); } }); }"


# (a slow line: once the garden stands every photo takes a second longer; and what waits for photos waits for all of them, however slow the machine that tests is)
LANGSAM = "{ const q = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { ...q, set(v) { if (window.__langsam && /\\/tex\\//.test(v)) setTimeout(() => q.set.call(this, v), 1000); else q.set.call(this, v); } }); }"
GEDULD = 'window.__langsam = true; { const r = BILDER.ruhig; BILDER.ruhig = () => r(60000); } 0'


def garten(b, vor='', kaputt=(), fehlt=(), ctx=None, mehr='', **k):
    """the garden „hang“ with an empty cache (ctx: once more in the same browser) → (context, page, files asked for, warnings)"""
    ctx = ctx or b.new_context(**{'viewport': {'width': 800, 'height': 450}, **k}); pg = ctx.new_page(); L, W = [], []
    if vor: pg.add_init_script(vor)
    pg.add_init_script("try { localStorage.setItem('gp-willkommen', '1') } catch (e) {}")
    pg.on('request', lambda r: L.append(r.url.split(f':{port}/', 1)[-1].split('?')[0])); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: W.append(m.text[:200]) if m.type in ('warning', 'error') else None)
    for u in kaputt: ctx.route('**/leicht/' + u, lambda r: r.fulfill(body=b'not a picture', content_type='image/avif'))
    for u in fehlt: ctx.route('**/leicht/' + u, lambda r: r.fulfill(status=404, body=''))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel{mehr}', wait_until='commit', timeout=60000)
    pg.wait_for_function('window.PAV_LOADED && window.DETAIL && DETAIL.ready && BILDER.offen() === 0 && !HOCH.S.wartet', timeout=240000, polling=500)
    return ctx, pg, L, W


def wach(pg, L, was, hoechstens, wind):
    """what waits for the person: the recordings for the first tap, then only those one hears now; the walking figure until somebody goes in"""
    da = lambda o: sorted({u for u in L if re.search(rf'(^|/){o}/', u)}); t = time.time(); ck(f'{was}: until somebody taps or goes in, neither a recording nor the walking figure is fetched', not da('snd') + da('chars'), (da('snd') + da('chars'))[:5])
    pg.keyboard.press('Shift')
    while not any('amb_wind' in u for u in L) and time.time() - t < 20: pg.wait_for_timeout(200)
    pg.wait_for_timeout(500); S = da('snd'); mb = sum(os.path.getsize(os.path.join(DIST, u)) for u in S) / 1e6
    ck(f'… a tap brings what is heard now, {hoechstens} MB at the most', wind in S and any('step_grass' in u for u in S) and mb < hoechstens, f'{len(S)} recordings, {mb:.2f} MB')
    ck('… the figure is still not there', not da('chars'), da('chars')); pg.evaluate("GG.ansicht('fuss')"); pg.wait_for_function('window.AVATAR && AVATAR.ready && AVATAR.fig', timeout=60000); ck('… and comes when somebody goes in', 'chars/player_m.json' in L, da('chars'))


# every surface that is seen: the file of its picture and how large it is
STOFFE = """() => { const M = {}; GAME.scene.traverseVisible(o => { for (const m of o.material ? [o.material].flat() : []) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) { const t = m[k], i = t && t.image, u = i && (i.currentSrc || i.src);
  if (u && !/^(data|blob):/.test(u)) M[u.split('/planer/').pop().replace(/^.*?:\\d+\\//, '')] = i.width; } }); return M; }"""
LICHT, STAMM = 'hdri/day_1k.hdr.avif', 'models/island_tree_02.glb.json'; BAUM = lambda L: sorted({u for u in L if 'day_1k' in u or 'island_tree' in u})
# (the page begins without its store when that is not read after a second and a half, shell/head.html: on a busy machine it may take its time here)
GEMACH = 'window.setTimeout = (s => (f, ms, ...a) => s(f, ms === 1500 ? 60000 : ms, ...a))(window.setTimeout);'
# the nets of the trees that stand there: a mark of all their numbers; and what the store says
BAEUME = """async () => { const h = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = 2166136261; for (let i = 0; i < u.length; i++) s = Math.imul(s ^ u[i], 16777619); return s >>> 0; };
  await LADEVORRAT.sichere(); const S = LADEVORRAT.S, N = new Set(); TREEG.traverse(o => { if (o.isMesh) N.add(o.geometry); });
  return { baeume: [...new Set([...N].map(g => [...Object.keys(g.attributes).sort().map(n => n + h(g.attributes[n].array)), g.index && h(g.index.array)].join(' ')))].sort(), an: S.an, genommen: S.n, neu: S.neu, wer: Object.keys(S.wer).map(n => n.split(' ')[0]), fehler: S.fehler, lager: await caches.keys(), fremd: GP_WACHE.verstoesse }; }"""
if set(nur) & {'laptop', 'handy', 'alt', 'spaet', 'wieder'}:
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
                roh = sorted({u for u in L if u in liste and u not in doppelt(L)}); ck('nothing comes past the list, neither a picture nor the light of the sky nor the old apple tree', not roh and BAUM(L) == ['planer/leicht/0/' + LICHT, 'planer/leicht/0/' + STAMM], roh or BAUM(L))
            else: ck('a browser that cannot read them never asks for one', not leicht, leicht[:3])
            weg = [w for w in W if 'Datei fehlt' in w or 'leicht' in w and 'THREE' in w]; ck('nobody hears of it', not weg, weg[:3])
            ck('the walls wear their plaster', S.get('tex/plaster_ext_col.webp') == 1024, {k: v for k, v in S.items() if 'plaster' in k}); ctx.close()
        if 'handy' in nur:
            ctx, pg, L, W = garten(b, kaputt=['0/' + LICHT], fehlt=['1/' + STAMM], viewport={'width': 412, 'height': 839}, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/' + b.version + ' Mobile Safari/537.36') if b.browser_type.name != 'firefox' else (None,) * 4
            if ctx:
                an = pg.evaluate('LEICHT.an'); S = pg.evaluate(STOFFE); voll = sorted({u for u in L if '/leicht/0/' in u}); ck('a phone asks for no picture at full size', not an or not [u for u in voll if '/sky/' not in u and '/hdri/' not in u], voll[:5])
                ck('… the ground at a quarter', not an or any('/leicht/2/tex/lawn_col' in u for u in L), [u for u in L if 'lawn_col' in u])
                gr = {k: v for k, v in S.items() if k.startswith('leicht/1/')}; ck('… and halves nothing a second time', not an or gr and all(v == (256 if '/natur/' in k or '/laub_' in k or '/linie/' in k else 512) for k, v in gr.items()), {k: v for k, v in gr.items() if v not in (256, 512)} or len(gr))
                b0 = BAUM(L); da = pg.evaluate("[!!GAME.scene.environment, (() => { let n = 0; GAME.scene.traverse(o => { if (o.isMesh && [o.material].flat().some(m => m.name === 'island_tree_02')) n++; }); return n; })()]"); weg = [w for w in W if 'Datei fehlt' in w]
                ck('… and what cannot be read comes as it is: light and tree are there', (not an or b0 == ['hdri/day_1k.hdr.json', STAMM, 'planer/leicht/0/' + LICHT, 'planer/leicht/1/' + STAMM]) and da[0] and da[1] and not weg, [b0, da, weg[:2]])
                zeichner = lambda: [u for u in L if 'lazy/entwurf' in u]; pg.wait_for_timeout(3000); ck('… and nobody lists or draws gardens for a shelf that is folded', pg.evaluate("document.getElementById('ggbib').classList.contains('zu') && !ENTEIN.stand.laeuft && !ENTEIN.stand.plaetze.length") and not zeichner(), zeichner())
                pg.evaluate("document.querySelector('#ggbib [data-bib=auf]').click()"); pg.wait_for_function('ENTEIN.stand.karten.length > 0', timeout=90000); ck('… opened, it fills', len(zeichner()) == 1, zeichner()); wach(pg, L, 'a phone', 1.5, 'planer/leicht/1/snd/amb_wind.mp3' if an else 'snd/amb_wind.mp3'); ctx.close()
        if 'alt' in nur:
            ctx, pg, L, W = garten(b, vor=OHNE); leicht = [u for u in L if u.endswith('.avif')]; ck('a browser that cannot read AVIF never asks for one', not leicht and not pg.evaluate('LEICHT.an'), leicht[:3])
            ck('… and has its garden', 'tex/rooftiles_col.jpg' in L and not [w for w in W if 'Datei fehlt' in w], W[:3]); ctx.close()
        if 'spaet' in nur:
            ctx, pg, L, W = garten(b, vor=LANGSAM); pg.evaluate(GEDULD); foto = lambda n: [u for u in L if f'tex/{n}_' in u]
            nie = [n for n in ('wool', 'linen', 'corrugated', 'char', 'deck', 'clay', 'larch') if foto(n)]; ck('nobody has a cushion, a deck or a bench here: their photos are not fetched', not nie, nie)
            # a bench: it asks for its photos in the next frame, and until they are there it is as brown as they are on the whole
            pg.evaluate("GBAU.on || KERN.scenario('gartenbau').run(); 0"); pg.wait_for_function('GBAU.on'); n0 = len(L)
            t = pg.evaluate("""async () => { const [x, y] = SITE.start.pos, id = GBAU.add('gartenbank', x, y + 4, { az: 0, genau: true }); while (!GB3D.LIVE.get(id)) await new Promise(r => setTimeout(r, 5));
              const G = GB3D.LIVE.get(id).group, gl = GAME.R.getContext(), T = new Set(), aus = []; GAME.shot();
              G.traverse(o => { for (const m of o.material ? [o.material].flat() : []) if (m.map && !m.map.isDataTexture && !(m.map.image && m.map.image.width > 1)) T.add(m.map); });
              for (const t of T) { const f = gl.createFramebuffer(), px = new Uint8Array(4), alt = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, GAME.R.properties.get(t).__webglTexture, 0);
                gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, alt); gl.deleteFramebuffer(f); aus.push([...px]); }
              await new Promise(r => setTimeout(r, 30)); return { warten: T.size, farben: aus, kommt: BILDER.offen() }; }""")
            ck('a bench asks for its photos as soon as it is drawn', t['warten'] >= 1 and t['kommt'] >= 1, t)
            ck('… and has their mean colour until then: no grey, no black', t['farben'] and all(f[3] == 255 and f[0] > f[1] > f[2] for f in t['farben']), t['farben'])
            pg.wait_for_function('BILDER.offen() === 0', timeout=20000); S = pg.evaluate(STOFFE); neu = sorted({os.path.basename(u) for u in L[n0:] if 'tex/' in u}); print('   the bench asked for', neu, t); ck('… then it wears them', neu and all(any(k.endswith(n) for k in S) for n in neu), [n for n in neu if not any(k.endswith(n) for k in S)])
            # a whole garden: its photos are sent for while it is built, and nothing stands there without them (a window as narrow as this one has its shelf folded, and nobody draws gardens for it: the bench is put down, then it is opened)
            pg.evaluate("GBAU.select(null); 0"); pg.wait_for_timeout(300); pg.evaluate("GG.bibliothek.offen || document.querySelector('#ggbib [data-bib=auf]').click()"); pg.wait_for_function('ENTEIN.stand.karten.length > 0', timeout=120000)
            q = pg.evaluate("""async () => { const kahl = () => { const T = new Set(); GAME.scene.traverseVisible(o => { for (const m of o.material ? [o.material].flat() : []) for (const k of ['map', 'normalMap']) if (m[k] && BILDER.fehlt(m)) T.add(m.name || m.type + ' ' + (o.name || o.parent.name)); }); return [...T]; };
              const n0 = GBAU.state.items.length, id = ENTEIN.stand.karten[0], Q = { id, bilder: 0, ohne: [] }; let an = true; const P = () => { if (!an) return; const n = GBAU.state.items.length; if (n > 3 && n !== n0) { Q.bilder++; for (const k of kahl()) if (!Q.ohne.includes(k)) Q.ohne.push(k); } requestAnimationFrame(P); }; P();
              await ENTEIN.zeige(id); const t = performance.now(); while (Q.bilder < 5 && performance.now() - t < 60000) await new Promise(r => setTimeout(r, 300)); an = false; return { ...Q, gezeigt: ENTEIN.stand.gezeigt, dinge: GBAU.state.items.length - n0 }; }"""); print('   a garden of a template:', q)
            ck('a whole garden is shown with all its photos, not one surface after the other', q['gezeigt'] == q['id'] and q['dinge'] > 5 and q['bilder'] > 4 and not q['ohne'], q); wach(pg, L, 'a laptop', 3.2, 'snd/amb_wind.mp3'); ctx.close()
        if 'wieder' in nur:
            # (the borrowed window the tests draw in forgets such a store in Safari's engine the moment the page is left, a browser with a folder of its own keeps it as at home: measured on 1.1.2027)
            heim = tempfile.mkdtemp(); ctx = b.browser_type.launch_persistent_context(heim, viewport={'width': 800, 'height': 450}) if b.browser_type.name == 'webkit' else None
            # (an: half a minute after the garden stands the store closes by itself, on a slow machine before we ask: what counts is that nothing went wrong and that the second visit finds all of it)
            ctx, pg, L, W = garten(b, vor=GEMACH, ctx=ctx); eins = pg.evaluate(BAEUME); pg.close(); ck('the first visit puts the trees it has grown away', eins['neu'] > 4 and 'baum' in eins['wer'] and not eins['fehler'], {k: v for k, v in eins.items() if k != 'baeume'})
            ck("… into a store of the planner's own", eins['lager'] == ['gp-vorrat'] and not eins['fremd'], [eins['lager'], eins['fremd'][:2]])
            _, pg, L, W = garten(b, vor=GEMACH, ctx=ctx); print('   the store was read in', round(pg.evaluate('PAV_VORRAT.t[1] - PAV_VORRAT.t[0]')), 'ms'); zwei = pg.evaluate(BAEUME); pg.close(); ck('the second visit grows none', zwei['genommen'] == eins['neu'] > 0 and not zwei['neu'], {k: v for k, v in zwei.items() if k != 'baeume'})
            _, pg, L, W = garten(b, ctx=ctx, mehr='&ohnevorrat'); drei = pg.evaluate(BAEUME); ck('… they are the same, number for number, as without a store', len(eins['baeume']) > 9 and eins['baeume'] == zwei['baeume'] == drei['baeume'] and not drei['genommen'], [len(eins['baeume']), len({*eins['baeume']} ^ {*zwei['baeume']}), len({*eins['baeume']} ^ {*drei['baeume']})])
            ctx.close(); shutil.rmtree(heim, ignore_errors=True)
ck.errors(errs, ['404']); ck.done()

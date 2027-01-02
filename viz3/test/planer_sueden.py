# what grows in the gardens of Sicily (src/grund/klima/arten_sued.js) and how it looks (src/gbau/gb_suedlaub_rein.js, gb_suedbaum_rein.js, gb_suedform_rein.js), in an open field near Syracuse
#   regal   on the shelf they come first there and say „passt“; near Berlin they stand behind everything that suits, and a lemon tree belongs in a tub; the search knows their Italian names
#   reihe   all of them in rows, in June and in January: from the eye, from 15 m, from above → out/planer_sueden/reihe_*.jpg; no shader program more than a garden with an apple tree has
#   nah     each from a few steps away, in the month it is known for, and from 45 m and 130 m (the coarser levels) → nah_*.jpg, fern_*.jpg
#   karten  its picture for the shelf → karte_<id>.jpg (400 × 300; what is good goes to viz3/extra/garten-bilder/dist/gbau/bilder/pflanze-<id>.jpg, then tools/garten/bilder.py --index)
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_sueden[:regal|reihe|nah|karten]      NUR=pinie,agave: only these
import base64, io, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; TEILE = lib.parts(['regal', 'reihe', 'nah', 'karten']); OUT = lib.out('planer_sueden'); ck = lib.Checks('planer_sueden'); errs = []
NUR = [q for q in os.environ.get('NUR', '').split(',') if q]
# the month one knows a plant by: in blossom or in fruit
MONAT = {'mandelbaum': 2, 'zitronenbaum': 12, 'orangenbaum': 1, 'olivenbaum': 10, 'oleander': 7, 'bougainvillea': 6, 'feigenkaktus': 9}
ALTER = {'dattelpalme': 30, 'olivenbaum': 40, 'pinie': 45, 'saeulenzypresse': 18}
TAG = {1: 20, 2: 50, 6: 172, 7: 198, 9: 258, 10: 288, 12: 345}
SYRAKUS = {'zone': '10a', 'tmin': 1.6, 'kalt': -1.5, 'frostfrei': ['01-04', '12-29'], 'spaet': '01-20', 'heiss': 62, 'regen': [75, 55, 45, 32, 16, 5, 4, 12, 50, 85, 80, 85], 'sonne': [4.9, 5.7, 6.8, 7.9, 9.4, 10.6, 11.2, 10.3, 8.3, 6.9, 5.6, 4.7], 'geschaetzt': False}
ORT = {'sizilien': {'lat': 37.06, 'lon': 15.25, 'land': 'IT', 'hoehe': 40, 'zeitzone': 'Europe/Rome'}}
HILF = r"""window.SU = { L: [], O: { month: 6 },
  neu() { GP3D.sync(SU.L, SU.O); GPHOLZ.jetzt(); GP3D.sync(SU.L, SU.O); },
  setze(L, monat) { SU.L = L.map(([id, x, y, age], i) => ({ p: GPLAN.data.db.byId.get(id), x, y, age, seed: 'k' + id, vis: true, picked: false })); SU.O = { month: monat }; SU.neu(); return SU.L.map(e => { const s = GPLAN.M.sizeAt(e.p, e.age, e.seed); return [s.h, s.w]; }); },
  blick(p, z, f) { const g = (a, b) => { const q = KERN.ground(a, b); return Number.isFinite(q) ? q : 0; }, dx = z[0] - p[0], dy = z[1] - p[1], e = g(p[0], p[1]) + p[2], t = g(z[0], z[1]) + z[2];
    GAME.view(p[0], p[1], e, (Math.atan2(dx, dy) * 180) / Math.PI, (Math.atan2(t - e, Math.hypot(dx, dy)) * 180) / Math.PI, f); return 0; },
  bild(q) { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', q || 0.9); },
  tris() { const R = GAME.R; R.info.autoReset = false; R.info.reset(); GAME.shot(); const o = [R.info.render.calls, R.info.render.triangles, R.info.programs.length]; R.info.autoReset = true; return o; } };
GP3D.neu = SU.neu; 0"""


def feld(r, wo):
    """an open field instead of the example: 90 × 90 m, no house, no tree"""
    q = r.fetch(); p = q.json(); p['name'] = 'Feld bei Syrakus'; p['grenze'] = [[-45, -45], [45, -45], [45, 45], [-45, 45]]; p['bestand'] = []; p['umgebung'] = {'radius': 120, 'haeuser': [], 'baeume': [], 'wege': [], 'flaechen': [], 'linien': []}
    if wo: p['ort'] = ORT[wo]; p['klima'] = SYRAKUS; p['boden'] = {'art': 'lehm', 'ph': 7.8, 'kalk': True}
    r.fulfill(response=q, body=json.dumps(p))


def garten(b, wo='sizilien', leer=True, w=960, h=640, tier='mittel'):
    ctx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True); ctx.add_init_script("try { for (const k of ['pav-tier', 'gp-beispiel-eben-tier']) localStorage.setItem(k, '%s'); } catch (e) {}" % tier)
    ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    if leer: ctx.route('**/beispiele/eben.json', lambda r: feld(r, wo))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='commit')
    pg.wait_for_function('window.PAV_LOADED && window.GG && GG.on', timeout=300000, polling=300); pg.evaluate("window.ANKUNFT && ANKUNFT.zu && ANKUNFT.zu(); GPLAN.loadData(); 0"); pg.wait_for_function('GPLAN.data.db', timeout=150000, polling=300)
    return pg


def jahr(pg, m):
    pg.evaluate(f"window.LAUBJAHR && LAUBJAHR.setze({TAG[m]}); window.BEWUCHS && BEWUCHS.set && BEWUCHS.set({{ doy: {174 if m in (6, 7) else TAG[m]} }}); 0")
    for _ in range(4): pg.evaluate('GAME.step(0.05); 0')
    lib.settle_light(pg, 20)


def knips(pg, name, q=0.9):
    d = pg.evaluate(f'SU.bild({q})'); d = base64.b64decode(d.split(',', 1)[1]); open(os.path.join(OUT, name + '.jpg'), 'wb').write(d); print('shot', name, len(d), flush=True); return d


with lib.browser() as b:
    if 'regal' in TEILE:
        KARTEN = "[...document.querySelectorAll('#ggbib .gg-card')].filter(k => k.offsetParent)"
        def regal(pg, gruppe):
            pg.locator('#ggbib .gg-regale [data-fach=pflanzen]').first.dispatch_event('click'); pg.wait_for_function("!!document.querySelector('#ggbib h5[data-gruppe], #ggbib [data-gruppe]')", timeout=60000, polling=300)
            pg.locator(f'#ggbib .gg-liste [data-gruppe="{gruppe}"]').first.dispatch_event('click'); pg.wait_for_timeout(1500); pg.wait_for_function(KARTEN + '.length > 3', timeout=60000, polling=300)
            return pg.evaluate(KARTEN + ".map(k => [(k.querySelector('b') || {}).textContent || '', (k.querySelector('.gp-pa') || {}).textContent || ''])")
        for wo in ('sizilien', ''):
            pg = garten(b, wo or None, leer=bool(wo), w=1280, h=631, tier='schnell'); E = pg.evaluate; SUED = E("GPLAN.data.db.list.filter(p => STANDORT.sued(p) && !/^(feige|lavendel|rosmarin|salbei|thymian|oregano|basilikum|wein-|maulbeere|garteneibisch|aprikose|pfirsich|nektarine|tomate|paprika|zucchini)/.test(p.id)).map(p => p.id)") if E('!!window.STANDORT') else E("GPLAN.data.db.list.slice(-12).map(p => p.id)")
            gr = E("[...document.querySelectorAll('#ggbib .gg-liste [data-gruppe]')].map(e => e.dataset.gruppe)"); print('groups', gr, 'south', len(SUED), flush=True)
            pg.locator('#ggbib .gg-regale [data-fach=pflanzen]').first.dispatch_event('click'); pg.wait_for_timeout(1500); gr = E("[...new Set([...document.querySelectorAll('#ggbib .gg-liste [data-gruppe]')].map(e => e.dataset.gruppe))]"); print('groups', gr, flush=True)
            lib.page_shot(pg, OUT, 'regal_' + (wo or 'berlin'))
            for g in [q for q in gr if any(t in q for t in ('Bäume', 'Obst', 'Strä', 'Klett'))][:4]:
                K = regal(pg, g); print(wo or 'berlin', g, K[:14], flush=True); lib.page_shot(pg, OUT, f"regal_{wo or 'berlin'}_{g.split()[0].strip(',')}")
                if wo: ck(f'sizilien, {g}: what suits comes first', bool(K) and K[0][1] in ('passt', ''), K[:6])
                pg.locator(f'#ggbib .gg-liste [data-gruppe="{g}"]').first.dispatch_event('click'); pg.wait_for_timeout(600)
            for wort, name in (('ulivo', 'Olivenbaum'), ('fico d\'India', 'Feigenkaktus'), ('limone', 'Zitronenbaum')):
                E(f"GG.bibliothek.suche({json.dumps(wort)})"); pg.wait_for_timeout(900); K = E(KARTEN + ".map(k => (k.querySelector('b') || {}).textContent)"); ck(f'{wo or "berlin"}: who looks for „{wort}“ finds {name}', name in K[:3], K[:5])
            E("GG.bibliothek.suche('')"); pg.context.close()
    if 'reihe' in TEILE:
        pg = garten(b); E = pg.evaluate; E(HILF); J = lambda q: json.loads(E('JSON.stringify(' + q + ')') or 'null')
        E("GGANSICHT.geh('fuss', { sofort: true, x: 0, y: -30 }); document.body.classList.add('nur-bild'); 0"); lib.settle_light(pg, 20)
        E("SU.setze([['apfel-rebella', 0, 0, 15], ['hasel', 5, 0, 12]], 6); SU.blick([0, -18, 1.6], [0, 0, 2], 50); 0"); E('for (let k = 0; k < 6; k++) GAME.step(0.05); 0'); vor = J('SU.tris()')
        ALLE = NUR or J("GPLAN.data.db.list.slice(-12).map(p => p.id)"); hoch = J(f"{json.dumps(ALLE)}.map(id => GPLAN.M.finalSize(GPLAN.data.db.byId.get(id)).h)")
        # the tall ones behind, each as far from the next as it grows wide
        R = {0: [], 1: [], 2: []}
        for i, h in sorted(zip(ALLE, hoch), key=lambda q: -q[1]): R[0 if h > 8 else 1 if h > 4 else 2].append(i)
        L = []
        for r, ids in R.items():
            br = [max(2.4, J(f"GPLAN.M.sizeAt(GPLAN.data.db.byId.get('{i}'), {ALTER.get(i, 15)}).w") + 1.2) for i in ids]; x = -sum(br) / 2
            for i, w in zip(ids, br): L.append([i, round(x + w / 2, 2), (14, 3, -5)[r], ALTER.get(i, 15)]); x += w
        for m in (6, 1, 2):
            jahr(pg, m); E(f'SU.setze({json.dumps(L)}, {m}); 0')
            for name, p, z, f in (('auge', [0, -21, 1.6], [0, 4, 3.6], 62), ('15m', [0, -30, 15], [0, 4, 1], 55), ('oben', [0, 1, 46], [0, 4, 0], 50), ('links', [-17, -15, 1.6], [-6, 6, 3], 62), ('rechts', [17, -15, 1.6], [6, 6, 3], 62)):
                E('SU.blick(%s, %s, %s); for (let k = 0; k < 24; k++) GAME.step(0.05); 0' % (json.dumps(p), json.dumps(z), f)); knips(pg, f'reihe_{m}_{name}')
            if m == 6: E('SU.blick([0, -21, 1.6], [0, 4, 3.6], 62); for (let k = 0; k < 6; k++) GAME.step(0.05); 0'); nach = J('SU.tris()'); print('calls, triangles, programs', vor, nach, flush=True)
        z = J('GPHOLZ.zustand()'); print(json.dumps(z), flush=True); ck('all of them are drawn', sum(q['n'] for q in z['saetze'].values()) == len(L), z); ck('no shader program more', nach[2] <= vor[2] + 1, [vor, nach]); ck('a phone can draw them: fewer than 260,000 triangles for the whole collection', nach[1] - vor[1] < 260000, [vor, nach]); pg.context.close()
    if 'nah' in TEILE or 'karten' in TEILE:
        pg = garten(b, w=620, h=465); E = pg.evaluate; E(HILF); J = lambda q: json.loads(E('JSON.stringify(' + q + ')') or 'null')
        E("GGANSICHT.geh('fuss', { sofort: true, x: 0, y: -12 }); document.body.classList.add('nur-bild'); 0"); lib.settle_light(pg, 20); ALLE = NUR or J("GPLAN.data.db.list.slice(-12).map(p => p.id)")
        runde = {}
        for i in ALLE: runde.setdefault(MONAT.get(i, 6), []).append(i)
        for m in sorted(runde):
            jahr(pg, m)
            for i in runde[m]:
                (h, w), = J(f"SU.setze([['{i}', 0, 0, {ALTER.get(i, 15)}]], {m})"); t = math.tan(math.radians(23)); d = max(1.5, max(h / 2, w / 2 * 0.825) / (0.84 * t) + w * 0.25)
                def auf(d, auge, ziel, f=46, n=30): E(f'SU.blick([{-d * 0.5}, {-d * 0.866}, {auge}], [0, 0, {ziel}], {f}); for (let k = 0; k < {n}; k++) GAME.step(0.05); 0')
                if 'karten' in TEILE:
                    from PIL import Image
                    auf(d, min(1.6, 0.5 + h * 0.42), h * 0.47); im = Image.open(io.BytesIO(knips(pg, 'gross_' + i, 0.94))).convert('RGB').resize((400, 300), Image.LANCZOS); q = 88
                    while True:
                        s = io.BytesIO(); im.save(s, 'JPEG', quality=q, optimize=True, progressive=True, subsampling='4:2:0')
                        if len(s.getvalue()) <= 26000 or q <= 44: break
                        q -= 3
                    open(os.path.join(OUT, f'karte_{i}.jpg'), 'wb').write(s.getvalue())
                if 'nah' in TEILE:
                    auf(max(1.6, w * 0.5 + 1.6), 1.6, min(1.5, h * 0.5), 60); knips(pg, 'nah_' + i); auf(45, 1.6, h * 0.45, max(6, math.degrees(2 * math.atan(h * 0.62 / 45)))); knips(pg, 'fern45_' + i); auf(130, 1.6, h * 0.45, max(3, math.degrees(2 * math.atan(h * 0.62 / 130)))); knips(pg, 'fern130_' + i)
        pg.context.close()
    ck.errors(errs, ['404'])
ck.done()

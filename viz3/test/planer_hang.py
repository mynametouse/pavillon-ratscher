# gardens for steep and for large plots in the 3D garden (F17, package 5), on invented plots of the test field (extra/entwurf/gelaende.mjs, as packets by tools/planer/abnahme_orte.mjs)
#   hang    800 m² that fall by 25 %: three themes are laid one after the other – the piece the garden is about is there, no adviser warns, and one comes in where one sees it
#   wiese   3000 m² across a slope: from above a meadow is told from the lawn and from the ways mown through it (garden/boden_echt.js, SITE.wieseHoch)
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_hang[:hang,wiese]
import sys, os, io, json, base64, subprocess
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import lib
from planer_bild import bild as foto
from PIL import Image, ImageChops, ImageStat
port = sys.argv[1]
ARG = lib.parts(['hang', 'wiese'])
OUT = lib.out('planer_hang'); ck = lib.Checks('planer_hang'); errs = []
WARNT = "[...GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.k + ': ' + w.text), ...GPLAN.warnings.filter(w => w.level === 'warn').map(w => w.key + ': ' + w.text)]"
HAUPT = {'familiengarten': 'feuerplatz', 'haengematte': 'haengematte', 'tafelgarten': 'kaffeetafel'}
# what the map of the ground says inside the meadows and on what is mown: the mean of tall and of dry-to-damp, each where only one of them lies and a hand's breadth from any edge
BODEN = """() => { const K = window.SITE_KLASSE.filter(q => q.r.P).map(q => ({ k: q.k & 31, P: q.r.P })), S = { wiese: [], gemaeht: [] }, G = GRUNDSTUECK.grenze, X = G.map(p => p[0]), Y = G.map(p => p[1]);
  for (let x = Math.min(...X); x < Math.max(...X); x += .7) for (let y = Math.min(...Y); y < Math.max(...Y); y += .7) { let q = null, rand = false;
    for (const k of K) { const d = GBFORM.abstand(k.P, x, y); if (Math.abs(d) < .3) rand = true; if (d > 0) q = k; } if (q && !rand) { const m = BODENECHT.an(x, y); if (m) S[q.k === 31 ? 'wiese' : 'gemaeht'].push(m); } }
  const mittel = (L, c) => Math.round((100 * L.reduce((s, m) => s + m[c], 0)) / (L.length || 1)) / 100; return Object.fromEntries(Object.entries(S).map(([n, L]) => [n, { n: L.length, hoch: mittel(L, 2), feucht: mittel(L, 3) }])); }"""
def paket(ort):
    return subprocess.run(['node', '--no-warnings', 'tools/planer/abnahme_orte.mjs', ort], cwd=os.path.join(HIER, '..', '..'), capture_output=True, text=True, check=True).stdout
with lib.browser() as b:
    def seite(ort):
        ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); P = paket(ort)
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=P, content_type='application/json'))
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='load')
        pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.ENTEIN && ENTEIN.stand.plaetze.length", timeout=200000); return ctx, pg
    def warte(pg, js, s=150):
        try: pg.wait_for_function(js, timeout=s * 1000, polling=300); return True
        except Exception: return False
    # (a garden that is not drawn yet is laid as soon as it is: one waits for the garden, not for the answer)
    def lege(pg, idee):
        pg.evaluate('id => { ENTEIN.zeige(id); }', idee)
        return warte(pg, f"ENTEIN.stand.gezeigt === '{idee}' && !GGIDEEN.laeuft && !ENTEIN.stand.wird && GBAU.state.items.length > 5 && !(window.GB3D && GB3D.steigt())", 180)
    if 'hang' in ARG:
        ctx, pg = seite('hang800-ab25'); E = pg.evaluate
        for idee, ecke in HAUPT.items():
            ok = lege(pg, idee); pg.wait_for_timeout(1200); w = E(WARNT); ck(f'{idee}: laid on the slope, and no adviser warns', ok and not w, ' | '.join(w)[:400])
            r = E("""async st => { const i = await GGFERTIG.idee(GGFERTIG.stand.gezeigt), P = i.items.filter(q => q.st === st), p = GGFERTIG.platz(0); if (!P.length || !p) return { da: P.length, p };
                       const m = [0, 1].map(k => P.reduce((s, q) => s + (k ? q.y : q.x), 0) / P.length), d = Math.hypot(m[0] - p.x, m[1] - p.y), a = (Math.atan2(m[0] - p.x, m[1] - p.y) * 180) / Math.PI, w = Math.abs(((a - p.yaw + 540) % 360) - 180);
                       return { da: P.length, d: Math.round(d * 10) / 10, winkel: Math.round(w), auf: Math.round((KERN.ground(...m) - KERN.ground(p.x, p.y)) * 100) / 100 }; }""", 'ent-ecke-' + ecke)
            ck(f'{idee}: what the garden is about is there, one sees it on coming in, and does not stand far below it', r.get('da', 0) > 0 and r.get('winkel', 180) < 40 and r.get('d', 99) < 16 and r.get('auf', 9) < 1.2, json.dumps(r)); foto(pg, OUT, f'hang-{idee}')
        ctx.close()
    if 'wiese' in ARG:
        ctx, pg = seite('hang3000-quer20'); E = pg.evaluate
        ck('a large garden is laid across the slope', lege(pg, 'regengarten')); ruhig = lambda: warte(pg, '!BODENECHT.jetzt().offen', 60); ruhig(); r = E(BODEN)
        ck('the map of the ground knows the meadows: tall and dry, and what is mown is lawn', r['wiese']['n'] > 300 and r['gemaeht']['n'] > 30 and r['wiese']['hoch'] > r['gemaeht']['hoch'] + 0.1 and r['wiese']['feucht'] < r['gemaeht']['feucht'] - 0.2, json.dumps(r))
        # from above: the same picture with the meadows as they were (the lawn's green), nothing else differs
        def oben(wie):
            E("s => { window.FREEZE = false; SITE.wieseHoch = s; BODENECHT.neu(0.01); }", wie); pg.wait_for_timeout(400); ruhig(); pg.wait_for_timeout(300)
            d = E("""() => { window.FREEZE = true; const P = GRUNDSTUECK.grenze, X = P.map(p => p[0]), Y = P.map(p => p[1]), x = (Math.min(...X) + Math.max(...X)) / 2, y = (Math.min(...Y) + Math.max(...Y)) / 2;
                       if (window.AVATAR && AVATAR.fig) AVATAR.fig.g.visible = false; GAME.setView3(false, true, true); GAME.view(x, y, KERN.ground(x, y) + 75, 0, -89.9, 50); GAME.shot(); GAME.shot();
                       return [document.querySelector('#stage canvas').toDataURL('image/png'), P.map(q => { const v = new THREE.Vector3(q[0], KERN.ground(...q), -q[1]).project(GAME.cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; })]; }""")
            b = Image.open(io.BytesIO(base64.b64decode(d[0].split(',')[1]))).convert('RGB'); return b, [round(f(q[i] for q in d[1]) * b.size[i]) for f in (min, max) for i in (0, 1)]
        # (with the figure's own eyes: behind it the camera was still on its way from the first picture to the second. The first one only sets the shadows, and beside the plot both have to be alike)
        oben(0); (vor, k0), (nach, k1) = oben(0), oben(1); rand = [x.crop((0, 0, x.width // 8, x.height)) for x in (vor, nach)]; anders = ImageStat.Stat(ImageChops.difference(*rand).convert('L')).mean[0]
        ck('both pictures are taken from the same place', k0 == k1 and anders < 1.5, f'the plot at {k0} and {k1}, {anders:.2f} beside it')
        vor, nach = vor.crop(k1), nach.crop(k1)
        D = ImageChops.difference(vor, nach).convert('L').point(lambda v: 255 if v > 8 else 0); teil = ImageStat.Stat(D).mean[0] / 255
        m = [[round(v) for v in ImageStat.Stat(x, D).mean] for x in (vor, nach)]; w = nach.width; T = Image.new('RGB', (2 * w, nach.height)); T.paste(vor, (0, 0)); T.paste(nach, (w, 0)); T.save(os.path.join(OUT, 'wiese-von-oben.jpg'), quality=88)
        ck('from above one tells the meadow from the lawn: lighter and yellower', teil > 0.25 and m[1][0] > m[0][0] + 10 and m[1][0] - m[0][0] > m[1][2] - m[0][2], f'{round(100 * teil)} % of the plot, {m[0]} to {m[1]}'); ctx.close()
    ck.errors(errs, ['404'])
ck.done()

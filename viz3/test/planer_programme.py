# planer/grafik: every shader program the gardens make on a computer with a graphics card, for the check on Windows (docs/planer/grafik.md, tools/planer/grafikpruefung/windows.py)
#   python3 viz3/test/run.py --serve planer_programme          → out/planer_programme/programme.json.gz: [[name, vertex text, fragment text], …], each once
#   one or two gardens only: planer_programme:hang,einfach (planer.yml shares them between two machines)
import sys, os, json, gzip, time
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HIER, os.path.join(HIER, '..', '..', 'tools', 'planer')]
import lib, glsl
port = int(sys.argv[1]); ORTE = lib.parts(['eben', 'hang', 'l-form', 'einfach']); ck = lib.Checks('planer_programme'); P = {}
# (a garden of the shelf in its place, card by card; then the hours of a day and a walk)
KARTE = """n => { const k = [...document.querySelectorAll('.gg-card img[src^="blob:"]')].map(i => i.closest('.gg-card'))[n]; if (!k) return ''; const q = k.querySelector('button') || k; q.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); q.click(); return k.querySelector('b').textContent; }"""
SCHAU = """async () => { const S = async f => { f(); GAME.shot(); await new Promise(r => setTimeout(r, 40)); }; for (const m of Object.keys(GAME.MODES)) await S(() => GAME.setMode(m)); GAME.setMode('auto');
  for (const [x, y, z, a, n] of [[0, -40, 1.7, 180, -5], [0, 0, 70, 180, -89], [25, 25, 9, 45, -20], [-12, 4, 1.7, 90, -8]]) await S(() => GAME.view(x, y, z + KERN.terrain(x, y), a, n, 60)); return GLSL.length; }"""
# (then guests, docs/planer/gaeste.md: each party at an hour when all it has stands there – table, grill, fire, lights, tents, the sheet, balloons, snow, a shower, their cars – seen from near and far)
FESTE = {'eben': [['geburtstag', 12, 1300], ['film', 8, 1360], ['nacht', 12, 1395]], 'hang': [['gluehwein', 8, 1075], ['kinder', 8, 950]], 'l-form': [['grill', 8, 1130, True]], 'einfach': [['nacht', 8, 1395]]}
FEST = """async ([fest, n, min, regen]) => { const W = t => new Promise(r => setTimeout(r, t)), G = GGGAESTE; G.S.schauer = !!regen; if (!G.lade(fest, n, { still: true })) return 'nobody comes';
  const F = G.S.F, bis = async (f, k) => { for (let i = 0; i < k && !f(); i++) { GAME.step(0.0001); await W(50); } return f(); }; if (!await bis(() => GGGAFIG.S.da >= F.G.length, 1200)) return 'no figures';
  F.wirt = null; GBGAESTE.durch(F, min); F.E.length = 0; for (let i = 0; i < 4; i++) GAME.step(0.05); const A = F.autos.filter(a => !a.rad && a.zust === 'steht');
  if (!await bis(() => A.every(a => window.VKMOD && VKMOD.ready(a.typ)), 800)) return 'no cars'; const [mx, my] = G.S.P0.mi, p = A[0] ? [A[0].x, A[0].y] : [mx, my];
  for (const [x, y, d, z, az] of [[mx, my, 7, 2.2, 40], [mx, my, 2.5, 1.6, 220], [mx, my, 28, 14, 40], [p[0], p[1], 3.2, 1.5, 220], [p[0], p[1], 14, 4, 40]]) {
    const r = az * Math.PI / 180, u = x + Math.sin(r) * d, v = y + Math.cos(r) * d; GAME.view(u, v, z + KERN.ground(u, v), az + 180, -Math.atan2(z - 1, d) * 57.3, 60); for (let i = 0; i < 2; i++) GAME.step(0.05); GAME.shot(); await W(40); }
  return GLSL.length; }"""
with lib.browser() as b:
    for ort in ORTE:
        errs = []; t0 = time.time(); pg = lib.page(b, 1280, 440, errs, tier='hoch'); pg.add_init_script(glsl.LAUSCHER); q = 'beispiel=eben&einfach' if ort == 'einfach' else f'beispiel={ort}'
        pg.goto(f'http://localhost:{port}/planer/garten.html?{q}&gg&novoegel'); pg.wait_for_function('window.PAV_LOADED', timeout=300000, polling=500)
        pg.evaluate('window.FREEZE = true'); pg.wait_for_function('window.DETAIL && DETAIL.ready', timeout=150000, polling=500); t1 = time.time()  # (its picture stands still: drawn without a graphics card in the best quality, it would take all the time there is)
        n = [pg.evaluate(SCHAU)]; namen = []
        pg.wait_for_function('window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft', timeout=120000, polling=300)
        for k in {'eben': [0, 2, 4], 'hang': [1, 3], 'l-form': [5], 'einfach': [2]}.get(ort, [0]):
            w = pg.evaluate(KARTE, k)
            if not w: continue
            pg.wait_for_function('!GGIDEEN.laeuft && !ENTEIN.stand.wird && ENTEIN.stand.gezeigt && GBAU.state.items.length > 8 && !(window.GB3D && GB3D.steigt())', timeout=120000, polling=300); pg.wait_for_timeout(1200); namen.append(w); n.append(pg.evaluate(SCHAU))
        feste = [pg.evaluate(FEST, f) for f in FESTE.get(ort, [])]; ck(f'{ort}: guests come, with all they bring', all(isinstance(k, int) for k in feste), str(feste))
        for v, f in pg.evaluate('GLSL.map(p => [p.v, p.f])'):
            if v and f and (v, f) not in P: P[(v, f)] = f"{len(P)} {ort}{' ground' if 'vec4 gPaint' in f else ''}"
        ck(f'{ort}: its programs are collected', n[-1] > 40 and not [e for e in errs if 'Shader' in e], f"{n} {namen}, {len(P)} in all, {t1 - t0:.0f} + {time.time() - t1:.0f} s; {errs[:2]}"); pg.context.close()
aus = os.path.join(lib.out('planer_programme'), 'programme.json.gz'); gzip.open(aus, 'wb', 9).write(json.dumps([[w, v, f] for (v, f), w in P.items()]).encode()); print(len(P), 'programs →', aus, os.path.getsize(aus)); ck.done()

# planer/grafik: every shader program the gardens make on a computer with a graphics card, for the check on Windows (docs/planer/grafik.md, tools/planer/grafikpruefung/windows.py)
#   python3 viz3/test/run.py --serve planer_programme          → out/planer_programme/programme.json.gz: [[name, vertex text, fragment text], …], each once
#   one or two gardens only: planer_programme:hang,ratscher
import sys, os, json, gzip, time
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HIER, os.path.join(HIER, '..', '..', 'tools', 'planer')]
import lib, glsl
port = int(sys.argv[1]); ORTE = sys.argv[2:] or ['eben', 'hang', 'l-form', 'einfach']; ck = lib.Checks('planer_programme'); P = {}
# (a garden of the shelf in its place, card by card; then the hours of a day and a walk)
KARTE = """n => { const k = [...document.querySelectorAll('.gg-card img[src^="blob:"]')].map(i => i.closest('.gg-card'))[n]; if (!k) return ''; const q = k.querySelector('button') || k; q.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); q.click(); return k.querySelector('b').textContent; }"""
SCHAU = """async () => { const S = async f => { f(); GAME.shot(); await new Promise(r => setTimeout(r, 40)); }; for (const m of Object.keys(GAME.MODES)) await S(() => GAME.setMode(m)); GAME.setMode('auto');
  for (const [x, y, z, a, n] of [[0, -40, 1.7, 180, -5], [0, 0, 70, 180, -89], [25, 25, 9, 45, -20], [-12, 4, 1.7, 90, -8]]) await S(() => GAME.view(x, y, z + KERN.terrain(x, y), a * Math.PI / 180, n * Math.PI / 180, 60)); return GLSL.length; }"""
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
        for v, f in pg.evaluate('GLSL.map(p => [p.v, p.f])'):
            if v and f and (v, f) not in P: P[(v, f)] = f"{len(P)} {ort}{' ground' if 'vec4 gPaint' in f else ''}"
        ck(f'{ort}: its programs are collected', n[-1] > 40 and not [e for e in errs if 'Shader' in e], f"{n} {namen}, {len(P)} in all, {t1 - t0:.0f} + {time.time() - t1:.0f} s; {errs[:2]}"); pg.context.close()
aus = os.path.join(lib.out('planer_programme'), 'programme.json.gz'); gzip.open(aus, 'wb', 9).write(json.dumps([[w, v, f] for (v, f), w in P.items()]).encode()); print(len(P), 'programs →', aus, os.path.getsize(aus)); ck.done()

# natur-baeume: what the garden's trees cost in the picture, before and now, on one and the same machine (docs/features/natur-baeume.md).
# The machines of GitHub differ by half in speed, so single times of two runs say nothing. Here one browser draws the published page (before) and this
# build (now) one after the other, the same views in the same light, each view with the garden's trees and without them: the difference is
# what the trees cost.
#   bash tools/browser_lock.sh python3 viz3/test/natur_baeume_zeit.py 9207
# Drawn by a software renderer: not the laptop's milliseconds, but the same picture, pixel for pixel, shader for shader. Prints a table, writes zeit.json.
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
import natur_baeume_ansichten as NBA

port = sys.argv[1]
OUT = lib.out('natur_baeume_zeit')
ck = lib.Checks('natur_baeume_zeit')
MESS = r"""(n => { const R = GAME.R, gl = R.getContext(), px = new Uint8Array(4), t = v => { TREEG.visible = v; R.shadowMap.needsUpdate = false; GAME.shot(); const L = []; for (let i = 0; i < n; i++) { const a = performance.now(); GAME.shot(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); L.push(performance.now() - a); } L.sort((x, y) => x - y); return L[0]; };
  const mit = t(true), ohne = t(false); TREEG.visible = true; return JSON.stringify({ mit: Math.round(mit), ohne: Math.round(ohne) }); })"""
SEITEN = {'vorher': 'https://mynametouse.github.io/pavillon-ratscher/index.html', 'jetzt': f'http://localhost:{port}/index.html'}
NUR = ['norden', 'apfel', 'kirsche', 'hecke', 'vogel', 'vogel_tief']
Z = {}
with lib.browser() as b:
    errs = []
    try:
        for name, url in SEITEN.items():
            pg = lib.page(b, 960, 570, errs, tier='mittel')
            pg.add_init_script(NBA.GPU)
            pg.goto(url + '?gg&lage=echt&bauphase=0&wetter=klar', timeout=300000, wait_until='domcontentloaded')
            pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
            time.sleep(3)
            E = pg.evaluate
            E("window.FREEZE = true")
            NBA.garten(pg)
            NBA.tag(pg, 152, 13)
            for v in NUR:
                NBA.blick(pg, v)
                m = json.loads(E(f"({MESS})(3)"))
                Z.setdefault(v, {})[name] = m
                print('zeit', name, v, json.dumps(m), flush=True)
            pg.close()
        json.dump(Z, open(os.path.join(OUT, 'zeit.json'), 'w'), indent=1)
        # what the trees cost on both pages (picture with them minus picture without), laid on the same rest of the picture: the published page's
        rest = sum(Z[v]['vorher']['ohne'] for v in NUR)
        baum = {n: sum(max(0, Z[v][n]['mit'] - Z[v][n]['ohne']) for v in NUR) for n in ('vorher', 'jetzt')}
        k = (rest + baum['jetzt']) / max(1, rest + baum['vorher'])
        print('note Summe über sechs Blicke: ohne Bäume', rest, 'ms, nur Bäume', json.dumps(baum), 'ganzes Bild', f'{100 * (k - 1):+.0f} %', flush=True)
        ck('every view was measured on both pages', all(len(Z.get(v, {})) == 2 for v in NUR), json.dumps(Z))
        ck('the picture with the garden’s trees is not slower than on the published page (six views together, 10 % for the machine’s own wobble)', k <= 1.10, json.dumps([rest, baum, round(k, 3)]))
    except Exception as ex:
        ck('the run came to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

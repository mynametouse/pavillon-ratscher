# the general garden planner, houses, ground and surroundings out of the open services (viz3/src/grund/daten/, …/planer/probe/daten.html): the whole way in the browser, against
# the made-up place that answers like the services (?ort=muster, daten/muster.js) – no network. The real services: planer_daten_netz.py
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_daten
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_daten'); ck = lib.Checks('planer_daten'); errs = []; fremd = []
with lib.browser() as b:
    pg = b.new_page(viewport={'width': 1280, 'height': 631})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.on('request', lambda r: fremd.append(r.url) if not r.url.startswith((f'http://localhost:{port}/', 'data:', 'blob:')) else None)
    pg.goto(f'http://localhost:{port}/planer/probe/daten.html?ort=muster', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=30000)
    r = pg.evaluate("""(() => { const { paket: p, ergebnis: r, hinweise, fehler } = PROBE; if (fehler) return { fehler };
      const n = {}; for (const d of p.bestand) n[d.typ] = (n[d.typ] || 0) + 1;
      return { n, haeuser: p.umgebung.haeuser.length, dach: p.umgebung.haeuser.map(h => h.dach).sort(), hoehe: p.ort.hoehe, z: Math.max(...p.gelaende.z) - Math.min(...p.gelaende.z), q: p.gelaende.z.length,
        quellen: r.quellen.length, hinweise: [...hinweise, ...r.hinweise], kB: JSON.stringify(p).length / 1000, ms: r.messung.ms }; })()""")
    print('note', json.dumps(r, ensure_ascii=False))
    ck('it came through', 'fehler' not in r, r.get('fehler'))
    ck('two houses, a garden path, a hedge, a fence, three trees on the property', r.get('n') == {'haus': 2, 'baum': 3, 'hecke': 1, 'zaun': 1, 'weg': 1}, r.get('n'))
    ck('seven houses around, each with its kind of roof', r.get('dach') == ['flach', 'krueppelwalm', 'mansard', 'sattel', 'sattel', 'walm', 'zelt'], r.get('dach'))
    # the heights came through the browser's own picture decoder bit by bit: a hill, no spikes
    ck('the ground: 214 m above the sea, 2 to 6 m of slope', abs(r.get('hoehe', 0) - 214) < 0.3 and 200 < r.get('z', 0) < 600, [r.get('hoehe'), r.get('z')])
    ck('four sources, nothing to complain about', r.get('quellen') == 4 and not r.get('hinweise'), r.get('hinweise'))
    farben = pg.evaluate("(() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 400) s.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); return s.size; })()")
    ck('drawn', farben > 25, farben)
    ck('nothing to scroll sideways', pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
    ck('no foreign address asked', not fremd, fremd[:4])
    ck('nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
    pg.screenshot(path=os.path.join(OUT, 'muster.png'))
    ck.errors(errs); ck.done()

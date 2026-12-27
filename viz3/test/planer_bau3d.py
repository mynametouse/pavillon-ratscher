# bau3d (viz3/src/grund/bau/, docs/planer/bau3d.md): what stands on the three invented properties and around them, in three dimensions (…/planer/probe/bau3d.html).
# Each one is drawn without an error, within the budget (150 draw calls, 400 000 triangles, the shadows' pass included), by day and in the evening with lit windows, and the
# year changes it. Pictures: viz3/test/out/planer_bau3d/. One property only: planer_bau3d:hang
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_bau3d
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
nur = sys.argv[2:] or ['eben', 'hang', 'l-form']
OUT = lib.out('planer_bau3d'); ck = lib.Checks('planer_bau3d'); errs = []; fehlt = []
# how much of the canvas is warm light (lamps behind panes), and its mean colour
BILD = """(() => { const c = PROBE.S.R.domElement, z = document.createElement('canvas'); z.width = 320; z.height = 160; const g = z.getContext('2d'); PROBE.S.male(); g.drawImage(c, 0, 0, 320, 160);
  const d = g.getImageData(0, 0, 320, 160).data; let warm = 0, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { if (d[i] > 190 && d[i] > d[i + 2] * 1.35 && d[i + 1] > d[i + 2]) warm++; for (let k = 0; k < 3; k++) m[k] += d[i + k] / (d.length / 4); }
  return { warm, m: m.map(Math.round) }; })()"""
with lib.browser() as b:
    pg = b.new_page(viewport={'width': 1280, 'height': 631})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' or 'unbekannt' in m.text or 'fehlt' in m.text else None)
    pg.on('response', lambda r: fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
    for n in nur:
        pg.goto(f'http://localhost:{port}/planer/probe/bau3d.html?b={n}&still=1&leiste=0', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=90000)
        pg.evaluate('PROBE.S.R.shadowMap.needsUpdate = true'); z = pg.evaluate('PROBE.bild()'); ohne = pg.evaluate('PROBE.bild()')
        print(n, 'with the shadows drawn anew', json.dumps(z), 'without', json.dumps(ohne), 'made in', pg.evaluate('PROBE.ms'), 'ms')
        ck(f'{n}: at most 150 draw calls', z['rufe'] <= 150, z['rufe']); ck(f'{n}: at most 400 000 triangles', z['dreiecke'] <= 400000, z['dreiecke'])
        dinge = pg.evaluate('[...PROBE.B.dinge].map(([k, o]) => [k, o.userData.typ, (o.userData.tueren || []).length])')
        soll = pg.evaluate(f"fetch('../beispiele/{n}.json').then(r => r.json()).then(p => p.bestand.map(d => d.id))")
        ck(f'{n}: every thing of the packet is there', sorted(d[0] for d in dinge) == sorted(soll), json.dumps(dinge))
        ck(f'{n}: houses know their doors', all(d[2] > 0 for d in dinge if d[1] == 'haus'), json.dumps(dinge))
        tag = pg.evaluate(BILD); pg.screenshot(path=os.path.join(OUT, n + '-tag.png'))
        pg.evaluate("(PROBE.stoffe.zeit({ tag: 15 }), 0)"); winter = pg.evaluate(BILD); pg.evaluate("(PROBE.stoffe.zeit({ tag: 172 }), 0)")
        ck(f'{n}: winter looks different', sum(abs(a - c) for a, c in zip(tag['m'], winter['m'])) >= 6, f"{tag['m']} {winter['m']}")
        pg.evaluate("PROBE.S.licht('daemmerung')"); abend = pg.evaluate(BILD); pg.screenshot(path=os.path.join(OUT, n + '-abend.png'))
        ck(f'{n}: in the evening it is darker', sum(abend['m']) < sum(tag['m']), f"{tag['m']} {abend['m']}")
        ck(f'{n}: nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
    ck('nothing is missing', not fehlt, json.dumps(fehlt[:6]))
    ck.errors(errs); ck.done()

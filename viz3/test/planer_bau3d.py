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
# pixels that change when only the depth gets coarser: the big program looks from 0.1 m to 12 km, far away its smallest step is as deep as a window frame
TIEFE = """(() => { const { S } = PROBE, K = S.kamera, G = S.R.getContext(), w = G.drawingBufferWidth, h = G.drawingBufferHeight, alt = [K.near, K.far], r = {};
  const nimm = near => { K.near = near; K.far = 12000; K.updateProjectionMatrix(); S.R.render(S.scene, K); const a = new Uint8Array(w * h * 4); G.readPixels(0, 0, w, h, G.RGBA, G.UNSIGNED_BYTE, a); return a; };
  for (const weit of [180, 300]) { S.blick({ az: 200, el: 22, weit }); const a = nimm(3), b = nimm(0.1); r[weit] = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) r[weit]++; }
  [K.near, K.far] = alt; K.updateProjectionMatrix(); return r; })()"""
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
    # a place the way the open services describe it (made up, without any network): every house of the packet stands there, with the roof it really has
    if len(nur) != 1:
        pg.goto(f'http://localhost:{port}/planer/probe/bau3d.html?ort=muster&still=1&leiste=0', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=90000)
        z = pg.evaluate('PROBE.bild()'); print('muster', json.dumps(z), 'made in', pg.evaluate('PROBE.ms'), 'ms'); pg.screenshot(path=os.path.join(OUT, 'muster.png'))
        ck('a place from the services: at most 150 draw calls, 400 000 triangles', z['rufe'] <= 150 and z['dreiecke'] <= 400000, json.dumps(z))
        H = pg.evaluate("(P => ({ soll: P.bestand.filter(d => d.typ === 'haus').map(d => [d.id, d.first]), flaechen: [...P.bestand, ...P.umgebung.haeuser].filter(d => d.flaechen).length }))(PROBE.paket)")
        ist = pg.evaluate("Object.fromEntries([...PROBE.B.dinge].filter(([, o]) => o.userData.typ === 'haus').map(([k, o]) => [k, new PROBE.THREE.Box3().setFromObject(o).max.y - o.userData.fuss]))")
        ck('… its houses are as high as the services say', H['flaechen'] >= 3 and all(k in ist and f - 0.2 < ist[k] < f + 2.2 for k, f in H['soll']), json.dumps([H, ist]))
        t = pg.evaluate(TIEFE); print('muster, pixels that depend on the depth', json.dumps(t)); ck('… the windows of far houses do not flicker at the depth of the big program', all(v <= 45 for v in t.values()), json.dumps(t))
    ck('nothing is missing', not fehlt, json.dumps(fehlt[:6]))
    ck.errors(errs); ck.done()

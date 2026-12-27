# bau3d (viz3/src/grund/bau/, docs/planer/bau3d.md): squares and palace gardens as the open services really describe them, in three dimensions (…/planer/probe/bau3d.html?ort=…).
# Only on GitHub and only on the branch of this part (the network is open there; nobody else has to knock at the services with every push), or with DATEN_NETZ=1.
# A service that is down is no mistake of ours: that is a notice of the run (gh api …/check-runs/<job>/annotations). The test fails when a packet that came cannot be built.
#   DATEN_NETZ=1 python3 viz3/test/run.py --serve planer_bau3d_netz:weimar,goslar          weimar+: its houses as notices, too, to look at them where the services cannot be reached:
#   base64 of the gzipped packet in pieces, viz3/test/planer_bau3d_netz.py aus <notices.json> puts them together again
import sys, os, json, gzip, base64
if sys.argv[1:2] == ['aus']:
    T = sorted((n['title'], n['message']) for n in json.load(open(sys.argv[2])) if (n['title'] or '').startswith('paket '))
    for o in sorted({t.split()[1] for t, _ in T}): open(o + '.json', 'wb').write(gzip.decompress(base64.b64decode(''.join(m for t, m in T if t.split()[1] == o)))); print(o)
    sys.exit(0)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
if os.environ.get('GITHUB_REF_NAME') != 'planer/bau3d' and not os.environ.get('DATEN_NETZ'):
    print('OK   left out here (only on GitHub, branch planer/bau3d, or with DATEN_NETZ=1)'); print('RESULT planer_bau3d_netz: 1/1 ok'); sys.exit(0)
orte = (sys.argv[2] if len(sys.argv) > 2 else 'weimar,quedlinburg,goslar,bruehl').split(',')
OUT = lib.out('planer_bau3d_netz'); ck = lib.Checks('planer_bau3d_netz'); errs = []
def notiz(titel, text):
    print('note', titel, text[:900], flush=True)
    if not os.environ.get('GITHUB_ACTIONS'): return
    # (run.py keeps what a test prints in a file; a notice has to reach the runner's own output)
    try:
        with open(f'/proc/{os.getppid()}/fd/1', 'w') as f: f.write(f'::notice title={titel}::' + text.replace('%', '%25').replace('\r', ' ').replace('\n', '%0A') + '\n')
    except OSError as e: print('note no notice', e)
# every house by itself: does what was built fit the numbers of the packet (its top between ridge and chimney), are its faces used, how heavy is it
LIES = """(() => { const { B, paket: P, THREE } = PROBE, r = { arten: {}, faelle: [] }, alle = [...P.bestand.filter(d => d.typ === 'haus').map(d => [d, 1]), ...P.umgebung.haeuser.map(d => [d, 0])];
  for (const [d, eigen] of alle) { const k = (d.quelle || '?') + '/' + (d.dach || '-') + (d.flaechen ? '+' : ''); r.arten[k] = (r.arten[k] || 0) + 1;
    if (!eigen) continue; const o = B.dinge.get(d.id); if (!o) { r.faelle.push([d.id, 'fehlt']); continue; }
    const h = new THREE.Box3().setFromObject(o).max.y - o.userData.fuss; if (d.first && !(h > d.first - 0.3 && h < d.first + 2.6)) r.faelle.push([d.id, d.dach, d.first, +h.toFixed(2)]); }
  r.haeuser = alle.length; r.mitFlaechen = alle.filter(([d]) => d.flaechen).length; r.kB = Math.round(JSON.stringify(P).length / 1000); r.ms = PROBE.ms; r.bild = PROBE.bild(); return r; })()"""
with lib.browser() as b:
    # (the test server's page may only speak to itself: bypass_csp lets it ask the services, as the published page does)
    pg = b.new_context(bypass_csp=True, viewport={'width': 1280, 'height': 631}).new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    for o in orte:
        packen = o.endswith('+'); o = o.rstrip('+'); errs.clear(); pg.goto(f'http://localhost:{port}/planer/probe/bau3d.html?ort={o}&still=1&leiste=0&el=32&weit=130', wait_until='load')
        try: pg.wait_for_function('window.PROBE_FERTIG', timeout=150000)
        except Exception: notiz(o, 'nicht fertig in 150 s ' + ' '.join(errs)[:900]); ck(f'{o}: no error of ours', not [e for e in errs if 'bau' in e], ' '.join(errs)[:600]); continue
        r = pg.evaluate(LIES); notiz(o, json.dumps(r, ensure_ascii=False)); pg.screenshot(path=os.path.join(OUT, o + '.png'))
        if packen:
            # what the houses need, nothing else: outlines, faces, heights, the ground
            t = pg.evaluate("(({ version, ort, grenze, gelaende, bestand, umgebung: U }) => JSON.stringify({ version, id: 'ort', ort: { lat: 0, lon: 0, land: ort.land }, grenze, gelaende, bestand: bestand.filter(d => d.typ === 'haus'), umgebung: { haeuser: U.haeuser } }))(PROBE.paket)")
            q = base64.b64encode(gzip.compress(t.encode(), 9)).decode(); S = [q[i:i + 3900] for i in range(0, len(q), 3900)]; print('note packed', len(t), len(q), len(S))
            for i, x in enumerate(S[:9]): notiz(f'paket {o} {i + 1:02d} von {len(S):02d}', x)
        ck(f'{o}: every house of the packet stands there, as high as it is', not r['faelle'], json.dumps(r['faelle'][:12]))
        ck(f'{o}: at most 150 draw calls', r['bild']['rufe'] <= 150, r['bild']['rufe'])
        for az in (25, 115, 295):
            pg.evaluate(f'PROBE.S.blick({{ az: {az}, el: 18, weit: 90 }})'); pg.evaluate('PROBE.bild()'); pg.screenshot(path=os.path.join(OUT, f'{o}-{az}.png'))
ck.done()

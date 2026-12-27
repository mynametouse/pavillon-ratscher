# the general garden planner: the real open services, asked for a park or palace garden in some states (…/planer/probe/daten.html?ort=…). Runs on GitHub, where the network is open.
# A service that is down is no mistake of ours: that is a note (::notice::), the test only fails when what came could not be read or the packet is not sound.
#   python3 viz3/test/run.py --serve planer_daten_netz          all of ORTE: planer_daten_netz:alle          some: planer_daten_netz:th,by
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ALLE = ['bw', 'by', 'be', 'bb', 'hb', 'hh', 'he', 'mv', 'ni', 'nw', 'rp', 'sl', 'sn', 'st', 'sh', 'th']
arg = sys.argv[2] if len(sys.argv) > 2 else 'bb,th,by,nw'
orte = ALLE if arg == 'alle' else [o for o in arg.split(',') if o in ALLE]
OUT = lib.out('planer_daten_netz'); ck = lib.Checks('planer_daten_netz'); errs = []
def notiz(titel, text): print(f'::notice title={titel}::{text}', flush=True)
LIES = """(() => { const P = window.PROBE; if (!P) return { fehler: 'nichts' }; if (P.fehler) return { fehler: P.fehler }; const { paket: p, ergebnis: r, hinweise } = P;
  const n = {}, z = L => (L || []).reduce((o, d) => ((o[d] = (o[d] || 0) + 1), o), {}); for (const d of p.bestand) n[d.typ] = (n[d.typ] || 0) + 1;
  const U = p.umgebung, alle = [...p.bestand.filter(d => d.typ === 'haus'), ...U.haeuser];
  return { bestand: n, haeuser: z(alle.map(h => h.quelle)), dach: z(alle.filter(h => h.quelle === 'lod2').map(h => h.dach)), funktion: z(alle.map(h => h.funktion)), baeume: U.baeume.length, wege: z(U.wege.map(w => w.quelle + ':' + w.art)),
    wasser: z(U.wasser.map(w => w.art)), linien: z(U.linien.map(l => l.quelle + ':' + l.typ)), flaechen: z(U.flaechen.map(f => f.art)), hoehe: p.ort.hoehe, relief: p.gelaende ? Math.max(...p.gelaende.z) - Math.min(...p.gelaende.z) : null,
    adressen: r.adressen.length, quellen: r.quellen.map(q => q.von + ' ' + q.stand), hinweise: [...hinweise, ...r.hinweise], ungueltig: hinweise.length, kB: Math.round(JSON.stringify(p).length / 1000), messung: r.messung }; })()"""
with lib.browser() as b:
    # (the test server's page may only speak to itself: bypass_csp lets it ask the services, as the published page does)
    ctx = b.new_context(bypass_csp=True, viewport={'width': 1280, 'height': 631})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    for o in orte:
        pg.goto(f'http://localhost:{port}/planer/probe/daten.html?ort={o}', wait_until='load')
        try: pg.wait_for_function('window.PROBE_FERTIG', timeout=150000)
        except Exception as e: notiz(o, 'nicht fertig in 150 s'); continue
        r = pg.evaluate(LIES); notiz(o, json.dumps(r, ensure_ascii=False))
        ck(f'{o}: a packet, sound', 'fehler' not in r and not r['ungueltig'], r.get('fehler') or r.get('hinweise'))
        pg.screenshot(path=os.path.join(OUT, o + '.png'))
    ck.errors(errs); ck.done()

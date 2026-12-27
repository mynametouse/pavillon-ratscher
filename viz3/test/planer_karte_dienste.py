# the real services behind the map (docs/planer/karte.md): does every state answer, may the browser read it (CORS), is there a picture on it? Asked is once for a public park in each state.
# Only on GitHub and only on the branch of this part (the chat's machine may not reach them, and nobody else has to knock there with every push); a service that is out is no
# mistake of ours, so this test never fails: it reports as notices of the run (gh api …/check-runs/<job>/annotations). Hesse is left out, its robots.txt wants no machines.
#   KARTE_DIENSTE=1 python3 viz3/test/run.py --serve planer_karte_dienste       by hand, where the net is open
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
if os.environ.get('GITHUB_REF_NAME') != 'planer/karte' and not os.environ.get('KARTE_DIENSTE'):
    print('OK   left out here (only on GitHub, branch planer/karte, or with KARTE_DIENSTE=1)'); print('RESULT planer_karte_dienste: 1/1 ok'); sys.exit(0)
ORTE = {'BW': (49.0157, 8.4043), 'BY': (48.1430, 11.5800), 'BE': (52.5257, 13.2955), 'BB': (52.4030, 13.0375), 'HB': (53.0905, 8.8230), 'HH': (53.5605, 9.9838), 'MV': (53.6220, 11.4187), 'NI': (52.3892, 9.6985),
        'NW': (50.8262, 6.9075), 'RP': (49.7509, 6.6432), 'SL': (49.2300, 6.9900), 'SN': (51.0379, 13.7630), 'ST': (51.8440, 12.4200), 'SH': (54.3290, 10.1440), 'TH': (50.9774, 11.3365)}
JS = """async ([land, lat, lon]) => {
  const { LUFTBILD, FLUR } = PLANER, GEO = PLANER.GRUNDGEO, aus = { land }, t = () => performance.now(), kurz = e => String((e && (e.grund || e.message)) || e).slice(0, 90);
  // as the map shows it: a picture element
  const [x, y] = GEO.kachel(18, lon, lat), adr = LUFTBILD.lagen()[1].adressen(18, Math.floor(x), Math.floor(y)).pop();
  let t0 = t();
  aus.kachel = await new Promise(ok => { const b = new Image(), uhr = setTimeout(() => ok('keine Antwort'), 25000); b.onload = () => (clearTimeout(uhr), ok(b.naturalWidth + ' px')); b.onerror = () => (clearTimeout(uhr), ok('Fehler')); b.src = adr.url; });
  aus.kachelS = +((t() - t0) / 1000).toFixed(1);
  const mass = d => { let n = d.length / 4, s = [0, 0, 0], q = 0; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k]; const m = s.map(v => v / n), h = (m[0] + m[1] + m[2]) / 3; for (let i = 0; i < d.length; i += 4) q += ((d[i] + d[i + 1] + d[i + 2]) / 3 - h) ** 2; return m.map(Math.round).join('/') + ' ±' + Math.round(Math.sqrt(q / n)); };
  for (const infrarot of LUFTBILD.LAND[land].infrarot ? [false, true] : [false]) {
    t0 = t();
    try { const b = await LUFTBILD.bild({ ort: { lat, lon }, kasten: [-40, -40, 40, 40], mProPx: 0.2, infrarot }); aus[infrarot ? 'infrarot' : 'bild'] = (b.land === land ? '' : b.land + '! ') + mass(b.data.data) + ' ' + ((t() - t0) / 1000).toFixed(1) + ' s'; }
    catch (e) { aus[infrarot ? 'infrarot' : 'bild'] = 'FEHLT ' + kurz(e); }
  }
  if (FLUR.LAND[land]) {
    t0 = t();
    const z = PLANER.LAND.zone(land), [e, n] = GEO.utm(lon, lat, z), stopp = new AbortController(), uhr = setTimeout(() => stopp.abort(), 25000);
    try {
      const r = await fetch(FLUR.adresse(land, [e - 120, n - 120, e + 120, n + 120]), { signal: stopp.signal }), text = await r.text();
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + text.slice(0, 60));
      const L = FLUR.lies(text, land), da = L.find(f => FLUR.teilBei(f, lon, lat));
      aus.flur = `${L.length} Stück, ${Math.round(text.length / 1024)} kB, ${((t() - t0) / 1000).toFixed(1)} s; an der Stelle: ${da ? 'ja, Nummer ' + (da.nummer ? 'ja' : 'nein') + ', Fläche ' + (da.flaeche ? 'ja' : 'nein') + ', Ecken ' + da.teile.reduce((s, q) => s + q.aussen.length, 0) : 'nein'}`;
    } catch (e) { aus.flur = 'FEHLT ' + kurz(e); }
    clearTimeout(uhr);
  }
  return aus;
}"""
def sag(titel, zeilen):
    # (run.py keeps what a test prints in a file; a notice has to reach the runner's own output)
    text = f"::notice title={titel}::" + '%0A'.join(z.replace('%', '%25').replace('\r', ' ').replace('\n', ' ') for z in zeilen)
    print('\n'.join(zeilen), flush=True)
    try:
        with open(f'/proc/{os.getppid()}/fd/1', 'w') as f: f.write(text + '\n')
    except OSError as e: print('note no notice', e)
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); pg = ctx.new_page()
    pg.goto(f'http://localhost:{port}/planer/index.html', wait_until='load'); pg.wait_for_timeout(4000)
    grund = pg.evaluate("new Promise(ok => { const b = new Image(); b.onload = () => ok(b.naturalWidth + ' px'); b.onerror = () => ok('Fehler'); b.src = PLANER.LUFTBILD.BASIS.url(17, 70263, 42953); setTimeout(() => ok('keine Antwort'), 20000); })")
    suche = pg.evaluate("PLANER.SUCHE.finde('Schloss Sanssouci, Potsdam').then(L => L.slice(0, 2).map(t => t.name + ' (' + t.dazu + ')').join(' | ') || 'nichts', e => 'FEHLT ' + e.grund)")
    E = pg.evaluate('L => Promise.all(L.map(' + JS + '))', [[k, *v] for k, v in ORTE.items()])
    sag('Karte und Suche', ['Grundkarte: ' + grund, 'Suche: ' + suche])
    sag('Luftbilder der Länder', [f"{e['land']}: Kachel {e['kachel']} {e['kachelS']} s · Pixel {e['bild']}" + (f" · infrarot {e['infrarot']}" if 'infrarot' in e else '') for e in E])
    sag('Flurstücke der Länder', [f"{e['land']}: {e['flur']}" for e in E if 'flur' in e])
    ctx.close()
print('OK   asked'); print('RESULT planer_karte_dienste: 1/1 ok')

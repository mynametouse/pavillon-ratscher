# the real services behind the map (docs/planer/karte.md): does every state answer, may the browser read it (CORS), is there a picture on it? The page probe/karte.html asks once for a
# public park in each state. Only on GitHub and only on the branch of this part (the chat's machine may not reach them, and nobody else has to knock there with every push). A service
# that is out is no mistake of ours, so this test never fails: it reports as a notice of the run (gh api …/check-runs/<job>/annotations). Hesse is left out, its robots.txt wants no
# machines; Hamburg, North Rhine-Westphalia, Saxony-Anhalt, Schleswig-Holstein and Bremen's photo do not answer GitHub's computers (27.12.2026), a browser at home has to tell.
# After that two public places go all the way to step 3, as somebody would: what the maps say about them (trees, protected areas, development plan, soil) stands in the notice, too.
#   KARTE_DIENSTE=1 python3 viz3/test/run.py --serve planer_karte_dienste[:laender | :orte]       by hand, where the net is open
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; nur = sys.argv[2:] or ['laender', 'orte']
# (a park and a square: nobody's garden)
ORTE = [('Berlin, Mauerpark', 52.5430, 13.4022, ('Bebauungsplan 3-64',)), ('Schwerin, Marienplatz', 53.6288, 11.4070, ('Bebauungsplan',))]
if os.environ.get('GITHUB_REF_NAME') != 'planer/karte' and not os.environ.get('KARTE_DIENSTE'):
    print('OK   left out here (only on GitHub, branch planer/karte, or with KARTE_DIENSTE=1)'); print('RESULT planer_karte_dienste: 1/1 ok'); sys.exit(0)
def laender(b):
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, bypass_csp=True); pg = ctx.new_page()
    pg.goto(f'http://localhost:{port}/planer/probe/karte.html?ohne=HE,HH,NW,ST,SH', wait_until='load')
    try: pg.wait_for_function('window.PROBE_FERTIG', timeout=120000)
    except Exception as e: print('note', repr(e)[:200])
    text = pg.evaluate('window.PROBE_ERGEBNIS ? PROBE_ERGEBNIS.text || JSON.stringify(PROBE_ERGEBNIS) : "nichts"')
    pg.screenshot(path=os.path.join(lib.out('planer_karte_dienste'), 'dienste.png'), full_page=True)
    ctx.close(); return text
def ort(b, name, lat, lon, soll):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); pg = ctx.new_page(); t0 = time.time()
    try:
        pg.goto(f'http://localhost:{port}/planer/neu.html#ort={lat},{lon},18.8'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig()', timeout=60000)
        pg.evaluate("o => PLANER.grenze.setze({ P: [[-20, -20], [20, -20], [20, 20], [-20, 20]], zu: true, S: [], hand: true, o })", {'lat': lat, 'lon': lon}); pg.get_by_role('button', name='Das ist mein Grundstück').click()
        pg.wait_for_function('PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=90000)
        try: pg.wait_for_function("s => s.every(w => document.querySelector('.gp-schutz')?.textContent.includes(w))", arg=list(soll), timeout=25000)
        except Exception: pass
        zeilen = pg.locator('.gp-schutz summary').all_inner_texts(); da = all(any(w in z for z in zeilen) for w in soll)
        Q = pg.evaluate("[...new Set((PLANER.S.paket.quellen || []).map(q => q.was))]")
        pg.screenshot(path=os.path.join(lib.out('planer_karte_dienste'), name.split(',')[0].lower() + '.png'))
        return f"{'ja  ' if da else 'NEIN'} {name}: {pg.locator('#tafel').inner_text().split(chr(10))[1:3]} · {zeilen} · Quellen {Q} · {time.time() - t0:.0f} s"
    except Exception as e: return f'NEIN {name}: {str(e)[:200]!r}'
    finally: ctx.close()
with lib.browser() as b:
    text = '\n'.join(([laender(b)] if 'laender' in nur else []) + ([ort(b, *o) for o in ORTE] if 'orte' in nur else []))
print(text, flush=True)
# (run.py keeps what a test prints in a file; a notice has to reach the runner's own output)
try:
    with open(f'/proc/{os.getppid()}/fd/1', 'w') as f: f.write('::notice title=Kartendienste der Länder::' + text.replace('%', '%25').replace('\r', ' ').replace('\n', '%0A') + '\n')
except OSError as e: print('note no notice', e)
print('OK   asked'); print('RESULT planer_karte_dienste: 1/1 ok')

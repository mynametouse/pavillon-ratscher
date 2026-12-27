# the real services behind the map (docs/planer/karte.md): does every state answer, may the browser read it (CORS), is there a picture on it? The page probe/karte.html asks once for a
# public park in each state. Only on GitHub and only on the branch of this part (the chat's machine may not reach them, and nobody else has to knock there with every push). A service
# that is out is no mistake of ours, so this test never fails: it reports as a notice of the run (gh api …/check-runs/<job>/annotations). Hesse is left out, its robots.txt wants no
# machines; Hamburg, North Rhine-Westphalia, Saxony-Anhalt, Schleswig-Holstein and Bremen's photo do not answer GitHub's computers (27.12.2026), a browser at home has to tell.
#   KARTE_DIENSTE=1 python3 viz3/test/run.py --serve planer_karte_dienste       by hand, where the net is open
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
if os.environ.get('GITHUB_REF_NAME') != 'planer/karte' and not os.environ.get('KARTE_DIENSTE'):
    print('OK   left out here (only on GitHub, branch planer/karte, or with KARTE_DIENSTE=1)'); print('RESULT planer_karte_dienste: 1/1 ok'); sys.exit(0)
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, bypass_csp=True); pg = ctx.new_page()
    pg.goto(f'http://localhost:{port}/planer/probe/karte.html?ohne=HE,HH,NW,ST,SH', wait_until='load')
    try: pg.wait_for_function('window.PROBE_FERTIG', timeout=120000)
    except Exception as e: print('note', repr(e)[:200])
    text = pg.evaluate('window.PROBE_ERGEBNIS ? PROBE_ERGEBNIS.text || JSON.stringify(PROBE_ERGEBNIS) : "nichts"')
    pg.screenshot(path=os.path.join(lib.out('planer_karte_dienste'), 'dienste.png'), full_page=True)
    ctx.close()
print(text, flush=True)
# (run.py keeps what a test prints in a file; a notice has to reach the runner's own output)
try:
    with open(f'/proc/{os.getppid()}/fd/1', 'w') as f: f.write('::notice title=Kartendienste der Länder::' + text.replace('%', '%25').replace('\r', ' ').replace('\n', '%0A') + '\n')
except OSError as e: print('note no notice', e)
print('OK   asked'); print('RESULT planer_karte_dienste: 1/1 ok')

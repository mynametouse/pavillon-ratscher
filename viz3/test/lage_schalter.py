# lage (22.12.2026): the switch as a visitor of the site has it. Every other test opens the page on localhost, where nothing given is the garden as it
# was drawn; here the same server answers under another host name: nothing given is the real place, ?lage=alt the drawing. Asked as soon as the page's
# modules ran, without waiting for the whole model (under a minute). The button of the aerial photo: viz3/test/unit/lage.test.mjs.
#   bash tools/browser_lock.sh python3 viz3/test/lage_schalter.py 9131
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from playwright.sync_api import sync_playwright
port = sys.argv[1]
HOST = 'garten.test'
ck = lib.Checks('lage_schalter')
with sync_playwright() as p:
    b = p.chromium.launch(args=lib.ARGS + ['--no-proxy-server', f'--host-resolver-rules=MAP {HOST} 127.0.0.1'])
    errs = []
    for such, an in (('', True), ('?lage=alt', False)):
        pg = lib.page(b, 800, 500, errs)
        pg.goto(f'http://{HOST}:{port}/index.html{such}', timeout=300000, wait_until='domcontentloaded')
        pg.wait_for_function("!!window.LAGE", timeout=300000, polling=500)
        s = json.loads(pg.evaluate("JSON.stringify({ an: LAGE.an, normal: LAGE.normal, host: location.hostname, tor: STREAM.TB })"))
        ck(f'{such or "nothing given"}: {"the real place" if an else "the garden as it was drawn"}', s['an'] is an and s['normal'] is True and s['host'] == HOST, json.dumps(s))
        pg.close()
    b.close(); ck.errors(errs); ck.done()

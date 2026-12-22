# lage (22.12.2026): the switch as a visitor of the site has it. Every other test opens the page on localhost, where nothing given is the garden as it
# was drawn; here the same server answers under another host name: nothing given is the real place, „Alte Lage“ in the aerial photo's panel leads to
# ?lage=alt, „Am echten Platz zeigen“ there back to the address without the parameter, and today's garage stands in both.
#   bash tools/browser_lock.sh python3 viz3/test/lage_schalter.py 9131
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from playwright.sync_api import sync_playwright
port = sys.argv[1]
HOST = 'garten.test'
ck = lib.Checks('lage_schalter')
with sync_playwright() as p:
    b = p.chromium.launch(args=lib.ARGS + ['--no-proxy-server', f'--host-resolver-rules=MAP {HOST} 127.0.0.1'])
    errs = []; pg = lib.page(b, 1280, 760, errs)
    stand = lambda: json.loads(pg.evaluate("JSON.stringify({ an: LAGE.an, normal: LAGE.normal, host: location.hostname, such: location.search, phase: window.PHASE })"))
    # an address has loaded when the modules of this page ran; the panel stands when the garden mode shows the plan with the photo
    def da(bed): pg.wait_for_function(f"window.LAGE && ({bed})", timeout=300000, polling=500)
    def knopf():
        pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded() && document.querySelector('.gg-luft-z [data-luft=lage]')", timeout=600000, polling=1000)
        return pg.evaluate("document.querySelector('.gg-luft-z [data-luft=lage]').textContent.trim()")
    druck = lambda: pg.evaluate("setTimeout(() => document.querySelector('.gg-luft-z [data-luft=lage]').click(), 50); 0")
    try:
        pg.goto(f'http://{HOST}:{port}/index.html?nogeo=1&modus=garten&luftbild', timeout=300000, wait_until='domcontentloaded')
        da('true'); s = stand(); ck('nothing given: the real place', s['an'] and s['normal'] and s['host'] == HOST, json.dumps(s))
        k = knopf(); s = stand(); ck('the panel offers „Alte Lage“, today’s garage stands', k == 'Alte Lage' and s['phase'] == 0, json.dumps([k, s]))
        druck(); da("location.search.includes('lage=')"); s = stand()
        ck('„Alte Lage“: ?lage=alt, the garden as it was drawn', not s['an'] and 'lage=alt' in s['such'] and 'modus=garten' in s['such'], json.dumps(s))
        k = knopf(); s = stand(); ck('there the panel offers „Am echten Platz zeigen“, today’s garage stands', k == 'Am echten Platz zeigen' and s['phase'] == 0, json.dumps([k, s]))
        druck(); da("!location.search.includes('lage=')"); s = stand()
        ck('back: the parameter is gone, the real place', s['an'] and 'lage=' not in s['such'] and 'modus=garten' in s['such'], json.dumps(s))
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
    b.close(); ck.errors(errs); ck.done()

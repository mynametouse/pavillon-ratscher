# entwurf (src/entwurf/entwurf_fenster.js): the window „Vorschläge für dein Grundstück“ in a small page of its own – the engine is not part of Falko's page, the general planner builds it in.
#   liste   the gardens come one after the other, the page stays awake, the best first, nothing scrolls sideways
#   garten  one of them: why everything lies where it lies, a ready-made corner in and out, another version, into the garden
#   fragen  an answer and a sign on the plan change the gardens and are handed on; Escape goes back step by step
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve entwurf_fenster[:liste|garten|fragen]
import sys, os, json, threading, http.server, socketserver, functools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['liste', 'garten', 'fragen']
OUT = lib.out('entwurf_fenster')
ck = lib.Checks('entwurf_fenster')
VIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEITE = '''<!doctype html><html lang="de"><meta charset="utf-8"><title>Entwurf</title><body style="margin:0"><script type="module">
import { ENTFENSTER } from '/src/entwurf/entwurf_fenster.js';
import { ENTMUSTER } from '/src/entwurf/entwurf_muster.js';
window.gelegt = null; window.gemerkt = null; window.zuletzt = performance.now(); window.pause = 0;
(function tick() { const t = performance.now(); window.pause = Math.max(window.pause, t - window.zuletzt); window.zuletzt = t; const q = s => document.querySelectorAll(s).length; window.zwischen ||= !!window.F && !F.S.fertig && q('.entw-k') > 0 && q('.entw-leer') > 0; requestAnimationFrame(tick); })();
window.F = ENTFENSTER.oeffne({ site: ENTMUSTER.ort(new URLSearchParams(location.search).get('ort')), legen: D => (window.gelegt = D.K.id), merke: x => (window.gemerkt = x), zu: () => (window.weg = true), offen: an => (window.ruht = an) });
</script></body></html>'''


class Still(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


srv = Server(('127.0.0.1', 0), functools.partial(Still, directory=VIZ))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/'

with lib.browser() as b:
    errs = []
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); E = pg.evaluate
    pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'favicon' not in m.text else None)
    pg.route('**/entwurf.html*', lambda r: r.fulfill(body=SEITE, content_type='text/html'))
    def auf(ort): pg.goto(URL + 'entwurf.html?ort=' + ort); pg.wait_for_function('window.F', timeout=60000)
    def fertig(): pg.wait_for_function('F.S.fertig', timeout=240000); pg.wait_for_timeout(120)
    ALLE = "document.querySelectorAll('.entw-k').length > 3 && !document.querySelector('.entw-leer')"
    def bild(n): pg.screenshot(path=os.path.join(OUT, n))
    def klick(s): pg.locator(s).first.click(timeout=20000)

    if 'liste' in ARG:
        auf('siedlung'); pg.wait_for_function("document.querySelectorAll('.entw-k').length > 0", timeout=60000)
        pg.wait_for_function(ALLE, timeout=60000); ck('all of them are there before the weaker ones are drawn again', E('F.S.rest === 0')); fertig()
        ck('the first garden is there while the others are still being drawn', E('window.zwischen'))
        r = E("({ n: document.querySelectorAll('.entw-k').length, p: F.S.D.map(d => d.guete.punkte), quer: document.querySelector('.entw-rechts').scrollWidth - document.querySelector('.entw-rechts').clientWidth, pause: Math.round(window.pause), id: [...document.querySelectorAll('.entw-k svg [id]')].map(e => e.id) })")
        ck('at least four gardens, none of them weak', r['n'] >= 4 and min(r['p']) >= 75, json.dumps(r['p'])); ck('nothing sticks out sideways', r['quer'] <= 0, str(r['quer']))
        ck('no two pictures share an id', len(set(r['id'])) == len(r['id']), str(len(r['id']))); ck('the page breathes in between', r['pause'] < 4000, f"{r['pause']} ms"); bild('liste.png')
        auf('stadt'); fertig(); ck('seventy square metres get gardens, too', E("document.querySelectorAll('.entw-k').length") >= 3); bild('stadt.png')
    if 'garten' in ARG:
        auf('siedlung'); fertig(); klick('.entw-k'); pg.wait_for_timeout(200)
        r = E("({ t: document.querySelector('.entw-seite h2').textContent, n: document.querySelectorAll('.entw-w li').length, m: [...document.querySelectorAll('.entw-w li')].filter(e => /\\d/.test(e.textContent)).length })")
        ck('it says why everything lies where it lies, with numbers of this plot', r['n'] >= 6 and r['m'] >= 5, json.dumps(r, ensure_ascii=False)); bild('garten.png')
        klick('[data-e=reiter][data-id=ecken]'); n = E("document.querySelectorAll('[data-e=ecke]').length"); id = E("document.querySelector('[data-e=ecke]').dataset.id"); ck('ready-made corners that fit here', n >= 4, str(n))
        klick('[data-e=ecke]'); pg.wait_for_selector('[data-e=eckeweg]'); ck('one is in: in the plan and in the design', E(f"!!F.S.eins.raum['ecke-{id}']")); bild('ecke.png')
        klick('[data-e=eckeweg]'); pg.wait_for_function("!document.querySelector('[data-e=eckeweg]')"); ck('and out again', E(f"!F.S.eins.raum['ecke-{id}']"))
        vor = E("document.querySelector('.entw-plan svg').innerHTML"); klick('[data-e=anders]'); pg.wait_for_timeout(300); ck('another version is another garden', vor != E("document.querySelector('.entw-plan svg').innerHTML"))
        klick('[data-e=reiter][data-id=zahlen]'); ck('the numbers', E("document.querySelectorAll('.entw-m').length") >= 10); klick('[data-e=legen]'); ck('into the garden', E("gelegt === F.S.eins.K.id"))
    if 'fragen' in ARG:
        auf('siedlung'); fertig(); klick('.entw-k'); klick('[data-e=frage][data-id=haus]'); klick('[data-e=antwort][data-id=sauna]'); fertig()
        ck('an answer changes the garden one is looking at and all the others, and is handed on', E("!!F.S.eins.raum.haeuschen && F.S.D.every(d => d.raum.haeuschen && d.raum.haeuschen.haus.was === 'sauna') && gemerkt.antworten.haus === 'sauna'"))
        klick('[data-e=zeig][data-id=frei]'); r = pg.locator('.entw-plan svg').bounding_box(); pg.mouse.click(r['x'] + r['width'] * 0.5, r['y'] + r['height'] * 0.62); fertig()
        r = E("({ frei: gemerkt.info.frei, da: F.S.eins.flaechen.some(f => f.frei) })"); ck('a click in the plan says where: that stays free', len(r['frei'] or []) == 1 and r['da'], json.dumps(r)); bild('zeigen.png')
        klick('[data-e=zeigweg]'); fertig(); ck('signs can be taken away', E("Object.keys(gemerkt.info).length === 0"))
        pg.keyboard.press('Escape'); ck('Escape: back to all of them', E("document.querySelectorAll('.entw-k').length") >= 4); pg.keyboard.press('Escape'); ck('Escape again: closed', E("window.weg === true && window.ruht === false && !document.querySelector('.entw')"))
    ck('no errors', not errs, ' | '.join(errs[:3]))
ck.done()

"""szene.py: opens the garden of the film in the planner, as it stands on the local site (docs/planer/startseite.md), and guides its camera"""
import contextlib, json, math, os, sys, time
from playwright.sync_api import sync_playwright
from ort import HIER, PAKET, PORT, ROOT
sys.path[:0] = [ROOT + '/tools/planer', ROOT + '/viz3/test']
import bilder  # noqa: E402 (tools/planer/bilder.py: when is a picture ready)
CHROME = os.environ.get('CHROME', '/opt/pw-browsers/chromium')
FERTIG = "PBILD.fertig() && (!window.DN || !DN.active || DN.ready()) && !(window.HOCH && HOCH.S.wartet) && !(window.BILDER && BILDER.offen())"


class Szene:
    def __init__(s, b, w, h):
        s.t0 = time.time(); s.fehlt = []; s.ctx = b.new_context(viewport={'width': w, 'height': h}, locale='de-DE')
        s.ctx.add_init_script("localStorage.setItem('gp-beispiel-film-tier', 'mittel'); Object.defineProperty(navigator, 'webdriver', { get: () => false })"); s.pg = pg = s.ctx.new_page()
        pg.route('**/planer/beispiele/film.json', lambda r: r.fulfill(body=json.dumps(PAKET), content_type='application/json'))
        # the official 3D roofs may be looked at together with their service, not kept (docs/planer/KONZEPT.md): the film does without them, height and roof of the house stand in garten.json
        pg.route('**/gdz_basemapde_3d_gebaeude/**', lambda r: r.abort())
        pg.on('pageerror', lambda e: s.fehlt.append(str(e)[:200])); pg.on('response', lambda r: r.status >= 400 and s.fehlt.append(f'{r.status} {r.url[:100]}'))
        pg.goto(f'http://localhost:{PORT}/planer/garten.html?ansehen&beispiel=film&gg&novoegel&kaskade=an', wait_until='load')
        pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=180000); pg.wait_for_timeout(1200); s.E(bilder.HELP); s.E(bilder.HELP2)
        s.E('window.FREEZE = true'); s.E(open(HIER + '/film.js', encoding='utf8').read())
        # once the film's camera stands somewhere, every picture is taken through it, whatever the planner does with its own
        s.E("""(() => { const c = GAME.cam, alt = c.lookAt.bind(c); let drin = false;
            c.lookAt = (...a) => { if (drin || !FILM.K.an) return alt(...a); drin = true; try { FILM.setz(); } finally { drin = false; } }; })(); 0""")
        s.E("GAME.setView3 && GAME.setView3(false); GGSONNE.jahreszeit('sommer'); GBAU.view('3d'); 0"); s.sag('garden stands')

    def sag(s, *a): print(f'{time.time() - s.t0:6.1f}', *a, flush=True)
    def E(s, js): return s.pg.evaluate(js)
    def J(s, js): return json.loads(s.E(f'JSON.stringify({js})') or 'null')
    def schritte(s, n, dt=.05): s.E(f'(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()')

    def ruhig(s, sek=40):
        """until everything the picture shows is loaded"""
        t = time.time()
        while time.time() - t < sek:
            s.schritte(3)
            if s.E(FERTIG): break
            s.pg.wait_for_timeout(150)
        s.E('window.DN && DN.active && DN.update(true)'); s.schritte(3)

    def uhr(s, h): s.E(f'NSZ.uhr({h}); 0'); s.ruhig()

    def vorlage(s, name, sek=240):
        s.E(f"ENTEIN.zeige('{name}'); 0"); t = time.time()
        while time.time() - t < sek and not s.E(f"ENTEIN.stand.gezeigt === '{name}' && !ENTEIN.stand.wird && !GGIDEEN.laeuft"): s.schritte(2); s.pg.wait_for_timeout(200)
        s.sag('template', name, s.E(f"ENTEIN.stand.gezeigt === '{name}'"))

    @staticmethod
    def blick(p, q, fov, up=None):
        """JavaScript that sets both cameras: the film's, and the planner's own (what is near is drawn finer)"""
        d = [q[i] - p[i] for i in range(3)]; a, b = math.degrees(math.atan2(d[0], d[1])), math.degrees(math.atan2(d[2], math.hypot(d[0], d[1])))
        return f'FILM.kam({list(p)}, {list(q)}, {fov}, {json.dumps(up)}); GAME.view({p[0]}, {p[1]}, {p[2]}, {a}, {b}, {fov});'

    def stell(s, *k): s.E(s.blick(*k) + ' 0')
    def zu(s): s.ctx.close(); print('missing:', list(dict.fromkeys(s.fehlt))[:10])


@contextlib.contextmanager
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME if os.path.exists(CHROME) else None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        try: yield b
        finally: b.close()

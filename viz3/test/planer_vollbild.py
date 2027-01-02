# the whole screen for the garden (src/grund/vollbild/, docs/features/auf-dem-handy.md, rule 20), on the real page of the 3D garden – its program is held back, VOLLBILD alone is put in –, and once with the garden:
#   iphone   Safari on an iPhone, played: no page gets the whole screen there, so a sheet asks for a swipe. The finger is a real one (CDP), Safari's bars are the height of the window: 265 points with
#            them, 375 without. What Safari herself does with a finger: tools/handy/finger/, branches handy/vollbild-<n>
#   echt     a laptop and an Android phone: the real thing, and out of it by a gesture
#   zeichen  the phone's home screen: manifest, icons and the name on every page of the planner but the list of pegs
#   garten   the 3D garden itself on the played iPhone: it fills the screen, a drag turns it and moves nothing else
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_vollbild:iphone,echt,zeichen
import io, json, os, subprocess, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
TEILE = lib.parts(['iphone', 'echt', 'zeichen', 'garten']); OUT = lib.out('planer_vollbild'); ck = lib.Checks('planer_vollbild'); errs = []; W = f'http://localhost:{sys.argv[1]}/planer/'
SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1'
ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'
HANDY = {'is_mobile': True, 'has_touch': True, 'device_scale_factor': 2}
# what an iPhone does not have
OHNE = """for (const k of ['requestFullscreen', 'webkitRequestFullscreen']) delete Element.prototype[k];
for (const k of ['fullscreenEnabled', 'webkitFullscreenEnabled']) Object.defineProperty(Document.prototype, k, { get: () => false, configurable: true });"""
MODUL = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', 'src/grund/vollbild/vollbild.js', '--bundle', '--format=iife', '--charset=utf8', '--log-level=warning'], cwd=os.path.join(lib.ROOT, 'viz3'), capture_output=True, text=True).stdout
STAND = """() => { const s = document.getElementById('stage').getBoundingClientRect(), b = document.getElementById('gpvoll'); return { an: VOLLBILD.an(), art: VOLLBILD.art(), blatt: !!b, satz: b ? b.querySelector('.gv-satz').textContent : '',
  garten: [s.left, s.top, s.width, s.height].map(Math.round), rollt: scrollY, lang: document.scrollingElement.scrollHeight > innerHeight + 50, klasse: document.documentElement.className.replace('gp-laedt', '').trim(), gehoert: window.__gehoert }; }"""
# everything of the sheet in the window, its button large enough for a thumb, nothing of it under something else
PASST = """() => { const K = [...document.querySelectorAll('#gpvoll svg, #gpvoll p, #gpvoll button')].map(e => [e, e.getBoundingClientRect()]), b = document.querySelector('#gpvoll button').getBoundingClientRect();
  return { raus: K.filter(([, r]) => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).map(([e]) => e.className.baseVal ?? (e.className || e.tagName)), b: [b.width, b.height].map(Math.round), oben: document.getElementById('gpvoll').contains(document.elementFromPoint(5, 5)) }; }"""


class Seite:
    """the page of the 3D garden in one browser"""
    def __init__(self, b, ua, b_h, init='', **kw):
        self.ctx = b.new_context(locale='de-DE', viewport={'width': b_h[0], 'height': b_h[1]}, user_agent=ua, **kw); self.pg = self.ctx.new_page(); self.pg.set_default_timeout(30000)
        self.pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300]))
        if init: self.pg.add_init_script(init)
        self.cdp = self.ctx.new_cdp_session(self.pg)
    def auf(self, adresse='garten.html?beispiel=eben', programm=False):
        if not programm: self.pg.route('**/garten-*.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))  # (nothing in it: the page stands there as while it loads)
        self.pg.goto(W + adresse, wait_until='commit'); self.pg.wait_for_selector('#stage', state='attached')
        if not programm: self.pg.add_script_tag(content=MODUL)
        # (the garden mode, which has no head over the garden)
        if not programm: self.pg.evaluate("document.body.dataset.gbmodus = '1'; window.__gehoert = []; VOLLBILD.hoer(v => __gehoert.push(v)); 0")
        return self
    def stand(self): return self.pg.evaluate(STAND)
    def los(self): self.pg.evaluate("window.__sagt = undefined; VOLLBILD.schalte().then(v => (window.__sagt = v)); 0"); self.pg.wait_for_timeout(300)
    def hoehe(self, w, h): self.pg.set_viewport_size({'width': w, 'height': h})
    def finger(self, art, x=0, y=0): self.cdp.send('Input.dispatchTouchEvent', {'type': art, 'touchPoints': [] if art == 'touchEnd' else [{'x': x, 'y': y}]})
    def wisch(self, x, von, nach, weg=None):
        """weg: the bars go while the finger is still down, as in Safari"""
        self.finger('touchStart', x, von)
        for i in range(1, 9):
            self.finger('touchMove', x, von + (nach - von) * i / 8); self.pg.wait_for_timeout(16)
            if weg and i == 5: self.hoehe(*weg)
        self.finger('touchEnd'); self.pg.wait_for_timeout(700)
    def bild(self, was): self.pg.screenshot(path=os.path.join(OUT, was + '.png'))


with lib.browser() as b:
    if 'iphone' in TEILE:
        s = Seite(b, SAFARI, (812, 265), OHNE, **HANDY).auf(); q = s.stand()
        ck('Safari on an iPhone: a swipe can do it, and nothing comes by itself', q['art'] == 'wisch' and not q['an'] and not q['blatt'] and not q['lang'] and q['klasse'] == '', q)
        s.los(); q = s.stand(); p = s.pg.evaluate(PASST); s.bild('blatt_quer')
        ck('asked for it says what to do', q['blatt'] and 'Wisch einmal nach oben' in q['satz'] and 'von Safari' in q['satz'] and q['lang'], q); ck('… all of it on the screen, over everything', not p['raus'] and p['oben'] and p['b'][1] >= 44, p)
        ck('… and the garden stands as it stood', q['garten'] == [0, 0, 812, 265] and not q['gehoert'], q)
        s.wisch(406, 90, 190); q = s.stand(); ck('the wrong way: nothing happens', q['blatt'] and 'einmal' in q['satz'], q)
        s.wisch(406, 215, 95); s.pg.wait_for_timeout(900); q = s.stand(); ck('a swipe that the bars do not follow: once more', q['blatt'] and 'noch einmal' in q['satz'], q)
        s.wisch(406, 215, 95, weg=(812, 375)); q = s.stand(); s.bild('voll')
        ck('the bars are gone: the sheet, too, and the garden has the whole screen', not q['blatt'] and q['an'] and q['garten'] == [0, 0, 812, 375] and q['gehoert'] == [True] and s.pg.evaluate('__sagt') is True, q)
        ck('… the strip at the upper edge that stays Safari’s is known to the styles', s.pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--voll-oben').trim()") == '22px')
        for x, von, nach in ((540, 90, 330), (540, 330, 60)): s.wisch(x, von, nach)
        s.pg.wait_for_timeout(1800); q = s.stand(); ck('a finger on the garden moves no page under it, and the page stands at its beginning', q['an'] and q['rollt'] == 0 and q['lang'] and q['garten'] == [0, 0, 812, 375], q)
        s.hoehe(812, 265); s.pg.wait_for_timeout(500); q = s.stand(); ck('the bars come back (a tap at the upper edge): it is told, and the page is as before', not q['an'] and q['gehoert'] == [True, False] and q['klasse'] == '' and not q['lang'] and q['garten'] == [0, 0, 812, 265], q)
        s.los(); s.pg.tap('#gpvoll button'); s.pg.wait_for_timeout(500); q = s.stand(); ck('„Nicht jetzt“: everything as before, and whoever asked hears no', not q['blatt'] and q['klasse'] == '' and not q['lang'] and s.pg.evaluate('__sagt') is False, q)
        s.los(); s.wisch(406, 215, 95, weg=(812, 375)); s.pg.evaluate("window.__sagt = undefined; VOLLBILD.schalte().then(v => (window.__sagt = v)); 0"); s.pg.wait_for_timeout(60); q = s.stand()
        # (the page is short now: that is what makes Safari bring them back. Here nobody does, so the window is made smaller by hand)
        ck('the button again: the page is short', not q['lang'], q); s.hoehe(812, 265); s.pg.wait_for_timeout(600); q = s.stand(); ck('… and it is as before', not q['an'] and q['klasse'] == '' and s.pg.evaluate('__sagt') is False, q)
        for w, h, was in ((375, 629, 'hoch'), (320, 454, 'klein_hoch'), (568, 210, 'klein_quer'), (667, 320, 'se_quer')):
            s.hoehe(w, h); s.pg.wait_for_timeout(200); s.los(); p = s.pg.evaluate(PASST); s.bild('blatt_' + was); ck(f'{w} × {h}: the sheet fits', not p['raus'] and p['b'][1] >= 44, p); s.pg.tap('#gpvoll button'); s.pg.wait_for_timeout(300)
        s.hoehe(375, 629); s.los(); s.wisch(187, 500, 250, weg=(375, 669)); q = s.stand(); ck('upright it goes as well', q['an'] and q['garten'] == [0, 0, 375, 669], q)
        s.hoehe(812, 265); s.pg.wait_for_timeout(600); q = s.stand(); ck('turned on its side the bars are there again, and it knows', not q['an'] and q['klasse'] == '' and q['garten'] == [0, 0, 812, 265], q); s.ctx.close()
        s = Seite(b, SAFARI, (812, 265), OHNE, **HANDY).auf(); s.los(); s.wisch(406, 215, 95); s.pg.wait_for_timeout(900); s.wisch(406, 215, 95); s.pg.wait_for_timeout(900); q = s.stand(); s.bild('bleiben_stehen'); ck('a browser whose bars stay: it is said', 'bleiben die Leisten' in q['satz'], q); s.ctx.close()
        s = Seite(b, SAFARI.replace(' Version/26.5', '').replace(' Safari/604.1', ''), (812, 265), OHNE, **HANDY).auf(); q = s.stand(); s.los(); ck('inside another app nothing helps: no button, no sheet', q['art'] == '' and not q['an'] and not s.stand()['blatt'] and s.pg.evaluate('__sagt') is False, q); s.ctx.close()
        s = Seite(b, SAFARI.replace(' Version/26.5', '').replace(' Safari/604.1', ''), (812, 375), OHNE + "Object.defineProperty(navigator, 'standalone', { get: () => true });", **HANDY).auf(); q = s.stand(); s.los(); ck('opened from the home screen it is full already', q['art'] == 'app' and q['an'] and not s.stand()['blatt'], q); s.ctx.close()
    if 'echt' in TEILE:
        for wer, ua, gr, kw in (('a laptop', None, (1280, 631), {}), ('an Android phone', ANDROID, (800, 360), HANDY)):
            s = Seite(b, ua, gr, **kw).auf(); s.pg.evaluate("document.body.append(Object.assign(document.createElement('button'), { id: 'probe', textContent: 'Vollbild', style: 'position:fixed;left:20px;top:80px;z-index:99999;width:120px;height:48px', onclick: () => VOLLBILD.schalte().then(v => (window.__sagt = v)) })); 0")
            q = s.stand(); ck(f'{wer}: the real thing', q['art'] == 'api' and not q['an'], q); drueck = s.pg.tap if kw else s.pg.click
            drueck('#probe'); s.pg.wait_for_timeout(700); q = s.stand(); ck(f'{wer}: one tap, and it is full', q['an'] and q['gehoert'] == [True] and s.pg.evaluate('__sagt') is True and s.pg.evaluate('document.fullscreenElement === document.documentElement') and not q['blatt'], q)
            drueck('#probe'); s.pg.wait_for_timeout(700); q = s.stand(); ck(f'{wer}: one more, and it is not', not q['an'] and q['gehoert'] == [True, False] and s.pg.evaluate('__sagt') is False, q)
            drueck('#probe'); s.pg.wait_for_timeout(700); s.pg.evaluate('document.exitFullscreen().then(() => 0)'); s.pg.wait_for_timeout(500); q = s.stand(); ck(f'{wer}: left without the button it is told, too', not q['an'] and q['gehoert'] == [True, False, True, False], q); s.ctx.close()
    if 'zeichen' in TEILE:
        from PIL import Image
        hol = lambda u: urllib.request.build_opener(urllib.request.ProxyHandler({})).open(W + u, timeout=20).read()
        m = json.loads(hol('manifest.webmanifest')); ck('the manifest: a name, a window of its own, no fixed way to hold it', m['name'] == m['short_name'] == 'Gartenplaner' and m['display'] == 'standalone' and m['start_url'] == m['scope'] == './' and 'orientation' not in m, m)
        ck('… and icons that are as large as it says', {i['sizes'] for i in m['icons']} == {'192x192', '512x512'} and all('{}x{}'.format(*Image.open(io.BytesIO(hol(i['src']))).size) == i['sizes'] for i in m['icons']) and Image.open(io.BytesIO(hol('symbol/icon-180.png'))).size == (180, 180), m['icons'])
        for f in ('index.html', 'neu.html', 'alles.html', 'garten.html'):
            t = hol(f).decode(); ck(f'{f} says what it is on a home screen', all(t.count(x) == 1 for x in ('<link rel="manifest" href="manifest.webmanifest">', '<link rel="apple-touch-icon" href="symbol/icon-180.png">', 'name="apple-mobile-web-app-title" content="Gartenplaner"', 'name="apple-mobile-web-app-capable"')), f)
        ck('the list of pegs does not: what it shows stands in its address', 'manifest' not in hol('abstecken.html').decode().split('</head>')[0].split('<style>')[0].split('<script>')[0])
    if 'garten' in TEILE:
        s = Seite(b, SAFARI, (812, 265), OHNE + "try { localStorage.setItem('gp-beispiel-eben-tier', 'schnell') } catch (e) {}", **{**HANDY, 'device_scale_factor': 1}); s.ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
        s.auf('garten.html?beispiel=eben&gg&novoegel', programm=True); s.pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.VOLLBILD", timeout=400000, polling=500); s.pg.wait_for_timeout(2500)
        GR = "(() => { const c = GAME.R.domElement, r = c.getBoundingClientRect(); return { bild: [Math.round(r.width), Math.round(r.height)], punkte: [c.width, c.height], form: Math.round(GAME.cam.aspect * 1000) / 1000 }; })()"
        a = s.pg.evaluate(GR); s.los(); s.bild('garten_blatt'); s.wisch(406, 215, 95, weg=(812, 375)); s.pg.wait_for_timeout(1200); v = s.pg.evaluate(GR); s.bild('garten_voll')
        ck('the 3D garden fills the screen exactly, and is not drawn out', v['bild'] == [812, 375] and abs(v['form'] - 812 / 375) < .01 and v['punkte'][1] > a['punkte'][1] and s.pg.evaluate('VOLLBILD.an() && !document.getElementById("gpvoll")'), [a, v])
        kopf = s.pg.evaluate("GAME.P.az"); s.wisch(500, 200, 200); s.finger('touchStart', 300, 190); [s.finger('touchMove', 300 + 20 * i, 190) or s.pg.wait_for_timeout(16) for i in range(1, 9)]; s.finger('touchEnd'); s.pg.wait_for_timeout(800)
        ck('a finger turns the garden and moves no page', s.pg.evaluate("GAME.P.az") != kopf and s.pg.evaluate('scrollY') == 0 and s.pg.evaluate('VOLLBILD.an()'), [kopf, s.pg.evaluate('[GAME.P.az, scrollY]')])
        s.hoehe(812, 265); s.pg.wait_for_timeout(1200); z = s.pg.evaluate(GR); ck('… and with the bars back it is as before', z == a, [a, z]); s.ctx.close()
ck('no errors', not errs, errs[:4]); ck.done()

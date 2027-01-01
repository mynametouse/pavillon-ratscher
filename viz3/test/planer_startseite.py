# the public start page of the planner (docs/planer/startseite.md, viz3/planer/erprobung/startseite/), set into a folder beside the planner's own pages, with real clicks, keys and taps:
#   laptop   the minute begins by itself, stops, jumps to a chapter, goes on by the second with the arrow keys and ends where one's own garden begins; the address goes to the map behind the
#            „#“; the ways out lead somewhere; nothing sticks out in five widths, light and dark; whoever wants less movement starts it himself
#   handy    a phone: the address first, the film only on a tap, the small one, from a server that cannot send parts of a file (then the whole plays, Safari asks for that); no film: it says so
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_startseite[:laptop,handy]
import functools, http.server, json, os, re, shutil, subprocess, sys, threading, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_rundgang_hilfe import RAUS, UA
nur = lib.parts(['laptop', 'handy']); OUT = lib.out('planer_startseite'); ck = lib.Checks('planer_startseite'); errs = []; port = int(sys.argv[1]) + 40
SEITE = os.path.join(OUT, 'seite'); shutil.rmtree(SEITE, ignore_errors=True); os.makedirs(SEITE)
# (the product film lies on a branch of its own, filme-planer: here the small minute plays it)
START = os.path.join(lib.ROOT, 'viz3/planer/erprobung/startseite'); DIST = os.path.join(lib.ROOT, 'viz3/dist/planer'); os.makedirs(os.path.join(SEITE, 'planer/film'))
for n in os.listdir(DIST): n == 'film' or os.symlink(os.path.join(DIST, n), os.path.join(SEITE, 'planer', n))
for n, q in (('planer.mp4', 'film/minute-klein.mp4'), ('planer-klein.mp4', 'film/minute-klein.mp4'), ('planer.webp', 'bilder/abend-schmal.webp')): os.symlink(os.path.join(START, q), os.path.join(SEITE, 'planer/film', n))
for n in ('de', 'en'): open(os.path.join(SEITE, f'planer/film/planer.{n}.vtt'), 'w').write('WEBVTT\n\n00:00.000 --> 00:05.000\nDein Garten\n')
r = subprocess.run([sys.executable, os.path.join(START, 'setzen.py'), SEITE], capture_output=True, text=True); print(r.stdout.strip(), r.stderr.strip()[-400:], flush=True)
if not ck('the page is set into the site', r.returncode == 0): ck.done()
for n in ('hilfe', 'datenschutz', 'impressum', 'quellen'): open(os.path.join(SEITE, n), 'w').write(n)


class Diener(http.server.SimpleHTTPRequestHandler):
    """files; with teile: a part of a file for whoever asks for a part"""
    teile = True; protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def send_head(self):
        m = re.match(r'bytes=(\d+)-(\d*)$', self.headers.get('range') or ''); p = self.translate_path(self.path)
        if not (self.teile and m and os.path.isfile(p)): return super().send_head()
        n = os.path.getsize(p); a = int(m[1]); e = min(int(m[2] or n - 1), n - 1); f = open(p, 'rb'); f.seek(a); d = f.read(e - a + 1); f.close()
        self.send_response(206); self.send_header('content-type', self.guess_type(p)); self.send_header('content-range', f'bytes {a}-{e}/{n}'); self.send_header('accept-ranges', 'bytes'); self.send_header('content-length', str(len(d))); self.end_headers()
        if self.command == 'GET': self.wfile.write(d)
def diene(port, teile):
    s = http.server.ThreadingHTTPServer(('localhost', port), functools.partial(type('D', (Diener,), {'teile': teile}), directory=SEITE)); s.daemon_threads = True; s.handle_error = lambda *a: None  # (a browser that jumps in the film hangs up in the middle)
    threading.Thread(target=s.serve_forever, daemon=True).start(); return f'http://localhost:{port}/'
MIT, OHNE = diene(port, True), diene(port + 1, False)

TELEFON = {'has_touch': True} if os.environ.get('BROWSER') == 'firefox' else {'has_touch': True, 'is_mobile': True}  # (Firefox plays no phone)
def auf(b, wo, w, h, handy=False, **kw):
    cx = b.new_context(viewport={'width': w, 'height': h}, locale='de-DE', **(dict(TELEFON, device_scale_factor=2, user_agent=UA) if handy else {}), **kw); pg = cx.new_page(); pg.set_default_timeout(40000); pg.geholt = []; pg.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort())  # (nobody outside is asked)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); pg.on('request', lambda r: pg.geholt.append(r.url)); pg.on('response', lambda r: r.status >= 400 and 'ohnefilm' not in wo and errs.append(f'PAGEERR {r.status} {r.url}'))
    pg.goto(wo.replace('ohnefilm', ''), wait_until='load'); return pg
bild = lambda pg, n, voll=False: pg.screenshot(path=os.path.join(OUT, n + '.png'), full_page=voll)
def bis(pg, js, s=25):
    try: pg.wait_for_function(js, timeout=s * 1000, polling=100); return True
    except Exception: return False
def seitlich(pg, was): r = pg.evaluate(RAUS); ck(f'{was}: nothing sticks out at the side', not r and pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), json.dumps(r, ensure_ascii=False)[:300])
T = "document.querySelector('#fenster video')?.currentTime"
# words on paper: how well they stand out (WCAG 2)
KONTRAST = """(() => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = f => { c.clearRect(0, 0, 1, 1); c.fillStyle = f; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; },
  hell = q => { const [r, g, b] = q.map(v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, S = [];
  for (const e of document.querySelectorAll('h1, h2, p, a, button, label, dt, dd, span, b, li')) { if (!e.getClientRects().length || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || e.closest('.striche, .sprung, dialog')) continue;
    let g = e, h; while (g && (h = rgb(getComputedStyle(g).backgroundColor))[3] < 250) g = g.parentElement; const a = hell(rgb(getComputedStyle(e).color)), d = hell(g ? h : [255, 255, 255]), k = (Math.max(a, d) + 0.05) / (Math.min(a, d) + 0.05);
    if (k < 4.5) S.push([e.textContent.trim().slice(0, 30), +k.toFixed(2)]); } return S; })()"""

with lib.browser() as b:
    if 'laptop' in nur:
        pg = auf(b, MIT, 1280, 631); ck('the first view: the address, the garden and the whole rule, without rolling', pg.evaluate("(() => { const f = s => document.querySelector(s).getBoundingClientRect(); return f('.held').bottom <= innerHeight + 1 && f('#suche').top > 0 && f('.kapitel').bottom <= innerHeight; })()"))
        ck('the minute begins by itself', bis(pg, T + ' > 0.6')); ck('… the marker runs along, and the words tell what is to be seen', pg.evaluate("+document.querySelector('#zeit').value > 0.3 && document.querySelector('#wort').innerText.startsWith('Adresse.')"), pg.inner_text('#wort')); bild(pg, 'laeuft')
        pg.click('#spiel'); ck('the button stops it', bis(pg, "document.querySelector('#fenster video').paused && document.querySelector('#spiel').getAttribute('aria-label') === 'Weiter'"))
        pg.click('#kapitel button:text-is("Plan")'); ck('a chapter is one click away', bis(pg, T + " > 50.2 && document.querySelector('#wort').innerText.startsWith('Plan.')"), pg.inner_text('#wort')); bild(pg, 'plan'); pg.click('#spiel'); bis(pg, "document.querySelector('#fenster video').paused")
        pg.focus('#zeit'); a = pg.evaluate(T); pg.keyboard.press('ArrowLeft'); pg.keyboard.press('ArrowLeft'); ck('the arrow keys go second by second', bis(pg, f'Math.abs({T} - {a} + 2) < 0.3'), f'{a} → {pg.evaluate(T)}'); ck('… and say where one is', 'Sekunde' in pg.get_attribute('#zeit', 'aria-valuetext'), pg.get_attribute('#zeit', 'aria-valuetext'))
        x = pg.locator('#zeit').bounding_box(); pg.mouse.click(x['x'] + x['width'] * 32.5 / 60, x['y'] + 20); ck('a click on the rule jumps there', bis(pg, f'Math.abs({T} - 32.5) < 0.6'), str(pg.evaluate(T))); pg.wait_for_timeout(300); bild(pg, 'vorschlag')
        pg.evaluate("document.querySelector('#fenster video').currentTime = 59.2"); pg.click('#spiel'); ck('at the end one\'s own garden is next, and the evening stands in the window again', bis(pg, "document.querySelector('#wort').innerText.startsWith('Und jetzt deiner.') && !document.querySelector('#fenster').classList.contains('laeuft')"), pg.inner_text('#wort')); pg.wait_for_timeout(900); bild(pg, 'ende')
        ck('one film was fetched, in the size of a laptop', len({u.split('?')[0] for u in pg.geholt if '/film/' in u}) == 1 and any('minute-gross' in u for u in pg.geholt), str({u for u in pg.geholt if '/film/' in u})); seitlich(pg, 'laptop')
        pg.evaluate("document.querySelector('#fenster video').currentTime = 3"); pg.click('#spiel'); bis(pg, T + ' > 3.2 && !document.querySelector("#fenster video").paused'); pg.click('#ton'); V = "document.querySelector('dialog.film[open] video')"
        ck('the film with its voice opens over the page and plays, and the minute stands still meanwhile', bis(pg, f"{V}?.currentTime > 0.4 && !{V}.muted && {V}.src.endsWith('planer/film/planer.mp4') && document.querySelector('#fenster video').paused"), pg.evaluate(f"{V}?.outerHTML.slice(0, 300)") or ''); bild(pg, 'film'); seitlich(pg, 'the film')
        pg.keyboard.press('Escape'); ck('… and is gone with one key, nothing of it goes on', bis(pg, "!document.querySelector('dialog.film[open]') && !document.querySelector('dialog.film video')?.getAttribute('src') && document.activeElement.id === 'ton'"))
        ck('ideas: with a mouse a picture is copied and put in with two keys', 'Strg + V' in (q := pg.inner_text('.ideen p')) and 'wähl es' not in q, q)
        pg.evaluate("(async () => { for (const i of document.images) i.loading = 'eager'; await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); })()"); ck('every picture is there', not (q := pg.evaluate("[...document.images].filter(i => !i.naturalWidth).map(i => i.src)")), str(q)); bild(pg, 'ganz', True)
        for w, h in ((1024, 700), (1180, 660), (1536, 730), (1920, 1000)):
            pg.set_viewport_size({'width': w, 'height': h}); pg.evaluate('scrollTo(0, 0)'); pg.wait_for_timeout(150); seitlich(pg, f'{w} wide'); L = pg.evaluate("[...document.querySelectorAll('.kapitel li')].map(l => { const r = l.getBoundingClientRect(); return [r.left, r.right]; })")
            ck(f'{w} wide: no name of a chapter lies on the next', all(x[1] < y[0] - 4 for x, y in zip(L, L[1:])), str(L)); bild(pg, f'breit_{w}')
        pg.set_viewport_size({'width': 1280, 'height': 631}); pg.click('#idee'); ck('an idea can be brought at once: its window, or the example garden', bis(pg, "document.querySelector('dialog[open]') || location.href.includes('zeig=ideen')")); pg.context.close()
        pg = auf(b, MIT, 1280, 631, reduced_motion='reduce', color_scheme='dark'); pg.wait_for_timeout(2600); ck('whoever wants less movement starts it himself', pg.evaluate("!document.querySelector('#fenster video')")); bild(pg, 'dunkel', True); q = pg.evaluate(KONTRAST); ck('dark: every word can be read', not q, str(q))
        pg.emulate_media(color_scheme='light'); q = pg.evaluate(KONTRAST); ck('light: every word can be read', not q, str(q))
        L = pg.evaluate("[...new Set([...document.querySelectorAll('a[href]')].map(a => a.href).filter(h => h.startsWith(location.origin) && !h.includes('#')))]"); schlecht = [h for h in L if pg.request.get(h).status >= 400]; ck('every way out of the page leads somewhere', len(L) > 9 and not schlecht, str(schlecht))
        for wie in ('enter', 'knopf'):
            pg.goto(MIT, wait_until='load'); pg.fill('#suche', 'Straße des 17. Juni 1, Berlin'); pg.keyboard.press('Enter') if wie == 'enter' else pg.click('.held .adresse button'); ok = bis(pg, "location.pathname.endsWith('/planer/neu.html') && document.querySelector('input[name=q]')?.value === 'Straße des 17. Juni 1, Berlin'"); q = [u for u in map(urllib.parse.unquote, pg.geholt) if u.startswith(MIT) and 'Juni' in u.split('#')[0]]; ck(f'the address goes to the map ({wie}), and our server does not see it', ok and not q, pg.url + str(q))
        pg.context.close()
    if 'handy' in nur:
        pg = auf(b, OHNE, 390, 780, True); ck('the address stands in the first view', pg.evaluate("document.querySelector('.held .adresse button').getBoundingClientRect().bottom < innerHeight * 0.6")); pg.wait_for_timeout(2400); ck('nothing heavy comes unasked', not [u for u in pg.geholt if '/film/' in u]); seitlich(pg, 'phone')
        ck('ideas: with a finger a picture of the screen is chosen', 'wähl es im Planer aus' in (q := pg.inner_text('.ideen p')) and 'Strg' not in q, q)
        pg.tap('#fenster'); ck('a tap on the picture starts the film', bis(pg, T + ' > 0.6')); ck('… the small one, and from a server that only sends whole files', any('minute-klein' in u for u in pg.geholt) and pg.evaluate("document.querySelector('#fenster video').src.startsWith('blob:')")); ck('… and the ring round the button told how far it was', pg.evaluate("document.querySelector('#minute').style.getPropertyValue('--weit')") == '1.000' and not pg.query_selector('.misst')); bild(pg, 'handy')
        x = pg.locator('#zeit').bounding_box(); pg.touchscreen.tap(x['x'] + x['width'] * 45 / 60, x['y'] + 20); ck('a tap on the rule jumps there', bis(pg, f'Math.abs({T} - 45) < 2.5'), str(pg.evaluate(T)))
        q = pg.locator('#ton').bounding_box(); ck('the film with its voice: a button for a thumb under the rule', q['height'] >= 44 and q['y'] > x['y'] + 30, str(q)); pg.tap('#ton'); ck('… the small copy, played from whole files', bis(pg, "(v => v && v.currentTime > 0.4 && v.src.endsWith('planer/film/planer-klein.mp4'))(document.querySelector('dialog.film[open] video'))")); bild(pg, 'handy_film'); seitlich(pg, 'phone, the film'); pg.tap('dialog.film button'); ck('… and closed again', bis(pg, "!document.querySelector('dialog.film[open]')"))
        pg.evaluate("(async () => { for (const i of document.images) i.loading = 'eager'; await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); })()"); bild(pg, 'handy_ganz', True); q = pg.evaluate("[...document.querySelectorAll('a, button, input')].filter(e => e.getClientRects().length && !e.closest('.unten, .sprung, p:not(:has(.taste))') && e.getBoundingClientRect().height < 24).map(e => e.textContent.trim())"); ck('everything is large enough for a finger', not q, str(q)); pg.context.close()
        cx = b.new_context(viewport={'width': 390, 'height': 780}, **TELEFON); pg = cx.new_page(); pg.route('**/film/*', lambda r: r.fulfill(status=404)); pg.goto(MIT, wait_until='load'); pg.tap('#spiel'); ck('no film: the page says so and goes on', bis(pg, "document.querySelector('#wort').innerText.includes('nicht abspielen') && !document.querySelector('#spiel').getClientRects().length"), pg.inner_text('#wort')); cx.close()
ck.errors(errs); ck.done()

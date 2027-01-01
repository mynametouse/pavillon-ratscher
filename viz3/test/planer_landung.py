# the landing page of the test phase (docs/planer/landingpage.md), on the public site with the very services that run at Cloudflare. The service and the door by themselves:
# unit/planer_liste.test.mjs, the words: unit/planer_landung.test.mjs. Here is what somebody sees:
#   laptop   closed at first; Falko opens the landing page alone; somebody puts himself on the list, is told when his address is none, answers three questions; the garden of the first view goes
#            along the lath, by itself and with the arrow keys; the garden before the window changes; nothing sticks out in five widths, light and dark; closed again: the page says so, and nobody is put on the list
#   handy    the button goes along while no field is to be seen, and leads to it; the sign-up at the foot of the page
#   falko    the tab „Anmeldungen“: who waits, a mail for all of them with the link in it, the day is remembered, taken back, deleted
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_landung
import glob, json, os, re, shutil, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_seite_hilfe as SEITE
from planer_seite_hilfe import RAUS, WORT, baue
OUT = lib.out('planer_landung'); ck = lib.Checks('planer_landung'); errs = []; haus = SEITE.Haus(OUT, int(sys.argv[1]) + 44); W = haus.W; O = f'http://localhost:{haus.port + 1}/'
L = lambda was='mail': [r[0] if len(r) == 1 else r for r in haus.sql(f'SELECT {was} FROM liste ORDER BY seit, rowid', wo='KONTEN')]
# (the product film lies on a branch of its own: another one plays it here)
START = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../planer/erprobung/startseite'); FILM = os.path.join(OUT, 'film'); shutil.rmtree(FILM, ignore_errors=True); os.makedirs(FILM); shutil.copy2(START + '/film/minute-klein.mp4', FILM + '/planer-klein.mp4'); shutil.copy2(START + '/bilder/heute.webp', FILM + '/planer.webp')
for s in ('de', 'en'): open(f'{FILM}/planer.{s}.vtt', 'w', encoding='utf8').write('WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nStell dir vor.\n')
if not ck('both websites are built', baue(os.path.join(OUT, 'test')) and baue(os.path.join(OUT, 'offen'), SEITE='offen', FILM=FILM)): ck.done()
NAME, EIGEN = (json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../planer/erprobung/startseite/marke.json'), encoding='utf8'))[k] for k in ('name', 'adresse'))
K = {os.path.relpath(f, OUT): set(re.findall(r'class="marke"[^>]*>([^<]*)<', open(f, encoding='utf8').read())) for f in glob.glob(OUT + '/*/**/*.html', recursive=True)}
ck('every page of both websites carries the name', sum(NAME in k for k in K.values()) > 10 and not (q := {f: k for f, k in K.items() if k - {NAME, 'Auswertung'}}), str(q or len(K))[:300])
T = {s: re.findall(r'^ADRESSE = "(.*)"$', open(f'{OUT}/{s}/wrangler.toml', encoding='utf8').read(), re.M) for s in ('test', 'offen')}; ck('the service of the public site is told its own address, the one of the test is not', T == {'test': [], 'offen': [EIGEN] if EIGEN else []}, T)
os.environ['EIGEN'] = O2 = f'http://127.0.0.1:{haus.port + 1}'  # (this machine has two names: the second one plays our own domain)
haus.auf(os.path.join(OUT, 'test')); haus.auf(os.path.join(OUT, 'offen'), haus.port + 1, 'offen'); marke = haus.oeffne_test()
def Mensch(b, teil, handy=False, **kw):
    M = SEITE.Mensch(b, teil, ck, errs, OUT, O, handy, **kw); M.pg.set_default_timeout(20000); return M
stell = lambda wie: haus.frage('verwaltung', {'tu': 'einstellung', 'offen': wie}, marke)
bilder = lambda M: M.E("(async () => { for (const i of document.images) i.loading = 'eager'; await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); return [...document.images].filter(i => !i.naturalWidth).map(i => i.src); })()")
sagt = lambda M, n=0: M.pg.locator('form.dabei .sagt').nth(n).inner_text()
try:
    with lib.browser() as b:
        A = Mensch(b, 'laptop', reduced_motion='reduce'); pg = A.pg; pg.goto(O, wait_until='load'); ck('closed: one page says so', 'bald los' in pg.inner_text('main')); pg.request.get(O + 'api/ich')  # (the administration knows of the site from its first visitor on)
        F = Mensch(b, 'falko'); F.pg.goto(W + 'auswertung#funktionen', wait_until='load'); F.pg.fill('#wort', WORT); F.tipp('#tuer button'); F.pg.wait_for_selector('.reiter'); F.ruhe(400)
        F.tipp('.leiste button:has-text("Nur die Landingpage")'); F.ruhe(200); F.tipp('.leiste button:has-text("Wirklich? Dann")'); ck('Falko opens the landing page alone, with two clicks', F.bis("document.getElementById('seite').innerText.includes('Nur die Landingpage ist offen')", 20)); F.bild('geoeffnet', voll=True)
        pg.goto(O + '?von=verein', wait_until='load'); ck('there it stands', pg.inner_text('h1') == 'Geh heute durch deinen Garten von morgen.'); ck('every picture is there', not (q := bilder(A)), str(q)); A.bild('ganz', voll=True)
        X = A.ctx.new_page(); X.goto(O + 'planer/neu', wait_until='load'); ck('the planner behind it is closed', 'bald los' in X.inner_text('main')); X.goto(O + 'datenschutz#testen', wait_until='load'); ck('the privacy page says what happens with the address', 'Wenn du dich zum Testen einträgst' in (t := X.inner_text('main')) and '31. März 2027' in t); X.close()
        # …/video: the product film alone, for a link in a message (Falko, 2.1.2027, 0:29)
        X = A.ctx.new_page(); X.goto(O + 'video', wait_until='load'); X.wait_for_function("document.querySelector('video').readyState > 0"); q = X.evaluate("(v => [v.duration > 30, v.controls, v.playsInline, v.textTracks.length, document.querySelector('.danach .taste').href, document.querySelector('meta[property=\"og:image\"]').content])(document.querySelector('video'))")
        ck('the film has a page of its own: it plays at a click, with subtitles, and leads to the sign-up', q[:5] == [True, True, True, 2, O] and q[5].endswith('/start/bilder/vorschau.jpg'), q); r = []
        for w, h in ((1280, 631), (1920, 1000), (390, 760), (760, 390)): X.set_viewport_size({'width': w, 'height': h}); X.wait_for_timeout(200); r.append(X.evaluate("(v => [document.documentElement.scrollWidth <= innerWidth, Math.round(v.width), Math.round(v.bottom) <= innerHeight + 2])(document.querySelector('video').getBoundingClientRect())")); X.screenshot(path=os.path.join(OUT, f'film_{w}.png'))
        ck('… it fits every screen', all(x[0] and x[1] >= 330 for x in r) and r[0][2] and r[1][2], r); X.close()
        for w, h in ((1024, 700), (1180, 660), (1536, 730), (1920, 1000), (800, 1000)):
            pg.set_viewport_size({'width': w, 'height': h}); A.ruhe(150); r = A.E(RAUS); ck(f'{w} wide: nothing sticks out at the side', not r and A.E('document.documentElement.scrollWidth <= innerWidth'), str(r)[:300])
        pg.set_viewport_size({'width': 1280, 'height': 720}); pg.emulate_media(color_scheme='dark', reduced_motion='reduce'); A.ruhe(200); A.bild('dunkel', voll=True); pg.emulate_media(color_scheme='light', reduced_motion='reduce')
        wo = lambda M: M.E("+getComputedStyle(document.getElementById('buehne')).getPropertyValue('--w')"); ck('who wants no motion sees the evening at once', wo(A) == 2, wo(A)); pg.focus('#tag'); q = []
        for k in ('ArrowRight', 'ArrowRight', 'Home', 'ArrowRight'): pg.keyboard.press(k); A.ruhe(120); q.append(wo(A))
        ck('the lath goes from stop to stop with the keys, and says what is to be seen', q == [3, 3, 0, 1] and 'Terrasse' in pg.get_attribute('#tag', 'aria-valuetext'), q)
        stark = lambda: A.E("[...document.querySelectorAll('.auswahl .bilder picture')].findIndex(i => getComputedStyle(i).opacity === '1')")
        pg.focus('input[name=fassung][value="4"]'); a = stark(); pg.keyboard.press('ArrowLeft'); A.ruhe(200); ck('the garden changes with the arrow keys', (a, stark()) == (3, 2), f'{a} → {stark()}')

        # somebody puts himself on the list
        M = '.held form.dabei'; E = lambda: pg.evaluate('document.activeElement.id')
        A.tipp(M + ' button'); ck('an empty field: it says what belongs there, and the cursor stands in it', 'E-Mail-Adresse' in sagt(A) and E() == 'mail', sagt(A)); pg.fill('#mail', 'erika@example'); A.tipp(M + ' button'); ck('half an address: an example beside it', 'name@beispiel.de' in sagt(A), sagt(A)); A.bild('falsch')
        ck('nothing has been sent until now', not A.gesendet, str(A.gesendet)); pg.fill('#mail', ' Erika@Example.org '); pg.keyboard.press('Enter'); A.bis("document.querySelector('.danke')", 20); ck('it says where the link goes', 'du stehst auf der Liste' in (t := pg.inner_text('.danke')) and 'erika@example.org' in t, t[:120]); A.bild('danke')
        ck('the other field knows it, too', 'schon auf der Liste' in pg.inner_text('.schluss') and pg.locator('form.dabei').count() == 0); ck('one line, and where he came from', L('mail, von, garten') == [('erika@example.org', 'verein', '')], L('mail, von, garten'))
        A.tipp('.danke label:has-text("Schrebergarten")'); A.tipp('.danke label:has-text("Laptop oder PC")'); pg.fill('.danke input[name=vor]', 'Die Laube steht schief'); A.tipp('.danke form button'); ck('three answers, if he likes', A.bis("document.querySelector('.danke').innerText.includes('Danke, das hilft')", 20) and L('garten, geraet, vor') == [('schreber', 'laptop', 'Die Laube steht schief')], L('garten, geraet, vor'))

        # a telephone
        H = Mensch(b, 'handy', handy=True); pg = H.pg; geholt = []; pg.on('request', lambda r: geholt.append(r.url.split('?')[0].split('/')[-1])); pg.goto(O, wait_until='load'); H.ruhe(600); q = list(geholt); ck('a telephone fetches its own four pictures at first, and nothing of the film', sum(f.startswith('platz-') for f in q) == 4 and all(f.endswith('-hoch.webp') for f in q if f.startswith('platz-')) and not [f for f in q if f.endswith('.mp4')], q)
        ck('the garden goes along the lath by itself', H.bis("+document.getElementById('tag').value > .3", 20)); H.E("document.getElementById('tag').dispatchEvent(new PointerEvent('pointerdown'))"); a = wo(H); H.ruhe(700); ck('… until somebody takes hold of it', 0 < a < 2 and wo(H) == a, (a, wo(H)))
        H.E("document.getElementById('kino').scrollIntoView()"); H.ruhe(900); ck('the film waits for a tap on a telephone', 'start.js' in geholt and not [f for f in geholt if f.endswith('.mp4')] and H.E("!!document.querySelector('.stab .striche')"), geholt[-6:]); H.E('scrollTo(0, 0)'); H.ruhe(300); bilder(H); da = lambda: pg.locator('.unterwegs').is_visible(); oben = da(); H.bild('ganz', voll=True); H.E("document.querySelector('.auswahl').scrollIntoView()"); H.ruhe(500); mitte = da(); H.bild('unterwegs'); H.E("document.querySelector('.schluss').scrollIntoView({ block: 'center' })"); H.ruhe(500)
        ck('the button goes along only while no field is to be seen', (oben, mitte, da()) == (True, True, False), (oben, mitte, da())); H.E("document.querySelector('.auswahl').scrollIntoView()"); H.ruhe(500); H.tipp('.unterwegs'); H.ruhe(700); ck('… and leads to it', H.E("document.activeElement.id === 'mail' && document.activeElement.getBoundingClientRect().top > 0 && document.activeElement.getBoundingClientRect().bottom < innerHeight"))
        ck('every button is large enough for a finger', not (q := H.E("[...document.querySelectorAll('button, .schalter span, .unterwegs')].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 43 && !e.closest('#kapitel')).map(e => e.textContent)")), str(q))
        pg.fill('#mail2', 'hans@example.org'); H.tipp('.schluss button'); ck('the field at the foot does the same', H.bis("document.querySelector('.schluss .danke')", 20) and L() == ['erika@example.org', 'hans@example.org'], L()); H.ruhe(600); H.bild('danke')

        # Falko invites them
        F.tipp('.reiter a:has-text("Anmeldungen")'); F.pg.reload(wait_until='load'); F.bis("document.querySelectorAll('.themen article').length === 2", 20); F.bild('anmeldungen', voll=True); t = F.pg.inner_text('#seite'); ck('he sees who waits, with what they told', all(w in t for w in ('2 Leute möchten testen', 'erika@example.org', 'Schrebergarten', 'Die Laube steht schief', 'über verein')), t[:400])
        r = urllib.parse.unquote(F.pg.get_attribute('.leiste a.taste', 'href')); ck('one mail for all: the addresses out of sight, the link in it', r.startswith('mailto:?bcc=erika@example.org,hans@example.org&subject=') and W + '?von=landung' in r, r[:200]); q = urllib.parse.unquote(F.pg.locator('.themen article a').first.get_attribute('href')); ck('… or one for one of them, with the way he came', q.startswith('mailto:erika@example.org?subject=') and W + '?von=verein' in q, q[:200])
        F.E("document.addEventListener('click', e => e.target.closest('a[href^=mailto]') && e.preventDefault(), true)")  # (no mail program here)
        F.tipp('.leiste a.taste'); ck('the day is remembered', F.bis("document.querySelectorAll('.chip.fertig').length === 2", 20) and all(g for g in L('geladen')), L('geladen')); F.bild('eingeladen', voll=True)
        F.tipp('.themen article button:has-text("Doch nicht")'); ck('… and taken back', F.bis("document.querySelectorAll('.chip.fertig').length === 1", 20)); F.tipp('.themen article button:has-text("Löschen")'); F.ruhe(200); F.tipp('.themen article button:has-text("Wirklich")'); ck('somebody who wants to be gone is gone', F.bis("document.querySelectorAll('.themen article').length === 1", 20) and len(L()) == 1, L())

        # closed again while somebody has the page open
        Z = Mensch(b, 'zu'); Z.pg.goto(O, wait_until='load'); stell('nein'); Z.pg.fill('#mail', 'spaet@example.org'); Z.tipp(M + ' button'); ck('closed meanwhile: the page says so, and nobody is put on the list', Z.bis("document.querySelector('.sagt').textContent.includes('öffnet in den nächsten Tagen')", 20) and len(L()) == 1, sagt(Z)); Z.pg.reload(wait_until='load'); ck('… and the next visitor does not see it', 'bald los' in Z.pg.inner_text('main'))

        # the domain arrives: from its first visitor on everybody lands there
        D = Mensch(b, 'domain'); D.pg.goto(O + '?von=verein', wait_until='load'); vorher = D.pg.url; D.pg.goto(O2 + '/', wait_until='load'); D.pg.goto(O + 'mittesten?von=verein', wait_until='load'); ck('once our own domain leads here, every other name leads there', (vorher, D.pg.url) == (O + '?von=verein', O2 + '/mittesten?von=verein'), (vorher, D.pg.url))
except Exception as e: ck('the walk came to its end', False, repr(e)[:400])
finally: haus.zu()
ck.errors(errs); ck.done()

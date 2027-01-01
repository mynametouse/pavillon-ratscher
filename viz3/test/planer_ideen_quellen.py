# the general garden planner, where the pictures come from without leaving the garden (Falko, 1.1.2027, 13:17: „Also das muss flüssiger gehen, als dass ich es erst irgendwo zwischenspeichern
# muss oder aus einem Browserfenster in dieses Browserfenster zu ziehen“; src/grund/ideen/id_quellen.js, planer/erprobung/dienst/bildholer.js). Nobody outside is asked:
# Pinterest, its pictures and our own service are played here.
#   pinnwand   one's own boards by one's name, kept in this browser; a pin comes through our own service, so it can be read and its thing cut out; a board; a name that is none
#   suche      words, pictures, one of them, and back to the others; the next search begins empty; nothing found; a link in the field; no link that leads away
#   suchen     our own search (id_suche.js) from the German word to a picture that can be cut out of: two free collections, played; what comes first; one of them silent; on GitHub
#   ohne       on a website without such a service: the picture of a pin is shown and said what to do
#   handy      for a finger, in English: the search and the boards are there
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_ideen_quellen:pinnwand
import sys, os, re, json, threading, http.server, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); TEILE = lib.parts(['pinnwand', 'suche', 'suchen', 'ohne', 'handy']); OUT = lib.out('planer_ideen_quellen'); ck = lib.Checks('planer_ideen_quellen'); errs = []; NETZ = []
foto = lambda n: open(os.path.join(HIER, '..', 'planer', 'beispiele', 'bilder', n + '.webp'), 'rb').read()
BANK, MATTE = foto('ecke-abendbank-tag'), foto('ecke-haengematte-tag'); ID = 'b' * 24
def grau(d):
    from PIL import Image; import io
    k = io.BytesIO(); Image.open(io.BytesIO(d)).convert('L').resize((330, 220)).save(k, 'PNG'); return k.getvalue()
GRAU = grau(BANK)

class Dienst(http.server.BaseHTTPRequestHandler):
    """our own service: the door to Claude stands open, and what another website shows it fetches"""
    RUFE = []; PIXABAY = [False]; WORTE = []
    def log_message(self, *a): pass
    def do_GET(self):
        q = urllib.parse.urlparse(self.path); a = urllib.parse.parse_qs(q.query); self.RUFE.append((q.path, a.get('u', [''])[0])); gut = a.get('id') == [ID]
        if q.path == '/api/bildsuche': # (dienst/bildsuche.js: with a key behind it, or none)
            j = {'ok': True, 'alle': 40, 'L': [{'nr': n, 'klein': f'https://cdn.pixabay.com/photo/g{n}__340.jpg', 'winzig': f'https://cdn.pixabay.com/photo/g{n}_150.jpg', 'gross': f'https://pixabay.com/get/g{n}_1280.jpg', 'b': 4000, 'h': 3000, 'worte': 'gartenhaus, garten, holz', 'von': f'Pia {n}', 'url': f'https://pixabay.com/photos/haus-{n}/'} for n in range(1, 25)]} if self.PIXABAY[0] else {'ok': False, 'grund': 'zu'}
            if j['ok']: self.WORTE.append({k: v[0] for k, v in a.items() if k != 'id'}); j['L'][1:1] = [{'bei': 'pexels', 'nr': n, 'klein': f'https://images.pexels.com/photos/{n}/a.jpeg?h=350', 'winzig': f'https://images.pexels.com/photos/{n}/a.jpeg?w=280', 'gross': f'https://images.pexels.com/photos/{n}/a.jpeg?w=940', 'b': 6000, 'h': 4000, 'worte': 'Wooden garden shed behind a hedge', 'von': f'Otto {n}', 'url': f'https://www.pexels.com/photo/shed-{n}/'} for n in (1, 2)]
            self.send_response(200 if j['ok'] else 503); self.send_header('content-type', 'application/json'); self.send_header('access-control-allow-origin', '*'); self.end_headers(); return self.wfile.write(json.dumps(j).encode())
        d, art = (BANK, 'image/webp') if q.path == '/api/holebild' and gut else (json.dumps({'ok': gut, 'rest': 12}).encode(), 'application/json')
        if q.path == '/api/holebild' and 'weg' in a.get('u', [''])[0]: self.send_response(502); d, art = b'{"ok":false,"grund":"weg"}', 'application/json'
        else: self.send_response(200)
        self.send_header('content-type', art); self.send_header('access-control-allow-origin', '*'); self.end_headers(); self.wfile.write(d)
dienst = http.server.ThreadingHTTPServer(('localhost', 0), Dienst); dienst.daemon_threads = True; threading.Thread(target=dienst.serve_forever, daemon=True).start(); DORT = f'http://localhost:{dienst.server_port}'
geholt = lambda: [u for p, u in Dienst.RUFE if p == '/api/holebild']

# ---- Pinterest, played: two boards of somebody who does not exist ----
def pin(i, brett): a = f'{i:02x}/{i:02x}/{i:02x}/{i:032x}'; return {'id': str(10 ** 11 + i), 'is_video': False, 'description': f'Gartenidee {i}', 'dominant_color': '#8a9a6b', 'board': brett, 'images': {'236x': {'width': 236, 'height': 177, 'url': f'https://i.pinimg.com/236x/{a}.jpg'}}}
LAUBE, BEET = [{'name': n, 'url': f'/gartenfee_erfunden/{u}/', 'pin_count': z} for n, u, z in (('Lauben und Glashäuser', 'lauben-und-glashaeuser', 45), ('Beete &amp; Stauden', 'beete', 7))]
def pinterest(r):
    u = r.request.url; cb = re.search(r'callback=(\w+)', u)[1]; P = [pin(i, LAUBE if i % 3 else BEET) for i in range(1, 15)]
    d = {'status': 'success', 'data': {'user': {'full_name': 'Garten Fee'}, 'pins': P}} if '/users/gartenfee_erfunden/' in u else {'status': 'success', 'data': {'user': {'full_name': 'Garten Fee'}, 'board': LAUBE, 'pins': [p for p in P if p['board'] is LAUBE]}} if '/boards/gartenfee_erfunden/lauben-und-glashaeuser/' in u else {'status': 'failure', 'data': None}
    r.fulfill(headers={'content-type': 'application/javascript'}, body=f'{cb}({json.dumps(d)})')

# ---- Openverse and Commons, played: pictures of a thing, and what comes with them (a map, a museum, a room, somebody without clothes) ----
SAMMLUNG = {'openverse': True, 'flickr': True, 'zickt': False}; GEFRAGT = []
def frei(r):
    u = urllib.parse.urlparse(r.request.url); a = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}; GEFRAGT.append((u.hostname, u.path, a)); offen = {'access-control-allow-origin': '*'}; h = u.hostname
    # (many at once, and Commons refuses some for a moment: the 5th comes the second time, the 6th never)
    if SAMMLUNG['zickt'] and h == 'thumb.wikimedia.org' and (u.path.endswith('-6.jpg') or u.path.endswith('-5.jpg') and sum(p == u.path for _, p, _ in GEFRAGT) < 2): return r.abort()
    if SAMMLUNG['zickt'] and h == 'thumb.wikimedia.org' and u.path.endswith('-7.jpg'): return r.fulfill(headers={'content-type': 'image/png', 'access-control-allow-origin': '*'}, body=GRAU)  # (a photograph of 1912)
    if h in ('live.staticflickr.com', 'upload.wikimedia.org', 'thumb.wikimedia.org') or '/thumb/' in u.path: return r.fulfill(headers={'content-type': 'image/webp', 'access-control-allow-origin': '*' if h != 'live.staticflickr.com' or SAMMLUNG['flickr'] else 'https://www.flickr.com'}, body=BANK)
    if h == 'api.openverse.org':
        if not SAMMLUNG['openverse']: return r.abort()
        T = ['Map of the pergola walk', 'Pergola in the museum', 'Pergola, interior', 'Wedding under the pergola'] + [f'{a["q"].capitalize()} {i}' for i in range(4, 20)]
        return r.fulfill(headers=offen, json={'results': [{'id': f'{a["q"]}-{i}'.replace(' ', '-'), 'title': t, 'creator': f'Erna {i}', 'license': 'by', 'license_version': '2.0', 'foreign_landing_url': f'https://www.flickr.com/photos/erna{i}/{i}/', 'url': f'https://live.staticflickr.com/1/{100 + i}_ab{len(a["q"])}_b.jpg', 'thumbnail': f'https://api.openverse.org/v1/images/{i}/thumb/', 'width': 1024, 'height': 700 + i, 'tags': []} for i, t in enumerate(T)]})
    T = ['Nude woman under a pergola'] + [f'Pergola im Park {i}' for i in range(1, 12)]; adr = 'https://upload.wikimedia.org/wikipedia/commons/'
    r.fulfill(headers=offen, json={'query': {'pages': [{'pageid': i, 'index': i, 'title': f'File:{t}.jpg', 'imageinfo': [{'url': f'{adr}a/ab/{i}.jpg', 'thumburl': f'{adr}thumb/a/ab/{i}.jpg/330px-{i}.jpg?utm_source=commons.wikimedia.org'.replace('//upload.', '//thumb.'), 'descriptionurl': f'https://commons.wikimedia.org/wiki/File:{i}.jpg', 'width': 3000, 'height': 2000 + i, 'mime': 'image/jpeg', 'extmetadata': {'Artist': {'value': f'<a href="//commons.wikimedia.org/wiki/User:Otto{i}">Otto {i}</a>'}, 'LicenseShortName': {'value': 'CC BY-SA 4.0'}}}]} for i, t in enumerate(T, 1) if not a['gsrsearch'].startswith('incategory:') or i in (3, 4)]}})
def sammlungen(pg): [pg.context.route(f'https://{h}/**', frei) for h in ('api.openverse.org', 'commons.wikimedia.org', 'upload.wikimedia.org', 'thumb.wikimedia.org', 'live.staticflickr.com')]; GEFRAGT.clear()
def tippe(pg, wort): pg.fill('#gpideen [data-fsuche]', wort); pg.keyboard.press('Enter')
kacheln = lambda pg: pg.evaluate("[...document.querySelectorAll('#gpideen .gp-id-brett button')].map(e => e.title)")

def seite(b, w=1280, h=720, sprache='', tuer=True, vorher='', **kw):
    cx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, **kw)
    cx.add_init_script("try { localStorage.setItem('gp-beispiel-hang-tier', 'schnell'); " + (f"localStorage.setItem('gp-sprache', '{sprache}'); " if sprache else '') + '} catch (e) {}' + (f"window.PLANER_NACHBAU = () => '{DORT}/api/nachbau?id={ID}';" if tuer else '') + vorher)
    cx.on('request', lambda r: NETZ.append(r.url)); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort()); cx.route('https://widgets.pinterest.com/**', pinterest)
    # (shown to everybody, read by nobody but itself: as it is since the end of 2026)
    cx.route('https://i.pinimg.com/**', lambda r: r.fulfill(headers={'content-type': 'image/webp', 'access-control-allow-origin': 'https://www.pinterest.com'}, body=MATTE))
    pg = cx.new_page(); pg.set_default_timeout(40000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); auf(pg); return pg
def auf(pg):
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.IDEEN && !!document.querySelector('.gp-id-tuer')")
    # (nothing is drawn in the garden: this is about the window)
    pg.evaluate("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()"); pg.evaluate('IDEEN.zeige(true); 0'); pg.wait_for_selector('#gpideen [data-fsuche]')
text = lambda pg, s='#gpideen': pg.inner_text(s)
quelle = lambda pg, w: pg.click(f'#gpideen [data-id=quelle][data-w={w}]')
GROSS = '#gpideengross canvas.b' # (a picture that was chosen stands large over the garden)
def antippen(pg, x, y): pg.wait_for_selector(GROSS); r = pg.evaluate("s => (r => [r.x, r.y, r.width, r.height])(document.querySelector(s).getBoundingClientRect())", GROSS); pg.mouse.click(r[0] + r[2] * x, r[1] + r[3] * y)
bild = lambda pg, n: lib.page_shot(pg, OUT, n)
IDEE = "IDEEN.U.seite === 'idee' && !IDEEN.U.warte && !!IDEEN.werk.lauf(IDEEN.U.I).bild"
lesbar = lambda pg: pg.evaluate("IDEEN.werk.lauf(IDEEN.U.I).bild.lesbar")
def da(pg, js, sek=40):
    try: pg.wait_for_function(js, timeout=sek * 1000); return True
    except Exception: return False

with lib.browser() as b:
    if 'pinnwand' in TEILE:
        pg = seite(b); L = pg.evaluate("['[data-fsuche]', '[data-id=waehle]', '[data-id=quelle]'].map(s => document.querySelector('#gpideen ' + s)).map(e => !!e && (r => e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))(e.getBoundingClientRect()))"); bild(pg, '01-erste')
        ck('the first page: the search, a place for a picture of one’s own, one’s own boards, all in sight without scrolling', L == [True] * 3 and pg.locator('#gpideen [data-id=quelle]').count() == 1, L)
        quelle(pg, 'pinterest'); pg.wait_for_selector('#gpideen [data-fpin]'); ck('Pinterest is not asked before somebody has said who he is', not any('pinterest' in u for u in NETZ)); bild(pg, '02-name')
        pg.fill('#gpideen [data-fpin]', 'gibt-es-nicht'); pg.keyboard.press('Enter'); ck('a name that is none: said, and where to find the right one', da(pg, "document.querySelector('#gpideen [role=alert]')?.innerText.includes('pinterest.de/')", 20))
        pg.fill('#gpideen [data-fpin]', 'https://www.pinterest.de/gartenfee_erfunden/'); pg.keyboard.press('Enter'); ok = da(pg, "document.querySelectorAll('#gpideen .gp-id-pinnwaende li').length === 2 && document.querySelectorAll('#gpideen .gp-id-brett li').length === 14", 20)
        ck('the link to the profile will do: boards with their names and how much is on them, and the newest pictures', ok and 'Lauben und Glashäuser' in text(pg) and 'Beete & Stauden' in text(pg) and '45 Bilder' in text(pg), text(pg)[:200]); pg.wait_for_timeout(500); bild(pg, '03-pinnwaende'); ck('nothing has been fetched through our service for that', not geholt())
        pg.click('#gpideen [data-id=pinbild]'); ok = da(pg, IDEE, 60); ck('a click on a picture: fetched in large by our own service, and this browser may read it', ok and lesbar(pg) and [u for u in geholt()] == [f'https://i.pinimg.com/736x/01/01/01/{1:032x}.jpg'], geholt()); bild(pg, '04-bild')
        antippen(pg, .5, .6); ck('a tap on the bench in it: „Genau nachbauen“ is there', da(pg, "!!document.querySelector('#gpideen [data-id=dilos]')", 60))
        pg.click('#gpideen .gg-kopf-d [data-id=zurueck]'); ck('one click back to the boards, they are there at once', da(pg, "document.querySelectorAll('#gpideen .gp-id-pinnwaende li').length === 2 && !document.querySelector('#gpideengross')", 3))
        n = len(geholt()); pg.click('#gpideen [data-id=pinbrett][data-w="0"]'); ok = da(pg, "IDEEN.U.seite === 'brett' && document.querySelectorAll('#gpideen .gp-id-brett li').length > 5", 60); pg.wait_for_timeout(900); t = text(pg); ck('a board: its pictures, and what to do is a tap, not a screenshot', ok and 'Lauben und Glashäuser' in t and 'Tippe ein Bild an' in t and 'rahme' not in t, t[:240]); ck('… none of them was fetched or looked at for that', len(geholt()) == n and pg.evaluate("IDEEN.U.brett.pins.every(p => !p.bild && !p.b)"), geholt()[n:]); bild(pg, '05-brett')
        pg.click('#gpideen [data-id=pin]'); ck('… and one of them opens, readable as well', da(pg, IDEE, 60) and lesbar(pg) and len(geholt()) == 2, geholt())
        auf(pg); quelle(pg, 'pinterest'); ck('the name is kept in this browser', da(pg, "document.querySelectorAll('#gpideen .gp-id-pinnwaende li').length === 2", 20)); pg.click('#gpideen [data-id=pinweg]'); ck('… until somebody takes it out', da(pg, "!!document.querySelector('#gpideen [data-fpin]')", 5) and not pg.evaluate("localStorage.getItem('gp-pinterest')"))
        # a shop's page, copied as a link: the picture it names for itself
        n = len(geholt()); pg.evaluate("IDEEN.nimm({ text: 'https://www.laden-beispiel.de/gartenhaus-glas' }); 0"); ck('the link of any page brings the picture that page names for itself', da(pg, IDEE, 60) and lesbar(pg) and geholt()[n:] == ['https://www.laden-beispiel.de/gartenhaus-glas'], geholt()[n:])
        pg.evaluate("IDEEN.nimm({ text: 'https://www.laden-beispiel.de/weg/rosenbogen-mit-bank' }); 0"); ck('where there is none its address says what it is about, as before', da(pg, "IDEEN.U.I && IDEEN.U.I.art === 'worte' && IDEEN.U.seite === 'idee'", 30)); pg.context.close()

    if 'suche' in TEILE:
        pg = seite(b); pg.evaluate("""() => { window.__S = []; IDEEN.quellen.SUCHE.von = async (w, { seite }) => (__S.push([w, seite]), w === 'nichts' ? [] : Array.from({ length: seite < 2 ? 12 : 4 }, (_, i) => ({ klein: `https://i.pinimg.com/236x/aa/aa/aa/${i + 20 * seite}.jpg`, gross: `https://bilder.beispiel-sammlung.org/${w}-${seite}-${i}.jpg`, titel: `${w} ${i}`, von: 'Erna Erfunden', lizenz: 'CC BY', url: 'https://beispiel-sammlung.org/' + i }))) ; }""")
        pg.fill('#gpideen [data-fsuche]', 'Orangerie'); pg.keyboard.press('Enter'); ck('words, and pictures to them', da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 12", 10)); pg.wait_for_timeout(300); bild(pg, '08-suche')
        ck('nothing leads away to another search (Falko, 1.1.2027, 19:25)', not pg.locator('#gpideen a[href*="google."], #gpideen a[href*="pinterest."]').count() and not re.search('Google|von dort', text(pg)), text(pg)[-300:])
        pg.click('#gpideen [data-id=suchmehr]'); ck('more of them below', da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 16", 10) and pg.evaluate('__S') == [['Orangerie', 1], ['Orangerie', 2]], pg.evaluate('__S')); ck('… and no key for more where there is no more', pg.locator('#gpideen [data-id=suchmehr]').count() == 0)
        n = len(geholt()); pg.click('#gpideen [data-id=suchbild][data-w="2"]'); ck('one of them: in large, readable', da(pg, IDEE, 60) and lesbar(pg) and geholt()[n:] == ['https://bilder.beispiel-sammlung.org/Orangerie-1-2.jpg'], geholt()[n:]); ck('… with who made it', 'Erna Erfunden' in text(pg), text(pg)[:300])
        pg.click('#gpideen .gg-kopf-d [data-id=zurueck]'); ck('back to the others found with it: all of them, and the word', da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 16", 5) and pg.input_value('#gpideen [data-fsuche]') == 'Orangerie' and len(pg.evaluate('__S')) == 2); pg.click('#gpideen [data-id=suchbild][data-w="3"]'); da(pg, IDEE, 60)
        # (Falko, 1.1.2027, 19:20: „dann steht dann irgendwie die vorherige Bildsuche noch drin. Die kann dann eigentlich raus“)
        pg.click('#gpideen .gg-kopf-d [data-id=neubild]'); pg.wait_for_selector('#gpideen [data-id=waehle]'); ck('the next search begins with an empty field and without the last one’s pictures', pg.input_value('#gpideen [data-fsuche]') == '' and not pg.locator('#gpideen [data-id=suchbild]').count())
        pg.fill('#gpideen [data-fsuche]', 'Laube'); pg.keyboard.press('Enter'); da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 12", 10); pg.evaluate('IDEEN.zeige(false); 0'); pg.wait_for_timeout(200); pg.evaluate('IDEEN.zeige(true); 0'); pg.wait_for_selector('#gpideen [data-id=waehle]'); ck('… and so does the window when it is opened anew', pg.input_value('#gpideen [data-fsuche]') == '' and not pg.locator('#gpideen [data-id=suchbild]').count())
        pg.fill('#gpideen [data-fsuche]', 'https://www.pinterest.de/gartenfee_erfunden/lauben-und-glashaeuser/'); pg.keyboard.press('Enter'); ck('a link in the field is no word: the board opens', da(pg, "IDEEN.U.seite === 'brett' && IDEEN.U.brett.name === 'Lauben und Glashäuser'", 20)); pg.click('#gpideen .gg-kopf-d [data-id=neubild]')
        pg.fill('#gpideen [data-fsuche]', 'nichts'); pg.keyboard.press('Enter'); ck('nothing found: said, with a hint that helps', da(pg, "document.querySelector('#gpideen .gp-id-hin')?.innerText.includes('anderes Wort')", 10), text(pg)[:200])
        pg.evaluate("IDEEN.quellen.SUCHE.von = async () => { throw new Error('netz') }; 0"); pg.fill('#gpideen [data-fsuche]', 'Pergola'); pg.keyboard.press('Enter'); ck('no answer: said, and nothing hangs', da(pg, "document.querySelector('#gpideen .gp-id-hin')?.innerText.includes('gleich noch einmal') && !document.querySelector('#gpideen .laeuft')", 10)); pg.context.close()

    if 'suchen' in TEILE:
        pg = seite(b); sammlungen(pg); ck('nobody is asked before somebody has searched', not GEFRAGT)
        tippe(pg, 'Pergola aus Holz'); ok = da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 20", 15); L = kacheln(pg); pg.wait_for_timeout(500); bild(pg, '11-suchen')
        F = sorted((h.split('.')[1], a.get('q') or a['gsrsearch']) for h, p, a in GEFRAGT if 'q' in a or 'gsrsearch' in a); ck('a German word with what it is made of: Commons is asked for the thing, and because it has too few, Openverse once', ok and F == [('openverse', 'wooden pergola'), ('wikimedia', 'incategory:"Pergolas|Pergola|Garden pergolas|Garden pergola" filetype:bitmap'), ('wikimedia', 'pergola filetype:bitmap')], F); ck('the small pictures of Commons come through, without a word about who asks', any(h == 'thumb.wikimedia.org' and not a for h, p, a in GEFRAGT), GEFRAGT[-4:])
        ck('what its title calls by its name and somebody has sorted by hand comes first, then what bears the name; with who made it and under which licence', len(L) == 20 and {t.split(' · ')[0] for t in L[:2]} == {'Pergola im Park 2', 'Pergola im Park 3'} and L[2].startswith('Wooden pergola 4 · Erna 4 · CC BY 2.0') and sum('Otto' in t for t in L) >= 3, L[:4])
        ck('a map, a museum, a room and a party are not among the first, and somebody without clothes never', not re.search(r'map|museum|interior|wedding|nude', ' '.join(L), re.I), L)
        n = len(geholt()); pg.click('#gpideen [data-id=suchbild][data-w="2"]'); ok = da(pg, IDEE, 60); ck('one of them: in large, readable, straight from where it lies and not through our service', ok and lesbar(pg) and len(geholt()) == n and any(h == 'live.staticflickr.com' and p.endswith('_b.jpg') for h, p, a in GEFRAGT), GEFRAGT[-3:])
        ck('… and the way to its page, where its maker and its licence stand', pg.locator('#gpideen a[href="https://www.flickr.com/photos/erna4/4/"]').count() >= 1); bild(pg, '12-gewaehlt')
        antippen(pg, .5, .6); ck('a tap on the bench in it: it can be built', da(pg, "!!document.querySelector('#gpideen [data-id=dilos]')", 60))
        SAMMLUNG['openverse'] = False; SAMMLUNG['zickt'] = True; GEFRAGT.clear(); pg.click('#gpideen .gg-kopf-d [data-id=neubild]'); pg.wait_for_selector('#gpideen [data-id=waehle]'); tippe(pg, 'Hängematte'); ck('one of them silent: the other one will do', da(pg, "(L => L.length > 8 && L.every(e => e.title.includes('Otto')))([...document.querySelectorAll('#gpideen .gp-id-brett button')])", 15) and all('Otto' in t for t in kacheln(pg)), kacheln(pg)[:3])
        pg.evaluate("document.querySelectorAll('#gpideen .gp-id-brett img').forEach(m => (m.loading = 'eager')); 0"); ok = da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 9", 15); L = pg.evaluate("[...document.querySelectorAll('#gpideen .gp-id-brett img')].map(m => [m.src.split('-').pop(), m.naturalWidth > 0])"); ck('a small picture that is refused for a moment is asked for again, one that never comes has no tile', ok and ['5.jpg', True] in L and all(v for _, v in L) and not any(n == '6.jpg' for n, _ in L), L); ck('… and neither has an old photograph without colour', not any(n == '7.jpg' for n, _ in L) and any(p.endswith('-7.jpg') for _, p, _ in GEFRAGT), L); SAMMLUNG['openverse'] = True; SAMMLUNG['zickt'] = False; pg.context.close()
        # on GitHub there is no service of our own; should Flickr let nobody read its pictures one day, Openverse hands them on
        SAMMLUNG['flickr'] = False; n = len(geholt()); pg = seite(b, tuer=False); sammlungen(pg); tippe(pg, 'Pergola'); da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 20", 15); pg.wait_for_timeout(900); i = next((i for i, t in enumerate(kacheln(pg)) if 'Erna' in t), 0); pg.click(f'#gpideen [data-id=suchbild][data-w="{i}"]')
        ok = da(pg, IDEE, 60); ck('without our service, and Flickr closed: the picture comes through Openverse and can be read', ok and lesbar(pg) and len(geholt()) == n and any(h == 'api.openverse.org' and '/thumb/' in p and a.get('full_size') == 'true' for h, p, a in GEFRAGT), GEFRAGT[-3:]); SAMMLUNG['flickr'] = True; pg.context.close()

        # the door to Pixabay and Pexels (Falko, 1.1.2027: „Pixabay, kostenlos“, and at 19:34 better and more of them): asked first, both named beside their pictures. As it was on that day: its store shows every small picture, its own addresses say 429 after some thirty
        Dienst.PIXABAY[0] = True; GEFRAGT.clear(); pg = seite(b); sammlungen(pg); K = {'content-type': 'image/webp', 'access-control-allow-origin': '*'}
        pg.context.route('https://images.pexels.com/**', lambda r: r.fulfill(headers=K, body=BANK)); pg.context.route('https://cdn.pixabay.com/**', lambda r: r.fulfill(status=403, body='') if r.request.url.endswith('g3__340.jpg') else r.fulfill(headers=K, body=BANK)); pg.context.route('https://pixabay.com/**', lambda r: r.fulfill(headers=K, body=BANK) if 'g1_' in r.request.url else r.fulfill(status=429, content_type='text/plain', body='error code: 1015')); tippe(pg, 'Gartenhaus'); ok = da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 20", 15); pg.wait_for_timeout(700); L = kacheln(pg); bild(pg, '13-pixabay')
        ck('the door’s pictures of today come, twenty that show the thing, and nobody else is asked', ok and sum('Pixabay' in t for t in L) == 18 and sum(t.startswith('Wooden garden shed behind a hedge · Otto ') and t.endswith(' · Pexels') for t in L) == 2 and any(t.startswith('gartenhaus, garten · Pia 1 ·') for t in L) and not [h for h, _, a in GEFRAGT if 'gsrsearch' in a or 'q' in a], L[:4]); ck('… asked once, as it was typed, and for Pexels in English at the same time', Dienst.WORTE == [{'q': 'Gartenhaus', 'sprache': 'de', 'seite': '1', 'en': 'garden shed'}], Dienst.WORTE)
        ck('… both are named, each with a way to it', re.search('Die Bilder kommen von\\s+Pexels ↗, Pixabay ↗', text(pg)) and [pg.locator(f'#gpideen a[href="{h}"]').count() for h in ('https://pixabay.com/', 'https://www.pexels.com/')] == [1, 1], text(pg)[-300:])
        ok = da(pg, "(L => L.length === 20 && L.every(m => m.naturalWidth > 0 && m.style.opacity === ''))([...document.querySelectorAll('#gpideen .gp-id-brett img')].map(m => ((m.loading = 'eager'), m)))", 15); L = pg.evaluate("[...document.querySelectorAll('#gpideen .gp-id-brett img')].map(m => m.src.split('/').pop())"); ck('every tile has its picture; where a size is gone, the smallest one', ok and sorted(x for x in L if '__340' not in x and 'a.jpeg' not in x) == ['g3_150.jpg'], L[:4])
        i, j, x = ([t.split(' · ')[1] for t in kacheln(pg)].index(w) for w in ('Pia 1', 'Pia 2', 'Otto 1')); n = len(geholt()); pg.click(f'#gpideen [data-id=suchbild][data-w="{i}"]'); ok = da(pg, IDEE, 60); ck('one of them: in large and readable, straight from Pixabay', ok and lesbar(pg) and not geholt()[n:], geholt()[n:])
        pg.click('#gpideen .gg-kopf-d [data-id=zurueck]'); da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 20", 15); pg.click(f'#gpideen [data-id=suchbild][data-w="{j}"]'); ok = da(pg, IDEE, 60); ck('asked too often there: our own service fetches it', ok and lesbar(pg) and geholt()[n:] == ['https://pixabay.com/get/g2_1280.jpg'], geholt()[n:])
        n = len(geholt()); pg.click('#gpideen .gg-kopf-d [data-id=zurueck]'); da(pg, "document.querySelectorAll('#gpideen .gp-id-brett li').length === 20", 15); pg.click(f'#gpideen [data-id=suchbild][data-w="{x}"]'); ok = da(pg, IDEE, 60); ck('one of Pexels: in large and readable, with who made it and the way to its page', ok and lesbar(pg) and not geholt()[n:] and 'Otto 1, Pexels' in text(pg) and pg.locator('#gpideen a[href="https://www.pexels.com/photo/shed-1/"]').count() >= 1, text(pg)[:300]); bild(pg, '14-pexels'); Dienst.PIXABAY[0] = False; pg.context.close()

    if 'ohne' in TEILE:
        n = len(Dienst.RUFE); pg = seite(b, tuer=False); quelle(pg, 'pinterest'); pg.fill('#gpideen [data-fpin]', '@gartenfee_erfunden'); pg.keyboard.press('Enter'); ck('without our service the boards are there all the same', da(pg, "document.querySelectorAll('#gpideen .gp-id-pinnwaende li').length === 2", 20))
        pg.click('#gpideen [data-id=pinbild]'); ok = da(pg, IDEE, 60) and da(pg, "document.querySelector('#gpideen').innerText.includes('Bild kopieren')", 15); ck('a picture is shown, and it says how it comes in so that it can be looked at', ok and not lesbar(pg) and 'Bild kopieren' in text(pg), text(pg)[:300]); bild(pg, '09-ohne'); ck('… and our service was never asked', len(Dienst.RUFE) == n); pg.context.close()
        # (Falko, 1.1.2027, 17:54, with a picture of Pinterest in a browser that was not let in) the way to it stands first; once it is open the planner fetches the picture by itself
        DRAUSSEN = []
        def dort(r):
            u = urllib.parse.urlparse(r.request.url); DRAUSSEN.append(u.path); k = {'access-control-allow-origin': '*'}
            r.fulfill(headers={**k, 'content-type': 'image/webp'}, body=BANK) if u.path == '/api/holebild' else r.fulfill(headers={**k, 'content-type': 'application/json'}, body=json.dumps({'ok': u.path == '/api/nachbau', 'rest': 9}))
        pg = seite(b, tuer=False, vorher="window.PLANER_FREI = true; window.open = (...a) => { (window.__auf = window.__auf || []).push(a); return null; };"); pg.context.route('https://gartenprobe.pages.dev/**', dort); quelle(pg, 'pinterest'); pg.fill('#gpideen [data-fpin]', '@gartenfee_erfunden'); pg.keyboard.press('Enter'); da(pg, "document.querySelectorAll('#gpideen .gp-id-pinnwaende li').length === 2", 20); pg.click('#gpideen [data-id=pinbild]'); ok = da(pg, "!!document.querySelector('#gpideen [data-id=difrei]')", 60); t = text(pg); bild(pg, '09b-freischalten')
        ck('a browser that is not let in: first the key that opens it, then the two movements', ok and not lesbar(pg) and t.find('Bild selbst holen lassen') < t.find('Bild kopieren') and 'noch nicht freigeschaltet' in t and not DRAUSSEN, t[:400]); pg.click('#gpideen [data-id=difrei]'); ck('a click opens the sign-in beside it', pg.evaluate('window.__auf') == [['https://gartenprobe.pages.dev/auswertung#nachbau', 'gp-frei']])
        zwei = pg.context.new_page(); zwei.goto(f'http://localhost:{port}/planer/frei.html#nachbau=' + 'd' * 24, wait_until='load'); zwei.close(); ok = da(pg, IDEE + ' && IDEEN.werk.lauf(IDEEN.U.I).bild.lesbar', 60); ck('let in there, the picture is fetched and looked at here, without another click', ok and lesbar(pg) and '/api/holebild' in DRAUSSEN, DRAUSSEN); bild(pg, '09c-geholt'); pg.context.close()

    if 'handy' in TEILE:
        pg = seite(b, 390, 780, sprache='en', has_touch=True, is_mobile=True, device_scale_factor=2); L = pg.evaluate("['[data-fsuche]', '.gp-id-wort button', '[data-id=waehle]', '[data-id=quelle]'].map(s => Math.round(document.querySelector('#gpideen ' + s)?.getBoundingClientRect().height || 0))"); bild(pg, '09d-handy'); ck('a telephone: the search, a picture of one’s own, one’s boards – each large enough for a finger', all(h >= 40 for h in L) and 'Strg' not in text(pg) and 'Ctrl' not in text(pg), L)
        pg.tap('#gpideen [data-id=quelle][data-w=pinterest]'); pg.fill('#gpideen [data-fpin]', 'gartenfee_erfunden'); pg.keyboard.press('Enter'); ok = da(pg, "document.querySelectorAll('#gpideen .gp-id-pinnwaende li').length === 2", 20); t = text(pg); bild(pg, '10-handy'); ck('the boards, in English', ok and '45 pictures' in t and not re.search(r'\b(Bilder|Pinnwand|Tippe|Zuletzt)\b', t), t[:300])
        ck('nothing is wider than the screen', pg.evaluate('document.documentElement.scrollWidth') <= 390); pg.context.close()
    ck.errors([e for e in errs if 'Failed to load resource' not in e]); ck.done()

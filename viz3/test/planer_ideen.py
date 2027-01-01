# the general garden planner: ideas out of Pinterest, Instagram, a photo or a 3D file (src/grund/ideen/), walked with real clicks. The pictures are the planner's own
# (planer/beispiele/bilder/), Pinterest and Instagram are played by this file: no test asks the real ones, their robots.txt does not want programs.
#   bild    a picture from the clipboard: what is in it, its corner in the garden and taken back, one thing cut out of it as a body, the file that goes to others, after a reload
#   brett   the link of a public board, whose pictures may only be shown, as Pinterest has it; one of them copied by hand; a screenshot of the whole board; a board nobody may see
#   insta   the link of an Instagram post, and what one cuts out of the screen; a 3D file (GLB)
#   haus    the greenhouse of old windows: from words to the house itself in the garden, on another device too
#   raum    one thing of a picture in three dimensions: it turns in the window, stands in the garden, is still there after a reload
#   muster  one built out of our own pattern book, as soon as it is tapped: nobody has to understand the picture
#   bau     one built after a plan: out of a chat, or from whoever understands pictures (played here). It goes along in a link
#   handy   the same window for a finger; what has to be loaded for three dimensions is asked about first
#   sammlung  a screenshot with several pictures: a thing out of each of them without a single tap, one click puts all of them into the garden, one step back takes them; several photos at once
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_ideen:bild          (needs the website's pictures and models: extra/planer-ideen/tests.txt)
import sys, os, re, json, math, struct, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); BILDER = os.path.join(HIER, '..', 'planer', 'beispiele', 'bilder')
TEILE = lib.parts(['bild', 'brett', 'insta', 'haus', 'huette', 'raum', 'bau', 'muster', 'handy', 'sammlung']); OUT = lib.out('planer_ideen'); ck = lib.Checks('planer_ideen'); errs = []; NETZ = []
foto = lambda n: open(os.path.join(BILDER, n + '.webp'), 'rb').read()
PIN, INSTA = 'https://de.pinterest.com/test/terrasse/', 'https://www.instagram.com/p/DAbc_12-x/'
BRETT = [('ecke-haengematte-tag', ''), ('ecke-abendbank-tag', ' '), ('v-rosengarten-tag', 'Rosengarten mit Kletterrosen'), ('ecke-rosenbogen-tag', 'Rosenbogen mit Bank'), ('ecke-grillabend-tag', ''), ('ecke-teich-tag', 'Ideen')] # (more than half of the pins of a usual board say nothing)

def pinterest(r):
    """what widgets.pinterest.com answers a page that shows a board (their own widget asks the same way)"""
    u = r.request.url; ruf = re.search(r'callback=(\w+)', u).group(1)
    if 'pins/info' in u: # one pin: its words speak of something its picture does not show
        d = {'status': 'success', 'data': [{'id': re.search(r'pin_ids=(\d+)', u).group(1), 'description': 'Gewächshaus mit Schubkarre voller Kräuter', 'images': {'237x': {'url': 'https://i.pinimg.com/237x/aa/ecke-haengematte-tag.jpg', 'width': 237, 'height': 150}}}]}
        r.fulfill(status=200, content_type='application/javascript', body=f'/**/{ruf}({json.dumps(d)});'); return
    pins = [{'id': str(10 ** 12 + i), 'description': t, 'images': {'237x': {'url': f'https://i.pinimg.com/237x/aa/{n}.jpg', 'width': 237, 'height': 150}}} for i, (n, t) in enumerate(BRETT)]
    d = {'status': 'failure', 'code': 404} if 'geheim' in u else {'status': 'success', 'data': {'pins': pins, 'user': {'full_name': 'Test'}, 'board': {'name': 'Terrasse und Rosen', 'url': '/test/terrasse/'}}}
    r.fulfill(status=200, content_type='application/javascript', body=f'/**/{ruf}({json.dumps(d)});')
# (measured on 28.12.2026: only Pinterest's own page may read a picture, everybody may show it)
def pinimg(r): r.fulfill(status=200, content_type='image/webp', headers={'vary': 'Origin', 'access-control-allow-origin': 'https://www.pinterest.com'}, body=foto(r.request.url.split('/')[-1][:-4]))
def schirm(pg, namen, sp=3):
    """what somebody frames on their screen: a board as Pinterest lays it out – columns that are not aligned, words below some of the pictures – as a PNG"""
    return base64.b64decode(pg.evaluate("""async ([N, sp]) => { const c = document.createElement('canvas'), g = c.getContext('2d'), B = 300, H = Array(sp).fill(84); c.width = sp * (B + 16) + 16; c.height = 84 + Math.ceil(N.length / sp) * 270;
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#111'; g.font = '700 30px sans-serif'; g.fillText('Terrasse und Rosen', c.width / 2 - 140, 50); g.font = '600 15px sans-serif';
      for (const [i, n] of N.entries()) { const m = new Image(); m.src = 'beispiele/bilder/' + n + '.webp'; await m.decode(); const s = i % sp, h = 180 + (i % 2) * 24, f = Math.max(B / m.width, h / m.height), x = 16 + s * (B + 16);
        g.drawImage(m, (m.width - B / f) / 2, (m.height - h / f) / 2, B / f, h / f, x, H[s], B, h); if (i % 3) g.fillText('Idee für den Garten', x + 6, H[s] + h + 22); H[s] += h + (i % 3 ? 50 : 16); }
      return c.toDataURL('image/png').split(',')[1]; }""", [namen, sp]))

def seite(b, w=1280, h=631, eigen=False, **kw):
    """the example on the slope; eigen: opened from the first page, as a garden of one's own (only such a one can be shared). The rules of the test's server are left out: the real one sends none"""
    cx = b.new_context(viewport={'width': w, 'height': h}, accept_downloads=True, bypass_csp=True, **kw); cx.add_init_script("try { localStorage.setItem('gp-beispiel-hang-tier', 'schnell'); } catch (e) {}")
    cx.grant_permissions(['clipboard-read', 'clipboard-write']); cx.on('request', lambda r: NETZ.append((r.method, r.url, r.headers.get('referer', ''))))
    cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort())
    cx.route(re.compile(r'^https://widgets\.pinterest\.com/'), pinterest); cx.route(re.compile(r'^https://i\.pinimg\.com/'), pinimg)
    cx.route(re.compile(r'^https://www\.instagram\.com/'), lambda r: r.fulfill(status=200, content_type='text/html', body='<p>Beitrag</p>'))
    pg = cx.new_page(); pg.set_default_timeout(90000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    if eigen: pg.goto(f'http://localhost:{port}/planer/'); pg.click('.gp-beispiel[data-b=hang] .gp-auf'); pg.wait_for_url('**/garten.html?g=*'); pg.goto(pg.url + '&gg&novoegel')
    else: pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel')
    drin(pg); return pg
def drin(pg): pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.IDEEN && !!document.querySelector('.gp-id-tuer')"); pg.wait_for_timeout(500)
# (from here on nothing is drawn: this is about the window, and a machine without a graphics card spends a second on every picture)
def ruhe(pg): pg.evaluate("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()")
bild = lambda pg, n: lib.page_shot(pg, OUT, n)
def bringe(pg, was, dateien=(), **text):
    """paste, or a drop in the middle of the garden: files as [(name, type, bytes)], text as text/plain … (html=, uri=)"""
    pg.evaluate("""([was, F, T]) => { const d = new DataTransfer(); for (const [n, t, b] of F) d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n, { type: t }));
      for (const [k, v] of Object.entries(T)) d.setData({ text: 'text/plain', html: 'text/html', uri: 'text/uri-list' }[k], v);
      if (was === 'paste') return void document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));
      const c = document.querySelector('#stage canvas'), r = c.getBoundingClientRect();
      for (const t of ['dragover', 'drop']) c.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: d, clientX: r.left + r.width * .6, clientY: r.top + r.height / 2 })); }""",
        [was, [[n, t, base64.b64encode(b).decode()] for n, t, b in dateien], text])
def tasten(pg, png):
    """the same as somebody does it: a picture in the clipboard of the browser, and the two keys"""
    pg.evaluate("async b => navigator.clipboard.write([new ClipboardItem({ 'image/png': new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'image/png' }) })])", base64.b64encode(png).decode()); pg.keyboard.press('Control+v')
# (the page is there when it has been drawn: that happens with the next picture, a moment after it was asked for)
# (it is drawn in the next frame, and on a machine without graphics that one takes its time)
AUF = lambda pg, s: (pg.wait_for_function(f"IDEEN.U.seite === '{s}' && !IDEEN.U.warte && document.querySelector('#gpideen').dataset.seite === '{s}'"), pg.evaluate("() => new Promise(ja => requestAnimationFrame(() => requestAnimationFrame(() => ja(true))))"))
FERTIG = lambda pg: pg.wait_for_function('!IDEEN.U.brett.laeuft', timeout=150000)
def HAT(pg, name):
    try: pg.wait_for_function("n => !IDEEN.U.warte && [...document.querySelectorAll('#gpideen .gp-id-marken .gg-chip.on')].some(e => e.innerText.trim() === n)", arg=name, timeout=60000); return True
    except Exception: return False
# (in one call: the window draws itself anew whenever something was found)
wo = lambda pg, s: pg.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }", s)
an = lambda pg: pg.evaluate("[...document.querySelectorAll('#gpideen .gp-id-marken .gg-chip.on')].map(e => e.innerText.trim())")
dinge = lambda pg: pg.evaluate("GBAU.state.items.flatMap(i => (i.o && i.o.moebel) || []).map(m => m.d)")
fremd = lambda: [u for _, u, _ in NETZ if not re.match(r'(https?://localhost|data:|blob:)', u)]
SPART = lambda pg: pg.evaluate("Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true })")
HAND = "GGSZENEN.faengt()"
def ruht(pg):
    # the angle of the thing that turns, as soon as it has stood still for half a second; None: it goes on turning
    try: return pg.evaluate("(async () => { const c = () => (document.querySelector('canvas.dreht') || { dataset: {} }).dataset.winkel; let [w, seit] = [c(), performance.now()]; const ab = seit; while (performance.now() - ab < 7000) { await new Promise(r => setTimeout(r, 50)); if (c() !== w) [w, seit] = [c(), performance.now()]; else if (performance.now() - seit > 500) return w; } return null; })()")
    except Exception as e: print('ruht', e); return None
BANK = (.5, .6) # (where the bench is in ecke-abendbank-tag, as the window crops it)
def stell(pg, knopf):
    """into the hand, and down where it is proposed – two clicks on the same button"""
    pg.click(f'#gpideen [data-id={knopf}]'); pg.wait_for_function(HAND); pg.wait_for_function(f"/Hier hinstellen/.test(document.querySelector('#gpideen [data-id={knopf}]')?.innerText)")
    pg.click(f'#gpideen [data-id={knopf}]'); pg.wait_for_function('!' + HAND)
def speicher(pg): return pg.evaluate("""(async () => ({ wache: GP_WACHE.verstoesse, namen: Object.keys(localStorage).filter(k => !k.startsWith('gp-')), db: (await indexedDB.databases()).map(d => d.name).filter(n => !n.startsWith('gp-')),
    bilder: Object.values(localStorage).some(v => /data:image|blob:/.test(v)) }))()""")

def glb(zacken=0):
    """a red box on legs as a GLB (a ball of so many triangles beside it, when asked for): two metres wide in the file"""
    P, I = [], []
    def kiste(a, e):
        for ax in range(3):
            for s in (0, 1):
                o = len(P); u, v = (ax + 1) % 3, (ax + 2) % 3
                for p, q in ((0, 0), (1, 0), (1, 1), (0, 1)):
                    c = [0, 0, 0]; c[ax] = (a, e)[s][ax]; c[u] = (a, e)[p][u]; c[v] = (a, e)[q][v]; P.append(c)
                I.extend([o, o + 1, o + 2, o, o + 2, o + 3] if s else [o, o + 2, o + 1, o, o + 3, o + 2])
    kiste((-1, .6, -.4), (1, .9, .4)); kiste((-.9, 0, -.3), (-.7, .6, .3)); kiste((.7, 0, -.3), (.9, .6, .3))
    n = int(math.sqrt(zacken / 2))
    if n:
        o = len(P)
        for i in range(n + 1):
            for j in range(n + 1):
                t, f = math.pi * i / n, 2 * math.pi * j / n; P.append((.35 * math.sin(t) * math.cos(f), 1.25 + .35 * math.cos(t), .35 * math.sin(t) * math.sin(f)))
        for i in range(n):
            for j in range(n): a = o + i * (n + 1) + j; I.extend([a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1])
    pos, idx = b''.join(struct.pack('<3f', *p) for p in P), struct.pack(f'<{len(I)}I', *I); lo, hi = [min(p[k] for p in P) for k in range(3)], [max(p[k] for p in P) for k in range(3)]
    J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': 'Rote Bank'}], 'materials': [{'pbrMetallicRoughness': {'baseColorFactor': [.6, .05, .04, 1], 'metallicFactor': 0, 'roughnessFactor': .7}}],
         'meshes': [{'primitives': [{'attributes': {'POSITION': 0}, 'indices': 1, 'material': 0}]}], 'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(P), 'type': 'VEC3', 'min': lo, 'max': hi}, {'bufferView': 1, 'componentType': 5125, 'count': len(I), 'type': 'SCALAR'}],
         'bufferViews': [{'buffer': 0, 'byteOffset': 0, 'byteLength': len(pos)}, {'buffer': 0, 'byteOffset': len(pos), 'byteLength': len(idx)}], 'buffers': [{'byteLength': len(pos) + len(idx)}]}
    j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4); d = pos + idx
    return struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(j) + 8 + len(d)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(d), b'BIN\0') + d

with lib.browser() as b:
    if 'bild' in TEILE:
        pg = seite(b, eigen=True); ck('the garden comes without the small model', not [u for _, u, _ in NETZ if '/blick/' in u or 'ort-wasm' in u])
        pg.click('.gp-id-tuer'); pg.wait_for_selector('#gpideen .gp-id-wege li'); t = pg.inner_text('#gpideen'); bild(pg, '1-fenster')
        ck('one click on the shelf opens the window: three ways in, where the pictures stay, what recognises them', pg.locator('.gp-id-wege li').count() == 3 and all(w in t for w in ('Pinterest', 'Instagram', 'Strg', 'bleiben in diesem Browser', 'Womit erkannt wird')), t)
        q = pg.evaluate("(async () => { const a = document.querySelector('.gp-id-womit a'); const r = await fetch(a.href); return [r.status, (await r.text()).slice(0, 4000)]; })()"); ck('its licences are a click away', q[0] == 200 and all(w in q[1] for w in ('Apache', 'MIT', 'Open Images', 'MediaPipe')), q[0])

        # ---- a picture ----
        bringe(pg, 'paste', [('bild.webp', 'image/webp', foto('ecke-haengematte-tag'))]); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas'); bild(pg, '2-idee'); t = an(pg)
        ck('Strg+V: the hammock in the picture is found on this device', 'Hängematte' in t and 'Hängematte' in pg.inner_text('#gpideen h3'), t); ck('the colours of the picture are taken along', pg.locator('.gp-id-farben[aria-pressed=true] .f i').count() >= 3)
        ck('the model came from the planner itself, and nothing went anywhere', any('/blick/auge-' in u for _, u, _ in NETZ) and not fremd() and all(m == 'GET' for m, _, _ in NETZ), json.dumps([fremd()[:3], [n for n in NETZ if n[0] != 'GET'][:3]]))
        stell(pg, 'garten'); d = dinge(pg); bild(pg, '3-im-garten'); ck('„In meinen Garten“, „Hier hinstellen“: a hammock stands there with things round it', 'haengematte' in d and pg.evaluate('GBAU.state.items.length') >= 3, d)
        pg.keyboard.press('Control+z'); pg.wait_for_function('GBAU.state.items.length === 0'); ck('one step back takes the whole corner', True)

        # ---- one thing out of it ----
        ruhe(pg); pg.click('#gpideen .gp-id-kopf [data-id=liste], #gpideen [data-id=liste]'); AUF(pg, 'liste'); ck('the idea lies in the list', pg.locator('#gpideen .gp-id-l li').count() == 1)
        pg.click('#gpideen .gp-id-l [data-id=auf]'); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b')
        r = wo(pg, '#gpideen .gp-id-bild'); pg.mouse.click(r['x'] + r['width'] * .57, r['y'] + r['height'] * .42); pg.wait_for_selector('#gpideen [data-id=dwahl]'); bild(pg, '4-ausgeschnitten')
        K = pg.evaluate("[...document.querySelectorAll('#gpideen [data-id=dwahl]')].map(e => e.innerText.trim())"); ck('a click in the picture cuts the thing out: this very one, or some of its kind from the library', K[0] == 'Genau dieses' and len(K) >= 2, K)
        pg.locator('#gpideen [data-id=dwahl]').first.click(); pg.click('#gpideen [data-id=dart][data-w=figur]'); pg.wait_for_selector('#gpideen [data-dhoehe]'); stell(pg, 'dhin'); d = dinge(pg); pg.wait_for_function("IDEEN.eigen.L.length === 1"); bild(pg, '5-genau-dieses')
        ck('„Genau dieses“ stands in the garden as a thing of its own', len(d) == 1 and re.match(r'eigen-[rfg]', d[0]), d); nr = d[0].split('-')[-1]
        S = speicher(pg); ck('all of it lies under the planner’s own names, no picture among the plans', not S['wache'] and not S['namen'] and not S['db'] and not S['bilder'], json.dumps(S))
        pg.click('[data-entw=A]'); pg.click('[data-akt=teilen]'); pg.wait_for_selector('dialog[open] [data-tu=datei]:not([disabled])')
        with pg.expect_download() as D: pg.click('dialog[open] [data-tu=datei]')
        D.value.save_as(os.path.join(OUT, 'garten.json')); f = open(os.path.join(OUT, 'garten.json'), encoding='utf8').read(); ck('the file for others holds the thing’s name and not its picture', d[0] in f and 'data:image' not in f and len(f) < 400000, len(f))
        pg.goto(pg.url); drin(pg); pg.wait_for_function(f"IDEEN.eigen.von('{nr}')"); pg.click('.gp-id-tuer'); pg.wait_for_selector('#gpideen .gp-id-stuecke li'); bild(pg, '6-wieder-da')
        ck('after a reload idea and thing are still there', pg.locator('#gpideen .gp-id-l:not(.gp-id-stuecke) li').count() == 1 and dinge(pg) == d, dinge(pg)); ck('still nothing went anywhere', not fremd(), fremd()[:3]); pg.context.close()

    if 'brett' in TEILE:
        NETZ.clear(); pg = seite(b); pg.click('.gp-id-tuer'); pg.wait_for_selector('#gpideen .gp-id-wege li'); ruhe(pg); ck('nobody is asked before somebody brings a link', not fremd(), fremd()[:3])
        bringe(pg, 'paste', text=PIN); AUF(pg, 'brett'); FERTIG(pg); pg.wait_for_function("[...document.querySelectorAll('.gp-id-brett img')].every(m => m.naturalWidth > 1)"); bild(pg, '7-pinnwand'); t, q = an(pg), pg.inner_text('#gpideen')
        ck('the link of a board brings all its pictures, and what the words with them have in common', pg.locator('.gp-id-brett li img').count() == len(BRETT) and '2 × Rosen' in t and all(re.match(r'\d+ × ', z) for z in t), t)
        ck('it says that the pictures could not be looked at, and the one movement that helps', 'zeigt diese Bilder nur' in q and all(w in q for w in ('Umschalt', 'Strg', 'Öffne die Pinnwand', 'jedes Bild')), q[:400])
        w = {u.split('/')[2] for u in fremd()}; ck('only Pinterest was asked, and it does not learn from which page', w == {'widgets.pinterest.com', 'i.pinimg.com'} and not [z for m, u, z in NETZ if 'pin' in u.split('/')[2] and 'garten.html' in z], [list(w), [z for m, u, z in NETZ if 'pin' in u.split('/')[2]][:3]])
        G = pg.evaluate("[...document.querySelectorAll('#gpideen .gp-id-ganze .gg-card')].map(k => [k.dataset.w, !!k.querySelector('img')])"); ck('whole gardens of the same spirit stand below, with their photo', 'vorlage-rosengarten' in [k for k, _ in G] and all(m for _, m in G), G)

        # ---- one of its pictures, copied with the right button; then the whole board as a screenshot ----
        pg.click('#gpideen [data-id=pin][data-w="0"]'); AUF(pg, 'idee'); q = pg.inner_text('#gpideen'); ck('one of them alone: shown large, its hammock not recognised without words, and what helps', 'Hängematte' not in q and 'Bild kopieren' in q and pg.locator('.gp-id-bild img').count() == 1, q)
        pg.locator('.gp-id-bild img').click(button='right'); bringe(pg, 'paste', [('image.png', 'image/webp', foto(BRETT[0][0]))]); pg.wait_for_selector('.gp-id-bild canvas.b'); da = HAT(pg, 'Hängematte'); q = pg.evaluate("[IDEEN.U.L.length, document.querySelector('.gp-id-name a')?.href]")
        ck('„Bild kopieren“, Strg+V: now the hammock is found, and it is still that pin', da and q == [1, f'https://www.pinterest.com/pin/{10 ** 12}/'], [an(pg), q])
        pg.click('#gpideen [data-id=liste]'); AUF(pg, 'brett'); SPART(pg); tasten(pg, schirm(pg, [n for n, _ in BRETT])); pg.wait_for_function('IDEEN.U.brett.eigen'); FERTIG(pg); bild(pg, '8-ausschnitt'); t, q = an(pg), pg.inner_text('#gpideen .gp-id-name')
        B = pg.evaluate("IDEEN.U.brett.pins.map(p => IDEEN.U.brett && Object.entries(p.b).filter(([, w]) => w >= .5).map(([c]) => c))"); ck('a screenshot of the whole board is cut into its pictures, and each is looked at', len(B) == len(BRETT) and all(B) and 'bank' in B[1] and 'rose' in B[2] and pg.locator('.gp-id-samm canvas.f').count() == len(BRETT) and 'Terrasse und Rosen' in q, [B, q]); ck('with „save data“ on, nothing large is fetched before somebody asks for it', '20 MB' in pg.inner_text('#gpideen [data-id=sdarf]') and not [u for _, u, _ in NETZ if '/blick/tiefe-' in u])
        bringe(pg, 'paste', [('image.png', 'image/png', schirm(pg, ['ecke-feuerplatz-tag', 'ecke-abendbank-tag', 'ecke-picknick-tag', 'v-modern-tag']))]); pg.wait_for_function(f'IDEEN.U.brett.pins.length > {len(BRETT)}'); FERTIG(pg); n = pg.evaluate('IDEEN.U.brett.pins.length'); ck('the next screenshot of a long board joins it', len(BRETT) + 3 <= n <= len(BRETT) + 4, n)
        pg.click('#gpideen [data-id=ausbrett]'); AUF(pg, 'idee'); t = an(pg); ck('„Ecke daraus bauen“ makes one idea of the board', len(t) >= 2, t); stell(pg, 'garten'); d = pg.evaluate('GBAU.state.items.length'); ck('… and it stands in the garden after two clicks', d >= 2, d)
        # ---- the link of one pin ----
        bringe(pg, 'paste', text=f'https://www.pinterest.de/pin/{10 ** 12 + 77}/'); AUF(pg, 'idee'); bild(pg, '8b-pin'); q = pg.inner_text('#gpideen')
        ck('the link of one pin shows its picture and the two movements that let the planner see it: no guess out of its words, nothing to set yet', all(w in q for w in ('Noch zwei Handgriffe', 'Bild kopieren', 'Strg')) and not re.search('Gewächshaus|Schubkarre|Kräuter', q) and not pg.locator('#gpideen [data-id=garten]').count() and pg.locator('.gp-id-bild img').count() == 1, q)
        pg.click('#gpideen [data-id=nurworte]'); pg.wait_for_selector('#gpideen [data-id=garten]'); q = pg.inner_text('#gpideen'); ck('the words alone only when somebody asks for them, and it says so', 'Gewächshaus' in q and 'Nur nach den Worten dazu, nicht nach dem Bild' in q, q)
        pg.locator('.gp-id-bild img').click(button='right'); bringe(pg, 'paste', [('image.png', 'image/webp', foto('ecke-haengematte-tag'))]); pg.wait_for_selector('.gp-id-bild canvas.b'); da = HAT(pg, 'Hängematte'); t = an(pg); ck('its picture put in: what it shows counts, not what the words beside it said', da and 'Gewächshaus' not in t and 'Hängematte' in pg.inner_text('#gpideen h3'), t)
        S = speicher(pg); ck('nothing of all that lies among the plans', not S['wache'] and not S['namen'] and not S['db'] and not S['bilder'], json.dumps(S))
        vor = len(fremd()); bringe(pg, 'paste', text='https://de.pinterest.com/ideas/feuerstelle-garten-pergola/957548106631/'); AUF(pg, 'idee'); da = HAT(pg, 'Feuerstelle') and HAT(pg, 'Pergola'); ck('the address of a page about something says what it is about, and nobody is asked', da and len(fremd()) == vor, an(pg))
        bringe(pg, 'paste', text='https://www.pinterest.de/test/geheim/'); pg.wait_for_function("/niemandem ohne Konto/.test(document.body.innerText)"); ck('a board nobody may see: it says so and what works instead', True); pg.context.close()

    if 'insta' in TEILE:
        NETZ.clear(); pg = seite(b); ruhe(pg); bringe(pg, 'paste', text=INSTA + '?igsh=abc'); AUF(pg, 'insta'); t = pg.inner_text('#gpideen'); bild(pg, '9-instagram')
        ck('the link of a post says in one line what to do, and asks nobody', all(w in t for w in ('Nur noch zwei Griffe', 'Umschalt', 'Strg', 'Beitrag zeigen', 'Bei Instagram öffnen')) and not fremd(), t)
        pg.click('#gpideen [data-id=igauf]'); pg.wait_for_selector('#gpideengross iframe'); pg.wait_for_timeout(500); ck('a click shows the post itself, as Instagram embeds it', any(u.startswith(INSTA + 'embed') for u in fremd()), fremd()[-2:])
        bringe(pg, 'paste', [('image.png', 'image/webp', foto('ecke-abendbank-tag'))]); AUF(pg, 'idee'); q = pg.evaluate("(a => a && [a.href, a.innerText])(document.querySelector('#gpideen .gp-id-name a'))"); ck('what one cuts out oneself becomes the idea, with the post as its source', 'Gartenbank' in an(pg) and q and q[0].startswith(INSTA) and 'Instagram' in q[1], [an(pg), q])

        # ---- a finished 3D model ----
        bringe(pg, 'drop', [('Rote Bank.glb', 'model/gltf-binary', glb(90000))]); pg.wait_for_selector('#gpideen [data-id=dhin]'); pg.wait_for_function('!IDEEN.U.warte'); bild(pg, '10-modell')
        M = pg.evaluate("(R => R && { mass: R.mass, vor: R.dreiecke[0], n: R.dreiecke[1] })(IDEEN.ding.S.R)"); ck('a 3D file dropped on the garden is there, made light enough', M and M['vor'] > 80000 and 3000 < M['n'] <= 47000, M)
        pg.fill('#gpideen [data-dname]', 'Rote Bank') if pg.locator('#gpideen [data-dname]').count() else None
        alt = len(dinge(pg)); stell(pg, 'dhin'); d = dinge(pg); ck('… and stands there after two clicks', len(d) == alt + 1 and d[-1].startswith('eigen-m'), d[-2:]); S = speicher(pg); ck('nothing of all that lies among the plans', not S['wache'] and not S['namen'] and not S['db'] and not S['bilder'], json.dumps(S)); pg.context.close()

    if 'haus' in TEILE:
        HAUS = "(m => { const G = []; GAME.scene.traverse(o => o.isMesh && /^altglas/.test(o.material && o.material.name) && /^ding:eigen-h/.test(o.parent.name) && G.push(o.geometry.index.count / 3)); return G; })()"
        NETZ.clear(); pg = seite(b); pg.click('.gp-id-tuer'); pg.wait_for_selector('#gpideen .gp-id-wege li'); ruhe(pg); ck('its surfaces are fetched with the first one, not before', not [u for _, u, _ in NETZ if '/blick/stoff/' in u or 'altglas' in u])
        bringe(pg, 'paste', text='Gewächshaus aus alten Fenstern mit Sukkulenten'); AUF(pg, 'idee'); t = an(pg); ck('described in words it is known: this one, and not a greenhouse out of a catalogue', 'Gewächshaus aus alten Fenstern' in t and 'Gewächshaus' not in t, t)
        stell(pg, 'garten'); d = dinge(pg); H = [x for x in d if str(x).startswith('eigen-h')]; ck('two clicks, and the house stands there', len(H) == 1 and H[0].endswith('-glas'), d)
        pg.wait_for_function(HAUS.replace('return G', 'return G.length >= 7')); n = pg.evaluate(HAUS); ck('… as it is, with frames, panes and pots, light enough', 30000 < sum(n) < 46000, n)
        ck('it says what it is', pg.evaluate("id => GBINNEN.ding(id).name", H[0]) == 'Gewächshaus aus alten Fenstern', H); ck('nothing went anywhere', not fremd(), fremd()[:3]); S = speicher(pg); ck('nothing of all that lies among the plans', not S['wache'] and not S['namen'] and not S['db'] and not S['bilder'], json.dumps(S)); pg.context.close()

    if 'huette' in TEILE:
        # a garden house is never „exactly this one“ out of a bare photograph: the clean cut, or built. The picture is a shed of the planner's own on a green ground
        with open(os.path.join(lib.ROOT, 'viz3', 'extra', 'planer-ideen', 'plaene', 'gartenhaus.json'), encoding='utf8') as f: P = f.read()
        NETZ.clear(); pg = seite(b); ruhe(pg); F = pg.evaluate("""async p => { const B = IDEEN.bau, K = await B.baue(p), R = await B.stueck(K), i = await createImageBitmap(R.bild), c = Object.assign(document.createElement('canvas'), { width: 900, height: 675 }), g = c.getContext('2d'); g.fillStyle = '#cfdbe4'; g.fillRect(0, 0, 900, 675); g.fillStyle = '#6f8f4a'; g.fillRect(0, 380, 900, 295);
          const deck = [[130, 490], [440, 590], [840, 440], [560, 380]]; g.fillStyle = '#a98d6a'; g.beginPath(); deck.forEach(q => g.lineTo(...q)); g.fill(); g.strokeStyle = '#7d6547'; g.lineWidth = 2; for (let i = 1; i < 14; i++) { const a = i / 14, z = (p, q) => [p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a]; g.beginPath(); g.moveTo(...z(deck[0], deck[1])); g.lineTo(...z(deck[3], deck[2])); g.stroke(); } g.drawImage(i, 170, 60, 560, 560); return c.toDataURL('image/png').split(',')[1]; }""", P)
        bringe(pg, 'paste', [('image.png', 'image/png', base64.b64decode(F))]); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); WIE = "(S => ({ was: S.was, art: S.art, raum: S.raum, muster: S.muster, k: S.M && [S.M.x0, S.M.y0, S.M.x1, S.M.y1], U: S.U.length, form: document.querySelector('#gpideen [data-id=dwahl][data-w=form]')?.innerText.trim(), arten: [...document.querySelectorAll('#gpideen [data-id=dart]')].map(e => e.innerText.trim()) }))(IDEEN.ding.S)"
        FERTIG2 = "!IDEEN.ding.S.laeuft && IDEEN.ding.S.M && !IDEEN.ding.S.such"; tipp = lambda x, y: (pg.evaluate("([x, y]) => void IDEEN.ding.tippe(IDEEN.U.I, x, y)", [x, y]), pg.wait_for_function(FERTIG2), pg.wait_for_selector('#gpideen [data-id=dwahl][data-w=form]'))
        tipp(.5, .6); q = pg.evaluate(WIE); ck('a tap on its wall gives the whole house, and not the deck it stands on', q['k'][1] < .3 and .68 < q['k'][3] < .78 and .42 < q['k'][2] - q['k'][0] < .56, json.dumps(q)); ck('… it is called its front, or what was built like it, never „Genau dieses“', q['form'] in ('Nur die Vorderseite', 'Nachgebaut') and 'Räumlich' not in q['arten'] and 'Vorderseite' in q['arten'], json.dumps(q)); ck('… and nobody bulges it out of the photograph by himself', q['raum'] == '', json.dumps(q)); bild(pg, '17-haus')
        k = q['k']; ck('the part alone is one click away', pg.locator('#gpideengross .teil').is_visible(), json.dumps(q)); pg.click('#gpideengross .teil'); pg.wait_for_function(FERTIG2); q = pg.evaluate(WIE); ck('„Nur dieses Teil“: less than the house, at the same place', (q['k'][2] - q['k'][0]) * (q['k'][3] - q['k'][1]) < .8 * (k[2] - k[0]) * (k[3] - k[1]), [k, q['k']]); bild(pg, '18-teil')
        # the scissors do not come: once more by itself with the small ones; they hang: after some seconds it is said, with a button
        pg.evaluate("() => { const A = IDEEN.auge; window.WAR = A.umrisse; A.umrisse = async () => { throw new Error('getImageData'); }; }"); tipp(.5, .6); q = pg.evaluate("[IDEEN.ding.S.mal, !!IDEEN.ding.S.M]"); ck('cannot they read the picture, others take over', q == [1, True], q)
        pg.evaluate("() => { IDEEN.auge.umrisse = () => new Promise(() => {}); void IDEEN.ding.tippe(IDEEN.U.I, .5, .6); }"); pg.wait_for_selector('#gpideen [data-id=dnochmal]', timeout=20000); t = pg.inner_text('#gpideen'); ck('nothing says „cutting it out …“ for ever', 'länger als sonst' in t, t); bild(pg, '19-haengt'); pg.click('#gpideen [data-id=dnochmal]'); pg.wait_for_function(FERTIG2); ck('… and a second try gets there', pg.evaluate("IDEEN.ding.S.mal") == 1); ck('nothing went anywhere', not fremd(), fremd()[:3]); pg.context.close()

    if 'raum' in TEILE:
        TIEF = lambda: [u for _, u, _ in NETZ if '/blick/tiefe-' in u]
        NETZ.clear(); pg = seite(b); ruhe(pg); bringe(pg, 'paste', [('bild.webp', 'image/webp', foto('ecke-abendbank-tag'))]); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); ck('a picture alone does not fetch the large network', not TIEF())
        r = wo(pg, '#gpideen .gp-id-bild'); pg.mouse.click(r['x'] + r['width'] * BANK[0], r['y'] + r['height'] * BANK[1]); pg.wait_for_selector('#gpideen [data-id=dart][data-w=raum]'); pg.click('#gpideen [data-id=dart][data-w=raum]'); pg.wait_for_selector('#gpideen .gp-id-stueck.wird [role=status]'); ck('a tap: this very thing is made in three dimensions, and the window says so', 'räumlich' in pg.inner_text('#gpideen .gp-id-stueck'), pg.inner_text('#gpideen')); bild(pg, '14-wird')
        pg.wait_for_function("['da', 'nichts'].includes(IDEEN.ding.S.raum)"); K = pg.evaluate("(S => ({ raum: S.raum, was: S.was, mass: S.K && S.K.mass, n: S.K && S.K.idx.length / 3, hinten: S.K && S.K.hinten, nan: S.K && S.K.pos.some(v => !Number.isFinite(v)) }))(IDEEN.ding.S)")
        ck('there is a body: as tall as such things are, light enough', K['raum'] == 'da' and .6 < K['mass'][1] < 1.2 and .8 < K['mass'][0] < 3 and .2 < K['mass'][2] < 2 and 2000 < K['n'] < 22000 and not K['nan'], json.dumps(K)); ck('its network came once, from the planner itself', len(TIEF()) == 1 and not fremd(), [TIEF(), fremd()[:3]])
        pg.wait_for_selector('#gpideen canvas.dreht[data-winkel]'); w = pg.evaluate("document.querySelector('canvas.dreht').dataset.winkel"); pg.wait_for_function("w => document.querySelector('canvas.dreht').dataset.winkel !== w", arg=w); ck('it turns by itself', True); bild(pg, '15-dreht')
        r = wo(pg, 'canvas.dreht'); pg.mouse.move(r['x'] + r['width'] / 2, r['y'] + 90); pg.mouse.down(); pg.mouse.move(r['x'] + r['width'] / 2 - 90, r['y'] + 90, steps=3); pg.mouse.up()
        # (left alone it goes on turning for 18 s; the last picture of the hand may come a little late)
        w = ruht(pg); pg.wait_for_timeout(500); ck('whoever takes hold of it turns it, and it stays so', w and pg.evaluate("document.querySelector('canvas.dreht').dataset.winkel") == w, w)
        ck('what the picture does not show is called a guess', 'geraten' in pg.inner_text('#gpideen')); stell(pg, 'dhin'); d = dinge(pg); ck('two clicks, and it stands in the garden', len(d) == 1 and d[0].startswith('eigen-m'), d); nr = d[0].split('-')[-1]
        q = pg.evaluate("(Z => { const S = GBSZENEN.finde(Z).seite, K = IDEEN.ding.S.K; return [S, Math.round(-K.dreh * 180 / Math.PI), K.eins]; })(IDEEN.ding.S.Z.id)"); ck('one looks at it first from where the picture does, and it is in one piece', isinstance(q[0], int) and abs(q[0] - q[1]) <= 1 and q[2] > .95, q)
        pg.wait_for_function("n => { let g = 0; GAME.scene.traverse(o => { if (o.isMesh && o.material && o.material.name === 'eigen' && o.material.map) g = Math.max(g, o.geometry.index.count / 3); }); return g > 2000; }", arg=0); ck('… with the picture on it', True); bild(pg, '16-steht')
        pg.click('#gpideen [data-id=dart][data-w=flach]'); pg.wait_for_function("GBAU.state.items.flatMap(i => (i.o && i.o.moebel) || []).some(m => m.d.startsWith('eigen-f'))"); pg.click('#gpideen [data-id=dart][data-w=raum]'); pg.wait_for_function("GBAU.state.items.flatMap(i => (i.o && i.o.moebel) || []).some(m => m.d.startsWith('eigen-m'))"); ck('another form, and back again, where it stands', len(dinge(pg)) == 1, dinge(pg))
        S = speicher(pg); ck('nothing of all that lies among the plans', not S['wache'] and not S['namen'] and not S['db'] and not S['bilder'], json.dumps(S)); ck('nothing went anywhere', not fremd() and all(m == 'GET' for m, _, _ in NETZ), fremd()[:3])
        pg.goto(pg.url); drin(pg); pg.wait_for_function(f"IDEEN.eigen.von('{nr}')"); q = pg.evaluate(f"(async () => {{ const R = IDEEN.eigen.von('{nr}'), G = await new Promise(ja => GBINNEN.ding(IDEEN.eigen.id(R)).macht(ja)); let n = 0; G.traverse(o => o.isMesh && (n += o.geometry.index.count / 3)); return [R.raum, R.bild && R.bild.size > 500, n]; }})()"); ck('after a reload it is still there, body and picture', q[0] is True and q[1] and q[2] > 2000, q)
        # (whatever part of the bench is tapped, the whole bench is meant: id_ganz.js in the real worker, with what its head has learned)
        q = pg.evaluate("""async ([d, L]) => { const i = new Image(); i.src = 'data:image/webp;base64,' + d; await i.decode(); const c = document.createElement('canvas'); [c.width, c.height] = [i.naturalWidth, i.naturalHeight]; c.getContext('2d').drawImage(i, 0, 0); const A = [];
            for (const p of L) { const R = await IDEEN.auge.ganz(c, 'bank', p); A.push(R && [R.b, R.h, R.m.length, R.ganz, ...R.kasten]); } return A; }""", [base64.b64encode(foto('ecke-abendbank-tag')).decode(), [[.44, .53], [.54, .62]]])
        def deckt(a, k=(.383, .365, .711, .743)): s = max(0, min(a[2], k[2]) - max(a[0], k[0])) * max(0, min(a[3], k[3]) - max(a[1], k[1])); return s / ((a[2] - a[0]) * (a[3] - a[1]) + (k[2] - k[0]) * (k[3] - k[1]) - s)
        ck('a tap on its back or its seat gives the whole bench', all(r and r[2] == r[0] * r[1] and abs(r[0] / r[1] - 5 / 3) < .01 and 0 < r[3] < 1 and deckt(r[4:]) > .7 for r in q), json.dumps(q))
        # (a plant behind the pane of a greenhouse: the first cut is a pane, the whole outline is the house, and that is asked about once more. The picture is the planner's own)
        with open(os.path.join(lib.ROOT, 'viz3', 'planer', 'blick', 'stoff', 'altglas.webp'), 'rb') as f: F = f.read()
        bringe(pg, 'paste', [('bild.webp', 'image/webp', F)]); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); pg.evaluate('void IDEEN.ding.tippe(IDEEN.U.I, .66, .46)'); pg.wait_for_function("!IDEEN.ding.S.laeuft && IDEEN.ding.S.M && (IDEEN.ding.S.was === 'altglas' || ['da', 'nichts'].includes(IDEEN.ding.S.raum))"); q = pg.evaluate("(S => [S.was, S.name, S.hoehe, S.wahl, S.karten.map(k => k.name), S.M.y1 - S.M.y0])(IDEEN.ding.S)")
        ck('a pane is tapped, the house is meant: it is called what it is, as tall as such a house, the one the planner draws comes first', q[0] == 'altglas' and 'alten Fenstern' in q[1] and q[2] == 2.3 and q[3] != 'form' and 'alten Fenstern' in q[4][0] and q[5] > .7, q); ck('… with its front alone beside it, which nobody calls „Genau dieses“', 'Nur die Vorderseite' in pg.inner_text('#gpideen [data-id=dwahl][data-w=form]') and pg.locator('#gpideen [data-id=dwahl][data-w=form]').count() == 1 and pg.locator('#gpideen [data-id=dwahl].on').get_attribute('data-w') == q[3], q); bild(pg, '16b-topf-im-haus'); pg.context.close()

    if 'bau' in TEILE:
        def plan(n):
            with open(os.path.join(lib.ROOT, 'viz3', 'extra', 'planer-ideen', 'plaene', n + '.json'), encoding='utf8') as f: return f.read()
        BAUER = lambda: [u for _, u, _ in NETZ if '/lazy/bauen-' in u]
        # (how many triangles a thing of the garden has, and whether anything of it is a photograph but the planner's own timber, paint and clay)
        NETZE = "async d => { const G = await new Promise(ja => GBINNEN.ding(d).macht(ja)); let n = 0, foto = false; G.traverse(o => { if (!o.isMesh) return; n += o.geometry.index.count / 3; for (const m of [o.material].flat()) if (m.map && !m.map.isDataTexture && !/blick\\/stoff\\//.test((m.map.image || {}).src)) foto = true; }); return [n, foto, GBINNEN.ding(d).name]; }"
        NETZ.clear(); pg = seite(b, eigen=True); ruhe(pg); ck('the program that builds comes when somebody needs it, not before', not BAUER())
        bringe(pg, 'paste', text='Gern, hier ist die Anleitung:\n\n```json\n' + plan('bank') + '\n```\nViel Freude damit!'); pg.wait_for_function("IDEEN.ding.S.bau === 'da' && IDEEN.ding.S.R"); q = pg.evaluate("(S => [S.name, S.hoehe, S.B.dreiecke, S.B.mass])(IDEEN.ding.S)")
        ck('a building plan out of a chat, with all the words around it: the planner builds it', q[0] == 'Weiße Gartenbank' and .8 < q[1] < 1 and 5000 < q[2] < 30000 and len(BAUER()) == 1, q); ck('… and says what nobody saw', 'Hinten' in pg.inner_text('#gpideen'), pg.inner_text('#gpideen')); q = re.search(r'Kostet geschätzt ([\d.]+) bis ([\d.]+) €', pg.inner_text('#gpideen')); ck('… and what such a bench costs, estimated', q and 30 < int(q[1].replace('.', '')) < int(q[2].replace('.', '')) < 1500, q and q[0])
        pg.wait_for_selector('#gpideen canvas.dreht[data-winkel]'); w = pg.evaluate("document.querySelector('canvas.dreht').dataset.winkel"); pg.wait_for_function("w => document.querySelector('canvas.dreht').dataset.winkel !== w", arg=w); ck('it turns, so that one sees its back', True); bild(pg, '20-gebaut')
        stell(pg, 'dhin'); d = dinge(pg); ck('two clicks, and it stands in the garden', len(d) == 1 and d[0].startswith('eigen-b'), d); nr = d[0].split('-')[-1]; q = pg.evaluate(NETZE, d[0]); ck('… all of it, and nothing of it is a photograph', q[0] > 5000 and not q[1] and q[2] == 'Weiße Gartenbank', q); q = pg.evaluate("[GBINNEN.ding(%r).preis, GBINNEN.ding(%r).text, document.querySelector('#gg, body').innerText.match(/[\\d.]+ €/g)]" % (d[0], d[0])); ck('… and the garden does not say it is free', q[0] > 30 and 'geschätzt' in q[1], q)
        KEY = "(n => Object.keys(localStorage).filter(k => k.endsWith('-ideen-bau-v1') && localStorage[k].includes(n)))"; pg.wait_for_function(f"n => {KEY}(n).length === 1", arg=nr); S = speicher(pg); ck('its plan lies with the garden, no picture does', not S['wache'] and not S['namen'] and not S['db'] and not S['bilder'], json.dumps(S))
        bringe(pg, 'paste', text='{"name": "Etwas", "parts": [{"is": "nichts", "at": [0, 0, 0], "und": "so weiter, und so weiter"}]}'); pg.wait_for_function("IDEEN.ding.S.bau === 'nichts'"); w = "document.querySelector('#gpideen').innerText.includes('nicht vollständig')"  # (the window is drawn a moment after the answer is known)
        try: pg.wait_for_function(w, timeout=10000); q = True
        except Exception: q = False
        ck('what is no plan says so', q, pg.inner_text('#gpideen'))
        # somebody who understands pictures: here it is played
        bringe(pg, 'paste', [('bild.webp', 'image/webp', foto('ecke-abendbank-tag'))]); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); pg.evaluate("t => { window.GEZEIGT = []; IDEEN.bau.S.wer = async q => { const g = q.umriss.getContext('2d').getImageData(0, 0, q.umriss.width, q.umriss.height).data; let n = 0; for (let i = 0; i < g.length; i += 4) n += g[i] > 127; GEZEIGT.push([q.bild.width, q.bild.height, q.umriss.width, q.umriss.height, n / (g.length / 4), q.sprache]); return t; }; }", plan('brunnen'))
        r = wo(pg, '#gpideen .gp-id-bild'); pg.mouse.click(r['x'] + r['width'] * BANK[0], r['y'] + r['height'] * BANK[1]); pg.wait_for_function("!IDEEN.ding.S.laeuft && IDEEN.ding.S.M"); pg.click('#gpideen [data-id=dwahl][data-w=form]'); pg.click('#gpideen [data-id=dart][data-w=bau]'); pg.wait_for_function("IDEEN.ding.S.bau === 'da' && IDEEN.ding.S.art === 'bau'")
        q = pg.evaluate("[GEZEIGT, IDEEN.ding.S.name, IDEEN.ding.S.hoehe]"); g = q[0][0]; ck('a tapped thing, „Gebaut“: who understands pictures is shown the piece and its outline, once', len(q[0]) == 1 and g[:2] == g[2:4] and .15 < g[4] < .8 and g[5] == 'de', q); ck('… and its plan is built, name and height with it', q[1] == 'Ziehbrunnen' and 1.5 < q[2] < 1.8, q); bild(pg, '21-gebaut-nach-bild')
        stell(pg, 'dhin'); d = dinge(pg); ck('it stands beside the first', len(d) == 2 and d[1].startswith('eigen-b'), d); pg.click('#gpideen [data-id=dart][data-w=flach]'); pg.wait_for_function("GBAU.state.items.flatMap(i => (i.o && i.o.moebel) || []).some(m => m.d.startsWith('eigen-f'))"); pg.click('#gpideen [data-id=dart][data-w=bau]'); pg.wait_for_function("GBAU.state.items.flatMap(i => (i.o && i.o.moebel) || []).filter(m => m.d.startsWith('eigen-b')).length === 2"); ck('another form, and back again, without asking anybody twice', pg.evaluate('GEZEIGT.length') == 1 and len(dinge(pg)) == 2, dinge(pg)); D = dinge(pg)
        # laid over its picture: a shed of the planner's own on a green ground, and a plan of it that has it a third too broad. It stays as broad as the plan says: whoever wrote it has seen
        # the whole photograph, what was cut out of it may end at a bush (19 plans after real photographs, 1.1.2027: made to fit, seven came out worse and none better)
        FOTO = """async p => { const B = IDEEN.bau, K = await B.baue(p), R = await B.stueck(K), i = await createImageBitmap(R.bild), c = Object.assign(document.createElement('canvas'), { width: 900, height: 675 }), g = c.getContext('2d'); g.fillStyle = '#cfdbe4'; g.fillRect(0, 0, 900, 675); g.fillStyle = '#6f8f4a'; g.fillRect(0, 380, 900, 295); g.drawImage(i, 170, 60, 560, 560);
          B.S.wer = async () => JSON.stringify({ ...K.plan, fit: [1.33, 1, 1] }); return [K.mass, c.toDataURL('image/png').split(',')[1]]; }"""
        W, F = pg.evaluate(FOTO, plan('gartenhaus')); bringe(pg, 'paste', [('image.png', 'image/png', base64.b64decode(F))]); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); r = wo(pg, '#gpideen .gp-id-bild'); pg.mouse.click(r['x'] + r['width'] * .5, r['y'] + r['height'] * .55); pg.wait_for_function("!IDEEN.ding.S.laeuft && IDEEN.ding.S.M"); pg.click('#gpideen [data-id=dwahl][data-w=form]'); pg.click('#gpideen [data-id=dart][data-w=bau]'); pg.wait_for_function("IDEEN.ding.S.bau === 'da' && IDEEN.ding.S.art === 'bau' && IDEEN.ding.S.B")
        q = pg.evaluate("(K => [K.mass, K.passt && K.passt.deckt])(IDEEN.ding.S.B)"); ck('a built thing is laid over its picture, from the side it is seen there, and as broad as its plan says', q[1] and q[1] > .8 and abs(q[0][0] / q[0][1] - 1.33 * W[0] / W[1]) < .05 * W[0] / W[1], [W, q]); pg.wait_for_selector('#gpideen canvas.dreht[data-winkel]'); bild(pg, '22-auf-dem-foto'); DECK = "getComputedStyle(document.querySelector('#gpideen canvas.foto')).opacity"
        pg.click('#gpideen [data-id=dfoto]'); pg.wait_for_function(f"+{DECK} > .95"); ck('„Foto“ lays the picture over it', pg.get_attribute('#gpideen [data-id=dfoto]', 'aria-pressed') == 'true'); bild(pg, '23-foto-darueber'); r = wo(pg, '#gpideen canvas.dreht'); pg.mouse.move(r['x'] + 90, r['y'] + 90); pg.mouse.down(); pg.mouse.move(r['x'] + 150, r['y'] + 90, steps=4); pg.mouse.up(); pg.wait_for_function(f"+{DECK} < .05"); ck('… and whoever turns it sees it again', True)
        # the garden sent as a link, opened in a browser that has never seen any of it
        pg.click('#gpideen [data-id=zu]') if pg.locator('#gpideen [data-id=zu]').count() else pg.evaluate('IDEEN.zeige(false)'); pg.click('[data-entw=A]'); pg.click('[data-akt=teilen]'); pg.click('dialog[open] [data-tu=link]:not([disabled])'); pg.wait_for_selector('.gp-meldung'); link = pg.evaluate('navigator.clipboard.readText()'); ck('a link has room for both', '#garten=1.' in link and len(link) < 8000, len(link)); ck('nothing went anywhere', not fremd() and all(m == 'GET' for m, _, _ in NETZ), fremd()[:3]); pg.context.close()
        NETZ.clear(); pg = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True).new_page(); pg.set_default_timeout(90000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.goto(link); pg.wait_for_selector('dialog.gp-gast[open]'); pg.keyboard.press('Enter'); pg.wait_for_url('**/garten.html?g=*'); pg.goto(pg.url + '&gg&novoegel'); drin(pg); ruhe(pg)
        q = [pg.evaluate(NETZE, d) for d in D]; ck('whoever gets it sees both as they are, with their names, though nothing of them lies in this browser', [e[2] for e in q] == ['Weiße Gartenbank', 'Ziehbrunnen'] and all(e[0] > 5000 and not e[1] for e in q) and pg.evaluate('IDEEN.eigen.L.length') == 0, q); pg.context.close()

    if 'muster' in TEILE:
        BAUER = lambda: [u for _, u, _ in NETZ if '/lazy/bauen-' in u or '/blick/muster.json' in u]; STEHT = "!IDEEN.ding.S.laeuft && (IDEEN.ding.S.leer || (IDEEN.ding.S.M && ['da', 'nichts'].includes(IDEEN.ding.S.muster) && !IDEEN.ding.S.such))"
        WER = "(S => ({ art: S.art, wahl: S.wahl, was: S.was, name: S.name, hoehe: S.hoehe, muster: S.B && S.B.muster, sicher: S.B && S.B.sicher, deckt: S.B && S.B.deckt, z: S.B && S.B.z, mass: S.B && S.B.mass, ms: S.B && S.B.ms, n: S.B && S.B.dreiecke, mats: S.B && S.B.plan.mats }))(IDEEN.ding.S)"
        def tippe(x, y): r = wo(pg, '#gpideen .gp-id-bild'); pg.mouse.click(r['x'] + r['width'] * x, r['y'] + r['height'] * y); pg.wait_for_function(STEHT)
        NETZ.clear(); pg = seite(b); ruhe(pg); bringe(pg, 'paste', [('bild.webp', 'image/webp', foto('ecke-abendbank-tag'))]); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); ck('the pattern book comes with the first tap, not before', not BAUER())
        tippe(*BANK); q = pg.evaluate(WER); ck('a tapped bench is built at once, and nobody had to understand the picture', q['art'] == 'bau' and q['muster'] == 'bank' and q['sicher'] == 2 and q['was'] == 'bank' and q['deckt'] > .6, json.dumps(q)); ck('… as tall and as broad as benches are, light enough', .7 < q['mass'][1] < 1.1 and .9 < q['mass'][0] < 2.6 and 500 < q['n'] < 30000, json.dumps(q)); ck('the book and the program came once, from the planner itself', len(BAUER()) == 2 and not fremd(), [BAUER(), fremd()[:3]])
        pg.wait_for_function("document.querySelector('#gpideen').innerText.includes('Ähnlich nachgebaut')"); t = pg.inner_text('#gpideen'); ck('the window says it is something like it, and where exactly this one comes from', 'Ganz genau wird es mit deiner KI' in t and 'Kostet geschätzt' in t, t); pg.wait_for_selector('#gpideen .gebaut canvas.dreht[data-winkel]'); bild(pg, '30-vom-muster')
        pg.wait_for_function("['da', 'nichts'].includes(IDEEN.ding.S.raum) && !IDEEN.ding.S.such"); q = pg.evaluate(WER); ck('„Räumlich“ is ready beside it, and does not push itself to the front', q['art'] == 'bau' and q['muster'] == 'bank', json.dumps(q)); pg.click('#gpideen [data-id=dart][data-w=raum]'); pg.wait_for_function("document.querySelector('#gpideen').innerText.includes('geraten')"); pg.click('#gpideen [data-id=dart][data-w=bau]'); pg.wait_for_function("document.querySelector('#gpideen').innerText.includes('Ähnlich nachgebaut')"); ck('another form, and back again', True)
        pg.wait_for_selector('#gpideen [data-id=kiauf]'); ck('whoever wants it still more exact can ask their own AI, from the beginning', 'Mit meiner KI nachbauen' in pg.inner_text('#gpideen [data-id=kiauf]')); stell(pg, 'dhin'); d = dinge(pg); ck('two clicks, and it stands in the garden', len(d) == 1 and d[0].startswith('eigen-b'), d); S = speicher(pg); ck('nothing of all that lies among the plans', not S['wache'] and not S['namen'] and not S['db'] and not S['bilder'], json.dumps(S))
        # the better cut comes late (only when the first one is not said to be the whole thing), and only half of the bench is in it: what is shown stays as it is. With most of it in it it is looked for once more, and about what somebody has taken nothing changes at all
        pg.evaluate("""() => { const A = IDEEN.auge; window.WAR = [A.raum, A.koerper, A.ganz]; A.ganz = async (...a) => { const r = await WAR[2](...a); return r && { ...r, ganz: 0 }; }; A.koerper = async () => null; A.raum = async (c, bild, punkte = [], g) => { if (!punkte.length) return null; await new Promise(ja => (window.SPAET = ja)); let [a, z] = [g.b, 0]; g.m.forEach((v, i) => v > 127 && ((a = Math.min(a, i % g.b)), (z = Math.max(z, i % g.b)))); return { b: g.b, h: g.h, m: Uint8Array.from(g.m, (v, i) => (i % g.b < a + (z - a) * TEIL ? 0 : v)) }; }; window.TEIL = .5; }""")
        WIE = "(S => ({ dasselbe: S.B === K1, name: S.name, hoehe: S.hoehe, art: S.art, was: S.was, hand: IDEEN.ding.hand(), steht: !S.RB || S.RB.plan === K1.text }))(IDEEN.ding.S)"; NOCHMAL = "() => { window.K1 = IDEEN.ding.S.B; window.M1 = IDEEN.ding.S.M; SPAET(); }"
        pg.evaluate('IDEEN.ding.weg()'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); tippe(*BANK); pg.evaluate(NOCHMAL); vor = pg.evaluate(WIE); pg.wait_for_function("IDEEN.ding.S.M !== M1 && !IDEEN.ding.S.such && ['da', 'nichts'].includes(IDEEN.ding.S.raum)"); q = pg.evaluate(WIE); ck('a second look at half of it: the bench stays the bench it is', vor['art'] == 'bau' and q == vor, [vor, q])
        pg.evaluate('(window.TEIL = .2, IDEEN.ding.weg())'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); tippe(*BANK); pg.evaluate(NOCHMAL); pg.wait_for_function('!!IDEEN.ding.S.such'); pg.click('#gpideen [data-id=dhin]'); pg.wait_for_function("IDEEN.ding.hand() === 'hand'"); pg.wait_for_function("IDEEN.bau.S.offen.size === 0 && !IDEEN.ding.S.such && IDEEN.ding.S.raum === 'nichts'"); q = pg.evaluate(WIE); ck('… and taken while it was looked at again, it is what was shown', q['dasselbe'] and q['steht'] and q['hand'] == 'hand' and q['name'] == vor['name'] and q['hoehe'] == vor['hoehe'], [vor, q])
        pg.evaluate("() => { [IDEEN.auge.raum, IDEEN.auge.koerper, IDEEN.auge.ganz] = WAR; }"); pg.click('#gpideen [data-id=leg]'); pg.wait_for_function("IDEEN.ding.hand() !== 'hand'")
        # a shed of the planner's own, red and a quarter broader than in the book, on a green ground: found, and built in its measures and its colour
        FOTO = """async ([id, rot, fit]) => { const B = IDEEN.bau, L = await (await fetch('blick/muster.json')).json(), m = L.find(m => m.id === id), gilt = w => { const [, k, nicht, v] = /^(\\w+)(!?)=(.+)$/.exec(w); return v.split('|').includes(String(m.vary[k][0])) !== !!nicht; }, p = { ...m, kind: 'gartenhaus', parts: m.parts.filter(t => [t.if || []].flat().every(gilt)), fit }; for (const k of Object.keys(p.mats)) if (p.mats[k].kind === 'planks' || p.mats[k].kind === 'wood') p.mats[k] = { ...p.mats[k], color: rot }; const K = await B.baue(p), i = await createImageBitmap(await (await B.bild(K, 620, { turn: -32, tilt: 8 })).convertToBlob?.() || await new Promise(async ja => (await B.bild(K, 620, { turn: -32, tilt: 8 })).toBlob(ja))), c = Object.assign(document.createElement('canvas'), { width: 900, height: 675 }), g = c.getContext('2d'); g.fillStyle = '#cfdbe4'; g.fillRect(0, 0, 900, 675); g.fillStyle = '#6f8f4a'; g.fillRect(0, 380, 900, 295); g.drawImage(i, 170, 40, 560, 560); return [K.mass, c.toDataURL('image/png').split(',')[1]]; }"""
        W, F = pg.evaluate(FOTO, ['haus-giebel', '9c3a2e', [1.25, 1, .9]]); bringe(pg, 'paste', [('image.png', 'image/png', base64.b64decode(F))]); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); tippe(.5, .55); q = pg.evaluate(WER); bild(pg, '31-haus-vom-muster')
        ck('a shed: found in the book, and shown', q['art'] == 'bau' and (q['muster'] or '').startswith('haus-') and q['deckt'] > .8, json.dumps(q)); ck('… as broad for its height as in the picture', q['mass'] and abs(q['mass'][0] / q['mass'][1] - W[0] / W[1]) < .3 * W[0] / W[1], [W, q['mass']]); R = [[int(m['color'][i:i + 2], 16) for i in (0, 2, 4)] for m in (q['mats'] or {}).values() if m.get('color') and len(m['color']) == 6]; ck('… and red like there', any(f[0] > 1.5 * f[1] and f[0] > 1.5 * f[2] for f in R), R)
        # what is in no book stays what it is: made in three dimensions, and nothing is claimed
        bringe(pg, 'paste', [('bild.webp', 'image/webp', foto('ecke-haengematte-tag'))]); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); tippe(.75, .25); q = pg.evaluate(WER); ck('a tree is no bench: nothing is built that the picture does not show', not q['muster'] or q['sicher'] < 2, json.dumps(q)); bild(pg, '32-kein-muster'); ck('nothing went anywhere', not fremd() and all(m == 'GET' for m, _, _ in NETZ), fremd()[:3]); pg.context.close()

    if 'handy' in TEILE:
        NETZ.clear(); pg = seite(b, 390, 780, is_mobile=True, has_touch=True); ruhe(pg); pg.evaluate('IDEEN.zeige(true)'); pg.wait_for_selector('#gpideen .gp-id-wege li'); pg.wait_for_timeout(400); t = pg.inner_text('#gpideen'); bild(pg, '11-handy')
        passt = "(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, [r.left, r.top, r.right, r.bottom].map(Math.round)]; })('%s')"
        q = pg.evaluate(passt % '#gpideen'); ck('for a finger: choose a picture, no key and no mouse, and it fits', 'Bild auswählen' in t and not re.search(r'Strg|Klick|⌘|herüberziehen', t) and q[0], [q, t])
        with pg.expect_file_chooser() as F: pg.tap('#gpideen [data-id=waehle]')
        F.value.set_files(os.path.join(BILDER, 'ecke-haengematte-tag.webp')); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); r = wo(pg, '#gpideen .gp-id-bild')
        pg.touchscreen.tap(r['x'] + r['width'] * .57, r['y'] + r['height'] * .42); pg.wait_for_selector('#gpideen [data-id=dwahl]'); pg.wait_for_timeout(400); bild(pg, '12-handy-ding')
        A, B = pg.evaluate("['#gpideengross', '#gpideen'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.top, r.bottom].map(Math.round); })"); ck('the picture stands above, the window below it', A[1] <= B[0] + 2 and pg.evaluate(passt % '#gpideen')[0], [A, B])
        pg.locator('#gpideen [data-id=dwahl]').first.tap(); pg.tap('#gpideen [data-id=dart][data-w=raum]'); pg.wait_for_selector('#gpideen [data-id=dladen]'); ck('three dimensions: on a telephone the 20 MB are asked about first', '20 MB' in pg.inner_text('#gpideen [data-id=dladen]') and not [u for _, u, _ in NETZ if '/blick/tiefe-' in u]); bild(pg, '17-handy-fragt'); pg.tap('#gpideen [data-id=dart][data-w=flach]')
        pg.tap('#gpideen [data-id=dhin]'); pg.wait_for_function(HAND); pg.wait_for_function("document.querySelector('#gpideen').hasAttribute('data-hand')"); q = pg.evaluate(passt % '#gpideen'); bild(pg, '13-handy-hand')
        ck('in the hand: the garden stays in sight above the window', q[0] and q[1][1] > 330, q); pg.tap('#gpideen [data-id=dhin]'); pg.wait_for_function('!' + HAND); ck('… and a tap sets it down', len(dinge(pg)) == 1, dinge(pg)); pg.context.close()
    if 'sammlung' in TEILE:
        KACHEL = "[...document.querySelectorAll('#gpideen .gp-id-samm li')].map(e => ({ k: e.className, t: e.querySelector('b').innerText, knopf: (e.querySelector('[data-id=shin]:not([hidden])') || {}).innerText || '', dreht: !!e.querySelector('canvas.d') }))"
        PINS = "IDEEN.U.brett.pins.map(p => ({ s: p.d.stand, was: p.d.was || '', schief: !!p.d.schief, hoch: p.d.R ? p.d.R.mass[1] : 0, art: p.d.R ? p.d.R.art : '', rund: !!(p.d.film && p.d.film.rund) }))"
        # ---- a screenshot of a board with three pictures: nobody taps anything ----
        NETZ.clear(); pg = seite(b); ruhe(pg); bringe(pg, 'paste', [('image.png', 'image/png', schirm(pg, ['ecke-abendbank-tag', 'ecke-boule-tag', 'ecke-schaeferwagen-tag']))]); AUF(pg, 'brett'); pg.wait_for_selector('#gpideen .gp-id-samm li'); bild(pg, '20-sammlung')
        ck('a screenshot of a board: a tile for every picture, and the planner begins by itself', len(pg.evaluate(KACHEL)) == 3 and pg.locator('#gpideen [data-id=sdarf]:visible').count() == 0, pg.evaluate(KACHEL))
        pg.wait_for_function("IDEEN.U.brett.pins.every(p => ['da', 'schnitt', 'nichts'].includes(p.d.stand))", timeout=240000); pg.wait_for_timeout(300); P, Q = pg.evaluate(PINS), pg.evaluate(KACHEL); gut = [p for p in P if p['s'] == 'da' and not p['schief']]; bild(pg, '21-fertig')
        ck('without a single tap the two benches are there in three dimensions, built out of the book', len(gut) == 2 and all(p['art'] == 'bau' for p in gut) and pg.evaluate('!IDEEN.ding.S.I'), P); ck('… the evening bench among them, as tall as benches are', P[0]['was'] in ('bank', 'stammbank', 'liege') and .6 < P[0]['hoch'] < 1.3, P[0])
        ck('its tile has its name, turns, and offers it to the garden', all(q['dreht'] and q['t'] and q['knopf'] for q, p in zip(Q, P) if p['s'] == 'da') and f'{len(gut)} von 3' in pg.inner_text('#gpideen [role=status]') or len(gut) == 3, Q)
        # (built out of the pattern book, it has a back: with the pointer at the edge of its tile one looks at that)
        SIEHT = "document.querySelector('#gpideen .gp-id-samm li canvas.d').toDataURL()"; pg.wait_for_timeout(3700); r = wo(pg, '#gpideen .gp-id-samm li .b'); pg.evaluate(f"window.VORN = {SIEHT}"); pg.mouse.move(r['x'] + 3, r['y'] + 60); pg.wait_for_function(f"{SIEHT} !== VORN"); bild(pg, '21b-hinten'); pg.mouse.move(5, 300)
        pg.wait_for_function(f"{SIEHT} === VORN"); ck('the bench was built out of the book, and its tile turns all the way round, to its back and home again', P[0]['art'] == 'bau' and P[0]['rund'], P)
        pg.locator('#gpideen .gp-id-samm li').first.locator('[data-id=shin]').click(); pg.wait_for_function('GBAU.state.items.length === 1'); ck('one click, and it stands in the garden', len(dinge(pg)) == 1 and 'Steht' in pg.evaluate(KACHEL)[0]['knopf'], [dinge(pg), pg.evaluate(KACHEL)[0]])
        pg.keyboard.press('Control+z'); pg.wait_for_function('GBAU.state.items.length === 0'); pg.wait_for_function("!/Steht/.test(document.querySelector('#gpideen .gp-id-samm li [data-id=shin]').innerText)"); pg.click('#gpideen [data-id=salle]'); pg.wait_for_function(f'GBAU.state.items.length === {len(gut)}')
        I = pg.evaluate("GBAU.state.items.map(i => [i.x, i.y, i.o.w, i.o.d])"); nah = min((math.hypot(p[0] - q[0], p[1] - q[1]) - (min(p[2:]) + min(q[2:])) / 2 for k, p in enumerate(I) for q in I[:k]), default=9); ck('„Alle in den Garten“: all of them, side by side with room between them', len(dinge(pg)) == len(gut) and nah > .5, [round(nah, 2), I])
        # (where each is in the picture, and by how much the eye is beside its front)
        pg.wait_for_timeout(500); C = pg.evaluate("""(() => { GAME.cam.updateMatrixWorld(); const c = GAME.cam.position, [l, r] = GGFENSTER.neben(); return { frei: [l, innerWidth - r, innerHeight], L: GBAU.state.items.map(i => { const v = c.clone().set(i.x, (KERN.ground(i.x, i.y) || 0) + .4, -i.y).project(GAME.cam);
          return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, Math.abs((Math.atan2(c.x - i.x, -c.z - i.y) * 180 / Math.PI - GBSZENEN.blickVon(i.az) + 900) % 360 - 180)].map(Math.round); }) }; })()"""); bild(pg, '22-alle')
        ck('… and all of them are to be seen beside the windows, from their front', all(C['frei'][0] < x < C['frei'][1] and 50 < y < C['frei'][2] - 50 and w < 80 for x, y, w in C['L']), C)
        pg.keyboard.press('Control+z'); pg.wait_for_function('GBAU.state.items.length === 0'); ck('one step back takes all of them', True)
        # ---- a picture opened for a tap, and back: what is finished stays finished ----
        pg.locator('#gpideen .gp-id-samm [data-id=pin]').first.click(); AUF(pg, 'idee'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); pg.click('#gpideen [data-id=liste]'); AUF(pg, 'brett'); ck('a click on the tile opens its picture; back, everything is still there', [p['s'] for p in pg.evaluate(PINS)] == [p['s'] for p in P] and pg.locator('#gpideen .gp-id-samm canvas.d').count() == len([p for p in P if p['s'] in ('da', 'schnitt')]))
        # ---- a building the book has no pattern for (a wagon that looks like a hut): never a bulging skin, but its clean cut, and one click from there it is being built ----
        ck('the wagon is no garden house: it stays cut out, is not among those for the garden, and can be built from here', P[2]['s'] == 'schnitt' and not Q[2]['knopf'] and 'Nachbauen' in pg.locator('#gpideen .gp-id-samm li').nth(2).locator('[data-id=sbau]').inner_text(), [P[2], Q[2]])
        pg.locator('#gpideen .gp-id-samm li').nth(2).locator('[data-id=sbau]').click(); AUF(pg, 'idee'); pg.wait_for_function('!!IDEEN.ding.S.I'); bild(pg, '22a-nachbauen'); ck('… „Nachbauen“ opens its picture and taps the thing in it', True); pg.click('#gpideen [data-id=ganz]'); pg.click('#gpideen [data-id=liste]'); AUF(pg, 'brett')
        # ---- several photos at once: one of them is there already ----
        bringe(pg, 'drop', [(n + '.webp', 'image/webp', foto(n)) for n in ('ecke-abendbank-tag', 'ecke-grillabend-tag')]); pg.wait_for_function('IDEEN.U.brett.pins.length > 3'); ck('several photos dropped at once join them on the same page, none of them twice', pg.evaluate('IDEEN.U.brett.pins.length') == 4 and pg.locator('#gpideen .gp-id-samm li').count() == 4)
        # ---- what the planner draws itself is among them: it is that here too, at once, and no grey garden house ----
        with open(os.path.join(lib.ROOT, 'viz3', 'planer', 'blick', 'stoff', 'altglas.webp'), 'rb') as f: bringe(pg, 'drop', [('haus.webp', 'image/webp', f.read()), ('bild.webp', 'image/webp', foto('ecke-grillabend-tag'))])
        pg.wait_for_function("IDEEN.U.brett.pins.some(p => p.d && p.d.was === 'altglas' && p.d.stand === 'da')", timeout=120000); i = pg.evaluate("IDEEN.U.brett.pins.findIndex(p => p.d && p.d.was === 'altglas')"); q = pg.evaluate(KACHEL)[i]; P = pg.evaluate(PINS)[i]; bild(pg, '22b-altglas')
        ck('the greenhouse of old windows is that in a collection too, turns all the way round and knows its height', 'alten Fenstern' in q['t'] and q['dreht'] and P['rund'] and P['art'] == 'haus' and 2 < P['hoch'] < 3 and not P['schief'], [q, P])
        pg.locator('#gpideen .gp-id-samm li').nth(i).locator('[data-id=shin]').click(); pg.wait_for_function("GBAU.state.items.some(i => (i.o.moebel || []).some(m => /^eigen-h.*-glas$/.test(m.d)))"); ck('… and one click puts it into the garden', 'Steht' in pg.evaluate(KACHEL)[i]['knopf'], [dinge(pg), pg.evaluate(KACHEL)[i]])
        ck('nothing went anywhere', not fremd() and all(m == 'GET' for m, _, _ in NETZ), fremd()[:3]); S = speicher(pg); ck('nothing of all that lies among the plans', not S['wache'] and not S['namen'] and not S['db'] and not S['bilder'], json.dumps(S)); pg.context.close()
        # ---- on a telephone: what the book knows is there without the 20 MB, and they are asked for when something is left that needs them ----
        NETZ.clear(); pg = seite(b, 390, 780, is_mobile=True, has_touch=True); ruhe(pg); bringe(pg, 'paste', [(n + '.webp', 'image/webp', foto(n)) for n in ('ecke-abendbank-tag', 'ecke-werkbank-tag')]); AUF(pg, 'brett'); pg.wait_for_selector('#gpideen [data-id=sdarf]:visible'); P = pg.evaluate(PINS); bild(pg, '23-handy-fragt')
        ck('a telephone: the bench is built and can go into the garden, for the other one the 20 MB are offered', P[0]['art'] == 'bau' and P[1]['s'] == 'gefunden' and '1 von 2' in pg.inner_text('#gpideen [role=status]') and '20 MB' in pg.inner_text('#gpideen [data-id=sdarf]') and pg.locator('#gpideen [data-id=salle]:visible').count() == 1 and not [u for _, u, _ in NETZ if '/blick/tiefe-' in u], [P, pg.inner_text('#gpideen [role=status]')])
        pg.tap('#gpideen [data-id=sdarf]'); pg.wait_for_function("IDEEN.U.brett.pins.every(p => ['da', 'schnitt', 'nichts'].includes(p.d.stand))", timeout=120000); ck('… one tap, and the other one gets its body', pg.evaluate(PINS)[1]['art'] == 'modell' and not pg.locator('#gpideen [data-id=sdarf]:visible').count(), pg.evaluate(PINS)); pg.context.close()
    ck.errors(errs); ck.done()

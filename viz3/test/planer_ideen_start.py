# the general garden planner: an idea brought on the first page (src/grund/ideen/id_eingang.js) and carried into the garden, with real clicks and keys. Pinterest is never asked, neither the real
# one nor a played one: the first page only reads what is put in, and whoever comes with a link is asked in the garden first (planer_ideen.py).
#   leer    nobody has a garden yet: Ctrl + V on the first page, the example in 3D with the picture in the window „Ideen“; a second time it does not open by itself
#   neu     … or first one's own garden, over the map: the idea waits for it
#   regal   one garden: straight into it; two: which one? What is not meant for the planner stays where it was put
#   handy   the same for a finger, and in English
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_ideen_start[:leer,neu,regal,handy]       (leer needs the website's files)
import sys, os, re, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = lib.parts(['leer', 'neu', 'regal', 'handy']); HIER = f'http://localhost:{port}/planer/'
OUT = lib.out('planer_ideen_start'); ck = lib.Checks('planer_ideen_start'); errs = []; NETZ = []
BILD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'planer', 'beispiele', 'bilder', 'ecke-haengematte-tag.webp'); foto = lambda: open(BILD, 'rb').read()
PIN, BRETT = 'https://de.pinterest.com/pin/575617227364190122/', 'https://www.pinterest.de/test/terrasse/'

def seite(b, w=1280, h=631, garten=False, karte=False, **kw):
    """the first page of somebody new; garten: the garden in 3D comes, else an empty page stands in its place; karte: with the invented village for the map"""
    cx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, **kw); cx.grant_permissions(['clipboard-read', 'clipboard-write'])
    cx.on('request', lambda r: NETZ.append(r.url) if not re.match(r'(https?://localhost|data:|blob:)', r.url) else None)
    if karte: M.route(cx)
    else: cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort())
    if garten: cx.add_init_script("try { localStorage.setItem('gp-beispiel-eben-tier', 'schnell'); } catch (e) {}")
    else: cx.route('**/planer/garten.html*', lambda r: r.fulfill(status=200, body='<!doctype html><title>3D</title><body data-leer>', content_type='text/html'))
    pg = cx.new_page(); pg.set_default_timeout(60000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); start(pg); return pg
def start(pg): pg.goto(HIER, wait_until='load'); pg.wait_for_selector('.gp-beispiel'); pg.evaluate('document.fonts.ready.then(() => 1)'); pg.wait_for_timeout(400)
bild = lambda pg, n: pg.screenshot(path=os.path.join(OUT, n + '.png'))
def lege(pg, png=None, text=None):
    """into the clipboard, as another program would; then the two keys"""
    if png: pg.evaluate("async b => { const m = await createImageBitmap(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))])), c = document.createElement('canvas'); c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0); await navigator.clipboard.write([new ClipboardItem({ 'image/png': await new Promise(f => c.toBlob(f, 'image/png')) })]); }", base64.b64encode(png).decode())
    else: pg.evaluate('t => navigator.clipboard.writeText(t)', text)
    pg.keyboard.press('Control+v')
def wirf(pg, dateien=(), lass=True, **text):
    """a drag out of another window; lass: let go"""
    pg.evaluate("""([F, T, L]) => { const d = new DataTransfer(); for (const [n, t, b] of F) d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n, { type: t }));
      for (const [k, v] of Object.entries(T)) d.setData({ text: 'text/plain', html: 'text/html', uri: 'text/uri-list' }[k], v);
      for (const t of ['dragenter', 'dragover', ...(L ? ['drop'] : [])]) document.body.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: d, clientX: 600, clientY: 300 })); }""",
        [[[n, t, base64.b64encode(q).decode()] for n, t, q in dateien], text, lass])
fenster = lambda pg: pg.inner_text('dialog[open]') if pg.locator('dialog[open]').count() else ''
# what waits for the garden, looked at without taking it out
wartet = lambda pg: pg.evaluate("""() => new Promise((f, n) => { const o = indexedDB.open('gp-ideen'); o.onerror = () => n(o.error); o.onsuccess = () => { const db = o.result, q = db.transaction('bilder').objectStore('bilder').get('eingang');
    q.onsuccess = () => { db.close(); const e = q.result; f(e ? { bilder: e.dateien.map(d => d.type), text: e.text, neu: e.neu } : null); }; }; })""")
def im_garten(pg): pg.wait_for_url('**/garten.html?g=*'); pg.wait_for_selector('body[data-leer]', state='attached'); return pg.url
def beispiel(pg, k): pg.click(f'.gp-beispiel[data-b={k}] .gp-auf'); im_garten(pg); start(pg)
quer = lambda pg: pg.evaluate('document.documentElement.scrollWidth <= innerWidth')

with lib.browser() as b:
    if 'leer' in nur:
        pg = seite(b, garten=True); t = pg.inner_text('.gp-id-band').replace('\n', ' '); bild(pg, '1-start')
        ck('the first page says that a picture can be put in', 'Pinterest' in t and 'Instagram' in t and 'Strg' in t, t); ck('all of the first page is seen at 1280 × 631, nothing to roll', quer(pg) and pg.evaluate('document.documentElement.scrollHeight <= innerHeight'), pg.evaluate('document.documentElement.scrollHeight'))
        lege(pg, foto()); pg.wait_for_selector('dialog[open] .gp-id-bild'); bild(pg, '2-wohin'); t = fenster(pg)
        ck('Strg + V: the very picture, and two ways', 'Wohin mit der Idee?' in t and 'Meinen Garten anlegen' in t and 'Im Beispielgarten ausprobieren' in t and pg.evaluate("(() => { const m = document.querySelector('.gp-id-bild'); return m.complete && m.naturalWidth > 100; })()"), t.replace('\n', ' | '))
        pg.keyboard.press('Escape'); ck('closed again: nothing is kept', not fenster(pg) and pg.evaluate("indexedDB.databases().then(L => L.some(d => d.name === 'gp-ideen'))") is False or wartet(pg) is None)
        lege(pg, foto()); pg.click('[data-tu=ideebeispiel]'); pg.wait_for_url('**/garten.html?g=*&zeig=idee'); pg.goto(pg.url + '&gg&novoegel')
        pg.wait_for_function("window.IDEEN && IDEEN.U.seite === 'idee' && !IDEEN.U.warte && !!document.querySelector('#gpideengross canvas.b')", timeout=90000); t = pg.inner_text('#gpideen'); lib.page_shot(pg, OUT, '3-im-garten')
        ck('in the garden the picture stands there large, and the window asks which thing in it one wants', 'Was davon möchtest du?' in t, t[:200].replace('\n', ' | ')); ck('nothing else lies over it', not pg.locator('#gpankunft').count() or not pg.is_visible('#gpankunft'))
        ck('the address is the garden’s own again', 'zeig=' not in pg.url and 'g=' in pg.url, pg.url); ck('it has been taken out of the waiting place', wartet(pg) is None)
        start(pg); n = pg.locator('.gp-blatt[data-id]').count(); ck('it is one garden on the shelf', n == 1, n); pg.context.close()

    if 'neu' in nur:
        pg = seite(b, karte=True); pg.click('.gp-id-band [data-tu=idee]'); pg.wait_for_selector('dialog[open] .gp-id-feld'); bild(pg, '4-fenster'); t = fenster(pg)
        ck('the button says how it is done', 'Bild kopieren' in t and 'Strg' in t and 'Bild auswählen' in t, t.replace('\n', ' | '))
        with pg.expect_file_chooser() as F: pg.click('[data-tu=ideebild]')
        F.value.set_files({'name': 'bild.webp', 'mimeType': 'image/webp', 'buffer': foto()}); pg.click('[data-tu=ideeneu]'); pg.wait_for_url('**/neu.html'); w = wartet(pg)
        ck('a chosen picture waits while the garden is made', w and w['bilder'] == ['image/webp'] and w['neu'] is True, w)
        pg.goto(HIER + 'neu.html?neu#ort=50.9836,11.0276,18.8'); fertig = 'PLANER.karte.fertig() && !PLANER.sammler.laedt() && !PLANER.namen.laedt()'; pg.wait_for_function('window.PLANER && ' + fertig); pg.wait_for_timeout(250)
        r = pg.evaluate('(() => { const r = PLANER.karte.el.getBoundingClientRect(); return [r.left + r.width / 2 + 20, r.top + r.height / 2 - 10]; })()'); pg.mouse.click(*r); pg.wait_for_function('PLANER.grenze.stand().zu')
        pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function('PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.alles && !PLANER.teil.funde.zustand().sucht'); pg.get_by_role('button', name='Passt so, in 3D öffnen').click()
        u = im_garten(pg); ck('the new garden opens with it', u.endswith('&zeig=idee') and (wartet(pg) or {}).get('bilder') == ['image/webp'], u); pg.context.close()

    if 'regal' in nur:
        NETZ.clear(); pg = seite(b); beispiel(pg, 'eben'); ck('with a garden the button stands in the head', pg.is_visible('.gp-kopf .gp-id-knopf') and not pg.locator('.gp-id-band').count() and quer(pg)); bild(pg, '5-regal')
        # ---- what is not for the planner
        lege(pg, text='Gießkanne, Handschuhe'); pg.wait_for_timeout(300); ck('words in the clipboard are none of ours', not fenster(pg) and pg.url == HIER, fenster(pg)[:80])
        lege(pg, text='https://www.pinterest.de/jemand/'); pg.wait_for_selector('.gp-meldung, [role=status]'); t = pg.inner_text('body'); ck('the link of a person: what to take instead', 'Öffne darin eine Pinnwand' in t and pg.url == HIER, t[-160:].replace('\n', ' | '))
        g = json.dumps({'nichts': 1}).encode(); wirf(pg, [('garten.json', 'application/json', g)], lass=False); ck('a garden file is not taken for a picture', not pg.locator('.gp-id-ziel').count())
        # ---- one garden: straight into it
        lege(pg, text=PIN); u = im_garten(pg); w = wartet(pg); ck('one garden: the link of a pin goes straight into it', u.endswith('&zeig=idee') and w and PIN in w['text'] and w['neu'] is False, [u, w])
        # ---- two of them
        start(pg); beispiel(pg, 'hang'); wirf(pg, [('bild.webp', 'image/webp', foto())], lass=False); ck('while a picture is dragged over the page it says where it goes', pg.is_visible('.gp-id-ziel') and 'Idee' in pg.inner_text('.gp-id-ziel')); bild(pg, '6-ziel')
        wirf(pg, [('bild.webp', 'image/webp', foto())]); pg.wait_for_selector('dialog[open] [data-hin]'); bild(pg, '7-welcher'); t = fenster(pg); n = pg.locator('dialog[open] [data-hin]').count()
        ck('two gardens: which one?', n == 2 and 'In welchen Garten' in t and 'Garten am Hang' in t and not pg.locator('.gp-id-ziel').count(), t.replace('\n', ' | '))
        z = pg.locator('dialog[open] [data-hin]').nth(1); nr = z.get_attribute('data-hin'); z.click(); u = im_garten(pg); ck('into the one that was clicked, and the idea is a new one', f'g={nr}&' in u and (wartet(pg) or {}).get('bilder') == ['image/webp'], u)
        # ---- a page dragged over by its link, a picture dragged out of a page
        start(pg); wirf(pg, uri='https://example.org/garten', text='https://example.org/garten'); pg.wait_for_timeout(300); a = fenster(pg); start(pg); wirf(pg, uri='https://i.pinimg.com/736x/aa/bb/cc/bild.jpg', html='<img src="https://i.pinimg.com/736x/aa/bb/cc/bild.jpg" alt="Rosenbogen mit Bank">'); pg.wait_for_selector('dialog[open] [data-hin]')
        ck('a picture dragged out of a page counts', 'In welchen Garten' in fenster(pg), a[:80]); ck('nobody else was asked', not NETZ, NETZ[:3]); pg.context.close()

    if 'handy' in nur:
        pg = seite(b, 390, 780, has_touch=True, is_mobile=True, device_scale_factor=2, locale='de-DE'); t = pg.inner_text('.gp-id-band').replace('\n', ' '); pg.locator('.gp-id-band').scroll_into_view_if_needed(); bild(pg, '8-handy')
        ck('on a phone no word about keys', 'Strg' not in t and 'Nimm das Bild mit' in t, t); ck('nothing to roll sideways', quer(pg)); pg.tap('.gp-id-band [data-tu=idee]'); pg.wait_for_selector('dialog[open] .gp-id-feld'); bild(pg, '9-handy-fenster')
        t = fenster(pg); h = pg.evaluate("document.querySelector('[data-tu=ideebild]').getBoundingClientRect().height"); ck('a screenshot, and a button large enough', 'Bildschirmfoto' in t and 'Strg' not in t and h >= 42, [h, t.replace('\n', ' | ')])
        ck('it asks the phone for pictures', pg.get_attribute('dialog[open] input[type=file]', 'accept') == 'image/*'); pg.keyboard.press('Escape'); beispiel(pg, 'eben'); r = pg.evaluate("(() => { const r = document.querySelector('.gp-kopf .gp-id-knopf').getBoundingClientRect(); return [r.x, r.width, r.height]; })()"); bild(pg, '10-handy-regal')
        ck('with a garden: a row of its own in the head', quer(pg) and r[1] > 330 and r[2] >= 42, r); pg.goto(HIER + '?sprache=en'); pg.wait_for_selector('.gp-id-knopf'); t = pg.inner_text('.gp-id-knopf'); ck('in English', 'Idea from Pinterest' in t, t); pg.context.close()
    ck.errors(errs); ck.done()

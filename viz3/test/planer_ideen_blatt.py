# the general garden planner, „Alle mit meiner KI nachbauen“: a whole collection goes into the chat somebody has anyway, four pictures on a sheet, and one answer builds all of them
# (src/grund/ideen/id_blatt.js, id_viele.js). No chat is asked here: the plans lie in extra/planer-ideen-ki/antworten, as an AI wrote them for single pictures.
#   laptop   five pictures on two sheets: the numbers on sheet and tiles, one click for picture and question, an answer with words round it, one that leaves a number out; all into the garden
#   nein     what cannot be built, an old answer, the question itself, an answer that broke off; the clipboard closed; an answer after the page was loaded anew: its things without a board
#   handy    for a finger, in English: the sheet goes by „Share“
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_ideen_blatt:laptop
import sys, os, re, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); TEILE = lib.parts(['laptop', 'nein', 'handy']); OUT = lib.out('planer_ideen_blatt'); ck = lib.Checks('planer_ideen_blatt'); errs = []; NETZ = []
FUENF = ['ecke-abendbank-tag', 'ecke-werkbank-tag', 'ecke-schaeferwagen-tag', 'ecke-grillabend-tag', 'ecke-haengematte-tag']
def plan(n):
    with open(os.path.join(HIER, '..', 'extra', 'planer-ideen-ki', 'antworten', n + '.json'), encoding='utf8') as f: return json.load(f)
KORB, WAGEN, INS = (plan(n) for n in ('strandkorb', 'schaeferwagen', 'insektenhotel'))
antwort = lambda d: json.dumps({str(k): v for k, v in d.items()}, ensure_ascii=False)

def seite(b, w=1280, h=720, sprache='', darf=True, vorher='', **kw):
    cx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, **kw); cx.add_init_script("try { localStorage.setItem('gp-beispiel-hang-tier', 'schnell'); " + (f"localStorage.setItem('gp-sprache', '{sprache}'); " if sprache else '') + "} catch (e) {}" + vorher)
    if darf: cx.grant_permissions(['clipboard-read', 'clipboard-write'])
    cx.on('request', lambda r: NETZ.append(r.url)); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort())
    pg = cx.new_page(); pg.set_default_timeout(90000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); geh(pg); return pg
def geh(pg):
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.IDEEN && !!document.querySelector('.gp-id-tuer')")
    # (nothing is drawn in the garden: this is about the window, and a machine without a graphics card spends a second on every picture)
    pg.evaluate("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()")
def bringe(pg, N):
    """several pictures at once into the window"""
    L = [[n + '.webp', base64.b64encode(open(os.path.join(HIER, '..', 'planer', 'beispiele', 'bilder', n + '.webp'), 'rb').read()).decode()] for n in N]
    pg.evaluate("L => { const d = new DataTransfer(); for (const [n, b] of L) d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n, { type: 'image/webp' })); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", L)
    # (they are tiles until somebody asks for something out of all of them)
    pg.wait_for_selector('#gpideen [data-id=ausallen]'); pg.evaluate("document.querySelector('#gpideen [data-id=ausallen]').click()"); pg.wait_for_function("n => IDEEN.U.seite === 'brett' && document.querySelectorAll('#gpideen .gp-id-samm li').length === n", arg=len(N))
text = lambda pg: pg.inner_text('#gpideen')
bild = lambda pg, n: lib.page_shot(pg, OUT, n)
fremd = lambda: [u for u in NETZ if not re.match(rf'(https?://localhost:{port}|data:|blob:)', u)]
leg = lambda pg, t: pg.evaluate('t => navigator.clipboard.writeText(t)', t)
def fuege(pg, t): pg.evaluate("t => { const d = new DataTransfer(); d.setData('text/plain', t); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", t)
ABLAGE = """async () => { const q = {}; for (const i of await navigator.clipboard.read()) for (const t of i.types) q[t] = t.startsWith('text') ? await (await i.getType(t)).text() : await new Promise(async ja => { const r = new FileReader(); r.onload = () => ja(r.result.split(',')[1]); r.readAsDataURL(await i.getType(t)); }); return q; }"""
PINS = "IDEEN.U.brett.pins.map(p => ({ s: p.d.stand, n: p.d.name || '', ki: !!p.d.ki, art: p.d.R ? p.d.R.art : '', rund: !!(p.d.film && p.d.film.rund), nr: (p => p ? p.dataset.nr || '' : '')(document.querySelectorAll('#gpideen .gp-id-samm li')[IDEEN.U.brett.pins.indexOf(p)]) }))"
GEBAUT = lambda pg, L: pg.wait_for_function("L => L.every(([i, n]) => { const d = IDEEN.U.brett.pins[i - 1].d; return d.stand === 'da' && d.name === n; })", arg=[[i, q['name']] for i, q in L.items()])
BEREIT = '#gpideen [data-id=blkopie][aria-busy=false]'
# the sheet: its size, and how many plates with a number are on it (one dark colour and nothing else: no photograph has a patch like that)
SCHAU = """async b => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))])), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
  const d = new Uint32Array(g.getImageData(0, 0, i.width, i.height).data.buffer), L = [], platte = (x, y) => { for (let v = 0; v < 12; v++) for (let u = 0; u < 16; u++) if (d[(y + v) * i.width + x + u] !== 0xff1b1d1d) return false; return true; };
  for (let y = 0; y < i.height - 12; y += 4) for (let x = 0; x < i.width - 16; x += 4) if (platte(x, y) && !L.some(q => Math.abs(q[0] - x) < 90 && Math.abs(q[1] - y) < 60)) L.push([x, y]);
  return { b: i.width, h: i.height, schilder: L.length }; }"""

with lib.browser() as b:
    if 'laptop' in TEILE:
        NETZ.clear(); pg = seite(b); bringe(pg, FUENF); pg.wait_for_selector('#gpideen [data-id=blauf]'); leg(pg, 'vorher'); pg.locator('#gpideen [data-id=blauf]').scroll_into_view_if_needed(); bild(pg, '1-knopf'); ck('a collection offers it, in one button under its tiles', 'Alle mit meiner KI nachbauen' in text(pg), text(pg))
        pg.click('#gpideen [data-id=blauf]'); pg.wait_for_selector(BEREIT); pg.wait_for_timeout(500); t = text(pg); bild(pg, '2-schritte')
        ck('three steps, two sheets for five pictures, and who sees them', all(w in t for w in ('Blatt 1 von 2 kopieren', 'ChatGPT', 'Claude', 'Gemini', 'Antwort einfügen', 'sieht nur der Chat')), t); ck('opening it does nothing to the clipboard, and nothing leaves the page', pg.evaluate('navigator.clipboard.readText()') == 'vorher' and not fremd(), fremd()[:3])
        P = pg.evaluate(PINS); ck('every tile shows the number it has on its sheet', [p['nr'] for p in P] == ['1', '2', '3', '4', '5'], P)
        pg.click('#gpideen [data-id=blkopie]'); pg.wait_for_function("/Kopiert/.test(document.querySelector('#gpideen [data-id=blkopie]')?.innerText)"); q = pg.evaluate(ABLAGE); frage = q.get('text/plain', ''); s = pg.evaluate(SCHAU, q['image/png']); open(os.path.join(OUT, 'blatt-1.png'), 'wb').write(base64.b64decode(q['image/png'])); bild(pg, '3-kopiert')
        ck('one click: the sheet and its question lie in the clipboard together', set(q) == {'image/png', 'text/plain'} and frage.startswith('Bitte beschreibe die 3 Dinge') and '{"1":plan,"2":plan,"3":plan}' in frage and len(frage) < 5000, [list(q), frage[:120], len(frage)])
        ck('three photographs lie on it, each under its number, as large as a chat looks at them', s['schilder'] == 3 and 1200 < max(s['b'], s['h']) <= 2048, s); ck('of the garden and of whoever sits there nothing is in it', not re.search(r'localhost|beispiel|hang|Garten am|abendbank', frage), frage[:300])
        # back: by the button, with the words a chat puts round it
        leg(pg, 'Gern! Hier sind alle drei:\n\n```json\n' + antwort({1: KORB, 2: WAGEN, 3: INS}) + '\n```\nSag Bescheid, wenn etwas fehlt.'); pg.click('#gpideen [data-id=blhol]'); GEBAUT(pg, {1: KORB, 2: WAGEN, 3: INS}); P = pg.evaluate(PINS); bild(pg, '4-drei')
        ck('one answer, and three tiles are built, all the way round', all(p['ki'] and p['art'] == 'bau' and p['rund'] for p in P[:3]), P); pg.wait_for_selector(BEREIT); t = text(pg); ck('… and the next sheet is ready', 'Blatt 2 von 2 kopieren' in t, t); bild(pg, '5-zweites')
        pg.click('#gpideen [data-id=blkopie]'); pg.wait_for_function("/Kopiert/.test(document.querySelector('#gpideen [data-id=blkopie]')?.innerText)"); ck('the second sheet has the other two, and the numbers go on', '{"4":plan,"5":plan}' in pg.evaluate('navigator.clipboard.readText()'))
        # a number is left out, and comes with the next answer, by itself: whoever has allowed it once only comes back
        fuege(pg, antwort({4: KORB})); GEBAUT(pg, {4: KORB}); pg.wait_for_selector('#gpideen .gp-id-blatt .f'); t = pg.inner_text('#gpideen .gp-id-blatt .f'); bild(pg, '6-fehlt'); ck('a number that is missing is said, with a sentence for the chat', 'Nummer 5' in t and 'Bitte schick' in t, t)
        pg.click('#gpideen [data-id=blsatz]'); pg.wait_for_function("navigator.clipboard.readText().then(t => /für Nummer 5/.test(t))"); leg(pg, json.dumps(INS, ensure_ascii=False)); pg.evaluate("dispatchEvent(new Event('focus'))"); GEBAUT(pg, {5: INS}); P = pg.evaluate(PINS)
        ck('it comes back without a number, and finds its tile', all(p['ki'] for p in P), P); pg.wait_for_function("!document.querySelector('#gpideen [data-id=blkopie]')"); pg.wait_for_timeout(300); t = text(pg); bild(pg, '7-alle'); ck('all of them are built: the steps are gone, and so are the numbers', 'Alle 5' in t and not pg.locator('#gpideen [data-id=blauf]').count() and not any(p['nr'] for p in P) or 'nachgebaut' in t, [t, P])
        pg.click('#gpideen [data-id=salle]'); pg.wait_for_function('GBAU.state.items.length === 5'); ck('one click, and all five stand in the garden', True); pg.keyboard.press('Control+z'); pg.wait_for_function('GBAU.state.items.length === 0')
        ck('nothing went anywhere', not fremd(), fremd()[:3]); S = pg.evaluate("(async () => ({ wache: GP_WACHE.verstoesse, namen: Object.keys(localStorage).filter(k => !k.startsWith('gp-')), db: (await indexedDB.databases()).map(d => d.name).filter(n => !n.startsWith('gp-')) }))()"); ck('all of it lies under the planner’s own names', not S['wache'] and not S['namen'] and not S['db'], S); pg.context.close()

    if 'nein' in TEILE:
        NETZ.clear(); pg = seite(b); bringe(pg, FUENF[:2]); pg.click('#gpideen [data-id=blauf]'); pg.wait_for_selector(BEREIT); ck('two pictures are one sheet: nobody has to count', 'Bilder und Auftrag kopieren' in text(pg), text(pg)); pg.click('#gpideen [data-id=blkopie]'); pg.wait_for_selector('#gpideen [data-id=bltext]'); frage = pg.evaluate('navigator.clipboard.readText()')
        F = "document.querySelector('#gpideen .gp-id-blatt .f')?.innerText"
        fuege(pg, 'Das sind zwei schöne Bilder aus einem Garten. Möchtest du, dass ich sie dir näher beschreibe?'); pg.wait_for_function(f'/keine Bauanleitung/.test({F})'); t = pg.evaluate(F); bild(pg, '8-kein-plan'); ck('words instead of plans: one sentence, and one for the chat', 'als JSON' in t, t)
        pg.click('#gpideen [data-id=blhol]'); pg.wait_for_function(f'/noch der Auftrag/.test({F})'); ck('the question itself is no answer, though an example stands in it', not any(p['ki'] for p in pg.evaluate(PINS)))
        a = antwort({1: WAGEN, 2: KORB}); fuege(pg, 'Du hast gesagt:\n' + frage + '\nChatGPT hat gesagt:\n' + a[:len(antwort({1: WAGEN})) + 900]); GEBAUT(pg, {1: WAGEN}); pg.wait_for_function(f'/Nummer 2/.test({F})'); P = pg.evaluate(PINS); ck('a whole conversation, and its answer broke off: the first one is built, the second is asked for', P[0]['ki'], [P, pg.evaluate(F)]); bild(pg, '9-halb')
        fuege(pg, antwort({1: WAGEN, 2: KORB})); GEBAUT(pg, {1: WAGEN, 2: KORB}); pg.wait_for_function("!document.querySelector('#gpideen [data-id=blkopie]')"); ck('the whole of it comes: what was missing is built', True)
        # more pictures come, a sheet of their own; the old answer is no answer for it
        bringe_mehr = FUENF[2:4]; pg.evaluate("window.VOR = IDEEN.U.brett.pins.length"); L = [[n + '.webp', base64.b64encode(open(os.path.join(HIER, '..', 'planer', 'beispiele', 'bilder', n + '.webp'), 'rb').read()).decode()] for n in bringe_mehr]
        pg.evaluate("L => { const d = new DataTransfer(); for (const [n, b] of L) d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n, { type: 'image/webp' })); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", L); pg.wait_for_function('IDEEN.U.brett.pins.length === 4'); pg.wait_for_selector('#gpideen [data-id=blauf]')
        pg.click('#gpideen [data-id=blauf]'); pg.wait_for_selector(BEREIT); pg.click('#gpideen [data-id=blkopie]'); pg.wait_for_selector('#gpideen [data-id=bltext]'); ck('two more pictures: only these are on the next sheet', '{"3":plan,"4":plan}' in pg.evaluate('navigator.clipboard.readText()')); fuege(pg, antwort({1: WAGEN, 2: KORB})); pg.wait_for_function(f'/schon eingebaut/.test({F})'); ck('the old answer once more: that is said', True)
        # an answer while the picture of one tile is open: back to the board, and built there
        pg.locator('#gpideen .gp-id-samm [data-id=pin]').nth(2).click(); pg.wait_for_function("IDEEN.U.seite === 'idee'"); fuege(pg, antwort({3: INS, 4: WAGEN})); GEBAUT(pg, {3: INS, 4: WAGEN}); ck('an answer finds its tiles from another page of the window too', pg.evaluate("IDEEN.U.seite") == 'brett'); ck('nothing went anywhere', not fremd(), fremd()[:3])
        # the page was loaded anew meanwhile (a telephone does that when one goes to another app): the board is gone, the answer is good all the same
        geh(pg); pg.evaluate('IDEEN.zeige(true)'); fuege(pg, antwort({1: KORB, 2: INS})); pg.wait_for_function("IDEEN.U.seite === 'brett' && IDEEN.U.brett.pins.length === 2 && IDEEN.U.brett.pins.every(p => p.d && p.d.stand === 'da')"); P = pg.evaluate(PINS); bild(pg, '10-ohne-brett'); ck('an answer whose board is gone: its things are there, ready for the garden', [p['n'] for p in P] == [KORB['name'], INS['name']] and not pg.locator('#gpideen [data-id=blauf]').count(), P); pg.context.close()
        # a browser that lets nobody look into the clipboard: a file, and a field
        pg = seite(b, darf=False, vorher="Object.defineProperty(navigator, 'clipboard', { value: { write: async () => { throw new Error('nein'); }, writeText: async t => { window.ABGELEGT = t; }, readText: async () => { throw new Error('nein'); } } });"); bringe(pg, FUENF[:2]); pg.click('#gpideen [data-id=blauf]'); pg.wait_for_selector(BEREIT)
        with pg.expect_download() as D: pg.click('#gpideen [data-id=blkopie]')
        ck('no picture into the clipboard: it comes as a file, the question is copied', D.value.suggested_filename.endswith('.png') and pg.evaluate("/^Bitte beschreibe/.test(window.ABGELEGT)"), D.value.suggested_filename); pg.click('#gpideen [data-id=blhol]'); pg.wait_for_selector('#gpideen textarea[data-bltext]'); pg.fill('#gpideen textarea[data-bltext]', antwort({1: INS, 2: WAGEN})); GEBAUT(pg, {1: INS, 2: WAGEN}); ck('no look into it either: a field takes the answer', True); pg.context.close()

    if 'handy' in TEILE:
        NETZ.clear(); pg = seite(b, 390, 780, sprache='en', vorher="navigator.canShare = q => !!(q.files && q.files.length); navigator.share = async q => { window.GETEILT = { namen: q.files.map(f => [f.name, f.type, f.size]), text: q.text || '', dabei: await navigator.clipboard.readText() }; };", is_mobile=True, has_touch=True, locale='en-GB')
        pg.evaluate('IDEEN.zeige(true)'); bringe(pg, FUENF[:2]); pg.wait_for_selector('#gpideen [data-id=blauf]'); pg.locator('#gpideen [data-id=blauf]').scroll_into_view_if_needed(); pg.wait_for_timeout(300); bild(pg, '11-handy-knopf'); pg.tap('#gpideen [data-id=blauf]'); pg.wait_for_selector('#gpideen [data-id=blteil][aria-busy=false]'); pg.wait_for_timeout(900); t = text(pg); bild(pg, '12-handy')
        FREI = "s => { const e = document.querySelector('#gpideen ' + s), r = e && e.getBoundingClientRect(); return !!e && [r.top + 3, r.bottom - 3].every(y => e.contains(document.elementFromPoint(r.left + r.width / 2, y))); }"
        pg.wait_for_function(FREI, arg='.gp-id-blatt b', timeout=20000)  # (the notice about this machine's missing graphics card lies over it for some seconds)
        ck('opened, it begins at its heading, and the first step is in sight', [pg.evaluate(FREI, q) for q in ('.gp-id-blatt b', '[data-id=blteil]')] == [True, True], [pg.evaluate(FREI, q) for q in ('.gp-id-blatt b', '[data-id=blteil]')])
        r = pg.evaluate("(r => [r.left, r.right, r.height, innerWidth])(document.querySelector('#gpideen [data-id=blteil]').getBoundingClientRect())"); ck('on a phone, in English: it fits a finger, and nothing German is left', r[0] >= 0 and r[1] <= r[3] and r[2] >= 40 and not re.search(r'\b(und|nicht|deine|Bilder|Antwort|einfügen|kopieren|Auftrag|Blatt)\b', t), [r, t])
        pg.tap('#gpideen [data-id=blteil]'); pg.wait_for_function('!!window.GETEILT'); q = pg.evaluate('GETEILT'); ck('the sheet goes by „Share“, the question lies in the clipboard before', len(q['namen']) == 1 and q['namen'][0][1] == 'image/jpeg' and q['namen'][0][2] > 20000 and q['dabei'].startswith('Please describe the 2 things'), str(q)[:300])
        SICHT = "s => { const e = document.querySelector('#gpideen ' + s), w = document.querySelector('#gpideen').getBoundingClientRect(); if (!e) return false; const r = e.getBoundingClientRect(); return r.height > 20 && r.top >= w.top && r.bottom <= Math.min(w.bottom, innerHeight) + 1; }"
        pg.wait_for_function(SICHT, arg='[data-id=blhol]'); ck('back from there, the next step is in sight', True); pg.wait_for_timeout(300); bild(pg, '13-handy-geteilt'); leg(pg, antwort({1: KORB, 2: INS})); pg.tap('#gpideen [data-id=blhol]'); pg.wait_for_function("IDEEN.U.brett.pins.every(p => p.d.ki)"); pg.wait_for_timeout(700); bild(pg, '14-handy-gebaut'); ck('the answer is built there too', True); ck('nothing went anywhere', not fremd(), fremd()[:3]); pg.context.close()
ck('no errors in the page', not errs, errs[:3]); ck.done()

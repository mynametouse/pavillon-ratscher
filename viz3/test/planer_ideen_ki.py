# the general garden planner, „Mit meiner KI nachbauen“: a thing tapped in a picture goes into the chat somebody has anyway, by their own hand, and what the chat answers is built
# (src/grund/ideen/id_ki.js, id_auftrag.js). No chat is asked here: the answers lie in extra/planer-ideen-ki/antworten, as an AI gave them to this very question.
#   laptop   one click and picture and question lie in the clipboard; the answer comes back by a button, by the two keys, or by itself; the second round; in the garden
#   nein     what cannot be built: one sentence, and one for the chat; the question itself put in by mistake; the clipboard closed
#   handy    for a finger, in English: the picture goes by „Share“, the question lies in the clipboard
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_ideen_ki:laptop
import sys, os, re, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); TEILE = lib.parts(['laptop', 'nein', 'handy']); OUT = lib.out('planer_ideen_ki'); ck = lib.Checks('planer_ideen_ki'); errs = []; NETZ = []; DURCH = []
BILD = open(os.path.join(HIER, '..', 'planer', 'beispiele', 'bilder', 'ecke-abendbank-tag.webp'), 'rb').read(); BANK = (.5, .6) # (where the bench is, as the window crops it)
def antwort(n):
    with open(os.path.join(HIER, '..', 'extra', 'planer-ideen-ki', 'antworten', n + '.json'), encoding='utf8') as f: return f.read()

def seite(b, w=1280, h=720, sprache='', darf=True, vorher='', **kw):
    cx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, **kw); cx.add_init_script("try { localStorage.setItem('gp-beispiel-hang-tier', 'schnell'); " + (f"localStorage.setItem('gp-sprache', '{sprache}'); " if sprache else '') + "} catch (e) {}" + vorher)
    if darf: cx.grant_permissions(['clipboard-read', 'clipboard-write'])
    cx.on('request', lambda r: NETZ.append(r.url)); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort())
    pg = cx.new_page(); pg.set_default_timeout(90000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.IDEEN && !!document.querySelector('.gp-id-tuer')")
    # (nothing is drawn in the garden: this is about the window, and a machine without a graphics card spends a second on every picture)
    pg.evaluate("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()"); return pg
def ding(pg):
    """the picture into the window and a tap on the bench"""
    pg.evaluate("b => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'bild.webp', { type: 'image/webp' })); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", base64.b64encode(BILD).decode())
    pg.wait_for_function("IDEEN.U.seite === 'idee' && !IDEEN.U.warte && !!document.querySelector('#gpideen .gp-id-bild canvas.b')"); DURCH.extend(pg.evaluate(HINDURCH)); r = pg.evaluate("(r => [r.x, r.y, r.width, r.height])(document.querySelector('#gpideen .gp-id-bild').getBoundingClientRect())"); (pg.touchscreen.tap if finger(pg) else pg.mouse.click)(r[0] + r[2] * BANK[0], r[1] + r[3] * BANK[1])
    pg.wait_for_function("!IDEEN.ding.S.laeuft && !!IDEEN.ding.S.M"); pg.wait_for_selector('#gpideen [data-id=kiauf]')
finger = lambda pg: pg.evaluate("matchMedia('(pointer: coarse)').matches")
text = lambda pg: pg.inner_text('#gpideen')
bild = lambda pg, n: lib.page_shot(pg, OUT, n)
fremd = lambda: [u for u in NETZ if not re.match(rf'(https?://localhost:{port}|data:|blob:)', u)]
STEHT = "GBAU.state.items.flatMap(i => (i.o && i.o.moebel) || []).map(m => m.d)"
ABLAGE = """async () => { const q = {}; for (const i of await navigator.clipboard.read()) for (const t of i.types) q[t] = t.startsWith('text') ? await (await i.getType(t)).text() : await new Promise(async ja => { const r = new FileReader(); r.onload = () => ja(r.result.split(',')[1]); r.readAsDataURL(await i.getType(t)); }); return q; }"""
# what of the garden answers when one taps the picture in the window, at 25 places (the press alone: the window itself waits for the click)
HINDURCH = """async () => { const c = document.querySelector('#gpideen .gp-id-bild canvas.b'), r = c.getBoundingClientRect(), aus = []; GG.waehle(null);
  for (let i = 0; i < 25; i++) { for (const k of ['pointerdown', 'pointerup']) c.dispatchEvent(new PointerEvent(k, { bubbles: true, cancelable: true, composed: true, button: 0, pointerId: 1, isPrimary: true, clientX: r.x + r.width * (.1 + .2 * (i % 5)), clientY: r.y + r.height * (.1 + .2 * Math.floor(i / 5)) }));
    await new Promise(q => setTimeout(q, 0)); if (GG.sel) { aus.push(GG.sel.art + ' ' + GG.sel.id); GG.waehle(null); } } return aus; }"""
# what the picture shows: its size, how grey it is at its edge and how strong its colours are where the bench stands
SCHAU = """async b => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))])), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
  const mitte = (x, y, w, h) => { const d = g.getImageData(x * i.width, y * i.height, w * i.width, h * i.height).data; let hell = 1e9, n = 0, s = 0; for (let j = 0; j < d.length; j += 4) { const q = (d[j] + d[j + 1] + d[j + 2]) / 3; hell = Math.min(hell, q); s += q; n++; } return [Math.round(hell), Math.round(s / n)]; };
  return { b: i.width, h: i.height, rand: mitte(0, 0, 1, .03), innen: mitte(.35, .4, .3, .3), links: mitte(0, 0, .48, 1), rechts: mitte(.52, 0, .48, 1) }; }"""
leg = lambda pg, t: pg.evaluate('t => navigator.clipboard.writeText(t)', t)
def fuege(pg, t): pg.evaluate("t => { const d = new DataTransfer(); d.setData('text/plain', t); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", t)
GEBAUT = lambda pg, name: pg.wait_for_function("n => IDEEN.ding.S.bau === 'da' && IDEEN.ding.S.name === n", arg=name)
ROH = antwort('strandkorb'); KORB = json.loads(ROH)['name']; WAGEN = antwort('schaeferwagen'); INS = antwort('insektenhotel')

with lib.browser() as b:
    if 'laptop' in TEILE:
        NETZ.clear(); pg = seite(b); ding(pg); bild(pg, '1-knopf'); ck('a tapped thing offers it, in one button', 'Mit meiner KI nachbauen' in text(pg), text(pg)); leg(pg, 'vorher')
        pg.click('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=kikopie][aria-busy=false]'); pg.wait_for_timeout(700); t = text(pg); bild(pg, '2-schritte')
        ck('three short steps, and who sees the picture', all(w in t for w in ('Bild und Auftrag kopieren', 'ChatGPT', 'Claude', 'Gemini', 'Antwort einfügen', 'sieht nur der Chat')), t); ck('opening it does nothing to the clipboard, and nothing leaves the page', pg.evaluate('navigator.clipboard.readText()') == 'vorher' and not fremd(), fremd()[:3])
        ck('the chats open beside the planner and learn nothing of it', pg.evaluate("[...document.querySelectorAll('.gp-id-ki a')].map(a => a.target === '_blank' && /noreferrer/.test(a.rel) && new URL(a.href).protocol === 'https:' && !new URL(a.href).search)") == [True] * 3)
        # (a few seconds after the tap the depth of the picture cuts better: the picture follows; and where it is a small piece, the whole photograph stands beside it)
        KLEIN = "(() => { const i = document.querySelector('#gpideen .gp-id-ki .b img'); return i && i.complete ? [i.src, i.naturalWidth / i.naturalHeight] : ['', 0]; })()"; erst = pg.evaluate(KLEIN)
        pg.evaluate("(S => { window.ERST = S.M; S.M = { ...S.M, x0: .42, x1: .52, y0: .42, y1: .52 }; KERN.emit('gbau:geaendert'); })(IDEEN.ding.S)"); pg.wait_for_function("a => " + KLEIN + "[0] !== a && " + KLEIN + "[1] > 0", arg=erst[0]); klein = pg.evaluate(KLEIN); bild(pg, '2b-klein')
        pg.evaluate("IDEEN.ding.S.M = window.ERST; KERN.emit('gbau:geaendert')"); pg.wait_for_function("a => " + KLEIN + "[0] === a", arg=erst[0]); ck('the picture follows a better cut until it is sent, and a small piece has the whole photograph beside it', klein[1] > 1.3 * erst[1] > 0, [erst[1], klein[1]])
        pg.click('#gpideen [data-id=kikopie]'); pg.wait_for_function("/Kopiert/.test(document.querySelector('#gpideen [data-id=kikopie]')?.innerText)"); q = pg.evaluate(ABLAGE); frage = q.get('text/plain', ''); ck('one click: picture and question lie in the clipboard together', set(q) == {'image/png', 'text/plain'} and frage.startswith('Bitte beschreibe') and len(frage) < 5000, [list(q), len(frage)])
        ck('of the garden and of whoever sits there nothing is in it', not re.search(r'localhost|beispiel|hang|Garten am', frage) and 'Bank' not in frage, frage[:300]); s = pg.evaluate(SCHAU, q['image/png']); ck('the bench as it is in the photograph, what stands round it faded', max(s['b'], s['h']) <= 1024 and s['rand'][0] > 120 and s['innen'][0] < 90, s); open(os.path.join(OUT, 'an-die-ki.png'), 'wb').write(base64.b64decode(q['image/png'])); bild(pg, '3-kopiert')
        pg.click('#gpideen [data-id=kibild]'); pg.wait_for_function("navigator.clipboard.read().then(L => L[0].types.join() === 'image/png')"); pg.click('#gpideen [data-id=kitext]'); pg.wait_for_function("navigator.clipboard.read().then(L => L[0].types.join() === 'text/plain')"); ck('a chat that takes only one of them: each alone', True)
        # back: by the button
        leg(pg, 'Gern! Hier ist die Bauanleitung:\n\n```json\n' + ROH + '\n```\nSag Bescheid, wenn etwas fehlt.'); pg.click('#gpideen [data-id=kihol]'); GEBAUT(pg, KORB); pg.wait_for_selector('#gpideen canvas.dreht[data-winkel]'); pg.wait_for_timeout(500); bild(pg, '4-gebaut')
        q = [pg.inner_text('#gpideen [data-dpreis]'), pg.evaluate("IDEEN.eigen.S && IDEEN.ding.S.was")]; P = [int(z.replace('.', '')) for z in re.findall(r'\d[\d.]*', q[0])]; ck('it costs what such a beach chair costs, not what the tapped bench would', len(P) == 2 and 200 <= P[0] <= 350 and 1000 <= P[1] <= 1500, q) # (a centimetre taller, as on GitHub's machines, and it says 300 to 1,400)
        q = pg.evaluate("(S => [S.art, S.hoehe, S.B.dreiecke, !!S.M])(IDEEN.ding.S)"); ck('the answer, with all the words round it, is built', q[0] == 'bau' and 1.5 < q[1] < 1.9 and q[2] > 2000 and q[3], q)
        pg.click('#gpideen [data-id=dhin]'); pg.wait_for_function('GGSZENEN.faengt()'); pg.wait_for_function("/Hier hinstellen/.test(document.querySelector('#gpideen [data-id=dhin]')?.innerText)"); pg.click('#gpideen [data-id=dhin]'); pg.wait_for_function('!GGSZENEN.faengt()'); d = pg.evaluate(STEHT); ck('two clicks, and it stands in the garden', len(d) == 1 and d[0].startswith('eigen-b'), d)
        # once more, closer: photograph and what was built side by side
        pg.click('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=kikopie][aria-busy=false]'); pg.wait_for_timeout(700); bild(pg, '5-noch-genauer'); pg.click('#gpideen [data-id=kikopie]'); pg.wait_for_function("/Kopiert/.test(document.querySelector('#gpideen [data-id=kikopie]')?.innerText)"); q = pg.evaluate(ABLAGE); s = pg.evaluate(SCHAU, q['image/png'])
        open(os.path.join(OUT, 'vergleich.png'), 'wb').write(base64.b64decode(q['image/png'])); ck('the second round: the photograph on the left, what was built on the right', s['b'] > 1.9 * s['h'] and s['links'][0] < 90 and s['rechts'][0] < 110 and q['text/plain'].startswith('Links das Foto') and len(q['text/plain']) < 700, [s, q['text/plain'][:80]])
        leg(pg, INS); pg.evaluate("dispatchEvent(new Event('focus'))"); GEBAUT(pg, json.loads(INS)['name']); ck('whoever has allowed it once only comes back, and it is built', True); pg.wait_for_function("a => { const L = " + STEHT + "; return L.length === 1 && L[0] !== a; }", arg=d[0]); ck('… and takes the place of the first in the garden', True)
        ck('nothing went anywhere', not fremd(), fremd()[:3]); S = pg.evaluate("(async () => ({ wache: GP_WACHE.verstoesse, namen: Object.keys(localStorage).filter(k => !k.startsWith('gp-')), db: (await indexedDB.databases()).map(d => d.name).filter(n => !n.startsWith('gp-')) }))()"); ck('all of it lies under the planner’s own names', not S['wache'] and not S['namen'] and not S['db'], S); pg.context.close()

    if 'nein' in TEILE:
        NETZ.clear(); pg = seite(b); ding(pg); pg.click('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=kikopie][aria-busy=false]'); pg.click('#gpideen [data-id=kikopie]'); pg.wait_for_selector('#gpideen [data-id=kitext]')
        fuege(pg, 'Das ist eine schöne Gartenbank aus Holz. Möchtest du, dass ich sie dir näher beschreibe?'); pg.wait_for_selector('.gp-id-ki .f'); t = pg.inner_text('.gp-id-ki .f'); bild(pg, '6-kein-plan'); ck('words instead of a plan: one sentence, and one for the chat', 'keine Bauanleitung' in t and 'als JSON' in t, t); pg.click('#gpideen [data-id=kisatz]'); pg.wait_for_function("navigator.clipboard.readText().then(t => /^Bitte antworte nur mit der Bauanleitung/.test(t))")
        fuege(pg, '```json\n{"v":1,"name":"Bank","parts":[\n```'); pg.wait_for_function("/bricht ab/.test(document.querySelector('.gp-id-ki .f')?.innerText)"); ck('an answer that broke off says so, and the thing is still there', 'höchstens 40' in pg.inner_text('.gp-id-ki .f') and pg.evaluate('!!IDEEN.ding.S.M'), pg.inner_text('.gp-id-ki .f'))
        pg.evaluate("navigator.clipboard.writeText('')"); pg.click('#gpideen [data-id=kihol]'); pg.wait_for_function("/noch keine Antwort/.test(document.querySelector('.gp-id-ki .f')?.innerText)"); ck('nothing in the clipboard yet', True)
        pg.click('#gpideen [data-id=kitext]'); pg.wait_for_function("navigator.clipboard.readText().then(t => /^Bitte beschreibe/.test(t))"); frage = pg.evaluate('navigator.clipboard.readText()'); pg.click('#gpideen [data-id=kihol]'); pg.wait_for_function("/noch der Auftrag/.test(document.querySelector('.gp-id-ki .f')?.innerText)"); ck('the question itself is no answer, though an example stands in it', not pg.evaluate("IDEEN.ding.S.bau === 'da'"))
        fuege(pg, 'Du hast gesagt:\n' + frage + '\nChatGPT hat gesagt:\n' + WAGEN); GEBAUT(pg, json.loads(WAGEN)['name']); ck('a whole conversation that was copied: what comes after the question is built', True); bild(pg, '7-wagen')
        # most of a plan: it is built as far as it goes, and the chat is asked for the rest
        pg.click('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=kikopie][aria-busy=false]')
        fuege(pg, WAGEN[:5000]); pg.wait_for_function("/bricht ab/.test(document.querySelector('.gp-id-ki .f')?.innerText) && IDEEN.ding.S.bau === 'da'"); ck('most of an answer: built as far as it goes, and the window says what to ask for', True); pg.click('#gpideen [data-id=kizu]'); bild(pg, '7b-halb')
        # without the panel nothing changes: words are words, and the question is still no plan
        fuege(pg, frage); pg.wait_for_function("/noch der Auftrag/.test(document.querySelector('#toast')?.innerText)"); ck('… put in once more by mistake it builds nothing', pg.evaluate('IDEEN.ding.S.name') == json.loads(WAGEN)['name']); ck('nothing went anywhere', not fremd(), fremd()[:3]); pg.context.close()
        # a browser that lets nobody look into the clipboard: a field
        pg = seite(b, darf=False, vorher="Object.defineProperty(navigator, 'clipboard', { value: { write: async () => { throw new Error('nein'); }, writeText: async t => { window.ABGELEGT = t; }, readText: async () => { throw new Error('nein'); } } });"); ding(pg); pg.click('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=kikopie][aria-busy=false]')
        with pg.expect_download() as D: pg.click('#gpideen [data-id=kikopie]')
        ck('no picture into the clipboard: it comes as a file, the question is copied', D.value.suggested_filename.endswith('.png') and pg.evaluate("/^Bitte beschreibe/.test(window.ABGELEGT)"), D.value.suggested_filename); pg.click('#gpideen [data-id=kihol]'); pg.wait_for_selector('#gpideen textarea[data-kitext]'); bild(pg, '8-feld'); pg.fill('#gpideen textarea[data-kitext]', INS); GEBAUT(pg, json.loads(INS)['name']); ck('no look into it either: a field takes the answer', True); pg.context.close()

    if 'handy' in TEILE:
        NETZ.clear(); pg = seite(b, 390, 780, sprache='en', vorher="navigator.canShare = q => !!(q.files && q.files.length); navigator.share = async q => { window.GETEILT = { namen: q.files.map(f => [f.name, f.type, f.size]), text: q.text || '', dabei: await navigator.clipboard.readText() }; };", is_mobile=True, has_touch=True, locale='en-GB')
        pg.evaluate('IDEEN.zeige(true)'); ding(pg); ck('a finger anywhere on the picture chooses nothing in the garden behind the window', DURCH == [], DURCH[:5])
        # (the window of a telephone is low: what one is to tap has to be in sight, above the buttons at its foot)
        FREI = "s => { const e = document.querySelector('#gpideen ' + s), r = e && e.getBoundingClientRect(); return !!e && [r.top + 3, r.bottom - 3].every(y => e.contains(document.elementFromPoint(r.left + r.width / 2, y))); }"
        pg.wait_for_timeout(400); bild(pg, '9-handy-knopf'); ck('the way to one’s own AI is in sight at once', pg.evaluate(FREI, '[data-id=kiauf]')); pg.locator('#gpideen [data-id=kiauf]').scroll_into_view_if_needed(); pg.tap('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=kiteil]'); pg.wait_for_timeout(900); t = text(pg); bild(pg, '10-handy')
        ck('opened, it begins at its heading, and the first step is in sight', [pg.evaluate(FREI, q) for q in ('.gp-id-ki > b', '[data-id=kiteil]')] == [True, True], [pg.evaluate(FREI, q) for q in ('.gp-id-ki > b', '[data-id=kiteil]')])
        r = pg.evaluate("(r => [r.left, r.right, r.height, innerWidth])(document.querySelector('#gpideen [data-id=kiteil]').getBoundingClientRect())"); ck('on a phone, in English: it fits a finger, and nothing German is left', r[0] >= 0 and r[1] <= r[3] and r[2] >= 40 and not re.search(r'\b(und|nicht|deine|Bild|Antwort|einfügen|kopieren|Auftrag)\b', t), [r, t])
        pg.tap('#gpideen [data-id=kiteil]'); pg.wait_for_function('!!window.GETEILT'); q = pg.evaluate('GETEILT'); ck('the picture goes by „Share“, the question lies in the clipboard before', len(q['namen']) == 1 and q['namen'][0][1] == 'image/jpeg' and q['namen'][0][2] > 5000 and q['dabei'].startswith('Please describe'), q if len(str(q)) < 400 else str(q)[:400])
        # (and what comes next has to come by itself)
        SICHT = "s => { const e = document.querySelector('#gpideen ' + s), w = document.querySelector('#gpideen').getBoundingClientRect(); if (!e) return false; const r = e.getBoundingClientRect(); return r.height > 20 && r.top >= w.top && r.bottom <= Math.min(w.bottom, innerHeight) + 1; }"
        pg.wait_for_function(SICHT, arg='[data-id=kihol]'); ck('back from there, the next step is in sight', True); pg.wait_for_timeout(300); bild(pg, '11-handy-geteilt'); leg(pg, ROH); pg.tap('#gpideen [data-id=kihol]'); GEBAUT(pg, KORB); pg.wait_for_selector('#gpideen canvas.dreht[data-winkel]'); pg.wait_for_function(SICHT, arg='.gp-id-stueck.gebaut'); pg.wait_for_timeout(500); bild(pg, '12-handy-gebaut'); ck('the answer is built there too, and seen at once', True); ck('nothing went anywhere', not fremd(), fremd()[:3]); pg.context.close()
ck('no errors in the page', not errs, errs[:3]); ck.done()

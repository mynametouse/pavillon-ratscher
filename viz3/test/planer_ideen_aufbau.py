# the general garden planner: watching how a thing out of a picture comes to be (src/grund/ideen/bau_schau.js, bau_film.js, bau_schritte.js; Falko, 1.1.2027, F23), with real clicks.
#   garten   a garden house built after a plan, chosen: „Aufbau zeigen“ with its slider, every step with its reason; „Zuschauen“ runs by itself, with pause, back and on; afterwards everything is as it
#            was. Loaded anew the garden still knows it; taken away while it is watched the film ends
#   fertig   what one buys is delivered: no slider, a sentence, out of its box and down; a pot, then its earth, then its plant
#   ideen    on the stage in the window „Ideen“, before it stands in the garden; into the garden in the middle of it, and nothing of it is missing
#   handy    for a finger, in English
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_ideen_aufbau:garten
import sys, os, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); TEILE = lib.parts(['garten', 'fertig', 'ideen', 'handy']); OUT = lib.out('planer_ideen_aufbau'); ck = lib.Checks('planer_ideen_aufbau'); errs = []; NETZ = []
def plan(n):
    with open(os.path.join(HIER, '..', 'extra', *n.split('/')) + '.json', encoding='utf8') as f: return f.read()
HAUS, KORB = plan('planer-ideen/plaene/gartenhaus'), plan('planer-ideen-ki/antworten/strandkorb')
TOPF = json.dumps({'v': 1, 'name': 'Topf mit Buchs', 'size': [0.5, 0.8, 0.5], 'mats': {'t': {'kind': 'clay', 'color': 'b5694a'}, 'e': {'kind': 'soil', 'color': '4a382b'}},
    'parts': [{'is': 'lathe', 'mat': 't', 'at': [0, 0, 0], 'profile': [[0.001, 0], [0.16, 0], [0.24, 0.4], [0.21, 0.4], [0.14, 0.03], [0.001, 0.03]]}, {'is': 'lathe', 'mat': 'e', 'at': [0, 0.34, 0], 'profile': [[0.001, 0], [0.2, 0], [0.2, 0.02], [0.001, 0.02]]}, {'is': 'plant', 'kind': 'shrub', 'at': [0, 0.35, 0], 'size': [0.45, 0.45, 0.45]}]})

# (nothing is drawn unless somebody looks at it: a machine without a graphics card spends a second on every picture)
ZEICHNET = "an => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) an ? delete g[k] : (g[k] = () => {}); }"
DA = "window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.IDEEN && window.BAUSCHAU && !!document.querySelector('.gp-id-tuer')"
def seite(b, w=1280, h=720, sprache='', **kw):
    cx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, **kw); cx.add_init_script("try { localStorage.setItem('gp-beispiel-hang-tier', 'schnell'); " + (f"localStorage.setItem('gp-sprache', '{sprache}'); " if sprache else '') + '} catch (e) {}')
    cx.on('request', lambda r: NETZ.append(r.url)); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort())
    pg = cx.new_page(); pg.set_default_timeout(90000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel'); pg.wait_for_function(DA); pg.evaluate(ZEICHNET, False); return pg
def bild(pg, n): pg.evaluate(ZEICHNET, True); lib.page_shot(pg, OUT, n); pg.evaluate(ZEICHNET, False)
# a thing built after this text, set down where there is room
STELL = """async ([t, n]) => { const f = GGSCHAU.frei(null), B = GPLAN.site().boundary, X = B.map(p => p[0]), Y = B.map(p => p[1]); let o = null;
  for (let x = Math.min(...X); x < Math.max(...X); x++) for (let y = Math.min(...Y); y < Math.max(...Y); y++) { let m = 0; for (let i = -5; i <= 5; i++) for (let j = -4; j <= 4; j++) m += f(x + i, y + j); if (!o || m > o[2]) o = [x, y, m]; }
  const K = await IDEEN.bau.baue(t); if (K.fehler) throw new Error(K.fehler); const R = await IDEEN.eigen.dazu(await IDEEN.bau.stueck(K, {})), M = R.mass, r = (v, u) => Math.max(u, +v.toFixed(1));
  return GBAU.add('ding', o[0], o[1], { az: 0, o: { w: r(M[0], .3), d: r(M[2], .3), h: r(M[1], .2), moebel: [{ d: IDEEN.eigen.id(R), x: 0, y: 0, az: 90 }] } }); }"""
STEHT = "id => !!(window.GGINNEN && GGINNEN.dinge(id)[0] && GGINNEN.dinge(id)[0].g) && !!BAUSCHAU.ding(id)"
def stell(pg, text, tueren=0): id = pg.evaluate(STELL, [text, 0]); pg.wait_for_function(STEHT, arg=id); pg.wait_for_function("([id, n]) => GB3D.LIVE.get(id).doors.length >= n", arg=[id, tueren]); return id
def waehle(pg, id): pg.evaluate("id => { GG.falt.setze('eig', true); GG.waehle('bau', id); }", id); pg.wait_for_selector('#ggeig [data-teil=schau]')
# what of it is to be seen: its own bodies, those of the film, the crate and the heaps
SICHT = "id => { const g = GGINNEN.dinge(id)[0].g, L = [0, 0, 0]; for (const n of g.children) { const k = n.name === 'bau-film' ? 1 : /^bau-(kiste|karton|haufen)/.test(n.name) ? 2 : 0; if (k || n.visible) L[k]++; } return L; }"
# the leaves of its doors, on their hinges: how many of them are to be seen (id_eigen.js)
TUEREN = lambda pg, id: pg.evaluate("id => Object.values(DOORS).filter(d => d.gbau === id && d.group.visible).length", id)
NAME = lambda pg: pg.inner_text('#ggeig .gg-aufbau-name').strip()
KARTE = lambda pg: pg.inner_text('#ggschau .gg-schau-karte')
B = lambda pg: pg.evaluate("GGSCHAU.B && ({ i: GGSCHAU.B.i, N: GGSCHAU.B.N, t: GGSCHAU.B.tf, l: GGSCHAU.B.laeuft, da: GGSCHAU.B.F.da, alle: GGSCHAU.B.F.teile.length, fertig: GGSCHAU.B.fertig, ms: BAUSCHAU.S.ms })")

with lib.browser() as b:
    if 'garten' in TEILE:
        pg = seite(b); id = stell(pg, HAUS, 6); war = pg.evaluate(SICHT, id); ck('it stands there as it was built, its six leaves on their hinges', war[0] > 3 and war[1:] == [0, 0] and TUEREN(pg, id) == 6, [war, TUEREN(pg, id)])
        waehle(pg, id); t = pg.inner_text('#ggeig'); ck('chosen, its properties say how it comes to be, as for every planned building', 'So entsteht es' in t and '8 Schritte' in t and 'Zuschauen' in t and 'Aufbau zeigen' in t, t[-300:]); ck('… and no people, no cutting list', 'Wer baut mit' not in t and 'Zuschnitt' not in t and 'Selbst bauen' not in t, t[-300:])
        pg.click('#ggeig [data-aufbau=auf]'); pg.wait_for_selector('#ggeig .gg-aufbau.on'); q = pg.evaluate(SICHT, id); ck('„Aufbau zeigen“: the first step, the thing itself rests', NAME(pg) == '1 von 8 Fundament' and q[0] == 0 and q[1] > 3, [NAME(pg), q]); ck('… with its reason, and no door hangs in the air', 'Zuerst kommt, was alles trägt' in pg.inner_text('#ggeig .gg-aufbau-info') and TUEREN(pg, id) == 0, TUEREN(pg, id))
        n = [NAME(pg)]; BIS = lambda k: pg.wait_for_function("k => document.querySelector('#ggeig .gg-aufbau-name').innerText.trim().startsWith(k + ' von 8')", arg=k)
        for k in range(2, 9): pg.click('#ggeig [data-aufbau="+"]'); BIS(k); n.append(NAME(pg))
        ck('step by step, in the order one builds', [x.split(' ', 3)[3] for x in n] == ['Fundament', 'Gerüst', 'Wände', 'Dachbalken', 'Dach', 'Fenster und Türen', 'Einrichtung', 'Kleine Teile'], n); bild(pg, '1-regler')
        pg.click('#ggeig [data-aufbau=p][data-n="4"]'); BIS(4); ck('a click on a step goes there', NAME(pg) == '4 von 8 Dachbalken', NAME(pg)); r = pg.locator('#ggeig [data-aufbau=n]'); r.focus(); pg.keyboard.press('ArrowRight'); BIS(5); ck('… the slider too', True)
        pg.click('#ggeig [data-aufbau=zu]'); pg.wait_for_selector('#ggeig [data-aufbau=auf]'); ck('„Fertig“: it stands there whole, nothing is left over', pg.evaluate(SICHT, id) == war and TUEREN(pg, id) == 6, [pg.evaluate(SICHT, id), TUEREN(pg, id)])
        # the film
        sicht = pg.evaluate("(() => { const k = GGANSICHT.S || {}; return document.body.dataset.ggschau || ''; })()"); pg.click('#ggeig [data-schau=zu]'); pg.wait_for_selector('#ggschau .gg-schau-karte'); q = B(pg); ck('„Zuschauen“ begins at once', q and q['N'] == 8 and q['l'] and sicht == '', q); print('the film was ready after', q['ms'], 'ms', flush=True)
        t = KARTE(pg); ck('the card says what it is, which step and why it comes now', 'Grünes Gartenhaus' in t and 'Fundament' in t and 'Liegt es fest und eben' in t, t); t = pg.inner_text('#ggschau'); ck('… and nobody is asked to build along', 'Selbst bauen' not in t and 'Tag 1' not in t and not pg.evaluate("document.querySelectorAll('#ggschau .gg-schau-namen span').length"), t); ck('the thing itself rests, its pieces and the crate are there', pg.evaluate(SICHT, id)[0] == 0 and pg.evaluate(SICHT, id)[2] >= 1, pg.evaluate(SICHT, id))
        pg.wait_for_function("GGSCHAU.B.tf > .4"); pg.keyboard.press(' '); pg.wait_for_function("!GGSCHAU.B.laeuft"); a = B(pg); pg.wait_for_timeout(500); e = B(pg); ck('the space bar stops it', a['t'] == e['t'] and a['da'] == e['da'], [a, e]); bild(pg, '2-film')
        pg.keyboard.press('ArrowRight'); pg.wait_for_function("GGSCHAU.B.i === 1"); q = B(pg); ck('the arrow goes on to the next step: what came before is done', 0 < q['da'] < q['alle'] and 'Gerüst' in KARTE(pg), [q, KARTE(pg)]); pg.click('#ggschau [data-s=vor]'); pg.click('#ggschau [data-s=zurueck]'); pg.wait_for_function("GGSCHAU.B.i === 1"); ck('back again', 'Gerüst' in KARTE(pg))
        pg.click('#ggschau [data-ph="4"]'); pg.wait_for_function("GGSCHAU.B.i === 4"); ck('a click on the time line goes there', 'Dach' in KARTE(pg)); pg.evaluate("GGSCHAU.B.springe()"); bild(pg, '3-dach')
        pg.click('#ggschau [data-t="4"]'); pg.click('#ggschau [data-s=spiel]'); pg.wait_for_function("GGSCHAU.B.fertig", timeout=150000); q = B(pg); t = KARTE(pg); ck('by itself to the end: every piece is at its place', q['da'] == q['alle'] and not q['l'], q); n = pg.evaluate("id => { const F = GGSCHAU.B.F, B = new Set(GGINNEN.dinge(id)[0].g.children.filter(n => n.userData.blatt).map(n => n.geometry.index)); return F.netze.filter(n => B.has(n.geometry.index) && n.visible).length; }", id); ck('… and its doors hang there once, not twice', TUEREN(pg, id) == 6 and n == 0, [TUEREN(pg, id), n]); ck('… and what one can do then', 'Fertig' in t and '8 Schritte, 139 Teile' in t and 'Noch einmal' in t and 'Selbst bauen' not in t, t); bild(pg, '4-fertig')
        pg.click('#ggschau .gg-schau-karte [data-s=ende]'); pg.wait_for_function("!GGSCHAU.an && !document.querySelector('#ggschau')"); pg.wait_for_selector('#ggeig [data-teil=schau]'); ck('back in the garden: whole, still chosen, nothing left over', pg.evaluate(SICHT, id) == war and TUEREN(pg, id) == 6, [pg.evaluate(SICHT, id), TUEREN(pg, id)])
        pg.click('#ggeig [data-schau=zu]'); pg.wait_for_selector('#ggschau'); pg.keyboard.press('Escape'); pg.wait_for_function("!GGSCHAU.an"); ck('Esc ends it', pg.evaluate(SICHT, id) == war)
        # the garden opened anew: the plan lies with it
        pg.evaluate("GBAU.save && GBAU.save()"); pg.reload(); pg.wait_for_function(DA); pg.evaluate(ZEICHNET, False); pg.wait_for_function("GBAU.state.items.some(i => i.typ === 'ding')"); id = pg.evaluate("GBAU.state.items.find(i => i.typ === 'ding').id"); pg.wait_for_function(STEHT, arg=id); waehle(pg, id); ck('opened anew it still knows its steps', '8 Schritte' in pg.inner_text('#ggeig'))
        pg.click('#ggeig [data-schau=zu]'); pg.wait_for_selector('#ggschau'); pg.evaluate("id => GBAU.remove(id)", id); pg.wait_for_function("!GGSCHAU.an && !document.querySelector('#ggschau')"); ck('taken away while it is watched: the film ends', True); pg.context.close()

    if 'fertig' in TEILE:
        pg = seite(b); id = stell(pg, KORB); waehle(pg, id); t = pg.inner_text('#ggeig'); ck('what one buys: a sentence, and no building', 'Kauft man fertig. Kommt mit der Lieferung und wird nur hingestellt.' in t and 'Aufbau zeigen' not in t and 'Auspacken ansehen' in t, t[-300:])
        pg.click('#ggeig [data-schau=zu]'); pg.wait_for_selector('#ggschau'); q = pg.evaluate("(F => [F.N, F.dauer, F.teile.length])(GGSCHAU.B.F)"); ck('it comes in one piece, in a few seconds', q[0] == 1 and q[2] == 1 and q[1][0] < 7, q); ck('… out of a box', pg.evaluate(SICHT, id)[2] == 1, pg.evaluate(SICHT, id)); pg.evaluate("(B => { B.spiel(false); B.zu(0); B.laeuft = true; for (let t = 0; t < 2.4; t += .1) B.takt(.1); B.laeuft = false; B.springe(); })(GGSCHAU.B)"); bild(pg, '5-karton'); pg.click('#ggschau [data-s=ende]'); pg.wait_for_function("!GGSCHAU.an"); pg.evaluate("id => GBAU.remove(id)", id)
        id = stell(pg, TOPF); waehle(pg, id); pg.click('#ggeig [data-schau=zu]'); pg.wait_for_selector('#ggschau'); q = pg.evaluate("GGSCHAU.B.W.schritte.map(s => s.titel)"); ck('a pot: down with it, then the earth, then the plant', q == ['Hinstellen', 'Erde', 'Pflanzen'], q); ck('the earth comes from a heap', pg.evaluate("id => GGINNEN.dinge(id)[0].g.children.some(n => n.name === 'bau-haufen')", id))
        pg.click('#ggschau [data-t="4"]'); pg.wait_for_function("GGSCHAU.B.fertig", timeout=150000); pg.click('#ggschau .gg-schau-karte [data-s=ende]'); pg.wait_for_function("!GGSCHAU.an"); q = pg.evaluate(SICHT, id); ck('at the end the pot, and nothing beside it', q[0] >= 3 and q[1:] == [0, 0], q); pg.context.close()

    if 'ideen' in TEILE:
        pg = seite(b); pg.evaluate("t => { const d = new DataTransfer(); d.setData('text/plain', t); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", HAUS); pg.wait_for_selector('#gpideen canvas.dreht[data-winkel]'); pg.wait_for_selector('#gpideen [data-zs=auf]'); ck('under the finished thing: „Aufbau ansehen“', 'Aufbau ansehen' in pg.inner_text('#gpideen .gp-id-zusehen'))
        BILD = "(async () => (await IDEEN.bau.bild(IDEEN.ding.S.B, 96)).toDataURL())()"; vor = pg.evaluate(BILD); pg.click('#gpideen [data-zs=auf]'); pg.wait_for_selector('#gpideen [data-zs=spiel]'); Z = lambda: pg.inner_text('#gpideen .gp-id-zusehen'); t = Z(); ck('the same steps, each with its reason', 'Fundament' in t and '1 von 8' in t and 'Zuerst kommt, was alles trägt' in t, t)
        pg.click('#gpideen [data-zs=vor]'); ck('on', 'Gerüst' in Z() and '2 von 8' in Z(), Z()); pg.click('#gpideen [data-zs=zurueck]'); ck('back', 'Fundament' in Z(), Z()); pg.wait_for_function("document.querySelector('#gpideen .gp-id-zusehen').innerText.includes('Gerüst')", timeout=60000); ck('and by itself', True); pg.click('#gpideen [data-zs=spiel]'); ck('… until somebody stops it', pg.get_attribute('#gpideen [data-zs=spiel]', 'title') == 'Abspielen'); lib.page_shot(pg, OUT, '6-buehne')
        ck('a picture taken of it meanwhile shows it whole, and the film makes room', pg.evaluate(BILD) == vor and pg.locator('#gpideen [data-zs=auf]').count() == 1); pg.click('#gpideen [data-zs=auf]'); pg.wait_for_selector('#gpideen [data-zs=zu]'); pg.click('#gpideen [data-zs=zu]'); pg.wait_for_selector('#gpideen [data-zs=auf]'); w = lambda: pg.evaluate("document.querySelector('#gpideen canvas.dreht').dataset.winkel"); a = w(); r = pg.locator('#gpideen canvas.dreht').bounding_box(); pg.mouse.move(r['x'] + 100, r['y'] + 90); pg.mouse.down(); pg.mouse.move(r['x'] + 170, r['y'] + 90, steps=4); pg.mouse.up(); ck('closed: one can turn it as before', w() != a, [a, w()])
        pg.click('#gpideen [data-zs=auf]'); pg.wait_for_selector('#gpideen [data-zs=zu]'); pg.click('#gpideen [data-id=dhin]'); pg.wait_for_function('GGSZENEN.faengt()'); pg.wait_for_function("/Hier hinstellen/.test(document.querySelector('#gpideen [data-id=dhin]')?.innerText)"); pg.click('#gpideen [data-id=dhin]'); pg.wait_for_function('!GGSZENEN.faengt()'); pg.wait_for_function("GBAU.state.items.some(i => i.typ === 'ding')"); id = pg.evaluate("GBAU.state.items.find(i => i.typ === 'ding').id"); pg.wait_for_function(STEHT, arg=id); q = pg.evaluate(SICHT, id); ck('into the garden in the middle of it: it stands there whole', q[0] > 3 and q[1:] == [0, 0], q); pg.context.close()

    if 'handy' in TEILE:
        pg = seite(b, 390, 780, sprache='en', is_mobile=True, has_touch=True, locale='en-GB'); id = stell(pg, HAUS); ck('a telephone, in English: the film', pg.evaluate("id => GGSCHAU.starte(id, { art: 'zuschauen' })", id)); pg.wait_for_selector('#ggschau .gg-schau-karte')
        pg.wait_for_function("/First comes what carries everything/.test(document.querySelector('#ggschau').innerText)"); ck('… why this step comes now is to be read at once', True)
        q = pg.evaluate("[...document.querySelectorAll('#ggschau button')].filter(b => b.offsetWidth).map(b => { const r = b.getBoundingClientRect(); return [b.dataset.s || b.dataset.t || b.dataset.ph, Math.round(r.left), Math.round(innerWidth - r.right), Math.round(r.height)]; })"); ck('every button is on the screen', len(q) > 6 and all(l >= 0 and r >= 0 for _, l, r, h in q), q)
        pg.wait_for_function("/Foundation/.test(document.querySelector('#ggschau').innerText)"); T = []
        for i in range(8): pg.evaluate("i => { GGSCHAU.B.spiel(false); GGSCHAU.B.zu(i); }", i); pg.wait_for_timeout(250); T.append(pg.evaluate("[document.querySelector('#ggschau [data-k=titel]').innerText, document.querySelector('#ggschau .gg-schau-was').textContent]"))
        ck('every step and every reason in English', not [x for t in T for x in t if re.search(r'[äöüß]|\b(der|die|das|und|kommt|nicht|wird)\b', x)], T); pg.evaluate("GGSCHAU.B.zu(4); GGSCHAU.B.laeuft = true; for (let t = 0; t < 2; t += .1) GGSCHAU.B.takt(.1); GGSCHAU.B.laeuft = false; GGSCHAU.B.springe();"); bild(pg, '7-handy'); pg.evaluate("GGSCHAU.ende()"); ck('… and it is over', pg.evaluate(SICHT, id)[1:] == [0, 0]); pg.context.close()

fremd = [u for u in NETZ if not re.match(rf'(https?://localhost:{port}|data:|blob:)', u)]
ck('nobody else was asked for building or pictures', not [u for u in fremd if 'nachbau' in u or 'ding' in u], fremd[:3]); ck('no errors in the page', not errs, errs[:3]); ck.done()

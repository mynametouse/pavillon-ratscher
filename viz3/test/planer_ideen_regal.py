# the general garden planner: what was built after pictures stands in the library, for everybody (src/grund/ideen/id_regal.js; docs/planer/ideen-regal.md). A small server here plays the service;
# what the browser lays down is looked at by the real one (planer/erprobung/dienst/dinge.js sauber).
#   regal    the list comes when somebody looks into the library; each card in its category, with a picture made here and its sign; found by its name; a click, and it stands in the garden as it
#            was built; without a connection it is all still there
#   hinauf   the door is open: what is built goes up once, its plan and nothing else, and it says where it stands; what was built here before goes too, if this browser is Falko's
#   stumm    the service does not answer: the library is as it was
#   handy    for a finger, in English
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_ideen_regal:regal
import base64, http.server, json, os, re, subprocess, sys, threading
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); TEILE = lib.parts(['regal', 'hinauf', 'stumm', 'handy']); OUT = lib.out('planer_ideen_regal'); ck = lib.Checks('planer_ideen_regal'); errs = []; NETZ = []
BILD = open(os.path.join(HIER, '..', 'planer', 'beispiele', 'bilder', 'ecke-abendbank-tag.webp'), 'rb').read(); BANK = (.5, .6); MARKE = 'f' * 48
def antwort(n):
    with open(os.path.join(HIER, '..', 'extra', 'planer-ideen-ki', 'antworten', n + '.json'), encoding='utf8') as f: return f.read()
ROH = antwort('strandkorb'); KORB = json.loads(ROH)['name']; INS = antwort('insektenhotel'); HOTEL = json.loads(INS)['name']; WAGEN = antwort('schaeferwagen')
# (nothing of the kind stood in the library before: a group of its own)
BOOT = json.dumps({'v': 1, 'size': [1.3, 0.62, 3.4], 'view': {'turn': 40, 'tilt': 24}, 'mats': {'b': {'kind': 'paint', 'color': '#3f6f8f'}, 'h': {'kind': 'wood', 'color': '#a9794e'}}, 'parts': [
    {'is': 'box', 'at': [0, 0.08, 0], 'size': [0.8, 0.06, 2.9], 'mat': 'b'}, {'is': 'box', 'at': [0.5, 0.32, 0], 'size': [0.05, 0.5, 2.7], 'mat': 'b', 'mirror': 'x', 'turn': [0, 0, -14]}, {'is': 'box', 'at': [0, 0.32, 1.45], 'size': [1.0, 0.5, 0.05], 'mat': 'b', 'mirror': 'z'},
    {'is': 'box', 'at': [0, 0.42, 0.5], 'size': [1.0, 0.04, 0.26], 'mat': 'h', 'mirror': 'z'}, {'is': 'bar', 'from': [-0.9, 0.6, -0.9], 'to': [0.2, 0.6, 1.3], 'thick': 0.045, 'mat': 'h'}]})
#        number, name, category, what it is, w, h, d, colour, seen from (turn, tilt), price, language, sign of its plan
DA = [['ab1cd', KORB, 'dinge/sitzen', 'strandkorb', 1.3, 1.62, 1.26, 'c8b48a', -28, 13, 600, 1400, 'de', 'k1'], ['ef2gh', HOTEL, 'dinge/tiere', 'insektenhotel', 1.02, 1.86, 0.36, '9a7046', 28, 8, 0, 0, 'de', 'k2'],
      ['ij3kl', 'Grüner Schäferwagen', 'bauten/haeuser', '', 2.5, 3.7, 5.7, '3f5a48', -33, 8, 9000, 19000, 'de', 'k3'], ['mn4op', 'Altes Ruderboot', 'dinge/fahrzeuge', '', 1.3, 0.62, 3.4, '5b7486', 40, 24, 300, 900, 'de', 'k4']]
PLAN = {'ab1cd': ROH, 'ef2gh': INS, 'ij3kl': WAGEN, 'mn4op': BOOT}

class Dienst(http.server.BaseHTTPRequestHandler):
    """the test website's service, played: RUFE what it was asked, WIE {'text': what Claude writes}, STUMM: it does not answer"""
    RUFE = []; WIE = {}; STUMM = []
    def log_message(self, *a): pass
    def sag(self, d, code=200, art='application/json'):
        self.send_response(code); self.send_header('content-type', art); self.send_header('access-control-allow-origin', '*'); self.send_header('access-control-allow-headers', '*, authorization, content-type'); self.end_headers(); self.wfile.write(d if isinstance(d, bytes) else json.dumps(d).encode())
    def do_OPTIONS(self): self.sag(b'')
    def do_GET(self):
        self.RUFE.append(('GET', self.path, dict(self.headers), '')); nr = re.search(r'[?&]nr=([a-z0-9,]+)', self.path)
        if self.STUMM: return self.sag({'ok': False, 'grund': 'zu'}, 503)
        if self.path.startswith('/api/nachbau'): return self.sag({'ok': True, 'rest': 9})
        self.sag({'ok': True, 'P': {n: {'plan': PLAN[n], 'view': {'turn': z[8], 'tilt': z[9]}} for z in DA for n in [z[0]] if n in nr[1].split(',')}} if nr else {'ok': True, 'L': DA})
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('content-length') or 0)).decode(); self.RUFE.append(('POST', self.path, dict(self.headers), b))
        if self.STUMM: return self.sag({'ok': False, 'grund': 'zu'}, 503)
        if self.path.startswith('/api/ding'):
            q = json.loads(b); n = 1 + sum(r[0] == 'POST' and r[1].startswith('/api/ding') for r in self.RUFE[:-1]); nr = f'neu{n:02d}'; PLAN[nr] = q['plan']; z = [nr, q['name'], q['kat'], q['was'], *q['mass'], q['farbe'], q['view']['turn'], q['view']['tilt'], 0, 0, q['sprache'], f'n{n}']
            DA[:] = [z] + [e for e in DA if e[0] != q.get('statt', [''])[0]]; return self.sag({'ok': True, 'neu': 'statt' not in q, 'nr': nr, **({'statt': q['statt'][0]} if 'statt' in q else {'key': 'e' * 32}), 'z': z})
        t = self.WIE['text']; L = [{'type': 'message_start', 'message': {'usage': {'input_tokens': 4200, 'output_tokens': 1}}}, {'type': 'content_block_start', 'index': 0, 'content_block': {'type': 'text', 'text': ''}}, {'type': 'content_block_delta', 'index': 0, 'delta': {'type': 'text_delta', 'text': t}}, {'type': 'message_delta', 'delta': {'stop_reason': 'end_turn'}, 'usage': {'output_tokens': 5200}}, {'type': 'message_stop'}]
        self.sag(''.join(f'event: {e["type"]}\ndata: {json.dumps(e)}\n\n' for e in L).encode(), art='text/event-stream')
dienst = http.server.ThreadingHTTPServer(('localhost', 0), Dienst); dienst.daemon_threads = True; threading.Thread(target=dienst.serve_forever, daemon=True).start(); DORT = f'http://localhost:{dienst.server_port}'
hinauf = lambda: [(json.loads(r[3]), {k.lower(): v for k, v in r[2].items()}) for r in Dienst.RUFE if r[0] == 'POST' and r[1].startswith('/api/ding?')]
listen = lambda: [r for r in Dienst.RUFE if r[1] == '/api/dinge']
OHNE = f"window.PLANER_REGAL = '{DORT}';"; TUER = f"window.PLANER_NACHBAU = () => '{DORT}/api/nachbau?id={'a' * 24}';"

def kontext(b, w=1280, h=760, sprache='', **kw):
    cx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, **kw); cx.add_init_script("try { localStorage.setItem('gp-beispiel-hang-tier', 'schnell'); " + (f"localStorage.setItem('gp-sprache', '{sprache}'); " if sprache else '') + '} catch (e) {}')
    cx.on('request', lambda r: NETZ.append(r.url)); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort()); return cx
# (nothing is drawn in the garden unless somebody looks at it: a machine without a graphics card spends a second on every picture)
ZEICHNET = "an => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) an ? delete g[k] : (g[k] = () => {}); }"
def seite(cx, vorher=''):
    pg = cx.new_page(); pg.set_default_timeout(60000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    if vorher: pg.add_init_script(vorher)
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.IDREGAL && !!document.querySelector('.gp-id-tuer')"); pg.evaluate(ZEICHNET, False); return pg
bild = lambda pg, n: lib.page_shot(pg, OUT, n)
finger = lambda pg: pg.evaluate("matchMedia('(pointer: coarse)').matches")
def tipp(pg, s):
    """a click or a finger on it, where it is to be seen"""
    pg.wait_for_selector(s); pg.evaluate("s => document.querySelector(s).scrollIntoView({ block: 'center' })", s); pg.wait_for_timeout(250); (pg.tap if finger(pg) else pg.click)(s)
def fach(pg, f, gruppe=''):
    """a shelf of the library, and a group on it"""
    if pg.evaluate("document.getElementById('ggbib').classList.contains('zu')"): tipp(pg, '#ggbib [data-bib=auf]')
    if pg.evaluate("f => document.getElementById('ggbib').dataset.fach !== f", f): tipp(pg, f'#ggbib .gg-regale [data-fach={f}]')
    if gruppe:
        pg.wait_for_selector(f'#ggbib .gg-liste [data-gruppe="{gruppe}"]')
        if pg.evaluate("g => document.querySelector(`#ggbib .gg-liste [data-gruppe=\"${g}\"]`).getAttribute('aria-expanded') !== 'true'", gruppe): tipp(pg, f'#ggbib .gg-liste [data-gruppe="{gruppe}"]')
KARTEN = "[...document.querySelectorAll('#ggbib .gg-liste .gg-card')].filter(k => k.offsetParent)"
karte = lambda pg, n: pg.evaluate("n => { const k = " + KARTEN + ".find(k => k.querySelector('b').textContent === n); return k && { zeichen: k.querySelector('.gg-da')?.textContent || '', unten: k.querySelector('small').textContent, titel: k.title, bild: k.querySelector('.gg-bild img')?.src || '' }; }", n)
STAND = "(() => { const S = IDREGAL.S, k = " + KARTEN + "; return { L: IDREGAL.L.map(e => e.nr + ' ' + e.name), grund: S.grund, bilder: S.bilder, ms: S.ms, bau: [IDEEN.bau.S.gebaut, IDEEN.bau.S.fehler], fach: document.getElementById('ggbib').dataset.fach, karten: k.map(e => e.querySelector('b').textContent).slice(0, 12), offen: document.querySelectorAll('#ggbib .gg-liste [data-nachbau]').length }; })()"
def gemalt(pg, n):
    try: return malt(pg, n)
    except Exception: print('note', json.dumps(pg.evaluate(STAND), ensure_ascii=False)[:1500], [r[:2] for r in Dienst.RUFE], flush=True); bild(pg, 'fehlt'); raise
def malt(pg, n):
    # (a picture is made of what is to be seen: of a card further down when somebody has come there)
    pg.wait_for_function("n => " + KARTEN + ".some(k => k.querySelector('b').textContent === n)", arg=n); pg.evaluate("n => " + KARTEN + ".find(k => k.querySelector('b').textContent === n).scrollIntoView({ block: 'center' })", n)
    pg.wait_for_function("n => " + KARTEN + ".some(k => k.querySelector('b').textContent === n && (i => i && i.complete && i.naturalWidth === 320)(k.querySelector('.gg-bild img[src^=\"blob:\"]')))", arg=n); return karte(pg, n)
def nimm(pg, n): (lambda e: (e.scroll_into_view_if_needed(), pg.wait_for_timeout(200), e.tap() if finger(pg) else e.click()))(pg.locator('#ggbib .gg-liste .gg-card:visible', has=pg.locator('b', has_text=re.compile('^' + re.escape(n) + '$'))).first)
# a free place of the garden that is to be seen, on the screen
FREI = """() => { const S = GPLAN.site(), B = S.boundary, X = B.map(p => p[0]), Y = B.map(p => p[1]), L = [];
  for (let x = Math.min(...X); x < Math.max(...X); x += 1.5) for (let y = Math.min(...Y); y < Math.max(...Y); y += 1.5) {
    if (!GPLAN.RULES.inPoly(x, y, B) || S.buildings.some(b => b.poly && b.poly.some(p => Math.hypot(p[0] - x, p[1] - y) < 5))) continue;
    const v = new THREE.Vector3(x, KERN.ground(x, y) + 0.1, -y).project(GAME.cam), q = [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight], e = v.z < 1 && document.elementFromPoint(...q);
    if (e && (e === GAME.R.domElement || !e.closest('button, input, dialog, nav, header, aside, [id^=gg], [id^=gp], .toast'))) L.push([Math.hypot(q[0] - innerWidth * 0.6, q[1] - innerHeight * 0.55), q]); }
  return L.sort((a, b) => a[0] - b[0])[0]?.[1]; }"""
DINGE = "GBAU.state.items.flatMap(i => (i.o && i.o.moebel) || []).map(m => m.d)"
NETZE = "d => { let n = 0; GAME.scene.traverse(o => { if (o.isMesh && o.parent) for (let p = o; p; p = p.parent) if (p.name === 'ding:' + d) { n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; break; } }); return n; }"
def setz(pg, n):
    """a click on the card, a click into the garden → the thing's name there"""
    alt = pg.evaluate(DINGE); nimm(pg, n); pg.wait_for_function("GG.armiert && GG.armiert.art === 'moebel'"); BALD = "new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(0))))"; p = pg.evaluate(FREI)
    for _ in range(5):
        pg.mouse.move(p[0] - 3, p[1]); pg.mouse.move(*p); pg.evaluate(BALD); pg.evaluate('GAME.step(0.05)'); pg.mouse.click(*p); pg.evaluate(BALD); pg.evaluate('GAME.step(0.05)')
        if len(pg.evaluate(DINGE)) > len(alt): break
        pg.wait_for_timeout(500)
    pg.evaluate('GG.arm(null)'); return [d for d in pg.evaluate(DINGE) if d not in alt]
def ding(pg):
    """the picture into the window „Ideen“, and a tap on the bench"""
    pg.evaluate("b => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'bild.webp', { type: 'image/webp' })); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", base64.b64encode(BILD).decode())
    pg.wait_for_function("IDEEN.U.seite === 'idee' && !IDEEN.U.warte && !!document.querySelector('#gpideen .gp-id-bild canvas.b')"); r = pg.evaluate("(r => [r.x, r.y, r.width, r.height])(document.querySelector('#gpideen .gp-id-bild').getBoundingClientRect())")
    pg.mouse.click(r[0] + r[2] * BANK[0], r[1] + r[3] * BANK[1]); pg.wait_for_function("!IDEEN.ding.S.laeuft && !!IDEEN.ding.S.M"); pg.wait_for_selector('#gpideen [data-id=dilos]')
GEBAUT = lambda pg, name: pg.wait_for_function("n => IDEEN.ding.S.bau === 'da' && IDEEN.ding.S.name === n && !IDEEN.ding.S.denkt", arg=name)
SAGT = lambda pg, w: pg.wait_for_function("w => document.querySelector('#gpideen')?.innerText.includes(w)", arg=w)
def warte(pg, was, sek=20):
    for _ in range(sek * 20):
        if was(): return True
        pg.wait_for_timeout(50)
    return False
def sauber(d):
    """is it what the real service takes?"""
    js = "import { sauber } from './viz3/planer/erprobung/dienst/dinge.js'; let t = ''; for await (const c of process.stdin) t += c; console.log(JSON.stringify(sauber(JSON.parse(t))));"
    r = subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', js], input=json.dumps(d), capture_output=True, text=True, cwd=lib.ROOT); return json.loads(r.stdout or 'null') or r.stderr[-300:]

with lib.browser() as b:
    if 'regal' in TEILE:
        cx = kontext(b); pg = seite(cx, OHNE); ck('nobody is asked before somebody looks into the library', not Dienst.RUFE or not pg.evaluate("document.getElementById('ggbib').classList.contains('zu')"), [r[1] for r in Dienst.RUFE]); fach(pg, 'dinge', 'Sitzen und Tische'); k = gemalt(pg, KORB)
        ck('among the seats, with a picture made here, its sign, its size and its price', k and k['zeichen'] == 'nachgebaut' and '1,3' in k['unten'] and '€' in k['unten'] and 'Der Preis ist geschätzt' in k['titel'], k); pg.wait_for_timeout(300); bild(pg, '1-sitzen')
        fach(pg, 'dinge'); tipp(pg, '#ggbib .gg-liste [data-gruppe="Sitzen und Tische"]'); pg.wait_for_selector('#ggbib .gg-liste [data-gruppe=Fahrzeuge]'); tipp(pg, '#ggbib .gg-liste [data-gruppe=Fahrzeuge]'); k = gemalt(pg, 'Altes Ruderboot'); ck('what had no place yet has a group of its own', k['zeichen'] == 'nachgebaut', k); bild(pg, '2-fahrzeuge')
        ck('the list is asked for once, the plans by their numbers, and not a word of who asks', len(listen()) == 1 and not [r for r in Dienst.RUFE if r[0] == 'POST' or 'id=' in r[1]], [r[1] for r in Dienst.RUFE])
        fach(pg, 'bauten', 'Häuser'); gemalt(pg, 'Grüner Schäferwagen'); pg.wait_for_timeout(300); bild(pg, '3-haeuser'); ck('a hut stands among the houses', True)
        pg.fill('#ggbib input[type=search]', 'insektenhotel'); gemalt(pg, HOTEL); pg.wait_for_timeout(300); bild(pg, '4-suche'); ck('the search finds it by its name', True); pg.fill('#ggbib input[type=search]', 'ruderboot'); gemalt(pg, 'Altes Ruderboot')
        d = setz(pg, 'Altes Ruderboot'); ck('a click on the card, one into the garden: it stands there, a thing like any other', len(d) == 1 and d[0].startswith('eigen-b') and d[0].endswith('-mn4op'), d); pg.wait_for_function("d => (" + NETZE + ")(d) > 60", arg=d[0]); ck('… with its own body, not a plain box', True)
        pg.wait_for_function("Object.keys(localStorage).some(k => k.includes('ideen-bau') && localStorage.getItem(k).includes('mn4op'))"); ck('… and its plan goes along with this garden', True); pg.evaluate('GG.waehle(null)'); pg.evaluate(ZEICHNET, True)
        pg.evaluate("(i => GAME.orbit(215, 24, 9, [i.x, i.y, KERN.ground(i.x, i.y) + 0.5]))(GBAU.state.items.at(-1))"); pg.wait_for_timeout(2500); bild(pg, '5-im-garten'); pg.close()
        # without a connection: list, plans and pictures are kept
        Dienst.STUMM.append(1); n = len(Dienst.RUFE); pg = seite(cx, OHNE); fach(pg, 'dinge', 'Sitzen und Tische'); k = gemalt(pg, KORB); ck('another time it is all there without asking anybody', bool(k['bild']) and len(Dienst.RUFE) == n and pg.evaluate('IDREGAL.S.bilder') == 0, [r[1] for r in Dienst.RUFE[n:]])
        d = setz(pg, KORB); ck('… and it can be set', len(d) == 1 and d[0].endswith('-ab1cd'), d); pg.wait_for_function("d => (" + NETZE + ")(d) > 500", arg=d[0]); Dienst.STUMM.clear(); cx.close()

    if 'hinauf' in TEILE:
        # built here before anybody was told that it would stand there
        Dienst.RUFE.clear(); cx = kontext(b); pg = seite(cx, OHNE); R = pg.evaluate("""async t => { const K = await IDEEN.bau.baue(t), R = await IDEEN.eigen.dazu({ art: 'bau', plan: K.text, mass: K.mass, hoehe: K.mass[1], farbe: K.farbe, name: 'Wagen von Erna', was: '', view: K.plan.view, zeit: 1e12, bild: await new Promise(r => Object.assign(document.createElement('canvas'), { width: 32, height: 24 }).toBlob(r)) }); return R.nr; }""", WAGEN); pg.wait_for_timeout(600); ck('no door, nothing goes up', not hinauf()); pg.close()
        pg = seite(cx, TUER); pg.evaluate('IDREGAL.nachholen()'); ck('what somebody had built before stays where it is', not hinauf()); pg.evaluate("m => localStorage.setItem('auswertung-marke', m)", MARKE); n = pg.evaluate('IDREGAL.nachholen()'); H = hinauf()
        ck('… in Falko’s browser it goes up, with the name its plan has', n == 1 and len(H) == 1 and H[0][0]['name'] == 'Grüner Schäferwagen' and H[0][0]['kat'] == 'bauten/haeuser' and H[0][0].get('frueher') is True and H[0][1].get('authorization') == 'Bearer ' + MARKE, H and [H[0][0]['name'], H[0][0]['kat'], H[0][0].get('frueher')]); pg.evaluate('IDREGAL.nachholen()'); ck('… once', len(hinauf()) == 1)
        # built now
        pg.evaluate('IDEEN.zeige(true)'); ding(pg); t = pg.inner_text('#gpideen [data-id=dilos]'); ck('at the button it says what comes of it', 'Bibliothek für alle, dein Bild nicht' in t, t); Dienst.WIE = {'text': ROH}; pg.click('#gpideen [data-id=dilos]'); GEBAUT(pg, KORB); SAGT(pg, 'Es steht jetzt auch in der Bibliothek, unter „Sitzen und Tische“'); pg.wait_for_timeout(500); bild(pg, '6-nachgebaut')
        H = hinauf(); q = H[-1][0]; ck('it went up by itself: plan, name, category, size, colour, view, language', len(H) == 2 and set(q) == {'plan', 'name', 'kat', 'was', 'mass', 'farbe', 'view', 'sprache'} and q['name'] == KORB and q['kat'] == 'dinge/sitzen', {k: v for k, v in q.items() if k != 'plan'})
        ck('nothing of the picture, of the garden or of whoever it was is in it', 'guess' not in q['plan'] and len(json.dumps(q)) < 9000 and 'authorization' not in H[-1][1] and not re.search(r'beispiel|hang|base64|blob:', json.dumps(q)), len(json.dumps(q))); s = sauber(q); ck('the real service takes it as it is', isinstance(s, dict) and s['plan'] == q['plan'] and s['name'] == KORB, s if isinstance(s, str) else '')
        Dienst.WIE = {'text': INS}; pg.click('#gpideen [data-id=dilos]'); GEBAUT(pg, HOTEL); ck('a better one takes the place of the one before', warte(pg, lambda: len(hinauf()) == 3) and hinauf()[-1][0].get('statt') == ['neu02', 'e' * 32], hinauf()[-1][0].get('statt'))
        pg.click('#gpideen [data-id=dhin]'); pg.wait_for_function('GGSZENEN.faengt()'); pg.wait_for_function("/Hier hinstellen/.test(document.querySelector('#gpideen [data-id=dhin]')?.innerText)"); pg.click('#gpideen [data-id=dhin]'); pg.wait_for_function('!GGSZENEN.faengt()'); pg.wait_for_timeout(800); ck('set into the garden it does not go up once more', len(hinauf()) == 3, len(hinauf()))
        pg.evaluate('IDEEN.zeige(false)'); fach(pg, 'dinge', 'Für Tiere'); k = gemalt(pg, HOTEL); ck('and it stands in the library at once, the one before has gone', k['zeichen'] == 'nachgebaut' and pg.evaluate('IDREGAL.L.map(e => e.nr)') == ['neu03', 'neu01', 'ab1cd', 'ef2gh', 'ij3kl', 'mn4op'], [k, pg.evaluate('IDREGAL.L.map(e => e.nr)')]); cx.close()

    if 'stumm' in TEILE:
        Dienst.RUFE.clear(); Dienst.STUMM.append(1); cx = kontext(b); pg = seite(cx, OHNE); fach(pg, 'dinge'); ck('asked once, and no answer', warte(pg, lambda: len(listen()) == 1), [r[1] for r in Dienst.RUFE]); pg.wait_for_timeout(600)
        G = "[...document.querySelectorAll('#ggbib .gg-liste [data-gruppe]')].map(e => e.dataset.gruppe + ' ' + e.dataset.n)"; a = pg.evaluate(G); fach(pg, 'bauten'); fach(pg, 'dinge'); pg.wait_for_timeout(300); ck('the library is as it was, and nobody is asked again with every look', len(a) > 5 and not any(x.startswith('Fahrzeuge') for x in a) and pg.evaluate(G) == a and len(listen()) == 1, [a, len(listen())]); bild(pg, '7-stumm'); cx.close(); Dienst.STUMM.clear()

    if 'handy' in TEILE:
        Dienst.RUFE.clear(); cx = kontext(b, 390, 780, sprache='en', is_mobile=True, has_touch=True, locale='en-GB'); pg = seite(cx, OHNE); fach(pg, 'dinge'); warte(pg, lambda: listen()); tipp(pg, '#ggbib .gg-liste [data-gruppe=Fahrzeuge]'); k = gemalt(pg, 'Altes Ruderboot'); t = pg.inner_text('#ggbib .gg-liste'); ck('in English it says so, too', k['zeichen'] == 'rebuilt' and 'Rebuilt from a picture. The price is an estimate.' in k['titel'] and 'VEHICLES' in t.upper(), [k, t[:200]]); bild(pg, '8-handy')
        r = pg.evaluate("(() => { const k = " + KARTEN + "[0].getBoundingClientRect(), s = " + KARTEN + "[0].querySelector('.gg-da').getBoundingClientRect(); return [k.left, innerWidth - k.right, s.left - k.left, k.right - s.right].map(Math.round); })()"); ck('nothing sticks out', min(r) >= 0, r); cx.close()
fremd = [u for u in NETZ if not re.match(rf'(https?://localhost:({port}|{dienst.server_port})|data:|blob:)', u) and re.search('ding|nachbau|regal', u)]
ck('nobody else was asked', not fremd, fremd[:3]); ck('no errors in the page', not errs, errs[:3]); ck.done()

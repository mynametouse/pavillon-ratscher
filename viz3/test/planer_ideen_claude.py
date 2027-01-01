# the general garden planner, „Claude direkt im Planer“: with a key of their own somebody has a thing out of a picture built by Claude with one tap (src/grund/ideen/id_direkt.js, id_claude.js).
# It has a switch (src/grund/funktionen.js 'claude'), open in this file. No test asks the real Claude, and no key is real: a small server here answers in the form of the Messages API, piece by piece.
#   hin      closed nothing leads there; without a key nothing is sent; the key; it grows while it is being written; what it cost; the second round and back; the key lies nowhere else; deleted
#   nein     stopped half way; each refusal in one sentence; what stood there before is back; whoever has gone on to another thing finds it among the ones made before
#   handy    for a finger, in English
#   tuer     on a website with a door of its own (erprobung/dienst/nachbau.js) nobody needs a key: one click, from then on a tap is enough; asked first again; the day's share is used up
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_ideen_claude:hin
import sys, os, re, json, base64, threading, http.server
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); TEILE = lib.parts(['hin', 'nein', 'handy', 'tuer']); OUT = lib.out('planer_ideen_claude'); ck = lib.Checks('planer_ideen_claude'); errs = []; NETZ = []
BILD, HIMMEL = (open(os.path.join(HIER, '..', 'planer', 'beispiele', 'bilder', n + '.webp'), 'rb').read() for n in ('ecke-abendbank-tag', 'ecke-haengematte-tag')); BANK = (.5, .6) # (where the bench is, as the window crops it)
KEY = 'sk-ant-api03-' + 'nur-gespielt-' * 4 + 'Zz9Q'
def antwort(n):
    with open(os.path.join(HIER, '..', 'extra', 'planer-ideen-ki', 'antworten', n + '.json'), encoding='utf8') as f: return f.read()
ROH = antwort('strandkorb'); KORB = json.loads(ROH)['name']; INS = antwort('insektenhotel'); HOTEL = json.loads(INS)['name']; WAGEN = antwort('schaeferwagen')

class Claude(http.server.BaseHTTPRequestHandler):
    """Claude, played: text is what it answers; bis: so much of it before it waits for WEITER; or code and error"""
    protocol_version = 'HTTP/1.0'; WIE = {}; RUFE = []; WEITER = threading.Event(); AB = []; REST = [0]; GRUND = ['heute']
    def log_message(self, *a): pass
    def kopf(self, art='application/json', code=200):
        self.send_response(code); self.send_header('content-type', art); self.send_header('access-control-allow-origin', '*'); self.send_header('access-control-allow-headers', '*, x-api-key, anthropic-version, content-type, anthropic-dangerous-direct-browser-access'); self.end_headers()
    def do_OPTIONS(self): self.kopf()
    def nein(self, code, art, satz): self.kopf(code=code); self.wfile.write(json.dumps({'type': 'error', 'error': {'type': art, 'message': satz}}).encode())
    def do_GET(self):
        # (the library of rebuilt things behind the same door is another test's: planer_ideen_regal.py)
        if self.path.startswith('/api/ding'): self.kopf(code=503); return self.wfile.write(b'{"ok":false,"grund":"zu"}')
        self.RUFE.append(('GET', self.path, dict(self.headers), ''))
        if self.path.startswith('/api/nachbau'): self.kopf(); return self.wfile.write(json.dumps({'ok': True, 'rest': self.REST[0]} if self.REST[0] else {'ok': False, 'grund': self.GRUND[0]}).encode())
        if self.headers.get('x-api-key') != KEY: return self.nein(401, 'authentication_error', 'invalid x-api-key')
        self.kopf(); self.wfile.write(b'{"type":"model","id":"claude-sonnet-5-6"}')
    def do_POST(self):
        if self.path.startswith('/api/ding'): return self.do_GET()
        b = self.rfile.read(int(self.headers.get('content-length') or 0)).decode(); self.RUFE.append(('POST', self.path, dict(self.headers), b)); w = self.WIE
        if 'code' in w: return self.nein(w['code'], w['art'], w['satz'])
        if self.path.startswith('/api/nachbau'): self.REST[0] -= 1
        self.kopf('text/event-stream'); t = w['text']; n = int(len(t) * w.get('bis', 1))
        def los(art, **q): self.wfile.write(f'event: {art}\ndata: {json.dumps({"type": art, **q})}\n\n'.encode()); self.wfile.flush()
        try:
            los('message_start', message={'usage': {'input_tokens': 4200, 'output_tokens': 1}}); los('content_block_start', index=0, content_block={'type': 'thinking', 'thinking': ''}); los('ping')
            if w.get('denkt'): self.WEITER.wait(60); self.WEITER.clear()
            los('content_block_stop', index=0); los('content_block_start', index=1, content_block={'type': 'text', 'text': ''})
            for a, e in ((0, n), (n, len(t))):
                for i in range(a, e, 90): los('content_block_delta', index=1, delta={'type': 'text_delta', 'text': t[i:min(e, i + 90)]})
                while a == 0 and n < len(t) and not self.WEITER.wait(.1): los('ping') # (whoever has left is noticed by this)
            self.WEITER.clear(); los('message_delta', delta={'stop_reason': w.get('ende', 'end_turn')}, usage={'output_tokens': w.get('aus', 5200)}); los('message_stop')
        except OSError: self.AB.append(1)
dienst = http.server.ThreadingHTTPServer(('localhost', 0), Claude); dienst.daemon_threads = True; threading.Thread(target=dienst.serve_forever, daemon=True).start(); DORT = f'http://localhost:{dienst.server_port}'
def spiele(**w): Claude.WEITER.clear(); Claude.WIE = w
fragen = lambda: [r for r in Claude.RUFE if r[0] == 'POST']
def warte(pg, was, sek=10):
    for _ in range(sek * 20):
        if was(): return True
        pg.wait_for_timeout(50)
    return False

def seite(b, w=1280, h=720, sprache='', offen=True, key='', vorher='', **kw):
    cx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, **kw)
    cx.add_init_script("try { localStorage.setItem('gp-beispiel-hang-tier', 'schnell'); " + (f"localStorage.setItem('gp-sprache', '{sprache}'); " if sprache else '') + (f"localStorage.getItem('gp-claude') || localStorage.setItem('gp-claude', JSON.stringify({{ k: '{key}' }})); " if key else '') + "} catch (e) {}"
        + ("window.SEITE_FUNKTIONEN = ['claude'];" if offen else '') + f"{{ const echt = window.fetch; window.fetch = (a, o) => echt(typeof a === 'string' ? a.replace('https://api.anthropic.com', '{DORT}') : a, o); }}" + vorher)
    cx.on('request', lambda r: NETZ.append(r.url)); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort())
    pg = cx.new_page(); pg.set_default_timeout(40000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.IDEEN && !!document.querySelector('.gp-id-tuer')")
    # (nothing is drawn in the garden: this is about the window, and a machine without a graphics card spends a second on every picture)
    pg.evaluate("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()"); return pg
finger = lambda pg: pg.evaluate("matchMedia('(pointer: coarse)').matches")
def ding(pg, was=BILD, wo=BANK):
    """the picture into the window and a tap on the bench"""
    alt = pg.evaluate('IDEEN.U.I && IDEEN.U.I.id')
    pg.evaluate("b => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'bild.webp', { type: 'image/webp' })); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", base64.b64encode(was).decode())
    pg.wait_for_function("a => IDEEN.U.I && IDEEN.U.I.id !== a && IDEEN.U.seite === 'idee' && !IDEEN.U.warte && !!document.querySelector('#gpideen .gp-id-bild canvas.b')", arg=alt); tippe(pg, wo)
def tippe(pg, wo=BANK):
    r = pg.evaluate("(r => [r.x, r.y, r.width, r.height])(document.querySelector('#gpideen .gp-id-bild').getBoundingClientRect())"); (pg.touchscreen.tap if finger(pg) else pg.mouse.click)(r[0] + r[2] * wo[0], r[1] + r[3] * wo[1])
    pg.wait_for_function("!IDEEN.ding.S.laeuft && !!IDEEN.ding.S.M"); pg.wait_for_selector('#gpideen :is([data-id=kiauf], [data-id=dihalt])')
text = lambda pg, s='#gpideen': pg.inner_text(s)
def tipp(pg, s): pg.evaluate("s => document.querySelector(s).scrollIntoView({ block: 'center' })", s); pg.wait_for_timeout(250); pg.tap(s) # (a finger has to find it first)
bild = lambda pg, n: lib.page_shot(pg, OUT, n)
fremd = lambda: [u for u in NETZ if not re.match(rf'(https?://localhost:{port}|data:|blob:)', u)]
GEBAUT = lambda pg, name: pg.wait_for_function("n => IDEEN.ding.S.bau === 'da' && IDEEN.ding.S.name === n && !IDEEN.ding.S.denkt", arg=name)
SAGT = lambda pg, w: pg.wait_for_function("w => document.querySelector('#gpideen')?.innerText.includes(w)", arg=w)
LAGER = "JSON.parse(localStorage.getItem('gp-claude'))"

with lib.browser() as b:
    if 'hin' in TEILE:
        pg = seite(b, offen=False, key=KEY); ding(pg); pg.click('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen .gp-id-ki'); ck('closed: nothing leads there, even where a key lies', pg.evaluate("!document.querySelector('.gp-id-direkt, [data-id=diauf], [data-id=dilos]')") and 'Anthropic' not in text(pg), text(pg)); pg.context.close()
        NETZ.clear(); pg = seite(b); ding(pg); ck('without a key the other way comes first, and nothing speaks of money', pg.locator('#gpideen [data-id=kiauf]').count() == 1 and pg.locator('#gpideen [data-id=dilos]').count() == 0 and 'Cent' not in text(pg), text(pg))
        pg.click('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=diauf]'); pg.wait_for_timeout(500); bild(pg, '1-tuer'); pg.click('#gpideen [data-id=diauf]'); pg.wait_for_selector('#gpideen [data-dkey]'); pg.wait_for_timeout(400); t = text(pg, '.gp-id-ki.gp-id-direkt'); bild(pg, '2-einrichten')
        ck('what it is, what it costs, who is paid, where the limit is set, where the key lies, who sees the picture', all(w in t for w in ('geschätzt 10 US-Cent', 'Du zahlst bei Anthropic', 'Obergrenze', 'bleibt in diesem Browser', 'nichts von deinem Garten')), t)
        ck('every link opens beside the planner and tells nothing of it', pg.evaluate("(L => L.length >= 5 && L.every(a => a.target === '_blank' && /noreferrer/.test(a.rel) && new URL(a.href).origin === 'https://platform.claude.com' && !new URL(a.href).search))([...document.querySelectorAll('.gp-id-ki.gp-id-direkt a')])"))
        pg.fill('#gpideen [data-dkey]', 'meinpasswort'); pg.click('#gpideen [data-id=disichern]'); SAGT(pg, 'sieht nicht nach einem Schlüssel aus'); ck('what is no key is asked of nobody, and nothing was sent so far', not Claude.RUFE and not fremd(), [Claude.RUFE, fremd()[:3]])
        ck('the field keeps what was typed, and shows dots for it', pg.input_value('#gpideen [data-dkey]') == 'meinpasswort' and pg.evaluate("getComputedStyle(document.querySelector('[data-dkey]')).webkitTextSecurity") == 'disc'); pg.fill('#gpideen [data-dkey]', KEY[:-1] + 'X'); pg.press('#gpideen [data-dkey]', 'Enter'); SAGT(pg, 'gilt nicht'); ck('a wrong one is told at once, and is not kept', pg.evaluate("localStorage.getItem('gp-claude')") is None and not fragen()); bild(pg, '3-falsch')
        pg.fill('#gpideen [data-dkey]', KEY); pg.click('#gpideen [data-id=disichern]'); pg.wait_for_selector('#gpideen [data-id=dilos]'); ck('the right one is kept, and no picture has left', pg.evaluate(LAGER)['k'] == KEY and not fragen()); pg.wait_for_timeout(400); bild(pg, '4-knopf'); t = text(pg, '.gp-id-direkt'); ck('one button: how long, what it costs, who sees the picture; the other way beside it', all(w in t for w in ('rund eine Minute', '10 US-Cent', 'Das Bild geht an Anthropic', 'Im eigenen Chat')), t)
        # there, and one sees it grow
        spiele(text='```json\n' + ROH + '\n```', denkt=True, bis=.72); pg.click('#gpideen [data-id=dilos]'); pg.wait_for_selector('#gpideen .gp-id-direkt.laeuft'); SAGT(pg, 'sieht sich das Ding genau an'); pg.wait_for_timeout(900); bild(pg, '5-denkt'); BALKEN = "+document.querySelector('#gpideen .gp-id-balken').getAttribute('aria-valuenow')"; w = [pg.evaluate(BALKEN)]; Claude.WEITER.set()
        pg.wait_for_function("IDEEN.ding.S.halb && IDEEN.ding.S.halb.stuecke > 3 && !!document.querySelector('#gpideen .gp-id-stueck.gebaut canvas')"); pg.wait_for_function("/^Teil \\d+$/.test(document.querySelector('#gpideen .gp-id-direkt .n')?.textContent)"); pg.wait_for_timeout(1500); w.append(pg.evaluate(BALKEN)); q = pg.evaluate("(S => [S.bau, S.halb.stuecke, S.halb.mass])(IDEEN.ding.S)"); bild(pg, '6-waechst'); ck('what is written of it so far stands there, and one sees how far it is', q[0] == 'denkt' and q[1] > 3 and 0 < w[0] < w[1] < 100, [q, w])
        r = fragen()[-1]; B = json.loads(r[3]); ck('the picture and the order went there, nothing of the garden, and the key in its header only', len(fragen()) == 1 and [c['type'] for c in B['messages'][0]['content']] == ['image', 'text'] and B['messages'][0]['content'][1]['text'].startswith('Bitte beschreibe') and not re.search(r'localhost|beispiel|\bhang\b', B['messages'][0]['content'][1]['text']) and r[2].get('x-api-key') == KEY and KEY not in r[3] and KEY not in r[1], [r[1], list(r[2])])
        j = base64.b64decode(B['messages'][0]['content'][0]['source']['data']); open(os.path.join(OUT, 'an-claude.jpg'), 'wb').write(j); ck('the picture is a JPEG of a sensible size', j[:3] == b'\xff\xd8\xff' and 20000 < len(j) < 900000, len(j))
        Claude.WEITER.set(); GEBAUT(pg, KORB); SAGT(pg, 'Von Claude nachgebaut'); pg.wait_for_timeout(600); bild(pg, '7-gebaut'); t = text(pg); ck('built, and it says what it cost', 'für rund 6 US-Cent' in t and pg.evaluate(LAGER)['n'] == 1 and abs(pg.evaluate(LAGER)['cent'] - 6.04) < .01, [t[-500:], pg.evaluate(LAGER)])
        # closer: one conversation, and back to the one before
        spiele(text=INS, aus=3000); pg.click('#gpideen [data-id=dilos]'); GEBAUT(pg, HOTEL); SAGT(pg, 'Claude hat nachgebessert'); B = json.loads(fragen()[-1][3])['messages']; ck('the second round: first picture, its own plan, photograph and built side by side', [m['role'] for m in B] == ['user', 'assistant', 'user'] and ROH[:200] in B[1]['content'][0]['text'] and B[2]['content'][1]['text'].startswith('Links das Foto')); bild(pg, '8-nachgebessert')
        pg.click('#gpideen [data-id=ditausch]'); GEBAUT(pg, KORB); SAGT(pg, 'Lieber die neue Fassung'); pg.click('#gpideen [data-id=ditausch]'); GEBAUT(pg, HOTEL); ck('whoever liked the one before better has it back, and the other way round', True)
        # where the key is, and where it is not
        q = pg.evaluate("""async k => { const L = Object.keys(localStorage).filter(n => localStorage.getItem(n).includes(k)), s = Object.keys(sessionStorage).filter(n => sessionStorage.getItem(n).includes(k)); return { L, s, cookie: document.cookie.includes(k), seite: document.documentElement.outerHTML.includes(k), adr: location.href.includes(k), wache: GP_WACHE.verstoesse }; }""", KEY); ck('the key lies in one place, and nothing was written outside the planner’s own names', q == {'L': ['gp-claude'], 's': [], 'cookie': False, 'seite': False, 'adr': False, 'wache': []}, q)
        ck('nobody else was asked', all(u.startswith(DORT) for u in fremd()), [u for u in fremd() if not u.startswith(DORT)][:3]); pg.click('#gpideen [data-id=diauf]'); SAGT(pg, 'Bisher 2 Mal gefragt'); pg.wait_for_timeout(300); t = text(pg, '.gp-id-ki.gp-id-direkt'); bild(pg, '9-kosten'); ck('the sum so far, and of the key only its end', 'zusammen für rund 10 US-Cent' in t and 'endet auf Zz9Q' in t and 'sk-ant' not in t, t)
        pg.click('#gpideen [data-id=diweg]'); SAGT(pg, 'Hier ist er gelöscht'); ck('deleted it is gone, and one hears that it still holds over there', pg.evaluate("localStorage.getItem('gp-claude')") is None and 'auch dort löschst' in text(pg)); bild(pg, '10-geloescht'); pg.click('#gpideen [data-id=dizu]'); pg.wait_for_selector('#gpideen [data-id=kiauf]'); ck('and the way is closed again', pg.locator('#gpideen [data-id=dilos]').count() == 0); pg.context.close()

    if 'nein' in TEILE:
        NETZ.clear(); Claude.RUFE.clear(); pg = seite(b, key=KEY); ding(pg); spiele(text=ROH, bis=.72); pg.click('#gpideen [data-id=dilos]'); pg.wait_for_function("IDEEN.ding.S.halb && IDEEN.ding.S.halb.stuecke > 3"); pg.click('#gpideen [data-id=dihalt]'); SAGT(pg, 'Abgebrochen'); pg.wait_for_function("!IDEEN.ding.S.denkt && !IDEEN.ding.S.halb"); bild(pg, '11-abgebrochen')
        ck('stopped: the line is closed, the thing is as it was, and it says that it may have cost something', warte(pg, lambda: Claude.AB) and pg.evaluate("IDEEN.ding.S.bau !== 'da' && IDEEN.ding.S.bau !== 'denkt' && !!IDEEN.ding.S.M") and 'kann Anthropic berechnen' in text(pg), [Claude.AB, pg.evaluate("IDEEN.ding.S.bau")])
        for w, satz, wohin in ((dict(code=400, art='invalid_request_error', satz='Your credit balance is too low to access the Claude API.'), 'Guthaben bei Anthropic ist aufgebraucht', 'billing'), (dict(code=400, art='invalid_request_error', satz='You have reached your specified API usage limits.'), 'Obergrenze bei Anthropic ist erreicht', 'spend-limits'), (dict(code=401, art='authentication_error', satz='invalid x-api-key'), 'gilt nicht', 'api-keys'), (dict(text='Das', ende='refusal', aus=20), 'möchte Claude nicht beschreiben', ''), (dict(text='Gern! Was soll es denn sein?'), 'ließ sich nichts bauen', '')):
            n = len(fragen()); spiele(**w); pg.click('#gpideen [data-id=dilos]'); SAGT(pg, satz); q = pg.evaluate("(e => [e.innerText, [...e.querySelectorAll('a')].map(a => a.href).join()])(document.querySelector('#gpideen .gp-id-dsagt.f'))"); ck(f'„{satz}“: one sentence, and where to go', wohin in q[1] and len(q[0]) < 170 and len(fragen()) == n + 1, q)
        bild(pg, '12-nichts'); ck('what was charged for it is said too', 'gekostet' in text(pg, '#gpideen .gp-id-dsagt.f'), text(pg, '#gpideen .gp-id-dsagt.f'))
        # something stands there already: what goes wrong afterwards takes nothing away
        spiele(text=ROH); pg.click('#gpideen [data-id=dilos]'); GEBAUT(pg, KORB); spiele(text=INS, bis=.5); pg.click('#gpideen [data-id=dilos]'); pg.wait_for_function("IDEEN.ding.S.bau === 'denkt'"); pg.wait_for_timeout(1200); ck('while it looks again, what was built stays in sight', pg.evaluate("!!document.querySelector('#gpideen .gp-id-stueck.gebaut canvas') && !IDEEN.ding.S.halb")); pg.click('#gpideen [data-id=dihalt]'); GEBAUT(pg, KORB); ck('stopped in the second round: the first is still there', 'Abgebrochen' in text(pg))
        # … and somebody who does not wait
        pg.click('#gpideen [data-id=ganz]'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); tippe(pg); spiele(text=WAGEN, bis=.3); pg.click('#gpideen [data-id=dilos]'); pg.wait_for_function("/Teil/.test(document.querySelector('#gpideen .gp-id-direkt .n')?.textContent)"); pg.click('#gpideen [data-id=ganz]'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); Claude.WEITER.set(); pg.wait_for_function("/ist nachgebaut/.test(document.querySelector('#toast')?.innerText)"); n = json.loads(WAGEN)['name']; q = pg.evaluate("IDEEN.eigen.L.map(R => R.name)"); ck('whoever goes on meanwhile hears of it, and finds it among their things, called as Claude called it', n in q, q); ck('what the small eye took it for is not passed on as somebody’s word', 'Gartenbank' not in fragen()[-1][3]); bild(pg, '13-weiter')
        pg.click('#gpideen [data-id=liste]'); SAGT(pg, 'geht sein Bild an Anthropic'); pg.click('#gpideen [data-id=diliste]'); SAGT(pg, 'Mal gefragt'); pg.wait_for_timeout(300); bild(pg, '14-liste'); ck('on the page of all ideas it says that there is an exception, and key and costs are there', True); ck('nobody else was asked', all(u.startswith(DORT) for u in fremd()), [u for u in fremd() if not u.startswith(DORT)][:3]); pg.context.close()

    if 'handy' in TEILE:
        NETZ.clear(); Claude.RUFE.clear(); pg = seite(b, 390, 780, sprache='en', is_mobile=True, has_touch=True, locale='en-GB'); pg.evaluate('IDEEN.zeige(true)'); ding(pg); DEUTSCH = r'\b(und|nicht|deine?[nr]?|Bild|Schlüssel|Guthaben|Obergrenze|Löschen|Speichern|Abbrechen|geht|kostet)\b'
        tipp(pg, '#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=diauf]'); tipp(pg, '#gpideen [data-id=diauf]'); pg.wait_for_selector('#gpideen [data-dkey]'); pg.wait_for_timeout(500); t = text(pg, '.gp-id-ki.gp-id-direkt'); bild(pg, '20-handy-einrichten'); ck('in English nothing German is left', not re.search(DEUTSCH, t), t)
        FREI = "s => { const e = document.querySelector('#gpideen ' + s), r = e && e.getBoundingClientRect(); return !!e && r.left >= 0 && r.right <= innerWidth && [r.top + 3, r.bottom - 3].every(y => e.contains(document.elementFromPoint(r.left + r.width / 2, y))); }"
        ck('opened, it begins at its heading', pg.evaluate(FREI, '.gp-id-ki.gp-id-direkt > b')); pg.evaluate("document.querySelector('#gpideen [data-dkey]').scrollIntoView({ block: 'center' })"); q = pg.evaluate("[...document.querySelectorAll('#gpideen [data-dkey], #gpideen [data-id=disichern]')].map(e => (r => [r.left, r.right, r.height])(e.getBoundingClientRect()))"); ck('field and button fit a finger and the window', all(a >= 0 and e <= 390 and h >= 40 for a, e, h in q), q)
        pg.fill('#gpideen [data-dkey]', KEY); tipp(pg, '#gpideen [data-id=disichern]'); pg.wait_for_selector('#gpideen [data-id=dilos]'); pg.evaluate("document.querySelector('#gpideen [data-id=dilos]').scrollIntoView({ block: 'center' })"); pg.wait_for_timeout(400); bild(pg, '21-handy-knopf'); spiele(text=ROH, bis=.72); tipp(pg, '#gpideen [data-id=dilos]'); pg.wait_for_function("IDEEN.ding.S.halb && IDEEN.ding.S.halb.stuecke > 3"); pg.wait_for_timeout(1200); t = text(pg, '#gpideen .gp-id-direkt'); bild(pg, '22-handy-waechst')
        ck('what it is doing and how to stop it are in sight while it grows', pg.evaluate(FREI, '.gp-id-direkt .stand') and pg.evaluate(FREI, '[data-id=dihalt]') and not re.search(DEUTSCH, t), t); Claude.WEITER.set(); GEBAUT(pg, KORB); pg.wait_for_timeout(600); t = text(pg); bild(pg, '23-handy-gebaut'); ck('built, and what it cost, in English', re.search(r'about 6 US cents', t) and not re.search(DEUTSCH, t.replace(KORB, '')), t[-600:]); pg.context.close()

    if 'tuer' in TEILE:
        NETZ.clear(); Claude.RUFE.clear(); Claude.REST[0] = 5; pg = seite(b, offen=False, vorher=f"window.PLANER_NACHBAU = () => '{DORT}/api/nachbau?id=aaaaaaaaaaaaaaaaaaaaaaaa';"); pg.evaluate('IDEEN.zeige(true)'); ding(pg); pg.wait_for_selector('#gpideen [data-id=dilos]'); pg.wait_for_timeout(600); t = text(pg); bild(pg, '30-tuer')
        ck('one button, without a key and without a price: what it does, how long it takes, who gets the picture', all(w in t for w in ('Genau nachbauen', 'etwa eine Minute', 'dafür an Anthropic geschickt', 'Mit meiner KI nachbauen')) and not re.search('Cent|Schlüssel|US-Dollar', t), t)
        ck('nothing was sent, and nothing was made of the bare picture', not fragen() and pg.evaluate("!IDEEN.ding.S.K && !IDEEN.ding.S.raum && IDEEN.ding.S.art !== 'bau'"))
        pg.wait_for_selector('#gpideen .gp-id-frage canvas'); bild(pg, '30b-frage'); ck('what the planner has itself is a question below it', pg.evaluate("(([a, b]) => !!(a.compareDocumentPosition(b) & 4))(['[data-id=dilos]', '.gp-id-frage'].map(s => document.querySelector('#gpideen ' + s)))") and 'So eine Gartenbank?' in text(pg, '#gpideen .gp-id-frage') and pg.evaluate("IDEEN.ding.S.art !== 'bau'"), text(pg))
        spiele(text=ROH, denkt=True, bis=.72); pg.click('#gpideen [data-id=dilos]'); SAGT(pg, 'sieht sich das Ding genau an'); Claude.WEITER.set(); pg.wait_for_function("IDEEN.ding.S.halb && IDEEN.ding.S.halb.stuecke > 3"); pg.wait_for_timeout(700); bild(pg, '31-waechst'); Claude.WEITER.set(); GEBAUT(pg, KORB); SAGT(pg, 'Von Claude nachgebaut'); pg.wait_for_timeout(600); t = text(pg); bild(pg, '32-gebaut')
        r = fragen()[-1]; q = dict(re.findall(r'(\w+)=([^&]*)', r[1])); j = base64.b64decode(r[3]); open(os.path.join(OUT, 'an-die-tuer.jpg'), 'wb').write(j)
        ck('what goes through the door: the picture, where it was tapped, the language – the order is put together behind it', j[:3] == b'\xff\xd8\xff' and 20000 < len(j) < 1200000 and q.get('sprache') == 'de' and re.fullmatch(r'0\.\d{3}%2C0\.\d{3}', q.get('wo', '')) and 'x-api-key' not in {k.lower() for k in r[2]}, [len(j), q])
        ck('it stands there, and says what a tap does from now on', 'baut Claude es ab jetzt sofort nach' in t and 'Cent' not in t and pg.evaluate("localStorage.getItem('gp-nachbau')") == 'ja', t)
        # the next one: a tap, and nothing else
        spiele(text=INS); pg.click('#gpideen [data-id=ganz]'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); tippe(pg, (.3, .5)); GEBAUT(pg, HOTEL); ck('the next thing: the tap is enough', len(fragen()) == 2)
        # nothing can be cut out there (the sky between two trees): a tap beside it costs nothing, and whoever means it has the button all the same
        ding(pg, HIMMEL, (.5, .2)); pg.wait_for_selector('#gpideen [data-id=dilos]'); pg.wait_for_timeout(1800); ck('nothing to cut out: nothing is asked by itself, the button is there', len(fragen()) == 2 and 'Hier lässt sich nichts ausschneiden' in text(pg) and 'Genau nachbauen' in text(pg), text(pg)); bild(pg, '32b-nichts')
        spiele(text='Das ist der Himmel.'); pg.click('#gpideen [data-id=dilos]'); SAGT(pg, 'ließ sich nichts bauen'); ck('… nothing came of it: it says so, and both stand there again', 'Hier lässt sich nichts ausschneiden' in text(pg) and pg.locator('#gpideen [data-id=dilos]').count() == 1, text(pg))
        spiele(text=ROH); pg.click('#gpideen [data-id=dilos]'); GEBAUT(pg, KORB); pg.wait_for_timeout(500); bild(pg, '32c-nichts-gebaut'); r = fragen()[-1]; ck('… and built after the whole photograph, with where it was tapped', len(fragen()) == 4 and re.search(r'wo=0\.500%2C0\.\d{3}', r[1]) and len(base64.b64decode(r[3])) > 60000 and pg.locator('#gpideen [data-id=dhin]').count() == 1, r[1])
        # … until somebody wants to be asked again
        pg.click('#gpideen [data-id=dierst]'); ding(pg); pg.wait_for_selector('#gpideen [data-id=dilos]'); pg.wait_for_timeout(1800); ck('whoever wants to be asked first is asked first', len(fragen()) == 4 and 'Heute noch 1 Mal' in text(pg), text(pg))
        spiele(text=WAGEN); pg.click('#gpideen [data-id=dilos]'); pg.wait_for_function("IDEEN.ding.S.bau === 'da' && !IDEEN.ding.S.denkt"); ck('… and that click does not take it back', len(fragen()) == 5 and pg.evaluate("localStorage.getItem('gp-nachbau')") == 'frag')
        pg.click('#gpideen [data-id=ganz]'); pg.wait_for_selector('#gpideen .gp-id-bild canvas.b'); tippe(pg, (.3, .5)); SAGT(pg, 'Mehr Nachbauten gehen heute nicht'); pg.wait_for_timeout(500); bild(pg, '33-verbraucht'); ck('used up: it says so, and one’s own chat is offered', len(fragen()) == 5 and pg.locator('#gpideen [data-id=dilos]').count() == 0 and pg.locator('#gpideen [data-id=kiauf]').count() == 1)
        ck('nobody else was asked', all(u.startswith((DORT + '/api/nachbau', DORT + '/api/ding')) for u in fremd()), [u for u in fremd() if not u.startswith(DORT)][:3]); pg.context.close()
        # (Falko, 1.1.2027, 17:54: the button was gone, and nothing said why) the door does not answer: that is said, and asked again
        Claude.REST[0] = 0; Claude.GRUND[0] = 'zu'; pg = seite(b, offen=False, vorher=f"window.PLANER_NACHBAU = () => '{DORT}/api/nachbau?id=aaaaaaaaaaaaaaaaaaaaaaaa';"); pg.evaluate('IDEEN.zeige(true)'); ding(pg); SAGT(pg, 'geht gerade nicht'); bild(pg, '34-zu'); ck('the door is shut: it says so, with a button to ask again', pg.locator('#gpideen [data-id=dinoch]').count() == 1 and pg.locator('#gpideen [data-id=kiauf]').count() == 1, text(pg))
        Claude.REST[0] = 3; Claude.GRUND[0] = 'heute'; pg.click('#gpideen [data-id=dinoch]'); pg.wait_for_selector('#gpideen [data-id=dilos]'); ck('… and then it is there', 'geht gerade nicht' not in text(pg)); pg.context.close()
        # on the test website without taking part: who may, and the way to it
        pg = seite(b, offen=False, vorher="window.PLANER_NACHBAU = () => '';"); pg.evaluate('IDEEN.zeige(true)'); ding(pg); SAGT(pg, 'die beim Test mitmachen'); bild(pg, '35-nicht-dabei'); ck('who does not take part reads who may, and comes there by a click', pg.locator('#gpideen .gp-id-dsagt a[href="/"]').count() == 1, text(pg)); pg.context.close()
        # on GitHub: the button leads to the sign-in, and the light page it ends on lets this browser in; the picture stays where it is
        pg = seite(b, offen=False, vorher="window.PLANER_FREI = true; window.open = (...a) => { (window.__auf = window.__auf || []).push(a); return null; };"); pg.evaluate('IDEEN.zeige(true)'); ding(pg); pg.wait_for_selector('#gpideen [data-id=difrei]'); bild(pg, '36-frei'); pg.click('#gpideen [data-id=difrei]'); pg.wait_for_function("document.querySelector('#gpideen .gp-id-direkt').innerText.includes('neuen Fenster')"); ck('not let in yet: a click opens the sign-in beside the garden', pg.evaluate('window.__auf') == [['https://gartenprobe.pages.dev/auswertung#nachbau', 'gp-frei']], pg.evaluate('window.__auf'))
        zwei = pg.context.new_page(); zwei.goto(f'http://localhost:{port}/planer/frei.html#nachbau=' + 'c' * 24, wait_until='load'); t = zwei.inner_text('main'); zwei.screenshot(path=os.path.join(OUT, '37-freigeschaltet.png')); q = zwei.evaluate("[localStorage.getItem('gp-tuer'), location.hash]"); zwei.goto(f'http://localhost:{port}/planer/frei.html', wait_until='load'); u = zwei.inner_text('main'); zwei.close()
        ck('the light page keeps the number, takes it out of the address and says where it goes on', 'Freigeschaltet' in t and 'Zum Gartenplaner' in t and q == ['c' * 24, ''], [t, q]); ck('… and opened without one it says what is missing', 'Hier fehlt etwas' in u, u)
        pg.wait_for_function("!document.querySelector('#gpideen [data-id=difrei]')", timeout=20000); ck('the garden hears of it at once', any(u.startswith('https://gartenprobe.pages.dev/api/nachbau?id=' + 'c' * 24) for u in NETZ), NETZ[-3:]); pg.context.close()
ck('no errors in the page', not errs, errs[:3]); ck.done()

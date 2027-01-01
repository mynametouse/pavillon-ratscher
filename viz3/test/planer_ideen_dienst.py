# the general garden planner, „Freie Vorführung bei Hugging Face“: a thing out of a picture goes there and comes back as a model (src/grund/ideen/id_echt.js, id_dienst.js, id_konto.js).
# It has a switch (src/grund/funktionen.js 'vorfuehrung'), open in this file. No test asks the real ones: their time is short and belongs to people. This file plays three of them, with the protocol of Gradio, and the sign-in.
#   hin      closed, nothing leads there; nothing leaves the page before the click; then the piece alone; how far it is; the model in the window, in the garden, after a reload; and back to the one made here
#   nein     no time left there; the first is closed and the second asked; stopped half way: each in one sentence, and what was made here stays
#   konto    signed in, only for whoever wants to: the key goes to the one call it is for
#   handy    for a finger, in English
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_ideen_dienst:hin
import sys, os, re, json, time, base64, struct, threading, http.server, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); TEILE = lib.parts(['hin', 'nein', 'konto', 'handy']); OUT = lib.out('planer_ideen_dienst'); ck = lib.Checks('planer_ideen_dienst'); errs = []; NETZ = []
BILD = open(os.path.join(HIER, '..', 'planer', 'beispiele', 'bilder', 'ecke-abendbank-tag.webp'), 'rb').read(); BANK = (.5, .6) # (where the bench is, as the window crops it)

def glb():
    """a model with a front and a back: a green box with a red one behind it, one unit tall as TRELLIS makes them"""
    P, N, I = [], [], []
    def kiste(a, e):
        for ax in range(3):
            for s in (0, 1):
                o = len(P); u, v = (ax + 1) % 3, (ax + 2) % 3
                for p, q in ((0, 0), (1, 0), (1, 1), (0, 1)):
                    c = [0, 0, 0]; c[ax] = (a, e)[s][ax]; c[u] = (a, e)[p][u]; c[v] = (a, e)[q][v]; P.append(c); N.append([(0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)][ax + 1] if s else [-w for w in [(0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)][ax + 1]])
                I.extend([o, o + 1, o + 2, o, o + 2, o + 3] if s else [o, o + 2, o + 1, o, o + 3, o + 2])
    kiste((-.5, -.5, 0), (.5, .5, .3)); m = len(I); kiste((-.3, -.5, -.3), (.3, .2, 0))
    b = [b''.join(struct.pack('<3f', *v) for v in P), b''.join(struct.pack('<3f', *v) for v in N), struct.pack(f'<{len(I)}I', *I)]; lo, hi = [min(p[k] for p in P) for k in range(3)], [max(p[k] for p in P) for k in range(3)]; V, o = [], 0
    for q in b: V.append({'buffer': 0, 'byteOffset': o, 'byteLength': len(q)}); o += len(q)
    farbe = lambda f: {'pbrMetallicRoughness': {'baseColorFactor': [*f, 1], 'metallicFactor': 0, 'roughnessFactor': .8}}
    J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'materials': [farbe((.1, .5, .1)), farbe((.7, .05, .05))], 'bufferViews': V, 'buffers': [{'byteLength': o}],
         'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(P), 'type': 'VEC3', 'min': lo, 'max': hi}, {'bufferView': 1, 'componentType': 5126, 'count': len(P), 'type': 'VEC3'}, {'bufferView': 2, 'componentType': 5125, 'count': m, 'type': 'SCALAR'}, {'bufferView': 2, 'byteOffset': 4 * m, 'componentType': 5125, 'count': len(I) - m, 'type': 'SCALAR'}],
         'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1}, 'indices': 2 + k, 'material': k} for k in (0, 1)]}]}
    j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4); d = b''.join(b); return struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(j) + 8 + len(d)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(d), b'BIN\0') + d

class Demo(http.server.BaseHTTPRequestHandler):
    """the three demos, one behind each first part of the address: /upsampler/…, /turbo/…, /trellis/…"""
    protocol_version = 'HTTP/1.0'; WIE = {}; RUFE = []; BILDER = []; WEITER = threading.Event(); AB = []; FILE = glb()
    RUF = {'upsampler': 'image_to_glb', 'turbo': 'generate', 'trellis': 'generate_and_extract_glb'}
    def log_message(self, *a): pass
    def kopf(self, art='application/json', n=None, code=200):
        self.send_response(code); self.send_header('content-type', art); self.send_header('access-control-allow-origin', '*'); self.send_header('access-control-allow-headers', 'authorization,content-type'); self.send_header('access-control-expose-headers', '*')
        if n is not None: self.send_header('content-length', str(n))
        self.end_headers()
    def sag(self, q, **kw): b = json.dumps(q).encode(); self.kopf(n=len(b), **kw); self.wfile.write(b)
    def wer(self): _, d, *r = urllib.parse.urlparse(self.path).path.split('/'); return d, '/'.join(r)
    def do_OPTIONS(self): self.kopf(n=0)
    def do_GET(self):
        d, p = self.wer(); self.RUFE.append((d, p, dict(self.headers), None))
        if self.WIE.get(d) == 'zu': return self.sag({'detail': 'asleep'}, code=503)
        if p == 'config':
            K = [{'id': 1, 'type': 'image', 'props': {'label': 'Photo of one object'}}, {'id': 2, 'type': 'number', 'props': {'label': 'Seed (-1 = random)', 'value': -1}}, {'id': 3, 'type': 'radio', 'props': {'label': 'Resolution', 'value': '1536', 'choices': [['512', '512'], ['1024', '1024'], ['1536', '1536']]}}, {'id': 4, 'type': 'slider', 'props': {'label': 'Face budget', 'value': 200000, 'minimum': 60000, 'maximum': 500000}}, {'id': 5, 'type': 'slider', 'props': {'label': 'Texture size', 'value': 2048, 'minimum': 512, 'maximum': 4096}}]
            return self.sag({'api_prefix': '/gradio_api', 'connect_heartbeat': False, 'components': K, 'dependencies': [{'id': 7, 'api_name': self.RUF[d], 'inputs': [1, 2, 3, 4, 5]}]})
        if 'queue/data' in p:
            self.kopf('text/event-stream'); w = self.WIE.get(d, 'gut'); los = lambda **q: (self.wfile.write(('data: ' + json.dumps({'event_id': 'e1', **q}) + '\n\n').encode()), self.wfile.flush())
            try:
                los(msg='estimation', rank=2, rank_eta=9); los(msg='process_starts', eta=3)
                if w == 'zeit': return los(msg='process_completed', success=False, output={'error': 'You have exceeded your free ZeroGPU quota (45s requested vs. 12s left). Try again in 5:12:45. <a href="https://huggingface.co/pro">Subscribe to PRO</a>'})
                self.WEITER.wait(60); los(msg='process_completed', success=True, output={'data': [{'path': '/tmp/gradio/ab/trellis2.glb', 'orig_name': 'trellis2.glb'}]})
            except OSError: self.AB.append(d)
            return
        if 'file=' in p: self.kopf('model/gltf-binary', len(self.FILE)); return self.wfile.write(self.FILE)
        self.sag({}, code=404)
    def do_POST(self):
        d, p = self.wer(); b = self.rfile.read(int(self.headers.get('content-length') or 0)); self.RUFE.append((d, p, dict(self.headers), b))
        if p.endswith('/upload'): self.BILDER.append(b[b.index(b'\x89PNG'):b.index(b'IEND') + 8]); return self.sag(['/tmp/gradio/ab/ding.png'])
        if p.endswith('/cancel'): self.AB.append(d)
        self.sag({'event_id': 'e1'})
dienst = http.server.ThreadingHTTPServer(('localhost', 0), Demo); dienst.daemon_threads = True; threading.Thread(target=dienst.serve_forever, daemon=True).start(); DORT = f'http://localhost:{dienst.server_port}'

ANTWORT = []
def amt(r):
    """huggingface.co/oauth: its page sends one straight back, as for somebody who is signed in there and says yes"""
    u = urllib.parse.urlparse(r.request.url); q = dict(urllib.parse.parse_qsl(u.query)); ANTWORT.append((u.path, q or dict(urllib.parse.parse_qsl(r.request.post_data or '')), r.request.headers)); frei = {'access-control-allow-origin': '*'}
    if u.path.endswith('authorize'): r.fulfill(status=200, content_type='text/html', body=f"<script>location.replace({json.dumps(q['redirect_uri'] + '?' + urllib.parse.urlencode({'code': 'c0de', 'state': q['state']}))})</script>")
    elif u.path.endswith('token'): r.fulfill(status=200, content_type='application/json', headers=frei, body=json.dumps({'access_token': 'hf_oauth_gespielt', 'expires_in': 28800, 'token_type': 'bearer'}))
    else: r.fulfill(status=200, content_type='application/json', headers=frei, body=json.dumps({'sub': '1', 'preferred_username': 'gartenfreund'}))

def seite(b, w=1280, h=720, sprache='', **kw):
    cx = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, **kw); cx.add_init_script("window.SEITE_FUNKTIONEN = ['vorfuehrung']"); cx.add_init_script("try { localStorage.setItem('gp-beispiel-hang-tier', 'schnell'); " + (f"localStorage.setItem('gp-sprache', '{sprache}'); " if sprache else '') + "} catch (e) {}")
    cx.on('request', lambda r: NETZ.append((r.method, r.url))); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort()); cx.route(re.compile(r'^https://huggingface\.co/oauth/'), amt)
    wir = {'client_id': 'https://example.org/planer/.well-known/oauth-cimd', 'redirect_uris': [f'http://localhost:{port}/planer/hf/']}; cx.route('**/.well-known/oauth-cimd', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(wir)))
    pg = cx.new_page(); pg.set_default_timeout(90000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel'); da(pg); return pg
def da(pg):
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.IDEEN && !!document.querySelector('.gp-id-tuer')")
    # (nothing is drawn: this is about the window, and a machine without a graphics card spends a second on every picture)
    pg.evaluate("w => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; for (const q of IDEEN.ding.echt.dienst.LISTE) q.host = w + '/' + q.id; }", DORT)
def ding(pg):
    """the picture into the window, a tap on the bench, and the body made here is there"""
    pg.evaluate("b => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'bild.webp', { type: 'image/webp' })); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", base64.b64encode(BILD).decode())
    pg.wait_for_function("IDEEN.U.seite === 'idee' && !IDEEN.U.warte && !!document.querySelector('#gpideen .gp-id-bild canvas.b')"); r = pg.evaluate("(r => [r.x, r.y, r.width, r.height])(document.querySelector('#gpideen .gp-id-bild').getBoundingClientRect())"); (pg.touchscreen.tap if pg.evaluate("matchMedia('(pointer: coarse)').matches") else pg.mouse.click)(r[0] + r[2] * BANK[0], r[1] + r[3] * BANK[1])
    # (on a telephone the library comes first, and the 20 MB for the body made here are asked about)
    if pg.evaluate("matchMedia('(pointer: coarse)').matches"): pg.locator('#gpideen [data-id=dwahl]').first.tap(); pg.tap('#gpideen [data-id=dart][data-w=raum]'); pg.tap('#gpideen [data-id=dladen]')
    pg.wait_for_function("IDEEN.ding.S.raum === 'da'")
def frage(pg, tu='click'): getattr(pg, tu)('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=dechter]'); getattr(pg, tu)('#gpideen [data-id=dechter]'); pg.wait_for_selector('#gpideen [data-id=dschick]')
def schalter(pg, an): pg.evaluate("an => { window.SEITE_FUNKTIONEN = an; KERN.emit('gbau:geaendert'); }", an); pg.wait_for_timeout(300); return pg.locator('#gpideen [data-id=dechter]').count()
text = lambda pg: pg.inner_text('#gpideen')
bild = lambda pg, n: lib.page_shot(pg, OUT, n)
fremd = lambda: [u for _, u in NETZ if not re.match(rf'(https?://localhost:{port}|data:|blob:)', u)]
STEHT = "GBAU.state.items.flatMap(i => (i.o && i.o.moebel) || []).map(m => m.d)"
ENDE = lambda pg: pg.wait_for_function("!IDEEN.ding.echt.laeuft()")
def neu(**wie): Demo.WIE = wie; Demo.RUFE.clear(); Demo.BILDER.clear(); Demo.AB.clear(); Demo.WEITER.clear(); NETZ.clear(); ANTWORT.clear()

with lib.browser() as b:
    if 'hin' in TEILE:
        neu(); pg = seite(b); ding(pg); pg.click('#gpideen [data-id=kiauf]'); pg.wait_for_selector('#gpideen [data-id=dechter]'); q = [schalter(pg, []), 'Hugging Face' in text(pg), schalter(pg, ['vorfuehrung'])]; ck('where the switch is closed nothing leads there', q == [0, False, 1], q)
        pg.click('#gpideen [data-id=dechter]'); pg.wait_for_selector('#gpideen [data-id=dschick]'); pg.click('#gpideen [data-id=dechtzu]'); pg.wait_for_selector('#gpideen [data-id=kikopie]'); ck('closed again, one is back with one’s own AI', True); pg.click('#gpideen [data-id=dechter]'); pg.wait_for_selector('#gpideen [data-id=dschick]'); t = text(pg); bild(pg, '1-frage')
        ck('it says where the piece goes, what does not go there, and that it may not come out well', all(w in t for w in ('Hugging Face', 'nur dieser Ausschnitt', 'nichts von deinem Garten', 'mal schlechter')), t); ck('nothing has left the page before the click, not even a question', not fremd() and not Demo.RUFE, [fremd()[:3], len(Demo.RUFE)])
        HIER_ = "(S => [S.art, S.K && S.K.idx.length, !!(S.R3 && S.R3.dienst)])(IDEEN.ding.S)"; alt = pg.evaluate(HIER_); pg.click('#gpideen [data-id=dschick]'); pg.wait_for_function("/Rechnet/.test(document.querySelector('#gpideen .gp-id-dienst .stand')?.innerText)"); bild(pg, '2-rechnet')
        ck('how far it is stands in sight', pg.evaluate("(e => { const r = e.getBoundingClientRect(); return [r.top + 3, r.bottom - 3].every(y => e.contains(document.elementFromPoint(r.left + r.width / 2, y))); })(document.querySelector('#gpideen .gp-id-dienst.laeuft'))"))
        q = [(d, p.split('?')[0]) for d, p, _, _ in Demo.RUFE]; ck('one demo is asked, the picture goes there once', {d for d, _ in q} == {'upsampler'} and len(Demo.BILDER) == 1, q)
        k = pg.evaluate("""async b => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'image/png' })), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
          const d = g.getImageData(0, 0, i.width, i.height).data; let voll = 0; for (let j = 3; j < d.length; j += 4) voll += d[j] > 200; return { b: i.width, h: i.height, rand: [3, 4 * i.width - 1, d.length - 1].map(j => d[j]), voll: voll / i.width / i.height }; }""", base64.b64encode(Demo.BILDER[0]).decode())
        ck('it is the piece alone, square, on clear ground', k['b'] == k['h'] == 1024 and not any(k['rand']) and .08 < k['voll'] < .8, k)
        H = [{n.lower(): v for n, v in h.items()} for _, _, h, _ in Demo.RUFE]; ck('no cookie, no address of the garden, no key goes along', not any(n in h for h in H for n in ('cookie', 'referer', 'authorization')), H[-1])
        L = [json.loads(x) for _, p, _, x in Demo.RUFE if p.endswith('queue/join')]; ck('its fields are filled by their names, within their bounds', len(L) == 1 and L[0]['fn_index'] == 7 and L[0]['data'][1:] == [0, '1024', 60000, 1024], L)
        stell = lambda: (pg.click('#gpideen [data-id=dhin]'), pg.wait_for_function('GGSZENEN.faengt()'), pg.wait_for_function("/Hier hinstellen/.test(document.querySelector('#gpideen [data-id=dhin]')?.innerText)"), pg.click('#gpideen [data-id=dhin]'), pg.wait_for_function('!GGSZENEN.faengt()'))
        stell(); a = pg.evaluate(STEHT); ck('meanwhile the one made here already stands in the garden', len(a) == 1 and re.match('eigen-[bm]', a[0]), a)
        Demo.WEITER.set(); ENDE(pg); pg.wait_for_function("a => { const L = " + STEHT + "; return L.length === 1 && L[0] !== a; }", arg=a[0]); d = pg.evaluate(STEHT); bild(pg, '3-getauscht'); t = text(pg); ck('the model takes its place there by itself, and the window says who made it', 'TRELLIS.2' in t and 'dazugerechnet' in t, [d, t])
        R = pg.evaluate("(R => ({ dienst: R.dienst, name: R.name, hoehe: R.hoehe, mass: R.mass, farben: new Set(R.glb.flatMap(t => (t.far ? Array.from({ length: t.far.length / 3 }, (_, i) => [0, 1, 2].map(k => t.far[i * 3 + k].toFixed(1)).join()) : [t.stoff.farbe.join()]))).size }))(IDEEN.ding.S.R3)"); ck('as tall as the thing in the picture, with its two colours', R['dienst'] == 'TRELLIS.2' and R['farben'] == 2 and .6 < R['hoehe'] < 1.2, R)
        pg.click('#gpideen [data-id=dalt]'); pg.wait_for_function("a => { const L = " + STEHT + "; return L.length === 1 && L[0] !== a; }", arg=d[0]); q = pg.evaluate(HIER_); ck('back to the one made here', q == alt and not q[2], [alt, q]); pg.click('#gpideen [data-id=dvoll]'); pg.wait_for_function("d => (" + STEHT + ")[0] === d", arg=d[0]); ck('… and again to the other', pg.evaluate("IDEEN.ding.S.R3.dienst") == 'TRELLIS.2')
        S = pg.evaluate("(async () => ({ wache: GP_WACHE.verstoesse, namen: Object.keys(localStorage).filter(k => !k.startsWith('gp-')), db: (await indexedDB.databases()).map(d => d.name).filter(n => !n.startsWith('gp-')) }))()"); ck('all of it lies under the planner’s own names', not S['wache'] and not S['namen'] and not S['db'], S)
        pg.goto(pg.url); da(pg); pg.wait_for_function("IDEEN.eigen.L.some(R => R.dienst)"); ck('after a reload it still stands there', pg.evaluate(STEHT) == d, pg.evaluate(STEHT)); pg.context.close()

    if 'nein' in TEILE:
        neu(upsampler='zeit'); pg = seite(b); ding(pg); frage(pg); pg.click('#gpideen [data-id=dschick]'); ENDE(pg); pg.wait_for_selector('#gpideen .gp-id-dienst [role=alert]'); t = text(pg); bild(pg, '4-verbraucht')
        ck('no time left there: one sentence, when it goes on, and no word about what costs money', 'für heute verbraucht' in t and '5 Stunden' in t and not re.search(r'PRO|Subscribe|quota', t), t); ck('the others are not asked then', {d for d, *_ in Demo.RUFE} == {'upsampler'}); ck('what was made here stays', pg.evaluate("IDEEN.ding.S.raum === 'da' && !(IDEEN.ding.S.R3 && IDEEN.ding.S.R3.dienst)"))
        neu(upsampler='zu'); Demo.WEITER.set(); pg.click('#gpideen [data-id=dschick]'); ENDE(pg); pg.wait_for_function("IDEEN.ding.S.R3 && IDEEN.ding.S.R3.dienst"); ck('the first is closed: the second makes it', pg.evaluate("IDEEN.ding.S.R3.dienst") == 'TRELLIS.2 Turbo', pg.evaluate("IDEEN.ding.S.R3.dienst"))
        neu(upsampler='zu', turbo='zu', trellis='zu'); pg.click('#gpideen [data-id=dechter]'); pg.wait_for_selector('#gpideen [data-id=dschick]'); pg.click('#gpideen [data-id=dschick]'); ENDE(pg); pg.wait_for_selector('#gpideen .gp-id-dienst [role=alert]'); ck('all of them closed: it says so', 'antwortet gerade nicht' in text(pg), text(pg))
        neu(); pg.click('#gpideen [data-id=dschick]'); pg.wait_for_function("/Rechnet/.test(document.querySelector('#gpideen .gp-id-dienst .stand')?.innerText)"); pg.click('#gpideen [data-id=dhalt]'); ENDE(pg); t0 = time.time()
        while 'upsampler' not in Demo.AB and time.time() - t0 < 8: pg.wait_for_timeout(100)
        ck('stopped: no reproach, and the machine there is told', 'upsampler' in Demo.AB and not pg.locator('#gpideen .gp-id-dienst [role=alert]').count(), Demo.AB); pg.context.close()

    if 'konto' in TEILE:
        neu(); Demo.WEITER.set(); pg = seite(b); ding(pg); frage(pg); pg.wait_for_selector('#gpideen [data-id=dkonto]'); ck('whoever wants may sign in, and nobody has been asked yet', 'kostenlosen Konto' in text(pg) and not ANTWORT, text(pg))
        with pg.expect_popup() as P: pg.click('#gpideen [data-id=dkonto]')
        pg.wait_for_function("/Angemeldet als gartenfreund/.test(document.querySelector('#gpideen').innerText)"); bild(pg, '5-angemeldet'); A = {p.split('/')[-1]: q for p, q, _ in ANTWORT}
        import hashlib; probe = base64.urlsafe_b64encode(hashlib.sha256(A['token']['code_verifier'].encode()).digest()).decode().rstrip('=')
        ck('the sign-in happens there, in a window of its own, and asks for the name alone', A['authorize']['scope'] == 'openid profile' and A['authorize']['code_challenge'] == probe and A['token']['code'] == 'c0de' and 'client_secret' not in A['token'], A)
        pg.wait_for_timeout(1600); ck('that window closes itself', P.value.is_closed()); ck('the key lies in this tab alone', pg.evaluate("[sessionStorage.getItem('gp-hf').includes('hf_oauth_gespielt'), Object.values(localStorage).some(v => v.includes('hf_oauth'))]") == [True, False])
        pg.click('#gpideen [data-id=dschick]'); ENDE(pg); pg.wait_for_function("IDEEN.ding.S.R3 && IDEEN.ding.S.R3.dienst"); H = [(p.split('?')[0].split('/')[-1], {n.lower(): v for n, v in h.items()}.get('authorization')) for _, p, h, _ in Demo.RUFE]; ck('the key goes to the one call it is for', [n for n, k in H if k] == ['join'] and ('join', 'Bearer hf_oauth_gespielt') in H, H)
        pg.click('#gpideen [data-id=dechter]'); pg.click('#gpideen [data-id=dkontoab]'); pg.wait_for_selector('#gpideen [data-id=dkonto]'); ck('signed out: the key is gone', pg.evaluate("sessionStorage.getItem('gp-hf')") is None); pg.context.close()

    if 'handy' in TEILE:
        neu(upsampler='zeit'); pg = seite(b, 390, 780, sprache='en', is_mobile=True, has_touch=True, locale='en-GB'); pg.evaluate('IDEEN.zeige(true)'); ding(pg); frage(pg, 'tap'); pg.wait_for_timeout(900); t = text(pg); bild(pg, '6-handy')
        r = pg.evaluate("(r => [r.left, r.right, r.height, innerWidth])(document.querySelector('#gpideen [data-id=dschick]').getBoundingClientRect())"); ck('on a phone, in English: it fits, and nothing German is left', r[0] >= 0 and r[1] <= r[3] and r[2] >= 32 and 'Hugging Face' in t and not re.search(r'\b(und|nicht|dieser|Ausschnitt|hinschicken|Rechenzeit|Anmelden)\b', t), [r, t])
        pg.tap('#gpideen [data-id=dschick]'); ENDE(pg); pg.wait_for_selector('#gpideen .gp-id-dienst [role=alert]'); t = text(pg); ck('the refusal is in English too', 'today' in t and not re.search(r'verbraucht|Stunden', t), t); pg.context.close()
dienst.shutdown(); ck('no errors in the page', not errs, errs[:3]); ck.done()

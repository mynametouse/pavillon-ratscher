"""From „Passt so, in 3D öffnen“ to the first picture, on Windows with Microsoft's compiler, for an invented garden by a lake (tools/planer/tempo_dorf.py see).
   python start9.py <folder with a/planer b/planer l/planer>     a: before, b: after, l: after and readable (for the profile)
Nobody is asked outside GitHub: the page's own fetch answers for the map services out of made-up files, as late as the real ones did on 1 January 2027 (photo 2.5 s, heights 1.2 and 2.0 s)."""
import sys, os, json, time, tempfile, threading, http.server, urllib.request, urllib.parse, hashlib, io, struct, re, bisect, collections
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HIER, '..'), HIER]
import tempo_dorf
from playwright.sync_api import sync_playwright
SEITE = os.path.abspath(sys.argv[1]); LIVE = 'https://mynametouse.github.io/pavillon-ratscher/'; LAGER = tempfile.mkdtemp()
TYP = dict(html='text/html; charset=utf-8', js='text/javascript', json='application/json', webp='image/webp', jpg='image/jpeg', png='image/png', svg='image/svg+xml', css='text/css', wasm='application/wasm', avif='image/avif', mp3='audio/mpeg', woff2='font/woff2', bmp='image/bmp', tiff='image/tiff')
# a photo of 1600 × 1600 (a picture without packing, so that nothing has to be installed) and heights of 284 × 284
def bmp(n):
    z = b''.join(bytes((60 + (i * 7 + j * 3) % 40, 110 + (i * j) % 50, 80 + (i + j) % 45)) for i in range(100) for j in [0]); Z = bytearray()
    for j in range(n): Z += bytes((70 + (j * 5) % 30, 118 + (j * 3) % 40, 88 + (j * 7) % 30)) * n
    return b'BM' + struct.pack('<IHHI', 54 + len(Z), 0, 0, 54) + struct.pack('<IiiHHIIiiII', 40, n, n, 1, 24, 0, len(Z), 2835, 2835, 0, 0) + bytes(Z)
def tiff(b, h, wert):
    d = b''.join(struct.pack('<f', wert(i, j)) for j in range(h) for i in range(b)); T = [(256, 3, b), (257, 3, h), (258, 3, 32), (259, 3, 1), (273, 4, 8), (277, 3, 1), (278, 3, h), (279, 4, len(d)), (339, 3, 3)]
    return b'II*\0' + struct.pack('<I', 8 + len(d)) + d + struct.pack('<H', len(T)) + b''.join(struct.pack('<HHII', t, a, 1, v) for t, a, v in T) + b'\0\0\0\0'
P = tempo_dorf.see(); P['ort'] = dict(P.get('ort') or {}, lat=52.4286, lon=13.165, bundesland='BE'); P['quellen'] = [{'was': 'Karte', 'von': 'Probe', 'lizenz': 'frei', 'stand': '', 'link': ''}]; P['name'] = 'Probe am See'
EIGEN = {'foto.bmp': bmp(1600)}
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_GET(self):
        bau, _, p = urllib.parse.unquote(self.path.split('?')[0].lstrip('/')).partition('/'); q = urllib.parse.parse_qs(self.path.partition('?')[2])
        if p == 'dienst/hoehen.tiff':
            b, h = int(q['b'][0]), int(q['h'][0]); k = f'{b}x{h}{q["art"][0]}'
            if k not in EIGEN: EIGEN[k] = tiff(b, h, lambda i, j: 30 + (0 if q['art'][0] == 'dgm' else max(0, ((i * 13 + j * 7) % 97) / 12 - 1)))
            d, p = EIGEN[k], 'x.tiff'
        elif p == 'dienst/foto.bmp': d = EIGEN['foto.bmp']
        else:
            f = os.path.join(SEITE, bau, *p.split('/'))
            if not os.path.isfile(f):
                f = os.path.join(LAGER, hashlib.sha1(p.encode()).hexdigest())
                if not os.path.exists(f):
                    try: d = urllib.request.urlopen(LIVE + urllib.parse.quote(p), timeout=60).read()
                    except Exception as e: self.send_response(getattr(e, 'code', 502)); self.send_header('Content-Length', '0'); self.end_headers(); return
                    t = f + '.%d' % threading.get_ident(); open(t, 'wb').write(d)
                    try: os.replace(t, f)
                    except OSError: pass
            d = open(f, 'rb').read()
        self.send_response(200); self.send_header('Content-Type', TYP.get(p.rsplit('.', 1)[-1], 'application/octet-stream')); self.send_header('Content-Length', str(len(d))); self.send_header('Cache-Control', 'max-age=3600'); self.end_headers()
        try: self.wfile.write(d)
        except OSError: pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=S.serve_forever, daemon=True).start(); PORT = S.server_address[1]
ZAEHLER = 'if (/garten/.test(location.pathname)) { window.TEMPO_OPT = { leer: true, programmMs: 0 };\n' + open(os.path.join(HIER, '..', 'tempo_zaehler.js'), encoding='utf8').read() + '}\n'
# the services: late, and made up. What was asked for is noted
DIENSTE = """(() => { const echt = window.fetch.bind(window), warte = ms => new Promise(ok => setTimeout(ok, ms)); window.__D = [];
  window.fetch = async (u, o) => { const a = String(u && u.url || u); if (!/^https:/.test(a)) return echt(u, o); const t = performance.now(), fertig = r => (__D.push([a.slice(0, 60), Math.round(t), Math.round(performance.now())]), r), wurzel = location.pathname.split('/')[1];
    const m = /SCALESIZE=x\\((\\d+)\\),y\\((\\d+)\\)/.exec(a);
    if (m) { await warte(/dgm/.test(a) ? 2000 : 1200); return fertig(await echt(`/${wurzel}/dienst/hoehen.tiff?b=${m[1]}&h=${m[2]}&art=${/dgm/.test(a) ? 'dgm' : 'dom'}`)); }
    if (/GetMap/i.test(a) && /oi_dop|dop20/.test(a)) { await warte(2500); return fertig(await echt(`/${wurzel}/dienst/foto.bmp`)); }
    await warte(60); return fertig(new Response(/null.json$/.test(a) ? '{"root":{"box":[0,0,0,0,0],"children":[]}}' : '', { status: /null.json$/.test(a) ? 200 : 404, headers: { 'content-type': 'application/json' } })); }; })();"""
MARKEN = """(() => { if (!/garten/.test(location.pathname)) return; window.__M = {}; for (const n of ['GRUNDSTUECK', 'PAV_LOADED']) { let v; Object.defineProperty(window, n, { configurable: true, get: () => v, set: w => { if (v === undefined || !v) __M[n] = Math.round(performance.now()); v = w; } }); }
  window.__L = []; new PerformanceObserver(l => l.getEntries().forEach(e => __L.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); })();"""
def chrome(p, profil): return p.chromium.launch_persistent_context(profil, channel=os.environ.get('KANAL', 'chrome') or None, headless=True, viewport=dict(width=1280, height=631), bypass_csp=True, ignore_default_args=['--disable-gpu'], args=['--use-angle=' + os.environ.get('ANGLE', 'd3d11-warp'), '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling'])
URLS = {}
def besuch(p, bau, was, profil_an=False):
    """one person in a browser of his own: on the first page long enough for the drawing programs, the packet onto the shelf, then into the garden – twice"""
    c = chrome(p, tempfile.mkdtemp()); R = []
    try:
        pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:160])); pg.add_init_script("try { localStorage.setItem('gp-willkommen', '1') } catch (e) {}"); pg.add_init_script(DIENSTE + MARKEN + ZAEHLER)
        pg.goto(f'http://127.0.0.1:{PORT}/{bau}/planer/index.html?programme=an', wait_until='load'); pg.wait_for_function('window.PROGRAMMEVOR && PROGRAMMEVOR.stand.fertig', timeout=120000, polling=100)
        id = pg.evaluate("""async p => { const a = window.PLANER_ABLAGE || (window.GAERTEN && GAERTEN.ABLAGE); if (!a) return null; const r = await a.schreib(p); return r.id || p.id; }""", P)
        if not id:
            # (the first page keeps its shelf to itself: the garden's page has it)
            pg.goto(f'http://127.0.0.1:{PORT}/{bau}/planer/garten.html?g=gibtesnicht', wait_until='commit'); pg.wait_for_function('window.PLANER_ABLAGE', timeout=60000); id = pg.evaluate('async p => { const r = await PLANER_ABLAGE.schreib(p); return r.id || p.id; }', P)
        if 'schritt 3' in was:
            # what step 3 puts away: the photo and the heights at the addresses a garden asked for
            pg.evaluate("""async U => { const c = await caches.open('gp-dienste'); for (const u of U) { const r = await fetch(u), b = await r.blob(); await c.put(u, new Response(b, { headers: { 'content-type': b.type, 'x-gp-seit': String(Date.now()) } })); } }""", URLS['da'])
        for mal in range(1 if profil_an else 2):
            k = c.new_cdp_session(pg) if profil_an else None
            if k: k.send('Profiler.enable'); k.send('Profiler.setSamplingInterval', dict(interval=500)); k.send('Profiler.start')
            pg.add_init_script("window.__U = []; { const f = window.fetch; window.fetch = (u, o) => (/GetMap|SCALESIZE/.test(String(u)) && __U.push(String(u)), f(u, o)); }") if not mal else None
            pg.goto(f'http://127.0.0.1:{PORT}/{bau}/planer/garten.html?g={id}&gg&novoegel', wait_until='commit', timeout=120000); pg.wait_for_function('window.PAV_LOADED', timeout=240000, polling=50)
            if k: PR = k.send('Profiler.stop')['profile']; k.detach(); lies(PR, pg.evaluate('__M.GRUNDSTUECK'))
            M, L, D = pg.evaluate('[__M, __L, __D]'); R.append(M['PAV_LOADED']); lang = sorted((d for t, d in L if t < M['PAV_LOADED']), reverse=True)[:6]; U = pg.evaluate('__U'); URLS.setdefault('da', U[:3])
            print(f"{was:34s} visit {mal + 1}: first picture {M['PAV_LOADED'] / 1000:6.2f} s · the program may start after {M['GRUNDSTUECK'] / 1000:5.2f} s · longest hold-ups {lang} ms · services asked for photo or heights: {len(U)} · {pg.evaluate('navigator.hardwareConcurrency')} cores {errs[:2]}", flush=True)
            pg.wait_for_timeout(2500)
    finally: c.close()
    return R
def lies(PR, start):
    """whose time it was, module by module, after the program has started"""
    D = os.path.join(SEITE, 'l', 'planer'); js = open(os.path.join(D, re.search(r'garten-\w+\.js', open(os.path.join(D, 'garten.html'), encoding='utf8').read()).group(0)), encoding='utf8').read().split('\n')
    mz = [(i, z.strip()[3:]) for i, z in enumerate(js) if re.match(r'\s*// (\.\./)*[\w./-]+\.js$', z)]; I = [i for i, _ in mz]; n = {x['id']: x['callFrame'] for x in PR['nodes']}; t = PR['startTime']; Z = collections.Counter(); F = collections.Counter()
    for i, d in zip(PR['samples'], PR['timeDeltas']):
        c = n[i]; z = c['lineNumber']; m = c['functionName'] if c['functionName'] in ('(idle)', '(program)', '(garbage collector)') else 'page'
        if re.search(r'garten-\w+\.js', c['url']): j = bisect.bisect_right(I, z) - 1; m = mz[j][1].split('/')[-1] if j >= 0 else '?'; F[f'{m}:{z - (mz[j][0] if j >= 0 else 0)} {c["functionName"] or "(anon)"}'] += d
        Z[m] += d
    print('   whose time (ms), from the page on:', ', '.join(f'{k} {v / 1000:.0f}' for k, v in Z.most_common(26)), flush=True); print('   functions:', ', '.join(f'{k} {v / 1000:.0f}' for k, v in F.most_common(26)), flush=True)
if __name__ == '__main__':
    with sync_playwright() as p:
        for runde in range(int(os.environ.get('RUNDEN', '2'))):
            besuch(p, 'a', 'before'); besuch(p, 'b', 'after, nothing fetched ahead'); besuch(p, 'b', 'after, schritt 3 was there')
        os.path.isdir(os.path.join(SEITE, 'l')) and besuch(p, 'l', 'after, schritt 3 (readable)', True)
    S.shutdown()

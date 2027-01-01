"""How long the first garden takes on Windows with Microsoft's compiler, and what it waits for.   python start.py <folder with planer/> <list.json.xz>
Real Chrome, Direct3D 11 without a graphics card: nothing is drawn (tempo_zaehler.js leer), every program is made in earnest. Each visit in a browser of its own, the second one of a pair with the
profile of the first. „vorrat“: the programs of the list are handed to the driver the moment the page has its graphics context."""
import sys, os, json, lzma, time, tempfile, threading, http.server, urllib.request, urllib.error, urllib.parse, hashlib
from playwright.sync_api import sync_playwright
SEITE, LISTE = os.path.abspath(sys.argv[1]), sys.argv[2]; HIER = os.path.dirname(os.path.abspath(__file__)); LIVE = 'https://mynametouse.github.io/pavillon-ratscher/'; LAGER = tempfile.mkdtemp()
TYP = dict(html='text/html; charset=utf-8', js='text/javascript', json='application/json', webp='image/webp', jpg='image/jpeg', png='image/png', svg='image/svg+xml', css='text/css', wasm='application/wasm', avif='image/avif', mp3='audio/mpeg', woff2='font/woff2')
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_GET(self):
        p = urllib.parse.unquote(self.path.split('?')[0].lstrip('/')); f = os.path.join(SEITE, *p.split('/'))
        if not os.path.isfile(f):
            f = os.path.join(LAGER, hashlib.sha1(p.encode()).hexdigest())
            if not os.path.exists(f):
                try: d = urllib.request.urlopen(LIVE + urllib.parse.quote(p), timeout=60).read()
                except Exception as e: self.send_response(getattr(e, 'code', 502)); self.send_header('Content-Length', '0'); self.end_headers(); return
                t = f + '.%d' % threading.get_ident(); open(t, 'wb').write(d)
                try: os.replace(t, f)
                except OSError: pass
        d = open(f, 'rb').read(); self.send_response(200); self.send_header('Content-Type', TYP.get(p.rsplit('.', 1)[-1], 'application/octet-stream')); self.send_header('Content-Length', str(len(d))); self.send_header('Cache-Control', 'max-age=3600'); self.end_headers()
        try: self.wfile.write(d)
        except OSError: pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=S.serve_forever, daemon=True).start(); PORT = S.server_address[1]
L = json.load(lzma.open(LISTE, 'rt', encoding='utf8')); KENNT = {x[0] + x[1] for x in L}
ZAEHLER = 'window.TEMPO_OPT = { leer: true, programmMs: 0 };\n' + open(os.path.join(HIER, '..', 'tempo_zaehler.js'), encoding='utf8').read(); HORCHER = open(os.path.join(HIER, 'horcher.js'), encoding='utf8').read()
def besuch(p, profil, was, mehr=''):
    c = p.chromium.launch_persistent_context(profil, channel=os.environ.get('KANAL', 'chrome') or None, headless=True, viewport=dict(width=1280, height=631), ignore_default_args=['--disable-gpu'], args=['--use-angle=' + os.environ.get('ANGLE', 'd3d11-warp'), '--ignore-gpu-blocklist', '--disable-gpu-process-crash-limit', '--disable-domain-blocking-for-3d-apis', '--disable-gpu-watchdog'])
    try:
        pg = c.new_page(); pg.add_init_script(ZAEHLER)
        if 'vorrat' in was: pg.add_init_script('window.__VORRAT = ' + json.dumps(L) + ';')
        if 'acht' in was: pg.add_init_script("Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })")
        pg.add_init_script(HORCHER); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        pg.goto(f'http://127.0.0.1:{PORT}/planer/garten.html?beispiel=hang&gg&novoegel' + mehr, wait_until='commit', timeout=120000); pg.wait_for_function('window.__da', timeout=240000, polling=100); pg.wait_for_timeout(6000)
        da, v = pg.evaluate('[__da, __v]'); Q = pg.evaluate('__P.filter(x => !x.vorab).map(x => ({ t: x.t, e: x.e, v: x.v, f: x.f, g: !!x.genommen }))'); W = pg.evaluate('(window.__W || []).map(w => w.e)'); kerne = pg.evaluate('navigator.hardwareConcurrency')
    finally: c.close()
    vor = [x for x in Q if x['t'] < da]; gross = [x for x in vor if len(x['f']) > 60000]; fertig = [x for x in vor if x['e']]; spaet = [x for x in vor if not x['e'] or x['e'] > da]
    print(f"{was:16s} first picture {da / 1000:6.2f} s · program runs from {v.get('programm', 0) / 1000:5.2f} s · {len(vor)} programs asked for before it ({len(gross)} large), {len(Q) - len(vor)} after; {len(spaet)} of them not there at the first picture · in the list {sum(x['v'] + x['f'] in KENNT for x in vor)}, taken over {sum(1 for x in vor if x.get('g'))}"
          f" · a large one takes {sum(x['e'] - x['t'] for x in gross if x['e']) / max(1, sum(1 for x in gross if x['e'])) / 1000:.2f} s in the queue" + (f" · the list: handed over in {v['vorratMs']:.0f} ms, half of it there after {sorted(W)[len(W) // 2] / 1000:.2f} s, all after {max(W) / 1000:.2f} s, missing {sum(not w for w in W)}" if W else '') + f' · {kerne} cores' + (f' · ERRORS {errs[:3]}' if errs else ''), flush=True)
    return dict(was=was, da=da, v=v, P=[[round(x['t']), round(x['e']), len(x['f']), x['v'] + x['f'] in KENNT] for x in Q], W=[round(w) for w in W])
if __name__ == '__main__':
    R = []
    with sync_playwright() as p:
        for runde in range(int(os.environ.get('RUNDEN', '2'))):
            for was in os.environ.get('WAS', 'heute,vorrat,acht,vorrat acht').split(','):
                profil = tempfile.mkdtemp()
                for i in range(1, 1 + int(os.environ.get('BESUCHE', '2'))): R.append(besuch(p, profil, f'{was} {i}. Besuch'))
    for r in R[:3]: print(r['was'], 'asked → there (ms), size:', ' '.join(f'{t}→{e}:{n // 1000}{"" if k else "!"}' for t, e, n, k in r['P'] if t < r['da'] + 500))
    json.dump(R, open('start_windows.json', 'w'))

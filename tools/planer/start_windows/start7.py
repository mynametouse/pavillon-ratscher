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
        p = urllib.parse.unquote(self.path.split('?')[0].lstrip('/'))
        if p == 'leer.html': self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', '35'); self.end_headers(); self.wfile.write(b'<!doctype html><title>leer</title>  '[:35]); return
        f = os.path.join(SEITE, *p.split('/'))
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
NOETIG, KLEIN, REST = json.load(lzma.open(LISTE, 'rt', encoding='utf8')); L = [x[:3] for x in NOETIG + KLEIN]; KENNT = {x[0] + x[1] for x in NOETIG + KLEIN + REST}
WARM = """async L => { const gl = new OffscreenCanvas(8, 8).getContext('webgl2', { antialias: false }), t0 = performance.now(), E = ['EXT_color_buffer_float', 'WEBGL_clip_cull_distance', 'OES_texture_float_linear', 'EXT_color_buffer_half_float', 'WEBGL_debug_renderer_info', 'EXT_texture_filter_anisotropic', 'KHR_parallel_shader_compile'].map(e => gl.getExtension(e)), P = L.map(([v, f, b]) => { const p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); } for (const [i, n] of b) gl.bindAttribLocation(p, i, n); gl.linkProgram(p); return p; }); gl.flush(); const t1 = performance.now(); let n = 0; while (!P.every(p => gl.getProgramParameter(p, 0x91b1))) { await new Promise(r => setTimeout(r, 20)); if (performance.now() - t0 > 90000) break; n++; } window.__halt = [gl, P]; return [t1 - t0, performance.now() - t0, P.filter(p => gl.getProgramParameter(p, gl.LINK_STATUS)).length]; }"""
ZAEHLER = 'window.TEMPO_OPT = { leer: true, programmMs: 0 };\n' + open(os.path.join(HIER, '..', 'tempo_zaehler.js'), encoding='utf8').read(); HORCHER = open(os.path.join(HIER, 'horcher.js'), encoding='utf8').read()
WARM2 = """async ([L, zugleich]) => { const gl = new OffscreenCanvas(8, 8).getContext('webgl2', { antialias: false }), t0 = performance.now(); for (const e of ['EXT_color_buffer_float', 'WEBGL_clip_cull_distance', 'OES_texture_float_linear', 'EXT_color_buffer_half_float', 'WEBGL_debug_renderer_info', 'EXT_texture_filter_anisotropic', 'KHR_parallel_shader_compile']) gl.getExtension(e); const offen = new Set(); let i = 0, gut = 0; while (i < L.length || offen.size) { while (i < L.length && offen.size < zugleich) { const [v, f, b] = L[i++], p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); } for (const [j, n] of b) gl.bindAttribLocation(p, j, n); gl.linkProgram(p); gl.flush(); offen.add(p); } await new Promise(r => setTimeout(r, 15)); for (const p of offen) if (gl.getProgramParameter(p, 0x91b1)) { gut += gl.getProgramParameter(p, gl.LINK_STATUS) ? 1 : 0; offen.delete(p); gl.deleteProgram(p); } if (performance.now() - t0 > 90000) break; } gl.getExtension('WEBGL_lose_context').loseContext(); return [0, performance.now() - t0, gut]; }"""
VOR = open(os.path.join(HIER, 'vor.js'), encoding='utf8').read()
# what holds the page up at once first, then the longest, the rest as the page needs them
REIHE = [x for x in KLEIN if len(x[1]) > 12900 and 'boN' not in x[1]][:0] + sorted(NOETIG, key=lambda x: -len(x[1]))
def besuch(p, profil, was, mehr=''):
    c = p.chromium.launch_persistent_context(profil, channel=os.environ.get('KANAL', 'chrome') or None, headless=True, viewport=dict(width=1280, height=631), ignore_default_args=['--disable-gpu'], args=['--use-angle=' + os.environ.get('ANGLE', 'd3d11-warp'), '--ignore-gpu-blocklist', '--disable-gpu-process-crash-limit', '--disable-domain-blocking-for-3d-apis', '--disable-gpu-watchdog'])
    try:
        pg = c.new_page(); pg.add_init_script(ZAEHLER)
        if was.startswith('kopf'): pg.add_init_script('window.__VOR = ' + json.dumps(dict(art=was.split()[1], L=[x[:3] for x in (KLEIN[:4] if 'worker' not in was else []) + REIHE + KLEIN[4:]], zugleich=4)) + ';'); pg.add_init_script(VOR)
        if 'vorrat' in was: pg.add_init_script('window.__VORRAT = ' + json.dumps(L) + ';')
        if 'acht' in was: pg.add_init_script("Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })")
        pg.add_init_script(HORCHER); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        pg.add_init_script("if (!/garten/.test(location.pathname)) { let a = 0; window.__G = []; const f = t => { if (a) __G.push(t - a); a = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }")
        pg.goto(f'http://127.0.0.1:{PORT}/planer/index.html?' + ('programme=an' if was.startswith('mit') else 'ohneprogramme'), wait_until='load')
        if 'kurz' in was: pg.wait_for_timeout(2000 if 'eilig' in was else 4000)
        else: pg.wait_for_function('window.PROGRAMMEVOR && PROGRAMMEVOR.stand.fertig', timeout=120000, polling=100)
        if was.startswith('ohne'): pg.wait_for_timeout(6000)
        print('   first page:', pg.evaluate('JSON.stringify(PROGRAMMEVOR.stand) + " at " + Math.round(performance.now()) + ", frames " + __G.length + ", the longest (ms): " + __G.slice().sort((a, b) => b - a).slice(0, 6).map(Math.round)'), flush=True)
        pg.goto(f'http://127.0.0.1:{PORT}/planer/garten.html?beispiel=hang&gg&novoegel' + mehr, wait_until='commit', timeout=120000); pg.wait_for_function('window.__da', timeout=240000, polling=100); pg.wait_for_timeout(6000)
        da, v = pg.evaluate('[__da, __v]'); Q = pg.evaluate('__P.filter(x => !x.vorab).map(x => ({ t: x.t, e: x.e, v: x.v, f: x.f, g: !!x.genommen }))'); W = pg.evaluate('(window.__W || []).map(w => w.e)'); kerne = pg.evaluate('navigator.hardwareConcurrency')
        X = pg.evaluate('window.__vor || null'); X and print('   made ahead:', json.dumps({k: round(x) for k, x in X.items()}), flush=True)
    finally: c.close()
    vor = [x for x in Q if x['t'] < da]; gross = [x for x in vor if len(x['f']) > 60000]; fertig = [x for x in vor if x['e']]; spaet = [x for x in vor if not x['e'] or x['e'] > da]
    print(f"{was:16s} first picture {da / 1000:6.2f} s · program runs from {v.get('programm', 0) / 1000:5.2f} s · {len(vor)} programs asked for before it ({len(gross)} large), {len(Q) - len(vor)} after; {len(spaet)} of them not there at the first picture · in the list {sum(x['v'] + x['f'] in KENNT for x in vor)}, taken over {sum(1 for x in vor if x.get('g'))}"
          f" · a large one takes {sum(x['e'] - x['t'] for x in gross if x['e']) / max(1, sum(1 for x in gross if x['e'])) / 1000:.2f} s in the queue" + (f" · the list: handed over in {v['vorratMs']:.0f} ms, half of it there after {sorted(W)[len(W) // 2] / 1000:.2f} s, all after {max(W) / 1000:.2f} s, missing {sum(not w for w in W)}" if W else '') + f' · {kerne} cores' + (f' · ERRORS {errs[:3]}' if errs else ''), flush=True)
    if 'leer' in was and not globals().get('GESAGT'):
        globals()['GESAGT'] = True; A = [(x[1], x[4]) for x in NOETIG + REST] + [(x[1], x[4]) for x in KLEIN]
        for x in vor:
            if x['v'] + x['f'] in KENNT: continue
            z = x['f'].split('\n'); s = set(z); best = min(A, key=lambda a: len(s ^ set(a[0].split('\n')))); b = set(best[0].split('\n'))
            print(f"   not in the list: {len(x['f'])} letters, nearest: {best[1][:60]!r} ({len(best[0])}); only here: {[q.strip()[:110] for q in z if q not in b][:10]}; only there: {[q.strip()[:110] for q in best[0].split(chr(10)) if q not in s][:10]}", flush=True)
    return dict(was=was, da=da, v=v, P=[[round(x['t']), round(x['e']), len(x['f']), x['v'] + x['f'] in KENNT] for x in Q], W=[round(w) for w in W])
if __name__ == '__main__':
    R = []
    with sync_playwright() as p:
        for runde in range(int(os.environ.get('RUNDEN', '2'))):
            for was in os.environ.get('WAS', 'heute,vorrat,acht,vorrat acht').split(','):
                profil = tempfile.mkdtemp()
                for i in range(1, 1 + int(os.environ.get('BESUCHE', '2'))): R.append(besuch(p, profil, f'{was} {i}. Besuch'))
    for r in R[:int(os.environ.get('BESUCHE', '2')) * len(os.environ.get('WAS', '').split(','))]: print(r['was'], 'asked → there (ms), size:', ' '.join(f'{t}→{e}:{n // 1000}{"" if k else "!"}' for t, e, n, k in r['P'] if t < r['da'] + 500))
    json.dump(R, open('start_windows.json', 'w'))

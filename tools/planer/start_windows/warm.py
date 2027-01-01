"""Which programs of the first garden does Chrome still have on the next visit?   python warm.py <hang.json.xz>      every program alone, one after the other; twice with the same profile"""
import sys, os, json, lzma, re, tempfile, http.server, threading
from playwright.sync_api import sync_playwright
L = json.load(lzma.open(sys.argv[1], 'rt', encoding='utf8')); PROBE = re.search(r'PROBE = """(.*?)"""', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'teile.py'), encoding='utf8').read(), re.S)[1].replace('\\\\n', '\\n')
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): self.send_response(200); self.send_header('Content-Type', 'text/html'); self.end_headers(); self.wfile.write(b'<!doctype html><title>x</title>')
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=S.serve_forever, daemon=True).start()
ARGS = ['--use-angle=' + os.environ.get('ANGLE', 'd3d11-warp'), '--ignore-gpu-blocklist', '--disable-gpu-process-crash-limit']
def besuch(p, profil, X):
    c = p.chromium.launch_persistent_context(profil, channel=os.environ.get('KANAL', 'chrome') or None, headless=True, ignore_default_args=['--disable-gpu'], args=ARGS)
    pg = c.new_page(); pg.goto(f'http://127.0.0.1:{S.server_address[1]}/'); Q = [pg.evaluate(PROBE, [v, f, 0]) for v, f in X]; pg.wait_for_timeout(4000); c.close(); return [q[0] + q[1] if len(q) > 2 else q[0] for q in Q]
ALLE = [(v, f) for v, f, _ in L]; GR = [i for i, (v, f) in enumerate(ALLE) if len(f) > 60000]
with sync_playwright() as p:
    for name, X in [('all 55', ALLE), ('without ten of the large', [x for i, x in enumerate(ALLE) if i not in GR[2:12]]), ('the eight first large', [ALLE[i] for i in GR[:8]])]:
        d = tempfile.mkdtemp(); A = besuch(p, d, X); W = besuch(p, d, X); g = [i for i, x in enumerate(X) if len(x[1]) > 60000]
        print(f'{name}: first visit {sum(A) / 1000:.1f} s, next {sum(W) / 1000:.1f} s; of {len(g)} large ones {sum(W[i] > 0.5 * A[i] for i in g)} are made again; the next visit one by one:', ' '.join(f'{W[i]:.0f}' for i in g), flush=True)
        n = 0
        for w, _, F in os.walk(d):
            if 'GPUCache' in w or 'ShaderCache' in w or 'GrShaderCache' in w: s = sum(os.path.getsize(os.path.join(w, f)) for f in F); print('   ', os.path.relpath(w, d), f'{s / 1e6:.1f} MB')

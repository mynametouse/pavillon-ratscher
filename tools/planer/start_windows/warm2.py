"""What does Chrome keep of the programs for the next visit?   python warm2.py <hang.json.xz>"""
import sys, os, json, lzma, re, tempfile, http.server, threading
from playwright.sync_api import sync_playwright
L = json.load(lzma.open(sys.argv[1], 'rt', encoding='utf8')); PROBE = re.search(r'PROBE = """(.*?)"""', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'teile.py'), encoding='utf8').read(), re.S)[1].replace('\\\\n', '\\n')
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): self.send_response(200); self.send_header('Content-Type', 'text/html'); self.end_headers(); self.wfile.write(b'<!doctype html><title>x</title>')
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=S.serve_forever, daemon=True).start()
A0 = ['--use-angle=' + os.environ.get('ANGLE', 'd3d11-warp'), '--ignore-gpu-blocklist', '--disable-gpu-process-crash-limit']; K = os.environ.get('KANAL', 'chrome') or None
def besuch(p, profil, X, args, mal=1, kopf=True):
    c = p.chromium.launch_persistent_context(profil, channel=K, headless=kopf, ignore_default_args=['--disable-gpu'], args=args)
    R = []
    for i in range(mal): pg = c.new_page(); pg.goto(f'http://127.0.0.1:{S.server_address[1]}/?{i}'); Q = [pg.evaluate(PROBE, [v, f, 0]) for v, f in X]; R.append([q[0] + q[1] if len(q) > 2 else 99999 for q in Q]); pg.wait_for_timeout(3000); pg.close()
    c.close(); return R
def gross(d):
    G = {}
    for w, _, F in os.walk(d):
        for n in ('GPUCache', 'GPUPersistentCache', 'ShaderCache', 'GrShaderCache', 'GraphiteDawnCache', 'DawnWebGPUCache', 'DawnGraphiteCache'):
            if n in w: G[os.path.relpath(w, d)] = sum(os.path.getsize(os.path.join(w, f)) for f in F)
    return {k: round(v / 1e6, 2) for k, v in G.items()}
A = [(v, f) for v, f, _ in L]; GR = [x for x in A if len(x[1]) > 60000]; KL = [x for x in A if len(x[1]) < 20000]
with sync_playwright() as p:
    for name, X, args in [('one large', GR[:1], []), ('three large', GR[:3], []), ('twenty small', KL[:20], []), ('ten large', GR[:10], []), ('ten large, 64 MB allowed', GR[:10], ['--gpu-program-cache-size-kb=65536']), ('ten large, all large, 64 MB allowed', GR, ['--gpu-program-cache-size-kb=65536'])]:
        d = tempfile.mkdtemp(); a = besuch(p, d, X, A0 + args, 2); w = besuch(p, d, X, A0 + args)
        t = lambda R: ' '.join(f'{x:.0f}' for x in R)
        print(f'{name}: first visit {t(a[0])} | another page of the same browser {t(a[1])} | browser closed and opened {t(w[0])} | {gross(d)}', flush=True)
    b = p.chromium.launch(channel=K, headless=True); print('Chrome', b.version); b.close()

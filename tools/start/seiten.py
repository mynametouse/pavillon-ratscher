#!/usr/bin/env python3
"""A test server that answers like GitHub's pages (measuring the start, tools/start/messen.py): text packed (gzip), an ETag, „max-age=600“, 304 for what has not changed, kept connections.

    python3 tools/start/seiten.py PORT DIR [--jung SECONDS]        --jung: how long a file counts as fresh (default 600, as there; 0: every visit asks for every file again)
"""
import gzip, hashlib, http.server, mimetypes, os, re, socketserver, sys, threading
PORT, DIR = int(sys.argv[1]), os.path.abspath(sys.argv[2])
JUNG = int(sys.argv[sys.argv.index('--jung') + 1]) if '--jung' in sys.argv else 600
PACK = ('.js', '.mjs', '.json', '.html', '.css', '.svg', '.txt', '.webmanifest', '.wasm', '.xml')
CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://cdnjs.cloudflare.com; img-src 'self' data: blob:; media-src 'self' data: blob:; "
       "connect-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; worker-src 'self' blob:")
mimetypes.add_type('text/javascript', '.js'); mimetypes.add_type('text/javascript', '.mjs'); mimetypes.add_type('application/wasm', '.wasm'); mimetypes.add_type('image/webp', '.webp')
V, S = {}, threading.Lock()


def datei(p):
    st = os.stat(p); k = (p, st.st_mtime_ns, st.st_size)
    with S:
        if k in V: return V[k]
    b = open(p, 'rb').read(); tag = hashlib.sha1(b).hexdigest()[:16]; z = gzip.compress(b, 6) if p.endswith(PACK) and len(b) > 200 else None
    with S: V[k] = (b if z is None else z, z is not None, '"%s"' % tag)
    return V[k]


FASSUNG = [0]


def fassung(p):
    n = str(FASSUNG[0]); b = re.sub(rb'(programm/\w+\.js)', lambda m: m[1] + b'?f=' + n.encode(), open(p, 'rb').read()); b = re.sub(rb'(PAV_BUILD\.h="\w+)"', lambda m: m[1] + n.encode() + b'"', b)
    return gzip.compress(b, 6), True, '"%s"' % hashlib.sha1(b).hexdigest()[:16]


class H(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_HEAD(self): self.do_GET(True)
    def do_GET(self, kopf=False):
        if self.path == '/__fassung':  # from now on the page is a newer version: its program has another name, everything else is as it was
            FASSUNG[0] += 1; self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers(); return
        p = os.path.normpath(os.path.join(DIR, self.path.split('?')[0].split('#')[0].lstrip('/')))
        if os.path.isdir(p): p = os.path.join(p, 'index.html')
        if not p.startswith(DIR) or not os.path.isfile(p):
            b = b'not found'; self.send_response(404); self.send_header('Content-Length', str(len(b))); self.end_headers(); return kopf or self.wfile.write(b)
        b, gepackt, tag = datei(p)
        if FASSUNG[0] and p == os.path.join(DIR, 'index.html'): b, gepackt, tag = fassung(p)
        neu = self.headers.get('If-None-Match') != tag
        self.send_response(200 if neu else 304)
        self.send_header('ETag', tag); self.send_header('Cache-Control', 'max-age=%d' % JUNG); self.send_header('Content-Security-Policy', CSP); self.send_header('Vary', 'Accept-Encoding')
        if neu:
            self.send_header('Content-Type', (mimetypes.guess_type(p)[0] or 'application/octet-stream') + ('; charset=utf-8' if p.endswith(PACK) and not p.endswith('.wasm') else ''))
            self.send_header('Content-Length', str(len(b)))
            if gepackt: self.send_header('Content-Encoding', 'gzip')
        self.end_headers()
        if neu and not kopf: self.wfile.write(b)


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True; request_queue_size = 128
Server(('127.0.0.1', PORT), H).serve_forever()

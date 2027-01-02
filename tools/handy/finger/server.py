"""The server beside the finger (finger.sh):  python3 tools/handy/finger/server.py <port> <out> <page.html> [<folder>]
Serves the page at / and at /planer/, the program's sources under /src/ and /css/ (viz3/src, viz3/shell/css), the planner's manifest and icons under /planer/, everything else out of <folder>. What the page measures (POST /log) goes line by line into
<out>/seite.jsonl, its last word into <out>/stand.json, where the finger reads it; what the finger wants of the page (<out>/befehl.txt: a number, a line of JavaScript) it gets at /befehl?nach=<n>."""
import http.server, json, mimetypes, os, sys, threading, time
port, out, seite = int(sys.argv[1]), sys.argv[2], sys.argv[3]; os.makedirs(out, exist_ok=True); t0 = time.time(); schloss = threading.Lock(); stand = {}
HIER = os.path.dirname(os.path.abspath(__file__)); VIZ = os.path.join(HIER, '..', '..', '..', 'viz3')
ORTE = [('/src/', os.path.join(VIZ, 'src')), ('/css/', os.path.join(VIZ, 'shell', 'css')), ('/planer/', os.path.join(VIZ, 'planer')), ('/', os.path.abspath(sys.argv[4]) if len(sys.argv) > 4 else HIER)]
mimetypes.add_type('text/javascript', '.js'); mimetypes.add_type('application/manifest+json', '.webmanifest')
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def antwort(self, b, art='text/plain; charset=utf-8', code=200):
        self.send_response(code); self.send_header('Content-Type', art); self.send_header('Content-Length', str(len(b))); self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        p, _, q = self.path.partition('?')
        if p == '/befehl':
            try: n, js = open(os.path.join(out, 'befehl.txt'), encoding='utf8').read().split('\n', 1)
            except (OSError, ValueError): n, js = 0, ''
            return self.antwort(json.dumps({'n': int(n), 'js': js}).encode(), 'application/json')
        if p in ('/', '/index.html', '/planer/'): return self.antwort(open(seite, 'rb').read(), 'text/html; charset=utf-8')
        for a, o in ORTE:
            f = os.path.normpath(os.path.join(o, p[len(a):]))
            if p.startswith(a) and f.startswith(os.path.normpath(o)) and os.path.isfile(f):
                art = mimetypes.guess_type(f)[0] or 'application/octet-stream'
                return self.antwort(open(f, 'rb').read(), art + ('; charset=utf-8' if art.startswith('text/') else ''))
        self.antwort(b'', code=404)
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length') or 0)).decode()
        if self.path == '/log':
            with schloss:
                for z in json.loads(b):
                    stand.update(z); open(os.path.join(out, 'seite.jsonl'), 'a', encoding='utf8').write(json.dumps({'t': round(time.time() - t0, 2), **z}, ensure_ascii=False) + '\n')
                with open(os.path.join(out, 'stand.tmp'), 'w') as f: json.dump(stand, f)
                os.replace(os.path.join(out, 'stand.tmp'), os.path.join(out, 'stand.json'))
        self.antwort(b'')
http.server.ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()

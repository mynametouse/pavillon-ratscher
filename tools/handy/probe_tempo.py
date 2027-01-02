"""How smoothly and how finely is the garden drawn on a phone, and what does a moving picture cost there? (2.1.2027: on a real iPhone 12 mini the garden moved in squares of 7 × 7 points.)
    python tools/handy/probe_tempo.py <port> <folder with planer/ and, to compare, planer_alt/> <out>      then open http://localhost:<port>/tempo.html?plan=kosten|vergleich|posten|treppe|bilder|kurz (simulator.sh)
The page round the garden is tools/handy/tempo_mess.js. What lies in planer_alt/ is the state before; it is reached as /alt/planer/…, so that it finds the website's pictures as it always does (planer_namen/: this state with its names, tempo_zahl.py).
What was measured stands in <out>/probe.jsonl, line by line, pictures beside it; through: <out>/fertig. While something is being measured there is a file <out>/misst: simulator.sh then leaves the
machine alone. As a table: python tools/handy/probe_tempo.py --tafel <out>"""
import base64, functools, http.server, json, os, re, socketserver, sys, time


def tafel(out):
    Z = [json.loads(l) for l in open(os.path.join(out, 'probe.jsonl'), encoding='utf8')]; S, t0 = [], None
    if os.path.exists(os.path.join(out, 'speicher.txt')):
        for l in open(os.path.join(out, 'speicher.txt')):
            if l.startswith('# '): t0 = int(l[2:]); continue
            m = re.match(r'(\d+) (\S+) (\d+) ([\d.]+) ?(KB|MB|GB)', l)
            if m and t0: S.append((t0 + int(m[1]), 'page' if 'WebContent' in m[2] else 'draws', float(m[4]) * {'KB': 1 / 1024, 'MB': 1, 'GB': 1024}[m[5]]))
    print(f"{'':4} {'':5} {'place':28} {'ms/picture':>10} {'median':>7} {'95 %':>6} {'max':>6} {'>25 ms':>6} {'page ms':>8} {'95 %':>6} {'three':>6} {'calls':>6} {'tri. k':>7}  drawn moving        canvas      steps")
    for z in Z:
        if 'je' in z:
            print(f"{z['wer']:4} {z['lage']:5} {z['was']}: ms a picture with so many points each way " + ' · '.join(f'{k}: {v}' for k, v in z['je'].items()) + f" · all at 1.5: {z['alles']} · one flat colour {z['einfarbig']} · shadows anew {z['mitSchatten']} · the still picture {z['still']}")
            print('           without (calls, thousand triangles, ms less): ' + ' · '.join(f'{k} {n}×/{t}k {ms}' for k, (n, t, ms) in sorted(z['ohne'].items(), key=lambda q: -q[1][2]))); continue
        if 'treppe' in z:
            print(f"{z['wer']:4} {z['lage']:5} {z['was']}: the same walk by turns, ms a picture (each round) | the page's own work | until it is on the screen"); m = lambda L: sum(L) / max(1, len(L))
            for k, (a, r, s) in z['treppe'].items(): print(f"           {k:28} {m(a):6.1f}  ({' '.join(f'{v:.1f}' for v in a)}) | {m(r):5.1f} | {m(s):5.1f}")
            continue
        if 'abstand' not in z: print(f"{z['wer']:4} {z['lage']:5} -- {z['was']}: " + json.dumps({k: v for k, v in z.items() if k not in ('wer', 'lage', 'was', 't', 'uhr')}, ensure_ascii=False)[:330]); continue
        a, s, b = z['abstand'], z['seite'], z.get('bewegt') or ['', '', '']
        print(f"{z['wer']:4} {z['lage']:5} {z['was'][:28]:28} {a[0]:10} {a[1]:7} {a[2]:6} {a[3]:6} {z['ueber25']:5}% {s[0]:8} {s[2]:6} {z['zeichnen'][0]:6} {z['aufrufe'][0]:6} {z['dreiecke'][0]:7}  {b[0]:>4} × {b[1]:<4} ({b[2]:<4}) {z['leinwand'][0]:>4} × {z['leinwand'][1]:<4}  {z['stufen']}" + (f"  {z['regler']['warum']} {z['regler']['rechnen']:.0f} ms" if z.get('regler') else '') + '  ' + ' · '.join(f'{k} {n}×/{ms} ms' for k, (n, ms) in (z.get('wartet') or {}).items() if ms >= 1))
    # the largest process of each kind while each state was there
    for w in dict.fromkeys(z['wer'] for z in Z if z['wer']):
        T = [z['uhr'] for z in Z if z['wer'] == w]; v, b = min(T), max(T)
        print(f'memory, {w}:', *(f"{q} {max((mb for t, k, mb in S if k == q and v - 5 <= t <= b + 5), default=0):.0f} MB at most, {([mb for t, k, mb in S if k == q and mb > 60 and v - 5 <= t <= b + 5] or [0])[-1]:.0f} at the end" for q in ('page', 'draws')), sep='  ')


if sys.argv[1] == '--tafel': tafel(sys.argv[2]); sys.exit()
port, folder, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]; os.makedirs(out, exist_ok=True); t0 = time.time(); HIER = os.path.dirname(os.path.abspath(__file__))
# (the patch for the simulator: server.py, read from there so that there is one)
T = open(os.path.join(HIER, 'server.py'), encoding='utf8').read(); i = T.index('// (Safari in the simulator reads past'); FLICKEN = '' if os.environ.get('OHNE_FLICKEN') else '<script>' + T[i:T.index('"""', i)] + '</script>'
SEITE = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tempo</title><style>html,body{margin:0;background:#222;overflow:hidden}iframe{border:0;transform-origin:0 0;display:block}</style><iframe allow="autoplay"></iframe><script>' + open(os.path.join(HIER, 'tempo_mess.js'), encoding='utf8').read().replace('</script', '<\\/script') + '</script>'


class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'; extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.wasm': 'application/wasm', '.js': 'text/javascript', '.avif': 'image/avif', '.webp': 'image/webp', '.json': 'application/json'}
    def log_message(self, *a): pass
    def translate_path(self, p):
        m = re.match(r'/(alt|namen)(/planer)?(/.*)', p.split('?')[0].split('#')[0])
        if m: p = (f'/planer_{m[1]}' if m[2] else '') + m[3]
        return super().translate_path(p)
    def seite(self, b):
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        p = self.path.split('?')[0]
        if p == '/tempo.html': return self.seite(SEITE.encode())
        if not p.endswith('/planer/garten.html'): return super().do_GET()
        h = open(self.translate_path(self.path), encoding='utf-8').read(); i = h.index('<script'); self.seite((h[:i] + FLICKEN + h[i:]).encode())
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        if self.path == '/fertig': open(os.path.join(out, 'fertig'), 'w').close()
        elif self.path.startswith('/misst'):
            z = os.path.join(out, 'misst')
            if self.path.endswith('1'): open(z, 'w').close()
            elif os.path.exists(z): os.remove(z)
        elif self.path.startswith('/bild?'): open(os.path.join(out, 'bild-' + re.sub(r'[^\w.-]', '_', self.path.split('?')[1]) + '.jpg'), 'wb').write(base64.b64decode(b.split(b',')[1]))
        else: z = json.dumps({'t': round(time.time() - t0), **json.loads(b)}, ensure_ascii=False); print(z[:400], flush=True); open(os.path.join(out, 'probe.jsonl'), 'a', encoding='utf8').write(z + '\n')
        self.send_response(200); self.send_header('Content-Length', '0'); self.end_headers()


class Server(http.server.ThreadingHTTPServer):
    # (the library asks the network for its own name here, and a Mac then asks whether Python may look for devices: server.py)
    def server_bind(self): socketserver.TCPServer.server_bind(self); self.server_name, self.server_port = 'localhost', port


Server(('0.0.0.0', port), functools.partial(H, directory=folder)).serve_forever()

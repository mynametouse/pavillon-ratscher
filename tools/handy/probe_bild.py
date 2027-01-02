"""Which pictures does Safari on an iPhone draw black, and why? (2.1.2027: in Apple's simulator the lawn of the own garden, its ways and walls were black; the hedges, the trees, the neighbours' lawns were not.)
    python tools/handy/probe_bild.py <port> <folder with planer/> <out> [which of them: 0,1,2]        then open http://localhost:<port>/planer/garten.html (simulator.sh)
The same example garden once for each line of S: the compressed pictures in another format (?tex2fmt=, core/assets.js) or handed over in another way; each time one picture of the garden
(<out>/<name>.jpg) and a line in <out>/probe.jsonl. Through: <out>/fertig."""
import functools, http.server, json, os, sys, time
port, folder, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]; os.makedirs(out, exist_ok=True); t0 = time.time()
S = [('rgba', 'tex2fmt=rgba', ''), ('astc-wie-bisher', 'tex2fmt=astc', 'bisher'), ('astc-bleibt', 'tex2fmt=astc', 'bleibt'), ('astc-knapp', 'tex2fmt=astc', 'knapp'), ('etc2-wie-bisher', 'tex2fmt=etc2', 'bisher'), ('bilder', 'tex2=0', ''), ('astc-ohne', 'tex2fmt=astc', '')]
S = [S[int(k)] for k in sys.argv[4].split(',')] if len(sys.argv) > 4 else S
JS = """<script>(() => {
  const S = %s, k = +(sessionStorage.probe || 0), [name, q, wie] = S[k] || S[0], t0 = performance.now(), E = { name, k, F: [], gl: {}, n: 0 };
  addEventListener('error', e => E.F.length < 12 && E.F.push(String(e.message).slice(0, 200)));
  addEventListener('webglcontextlost', () => E.F.push('context lost'), true);
  if (!location.search.includes(q)) { location.replace('garten.html?beispiel=eben&gg&novoegel&' + q); return; }
  const P = WebGL2RenderingContext.prototype, c = P.compressedTexSubImage2D, B = [];
  P.compressedTexSubImage2D = function (t, l, x, y, w, h, f, d) {
    E.n++; E.gl[f] = (E.gl[f] || 0) + 1;
    if (!wie || !ArrayBuffer.isView(d)) return c.apply(this, arguments);
    const U = this.PIXEL_UNPACK_BUFFER, b0 = this.getParameter(this.PIXEL_UNPACK_BUFFER_BINDING), b = this.createBuffer(); this.bindBuffer(U, b);
    if (wie === 'knapp') this.bufferData(U, d, this.STATIC_DRAW); else { this.bufferData(U, d.byteLength * 5 + 65536, this.STREAM_DRAW); this.bufferSubData(U, 0, d); }
    c.call(this, t, l, x, y, w, h, f, d.byteLength, 0); this.bindBuffer(U, b0); if (wie === 'bisher') this.deleteBuffer(b); else B.push(b);
    const e = this.getError(); if (e) { E.fehler = (E.fehler || 0) + 1; if (E.F.length < 12) E.F.push('GL ' + e + ' at ' + E.n + ' ' + [w, h, f, d.byteLength]); }
  };
  const sag = (weg, d) => fetch(weg, { method: 'POST', body: d }).catch(() => {});
  const weiter = async w => { E.wie = w; E.s = Math.round((performance.now() - t0) / 1000); try { E.tex = { fmt: TEX2.fmt, gpu: TEX2.gpu, fails: TEX2.fails, why: TEX2.why }; } catch (e) {} await sag('/log', JSON.stringify(E));
    if (k + 1 < S.length) { sessionStorage.probe = k + 1; location.replace('garten.html?beispiel=eben&gg&novoegel&' + S[k + 1][1]); } else sag('/fertig', ''); };
  let da = 0, aus = false; const uhr = setInterval(async () => {
    if (aus) return; const t = performance.now() - t0;
    if (!da && window.PAV_LOADED && window.GG && GG.on && !document.body.dataset.ankommen) da = t;
    if (da && t - da > 30000) { aus = true; try { GAME.shot(); await sag('/bild?' + name, document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.85)); await weiter('through'); } catch (e) { E.F.push(String(e).slice(0, 200)); weiter('error'); } }
    else if (t > 260000) { aus = true; weiter('too long'); }
  }, 1000);
})();</script>""" % json.dumps(S)
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'; extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.wasm': 'application/wasm', '.js': 'text/javascript', '.avif': 'image/avif', '.webp': 'image/webp', '.json': 'application/json'}
    def log_message(self, *a): pass
    def do_GET(self):
        p = self.path.split('?')[0]
        if p != '/planer/garten.html': return super().do_GET()
        h = open(os.path.join(folder, 'planer', 'garten.html'), encoding='utf-8').read(); i = h.index('<script'); b = (h[:i] + JS + h[i:]).encode()
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        if self.path == '/fertig': open(os.path.join(out, 'fertig'), 'w').close()
        elif self.path.startswith('/bild?'):
            import base64; open(os.path.join(out, 'probe-' + self.path.split('?')[1] + '.jpg'), 'wb').write(base64.b64decode(b.split(b',')[1]))
        else: z = json.dumps({'t': round(time.time() - t0), **json.loads(b)}); print(z, flush=True); open(os.path.join(out, 'probe.jsonl'), 'a').write(z + '\n')
        self.send_response(200); self.send_header('Content-Length', '0'); self.end_headers()
http.server.ThreadingHTTPServer(('0.0.0.0', port), functools.partial(H, directory=folder)).serve_forever()

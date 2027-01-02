"""Which pictures does Safari on an iPhone draw black, and why? (2.1.2027: in Apple's simulator the lawn of the own garden, its ways and walls were black; the hedges, the trees, the neighbours' lawns were not.)
    python tools/handy/probe_bild.py <port> <folder with planer/> <out> [which of them: 0,1,2]        then open http://localhost:<port>/planer/garten.html (simulator.sh)
The same example garden once for each line of S: the compressed pictures in another format (?tex2fmt=, core/assets.js) or handed over in another way; each time one picture of the garden
(<out>/<name>.jpg) and a line in <out>/probe.jsonl. Through: <out>/fertig.
What came of it: the compressed ones were not it. Now and then a layer of the ground's array stays black (core/detail.js, HOCH.schichten: lawn, gravel, asphalt), in one load of five. So from 7 on
the same again and again, on the slope with its walls: as it is · the ImageBitmap looked at before it goes up · its bytes instead of it · with the patch for the simulator (server.py)."""
import functools, http.server, json, os, sys, time
port, folder, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]; os.makedirs(out, exist_ok=True); t0 = time.time()
S = [('rgba', 'tex2fmt=rgba', ''), ('astc-wie-bisher', 'tex2fmt=astc', 'bisher'), ('astc-bleibt', 'tex2fmt=astc', 'bleibt'), ('astc-knapp', 'tex2fmt=astc', 'knapp'), ('etc2-wie-bisher', 'tex2fmt=etc2', 'bisher'), ('bilder', 'tex2=0', ''), ('astc-ohne', 'tex2fmt=astc', '')]
S = [(*q, '') for q in S] + [('feld-pur', 'tex2fmt=astc', '', 'pur'), ('feld-bild', 'tex2fmt=astc', '', 'bild'), ('feld-bytes', 'tex2fmt=astc', '', 'bytes'), ('feld-flicken', 'tex2fmt=astc', 'bisher', 'pur')]
S = [(f'{S[int(k)][0]}-{i}', *S[int(k)][1:]) for i, k in enumerate(sys.argv[4].split(','))] if len(sys.argv) > 4 else S
JS = """<script>(() => {
  const S = %s, k = +(sessionStorage.probe || 0), [name, q, wie, feld] = S[k] || S[0], ADR = k => 'garten.html?beispiel=' + (S[k][3] ? 'hang' : 'eben') + '&gg&novoegel&' + S[k][1], t0 = performance.now(), E = { name, k, F: [], gl: {}, n: 0 };
  addEventListener('error', e => E.F.length < 12 && E.F.push(String(e.message).slice(0, 200)));
  addEventListener('webglcontextlost', () => E.F.push('context lost'), true);
  if (!location.search.includes(q)) { location.replace(ADR(k)); return; }
  const P = WebGL2RenderingContext.prototype, c = P.compressedTexSubImage2D, B = [];
  P.compressedTexSubImage2D = function (t, l, x, y, w, h, f, d) {
    E.n++; E.gl[f] = (E.gl[f] || 0) + 1;
    if (!wie || !ArrayBuffer.isView(d)) return c.apply(this, arguments);
    const U = this.PIXEL_UNPACK_BUFFER, b0 = this.getParameter(this.PIXEL_UNPACK_BUFFER_BINDING), b = this.createBuffer(); this.bindBuffer(U, b);
    if (wie === 'knapp') this.bufferData(U, d, this.STATIC_DRAW); else { this.bufferData(U, d.byteLength * 5 + 65536, this.STREAM_DRAW); this.bufferSubData(U, 0, d); }
    c.call(this, t, l, x, y, w, h, f, d.byteLength, 0); this.bindBuffer(U, b0); if (wie === 'bisher') this.deleteBuffer(b); else B.push(b);
    const e = this.getError(); if (e) { E.fehler = (E.fehler || 0) + 1; if (E.F.length < 12) E.F.push('GL ' + e + ' at ' + E.n + ' ' + [w, h, f, d.byteLength]); }
  };
  // the layers of the ground's array: is the picture there before it goes up?
  const s3 = P.texSubImage3D; E.feld = [];
  P.texSubImage3D = function (...a) {
    const b = a[10];
    if ((feld === 'bild' || feld === 'bytes') && b instanceof ImageBitmap) {
      const t = performance.now(), v = document.createElement('canvas'); v.width = b.width; v.height = b.height;
      const g = v.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, b.width, b.height).data; let m = 0, n = 0;
      for (let i = 0; i < d.length; i += 388) (m += d[i] + d[i + 1] + d[i + 2]), (n += 3);
      E.feld.push([a[4], Math.round(m / n), Math.round(performance.now() - t)]); if (feld === 'bytes') a[10] = new Uint8Array(d.buffer);
    } else if (feld) E.feld.push([a[4], b && b.constructor.name]);
    return s3.apply(this, a);
  };
  // what really lies on the card: the smallest level of every layer, and of every picture something in the scene wears
  const mess = () => {
    const R = GAME.R, gl = R.getContext(), W = t => R.properties.get(t).__webglTexture, q = new Uint8Array(64), aus = { schicht: [], schwarz: [], alle: 0 }, fb = gl.createFramebuffer(), D = DETAIL.tex, H = new Map();
    R.resetState(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (let i = 0; i < D.image.depth; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, W(D), Math.log2(D.image.width), i); q.fill(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); aus.schicht.push(DETAIL.names[i] + ' ' + [...q.slice(0, 4)]); }
    const ziel = gl.createTexture(), pr = gl.createProgram(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ziel); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 4, 4); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ziel, 0);
    for (const [a, x] of [[gl.VERTEX_SHADER, 'void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, 'precision highp float; uniform sampler2D t; out vec4 c; void main(){ c = textureLod(t, fract(gl_FragCoord.xy / 4.), 99.); }']]) { const h = gl.createShader(a); gl.shaderSource(h, '#version 300 es' + String.fromCharCode(10) + x); gl.compileShader(h); gl.attachShader(pr, h); }
    gl.linkProgram(pr); gl.useProgram(pr); gl.viewport(0, 0, 4, 4); gl.bindVertexArray(gl.createVertexArray()); for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k); gl.colorMask(true, true, true, true);
    GAME.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'alphaMap']) if (m[k] && !m[k].isDataArrayTexture && !m[k].isCubeTexture && W(m[k])) H.set(m[k], [k, m.name || o.name || o.parent && o.parent.name]); });
    for (const [t, [k, n]] of H) { gl.bindTexture(gl.TEXTURE_2D, W(t)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, q); aus.alle++; let m = 0; for (let i = 0; i < 64; i += 4) m += q[i] + q[i + 1] + q[i + 2];
      if (m < 48) aus.schwarz.push([k, n, t.name, t.isCompressedTexture ? 'gepackt ' + t.format : String(t.image && (t.image.src || t.image.constructor.name)).split('/').pop().slice(-40), t.image && t.image.width, m, q[3]].join(' ')); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); R.resetState(); return aus;
  };
  const sag = (weg, d) => fetch(weg, { method: 'POST', body: d }).catch(() => {});
  const weiter = async w => { E.wie = w; E.s = Math.round((performance.now() - t0) / 1000); try { E.tex = { fmt: TEX2.fmt, gpu: TEX2.gpu, fails: TEX2.fails, why: TEX2.why }; } catch (e) {} await sag('/log', JSON.stringify(E));
    if (k + 1 < S.length) { sessionStorage.probe = k + 1; location.replace(ADR(k + 1)); } else sag('/fertig', ''); };
  let da = 0, aus = false; const uhr = setInterval(async () => {
    if (aus) return; const t = performance.now() - t0;
    if (!da && window.PAV_LOADED && window.GG && GG.on && !document.body.dataset.ankommen) da = t;
    if (da && (feld ? window.DETAIL && DETAIL.ready && t - da > 15000 : t - da > 30000)) { aus = true; try { GAME.shot(); await sag('/bild?' + name, document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.85)); if (feld) E.mass = mess(); await weiter('through'); } catch (e) { E.F.push(String(e).slice(0, 200)); weiter('error'); } }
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

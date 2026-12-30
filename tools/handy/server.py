"""The page as Safari on an iPhone gets it, with an ear at its door (V60, .github/workflows/handy.yml).
    python tools/handy/server.py <port> <folder> <out>
Serves the folder; into index.html it puts one script that says every three seconds how far the page is (POST /__melde → <out>/melde.jsonl) and, once the garden stands, walks
through its areas – so that a browser nobody can steer from outside (Safari in the simulator) shows all of them. Pictures are taken from outside, tools/handy/simulator.sh."""
import http.server, json, os, sys, time, functools
port, folder, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True); t0 = time.time(); LOG = open(os.path.join(out, 'melde.jsonl'), 'a')
GANG = """
// (Safari in the simulator reads past the end of a compressed picture it is handed – its graphics process fell over that at the first picture of the garden, 30.12.2026: ANGLE,
// UploadTextureContents < compressedTexSubImage2D; every texture goes through a staging buffer there and only there. From a buffer with room behind the picture it does not matter.)
(() => {
  const P = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype; if (!P) return;
  const c = P.compressedTexSubImage2D;
  P.compressedTexSubImage2D = function (t, l, x, y, w, h, f, d) {
    if (!ArrayBuffer.isView(d)) return c.apply(this, arguments);
    const b0 = this.getParameter(this.PIXEL_UNPACK_BUFFER_BINDING), b = this.createBuffer();
    this.bindBuffer(this.PIXEL_UNPACK_BUFFER, b); this.bufferData(this.PIXEL_UNPACK_BUFFER, d.byteLength * 5 + 65536, this.STREAM_DRAW); this.bufferSubData(this.PIXEL_UNPACK_BUFFER, 0, d);
    c.call(this, t, l, x, y, w, h, f, d.byteLength, 0); this.bindBuffer(this.PIXEL_UNPACK_BUFFER, b0); this.deleteBuffer(b);
  };
})();
(() => {
  const F = [], t0 = performance.now(); let n = 0, bilder = 0, i = -1, seit = 0;
  addEventListener('error', e => F.length < 20 && F.push(String(e.message).slice(0, 300) + ' @' + String(e.filename).split('/').pop() + ':' + e.lineno));
  addEventListener('unhandledrejection', e => F.length < 20 && F.push('P ' + String((e.reason && (e.reason.stack || e.reason.message)) || e.reason).slice(0, 300)));
  const f = () => (bilder++, requestAnimationFrame(f)); requestAnimationFrame(f);
  const S = [
    ['einfuehrung', () => 0, 9000],
    ['garten', () => { window.GGEIN && GGEIN.zu(); window.GGNEU && GGNEU.zu(); }, 9000],
    ['bibliothek', () => GG.bibliothek.zeige('ideen'), 7000],
    ['plan', () => { document.querySelector('#ggbib [title*="inklappen"], #ggbib [aria-label*="zuklappen"]')?.click(); GG.ansicht('plan'); }, 7000],
    ['zufuss', () => GG.ansicht('fuss'), 9000],
    ['werkstatt', () => { GG.ansicht('vogel'); GGWB.oeffne(); setTimeout(() => document.querySelector('#ggwb [data-wb="umzug"]')?.click(), 2500); }, 16000],
    ['von oben', () => GGWB.sicht('oben'), 8000],
    ['film', () => { document.querySelector('#ggwb [data-wbk="zusehen"]')?.click(); setTimeout(() => document.querySelector('#ggwb [data-wba="film"]')?.click(), 1500); }, 22000],
    ['geniessen', () => { window.GGFBLOCK && GGFBLOCK.S.an && GGFBLOCK.zu(); GGWB.zu(); setTimeout(() => document.querySelector('#ggtop [data-bereich="geniessen"]')?.click(), 1500); }, 14000],
    // (Safari writes down what its memory is made of whenever a page begins to load: so once more from the start, the first time)
    ['ende', () => setTimeout(() => { if (!sessionStorage.gang) { sessionStorage.gang = 1; location.reload(); } }, 9000), 1e9],
  ];
  setInterval(() => {
    n++;
    const an = !!(window.GG && GG.on), jetzt = performance.now();
    if (an && jetzt - seit > (i < 0 ? 0 : S[i][2])) { i++; seit = jetzt; try { S[i][1](); } catch (e) { F.push(S[i][0] + ': ' + e.message); } }
    const L = document.querySelector('#loading, .ladebild'), R = window.GAME && GAME.R;
    let s = {};
    try { s = { gg: an, schritt: i < 0 ? '' : S[i][0], seit: Math.round(jetzt - seit), bps: Math.round(bilder / 3), stufe: window.RENDER && RENDER.tier, pr: R && R.getPixelRatio(), geo: R && R.info.memory.geometries, tex: R && R.info.memory.textures, prog: R && R.info.programs.length, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, geraet: window.GERAET, netze: window.NETZLEICHT && Math.round(NETZLEICHT.S.mb), laedt: L && getComputedStyle(L).display !== 'none' ? L.innerText.slice(0, 90) : '', breit: document.documentElement.scrollWidth }; } catch (e) { s = { fehler: String(e) }; }
    bilder = 0;
    fetch('/__melde', { method: 'POST', body: JSON.stringify({ t: Math.round((jetzt - t0) / 1000), n, ...s, F }) }).catch(() => {});
  }, 3000);
})();
"""
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        if self.path == '/__melde':
            LOG.write(json.dumps({'uhr': round(time.time() - t0), 'ua': self.headers.get('User-Agent', '')[:140] if not LOG.tell() else '', **json.loads(b)}, ensure_ascii=False) + '\n'); LOG.flush()
        self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers()
    def do_GET(self):
        p = self.path.split('?')[0]
        if p in ('/', '/index.html'):
            s = open(os.path.join(folder, 'index.html'), encoding='utf8').read().replace('</head>', '<script>' + GANG + '</script></head>', 1).encode()
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(s))); self.end_headers(); self.wfile.write(s)
        else: super().do_GET()
http.server.ThreadingHTTPServer(('0.0.0.0', port), functools.partial(H, directory=folder)).serve_forever()

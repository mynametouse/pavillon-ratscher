"""The page as Safari on an iPhone gets it, with an ear at its door (V60, .github/workflows/handy.yml).
    python tools/handy/server.py <port> <folder> <out>
Serves the folder; into index.html it puts one script that says every three seconds how far the page is (POST /__melde → <out>/melde.jsonl) and, once the garden stands, walks
through its areas – so that a browser nobody can steer from outside (Safari in the simulator) shows all of them. Pictures are taken from outside, tools/handy/simulator.sh.
Three rounds: the first visit, the second one, and – V62 – a third without a network: as soon as the garden lies on the phone (gg/gg_ohne_netz.js) the page asks for silence (/__aus) and opens
itself once more; from then on every connection but its reports is cut, until it has walked through everything again (/__an). Before: bash tools/site/wie_live.sh <folder>
V63: files may be kept for ten minutes, as GitHub says; and the sound is switched on, as the first tap of a visitor does (nobody taps in the simulator)."""
import hashlib, http.server, json, os, sys, time, functools
port, folder, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True); t0 = time.time(); LOG = open(os.path.join(out, 'melde.jsonl'), 'a'); STILL = [0]
GANG = """
// The clock at the graphics (30.12.2026: Safari's own log said why the picture went, „gpuProcessExited: reason=Unresponsive“ – not a crash, no lack of memory: the process that draws did not
// answer in time). How long every kind of call held the page up since the last report, and each one that took more than a fifth of a second. ?messen: after every heavy call the page
// asks for an answer (getError) – how long that takes is what the call cost over there, and nothing piles up.
(() => {
  const P = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype; if (!P) return;
  const G = (window.__uhr = { summe: {}, lang: [], teuer: {} }), jetzt = () => performance.now(), T0 = jetzt(), NAME = new WeakMap(), M = /[?&]messen/.test(location.search), WAR = new WeakMap();
  let prog = null, fb = null, frage = null;
  const lang = (k, a, d, was) => d > 200 && G.lang.length < 60 && G.lang.push([Math.round((a - T0) / 100) / 10, k, Math.round(d), was || '']);
  const heiss = (gl, k, was) => { // what this call cost in the process that draws
    const a = jetzt(); frage.call(gl); const d = jetzt() - a, s = G.teuer[k] || (G.teuer[k] = [0, 0, 0]);
    s[0]++; s[1] += d; s[2] = Math.max(s[2], d); d > 120 && G.lang.length < 60 && G.lang.push([Math.round((a - T0) / 100) / 10, '~' + k, Math.round(d), was || '']);
  };
  const SCHWER = { compressedTexSubImage2D: 1, compressedTexImage2D: 1, texImage2D: 1, texSubImage2D: 1, texSubImage3D: 1, texImage3D: 1, generateMipmap: 1, linkProgram: 1, blitFramebuffer: 1, bufferData: 1 }, MALT = /^draw(Arrays|Elements|Range)/;
  for (const k of Object.getOwnPropertyNames(P)) {
    const e = Object.getOwnPropertyDescriptor(P, k); if (typeof e.value !== 'function') continue;
    const f = e.value; if (k === 'getError') frage = f;
    P[k] = function (...z) {
      const a = jetzt(), r = f.apply(this, z), d = jetzt() - a, s = G.summe[k] || (G.summe[k] = [0, 0]);
      s[0]++; s[1] += d; lang(k, a, d, prog && NAME.get(prog));
      if (k === 'useProgram') prog = z[0]; else if (k === 'bindFramebuffer') fb = z[1];
      else if (k === 'shaderSource') NAME.set(z[0], ((z[1].match(/#define SHADER_NAME (\\S+)/) || [])[1] || '') + ':' + z[1].length); else if (k === 'attachShader' && z[0]) NAME.set(z[0], [NAME.get(z[0]), NAME.get(z[1])].filter(Boolean).join('/'));
      if (M) {
        if (SCHWER[k] && !(k === 'bufferData' && !(z[1] && z[1].byteLength > 4e5))) heiss(this, k, k === 'bufferData' ? z[1].byteLength : k === 'linkProgram' ? NAME.get(z[0]) : z.filter(v => typeof v === 'number').slice(0, 7).join(','));
        else if (MALT.test(k) && prog) { let W = WAR.get(prog); if (!W) WAR.set(prog, (W = new Set())); if (!W.has(fb)) { W.add(fb); heiss(this, 'erstes Bild', NAME.get(prog)); } }
      }
      return r;
    };
  }
  G.bericht = () => { const S = Object.entries(G.summe).filter(([, v]) => v[1] > 30).sort((a, b) => b[1][1] - a[1][1]).slice(0, 6).map(([k, v]) => [k, v[0], Math.round(v[1])]), L = G.lang.splice(0), T = Object.fromEntries(Object.entries(G.teuer).map(([k, v]) => [k, v.map(Math.round)])); G.summe = {}; G.teuer = {}; return { S, L, T }; };
})();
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
  addEventListener('webglcontextlost', e => F.push('WEG ' + Math.round((performance.now() - t0) / 1000) + ' s, ' + (i < 0 ? 'laden' : S[i][0]) + ' ' + (e.statusMessage || '')), true);
  addEventListener('error', e => F.length < 20 && F.push(String(e.message).slice(0, 300) + ' @' + String(e.filename).split('/').pop() + ':' + e.lineno));
  addEventListener('unhandledrejection', e => F.length < 20 && F.push('P ' + String((e.reason && (e.reason.stack || e.reason.message)) || e.reason).slice(0, 300)));
  const f = () => (bilder++, requestAnimationFrame(f)); requestAnimationFrame(f);
  const S = [
    ['einfuehrung', () => 0, 9000],
    ['garten', () => { window.GGEIN && GGEIN.zu(); window.GGNEU && GGNEU.zu(); /[?&]stumm/.test(location.search) || GAME.audio.enable(true); }, 9000],
    ['bibliothek', () => GG.bibliothek.zeige('ideen'), 7000],
    ['plan', () => { document.querySelector('#ggbib [title*="inklappen"], #ggbib [aria-label*="zuklappen"]')?.click(); GG.ansicht('plan'); }, 7000],
    ['zufuss', () => GG.ansicht('fuss'), 9000],
    ['werkstatt', () => { GG.ansicht('vogel'); GGWB.oeffne(); setTimeout(() => document.querySelector('#ggwb [data-wb="umzug"]')?.click(), 2500); }, 16000],
    ['von oben', () => GGWB.sicht('oben'), 8000],
    ['film', () => { document.querySelector('#ggwb [data-wbk="zusehen"]')?.click(); setTimeout(() => document.querySelector('#ggwb [data-wba="film"]')?.click(), 1500); }, 22000],
    ['geniessen', () => { window.GGFBLOCK && GGFBLOCK.S.an && GGFBLOCK.zu(); GGWB.zu(); setTimeout(() => document.querySelector('#ggtop [data-bereich="geniessen"]')?.click(), 1500); }, 14000],
    // (Safari writes down what its memory is made of whenever a page begins to load: so once more from the start, the first time)
    ['ende', () => setTimeout(async () => {
      if (!sessionStorage.gang) { sessionStorage.gang = 1; return location.reload(); }
      if (sessionStorage.gang === '2') return fetch('/__an', { method: 'POST' });
      for (let k = 0; k < 200 && !(window.GGOHNENETZ && GGOHNENETZ.S.da); k++) await new Promise(f => setTimeout(f, 1500));
      if (!(window.GGOHNENETZ && GGOHNENETZ.S.da)) return;
      sessionStorage.gang = 2; await fetch('/__aus', { method: 'POST' }); location.reload();
    }, 9000), 1e9],
  ];
  setInterval(() => {
    n++;
    const an = !!(window.GG && GG.on), jetzt = performance.now();
    if (an && jetzt - seit > (i < 0 ? 0 : S[i][2])) { i++; seit = jetzt; try { S[i][1](); } catch (e) { F.push(S[i][0] + ': ' + e.message); } }
    const L = document.querySelector('#loading, .ladebild'), R = window.GAME && GAME.R;
    let s = {};
    try { s = { runde: +(sessionStorage.gang || 0), netz: window.GGOHNENETZ && GGOHNENETZ.S, ton: window.GAME && GAME.audio && GAME.audio.lager && GAME.audio.lager(), eng: window.NETZLEICHT && [NETZLEICHT.S.eng, NETZLEICHT.S.schlaf, NETZLEICHT.S.geholt], gg: an, schritt: i < 0 ? '' : S[i][0], seit: Math.round(jetzt - seit), bps: Math.round(bilder / 3), stufe: window.RENDER && RENDER.tier, pr: R && R.getPixelRatio(), geo: R && R.info.memory.geometries, tex: R && R.info.memory.textures, prog: R && R.info.programs.length, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, geraet: window.GERAET, netze: window.NETZLEICHT && Math.round(NETZLEICHT.S.mb), laedt: L && getComputedStyle(L).display !== 'none' ? L.innerText.slice(0, 90) : '', breit: document.documentElement.scrollWidth }; } catch (e) { s = { fehler: String(e) }; }
    bilder = 0;
    fetch('/__melde', { method: 'POST', body: JSON.stringify({ t: Math.round((jetzt - t0) / 1000), n, ...s, uhr2: window.__uhr && __uhr.bericht(), F }) }).catch(() => {});
  }, 3000);
})();
"""
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600' if self.path.split('?')[0].count('.') and not self.path.startswith(('/__', '/index.html', '/dateien.txt', '/sw.js')) else 'no-store'); super().end_headers()
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        if self.path == '/__melde':
            LOG.write(json.dumps({'uhr': round(time.time() - t0), 'ua': self.headers.get('User-Agent', '')[:140] if not LOG.tell() else '', **json.loads(b)}, ensure_ascii=False) + '\n'); LOG.flush()
        elif self.path == '/__aus': STILL[0] = time.time() + 900; print('still', round(time.time() - t0), flush=True)
        elif self.path == '/__an': STILL[0] = 0; print('wieder da', round(time.time() - t0), flush=True)
        self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers()
    def text(self, art, s):
        self.send_response(200); self.send_header('Content-Type', art + '; charset=utf-8'); self.send_header('Content-Length', str(len(s))); self.end_headers(); self.wfile.write(s)
    def do_GET(self):
        if time.time() < STILL[0]: self.close_connection = True; return # (no answer at all, as without a network)
        p = self.path.split('?')[0]
        seite = lambda: open(os.path.join(folder, 'index.html'), encoding='utf8').read().replace('</head>', '<script>' + GANG + '</script></head>', 1).encode()
        if p in ('/', '/index.html'): self.text('text/html', seite())
        elif p == '/dateien.txt' and os.path.exists(os.path.join(folder, 'dateien.txt')):
            # (the page is another one than the folder's: its ear)
            s = seite(); h = hashlib.sha1(b'blob %d\0' % len(s) + s).hexdigest()[:10]
            self.text('text/plain', ''.join(h + ' index.html\n' if l.endswith(' index.html\n') and l.count('/') == 0 else l for l in open(os.path.join(folder, 'dateien.txt'), encoding='utf8')).encode())
        else: super().do_GET()
http.server.ThreadingHTTPServer(('0.0.0.0', port), functools.partial(H, directory=folder)).serve_forever()

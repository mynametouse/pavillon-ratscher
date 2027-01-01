"""The page as Safari on an iPhone gets it, with an ear at its door (V60, .github/workflows/handy.yml).
    python tools/handy/server.py <port> <folder> <out>
Serves the folder; into index.html it puts one script that says every three seconds how far the page is (POST /__melde → <out>/melde.jsonl) and, once the garden stands, walks
through its areas – so that a browser nobody can steer from outside (Safari in the simulator) shows all of them. Pictures are taken from outside, tools/handy/simulator.sh.
Three rounds: the first visit, the second one, and – V62 – a third without a network: as soon as the garden lies on the phone (gg/gg_ohne_netz.js) the page asks for silence (/__aus) and opens
itself once more; from then on every connection but its reports is cut, until it has walked through everything again (/__an). Before: bash tools/site/wie_live.sh <folder>
V63: files may be kept for ten minutes, as GitHub says; and the sound is switched on, as the first tap of a visitor does (nobody taps in the simulator).
    python tools/handy/server.py <port> <folder> <out> planer[:beispiel|:eigen]
… the general planner instead (1.1.2027): every page of <folder>/planer/ gets the visitor of weg_planer.js; the server remembers how far he is, and writes <out>/fertig when he is through.
    python tools/handy/server.py <port> - <out> planer:tester <address of tools/erprobung/server.mjs>
… a tester on the test website: every page and every answer comes from there, only the visitor is put into the pages (and the policy that would forbid him is left out)."""
import hashlib, http.client, http.server, json, os, socketserver, sys, time, functools, urllib.parse
port, folder, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]; PLANER = (sys.argv[4:] or [''])[0].startswith('planer'); ZIEL = urllib.parse.urlsplit(sys.argv[5]) if len(sys.argv) > 5 else None
os.makedirs(out, exist_ok=True); t0 = time.time(); LOG = open(os.path.join(out, 'melde.jsonl'), 'a'); STILL = [0]; WEG = [{'i': 0, 'fort': 1}]
# (OHNE_FLICKEN=ja: a real Safari or Chrome, tools/handy/mac.sh and android.sh, gets the page without this patch for the simulator)
SIMULATOR = '' if os.environ.get('OHNE_FLICKEN') else """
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
"""
GANG = SIMULATOR + """
(() => {
  const F = [], t0 = performance.now(); let n = 0, bilder = 0, i = -1, seit = 0;
  addEventListener('error', e => F.length < 20 && F.push(String(e.message).slice(0, 300) + ' @' + String(e.filename).split('/').pop() + ':' + e.lineno));
  addEventListener('unhandledrejection', e => F.length < 20 && F.push('P ' + String((e.reason && (e.reason.stack || e.reason.message)) || e.reason).slice(0, 300)));
  const f = () => (bilder++, requestAnimationFrame(f)); requestAnimationFrame(f);
  // a finger, as well as a script can have one
  const zeiger = (t, x, y) => { const e = document.elementFromPoint(x, y) || document.body; e.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: t === 'pointermove' ? -1 : 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true, composed: true })); };
  window.tippe = (x, y) => { zeiger('pointerdown', x, y); setTimeout(() => { zeiger('pointerup', x, y); const e = document.elementFromPoint(x, y); e && e.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true, cancelable: true })); }, 60); };
  window.zieh = (x, y, x1, y1) => { zeiger('pointerdown', x, y); let k = 0; const t = setInterval(() => { k++; zeiger('pointermove', x + (x1 - x) * k / 12, y + (y1 - y) * k / 12); if (k === 12) { clearInterval(t); zeiger('pointerup', x1, y1); } }, 50); };
  const S = [
    ['einfuehrung', () => 0, 9000],
    ['garten', () => { window.GGEIN && GGEIN.zu(); window.GGNEU && GGNEU.zu(); GAME.audio.enable(true); }, 9000],
    ['bibliothek', () => GG.bibliothek.zeige('ideen'), 7000],
    ['plan', () => { document.querySelector('#ggbib [title*="inklappen"], #ggbib [aria-label*="zuklappen"]')?.click(); GG.ansicht('plan'); }, 7000],
    ['zufuss', () => GG.ansicht('fuss'), 9000],
    // (V65: a bench three metres ahead, tapped, taken, pulled aside with the finger, put down – gg/gg_zufuss.js)
    ['bank', () => { const P = GAME.P, a = P.yaw * Math.PI / 180; GAME.setView3(false); P.pitch = -14; const id = GBAU.add('gartenbank', P.x + Math.sin(a) * 3, P.y + Math.cos(a) * 3, { az: P.yaw + 180 }); GG.waehle(null); window.__bank = id && id.id ? id.id : id;
      setTimeout(() => { const i = GBAU.state.items.find(q => q.id === __bank), r = document.querySelector('#stage canvas').getBoundingClientRect(), v = new THREE.Vector3(i.x, (KERN.ground(i.x, i.y) || 0) + 0.4, -i.y).project(GAME.cam); tippe(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height); }, 2500); }, 11000],
    ['umstellen', () => { document.querySelector('.gg-zf-tafel [data-zf="nehmen"]')?.click(); setTimeout(() => zieh(250, 430, 320, 470), 1500); }, 11000],
    ['hinstellen', () => document.querySelector('.gg-zf-unten [data-zf="hin"]')?.click(), 8000],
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
    try { s = { zf: window.GGZUFUSS && [!!GGZUFUSS.S.hand, (document.querySelector('.gg-zf-tafel:not([hidden])') || {}).innerText, (document.querySelector('.gg-zf-zeile:not([hidden])') || {}).innerText, window.__bank && (i => i && [i.x, i.y])(GBAU.state.items.find(q => q.id === __bank))], runde: +(sessionStorage.gang || 0), netz: window.GGOHNENETZ && GGOHNENETZ.S, ton: window.GAME && GAME.audio && GAME.audio.lager && GAME.audio.lager(), eng: window.NETZLEICHT && [NETZLEICHT.S.eng, NETZLEICHT.S.schlaf, NETZLEICHT.S.geholt], gg: an, schritt: i < 0 ? '' : S[i][0], seit: Math.round(jetzt - seit), bps: Math.round(bilder / 3), stufe: window.RENDER && RENDER.tier, pr: R && R.getPixelRatio(), geo: R && R.info.memory.geometries, tex: R && R.info.memory.textures, prog: R && R.info.programs.length, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, geraet: window.GERAET, netze: window.NETZLEICHT && Math.round(NETZLEICHT.S.mb), laedt: L && getComputedStyle(L).display !== 'none' ? L.innerText.slice(0, 90) : '', breit: document.documentElement.scrollWidth }; } catch (e) { s = { fehler: String(e) }; }
    bilder = 0;
    fetch('/__melde', { method: 'POST', body: JSON.stringify({ t: Math.round((jetzt - t0) / 1000), n, ...s, F }) }).catch(() => {});
  }, 3000);
})();
"""
BESUCH = SIMULATOR + "window.GANG_TEIL = '%s';\n" % (sys.argv[4:] or [''])[0].partition(':')[2] + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'weg_planer.js'), encoding='utf8').read() if PLANER else ''
# (PROBE=tools/handy/zeichnet.js: no visitor, a question to the drawing instead)
if os.environ.get('PROBE'): BESUCH = SIMULATOR + open(os.environ['PROBE'], encoding='utf8').read()
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600' if self.path.split('?')[0].count('.') and not self.path.startswith(('/__', '/index.html', '/dateien.txt', '/sw.js')) else 'no-store'); super().end_headers()
    def dort(self, b=None):
        """the same question to the test website's own server, its answer from here; a page gets the visitor"""
        c = http.client.HTTPConnection(ZIEL.hostname, ZIEL.port, timeout=60); H = {k: v for k, v in self.headers.items() if k.lower() not in ('accept-encoding', 'connection')}
        c.request(self.command, self.path, b, H); r = c.getresponse(); d = r.read()
        if (r.getheader('content-type') or '').startswith('text/html') and not self.path.startswith('/planer/pinnwand'): d = d.replace(b'</head>', b'<script>' + BESUCH.replace('</script', '<\\/script').encode() + b'</script></head>', 1)
        http.server.BaseHTTPRequestHandler.send_response(self, r.status)
        for k, v in r.getheaders():
            if k.lower() not in ('content-length', 'transfer-encoding', 'connection', 'content-security-policy', 'date', 'server'): self.send_header(k, v)
        self.send_header('Content-Length', str(len(d))); http.server.BaseHTTPRequestHandler.end_headers(self); self.wfile.write(d); c.close()
    def do_DELETE(self): return self.dort(self.rfile.read(int(self.headers.get('Content-Length') or 0)))
    do_PUT = do_DELETE
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        if ZIEL and not self.path.startswith('/__'): return self.dort(b)
        if self.path == '/__melde':
            # (no picture a second or one: simulator.sh asks the process that draws what it is doing just then)
            z = os.path.join(out, 'steht')
            if json.loads(b).get('bps', 9) <= 1: open(z, 'w').close()
            elif os.path.exists(z): os.remove(z)
            LOG.write(json.dumps({'uhr': round(time.time() - t0), 'zeit': round(time.time()), 'ua': self.headers.get('User-Agent', '')[:140] if not LOG.tell() else '', **json.loads(b)}, ensure_ascii=False) + '\n'); LOG.flush()
        elif self.path == '/__gang': WEG[0] = json.loads(b)
        elif self.path == '/__fertig': open(os.path.join(out, 'fertig'), 'w').close()
        elif self.path == '/__aus': STILL[0] = time.time() + 900; print('still', round(time.time() - t0), flush=True)
        elif self.path == '/__an': STILL[0] = 0; print('wieder da', round(time.time() - t0), flush=True)
        self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers()
    def text(self, art, s):
        self.send_response(200); self.send_header('Content-Type', art + '; charset=utf-8'); self.send_header('Content-Length', str(len(s))); self.end_headers(); self.wfile.write(s)
    def do_GET(self):
        if time.time() < STILL[0]: self.close_connection = True; return # (no answer at all, as without a network)
        p = self.path.split('?')[0]
        if ZIEL: return self.text('application/json', json.dumps(WEG[0]).encode()) if p == '/__gang' else self.dort()
        if PLANER:
            q = p + 'index.html' if p.endswith('/') else p; f = os.path.join(folder, q.lstrip('/'))
            if p == '/__gang': return self.text('application/json', json.dumps(WEG[0]).encode())
            # (as the very first script, before the page's own: the guard of the stores looks after everything that comes behind it)
            if q.startswith('/planer/') and q.count('/') == 2 and q.endswith('.html') and os.path.exists(f): return self.text('text/html', open(f, encoding='utf8').read().replace('</head>', '<script>' + BESUCH.replace('</script', '<\\/script') + '</script></head>', 1).encode())
            return super().do_GET()
        seite = lambda: open(os.path.join(folder, 'index.html'), encoding='utf8').read().replace('</head>', '<script>' + GANG + '</script></head>', 1).encode()
        if p in ('/', '/index.html'): self.text('text/html', seite())
        elif p == '/dateien.txt' and os.path.exists(os.path.join(folder, 'dateien.txt')):
            # (the page is another one than the folder's: its ear)
            s = seite(); h = hashlib.sha1(b'blob %d\0' % len(s) + s).hexdigest()[:10]
            self.text('text/plain', ''.join(h + ' index.html\n' if l.endswith(' index.html\n') and l.count('/') == 0 else l for l in open(os.path.join(folder, 'dateien.txt'), encoding='utf8')).encode())
        else: super().do_GET()
class Server(http.server.ThreadingHTTPServer):
    # (the library asks the network for its own name here; a Mac then asks whether Python may look for devices, in a window over the browser)
    def server_bind(self):
        socketserver.TCPServer.server_bind(self); self.server_name, self.server_port = 'localhost', port
Server(('127.0.0.1' if os.environ.get('NUR_HIER') else '0.0.0.0', port), functools.partial(H, directory=folder if folder != '-' else '.')).serve_forever()

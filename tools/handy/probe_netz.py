"""Does the small picture model run in Safari on a phone, and with how much memory? (1.1.2027: „Ausschneiden geht in diesem Browser nicht“ in Apple's simulator.)
    python tools/handy/probe_netz.py <port> <out>        then open http://localhost:<port>/c.html?k=0 (simulator.sh); <out>/probe.jsonl: for every largest size of the runtime's memory (in pages of
64 kB) whether it starts, what it says if not, how long each of the three networks takes and how much memory there is after it. Needs viz3/node_modules (onnxruntime-web)."""
import http.server, json, os, sys, time
port, out = int(sys.argv[1]), sys.argv[2]; os.makedirs(out, exist_ok=True); t0 = time.time()
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'viz3'); ORT = os.path.join(R, 'node_modules', 'onnxruntime-web', 'dist'); BLICK = os.path.join(R, 'planer', 'blick')
SEITEN = [8192, 65536, 16384, 32768, 4096]
C = """<!doctype html><meta charset=utf8><meta name=viewport content="width=device-width"><title>C</title><h1>C</h1><script>
const k = +new URLSearchParams(location.search).get('k'), S = %s, E = { n: S[k], schritte: [] }, t0 = performance.now(), ms = () => Math.round(performance.now() - t0);
document.querySelector('h1').textContent = 'pages ' + S[k];
const sag = () => fetch('/log', { method: 'POST', body: JSON.stringify(E) });
const fertig = async w => { E.how = w; E.ms = ms(); await sag(); if (k + 1 < S.length) location.replace('c.html?k=' + (k + 1)); else fetch('/fertig', { method: 'POST' }); };
const W = new Worker('w.js?n=' + S[k], { type: 'module' }), uhr = setTimeout(() => fertig('no answer'), 90000);
W.onmessage = e => { if (e.data.fertig) { clearTimeout(uhr); fertig(e.data.fertig); } else E.schritte.push(e.data); };
W.onerror = e => { clearTimeout(uhr); fertig('worker: ' + (e.message || 'error')); };
</script>""" % json.dumps(SEITEN)
W = """import * as ort from '/ort/ort.wasm.min.mjs';
const n = new URL(self.location.href).searchParams.get('n'), t0 = performance.now(); let t = t0;
const sag = (was, mehr) => { const j = performance.now(); postMessage({ was, ms: Math.round(j - t), mb: self.MEM ? Math.round(self.MEM.buffer.byteLength / 1048576) : null, ...mehr }); t = j; };
ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; ort.env.logLevel = 'error'; ort.env.wasm.wasmPaths = new URL('/ort' + n + '/', self.location.href).href;
try {
  const L = await (await fetch('/blick/liste.json')).json(); sag('list', { da: Object.keys(L), sab: typeof SharedArrayBuffer, coi: self.crossOriginIsolated });
  for (const [was, form] of [['auge', N => [1, 3, N, N]], ['schere', N => [1, N, N, 4]], ['tiefe', N => [1, 3, N, N]]]) {
    const q = L[was]; let B = new Uint8Array(await (await fetch('/blick/' + q.datei)).arrayBuffer());
    if (q.gz) B = new Uint8Array(await new Response(new Blob([B]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const S = await ort.InferenceSession.create(B, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', extra: { session: { disable_quant_qdq: '1' } } }); sag(was + ' stands');
    for (const N of was === 'tiefe' ? [518] : [224, 256, 512]) { try { const d = form(N); await S.run({ [S.inputNames[0]]: new ort.Tensor('float32', new Float32Array(d.reduce((a, b) => a * b)), d) }); sag(was + ' looked', { N }); break; } catch (e) { self.letzter = String(e).slice(0, 160); } }
  }
  postMessage({ fertig: 'through' });
} catch (e) { postMessage({ fertig: 'error ' + String(e && e.stack || e).slice(0, 600) }); }
"""
ART = {'mjs': 'text/javascript', 'js': 'text/javascript', 'wasm': 'application/wasm', 'json': 'application/json', 'html': 'text/html; charset=utf-8'}
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def antwort(self, s, art='text/html; charset=utf-8', code=200):
        s = s if isinstance(s, bytes) else s.encode(); self.send_response(code); self.send_header('Content-Type', art); self.send_header('Content-Length', str(len(s))); self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(s)
    def do_GET(self):
        p = self.path.split('?')[0]; e = p.split('.')[-1]
        if p in ('/', '/c.html'): return self.antwort(C)
        if p == '/w.js': return self.antwort(W, ART['js'])
        d, _, f = p.strip('/').partition('/')
        if d.startswith('ort') and '/' not in f and os.path.exists(os.path.join(ORT, f)):
            b = open(os.path.join(ORT, f), 'rb').read()
            if f == 'ort-wasm-simd-threaded.mjs' and d != 'ort':
                a = b'new WebAssembly.Memory({initial:256,maximum:65536,shared:!0})'; assert b.count(a) == 1
                b = b.replace(a, b'(globalThis.MEM=new WebAssembly.Memory({initial:256,maximum:%s,shared:!0}))' % d[3:].encode())
            return self.antwort(b, ART.get(e, 'application/octet-stream'))
        if d == 'blick' and '/' not in f and os.path.exists(os.path.join(BLICK, f)): return self.antwort(open(os.path.join(BLICK, f), 'rb').read(), ART.get(e, 'application/octet-stream'))
        self.antwort('', code=404)
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length') or 0)).decode()
        if self.path == '/fertig': open(os.path.join(out, 'fertig'), 'w').close()
        else:
            z = json.dumps({'t': round(time.time() - t0), **json.loads(b)}); print(z, flush=True); open(os.path.join(out, 'probe.jsonl'), 'a').write(z + '\n')
        self.antwort('')
http.server.ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()

"""Does a page that is left while it writes into the browser's database keep the next one waiting? (1.1.2027: on an iPhone „Meine Gärten“ stayed white after the first garden.)
    python tools/handy/probe_idb.py <port> <out>        then open http://localhost:<port>/a.html?n=0 in Safari (simulator.sh); <out>/probe.jsonl says for every way of leaving how long the next
page waits for the database. Ways: 0 nothing running · 1 on pagehide a look, then a write, in transactions of their own (planer/laden.js sichere) · 2 on pagehide a write · 3 the same as 1, begun just
before leaving · 4 as 1, and the connection closed in pagehide · 5 a lock held (navigator.locks) · 6 as 1, with a lock held · 7 one transaction that looks and then writes, begun in pagehide"""
import http.server, json, os, sys, time
port, out = int(sys.argv[1]), sys.argv[2]; os.makedirs(out, exist_ok=True); t0 = time.time()
A = """<!doctype html><meta charset=utf8><title>A</title><h1>A</h1><script>
const n = +new URLSearchParams(location.search).get('n'), NAME = 'probe' + n;
const ruf = r => new Promise((ja, nein) => { r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
document.querySelector('h1').textContent = 'A ' + n;
(async () => {
  const o = indexedDB.open(NAME, 1); o.onupgradeneeded = () => o.result.createObjectStore('a', { keyPath: 'id' }); const db = await ruf(o);
  const schreib = v => new Promise(ja => { const t = db.transaction(['a'], 'readwrite'); t.oncomplete = ja; t.objectStore('a').put({ id: 1, v, viel: 'x'.repeat(200000) }); });
  const lies = () => ruf(db.transaction(['a'], 'readonly').objectStore('a').get(1));
  const kette = async () => { await lies(); await schreib(2); }, eine = async () => { const t = db.transaction(['a'], 'readwrite'), s = t.objectStore('a'); const p = await ruf(s.get(1)); await Promise.resolve(); s.put({ ...p, v: 3 }); };
  await schreib(1);
  if ([5, 6].includes(n)) navigator.locks.request('probe' + n, { mode: 'shared' }, () => new Promise(() => {}));
  addEventListener('pagehide', () => { if ([1, 4, 6].includes(n)) kette(); if (n === 2) schreib(4); if (n === 7) eine(); if (n === 4) db.close(); });
  setTimeout(() => { if (n === 3) kette(); location.href = 'b.html?n=' + n; }, 1500);
})();
</script>"""
B = """<!doctype html><meta charset=utf8><title>B</title><h1>B</h1><script>
const n = +new URLSearchParams(location.search).get('n'), NAME = 'probe' + n, t0 = performance.now(), E = { n }, ms = () => Math.round(performance.now() - t0);
document.querySelector('h1').textContent = 'B ' + n;
const sag = () => fetch('/log', { method: 'POST', body: JSON.stringify(E) });
(async () => {
  const uhr = new Promise(ja => setTimeout(ja, 9000, 'waits'));
  const weg = (async () => {
    const o = indexedDB.open(NAME, 1); o.onblocked = () => (E.blocked = ms()); const db = await new Promise((ja, nein) => { o.onsuccess = () => ja(o.result); o.onerror = () => nein(o.error); }); E.open = ms();
    const r = db.transaction(['a'], 'readonly').objectStore('a').getAll(); E.v = (await new Promise((ja, nein) => { r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); })).map(q => q.v); E.read = ms();
    await new Promise(ja => { const t = db.transaction(['a'], 'readwrite'); t.oncomplete = ja; t.objectStore('a').put({ id: 2, v: 9 }); }); E.write = ms(); return 'through';
  })().catch(e => 'error ' + e);
  E.how = await Promise.race([uhr, weg]); await sag();
  if (E.how === 'waits') { weg.then(async w => { E.how = 'later: ' + w; E.after = ms(); await sag(); }); await new Promise(f => setTimeout(f, 12000)); }
  if (n < 7) location.href = 'a.html?n=' + (n + 1); else fetch('/fertig', { method: 'POST' });
})();
</script>"""
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def antwort(self, s, art='text/html; charset=utf-8', code=200):
        s = s.encode(); self.send_response(code); self.send_header('Content-Type', art); self.send_header('Content-Length', str(len(s))); self.end_headers(); self.wfile.write(s)
    def do_GET(self):
        p = self.path.split('?')[0]; self.antwort(A if p in ('/', '/a.html') else B if p == '/b.html' else '', code=200 if p in ('/', '/a.html', '/b.html') else 404)
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length') or 0)).decode()
        if self.path == '/fertig': open(os.path.join(out, 'fertig'), 'w').close()
        else:
            z = json.dumps({'t': round(time.time() - t0), **json.loads(b)}); print(z, flush=True); open(os.path.join(out, 'probe.jsonl'), 'a').write(z + '\n')
        self.antwort('', code=200)
http.server.ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()

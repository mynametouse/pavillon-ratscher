# does a page find what an earlier page put into the browser's store (CacheStorage)? one engine, several ways to come back
import http.server, threading, functools, os, sys, tempfile, time
from playwright.sync_api import sync_playwright
d = tempfile.mkdtemp(); open(os.path.join(d, 'a.html'), 'w').write('<!doctype html><title>a</title><p>a')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 8791), functools.partial(H, directory=d)); threading.Thread(target=s.serve_forever, daemon=True).start()
U = 'http://127.0.0.1:8791/a.html'
PUT = "async n => { const c = await caches.open('x'), t = performance.now(); await c.put('dauer', new Response(new Uint8Array(n).fill(7))); return Math.round(performance.now() - t); }"
GET = "async () => { const t = performance.now(), k = await caches.keys(), c = await caches.open('x'), a = await c.match('dauer'), b = a && await a.arrayBuffer(); return [k, b ? b.byteLength : null, Math.round(performance.now() - t)]; }"
with sync_playwright() as p:
    for eng in sys.argv[1:]:
        B = getattr(p, eng); b = B.launch(); print(eng, b.version)
        for n in (100, 20_000_000):
            c = b.new_context(); g = c.new_page(); g.goto(U); print('  ', n, 'bytes: put', g.evaluate(PUT, n), 'ms'); print('     the same page', g.evaluate(GET))
            g.reload(); print('     the same page, loaded again', g.evaluate(GET))
            h = c.new_page(); h.goto(U); print('     a second page beside it', h.evaluate(GET)); h.close()
            g.close(); h = c.new_page(); h.goto(U); print('     a new page after the last one was closed', h.evaluate(GET)); c.close()
            c = b.new_context(); g = c.new_page(); g.goto(U); g.evaluate(PUT, n); w = c.new_page(); w.goto('about:blank'); g.close(); h = c.new_page(); h.goto(U); print('     … while an empty page stayed open', h.evaluate(GET)); c.close()
            c = b.new_context(); g = c.new_page(); g.goto(U); g.evaluate(PUT, n); w = c.new_page(); w.goto(U); g.close(); h = c.new_page(); h.goto(U); print('     … while another page of the same place stayed open', h.evaluate(GET)); c.close()
            c = b.new_context(); g = c.new_page(); g.goto(U); g.evaluate(PUT, n); g.goto('about:blank'); time.sleep(1); g.goto(U); print('     the same page after it was somewhere else', g.evaluate(GET)); c.close()
        b.close()
        q = tempfile.mkdtemp(); c = B.launch_persistent_context(q); g = c.new_page(); g.goto(U); g.evaluate(PUT, 20_000_000); g.close(); h = c.new_page(); h.goto(U); print('   a browser with a folder of its own: a new page after the last one', h.evaluate(GET)); c.close()
        c = B.launch_persistent_context(q); g = c.new_page(); g.goto(U); print('   … and after the browser was closed and opened again', g.evaluate(GET)); c.close()

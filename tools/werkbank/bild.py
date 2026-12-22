#!/usr/bin/env python3
"""Workbench of „Echt bauen“: bundles tools/werkbank/<seite>.js, opens it in Chrome (SwiftShader) and takes pictures.

  bash tools/browser_lock.sh python3 tools/werkbank/bild.py hand schrauben="HAND.griff('schrauben')" gehen="HAND.gehen()"
      → one picture per name=JavaScript in /tmp/werkbank/hand/<name>.png (what the JavaScript returns is printed as JSON; promises are awaited)

  --nach DIR     folder for the pictures            --gross 1600x1000   size of the page
  --port 8961    own port per agent                 --js                only run the JavaScript, no pictures
The figures, clips and models come from a finished build: $WB_SEITE, else /home/claude/probe/live/seite, else viz3/dist."""
import argparse, functools, http.server, json, os, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HIER))
ap = argparse.ArgumentParser()
ap.add_argument('seite')
ap.add_argument('bilder', nargs='*')
ap.add_argument('--nach')
ap.add_argument('--gross', default='1600x1000')
ap.add_argument('--port', type=int, default=8961)
ap.add_argument('--js', action='store_true')
a = ap.parse_args()
SEITE = next((p for p in (os.environ.get('WB_SEITE'), '/home/claude/probe/live/seite', os.path.join(ROOT, 'viz3', 'dist')) if p and os.path.isdir(os.path.join(p, 'chars'))), None)
if not SEITE:
    sys.exit('keine fertige Seite mit chars/ und models/ gefunden ($WB_SEITE)')
OUT = a.nach or os.path.join('/tmp/werkbank', a.seite)
BAU = os.path.join('/tmp/werkbank', '_bau_' + a.seite + '_' + str(a.port))
os.makedirs(OUT, exist_ok=True)
os.makedirs(BAU, exist_ok=True)
t0 = time.time()
r = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', os.path.join(HIER, a.seite + '.js'), '--bundle', '--format=esm', '--target=es2020',
                    '--sourcemap=inline', '--outfile=' + os.path.join(BAU, 'app.js'), '--log-level=warning'],
                   cwd=os.path.join(ROOT, 'viz3'), env=dict(os.environ, NODE_PATH=os.path.join(ROOT, 'viz3', 'node_modules')), capture_output=True, text=True)
if r.returncode:
    sys.exit(r.stderr)


class Q(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = path.split('?')[0].lstrip('/') or 'index.html'
        if p == 'app.js':
            return os.path.join(BAU, 'app.js')
        if p.startswith('css/'):  # the page's own style sheets (schau.js)
            return os.path.join(ROOT, 'viz3', 'shell', os.path.normpath(p))
        f = os.path.normpath(os.path.join(HIER, p))
        return f if f.startswith(HIER) and os.path.isfile(f) else os.path.normpath(os.path.join(SEITE, p))

    def log_message(self, *x):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', a.port), Q)
threading.Thread(target=srv.serve_forever, daemon=True).start()
B, H = (int(x) for x in a.gross.split('x'))
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
    pg = b.new_page(viewport={'width': B, 'height': H})
    log = []
    pg.on('console', lambda m: log.append(m.text))
    pg.on('pageerror', lambda e: log.append('FEHLER ' + str(e)))
    pg.goto('http://127.0.0.1:%d/index.html' % a.port)
    try:
        pg.wait_for_function('window.FERTIG===true', timeout=90000)
    except Exception as e:
        log.append('FEHLER ' + str(e)[:200])
    print('geladen nach %.1f s' % (time.time() - t0))
    for s in a.bilder:
        name, js = s.split('=', 1)
        t1 = time.time()
        try:
            w = pg.evaluate('async () => { const w = await (' + js + '); return w === undefined ? null : w }')
            print(name + ':', json.dumps(w, ensure_ascii=False))
            if not a.js:
                pg.screenshot(path=os.path.join(OUT, name + '.png'))
                print('  %s (%.1f s)' % (os.path.join(OUT, name + '.png'), time.time() - t1))
        except Exception as e:
            bad = 1
            print(name + ': FEHLER', str(e)[:600])
    b.close()
if log:
    print('\n'.join(log)[:4000])
sys.exit(1 if bad or any(z.startswith('FEHLER') for z in log) else 0)

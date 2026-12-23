# natur-fluss: what Direct3D's compiler makes of the page's shader programs (docs/features/natur-fluss.md) – only on Windows, .github/workflows/fluss-direct3d.yml.
#   python viz3/test/natur_direct3d.py <folder with this branch's page>
# Two pages, each in a real Chrome with a profile of its own: „live“ (the site as it is) and „jetzt“ (this branch; what its build did not change comes from the
# site). Each is opened twice – the second time shows whether the browser had kept the finished programs. From the load log: when the shaders began, when
# they were done, when the garden was there. Then every program is made once more by itself, its text marked so that no cache knows it: how many
# milliseconds it takes and what the compiler had to say. The pictures are drawn by the processor here – how long they take says nothing.
import sys, os, json, time, threading, http.server, urllib.request, urllib.error, urllib.parse, tempfile
from playwright.sync_api import sync_playwright
LIVE = 'https://mynametouse.github.io/pavillon-ratscher/'; SEITE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ''
OUT = os.path.abspath(os.path.join('out', 'natur_direct3d')); os.makedirs(OUT, exist_ok=True); LAGER = tempfile.mkdtemp()
OPT = dict(z.split('=', 1) for z in open(os.path.join('viz3', 'extra', 'natur-fluss', 'direct3d.txt'), encoding='utf-8').read().split('\n') if '=' in z and not z.startswith('#'))
QUERY = OPT.get('query', '?bauphase=0&lage=echt').strip()
ARGS = ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']
# the page must take the way it takes on the laptop, not the one for machines without a graphics card
KARTE = """(() => { for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!P) continue; const g = P.prototype.getParameter;
  P.prototype.getParameter = function (p) { if (p === 37446) { window.__karte = g.call(this, p); return 'ANGLE (Intel, Intel(R) Graphics (0x7D41) Direct3D11 vs_5_0 ps_5_0, D3D11)'; } return g.call(this, p); }; }
  try { localStorage.setItem('pav-tier', 'schnell'); } catch (e) {} })();"""


def server(port, ordner):
    """files of the folder first, everything else from the site (kept in a store: both pages and both visits get it equally fast)"""
    class H(http.server.BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def log_message(self, *a): pass

        def do_GET(self):
            p = self.path.split('?')[0].lstrip('/') or 'index.html'; f = os.path.join(ordner, *urllib.parse.unquote(p).split('/')) if ordner else ''
            if not (f and os.path.isfile(f)):
                f = os.path.join(LAGER, p.replace('/', '__').replace(':', '_')[-200:])
                if not os.path.exists(f):
                    try: d = urllib.request.urlopen(LIVE + p, timeout=60).read()
                    except urllib.error.HTTPError as e: self.send_response(e.code); self.send_header('Content-Length', '0'); self.end_headers(); return
                    except Exception: self.send_response(502); self.send_header('Content-Length', '0'); self.end_headers(); return
                    t = f + '.%d' % threading.get_ident(); open(t, 'wb').write(d)
                    try: os.replace(t, f)
                    except OSError: pass
            d = open(f, 'rb').read(); typ = {'html': 'text/html; charset=utf-8', 'js': 'text/javascript', 'mjs': 'text/javascript', 'json': 'application/json', 'webp': 'image/webp', 'jpg': 'image/jpeg', 'png': 'image/png', 'svg': 'image/svg+xml', 'wasm': 'application/wasm', 'css': 'text/css'}.get(p.rsplit('.', 1)[-1], 'application/octet-stream')
            von, bis, r = 0, len(d) - 1, self.headers.get('Range')
            if r and r.startswith('bytes='):
                a, _, b = r[6:].partition('-')
                if a: von = int(a); bis = min(bis, int(b)) if b else bis
            self.send_response(206 if r else 200); self.send_header('Content-Type', typ); self.send_header('Content-Length', str(bis - von + 1)); self.send_header('Accept-Ranges', 'bytes'); self.send_header('Cache-Control', 'max-age=3600')
            if r: self.send_header('Content-Range', f'bytes {von}-{bis}/{len(d)}')
            self.end_headers()
            try: self.wfile.write(d[von:bis + 1])
            except OSError: pass
        do_HEAD = do_GET
    s = http.server.ThreadingHTTPServer(('127.0.0.1', port), H); threading.Thread(target=s.serve_forever, daemon=True).start(); return s


START = """(() => { const L = window.LOADLOG || { steps: [] }, s = L.steps, t = re => { const x = s.find(q => re.test(q[1])); return x ? Math.round((L.t0 || 0) + x[0]) : null; }, letzter = re => { const x = s.filter(q => re.test(q[1])).pop(); return x ? Math.round((L.t0 || 0) + x[0]) : null; };
  return JSON.stringify({ aufbau: t(/^Aufbau 1\\//), shader: t(/Shader/), shaderEnde: letzter(/Shader/), texturen: t(/Texturen \\d+ von/), erstesBild: t(/erstes Bild/), fertig: t(/^fertig/), programme: GAME.R.info.programs.length, karte: window.__karte || '', parallel: !!GAME.R.getContext().getExtension('KHR_parallel_shader_compile'), kerne: navigator.hardwareConcurrency, fehler: (L.errs || []).slice(0, 4) }); })()"""
QUELLEN = """(() => { const gl = GAME.R.getContext(), D = gl.getExtension('WEBGL_debug_shaders'); window.__Q = GAME.R.info.programs.filter(p => p.program).map(p => { const S = gl.getAttachedShaders(p.program) || [], q = t => { const s = S.find(x => gl.getShaderParameter(x, gl.SHADER_TYPE) === t); return s ? gl.getShaderSource(s) : ''; };
    const f = S.find(x => gl.getShaderParameter(x, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER); let h = 0; try { h = D && f ? (D.getTranslatedShaderSource(f) || '').length : 0; } catch (e) {}
    return { n: p.name || '?', id: p.id, v: q(gl.VERTEX_SHADER), f: q(gl.FRAGMENT_SHADER), hlsl: h, log: String(gl.getProgramInfoLog(p.program) || '').slice(0, 4000) }; }).filter(x => x.v && x.f); return JSON.stringify(__Q.map(x => [x.n, x.id, x.v.length, x.f.length, x.hlsl, x.log])); })()"""
EINZELN = """(von, bis, marke) => { const c = window.__C || (window.__C = document.createElement('canvas').getContext('webgl2')), gl = c, R = []; const mach = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s + '\\n// ' + marke + '\\nfloat pav' + marke.replace(/\\W/g, '') + '( ) { return 1.0; }\\n'); gl.compileShader(x); return x; };
    for (const q of __Q.slice(von, bis)) { const p = gl.createProgram(), a = performance.now(), v = mach(gl.VERTEX_SHADER, q.v), f = mach(gl.FRAGMENT_SHADER, q.f); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); const ok = gl.getProgramParameter(p, gl.LINK_STATUS); const ms = performance.now() - a;
      R.push([q.id, Math.round(ms), ok ? '' : String(gl.getProgramInfoLog(p) || gl.getShaderInfoLog(f) || gl.getShaderInfoLog(v)).slice(0, 200)]); gl.deleteProgram(p); gl.deleteShader(v); gl.deleteShader(f); } return JSON.stringify(R); }"""


def auf(p, name, port, profil, extra=()):
    c = p.chromium.launch_persistent_context(profil, channel='chrome', headless=True, args=ARGS + list(extra), viewport={'width': 640, 'height': 360}); pg = c.pages[0] if c.pages else c.new_page(); pg.add_init_script(KARTE); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); t0 = time.time(); pg.goto(f'http://127.0.0.1:{port}/index.html{QUERY}', timeout=300000, wait_until='domcontentloaded')
    pg.wait_for_function('window.GAME && GAME.loaded && GAME.loaded()', timeout=900000, polling=500); s = json.loads(pg.evaluate(START)); s['sekunden'] = round(time.time() - t0, 1); s['seitenfehler'] = errs[:4]
    if s['shader'] and (s['texturen'] or s['erstesBild']): s['shader_ms'] = (s['texturen'] or s['erstesBild']) - s['shader']
    print(f"{name}: shaders {s.get('shader_ms')} ms (from {s['shader']} on), {s['programme']} programs, garden after {s['fertig']} ms · {s['karte']} · parallel {s['parallel']} · {s['kerne']} cores", flush=True); return c, pg, s


def karte(p):
    """which way to Direct3D this machine offers: its own (software) card, or ANGLE's switch for it"""
    for a in ('d3d11', 'd3d11-warp'):
        ARGS[1] = '--use-angle=' + a
        try:
            b = p.chromium.launch(channel='chrome', headless=True, args=ARGS); pg = b.new_page()
            k = pg.evaluate("(() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return 'kein WebGL2'; const d = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER)); })()"); v = b.version; b.close()
        except Exception as e: k, v = repr(e)[:200], '?'
        print(f'{a}: {k} (Chrome {v})', flush=True)
        if 'Direct3D11' in k: return k
    return ''


ERG = {}
SEITEN = [('live', 8961, ''), ('jetzt', 8962, SEITE)]
if OPT.get('nur'): SEITEN = [x for x in SEITEN if x[0] in OPT['nur'].split(',')]
with sync_playwright() as p:
    if not karte(p): print('FAIL no Direct3D on this machine'); sys.exit(1)
    for name, port, ordner in SEITEN:
        s = server(port, ordner); prof = tempfile.mkdtemp(); E = ERG[name] = {}
        try:
            c, pg, E['erster'] = auf(p, name + ', first visit', port, prof); Q = json.loads(pg.evaluate(QUELLEN)); E['programme'] = Q; print(f'   {len(Q)} programs with their text', flush=True)
            Z = []; marke = 'm%d' % int(time.time())
            for i in range(0, len(Q), 4):
                Z += json.loads(pg.evaluate(f'({EINZELN})({i}, {i + 4}, {json.dumps(marke)})'))
            E['einzeln'] = Z; ms = {z[0]: z[1] for z in Z}; schlecht = [z for z in Z if z[2]]
            hin = {k: sum(1 for q in Q if k in q[5]) for k in ('X3595', 'X3570', 'X4000', 'X3557', 'X3571', 'X4121')}
            print(f"   one by one: {sum(ms.values()) / 1000:.1f} s for {len(ms)} programs, the slowest: " + ', '.join(f"{q[0] or q[1]} {ms.get(q[1])}" for q in sorted(Q, key=lambda q: -ms.get(q[1], 0))[:12]), flush=True)
            print(f'   the compiler said: {hin}; HLSL {sum(q[4] for q in Q) / 1e6:.1f} million characters; not linked: {len(schlecht)} {schlecht[:2]}', flush=True)
            c.close(); c, pg, E['zweiter'] = auf(p, name + ', second visit', port, prof); c.close()
            if OPT.get('speicher'):
                prof2 = tempfile.mkdtemp(); x = ['--gpu-program-cache-size-kb=' + OPT['speicher']]
                c, pg, E['gross1'] = auf(p, name + f", first visit, {OPT['speicher']} kB for finished programs", port, prof2, x); c.close(); c, pg, E['gross2'] = auf(p, name + ', second visit with that', port, prof2, x); c.close()
        except Exception as e:
            print('FAIL', name, repr(e)[:600], flush=True); E['fehler'] = repr(e)[:600]
        finally: s.shutdown()
        json.dump(ERG, open(os.path.join(OUT, 'direct3d.json'), 'w'), indent=0)
if 'live' in ERG and 'jetzt' in ERG and 'einzeln' in ERG['live'] and 'einzeln' in ERG['jetzt']:
    a, b = (sum(z[1] for z in ERG[k]['einzeln']) / 1000 for k in ('live', 'jetzt')); print(f'\nall programs one by one: live {a:.1f} s, now {b:.1f} s ({(b / a - 1) * 100:+.0f} %)')
sys.exit(1 if any('fehler' in E for E in ERG.values()) else 0)

"""programme.py <folder> [garden …]: writes <folder>/programme.json, the drawing programs a garden needs, for the planner's first page (viz3/planer/programme_vor.js, docs/planer/tempo.md).

<folder> is what viz3/planer/bauen.sh has written (…/planer); pictures and models are taken from the folder above it, what is not there from the website. Some gardens with different houses,
ground and water are opened in a browser that counts as an office laptop (tempo_zaehler.js: nothing is drawn, the programs are made beside the page). What they ask for until a moment after
their first picture is written down letter for letter: first what the first picture waits for, the longest text first, then the small ones, then what every garden asks for a little later.
A list that does not fit any more harms nobody: the garden makes its programs itself, as without it. Needs playwright with Chromium; about a minute."""
import sys, os, json, gzip, re, time, threading, http.server, mimetypes, urllib.parse, urllib.request
HIER = os.path.dirname(os.path.abspath(__file__)); WEB = 'https://mynametouse.github.io/pavillon-ratscher/'
GAERTEN = ['hang', 'eben', 'l-form']
lies = lambda p: open(p, encoding='utf8').read()
# who asks for a program, with which texts and places of its attributes, and for which extensions before the first one
HORCHER = """(() => { const P = WebGL2RenderingContext.prototype, T = new WeakMap(), Q = new WeakMap(), K = (window.__PROGRAMME = { L: [], E: null, da: 0 }), E = new WeakMap(), alt = {};
  const von = p => { if (!Q.has(p)) Q.set(p, { b: [] }); return Q.get(p); }, um = (n, f) => { alt[n] = P[n]; P[n] = function (...a) { return f.call(this, () => alt[n].apply(this, a), ...a); }; };
  um('getExtension', function (tu, n) { const L = E.get(this) || []; if (!L.includes(n)) L.push(n); E.set(this, L); return tu(); });
  um('createShader', function (tu, art) { const s = tu(); T.set(s, { art }); return s; }); um('shaderSource', (tu, s, t) => { T.get(s).t = t; return tu(); });
  um('attachShader', function (tu, p, s) { const { art, t } = T.get(s); von(p)[art === this.VERTEX_SHADER ? 'v' : 'f'] = t; return tu(); }); um('bindAttribLocation', (tu, p, i, n) => { von(p).b.push([i, n]); return tu(); });
  um('linkProgram', function (tu, p) { const q = von(p); K.E ||= [...(E.get(this) || [])]; K.L.push({ v: q.v, f: q.f, b: q.b, vor: !K.da }); return tu(); });
  let L; Object.defineProperty(window, 'PAV_LOADED', { configurable: true, get: () => L, set: v => { if (v && !K.da) K.da = performance.now(); L = v; } });
  try { localStorage.setItem('gp-willkommen', '1'); } catch (e) {} })();"""
# what the first picture waits for (render/render.js: everything that fills a part of it worth the name)
NOETIG = """() => { const R = GAME.R, gl = R.getContext(), N = new Set(); for (const [, m, , a] of LADESHADER.sicht(() => GAME.shot()).values()) { const p = R.properties.get(m).currentProgram;
  if (p && a > PROGRAMME.GROSS) N.add(gl.getShaderSource(p.vertexShader) + '\\0' + gl.getShaderSource(p.fragmentShader)); } return [...N]; }"""


def server(ordner):
    """the finished folder as …/planer/, beside it the website's files: from the folder above, else from the website itself"""
    oben = os.path.dirname(os.path.abspath(ordner)); geholt = {}
    class H(http.server.BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'
        def log_message(self, *a): pass
        def do_GET(self):
            p = os.path.normpath(urllib.parse.unquote(self.path.split('?')[0]).lstrip('/')); d, wie = None, 200
            f = os.path.join(os.path.abspath(ordner), p[7:]) if p.startswith('planer/') else os.path.join(oben, p)
            if p.startswith('..'): wie = 404
            elif os.path.isfile(f):
                with open(f, 'rb') as g: d = g.read()
            elif p.startswith('planer/'): wie = 404
            else:
                if p not in geholt:
                    try: geholt[p] = urllib.request.urlopen(WEB + urllib.parse.quote(p.replace(os.sep, '/')), timeout=60).read()
                    except Exception: geholt[p] = None
                d = geholt[p]; wie = 200 if d is not None else 404
            try:
                self.send_response(wie); self.send_header('Content-Type', mimetypes.guess_type(p)[0] or 'application/octet-stream'); self.send_header('Content-Length', str(len(d or b''))); self.end_headers(); self.wfile.write(d or b'')
            except OSError: pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, s.server_address[1]


def sammle(b, port, garten, karte=None, fenster=(1280, 631), dpr=1.5, vor='', dann=None, wirt='127.0.0.1'):
    """the programs one garden asks for: [(vertex text, fragment text, places of the attributes)] in their order, which of them its first picture waits for, which came before it; the extensions"""
    ctx = b.new_context(viewport=dict(width=fenster[0], height=fenster[1]), device_scale_factor=dpr); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.add_init_script('window.TEMPO_OPT = %s;\n' % json.dumps(dict(leer=True, programmMs=150) | (dict(karte=karte) if karte else {})) + lies(os.path.join(HIER, 'tempo_zaehler.js'))); pg.add_init_script(HORCHER + vor)
    pg.goto(f'http://{wirt}:{port}/planer/garten.html?beispiel={garten}&novoegel', wait_until='commit', timeout=120000); pg.wait_for_function('window.PAV_LOADED', timeout=90000, polling=100)
    noetig = set(pg.evaluate(NOETIG)); pg.wait_for_function('!(PROGRAMME.S.rest > 0 || PROGRAMME.S.offen > 0)', timeout=60000, polling=200); pg.wait_for_timeout(1500); K = pg.evaluate('__PROGRAMME'); dann and dann(pg); ctx.close()
    if errs: print('   page errors:', errs[:3], file=sys.stderr)
    L = {}
    for x in K['L']: L.setdefault((x['v'], x['f'], json.dumps(x['b'])), x['vor'])
    return L, {k for k in L if k[0] + '\0' + k[1] in noetig}, K['E']


def packe(P, mind=4):
    """every line once: a text is made of pieces of the rows before it, [from, how many, …]; a piece shorter than `mind` rows is written anew"""
    z, wo = [], {}
    def stuecke(text):
        T, aus, i, neu = text.split('\n'), [], 0, None
        def dazu(s, n):
            if aus and aus[-2] + aus[-1] == s: aus[-1] += n
            else: aus.extend((s, n))
        while i < len(T):
            bs, bn = 0, 0
            for s in wo.get(T[i], [])[:400]:
                n = 0
                while i + n < len(T) and s + n < len(z) and z[s + n] == T[i + n]: n += 1
                if n > bn: bs, bn = s, n
            if bn >= mind or (bn and i + bn == len(T)): dazu(bs, bn); i += bn; continue
            wo.setdefault(T[i], []).append(len(z)); z.append(T[i]); dazu(len(z) - 1, 1); i += 1
        return aus
    return dict(z=z, p=[[stuecke(v), stuecke(f), b] for v, f, b in P]) | dict(z=z)


def entpacke(J):
    t = lambda a: '\n'.join(q for i in range(0, len(a), 2) for q in J['z'][a[i]:a[i] + a[i + 1]])
    return [[t(v), t(f), b] for v, f, b in J['p']]


def starte(p):
    """Playwright's Chromium, else the Chrome this computer has (GitHub's machines do: nothing to fetch)"""
    a = ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
    return p.chromium.launch(args=a) if os.path.exists(p.chromium.executable_path) else p.chromium.launch(args=a, channel='chrome')


def main(ordner, gaerten):
    from playwright.sync_api import sync_playwright
    if not os.path.exists(os.path.join(ordner, 'garten.html')): raise SystemExit(f'programme: no garten.html in {ordner} (bauen.sh makes it only beside the website\'s page)')
    t0 = time.time(); s, port = server(ordner); S = []; E = []
    with sync_playwright() as p:
        b = starte(p)
        for g in gaerten:
            L, N, e = sammle(b, port, g); S.append((L, N)); E = e or E
            print(f'   {g}: {len(L)} programs, {sum(len(k[1]) > 60000 for k in L)} of them large, {len(N)} for the first picture · {time.time() - t0:.0f} s', flush=True)
        b.close()
    s.shutdown(); alle = {}
    for L, N in S:
        for k, vor in L.items(): q = alle.setdefault(k, [0, 0, 0]); q[0] += 1; q[1] += k in N; q[2] += vor
    gross = lambda k: len(k[1]) > 60000
    # what every first picture waits for, what some do; small ones asked for before it; what comes a moment later in every garden
    stufe = lambda k, q: 0 if gross(k) and q[1] == len(S) else 1 if gross(k) and q[1] else 2 if not gross(k) and q[2] else 3 if q[0] == len(S) else 9
    P = sorted((stufe(k, q), -len(k[1]), i, k) for i, (k, q) in enumerate(alle.items())); P = [x for x in P if x[0] < 9]
    J = dict(js=next((f for f in sorted(os.listdir(ordner)) if re.fullmatch(r'garten-\w+\.js', f)), ''), e=E, **packe([(k[0], k[1], json.loads(k[2])) for *_, k in P]))
    if [tuple(x[:2]) for x in entpacke(J)] != [x[3][:2] for x in P]: raise SystemExit('programme: a text does not come back as it was')
    t = json.dumps(J, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(ordner, 'programme.json'), 'w', encoding='utf8') as g: g.write(t)
    print(f"programme.json: {len(P)} programs ({[sum(x[0] == n for x in P) for n in range(4)]}), {len(t) // 1024} kB, on the way {len(gzip.compress(t.encode(), 6)) // 1024} kB · {time.time() - t0:.0f} s")


if __name__ == '__main__':
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2:] or GAERTEN)

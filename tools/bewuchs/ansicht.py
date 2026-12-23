#!/usr/bin/env python3
"""natur-stauden: a look at the wild plants of lawn and meadow without a browser – and a check that their shaders compile.

    python3 tools/bewuchs/ansicht.py out/wiese                    # out/wiese_rasen.png, _wiese.png, _knie.png (about 20 s)
    python3 tools/bewuchs/ansicht.py out/wiese --tag 200          # another day of the year
    python3 tools/bewuchs/ansicht.py out/wiese --blatt /tmp/neu   # with another flower sheet (blumen.png, blumen.json from pflanzen/atlas.py)
    python3 tools/bewuchs/ansicht.py --pruefen                    # only compile and link: exit code 1 and the compiler's words if not

The page's own vertex shaders, tables and textures (ansicht.mjs takes them out of the modules), drawn by the system's Mesa into a picture: a flat test site, west a lawn, east
a hay meadow, north a hem, a slab with its clear rim in the lawn. The light is a plain sun and sky with the page's tone mapping, no shadows and no surroundings: for shapes,
sizes, colours against each other and density. How it looks in the garden only the page shows (viz3/test/natur_wild.py). Needs libEGL and libGLESv2 (Mesa), numpy, Pillow.
"""
import ctypes as C, glob, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HIER, '..', '..'))
W, H, SS = 1280, 760, 2
SICHTEN = [['rasen', -6, -1, 1.6, 20, -20, 60], ['wiese', 6, -6, 1.6, 10, -12, 60], ['knie', 3, -4, 0.8, 0, -8, 55]]  # name, x, y, eye, compass, up, field of view
SONNE = np.array([0.42, 0.78, 0.46]); SONNE = SONNE / np.linalg.norm(SONNE)
KOPF = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n'
LICHT = '''uniform vec3 uS; vec3 licht( vec3 c, vec3 n ) { float nl = max( dot( n, uS ), 0.0 );
  return c * ( vec3( 1.0, 0.93, 0.8 ) * 2.35 * nl + mix( vec3( 0.30, 0.34, 0.24 ), vec3( 0.52, 0.62, 0.78 ), 0.5 + 0.5 * n.y ) * 0.95 ); }
'''
HALM = KOPF + 'in vec3 vBwC; in vec3 vNormal; uniform mat4 viewMatrix; out vec4 o;\n' + LICHT + 'void main() { o = vec4( licht( vBwC, normalize( vNormal * mat3( viewMatrix ) ) ), 1.0 ); }'
BLUME = KOPF + 'in vec2 vMapUv; in vec4 vFlTint; uniform sampler2D map; out vec4 o;\n' + LICHT + '''void main() { vec4 t = texture( map, vMapUv ); if ( t.a < 0.5 ) discard;
  vec3 c = t.rgb * vFlTint.rgb; c *= min( 1.0, 0.62 / max( 0.001, max( c.r, max( c.g, c.b ) ) ) ); o = vec4( licht( c, vec3( 0.0, 1.0, 0.0 ) ), 1.0 ); }'''
BODEN_V = KOPF + '''uniform mat4 uVP; uniform vec3 uC; out vec2 q;
void main() { vec2 p = vec2( gl_VertexID & 1, gl_VertexID >> 1 ) * 400.0 - 200.0 + uC.xz; q = vec2( p.x, - p.y ); gl_Position = uVP * vec4( p.x, 0.0, p.y, 1.0 ); }'''
BODEN_F = KOPF + 'in vec2 q; out vec4 o;\n' + LICHT + '''BODENGLSL
void main() { vec3 z, n; vec3 c = boTon( q, boKarte( q ), z, n );
  if ( q.x > 0.0 ) c = mix( vec3( 0.075, 0.095, 0.022 ), vec3( 0.12, 0.13, 0.035 ), n.y );
  if ( q.x > -4.0 && q.x < -1.0 && q.y > 5.0 && q.y < 8.0 ) c = vec3( 0.36, 0.33, 0.28 );
  o = vec4( licht( c * ( 0.75 + 0.5 * n.z ), vec3( 0.0, 1.0, 0.0 ) ), 1.0 ); }'''


class Gl:
    """GLES 3 in memory: no window, no browser, on the processor"""

    def __init__(self):
        os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE', '1')
        e, g = C.CDLL('libEGL.so.1'), C.CDLL('libGLESv2.so.2'); P = C.c_void_p
        e.eglGetPlatformDisplay.restype = e.eglCreateContext.restype = P; e.eglGetPlatformDisplay.argtypes = [C.c_uint, P, P]
        e.eglInitialize.argtypes = [P, P, P]; e.eglChooseConfig.argtypes = [P, P, P, C.c_int, P]; e.eglCreateContext.argtypes = e.eglMakeCurrent.argtypes = [P] * 4
        d = e.eglGetPlatformDisplay(0x31DD, None, None); a, b, n, cfg = C.c_int(), C.c_int(), C.c_int(), P()
        if not e.eglInitialize(d, C.byref(a), C.byref(b)): raise SystemExit('Mesa ohne Fenster (EGL surfaceless) geht hier nicht')
        e.eglBindAPI(0x30A0); e.eglChooseConfig(d, (C.c_int * 5)(0x3033, 1, 0x3040, 0x40, 0x3038), C.byref(cfg), 1, C.byref(n))
        c = e.eglCreateContext(d, cfg if n.value else None, None, (C.c_int * 3)(0x3098, 3, 0x3038))
        if not c or not e.eglMakeCurrent(d, None, None, c): raise SystemExit('kein GLES-3-Kontext')
        g.glGetUniformLocation.argtypes = g.glGetAttribLocation.argtypes = [C.c_uint, C.c_char_p]; g.glVertexAttribPointer.argtypes = [C.c_uint, C.c_int, C.c_uint, C.c_ubyte, C.c_int, P]
        g.glDrawElementsInstanced.argtypes = [C.c_uint, C.c_int, C.c_uint, P, C.c_int]; g.glBufferData.argtypes = [C.c_uint, C.c_ssize_t, P, C.c_uint]
        g.glTexImage2D.argtypes = [C.c_uint] + [C.c_int] * 5 + [C.c_uint, C.c_uint, P]; g.glClearColor.argtypes = [C.c_float] * 4
        self.g = g; self.fehler = []

    def programm(self, name, v, f):
        g, p, gut = self.g, self.g.glCreateProgram(), C.c_int()
        for art, text in ((0x8B31, v), (0x8B30, f)):
            s = g.glCreateShader(art); q = C.c_char_p(text.encode()); g.glShaderSource(s, 1, C.byref(q), None); g.glCompileShader(s); g.glGetShaderiv(s, 0x8B81, C.byref(gut)); g.glAttachShader(p, s)
            if not gut.value: b = C.create_string_buffer(4000); g.glGetShaderInfoLog(s, 4000, None, b); self.fehler.append(f'{name} ({"vert" if art == 0x8B31 else "frag"}): {b.value.decode()[:420]}')
        g.glLinkProgram(p); g.glGetProgramiv(p, 0x8B82, C.byref(gut))
        if not gut.value: b = C.create_string_buffer(4000); g.glGetProgramInfoLog(p, 4000, None, b); self.fehler.append(f'{name} (link): {b.value.decode()[:420]}')
        return p

    def bild(self, w, h, intern, fmt, typ, daten, weich=False, stufen=False):
        g, t = self.g, C.c_uint(); g.glGenTextures(1, C.byref(t)); g.glBindTexture(0x0DE1, t); g.glPixelStorei(0x0CF5, 1)
        g.glTexImage2D(0x0DE1, 0, intern, w, h, 0, fmt, typ, daten.ctypes.data_as(C.c_void_p) if daten is not None else None)
        if stufen: g.glGenerateMipmap(0x0DE1)
        g.glTexParameteri(0x0DE1, 0x2801, 0x2703 if stufen else 0x2601 if weich else 0x2600); g.glTexParameteri(0x0DE1, 0x2800, 0x2601 if weich or stufen else 0x2600)
        for q in (0x2802, 0x2803): g.glTexParameteri(0x0DE1, q, 0x812F)
        return t.value

    def setze(self, p, name, v):
        g, l = self.g, self.g.glGetUniformLocation(p, name.encode())
        if l < 0 or v is None: return
        if isinstance(v, (bool, int, float)): g.glUniform1f(l, C.c_float(float(v))); return
        f = np.array(v, np.float32); z = f.ctypes.data_as(C.c_void_p)
        if f.ndim == 2: getattr(g, f'glUniform{f.shape[1]}fv')(l, f.shape[0], z)
        elif f.size == 16: g.glUniformMatrix4fv(l, 1, 0, z)
        elif f.size == 9: g.glUniformMatrix3fv(l, 1, 0, z)
        else: getattr(g, f'glUniform{f.size}fv')(l, 1, z)

    def puffer(self, ziel, d):
        b = C.c_uint(); self.g.glGenBuffers(1, C.byref(b)); self.g.glBindBuffer(ziel, b); self.g.glBufferData(ziel, d.nbytes, d.ctypes.data_as(C.c_void_p), 0x88E4)

    def netz(self):
        a = C.c_uint(); self.g.glGenVertexArrays(1, C.byref(a)); self.g.glBindVertexArray(a)


def agx(c):
    """three.js' AgXToneMapping (the page's), then sRGB"""
    a = np.array([[0.6274, 0.3293, 0.0433], [0.0691, 0.9195, 0.0113], [0.0164, 0.0880, 0.8956]]); b = np.array([[0.856627153315983, 0.0951212405381588, 0.0482516061458583], [0.137318972929847, 0.761241990602591, 0.101439036467562], [0.11189821299995, 0.0767994186031903, 0.811302368396859]])
    o = np.array([[1.1271005818144368, -0.11060664309660323, -0.016493938717834573], [-0.1413297634984383, 1.157823702216272, -0.016493938717834257], [-0.14132976349843826, -0.11060664309660294, 1.2519364065950405]]); z = np.array([[1.6605, -0.5876, -0.0728], [-0.1246, 1.1329, -0.0083], [-0.0182, -0.1006, 1.1187]])
    c = ((np.log2(np.maximum(c @ a.T @ b.T, 1e-10)) + 12.47393) / 16.500069).clip(0, 1); q = c * c; r = q * q
    c = 15.5 * r * q - 40.14 * r * c + 31.96 * r - 6.868 * q * c + 0.4298 * q + 0.1191 * c - 0.00232
    c = ((np.maximum(c @ o.T, 0) ** 2.2) @ z.T).clip(0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def blatt(ordner):
    """the flower sheet as the page puts it together (bw_blume.js): wild flowers, below them the beds' plants and the crops at half the size"""
    D = os.path.join(ROOT, 'viz3', 'extra'); a = Image.open(os.path.join(ordner, 'blumen.png')).convert('RGBA'); w = a.width; S = Image.new('RGBA', (w, w * 3 // 2)); S.paste(a, (0, 0))
    for i, f in enumerate(('beete', 'acker')):
        L = glob.glob(f'{D}/*/dist/bewuchs/{f}.png')
        if L: S.paste(Image.open(L[0]).convert('RGBA').resize((w // 2, w // 2)), (i * w // 2, w))
    return np.asarray(S.transpose(Image.FLIP_TOP_BOTTOM)).copy()


def main(argv):
    wert = lambda n, d: argv[argv.index(n) + 1] if n in argv else d
    pruefen, tag, neu = '--pruefen' in argv, int(wert('--tag', 160)), wert('--blatt', os.path.join(ROOT, 'viz3', 'extra', 'natur-stauden', 'dist', 'bewuchs'))
    aus = next((a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or argv[i - 1] not in ('--tag', '--blatt'))), 'out/wiese')
    with tempfile.TemporaryDirectory() as T:
        r = subprocess.run(['node', '--no-warnings', os.path.join(HIER, 'ansicht.mjs'), T, json.dumps({'doy': tag, 'tier': 'mittel', 'sichten': SICHTEN[:1] if pruefen else SICHTEN}), neu], capture_output=True, text=True)
        if r.returncode: print(r.stderr[-1500:]); return 1
        lies = lambda f: open(os.path.join(T, f), encoding='utf8').read()
        G = Gl(); g = G.g; namen = sorted(os.path.basename(f)[:-5] for f in glob.glob(T + '/*.vert'))
        for n in namen: G.programm(n, lies(n + '.vert'), lies(n + '.frag'))
        for f in G.fehler: print('FEHLER', f)
        print(len(namen), 'Programme übersetzt und verbunden' if not G.fehler else 'Programme, mit Fehlern:', '' if not G.fehler else len(G.fehler))
        if pruefen or G.fehler: return 1 if G.fehler else 0
        px = blatt(neu); ATLAS = G.bild(px.shape[1], px.shape[0], 0x8C43, 0x1908, 0x1401, px, stufen=True); PR, TX = {}, {}
        fb, rb = C.c_uint(), C.c_uint(); g.glGenFramebuffers(1, C.byref(fb)); g.glBindFramebuffer(0x8D40, fb); ziel = G.bild(W * SS, H * SS, 0x881A, 0x1908, 0x1406, None)
        g.glFramebufferTexture2D(0x8D40, 0x8CE0, 0x0DE1, ziel, 0); g.glGenRenderbuffers(1, C.byref(rb)); g.glBindRenderbuffer(0x8D41, rb)
        g.glRenderbufferStorage(0x8D41, 0x8CAC, W * SS, H * SS); g.glFramebufferRenderbuffer(0x8D40, 0x8D00, 0x8D41, rb)

        def daten(k):
            if k['f'] not in TX:
                n, f32 = int(k['kan']), k['art'].startswith('Float'); d = np.fromfile(os.path.join(T, k['f']), np.float32 if f32 else np.uint8)
                TX[k['f']] = G.bild(k['w'], k['h'], ({4: 0x8814, 1: 0x822E, 2: 0x8230} if f32 else {4: 0x8058, 1: 0x8229, 2: 0x822B})[n], {4: 0x1908, 1: 0x1903, 2: 0x8227}[n], 0x1406 if f32 else 0x1401, d, weich=k['lin'] and not f32)
            return TX[k['f']]
        binde = lambda p, name, t, u: (g.glActiveTexture(0x84C0 + u), g.glBindTexture(0x0DE1, t), g.glUniform1i(g.glGetUniformLocation(p, name), u))
        for name, *_ in SICHTEN:
            V = json.loads(lies(name + '.json')); sicht, proj = (np.array(V[k], np.float32).reshape(4, 4).T for k in ('view', 'proj')); S = SONNE.tolist()
            g.glViewport(0, 0, W * SS, H * SS); g.glClearColor(0.62, 0.78, 1.0, 1.0); g.glClear(0x4100); g.glEnable(0x0B71); g.glDisable(0x0B44); G.netz()
            p = PR.setdefault('boden', PR.get('boden') or G.programm('boden', BODEN_V, BODEN_F.replace('BODENGLSL', V['boden']))); g.glUseProgram(p); N0 = V['netze'][0]
            for k, v in (('uVP', (proj @ sicht).T.flatten().tolist()), ('uC', V['cam']), ('uS', S), ('uBoB', N0['uni']['uBoB']), ('uBoJ', N0['uni']['uBoJ'])): G.setze(p, k, v)
            binde(p, b'uBoT', daten(N0['tex']['uBoT']), 0); g.glDrawArrays(5, 0, 4)
            for N in V['netze']:
                blume = 'blumen' in N['name']; key = 'bewuchs-blumen-nah' if blume else 'bewuchs-dicht'; p = PR.get(key) or G.programm(key, lies(key + '.vert'), BLUME if blume else HALM); PR[key] = p; g.glUseProgram(p); G.netz()
                for k, (f, n, je) in N['att'].items():
                    l = g.glGetAttribLocation(p, k.encode())
                    if l >= 0: G.puffer(0x8892, np.fromfile(os.path.join(T, f), np.float32)); g.glEnableVertexAttribArray(l); g.glVertexAttribPointer(l, n, 0x1406, 0, 0, None); g.glVertexAttribDivisor(l, je)
                G.puffer(0x8893, np.fromfile(os.path.join(T, N['idx'][0]), np.uint32)); E4, E3 = np.eye(4).flatten().tolist(), np.eye(3).flatten().tolist()
                for k, v in {**N['uni'], 'modelMatrix': E4, 'viewMatrix': V['view'], 'modelViewMatrix': V['view'], 'projectionMatrix': V['proj'], 'normalMatrix': sicht[:3, :3].T.flatten().tolist(), 'mapTransform': E3, 'cameraPosition': V['cam'], 'uS': S}.items(): G.setze(p, k, v)
                L = [(k.encode(), daten(t)) for k, t in N['tex'].items() if not t.get('atlas') and g.glGetUniformLocation(p, k.encode()) >= 0] + ([(b'map', ATLAS)] if blume else [])
                for u, (k, t) in enumerate(L): binde(p, k, t, u)
                g.glDrawElementsInstanced(4, N['idx'][1], 0x1405, None, N['n'])
            b = np.zeros((H * SS, W * SS, 4), np.float32); g.glReadPixels(0, 0, W * SS, H * SS, 0x1908, 0x1406, b.ctypes.data_as(C.c_void_p))
            c = agx(b[::-1, :, :3].astype(np.float64)).reshape(H, SS, W, SS, 3).mean((1, 3)); f = f'{aus}_{name}.png'; os.makedirs(os.path.dirname(os.path.abspath(f)), exist_ok=True)
            Image.fromarray((c * 255 + 0.5).astype(np.uint8)).save(f); print(f, 'untere Hälfte im Mittel', (c[H // 2:].mean((0, 1)) * 255).round().astype(int).tolist(), flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))

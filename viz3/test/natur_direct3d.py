# natur-fluss: what Direct3D's compiler makes of the page's shader programs (docs/features/natur-fluss.md) – only on Windows, .github/workflows/fluss-direct3d.yml.
#   python viz3/test/natur_direct3d.py <folder with this branch's page>
# Two pages, each in a real Chrome with a profile of its own: „live“ (the site as it is) and „jetzt“ (this branch; what its build did not change comes from the
# site). Each is opened twice – the second time shows whether the browser had kept the finished programs. From the load log: when the shaders began, when
# they were done, when the garden was there. Then, in a page of its own that stands still, every program is made once more by itself, its text marked so
# that no cache knows it: how many milliseconds it takes and what the compiler had to say; „teile“ takes one part of a shader out at a time, „umbau“ tries
# a shorter text for the same picture. The pictures are drawn by the processor here – how long they take says nothing.
#   options (lines key=value): nur=live,jetzt,ohne · zusatz=&noprogramme (what the page „ohne“ gets added to its address) · runden=2 · besuche=3 · was=besuche,bildzeit,fertig,einzeln,zugleich,teile,umbau,zweimal · teile=<how often each> · speicher=<kB> · query=…
import sys, os, re, json, time, gzip, base64, threading, http.server, urllib.request, urllib.error, urllib.parse, tempfile
from playwright.sync_api import sync_playwright
LIVE = 'https://mynametouse.github.io/pavillon-ratscher/'; SEITE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ''
OUT = os.path.abspath(os.path.join('out', 'natur_direct3d')); os.makedirs(OUT, exist_ok=True); LAGER = tempfile.mkdtemp()
OPT = {}
for f in (os.path.join('viz3', 'extra', 'natur-fluss', 'direct3d.txt'), os.path.join('docs', 'features', 'natur-fluss-direct3d.md')): # (the second one overrides: lines  key=value  between ```)
    if os.path.exists(f): OPT.update(z.split('=', 1) for z in open(f, encoding='utf-8').read().split('\n') if '=' in z and z[0].isalpha() and ' ' not in z.split('=')[0])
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


# all programs with fresh texts, four under way at a time, as the page does it at the start – with nothing else going on
ZUGLEICH = """(async () => { const gl = window.__C, ext = gl.getExtension('KHR_parallel_shader_compile'), a = performance.now(); let i = 0, L = [], n = 0; const mach = q => { const m = '\\n// z' + ++n + '\\nfloat pavZ' + n + '( ) { return 1.0; }\\n', p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, q.v], [gl.FRAGMENT_SHADER, q.f]]) { const x = gl.createShader(t); gl.shaderSource(x, s + m); gl.compileShader(x); gl.attachShader(p, x); gl.deleteShader(x); } gl.linkProgram(p); return p; };
  while (i < __Q.length || L.length) { while (i < __Q.length && L.length < 4) L.push(mach(__Q[i++])); await new Promise(r => setTimeout(r, 4)); L = L.filter(p => { const da = ext ? gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR) : gl.getProgramParameter(p, gl.LINK_STATUS); if (da) gl.deleteProgram(p); return !da; }); } return JSON.stringify([Math.round(performance.now() - a), n]); })()"""

# what makes one program dear: the same text with one part at a time taken out, each made anew and timed; the parts are named as in the sources
TEILE = r"""(async (runden, liste) => { const gl = document.createElement('canvas').getContext('webgl2'), med = L => [...L].sort((a, b) => a - b)[L.length >> 1]; let nr = 0;
  const koerper = (t, name, neu) => { const rx = new RegExp('\\b(?:void|float|vec2|vec3|vec4|mat3)\\s+' + name + '\\s*\\([^;{}()]*\\)\\s*\\{', 'g'); let m, out = '', i = 0; while ((m = rx.exec(t))) { let d = 0, j = m.index + m[0].length - 1; for (; j < t.length; j++) { if (t[j] === '{') d++; else if (t[j] === '}' && --d === 0) break; } out += t.slice(i, m.index + m[0].length) + neu; i = j; rx.lastIndex = j; } return out + t.slice(i); };
  const eins = n => t => koerper(t, n, ' return 1.0; '), LAMPE = /for \( int i = 0; i < \d+; i \+\+ \) \{(\s*pointLight = )/g, kette = (...F) => t => F.reduce((x, f) => f(x), t);
  const aus = { weit: eins('csmTile'), nah: eins('getShadow'), huegel: eins('sunLand'), figuren: eins('figSh'), himmel: t => koerper(t, 'textureCubeUV', ' return vec4( 0.5 ); '), lampen: t => t.replace(LAMPE, 'for ( int i = 0; i < 0; i ++ ) {$1'),
    scheinwerfer: t => koerper(t, 'getSpotLightInfo', ' light.color = vec3( 0.0 ); light.direction = vec3( 0.0, 0.0, 1.0 ); light.visible = false; '), kleineLichter: t => t.replace('if ( uNahL[ 0 ].w > 0.0 )', 'if ( false )'), gebacken: t => t.replace('if ( uGIOn > 0.5 )', 'if ( false )').replace('if ( uSVOn > 0.5 )', 'if ( false )'),
    raum: t => t.replace('if ( uRLK.x > 0.5 )', 'if ( false )'), luft: t => t.replace(/#define USE_FOG\n/, ''), naesse: t => t.replace('if ( stimN.x + stimN.y > 0.003 )', 'if ( false )').replace('if ( stimM.x > 0.0 )', 'if ( false )'), glanz: t => koerper(t, 'RE_Direct_Physical', ' ') };
  // the same picture by a shorter text: every lookup and every light written once and gone through in a loop (the candidates of foto/schatten_glsl.js and core/head.js)
  const ganz = (t, name, neu) => { const rx = new RegExp('\\b(?:float|vec3)\\s+' + name + '\\s*\\([^;{}()]*\\)\\s*\\{'), m = rx.exec(t); if (!m) return t; let d = 0, j = m.index + m[0].length - 1; for (; j < t.length; j++) { if (t[j] === '{') d++; else if (t[j] === '}' && --d === 0) break; } return t.slice(0, m.index) + neu + t.slice(j + 1); };
  const KACHEL = `float csmTile( sampler2D map, vec2 size, vec4 rect, vec3 c, float bias ) {
		vec2 tpx = rect.zw * size, q = clamp( c.xy, 2.0 / tpx, 1.0 - 2.0 / tpx ) * tpx + rect.xy * size, ct = floor( q ), f = q - ct, t = 1.0 / size, o = step( 0.5, f ) * 2.0 - 1.0;
		float z = c.z - bias, s = 0.0; bool vier = csmQ.x > 0.5; int n = int( csmQ.x + csmQ.z );
		for ( int i = 0; i < n; i ++ ) {
			float k = float( i ), r = floor( k * ( vier ? 0.5 : 0.3334 ) );
			vec2 g = vier ? vec2( k - 2.0 * r, r ) * o : vec2( k - 3.0 * r, r ) - 1.0, w = clamp( ( vier ? 1.0 : 1.5 ) - abs( g + 0.5 - f ), 0.0, 1.0 );
			s += w.x * w.y * csmCmp( map, ( ct + 0.5 + g ) * t, z );
		}
		return vier ? s : 0.25 * s;
	}`;
  const SONNE = `float sunShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		vec3 p = shadowCoord.xyz / shadowCoord.w; vec2 size = vec2( textureSize( shadowMap, 0 ) ), e = min( p.xy, 1.0 - p.xy );
		float wN = smoothstep( 0.0, 0.06, min( e.x, e.y ) ) * step( p.z, 1.0 ), sh = 0.0, frei = 1.0; vec2 teil = vec2( 0.0 );
		int n = wN < 1.0 ? int( csmP.x ) : 0;
		for ( int k = 0; k < n; k ++ ) {
			bool weit = k > 0;
			vec3 c = ( ( weit ? csmN : csmM ) * vec4( p, 1.0 ) ).xyz; vec2 g = min( c.xy, 1.0 - c.xy );
			float w = frei * smoothstep( 0.0, weit ? 0.1 : 0.08, min( g.x, g.y ) ) * step( c.z, 1.0 ) * step( 0.0, c.z );
			if ( w > 0.0 ) { sh += w * csmTile( shadowMap, size, vec4( csmP.y, weit ? 0.5 : 0.0, csmP.y * 0.5, 0.5 ), c, weit ? csmP.w : csmP.z ); frei -= w; if ( weit ) teil.y = w; else teil.x = w; }
		}
		sh = mix( 1.0, sh + frei, shadowIntensity );
		if ( wN > 0.0 ) sh = mix( sh, getShadow( shadowMap, size, shadowIntensity, shadowBias, shadowRadius, vec4( p.x * csmP.y, p.y, p.z, 1.0 ) ), wN );
		if ( csmQ.y > 0.5 ) csmDbg = mix( vec3( 0.3, 1.0, 0.3 ) * teil.x + vec3( 0.3, 0.3, 1.0 ) * teil.y + frei, vec3( 1.0, 0.3, 0.3 ), wN );
		return sh;
	}`;
  const RUF = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  const eineSchleife = t => { const a = t.search(/#if \( 9 > 0 \) && defined\( RE_Direct \)/), e = t.indexOf('#if ( 0 > 0 ) && defined( RE_Direct_RectArea )', a); if (a < 0 || e < 0) return t; const alt = t.slice(a, e), leck = /svLeakF\(\)/.test(alt) ? ' directLight.color *= svLeakF();' : '';
    const s0 = alt.lastIndexOf('getDirectionalLightInfo( directionalLight, directLight );'), s1 = alt.lastIndexOf('RE_Direct( directLight'); if (s0 < 0 || s1 < s0) return t; const schatten = alt.slice(s0, s1).replace(/if \( directLight\.visible \)\s*$/, '');
    return t.slice(0, a) + `#if defined( RE_Direct )
	SpotLight spotLight = spotLights[ 0 ]; getSpotLightInfo( spotLight, geometryPosition, directLight ); vec3 pavSC = directLight.color, pavSL = directLight.direction;
	DirectionalLight directionalLight = directionalLights[ 0 ];
	#if defined( USE_SHADOWMAP )
	DirectionalLightShadow directionalLightShadow;
	#endif
	${schatten}
	vec3 pavDC = directLight.color, pavDL = directLight.direction;
	for ( int i = 0; i < 11; i ++ ) {
		if ( i < 9 ) { PointLight pointLight = pointLights[ i ]; getPointLightInfo( pointLight, geometryPosition, directLight );${leck} }
		else { bool sonne = i > 9; directLight.color = sonne ? pavDC : pavSC; directLight.direction = sonne ? pavDL : pavSL; directLight.visible = directLight.color != vec3( 0.0 ); }
		if ( directLight.visible ) ${RUF}
	}
#endif
` + t.slice(e); };
  const kachel = t => ganz(t, 'csmTile', KACHEL), sonne = t => ganz(t, 'sunShadow', SONNE), huegelWenn = t => t.replace('for ( int i = 0; i < n; i ++ ) {\n\t\t\tvec3 g = ( csmL', 'if ( n > 0 ) {\n\t\t\tvec3 g = ( csmL'), huegelShift = t => t.replace('ivec2( ( textureSize( map, 0 ).y * 3 ) / 2, 0 )', 'ivec2( textureSize( map, 0 ).y + ( textureSize( map, 0 ).y >> 1 ), 0 )'),
    figur = t => t.replace('for ( int k = 0; k < 5; k ++ )', 'int pavF = uFSOn > 0.5 ? 9 : 0;\n  for ( int k = 0; k < pavF - 4; k ++ )').replace('for ( int i = -1; i <= 1; i ++ ) for ( int j = -1; j <= 1; j ++ ) s += step( z, unpackRGBAToDepth( textureLod( uFSMap, c.xy + vec2( float( i ), float( j ) ) * r * uFSTexel, 0.0 ) ) );', 'for ( int i = 0; i < pavF; i ++ ) { float q = floor( float( i ) * 0.3334 ); s += step( z, unpackRGBAToDepth( textureLod( uFSMap, c.xy + vec2( float( i ) - 3.0 * q - 1.0, q - 1.0 ) * r * uFSTexel, 0.0 ) ) ); }'),
    ohneFarben = t => t.replace(/csmDbg = mix\( vec3\( 1\.0 \)[^;]*;/, '').replace(/csmDbg = mix\( csmDbg, vec3\( 0\.3, 1\.0[^;]*;/, '').replace(/csmDbg = mix\( csmDbg, vec3\( 1\.0, 0\.3[^;]*;/, '');
  const UMBAU = [['wie es ist', t => t], ['Kachel: eine Schleife statt zwei', kachel], ['Kacheln: beide durch eine Schleife', sonne], ['beides', kette(kachel, sonne)], ['ohne die Prüffarben (csmDbg)', ohneFarben], ['Hügel: wenn statt Schleife', huegelWenn], ['Hügel: ohne Ganzzahlteilung', huegelShift], ['Figuren: Schleifen mit Zahl von außen', figur],
    ['alle Lichter durch eine Schleife', eineSchleife], ['alles zusammen', kette(kachel, sonne, huegelShift, figur, eineSchleife)], ['alles zusammen, Hügel wenn', kette(kachel, sonne, huegelWenn, huegelShift, figur, eineSchleife)], ['alles ohne Figuren-Umbau', kette(kachel, sonne, huegelShift, eineSchleife)]];
  const ZERLEGT = [['wie es ist', t => t], ['ohne weite Schattenkacheln (csmTile)', aus.weit], ['ohne nahen Sonnenschatten (getShadow)', aus.nah], ['ohne Hügelschatten (sunLand)', aus.huegel], ['ohne Figurenschatten (figSh)', aus.figuren], ['ohne alle vier Schatten', kette(aus.weit, aus.nah, aus.huegel, aus.figuren)],
    ['ohne Himmelslicht (textureCubeUV)', aus.himmel], ['ohne Lampenschleife', aus.lampen], ['Lampenschleife mit einer Zahl von außen', t => t.replace(LAMPE, 'for ( int i = 0; i < pavN; i ++ ) {$1').replace(/(precision highp int;)/, '$1\nuniform int pavN;')], ['ohne Scheinwerfer', aus.scheinwerfer], ['ohne kleine Lichter (uNahL)', aus.kleineLichter],
    ['ohne gebackenes Licht (uGI, uSV)', aus.gebacken], ['ohne Raumlicht (uRLK, v25-drinnen)', aus.raum], ['ohne Luft und Dunst (USE_FOG)', aus.luft], ['ohne Nässe und Bodennebel', aus.naesse], ['ohne direkte Beleuchtung (RE_Direct)', aus.glanz], ['ohne alles davon', kette(...Object.values(aus))], ['nur der Vertex-Teil', null]];
  const V = liste === 'umbau' ? UMBAU : ZERLEGT;
  const lit = __Q.filter(q => q.f.includes('sunShadow(')).sort((a, b) => a.f.length - b.f.length), W = [...new Set([0.1, 0.5, 0.8, 1].map(x => lit[Math.min(lit.length - 1, Math.floor(x * lit.length))]))];
  const mach = (v, f) => { const marke = '\n// t' + ++nr + '\nfloat pavT' + nr + '( ) { return 1.0; }\n', p = gl.createProgram(), a = performance.now(), S = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s + marke); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.linkProgram(p); const ok = gl.getProgramParameter(p, gl.LINK_STATUS), ms = performance.now() - a, log = ok ? '' : String(gl.getShaderInfoLog(S[1]) || gl.getShaderInfoLog(S[0]) || gl.getProgramInfoLog(p)).slice(0, 160); gl.deleteProgram(p); S.forEach(x => gl.deleteShader(x)); return [ms, log]; };
  const E = V.map(([n]) => ({ n, ms: W.map(() => []), log: '' })), LEER = '#version 300 es\nprecision highp float;\nout highp vec4 pc_fragColor;\nvoid main() { pc_fragColor = vec4( 1.0 ); }';
  for (let k = 0; k < runden; k++) for (let i = 0; i < V.length; i++) for (let w = 0; w < W.length; w++) { const f = V[i][1] ? V[i][1](W[w].f) : LEER; if (i && V[i][1] && f === W[w].f) { E[i].gleich = (E[i].gleich || 0) + 1; continue; } const [ms, log] = mach(W[w].v, f); if (log) E[i].log = log; else E[i].ms[w].push(ms); await new Promise(r => setTimeout(r, 0)); }
  return JSON.stringify({ programme: W.map(q => [q.n, q.id, q.f.length, (q.f.match(/#define USE_\w+/g) || []).map(x => x.slice(12)).join(' ').slice(0, 160)]), teile: E.map(e => ({ n: e.n, ms: e.ms.map(L => (L.length ? Math.round(Math.min(...L)) : null)), gleich: e.gleich || 0, log: e.log })) }); })(%d, %s)"""


def auf(p, name, port, profil, extra=()):
    c = p.chromium.launch_persistent_context(profil, channel='chrome', headless=True, args=ARGS + list(extra), viewport={'width': 640, 'height': 360}); pg = c.pages[0] if c.pages else c.new_page(); pg.add_init_script(KARTE); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:900]) if m.type == 'error' and 'Failed to load resource' not in m.text else None); t0 = time.time(); pg.goto(f'http://127.0.0.1:{port}/index.html{QUERY}' + (OPT.get('zusatz', '') if port == 8963 else ''), timeout=300000, wait_until='domcontentloaded')
    pg.wait_for_function('window.GAME && GAME.loaded && GAME.loaded()', timeout=900000, polling=500); s = json.loads(pg.evaluate(START)); s['sekunden'] = round(time.time() - t0, 1); s['seitenfehler'] = errs[:4]
    for x in errs[:3]: print('   FEHLER ' + x, flush=True)
    if s['shader'] and (s['texturen'] or s['erstesBild']): s['shader_ms'] = (s['texturen'] or s['erstesBild']) - s['shader']
    s['weg'] = json.loads(pg.evaluate("JSON.stringify((LOADLOG.steps || []).filter(q => /Shader|Texturen \\d+ von|erstes Bild|testen|Vorlauf|fertig$/.test(q[1])).map(q => [Math.round((LOADLOG.t0 || 0) + q[0]), q[1].slice(0, 90)]))")); k = [q for i, q in enumerate(s['weg']) if i < 3 or i % 6 == 0 or 'Bild' in q[1] or 'fertig' in q[1]]; print('   ' + ' · '.join(f'{a / 1000:.1f} {b}' for a, b in k)[:900], flush=True)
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
SEITEN = [('live', 8961, ''), ('jetzt', 8962, SEITE), ('ohne', 8963, SEITE)] # (ohne: this branch with an addition to its address, zusatz=…)
if not OPT.get('zusatz'): SEITEN = SEITEN[:2]
if OPT.get('nur'): SEITEN = [x for x in SEITEN if x[0] in OPT['nur'].split(',')]
RUNDEN = int(OPT.get('runden') or 1); WAS = [x for x in OPT.get('was', 'besuche,bildzeit,einzeln,zugleich').split(',') if x]


def hintergrund(pg):
    t0 = time.time()
    while time.time() - t0 < 150 and pg.evaluate('!!(window.PROGRAMME && PROGRAMME.S.an && (PROGRAMME.S.rest > 0 || PROGRAMME.S.offen > 0))'): pg.wait_for_timeout(250)
    print('   background: ' + pg.evaluate("window.PROGRAMME ? JSON.stringify(PROGRAMME.S) : '–'") + f', {time.time() - t0:.0f} s after the opening; {pg.evaluate("GAME.R.info.programs.length")} programs', flush=True)


def bild(pg, name):
    """a picture: is everything there once the programs made in the background are ready"""
    pg.evaluate("window.MODUS && MODUS.choosing && MODUS.close(); GAME.setMode && GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 840; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true); GAME.render(); 0"); pg.wait_for_timeout(12000)
    open(os.path.join(OUT, f'bild_{name}.jpg'), 'wb').write(base64.b64decode(pg.evaluate("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9); })()").split(',')[1]))


def rein(t):
    """a shader's text without what its own #if lines switch off, without remarks and indentation – the same program to the compiler"""
    D, out, st = {}, [], []
    an = lambda: all(x[0] for x in st)

    def wert(e):
        e = re.sub(r'defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)', lambda m: '1' if (m[1] or m[2]) in D else '0', e)
        for _ in range(8):
            n = re.sub(r'\b[A-Za-z_]\w*\b', lambda m: (D[m[0]] if D.get(m[0]) else '0'), e)
            if n == e: break
            e = n
        return bool(eval(re.sub(r'!(?!=)', ' not ', e.replace('&&', ' and ').replace('||', ' or ')), {'__builtins__': {}}))
    for z in t.split('\n'):
        m = re.match(r'\s*#\s*(\w+)\s*(.*)', z)
        if not m:
            if an(): out.append(re.sub(r'//.*', '', z).strip())
            continue
        k, r = m[1], re.sub(r'//.*', '', m[2]).strip()
        if k == 'ifdef': st.append([r in D, r in D])
        elif k == 'ifndef': st.append([r not in D, r not in D])
        elif k == 'if': v = an() and wert(r); st.append([v, v])
        elif k == 'elif': v = all(x[0] for x in st[:-1]) and not st[-1][1] and wert(r); st[-1] = [v, st[-1][1] or v]
        elif k == 'else': st[-1] = [not st[-1][1], True]
        elif k == 'endif': st.pop()
        elif an():
            if k == 'define': q = re.match(r'(\w+)(\([^)]*\))?\s*(.*)', r); D[q[1]] = '1' if q[2] else q[3]
            if k == 'undef': D.pop(r, None)
            out.append(z.strip())
    return '\n'.join(x for x in out if x)


# the same text a second time comes out of the browser's own store of finished programs: what is left is what every visit pays – the text read and translated once more
ZWEIMAL = """(L => { const gl = document.createElement('canvas').getContext('webgl2'); let nr = 0; const mach = (v, f) => { const p = gl.createProgram(), a = performance.now(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); gl.deleteShader(x); } gl.linkProgram(p); const ok = gl.getProgramParameter(p, gl.LINK_STATUS), ms = performance.now() - a; const log = ok ? '' : String(gl.getProgramInfoLog(p)).slice(0, 200); gl.deleteProgram(p); return [ms, log]; };
  const E = L.map(() => ({ erst: [], wieder: [], log: '' })); for (let k = 0; k < 4; k++) L.forEach(([v, f], i) => { const m = '\\n// w' + ++nr + '\\nfloat pavW' + nr + '( ) { return 1.0; }\\n'; const a = mach(v + m, f + m), b = mach(v + m, f + m), c = mach(v + m, f + m); E[i].erst.push(a[0]); E[i].wieder.push(b[0], c[0]); E[i].log = a[1]; }); return JSON.stringify(E.map(e => [Math.round(Math.min(...e.erst)), Math.round(Math.min(...e.wieder) * 10) / 10, e.log])); })"""


def zweimal(pg, E):
    L = json.loads(pg.evaluate("(() => { const lit = __Q.filter(q => q.f.includes('sunShadow(')).sort((a, b) => a.f.length - b.f.length); return JSON.stringify([0.1, 0.4, 0.8, 0.95].map(x => lit[Math.floor(x * lit.length)]).map(q => [q.n, q.v, q.f])); })()"))
    T = [[v, f] for _, v, f in L] + [[rein(v), rein(f)] for _, v, f in L]; Z = json.loads(pg.evaluate(f'({ZWEIMAL})({json.dumps(T)})')); E['zweimal'] = [[L[i % 4][0], len(T[i][0]) + len(T[i][1])] + z for i, z in enumerate(Z)]
    print('\n   the same program again (from the browser\'s store): characters, ms the first time, ms again'); [print(f"   {'as it is      ' if i < 4 else 'switched-off parts gone'} {z[0]:16s} {z[1]:7d}  {z[2]:5d}  {z[3]:6.1f}  {z[4]}", flush=True) for i, z in enumerate(E['zweimal'])]


BILDZEIT = """(async () => { const g = GAME.R.getContext(), px = new Uint8Array(4), E = {}, warte = ms => new Promise(r => setTimeout(r, ms)); window.FREEZE = true; await warte(1500);
  for (const [n, h] of [['tag', 14], ['abend', 22]]) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; DN.update(true); const T = []; for (let i = 0; i < 9; i++) { const a = performance.now(); GAME.shot(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (i > 2) T.push(performance.now() - a); await warte(0); } T.sort((a, b) => a - b); E[n] = [Math.round(T[0]), Math.round(T[3])]; }
  window.FREEZE = false; return JSON.stringify(E); })()"""


def tabelle(pg, E, liste):
    T = E[liste] = json.loads(pg.evaluate(TEILE % (int(OPT.get('teile') or 5), json.dumps(liste)))); voll = T['teile'][0]['ms']
    print(f'\n   {liste}: ms (the shortest of several times) for lit programs, from the shortest text to the longest: ' + ' | '.join(f'{q[0] or q[1]} {q[2] // 1000}k' for q in T['programme']), flush=True)
    for z in T['teile']:
        a = [x for x in z['ms'] if x is not None]; b = [v for v, x in zip(voll, z['ms']) if x is not None and v]
        print(f"   {z['n']:44s} " + ' '.join('     –' if x is None else f'{x:6d}' for x in z['ms']) + (f'   {(sum(a) / sum(b) - 1) * 100:+5.0f} %' if a and b else '') + ('   ' + z['log'] if z['log'] else ''), flush=True)


def fertig(pg, c, E):
    """one click on a finished garden under Chrome's CPU profiler: the pieces that hold the page up, and what the browser itself did in them (its own functions keep
    their names in the packed page: drawImage, texSubImage2D, readPixels … – waiting for the graphics; the page's functions are named by their place in the file)"""
    cdp = c.new_cdp_session(pg); pg.evaluate("KERN.scenario('gartenbau').run(); 0"); pg.wait_for_timeout(8000); pg.evaluate("(() => { const g = GAME.R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); })(); 0")
    cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 1000}); cdp.send('Profiler.start'); t0 = time.time()
    # (v26: how far it is – gardens drawn beside the page, things built there, things standing – with the pictures drawn until then)
    pg.evaluate("window.__F = null; window.__W = []; (() => { const t0 = performance.now(); let b = 0; (function f() { b++; if (!window.__F) requestAnimationFrame(f); })(); const u = setInterval(() => { const g = window.GBENTWURF ? GBENTWURF.stand : {}, z = [g.n || 0, g.bauten || 0, GB3D.LIVE.size], l = __W[__W.length - 1]; if (!l || z.some((x, i) => x !== l[i + 1]) || window.__F) __W.push([Math.round(performance.now() - t0), ...z, b]); if (window.__F) clearInterval(u); }, 100); })(); GGFERTIG.zeige('familiengarten').then(r => { window.__F = r || {}; }); 0")
    while time.time() - t0 < 240 and not pg.evaluate('!!window.__F'): pg.wait_for_timeout(500)
    da = time.time() - t0; pg.wait_for_timeout(5000); W = json.loads(pg.evaluate('JSON.stringify(__W)')); E['weg'] = W; k = max(1, len(W) // 24); print(f"\n   a finished garden: there {pg.evaluate('!!window.__F')} after {da:.0f} s; [ms, gardens drawn beside the page, things built there, things standing, pictures so far]: {[w for i, w in enumerate(W) if i % k == 0 or i == len(W) - 1]}", flush=True)
    P = cdp.send('Profiler.stop')['profile']; N = {n['id']: n for n in P['nodes']}; eltern = {k: n['id'] for n in P['nodes'] for k in n.get('children', [])}
    name = lambda n: (n['callFrame']['functionName'] or '(anon)') + (f":{n['callFrame']['lineNumber']}:{n['callFrame']['columnNumber']}" if n['callFrame']['url'] else '')
    def weg(i):
        w = []
        while i is not None: w.append(i); i = eltern.get(i)
        return w
    stuecke, jetzt, t = [], None, P['startTime']
    for i, d in zip(P['samples'], P['timeDeltas'][1:] + [0]):
        frei = N[i]['callFrame']['functionName'] in ('(idle)', '(root)')
        if frei: jetzt = None
        else:
            if jetzt is None: jetzt = [t - P['startTime'], 0, {}]; stuecke.append(jetzt)
            jetzt[1] += d; jetzt[2][i] = jetzt[2].get(i, 0) + d
        t += d
    stuecke.sort(key=lambda x: -x[1]); E['fertig'] = [[round(x[0] / 1000), round(x[1] / 1000)] for x in stuecke[:20]]; print(f"\n   a finished garden after {time.time() - t0:.0f} s, {pg.evaluate('GB3D.LIVE.size')} things; the longest pieces [at ms, ms]: {E['fertig']}", flush=True)
    for a, ms, S in stuecke[:5]:
        selbst, ganz = {}, {}
        for i, d in S.items():
            selbst[name(N[i])] = selbst.get(name(N[i]), 0) + d
            for q in {name(N[k]) for k in weg(i)}: ganz[q] = ganz.get(q, 0) + d
        top = lambda D, n: ' · '.join(f'{v / 1000:.0f} {k}' for k, v in sorted(D.items(), key=lambda e: -e[1])[:n]); print(f'   piece of {ms / 1000:.0f} ms at {a / 1000:.0f}: itself: {top(selbst, 9)}\n      whole: {top(ganz, 16)}', flush=True)


with sync_playwright() as p:
    if not karte(p): print('FAIL no Direct3D on this machine'); sys.exit(1)
    S = {name: server(port, ordner) for name, port, ordner in SEITEN}
    for name, port, ordner in SEITEN: ERG[name] = {'besuche': []}
    try:
        # first the visits, nothing in between: a first and a second one with a browser profile of their own, both pages in turn (the machine is not equally fast all the time)
        for runde in range(RUNDEN if 'besuche' in WAS else 0):
            for name, port, ordner in SEITEN if runde % 2 == 0 else SEITEN[::-1]:
                prof = tempfile.mkdtemp(); paar = []
                for n in range(1, int(OPT.get('besuche') or 2) + 1):
                    c, pg, s = auf(p, f'{name}, round {runde + 1}, visit {n}', port, prof); paar.append(s); hintergrund(pg)
                    if n == 2 and runde == 0: bild(pg, name)
                    if n == 2 and 'bildzeit' in WAS: s['bild_ms'] = json.loads(pg.evaluate(BILDZEIT)); print('   one picture (drawn by the processor, but by the instructions a card would get), shortest and middle of six, ms: ' + json.dumps(s['bild_ms']), flush=True)
                    pg.wait_for_timeout(2000); c.close(); print('   finished programs the browser has kept: ' + ', '.join(f'{os.path.relpath(d, prof)} {sum(os.path.getsize(os.path.join(d, x)) for x in F) / 1e6:.1f} MB' for d, _, F in os.walk(prof) if F and re.search(r'GPUCache|ShaderCache|GrShader', d)), flush=True)
                ERG[name]['besuche'].append(paar)
        for name, port, ordner in SEITEN:
            E = ERG[name]; tun = [w for w in ('fertig', 'einzeln', 'zugleich', 'teile', 'umbau', 'zweimal') if w in WAS and (name == 'jetzt' or w in ('fertig', 'einzeln', 'zugleich'))]
            if not tun: continue
            c, pg, s = auf(p, name + ', the page for the compiler alone', port, tempfile.mkdtemp()); hintergrund(pg)
            if 'fertig' in tun: fertig(pg, c, E); tun.remove('fertig')
            if not tun: c.close(); json.dump(ERG, open(os.path.join(OUT, 'direct3d.json'), 'w'), indent=0); continue
            # the page stands still from here on and the graphics have done all they had: else every question below waits for a picture drawn by the processor (a quarter
            # of a second each – the first two runs measured that, not the compiler)
            pg.evaluate("window.FREEZE = true; 0"); pg.wait_for_timeout(1500); pg.evaluate("(() => { const g = GAME.R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); })(); 0"); Q = json.loads(pg.evaluate(QUELLEN)); E['programme'] = Q; print(f'   {len(Q)} programs with their text', flush=True)
            gzip.open(os.path.join(OUT, f'quellen_{name}.json.gz'), 'wt', encoding='utf-8').write(pg.evaluate('JSON.stringify(__Q.map(x => [x.n, x.id, x.v, x.f]))'))
            if 'umbau' in tun: tabelle(pg, E, 'umbau')
            if 'zweimal' in tun: zweimal(pg, E)
            if 'teile' in tun: tabelle(pg, E, 'teile')
            if 'einzeln' in tun:
                Z = []; marke = 'm%d' % int(time.time())
                for i in range(0, len(Q), 4): Z += json.loads(pg.evaluate(f'({EINZELN})({i}, {i + 4}, {json.dumps(marke)})'))
                E['einzeln'] = Z; ms = {z[0]: z[1] for z in Z}; schlecht = [z for z in Z if z[2]]; hin = {k: sum(1 for q in Q if k in q[5]) for k in ('X3595', 'X3570', 'X4000', 'X3557', 'X3571', 'X4121')}
                print(f"   one by one: {sum(ms.values()) / 1000:.1f} s for {len(ms)} programs, the slowest: " + ', '.join(f"{q[0] or q[1]} {ms.get(q[1])}" for q in sorted(Q, key=lambda q: -ms.get(q[1], 0))[:12]), flush=True)
                print(f'   the compiler said: {hin}; HLSL {sum(q[4] for q in Q) / 1e6:.1f} million characters; not linked: {len(schlecht)} {schlecht[:2]}', flush=True)
            if 'zugleich' in tun:
                pg.evaluate("window.__C || (window.__C = document.createElement('canvas').getContext('webgl2')); 0"); E['zugleich'] = json.loads(pg.evaluate(ZUGLEICH)); print(f"   all of them, four at a time: {E['zugleich'][0] / 1000:.1f} s for {E['zugleich'][1]} programs", flush=True)
            c.close()
            json.dump(ERG, open(os.path.join(OUT, 'direct3d.json'), 'w'), indent=0)
        if OPT.get('speicher'):
            for name, port, ordner in SEITEN:
                prof2 = tempfile.mkdtemp(); x = ['--gpu-program-cache-size-kb=' + OPT['speicher']]
                c, pg, ERG[name]['gross1'] = auf(p, name + f", first visit, {OPT['speicher']} kB for finished programs", port, prof2, x); c.close(); c, pg, ERG[name]['gross2'] = auf(p, name + ', second visit with that', port, prof2, x); c.close()
    except Exception as e:
        print('FAIL', repr(e)[:600], flush=True); ERG['fehler'] = repr(e)[:600]
    finally:
        for s in S.values(): s.shutdown()
    json.dump(ERG, open(os.path.join(OUT, 'direct3d.json'), 'w'), indent=0)
if 'besuche' in WAS:
    print('\nseconds (each round): shader step | garden after')
    for name, _, _ in SEITEN:
        for n in range(int(OPT.get('besuche') or 2)): L = [x[n] for x in ERG[name]['besuche'] if len(x) > n]; print(f"   {name:6s} visit {n + 1}:  " + ' / '.join(f"{(x.get('shader_ms') or 0) / 1000:.1f}" for x in L) + '  |  ' + ' / '.join(f"{(x.get('fertig') or 0) / 1000:.1f}" for x in L))
sys.exit(1 if 'fehler' in ERG else 0)

#!/usr/bin/env python3
"""Build Pavillon Ratscher (three r169 + addons + ez-tree + n8ao): bundle the modules of viz3/src with esbuild, put the asset manifests
inline, assemble the page in dist/ (pavillon-ratscher.html = Claude artifact, index.html = website).

  python3 build.py [--min] [--fast]

  full build  default when the asset originals are there (<repo>/assets or PAV_ASSETS): assets → dist/, manifests → manifests.json
  fast build  --fast, or automatically without the originals: dist/ already holds the assets (last full build, or the published site
              copied in by tools/bootstrap.sh); only app.js and the HTML are rebuilt, manifests and credits come from manifests.json
  module order: src/modules.txt (one file per line, relative to src/, # comments); without it every src/NN_*.js in name order
  page: shell/parts.txt (head, css/*.css, header, panels, menu, windows, notes, tail) joined in order
  DIST=<dir> builds into another folder; PACK=0 keeps the images of the glTF models as separate files (full build)
"""
import json, os, re, sys, glob, hashlib, subprocess
H = os.path.dirname(os.path.abspath(__file__)); SP = os.path.dirname(H)
A = os.environ.get('PAV_ASSETS') or os.path.join(SP, 'assets'); D = os.path.join(H, os.environ.get('DIST', 'dist'))
sys.path.insert(0, H)
from buildlib import assets as BA, credits as BC
minify = '--min' in sys.argv
fast = '--fast' in sys.argv or not os.path.isdir(A)
MANF = os.path.join(H, 'manifests.json')
os.makedirs(D, exist_ok=True)
# ---- assets and manifests ----
if fast:
    if not os.path.exists(MANF): sys.exit('manifests.json fehlt: einmal mit den Originalen voll bauen oder die Datei aus dem Repo holen')
    M = json.load(open(MANF)); print('fast build: assets in', os.path.relpath(D, H) + '/', 'and manifests.json reused')
else:
    M = BA.collect(H, SP, A, D)
    M['credits'] = BC.credits_html(A, M['playerman'], M['geoman'], M['musicman'])
    json.dump(M, open(MANF, 'w'), ensure_ascii=False, separators=(',', ':')); M = json.load(open(MANF))   # same key order either way
# ---- feature extras (23.10.2026): a feature's own small assets travel with its branch, so CI and the preview have them without the
# manual path (deploy_push.sh): viz3/extra/<feature>/dist/** is copied into dist/, viz3/extra/<feature>/manifest.json is merged into the
# manifests (dicts merge key by key, other values replace; 'credits_add' – one or more <li> – joins the list of sources). Small files only
# (< 5 MB each).
def _merge(a, b):
    for k, v in b.items():
        if isinstance(v, dict) and isinstance(a.get(k), dict): _merge(a[k], v)
        else: a[k] = v
import shutil as _sh
_vx_add = []   # recorded lines an extra adds to the fixed ones ('vx_add', below)
for _fx in sorted(glob.glob(os.path.join(H, 'extra', '*'))):
    _src_d = os.path.join(_fx, 'dist')
    for _f in glob.glob(os.path.join(_src_d, '**', '*'), recursive=True):
        if os.path.isfile(_f):
            _dst = os.path.join(D, os.path.relpath(_f, _src_d)); os.makedirs(os.path.dirname(_dst), exist_ok=True); _sh.copy2(_f, _dst)
    _mf = os.path.join(_fx, 'manifest.json')
    if os.path.exists(_mf):
        _x = json.load(open(_mf)); _add = _x.pop('credits_add', ''); _vx_add += _x.pop('vx_add', [])
        _merge(M, _x)
        if _add:   # into the list of sources (before its </ul>), not behind the licence texts
            _c = M.get('credits', ''); _i = _c.rfind('</ul>')
            M['credits'] = _c[:_i] + _add + _c[_i:] if _i >= 0 else _c + _add
# feat/ferne: the houses of the world as far blocks, from the cells just copied (tools/ferne/haeuser.py → dist/ferne/haeuser.bin) – new cells
# of viz3/extra/welt-gebaeude come with them by themselves
_fe = os.path.join(SP, 'tools', 'ferne', 'haeuser.py')
def _alt(script, aus, *muster):   # is the result older than what it is made from? (over a minute of work, the same every time while no cell changes)
    aus = os.path.join(D, aus)
    if not os.path.exists(aus): return True
    t = os.path.getmtime(aus)
    return any(os.path.getmtime(f) > t for f in [script] + [f for m in muster for f in glob.glob(os.path.join(D, m))])
if os.path.exists(_fe) and _alt(_fe, 'ferne/haeuser.bin', 'gebaeude/z/*_*.json', 'schleusingen/stadt.json'):
    _r = subprocess.run([sys.executable, _fe, D], capture_output=True, text=True)
    print((_r.stdout or _r.stderr).strip()[-300:])
for _fe in [os.path.join(SP, 'tools', 'ferne', 'wald.py')]:  # step 2: the forests' roof from weltwald/z/ (just copied)
    if os.path.exists(_fe) and _alt(_fe, 'ferne/wald.json', 'weltwald/z/*_*.bin'):
        _r = subprocess.run([sys.executable, _fe, D], capture_output=True, text=True)
        print((_r.stdout or _r.stderr).strip()[-300:])
# an extra may replace recorded lines by their id ('vm_replace'; viz3/extra/stimmen: Hubert's lines with du instead of Sie)
for _l in M.pop('vm_replace', []):
    _L = M['vm']['lines']; _i = next((i for i, x in enumerate(_L) if x['id'] == _l['id']), None)
    if _i is None: _L.append(_l)
    else: _L[_i] = _l
# an extra may add recorded lines to window.VOICEX.lines ('vx_add'; viz3/extra/grenzland-stimmen) – a list 'lines' of its own would replace
# the village's (lists in extra manifests replace each other)
M.setdefault('vx', {}).setdefault('lines', []).extend(_vx_add)
# GPU-compressed textures (KTX2): the transcoder into dist/basis/, the names of the usable tex2/ files inline (buildlib/assets.py)
TEX2 = BA.tex2_manifest(D) if BA.copy_basis(H, D) else {'t': [], 'g': {}}
site = open(os.path.join(H, 'site.js')).read().strip()
try:   # build id shown in the error report (boot/report.js): source commit and build time
    _src = subprocess.run(['git', '-C', H, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
except Exception: _src = ''
import time as _time
site += '\nwindow.PAV_BUILD=' + json.dumps({'src': _src, 't': _time.strftime('%Y-%m-%d %H:%M')}) + ';'
inject = site + '\nwindow.TEXMAN=' + json.dumps(M['tm']) + ';\nwindow.TEX2MAN=' + json.dumps(TEX2) + ';\nwindow.HDRIMAN=' + json.dumps(M['hm']) + ';\nwindow.MODELMAN=' + json.dumps(M['mm']) + ';\nwindow.SNDMAN=' + json.dumps(M['sm']) + ';\nwindow.SVMAN=' + json.dumps(M['svm']) + ';\nwindow.SVMAN_B=' + json.dumps(M['svmb']) + ';\nwindow.VOICEMAN=' + json.dumps(M['vm'], ensure_ascii=False) + ';\nwindow.VOICEX=' + json.dumps(M.get('vx', {}), ensure_ascii=False, separators=(',', ':')) + ';\nwindow.PANOMAN=' + json.dumps(M['panoman'], ensure_ascii=False) + ';\nwindow.SKYMAN=' + json.dumps(M['skyman']) + ';\nwindow.CHARMAN=' + json.dumps(M['charman']) + ';\nwindow.PLAYERMAN=' + json.dumps(M['playerman']) + ';\nwindow.GIMAN_A=' + json.dumps(M['giman_a']) + ';\nwindow.GIMAN_B=' + json.dumps(M['giman_b']) + ';\nwindow.MUSICMAN=' + json.dumps(M['musicman'], ensure_ascii=False) + ';\nwindow.GEOMAN=' + json.dumps(M['geoman'], ensure_ascii=False, separators=(',', ':')) + ';\n'
# ---- bundle: the entry _main.js imports the modules in their order – ES modules since phase 1, they load in exactly this order because a
# module imports only from modules above it (see docs/ARCHITECTURE.md) ----
def module_files():
    lst = os.path.join(H, 'src', 'modules.txt')
    if not os.path.exists(lst): return sorted(glob.glob(os.path.join(H, 'src', '[0-9][0-9]_*.js')))
    out = []
    for ln in open(lst):
        ln = ln.split('#', 1)[0].strip()
        if ln: out.append(os.path.join(H, 'src', ln))
    miss = [f for f in out if not os.path.exists(f)]
    if miss: sys.exit('modules.txt: fehlt ' + ', '.join(miss))
    return out
# laden: a mark behind each module (boot/laden_zeit.js) – so the start's log names the dear ones on every machine
main = ''.join("import './%s';\nimport 'data:text/javascript,window.PAVZ&&PAVZ(%%22%s%%22)';\n" % (_m, _m) for _m in (os.path.relpath(f, os.path.join(H, 'src')).replace(os.sep, '/') for f in module_files()))
open(os.path.join(H, 'src', '_main.js'), 'w').write(main)
# ---- three.js with one small correction (docs/features/shader.md) ----
# The number of lights in the scene is part of the key by which three finds a shader program again – also for materials that use no light at all. The shadow
# pass runs before the lights of a frame are set up, so with every fresh render state (the first frame, a mirror inside a frame, another scene) each depth
# program was compiled a second time, some of them while one was playing: a hitch each. Here a material without lights gets the same key everywhere.
def three_ohne_doppelte():
    src = open(os.path.join(H, 'node_modules', 'three', 'build', 'three.module.js'), encoding='utf8').read()
    a = 'function getParameters( material, lights, shadows, scene, object ) {\n'
    b = 'function WebGLPrograms( renderer, cubemaps, cubeuvmaps, extensions, capabilities, bindingStates, clipping ) {\n'
    for t in (a, b, 'numDirLights: lights.directional.length', 'numSpotLightShadowsWithMaps: lights.numSpotLightShadowsWithMaps', 'numLightProbes: lights.numLightProbes'):
        if src.count(t) != 1: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + t.strip())
    src = src.replace(b, """const PAV_OHNE_LICHT = { directional: [], point: [], spot: [], spotLightMap: [], rectArea: [], hemi: [], directionalShadowMap: [], pointShadowMap: [], spotShadowMap: [], numSpotLightShadowsWithMaps: 0, numLightProbes: 0 },
	PAV_OHNE_SCHATTEN = [],
	pavMitLicht = m => m.isMeshLambertMaterial || m.isMeshToonMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial || m.isShadowMaterial || ( m.isShaderMaterial && m.lights === true ); // (materialNeedsLights of WebGLRenderer)
""" + b).replace(a, a + """
		if ( ! pavMitLicht( material ) ) { // pavillon: viz3/build.py three_ohne_doppelte

			lights = PAV_OHNE_LICHT;
			shadows = PAV_OHNE_SCHATTEN;

		}
""")
    # the same for the haze: a material that takes no part in it (fog: false) gets one key in a scene with and without haze
    c = 'const fog = scene.fog;\n\t\tconst geometry = object.geometry;'
    if src.count(c) != 1: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + c)
    src = src.replace(c, c.replace('scene.fog;', 'material.fog === true ? scene.fog : null; // pavillon'))
    # natur-fluss: a program the driver is still working on holds up no picture – before three looks into it (which waits for it) it asks pavWarte (src/render/programme.js)
    for d, e in (('program = getProgram( material, scene, object );\n\n\t\t\t}\n\n\t\t\tlet refreshProgram = false;', 'if ( _this.pavWarte !== undefined && _this.pavWarte( program, material, object, scene ) === false ) return null; // pavillon\n\n\t\t\tlet refreshProgram = false;'),
                 ('const program = setProgram( camera, scene, geometry, material, object );\n\n\t\t\tstate.setMaterial(', 'if ( program === null ) return; // pavillon\n\n\t\t\tstate.setMaterial(')):
        if src.count(d) != 1: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + d[:60])
        src = src.replace(d, d[:d.rindex('\n\n\t\t\t') + 5] + e)
    # … and a program's text does not carry the name of the material that happened to ask for it first: the browser keeps finished programs by their text, to the letter
    d = "'#define SHADER_NAME ' + parameters.shaderName"
    if src.count(d) != 4: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + d)
    src = src.replace(d, "'#define SHADER_NAME pav'")
    # … and one program for what is seen from one side and from both: „from both“ turns the normal of a back face round, and where back faces are not drawn there is none
    # (a tenth of the lit programs were such twins). Back faces alone (BackSide) keep their own
    d = 'doubleSided: material.side === DoubleSide,'
    if src.count(d) != 1: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + d)
    src = src.replace(d, 'doubleSided: material.side !== BackSide, // pavillon')
    # … and the same text is the same program, whatever its key says: a material with an addition of its own (onBeforeCompile) gets a key of its own, but seven kinds of
    # far trees and the three rings of the sward end in the very same text. Settings (the key without the addition) and text are compared, to the letter
    for d, e in (('function acquireProgram( parameters, cacheKey ) {\n\n\t\tlet program;\n',
                  '\t\tconst pavText = cacheKey.slice( 0, cacheKey.length - String( parameters.customProgramCacheKey ).length ) + \'\\n\' + parameters.vertexShader + \'\\n\' + parameters.fragmentShader; // pavillon\n'),
                 ('program = new WebGLProgram( renderer, cacheKey, parameters, bindingStates );\n', '\t\t\tprogram.pavText = pavText;\n')):
        if src.count(d) != 1: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + d[:60])
        src = src.replace(d, d + e)
    d = 'if ( preexistingProgram.cacheKey === cacheKey ) {'
    if src.count(d) != 1: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + d)
    src = src.replace(d, 'if ( preexistingProgram.cacheKey === cacheKey || preexistingProgram.pavText === pavText ) {')
    # … and no questions to the graphics card for the sake of warnings: three asked every program for three logs when it was first used, and each question waits until the
    # card has done all that was sent to it before. Did it fail is one question (its answer comes with the uniforms); only then the logs are fetched and reported as before
    d = 'if ( renderer.debug.checkShaderErrors ) {\n\n\t\t\tconst programLog'
    if src.count(d) != 1: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + d[:60])
    src = src.replace(d, d.replace('checkShaderErrors )', 'checkShaderErrors && gl.getProgramParameter( program, gl.LINK_STATUS ) === false )'))
    # V61: … and the eleven numbers of lights go into a program's text in one walk through it, not in eleven – each made a new copy of fifty thousand letters, for three hundred texts
    d = 'return string\n\t\t.replace( /NUM_DIR_LIGHTS/g, parameters.numDirLights )'; i = src.find(d); j = src.find('.replace( /NUM_POINT_LIGHT_SHADOWS/g, parameters.numPointLightShadows );', i)
    if i < 0 or j < i or j - i > 1200: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): replaceLightNums')
    import re as _re
    namen = _re.findall(r'\.replace\( /(NUM_\w+)/g, ([\w.]+) \)', src[i:src.index(';', j) + 1])
    if len(namen) != 11: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): replaceLightNums ' + str(len(namen)))
    src = src[:i] + 'const Z = { ' + ', '.join('%s: %s' % q for q in namen) + ' }; // pavillon\n\treturn string.replace( /' + '|'.join(n for n, _ in sorted(namen, key=lambda q: -len(q[0]))) + '/g, n => Z[ n ] );' + src[src.index(';', j) + 1:]
    # natur-start: a file whose progress nobody watches is read by the browser itself. three took every one apart into pieces of 64 kB in the page and put them together again, twenty megabytes at a start
    d = "if ( typeof ReadableStream === 'undefined' || response.body === undefined || response.body.getReader === undefined ) {"
    if src.count(d) != 1: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + d[:60])
    src = src.replace(d, d.replace(' ) {', ' || ! loading[ url ].some( c => c.onProgress ) ) { // pavillon'))
    # V65: a further texture object for a picture that is on the graphics card already needs no look at the picture itself. three asks for it only to see whether it is there, and a phone,
    # whose page has let go of the picture (src/core/netz_leicht.js), read it back for that answer
    d = 'const image = texture.image;\n\n\t\t\tif ( image === null ) {'
    if src.count(d) != 1: sys.exit('three.module.js sieht anders aus als erwartet (neue Fassung?): ' + d[:60])
    src = src.replace(d, d.replace('= texture.image;', '= texture.source.version === properties.get( texture.source ).__version ? texture.source : texture.image; // pavillon'))
    ziel = os.path.join(H, 'node_modules', '.pav'); os.makedirs(ziel, exist_ok=True)
    f = os.path.join(ziel, 'three.%s.module.js' % hashlib.sha1(src.encode()).hexdigest()[:8]) # (natur-fluss: named by what is in it – work folders that share node_modules wrote over each other's)
    if not os.path.exists(f) or open(f, encoding='utf8').read() != src:
        open(f + '.%d' % os.getpid(), 'w', encoding='utf8').write(src); os.replace(f + '.%d' % os.getpid(), f)
    n = os.path.join(H, 'node_modules', 'three', 'examples')
    # laden: the rounded box worked out once per shape, the same numbers (src/boot/laden_rundbox.js); an exact path goes before the folder's alias
    return ['--alias:three=' + f, '--alias:three/examples=' + n, '--alias:three/addons=' + os.path.join(n, 'jsm'),
            '--alias:three/examples/jsm/geometries/RoundedBoxGeometry.js=' + os.path.join(H, 'src', 'boot', 'laden_rundbox.js')]
cmd = ['npx', '--yes', 'esbuild@0.24.0', os.path.join(H, 'src', '_main.js'), '--bundle', '--format=esm', '--target=es2020', '--outfile=' + os.path.join(D, 'app.js'), '--log-level=warning']
_drei = three_ohne_doppelte(); cmd += _drei
if minify: cmd.append('--minify')
r = subprocess.run(cmd, cwd=H, capture_output=True, text=True)
if r.returncode: print(r.stdout, r.stderr); sys.exit(1)
if r.stderr.strip(): print(r.stderr[:2000])
app = open(os.path.join(D, 'app.js')).read()
# (V60: a browser keeps a program whose letters all fit into one byte in half the memory, 19 MB instead of 38 – and forty-eight dashes and quotation marks in patterns, the only letters
# esbuild leaves as they are, made all of it wide. Written as numbers they mean the same)
schmal = lambda t: re.sub('[^\x00-\xff]', lambda m: json.dumps(m[0])[1:-1], t)
app = schmal(app)
# natur-start: the program begins when what earlier visits worked out is there (shell/head.html PAV_VORRAT, src/boot/laden_vorrat.js), at most a second and a half later. PAV_BUILD.h names
# this very program and its page; PAV_BUILD.q names, group by group, the source files that work out what is kept (src/boot/laden_vorrat.json) – as long as their text stays the same, and
# three.js, what an older version of the program put away is still good
def vorrat_marken(drei):
    S = os.path.join(H, 'src'); T = json.load(open(os.path.join(S, 'boot', 'laden_vorrat.json'), encoding='utf8'))
    def text(p):
        L = sorted(glob.glob(os.path.join(S, p, '**', '*.*'), recursive=True)) if p.endswith('/') else [os.path.join(S, p)]
        return ''.join(os.path.relpath(f, S) + '\n' + open(f, encoding='utf8').read() for f in L)
    return {g: hashlib.sha1((drei + ''.join(text(p) for p in T['alle'] + L)).encode()).hexdigest()[:10] for g, L in T['gruppen'].items()}
app = 'window.PAV_T1 = performance.now();\nawait (window.PAV_VORRAT && window.PAV_VORRAT.da);\n' + app
inject += 'window.PAV_BUILD.h=' + json.dumps(hashlib.sha1((app + inject).encode()).hexdigest()[:12]) + ';window.PAV_BUILD.q=' + json.dumps(vorrat_marken(' '.join(os.path.basename(x) for x in _drei if x.startswith('--alias:three=')))) + ';\n'
open(os.path.join(D, 'app.js'), 'w').write(app)
# ---- packages loaded on demand (src/lazy/*.js → dist/lazy/*.js, always minified; e.g. the Anthropic SDK for npc/ki.js) ----
# … and those of the shared folders (src/grund/lazy/) that Falko's garden asks for as well: the eye of the window „Ideen“ and the greenhouse of old windows
for _lz in sorted(glob.glob(os.path.join(H, 'src', 'lazy', '*.js'))) + [os.path.join(H, 'src', 'grund', 'lazy', n + '.js') for n in ('ideen', 'altglas', 'bauen')]:
    r = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', _lz, '--bundle', '--minify', '--format=esm', '--target=es2020',
                        '--outfile=' + os.path.join(D, 'lazy', os.path.basename(_lz)), '--log-level=warning'], cwd=H, capture_output=True, text=True)
    if r.returncode: print(r.stdout, r.stderr); sys.exit(1)
# feat/piper: the WebAssembly runtime of the voices „Natürlich“ (lazy/piper.js, onnxruntime-web, 11 MB) beside its phonemizer in dist/piper/
for _ow in ('ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs'):
    _ow = os.path.join(H, 'node_modules', 'onnxruntime-web', 'dist', _ow)
    if os.path.exists(_ow): os.makedirs(os.path.join(D, 'piper'), exist_ok=True); _sh.copy2(_ow, os.path.join(D, 'piper', os.path.basename(_ow)))
# (it asks for a shared memory that may grow to four gigabytes. Safari on a phone sets all of that aside at once and has not got it: nothing in a picture was known there. Who starts
# it there names a smaller one, globalThis.ORT_SEITEN in pages of 64 kB – grund/ideen/id_auge.js, measured with tools/handy/probe_netz.py)
_om = os.path.join(D, 'piper', 'ort-wasm-simd-threaded.mjs')
if os.path.exists(_om):
    _ot = open(_om, encoding='utf-8').read(); _oa = 'new WebAssembly.Memory({initial:256,maximum:65536,shared:!0})'
    if _ot.count(_oa) != 1: sys.exit('build.py: the runtime of the picture model asks for its memory in another way than 1.22.0 did')
    open(_om, 'w', encoding='utf-8').write(_ot.replace(_oa, _oa.replace('65536', 'globalThis.ORT_SEITEN||65536')))
# ---- HTML ----
def shell_text():   # the page: shell/parts.txt lists its parts in order (head, CSS by area, header, 3D stage, menu, windows, tabs, notes, tail)
    lst = os.path.join(H, 'shell', 'parts.txt')
    if not os.path.exists(lst): return open(os.path.join(H, 'shell.html')).read()
    names = [ln.split('#', 1)[0].strip() for ln in open(lst)]
    return ''.join(open(os.path.join(H, 'shell', n)).read() for n in names if n)
shell = shell_text()
shell = shell.replace('<!--CREDITS-->', M['credits'])
def page(extra_head=''):   # the first script: an error while loading is shown on the loading screen (V16b5: only while loading – after that boot.js names it, the model runs on)
    js = app.replace('</script', '<\\/script')
    return shell.replace('<!--SCRIPTS-->', '<script>' + extra_head + 'window.PAV_T0=performance.now();window.addEventListener("error",e=>{if(window.PAV_LOADED||window.PAV_OHNE3D||/ResizeObserver|^Script error/i.test(e.message||""))return;const l=document.getElementById("loading");if(l){l.hidden=false;l.textContent="Das 3D-Modell konnte nicht geladen werden ("+(e.message||"Fehler")+").";}});\n' + inject + '</script>\n<script type="module">\n' + js + '\n</script>')
open(os.path.join(D, 'pavillon-ratscher.html'), 'w').write(page())
open(os.path.join(D, 'index.html'), 'w').write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + page('window.OFFLINE=!!new URLSearchParams(location.search).get("offline");') + '</body></html>')
if not fast and os.environ.get('PACK', '1') == '1': print('packed glTF', BA.pack_gltf([os.path.join(D, s) for s in ('models', 'grass', 'chars')]))
tot = sum(os.path.getsize(f) for f in glob.glob(os.path.join(D, '**', '*'), recursive=True) if os.path.isfile(f) and not f.endswith('index.html'))
print('built', len(app) // 1024, 'KB app;', 'tex', len(M['tm']), 'tex2', len(TEX2['t']), '+', len(TEX2['g']), 'model images', 'hdri', len(M['hm']), 'models', len(M['mm']), 'snd', len(M['sm']), 'sv', bool(M['svm']), '; dist total', round(tot / 1e6, 1), 'MB')

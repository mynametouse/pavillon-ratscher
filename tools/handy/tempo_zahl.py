"""What a moving picture of the garden is made of on a phone, counted in Chromium on a machine without a graphics card: nothing is drawn (tools/planer/tempo_zaehler.js), everything the page does for it
stays. Calls, triangles, who they belong to, the page's own callbacks and its busiest functions. Milliseconds are this machine's and only good for comparing.
    python tools/handy/tempo_zahl.py <folder with planer/ … > <out> seite <plan> <wer> [extra query]      the page of tools/handy/tempo_mess.js, as Safari gets it on the Mac
    python tools/handy/tempo_zahl.py <folder> <out> wer <state: '' alt namen> [garden]                     the largest posts at four places (viz3/planer/bauen3d.py … --schnell for names: 'namen')"""
import collections, json, os, re, subprocess, sys, time
HIER = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HIER, '..', '..')); sys.path[:0] = [os.path.join(ROOT, 'viz3', 'test')]; import lib
folder, out, was = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]), sys.argv[3]; os.makedirs(out, exist_ok=True); PORT = int(os.environ.get('PORT', '9471')); lies = lambda p: open(p, encoding='utf8').read()
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
LAGEN = {'hoch': (375, 629), 'quer': (812, 265)}
# questions the page has to wait for until the card, or in Safari the process that draws, has answered: how many, and who asks (a phone keeps its nets on the card alone: core/netz_leicht.js)
FRAGEN = """(() => { const P = WebGL2RenderingContext.prototype, Z = (window.FRAGEN = {}), WER = new Set(['getBufferSubData', 'readPixels', 'finish', 'getError', 'checkFramebufferStatus', 'clientWaitSync', 'getProgramParameter']);
  for (const k of [...WER, 'getShaderParameter', 'getProgramInfoLog', 'getUniformLocation', 'getActiveUniform', 'getQueryParameter', 'getSyncParameter', 'getTexParameter', 'getFramebufferAttachmentParameter', 'getParameter']) { const f = P[k]; if (!f) continue;
    P[k] = function (...a) { const z = (Z[k] ??= { n: 0, mb: 0, wer: {} }); z.n++; if (k === 'getBufferSubData') z.mb += a[2].byteLength / 1e6; if (WER.has(k)) { const s = new Error().stack.split('\\n').slice(2, 11).map(l => l.trim().split(' ')[1]).join(' < '); z.wer[s] = (z.wer[s] || 0) + 1; } return f.apply(this, a); }; } })();"""
# every call to the graphics, by its name, and which programs the uniforms go to: in Safari each of them is a message to another process
RUFE = """(() => { const gl = GAME.R.getContext(), N = (window.RUFE = { n: {}, wem: {}, was: {}, tex: {}, platz: {}, bilder: MOTION.frames }), alt = [], WO = new Map(), TEX = new Map(); let pr = null, platz = 0;
  const tex = (t, k) => { const w = t && t.isTexture && GAME.R.properties.get(t).__webglTexture; if (w && !TEX.has(w)) TEX.set(w, k + ':' + (t.name || (t.image && (t.image.currentSrc || t.image.src || '').split('/').pop()) || (t.image ? t.image.width : '') + '#' + t.id).slice(0, 30)); };
  GAME.scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { const U = GAME.R.properties.get(m).uniforms || {}; for (const k in U) { const v = U[k] && U[k].value; Array.isArray(v) ? v.forEach(t => tex(t, k)) : tex(v, k); } } }); for (const t of [GAME.scene.environment]) tex(t, 'env');
  const geh = (u, v) => { for (const q of u.seq || []) q.seq ? geh(q, v + q.id + '.') : WO.set(q.addr, v + q.id); }; for (const p of GAME.R.info.programs) try { geh(p.getUniforms(), ''); } catch (e) {}
  const name = p => { const q = GAME.R.info.programs.find(x => x.program === p); return q ? q.name || q.type : '?'; };
  for (const k in gl) { let f; try { f = gl[k]; } catch (e) {} if (typeof f !== 'function') continue; alt.push([k, Object.prototype.hasOwnProperty.call(gl, k) ? f : null]);
    gl[k] = function () { N.n[k] = (N.n[k] || 0) + 1; if (k === 'useProgram') pr = arguments[0]; else if (k === 'activeTexture') platz = arguments[0] - 33984; else if (k === 'bindTexture') { const w = TEX.get(arguments[1]) || '?'; N.tex[w] = (N.tex[w] || 0) + 1; N.platz[platz] = (N.platz[platz] || 0) + 1; } else if (k.startsWith('uniform')) { const w = name(pr), u = WO.get(arguments[0]) || '?'; N.wem[w] = (N.wem[w] || 0) + 1; N.was[u] = (N.was[u] || 0) + 1; } return f.apply(gl, arguments); }; }
  N.fertig = () => { N.bilder = MOTION.frames - N.bilder; for (const [k, f] of alt) f ? (gl[k] = f) : delete gl[k]; return N; }; })()"""
# a shader drawn with for the first time, or with another kind of net: that is when Apple's graphics really makes it, and the picture waits for it
ERST = """(() => { const R = GAME.R, P = R.properties, male = R.renderBufferDirect, S = new Set(), L = (window.ERST = []);
  R.renderBufferDirect = function (c, sc, g, m, o, gr) { const r = male.call(this, c, sc, g, m, o, gr), p = P.get(m).currentProgram; if (p && !(o.isInstancedMesh && !o.count)) { const k = p.id + '|' + Object.keys(g.attributes).sort().join() + '|' + (m.transparent ? m.blending : 'x');
      if (!S.has(k)) { S.add(k); let a = o; while (a && !a.name) a = a.parent; L.push([Math.round(performance.now()), (sc === null ? 'shadow ' : '') + (m.name || m.type) + ' < ' + (a ? a.name : o.type).slice(0, 24), p.id]); } } return r; }; })()"""
srv = subprocess.Popen([sys.executable, os.path.join(HIER, 'probe_tempo.py'), str(PORT), folder, out], env=dict(os.environ, OHNE_FLICKEN='ja'), stdout=subprocess.DEVNULL); time.sleep(1.5); errs = []


def raum(b, w, h):
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=3, is_mobile=True, has_touch=True, user_agent=UA, bypass_csp=True, locale='de-DE'); pg = c.new_page(); pg.set_default_timeout(300000)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' and '404' not in m.text else None)
    if os.environ.get('MALT') != '1': pg.add_init_script(FRAGEN); pg.add_init_script("window.TEMPO_OPT = { leer: true, karte: 'Apple GPU', programmMs: 0 };"); pg.add_init_script(lies(os.path.join(ROOT, 'tools', 'planer', 'tempo_zaehler.js')))
    return c, pg


def seite(b, plan, wer, dazu=''):
    c, pg = raum(b, 375, 629); pg.goto(f'http://localhost:{PORT}/tempo.html?plan={plan}&wer={wer}' + ('&' + dazu if dazu else '')); t0 = time.time()
    while time.time() - t0 < 1100 and not os.path.exists(os.path.join(out, 'fertig')): pg.wait_for_timeout(500)
    c.close()


def gruppen(L, i, n):
    C = collections.defaultdict(lambda: [0, 0])
    for x in L: C[x[i]][0] += 1; C[x[i]][1] += x[3]
    return ' · '.join(f'{k} {v[0]}×/{v[1] / 1000:.0f}k' for k, v in sorted(C.items(), key=lambda q: -q[1][n])[:18])


def profil(pg, cdp, sek):
    """the busiest functions while it moves: ms per drawn picture, by themselves and with what they call"""
    n0 = pg.evaluate('MOTION.frames'); cdp.send('Profiler.start'); pg.wait_for_timeout(int(sek * 1000)); pr = cdp.send('Profiler.stop')['profile']; n = max(1, pg.evaluate('MOTION.frames') - n0)
    N = {k['id']: k for k in pr['nodes']}; eltern = {k: x['id'] for x in pr['nodes'] for k in x.get('children', [])}; selbst, ganz = collections.Counter(), collections.Counter()
    name = lambda k: f"{k['callFrame']['functionName'] or '(anon)'}:{k['callFrame']['lineNumber'] + 1}"
    for s, d in zip(pr['samples'], pr['timeDeltas']):
        selbst[name(N[s])] += d; k, da = s, set()
        while k is not None:
            m = name(N[k])
            if m not in da: da.add(m); ganz[m] += d
            k = eltern.get(k)
    T = lambda C, m: ' · '.join(f'{k} {v / 1000 / n:.2f}' for k, v in C.most_common(m) if not k.startswith(('(root)', '(idle)')))
    print(f'      {n} pictures in {sek} s. Functions by themselves (ms a picture): {T(selbst, 34)}\n      with what they call: {T(ganz, 60)}', flush=True)


def posten(b, stand, garten):
    for lage in os.environ.get('LAGE', 'hoch quer').split():
        w, h = LAGEN[lage]; c, pg = raum(b, w, h); E = pg.evaluate; J = lambda s: json.loads(E(f'JSON.stringify({s})'))
        pg.goto(f"http://localhost:{PORT}/{stand + '/' if stand else ''}planer/garten.html?beispiel=eben&gg&novoegel{os.environ.get('DAZU', '')}", wait_until='commit'); pg.wait_for_function('window.PAV_LOADED && window.GG && GG.on && window.ENTEIN && (!window.DETAIL || DETAIL.ready)', polling=200)
        pg.wait_for_timeout(3000); E(lies(os.path.join(ROOT, 'tools', 'planer', 'tempo_orte.js'))); E("document.querySelector('#gpankunft [data-an=selbst]')?.click()"); pg.wait_for_timeout(1000)
        if garten:
            pg.wait_for_function('(ENTEIN.vor(), ENTEIN.stand.plaetze.length)', polling=500); print('the shelf:', E('ENTEIN.stand.plaetze.join(" ")')); E(f"(() => {{ const p = ENTEIN.stand.plaetze; window.__g = p.includes('{garten}') ? '{garten}' : p[0]; ENTEIN.zeige(window.__g); }})()")
            pg.wait_for_function('ENTEIN.stand.gezeigt === window.__g && !ENTEIN.stand.wird && !GGIDEEN.laeuft && !GB3D.steigt()', polling=300); pg.wait_for_timeout(6000); print('laid:', E('window.__g + ", " + GBAU.state.items.length + " things"'))
        E(ERST); cdp = c.new_cdp_session(pg); cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 500})
        for ort in ('vogel', 'fuss'):
            print(f"\n== {stand or 'jetzt'} · {garten or 'the example as it is'} · {lage} {w} × {h} · {ort}", flush=True)
            E("GG.ansicht('vogel', { ganz: true })" if ort == 'vogel' else "(() => { const I = GBAU.state.items, m = v => v.sort((a, b) => a - b)[v.length >> 1]; GG.ansicht('fuss', I.length ? { x: m(I.map(i => i.x)) + 2, y: m(I.map(i => i.y)) + 2, yaw: 220 } : undefined); })()"); pg.wait_for_timeout(4500)
            E("(() => { window.__an = true; const a = { az: GAME.P.az, yaw: GAME.P.yaw }, t0 = performance.now(), fuss = GAME.P.mode === 'walk'; if (fuss) dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true })); const f = () => { if (!window.__an) { dispatchEvent(new KeyboardEvent('keyup', { key: 'w', bubbles: true })); return; } const s = (performance.now() - t0) / 1000; if (fuss) GAME.P.yaw = a.yaw + 45 * s; else GAME.P.az = a.az + 30 * s; GAME.render(); requestAnimationFrame(f); }; requestAnimationFrame(f); KERN.profile(true); window.__f0 = MOTION.frames; })()")
            pg.wait_for_timeout(3500); T = J('[KERN.profile(), MOTION.frames - window.__f0]'); E('KERN.profile(false); 0'); n = max(1, T[1])
            print('   callbacks (ms a picture): ' + ' · '.join(f"{k} {v['ms'] / n:.2f}" for k, v in sorted(T[0].items(), key=lambda q: -q[1]['ms'])[:16] if v['ms'] / n >= 0.01), '· all', round(sum(v['ms'] for v in T[0].values()) / n, 2), flush=True)
            profil(pg, cdp, 4)
            E(RUFE); pg.wait_for_timeout(3000); Z = J('RUFE.fertig()'); n = max(1, Z['bilder']); O = lambda D, m: ' · '.join(f'{k} {v / n:.1f}' for k, v in sorted(D.items(), key=lambda q: -q[1])[:m])
            print(f"   calls to the graphics a picture: {sum(Z['n'].values()) / n:.0f}: {O(Z['n'], 26)}\n      uniforms, whose: {O(Z['wem'], 22)}\n      … and which: {O(Z['was'], 60)}\n      pictures bound: {len(Z['tex'])} different ones, {O(Z['tex'], 40)}\n      … to which place: {O(Z['platz'], 17)}", flush=True)
            # … and for fifteen seconds, whom it waits for, which shader programs are new, and which pictures took long
            E('''for (const k in FRAGEN) delete FRAGEN[k]; window.__f0 = MOTION.frames; window.__pr = new Set(GAME.R.info.programs); window.__lang = []; window.__sh = SHADOWN.n; window.__wer = {}; window.__strahl = { b: -1, n: 0, L: [] };
                { let v = DIRTY.shadow; Object.defineProperty(DIRTY, 'shadow', { configurable: true, get: () => v, set(x) { if (x && !v) { const s = new Error().stack.split('\\n').slice(2, 7).map(l => l.trim().split(' ')[1]).join(' < '); __wer[s] = (__wer[s] || 0) + 1; } v = x; } });
                  const P = THREE.Raycaster.prototype; for (const k of ['intersectObject', 'intersectObjects']) { const f = P[k]; if (f.__alt) continue; P[k] = function (...a) { const z = __strahl; if (z.b !== MOTION.frames) { if (z.n > 2) z.L.push(z.n); z.b = MOTION.frames; z.n = 0; } z.n++; return f.apply(this, a); }; P[k].__alt = f; } } { let t0 = 0; const f = t => { if (!window.__an) return; if (t0 && t - t0 > 24) __lang.push(Math.round(t - t0)); t0 = t; requestAnimationFrame(f); }; requestAnimationFrame(f); } 0'''); pg.wait_for_timeout(15000); Z, n = J('[FRAGEN, MOTION.frames - window.__f0]');
            print('   long pictures (ms):', J('__lang'), '· the sun’s shadows drawn anew', E('SHADOWN.n - __sh'), '×, asked for by', J('__wer'), '· rays in one picture, where more than two', J('__strahl.L')); N = J('''(() => { const wer = new Map(); GAME.scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { const q = GAME.R.properties.get(m).programs; if (!q || !q.values) continue; for (const p of q.values()) if (!__pr.has(p) && !wer.has(p)) { let a = o; while (a && !a.name) a = a.parent; wer.set(p, (m.name || m.type) + ' @ ' + ((a && a.name) || o.type)); } } }); return GAME.R.info.programs.filter(p => !__pr.has(p)).map(p => wer.get(p) || p.name); })()'''); print('   new programs:', N)
            print(f'   questions to the card in {n} pictures: ' + ' · '.join(f"{k} {z['n']}" + (f" ({z['mb']:.1f} MB)" if z['mb'] else '') for k, z in sorted(Z.items(), key=lambda q: -q[1]['n'])))
            for k, z in Z.items():
                for w, m in sorted(z['wer'].items(), key=lambda q: -q[1])[:6]: print(f'      {k} {m}× {w[:330]}')
            E('window.__an = false; 0'); pg.wait_for_timeout(400); Z = J('ERST.splice(0)'); t0 = Z[0][0] if Z else 0
            print(f"   drawn with for the first time here: {len(Z)} shaders and kinds of nets: " + ' · '.join(f'{n} ({(t - t0) / 1000:.1f} s)' for t, n, _ in Z[:70])); L = E('TEMPO_WER()')
            for a in ('Bild', 'Schatten', 'Durchgang'):
                X = [x for x in L if x[0] == a]; print(f"   {a}: {len(X)} calls, {sum(x[3] for x in X) / 1e6:.3f} million triangles")
                if X and a != 'Durchgang':
                    for t, i in (('things', 1), ('materials', 2)): print(f'      {t}, most triangles: {gruppen(X, i, 1)}\n      {t}, most calls:     {gruppen(X, i, 0)}')
            sys.stdout.flush()
        c.close()


try:
    with lib.browser() as b:
        if was == 'seite': seite(b, *sys.argv[4:7])
        else: posten(b, sys.argv[4], sys.argv[5] if len(sys.argv) > 5 else '')
finally: srv.terminate()
if was == 'seite':
    subprocess.run([sys.executable, os.path.join(HIER, 'probe_tempo.py'), '--tafel', out]); L = lies(os.path.join(out, 'probe.jsonl')) if os.path.exists(os.path.join(out, 'probe.jsonl')) else ''
    if '"Abbruch"' in L or '"fertig"' not in L or re.search(r'"fehler": \[[^\]]|"glFehler": [1-9]', L): errs.append('NOT THROUGH, or with errors')
for e in errs[:12]: print(e)
sys.exit(1 if errs else 0)

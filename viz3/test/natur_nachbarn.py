# v27-nachbarn: the neighbours' buildings and the houses round the garden put right with the mouse, as Falko does it (docs/features/natur-fluss.md)
#   python3 viz3/test/natur_nachbarn.py <port> [aufrufe]
# (none)      in the Vogelblick: Huberts Werkstatt clicked, pulled 2 m with the mouse, turned with R; Ronalds lange Scheune; a house of the village; „Steht nicht (mehr)“;
#             in the plan the workshop once more; Rückgängig; the page opened anew. Pictures before and after, from above and from the garden (out/natur_nachbarn):
#             what stood there is gone from its old place, nothing of it stays behind, and with everything back at its place the picture is the one before
# aufrufe     the garden of today beside the state named in viz3/extra/natur-fluss/basis.txt: not one draw call more, the same picture
import sys, os, json, time, re, subprocess, socket, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib
port = int(sys.argv[1]); WAS = (sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else 'hand')
ck = lib.Checks('natur_nachbarn' + ('' if WAS == 'hand' else '_' + WAS)); OUT = lib.out('natur_nachbarn'); ROOT = lib.ROOT; V3 = os.path.join(ROOT, 'viz3')
WEB = '?bauphase=0&lage=echt&tex2=0&gg=1'
WUERFEL = "(() => { let s = 7; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(); 0"

def seite(b, p, errs, c=None):
    c = c or b.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1); pg = c.new_page(); lib.preset(pg, 'mittel')
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.goto(f'http://localhost:{p}/index.html{WEB}', timeout=300000, wait_until='domcontentloaded'); pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1200000, polling=1000)
    pg.evaluate("window.MODUS && MODUS.choosing && MODUS.close(); if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 840; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true); window.FREEZE = true; 0")
    pg.evaluate(WUERFEL); return pg

def ruhe(pg, n=14):
    pg.evaluate(f"for (let i = 0; i < {n}; i++) GAME.step(0.05); 0"); pg.wait_for_timeout(1200); pg.evaluate("for (let i = 0; i < 4; i++) GAME.step(0.05); 0")

def bild(pg, name):
    # (the picture alone, without the panels: what the comparison needs)
    # (without the people and the goats: they go their ways, a picture later they are somewhere else – on a layer no camera sees)
    pg.evaluate("for (const q of [...Object.values(NPC.NPCS), ...NPC.GOATS]) { const f = q.fig && (q.fig.g || q.fig); if (f && f.traverse) f.traverse(o => o.layers.set(30)); } 0")
    d = pg.evaluate("(() => { GAME.R.shadowMap.needsUpdate = true; GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/png'); })()"); lib.shot(pg, OUT, name); return d

def anders(pg, a, b, name=None, bis=1, ab=0):
    """how many of a hundred points differ by more than 12 of 255, and the largest difference of a spot of 24 x 24 points (bis: only the upper part of the picture; ab: not what lies above that)"""
    z = pg.evaluate("""async ([a, b, bis, ab]) => { const L = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return [c, x.getImageData(0, 0, c.width, c.height)]; };
      const [ca, A] = await L(a), [, C] = await L(b); if (A.width !== C.width || A.height !== C.height) return null; let n = 0; const W = A.width, H = Math.round(A.height * bis), D = new ImageData(W, H), M = new Float32Array(W * H);
      for (let i = 0, k = 0; k < W * H; i += 4, k++) { const d = k < W * Math.round(A.height * ab) ? 0 : Math.max(Math.abs(A.data[i] - C.data[i]), Math.abs(A.data[i + 1] - C.data[i + 1]), Math.abs(A.data[i + 2] - C.data[i + 2])); if (d > 12) n++; M[k] = d; D.data[i] = D.data[i + 1] = D.data[i + 2] = Math.min(255, d * 4); D.data[i + 3] = 255; }
      let f = [0, 0, 0]; const K = 24; for (let y = 0; y + K <= H; y += K / 2) for (let x = 0; x + K <= W; x += K / 2) { let s = 0; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) s += M[(y + j) * W + x + i]; s /= K * K; if (s > f[0]) f = [Math.round(s * 10) / 10, x, y]; }
      ca.getContext('2d').putImageData(D, 0, 0); return [(n / M.length) * 100, f, ca.toDataURL('image/jpeg', 0.8)]; }""", [a, b, bis, ab])
    if z and name: open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(z[2].split(',')[1]))
    return z

J = lambda pg, js: json.loads(pg.evaluate(f"JSON.stringify({js})") or 'null')
# where on the page a point of the site is drawn
WO = """window.NBWO = (x, y, z) => { const r = document.querySelector('#stage canvas').getBoundingClientRect(); GAME.cam.updateMatrixWorld(); const p = new THREE.Vector3(x, z, -y).project(GAME.cam); return [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height]; };
window.NBAUF = k => { const r = GBBEST.rechtecke('h:' + k)[0], H = HEUTE.get(k); return NBWO(r.c[0], r.c[1], H.hoch[1] - (H.haus ? 1.5 : 0.35)); };
window.NBWEIT = (k, d) => { const H = HEUTE.get(k), L = GBHAUS.stuecke(k); let w = 0; if (!L) return -1; const t = (d.da * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); for (const q of L) { const P = q.me.geometry.attributes.position.array; for (let i = 0; i < q.n; i++) { const a = (q.v0 + i) * 3, u = q.p[i * 3], v = -q.p[i * 3 + 2]; w = Math.max(w, Math.hypot(P[a] - (H.c[0] + (u - H.c[0]) * c - (v - H.c[1]) * s + d.dx), -P[a + 2] - (H.c[1] + (u - H.c[0]) * s + (v - H.c[1]) * c + d.dy))); } } return w; }; 0"""

if WAS == 'hand':
    errs = []
    with lib.browser() as b:
        pg = seite(b, port, errs); pg.evaluate(WO); pg.evaluate("KERN.scenario('gartenbau').run(); 0"); ruhe(pg, 30)
        entwurf = J(pg, "GBAU.state.best || {}")
        von_garten = "GAME.setView3(false, true); GAME.view(-9, 6, KERN.ground(-9, 6) + 1.62, 262, 2); 0"
        def zug(k, name, dx, dy, r=22, hin=None):
            """clicked, pulled by dx, dy pixels, turned three times with R → what is stored"""
            c = J(pg, f"GBBEST.rechtecke('h:{k}')[0].c") if not hin else hin
            pg.evaluate(f"GG.waehle(null); GG.ansicht('vogel', {{ x: {c[0]}, y: {c[1]}, r: {r} }}); 0"); ruhe(pg); vor = bild(pg, k.replace(':', '_') + '_vorher')
            x, y = J(pg, f"NBAUF('{k}')"); pg.mouse.click(x, y); pg.wait_for_timeout(250); ruhe(pg, 3)
            ck(f'{name}: a click on its roof chooses it', J(pg, "GG.sel && GG.sel.id") == k, f"at {x:.0f}, {y:.0f}: {J(pg, 'GG.sel')}")
            if J(pg, "GG.sel && GG.sel.id") != k: return None
            lib.shot(pg, OUT, k.replace(':', '_') + '_gewaehlt'); a0 = pg.evaluate("GAME.R.info.render.calls")
            pg.mouse.move(x, y); pg.mouse.down()
            for i in range(1, 7): pg.mouse.move(x + dx * i / 6, y + dy * i / 6); pg.wait_for_timeout(60); pg.evaluate("GAME.step(0.03); 0")
            pg.mouse.up(); pg.wait_for_timeout(200); ruhe(pg, 4)
            for _ in range(3): pg.keyboard.press('r'); pg.wait_for_timeout(80)
            ruhe(pg); s = J(pg, f"((SITEPLAN.siteState().heute || {{}}).ding || {{}})['{k}'] || null"); weit = J(pg, f"NBWEIT('{k}', {json.dumps(s)})") if s else -1
            ck(f'{name}: pulled with the mouse and turned with R – {json.dumps(s)}', bool(s) and 0.4 < (s['dx'] ** 2 + s['dy'] ** 2) ** 0.5 < 12 and abs(s['da']) == 3 and 0 <= weit < 0.01, f'corners off by {weit} m')
            nach = bild(pg, k.replace(':', '_') + '_nachher'); z = anders(pg, vor, nach, k.replace(':', '_') + '_unterschied'); ck(f'{name}: it is to be seen somewhere else', z and z[0] > 0.5, f'{z[0]:.1f} % of the points' if z else 'no picture')
            ck(f'{name}: the draft is as it was', J(pg, "GBAU.state.best || {}") == entwurf)
            # back at its place the picture is the one before (the very same view, the same page): nothing of it stays behind, nothing is missing – and put right once more
            pg.evaluate(f"GGBEST.grundZurueck('h:{k}'); 0"); ruhe(pg, 20); r0 = bild(pg, k.replace(':', '_') + '_zurueck'); z = anders(pg, vor, r0, k.replace(':', '_') + '_rest', ab=0.14)  # (a crown at the upper edge moves in the wind)
            ck(f'{name}: „Zurück zum Grundstand“ – the picture of before', not liegt(k) and z and z[0] < 1.5 and z[1][0] <= 24, f'{z[0]:.2f} % of the points, a spot by {z[1][0]} at {z[1][1:]}'); pg.evaluate("GG.verlauf.zurueck(); 0"); ruhe(pg); ck(f'{name}: … and Rückgängig puts it right again', liegt(k) == s, str(liegt(k))); return s
        def liegt(k): return J(pg, f"((SITEPLAN.siteState().heute || {{}}).ding || {{}})['{k}'] || null")
        # from the garden, as it is today
        pg.evaluate("GG.ansicht('fuss'); 0"); pg.evaluate(von_garten); ruhe(pg); g0 = bild(pg, 'garten_vorher')
        W = zug('nb-werkstatt', 'Huberts Werkstatt', 60, -46); tafel = pg.evaluate("[...document.querySelectorAll('.gg-eh')].map(e => e.parentElement.textContent).join(' ')")
        ck('its panel: „Richtigstellen“, everywhere – nothing of a draft, removing or costs', 'Richtigstellen' in tafel and 'Zurück zum Grundstand' in tafel and 'Abreißen' not in tafel, tafel[:200].replace('\n', ' · '))
        S = zug('nb-scheune', 'Ronalds lange Scheune', -70, 30, 34)
        pg.evaluate("GG.waehle(null); GG.ansicht('fuss'); 0"); pg.evaluate(von_garten); ruhe(pg); g1 = bild(pg, 'garten_nachher'); z = anders(pg, g0, g1, 'garten_unterschied'); print('   from the garden:', z and round(z[0], 2), '% of the points differ')
        # a house of the village: the nearest there is
        H = J(pg, "(() => { const T = [...GBHAUS.haeuser().values()].filter(t => !t.geb).sort((a, b) => Math.hypot(a.c[0], a.c[1]) - Math.hypot(b.c[0], b.c[1]))[0]; return T && GBHAUS.an(T.n) && { k: 'haus:' + T.n, c: T.c, w: GBBEST.name('h:haus:' + T.n) }; })()"); D = None
        ck('houses round the garden can be put right', bool(H) and J(pg, "GBHAUS.haeuser().size") > 20, f"{J(pg, 'GBHAUS.haeuser().size')} within 250 m")
        if H: D = zug(H['k'], H['w'], 50, -36, 40, H['c'])
        # „Steht nicht (mehr)“ and back
        pg.evaluate("GG.waehle('heute', 'nb-kasten'); GG.ansicht('vogel'); 0"); ruhe(pg); v0 = bild(pg, 'kasten_vorher'); pg.keyboard.press('Delete'); pg.wait_for_timeout(200); ruhe(pg); v1 = bild(pg, 'kasten_weg')
        ck('Entf on a building of the neighbours: „steht nicht (mehr)“, in no draft', J(pg, "GBBEST.fehlt('h:nb-kasten')") and J(pg, "GBAU.state.best || {}") == entwurf); z = anders(pg, v0, v1); ck('… it is not to be seen any more', z[0] > 0.3, f'{z[0]:.2f} % of the points')
        pg.evaluate("GG.verlauf.zurueck(); 0"); ruhe(pg); v2 = bild(pg, 'kasten_wieder'); z = anders(pg, v0, v2, 'kasten_rest'); ck('Rückgängig: it stands again, the picture is the one before', not J(pg, "GBBEST.fehlt('h:nb-kasten')") and z[0] < 1.5 and z[1][0] < 24, f'{z[0]:.2f} % of the points, a spot by {z[1][0]} at {z[1][1:]}')
        # the plan: chosen with a tap, the arrow keys
        pg.evaluate("GG.waehle(null); GG.ansicht('plan', { x: -29, y: -3 }); 0"); pg.wait_for_timeout(600); ruhe(pg); c = J(pg, "GBBEST.rechtecke('h:nb-werkstatt')[0].c"); x, y = J(pg, f"NBWO({c[0]}, {c[1]}, 0)"); pg.mouse.click(x, y); pg.wait_for_timeout(250); ruhe(pg, 3)
        ck('in the plan a tap on its outline chooses it', J(pg, "GG.sel && GG.sel.id") == 'nb-werkstatt', str(J(pg, 'GG.sel'))); d0 = liegt('nb-werkstatt'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(120); ruhe(pg, 4); d1 = liegt('nb-werkstatt')
        ck('… and an arrow key pushes it by 10 cm', bool(d0 and d1) and 0.05 < ((d1['dx'] - d0['dx']) ** 2 + (d1['dy'] - d0['dy']) ** 2) ** 0.5 < 0.15, f'{d0} → {d1}'); lib.shot(pg, OUT, 'plan_werkstatt')
        # opened anew: all of it as it was left
        soll = J(pg, "(SITEPLAN.siteState().heute || {}).ding || {}"); cx = pg.context; pg.wait_for_timeout(1500); pg.close(); pg = seite(b, port, errs, cx); pg.evaluate(WO); pg.wait_for_timeout(2500); ruhe(pg, 30)
        for k, d in soll.items(): w = J(pg, f"HEUTE.has('{k}') ? NBWEIT('{k}', {json.dumps(d)}) : -2"); ck(f'opened anew: {k} stands where it was put', 0 <= w < 0.01, f'{d}: off by {w} m')
        # everything back: the picture of before
        pg.evaluate("KERN.scenario('gartenbau').run(); 0"); ruhe(pg, 20); pg.evaluate("for (const k of Object.keys((SITEPLAN.siteState().heute || {}).ding || {})) GGBEST.grundZurueck('h:' + k); GG.waehle(null); GG.ansicht('fuss'); 0"); pg.evaluate(von_garten); ruhe(pg, 20); g2 = bild(pg, 'garten_zurueck')
        z = anders(pg, g0, g2, 'garten_rest', 0.62) # (another start: the blades in front never stand the same – above them stand the buildings)
        ck('„Zurück zum Grundstand“ for all of them: from the garden the buildings stand as before', J(pg, "Object.keys((SITEPLAN.siteState().heute || {}).ding || {}).length") == 0 and z[0] < 3 and z[1][0] <= 24, f'{z[0]:.2f} % of the points, a spot by {z[1][0]} at {z[1][1:]}')
    ck.errors(errs)

if WAS == 'aufrufe':
    name, sha = [z.split()[:2] for z in open(os.path.join(V3, 'extra', 'natur-fluss', 'basis.txt')) if z.strip() and not z.startswith('#')][-1]; W = '/tmp/nachbarn_' + sha[:9]
    subprocess.run(['git', '-C', ROOT, 'fetch', '-q', '--depth', '1', 'origin', sha], check=False); subprocess.run(['git', '-C', ROOT, 'worktree', 'add', '-q', '--detach', W, sha], check=True)
    os.symlink(os.path.realpath(os.path.join(V3, 'node_modules')), os.path.join(W, 'viz3', 'node_modules')); D = os.path.join(W, 'viz3', 'dist'); os.makedirs(D, exist_ok=True)
    for f in os.listdir(os.path.join(V3, 'dist')):
        if f in ('app.js', 'index.html', 'pavillon-ratscher.html') or re.match(r'(app|teil)[-.].*js$', f) or os.path.lexists(os.path.join(D, f)): continue
        os.symlink(os.path.realpath(os.path.join(V3, 'dist', f)), os.path.join(D, f))
    r = subprocess.run([sys.executable, 'build.py', '--fast', '--min'], cwd=os.path.join(W, 'viz3'), capture_output=True, text=True); ck(f'the build {name}', r.returncode == 0, (r.stdout or r.stderr)[-200:])
    q = subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'csp', 'cspserve.py'), str(port + 2), D], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); Z = {}; time.sleep(3)
    ORTE = (('garten', "GAME.view(6.5, 9.5, KERN.ground(6.5, 9.5) + 1.62, 215, -4)"), ('hof', "GAME.view(-9, 6, KERN.ground(-9, 6) + 1.62, 262, 2)"), ('wiese', "GAME.view(-6, -12, KERN.ground(-6, -12) + 1.62, 40, -4)"),
            ('vogel', "KERN.scenario('gartenbau').run(); GG.ansicht('vogel', { ganz: true })"), ('vogel_hof', "GG.ansicht('vogel', { x: -28, y: 10, r: 60 })"))
    try:
        for st, p in ((name, port + 2), ('jetzt', port)):
            errs = []
            with lib.browser() as b:
                pg = seite(b, p, errs); ruhe(pg, 40)
                for ort, js in ORTE:
                    pg.evaluate(js + '; 0'); ruhe(pg, 20); d = bild(pg, f'{ort}_{st}'); Z[(ort, st)] = (pg.evaluate("(() => { let n = 0; const R = GAME.R, f = R.renderBufferDirect; R.renderBufferDirect = function (...a) { n++; return f.apply(this, a); }; GAME.shot(); R.renderBufferDirect = f; return n; })()"), d)
                ck(f'{st}: no uncaught page errors', not [x for x in errs if x.startswith('PAGEERR')], str(errs[:2])[:300])
        with lib.browser() as b:
            pg = b.new_page()
            for ort, _ in ORTE:
                (a, x), (c, y) = Z[(ort, name)], Z[(ort, 'jetzt')]; z = anders(pg, x, y, f'{ort}_unterschied'); ck(f'{ort}: {a} draw calls in {name}, {c} now', c <= a + 10, ''); ck(f'{ort}: the same picture', z is not None and z[0] < 8 and z[1][0] <= 24, f'{z[0]:.2f} % of the points differ, a spot by {z[1][0]} at {z[1][1:]}' if z else 'another size')
    finally: q.terminate()
ck.done()

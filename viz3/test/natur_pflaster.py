# v65-dinge (Falko, 30.12.2026: „Fokus auf allg. Gartenplaner“): paving (gbau/gb_pflaster.js, gb_pflaster3d.js) and the everyday things that came with it (gg/gg_alltag_auto.js,
# gg_alltag_mehr.js), as somebody sees them who plans a drive.
#   pflaster   a drive in each of the three coverings, drawn by one program for all, within what a graphics card allows and without an early return (docs/planer/grafik.md);
#              its properties offer what fits it and nothing else; the list counts gravel, chippings, stones, edging
#   auto       the car from the shelf, set on the drive with the mouse: along it, on the paving and not in it; where the ground falls it leans as the ground does
#   uhr        the sundial's plate looks north however its pedestal is turned, its shadow falls away from the sun
#   dinge      each new thing stands in the garden, as large as its card says
#   bilder     pictures to look at: out/natur_pflaster/
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9421 --serve natur_pflaster            (some: natur_pflaster:auto+uhr)
#   natur_pflaster:planer              the same in the general planner on a slope (bash viz3/planer/bauen.sh viz3/dist/planer before)
import sys, os, json, time, math, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools', 'planer'))
import lib, glsl
port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
PLANER = 'planer' in only
only -= {'planer'}
OUT = lib.out('natur_pflaster'); ck = lib.Checks('natur_pflaster'); errs = []
# where the drive runs: the open meadow east of the garden; in the planner's invented garden on a slope from the street down to the garage
FAHRT = [[-5.8, 24.0], [-7.2, 18], [-8.9, 9.4]] if PLANER else [[24.5, -23], [30, -19], [34.5, -13.5]]
NEU = ['al-auto', 'al-matschkueche', 'al-sonnenuhr', 'al-vogelscheuche', 'al-slackline', 'al-schach', 'al-reck', 'al-ampelschirm', 'al-fahnenmast', 'al-kreidetafel']
FANG = """(() => { const P = WebGL2RenderingContext.prototype, s0 = P.shaderSource; window.FRAG = []; P.shaderSource = function (s, t) { if (/uniform vec4 pfA/.test(t)) FRAG.push(t); return s0.call(this, s, t); }; })();"""
HELP = r"""window.TP = {
  leer() { for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); GG.waehle(null); GG.arm(null); },
  ding(d, x, y, az = 0) { const m = GBINNEN.ding(d).mass; return GBAU.add('ding', x, y, { az, genau: true, o: { w: +(m[0] + 0.2).toFixed(1), d: +(m[2] + 0.2).toFixed(1), h: +m[1].toFixed(1), moebel: [{ d, x: 0, y: 0, az: 90 }] } }); },
  g(id) { const t = GGINNEN.dinge(id)[0]; return t && t.g; },
  // where it touches the ground (hang): how high over the ground each of the four places lies, in metres
  fuss(id) { const t = GGINNEN.dinge(id)[0]; if (!t || !t.g) return null; const [a, b] = t.d.hang; t.g.updateWorldMatrix(true, false);
    return [[-a, b], [a, b], [-a, -b], [a, -b]].map(([x, y]) => { const v = t.g.localToWorld(new THREE.Vector3(x, 0, -y)); return +(v.y - KERN.ground(v.x, -v.z)).toFixed(3); }); },
  // how far it leans, and how steep the ground is there, in degrees
  neigung(id) { const q = TP.g(id), u = new THREE.Vector3(0, 1, 0).applyQuaternion(q.getWorldQuaternion(new THREE.Quaternion())), it = GBAU.state.items.find(k => k.id === id), G = (x, y) => KERN.ground(x, y), e = 1.2;
    return [Math.acos(Math.min(1, u.y)), Math.atan(Math.hypot(G(it.x + e, it.y) - G(it.x - e, it.y), G(it.x, it.y + e) - G(it.x, it.y - e)) / 2 / e)].map(v => +(v * 57.2958).toFixed(2)); },
  pix(x, y) { const c = GAME.cam, m = document.querySelector('#stage canvas').getBoundingClientRect(); c.updateMatrixWorld(); const v = new THREE.Vector3(x, KERN.ground(x, y) + 0.05, -y).project(c); return [m.left + (v.x + 1) / 2 * m.width, m.top + (1 - v.y) / 2 * m.height]; },
  mass(id) { const g = TP.g(id); if (!g) return null; const r = g.quaternion.clone(), p = g.parent; p.remove(g); g.quaternion.identity(); g.updateMatrixWorld(true); const b = new THREE.Box3(); g.traverse(o => { if (o.isMesh && o.name !== 'sonnenuhr-schatten') b.expandByObject(o, true); });
    p.add(g); g.quaternion.copy(r); g.updateMatrixWorld(true); const s = b.getSize(new THREE.Vector3()); return [s.x, s.y, s.z].map(v => +v.toFixed(2)); },
  platte(id) { let m = null; TP.g(id).traverse(o => { if (o.isMesh && o.userData.teil === 'norden' && (!m || o.material.map)) m = o; }); m.updateWorldMatrix(true, false); const v = new THREE.Vector3(0, 0, -1).transformDirection(m.matrixWorld), s = m.getObjectByName('sonnenuhr-schatten'), a = s && s.geometry.attributes.position;
    let c = null; if (s && s.visible) { const n = s.geometry.drawRange.count, q = new THREE.Vector3(); c = [0, 0]; for (let i = 0; i < n; i++) { q.fromBufferAttribute(a, i); s.localToWorld(q); c[0] += q.x / n; c[1] += -q.z / n; } const w = m.localToWorld(new THREE.Vector3()); c = [c[0] - w.x, c[1] + w.z]; }
    return { nord: +((Math.atan2(v.x, -v.z) * 57.2958)).toFixed(2), soll: window.LAGE && LAGE.an ? LAGE.nord ?? 2.99 : 0, schatten: c, sonne: DN.state ? [DN.state.sunAz, DN.state.sunEl] : null }; },
}; 0"""
with lib.browser() as b:
    if PLANER:
        ctx = b.new_context(viewport={'width': 1280, 'height': 720}); lib.preset(ctx, 'mittel')
        ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
        pg = ctx.new_page(); pg.add_init_script(FANG); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' and not re.search('ERR_FAILED|Content Security Policy', m.text) else None)
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&gg&novoegel', wait_until='commit')
        pg.wait_for_function("window.PAV_LOADED && window.GBAU && GBAU.on && window.GGZEICHNEN && window.GB3D", timeout=240000)
        pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d => d.close()); window.FREEZE = true; 0")
    else:
        pg = lib.page(b, 1280, 720, errs, tier='mittel'); pg.add_init_script(FANG); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
        if not pg.evaluate("!!(window.GG && GG.on)"): pg.evaluate("KERN.scenario('gartenbau').run()")
    E = pg.evaluate; E(HELP); J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')

    def steps(n=5, dt=0.05):
        for _ in range(n): E(f'GAME.step({dt})')
    def raf(n=2):
        for _ in range(n): E("new Promise(r => requestAnimationFrame(() => r()))")
    def ruhe():
        steps(6); time.sleep(0.4); steps(8); raf()
    def uhr(h): E(f"CLOCK.t = 20 * 1440 + {h} * 60; if (!DN.active) GAME.setMode('auto'); CLOCK.t = 20 * 1440 + {h} * 60; DN.update(true); 0"); lib.settle_light(pg)
    def da(ids, sek=60):
        t = time.time()
        while time.time() - t < sek:
            steps(4)
            if E(f"{json.dumps(ids)}.every(i => !!TP.g(i))"): return True
            time.sleep(0.3)
        return False
    def oben(x, y, r=22, el=52, az=118):
        E(f"GG.ansicht('vogel', {{ x: {x}, y: {y} }}); 0"); steps(4); raf(2)
        for _ in range(100):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt)"): break
            steps(1)
        E(f"GAME.orbit({az}, {el}, {r}, [{x}, {y}, KERN.ground({x}, {y})]); 0"); steps(3); raf()
    def bild(n): E("GAME.setView3 && GAME.setView3(false); 0"); lib.shot(pg, OUT, n, 0.9)
    def teil(name, fn):
        if only and name not in only: return
        t0 = time.time()
        try: fn()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'the part „{name}“ ran through', False, repr(ex)[:400])
        print('part', name, round(time.time() - t0), 's', flush=True)
    einfahrt = lambda belag, mehr='': E(f"GGZEICHNEN.neu('weg-frei', {json.dumps(FAHRT)}, Object.assign({{ belag: '{belag}', rand: 'bord', last: 'auto' }}, {{{mehr}}}), {{ b: 3 }})")
    M = FAHRT[1]; uhr(10.5)

    def pflaster():
        E("TP.leer(); 0"); v0 = E("GAME.R.info.programs.length"); L = {}
        for belag, wort in (('pflaster', 'Betonpflaster'), ('klinker', 'Klinker'), ('rasengitter', 'Rasengitter')):
            E("TP.leer(); 0"); i = einfahrt(belag); ruhe(); oben(M[0], M[1], 14, 50); bild(f'1_{belag}')
            q = J(f"(l => ({{ name: l.B.facts.name, tris: l.tris, netze: l.group.children.length }}))(GB3D.LIVE.get({i}))")
            t = L[belag] = E("GBAU.listText()")
            ck(f'{belag}: a drive stands there, with fewer triangles than a gravel path of that length', wort in q['name'] + t and q['tris'] < (12000 if belag == 'rasengitter' else 9000), json.dumps(q, ensure_ascii=False))
            ck(f'{belag}: the list has the gravel, the bed and the edging', all(w in t.lower() for w in ('schotter 0/32', 'splitt 2/5', 'randstein')), t[:700])
        P = J("GAME.R.info.programs.filter(p => /wegflur-pflaster/.test(p.cacheKey)).length")
        ck('one program draws all three', P == 1, P)
        F = E("window.FRAG"); txt = '\n'.join(glsl.aktiv(F[-1])) if F else ''; tex = len(set(re.findall(r'uniform\s+(?:highp |mediump |lowp )?sampler\w+\s+(\w+)', txt)))
        frueh = {k: v for k, v in glsl.frueh(F[-1]).items() if k.startswith('pf')} if F else None
        ck('… with no more than sixteen pictures and no early return of its own', bool(F) and tex <= 16 and not frueh, json.dumps([len(F), tex, frueh]))
        # the properties: what fits concrete stones, and what does not
        E("TP.leer(); 0"); i = einfahrt('pflaster'); steps(4); E(f"GG.waehle('bau', {i}); 0"); steps(4); raf(3)
        C = lambda k: J(f"[...document.querySelectorAll('#ggeig [data-set=\"{k}\"]')].map(e => e.dataset.v)")
        ton, verband, last, rand = C('ton'), C('verband'), C('last'), C('rand')
        ck('the properties offer three colours, the bond, for whom it is built and the edges that fit', len(ton) >= 3 and len(verband) >= 2 and set(last) == {'fuss', 'auto'} and 'bord' in rand and 'stein' not in rand, json.dumps([ton, verband, last, rand]))
        if PLANER:
            txt = E("document.querySelector('#ggeig').innerText"); ck('a steep drive is told how steep it is, and nobody offers steps for a car', 'Anstieg je Meter' in txt and 'Stufen anlegen' not in txt, txt[:300])
        t0 = L['pflaster']; E("document.querySelector('#ggeig [data-set=\"last\"][data-v=\"fuss\"]').click(); 0"); steps(4); raf(2); t1 = E("GBAU.listText()")
        kg = lambda t: sum(float(m.replace('.', '').replace(',', '.')) for m in re.findall(r'Schotter[^\n]*?([\d.,]+) (?:m³|t\b)', t))
        ck('„nur zu Fuß“ asks for less gravel than a car does', 0 < kg(t1) < kg(t0) * 0.75, json.dumps([kg(t0), kg(t1)]))
        lib.page_shot(pg, OUT, '1_eigenschaften')

    def auto():
        E("TP.leer(); 0"); einfahrt('pflaster'); ruhe(); p = [M[0] - 0.2, M[1] - 0.3]; oben(*p, 16, 56); n0 = E("GBAU.state.items.length")
        E("GG.arm('moebel', 'al-auto'); 0"); steps(4); raf(2); x, y = J(f"TP.pix({p[0]}, {p[1]})"); pg.mouse.move(x - 30, y - 20); steps(2); pg.mouse.move(x, y); steps(6); raf(2); pg.mouse.click(x, y); steps(6)
        it = J("GBAU.state.items.filter(q => q.typ === 'ding').map(q => ({ id: q.id, x: q.x, y: q.y, az: q.az }))[0] || null"); E("GG.arm(null); GG.waehle(null); 0")
        if not ck('a click sets the car on the drive', bool(it) and math.hypot(it['x'] - p[0], it['y'] - p[1]) < 0.6, json.dumps([it, p, n0])): return
        r = J(f"GBPFLASTER.laengs(GBAU.state.items, {it['x']}, {it['y']})"); v = [-math.cos(math.radians(it['az'])), math.sin(math.radians(it['az']))]
        ck('it stands along the drive', abs(v[0] * r[0] + v[1] * r[1]) > 0.998, json.dumps([it['az'], r]))
        da([it['id']]); steps(24); f, w = J(f"TP.fuss({it['id']})"), J(f"TP.neigung({it['id']})")
        ck('its wheels stand on the paving, not in it and not over it', max(f) < 0.075 and min(f) > -0.005 and 0.015 < sum(f) / 4 < 0.055, json.dumps(f))
        ck('it leans as the ground does', abs(w[0] - w[1]) < 1.2 and (w[1] > 4 or not PLANER), json.dumps(w))
        E(f"GAME.orbit(300, 9, 8.5, [{it['x']}, {it['y']}, KERN.ground({it['x']}, {it['y']}) + 0.6]); 0"); steps(3); bild('2_auto')

    def sonne():
        # (in the open; in the planner a third one west of the house, which stands in its shade until noon)
        E("TP.leer(); 0"); x, y = (1.0, -3.0) if PLANER else (M[0] + 1.5, M[1] + 3); ids = [E(f"TP.ding('al-sonnenuhr', {x}, {y}, 37)"), E(f"TP.ding('al-sonnenuhr', {x} + 2, {y}, 200)")]
        haus = E("TP.ding('al-sonnenuhr', -5.7, 18, 0)") if PLANER else None; da(ids + ([haus] if haus else []))
        E(f"GAME.orbit(180, 48, 1.6, [{x}, {y}, KERN.ground({x}, {y}) + 0.95]); 0"); R = []
        for h in (9.5, 13.2, 17.5):
            uhr(h); steps(30); R.append([J(f"TP.platte({i})") for i in ids]); bild(f'3_uhr_{int(h * 10)}')
            if haus and h < 10: ck('in the shade of the house it shows no time', J(f"TP.platte({haus})")['schatten'] is None)
        ck('the plate looks north on both pedestals', all(abs(q['nord'] - q['soll']) < 0.6 for z in R for q in z), json.dumps(R[0]))
        def weg(q):
            if not q['schatten'] or not q['sonne']: return False
            a = math.radians(q['sonne'][0]); s = q['schatten']; return s[0] * math.sin(a) + s[1] * math.cos(a) < 0
        ck('its shadow lies on it and falls away from the sun, morning and afternoon', all(weg(z[0]) for z in (R[0], R[2])), json.dumps([z[0] for z in R]))
        uhr(23.5); steps(30); ck('no shadow at night', all(not J(f"TP.platte({i})")['schatten'] for i in ids)); uhr(10.5)

    def dinge():
        E("TP.leer(); 0"); x0, y0 = M; ids = [E(f"TP.ding('{d}', {x0 + (k % 5) * 5 - 10}, {y0 + (k // 5) * 6 - 3}, 0)") for k, d in enumerate(NEU)]
        ck('each of them stands there', da(ids, 90), json.dumps(ids)); steps(10); schlecht = []
        for d, i in zip(NEU, ids):
            m, s = J(f"TP.mass({i})"), J(f"GBINNEN.ding('{d}').mass")
            if not m or any(abs(a - c) > max(0.05, c * 0.06) for a, c in zip(m, s)): schlecht.append([d, m, s])
        ck('… as large as its card says', not schlecht, json.dumps(schlecht)); oben(x0, y0, 27, 34, 160); bild('4_dinge')

    def bilder():
        for belag, ton in (('pflaster', 'grau'), ('klinker', 'rot'), ('rasengitter', 'grau')):
            E("TP.leer(); 0"); einfahrt(belag, f"ton: '{ton}'"); a, c = FAHRT[0], FAHRT[1]; d = math.hypot(c[0] - a[0], c[1] - a[1]); u = [(c[0] - a[0]) / d, (c[1] - a[1]) / d]; yaw = math.degrees(math.atan2(u[0], u[1])); uhr(10.5); ruhe()
            E(f"GAME.setView3 && GAME.setView3(false); GAME.view({a[0] - u[0] * 1.5}, {a[1] - u[1] * 1.5}, KERN.ground({a[0]}, {a[1]}) + 1.65, {yaw}, -20, 60); 0"); steps(3); bild(f'5_{belag}_auge')
            E(f"GAME.orbit({(yaw + 210) % 360}, 24, 2.6, [{c[0]}, {c[1]}, KERN.ground({c[0]}, {c[1]})]); 0"); steps(2); bild(f'5_{belag}_nah')
        uhr(20.8); E(f"GAME.orbit(210, 16, 12, [{M[0]}, {M[1]}, KERN.ground({M[0]}, {M[1]})]); 0"); steps(3); bild('5_abend')

    for nm, fn in (('pflaster', pflaster), ('auto', auto), ('uhr', sonne), ('dinge', dinge), ('bilder', bilder)): teil(nm, fn)
    ck.errors(errs); ck.done()

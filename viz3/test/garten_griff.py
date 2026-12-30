# feat/garten-griff: touching things in the garden mode with the real mouse (gg/gg_geist.js, gg_griff.js, gg_schnell.js).
# Nothing before the mode. On foot: something armed stands as a translucent preview where the crosshair meets the ground, its front to
# the walker (the picture differs from the one without), a label says what it is and whether it fits; the wheel turns it and does not
# zoom, a click sets it at that point and does nothing else (no door opens, the look does not follow the mouse afterwards), it stays
# armed; red where it is not allowed; Q and the right button end; a plant with the ring of its crown; Alt frees the mouse; Strg+Z.
# Vogelblick: the armed thing follows the pointer, R and Shift+wheel turn it, the wheel alone zooms, a click sets it, dragging still
# turns the camera; choosing, dragging, the ring, the next thing below, a plant dragged. The quick bar, E takes up, Q puts back, staking
# out a hedge with a corner and an area. No new shader for a preview. Everything gone after „Beenden“.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9077 --serve garten_griff
# Pictures in out/garten_griff/ (*.jpg the 3D picture, *.png the page with what is drawn over it).
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('only=', '').split('+')) - {''}
OUT = lib.out('garten_griff')
PITCH = 11.4   # degrees down: the eyes at 1.62 m meet level ground 8 m ahead
ck = lib.Checks('garten_griff')
want = lambda name: not only or name in only

HELP = """window.TST = {
  // the middle of the picture and its size on the page
  mitte() { const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height, r.left, r.top]; },
  // where the ray through a point of the picture (-1 … 1) meets the ground – marched in small steps, on its own
  boden(nx, ny) { const c = GAME.cam; c.updateMatrixWorld(); const o = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld),
      d = new THREE.Vector3(nx, ny, 0.5).unproject(c).sub(o).normalize();
    for (let t = 0; t < 400; t += 0.004) { const X = o.x + d.x * t, Y = o.y + d.y * t, Z = o.z + d.z * t; if (Y <= (KERN.ground(X, -Z) || 0)) return [X, -Z, t]; }
    return null; },
  // a point of the site in pixels of the page
  pix(x, y, z) { const c = GAME.cam; c.updateMatrixWorld(); const v = new THREE.Vector3(x, z, -y).project(c), m = TST.mitte(); return [m[4] + (v.x + 1) / 2 * m[2], m[5] + (1 - v.y) / 2 * m[3], v.z]; },
  // the picture, small, for comparing (through a JPEG as lib.shot takes it)
  async bild() { GAME.shot(); const s = document.querySelector('#stage canvas'), img = new Image(); img.src = s.toDataURL('image/jpeg', 0.9); await img.decode();
    const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * s.height / s.width);
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let hell = 0; for (let i = 0; i < d.length; i += 4) hell += d[i] + d[i + 1] + d[i + 2];
    return { w: c.width, h: c.height, d, hell: hell / (d.length / 4 * 3) }; },
  verloren: 0,
  gl: () => !GAME.R.getContext().isContextLost(),
  // a place on the plot where the adviser says lv about a thing looking east, with room for the walker 8 m east of it; the nearest to `nahe`
  platz(typ, lv, nahe = [2, -18], breit = 1) { const s = GPLAN.site(), B = GBBAU.build(typ, {}), others = GBAU.state.items.map(it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, B: GBAU.built(it) })), R = GGGRIFFREIN;
    const st = (x, y) => R.pruefe({ typ, x, y, az: R.azZumGeher([x + 8, y], [x, y]), B }, others, s, { plants: [] }).lv; let best = null;
    for (let y = -40; y <= 34; y += 1) for (let x = -12; x <= 16; x += 1) { if (!TST.frei(x, y) || !TST.frei(x + 8, y) || !TST.frei(x + 4, y)) continue;
      if (![[0, 0], [breit, 0], [-breit, 0], [0, breit], [0, -breit]].every(d => st(x + d[0] * 0.5, y + d[1] * 0.5) === lv)) continue;
      const d = Math.hypot(x - nahe[0], y - nahe[1]); if (!best || d < best.d) best = { x, y, d }; }
    return best; },
  // mean difference of two pictures in a part of them (0 … 1 of width and height) and in the rest
  diff(a, b, x0, y0, x1, y1) { let si = 0, ni = 0, so = 0, no = 0; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = (y * a.w + x) * 4,
        v = (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2])) / 3, inn = x >= x0 * a.w && x <= x1 * a.w && y >= y0 * a.h && y <= y1 * a.h;
      if (inn) { si += v; ni++; } else { so += v; no++; } }
    return { innen: +(si / Math.max(1, ni)).toFixed(2), aussen: +(so / Math.max(1, no)).toFixed(2) }; },
  // stand at (x, y), eyes only, looking along yaw and pitch
  steh(x, y, yaw, pitch) { const P = GAME.P; if (P.mode !== 'walk') GBAU.view('walk'); P.x = x; P.y = y; P.feet = KERN.ground(x, y) || 0; P.yaw = yaw; P.body = yaw; P.pitch = pitch; P.vz = 0; GAME.setView3(false); },
  west(y) { const b = GPLAN.site().boundary; let best = 1e9; for (let i = 0; i < b.length; i++) { const p = b[i], q = b[(i + 1) % b.length]; if ((p[1] > y) !== (q[1] > y)) best = Math.min(best, p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); } return best; },
  frei(x, y) { const s = GPLAN.site(); return GBREGELN.inP([x, y], s.boundary) && !s.buildings.some(b => GBREGELN.inP([x, y], b.foot)); },
  progs: () => (GAME.R.info.programs || []).filter(p => !p.pavAnkunft).length, // (without what comes later on purpose, as lib.progs_liste counts)
  akte: () => KERN.events().filter(e => e.name === 'act').length,
  geist() { const S = GGGEIST.S, z = GGGRIFF.S.ziel; return { an: S.an, art: S.art, id: S.id, x: S.x, y: S.y, az: S.az, lv: S.lv, text: S.text, zeile: S.zeile, name: S.name, mass: S.mass, preis: S.preis,
    tris: S.tris, ms: S.ms, baut: S.baut, legt: S.legt, prueft: S.prueft, ziel: z, sichtbar: !!(GGGEIST.gruppe && GGGEIST.gruppe.visible), fehler: [GGGEIST.S.fehler, GGGRIFF.S.fehler].filter(Boolean) }; },
  griff() { const q = c => { const e = document.querySelector('#gggriff ' + c); return e ? (e.getAttribute('d') || '').length : -1; }, k = document.querySelector('#gggriff .gg-griff-k');
    return { hv: q('.gg-griff-hv'), s: q('.gg-griff-s'), r: q('.gg-griff-r'), k: !!k && !k.hasAttribute('hidden'), hover: GGGRIFF.S.hover, sel: GGGRIFF.gewaehlt(), knopf: GGGRIFF.S.knopf,
      hin: (document.querySelector('#gggriff .gg-griff-hin') || {}).textContent || '' }; },
  zug(id) { const L = GB3D.LIVE.get(id), it = GBAU.state.items.find(q => q.id === id), z = GGGRIFF.S.zug;
    return { gx: L.group.position.x, gy: -L.group.position.z, ix: it.x, iy: it.y, zug: z && { x: z.x, y: z.y, wie: z.wie, bewegt: z.bewegt }, drag: GBAU.ui.drag,
      ev: KERN.events().filter(e => e.name === 'gbau:zieht').length, g: TST.geist(), s: TST.seite(), az: GAME.P.az }; },
  // how far two points of the page lie apart on the level plane at height z (scene Y), in metres east and north
  weg(a, b, z) { const m = TST.mitte(), c = GAME.cam; c.updateMatrixWorld(); const o = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld);
    const hit = p => { const d = new THREE.Vector3((p[0] - m[4]) / m[2] * 2 - 1, -((p[1] - m[5]) / m[3]) * 2 + 1, 0.5).unproject(c).sub(o).normalize(), t = (z - o.y) / d.y; return [o.x + d.x * t, -(o.z + d.z * t)]; };
    const A = hit(a), B = hit(b); return [B[0] - A[0], B[1] - A[1]]; },
  ort(id) { const L = GB3D.LIVE.get(id), q = GBAU.state.items.find(q => q.id === id);
    return { g: [L.group.position.x, -L.group.position.z], it: [q.x, q.y], doors: GB3D.info(id).doors.map(k => !!(DOORS[k] && DOORS[k].group.visible)), u: GBAU.ui.undo.length, menu: HUD.open }; },
  krone(i) { const e = GPLAN.entries()[i], c = GPLAN.M.crown(e.p, GPLAN.M.sizeAt(e.p, e.age, e.seed)); return TST.pix(e.x, e.y, (KERN.ground(e.x, e.y) || 0) + c.zc); },
  ruhig(x, y) { TST.steh(x, y, 270, -11.4); for (let i = 0; i < 3; i++) GAME.step(0.05); return GAME.step(0.05).best; },
  schnell() { const el = document.querySelector('#gggriff .gg-griff-schnell'), B = el ? [...el.querySelectorAll('.gg-griff-sl')] : [], r = el ? el.getBoundingClientRect() : null;
    return { n: B.length, sichtbar: !!el && !el.hidden && !!r && r.width > 0, ids: GGSCHNELL.liste().map(e => e.id), on: B.findIndex(b => b.classList.contains('on')),
      unten: r ? innerHeight - r.bottom : -1, knopf: B.map(b => { const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }) }; },
  seite() { const q = s => document.querySelector('#gggriff ' + s), t = s => (q(s) ? q(s).textContent : null), el = q('.gg-griff-schild'), st = q('.gg-griff-stand'), hin = q('.gg-griff-hin');
    return { da: !!document.getElementById('gggriff'), schild: !!el && !el.hidden, name: t('.gg-griff-name b'), mass: t('.gg-griff-name span'), zeile: t('.gg-griff-stand span'), cls: st ? st.className : '',
      f: (q('.gg-griff-f') ? q('.gg-griff-f').getAttribute('d') || '' : '').length, kr: (q('.gg-griff-kr') ? q('.gg-griff-kr').getAttribute('d') || '' : '').length, hin: hin && !hin.hidden ? hin.textContent : '' }; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    # camera flights of the views (gg/gg_ansicht.js) are theirs: here every change of view is a cut, so that the pictures are steady
    pg.emulate_media(reduced_motion='reduce')
    lib.garten(pg, port)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def page_shot(name):
        # the page with what is drawn over the picture – optional: a picture never fails the test (lib.page_shot from V20l)
        steps(2)
        if hasattr(lib, 'page_shot'):
            return lib.page_shot(pg, OUT, name)
        try:
            E("GAME.shot()")
            pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=40000)
            print('shot', name + '.png', flush=True)
        except Exception as e:
            print('note no picture', name, repr(e)[:120], flush=True)

    def fehler(name, e):
        import traceback
        traceback.print_exc()
        ck(f'the part „{name}“ ran through', False, repr(e)[:300])

    try:
        E(HELP)
        E("document.querySelector('#stage canvas').addEventListener('webglcontextlost', () => { TST.verloren++; }); 0")
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        # ---------------------------------------------------------------- nothing before the mode
        st = J("({ layer: !!document.getElementById('gggriff'), group: !!GGGEIST.gruppe, an: GGGRIFF.an, ticks: KERN.ticks().filter(t => /^gg.gg_(griff|geist|schnell)$/.test(t)), mods: [typeof GGGRIFFREIN, typeof GGGEIST, typeof GGGRIFF] })")
        ck('nothing before the mode: no layer over the picture, no group in the scene, no tick, no listener state',
           not st['layer'] and not st['group'] and not st['an'] and not st['ticks'], json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        steps(8)
        time.sleep(0.6)
        steps(4)
        st = J("({ an: GGGRIFF.an, on: GBAU.on, ticks: KERN.ticks().filter(t => /^gg.gg_(griff|geist|schnell)$/.test(t)), layer: !!document.getElementById('gggriff'), bar: document.body.dataset.ggschnell === '1', mode: GAME.P.mode })")
        ck('the mode starts: the modules listen and tick, nothing on the page but the quick bar (on foot and in the Vogelblick)',
           st['an'] and st['on'] and sorted(st['ticks']) == ['gg/gg_griff', 'gg/gg_schnell'] and (not st['layer'] or st['bar']) and st['bar'] == (st['mode'] in ('walk', 'orbit')), json.dumps(st))
        mx, my, mw, mh, ml, mt = E("TST.mitte()")

        if want('fuss'):
            try:
                # ------------------------------------------------------------ on foot: the preview
                # a place where a summer house fits, the walker 8 m east of it looking west and down to it
                G0 = J("TST.platz('laube-veranda', 0)")
                print('a place that fits:', G0, flush=True)
                stand = lambda P, d=8: E(f"TST.steh({P['x']} + {d}, {P['y']}, 270, -{PITCH})")
                stand(G0)
                pg.mouse.move(mx, my)
                steps(6)
                time.sleep(0.4)
                steps(2)
                E("TST.bild().then(b => { window.A0 = b; return 1; })")
                if not E("TST.gl()") or E("A0.hell") < 4:
                    print('note: the graphics context was lost (this machine) – waiting for it', E("TST.gl()"), E("A0.hell"), flush=True)
                    for _ in range(40):
                        time.sleep(1.5)
                        steps(2)
                        E("TST.bild().then(b => { window.A0 = b; return 1; })")
                        if E("TST.gl()") and E("A0.hell") >= 4:
                            break
                lib.shot(pg, OUT, 'a_ohne')
                p0 = E("TST.progs()")
                E("window.P0 = new Set(GAME.R.info.programs.map(p => p.id)); 0")
                E("GGGRIFF.arm('bau', 'laube-veranda')")
                steps(6)
                g = J("TST.geist()")
                exp = J("TST.boden(0, 0)")
                walk = J("[GAME.P.x, GAME.P.y]")
                dist = ((exp[0] - walk[0]) ** 2 + (exp[1] - walk[1]) ** 2) ** 0.5 if exp else -1
                ck('armed on foot: the preview stands where the crosshair meets the ground',
                   g['an'] and g['sichtbar'] and g['id'] == 'laube-veranda' and exp and 4.2 < dist < 14 and abs(g['x'] - exp[0]) < 0.12 and abs(g['y'] - exp[1]) < 0.12 and not g['fehler'],
                   json.dumps([g, exp, round(dist, 2)], ensure_ascii=False))
                fr = J("(() => { const z = GGGRIFF.S.ziel, f = GBREGELN.frontDeg(z), back = ((Math.atan2(GAME.P.x - z.x, GAME.P.y - z.y) * 180 / Math.PI) % 360 + 360) % 360; return [z.az, f, back, Math.abs(((f - back + 540) % 360) - 180)]; })()")
                ck('its front looks to the walker, in clean steps of 15°', fr[3] <= 7.6 and fr[0] % 15 == 0, json.dumps(fr))
                E("TST.bild().then(b => { window.A1 = b; return 1; })")
                lib.shot(pg, OUT, 'b_vorschau')
                p1 = E("TST.progs()")
                # the same moment without the preview (GAME.shot renders, it does not step: the wind and the clouds stand still)
                E("GGGEIST.gruppe.visible = false; TST.bild().then(b => { window.A0 = b; GGGEIST.gruppe.visible = true; return 1; })")
                df = J("(() => { const z = GGGEIST.S, p = TST.pix(z.x, z.y, z.gz + 1.2), m = TST.mitte(), u = (p[0] - m[4]) / m[2], v = (p[1] - m[5]) / m[3]; return Object.assign(TST.diff(A0, A1, u - 0.12, v - 0.22, u + 0.12, v + 0.16), { hell: [A0.hell, A1.hell] }); })()")
                ck('the preview is in the picture: it differs from the picture without where the thing stands, hardly elsewhere',
                   df['innen'] > 6 and df['aussen'] < df['innen'] / 6, json.dumps(df))
                s = J("TST.seite()")
                ck('it fits here: green, and the label says so – name, size, cost, the distance to the boundary; the outline on the ground; the line of hints',
                   g['lv'] == 0 and s['schild'] and s['name'] == 'Laube mit Veranda' and '3,4 × 2,6 m' in s['mass'] and '€' in s['mass'] and s['zeile'] == g['zeile'] and s['zeile'].startswith('passt hier')
                   and 'm zur Grenze' in s['zeile'] and 'lv0' in s['cls'] and s['f'] > 40 and 'Mausrad' in s['hin'] and 'Klick' in s['hin'],
                   json.dumps(s, ensure_ascii=False))
                page_shot('b_vorschau')
                print('cost of the first preview:', json.dumps({k: g[k] for k in ('tris', 'ms', 'baut', 'legt', 'prueft')}), 'programs', p0, '→', p1, flush=True)
                # ------------------------------------------------------------ the wheel turns, it does not zoom
                az0 = g['az']
                v3 = J("[GAME.CAM3.on, GAME.CAM3.want]")
                pg.mouse.wheel(0, 100)
                steps(2)
                az1 = E("GGGEIST.S.az")
                pg.mouse.wheel(0, -100)
                pg.mouse.wheel(0, -100)
                steps(2)
                az2 = E("GGGEIST.S.az")
                pg.keyboard.down('Shift')
                pg.mouse.wheel(0, 100)
                pg.keyboard.up('Shift')
                steps(2)
                az3 = E("GGGEIST.S.az")
                d = lambda a, c: (a - c + 540) % 360 - 180
                ck('the wheel turns the preview by 15°, with Shift by 5°; the camera does not zoom out to the figure',
                   d(az1, az0) == 15 and d(az2, az1) == -30 and d(az3, az2) == 5 and J("[GAME.CAM3.on, GAME.CAM3.want]") == v3, json.dumps([az0, az1, az2, az3, v3]))
                # looking elsewhere does not turn it back: what the wheel chose stays
                E("GAME.P.yaw = 255")
                steps(3)
                ck('a direction chosen with the wheel stays when one looks elsewhere', E("GGGEIST.S.az") == az3, str(E("GGGEIST.S.az")))
                E("GAME.P.yaw = 270")
                pg.keyboard.press('r')
                steps(3)
                az3b = E("GGGEIST.S.az")
                pg.keyboard.press('Shift+R')
                steps(3)
                ck('R turns it too (Shift+R back)', d(az3b, az3) == 15 and E("GGGEIST.S.az") == az3, str(az3b))
                # ------------------------------------------------------------ a click sets it – and nothing else
                akt0, yaw0, n0 = E("TST.akte()"), E("GAME.P.yaw"), E("GBAU.state.items.length")
                pg.mouse.click(mx, my)
                steps(4)
                it = J("GBAU.state.items[GBAU.state.items.length - 1] || null")
                exp = J("TST.boden(0, 0)")
                pg.mouse.move(mx + 90, my + 10)
                steps(3)
                yaw1 = E("GAME.P.yaw")
                pg.mouse.move(mx, my)
                steps(3)
                st = J("({ n: GBAU.state.items.length, arm: GGGRIFF.armiert(), sel: GBAU.ui.sel, gesetzt: GGGRIFF.S.gesetzt, geschont: GGGRIFF.S.geschont })")
                ck('a click sets it at the crosshair\'s ground point, turned as shown; it stands in the garden',
                   E("GBAU.state.items.length") == n0 + 1 and it and it['typ'] == 'laube-veranda' and abs(it['x'] - exp[0]) < 0.12 and abs(it['y'] - exp[1]) < 0.12 and it['az'] == az3
                   and E(f"GB3D.LIVE.has({it['id'] if it else 0})"), json.dumps([it, exp, st], ensure_ascii=False))
                # (the thing just set is drawn once: its own materials are the garden's, not the preview's)
                p1b = E("GAME.shot(), TST.progs()")
                ck('the click did nothing else: no action of the game, the look does not follow the mouse afterwards, nothing is chosen, it stays armed',
                   E("TST.akte()") == akt0 and yaw1 == yaw0 and st['sel'] == 0 and st['arm'] and st['arm']['id'] == 'laube-veranda' and st['geschont'] >= 1, json.dumps([akt0, yaw0, yaw1, st]))
                g = J("TST.geist()")
                ck('the next preview stands on the one just set: not allowed, red, and the label says why',
                   g['an'] and g['lv'] == 2 and g['text'].startswith('überschneidet sich mit') and 'lv2' in J("TST.seite()")['cls'], json.dumps(g, ensure_ascii=False))
                lib.shot(pg, OUT, 'c_gesetzt_rot')
                page_shot('c_gesetzt_rot')
                # ------------------------------------------------------------ the mouse elsewhere: the preview follows the pointer (the mouse is free here)
                pg.mouse.move(mx - 230, my + 70)
                steps(4)
                g = J("TST.geist()")
                exp = J(f"TST.boden({(-230) / (mw / 2)}, {-(70) / (mh / 2)})")
                ck('with the mouse free the preview follows the pointer',
                   g['an'] and exp and abs(g['x'] - exp[0]) < 0.15 and abs(g['y'] - exp[1]) < 0.15, json.dumps([g['x'], g['y'], g['lv'], exp]))
                lib.shot(pg, OUT, 'c_zeiger')
                pg.mouse.down()
                pg.mouse.move(mx - 150, my + 70, steps=4)
                pg.mouse.up()
                steps(3)
                ck('dragging turns the look and sets nothing', E("GBAU.state.items.length") == n0 + 1 and E("GAME.P.yaw") != yaw0, str(E("GAME.P.yaw")))
                pg.mouse.move(mx, my)
                # ------------------------------------------------------------ where it is not allowed: red, with the reason
                xb = E(f"TST.west({G0['y']})")
                E(f"TST.steh({xb} + 9.5, {G0['y']}, 270, -{PITCH}); GGGRIFF.S.dreh = null")
                steps(6)
                g = J("TST.geist()")
                ck('near the boundary the preview is red and the label says why',
                   g['lv'] == 2 and ('Grenze' in g['text'] or 'Grundstück' in g['text']) and 'lv2' in J("TST.seite()")['cls'], json.dumps(g, ensure_ascii=False))
                lib.shot(pg, OUT, 'd_grenze_rot')
                page_shot('d_grenze_rot')
                # a place the adviser only remarks on: amber
                am = J("TST.platz('laube-veranda', 1)")
                if am:
                    stand(am)
                    steps(6)
                    g = J("TST.geist()")
                    ck('a place with a remark only: amber', g['lv'] == 1 and 'lv1' in J("TST.seite()")['cls'] and len(g['text']) > 5, json.dumps([am, g['lv'], g['text'], g['x'], g['y']], ensure_ascii=False))
                    lib.shot(pg, OUT, 'e_hinweis_gelb')
                    page_shot('e_hinweis_gelb')
                else:
                    print('note: no place with a mere hint found on the plot', flush=True)
                p2 = E("TST.progs()")
                progs = [(p0, p1, 'the first preview'), (p1b, p2, 'red, amber, other places')]
                # ------------------------------------------------------------ Q ends; the right button ends
                pg.keyboard.press('q')
                steps(3)
                st = J("({ arm: GGGRIFF.armiert(), g: TST.geist(), s: TST.seite() })")
                ck('Q ends: nothing armed, the preview, its outline, the label and the hints gone',
                   st['arm'] is None and not st['g']['an'] and not st['g']['sichtbar'] and not st['s']['schild'] and st['s']['f'] == 0 and st['s']['hin'] == '', json.dumps(st, ensure_ascii=False))
                G1 = J("TST.platz('hochbeet', 0, [4, -30])")
                stand(G1)
                E("GGGRIFF.arm('bau', 'hochbeet')")
                steps(4)
                on = E("GGGEIST.S.an")
                pg.mouse.click(mx, my, button='right')
                steps(3)
                ck('the right button ends too', on and E("GGGRIFF.armiert()") is None and not E("GGGEIST.S.an"), str(on))
                ck('with nothing armed the module keeps its hands off the mouse', J("GGGRIFF.S.ab") is None, '')
                # ------------------------------------------------------------ a small thing, a group, an area, a hedge: other previews, no new shader
                q0 = E("TST.progs()")
                for typ, name in (('hochbeet', 'f_hochbeet'), ('v:saunaplatz', 'f_gruppe'), ('rasen', 'f_rasen'), ('hecke', 'f_hecke'), ('teich', 'f_teich')):
                    E(f"GGGRIFF.arm('bau', '{typ}')")
                    steps(5)
                    g = J("TST.geist()")
                    ck(f'preview of {typ}', g['an'] and g['tris'] > 10 and not g['fehler'], json.dumps({k: g[k] for k in ('name', 'mass', 'preis', 'tris', 'ms', 'lv', 'zeile', 'legt')}, ensure_ascii=False))
                    lib.shot(pg, OUT, name)
                page_shot('f_teich')
                progs.append((q0, E("TST.progs()"), 'a small thing, a group, an area, a hedge, a pond'))
                nB = E("GBAU.state.items.length")
                E("GGGRIFF.arm('bau', 'v:saunaplatz')")
                steps(4)
                page_shot('f_gruppe')
                pg.mouse.click(mx, my)
                steps(4)
                ck('a ready-made group is set in one piece and once', E("GBAU.state.items.length") == nB + 4 and E("GGGRIFF.armiert()") is None, str(E("GBAU.state.items.length")))
                pg.keyboard.press('Control+z')
                steps(3)
                ck('Strg+Z on foot takes it back', E("GBAU.state.items.length") == nB, str(E("GBAU.state.items.length")))
                # ------------------------------------------------------------ a plant: its tree, the ring of the grown crown
                r0 = E("TST.progs()")
                E("GGGRIFF.arm('pflanze', 'apfel-rebella')")
                for _ in range(60):
                    steps(2)
                    if E("GPLAN.ready"):
                        break
                    time.sleep(0.5)
                pl = J("GPLAN.data.db.list.map(p => p.id)")
                apfel = next((p for p in pl if p.startswith('apfel')), pl[0] if pl else None)
                E(f"GGGRIFF.arm('pflanze', '{apfel}')")
                steps(6)
                g = J("TST.geist()")
                s = J("TST.seite()")
                ck('a plant armed: its tree as the preview, the ring of its grown crown on the ground, its name and size',
                   g['an'] and g['art'] == 'pflanze' and s['kr'] > 100 and len(s['name'] or '') > 3 and 'in 10 Jahren' in (s['mass'] or '') and not g['fehler'], json.dumps([apfel, g, s], ensure_ascii=False))
                lib.shot(pg, OUT, 'g_pflanze')
                progs.append((r0, E("TST.progs()"), 'a plant'))
                page_shot('g_pflanze')
                np0 = E("GPLAN.state.items.length")
                exp = J("TST.boden(0, 0)")
                pg.mouse.click(mx, my)
                steps(6)
                time.sleep(0.4)
                steps(2)
                st = J("({ n: GPLAN.state.items.length, it: GPLAN.state.items[GPLAN.state.items.length - 1] || null, show: GPLAN.state.show, stats: GPLAN.G3.stats, arm: GGGRIFF.armiert() })")
                ck('a click plants it there; the planned plants stand in the garden from now on; it stays armed',
                   st['n'] == np0 + 1 and st['it'] and abs(st['it']['x'] - exp[0]) < 0.1 and abs(st['it']['y'] - exp[1]) < 0.1 and st['show'] and (st['stats']['trees'] + st['stats']['bushes']) >= 1 and st['arm'],
                   json.dumps([st, exp], ensure_ascii=False))
                pg.keyboard.press('Control+z')
                steps(3)
                ck('Strg+Z takes the plant back', E("GPLAN.state.items.length") == np0, str(E("GPLAN.state.items.length")))
                pg.keyboard.press('Escape')
                steps(3)
                ck('Esc lets go of an armed plant, the menu stays closed', E("GGGRIFF.armiert()") is None and not E("HUD.open"), '')
                lost = E("TST.verloren")
                if lost:
                    print('note: the graphics context was lost', lost, 'time(s) during this test – shader programs', progs, 'say nothing then', flush=True)
                else:
                    # the preview's own materials (depth, fits, hint, not allowed – all drawn by now) use programs that were there before it;
                    # the count of all programs is only a note: what is really set (a summer house, the sauna) brings the garden's own
                    pm = J("GGGEIST.mats.map(m => { const q = GAME.R.properties.get(m).currentProgram; return q ? (P0.has(q.id) ? 'alt' : 'neu') : 'nie'; })")
                    print('note: shader programs around the previews', json.dumps(progs, ensure_ascii=False), flush=True)
                    ck('no new shader program for a preview: its depth pass and its three colours (fits, hint, not allowed) use programs the garden had before',
                       len(pm) == 4 and all(v == 'alt' for v in pm), json.dumps(pm))
                # ------------------------------------------------------------ the game's click against the armed one, at a door
                door = J("""(() => { const it = GBAU.state.items[0], B = GBAU.built(it), r = GB3D.rotOf(it), k = GB3D.info(it.id).doors[0], p = GB3D.toSite(r, (B.foot.door[0] + B.foot.door[1]) / 2, B.foot.hy + B.foot.ver + 1.1);
                  TST.steh(p[0], p[1], (GBREGELN.frontDeg(it) + 180) % 360, -4); return { k, x: p[0], y: p[1] }; })()""")
                steps(8)
                best = J("GAME.step(0.05).best")
                E("GGGRIFF.arm('bau', 'gartenbank')")
                steps(4)
                t0, a0n, n0 = E(f"DOORS['{door['k']}'].target || 0"), E("TST.akte()"), E("GBAU.state.items.length")
                pg.mouse.click(mx, my)
                steps(4)
                ck('before a door the armed click still only sets: the door stays as it was, no action',
                   (E(f"DOORS['{door['k']}'].target || 0")) == t0 and E("TST.akte()") == a0n and E("GBAU.state.items.length") == n0 + 1, json.dumps([best, t0, a0n, n0]))
                pg.keyboard.press('q')
                steps(3)
                E("GBAU.undo()")
                pg.mouse.click(mx, my)
                steps(4)
                print('note: the same click with nothing armed – door target', E(f"DOORS['{door['k']}'].target || 0"), 'actions', E("TST.akte()") - a0n, '(the game\'s own click; offered was:', best, ')', flush=True)
                # ------------------------------------------------------------ Alt frees the mouse
                stand(G0)
                steps(3)
                w0 = E("HUD.LOCK.want")
                pg.keyboard.down('Alt')
                steps(2)
                a1 = J("({ frei: GGGRIFF.mausFrei, want: HUD.LOCK.want, body: document.body.dataset.ggfrei, menu: HUD.open })")
                pg.keyboard.up('Alt')
                steps(2)
                a2 = J("({ frei: GGGRIFF.mausFrei, want: HUD.LOCK.want, body: document.body.dataset.ggfrei || '' })")
                ck('Alt held: the mouse is free and a click would not catch it; released: as before',
                   a1 == {'frei': True, 'want': False, 'body': '1', 'menu': False} and a2 == {'frei': False, 'want': w0, 'body': ''}, json.dumps([w0, a1, a2]))
                # with the mouse really caught (if this browser allows it): the click sets at the crosshair, Alt lets go without the menu
                try:
                    def wait(js, ms=12000):
                        try:
                            pg.wait_for_function(js, timeout=ms, polling=200)
                            return True
                        except Exception:
                            return False
                    E("GGGRIFF.arm(null); window.FREEZE = false")
                    pg.mouse.click(mx, my)
                    locked = wait("!!document.pointerLockElement")
                    print('note: pointer lock in this browser:', locked, flush=True)
                    if locked:
                        E("GGGRIFF.arm('bau', 'gartenbank')")
                        n0 = E("GBAU.state.items.length")
                        E("window.GZ = []; KERN.on('gg:gesetzt', d => GZ.push(d)); 0")
                        pg.mouse.move(mx + 200, my + 120)
                        pg.mouse.down()
                        pg.mouse.up()
                        wait(f"GBAU.state.items.length > {n0}", 30000)  # (a frame may take seconds on the test machines)
                        it = J("GBAU.state.items[GBAU.state.items.length - 1] || null")
                        exp = J("TST.boden(0, 0)")
                        diag = J("({ n: GBAU.state.items.length, lock: HUD.LOCK.on, ple: !!document.pointerLockElement, mode: GAME.P.mode, arm: GGGRIFF.armiert(), ziel: GGGRIFF.S.ziel, gesetzt: GGGRIFF.S.gesetzt, f: GGGRIFF.S.fehler, modus: GBAU.on })")
                        print('note: the click with the mouse caught –', json.dumps([n0, diag]), flush=True)
                        gz = J("GZ[0] || null")
                        wk = J("[GAME.P.x, GAME.P.y]")
                        # (the frame loop runs here: the look may have moved on since the click – the event says where it was set)
                        ok1 = bool(E("GBAU.state.items.length") == n0 + 1 and it and gz and it['typ'] == 'gartenbank' and abs(it['x'] - gz['x']) < 0.06 and abs(it['y'] - gz['y']) < 0.06
                                   and 1.9 < ((it['x'] - wk[0]) ** 2 + (it['y'] - wk[1]) ** 2) ** 0.5 < 14.2)
                        pg.keyboard.down('Alt')
                        wait("!document.pointerLockElement", 6000)
                        mid = J("({ lock: !!document.pointerLockElement, menu: HUD.open, frei: GGGRIFF.mausFrei })")
                        pg.keyboard.up('Alt')
                        sofort = wait("!!document.pointerLockElement", 6000)
                        if not sofort:
                            # garten-richtig (V20v): on the test machines the browser now and then refuses to catch the mouse on the key's
                            # release alone (two of four runs of V20u and V20v; the page has let go of Alt, the picture has no lock) – then
                            # the next click into the picture catches it, as the line of hints says. Nothing armed: the click sets nothing. (V65: on the lawn –
                            # a click on the bench that stands in the middle now would choose the bench)
                            print('note: no lock on the release of Alt –', json.dumps(J("({ fokus: document.hasFocus(), want: HUD.LOCK.want, on: HUD.LOCK.on, frei: GGGRIFF.mausFrei, sichtbar: document.visibilityState })")), flush=True)
                            E("GGGRIFF.arm(null)")
                            pg.mouse.click(mx - 330, my + 70)
                            wait("!!document.pointerLockElement", 6000)
                        end = J("({ lock: !!document.pointerLockElement, menu: HUD.open, frei: GGGRIFF.mausFrei })")
                        E("window.FREEZE = true")
                        ck('with the mouse caught: a click sets the armed thing at the crosshair; Alt lets the mouse go without the menu; released, it is caught again (at once, or with the next click into the picture)',
                           ok1 and mid == {'lock': False, 'menu': False, 'frei': True} and end['lock'] and not end['menu'] and not end['frei'], json.dumps([it, exp, mid, end, diag, sofort]))
                        E("HUD.unlock()")
                        time.sleep(0.4)
                finally:
                    E("window.FREEZE = true; GGGRIFF.arm(null)")
                    steps(2)
            except Exception as e:
                fehler('fuss', e)

        if want('vogel'):
            try:
                # ------------------------------------------------------------ Vogelblick: the armed thing follows the pointer
                E("GGGRIFF.arm(null); GBAU.select(0); GBAU.ui.focus = null; GBAU.view('3d')")
                steps(8)
                time.sleep(0.4)
                g0 = E("KERN.ground(-2, -9) || 0")
                E(f"GAME.orbit(118, 42, 26, [-2, -9, {g0} + 1])")
                steps(3)
                E("GGGRIFF.arm('bau', 'hochbeet')")
                px = J(f"TST.pix(-3, -8, KERN.ground(-3, -8) || 0)")
                pg.mouse.move(px[0], px[1])
                steps(5)
                g = J("TST.geist()")
                ck('Vogelblick: the armed thing follows the pointer over the ground', g['an'] and abs(g['x'] + 3) < 0.2 and abs(g['y'] + 8) < 0.2 and not g['fehler'], json.dumps([g['x'], g['y'], g['az'], g['lv'], g['fehler']]))
                az0, r0 = g['az'], E("GAME.P.r")
                pg.keyboard.press('r')
                steps(2)
                az1 = E("GGGEIST.S.az")
                pg.keyboard.down('Shift')
                pg.mouse.wheel(0, 100)
                pg.keyboard.up('Shift')
                steps(2)
                az2, r1 = E("GGGEIST.S.az"), E("GAME.P.r")
                pg.mouse.wheel(0, 240)
                steps(2)
                az3, r2 = E("GGGEIST.S.az"), E("GAME.P.r")
                d = lambda a, c: (a - c + 540) % 360 - 180
                ck('R turns it by 15°, Shift+wheel by 5°; the wheel alone zooms as ever',
                   d(az1, az0) == 15 and d(az2, az1) == 5 and r1 == r0 and az3 == az2 and r2 > r1, json.dumps([az0, az1, az2, az3, r0, r1, r2]))
                E(f"GAME.orbit(118, 42, 26, [-2, -9, {g0} + 1])")
                px = J(f"TST.pix(-3, -8, KERN.ground(-3, -8) || 0)")
                pg.mouse.move(px[0], px[1])
                steps(4)
                lib.shot(pg, OUT, 'h_vogel_vorschau')
                page_shot('h_vogel_vorschau')
                n0, azc = E("GBAU.state.items.length"), E("GAME.P.az")
                pg.mouse.down()
                pg.mouse.move(px[0] + 120, px[1] + 10, steps=5)
                pg.mouse.up()
                steps(3)
                ck('dragging still turns the camera and sets nothing', E("GBAU.state.items.length") == n0 and E("GAME.P.az") != azc, str(E("GAME.P.az")))
                E(f"GAME.orbit(118, 42, 26, [-2, -9, {g0} + 1])")
                pg.mouse.move(px[0], px[1])
                steps(3)
                gv = J("TST.geist()")
                pg.mouse.click(px[0], px[1])
                steps(4)
                it = J("GBAU.state.items[GBAU.state.items.length - 1] || null")
                # (the measures may snap the preview by up to 30 cm to a guide line – it is set where the preview stood)
                ck('a click sets it under the pointer where its preview stood, turned as shown; it stays armed',
                   E("GBAU.state.items.length") == n0 + 1 and it and it['typ'] == 'hochbeet' and abs(it['x'] - gv['x']) < 0.06 and abs(it['y'] - gv['y']) < 0.06
                   and abs(it['x'] + 3) < 0.35 and abs(it['y'] + 8) < 0.35 and it['az'] == az3 and E("GGGRIFF.armiert()") is not None,
                   json.dumps([it, gv['x'], gv['y']]))
                pg.mouse.click(px[0] + 60, px[1], button='right')
                steps(3)
                ck('the right button ends in the Vogelblick too', E("GGGRIFF.armiert()") is None and not E("GGGEIST.S.an"), '')
            except Exception as e:
                fehler('vogel', e)

        if want('wahl'):
            try:
                # ------------------------------------------------------------ Vogelblick: the pointer shows, a click chooses
                E("GGGRIFF.arm(null); GBAU.select(0); GBAU.ui.focus = null; GBAU.view('3d')")
                steps(6)
                for it in J("GBAU.state.items.map(q => q.id)"):
                    E(f"GBAU.remove({it})")
                hut = E("GBAU.add('laube-veranda', -5, -10, { az: 270 })")
                ter = E("GBAU.add('platten', 1, -7, {})")
                bank = E("GBAU.add('gartenbank', 1, -7, { az: 270 })")
                beet = E("GBAU.add('hochbeet', -1, -13, { az: 0 })")
                E("GBAU.select(0); GBAU.ui.undo.length = 0")
                steps(6)
                time.sleep(0.4)
                g0 = E("KERN.ground(-2, -9) || 0")
                cam = f"GAME.orbit(118, 42, 26, [-2, -9, {g0} + 1])"
                E(cam)
                steps(3)
                pw0 = E("TST.progs()")
                E("window.PW0 = new Set((GAME.R.info.programs || []).map(p => p.cacheKey))")
                at = lambda x, y, z=0.0: J(f"TST.pix({x}, {y}, (KERN.ground({x}, {y}) || 0) + {z})")
                ov = lambda: J("TST.griff()")
                ph = at(-5, -10, 1.2)
                pg.mouse.move(ph[0], ph[1])
                steps(3)
                time.sleep(0.12)
                steps(2)
                o = ov()
                ck('Vogelblick: the pointer over a thing shows dashed what a click would take; nothing is chosen yet',
                   o['hover'] == {'art': 'bau', 'id': hut} and o['hv'] > 40 and o['sel'] is None and o['s'] == 0 and not o['k'], json.dumps(o))
                az0 = E("GAME.P.az")
                pg.mouse.click(ph[0], ph[1])
                steps(3)
                o = ov()
                ck('a click chooses it: yellow outline, the ring with its knob, its properties; the camera did not turn',
                   o['sel'] == {'art': 'bau', 'id': hut} and E("GBAU.ui.sel") == hut and o['s'] > 40 and o['r'] > 200 and o['k'] and o['knopf'] and E("GAME.P.az") == az0 and 'Ring' in o['hin'], json.dumps(o))
                page_shot('i_vogel_gewaehlt')
                pf = at(-3, -16)
                pg.mouse.click(pf[0], pf[1])
                steps(3)
                ck('a click on free ground lets go of it', ov()['sel'] is None and E("GBAU.ui.sel") == 0, '')
                # ------------------------------------------------------------ dragging moves it by the right metres, one undo step
                p0, p1 = at(2.2, -7.6, 0.05), at(5.2, -5.6, 0.05)
                u0 = E("GBAU.ui.undo.length")
                pg.mouse.move(p0[0], p0[1])
                steps(2)
                pg.mouse.down()
                pg.mouse.move((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, steps=4)
                steps(3)
                mid = J(f"TST.zug({ter})")
                page_shot('j_vogel_ziehen')
                pg.mouse.move(p1[0], p1[1], steps=4)
                pg.mouse.up()
                steps(4)
                it = J(f"GBAU.state.items.find(q => q.id === {ter})")
                u1 = E("GBAU.ui.undo.length")
                ck('while dragging the thing follows live (the plan not yet), the others are told, outline and label show the state; the camera stays',
                   mid['zug'] and mid['zug']['wie'] == 'zieh' and mid['zug']['bewegt'] and abs(mid['gx'] - mid['zug']['x']) < 0.01 and abs(mid['gx'] - 2.5) < 0.4 and mid['ix'] == 1 and mid['iy'] == -7
                   and mid['drag'] and mid['drag']['id'] == ter and mid['ev'] >= 1 and mid['g']['an'] and not mid['g']['sichtbar'] and mid['s']['schild'] and mid['s']['name'] == 'Plattenterrasse' and mid['az'] == az0,
                   json.dumps(mid, ensure_ascii=False))
                ck('dragging a terrace 3 m east and 2 m north moves it by just that; one undo step; nothing dragged is left behind',
                   abs(it['x'] - 4) < 0.16 and abs(it['y'] + 5) < 0.16 and u1 == u0 + 1 and E("GBAU.ui.drag") is None and E("GGGRIFF.S.zug") is None and E("GBAU.ui.sel") == ter, json.dumps([it, u0, u1]))
                E("GBAU.undo()")
                steps(3)
                it = J(f"GBAU.state.items.find(q => q.id === {ter})")
                ck('one Strg+Z brings it back', it['x'] == 1 and it['y'] == -7 and E("GBAU.ui.undo.length") == u0, json.dumps(it))
                # a building grasped at its roof: the grasped point stays under the pointer (the plane through it)
                pa, pb = at(-5, -10, 2.3), at(-2, -12.5, 2.3)
                pg.mouse.move(pa[0], pa[1])
                steps(2)
                # Alt held while dragging: no snapping (gg/gg_masse.js) – the pointer alone decides
                pg.keyboard.down('Alt')
                pg.mouse.down()
                pg.mouse.move(pa[0] + 3, pa[1] + 3)
                zz = J("GGGRIFF.S.zug && { z: GGGRIFF.S.zug.z, dx: GGGRIFF.S.zug.dx, dy: GGGRIFF.S.zug.dy }")
                pg.mouse.move(pb[0], pb[1], steps=4)
                steps(2)
                ex = J(f"TST.weg([{pa[0]}, {pa[1]}], [{pb[0]}, {pb[1]}], {zz['z'] if zz else 0})")
                pg.mouse.up()
                pg.keyboard.up('Alt')
                steps(4)
                it = J(f"GBAU.state.items.find(q => q.id === {hut})")
                ck('a hut dragged by its roof moves as far as the pointer moved on the level of the grasped point',
                   zz and zz['z'] > g0 + 1 and abs((it['x'] + 5) - ex[0]) < 0.12 and abs((it['y'] + 10) - ex[1]) < 0.12 and abs(ex[0]) > 2, json.dumps([zz, ex, it]))
                doors = J(f"GB3D.info({hut}).doors.map(k => !!(DOORS[k] && DOORS[k].group.visible))")
                ck('after the drag its door is there again', doors == [True], json.dumps(doors))
                # Esc gives a drag up: back where it stood, no undo step, the door visible
                u0 = E("GBAU.ui.undo.length")
                pa = at(it['x'], it['y'], 2.3)
                pg.mouse.move(pa[0], pa[1])
                steps(2)
                pg.mouse.down()
                pg.mouse.move(pa[0] + 90, pa[1] - 40, steps=4)
                steps(2)
                moved = J(f"TST.ort({hut})")
                pg.keyboard.press('Escape')
                pg.mouse.up()
                steps(3)
                back = J(f"TST.ort({hut})")
                ck('Esc gives a drag up: the thing is back, its door too, no undo step, no menu',
                   ((moved['g'][0] - it['x']) ** 2 + (moved['g'][1] - it['y']) ** 2) ** 0.5 > 0.5 and abs(back['g'][0] - it['x']) < 0.01 and abs(back['g'][1] - it['y']) < 0.01 and back['it'] == [it['x'], it['y']] and back['doors'] == [True] and back['u'] == u0 and not back['menu'],
                   json.dumps([moved, back]))
                # ------------------------------------------------------------ the ring turns it: 15° steps, free with Shift
                E(f"GBAU.setOpt({hut}, 'x', -5); GBAU.setOpt({hut}, 'y', -10); GGGRIFF.waehle({{ art: 'bau', id: {hut} }})")
                steps(4)
                kn = J("GGGRIFF.S.knopf")
                u0 = E("GBAU.ui.undo.length")
                pe = at(1, -10)
                pg.mouse.move(kn[0], kn[1])
                steps(2)
                pg.mouse.down()
                pg.mouse.move((kn[0] + pe[0]) / 2, (kn[1] + pe[1]) / 2, steps=3)
                steps(2)
                midz = J("GGGRIFF.S.zug && { wie: GGGRIFF.S.zug.wie, az: GGGRIFF.S.zug.az }")
                pg.mouse.move(pe[0], pe[1], steps=3)
                pg.mouse.up()
                steps(4)
                it = J(f"GBAU.state.items.find(q => q.id === {hut})")
                ck('the knob of the ring dragged to the east turns the front east (az 180), in steps of 15°; one undo step; it did not move',
                   midz and midz['wie'] == 'dreh' and midz['az'] % 15 == 0 and it['az'] == 180 and it['x'] == -5 and it['y'] == -10 and E("GBAU.ui.undo.length") == u0 + 1, json.dumps([midz, it]))
                kn = J("GGGRIFF.S.knopf")
                pe = at(-5 + 5 * 0.6018, -10 + 5 * 0.7986)   # 37° east of north
                pg.mouse.move(kn[0], kn[1])
                steps(2)
                pg.keyboard.down('Shift')
                pg.mouse.down()
                pg.mouse.move(pe[0], pe[1], steps=5)
                pg.mouse.up()
                pg.keyboard.up('Shift')
                steps(4)
                it = J(f"GBAU.state.items.find(q => q.id === {hut})")
                ck('with Shift it turns freely: the front to 37°', abs(((it['az'] - 90) - 37 + 540) % 360 - 180) <= 1.5 and it['az'] % 15 != 0, json.dumps(it))
                page_shot('k_vogel_gedreht')
                # ------------------------------------------------------------ what one sees first; the next click takes what lies below
                E("GBAU.select(0)")
                pbk = at(1, -7, 0.45)
                pg.mouse.click(pbk[0], pbk[1])
                steps(3)
                s1 = J("GGGRIFF.gewaehlt()")
                # (slower than a double click: that one is the views' „close to it“)
                time.sleep(0.8)
                pg.mouse.click(pbk[0], pbk[1])
                steps(3)
                s2 = J("GGGRIFF.gewaehlt()")
                time.sleep(0.8)
                pg.mouse.click(pbk[0], pbk[1])
                steps(3)
                s3 = J("GGGRIFF.gewaehlt()")
                ck('a bench on a terrace: the first click takes the bench, the second the terrace below, the third the bench again',
                   s1 == {'art': 'bau', 'id': bank} and s2 == {'art': 'bau', 'id': ter} and s3 == {'art': 'bau', 'id': bank}, json.dumps([s1, s2, s3]))
                # Entf removes what is chosen
                n0 = E("GBAU.state.items.length")
                pg.keyboard.press('Delete')
                steps(3)
                ck('Entf removes what is chosen', E("GBAU.state.items.length") == n0 - 1 and not E(f"GB3D.LIVE.has({bank})") and J("GGGRIFF.gewaehlt()") is None, '')
                # ------------------------------------------------------------ a plant: chosen at its crown, dragged, one undo of the planner
                for _ in range(60):
                    if E("GPLAN.ready"):
                        break
                    E("GPLAN.loadData(); 0")
                    time.sleep(0.5)
                    steps(2)
                pl = J("GPLAN.data.db.list.map(p => p.id)")
                apfel = next((p for p in pl if p.startswith('apfel')), pl[0])
                E(f"GPLAN.setAge(10); GPLAN.setShow(true); window.PI = GPLAN.add('{apfel}', 3, -13)")
                steps(6)
                time.sleep(0.4)
                steps(2)
                pc = J("TST.krone(PI)")
                E("GPLAN.select(-1)")
                pg.mouse.click(pc[0], pc[1])
                steps(3)
                sp = J("GGGRIFF.gewaehlt()")
                pt = at(6, -11)
                pg.mouse.move(pc[0], pc[1])
                pg.mouse.down()
                pg.mouse.move(pt[0], pt[1], steps=5)
                steps(3)
                gm = J("TST.geist()")
                pg.mouse.up()
                steps(5)
                pit = J("GPLAN.state.items[PI]")
                ck('a plant is chosen at its crown and dragged: its preview follows, on release it stands there',
                   sp == {'art': 'pflanze', 'id': E("PI")} and gm['an'] and gm['art'] == 'pflanze' and abs(pit['x'] - 3) > 1.5 and abs(pit['x'] - gm['x']) < 0.06 and abs(pit['y'] - gm['y']) < 0.06, json.dumps([sp, gm['x'], gm['y'], pit]))
                E("GPLAN.undo()")
                steps(3)
                pit = J("GPLAN.state.items[PI]")
                ck('one undo of the planner brings the plant back', pit['x'] == 3 and pit['y'] == -13, json.dumps(pit))
                ck('choosing, dragging and turning in the Vogelblick compile no shader', E("TST.progs()") == pw0,
                   f'{pw0} → {E("TST.progs()")} ' + E("(GAME.R.info.programs || []).filter(p => !PW0.has(p.cacheKey)).map(p => p.name + ' ' + String(p.cacheKey).slice(0, 700)).join(' || ')"))
                E("GPLAN.remove(PI); GBAU.select(0)")
                steps(2)
            except Exception as e:
                fehler('wahl', e)

        if want('drei'):
            try:
                # ------------------------------------------------------------ the quick bar
                E("GGGRIFF.arm(null); GBAU.select(0); GBAU.ui.focus = null")
                for q in J("GBAU.state.items.map(q => q.id)"):
                    E(f"GBAU.remove({q})")
                E("GBAU.ui.undo.length = 0; SAVE.del('pav-gg-schnell-v1'); GGSCHNELL.S.l = null")
                # a place where a summer house fits and the walker 8 m east of it has no action of the game at hand (a gate, a door)
                G2 = None
                for nahe in ([2, -18], [4, 0], [-4, 8], [2, 20], [0, -28], [8, -6], [-6, -4]):
                    q = J(f"TST.platz('laube-veranda', 0, {json.dumps(nahe)}, 3)")
                    if q and J(f"TST.ruhig({q['x']} + 8, {q['y']})") is None:
                        G2 = q
                        break
                G2 = G2 or {'x': 0, 'y': -15}
                print('a place for part 3:', G2, flush=True)
                x0, y0 = G2['x'], G2['y']
                hin = lambda: E(f"TST.steh({x0} + 8, {y0}, 270, -{PITCH})")
                hin()
                pg.mouse.move(mx, my)
                steps(4)
                sb = J("TST.schnell()")
                ck('on foot the quick bar shows eight things at the bottom, the ones of the picture „zu Fuß“ first',
                   sb['n'] == 8 and sb['sichtbar'] and sb['ids'][:2] == ['laube', 'laube-veranda'] and sb['ids'][7] == 'apfel-rebella' and sb['unten'] < 140, json.dumps(sb, ensure_ascii=False))
                pg.keyboard.press('3')
                steps(3)
                a3 = J("GGGRIFF.armiert()")
                sb = J("TST.schnell()")
                ck('the key 3 arms the third: its preview stands, its place is marked', a3 == {'art': 'bau', 'id': 'sauna'} and E("GGGEIST.S.an") and sb['on'] == 2, json.dumps([a3, sb['on']]))
                lib.shot(pg, OUT, 'l_schnell')
                page_shot('l_schnell')
                pg.keyboard.press('3')
                steps(3)
                ck('the same key again lets go of it', J("GGGRIFF.armiert()") is None, '')
                b2 = J("TST.schnell().knopf[1]")
                n0 = E("GBAU.state.items.length")
                pg.mouse.click(b2[0], b2[1])
                steps(3)
                ck('a click on a place arms that thing and nothing else: the mouse is not caught, nothing is set, the view did not turn',
                   J("GGGRIFF.armiert()") == {'art': 'bau', 'id': 'laube-veranda'} and E("GBAU.state.items.length") == n0 and not E("!!document.pointerLockElement") and E("GAME.P.yaw") == 270,
                   json.dumps([J("GGGRIFF.armiert()"), E("GBAU.state.items.length"), E("GAME.P.yaw")]))
                E("GGGRIFF.arm('bau', 'kompost')")
                pg.mouse.move(mx, my)
                steps(3)
                pg.mouse.click(mx, my)
                steps(3)
                ids = J("GGSCHNELL.liste().map(e => e.id)")
                saved = J("JSON.parse(localStorage.getItem('pav-gg-schnell-v1') || 'null')")
                ck('a new thing set comes first; the one unused longest goes; kept for the next visit',
                   E("GBAU.state.items.length") == n0 + 1 and ids[0] == 'kompost' and len(ids) == 8 and 'apfel-rebella' not in ids and saved and saved['l'][0]['i'] == 'kompost', json.dumps([ids, saved], ensure_ascii=False))
                pg.keyboard.press('q')
                steps(2)
                for q in J("GBAU.state.items.map(q => q.id)"):
                    E(f"GBAU.remove({q})")
                # ------------------------------------------------------------ V65: what stands is offered when one rests on it, pulled it moves, Esc puts it back
                # (gg/gg_zufuss.js; until then: „… anfassen · E“, E took it up, a click set it down. With the mouse caught and on a phone: natur_zufuss.py)
                L1 = E(f"GBAU.add('laube-veranda', {x0}, {y0}, {{ az: 0 }})")
                E("GBAU.select(0); GBAU.ui.undo.length = 0")
                hin()
                pg.mouse.move(mx - 200, my + 160)
                steps(2)
                pg.mouse.move(mx, my)
                steps(24)
                fa = J("GGGRIFF.S.fass && { c: GGGRIFF.S.fass.c, name: GGGRIFF.S.fass.name }")
                best = J("GAME.step(0.05).best")
                tafel = E("(e => (e && !e.hidden ? e.innerText.replace(/\\s+/g, ' ') : ''))(document.querySelector('.gg-zf-tafel'))")
                ck('on foot, nothing armed: what the pointer rests on gets its line and a plate, „versetzen“ for a house; E does not take it up',
                   fa and fa['c'] == {'art': 'bau', 'id': L1} and 'anfassen' not in str(best) and 'Laube mit Veranda' in tafel and 'versetzen' in tafel and E("(document.querySelector('#gggriff .gg-zf-u').getAttribute('d') || '').length") > 40, json.dumps([fa, best, tafel], ensure_ascii=False))
                lib.shot(pg, OUT, 'm_angesehen')
                pg.mouse.move(mx + 2, my)
                steps(2)
                pg.mouse.down()
                pg.mouse.move(mx + 60, my + 10, steps=4)
                steps(6)
                h = J("({ hand: GGGRIFF.S.hand && GGGRIFF.S.hand.c, arm: GGGRIFF.armiert(), sicht: GB3D.LIVE.get(%d).group.visible, s: GGZUFUSS.S.hand && GGZUFUSS.S.hand.s, g: (p => [p.x, -p.z])(GB3D.LIVE.get(%d).group.position), geist: GGGEIST.S.an })" % (L1, L1))
                ck('pulled it goes along, the house itself, not a picture of it; whoever asks hears that the hands are full',
                   h['hand'] == {'art': 'bau', 'id': L1} and h['arm'] and h['arm']['hand'] == L1 and h['sicht'] and not h['geist'] and abs(h['g'][0] - h['s'][0]) < 0.02 and abs(h['g'][1] - h['s'][1]) < 0.02, json.dumps(h, ensure_ascii=False))
                lib.shot(pg, OUT, 'n_in_der_hand')
                page_shot('n_in_der_hand')
                pg.mouse.wheel(0, 100)
                steps(8)
                pg.mouse.move(mx + 150, my + 20, steps=4)
                steps(12)
                s = J("[GGZUFUSS.S.hand.s, GGZUFUSS.S.hand.o]")
                u0 = E("GBAU.ui.undo.length")
                pg.mouse.up()
                steps(4)
                it = J(f"GBAU.state.items.find(q => q.id === {L1})")
                ck('let go it stands where it was seen, turned by the wheel; one undo step',
                   it and s[1]['lv'] < 2 and abs(it['x'] - s[0][0]) < 0.03 and abs(it['y'] - s[0][1]) < 0.03 and it['az'] != 0 and (abs(it['x'] - x0) > 0.5 or abs(it['y'] - y0) > 0.5)
                   and E("GBAU.ui.undo.length") == u0 + 1 and E(f"GB3D.LIVE.get({L1}).group.visible") and J("GGGRIFF.S.hand") is None and E("GBAU.state.items.length") == 1,
                   json.dumps([it, s, u0, E("GBAU.ui.undo.length")]))
                pg.keyboard.press('Control+z')
                steps(3)
                it = J(f"GBAU.state.items.find(q => q.id === {L1})")
                ck('Strg+Z puts it back where it stood', it['x'] == x0 and it['y'] == y0 and it['az'] == 0, json.dumps(it))
                pg.mouse.move(mx - 200, my + 160)
                steps(4)
                pg.mouse.move(mx, my)
                steps(24)
                u0 = E("GBAU.ui.undo.length")
                pg.mouse.down()
                pg.mouse.move(mx + 100, my, steps=4)
                steps(4)
                taken = J("GGGRIFF.S.hand && GGGRIFF.S.hand.c")
                pg.keyboard.press('q')
                steps(10)
                pg.mouse.up()
                steps(3)
                it = J(f"GBAU.state.items.find(q => q.id === {L1})")
                d0 = J(f"TST.ort({L1})")
                ck('Q puts it back unchanged: no undo step, in view, its door too',
                   taken == {'art': 'bau', 'id': L1} and J("GGGRIFF.S.hand") is None and it['x'] == x0 and it['y'] == y0 and E("GBAU.ui.undo.length") == u0 and E(f"GB3D.LIVE.get({L1}).group.visible") and d0['doors'] == [True] and abs(d0['g'][0] - x0) < 0.01,
                   json.dumps([taken, it, d0]))
                E(f"GBAU.remove({L1}); GBAU.ui.undo.length = 0")
                steps(3)
                # ------------------------------------------------------------ staking out: a hedge with a corner, an area between two corners
                at = lambda x, y: J(f"TST.pix({x}, {y}, KERN.ground({x}, {y}) || 0)")
                hin()
                E("GGGRIFF.arm('bau', 'hecke')")
                steps(3)
                # from 9 m to 4 m before the walker (5 m east), then 2 m north: all in the free part of the picture
                pa, pb, pc = at(x0 - 1, y0 - 1), at(x0 + 4, y0 - 1), at(x0 + 4, y0 + 1)
                n0 = E("GBAU.state.items.length")
                pg.mouse.move(pa[0], pa[1])
                steps(3)
                ck('a hedge armed: the hint says that a click sets the start', 'Anfang' in J("TST.seite()")['hin'], J("TST.seite()")['hin'])
                pg.mouse.click(pa[0], pa[1])
                steps(3)
                pf = J("GGGRIFF.S.pflock")
                pg.mouse.move(pb[0], pb[1], steps=3)
                steps(3)
                g = J("TST.geist()")
                lib.shot(pg, OUT, 'o_hecke_spannen')
                page_shot('o_hecke_spannen')
                ck('the first click sets nothing and marks the start; the preview spans from there to the pointer, its length in the label',
                   E("GBAU.state.items.length") == n0 and pf and abs(pf['a'][0] - x0 + 1) < 0.15 and abs(pf['a'][1] - y0 + 1) < 0.15 and g['an'] and '5,0 m lang' in g['mass'] and abs(g['x'] - x0 - 1.5) < 0.15,
                   json.dumps([pf, g['x'], g['y'], g['az'], g['mass']], ensure_ascii=False))
                u0 = E("GBAU.ui.undo.length")
                pg.mouse.click(pb[0], pb[1])
                steps(3)
                h1 = J("GBAU.state.items.filter(q => q.typ === 'hecke')")
                pg.mouse.move(pc[0], pc[1], steps=3)
                steps(3)
                pg.mouse.click(pc[0], pc[1])
                steps(3)
                h2 = J("GBAU.state.items.filter(q => q.typ === 'hecke')")
                w = lambda q: (q['o'] or {}).get('w', 6)
                ck('the second click sets the hedge from the start to there (5 m east); the third a corner on (2 m north); one undo step each',
                   len(h1) == 1 and abs(h1[0]['x'] - x0 - 1.5) < 0.15 and abs(h1[0]['y'] - y0 + 1) < 0.15 and h1[0]['az'] in (90, 270) and abs(w(h1[0]) - 5) < 0.15
                   and len(h2) == 2 and abs(h2[1]['x'] - x0 - 4) < 0.15 and abs(h2[1]['y'] - y0) < 0.15 and h2[1]['az'] in (0, 180) and abs(w(h2[1]) - 2) < 0.15 and E("GBAU.ui.undo.length") == u0 + 2,
                   json.dumps([h1, h2, u0, E("GBAU.ui.undo.length")]))
                pg.keyboard.press('q')
                steps(2)
                st1 = J("[GGGRIFF.S.pflock, GGGRIFF.armiert()]")
                pg.keyboard.press('q')
                steps(2)
                ck('Q ends the line (still armed), a second Q lets go', st1[0] is None and st1[1] == {'art': 'bau', 'id': 'hecke'} and J("GGGRIFF.armiert()") is None, json.dumps(st1))
                E("GGGRIFF.arm('bau', 'rasen')")
                p1, p2 = at(x0 + 1, y0 - 4), at(x0 + 5, y0 + 1)
                pg.mouse.move(p1[0], p1[1])
                steps(3)
                pg.mouse.click(p1[0], p1[1])
                steps(2)
                pg.mouse.move(p2[0], p2[1], steps=3)
                steps(3)
                lib.shot(pg, OUT, 'p_flaeche_spannen')
                pg.mouse.click(p2[0], p2[1])
                steps(3)
                r = J("GBAU.state.items.filter(q => q.typ === 'rasen').map(q => ({ x: q.x, y: q.y, az: q.az, o: q.o }))")
                ck('an area between two corners: 4 m east and 5 m north, its middle between them',
                   len(r) == 1 and abs(r[0]['x'] - x0 - 3) < 0.15 and abs(r[0]['y'] - y0 + 1.5) < 0.15 and r[0]['az'] == 90 and abs(r[0]['o'].get('w', 0) - 4) < 0.15 and abs(r[0]['o'].get('d', 0) - 5) < 0.15,
                   json.dumps(r))
                pg.keyboard.press('q')
                steps(2)
                # ------------------------------------------------------------ the quick bar in the Vogelblick
                E("GBAU.view('3d')")
                steps(4)
                E(f"GAME.orbit(118, 42, 26, [{x0}, {y0}, (KERN.ground({x0}, {y0}) || 0) + 1])")
                steps(3)
                sb = J("TST.schnell()")
                ck('the quick bar is there in the Vogelblick too', sb['sichtbar'] and sb['n'] == 8, json.dumps(sb, ensure_ascii=False))
                E("GBAU.view('plan')")
                steps(3)
                ck('not in the plan', not J("TST.schnell()")['sichtbar'], '')
                E("GBAU.view('3d')")
                steps(3)
            except Exception as e:
                fehler('drei', e)

        # ---------------------------------------------------------------- everything gone after „Beenden“
        E("GGGRIFF.arm('bau', 'laube')")
        steps(3)
        E("GBAU.exit()")
        steps(4)
        st = J("({ layer: !!document.getElementById('gggriff'), group: !!GGGEIST.gruppe, an: GGGRIFF.an, ticks: KERN.ticks().filter(t => /^gg.gg_(griff|geist|schnell)$/.test(t)), frei: document.body.dataset.ggfrei || '', bar: document.body.dataset.ggschnell || '', want: HUD.LOCK.want, f: [GGGEIST.S.fehler, GGGRIFF.S.fehler, GGSCHNELL.S.fehler], act: KERN.acts().some(a => a.id === 'gg:griff') })")
        ck('after „Beenden“ everything is gone: the layer, the group, the ticks; no error was caught on the way',
           not st['layer'] and not st['group'] and not st['an'] and not st['ticks'] and not st['bar'] and not st['act'] and st['f'] == ['', '', ''], json.dumps(st))
        okgl, rep = lib.check_gl(pg, 16)
        ck('every shader program within 16 textures, none broken', okgl, json.dumps({k: rep[k] for k in ('programs', 'maxFrag', 'maxVert')}))
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, str(e)[:300])
    ck.errors(errs)
    ck.done()

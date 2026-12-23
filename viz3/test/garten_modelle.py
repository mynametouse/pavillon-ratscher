# feat/garten-modelle: the things of the garden mode's library (gg/gg_dinge.js, data gg/gg_dinge_daten.js). Nothing before the first
# bau(); every thing loads or builds without an error, stands on its base centre in the size the data states; triangles, images and
# meshes of each printed; copies share geometry; lamps go on and off; a missing id gives null. And the pictures to look at: each thing
# on a podium (0.9 m, above the meadow) with a 10 cm grid (bold every 50 cm) beside a 1.75 m figure, seen from its front and its right-hand side –
# out/garten_modelle/kontaktbogen_<n>.jpg (24 pictures each, drawn in the page – no Pillow needed), single pictures
# out/garten_modelle/d_<id>.jpg (a lamp, a stove, a fire bowl also burning: d_<id>_an.jpg).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9075 --serve garten_modelle
#   … --serve garten_modelle:holzstuhl,bank        only these things (pictures and checks of them)
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ONLY = [s for s in (sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else []) if s]
OUT = lib.out('garten_modelle')
ck = lib.Checks('garten_modelle')
W, H = 640, 520

SETUP = """window.GM = (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, z, -y), cx = -3, cy = -11, PH = 0.9, gz = (KERN.ground(cx, cy) || 0) + PH, AZ = 270;
  const c = document.createElement('canvas'); c.width = c.height = 1024; const q = c.getContext('2d');
  q.fillStyle = '#e8e5dc'; q.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i <= 32; i++) { const b = i % 5 === 1; q.fillStyle = b ? '#7d7a72' : '#c3c0b6'; const w = b ? 4 : 2; q.fillRect(i * 32 - w / 2, 0, w, 1024); q.fillRect(0, i * 32 - w / 2, 1024, w); }
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const stage = new T.Group(); stage.position.copy(V(cx, cy, gz)); stage.rotation.y = (-(AZ - 90) * Math.PI) / 180; GAME.scene.add(stage);
  const pod = new T.Mesh(new T.BoxGeometry(3.2, PH + 0.3, 3.2), [0, 1, 2, 3, 4, 5].map(i => new T.MeshStandardMaterial(i === 2 ? { map: tex, roughness: 1 } : { color: 0xb9b6ad, roughness: 1 })));
  pod.position.y = -(PH + 0.3) / 2; pod.receiveShadow = true; stage.add(pod);
  // the figure for scale: 1.75 m, shoulders 0.42 m
  const fig = new T.Group(), fm = new T.MeshStandardMaterial({ color: 0x3d5f8c, roughness: 0.9 });
  const part = (geo, x, y, z) => { const m = new T.Mesh(geo, fm); m.position.copy(V(x, y, z)); m.castShadow = true; fig.add(m); return m; };
  for (const s of [-1, 1]) { part(new T.CylinderGeometry(0.075, 0.06, 0.86, 10), s * 0.095, 0, 0.43); part(new T.CylinderGeometry(0.045, 0.04, 0.62, 8), s * 0.24, 0, 1.1); part(new T.BoxGeometry(0.1, 0.06, 0.26), s * 0.095, 0.06, 0.03); }
  part(new T.BoxGeometry(0.38, 0.6, 0.21), 0, 0, 1.15); part(new T.CylinderGeometry(0.05, 0.055, 0.1, 8), 0, 0, 1.49); part(new T.SphereGeometry(0.108, 14, 10), 0, 0, 1.642).scale.set(0.92, 1, 1);
  stage.add(fig);
  const R = {}; let cur = null;
  // the contact sheets: 6 × 4 pictures of 320 × 260 with three lines of text above each
  const sheets = []; let sc = null, sn = 0;
  function tile(t1, t2, t3, warm) {
    const src = document.querySelector('#stage canvas');
    if (!sc || sn === 24) { sc = document.createElement('canvas'); sc.width = 1920; sc.height = 1200; const q0 = sc.getContext('2d'); q0.fillStyle = '#1c1c1c'; q0.fillRect(0, 0, 1920, 1200); sheets.push(sc); sn = 0; }
    const q = sc.getContext('2d'), x = (sn % 6) * 320, y = Math.floor(sn / 6) * 300;
    q.drawImage(src, x, y + 40, 320, 260);
    q.textBaseline = 'top'; q.textAlign = 'left'; q.font = 'bold 14px sans-serif'; q.fillStyle = warm ? '#ffe296' : '#ffffff'; q.fillText(t1.slice(0, 30), x + 5, y + 4);
    q.font = '13px sans-serif'; q.fillStyle = '#96aac8'; q.textAlign = 'right'; q.fillText(t2, x + 315, y + 5);
    q.textAlign = 'left'; q.fillStyle = '#c8c8be'; q.fillText(t3.slice(0, 52), x + 5, y + 22);
    sn++;
  }
  function sheet(k) {
    const c = sheets[k]; if (!c) return null;
    const rows = k === sheets.length - 1 ? Math.ceil(sn / 6) : 4, o = document.createElement('canvas');
    o.width = 1920; o.height = rows * 300; o.getContext('2d').drawImage(c, 0, 0);
    return o.toDataURL('image/jpeg', 0.88);
  }
  function show(id) {
    if (cur) { GGDINGE.weg(cur); cur = null; }
    R[id] = undefined;
    try {
      GGDINGE.bau(id, g => {
        if (!g) { R[id] = { ok: false, why: 'null' }; return; }
        const d = GGDINGE.finde(id), top = d.decke ? 2.2 : 0;
        g.position.set(0, top, 0); stage.add(g); cur = g; stage.updateMatrixWorld(true);
        const inv = stage.matrixWorld.clone().invert(), box = new T.Box3(), v = new T.Vector3();
        let geos = [];
        g.traverse(m => { if (!m.isMesh || m.userData.flamme) return; geos.push(m.geometry.uuid); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv); box.expandByPoint(v); } });
        const sz = box.getSize(new T.Vector3()), ce = box.getCenter(new T.Vector3());
        // stage frame: x across, y up, z = −deep
        const w = sz.x, h = sz.y, dp = sz.z, big = Math.max(w, h, dp) >= 0.5;
        fig.position.set(-(w / 2 + 0.34), 0, 0.1); fig.visible = true;
        const lo = new T.Vector3(big ? -(w / 2 + 0.6) : -w / 2, big ? 0 : box.min.y, -dp / 2), hi = new T.Vector3(w / 2, big ? Math.max(1.78, box.max.y) : box.max.y, dp / 2);
        const tc = lo.clone().add(hi).multiplyScalar(0.5), rad = Math.max(0.16, lo.distanceTo(hi) / 2), fov = 26, el = 15 * Math.PI / 180, az = (AZ - 90 + 35) * Math.PI / 180;
        const dist = rad / Math.sin((fov / 2) * Math.PI / 180) * 0.94, tw = tc.clone().applyMatrix4(stage.matrixWorld);
        const px = tw.x + Math.sin(az) * Math.cos(el) * dist, py = -tw.z + Math.cos(az) * Math.cos(el) * dist, pz = tw.y + Math.sin(el) * dist;
        window.FOVX = fov; GAME.view(px, py, pz, (AZ - 90 + 35 + 180) % 360, -15, fov);
        const inf = GGDINGE.info(id) || {};
        R[id] = { ok: true, w: +w.toFixed(3), h: +h.toFixed(3), d: +dp.toFixed(3), base: +(box.min.y - top).toFixed(3), topz: +(box.max.y - top).toFixed(3), offx: +ce.x.toFixed(3), offy: +(-ce.z).toFixed(3),
          tris: inf.tris, tex: inf.tex, meshes: inf.meshes, teile: (() => { const s = new Set(); g.traverse(m => m.isMesh && m.userData.teil && s.add(m.userData.teil)); return s.size; })(), mass: inf.mass, geos, lamp: !!inf.leuchtet };
        DIRTY.shadow = true; DIRTY.frame = true;
      });
    } catch (e) { R[id] = { ok: false, why: String(e && e.stack || e).slice(0, 400) }; }
  }
  return { R, show, tile, sheet, n: () => sheets.length, cur: () => cur, stage, fig, end() { if (cur) GGDINGE.weg(cur); cur = null; GAME.scene.remove(stage); } };
})(); 0"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier=os.environ.get('TIER', 'mittel'))
    lib.garten(pg, port)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    try:
        st = J("({ there: !!window.GGDINGE, S: window.GGDINGE && GGDINGE.S, n: window.GGDINGE && GGDINGE.liste.length })")
        ck('nothing before the first bau(): the list is there, no model loaded, nothing built',
           st['there'] and st['n'] >= 30 and st['S']['geladen'] == 0 and st['S']['gebaut'] == 0 and st['S']['kopien'] == 0, json.dumps(st))
        E("GAME.setView3 && GAME.setView3(false)")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        progs0 = E("(GAME.R.info.programs || []).length")
        E(SETUP)
        data = J("GGDINGE.liste.map(d => ({ id: d.id, name: d.name, kat: d.kat, mass: d.mass, modell: d.modell || null, bau: d.bau || null, decke: !!d.decke, lehnt: d.lehnt || 0 }))")
        own = set(json.load(open(os.path.join(lib.ROOT, 'viz3', 'extra', 'garten-modelle', 'manifest.json')))['mm'].keys())
        if ONLY:
            data = [d for d in data if d['id'] in ONLY]
        tiles, res = 0, {}
        # what decides a material's shader program apart from the lights (their number changes with where the camera is, and then every
        # program is made anew – counting programs alone says little): kept per thing, compared with the scene's materials at the end
        E("""GM.sigOf = mt => [mt.type, !!mt.map, !!mt.normalMap, !!mt.roughnessMap, !!mt.metalnessMap, !!mt.aoMap, !!mt.emissiveMap, !!mt.alphaMap, !!mt.transparent, mt.alphaTest > 0,
          !!mt.vertexColors, mt.side, JSON.stringify(mt.userData.svDim || null), JSON.stringify(mt.userData.grime || null), !!mt.userData.svPatched, !!mt.flatShading, !!mt.bumpMap, !!mt.lightMap].join('|');
          GM.sigs = {}; GM.keep = id => { const s = GM.sigs[id] = GM.sigs[id] || {}; GM.cur().traverse(m => { if (m.isMesh) for (const mt of [].concat(m.material)) s[GM.sigOf(mt)] = (mt.name || mt.type) + (mt.map ? ' map' : '') + (mt.normalMap ? ' nrm' : '') + (mt.transparent ? ' transp' : '') + (mt.alphaTest ? ' cut' : '') + (mt.side === 2 ? ' double' : '') + (mt.vertexColors ? ' vcol' : '') + (mt.userData.svPatched ? '' : ' unpatched') + (mt.userData.svDim ? ' dim' : ''); }); }; 0""")
        t0 = time.time()
        for d in data:
            i = d['id']
            E(f"GM.show('{i}')")
            try:
                pg.wait_for_function(f"GM.R['{i}'] !== undefined", timeout=90000, polling=200)
            except Exception:
                res[i] = {'ok': False, 'why': 'time-out'}
                print('THING', i, 'time-out', flush=True)
                continue
            r = J(f"GM.R['{i}']")
            res[i] = r
            if not r['ok']:
                print('THING', i, 'failed', r.get('why'), flush=True)
                continue
            # no GAME.step here: the camera is a walker's eye, physics would lift it to eye height above the ground
            line = f"{r['w']:.2f} × {r['h']:.2f} × {r['d']:.2f} m · {r['tris']} △ · {r['tex']} B. · {d['modell'] or 'gebaut'}"
            raw = E(f"(() => {{ GAME.shot(); GM.tile({json.dumps(d['name'])}, '{i}', {json.dumps(line)}, false); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9); }})()")
            open(os.path.join(OUT, 'd_' + i + '.jpg'), 'wb').write(base64.b64decode(raw.split(',')[1]))
            tiles += 1
            if r['lamp']:
                # the same thing burning (a lamp, a stove, a fire bowl)
                raw = E(f"(() => {{ GGDINGE.licht(GM.cur(), true); GAME.shot(); GM.tile({json.dumps(d['name'] + ' – an')}, '{i}', 'GGDINGE.licht(g, true)', true); const u = document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9); GGDINGE.licht(GM.cur(), false); return u; }})()")
                open(os.path.join(OUT, 'd_' + i + '_an.jpg'), 'wb').write(base64.b64decode(raw.split(',')[1]))
                tiles += 1
            E(f"GM.keep('{i}')")
            print('THING', i, f"{r['w']:.2f} x {r['h']:.2f} x {r['d']:.2f} m (data {d['mass']})", 'tris', r['tris'], 'images', r['tex'], 'meshes', r['meshes'], 'base', r['base'], 'off', r['offx'], r['offy'], flush=True)
        print('pictures', tiles, 'in', round(time.time() - t0), 's', flush=True)
        for k in range(E("GM.n()")):
            raw = E(f"GM.sheet({k})")
            open(os.path.join(OUT, f'kontaktbogen_{k + 1}.jpg'), 'wb').write(base64.b64decode(raw.split(',')[1]))
            print('sheet', f'kontaktbogen_{k + 1}.jpg', flush=True)
        bad = [i for i, r in res.items() if not r.get('ok')]
        ck('every thing loads or builds without an error', not bad and len(res) == len(data), f"{len(res) - len(bad)}/{len(data)} " + ', '.join(f"{i}: {res[i].get('why')}" for i in bad[:6]))
        okr = {i: r for i, r in res.items() if r.get('ok')}
        byid = {d['id']: d for d in data}
        off = []
        for i, r in okr.items():
            m = byid[i]['mass']
            tol = lambda v: max(0.025, v * 0.04)
            if abs(r['w'] - m[0]) > tol(m[0]) or abs(r['h'] - m[1]) > tol(m[1]) or abs(r['d'] - m[2]) > tol(m[2]):
                off.append(f"{i}: {r['w']} × {r['h']} × {r['d']} ≠ {m}")
            z = r['topz'] if byid[i]['decke'] else r['base']
            if abs(z) > 0.004 or abs(r['offx']) > 0.004 or abs(r['offy']) > 0.004:
                off.append(f"{i}: base {r['base']} top {r['topz']} off {r['offx']}, {r['offy']}")
        ck('each thing stands on its base centre (a hanging one hangs from its top) in the size the data states', not off, ' | '.join(off[:8]))
        heavy = [f"{i}: {r['tris']}" for i, r in okr.items() if r['tris'] > 8000 and (byid[i]['bau'] or byid[i]['modell'] in own)]
        old = [f"{i}: {r['tris']}" for i, r in okr.items() if r['tris'] > 8000 and byid[i]['modell'] and byid[i]['modell'] not in own]
        # images: what a model brings (a built thing uses the page's materials – nothing new to load)
        # meshes: a part that moves by itself (a pump's handle and its jet, userData.teil) is a mesh of its own and does not count against the six
        many = [f"{i}: {r['tex']} images, {r['meshes']} meshes ({r['teile']} moving)" for i, r in okr.items() if (r['tex'] > 8 and byid[i]['modell']) or not 1 <= r['meshes'] - r['teile'] <= 6]
        ck('new models and built things: at most 8 000 triangles, 6 meshes that stand still; a model at most 8 images',
           not heavy and not many, ' | '.join(heavy[:8] + many[:8]) + (' (older models over it: ' + ', '.join(old) + ')' if old else ''))
        tot = sum(r['tris'] for r in okr.values())
        print('COST things', len(okr), 'triangles', tot, 'mean', round(tot / max(1, len(okr))), 'meshes', sum(r['meshes'] for r in okr.values()), flush=True)
        # copies share geometry and materials; nothing is loaded twice
        first = data[0]['id']
        s0 = J("GGDINGE.S")
        st = J(f"""(() => {{ let a = null, b = null; GGDINGE.bau('{first}', g => (a = g)); GGDINGE.bau('{first}', g => (b = g), {{ schatten: false }});
          const ga = [], gb = [], ma = [], mb = []; a.traverse(m => m.isMesh && (ga.push(m.geometry.uuid), ma.push(m.material.uuid))); b.traverse(m => m.isMesh && (gb.push(m.geometry.uuid), mb.push(m.material.uuid), 0));
          let cast = 0; b.traverse(m => m.isMesh && m.castShadow && cast++);
          return {{ same: ga.join() === gb.join() && ma.join() === mb.join(), n: ga.length, differ: a !== b, cast, S: GGDINGE.S, none: (() => {{ let r = 1; GGDINGE.bau('gibt-es-nicht', g => (r = g)); return r; }})() }}; }})()""")
        ck('copies share geometry and materials, a copy under a roof casts no shadow, nothing is loaded again; an unknown id gives null',
           st['same'] and st['n'] >= 1 and st['differ'] and st['cast'] == 0 and st['S']['geladen'] == s0['geladen'] and st['S']['gebaut'] == s0['gebaut'] and st['none'] is None, json.dumps(st))
        # lamps
        lamps = [d['id'] for d in data if okr.get(d['id'], {}).get('lamp')]
        lst = []
        for i in lamps:
            # what burns or shines: a flame of its own, a part that glows, or (since natur-aussen) an entry of GGSCHEIN, which draws the living
            # flames, halos and sparks of all things with one shader – lanterns, candles, torches and the grill have nothing else
            lst.append(J(f"""(() => {{ let g = null; const s0 = GGSCHEIN.S.an; GGDINGE.bau('{i}', q => (g = q)); const see = () => {{ let fl = 0, em = 0; g.traverse(m => {{ if (!m.isMesh) return; if (m.userData.flamme && m.visible) fl++; if (m.userData.leucht) em += m.material.emissiveIntensity; }}); return [fl, +em.toFixed(2), GGSCHEIN.S.an - s0]; }};
              const a = see(); GGDINGE.licht(g, true); const b = see(); GGDINGE.licht(g, false); const c = see(); GGDINGE.weg(g); return {{ id: '{i}', off: a, on: b, off2: c }}; }})()"""))
        ck('lamps, stoves, fire: dark at first, on (the glowing part, the flame or its entry in GGSCHEIN), off again',
           (bool(lamps) or bool(ONLY)) and all(x['off'] == [0, 0, 0] and max(x['on']) > 0 and x['off2'] == [0, 0, 0] for x in lst), json.dumps(lst))
        # a seat's place in the garden: a chair at (10, 20) turned so that its front looks east
        if not ONLY:
            p = J("GGDINGE.platz('holzstuhl', 0, { x: 10, y: 20, z: 1, az: 180 })")
            ck('a seat of a placed thing in garden coordinates', abs(p['x'] - 10.03) < 0.02 and abs(p['y'] - 20) < 0.02 and abs(p['eye'] - 2.21) < 0.02 and p['yaw'] == 90 and p['art'] == 'sitzen', json.dumps(p))
        E("GM.end()")
        steps(2)
        st = J("({ left: !!GAME.scene.getObjectByName('ding:" + first + "'), programs: (GAME.R.info.programs || []).length })")
        ck('afterwards nothing of it is left in the scene', not st['left'], json.dumps(st))
        print('COST shader programs', progs0, '→', st['programs'], '(the podium and the figure of this test are two of them)', flush=True)
        ok, r = lib.check_gl(pg, 16)
        ck('no shader program needs more than 16 textures', ok, f"max {r['maxFrag']} bad {len(r['bad'])} broken {len(r['broken'])} programs {r['programs']}")
        progs = J("""(() => { const sc = new Set(), walk = o => { if (o === GM.stage) return; if (o.isMesh) for (const mt of [].concat(o.material)) sc.add(GM.sigOf(mt)); for (const c of o.children) walk(c); }; walk(GAME.scene);
          const neu = {}; for (const [id, s] of Object.entries(GM.sigs)) for (const [k, what] of Object.entries(s)) if (!sc.has(k)) (neu[k] = neu[k] || { what, ids: [] }).ids.push(id);
          return { scene: sc.size, neu: Object.values(neu) }; })()""")
        for v in progs['neu']:
            print('NEWPROG', v['what'], '–', ', '.join(v['ids'][:12]) + (' …' if len(v['ids']) > 12 else ''), flush=True)
        print('COST kinds of material (apart from lights) the scene had not yet:', len(progs['neu']), 'of', progs['scene'], 'in the scene', flush=True)
        json.dump({'things': res, 'programs': [progs0, st['programs']], 'new_programs': progs}, open(os.path.join(OUT, 'ergebnis.json'), 'w'), indent=1)
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('test ran through', False, str(e)[:300])
    ck.errors(errs)
ck.done()

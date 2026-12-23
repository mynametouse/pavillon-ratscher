# feat/garten-zonen: the place finder (gg/gg_zonen.js, gbau/gb_zonen.js). Nothing before the mode; a sauna armed in the plan: the field's
# picture lies on the ground (red 1 m inside the west boundary, green where it fits), the legend, the reason at the pointer; the mesh in
# the Vogelblick and on foot; no new shader after the first use; a thing chosen or dragged: the field for it, without itself; another
# planned thing is in the way; the switch; the exact answer for a preview; hide → gone; „Beenden“ → gone. Pictures in out/garten_zonen/
# (page pictures *.png with the page's UI, 3D pictures *.jpg).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9072 --serve garten_zonen
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_zonen')
ck = lib.Checks('garten_zonen')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))
    Z = lambda: J('GGZONEN.zustand()')

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def fertig(limit=400):
        """step until the field is complete; → steps needed"""
        for i in range(limit):
            E("GAME.step(0.05)")
            if E("(() => { const z = GGZONEN.zustand(); return z.sichtbar && z.fertig; })()"):
                return i + 1
        return -1

    miss = [0]

    def page_shot(name):
        """a picture of the page with its UI – never a reason to fail: on Actions Page.screenshot times out now and then"""
        steps(2)
        if miss[0] >= 2:
            return False
        try:
            E("GAME.shot()")
            if hasattr(lib, 'page_shot'):
                lib.page_shot(pg, OUT, name)
            else:
                pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=40000)
                print('shot', name, flush=True)
            return True
        except Exception as e:
            miss[0] += 1
            print('no page picture', name, repr(e)[:160], flush=True)
            return False

    # what is left of the place finder on the page and in the scene
    REST = """(() => { let mesh = 0; GAME.scene.traverse(o => { if (o.name === 'gg-zonen') mesh++; });
      return { bild: document.querySelectorAll('.gg-zonen-bild').length, leg: document.querySelectorAll('.gg-zonen-leg').length,
        zeiger: document.querySelectorAll('.gg-zonen-zeiger').length, mesh }; })()"""
    # a pixel of the field's picture at a site point, where the picture puts that point on the stage (its CSS matrix; 'page' the same on
    # the page, for the mouse) and where the camera's projection matrix after a picture has it ('cam', only for the log: after a render
    # the matrix may differ from the one the plan's overlay was drawn with – the overlay and the 3D picture agree)
    PIX = """(x, y) => { const c = document.querySelector('.gg-zonen-bild'), F = GGZONEN.feld; if (!c || !F) return null;
      const u = (x - F.x0) / F.st * c.width / F.nx, v = (F.ny - (y - F.y0) / F.st) * c.height / F.ny, d = c.getContext('2d').getImageData(Math.floor(u), Math.floor(v), 1, 1).data;
      const m = (c.style.transform.match(/matrix\\(([^)]+)\\)/) || [0, ''])[1].split(',').map(Number), st = document.getElementById('stage'), r = st.getBoundingClientRect();
      GAME.cam.updateMatrixWorld(); const p = new THREE.Vector3(x, 0.05, -y).project(GAME.cam);
      return { rgba: Array.from(d), at: [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]], cam: [(p.x + 1) / 2 * st.clientWidth, (1 - p.y) / 2 * st.clientHeight],
        page: [r.left + m[0] * u + m[2] * v + m[4], r.top + m[1] * u + m[3] * v + m[5]], shown: getComputedStyle(c).display }; }"""
    # the middle of the largest square of cells where the thing of the field shown fits (7, 5, 3 cells wide, at last one cell)
    GRUEN = """(() => { const F = GGZONEN.feld; if (!F) return null;
      for (const h of [3, 2, 1, 0]) { let best = null, bd = Infinity;
        for (let j = h; j < F.ny - h; j++) for (let i = h; i < F.nx - h; i++) { let ok = true;
          for (let dj = -h; dj <= h && ok; dj++) for (let di = -h; di <= h && ok; di++) if (F.lv[(j + dj) * F.nx + i + di] !== 1) ok = false;
          const x = F.x0 + (i + 0.5) * F.st, y = F.y0 + (j + 0.5) * F.st, d = Math.hypot(x - 1, y + 8);
          if (ok && d < bd) { bd = d; best = [x, y]; } }
        if (best) return best; }
      return null; })()"""
    # where the picture puts the first corner of the boundary, against where the plan's own outline (#topsvg .bound) has it – both
    # come from the same redraw of the plan's overlay; and the camera's numbers, for the log
    UNTER = """(() => { const c = document.querySelector('.gg-zonen-bild'), F = GGZONEN.feld, b = GPLAN.site().boundary, poly = document.querySelector('#topsvg polygon.bound');
      if (!c || !F || !poly) return null;
      const m = (c.style.transform.match(/matrix\\(([^)]+)\\)/) || [0, ''])[1].split(',').map(Number), pts = poly.getAttribute('points').trim().split(/\\s+/).map(q => q.split(',').map(Number));
      let worst = 0;
      for (let k = 0; k < b.length; k += 6) { const u = (b[k][0] - F.x0) / F.st * c.width / F.nx, v = (F.ny - (b[k][1] - F.y0) / F.st) * c.height / F.ny;
        worst = Math.max(worst, Math.abs(m[0] * u + m[2] * v + m[4] - pts[k][0]), Math.abs(m[1] * u + m[3] * v + m[5] - pts[k][1])); }
      const st = document.getElementById('stage'), sz = new THREE.Vector2(); GAME.R.getSize(sz);
      return { worst, n: Math.ceil(b.length / 6), aspect: GAME.cam.aspect, stage: [st.clientWidth, st.clientHeight], gl: [sz.x, sz.y] }; })()"""
    # draw calls of the place finder's mesh in one picture, and of the whole picture (a wrapper around the renderer, WORKFLOW.md §7)
    CALLS = """(() => { const R = GAME.R, o = R.renderBufferDirect; let n = 0, all = 0;
      R.renderBufferDirect = function (c, s, g, m, obj) { all++; if (obj && obj.name === 'gg-zonen') n++; return o.apply(this, arguments); };
      try { GAME.shot(); } finally { R.renderBufferDirect = o; } return { n, all }; })()"""
    PNAMES = "GAME.R.info.programs.map(p => p.name + ':' + p.cacheKey.length)"
    PROGS = "GAME.R.info.programs.length"

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gg-zonen-v2')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        st = J(REST)
        z = Z()
        # (v25-menue, lead 23.12.2026: the switch is off at first – the ground takes its colours while something is set, dragged or turned; what follows here
        # looks at them for longer, so it is switched on)
        ck('nothing before the mode: no picture, no legend, no mesh, nothing shown; the switch is off by default',
           st == {'bild': 0, 'leg': 0, 'zeiger': 0, 'mesh': 0} and not z['sichtbar'] and not z['an'] and not z['netz'], json.dumps([st, z['an']]))
        E("GGZONEN.schalte(true)")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=120000)
        E("GBAU.setKat('bauten'); GBAU.view('plan')")
        steps(8)
        st = J(REST)
        ck('the mode with nothing armed or chosen: still nothing', st['bild'] == 0 and st['mesh'] == 0 and not Z()['sichtbar'], json.dumps(st))

        # ---- a sauna armed in the plan
        t0 = time.time()
        E("GBAU.arm('sauna')")
        E("GAME.step(0.05)")
        z1 = Z()
        n = fertig()
        z = Z()
        ck('a sauna armed: its field at once (coarse), complete after a few frames; green, yellow and red cells; far fewer questions than cells',
           z1['sichtbar'] and z1['grund'] == 'arm' and n > 0 and z['fertig'] and z['typ'] == 'sauna' and z['bild'] and not z['netz']
           and z['passt'] > 50 and z['nein'] > 500 and z['fragen'] < z['zellen'] * 0.6,
           json.dumps({k: z[k] for k in ('grund', 'typ', 'zellen', 'passt', 'hinweis', 'nein', 'fragen', 'az', 'stat')}) + f' steps {n}, {round(time.time() - t0, 1)} s')
        print('reasons', z['gruende'], flush=True)
        # 1 m inside the west boundary (at the middle of its longest western stretch) and a place where the sauna fits; pending
        # animation frames first (the plan frames the garden in one) – the camera must not move between measuring and the mouse
        for _ in range(3):
            E("Promise.race([new Promise(r => requestAnimationFrame(() => r())), new Promise(r => setTimeout(r, 400))])")
        # the plan's framing of the garden, which GBAU.view('plan') leaves to an animation frame: done now, so the camera stays put
        E("GPLAN.frameGarden && GPLAN.frameGarden()")
        steps(2)
        pts = J("""(() => { const S = GPLAN.site(), g = S.boundary, F = GGZONEN.feld; let west = null;
          for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (m[0] < -6 && Math.abs(q[0] - p[0]) < L * 0.4 && (!west || L > west.L)) west = { L, m }; }
          const w = [west.m[0] + 1, west.m[1]], gr = """ + GRUEN + """;
          return { w, g: gr, lw: GBZONEN.stufe(F, w[0], w[1]), lg: gr && GBZONEN.stufe(F, gr[0], gr[1]) }; })()""")
        E("GAME.shot()")
        pw = J(f"({PIX})({pts['w'][0]}, {pts['w'][1]})")
        pgn = J(f"({PIX})({pts['g'][0]}, {pts['g'][1]})") if pts['g'] else None
        ck('the picture: red 1 m inside the west boundary, a light green where the sauna fits',
           pts['lw']['lv'] == 3 and pw['rgba'][0] > 180 and pw['rgba'][1] < 100 and pw['rgba'][3] > 70
           and pgn and pts['lg']['lv'] == 1 and pgn['rgba'][1] > pgn['rgba'][0] + 50 and 15 < pgn['rgba'][3] < 70,
           json.dumps([pts, pw['rgba'], pgn and pgn['rgba']]))
        un = J(UNTER)
        print('camera', json.dumps([pw['at'], pw['cam'], pgn and pgn['at'], pgn and pgn['cam'], un]), flush=True)
        ck('the picture lies under the plan\'s outlines: the boundary\'s corners where the plan draws them (same redraw), the canvas right below #topsvg',
           pw['shown'] == 'block' and un and un['worst'] < 1.0 and E("(() => { const c = document.querySelector('.gg-zonen-bild'), s = document.getElementById('topsvg'); return c.nextElementSibling === s; })()"),
           json.dumps(un))
        leg = J("""(() => { const el = document.getElementById('ggzonen'); return { hidden: !el || el.hidden, text: el ? el.textContent : '', n: el ? el.querySelectorAll('.gg-zonen-e').length : 0,
          sw: el ? !!el.querySelector('[data-zonen=schalter][aria-pressed=true]') : false, box: el ? el.getBoundingClientRect().toJSON() : null }; })()""")
        ck('the legend: what the colours mean, for which thing, and – without the frame – the switch',
           not leg['hidden'] and 'hier passt es' in leg['text'] and ('nicht erlaubt' in leg['text'] or 'Grenze' in leg['text']) and 'Saunahaus' in leg['text'] and leg['n'] >= 2 and leg['sw'],
           json.dumps(leg))
        # the reason at the pointer (a real mouse over the plan): what the label says, where the module found the ground under the
        # mouse, and what the adviser says there
        def maus(q, soll):
            # where the picture has the place right now (the plan frames the garden in an animation frame of its own – it may come late)
            E("GAME.shot()")
            q = J(f"({PIX})({soll[0]}, {soll[1]})")
            pg.mouse.move(q['page'][0], q['page'][1])
            steps(2)
            z = Z()
            o = z['zeigerOrt']
            a = J(f"GGZONEN.stufe('sauna', {{}}, 270, {o[0]}, {o[1]})") if o else None
            return {'text': z['zeiger'], 'ort': o, 'weg': round(((o[0] - soll[0]) ** 2 + (o[1] - soll[1]) ** 2) ** 0.5, 2) if o else None, 'berater': a and a['text']}
        mw = maus(pw, pts['w'])
        page_shot('a_plan_sauna')
        mg = maus(pgn, pts['g']) if pgn else None
        ck('the reason at the pointer, in the adviser\'s words: the boundary near it, „hier passt es“ in the green – the mouse where the picture has these places',
           mw['text'] == mw['berater'] and ('Grenze' in mw['text'] or 'Grundstück' in mw['text']) and mw['weg'] < 0.5
           and mg and mg['text'] == mg['berater'] == 'hier passt es' and mg['weg'] < 0.5, json.dumps([mw, mg], ensure_ascii=False))
        # closer: the west boundary
        E(f"GAME.P.th = 34; GAME.P.tx = {pts['w'][0] + 8}; GAME.P.ty = {pts['w'][1]}")
        steps(4)
        page_shot('b_plan_nah')
        pg.mouse.move(4, 400)

        # ---- the preview's question: one place exactly (the contract: 0 fits, 1 hint, 2 not allowed)
        sw = J(f"GGZONEN.stufe('sauna', {{}}, 270, {pts['w'][0]}, {pts['w'][1]})")
        sg = J(f"GGZONEN.stufe('sauna', {{}}, 270, {pts['g'][0]}, {pts['g'][1]})") if pts['g'] else None
        ck('one place exactly, for a preview: not allowed (2) near the boundary with the reason, fits (0) in the green',
           sw['lv'] == 2 and len(sw['text']) > 5 and sg and sg['lv'] == 0 and sg['text'] == 'hier passt es', json.dumps([sw, sg], ensure_ascii=False))

        # ---- Vogelblick: first without the place finder (what this view compiles by itself), then with the mesh
        E("GBAU.arm(null)")
        steps(3)
        E("GBAU.view('3d')")
        steps(8)
        g0 = E(f"KERN.ground({pts['w'][0] + 8}, {pts['w'][1]}) || 0")
        ORBIT = f"GAME.orbit(70, 38, 46, [{pts['w'][0] + 8}, {pts['w'][1]}, {g0} + 1])"
        E(ORBIT)
        steps(4)
        E("GAME.shot()")
        base = J("({ calls: " + CALLS + ", progs: " + PROGS + " })")
        names0 = J(PNAMES)
        print('Vogelblick without the field', json.dumps(base), flush=True)
        E("GBAU.arm('sauna')")
        n = fertig()
        E(ORBIT)
        E("GAME.shot()")
        z = Z()
        st = J(REST)
        info = J("({ calls: " + CALLS + ", progs: " + PROGS + " })")
        print('new programs', [q for q in J(PNAMES) if q not in names0], flush=True)
        ck('Vogelblick: the same picture as the texture of one mesh draped over the terrain; the plan\'s picture is hidden',
           z['netz'] and not z['bild'] and st['mesh'] == 1 and z['stat']['tris'] > 500 and z['stat']['builds'] == 1
           and E("(() => { let m; GAME.scene.traverse(o => { if (o.name === 'gg-zonen') m = o; }); return !!m && m.material.map.image === document.querySelector('.gg-zonen-bild') && m.material.transparent && !m.castShadow && m.material.polygonOffset; })()"),
           json.dumps([z['stat'], st, base, info]) + f' steps {n}')
        ck('its cost: one draw call per pass that draws the scene (the picture, and the ambient occlusion\'s depth pass above „schnell“), a small unlit shader at the first use',
           1 <= info['calls']['n'] <= 2 and info['progs'] - base['progs'] <= 2, json.dumps([base, info]))
        hz = E("""(() => { let m; GAME.scene.traverse(o => { if (o.name === 'gg-zonen') m = o; }); const p = m.geometry.attributes.position; let worst = 0;
          for (let i = 0; i < p.count; i += 7) worst = Math.max(worst, Math.abs(p.getY(i) - (KERN.ground(p.getX(i), -p.getZ(i)) || 0) - 0.05)); return worst; })()""")
        ck('the mesh follows the ground: every vertex 5 cm above it', hz < 0.01, str(hz))
        lib.shot(pg, OUT, 'c_vogel_sauna')
        # hide and show again with another thing: no further shader
        E("GBAU.arm(null)")
        steps(4)
        st = J(REST)
        zh = Z()
        ck('hide (nothing armed any more): the mesh and the picture are gone', st['mesh'] == 0 and not zh['sichtbar'] and not zh['netz'] and not zh['bild'], json.dumps(st))
        E("GBAU.arm('laube')")
        fertig()
        E(ORBIT)
        E("GAME.shot()")
        z = Z()
        progs2 = E(PROGS)
        ck('another thing: the mesh again, and no new shader after the first use',
           z['netz'] and z['typ'] == 'laube' and progs2 == info['progs'], f"programs {base['progs']} → {info['progs']} → {progs2}")
        lib.shot(pg, OUT, 'd_vogel_laube')
        gl = J(GRUEN)

        # ---- on foot
        E("GBAU.arm('sauna')")
        fertig()
        E("GBAU.view('walk')")
        steps(6)
        E(f"GAME.P.x = {pts['w'][0] + 9}; GAME.P.y = {pts['w'][1] - 6}; GAME.P.feet = KERN.ground({pts['w'][0] + 9}, {pts['w'][1] - 6}) || 0; GAME.P.yaw = 300; GAME.P.body = 300; GAME.P.pitch = -14; GAME.setView3 && GAME.setView3(false)")
        steps(10)
        time.sleep(0.4)
        steps(3)
        z = Z()
        ck('on foot: the mesh is there too', z['netz'] and z['sichtbar'] and E("GAME.P.mode") == 'walk', json.dumps([z['netz'], z['grund']]))
        lib.shot(pg, OUT, 'e_fuss_sauna')
        E("GAME.P.pitch = -32")
        steps(3)
        lib.shot(pg, OUT, 'e_fuss_sauna_boden')
        E("GBAU.arm(null)")
        steps(3)

        # ---- a thing chosen: the field for it, without itself; another planned thing is in its way; dragged: the same field
        E("GBAU.view('plan')")
        steps(6)
        gx, gy = gl if gl else pts['g']
        a = E(f"GBAU.add('laube', {gx}, {gy}, {{}})")
        fertig()
        z = Z()
        own = J(f"GBZONEN.stufe(GGZONEN.feld, {gx}, {gy})")
        ck('a thing chosen (the switch is on): where could this thing go – it is not in its own way',
           z['grund'] == 'wahl' and z['ohne'] == a and z['typ'] == 'laube' and own['lv'] == 1, json.dumps([z['grund'], z['ohne'], own], ensure_ascii=False))
        s2 = E(f"GBAU.add('schuppen', {gx}, {gy + 5}, {{}})")
        E(f"GBAU.select({a})")
        fertig()
        blk = J(f"GBZONEN.stufe(GGZONEN.feld, {gx}, {gy + 5})")
        ck('another planned thing is in the way: red there, with its name',
           Z()['ohne'] == a and blk['lv'] == 3 and 'Geräteschuppen' in ' '.join(Z()['gruende']), json.dumps(blk, ensure_ascii=False))
        page_shot('f_plan_wahl')
        E("GGZONEN.schalte(false)")
        steps(3)
        zo = Z()
        leg = J("(() => { const el = document.getElementById('ggzonen'); return { hidden: !el || el.hidden, sw: el ? !!el.querySelector('[data-zonen=schalter][aria-pressed=false]') : false, e: el ? el.querySelectorAll('.gg-zonen-e').length : -1 }; })()")
        ck('the switch off: nothing for a thing merely chosen; the switch stays to be found',
           not zo['sichtbar'] and not zo['an'] and not zo['bild'] and not leg['hidden'] and leg['sw'] and leg['e'] == 0, json.dumps([zo['sichtbar'], leg]))
        E(f"GBAU.ui.drag = {{ id: {a}, dx: 0, dy: 0, moved: true }}")
        steps(2)
        fertig()
        zd = Z()
        E("GBAU.ui.drag = null")
        steps(3)
        ck('dragged: the field for the thing although the switch is off – and gone when the drag ends',
           zd['sichtbar'] and zd['grund'] == 'zieht' and zd['ohne'] == a and not Z()['sichtbar'], json.dumps([zd['grund'], zd['ohne']]))
        # the mode's event for a drag elsewhere (Vogelblick): the same, until it ends
        E(f"KERN.emit('gbau:zieht', {{ id: {s2}, x: {gx}, y: {gy + 5}, az: 270, ende: false }})")
        steps(2)
        fertig()
        ze = Z()
        E(f"KERN.emit('gbau:zieht', {{ id: {s2}, x: {gx}, y: {gy + 5}, az: 270, ende: true }})")
        steps(3)
        ck('the event gbau:zieht: the field for that thing, gone with „ende“',
           ze['sichtbar'] and ze['grund'] == 'zieht' and ze['ohne'] == s2 and ze['typ'] == 'schuppen' and not Z()['sichtbar'], json.dumps([ze['grund'], ze['ohne'], ze['typ']]))
        E("document.querySelector('#ggzonen [data-zonen=schalter]').click()")
        steps(3)
        fertig()
        saved = E("localStorage.getItem('pav-gg-zonen-v2')")
        ck('the switch by a click: on again, the field is back, remembered', Z()['sichtbar'] and Z()['an'] and saved and json.loads(saved) == {'v': 1, 'an': True}, str(saved))

        # ---- by hand: any thing, an item, nothing
        E("GBAU.select(0)")
        steps(3)
        h1 = E("GGZONEN.zeige('hochbeet')")
        fertig()
        zh = Z()
        h2 = E(f"GGZONEN.zeige({s2})")
        fertig()
        zi = Z()
        h3 = E("GGZONEN.zeige('gibt-es-nicht')")
        E("GGZONEN.zeige(null)")
        steps(3)
        ck('by hand: a type, an item, nothing', h1 and zh['typ'] == 'hochbeet' and zh['grund'] == 'hand' and h2 and zi['typ'] == 'schuppen' and zi['ohne'] == s2 and not h3 and not Z()['sichtbar'],
           json.dumps([zh['typ'], zi['typ'], zi['ohne'], h3]))

        # ---- every program within the textures a GPU must allow
        ok, r = lib.check_gl(pg, 16)
        ck('shader programs: at most 16 textures each, none broken', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'maxVert')}))

        # ---- „Beenden“
        E(f"GBAU.select({a})")
        fertig()
        E("GBAU.view('3d')")
        steps(4)
        E("GAME.shot()")
        before = J(REST)
        E("GBAU.exit()")
        steps(4)
        st = J(REST)
        z = Z()
        ck('„Beenden“: everything of the place finder is gone – picture, legend, pointer label, mesh',
           before['mesh'] == 1 and st == {'bild': 0, 'leg': 0, 'zeiger': 0, 'mesh': 0} and not z['sichtbar'] and not z['netz'], json.dumps([before, st]))
        E("GBAU.enter(); GBAU.setKat('bauten'); GBAU.view('plan')")
        steps(6)
        E("GBAU.arm('sauna')")
        n2 = fertig()
        ck('the mode again: the field is worked out anew and shown', n2 >= 1 and Z()['bild'] and Z()['fertig'], f'steps {n2}')
        E("GBAU.arm(null); GBAU.exit()")
        steps(3)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gg-zonen-v2')")
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
    ck.errors(errs)
ck.done()

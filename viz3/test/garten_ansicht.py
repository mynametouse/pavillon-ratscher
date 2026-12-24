# feat/garten-ansicht: Plan · Vogelblick · Zu Fuß as one picture at three heights (gg/gg_ansicht.js, GGANSICHT). Nothing before the garden
# mode starts; a short flight instead of a cut between the views (pictures in mid-flight), the end as after a direct jump; Tab and
# Shift+Tab; input waits during a flight; „hier stehen“ (never in a building or the brook; a real double click in the plan and in the
# Vogelblick); the small plan on foot and its click; the Vogelblick from the side with the freest view, the wheel towards the pointer, the
# right button moves the view; Vorher | Nachher; reduced motion cuts; everything gone after „Beenden“.
# Pictures in out/garten_ansicht/ (*.png the page with its UI, *.jpg the 3D picture).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9076 --serve garten_ansicht
#   sections: garten_ansicht:only=flug+tab+hier+mini+vogel+vorher+ruhig   (start and ende always run); noshots=1 without pictures
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = dict(a.split('=', 1) for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if '=' in a)
ONLY = set(ARG['only'].split('+')) if ARG.get('only') else None
SHOTS = ARG.get('noshots') != '1'
OUT = lib.out('garten_ansicht')
ck = lib.Checks('garten_ansicht')
want = lambda s: ONLY is None or s in ONLY

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def shot(name):
        # the 3D picture alone (read back from the canvas); a picture that fails never fails a check
        if not SHOTS:
            return
        try:
            lib.shot(pg, OUT, name)
        except Exception as ex:
            print('shot failed', name, repr(ex)[:160], flush=True)

    def page_shot(name):
        # the page with its UI – optional: lib.page_shot gives up after two misses and never fails a check
        if SHOTS:
            steps(2)
            lib.page_shot(pg, OUT, name)

    def land(maxn=60):
        """Step until the flight is over; returns the number of steps of 0.05 s it took."""
        n = 0
        while E("GGANSICHT.fliegt") and n < maxn:
            steps(1)
            n += 1
        steps(2)
        return n

    def settle(n=40):
        steps(n)

    def section(name, fn):
        if not want(name):
            return
        try:
            fn()
        except Exception as ex:
            ck('section ran: ' + name, False, repr(ex)[:500])

    E("""window.TA = {
      cam() { const c = GAME.cam; return { p: [c.position.x, -c.position.z, c.position.y], q: [c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w], fov: c.fov }; },
      P() { const P = GAME.P; return { mode: P.mode, x: P.x, y: P.y, feet: P.feet, yaw: P.yaw, pitch: P.pitch, tx: P.tx, ty: P.ty, th: P.th, tgt: P.tgt.slice(), r: P.r, az: P.az, el: P.el }; },
      // the camera as the view's code sets it now (a flight included), then its values
      now() { SITEPLAN.ground({ clientX: 5, clientY: 5 }); GAME.cam.updateMatrixWorld(); return TA.cam(); },
      // where a site point is on the page; the point of the plane z = 0 under a pixel of the page
      scr(x, y, z = 0) { TA.now(); const v = new THREE.Vector3(x, z, -y).project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; },
      gnd(px, py) { return SITEPLAN.ground({ clientX: px, clientY: py }); },
      it: id => GBAU.state.items.find(q => q.id === id),
      gcol: () => GAME.COL.filter(c => c[6] === 'gbau').map(c => [c[0], c[1], c[2], c[3], c[4], c[5]].map(v => +v.toFixed(3))),
      doors: () => Object.keys(DOORS).filter(k => k.startsWith('gbau:')).sort(),
      mats: () => [...GB3D.LIVE.values()].map(L => L.group.matrixWorld.elements.map(v => +v.toFixed(4)).join()).join('|'),
      inFoot(x, y) { const G = GGANSICHT.rein; return GPLAN.site().buildings.some(b => G.inPoly(x, y, b.foot) || G.polyAbstand(x, y, b.foot) < 0.4); },
    }; 0""")
    dist = lambda a, b: math.sqrt(sum((a[i] - b[i]) ** 2 for i in range(len(a))))
    same_cam = lambda a, b, e=1e-4: dist(a['p'], b['p']) < e and min(dist(a['q'], b['q']), dist(a['q'], [-v for v in b['q']])) < e and abs(a['fov'] - b['fov']) < e
    # what makes a view: the plan its centre and zoom, the Vogelblick its target and side, on foot the walker
    KEYS = {'top': ('mode', 'tx', 'ty', 'th'), 'orbit': ('mode', 'tgt', 'r', 'az', 'el'), 'walk': ('mode', 'x', 'y', 'yaw', 'pitch')}
    same_view = lambda a, b: a['mode'] == b['mode'] and all(json.dumps(a[k]) == json.dumps(b[k]) for k in KEYS[a['mode']])

    # ---------------- nothing before the mode ----------------
    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        st = J("({ api: !!window.GGANSICHT, an: GGANSICHT.an, tick: KERN.ticks().includes('gg/gg_ansicht'), mini: !!document.getElementById('gg-ansicht-mini'), fl: GGANSICHT.fliegt, flag: document.body.dataset.ggFlug || '', vor: GGANSICHT.vorherAn })")
        ck('nothing before the garden mode: no per-frame callback, no small plan, no flight, no „Vorher“',
           st['api'] and not st['an'] and not st['tick'] and not st['mini'] and not st['fl'] and not st['flag'] and not st['vor'], json.dumps(st))
        tgt0 = J("GAME.P.tgt")
        progs0 = E("(GAME.R.info.programs || []).length")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        E("GBAU.setKat('bauten'); GBAU.view('plan')")
        steps(6)
        pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=90000)
        steps(4)
        st = J("({ an: GGANSICHT.an, tick: KERN.ticks().includes('gg/gg_ansicht'), mini: !!document.getElementById('gg-ansicht-mini'), hidden: document.getElementById('gg-ansicht-mini').hidden, mode: GAME.P.mode })")
        ck('the mode started: the views are served (callback, the small plan waits for „Zu Fuß“)', st['an'] and st['tick'] and st['mini'] and st['hidden'] and st['mode'] == 'top', json.dumps(st))
        # what is planned: a porch hut in the south-west, a sauna behind the apple tree, a meadow with a pond, two fruit trees
        LAU = E("GBAU.add('laube-veranda', -6.0, -24, { az: 180 })")
        SAU = E("GBAU.add('sauna', 2.4, -19, { az: 270 })")
        E("GBAU.addGroup('naturgarten', -4.8, -8, 0)")
        pl = J("GPLAN.data.db.list.map(p => p.id)")
        ap = [p for p in pl if p.startswith('apfel')]
        if ap:
            E(f"GPLAN.add('{ap[0]}', -5.5, 9); GPLAN.add('{ap[-1]}', 10.5, -8.5)")
        E("GPLAN.setAge(10); GPLAN.setShow(true); GBAU.select(0); GBAU.ui.focus = null")
        steps(8)
        time.sleep(0.6)
        steps(4)
        N = E("GBAU.state.items.length")
        F1 = J("GGANSICHT.platz(3, -13)")
        F2 = J("GGANSICHT.platz(-1, -28)")
        FX, FY = F1['x'], F1['y']
        print('planned', N, 'plants', E("GPLAN.state.items.length"), 'free places', json.dumps([F1, F2]), flush=True)
        ck('free places for the checks were found near (3, −13) and (−1, −28)', F1['ok'] and F2['ok'] and F1['d'] < 3 and F2['d'] < 3, json.dumps([F1, F2]))

        def panel(show):
            # the old panel covers a third of the picture: out of the way for the checks with the real mouse
            E("(() => { const p = document.getElementById('gbau'); if (p) p.style.display = %s; })()" % ("''" if show else "'none'"))
    except Exception as ex:
        ck('section ran: start', False, repr(ex)[:500])
        ck.errors(errs)
        ck.done()

    # ---------------- the flight, and its end as after a direct jump ----------------
    def flug():
        # the plan with the whole garden
        E("GGANSICHT.geh('plan', { sofort: true, ganz: true })")
        steps(3)
        c_plan = J("TA.now()")
        P0 = J("TA.P()")
        ck('the plan shows the whole garden (straight down, long axis sideways)', P0['mode'] == 'top' and P0['th'] > 85 and abs(c_plan['p'][0] - P0['tx']) < 1e-6 and c_plan['p'][2] > 150, json.dumps(P0))
        # the long garden (north-south) lies wide on the landscape screen, not tall
        bw = J("(() => { const xs = window.SITE.garden.map(p => p[0]), ys = window.SITE.garden.map(p => p[1]); const a = TA.scr(Math.min(...xs), Math.min(...ys)), b = TA.scr(Math.max(...xs), Math.max(...ys)); return [Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])]; })()")
        ck('the plan shows the long garden sideways (wide, not tall)', bw[0] > 1.5 * bw[1], json.dumps(bw))
        # the rotated plan puts north on the right: the arrow of the scale bar says so
        nt = J("document.querySelector('#topscale b').textContent")
        ck('the north hint of the scale says „N →“ (north lies right in the rotated plan)', nt == 'N →', nt)
        page_shot('a_plan')
        # the direct jump to the Vogelblick as the reference
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        ref = J("({ cam: TA.now(), P: TA.P(), fl: GGANSICHT.fliegt })")
        ck('a cut on request: the Vogelblick at once, the whole garden', not ref['fl'] and ref['P']['mode'] == 'orbit' and ref['P']['r'] >= 60, json.dumps(ref['P']))
        nt2 = J("document.querySelector('#topscale b').textContent")
        ck('after leaving the plan the north hint is back to „N ↑“', nt2 == 'N ↑', nt2)
        E("GGANSICHT.geh('plan', { sofort: true, ganz: true })")
        steps(3)
        back = J("TA.now()")
        ck('back in the same plan', same_cam(back, c_plan), '')
        # now the flight
        n0 = E("GGANSICHT.S.n.flug")
        E("GGANSICHT.geh('vogel')")
        st = J("({ fl: GGANSICHT.fliegt, mode: GAME.P.mode, flag: document.body.dataset.ggFlug, T: GGANSICHT.S.fl && GGANSICHT.S.fl.T, n: GGANSICHT.S.n.flug, svg: getComputedStyle(document.getElementById('topsvg')).opacity })")
        first = J("TA.now()")
        ck('plan → Vogelblick starts a flight of about 0.6 s; the view is the Vogelblick at once, the camera still the plan\'s',
           st['fl'] and st['mode'] == 'orbit' and st['flag'] == '1' and st['n'] == n0 + 1 and 0.4 <= st['T'] <= 0.9 and same_cam(first, c_plan, 1e-3), json.dumps(st))
        hs, k = [first['p'][2]], 0
        while E("GGANSICHT.fliegt") and k < 40:
            steps(1)
            k += 1
            c = J("TA.now()")
            hs.append(c['p'][2])
            if k in (4, 8):
                shot('b_flug_plan_vogel_%d' % (k // 4))
        steps(2)
        end = J("({ cam: TA.now(), P: TA.P(), flag: document.body.dataset.ggFlug || '' })")
        mono = all(hs[i + 1] <= hs[i] + 1e-6 for i in range(len(hs) - 1))
        ck('in mid-flight the camera is between both views and only sinks; it lands after %.2f s' % (k * 0.05),
           mono and 8 <= k <= 18 and hs[3] < hs[0] - 5 and hs[3] > end['cam']['p'][2] + 5, json.dumps([round(h, 1) for h in hs]))
        ck('the flight ends exactly where the direct jump ends (camera and view)', same_cam(end['cam'], ref['cam']) and same_view(end['P'], ref['P']) and end['flag'] == '', json.dumps([end['P'], ref['P']]))
        page_shot('c_vogel')
        # Vogelblick → on foot at a place, compared with the jump
        E(f"GGANSICHT.geh('fuss', {{ x: {FX}, y: {FY}, yaw: 200, sofort: true }})")
        settle()
        ref = J("({ cam: TA.now(), P: TA.P() })")
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        E(f"GGANSICHT.geh('fuss', {{ x: {FX}, y: {FY}, yaw: 200 }})")
        k = 0
        zs = [J("TA.now()")['p'][2]]
        while E("GGANSICHT.fliegt") and k < 40:
            steps(1)
            k += 1
            zs.append(J("TA.now()")['p'][2])
            if k in (4, 8):
                shot('d_flug_vogel_fuss_%d' % (k // 4))
        settle()
        end = J("({ cam: TA.now(), P: TA.P() })")
        ck('Vogelblick → on foot: a flight down to the figure (%.2f s), ending as the jump' % (k * 0.05),
           k >= 8 and zs[0] > 8 and all(zs[i + 1] <= zs[i] + 1e-6 for i in range(len(zs) - 1))
           and abs(end['P']['x'] - FX) < 0.05 and abs(end['P']['y'] - FY) < 0.05 and end['P']['mode'] == 'walk', json.dumps({'z': [round(z, 1) for z in zs], 'P': end['P']}))
        ck('… and the camera behind the figure is the same as after the jump', same_cam(end['cam'], ref['cam'], 2e-3), json.dumps([end['cam'], ref['cam']]))
        page_shot('e_fuss')
        # on foot → plan: over the walker
        E("GGANSICHT.geh('plan')")
        k = 0
        mid = None
        while E("GGANSICHT.fliegt") and k < 40:
            steps(1)
            k += 1
            if k == 5:
                mid = J("TA.now()")
                shot('f_flug_fuss_plan_1')
            if k == 9:
                shot('f_flug_fuss_plan_2')
        steps(2)
        end = J("({ cam: TA.now(), P: TA.P() })")
        ck('on foot → plan: the plan lifts off over the walker (its centre is the walker, near enough to see what is around)',
           end['P']['mode'] == 'top' and abs(end['P']['tx'] - FX) < 0.05 and abs(end['P']['ty'] - FY) < 0.05 and 30 <= end['P']['th'] <= 64 and k >= 8, json.dumps(end['P']))
        if mid:
            off = math.hypot(mid['p'][0] - FX, mid['p'][1] - FY)
            ck('lifting off, the camera rises over the walker instead of swinging out', off < 6 and mid['p'][2] > 3, '%.1f m beside the walker at %.1f m height' % (off, mid['p'][2]))
        time.sleep(0.5)
        mk = J("({ n: document.querySelectorAll('#topsvg .gg-ansicht-ich').length, op: getComputedStyle(document.getElementById('topsvg')).opacity })")
        ck('the plan shows where the walker stands', mk['n'] == 1 and float(mk['op']) > 0.9, json.dumps(mk))
        page_shot('g_plan_ueber_figur')

    section('flug', flug)

    # ---------------- Tab, Shift+Tab, input waits ----------------
    def tab():
        E(f"GBAU.select(0); GGANSICHT.geh('fuss', {{ x: {FX}, y: {FY}, yaw: 200, sofort: true }})")
        settle(20)
        seq = []
        for i in range(3):
            pg.keyboard.press('Tab')
            seq.append(E("GAME.P.mode") + ('*' if E("GGANSICHT.fliegt") else ''))
            land()
        ck('Tab goes on foot → plan → Vogelblick → on foot, each time with a flight', seq == ['top*', 'orbit*', 'walk*'], json.dumps(seq))
        Pn = J("TA.P()")
        ck('nothing chosen and the view not moved: back on foot one stands where one stood, looking as before',
           abs(Pn['x'] - FX) < 0.05 and abs(Pn['y'] - FY) < 0.05 and abs(Pn['yaw'] - 200) < 0.5, json.dumps(Pn))
        pg.keyboard.press('Shift+Tab')
        m1 = E("GAME.P.mode")
        land()
        pg.keyboard.press('Shift+Tab')
        m2 = E("GAME.P.mode")
        # a second Tab during the flight: on to the next view from where the camera is
        pg.keyboard.press('Tab')
        steps(2)
        pg.keyboard.press('Tab')
        m3 = J("({ mode: GAME.P.mode, fl: GGANSICHT.fliegt })")
        land()
        ck('Shift+Tab goes back (on foot → Vogelblick → plan); Tab during a flight flies on to the next view',
           m1 == 'orbit' and m2 == 'top' and m3['mode'] == 'walk' and m3['fl'], json.dumps([m1, m2, m3]))
        # the plan as it was left: moved and zoomed, to the Vogelblick and back
        E("GBAU.select(0); GGANSICHT.geh('plan', { sofort: true, x: -3, y: -20 })")
        steps(3)
        E("GAME.P.th = 37; GAME.P.tx = -3.4; GAME.P.ty = -19.2")
        steps(2)
        pg.keyboard.press('Tab')
        land()
        v = J("TA.P()")
        pg.keyboard.press('Shift+Tab')
        land()
        p2 = J("TA.P()")
        ck('the Vogelblick shows what the plan showed; back, the plan is exactly as it was left',
           v['mode'] == 'orbit' and abs(v['tgt'][0] + 3.4) < 1e-6 and abs(v['tgt'][1] + 19.2) < 1e-6 and abs(v['r'] - 37 * 0.6) < 1e-6
           and p2['mode'] == 'top' and abs(p2['th'] - 37) < 1e-9 and abs(p2['tx'] + 3.4) < 1e-9 and abs(p2['ty'] + 19.2) < 1e-9, json.dumps([v['tgt'], v['r'], p2['tx'], p2['ty'], p2['th']]))
        # input waits: the wheel during a flight changes nothing
        E("GGANSICHT.geh('plan', { sofort: true, ganz: true })")
        steps(3)
        E("GGANSICHT.geh('vogel')")
        steps(2)
        r0 = E("GAME.P.r")
        pg.mouse.move(520, 380)
        pg.mouse.wheel(0, -400)
        time.sleep(0.2)
        r1 = J("({ r: GAME.P.r, fl: GGANSICHT.fliegt, th: GAME.P.th })")
        land()
        ck('input waits while the flight lasts (the wheel does nothing)', r1['fl'] and abs(r1['r'] - r0) < 1e-9, json.dumps(r1))
        # a click during a flight ends it at once and acts in the view it was going to (a tap in the plan reaches the plan)
        E("GBAU.select(0); GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        E("GGANSICHT.geh('plan')")
        steps(2)
        fl0 = E("GGANSICHT.fliegt")
        pg.mouse.click(520, 380)
        time.sleep(0.2)
        c1 = J("({ fl: GGANSICHT.fliegt, cam: TA.now(), P: TA.P() })")
        h = c1['P']['th'] / (2 * math.tan(math.radians(15)))
        ck('a click during a flight ends it at once: the camera is the plan\'s',
           fl0 and not c1['fl'] and c1['P']['mode'] == 'top' and abs(c1['cam']['p'][0] - c1['P']['tx']) < 1e-6 and abs(c1['cam']['p'][1] - c1['P']['ty']) < 1e-6 and c1['cam']['p'][2] >= h - 1e-6, json.dumps(c1))
        # a text field keeps its Tab
        E("(() => { const i = document.createElement('input'); i.id = 'ggtest-in'; document.body.appendChild(i); i.focus(); })()")
        m0 = E("GAME.P.mode")
        pg.keyboard.press('Tab')
        m1 = J("({ mode: GAME.P.mode, fl: GGANSICHT.fliegt })")
        E("document.getElementById('ggtest-in').remove()")
        ck('while typing in a field Tab stays the field\'s', m1['mode'] == m0 and not m1['fl'], json.dumps(m1))

    section('tab', tab)

    # ---------------- „hier stehen“ ----------------
    def hier():
        panel(False)
        E("GBAU.select(0); GGANSICHT.geh('plan', { sofort: true, ganz: true })")
        steps(3)
        Pp = J("TA.P()")
        # a free place
        E(f"GGANSICHT.hier({F2['x']}, {F2['y']})")
        land()
        settle(10)
        Pn = J("TA.P()")
        wy = (math.degrees(math.atan2(Pp['tx'] - F2['x'], Pp['ty'] - F2['y'])) + 360) % 360
        ck('„hier stehen“ puts the walker on a free spot exactly, looking towards the middle of the plan',
           Pn['mode'] == 'walk' and abs(Pn['x'] - F2['x']) < 0.05 and abs(Pn['y'] - F2['y']) < 0.05 and abs((Pn['yaw'] - wy + 180) % 360 - 180) < 1, json.dumps([Pn, wy]))
        # the middle of the bungalow, the middle of the pavilion, the brook, a planned hut
        res = {}
        bu = J("(() => { const b = GPLAN.site().buildings.find(q => q.key === 'bungalow').foot; return [b.reduce((a, p) => a + p[0], 0) / b.length, b.reduce((a, p) => a + p[1], 0) / b.length]; })()")
        br = J("(() => { for (let y = 20; y < 45; y += 0.25) if (STREAM.inWater(2.8 + 6, y)) return [8.8, y]; return null; })()")
        lau = J(f"[TA.it({LAU}).x, TA.it({LAU}).y]")
        for name, p in (('bungalow', bu), ('pavillon', [2.5, 2]), ('bach', br), ('laube', lau)):
            if not p:
                continue
            E("GGANSICHT.geh('plan', { sofort: true, ganz: true })")
            steps(2)
            E(f"GGANSICHT.hier({p[0]}, {p[1]}, {{ sofort: true }})")
            settle(12)
            res[name] = J(f"""(() => {{ const P = GAME.P, L = [...GB3D.LIVE.values()].some(l => l.B.facts.geschlossen && GBREGELN.inP([P.x, P.y], GBREGELN.corners(l.it, GBREGELN.wallRect(l.B))));
              return {{ x: +P.x.toFixed(2), y: +P.y.toFixed(2), moved: +Math.hypot(P.x - {p[0]}, P.y - {p[1]}).toFixed(2), foot: TA.inFoot(P.x, P.y), ditch: STREAM.inDitch(P.x, P.y, 0.2) && !STREAM.onBridge(P.x, P.y), planned: L, feet: +P.feet.toFixed(2), g: +KERN.ground(P.x, P.y).toFixed(2) }}; }})()""")
        ok = all(not r['foot'] and not r['ditch'] and not r['planned'] and 0.3 < r['moved'] < 9 and abs(r['feet'] - r['g']) < 0.35 for r in res.values())
        ck('never inside a building or the water: the nearest free spot beside the bungalow, the pavilion, the brook, a planned hut', ok and len(res) >= 3, json.dumps(res))
        # the walker can walk on from there (not stuck in a collider)
        w0 = J("TA.P()")
        E("GAME.step(1.0, 1)")
        w1 = J("TA.P()")
        E("GAME.step(1.0, -1)")
        w2 = J("TA.P()")
        way = max(math.hypot(w1['x'] - w0['x'], w1['y'] - w0['y']), math.hypot(w2['x'] - w1['x'], w2['y'] - w1['y']))
        ck('from there one walks on (not caught in a wall)', way > 0.8, '%.2f m in a second' % way)
        # a real double click in the plan
        E("GGANSICHT.geh('plan', { sofort: true, ganz: true })")
        steps(4)
        E("GBAU.select(%d)" % SAU)
        steps(2)
        px = J("TA.scr(-3, -31)")
        g = J(f"TA.gnd({px[0]}, {px[1]})")
        w = J(f"GGANSICHT.platz({g[0]}, {g[1]})")
        pg.mouse.dblclick(px[0], px[1])
        time.sleep(0.3)
        st = J("({ fl: GGANSICHT.fliegt, mode: GAME.P.mode, sel: GBAU.ui.sel })")
        land()
        settle(10)
        Pn = J("TA.P()")
        sa = J(f"[TA.it({SAU}).x, TA.it({SAU}).y]")
        want_yaw = (math.degrees(math.atan2(sa[0] - Pn['x'], sa[1] - Pn['y'])) + 360) % 360
        dy = abs((Pn['yaw'] - want_yaw + 180) % 360 - 180)
        ck('a double click on the ground in the plan: the flight down to that spot, looking at what was chosen (it stays chosen)',
           st['fl'] and st['mode'] == 'walk' and math.hypot(Pn['x'] - w['x'], Pn['y'] - w['y']) < 0.45 and math.hypot(g[0] + 3, g[1] + 31) < 0.5 and w['d'] < 2 and dy < 2 and st['sel'] == SAU, json.dumps({'st': st, 'P': Pn, 'want': want_yaw, 'g': g, 'w': w}))
        page_shot('h_hier_stehen')
        # a double click in the Vogelblick: on the ground → there, looking the way the camera looked; on a thing → close to it
        E("GBAU.select(0); GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(4)
        cam_h = E("(GAME.P.az + 180) % 360")
        px = J("TA.scr(-5, 3)")
        g = J(f"TA.gnd({px[0]}, {px[1]})")
        w = J(f"GGANSICHT.platz({g[0]}, {g[1]})")
        pg.mouse.dblclick(px[0], px[1])
        time.sleep(0.3)
        st = J("({ fl: GGANSICHT.fliegt, mode: GAME.P.mode })")
        land()
        settle(10)
        Pn = J("TA.P()")
        ck('a double click on the ground in the Vogelblick: the walker stands there, looking the way the camera looked',
           st['fl'] and st['mode'] == 'walk' and math.hypot(Pn['x'] - w['x'], Pn['y'] - w['y']) < 0.4 and w['d'] < 2 and abs((Pn['yaw'] - cam_h + 180) % 360 - 180) < 1, json.dumps({'P': Pn, 'g': g, 'w': w, 'h': cam_h, 'px': px}))
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(4)
        lp = J(f"TA.scr(TA.it({LAU}).x, TA.it({LAU}).y, 1.6)")
        pg.mouse.dblclick(lp[0], lp[1])
        time.sleep(0.3)
        st = J("({ fl: GGANSICHT.fliegt, mode: GAME.P.mode, sel: GBAU.ui.sel })")
        land()
        Pn = J("TA.P()")
        ck('a double click on a planned thing in the Vogelblick: it is chosen and the view goes close to it',
           st['mode'] == 'orbit' and st['sel'] == LAU and Pn['r'] < 16 and math.hypot(Pn['tgt'][0] - lau[0], Pn['tgt'][1] - lau[1]) < 0.2, json.dumps({'st': st, 'P': Pn}))
        page_shot('i_vogel_nah')
        E("GBAU.select(0)")
        panel(True)

    section('hier', hier)

    # ---------------- the small plan on foot ----------------
    def mini():
        E("GBAU.select(0); GGANSICHT.geh('plan', { sofort: true, ganz: true })")
        steps(3)
        h_plan = E("document.getElementById('gg-ansicht-mini').hidden")
        E("GGANSICHT.geh('fuss', { x: -2, y: -15, yaw: 200 })")
        steps(2)
        h_fly = E("document.getElementById('gg-ansicht-mini').hidden")
        land()
        settle(10)
        st = J("""(() => { const el = document.getElementById('gg-ansicht-mini'), r = el.getBoundingClientRect(), s = el.querySelector('svg').getBoundingClientRect(), m = GGANSICHT.mini(), q = c => el.querySelectorAll('.gg-ansicht-m-' + c).length,
          ich = el.querySelector('.gg-ansicht-m-ich');
          return { hidden: el.hidden, box: [r.left, r.top, r.width, r.height].map(Math.round), svg: [s.width, s.height].map(Math.round), garten: q('garten'), haus: q('haus'), bau: q('bau'), fl: q('flaeche') + q('teich'), pfl: q('pflanze'), bach: q('bach'),
            ich: [+ich.getAttribute('cx'), +ich.getAttribute('cy')], want: m.ich, kegel: el.querySelector('.gg-ansicht-m-kegel').getAttribute('points').split(' ').length, n: m.gezeichnet, label: el.querySelector('button').textContent }; })()""")
        ck('the small plan is shown on foot only (not in the plan, not during the flight)', h_plan and h_fly and not st['hidden'], json.dumps([h_plan, h_fly, st['hidden']]))
        # (natur-menue, 23.12.2026: smaller on purpose, so that one sees the garden – 126 px wide, 104 in a low window; it was 150 × 262)
        ck('it is an upright picture of about 126 × 220 px at the top left: boundary, the buildings of today, what is planned, the brook',
           st['svg'] in ([126, 220], [104, 182]) and st['box'][0] < 40 and st['box'][1] < 220 and st['garten'] == 1 and st['haus'] >= 8 and st['bau'] >= 2 and st['fl'] >= 2 and st['pfl'] >= 1 and st['bach'] == 1, json.dumps(st))
        ck('the walker stands in it where it stands in the garden, with its cone of view', dist(st['ich'], st['want']) < 0.6 and st['kegel'] == 3 and 0 < st['ich'][0] < 150 and 0 < st['ich'][1] < 262, json.dumps([st['ich'], st['want']]))
        page_shot('j_mini_fuss')
        # drawn only when something changed, the walker's dot follows
        n0 = st['n']
        steps(20)
        n1 = E("GGANSICHT.mini().gezeichnet")
        E("GAME.step(1.5, 1)")
        steps(8)
        ich2 = J("(() => { const i = document.querySelector('#gg-ansicht-mini .gg-ansicht-m-ich'); return [+i.getAttribute('cx'), +i.getAttribute('cy'), GGANSICHT.mini().gezeichnet, ...GGANSICHT.mini().ich]; })()")
        t = E("GBAU.add('gartenbank', -1, -6, {})")
        steps(10)
        n3 = J("({ n: GGANSICHT.mini().gezeichnet, bau: document.querySelectorAll('#gg-ansicht-mini .gg-ansicht-m-bau').length })")
        E(f"GBAU.remove({t}); GBAU.select(0)")
        steps(8)
        ck('it is drawn anew only when something changed: not while standing, not for walking (the dot moves), once for a new thing',
           n1 == n0 and ich2[2] == n0 and dist(ich2[:2], st['ich']) > 1.5 and dist(ich2[:2], ich2[3:5]) < 0.8 and n3['n'] == n0 + 1 and n3['bau'] == st['bau'] + 1, json.dumps([n0, n1, ich2, n3]))
        # a click in it: the walker goes there
        # (natur-menue: the small plan is drawn smaller than its own units)
        r = J("(() => { const q = document.querySelector('#gg-ansicht-mini svg'), s = q.getBoundingClientRect(), k = s.width / q.viewBox.baseVal.width, p = GGANSICHT.mini().zu(4, 14); return [s.left + p[0] * k, s.top + p[1] * k]; })()")
        pg.mouse.click(r[0], r[1])
        time.sleep(0.2)
        fl = E("GGANSICHT.fliegt")
        zs = []
        k = 0
        while E("GGANSICHT.fliegt") and k < 40:
            steps(1)
            k += 1
            zs.append(J("TA.now()")['p'][2])
            if k == 6:
                shot('k_flug_fuss_fuss')
        settle(12)
        Pn = J("TA.P()")
        ck('a click in the small plan: a hop to that place (the nearest free spot), still on foot',
           fl and Pn['mode'] == 'walk' and math.hypot(Pn['x'] - 4, Pn['y'] - 14) < 1.6 and max(zs) > 5, json.dumps({'P': Pn, 'top': round(max(zs), 1) if zs else None}))
        # its foot leads to the plan
        pg.click('#gg-ansicht-mini button')
        m = E("GAME.P.mode")
        land()
        ck('„Plan“ under it leads to the plan', m == 'top', m)

    section('mini', mini)

    # ---------------- the Vogelblick ----------------
    def vogel():
        panel(False)
        E("GBAU.select(0); GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        # the sauna stands behind the apple tree: the usual side looks into its crown
        R = J(f"GGANSICHT.richtung({{ art: 'bau', id: {SAU} }}, 9)")
        usual = R['liste'][0]
        ck('the usual side of the sauna (front, 28° from the side) is hidden by the apple tree; another side is chosen that shows more',
           usual['frei'] < 0.75 and R['frei'] > usual['frei'] + 0.2 and not (R['az'] == usual['az'] and R['el'] == usual['el']), json.dumps({'usual': usual, 'chosen': [R['az'], R['el'], R['frei']]}))
        g = E(f"KERN.ground(TA.it({SAU}).x, TA.it({SAU}).y)")
        E(f"GAME.orbit({usual['az']}, {usual['el']}, 9, [TA.it({SAU}).x, TA.it({SAU}).y, {g} + 1.2])")
        steps(2)
        shot('l_vogel_sauna_gewohnt')
        E(f"GBAU.select({SAU}); GGANSICHT.geh('vogel')")
        land()
        Pn = J("TA.P()")
        ck('choosing the thing and going to the Vogelblick takes that side', abs(Pn['az'] - R['az']) < 1e-6 and abs(Pn['el'] - R['el']) < 1e-6 and abs(Pn['r'] - 9) < 0.01, json.dumps(Pn))
        shot('m_vogel_sauna_frei')
        # a thing in the open keeps the usual side
        R2 = J(f"GGANSICHT.richtung({{ art: 'bau', id: {LAU} }}, 9)")
        print('laube', json.dumps({'chosen': [R2['az'], R2['el'], R2['frei']], 'liste': R2['liste'][:5]}), flush=True)
        # the wheel zooms towards the pointer: the ground under the pointer stays
        E("GBAU.select(0); GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        px = [560, 420]
        g0 = J(f"TA.gnd({px[0]}, {px[1]})")
        r0 = E("GAME.P.r")
        pg.mouse.move(px[0], px[1])
        pg.mouse.wheel(0, -500)
        time.sleep(0.25)
        g1 = J(f"TA.gnd({px[0]}, {px[1]})")
        Pn = J("TA.P()")
        ck('the wheel zooms towards the pointer: closer, and the ground under the pointer stays under it',
           Pn['r'] < r0 * 0.7 and dist(g0, g1) < 0.5, json.dumps({'r': [r0, Pn['r']], 'g': [g0, g1]}))
        for _ in range(8):
            pg.mouse.wheel(0, -800)
        time.sleep(0.2)
        c = J("TA.now()")
        Pn = J("TA.P()")
        ck('never under the ground, never closer than four metres', Pn['r'] >= 4 - 1e-9 and c['p'][2] > E(f"KERN.ground({c['p'][0]}, {c['p'][1]})") + 0.3 and Pn['tgt'][2] >= E(f"KERN.ground({Pn['tgt'][0]}, {Pn['tgt'][1]})") + 0.29, json.dumps(Pn))
        # the right button moves the view, the left one turns it
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        P0 = J("TA.P()")
        a = [500, 420]
        ga = J(f"TA.gnd({a[0]}, {a[1]})")
        pg.mouse.move(a[0], a[1])
        pg.mouse.down(button='right')
        pg.mouse.move(a[0] + 60, a[1] + 30, steps=4)
        pg.mouse.move(a[0] + 140, a[1] + 60, steps=4)
        pg.mouse.up(button='right')
        time.sleep(0.2)
        P1 = J("TA.P()")
        gb = J(f"TA.gnd({a[0] + 140}, {a[1] + 60})")
        ck('the right button moves the view: the ground follows the pointer, nothing turns',
           dist(P1['tgt'][:2], P0['tgt'][:2]) > 3 and abs(P1['az'] - P0['az']) < 1e-9 and abs(P1['el'] - P0['el']) < 1e-9 and dist(ga, gb) < 0.6, json.dumps({'tgt': [P0['tgt'], P1['tgt']], 'g': [ga, gb]}))
        pg.mouse.move(a[0], a[1])
        pg.mouse.down()
        pg.mouse.move(a[0] + 120, a[1] + 10, steps=5)
        pg.mouse.up()
        time.sleep(0.2)
        P2 = J("TA.P()")
        steps(2)
        ck('the left button turns it round its target as before; that side is kept for the next time',
           abs(P2['az'] - P1['az']) > 5 and dist(P2['tgt'], P1['tgt']) < 1e-9 and E("!!GGANSICHT.S.eigen"), json.dumps([P1['az'], P2['az'], J("GGANSICHT.S.eigen")]))
        E("GGANSICHT.S.eigen = null")
        panel(True)

    section('vogel', vogel)

    # ---------------- Vorher | Nachher ----------------
    def vorher():
        E(f"GBAU.select(0); GGANSICHT.geh('fuss', {{ fokus: {{ art: 'bau', id: {LAU} }}, sofort: true }})")
        settle(30)
        b = J("({ n: GGANSICHT.gruppen(), all: GB3D.LIVE.size, col: TA.gcol(), doors: TA.doors(), mats: TA.mats(), show: GPLAN.state.show, P: TA.P() })")
        Pn = b['P']
        d = J(f"(() => {{ const it = TA.it({LAU}), B = GBAU.built(it), p = GB3D.toSite(GB3D.rotOf(it), (B.foot.door[0] + B.foot.door[1]) / 2, B.foot.hy + B.foot.ver + 3.2); return [p[0], p[1], GBREGELN.frontDeg(it)]; }})()")
        ck('on foot with a building chosen: before its door, facing it', math.hypot(Pn['x'] - d[0], Pn['y'] - d[1]) < 0.6 and abs((Pn['yaw'] - (d[2] + 180) + 180) % 360 - 180) < 25, json.dumps([Pn['x'], Pn['y'], Pn['yaw'], d]))
        page_shot('n_nachher')
        t0 = time.time()
        ms = E("(() => { const t = performance.now(); GGANSICHT.vorher(true); return performance.now() - t; })()")
        steps(4)
        v = J("""({ n: GGANSICHT.gruppen(), all: GB3D.LIVE.size, an: GGANSICHT.vorherAn, col: TA.gcol().filter(c => c[5] > c[4]).length, doors: TA.doors().length, show: GPLAN.state.show, flag: document.body.dataset.ggVorher,
          schild: !document.getElementById('gg-ansicht-vorher').hidden, vis: GPLAN.entries().filter(e => e.vis).length })""")
        ck('„Vorher“: everything planned is gone – %d of %d groups shown, no door, no wall in the way, the planned plants hidden; a sign says so (%.0f ms)' % (v['n'], v['all'], ms),
           b['n'] == b['all'] == N and v['n'] == 0 and v['all'] == N and v['an'] and v['col'] == 0 and v['doors'] == 0 and b['show'] and not v['show'] and v['vis'] == 0 and v['flag'] == '1' and v['schild'] and len(b['doors']) >= 2,
           json.dumps(v))
        page_shot('o_vorher')
        # one walks through where the hut stood
        E("GAME.step(3.0, 1)")
        w = J("TA.P()")
        ck('where the hut is planned one walks through', math.hypot(w['x'] - Pn['x'], w['y'] - Pn['y']) > 5.5, '%.1f m' % math.hypot(w['x'] - Pn['x'], w['y'] - Pn['y']))
        E(f"GAME.P.x = {Pn['x']}; GAME.P.y = {Pn['y']}; GAME.P.feet = {Pn['feet']}")
        steps(3)
        # in the plan the outlines go too
        E("GGANSICHT.geh('plan', { sofort: true, ganz: true })")
        steps(4)
        o = J("({ n: document.querySelectorAll('#topsvg .gb-f').length, shown: [...document.querySelectorAll('#topsvg .gb-f, #topsvg .gp-c')].filter(e => getComputedStyle(e).display !== 'none').length })")
        ck('in the plan the outlines of what is planned go too', o['n'] >= N and o['shown'] == 0, json.dumps(o))
        page_shot('p_vorher_plan')
        E("GGANSICHT.vorher(false)")
        steps(4)
        a = J("({ n: GGANSICHT.gruppen(), col: TA.gcol(), doors: TA.doors(), mats: TA.mats(), show: GPLAN.state.show, an: GGANSICHT.vorherAn, flag: document.body.dataset.ggVorher || '', schild: !document.getElementById('gg-ansicht-vorher').hidden, vis: GPLAN.entries().filter(e => e.vis).length })")
        ck('„Nachher“: everything is back exactly – the same groups in the same places, the same walls and floors, the doors, the plants',
           a['n'] == b['n'] and a['col'] == b['col'] and a['doors'] == b['doors'] and a['mats'] == b['mats'] and a['show'] and not a['an'] and a['flag'] == '' and not a['schild'] and a['vis'] >= 1, json.dumps({k: a[k] for k in ('n', 'show', 'an', 'vis')}))
        # the key V; a change of the plan ends „Vorher“
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        pg.keyboard.press('v')
        k1 = J("({ an: GGANSICHT.vorherAn, n: GGANSICHT.gruppen() })")
        pg.keyboard.press('v')
        k2 = J("({ an: GGANSICHT.vorherAn, n: GGANSICHT.gruppen() })")
        pg.keyboard.press('v')
        t = E("GBAU.add('hochbeet', 5, -12, {})")
        steps(3)
        k3 = J("({ an: GGANSICHT.vorherAn, n: GGANSICHT.gruppen(), all: GB3D.LIVE.size })")
        E(f"GBAU.remove({t}); GBAU.select(0)")
        steps(3)
        ck('the key V switches; setting something ends „Vorher“ (everything shown, the new thing too)',
           k1['an'] and k1['n'] == 0 and not k2['an'] and k2['n'] == N and not k3['an'] and k3['n'] == k3['all'] == N + 1, json.dumps([k1, k2, k3]))

    section('vorher', vorher)

    # ---------------- reduced motion ----------------
    def ruhig():
        E("GBAU.select(0); GGANSICHT.geh('plan', { sofort: true, ganz: true })")
        steps(3)
        pg.emulate_media(reduced_motion='reduce')
        n0 = J("GGANSICHT.S.n")
        E("GGANSICHT.geh('vogel')")
        s1 = J("({ fl: GGANSICHT.fliegt, mode: GAME.P.mode, n: GGANSICHT.S.n })")
        pg.keyboard.press('Tab')
        s2 = J("({ fl: GGANSICHT.fliegt, mode: GAME.P.mode, n: GGANSICHT.S.n })")
        pg.emulate_media(reduced_motion='no-preference')
        steps(3)
        E("GGANSICHT.geh('plan')")
        s3 = E("GGANSICHT.fliegt")
        land()
        ck('„reduce motion“: the views change with a cut, no flight; without it they fly again',
           not s1['fl'] and s1['mode'] == 'orbit' and not s2['fl'] and s2['mode'] == 'walk' and s2['n']['flug'] == n0['flug'] and s2['n']['schnitt'] == n0['schnitt'] + 2 and s3, json.dumps([n0, s1, s2, s3]))

    section('ruhig', ruhig)

    # ---------------- production state (?lage=echt): the rotated plan keeps its centre and its arrow ----------------
    def lage():
        # the production site has the garden at its real place (LAGE.an): the plan is turned there too, and the frame must
        # still put the whole garden in the middle of the free part of the picture, the arrow of the scale bar still „N →“
        pg2 = lib.page(b, 1280, 760, errs, tier='schnell')
        try:
            lib.boot(pg2, port, query="?lage=echt&gg")
            E2 = pg2.evaluate
            J2 = lambda js: json.loads(pg2.evaluate('JSON.stringify(' + js + ')'))
            st2 = lambda n=6, dt=0.05: [E2('GAME.step(' + str(dt) + ')') for _ in range(n)]
            E2("KERN.scenario('gartenbau').run()")
            st2(10); time.sleep(1.0); st2(4)
            E2("GBAU.setKat('bauten'); GBAU.view('plan')")
            st2(6)
            pg2.wait_for_function("window.GPLAN && GPLAN.ready", timeout=90000)
            st2(4)
            st = J2("({ an: LAGE.an, mode: GAME.P.mode, b: document.querySelector('#topscale b').textContent })")
            ck('lage on: the garden mode started on the turned garden', st['an'] and st['mode'] == 'top', json.dumps(st))
            ck('lage on: the arrow of the scale bar in the rotated plan is „N →“ (north to the right)', st['b'] == 'N →', json.dumps(st))
            E2("GGANSICHT.geh('plan', { sofort: true, ganz: true })")
            st2(40)
            st = J2("""(() => { const g = LAGE.nach(2, -3),
              H = Math.max(1, document.querySelector('#stage').clientHeight),
              th = GAME.P.th,
              wOf = el => (el && !el.hidden && el.offsetWidth ? el.offsetWidth + 24 : 0),
              l = wOf(document.getElementById('ggbib')),
              r = wOf(document.getElementById('ggeig')),
              dx = Math.abs(GAME.P.tx - (g[0] + 3 * th / H)),
              dy = Math.abs(GAME.P.ty - (g[1] + (r - l) * th / (2 * H)));
              return { an: LAGE.an, mode: GAME.P.mode, g, tx: GAME.P.tx, ty: GAME.P.ty, th, l, r, dx: +dx.toFixed(3), dy: +dy.toFixed(3) }; })()""")
            ck('lage on: the whole garden, where it lies, is centred in the free part of the rotated plan',
               st['mode'] == 'top' and st['dx'] < 0.5 and st['dy'] < 0.5, json.dumps(st))
        finally:
            pg2.close()

    section('lage', lage)

    # ---------------- cost, the end of the mode ----------------
    try:
        cost = J(f"""(() => {{ const t = performance.now(), n = 200; for (let i = 0; i < n; i++) GGANSICHT.richtung({{ art: 'bau', id: {SAU} }}, 9); const a = (performance.now() - t) / n;
          const t1 = performance.now(); for (let i = 0; i < n; i++) GGANSICHT.platz(9.1, 8.3); const b = (performance.now() - t1) / n;
          GGANSICHT.geh('fuss', {{ x: -2, y: -15, sofort: true }}); const m = GGANSICHT.S.mini; const t2 = performance.now(); for (let i = 0; i < 50; i++) {{ m.sigFest = ''; m.t = 1; GAME.step(0.025); }} const c = (performance.now() - t2) / 50;
          const t3 = performance.now(); for (let i = 0; i < 50; i++) GAME.step(0.025); const d = (performance.now() - t3) / 50;
          return {{ richtung_ms: +a.toFixed(3), platz_ms: +b.toFixed(3), schritt_mit_mini_ms: +c.toFixed(2), schritt_ms: +d.toFixed(2), progs: (GAME.R.info.programs || []).length, calls: GAME.R.info.render.calls }}; }})()""")
        print('cost', json.dumps(cost), 'programs at start', progs0, flush=True)
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); GGANSICHT.vorher(true)")
        steps(3)
        E("GBAU.exit()")
        steps(6)
        st = J("""({ an: GGANSICHT.an, tick: KERN.ticks().includes('gg/gg_ansicht'), mini: !!document.getElementById('gg-ansicht-mini'), schild: !!document.getElementById('gg-ansicht-vorher'), fl: GGANSICHT.fliegt, vor: GGANSICHT.vorherAn,
          flag: (document.body.dataset.ggFlug || '') + (document.body.dataset.ggVorher || ''), n: GGANSICHT.gruppen(), all: GB3D.LIVE.size, show: GPLAN.state.show, tgt: GAME.P.tgt, hook: SITEPLAN.hooks.filter(h => h.draw && /gg-ansicht/.test(String(h.draw))).length })""")
        ck('after „Beenden“ everything is gone: no callback, no small plan, no sign, „Vorher“ ended (the planned things stand), the model view looks at the pavilion again',
           not st['an'] and not st['tick'] and not st['mini'] and not st['schild'] and not st['fl'] and not st['vor'] and st['flag'] == '' and st['n'] == st['all'] == N and st['show'] and dist(st['tgt'], tgt0) < 1e-9 and st['hook'] == 0, json.dumps(st))
        # Tab is the page's own again
        m0 = E("GAME.P.mode")
        pg.keyboard.press('Tab')
        steps(2)
        ck('outside the mode Tab changes no view', E("GAME.P.mode") == m0 and not E("GGANSICHT.fliegt"), '')
        # and the mode again
        E("KERN.scenario('gartenbau').run()")
        steps(8)
        E("GGANSICHT.geh('plan', { sofort: true, ganz: true })")
        steps(3)
        E("GGANSICHT.geh('vogel')")
        f = E("GGANSICHT.fliegt")
        land()
        ck('the mode again: the views fly again', f and E("GGANSICHT.an") and E("KERN.ticks().filter(t => t === 'gg/gg_ansicht').length") == 1, '')
        E("GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); GPLAN.state.items.slice().forEach(() => GPLAN.remove(0)); GBAU.exit()")
        steps(3)
    except Exception as ex:
        ck('section ran: ende', False, repr(ex)[:500])
    ck.errors(errs)
ck.done()

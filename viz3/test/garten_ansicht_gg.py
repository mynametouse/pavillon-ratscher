# feat/garten-ansicht with the workplace (gg/gg_rahmen.js, `?gg`): the frame's lever and Tab change the views through GGANSICHT.geh –
# each a flight, one step per key; the start flies to the whole garden as the frame wants it (68 m, 38°, from west-south-west); the plan
# comes back as it was left and the whole garden framed between library and properties (GG.planRahmen); a chosen thing in the Vogelblick
# and on foot; V and the bar's button „Vorher | Nachher“ (GG.taste, GG.leiste.knopf); the small plan beside the library and its click;
# „Beenden“ leaves nothing behind. Real mouse and keys. Pictures in out/garten_ansicht_gg/ (optional, lib.page_shot).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9076 --serve garten_ansicht_gg
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_ansicht_gg')
ck = lib.Checks('garten_ansicht_gg')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=5, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def land(maxn=60):
        n = 0
        while E("GGANSICHT.fliegt") and n < maxn:
            steps(1)
            n += 1
        steps(3)
        raf()
        return n

    def shot(name):
        steps(2)
        lib.page_shot(pg, OUT, name)

    def lever(v):
        pg.click(f'#gghebel [data-v={v}]')
        raf()

    def vis(i):
        return E(f"(() => {{ const e = document.getElementById('{i}'); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }})()")

    P = lambda: J("(() => { const P = GAME.P; return { mode: P.mode, x: P.x, y: P.y, yaw: P.yaw, tx: P.tx, ty: P.ty, th: P.th, tgt: P.tgt, r: P.r, az: P.az, el: P.el }; })()")
    try:
        lib.garten(pg, port, '?modus=garten&gg=1')
        steps(10)
        land()
        st = J("({ gg: GG.on, an: GGANSICHT.an, v: GG.ansichtNow(), mode: GAME.P.mode, r: GAME.P.r, az: GAME.P.az, el: GAME.P.el, fl: GGANSICHT.S.n.flug })")
        ck('with the workplace the views are served; the start flies to the whole garden as the frame shows it',
           st['gg'] and st['an'] and st['v'] == 'vogel' and st['mode'] == 'orbit' and abs(st['r'] - 68) < 1e-6 and abs(st['az'] - 250) < 1e-6 and abs(st['el'] - 38) < 1e-6, json.dumps(st))
        # something planned, a fruit tree
        LAU = E("GBAU.add('laube-veranda', -6.0, -24, { az: 180 })")
        E("GBAU.add('hochbeet', 5, -12, {})")
        pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=90000)
        ap = J("GPLAN.data.db.list.map(p => p.id).filter(i => i.startsWith('apfel'))")
        if ap:
            E(f"GPLAN.add('{ap[0]}', -5.5, 9)")
        E("GG.waehle(null)")
        steps(6)
        N = E("GB3D.LIVE.size")

        # ---- the lever: a flight each time, the plan as it was left, the whole garden when pressed again ----
        n0 = E("GGANSICHT.S.n.flug")
        lever('plan')
        f1 = E("GGANSICHT.fliegt")
        land()
        p1 = P()
        fr = J("""(() => { const P = GAME.P, st = document.getElementById('stage'), H = st.clientHeight, W = st.clientWidth, m = P.th / H, X = x => W / 2 + (x - P.tx) / m, Y = y => H / 2 - (y - P.ty) / m,
          b = document.getElementById('ggbib').getBoundingClientRect(); return [X(-12), X(16.4), Y(37), Y(-46), b.right]; })()""")
        ck('the lever „Plan“ flies to the plan of the whole garden, beside the library', f1 and p1['mode'] == 'top' and fr[0] > fr[4] and fr[2] > 55 and fr[3] < 700, json.dumps([p1['tx'], p1['ty'], p1['th'], fr]))
        E("GAME.P.th = 30; GAME.P.tx = 3; GAME.P.ty = -18")
        steps(2)
        lever('vogel')
        f2 = E("GGANSICHT.fliegt")
        steps(4)
        lever('plan')
        land()
        p2 = P()
        ck('plan → Vogelblick → plan (the second press during the flight): the plan shows what it showed', f2 and abs(p2['th'] - 30) < 0.01 and abs(p2['tx'] - 3) < 0.01 and abs(p2['ty'] + 18) < 0.01, json.dumps(p2))
        lever('plan')
        land()
        p3 = P()
        E("GG.planRahmen()")
        p4 = P()
        ck('„Plan“ pressed in the plan: the whole garden, framed exactly as the frame frames it', p3['th'] > 80 and abs(p3['th'] - p4['th']) < 1e-6 and abs(p3['tx'] - p4['tx']) < 1e-6 and abs(p3['ty'] - p4['ty']) < 1e-6, json.dumps([p3, p4]))
        shot('a_plan')

        # ---- Tab: one view per key, each a flight ----
        seq = []
        for _ in range(3):
            pg.keyboard.press('Tab')
            seq.append([E("GAME.P.mode"), E("GGANSICHT.fliegt")])
            land()
        pg.keyboard.press('Shift+Tab')
        back = E("GAME.P.mode")
        land()
        ck('Tab goes plan → Vogelblick → on foot → plan, one step per key, each with a flight; Shift+Tab back',
           [q[0] for q in seq] == ['orbit', 'walk', 'top'] and all(q[1] for q in seq) and back == 'walk', json.dumps([seq, back]))
        n1 = E("GGANSICHT.S.n.flug")
        ck('every change of view was a flight', n1 - n0 >= 8, f'{n1 - n0} flights')

        # ---- on foot: the small plan beside the library ----
        steps(8)
        m = J("""(() => { const el = document.getElementById('gg-ansicht-mini'), r = el.getBoundingClientRect(), b = document.getElementById('ggbib').getBoundingClientRect(), t = document.getElementById('ggtop').getBoundingClientRect();
          return { vis: !el.hidden && getComputedStyle(el).display !== 'none', l: r.left, t: r.top, w: r.width, h: r.height, bibR: b.right, topB: t.bottom, bibZu: document.getElementById('ggbib').classList.contains('zu') }; })()""")
        # (natur-menue, 23.12.2026: smaller on purpose – 126 px instead of 150, 104 where the window is low –, so that one sees the garden)
        ck('on foot the small plan stands beside the library and under the bar, covering neither',
           m['vis'] and (m['l'] >= m['bibR'] or m['bibZu']) and m['t'] >= m['topB'] and m['w'] > 100, json.dumps(m))
        shot('b_fuss_mini')
        # (natur-menue: the plan is drawn smaller than its own units now)
        r = J("(() => { const e = document.querySelector('#gg-ansicht-mini svg'), s = e.getBoundingClientRect(), v = e.viewBox.baseVal, p = GGANSICHT.mini().zu(4, 14); return [s.left + (p[0] * s.width) / v.width, s.top + (p[1] * s.height) / v.height]; })()")
        pg.mouse.click(r[0], r[1])
        f3 = E("GGANSICHT.fliegt")
        land()
        w = P()
        ck('a click in the small plan: there (the nearest free spot), still on foot', f3 and w['mode'] == 'walk' and math.hypot(w['x'] - 4, w['y'] - 14) < 1.6, json.dumps(w))

        # ---- a chosen thing ----
        E(f"GG.waehle('bau', {LAU})")
        steps(2)
        lever('vogel')
        land()
        v = P()
        it = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {LAU}); return [it.x, it.y]; }})()")
        # (since V64 the properties are a line in the head, only the library still covers a side)
        ck('with a thing chosen the Vogelblick looks at it, a little farther because the library covers a side',
           v['mode'] == 'orbit' and abs(v['tgt'][0] - it[0]) < 1e-6 and abs(v['tgt'][1] - it[1]) < 1e-6 and 9.5 < v['r'] < 16, json.dumps(v))
        shot('c_vogel_laube')
        try:
            lib.shot(pg, OUT, 'c_vogel_laube_3d')
        except Exception as ex:
            print('note no 3D picture', repr(ex)[:120], flush=True)
        lever('fuss')
        land()
        w = P()
        d = math.hypot(w['x'] - it[0], w['y'] - it[1])
        ck('Zu Fuß stands before its door, looking at it', w['mode'] == 'walk' and 2 < d < 9, f'{d:.2f} m')
        E("GG.waehle(null)")
        steps(2)

        # ---- on foot V is what it is in the game – the figure or one's own eyes (Falko, 23.12.2026, 20:29) –, H compares with today, there and in every view ----
        AUGEN = "[CAM3.want, GGANSICHT.vorherAn, GGANSICHT.heuteTaste()]"
        f0 = J(AUGEN); pg.keyboard.press('v'); steps(2); f1 = J(AUGEN); pg.keyboard.press('v'); steps(2); f2 = J(AUGEN)
        pg.keyboard.press('h'); steps(2); f3 = J(AUGEN); pg.keyboard.press('h'); steps(2); f4 = J(AUGEN)
        ck('on foot V changes between the figure and one\'s own eyes and compares nothing; H shows the garden of today and brings the draft back',
           f1 == [not f0[0], False, 'H'] and f2 == f0 and f3 == [f0[0], True, 'H'] and f4 == f0, json.dumps([f0, f1, f2, f3, f4]))

        # ---- Vorher | Nachher: the key V and the bar's button ----
        lever('vogel')
        land()
        pg.keyboard.press('v')
        steps(2)
        raf()
        a = J("({ an: GGANSICHT.vorherAn, n: GGANSICHT.gruppen(), knopf: !!document.querySelector('#ggwerk [data-knopf=vorher].on'), sign: !document.getElementById('gg-ansicht-vorher').hidden, hin: document.getElementById('gghin').hidden ? '' : document.getElementById('gghin').textContent, view: GAME.P.mode })")
        ck('V shows the garden before: nothing planned in the picture, the bar\'s button is on, the hint line says it',
           a['an'] and a['n'] == 0 and a['knopf'] and a['view'] == 'orbit' and 'wie er heute ist' in a['hin'] and not a['sign'], json.dumps(a))
        shot('d_vorher')
        lib.werkzeug(pg, 'vorher')  # (natur-ordnung: while it is on its chip stands under the picture, a click ends it)
        steps(2)
        raf()
        a2 = J("({ an: GGANSICHT.vorherAn, n: GGANSICHT.gruppen(), knopf: !!document.querySelector('#ggwerk [data-knopf=vorher].on'), hin: !document.getElementById('gghin').hidden })")
        ck('the bar\'s button brings it all back', not a2['an'] and a2['n'] == N and not a2['knopf'] and not a2['hin'], json.dumps(a2))
        # taking a card of the library to set it shows what is planned again
        pg.keyboard.press('v')
        steps(2)
        # (natur-ordnung: the garden mode opens on „Gärten“; a house stands on „Bauten“ in the group „Häuser“)
        lib.regal(pg, 'bauten', 'Häuser'); steps(1); raf()
        pg.click('#ggbib h5[data-gruppe="Häuser"] + .gg-grid .gg-card >> nth=0')
        steps(2)
        raf()
        a3 = J("({ an: GGANSICHT.vorherAn, arm: GG.armiert, n: GGANSICHT.gruppen() })")
        ck('a card taken from the library ends „Vorher“', not a3['an'] and a3['arm'] and a3['n'] == N, json.dumps(a3))
        E("GG.arm(null)")
        steps(2)

        # ---- leaving ----
        E("GGANSICHT.vorher(true)")
        steps(2)
        pg.click('#ggtop [data-gg=ende]')
        steps(6)
        raf()
        st = J("({ gg: GG.on, an: GGANSICHT.an, tick: KERN.ticks().includes('gg/gg_ansicht'), mini: !!document.getElementById('gg-ansicht-mini'), vor: GGANSICHT.vorherAn, n: GGANSICHT.gruppen(), all: GB3D.LIVE.size, fl: GGANSICHT.fliegt })")
        ck('„Beenden“: the views are let go, „Vorher“ ended, what is planned stands', not st['gg'] and not st['an'] and not st['tick'] and not st['mini'] and not st['vor'] and not st['fl'] and st['n'] == st['all'] == N, json.dumps(st))
        m0 = E("GAME.P.mode")
        pg.keyboard.press('Tab')
        steps(2)
        ck('outside the mode Tab changes no view', E("GAME.P.mode") == m0 and not E("GGANSICHT.fliegt"))
        E("GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); GPLAN.state.items.slice().forEach(() => GPLAN.remove(0))")
    except Exception as ex:
        ck('test ran: garten_ansicht_gg', False, repr(ex)[:500])
    ck.errors(errs)
ck.done()

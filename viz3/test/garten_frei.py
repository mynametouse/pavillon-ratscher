# echt-bauen baukasten: building freely from real parts in „Garten gestalten“ (gg/gg_frei.js) – with the real mouse on the tier „mittel“.
#   karten   the shelf „Baukasten“: four cards; a card, a click on the lawn – the thing stands and opens in the kit, it holds
#   hand     a click chooses a part (its knobs), a post taken away: red and one sentence what helps, „Reparieren“, undo
#   bauen    from four footings to a braced deck with a railing and a ladder, only by pointing and clicking
#   fuss     on foot: the wheel takes a part, a click sets it at the crosshair; one walks up onto the lookout's deck
#   schau    the three examples to look at, the rope bridge from its deck
#   aufbau   the crew builds two of them after the kit's own plan, step by step (gg/gg_schau.js)
#   last     what an open kit costs per frame, no shader program of its own
# Pictures in out/garten_frei/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9101 --serve garten_frei            (some: garten_frei:karten+hand)
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('garten_frei')
ck = lib.Checks('garten_frei')

HELP = """window.TF = {
  mitte() { const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height, r.left, r.top]; },
  pix(x, y, z) { const c = GAME.cam; c.updateMatrixWorld(); const v = new THREE.Vector3(x, z == null ? (KERN.ground(x, y) || 0) : z, -y).project(c), m = TF.mitte(); return [m[4] + (v.x + 1) / 2 * m[2], m[5] + (1 - v.y) / 2 * m[3]]; },
  frei: () => GBAU.state.items.filter(q => q.typ === 'frei').map(q => ({ id: q.id, x: q.x, y: q.y, az: q.az, n: (q.o.teile || []).length })),
  teile: k => GGFREI.S.L.filter(p => !k || p.k === k),
  stand() { const S = GGFREI.S, e = document.getElementById('ggfrei'); return { id: S.id, k: S.k, n: S.L.length, stufe: S.P ? S.P.stufe : null, text: S.P && GGFREI.befunde(S.P)[0] ? GGFREI.befunde(S.P)[0].text : '', hilft: S.P && GGFREI.befunde(S.P)[0] ? GGFREI.befunde(S.P)[0].hilft : '',
    leiste: e && !e.hidden ? e.children[0].textContent.trim() : '', wahl: e && !e.hidden ? e.children[1].textContent.trim() : '', hat: GGFREI.hat, sel: GGFREI.auswahl, fehler: S.fehler, undo: GBAU.ui.undo.length, sel0: window.GG ? GG.sel : null }; },
  aufBild(px, py) { const e = document.elementFromPoint(px, py); return !!e && e.tagName === 'CANVAS'; },
  leer() { if (GGFREI.id) GGFREI.schliesse(); GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); if (window.GG) GG.waehle(null); },
};"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1360, 800, errs, tier='mittel')
    pg.emulate_media(reduced_motion='reduce')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def warte(js, s=20):
        return lib.until(pg, js, s)

    def stand():
        # (the calculation starts a moment after the last change)
        warte("!GGFREI.id || (GGFREI.S.P && !GGFREI.S.pT)")
        return J("TF.stand()")

    bild = lambda name: lib.page_shot(pg, OUT, name) or lib.shot(pg, OUT, name)
    pix = lambda q: J(f"GGFREI.pixel({json.dumps(q)})")

    def auf(p):
        ok = E(f"TF.aufBild({p[0]}, {p[1]})")
        if not ok:
            print('note not on the free picture', p, flush=True)
        return ok

    def klick(q, shift=False):
        p = pix(q)
        auf(p)
        pg.mouse.move(p[0], p[1])
        steps(3)
        if shift:
            pg.keyboard.down('Shift')
        pg.mouse.click(p[0], p[1])
        if shift:
            pg.keyboard.up('Shift')
        steps(3)
        return p

    def druck(sel):
        try:
            pg.click(sel, timeout=15000)
        except Exception as ex:
            print('note pressed through the DOM', sel, repr(ex)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")
        steps(3)
        raf()

    def teil(name, fn):
        if only and name not in only:
            return
        try:
            fn()
        except Exception as ex:
            import traceback
            traceback.print_exc()
            ck('the part „' + name + '“ ran through', False, repr(ex)[:400])

    def setz(id, x, y, az=270):
        """an example straight into the plan and the kit (without the way over the card)"""
        E("TF.leer()")
        i = J(f"GBAU.addGroup('frei-{id}', {x}, {y}, {az})")[0]
        steps(3)
        E(f"GG.ansicht('vogel', {{ x: {x}, y: {y} }})")
        steps(6)
        raf(3)
        E(f"GGFREI.oeffne({i})")
        steps(4)
        return i

    def kamera(az, el, r, z=1.2):
        # (the building in the free part of the picture, above the kit's bar)
        E(f"(() => {{ const L = GB3D.LIVE.get(GGFREI.id); GAME.orbit({az}, {el}, {r}, [L.it.x, L.it.y, L.gz + {z} - {r} * 0.15]); }})()")
        steps(3)

    lib.garten(pg, port, '?gg')
    E(HELP)
    E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
    E("KERN.scenario('gartenbau').run()")
    steps(10)
    time.sleep(1.0)
    warte("window.GG && GG.on", 30)
    E("TF.leer()")
    steps(4)
    CX, CY = -3, -14
    ck('the workplace runs and the kit waits', E("!!(window.GG && GG.on && window.GGFREI && !GGFREI.id)"), '')

    # (a real click waits until the library holds still: how long two pictures take, and whether its content changes by itself)
    print('note library and frames in 3 s', E('''() => new Promise(r => { const n = { bib: 0, bilder: 0 }, t0 = performance.now(), M = new MutationObserver(L => { n.bib += L.length; });
        M.observe(document.getElementById('ggbib'), { childList: true, subtree: true, attributes: true }); let an = true; const f = () => { n.bilder++; if (an) requestAnimationFrame(f); }; requestAnimationFrame(f);
        setTimeout(() => { an = false; M.disconnect(); n.ms = Math.round(performance.now() - t0); r(n); }, 3000); })'''), flush=True)

    # ------------------------------------------------------------------ the shelf
    def karten():
        E(f"GG.ansicht('vogel', {{ x: {CX}, y: {CY} }})")
        steps(6)
        raf(3)
        E(f"GAME.orbit(118, 42, 26, [{CX}, {CY}, 1])")
        steps(3)
        # (natur-ordnung: the kit is the group „Selbst bauen“ of the shelf „Bauten“ – its cards are the ones looked at here)
        lib.regal(pg, 'bauten', 'Selbst bauen'); steps(2); raf()
        KARTEN = '#ggbib h5[data-gruppe="Selbst bauen"] + .gg-grid .gg-card'
        n = E(f"document.querySelectorAll('{KARTEN}').length")
        ck('the shelf „Baukasten“ has its eight beginnings', n == 8, n)
        ok = warte("[...document.querySelectorAll('#ggbib h5[data-gruppe=\"Selbst bauen\"] + .gg-grid .gg-card img')].filter(i => i.src.startsWith('data:image/png')).length === 8", 60)
        ck('every card has a picture made of its own parts', ok)
        bild('0-regal')
        druck(KARTEN)
        ck('the card is taken in the hand', E("GG.armiert && GG.armiert.id === 'v:frei-podest'"), J("GG.armiert"))
        p = J(f"TF.pix({CX}, {CY})")
        pg.mouse.move(p[0], p[1])
        steps(4)
        pg.mouse.click(p[0], p[1])
        ok = warte("GGFREI.id", 30)
        s = stand()
        ck('a click on the lawn sets the lookout and opens it in the kit', ok and s['n'] >= 30, s)
        ck('it holds', s['stufe'] == 0 and s['leiste'].startswith('Hält'), s['leiste'])
        bild('1-podest')

    # ------------------------------------------------------------------ choosing, red, repairing
    def hand():
        setz('podest', CX, CY)
        kamera(150, 22, 10)
        P0 = J("TF.teile('pfosten')")
        s0 = stand()
        # the post nearest to the camera, at a free height
        best = None
        for p in P0:
            for t in (0.25, 0.4, 0.55):
                q = [p['a'][k] + (p['b'][k] - p['a'][k]) * t for k in range(3)]
                px = pix(q)
                z = J(f"GGFREI.ziel({px[0]}, {px[1]})")
                if z and z['i'] == p['i'] and E(f"TF.aufBild({px[0]}, {px[1]})"):
                    best = best or (p, q)
        ck('a post can be pointed at', best is not None)
        p, q = best
        klick(q)
        s = stand()
        ck('a click chooses the post', s['sel'] == [p['i']] and s['sel0']['art'] == 'freiteil', s['sel'])
        ck('the properties speak of it', E("/Pfosten/.test(document.getElementById('ggeig').textContent) && /Ausnutzung/.test(document.getElementById('ggeig').textContent)"))
        bild('2-gewaehlt')
        pg.keyboard.press('Delete')
        s = stand()
        ck('taken away: it says that it does not hold, and what helps', s['stufe'] == 2 and len(s['text']) > 10 and len(s['hilft']) > 5, [s['text'], s['hilft']])
        ck('one post less, one step of undo', s['n'] == s0['n'] - 1 and s['undo'] == s0['undo'] + 1, [s0['n'], s['n']])
        bild('3-rot')
        druck('#ggfrei [data-gf=rep]')
        s = stand()
        ck('„Reparieren“ makes it hold', s['stufe'] < 2, s['leiste'])
        bild('4-repariert')
        pg.keyboard.press('Control+z')
        steps(3)
        pg.keyboard.press('Control+z')
        steps(3)
        s = stand()
        ck('undone twice: as before', s['n'] == s0['n'] and s['stufe'] == 0, [s['n'], s['stufe']])

    # ------------------------------------------------------------------ from scratch
    def bauen():
        setz('leer', CX, CY)
        # (all four footings and the later deck in the free part of the page: between library and properties, above the kit's bar)
        kamera(150, 40, 11, 1.0)
        F = J("TF.teile('fundament')")
        frei = [auf(pix(f['b'])) for f in F]
        ck('nothing of the page covers the four footings', all(frei), frei)
        druck('#ggfrei [data-gf=teil][data-w=pfosten]')
        for f in F:
            klick(f['b'])
        s = stand()
        P = J("TF.teile('pfosten')")
        ck('four clicks, four posts on the footings', len(P) == 4 and s['n'] == 8, s['n'])
        druck('#ggfrei [data-gf=teil][data-w=balken]')
        for y in (-1, 1):
            p = [p for p in P if (p['a'][1] > 0) == (y > 0) and p['a'][0] < 0][0]
            top = p['b'] if p['b'][2] > p['a'][2] else p['a']
            klick([top[0] + 0.035, top[1], top[2]])
        B = J("TF.teile('balken')")
        ck('two clicks, two beams from post to post', len(B) == 2, [b['a'] + b['b'] for b in B])
        bild('5-balken')
        # a thinner timber for the joists: the minus of the bar
        druck('#ggfrei [data-gf=dick][data-w="-1"]')
        b = B[0]
        z = max(b['a'][2], b['b'][2]) + b['q'][1] / 200
        for x in (-0.95, -0.35, 0.25, 0.95):
            klick([x, b['a'][1], z])
        Q = [q for q in J("TF.teile('balken')") if abs(q['b'][1] - q['a'][1]) > 1]
        ck('joists across, one click each', len(Q) >= 3, len(Q))
        druck('#ggfrei [data-gf=teil][data-w=dielen]')
        j = Q[1]
        klick([j['a'][0], 0, j['a'][2] + j['q'][1] / 200])
        D = J("TF.teile('dielen')")
        ck('one click lays the whole deck', len(D) == 1, len(D))
        s = stand()
        ck('it sways without braces and says so', s['stufe'] == 2, s['text'])
        druck('#ggfrei [data-gf=rep]')
        s = stand()
        ck('repaired with braces', s['stufe'] < 2 and len(J("TF.teile('strebe')")) >= 2, s['leiste'])
        druck('#ggfrei [data-gf=teil][data-w=leiter]')
        d = D[0]
        zo = d['a'][2] + d['q'][1] / 200
        # the edge towards the camera
        K = J("GBFREIRAST.raender(GGFREI.S.L).map(e => ({ m: [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2, e.a[2]], n: e.n, l: e.l, px: GGFREI.pixel([(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2, e.a[2]]) }))")
        K = [k for k in K if E(f"TF.aufBild({k['px'][0]}, {k['px'][1]})")]
        K.sort(key=lambda k: -k['px'][1])
        k0 = K[0]
        klick([k0['m'][0] - k0['n'][0] * 0.1, k0['m'][1] - k0['n'][1] * 0.1, k0['m'][2]])
        ck('a ladder at the edge in front', len(J("TF.teile('leiter')")) == 1)
        druck('#ggfrei [data-gf=teil][data-w=gelaender]')
        for k in K:
            m = [k['m'][i] - k['n'][i] * 0.1 for i in range(2)] + [k['m'][2]]
            klick(m)
        ck('railings at the edges', len(J("TF.teile('gelaender')")) >= 2, len(J("TF.teile('gelaender')")))
        pg.keyboard.press('Escape')
        steps(2)
        s = stand()
        ck('it holds in the end', s['stufe'] < 2, [s['stufe'], s['leiste']])
        kamera(140, 20, 10)
        bild('6-selbst-gebaut')

    # ------------------------------------------------------------------ on foot
    def fuss():
        i = setz('leer', CX, CY)
        r = J(f"(() => {{ const L = GB3D.LIVE.get({i}), f = GGFREI.S.L[0].b, q = GB3D.toSite(L.r, f[0], f[1]); return [q[0], q[1], L.gz + f[2]]; }})()")
        E(f"GG.ansicht('fuss', {{ x: {r[0]}, y: {r[1] - 2.2} }})")
        steps(6)
        raf(3)
        E(f"GAME.P.x = {r[0]}; GAME.P.y = {r[1] - 2.2}; GAME.P.yaw = 0; GAME.P.pitch = -36; window.CAM3 && (CAM3.want = false)")
        steps(6)
        s = J("TF.stand()")
        ck('the kit stays open on foot', s['id'] == i, s)
        E("GGFREI.nimm('pfosten')")
        eye = J("[GAME.cam.position.x, -GAME.cam.position.z, GAME.cam.position.y]")
        d = math.hypot(r[0] - eye[0], r[1] - eye[1])
        E(f"GAME.P.yaw = {math.degrees(math.atan2(r[0] - eye[0], r[1] - eye[1]))}; GAME.P.pitch = {-math.degrees(math.atan2(eye[2] - r[2], d))}")
        steps(4)
        s = J("TF.stand()")
        ck('the preview stands at the crosshair', s['hat'] and s['hat']['k'] == 'pfosten', s['hat'])
        bild('7-fuss')
        E("GGFREI.setze()")
        steps(4)
        ck('set on foot', len(J("TF.teile('pfosten')")) == 1)
        # the lookout's deck can be stood on, its ladder climbed
        setz('podest', CX, CY)
        o = J("(() => { const L = GB3D.LIVE.get(GGFREI.id), d = GGFREI.S.L.find(p => p.k === 'dielen'), m = d.a.map((v, i) => (v + d.b[i]) / 2), q = GB3D.toSite(L.r, m[0], m[1]); return [q[0], q[1], L.gz + m[2]]; })()")
        E("GGFREI.schliesse()")
        E(f"GG.ansicht('fuss', {{ x: {o[0]}, y: {o[1]} }})")
        steps(6)
        raf(3)
        E(f"Object.assign(GAME.P, {{ x: {o[0]}, y: {o[1]}, feet: {o[2]} + 0.05, yaw: 200, pitch: -14 }})")
        steps(20)
        z = E("GAME.P.feet")
        ck('one stands on its deck', abs(z - o[2]) < 0.12, [z, o[2]])
        bild('7-oben')

    # ------------------------------------------------------------------ the examples to look at
    def schau():
        for id, az, el, r, z in (('podest', 108, 16, 8.5, 1.5), ('stelzenhaus', 108, 14, 9, 2.0), ('turm', 110, 14, 10, 2.5), ('bruecke', 118, 20, 7.5, 0.6),
                                 ('seilbruecke', 112, 18, 10.5, 0.9), ('schaukel', 112, 14, 7.5, 1.2), ('burg', 118, 26, 6.5, 0.4)):
            # (their front turned a little aside from the camera)
            i = setz(id, CX, CY, 175)
            s = stand()
            ck(id + ' holds as it comes', s['stufe'] == 0, s['text'] or s['leiste'])
            ck(id + ' stands on the level lawn as it was drawn', 'Ans Gelände' not in s['leiste'], s['leiste'])
            E("GGFREI.schliesse()")
            E("GG.waehle(null)")
            L = J(f"(() => {{ const L = GB3D.LIVE.get({i}); return [L.it.x, L.it.y, L.gz]; }})()")
            E(f"GAME.orbit({az}, {el}, {r}, [{L[0]}, {L[1]}, {L[2] + z}])")
            steps(4)
            raf(2)
            lib.shot(pg, OUT, '8-' + id)

    # ------------------------------------------------------------------ the crew builds it (gg/gg_schau.js plays the kit's own plan)
    def aufbau():
        STEHT = """(() => { const B = GGSCHAU.B, P = B.P; let steht = 0, falsch = 0; for (const T of B.W.teile) { const z = B.Z.TE.get(T.id); if (!z) continue; const s = GGSCHREIN.zustand(P, T.id, B.i), m = P.M.get(T.id).c, da = Math.hypot(z.z[0] - m[0], z.z[1] - m[1], z.z[2] - m[2]) < 1e-6 && z.z[6] === 1 && z.z[8] === 1; if (s === 'steht') { steht++; if (!da) falsch++; } else if (da && s === 'lager') falsch++; } return { i: B.i, steht, falsch, n: B.N }; })()"""
        for id, bilder in (('podest', (5, 8, 11)), ('turm', (9, 17))):
            i = setz(id, CX, CY, 175)
            stand()
            E("GGFREI.schliesse()")
            steps(4)
            raf()
            ck(id + ': „Zuschauen“ is offered', E("!!document.querySelector('#ggeig [data-schau=\"zu\"]')"))
            E(f"void GGSCHAU.starte({i}, {{ art: 'zuschauen' }})")
            ck(id + ': the four builders come', lib.until(pg, "GGSCHAU.an && GGSCHAU.B && GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da())", 120))
            w = J("({ n: GGSCHAU.B.N, teile: GGSCHAU.B.W.teile.length, not: !!GGSCHAU.B.W.not })")
            ck(id + ': built after its own plan', w['n'] >= 10 and not w['not'], w)
            falsch, stufen = 0, []
            for k in range(w['n']):
                E(f"GGSCHAU.B.zu({k}); GGSCHAU.B.spiel(true)")
                for _ in range(14 if k in bilder else 4):
                    E("GAME.step(0.1)")
                if k in bilder:
                    lib.page_shot(pg, OUT, f'9-{id}-{k + 1:02d}') or lib.shot(pg, OUT, f'9-{id}-{k + 1:02d}')
                E("GGSCHAU.B.springe()")
                E("GAME.step(0.05)")
                q = J(STEHT)
                falsch += q['falsch']
                stufen.append(q['steht'])
            ck(id + ': step after step something is added, everything where it belongs', falsch == 0 and stufen[-1] > stufen[2], [falsch, stufen])
            E(f"GGSCHAU.B.zu({w['n']})")
            steps(2)
            E("GGSCHAU.ende()")
            steps(4)
            ck(id + ': it ends, the building stands again', not E("GGSCHAU.an") and E(f"GB3D.LIVE.get({i}).group.visible"))

    # ------------------------------------------------------------------ what it costs
    def last():
        setz('podest', CX, CY)
        stand()
        E("GGFREI.nimm('pfosten')")
        p = pix([0, 0, 2.5])
        pg.mouse.move(p[0], p[1])
        steps(4)
        E("GAME.shot()")
        prog0 = E("GAME.R.info.programs.length")
        E("GGFREI.leg(); GGFREI.waehle([1])")
        steps(3)
        E("GAME.shot()")
        prog = E("GAME.R.info.programs.length")
        ck('choosing brings no shader program of its own', prog == prog0, [prog0, prog])
        E("KERN.profile && KERN.profile(true)")
        steps(20)
        t = J("(KERN.profile && KERN.profile()) || null")
        print('note profile', json.dumps(t)[:400], flush=True)
        ms = E("(() => { const t0 = performance.now(); GGFREI.pruefe(); return performance.now() - t0; })()")
        ck('the lookout is worked out in under a second', ms < 1000, f'{ms:.0f} ms')

    for n, f in (('karten', karten), ('hand', hand), ('bauen', bauen), ('fuss', fuss), ('schau', schau), ('aufbau', aufbau), ('last', last)):
        teil(n, f)
    ck('no error inside the kit', E("GGFREI.S.fehler") == '', E("GGFREI.S.fehler")[:300])
    ck.errors(errs)
ck.done()

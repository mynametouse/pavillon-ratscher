# natur-hand: „Selbst machen“ (gg/gg_selbst*.js) in the garden mode where the garden really lies (`?gg=1&lage=echt`). While the arbour is built, one
# takes the step over: the camera flies into one's own eyes, the rule is laid on, marked, squared over, sawn, with a mouse that really moves; what
# came out is told in words and stays on the part; the film goes on. Pictures of every moment in out/natur_hand/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9223 --serve natur_hand
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_hand')
ck = lib.Checks('natur_hand')
W, H = 1366, 768

with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier='mittel')
    lib.boot(pg, port, '?gg=1&lage=echt')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def bild(name):
        raf()
        lib.page_shot(pg, OUT, name)

    # the mouse over a point of the bench (metres: right, ahead, up), really moved: as an event at the page's own place
    ZEIG = "(p => { const K = GGSELBST.S.K, q = K.P.bild(p), r = document.querySelector('.gsb-feld').getBoundingClientRect(); return [r.left + (q[0] + 1) / 2 * r.width, r.top + (1 - q[1]) / 2 * r.height]; })"

    def zeig(p):
        x, y = J(f"{ZEIG}({json.dumps(p)})")
        pg.mouse.move(max(1, min(W - 2, x)), max(1, min(H - 2, y)))
        return x, y

    # on by t seconds with the mouse at that point (the camera glides: asked anew each time)
    def halte(p, t=0.8, dt=0.05):
        for _ in range(int(t / dt)):
            zeig(p)
            steps(1, dt)

    def klick():
        pg.mouse.down()
        steps(1, 0.03)
        pg.mouse.up()

    def bis(ph, s=20, dt=0.05):
        for _ in range(int(s / dt)):
            if E("!GGSELBST.S || !!GGSELBST.S.K && (GGSELBST.S.K.S.ph === '%s' || GGSELBST.S.ph === '%s')" % (ph, ph)):
                return True
            steps(1, dt)
        return False

    def stand():
        return J("(S => S && { ph: S.ph, k: S.k, w: S.K && S.K.S.ph, L: S.L.map(a => a.art), stufe: S.stufe, l: S.K && S.K.H && S.K.H.l, top: S.K && S.K.top })(GGSELBST.S)")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-selbst-v1'); localStorage.removeItem('pav-trupp-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 11 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        a = E("GBAU.add('laube', 4, -30, { az: 180 })")
        steps(8)
        time.sleep(0.4)
        E(f"GBAU.select({a}); GG.ansicht('vogel')")
        steps(30)
        i = E("GGSCHAU.plan(GB3D.LIVE.get(%d).B).schritte.findIndex((s, i) => GGSELBST.aufgaben({ W: GGSCHAU.plan(GB3D.LIVE.get(%d).B) }, i).some(q => q.art === 'saegen' && q.b >= 5 && q.l < 230))" % (a, a))
        E(f"GGSCHAU.starte({a}, {{ art: 'zuschauen', schritt: {i} }})")
        lib.until(pg, "GGSCHAU.B.P.da.every(w => { const e = GGSCHAU.B.LEUTE[w]; return e && e.fig && e.fig.da(); })", 120)
        steps(20)
        bild('a0_film')
        ck('the button stands in the bar of the film', E("!!document.querySelector('#ggschau .gsb-los')"))
        # ---- taking over ----
        n0 = J("({ calls: GAME.R.info.render.calls, tris: GAME.R.info.render.triangles })")
        E("document.querySelector('#ggschau .gsb-los').click()")
        ck('the film stands, one is on the way', E("GGSELBST.an && !GGSCHAU.B.laeuft && document.body.dataset.ggselbst === '1'"))
        ok = bis('tun', 30)
        s = stand()
        ck('at the trestles, the first task is the marking', ok and s['ph'] == 'tun' and s['L'][:2] == ['anzeichnen', 'saegen'], json.dumps(s))
        l, top = s['l'], s['top']
        halte([-l + 0.012, 0.03, top], 0.8)
        bild('b1_anlegen_daneben')
        n1 = J("({ calls: GAME.R.info.render.calls, tris: GAME.R.info.render.triangles, null: GGSELBST.S.K.S.null })")
        halte([-l, 0.03, top], 1.2)
        bild('b2_anlegen')
        ck('the zero follows the mouse to the edge', abs(E("GGSELBST.S.K.S.null")) < 0.0015 or s['w'] == 'haken', str(E("GGSELBST.S.K.S.null")))
        klick()
        steps(8)
        bild('b3_unterwegs')
        bis('strich')
        halte([-0.03, 0.03, top], 0.6)
        bild('b4_strich_suchen')
        halte([0.0, 0.03, top + 0.003], 1.2)
        bild('b5_strich')
        klick()
        bis('winkel')
        halte([0.035, 0.03, top], 0.8)
        bild('b6_winkel')
        halte([0.0, 0.03, top + 0.002], 1.2)
        klick()
        steps(8)
        bild('b7_linie')
        bis('karte', 12)
        steps(4)
        bild('b8_karte')
        s = stand()
        t = E("(document.querySelector('.gsb-karte') || {}).innerText || ''")
        ck('marked exactly, and a sentence of craft', s['ph'] == 'karte' and s['stufe'][0] >= 2 and 'Gut zu wissen' in t, json.dumps([s, t], ensure_ascii=False))
        # ---- sawing, by the key E to the next task ----
        steps(8)
        pg.keyboard.press('e')
        bis('ansetzen')
        halte([0.03, 0.03, top], 0.8)
        bild('c1_ansetzen')
        halte([0.0011, 0.03, top], 1.2)
        klick()
        ck('the saw stands on the line', E("GGSELBST.S.K.S.ph === 'saegen'"), json.dumps(stand()))
        x0, y0 = J(ZEIG + "([0.0011, 0.03, %f])" % top)
        P = [(0.12, 'c2_saegen_anfang'), (0.45, 'c3_saegen_mitte'), (0.8, 'c4_saegen_fast')]
        T, n = 0.0, 0
        steps(6)
        x0, y0 = J(ZEIG + "([0.0011, 0.03, %f])" % top)
        while E("GGSELBST.S.K.S.ph === 'saegen'") and T < 45:
            T += 0.05
            pg.mouse.move(x0, y0 - H * 0.12 * (1 - math.cos(T / 1.3 * 2 * math.pi)))
            steps(1, 0.05)
            if P and E("GGSELBST.S.K.S.K.S.d") > P[0][0]:
                bild(P.pop(0)[1])
        ck('calm strokes with the mouse go through', E("GGSELBST.S.K.S.ph") in ('faellt', 'schau') and T < 40, f'{T:.1f} s')
        steps(5)
        bild('c5_faellt')
        bis('karte', 12)
        steps(4)
        bild('c6_schnitt')
        s = stand()
        e = J("GGSELBST.S.erg[1]")
        ck('a clean cut', s['stufe'][1] >= 2 and abs(e['gesamt']) < 2.7, json.dumps([s, e]))
        teil = E("GGSELBST.S.L[1].teil")
        ck('it stays on the part', E("GGSCHAU.B.Z.TE.get(%s).stuecke.every(q => !!q.roh)" % json.dumps(teil)))
        ck('… and is kept', E("Object.values(GGSELBST.lies().bau)[0][%s].ab !== undefined" % json.dumps(teil)))
        print('note cost: film', n0, 'at the trestles', n1, flush=True)
        # ---- home ----
        while E("!!GGSELBST.S && GGSELBST.S.ph !== 'heim'"):
            steps(8)
            E("GGSELBST.S.ph === 'karte' ? GGSELBST.weiter() : GGSELBST.lass()")
        lib.until(pg, "!GGSELBST.an", 20)
        steps(6)
        bild('d1_film_geht_weiter')
        ck('back in the film, at the same step, it goes on', E(f"GGSCHAU.an && GGSCHAU.B.i === {i} && GGSCHAU.B.laeuft && !GGSCHAU.B.hand && !document.querySelector('#ggselbst')"))
        # ---- Esc gives the step back at any time ----
        E("GGSELBST.starte()")
        bis('tun', 30)
        pg.keyboard.press('Escape')
        lib.until(pg, "!GGSELBST.an", 20)
        ck('Esc: back to watching, not out of it', E("GGSCHAU.an && !GGSELBST.an"))
        E("GGSCHAU.ende()")
        steps(6)
        ck('the end leaves nothing behind', E("!GGSCHAU.an && !scene0()" .replace('scene0()', "document.querySelector('#ggselbst')")))
        okgl, gl = lib.check_gl(pg, 16)
        ck('no broken shader', okgl, json.dumps(gl)[:300])
    except Exception as e:
        ck('the test ran to its end', False, repr(e)[:900])
    ck.errors(errs)
ck.done()

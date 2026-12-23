# natur-hand: „Selbst machen“ (gg/gg_selbst*.js) in the garden mode where the garden really lies (`?gg=1&lage=echt`, building phase 0: as it is today, with the garage). While the arbour is built, one
# takes the step over: the camera flies into one's own eyes, the rule is laid on, marked, squared over, sawn, with a mouse that really moves; what
# came out is told in words and stays on the part; the film goes on. Pictures of every moment in out/natur_hand/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9223 --serve natur_hand          the trestles: marking, sawing
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9223 --serve natur_hand:bau      at the building: level, post, drill, screw, nail
#   … natur_hand:leicht, natur_hand:bau,leicht                                                the same with little memory
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = sys.argv[2] if len(sys.argv) > 2 else ''
BAU = 'bau' in ARG
NUR = [q for q in ARG.split(',') if '_' in q or q in ('wand', 'pfosten', 'nagel')]  # only these sections of the building part
LEICHT = 'leicht' in ARG  # for a machine with little memory: the drawn garden without the real surroundings, the lowest tier; every check is the same
NAME = 'natur_hand_bau' if BAU else 'natur_hand'
OUT = lib.out(NAME)
ck = lib.Checks(NAME)
W, H = 1366, 768

with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier='schnell' if LEICHT else 'mittel')
    lib.boot(pg, port, '?gg=1&bauphase=0' + ('&nogeo=1' if LEICHT else '&lage=echt'))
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
        if 'karte' in name or 'sitzt' in name or 'schnitt' in name or 'liegt' in name:
            time.sleep(0.6)  # (the card has come in)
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

    # what the picture costs: all passes together
    def kosten():
        return J("(() => { const I = GAME.R.info, a = I.autoReset; GAME.shot(); I.autoReset = false; I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles, programs: (I.programs || []).filter(p => !p.pavAnkunft).length }; I.autoReset = a; return o; })()")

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
        # a place with room all round for people and stacks, as the site is today, nearest to where the older tests build
        ort = J("""(() => { const f = GGSCHAU.frei(-1); let best = null;
          for (let x = -26; x <= 36; x += 2) for (let y = -52; y <= 44; y += 2) {
            let n = 0; for (let u = -5; u <= 5; u += 2) for (let v = -5; v <= 5; v += 2) if (f(x + u, y + v)) n++;
            const w = n - 0.03 * Math.hypot(x - 4, y + 30); if (!best || w > best.w) best = { x, y, n, w };
          } return best; })()""")
        print('note place', ort, flush=True)
        a = E(f"GBAU.add('laube', {ort['x']}, {ort['y']}, {{ az: 180 }})")
        steps(8)
        time.sleep(0.4)
        E(f"GBAU.select({a}); GG.ansicht('vogel')")
        steps(30)
        if not BAU:
            i = E("GGSCHAU.plan(GB3D.LIVE.get(%d).B).schritte.findIndex((s, i) => GGSELBST.aufgaben({ W: GGSCHAU.plan(GB3D.LIVE.get(%d).B) }, i).some(q => q.art === 'saegen' && q.b >= 5 && q.l < 230))" % (a, a))
            E(f"GGSCHAU.starte({a}, {{ art: 'zuschauen', schritt: {i} }})")
            lib.until(pg, "GGSCHAU.B.P.da.every(w => { const e = GGSCHAU.B.LEUTE[w]; return e && e.fig && e.fig.da(); })", 120)
            steps(20)
            bild('a0_film')
            ck('the button stands in the bar of the film', E("!!document.querySelector('#ggschau .gsb-los')"))
            # ---- taking over ----
            n0 = kosten()
            E("document.querySelector('#ggschau .gsb-los').click()")
            ck('the film stands, one is on the way', E("GGSELBST.an && !GGSCHAU.B.laeuft && document.body.dataset.ggselbst === '1'"))
            ok = bis('tun', 30)
            s = stand()
            ck('at the trestles, the first task is the marking', ok and s['ph'] == 'tun' and s['L'][:2] == ['anzeichnen', 'saegen'], json.dumps(s))
            l, top = s['l'], s['top']
            halte([-l + 0.012, 0.03, top], 0.8)
            bild('b1_anlegen_daneben')
            n1 = kosten()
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
            # (the hand goes on from where it clicked, straight up and down)
            u = J("GGSELBST.S.zeig")
            x0, y0 = (u[0] + 1) / 2 * W, (1 - u[1]) / 2 * H
            P = [(0.12, 'c2_saegen_anfang'), (0.45, 'c3_saegen_mitte'), (0.8, 'c4_saegen_fast')]
            T, n = 0.0, 0
            steps(6)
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
            ck('back in the film, at the same step, it goes on after what was done', E(f"GGSCHAU.an && GGSCHAU.B.i === {i} && GGSCHAU.B.tf > 1 && GGSCHAU.B.laeuft && !GGSCHAU.B.hand && !document.querySelector('#ggselbst')"), str(E("[GGSCHAU.B.i, GGSCHAU.B.tf]")))
            # ---- Esc gives the step back at any time ----
            E("GGSELBST.starte()")
            bis('tun', 30)
            pg.keyboard.press('Escape')
            lib.until(pg, "!GGSELBST.an", 20)
            ck('Esc: back to watching, not out of it', E("GGSCHAU.an && !GGSELBST.an"))
            E("GGSCHAU.ende()")
            steps(6)
            ck('the end leaves nothing behind', E("!GGSCHAU.an && !scene0()" .replace('scene0()', "document.querySelector('#ggselbst')")))
        else:
            # ================================================ at the building ================================================
            GRIFF = "(art => { for (let n = 0; GGSELBST.S && GGSELBST.S.L[GGSELBST.S.k] && GGSELBST.S.L[GGSELBST.S.k].art !== art && n < 9; n++) { GGSELBST.S.ph = 'tun'; GGSELBST.lass(); } return GGSELBST.S && GGSELBST.S.L[GGSELBST.S.k] ? GGSELBST.S.L[GGSELBST.S.k].art : ''; })"

            # the film at the step with this title, the first piece of work of this kind in one's own hands
            def nimm(titel, art):
                i = E("GGSCHAU.B ? GGSCHAU.B.W.schritte.findIndex(s => s.titel.includes(%s)) : -1" % json.dumps(titel))
                E(f"GGSCHAU.B.zu({i})")
                steps(4)
                E("GGSELBST.starte()")
                da = E(f"{GRIFF}('{art}')")
                ok = bis('tun', 40)
                steps(3)
                print('note', titel, i, da, E("GGSELBST.S && GGSELBST.S.K && GGSELBST.S.K.S.id"), flush=True)
                return ok and da == art

            def zurueck():
                E("GGSELBST.ende()")
                lib.until(pg, "!GGSELBST.an", 20)
                steps(4)

            # a patient hand: the mouse a little further until the bubble stands; hoch: up and down, else left and right
            def libelle(hoch, t=9.0, ziel=0.4):
                q = {'x': W / 2, 'y': H / 2}
                pg.mouse.move(q['x'], q['y'])
                steps(2)
                ruhig = 0
                for _ in range(int(t / 0.05)):
                    x = E("GGSELBST.S.K.S.blase.x")
                    ruhig = ruhig + 1 if abs(x) < ziel else 0
                    if ruhig > 14:
                        break
                    d = max(-6.0, min(6.0, x * 0.55))
                    if abs(x) > ziel * 0.6:
                        if hoch:
                            q['y'] += d
                        else:
                            q['x'] += d
                    pg.mouse.move(q['x'], q['y'])
                    steps(1, 0.05)
                return E("GGSELBST.S.K.S.blase.x")

            E(f"GGSCHAU.starte({a}, {{ art: 'zuschauen', schritt: 5 }})")
            lib.until(pg, "GGSCHAU.B.P.da.every(w => { const e = GGSCHAU.B.LEUTE[w]; return e && e.fig && e.fig.da(); })", 120)
            steps(20)
            ck('the crew has come', E("GGSCHAU.B.P.da.every(w => { const e = GGSCHAU.B.LEUTE[w]; return e && e.fig && e.fig.da(); })"), str(E("GGSCHAU.B.LEUTE.map(e => e.fig && [e.fig.name, e.fig.da(), String(e.fig.fehler || '')].join(' ')).join(', ')")))
            n0 = kosten()
            def zu_zweit():
                # ---- the bearer itself: two carry it, one's own end onto the pencil marks ----
                ck('two carry the bearer', nimm('Lagerh', 'einpassen') and E("GGSELBST.S.K.S.ph") in ('heran', 'richten'))
                steps(8)
                bild('g1_zu_zweit')
                bis('richten', 8)
                steps(24)
                bild('g2_daneben')
                sagt = E("GGSELBST.S.K.S.hinweis")
                u = J("GGSELBST.S.zeig")
                for _ in range(300):
                    X = J("(K => { const X = K.S.last, m = K.P.bild([0, 0, 0.07])[2] * Math.tan(K.P.K.fov * Math.PI / 360); return [X.x, X.y, m]; })(GGSELBST.S.K)")
                    if max(abs(X[0]), abs(X[1])) < 0.0009:
                        break
                    u = [u[0] - X[0] * 0.09 / (X[2] * W / H), u[1] - X[1] * 0.09 / (X[2] * 1.25)]
                    pg.mouse.move((u[0] + 1) / 2 * W, (1 - u[1]) / 2 * H)
                    steps(1, 0.04)
                steps(14)
                bild('g3_auf_dem_riss')
                passt = E("GGSELBST.S.K.S.hinweis")
                ck('the other one says how far, and when it fits', 'Noch' in sagt and 'Passt' in passt, json.dumps([sagt, passt], ensure_ascii=False))
                klick()
                bis('karte', 8)
                steps(6)
                bild('g4_liegt')
                ck('the beam lies on its marks', J("GGSELBST.S.stufe")[-1] >= 2, json.dumps(J("GGSELBST.S.erg")[-1]))
                zurueck()

            def waage_bohren_schrauben():
                # ---- the level on a bearer: a wedge lifts its end ----
                ck('the level is laid on a real bearer', nimm('Lagerh', 'waage') and E("GGSELBST.S.K.S.ziel") == 'liegt')
                bis('stellen')
                steps(16)
                bild('a1_blase_am_ende')
                x = libelle(True)
                bild('a2_blase_steht')
                ck('the mouse pushes the wedge in until the bubble stands between the lines', abs(x) < 1.2, str(x))
                n1 = kosten()
                ms = J("(() => { const K = GGSELBST.S.K, t = performance.now(); for (let i = 0; i < 60; i++) K.takt(1 / 60); return +((performance.now() - t) / 60).toFixed(3); })()")
                print('note cost: film', n0, 'with the level', n1, 'ms per picture for hands and wood', ms, flush=True)
                klick()
                bis('karte', 12)
                steps(6)
                bild('a3_karte')
                ck('level: as a carpenter does it, or nearly', J("GGSELBST.S.stufe")[-1] >= 2, json.dumps(J("GGSELBST.S.erg")))
                # ---- drill and screw at the same bearer ----
                E("GGSELBST.weiter()")
                E(f"{GRIFF}('bohren')")
                ok = bis('ansetzen', 30) and bis('tun', 30)
                halte([0.02, 0.015, 0], 0.5)
                bild('b1_bohrer_sucht')
                halte([0, 0, 0], 1.0)
                ck('the bit finds the cross', ok and E("Math.hypot(GGSELBST.S.K.S.lx, GGSELBST.S.K.S.lv)") < 0.002)
                pg.mouse.down()
                steps(22, 0.05)
                bild('b2_bohrt')
                bis('schau', 12)
                pg.mouse.up()
                steps(8)
                bild('b3_loch')
                bis('karte', 8)
                ck('a pilot hole, nearly square', J("GGSELBST.S.erg").pop()['winkel'] < 9, json.dumps(J("GGSELBST.S.erg")[-1]))
                E("GGSELBST.weiter()")
                bis('schrauben', 30)
                bis('tun', 30)
                steps(10)
                bild('c1_schraube')
                pg.mouse.down()
                steps(26, 0.05)
                bild('c2_schraubt')
                for _ in range(200):
                    if E("(c => c.sitzt() && c.senk > 0.55)(GGSELBST.S.K.S.schraube())"):
                        break
                    steps(1, 0.04)
                pg.mouse.up()
                bis('karte', 8)
                steps(8)
                bild('c3_sitzt')
                ck('the screw sits flush', J("GGSELBST.S.stufe")[-1] >= 2, json.dumps(J("GGSELBST.S.erg")[-1]))
                zurueck()

            def wand():
                # ---- a wall just raised, seen along it ----
                ck('the level stands at the wall', nimm('Rückwand aufrichten', 'waage') and E("GGSELBST.S.K.S.ziel") == 'wand')
                bis('stellen')
                steps(16)
                bild('d1_wand')
                x = libelle(False)
                bild('d2_wand_im_lot')
                ck('the mouse pushes the wall upright', abs(x) < 1.2, str(x))
                klick()
                steps(26, 0.05)
                bild('d3_strebe')
                bis('karte', 12)
                zurueck()

            def pfosten():
                # ---- the gable post, up on the planks, in two directions ----
                ck('the level stands at the gable post', nimm('Giebelpfosten', 'waage') and E("GGSELBST.S.K.S.ziel") == 'steht')
                bis('stellen')
                steps(14)
                bild('e1_pfosten')
                libelle(False)
                klick()
                bis('legen', 6)
                bis('stellen', 6)
                steps(10)
                bild('e2_andere_seite')
                libelle(False)
                klick()
                bis('karte', 12)
                steps(4)
                bild('e3_karte')
                ck('upright both ways', J("GGSELBST.S.stufe")[-1] >= 2, json.dumps(J("GGSELBST.S.erg")[-1]))
                zurueck()

            def nagel():
                # ---- a nail: a tap, then three blows ----
                ck('a nail is to be driven', nimm('Schnurger', 'nageln'))
                KOPF = "(K => K.P.bild(K.S.oben ? [0, 0, K.S.kopfHoch()] : [0, -K.S.kopfHoch(), 0]))(GGSELBST.S.K)"

                def aufKopf(t):
                    for _ in range(int(t / 0.05)):
                        u = J(KOPF)
                        pg.mouse.move((u[0] + 1) / 2 * W, (1 - u[1]) / 2 * H)
                        steps(1, 0.05)

                aufKopf(1.4)
                bild('f1_nagel_halten')
                for n, t in enumerate([0.1, 0.8, 0.8, 0.8, 0.8, 0.8]):
                    if E("GGSELBST.S.K.S.ph !== 'nageln'"):
                        break
                    pg.mouse.down()
                    aufKopf(t)
                    if n == 1:
                        bild('f2_ausgeholt')
                    pg.mouse.up()
                    steps(3, 0.04)
                    if n == 1:
                        bild('f3_schlag')
                    aufKopf(0.5)
                bis('karte', 8)
                steps(6)
                bild('f4_sitzt')
                ck('a tap and three or four blows', J("GGSELBST.S.stufe")[-1] >= 2, json.dumps(J("GGSELBST.S.erg")[-1]))
                zurueck()

            def zu_fuss():
                ck('the film goes on as if nothing had been', E("GGSCHAU.an && !GGSCHAU.B.hand && GGSCHAU.B.laeuft"))
                # ---- on foot: a runner walks to the marker and presses E; at a grip his own hands take over ----
                E("GGSCHAU.B.zu(5); GGSCHAU.wechsle('selbst')")
                steps(6)
                LAUF = """(n => { const M = GGMIT.M, P = GAME.P, A = GGMIT.AKT, R = GGSCHREIN, B = GGSCHAU.B; if (!window.LAUF) window.LAUF = { weg: null, k: '', e: 0 }; const L = window.LAUF;
                  for (let j = 0; j < n && !GGSELBST.an; j++) { GAME.step(0.05); if (!GGMIT.M || PLAY.hold) continue;
                    // (what is only fetched, carried, taken away is left to the others, as with the key N)
                    if (GGMIT.M.mein && GGMIT.M.mein.art !== 'griff') { GGMIT.lass(); L.n = (L.n || 0) + 1; continue; }
                    const p = GGMIT.M.tat && A.pos(); if (!p) continue;
                    const d = Math.hypot(p[0] - P.x, p[1] - P.y);
                    if (d < A.r() * 0.6) { P.yaw = Math.atan2(p[0] - P.x, p[1] - P.y) * 180 / Math.PI; if (PLAY.best && PLAY.best.id === 'mit:tun' && GGMIT.M.tat.geht) { const w = GGMIT.M.tat.label; (L.was = L.was || {})[w] = (L.was[w] || 0) + 1; PLAY.primary(); L.e++; L.weg = null; } continue; }
                    const a = B.vonOrt(P.x, P.y), z = B.vonOrt(p[0], p[1]), k = z.map(v => v.toFixed(2)).join();
                    if (!L.weg || L.k !== k) { L.weg = { w: R.wegAus(R.pfad(GGMIT.M.F, a, z, []).p), s: 0 }; L.k = k; }
                    L.weg.s += 0.125; const q = B.zuOrt(...R.aufWeg(L.weg.w, L.weg.s, [0, 0])); P.yaw = P.body = Math.atan2(q[0] - P.x, q[1] - P.y) * 180 / Math.PI; P.x = q[0]; P.y = q[1]; }
                  return JSON.stringify({ i: M && M.i, e: L.e, an: GGSELBST.an }); })"""
                for _ in range(90):
                    z = json.loads(E(f"{LAUF}(20)"))
                    if z['an']:
                        break
                if not z['an']:
                    print('note on foot, stuck:', json.dumps(J("(M => ({ was: LAUF.was, tat: M.tat && { label: M.tat.label, geht: !!M.tat.geht, hold: M.tat.hold, art: M.tat.art, r: M.tat.r }, mein: M.mein && { art: M.mein.art, ph: M.mein.ph, lauf: !!M.mein.lauf, stand: M.mein.stand, griff: M.mein.G && M.mein.G.art }, hand: !!M.hand, probe: !!M.probe, pause: M.pause, best: PLAY.best && PLAY.best.id, hold: !!PLAY.hold, platz: M.mein && M.mein.Z && M.mein.Z[0] && ((w, a) => [Math.hypot(w[0] - GAME.P.x, w[1] - GAME.P.y), Math.hypot(a[0] - GAME.P.x, a[1] - GAME.P.y)].map(x => +x.toFixed(2)))(GGSCHAU.B.zuOrt(M.mein.Z[0].x, M.mein.Z[0].y), GGSCHAU.B.zuOrt(M.mein.an[0], M.mein.an[1])), mode: GAME.P.mode, geschick: GGLEBEN.einstellung('probe') }))(GGMIT.M)"), ensure_ascii=False), flush=True)
                ck('on foot E gives the grip into one’s own hands', z['an'] and E("!!GGSELBST.S.G"), json.dumps(z))
                if z['an']:
                    f0 = E("GGMIT.M.J.filter(q => q.stand === 'fertig').length")
                    ok = bis('tun', 40)
                    steps(10)
                    bild('h1_zu_fuss')
                    print('note on foot:', E("GGSELBST.S && GGSELBST.S.L[0].art"), flush=True)
                    E("GGSELBST.lass()")
                    lib.until(pg, "!GGSELBST.an", 20)
                    steps(12)
                    bild('h2_danach')
                    f1 = E("GGMIT.M.J.filter(q => q.stand === 'fertig').length")
                    ck('left to the figure it is done, and one walks on', ok and f1 > f0 and E("GAME.P.mode") == 'walk', json.dumps([f0, f1]))

            for f in (zu_zweit, waage_bohren_schrauben, wand, pfosten, nagel, zu_fuss):
                if NUR and f.__name__ not in NUR:
                    continue
                try:
                    f()
                except Exception as e:
                    ck(f.__name__ + ' ran to its end', False, repr(e)[:400])
                    E("GGSELBST.an && GGSELBST.ende({ sofort: true })")
                    steps(4)
            E("GGSCHAU.ende()")
            steps(6)
            ck('the end leaves nothing behind', E("!GGSCHAU.an && !document.querySelector('#ggselbst') && !GAME.scene.children.some(o => o.name === 'selbst')"))
        okgl, gl = lib.check_gl(pg, 16)
        ck('no broken shader', okgl, json.dumps(gl)[:300])
    except Exception as e:
        ck('the test ran to its end', False, repr(e)[:900])
    ck.errors(errs)
ck.done()

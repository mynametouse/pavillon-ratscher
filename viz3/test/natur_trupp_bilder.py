# natur-trupp: how it looks when one, two, three … build – a series of pictures to look at, without the panels, near the people: the same
# moments of a garden house (and of a pergola) with crews of different size, in the freest place of the garden as it really lies and as it is
# today, with the garage (`?gg=1&lage=echt&bauphase=0`). Checks go along with every picture: standing feet stay on the ground, hands are at the
# tool, and on every picture of the film in between the tool lies in the hand. Pictures in out/natur_trupp_bilder/: <step>_<crew>_<moment>.png
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9214 --serve natur_trupp_bilder
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_trupp_bilder')
ck = lib.Checks('natur_trupp_bilder')
# (what it shows, the step's title, crews, moments: shares of the film, or the art of a grip – then in the middle of it, close to who does it)
FOLGEN = [
    ('laube', 'pause', 'Rückwand liegend', [4], ['trinken']),
    ('laube', 'liegend', 'Rückwand liegend', [3, 6], [0.65]),
    ('laube', 'saegen', 'Musterpaar', [3], ['saegen']),
    ('laube', 'wand', 'Rückwand aufrichten', [1, 2, 4], [0.1, 0.3, 0.45, 'haemmern', 'schrauben']),
    ('laube', 'dielen', 'Dielen', [2, 4], [0.3, 'schrauben']),
    ('laube', 'sparren', 'Sparrenpaare', [2, 3], [0.6]),
    ('laube', 'zeichen', 'Vordeckbahn', [4], ['winken']),
    ('pergola', 'pfetten', 'Pfetten', [1, 2], [0.4, 0.62, 'setzen']),
]
PLATZ = """(() => { const f = GGSCHAU.frei(0); let b = null;
  for (let x = -16; x <= 16; x++) for (let y = -40; y <= 30; y++) { if (!f(x, y)) continue; let r = 0.5;
    for (; r < 9; r += 0.5) { let ok = true; for (let a = 0; a < 6.28 && ok; a += 0.4) ok = f(x + r * Math.cos(a), y + r * Math.sin(a)); if (!ok) break; }
    if (!b || r > b[2]) b = [x, y, r]; } return b; })()"""
# played in small steps up to film second z: how often a tool was away from the hand that holds it, and the worst of it
SPIELE = """((i, z) => { const B = GGSCHAU.B, F = window.__TB = window.__TB || { n: 0, weg: 0, max: 0, wo: '' };
  for (let n = 0; n < 1500 && B.i === i && B.tf < z; n++) { B.takt(0.04);
    for (const w of B.P.da) { const f = B.LEUTE[w].fig, q = f && f._ && f._.K; if (!q || !q.W) continue; const d = f._.DB.abstand().R; if (d < 0) continue;
      F.n++; if (d > 0.05) F.weg++; if (d > F.max) { F.max = +d.toFixed(3); F.wo = B.W.schritte[i].titel + ' ' + B.tf.toFixed(1) + ' s ' + f.name + ' ' + q.art; } } }
  return B.tf; })"""
# when somebody does a grip of this art in the film: the middle of the first one, and who
WANN = """((art) => { const B = GGSCHAU.B, g = B.D.griffe.filter(g => g.art === art).sort((a, b) => a.a - b.a)[0]; if (!g) return null;
  const F = B.D.film, t = (g.a + g.b) / 2; let k = 0; while (k < F.t.length - 1 && k * F.dt < t) k++; return [F.t[k], g.wer]; })"""
AUS = "(() => { const e = document.createElement('style'); e.textContent = '#ggschau,#ggleben,#gg,.gg-app,#ggbar{visibility:hidden!important}'; document.head.appendChild(e); })()"

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1100, 700, errs, tier='mittel')
    lib.boot(pg, port, '?gg=1&lage=echt&bauphase=0')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-trupp-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        p = J(PLATZ)
        print('place', p, flush=True)
        E(AUS)
        schlecht, fehlt = [], []
        jetzt, a = None, 0
        for typ, name, titel, leute, wann in FOLGEN:
            if typ != jetzt:
                if jetzt:
                    E(f"GGSCHAU.ende(); GBAU.remove({a})")
                    steps(6)
                a = E(f"GBAU.add('{typ}', {p[0]}, {p[1]}, {{ az: 180 }})")
                steps(8)
                E(f"GBAU.select({a}); GG.ansicht('vogel')")
                steps(20)
                E(f"GGSCHAU.starte({a}, {{ art: 'zuschauen' }})")
                steps(2)
                # (the building site is mown: the vegetation template's map of it worked out at once, not 3 ms a frame)
                E("(() => { let n = 0; while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && n < 20000) { BWKARTE.tick(); n++; } return n; })()")
                steps(2)
                jetzt = typ
            i = E("GGSCHAU.B.W.schritte.findIndex(s => s.titel.includes(%s))" % json.dumps(titel))
            if i < 0:
                ck('the step ' + titel, False)
                continue
            for n in leute:
                E("GGTRUPP.setze({ n: %d })" % n)
                lib.until(pg, "GGSCHAU.B.P.da.every(w => { const e = GGSCHAU.B.LEUTE[w]; return e && e.fig && e.fig.da(); })", 90)
                E(f"(() => {{ const B = GGSCHAU.B; B.folge(true); B.zu({i}); B.spiel(true); B.springe(); }})()")
                L = []
                for k in wann:
                    if isinstance(k, str):
                        q = J(f"{WANN}({json.dumps(k)})")
                        if q:
                            L.append((q[0], k, q[1]))
                        else:
                            fehlt.append([titel, n, k])
                    else:
                        L.append((E("GGSCHAU.B.D.dauer") * k, f'{int(k * 100):02d}', None))
                for z, was, wer in sorted(L, key=lambda e: e[0]):
                    # played up to there in small steps, so that the figures walk and work their way into the moment
                    E(f"{SPIELE}({i}, {z}); GGSCHAU.B.springe()")
                    m = J("""GGSCHAU.B.P.da.map(w => { const f = GGSCHAU.B.LEUTE[w].fig, o = GGSCHAU.B.S.leute[w], q = f.mess;
                      return [f.name, o.g ? o.g.art : o.tut, +q.hand.toFixed(3), +q.spitze.toFixed(3), +q.fuss.toFixed(3)]; })""")
                    for q in m:
                        if q[1] in ('schrauben', 'haemmern', 'messen', 'saegen', 'bohren', 'wasserwaage') and q[2] > 0.06:
                            schlecht.append([name, n, was] + q)
                    if wer is None:
                        E("(() => { const P = GAME.P; GAME.orbit(P.az, Math.min(24, P.el), Math.min(6.2, P.r), P.tgt); })()")
                    else:
                        # close to who does it, from the side of his hands
                        js = """(w => { const f = GGSCHAU.B.LEUTE[w].fig.g, V = f.position, H = -f.rotation.y * 180 / Math.PI;
                          GAME.orbit((H + 782) % 360, 12, 2.9, [V.x, -V.z, V.y + 0.95]); })(WER)"""
                        E(js.replace('WER', str(wer)))
                    steps(1, 0.001)
                    lib.page_shot(pg, OUT, f'{name}_{n}_{was}')
                    print('   ', json.dumps(m, ensure_ascii=False), flush=True)
        # the leaf „Mit wie vielen?“ of the booklet
        E("GGSCHAU.ende()")
        steps(4)
        with pg.expect_popup(timeout=60000) as pi:
            E(f"GGHEFT.oeffne({a})")
        h = pi.value
        h.wait_for_function("document.querySelectorAll('.seite').length > 0", timeout=240000, polling=500)
        s = h.locator('.seite', has_text='Dieses Heft rechnet').first
        s.screenshot(path=os.path.join(OUT, 'heft_leute.png'), timeout=40000)
        print('shot heft_leute', flush=True)
        ck('the booklet says what it means with so many', 'Dafür fehlt allein eine Hand' in s.text_content(), s.text_content()[:200])
        h.close()
        ck('hands are at the tools in every picture', len(schlecht) == 0, json.dumps(schlecht, ensure_ascii=False)[:900])
        ck('every scene of the list occurs in the film', not fehlt, json.dumps(fehlt, ensure_ascii=False))
        w = J('window.__TB')
        ck('… and in the film between them the tool lies in the hand', w['n'] > 200 and w['weg'] <= w['n'] * 0.01, json.dumps(w, ensure_ascii=False))
    except Exception as e:
        ck('the test ran to its end', False, repr(e)[:900])
    ck.errors(errs)
ck.done()

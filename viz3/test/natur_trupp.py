# natur-trupp: how many build along (gbau/gb_trupp.js, gg/gg_schau_trupp.js, gg_schau_buch.js) in the workplace of the garden mode, where the
# garden really lies, as it is today (`?gg=1&lage=echt&bauphase=0`). The row of heads stands in the section „Echt bauen“ with one line under it;
# two raise a wall in two goes, one alone puts it on a trestle, four in one go; six have side work; the number changes while the film runs and
# while one builds along; figures of those who are not there are not to be seen; the clock follows. The meadow is mown round the building as long
# as somebody builds. Pictures in out/natur_trupp/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9214 --serve natur_trupp
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_trupp')
ck = lib.Checks('natur_trupp')
# the freest place on the plot of today: [x, y, how far it is free round it]
PLATZ = """(() => { const f = GGSCHAU.frei(0); let b = null;
  for (let x = -16; x <= 16; x++) for (let y = -40; y <= 30; y++) { if (!f(x, y)) continue; let r = 0.5;
    for (; r < 9; r += 0.5) { let ok = true; for (let a = 0; a < 6.28 && ok; a += 0.4) ok = f(x + r * Math.cos(a), y + r * Math.sin(a)); if (!ok) break; }
    if (!b || r > b[2]) b = [x, y, r]; } return b; })()"""
# the vegetation template's map of the site worked out to the end (3 ms a frame otherwise); then what grows at the building's middle, 1.6 m
# beside its wall and 30 m away: the classes of bewuchs/bw_arten.js (17: a turf mown short)
WIESE = """(([x, y, hx]) => { let n = 0; while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && n < 20000) { BWKARTE.tick(); n++; }
  return [[x, y], [x + hx + 1.6, y], [x - hx - 1.6, y], [x, y - 30]].map(p => BWKARTE.codeAt(p[0], p[1]) & 31); })"""
# the row of heads and its line in the box sel: how high, does the line lie under the heads, what is to be read
REIHE = """(sel => { const T = document.querySelector(sel + ' .gg-trupp'), K = T && T.querySelector('.gg-koepfe'), p = T && T.querySelector('p');
  if (!p) return null; const t = T.getBoundingClientRect(), k = K.getBoundingClientRect(), q = p.getBoundingClientRect(),
    zeigt = [...T.querySelectorAll('p, i')].filter(e => { const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden'; });
  return { h: Math.round(t.height), koepfe: K.querySelectorAll('button').length, reihe: new Set([...K.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().top))).size,
    unter: q.top >= k.bottom - 0.5, breit: p.scrollWidth <= p.clientWidth + 1 && q.right <= t.right + 1, text: zeigt.map(e => e.textContent) }; })"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 768, errs, tier='mittel')
    lib.boot(pg, port, '?gg=1&lage=echt&bauphase=0')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def bild(name):
        steps(2)
        raf()
        lib.page_shot(pg, OUT, name)

    # step i played up to the share k of its film, the camera at its place
    def bei(i, k, name=None):
        E(f"(() => {{ const B = GGSCHAU.B; B.zu({i}); B.spiel(true); B.springe(); }})()")
        E(f"(() => {{ const B = GGSCHAU.B, z = B.D.dauer * {k}; for (let n = 0; n < 900 && B.i === {i} && B.tf < z; n++) B.takt(0.05); B.springe(); }})()")
        if name:
            bild(name)

    # (building along, one of them is the game's own figure: ich)
    def da(n, ich=-1):
        lib.until(pg, "GGSCHAU.B.P.da.every(w => { const e = GGSCHAU.B.LEUTE[w]; return w === %d || (e && e.fig && e.fig.da()); })" % ich, 90)
        steps(2)
        return J("({ da: GGSCHAU.B.P.da, zu: GGSCHAU.B.LEUTE.filter(e => e.fig && e.fig.g.visible).map(e => e.w), i: GGSCHAU.B.i, puppen: GGSCHAU.B.LEUTE.filter(e => e.pup).length })")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-trupp-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        p = J(PLATZ)
        print('place', p, flush=True)
        a = E(f"GBAU.add('laube', {p[0]}, {p[1]}, {{ az: 180 }})")
        steps(8)
        time.sleep(0.4)
        E(f"GBAU.select({a}); GG.ansicht('vogel')")
        steps(30)
        raf()
        # ---- before: the row of heads in the section ----
        R0 = "({ n: document.querySelectorAll('#ggeig .gg-koepfe button').length, da: document.querySelectorAll('#ggeig .gg-koepfe button.da').length, t: (document.querySelector('#ggeig .gg-trupp p') || {}).textContent || '' })"
        r4 = J(R0)
        ck('six heads in the section, four of them there, and what that means', r4['n'] == 6 and r4['da'] == 4 and r4['t'].startswith('Zu viert etwa '), json.dumps(r4, ensure_ascii=False))
        E("document.querySelector('#ggeig .gg-koepfe [data-trupp=\"2\"]').click()")
        # (the panel is drawn anew with the next frame)
        steps(2)
        raf(3)
        r2 = J(R0)
        tage = J("[1, 2, 4, 6].map(n => { const E = GBTRUPP.plan(GGSCHAU.plan(GB3D.LIVE.get(%d).B), { ...GGTRUPP.wahl(), n }); return [n, E.tage, +E.stunden.toFixed(1)]; })" % a)
        ck('a click on the second head: two, and it takes longer', r2['da'] == 2 and r2['t'].startswith('Zu zweit etwa ') and r2['t'] != r4['t'] and tage[0][2] > tage[1][2] > tage[2][2], json.dumps([r2, tage], ensure_ascii=False))
        # (folded to one line in the tidied panel: opened to look at it)
        E("document.querySelectorAll('#ggeig details.gg-trupp-falt').forEach(d => (d.open = true)); document.querySelector('#ggeig .gg-schau-ein').scrollIntoView({ block: 'center' })")
        raf(2)
        q = J(REIHE + "('#ggeig')")
        ck('compact: the heads in one row, one line under them', q and q['reihe'] == 1 and q['unter'] and q['breit'] and q['h'] <= 56 and len(q['text']) == 1, json.dumps(q, ensure_ascii=False))
        bild('a1_abschnitt')
        pg.mouse.move(*J("(() => { const r = document.querySelector('#ggeig .gg-koepfe [data-trupp=\"1\"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()"))
        raf(2)
        q1 = J(REIHE + "('#ggeig')")
        ck('pointing at a head: what that many would mean, in the place of the line', q1 and len(q1['text']) == 1 and q1['text'][0].startswith('Allein etwa ') and q1['h'] == q['h'], json.dumps(q1, ensure_ascii=False))
        pg.mouse.move(683, 300)
        # ---- watching with two ----
        w0 = J(WIESE + f"([{p[0]}, {p[1]}, 1.5])")
        i = E("GGSCHAU.plan(GB3D.LIVE.get(%d).B).schritte.findIndex(s => s.richtet)" % a)
        t0 = time.time()
        E("document.querySelector('#ggeig [data-schau=\"zu\"]').click()")
        steps(2)
        d2 = da(2)
        ck('two are on the site, nobody else', d2['da'] == [0, 1] and d2['zu'] == [0, 1], json.dumps(d2))
        w1 = J(WIESE + f"([{p[0]}, {p[1]}, 1.5])")
        ck('the building site is mown, the garden beyond it is not', w1[:3] == [17, 17, 17] and w1[3] == w0[3] != 17, json.dumps([w0, w1]))
        q = J(REIHE + "('.gg-schau-karte')")
        ck('on the card as well: one line under the heads', q and q['unter'] and q['breit'] and len(q['text']) == 1 and q['text'][0].startswith('Zu zweit etwa '), json.dumps(q, ensure_ascii=False))
        bei(i, 0.24, 'b2_wand_zu_zweit')
        u = J("({ uhr: document.querySelector('.gg-schau-uhr').textContent, karte: document.querySelector('.gg-schau-karte').textContent, hilfe: GGSCHAU.B.D.hilfen.map(q => q.art) })")
        ck('the clock of the building site, the hint for two, the trestles', 'Tag' in u['uhr'] and 'Zu zweit' in u['karte'] and 'bock' in u['hilfe'], json.dumps(u, ensure_ascii=False)[:700])
        # ---- the number changed in the film, at the same step ----
        E("document.querySelector('.gg-schau-karte [data-trupp=\"1\"]').click()")
        d1 = da(1)
        ck('one click: alone, at the same step, the other is gone', d1['da'] == [0] and d1['zu'] == [0] and d1['i'] == i, json.dumps(d1))
        bei(i, 0.24, 'b1_wand_allein')
        E("document.querySelector('.gg-schau-karte [data-trupp=\"6\"]').click()")
        steps(6, 0.1)
        d6 = da(6)
        ck('six: the two helpers come', d6['da'] == [0, 1, 2, 3, 4, 5] and len(d6['zu']) == 6 and d6['puppen'] == 0, json.dumps(d6))
        bei(i, 0.3, 'b6_wand_zu_sechst')
        neben = J("(() => { const B = GGSCHAU.B; B.zu(6); return { neben: B.D.griffe.filter(g => g.neben).map(g => g.art), wer: [...new Set(B.D.griffe.map(g => g.wer))].length }; })()")
        ck('six at a floor: some of them work beside it', len(neben['neben']) > 0 and neben['wer'] >= 5, json.dumps(neben))
        bei(6, 0.45, 'c6_boden')
        E("GGTRUPP.setze({ n: 3 })")
        da(3)
        bei(6, 0.45, 'c3_boden')
        okgl, gl = lib.check_gl(pg, 16)
        ck('no broken shader', okgl, json.dumps(gl)[:300])
        # ---- building along, alone, then somebody comes ----
        E("GGTRUPP.setze({ n: 1 })")
        E("GGSCHAU.B.zu(6); GGSCHAU.wechsle('selbst')")
        steps(6)
        m1 = J("({ da: GGMIT.M.DA.map(a => a.w), j: GGMIT.M.J.length, zwei: GGMIT.M.J.filter(u => u.zwei).length, mein: !!GGMIT.M.mein, kopf: document.querySelectorAll('#ggmit .gg-koepfe button.da').length })")
        ck('building alone: nobody else, nothing that asks for two', m1['da'] == [0] and m1['zwei'] == 0 and m1['mein'] and m1['kopf'] == 1, json.dumps(m1))
        E("GGMIT.lass()")
        steps(3)
        f1 = E("GGMIT.M.J.filter(u => u.stand === 'fertig').length")
        E("document.querySelector('#ggmit [data-trupp=\"3\"]').click()")
        # (first of its kind alone: my part of it is left to them until there is something to share)
        for _ in range(10):
            steps(3, 0.1)
            if E("GGMIT.M.J.some(u => u.stand === 'dran' && !u.trupp.includes(0))"):
                break
            E("GGMIT.lass()")
        m3 = J("({ da: GGMIT.M.DA.map(a => a.w), fertig: GGMIT.M.J.filter(u => u.stand === 'fertig').length, dran: GGMIT.M.J.filter(u => u.stand === 'dran' && !u.trupp.includes(0)).length, i: GGMIT.M.i })")
        ck('two come along: what was done stays done, they set to work', m3['da'] == [0, 1, 2] and m3['fertig'] >= f1 and m3['dran'] > 0 and m3['i'] == 6, json.dumps([f1, m3]))
        da(3, 0)
        for _ in range(20):
            E("GAME.step(0.1)")
        bild('d3_mitbauen')
        E("GGSCHAU.ende()")
        steps(6)
        z = J("({ an: GGSCHAU.an, fig: [0, 1, 2, 3, 4, 5].filter(w => { const f = GGHAND.figur(w); return f && f.g.visible; }), n: JSON.parse(localStorage.getItem('pav-trupp-v1') || '{}').n })")
        ck('the end: nobody stands about, the number is kept', not z['an'] and not z['fig'] and z['n'] == 3, json.dumps(z))
        w2 = J(WIESE + f"([{p[0]}, {p[1]}, 1.5])")
        ck('… and the meadow stands again as before', w2 == w0, json.dumps([w0, w2]))
        # ---- slabs lie on the ground: no blade through them, short grass beside
        E(f"GBAU.remove({a})")
        steps(4)
        t = E(f"GBAU.add('platten', {p[0]}, {p[1]}, {{ az: 180 }})")
        steps(8)
        E(f"GGSCHAU.starte({t}, {{ art: 'zuschauen' }})")
        steps(2)
        w3 = J(WIESE + f"([{p[0]}, {p[1]}, 1.5])")
        E("(() => { const B = GGSCHAU.B; B.zu(B.N - 1); B.spiel(true); B.springe(); for (let n = 0; n < 60; n++) B.takt(0.05); B.springe(); })()")
        bild('e_platten')
        E("GGSCHAU.ende()")
        steps(4)
        ck('slabs: nothing grows through them, beside them it is mown', w3[0] == 0 and w3[1:3] == [17, 17], json.dumps(w3))
    except Exception as e:
        ck('the test ran to its end', False, repr(e)[:900])
    ck.errors(errs)
ck.done()

# v27-arten (docs/features/natur-v27.md): trees and shrubs that stand already, of forty-six kinds, set with the real mouse – from above, in the plan, on foot, one after the other, in the
# size of the wheel and of + and −, taken back one by one, there again after loading anew – and what they look like and cost (gbau/gb_baumart.js, gg/gg_bestand.js).
# The same without a browser, every number: viz3/test/nachbau/arten.mjs.
#   python3 viz3/test/run.py --serve v27_arten            (:setzen, :bogen, :reihe  one part)
#   setzen  the mouse, the costs of none, of one and of two hundred trees, no new shader program
#   bogen   every kind alone on the open meadow from about ten metres, on a day in January, May, June and October: out/v27_arten/<kind>_<month>.jpg (small)
#   reihe   kinds beside each other as one sees them on a walk: out/v27_arten/reihe_<n>_<month>.jpg
import sys, os, json, time, traceback, statistics
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
TEILE = ['setzen', 'bogen', 'reihe']
WAS = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else TEILE) if a in TEILE] or TEILE
OUT = lib.out('v27_arten')
ck = lib.Checks('v27_arten' + ('' if WAS == TEILE else '_' + '_'.join(WAS)))
TAGE = [('januar', 20), ('april', 110), ('bluete', 121), ('mai', 138), ('juni', 172), ('oktober', 290)]   # the three spring days: only what blooms then
REIHEN = [['birch', 'kopfweide', 'kastanie', 'saeulenpappel', 'kiefer'], ['trauerweide', 'linde', 'eiche', 'spruce'], ['apple', 'cherry', 'birne', 'pflaume', 'walnuss'], ['hasel', 'holunder', 'flieder', 'forsythie', 'weissdorn', 'hundsrose', 'brombeere']]
T0 = time.time()
HELP = r"""window.VA = {
  cv: () => document.querySelector('#stage canvas'),
  // the pixel where one sees a place of the site
  px(x, y) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, GBBAUMART.boden(x, y), -y), r = VA.cv().getBoundingClientRect(); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    return v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 ? [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height] : null; },
  baeume: () => (GBBEST.grundState() || []).filter(q => q[0] === 'neu'),
  kosten() { const R = GAME.R; GAME.shot(); R.info.autoReset = false; R.info.reset(); GAME.shot(); const o = { calls: R.info.render.calls, tris: R.info.render.triangles, programs: R.info.programs.filter(p => !p.pavAnkunft).length }; R.info.autoReset = true; return o; },
  // the page's own computing for one step of the world (ms, the middle one of n), the camera walking on
  schritt(n) { const L = []; for (let i = 0; i < n; i++) { GAME.cam.position.x += 0.4; const t = performance.now(); GAME.step(0.033); L.push(performance.now() - t); } L.sort((a, b) => a - b); return +L[n >> 1].toFixed(2); },
  // open ground: no measured tree and no wall within m metres (the camera stands as far off as a tree is high) – the nearest such place to the garden
  wiese(m) { const T = (RATSCHER.treeRecs || []).concat((SITE.trees || []).map(t => { const q = GBLAGE.baum(t); return { x: q[0], y: q[1] }; })), W = RATSCHER.walls || [], S = GPLAN.site().buildings.flatMap(b => b.foot); let best = null;
    for (let x = -300; x <= 300; x += 10) for (let y = -300; y <= 300; y += 10) { const d = Math.hypot(x, y); if (d < 45 || d > 380 || (best && d >= best[2])) continue;
      if (Math.abs(STREAM.across(x, y)) < 14 || T.some(t => Math.abs(t.x - x) < m && Math.abs(t.y - y) < m) || S.some(q => Math.hypot(q[0] - x, q[1] - y) < m)) continue;
      let ok = true; for (let i = 0; ok && i + 3 < W.length; i += 4) if (Math.hypot((W[i] + W[i + 2]) / 2 - x, (W[i + 1] + W[i + 3]) / 2 - y) < m) ok = false;
      if (ok && !GGBEST.setzGrund(x, y)) best = [x, y, d]; } return best; },
  blick(p, z, f) { const g = (a, b) => { const q = KERN.ground(a, b); return Number.isFinite(q) ? q : 0; }, dx = z[0] - p[0], dy = z[1] - p[1], e = g(p[0], p[1]) + p[2], t = g(z[0], z[1]) + z[2];
    GAME.view(p[0], p[1], e, (Math.atan2(dx, dy) * 180) / Math.PI, (Math.atan2(t - e, Math.hypot(dx, dy)) * 180) / Math.PI, f); return 0; },
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')

    def steps(n=3, dt=0.05):
        for _ in range(n): E(f'GAME.step({dt})')

    def raf(n=2):
        for _ in range(n): E('new Promise(r => requestAnimationFrame(() => r()))')

    def ansicht(v):
        E(f"GGANSICHT.geh('{v}', {{ sofort: true, ganz: true }}); 0"); steps(8); raf(2)

    def an():  # the planner is on, nothing of a welcome in the way
        E(HELP)
        if not E('!!(window.GG && GG.on)'): E("KERN.scenario('gartenbau').run(); 0")
        steps(12); lib.until(pg, 'GG.on && RATSCHER.ready && GPLAN.ready', 90); E('window.GGNEU && GGNEU.zu && GGNEU.zu(); 0'); steps(4)

    def klick(x, y):
        p = J(f'VA.px({x}, {y})')
        if not p: return False
        pg.mouse.move(p[0] - 3, p[1]); pg.mouse.move(*p); steps(1); pg.mouse.down(); pg.mouse.up(); steps(3); raf(1); return True

    baeume = lambda: J('VA.baeume()')
    nah = lambda q, x, y, t=0.5: abs(q[2] - x) < t and abs(q[3] - y) < t

    def setzen():
        ansicht('vogel'); E("GAME.orbit(200, 42, 80, [20, 20, 0]); 0"); steps(6); lib.settle_light(pg)
        k0 = J('VA.kosten()'); s0 = E('VA.schritt(15)')
        z0 = J("({ z: GBBAUMART.zustand(), da: TREEG.children.some(q => q.name === 'Bestand: gesetzte Bäume') })")
        ck('nothing of all this is built or drawn before the first tree is set', z0['z']['gebaut'] == 0 and z0['z']['netze'] == 0 and not z0['da'], json.dumps(z0))
        E("GG.arm('heutebaum', 'birch'); GAME.orbit(200, 50, 90, [20, 20, 0]); 0"); steps(4)
        orte = [[30, 24], [38, 22], [44, 28], [70, 40]]; E('GAME.shot()'); p0 = lib.progs_liste(pg)
        for x, y in orte: klick(x, y)
        E('GAME.shot()')
        p1 = lib.progs_liste(pg); neu = lib.progs_neu(p0, p1)
        ck('the first trees bring no shader program', not neu, json.dumps(neu)[:900])
        B = baeume()
        ck('four clicks from above set four birches where one clicked, the neighbours’ ground too', len(B) == 4 and all(q[4] == 'birch' and nah(q, *o) for q, o in zip(B, orte)), json.dumps(B))
        p = J('VA.px(52, 50)'); pg.mouse.move(p[0] - 4, p[1]); pg.mouse.move(*p); steps(2)
        g = J("GBBAUMART.zustand().netze"); lib.shot(pg, OUT, 'a_vier_birken_und_eine_in_der_hand')
        hand0 = J('GGBEST.inDerHand()'); pg.mouse.wheel(0, -120); steps(2); hand1 = J('GGBEST.inDerHand()')
        pg.keyboard.press('Minus'); pg.keyboard.press('Minus'); steps(1); hand2 = J('GGBEST.inDerHand()')
        pg.keyboard.press('+'); pg.keyboard.press('+'); steps(1); hand3 = J('GGBEST.inDerHand()')
        ck('the birch stays in the hand; the wheel and + and − choose its size', hand0 and hand0['h'] == 12 and hand1['h'] == 20 and hand2['h'] < 12 and hand3['h'] == 20 and g > 0, json.dumps([hand0, hand1, hand2, hand3]))
        klick(52, 50); B = baeume()
        ck('an old birch set', len(B) == 5 and B[4][5] == 20, json.dumps(B[-1]))
        pg.keyboard.press('Escape'); steps(3); ck('Esc puts it away', not J('GG.armiert'))
        lib.shot(pg, OUT, 'b_fuenf_birken')
        for i in (4, 3):
            pg.keyboard.press('Control+z'); steps(3)
            ck(f'one „Rückgängig“, one tree: {i} stand', len(baeume()) == i, json.dumps(len(baeume())))
        # in the plan
        ansicht('plan'); E("GG.arm('heutebaum', 'spruce'); 0"); steps(3); klick(-6, 26); B = baeume()
        ck('in the plan a click sets a spruce there', len(B) == 4 and B[3][4] == 'spruce' and nah(B[3], -6, 26, 0.7), json.dumps(B[-1])); E('GG.arm(null); 0')
        # on foot
        E("GGANSICHT.geh('fuss', { sofort: true, x: 24, y: 24, yaw: 60 }); GAME.setView3 && GAME.setView3(false); GG.arm('heutebaum', 'flieder'); GAME.view(24, 24, KERN.ground(24, 24) + 1.62, 60, -14); 0"); steps(4)
        r = J("(r => [r.left + r.width * 0.6, r.top + r.height * 0.55])(VA.cv().getBoundingClientRect())")
        pg.mouse.move(r[0] - 5, r[1]); pg.mouse.move(*r); steps(3); lib.shot(pg, OUT, 'c_zu_fuss_in_der_hand'); pg.mouse.down(); pg.mouse.up(); steps(3); B = baeume(); q = B[-1]; d = ((q[2] - 24) ** 2 + (q[3] - 24) ** 2) ** 0.5
        ck('on foot a click sets a lilac on the ground one looks at', len(B) == 5 and q[4] == 'flieder' and 2 < d < 25, json.dumps([q, round(d, 1)])); E('GG.arm(null); 0'); steps(2); lib.shot(pg, OUT, 'd_zu_fuss_gesetzt')
        vor = baeume(); E('SITEPLAN.sichere(); 0'); steps(2)
        ansicht('vogel'); E("GAME.orbit(200, 42, 80, [20, 20, 0]); 0"); steps(6); k1 = J('VA.kosten()'); p2 = lib.progs_liste(pg)
        # ---- two hundred
        E("window.L200 = []; for (let i = 0; i < 200; i++) { const a = Object.keys(GBBESTREIN.ARTEN)[(i * 7) % 46], r = 18 + i * 0.32, x = 20 + Math.cos(i * 2.4) * r, y = 20 + Math.sin(i * 2.4) * r; L200.push(['neu', 1000 + i, +x.toFixed(2), +y.toFixed(2), a, ...GBBESTREIN.groesse(a, 2)]); } GBBEST.grund(L200); GBBAUMART.jetzt(); 0")
        steps(6); k2 = J('VA.kosten()'); neu2 = lib.progs_neu(p2, lib.progs_liste(pg)); lib.shot(pg, OUT, 'e_zweihundert')
        # (the trodden ground and the bloom of forty-six new kinds are worked out once, in small bites: then a step costs what it costs)
        steps(120); s2 = E('VA.schritt(15)')
        print('     costs: nothing set', json.dumps(k0), s0, 'ms a step · five trees', json.dumps(k1), '· two hundred of forty-six kinds', json.dumps(k2), s2, 'ms', flush=True)
        ck('two hundred trees of every kind: at most one draw call and a half a tree, no new shader program, a step of the world hardly longer', k2['calls'] - k0['calls'] <= 300 and not neu2 and s2 < s0 + 6, json.dumps([k0, k1, k2, s0, s2, neu2])[:1500])
        E("GBBEST.grund(L200.map(q => [q[0], q[1], q[2], q[3], 'birch', 12, 2.6])); GBBAUMART.jetzt(); 0"); steps(4); k3 = J('VA.kosten()')
        ck('two hundred birches: a handful of draw calls', k3['calls'] - k0['calls'] <= 24, json.dumps([k0, k3]))
        # ---- loaded anew
        E(f"GBBEST.grund({json.dumps(vor)}); SITEPLAN.sichere(); 0"); steps(2)
        lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); an(); nun = baeume()
        ck('loaded anew every tree stands where it was set', nun == vor and J('GBBAUMART.zustand().baeume') == len(vor), json.dumps([vor, nun]))

    def bogen():
        o = J('VA.wiese(40)') or J('VA.wiese(30)'); ck('there is open ground for the pictures', bool(o), json.dumps(o))
        pg.set_viewport_size({'width': 620, 'height': 700}); steps(2); raf(2)
        A = J("Object.entries(GBBESTREIN.ARTEN).map(([a, q]) => [a, q.h, q.r, q.gruppe])"); n = 0
        E("GGANSICHT.geh('fuss', { sofort: true, x: %s, y: %s }); GAME.setView3 && GAME.setView3(false); document.body.classList.add('nur-bild'); 0" % (o[0], o[1] - 12)); steps(4)
        for monat, tag in TAGE:
            E(f'LAUBJAHR.setze({tag}); 0'); steps(8); lib.settle_light(pg)
            for a, h, r, gr in A:
                try:
                    if monat in ('april', 'bluete', 'mai') and not E(f"(b => !!b && b.von <= {tag} && {tag} < b.bis)((GBBAUMREIN.LOOK['{a}'] || {{}}).bl)"): continue
                    d = max(10 if h > 6 else 5, h * 1.2)
                    E(f"GBBEST.grund([['neu', 0, {o[0]}, {o[1]}, '{a}', {h}, {r}]]); VA.blick([{o[0] + d * 0.5}, {o[1] - d * 0.86}, 1.62], [{o[0]}, {o[1]}, {h * 0.47}], 52); GBBAUMART.jetzt(); 0")
                    steps(3); lib.shot(pg, OUT, f'{a}_{monat}', 0.85); n += 1
                except Exception as ex: traceback.print_exc(); ck(f'{a} {monat}: taken', False, repr(ex)[:200])
            print('     ', monat, round(time.time() - T0), 's', flush=True)
        Z = J('GBBAUMART.zustand()')
        ck('a picture of every kind in January, June and October', n >= 3 * len(A), n)
        ck('every kind has a shape', Z['gebaut'] >= 20, json.dumps([Z['gebaut'], Z['ms']]))
        pg.set_viewport_size({'width': 1280, 'height': 760}); steps(2); raf(2)

    def reihe():
        o = J('VA.wiese(40)') or J('VA.wiese(30)')
        for monat, tag in [t for t in TAGE if t[0] not in ('april', 'bluete')]:
            E(f'LAUBJAHR.setze({tag}); 0'); steps(8); lib.settle_light(pg)
            for i, L in enumerate(REIHEN):
                G = J(f"{json.dumps(L)}.map(a => [a, ...GBBESTREIN.groesse(a, 2)])"); x, S = 0, []
                for a, h, r in G: S.append(['neu', len(S), round(x + r, 2), 0, a, h, r]); x += 2 * r + 0.8
                hoch = max(q[5] for q in S); d = max(12, x * 0.62, hoch * 0.95)
                for q in S: q[2] = round(o[0] + q[2] - x / 2, 2); q[3] = o[1] + (q[1] % 2) * 1.5
                E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {o[0]}, y: {o[1] - d} }}); GAME.setView3 && GAME.setView3(false); GBBEST.grund({json.dumps(S)}); VA.blick([{o[0]}, {o[1] - d}, 1.62], [{o[0]}, {o[1]}, {hoch * 0.42}], 60); GBBAUMART.jetzt(); 0")
                steps(6); lib.shot(pg, OUT, f'reihe_{i + 1}_{monat}', 0.88)
        ck('the rows are taken', True)

    try:
        lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site'); 0"); an()
        lib.settle_light(pg)
        for w in WAS: {'setzen': setzen, 'bogen': bogen, 'reihe': reihe}[w](); print('part', w, round(time.time() - T0), 's', flush=True)
        ok, gl = lib.check_gl(pg)
        ck('no broken shader, at most 16 textures', ok, json.dumps([gl['maxFrag'], gl['maxVert'], gl['bad'], gl['broken']])[:600])
    except Exception as ex:
        traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
        try: lib.page_shot(pg, OUT, 'x_fehler')
        except Exception: pass
ck.errors(errs)
ck.done()

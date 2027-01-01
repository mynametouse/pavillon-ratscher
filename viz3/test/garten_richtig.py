# garten-richtig (V20v): the big trees of today can be put right, and drafts are kept as files – checks with a real mouse and keys.
# Falko, 10.12.2026: „… dass die bestehenden Bäume, die schon da sind, also die großen Bäume, nicht verschoben werden können. Denn die
# stehen ja teilweise nicht an der echten Position, aber könnte ich mit ein paar Klicks an die richtige schieben und dann eben muss ich
# auch speichern können.“ – and it shall hold everywhere: the planner, every draft, the game, other devices.
#   - a tree of today chosen in the plan is dragged and pushed with the arrow keys: its instances (bark, crown, every level), its
#     trunk's collider and its place in the site's list go along; that is no change of the draft but of the plan of the site, kept in
#     this browser at once; one step of „Rückgängig“ each (gbau/gb_bestand.js, gg/gg_bestand.js, world/siteplan.js)
#   - in the Vogelblick it is taken at its foot and at the tree itself; a click alone does not push it
#   - the meshes' bounding spheres follow (a tree moved far is still drawn); felled in a draft and standing again it stands right
#   - every draft and „Vorher“ show it right; a published plan brings its trees along, a plan from before leaves them
#   - after loading the page anew it stands right from the start, and what is painted round its trunk too (garden/heute_frueh.js)
#   - a draft as a file: saved as a download, loaded into a free draft – things, plants and the changes of today (gg/gg_datei.js);
#     a copy of a draft keeps what it changes of today
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9073 --serve garten_richtig
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_richtig')
ck = lib.Checks('garten_richtig')

HELP = """window.RI = {
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  baum(i) { const b = GBBEST.baum(i); return b ? { x: b.x, y: b.y, xs: b.xs, ys: b.ys, r: b.r, h: b.h, weg: b.weg, richtig: b.richtig, g: GBBEST.grundVon(i), liste: [SITE.trees[i][0], SITE.trees[i][1]] } : null; },
  // where its instances stand ([x, y, size] each) and whether every mesh that draws them has them inside its bounding sphere
  inst(i) { const R = BAUMREG.get(i), m = new THREE.Matrix4(), p = new THREE.Vector3(); let drin = true; const L = R.inst.map(([im, j]) => { im.getMatrixAt(j, m); const e = m.elements;
      p.set(e[12], e[13], e[14]); for (const q of im.parent.children) if (q.isInstancedMesh && q.instanceMatrix === im.instanceMatrix && q.boundingSphere && q.boundingSphere.distanceToPoint(p) > 0.01) drin = false;
      return [Math.round(e[12] * 100) / 100, Math.round(-e[14] * 100) / 100, Math.round(Math.hypot(e[0], e[1], e[2]) * 100) / 100]; });
    return { n: L.length, x: L.length ? L[0][0] : null, y: L.length ? L[0][1] : null, gleich: L.every(q => Math.abs(q[0] - L[0][0]) < 0.6 && Math.abs(q[1] - L[0][1]) < 0.6), leer: L.every(q => q[2] === 0), drin }; },
  col(i) { const R = BAUMREG.get(i), e = R.col != null ? GAME.COL[R.col] : null; return e ? { x: Math.round((e[0] + e[1]) * 50) / 100, y: Math.round((e[2] + e[3]) * 50) / 100, aus: e[7] >= 1e8 } : null; },
  site(i) { const b = GBBEST.baum(i); return GPLAN.site().trees.some(q => Math.abs(q[0] - b.x) < 0.011 && Math.abs(q[1] - b.y) < 0.011); },
  lager() { try { const st = JSON.parse(localStorage.getItem('pav-site') || 'null'); return st && st.heute ? st.heute.baum : null; } catch (e) { return 'kaputt'; } },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def landen(n=120):
        k = 0
        while k < n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1

    def sicht(v):
        E(f"GGANSICHT.geh('{v}', {{ sofort: true, ganz: true }})")
        steps(8)
        landen()
        raf(2)

    def drag(p0, p1, n=6):
        lib.erst_klick(pg, p0)
        steps(1)
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n, steps=2)
            steps(1)
        pg.mouse.up()
        steps(4)
        raf(2)

    nah = lambda a, b, tol=0.08: abs(a - b) <= tol

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        # the garden's trees of today; the one to put right: the tallest
        T = J("GGBEST.baeume().map(b => ({ idx: b.idx, h: b.h, r: b.r, x: b.x, y: b.y }))")
        t = sorted([q for q in T if q['h'] >= 6], key=lambda q: -q['h'])[0]
        i = t['idx']
        i0 = J(f"RI.inst({i})")
        c0 = J(f"RI.col({i})")
        ck('the garden has big trees of today, each drawn by instances at its place with a trunk that stops the walker; nothing is put right yet',
           len(T) >= 3 and i0['n'] >= 1 and i0['gleich'] and nah(i0['x'], t['x'], 0.6) and nah(i0['y'], t['y'], 0.6) and c0 and nah(c0['x'], t['x'], 0.02) and not c0['aus']
           and J("GBBEST.grundState()") == [] and J("RI.lager()") is None,
           json.dumps([len(T), t, i0, c0]))
        # ---- the plan: a tap at its trunk chooses it, a drag puts it right
        sicht('plan')
        E(f"GAME.P.tx = {t['x']}; GAME.P.ty = {t['y']}; GAME.P.th = Math.min(GAME.P.th, 26)")
        steps(3)
        raf(2)
        p0 = J(f"RI.scr({t['x']}, {t['y']}, 0)")
        pg.mouse.click(p0[0], p0[1])
        steps(3)
        raf(2)
        st = J("""({ sel: GG.sel, an: GGBEST.S.an, knopf: (q => q && q.getAttribute('aria-pressed'))(document.querySelector('#ggeig [data-gbest="zieh"]')),
          hin: document.body.textContent.includes('ziehen stellt ihn richtig'), ring: !!document.querySelector('#topsvg .gg-best-wahl'), kopf: (document.querySelector('#ggeig .gg-eh small') || {}).textContent,
          h4: [...document.querySelectorAll('#ggeig section[data-teil="baum-heute"] h4')].map(q => q.textContent) })""")
        ck('a tap at the trunk in the plan chooses the tree: „Verschieben“ is on, the line under the bar says that a drag puts it right – everywhere –, a ring shows where to take it',
           st['sel'] == {'art': 'baum', 'id': i} and st['an'] == f'b:{i}' and st['knopf'] == 'true' and st['hin'] and st['ring'] and st['kopf'] == 'steht heute im Garten'
           and st['h4'] == ['Richtigstellen', 'In diesem Entwurf'],
           json.dumps(st, ensure_ascii=False))
        p1 = J(f"RI.scr({t['x'] + 3}, {t['y'] + 1.5}, 0)")
        drag(p0, p1, 6)
        b1 = J(f"RI.baum({i})")
        i1 = J(f"RI.inst({i})")
        c1 = J(f"RI.col({i})")
        s1 = J(f"RI.site({i})")
        l1 = J("RI.lager()")
        best1 = J("GBAU.state.best")
        linie = E("!!document.querySelector('#topsvg line.gg-best-von')")
        ck('dragged 3 m east and 1.5 m north in the plan: instances, trunk, the site’s list and the advisers’ site have it there; the draft is untouched; this browser’s plan of the site has it at once, named by where the site has the tree; a line leads from there',
           b1['richtig'] and b1['g'] and nah(b1['g']['dx'], 3, 0.25) and nah(b1['g']['dy'], 1.5, 0.25)
           and nah(i1['x'] - i0['x'], b1['g']['dx'], 0.02) and nah(i1['y'] - i0['y'], b1['g']['dy'], 0.02) and i1['drin']
           and nah(c1['x'] - c0['x'], b1['g']['dx'], 0.02) and nah(c1['y'] - c0['y'], b1['g']['dy'], 0.02) and s1
           and nah(b1['liste'][0], b1['xs'] + b1['g']['dx'], 0.011) and best1 == {}
           and l1 == [[b1['xs'], b1['ys'], b1['g']['dx'], b1['g']['dy']]] and linie,
           json.dumps([b1, i0, i1, c0, c1, s1, l1, best1, linie]))
        lib.page_shot(pg, OUT, 'a_baum_im_plan')
        txt = E("(document.querySelector('#ggeig .gg-note') || {}).textContent || ''")
        ck('the properties say how far it was put right and that it holds everywhere; „Zurück zum Grundstand“ and „Teilen …“ for the other devices are offered',
           'Richtiggestellt' in txt and 'überall' in txt and E("""!!document.querySelector('#ggeig [data-gbest="zur"]') && !!document.querySelector('#ggeig [data-gbest="teilen"]')"""), txt)
        # ---- the arrow keys: a row of pushes is one step
        pg.keyboard.press('ArrowRight')
        pg.keyboard.press('ArrowRight')
        pg.keyboard.press('Shift+ArrowDown')
        steps(2)
        b2 = J(f"RI.baum({i})")
        ck('arrow keys: two to the right are 20 cm east, Shift+down 1 m south', nah(b2['g']['dx'] - b1['g']['dx'], 0.2, 0.011) and nah(b2['g']['dy'] - b1['g']['dy'], -1, 0.011), json.dumps([b1['g'], b2['g']]))
        pg.keyboard.press('Control+z')
        steps(3)
        b3 = J(f"RI.baum({i})")
        pg.keyboard.press('Control+z')
        steps(3)
        b4 = J(f"RI.baum({i})")
        i4 = J(f"RI.inst({i})")
        c4 = J(f"RI.col({i})")
        l4 = J("RI.lager()")
        ck('„Rückgängig“ once takes the three pushes back, once more the drag: the tree stands where the site has it – instances, trunk, the list, this browser’s plan',
           b3['g'] == b1['g'] and not b4['richtig'] and b4['g'] is None and nah(i4['x'], i0['x'], 0.011) and nah(i4['y'], i0['y'], 0.011) and nah(c4['x'], c0['x'], 0.011)
           and b4['liste'] == [b4['xs'], b4['ys']] and l4 is None, json.dumps([b3, b4, i4, c4, l4]))
        pg.keyboard.press('Control+y')
        steps(3)
        # ---- the Vogelblick: a click alone leaves it; taken at its foot; taken at the tree itself
        b5 = J(f"RI.baum({i})")
        sicht('vogel')
        E(f"GAME.orbit(200, 50, 30, [{b5['x']}, {b5['y']}, 2])")
        steps(6)
        E(f"GG.waehle('baum', {i})")
        steps(3)
        raf(2)
        f0 = J(f"RI.scr({b5['x']}, {b5['y']}, 0.1)")
        pg.mouse.move(f0[0], f0[1])
        pg.mouse.down()
        pg.mouse.up()
        steps(2)
        b6 = J(f"RI.baum({i})")
        f1 = J(f"RI.scr({b5['x'] - 2}, {b5['y'] - 1}, 0.1)")
        drag(f0, f1, 6)
        b7 = J(f"RI.baum({i})")
        ck('the Vogelblick: a click on the chosen tree does not push it; dragged at its foot it goes 2 m west and 1 m south',
           b6['g'] == b5['g'] and nah(b7['g']['dx'] - b5['g']['dx'], -2, 0.3) and nah(b7['g']['dy'] - b5['g']['dy'], -1, 0.3) and J("GG.sel") == {'art': 'baum', 'id': i},
           json.dumps([b5['g'], b6['g'], b7['g']]))
        # at the tree itself: a point of its trunk well above the ground (the ground under the pointer lies far behind the tree there)
        E(f"GAME.orbit(200, 30, 30, [{b7['x']}, {b7['y']}, 2])")
        steps(6)
        raf(2)
        hoch = J(f"""(() => {{ for (const z of [1.2, 1.6, 2, 0.8, 2.6, 3.2]) {{ const p = RI.scr({b7['x']}, {b7['y']}, z), g = SITEPLAN.ground({{ clientX: p[0], clientY: p[1] }});
            const e = document.elementFromPoint(p[0], p[1]); if (!e || e.tagName !== 'CANVAS' || !g) continue;
            const far = Math.hypot(g[0] - {b7['x']}, g[1] - {b7['y']}); if (far > GBBEST.rechtecke('b:{i}')[0].hx * 1.5) return {{ p, far, z }}; }} return null; }})()""")
        if hoch:
            q0 = hoch['p']
            drag(q0, [q0[0] + 90, q0[1] + 10], 6)
            b8 = J(f"RI.baum({i})")
            ck('taken at the trunk above the ground (where the ground under the pointer is out of its reach): it follows the pointer',
               abs(b8['g']['dx'] - b7['g']['dx']) + abs(b8['g']['dy'] - b7['g']['dy']) > 0.5, json.dumps([hoch, b7['g'], b8['g']]))
        else:
            ck('taken at the trunk above the ground: a point of the trunk outside the reach of its foot was found', False, 'no such point in the picture')
        lib.page_shot(pg, OUT, 'b_baum_im_vogelblick')
        # ---- put far away: the meshes' spheres follow; felled in the draft and standing again
        E(f"GGBEST.richte({i}, {{ dx: 24, dy: -6 }})")
        steps(3)
        i9 = J(f"RI.inst({i})")
        ck('put 24 m away: every mesh that draws the tree has it inside its bounding sphere', nah(i9['x'] - i0['x'], 24, 0.02) and nah(i9['y'] - i0['y'], -6, 0.02) and i9['drin'], json.dumps(i9))
        E(f"GGBEST.richte({i}, {{ dx: 2, dy: 1 }})")
        steps(2)
        E(f"GBAU.baum({i}, true)")
        steps(3)
        w1 = J(f"({{ i: RI.inst({i}), c: RI.col({i}), b: RI.baum({i}), an: GGBEST.S.an, n: GPLAN.site().trees.length }})")
        E(f"GBAU.baum({i}, false)")
        steps(3)
        w2 = J(f"({{ i: RI.inst({i}), c: RI.col({i}), b: RI.baum({i}), site: RI.site({i}), n: GPLAN.site().trees.length }})")
        ck('the tree put right and felled in the draft: nothing drawn, no trunk, not in the site, not to be dragged; standing again it stands right',
           w1['i']['leer'] and w1['c']['aus'] and w1['b']['weg'] and w1['an'] is None and w1['n'] == w2['n'] - 1
           and not w2['i']['leer'] and not w2['c']['aus'] and nah(w2['i']['x'] - i0['x'], 2, 0.02) and nah(w2['c']['x'] - c0['x'], 2, 0.02) and w2['site'],
           json.dumps([w1, w2]))
        # ---- everywhere: another draft and „Vorher“ show it right
        E("GG.entwurf.zeige('B')")
        steps(6)
        eB = J(f"({{ b: RI.baum({i}), i: RI.inst({i}) }})")
        E("GGANSICHT.vorher(true)")
        steps(3)
        eV = J(f"RI.inst({i})")
        E("GGANSICHT.vorher(false)")
        steps(3)
        E("GG.entwurf.zeige('A')")
        steps(6)
        ck('it holds everywhere: draft B and „Vorher“ show the tree where it was put right', eB['b']['richtig'] and nah(eB['i']['x'] - i0['x'], 2, 0.02) and nah(eV['x'] - i0['x'], 2, 0.02), json.dumps([eB, eV]))
        # ---- „Teilen …“ opens the share box over the workplace; a published plan brings its trees, one from before leaves them
        E(f"GG.waehle('baum', {i})")
        steps(2)
        raf(2)
        pg.click('#ggeig [data-gbest="teilen"]')
        raf(2)
        sh = J("""(() => { const b = document.getElementById('sharebox'), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + 20);
          return { offen: !b.hidden, oben: !!e && b.contains(e), code: !!document.getElementById('sh-export') }; })()""")
        pl = J("SITEPLAN.fullState()")
        E("document.querySelector('#sharebox .x').click()")
        raf(2)
        ck('„Teilen …“ opens the share box on top of the workplace; the plan to publish carries the tree put right',
           sh == {'offen': True, 'oben': True, 'code': True} and pl.get('hv') == 1 and pl['site'].get('heute', {}).get('baum') == [[b1['xs'], b1['ys'], 2, 1]], json.dumps([sh, pl.get('site')]))
        E("SITEPLAN.applyFull({ v: 1, ts: 1, site: { v: 1, bld: {}, fences: null } })")
        steps(3)
        a1 = J(f"RI.baum({i})")
        E(f"SITEPLAN.applyFull({{ v: 1, hv: 1, ts: 2, site: {{ v: 1, bld: {{}}, fences: null, heute: {{ baum: [[{b1['xs'] + 0.1}, {b1['ys'] - 0.1}, -1.5, 0.5], [9999, 9999, 1, 1], 'unsinn', [{b1['xs']}, {b1['ys']}, 500, 0]] }} }} }})")
        steps(3)
        a2 = J(f"({{ b: RI.baum({i}), i: RI.inst({i}), l: RI.lager() }})")
        E("SITEPLAN.applyFull({ v: 1, hv: 1, ts: 3, site: { v: 1, bld: {}, fences: null } })")
        steps(3)
        a3 = J(f"({{ b: RI.baum({i}), i: RI.inst({i}), l: RI.lager() }})")
        ck('a plan from before trees could be put right leaves them; a published plan of today brings its own (the tree found by its place in the site, nonsense left out) and is kept in this browser; one without any puts them all back',
           a1['g'] == {'dx': 2, 'dy': 1} and a2['b']['g'] == {'dx': -1.5, 'dy': 0.5} and nah(a2['i']['x'] - i0['x'], -1.5, 0.02) and a2['l'] == [[b1['xs'], b1['ys'], -1.5, 0.5]]
           and a3['b']['g'] is None and nah(a3['i']['x'], i0['x'], 0.011) and a3['l'] is None,
           json.dumps([a1, a2, a3]))
        # ---- (V20w) a small thing and a building of today moved in the draft are taken over as today
        E("GG.entwurf.zeige('A')")
        steps(6)
        DG = "(() => { const d = GBBEST.dinge().find(q => q.key === 'h:bank'); let l = null; try { l = (JSON.parse(localStorage.getItem('pav-site') || 'null').heute || {}).ding || null; } catch (e) {} return { c: d.r.c, az: d.r.az, aend: GBBEST.aend('h:bank'), basis: GBBEST.basis('h:bank'), lager: l, best: GBAU.state.best['h:bank'] || null }; })()"
        k0 = J(DG)
        E("GBAU.bestand('h:bank', { dx: 1.5, dy: -0.5, da: 30 })")
        E("GG.waehle('heute', 'bank')")
        steps(3)
        raf(2)
        k1 = J(DG)
        kn = E("""!!document.querySelector('#ggeig [data-gbest="heute"]')""")
        pg.click('#ggeig [data-gbest="heute"]')
        steps(4)
        raf(2)
        k2 = J(DG)
        ziel = {'dx': 1.5, 'dy': -0.5, 'da': 30}
        ck('the white bench moved and turned in the draft, „Als Heute übernehmen“: it stands where it stood, but the plan of the site has the change and the draft has let go of it; kept in this browser',
           kn and k1['aend'] and k1['c'] != k0['c'] and k2['aend'] is None and k2['best'] is None and k2['basis'] == ziel
           and nah(k2['c'][0], k1['c'][0], 0.011) and nah(k2['c'][1], k1['c'][1], 0.011) and k2['az'] == k1['az'] and k2['lager'] == {'bank': ziel},
           json.dumps([k0, k1, k2]))
        pg.keyboard.press('Control+z')
        steps(4)
        k4 = J(DG)
        pg.keyboard.press('Control+y')
        steps(4)
        k5 = J(DG)
        E("GG.entwurf.zeige('B')")
        steps(6)
        k3 = J(DG)
        E("GG.entwurf.zeige('A')")
        steps(6)
        ck('draft B shows the bench where it was taken over as today', nah(k3['c'][0], k1['c'][0], 0.011) and nah(k3['c'][1], k1['c'][1], 0.011) and k3['az'] == k1['az'] and k3['aend'] is None, json.dumps(k3))
        ck('one „Rückgängig“ takes both back – the draft has its change again, the plan of the site is as before, the bench has not moved; „Wiederholen“ takes it over again',
           k4['aend'] == {'dx': 1.5, 'dy': -0.5, 'da': 30, 'weg': False} and k4['basis'] == {'dx': 0, 'dy': 0, 'da': 0} and k4['lager'] is None and nah(k4['c'][0], k1['c'][0], 0.011)
           and k5['aend'] is None and k5['basis'] == ziel and nah(k5['c'][0], k1['c'][0], 0.011), json.dumps([k4, k5]))
        E("GG.waehle('heute', 'bank')")
        steps(2)
        raf(2)
        txt = E("document.querySelector('#ggeig').textContent")
        pg.click('#ggeig [data-gbest="grund0"]')
        steps(4)
        k6 = J(DG)
        ck('the bench put right says so; „Zurück zum Grundstand“ puts it where the model has it', 'Richtiggestellt' in txt and k6['basis'] == {'dx': 0, 'dy': 0, 'da': 0} and nah(k6['c'][0], k0['c'][0], 0.011) and k6['lager'] is None, json.dumps(k6))
        pg.keyboard.press('Control+z')
        steps(4)
        k7 = J(DG)
        BG = "({ dx: BUILD.greenhouse.dx, dy: BUILD.greenhouse.dy, da: BUILD.greenhouse.da, aend: GBBEST.aend('greenhouse'), plan: SITEPLAN.siteState().bld.greenhouse || null, basis: GBBEST.basis('greenhouse') })"
        g0 = J(BG)
        E("GBAU.bestand('greenhouse', { dx: 1, dy: 0.5 })")
        E("GG.waehle('bestand', 'greenhouse')")
        steps(3)
        raf(2)
        g1 = J(BG)
        pg.click('#ggeig [data-gbest="heute"]')
        steps(4)
        raf(2)
        g2 = J(BG)
        pg.keyboard.press('Control+z')
        steps(4)
        g3 = J(BG)
        ck('the greenhouse moved in the draft, „Als Heute übernehmen“: the plan of the site has it there, the draft has no change, it has not moved; „Rückgängig“ gives the draft its change back',
           g1['aend'] and nah(g1['dx'] - g0['dx'], 1, 0.011) and g2['aend'] is None and g2['plan'] and nah(g2['plan']['dx'] - g0['basis']['dx'], 1, 0.011) and nah(g2['plan']['dy'] - g0['basis']['dy'], 0.5, 0.011)
           and nah(g2['dx'], g1['dx'], 0.011) and nah(g2['dy'], g1['dy'], 0.011) and g3['aend'] == {'dx': 1, 'dy': 0.5, 'da': 0, 'weg': False} and nah(g3['dx'], g1['dx'], 0.011) and g3['plan'] == g0['plan'],
           json.dumps([g0, g1, g2, g3]))
        E("GBAU.bestand('greenhouse', null)")
        steps(3)
        # ---- a draft as a file: a planned thing and a small thing of today taken away – saved, loaded into a free draft; a copy keeps the change of today
        E("GG.entwurf.zeige('A')")
        steps(6)
        E("GBAU.add('gartenbank', 3, -27, {})")
        E("GBAU.bestand('h:tank', { weg: true })")
        E("GBAU.draftName('A', 'Bäume richtig')")
        E(f"GGBEST.richte({i}, {{ dx: 2, dy: 1 }})")
        steps(4)
        pk = J("GGDATEI.paket()")
        e0 = pk['entwuerfe'][0] if pk.get('entwuerfe') else {}
        ck('the file of the draft shown: its name, the planned bench and the tank taken away – the tree put right is not the draft’s',
           pk.get('art') == 'pavillon-ratscher-entwurf' and pk.get('v') == 1 and len(pk['entwuerfe']) == 1 and e0['name'] == 'Bäume richtig'
           and [q['typ'] for q in e0['items']] == ['gartenbank'] and e0['best'] == {'h:tank': {'dx': 0, 'dy': 0, 'da': 0, 'weg': True}},
           json.dumps(pk, ensure_ascii=False)[:400])
        pg.click('#ggtop [data-gg="entwplus"]')
        raf(2)
        kn = J("[...document.querySelectorAll('#ggpop [data-akt]')].map(b => [b.dataset.akt, b.disabled])")
        with pg.expect_download() as dl:
            pg.click('#ggpop [data-akt="dateieiner"]')
        d = dl.value
        pfad = os.path.join(OUT, 'entwurf.json')
        d.save_as(pfad)
        inh = json.load(open(pfad, encoding='utf-8'))
        ck('„Diesen Entwurf sichern“ downloads a file named after the draft and the day, with the same content',
           ['dateieiner', False] in kn and ['dateialle', False] in kn and ['dateiladen', False] in kn
           and d.suggested_filename.startswith('Garten-Baume-richtig-') and d.suggested_filename.endswith('.json') and inh['entwuerfe'][0]['best'] == e0['best'] and inh['entwuerfe'][0]['items'] == e0['items'],
           json.dumps([d.suggested_filename, kn]))
        used0 = J("GBAU.ALLE.filter(k => GBAU.draftUsed(k))")
        if not E("!!document.querySelector('#ggpop [data-akt=\"dateiladen\"]')"):
            pg.click('#ggtop [data-gg="entwplus"]')
            raf(2)
        with pg.expect_file_chooser() as fc:
            pg.click('#ggpop [data-akt="dateiladen"]')
        fc.value.set_files(pfad)
        for _ in range(30):
            if len(J("GBAU.ALLE.filter(k => GBAU.draftUsed(k))")) > len(used0):
                break
            time.sleep(0.1)
        steps(6)
        raf(2)
        g = J("({ used: GBAU.ALLE.filter(k => GBAU.draftUsed(k)), cur: GBAU.state.entw.cur, name: GBAU.draftName(GBAU.state.entw.cur), typen: GBAU.state.items.map(q => q.typ), best: GBAU.state.best, tank: GBBEST.weg('h:tank') })")
        ck('„Aus Datei laden …“ puts it into a free draft and shows it: name, bench, the tank away – nothing replaced',
           len(g['used']) == len(used0) + 1 and g['cur'] not in used0 and g['name'] == 'Bäume richtig' and g['typen'] == ['gartenbank'] and g['best'] == e0['best'] and g['tank'],
           json.dumps(g, ensure_ascii=False))
        E("GBAU.clear()")
        E("GBAU.bestand('h:bank', { dx: 1, dy: 0 })")
        steps(3)
        pg.click('#ggtop [data-gg="entwplus"]') if not E("!!document.querySelector('#ggpop [data-akt=\"entwkopie\"]')") else None
        raf(2)
        kn2 = J("[...document.querySelectorAll('#ggpop [data-akt]')].map(b => [b.dataset.akt, b.disabled])")
        von = E("GBAU.state.entw.cur")
        pg.click('#ggpop [data-akt="entwkopie"]')
        steps(6)
        raf(2)
        kp = J("({ k: GBAU.state.entw.cur, best: GBAU.state.best })")
        ck('a draft that only changes something of today is not „leer“: it can be copied and saved, and the copy has the change (it had been left out)',
           ['entwkopie', False] in kn2 and ['dateieiner', False] in kn2 and kp['k'] != von and kp['best'] == {'h:bank': {'dx': 1, 'dy': 0, 'da': 0, 'weg': False}}, json.dumps([kn2, von, kp]))
        # all drafts in one file; what is no draft file is said so; broken parts are left out
        n0 = len(J("GBAU.ALLE.filter(k => GBAU.draftUsed(k))"))
        al = J("GGDATEI.paket(GBAU.ALLE.filter(k => GBAU.draftUsed(k))).entwuerfe.map(e => e.k)")
        r1 = J("GGDATEI.lies('kein json')")
        r2 = J("GGDATEI.lies(JSON.stringify({ art: 'etwas anderes', v: 1, entwuerfe: [] }))")
        r3 = J("""GGDATEI.lies(JSON.stringify({ art: 'pavillon-ratscher-entwurf', v: 1, entwuerfe: [{ name: 7, items: [{ typ: 'gibtesnicht', x: 1, y: 1 }, { typ: 'gartenbank', x: 'a', y: 2 }, { typ: 'gartenbank', x: 5, y: -20 }],
          pflanzen: 'nein', best: { 'b:3': { dx: 3 }, 'h:tank': { dx: 1, dy: 0 }, unsinn: 4, baeume: ['x', -3] } }] }))""")
        steps(4)
        g3 = J("({ typen: GBAU.state.items.map(q => q.typ), best: GBAU.state.best, name: GBAU.draftName(GBAU.state.entw.cur) })")
        ck('all used drafts go into one file; a text that is no draft file is refused; unknown types, broken numbers and unknown keys of a file are left out',
           len(al) == n0 and not r1['ok'] and not r2['ok'] and r3['ok'] and r3['n'] == 1 and g3['typen'] == ['gartenbank'] and g3['best'] == {'h:tank': {'dx': 1, 'dy': 0, 'da': 0, 'weg': False}} and g3['name'] == '',
           json.dumps([al, r1, r2, r3, g3], ensure_ascii=False))
        lib.page_shot(pg, OUT, 'c_datei')
        # ---- loaded anew: the tree stands right from the start – in the game too –, and what is painted round its trunk
        soll = J(f"RI.baum({i})")
        bank = J("GBBEST.basis('h:bank')")
        lib.garten(pg, port, '')
        E(HELP)
        steps(6)
        n1 = J(f"""({{ b: RI.baum({i}), i: RI.inst({i}), c: RI.col({i}), start: [...HEUTEFIX.START], ort: HEUTEFIX.orte()[{i}].slice(0, 2), orig: HEUTEFIX.ORIG[{i}], modus: !!(window.GG && GG.on),
          bank: GBBEST.basis('h:bank'), bankc: GBBEST.dinge().find(q => q.key === 'h:bank').r.c }})""")
        ck('the page loaded anew, outside the garden mode: the tree stands where it was put right – instances, trunk, the site’s list –, the worn disc, the litter and the tufts were laid there; the bench stands where it was taken over as today',
           not n1['modus'] and n1['b']['g'] == soll['g'] == {'dx': 2, 'dy': 1} and nah(n1['i']['x'] - i0['x'], 2, 0.02) and nah(n1['i']['y'] - i0['y'], 1, 0.02) and nah(n1['c']['x'] - c0['x'], 2, 0.02)
           and n1['start'] == [[i, [2, 1]]] and nah(n1['ort'][0], n1['orig'][0] + 2, 0.011) and nah(n1['ort'][1], n1['orig'][1] + 1, 0.011) and n1['b']['liste'] == n1['ort']
           and bank == {'dx': 1.5, 'dy': -0.5, 'da': 30} and n1['bank'] == bank and nah(n1['bankc'][0], k7['c'][0], 0.011) and nah(n1['bankc'][1], k7['c'][1], 0.011) and nah(k7['c'][0], k1['c'][0], 0.011),
           json.dumps([n1, bank, k7, k1]))
        E("localStorage.removeItem('pav-site'); localStorage.removeItem('pav-gbau-v1')")
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

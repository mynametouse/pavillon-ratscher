# garten-tempo (V20u): „Garten gestalten“ quick and easy to take hold of – checks with a real mouse and keys.
# Falko, 10.12.2026: what slows him down while designing is stuttering, functions he does not find, and grasping and pushing.
#   - no material lets light through: one such glTF thing in view made three draw every opaque thing twice (core/assets.js)
#   - the pointer wandering over the Vogelblick asks for no new frame; a thing dragged is drawn in quick frames (gg/gg_rahmen.js)
#   - a building or small thing of today is dragged as soon as it is chosen (no switch first), a click alone does not push it, a
#     planned thing standing on it goes first; while it is dragged the shadow map follows a few times a second (gg/gg_bestand.js)
#   - the arrow keys push what is chosen by 10 cm, a row of pushes is one step of „Rückgängig“
#   - a small planned thing is taken a few pixels beside its outline (gbau/gb_modus.js)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9072 --serve garten_flott
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_flott')
ck = lib.Checks('garten_flott')

HELP = """window.FL = {
  n: { motion: 0, still: 0, shadow: 0 }, on: false, seq: [],
  start() { const N = FL.n; N.motion = N.still = N.shadow = 0; FL.on = true; FL.seq.length = 0;
    if (!FL.hooked) { FL.hooked = true;
      const old = GAME.RENDER.draw; GAME.RENDER.draw = kind => { if (FL.on) { N[kind === 'motion' ? 'motion' : 'still']++; FL.seq.push(kind === 'motion' ? 'm' : 's'); } return old ? old(kind) : false; };
      // who asks for a new shadow map (DIRTY is the render loops' own object: core/assets.js). One step of a drag raises the flag twice – the moved
      // thing and the drag itself, within a millisecond –: that is one map, counted once (looked at in node, 23.12.2026)
      let sh = DIRTY.shadow, t0 = -1e9; Object.defineProperty(DIRTY, 'shadow', { get: () => sh, set: v => { if (v && FL.on) { const t = performance.now(); if (t - t0 > 20) N.shadow++; t0 = t; } sh = v; } }); } },
  stop() { FL.on = false; return Object.assign({}, FL.n); },
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  ding: k => { const d = GBBEST.dinge().find(q => q.key === 'h:' + k); return d ? { c: d.r.c, aend: GBBEST.aend('h:' + k) || null } : null; },
  it: id => { const i = GBAU.state.items.find(q => q.id === id); return i ? [i.x, i.y] : null; },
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

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        # ---- one pass per frame: nothing lets light through
        sicht('vogel')
        tr = J("(() => { let n = 0; GAME.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (m.transmission > 0) n++; }); return n; })()")
        fr = J("(() => { const I = GAME.R.info; GAME.shot(); I.autoReset = false; I.reset(); GAME.shot(); const L = GAME.R.renderLists.get(GAME.scene, 0), o = { calls: I.render.calls, liste: L.opaque.length + L.transparent.length, durch: L.transmissive.length }; I.autoReset = true; return o; })()")
        ck('no material lets light through, and a frame of the Vogelblick draws every thing once (it was twice: the compost bags of the workshop)',
           tr == 0 and fr['durch'] == 0 and fr['calls'] <= fr['liste'] * 1.1 + 40, json.dumps([tr, fr]))
        # ---- the pointer wandering over the picture asks for no frame (the loop stands: only the handlers of the move run)
        E("FL.start()")
        r = J("(() => { const c = document.querySelector('#stage canvas').getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; })()")
        pg.mouse.move(r[0] - 60, r[1] - 40)
        E("DIRTY.frame = false")
        for k in range(6):
            pg.mouse.move(r[0] - 60 + 20 * k, r[1] - 40 + 12 * k)
        ho = J("({ frame: DIRTY.frame, schatten: FL.stop().shadow })")
        ck('the pointer wandering over the Vogelblick (nothing armed, no button) asks for no new frame and no shadow map', ho == {'frame': False, 'schatten': 0}, json.dumps(ho))
        # ---- a planned thing dragged: quick frames while it goes (the frame loop running)
        a = E("GBAU.add('gartenbank', 3, -27, {})")
        steps(4)
        E("GAME.orbit(205, 50, 22, [3, -27, 0.4])")
        steps(6)
        # (V64: put there it was chosen, and its properties had gone to the left out of its way – where it now stands)
        E("GG.waehle(null)")
        steps(2)
        p0 = J("FL.scr(3, -27, 0.3)")
        p1 = J("FL.scr(4.5, -26, 0.3)")
        lib.erst_klick(pg, p0)
        steps(1)
        pg.mouse.down()
        pg.mouse.move((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, steps=3)
        # (asked at once: a machine without a graphics card takes longer than 400 ms for a frame)
        zieht = E("GG.ziehtSeit < 400")
        steps(1)
        mitten = {'zieht': zieht, 'bewegt': E("GG.bewegtSeit < 1500")}
        pg.mouse.move(p1[0], p1[1], steps=3)
        steps(1)
        pg.mouse.up()
        steps(4)
        b1 = J(f"FL.it({a})")
        time.sleep(0.6)
        steps(1)
        nach = J("({ zieht: GG.ziehtSeit < 400, bewegt: GG.bewegtSeit < 400 })")
        # the same without a button: a pointer only wandering is no movement
        E("window.dispatchEvent(new PointerEvent('pointermove', { clientX: 600, clientY: 380, buttons: 0, pointerType: 'mouse', bubbles: true }))")
        steps(1)
        ohne = J("({ zieht: GG.ziehtSeit < 400, bewegt: GG.bewegtSeit < 400 })")
        ck('a planned bench dragged in the Vogelblick with the camera standing still counts as movement for the render loop (quick frames, as when walking – they were full frames); let go or only wandering, it does not',
           mitten == {'zieht': True, 'bewegt': True} and nach == {'zieht': False, 'bewegt': False} and ohne == nach and b1 and (abs(b1[0] - 3) > 0.3 or abs(b1[1] + 27) > 0.3), json.dumps([mitten, nach, ohne, b1]))
        # ---- what stands today: chosen means it can be dragged; a click alone leaves it; few shadow maps on the way
        E("GG.waehle('heute', 'bank')")
        steps(3)
        raf(2)
        st = J("({ an: GGBEST.S.an, knopf: (document.querySelector('#ggeig [data-gbest=\"zieh\"]') || {}).getAttribute ? document.querySelector('#ggeig [data-gbest=\"zieh\"]').getAttribute('aria-pressed') : null, hin: document.body.textContent.includes('ziehen verschiebt') })")
        d0 = J("FL.ding('bank')")
        c = d0['c']
        E(f"GAME.orbit(200, 55, 16, [{c[0]}, {c[1]}, 0.5])")
        steps(6)
        p0 = J(f"FL.scr({c[0]}, {c[1]}, 0.2)")
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        pg.mouse.up()
        steps(2)
        d1 = J("FL.ding('bank')")
        ck('the white bench chosen: „Verschieben“ is on by itself and the line under the bar says how; a click on it does not push it',
           st['an'] == 'h:bank' and st['knopf'] == 'true' and st['hin'] and d1['aend'] is None, json.dumps([st, d1], ensure_ascii=False))
        p1 = J(f"FL.scr({c[0] - 1.5}, {c[1] + 1}, 0.2)")
        # twelve steps in one go (well within a second): the shadow map is asked for with the first of them and then four times a second
        E("FL.start()")
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        t0 = time.time()
        for k in range(1, 13):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / 12, p0[1] + (p1[1] - p0[1]) * k / 12)
        dauer = time.time() - t0
        sh = J("FL.stop()")
        sh['erlaubt'] = 2 + int(dauer / 0.25)
        pg.mouse.up()
        steps(4)
        raf(2)
        d2 = J("FL.ding('bank')")
        ck('dragged at once in the Vogelblick (no switch first): the bench has gone along, one step of „Rückgängig“; the shadow map was asked for a few times, not with every step',
           d2['aend'] and abs(d2['aend']['dx'] + 1.5) < 0.5 and abs(d2['aend']['dy'] - 1) < 0.5 and sh['shadow'] <= sh['erlaubt'], json.dumps([d2, sh]))
        lib.page_shot(pg, OUT, 'a_bank_gezogen')
        # ---- a planned thing on the terrace of today goes first
        t = J("FL.ding('terrasse')")
        tc = t['c']
        k = E(f"GBAU.add('gartenbank', {tc[0]}, {tc[1]}, {{}})")
        steps(4)
        E("GG.waehle('heute', 'terrasse')")
        steps(3)
        E(f"GAME.orbit(200, 55, 18, [{tc[0]}, {tc[1]}, 0.5])")
        steps(6)
        k0 = J(f"FL.it({k})")
        p0 = J(f"FL.scr({k0[0]}, {k0[1]}, 0.3)")
        p1 = J(f"FL.scr({k0[0] + 1.2}, {k0[1] + 0.8}, 0.3)")
        drag(p0, p1, 6)
        k1 = J(f"FL.it({k})")
        t1 = J("FL.ding('terrasse')")
        ck('the terrace of today chosen, a planned bench standing on it: a drag on the bench takes the bench, the terrace stays',
           J("GGBEST.S.an") in ('h:terrasse', None) and k1 and (abs(k1[0] - k0[0]) > 0.3 or abs(k1[1] - k0[1]) > 0.3) and t1['aend'] is None, json.dumps([k0, k1, t1]))
        # ---- the arrow keys: 10 cm in the plan, a row of pushes one step back
        sicht('plan')
        E(f"GG.waehle('bau', {a})")
        steps(2)
        x0 = J(f"FL.it({a})")
        u0 = J("GBAU.ui.undo.length")
        for _ in range(3):
            pg.keyboard.press('ArrowRight')
        pg.keyboard.press('Shift+ArrowUp')
        steps(2)
        x1 = J(f"FL.it({a})")
        u1 = J("GBAU.ui.undo.length")
        pg.keyboard.press('Control+z')
        steps(2)
        x2 = J(f"FL.it({a})")
        ck('arrow keys in the plan: three to the right are 30 cm east, Shift+up 1 m north; together one step of „Rückgängig“',
           abs(x1[0] - x0[0] - 0.3) < 0.011 and abs(x1[1] - x0[1] - 1) < 0.011 and u1 == u0 + 1 and abs(x2[0] - x0[0]) < 0.011 and abs(x2[1] - x0[1]) < 0.011, json.dumps([x0, x1, x2, u0, u1]))
        E("GG.waehle('heute', 'tank')")
        steps(2)
        g0 = J("FL.ding('tank')")
        pg.keyboard.press('ArrowLeft')
        pg.keyboard.press('ArrowLeft')
        steps(2)
        g1 = J("FL.ding('tank')")
        ck('arrow keys push a small thing of today too: the water tank 20 cm west', g1['aend'] and abs(g1['aend']['dx'] + 0.2) < 0.011 and abs(g1['aend']['dy']) < 0.011, json.dumps([g0, g1]))
        # ---- a small planned thing is taken beside its outline
        h = E("GBAU.add('insektenhotel', -2, -26, {})")
        steps(3)
        tf = J(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {h}), B = GBAU.built(it), c = GBREGELN.corners(it, GBREGELN.wallRect(B));
          const m = c.reduce((a, p) => (p[0] > a[0] ? p : a)); const t = q => {{ const r = GBAU.treffer(q); return r ? r.id : 0; }};
          return {{ in: t([it.x, it.y]), nah: t([m[0] + 0.12, m[1]]), fern: t([m[0] + 0.9, m[1]]) }}; }})()""")
        ck('an insect hotel in the plan is taken 12 cm beside its outline, not 90 cm away', tf == {'in': h, 'nah': h, 'fern': 0}, json.dumps(tf))
        lib.page_shot(pg, OUT, 'b_plan')
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

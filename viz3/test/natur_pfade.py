# natur-pfade: paths come into being by walking (gg/gg_pfade*.js) – the garden at its real place (?lage=echt), as it is today (?bauphase=0). Falko, 22.12.2026:
# „Pfade entstehen beim Gehen – wo du oft läufst, wird das Gras dünner. Der Planer schlägt genau dort einen Weg vor.“
#   gehen    the walker's own physics: a pass counts one where the figure went, the grass is bent and stands again; gravel, floors and jumps of the view leave nothing
#   sehen    5, 20, 60, 150 passes from eye height; after rain, in snow, with dew (pictures to look at); programs of the graphics card before and after
#   merken   kept in the browser and read back; weeks go by and it grows over; „Wiese neu beginnen“ and back
#   plan     the quiet mark, a real click on it, „Weg anlegen“ lays the way on the trodden line and one „Rückgängig“ takes it away, „Lieber woanders“
#   wege     GGPFADE.wege: between gate, doors and seats, through no wall; „Einen Sommer laufen“ and back
# Pictures in out/natur_pfade/.   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9216 --serve natur_pfade      (some: natur_pfade:gehen+plan)
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('natur_pfade')
ck = lib.Checks('natur_pfade')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 768, errs, tier='mittel')
    pg.emulate_media(reduced_motion='reduce')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))

    def steps(n=3, dt=0.05):
        for _ in range(n):
            E(f'GAME.step({dt})')

    def teil(name, fn):
        if only and name not in only:
            return
        t0 = time.time()
        try:
            fn()
        except Exception as ex:
            import traceback
            traceback.print_exc()
            ck('the part „' + name + '“ ran through', False, repr(ex)[:400])
        print('part', name, round(time.time() - t0), 's', flush=True)

    lib.boot(pg, port, '?gg&lage=echt&bauphase=0')
    E("KERN.scenario('gartenbau').run(); if (window.PHASE) setPhase(0); 0") if E("typeof setPhase === 'function'") else E("KERN.scenario('gartenbau').run(); 0")
    steps(6)
    time.sleep(1.5)
    steps(6)
    print('phase', E('window.PHASE | 0'), 'mode', E('GAME.P.mode'), flush=True)
    E("CLOCK.t = 1440 + 660; WETTER.preset('klar'); WETTER.snap(); setView3(false, true)")
    # a swinging line over the open meadow west of the slab, as one would go to the workshop
    E("window.WL = GBFORM.kurve([[0, -6], [-4, -8.6], [-8.6, -9.4], [-11.8, -12.8], [-14.5, -17]], false, 0.25)")
    E("window.WERT = (x, y) => { const q = LAGE.zurueck(x, y); return GGPFREIN.wert(GGPFADE.G, q[0], q[1]); }")
    E("window.MAXW = () => GGPFADE.G.w.reduce((a, b) => Math.max(a, b), 0)")
    steps(3)

    def gehen():
        E("GGPFADE.neu(); GG.ansicht('fuss', { x: -6, y: -14 })")
        lib.until(pg, "!(window.GGANSICHT && GGANSICHT.fliegt) && GAME.P.mode === 'walk'", 30)
        E("Object.assign(GAME.P, { x: -6.5, y: -14.5, feet: 0, yaw: 300, pitch: -20 })")
        steps(2)
        E("GAME.step(2, 1)")  # (as with the key W held for two seconds: game/game.js physics)
        n1 = J("[GAME.P.x, GAME.P.y, GGPFADE.G.krumm.size, MAXW()]")
        steps(4)
        d = ((n1[0] + 6.5) ** 2 + (n1[1] + 14.5) ** 2) ** 0.5
        ck('he walks, the feet count about one pass', d > 1.5 and 0.6 < n1[3] < 1.6, n1)
        ck('the grass is bent where one went', n1[2] > 10, n1[2])
        steps(26, 0.25)
        steps(110, 1)
        ck('… and stands again after a while', J("GGPFADE.G.krumm.size") == 0, J("GGPFADE.G.krumm.size"))
        w0 = E("MAXW()")
        E("Object.assign(GAME.P, { x: 3, y: 12 })")
        steps(3)
        ck('a jump of the view is no step', E("MAXW()") - w0 < 0.01)
        ck('nothing in the brook and on the slab', not E("GGPFADE.aufGras(...LAGE.nach(2, 2))"))

    def bild(n):
        E("GGPFADE.jetzt()")
        steps(3)
        lib.shot(pg, OUT, n)

    def sehen():
        p0 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
        for n in (0, 5, 20, 60, 150):
            E(f"GGPFADE.neu(); GGPFADE.gehe(WL, {n}); GAME.view(-0.6, -6.6, 1.62, 240, -24, 60)")
            bild(f'gaenge_{n:03d}')
        s = J("({ s: GGPFADE.S.stuecke, t: GGPFADE.S.tris, f: GGPFADE.S.fehler, e: GGPFADE.O.erde.visible, w: WERT(...WL[30]), ms: GGPFADE.S.ms })")
        ck('150 passes: earth with its stones', s['e'] and s['t'] > 800 and not s['f'], s)
        for w, n in (('regen', 'nach_regen'), ('schnee', 'im_schnee')):
            E(f"WETTER.preset('{w}'); WETTER.snap()")
            steps(24, 0.1)
            E("(() => { GAME.P.mode = 'walk'; for (const p of WL) { GAME.P.x = p[0]; GAME.P.y = p[1]; GAME.P.feet = 0; GAME.step(0.02); } GAME.view(-4.2, -7.6, 1.62, 250, -34, 55); })()")
            bild(n)
            ck('footprints: ' + n, E("GGPFADE.S.spuren") > 5, E("GGPFADE.S.spuren"))
        E("WETTER.preset('klar'); WETTER.snap(); CLOCK.t = 1440 * 2 + 6.4 * 60")
        steps(30, 0.1)
        lib.settle_light(pg)
        E("(() => { GAME.P.mode = 'walk'; for (const p of WL) { GAME.P.x = p[0] - 0.4; GAME.P.y = p[1] + 2.2; GAME.P.feet = 0; GAME.step(0.02); } GAME.view(-1.6, -4.6, 1.62, 245, -26, 60); })()")
        bild('im_tau')
        ck('dew swept off', E("GGPFADE.T.tau") > 0.5 and E("GGPFADE.G.tau.some(v => v > 0.5)"))
        E("CLOCK.t = 1440 * 2 + 660")
        steps(20, 0.1)
        lib.settle_light(pg)
        ck('no more than three new programs', E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length") - p0 <= 3, [p0, E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")])

    def merken():
        E("GGPFADE.neu(); GGPFADE.gehe(WL, 40); GGPFADE.sichere()")
        n = E("(SAVE.raw('pav-pfade-v1') || '').length")
        ck('kept small', 200 < n < 40000, n)
        r = J("(() => { const s = SAVE.get('pav-pfade-v1'), H = GGPFREIN.gitter([-30, 30, -60, 60]), q = LAGE.zurueck(...WL[30]); return [GGPFREIN.laden(H, s), GGPFREIN.wert(H, ...q), WERT(...WL[30])]; })()")
        ck('read back', r[0] and abs(r[1] - r[2]) < 1.5, r)
        E("CLOCK.t += 1440 * 28")
        steps(30, 0.1)
        w = E("WERT(...WL[30])")
        ck('four weeks later it is half grown over', w < r[2] * 0.65, [r[2], w])
        E("GGPFADE.neu()")
        a = E("MAXW()")
        E("GGPFADE.zurueck()")
        ck('begun afresh, and taken back', a == 0 and E("MAXW()") > 3, [a, E("MAXW()")])

    def plan():
        E("GGPFADE.neu(); GGPFADE.gehe(WL, 60); GG.ansicht('plan', { x: -6, y: -10 })")
        lib.until(pg, "!(window.GGANSICHT && GGANSICHT.fliegt) && GAME.P.mode === 'top'", 30)
        E("GGPFADEPLAN.sucheOft()")
        steps(3)
        ck('the quiet mark', E("!!document.querySelector('#topsvg .gg-pfade-m')"), J("GGPFADEPLAN.zustand()"))
        lib.page_shot(pg, OUT, 'plan_merkzeichen')
        m = J("(() => { const r = document.querySelector('#topsvg .gg-pfade-m circle').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        pg.mouse.move(*m)
        pg.mouse.down()
        pg.mouse.up()
        steps(3)
        z = J("GGPFADEPLAN.zustand()")
        ck('a click on it opens the tool on this line', z['an'] and z['sel'] == 0 and len(z['L']) == 1, z)
        lib.page_shot(pg, OUT, 'plan_laufwege')
        n0 = E("GBAU.state.items.length")
        E("document.querySelector('[data-pf-belag=\"mulch\"]').click(); document.querySelector('[data-pf-anlegen]').click()")
        steps(8)
        time.sleep(0.5)
        steps(8)
        r = J("(() => { const it = GBAU.state.items[GBAU.state.items.length - 1], F = it && GGZEICHNEN.fuer(it.id); if (!F) return null; const L = GBFORM.kurve(F.punkte, false, 0.3); return { n: GBAU.state.items.length, typ: it.typ, belag: F.o.belag, b: F.b, ab: Math.max(...L.map(p => GGPFREIN.abst(WL, p[0], p[1], false))), p: F.punkte.length }; })()")
        ck('the way lies on the trodden line', r and r['n'] == n0 + 1 and r['typ'] == 'weg-frei' and r['belag'] == 'mulch' and r['ab'] < 0.35, r)
        lib.page_shot(pg, OUT, 'plan_weg')
        E("GAME.view(-0.6, -6.6, 1.62, 240, -24, 60)")
        bild('weg_angelegt')
        ck('no trodden earth lies over the way', E("GGPFADE.S.tris") < 900, E("GGPFADE.S.tris"))
        E("GG.ansicht('plan', { x: -6, y: -10 })")
        lib.until(pg, "!(window.GGANSICHT && GGANSICHT.fliegt) && GAME.P.mode === 'top'", 30)
        E("GBAU.undo()")
        steps(10)
        ck('one step back takes it away', E("GBAU.state.items.length") == n0)
        n1 = E("GPLAN.state.items.length")
        E("GGPFADEPLAN.zeige(true); GGPFADEPLAN.art('gegangen'); GGPFADEPLAN.woanders(0)")
        steps(4)
        ck('a shrub and lavender in the way', E("GPLAN.state.items.length") == n1 + 3, J("GPLAN.state.items.slice(-3)"))
        E("GPLAN.state.items.splice(-3)")
        E("GGPFADEPLAN.zeige(false)")

    def wege():
        L = J("GGPFADE.wege().map(w => ({ v: w.von, n: w.nach, mal: w.mal, k: w.komfort, u: w.umweg, drin: w.P.some(p => GPLAN.site().buildings.some(b => b.key !== 'pavillon' && GGPFREIN.inPoly(b.foot, p[0], p[1]))) }))")
        ck('ways between the aims', len(L) >= 12 and any(w['v'] == 'tor' for w in L), len(L))
        ck('through no wall', not any(w['drin'] for w in L), [w for w in L if w['drin']][:4])
        ck('comfort between 0 and 1', all(0 < w['k'] <= 1 and w['u'] >= 0.99 for w in L))
        E("GGPFADE.neu(); GG.ansicht('vogel', { x: 0, y: 0 })")
        lib.until(pg, "!(window.GGANSICHT && GGANSICHT.fliegt) && GAME.P.mode === 'orbit'", 30)
        E("GGPFADEPLAN.zeige(true); GGPFADEPLAN.art('wuerde'); GGPFADEPLAN.sommer(true)")
        z = J("GGPFADEPLAN.zustand()")
        print(z, flush=True)
        ck('named lines', len(z['L']) >= 2 and all(l['name'] for l in z['L']))
        E("GAME.orbit(235, 48, 40, [-3, -5, 0])")
        bild('sommer_vogel')
        E("GAME.view(4.6, 9.5, 1.62, 205, -16, 62)")
        bild('sommer_fuss')
        ck('shown, not kept', E("GGPFADE.O.erde.visible") and E("MAXW()") < 1, E("MAXW()"))
        E("GAME.orbit(235, 48, 40, [-3, -5, 0]); GGPFADEPLAN.zeige(false); GGPFADE.jetzt()")
        steps(3)
        ck('… and gone', not E("GGPFADE.O.erde.visible"))

    teil('gehen', gehen)
    teil('sehen', sehen)
    teil('merken', merken)
    teil('plan', plan)
    teil('wege', wege)
    ck('the module ran without a fault', J("GGPFADE.S.fehler") == '', J("GGPFADE.S.fehler"))
    print('cost', J("({ ms: GGPFADE.S.ms, max: GGPFADE.S.msMax, wege: GGPFADEPLAN.U.ms })"), flush=True)
    ck.errors(errs)
ck.done()

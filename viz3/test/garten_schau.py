# echt-bauen „schau“: four people build a planned thing on the spot (gg/gg_schau.js, gg_schau_kern.js, gg_schau_buch.js, gg_schau_ui.js) in the
# workplace of the garden mode (`?gg=1`). The section „Echt bauen“ stands in the properties; „Zuschauen“ puts the planned building to rest and
# shows its building site: stacks, figures, the card of the step, the bar; playing on, pausing, jumping forwards and back (at once the right
# state), keys; „Beenden“ leaves everything as before (meshes, doors, colliders, view, geometries given back). Then the winter garden at the
# bungalow (?szenario=wintergarten) with pictures of several steps. Pictures in out/garten_schau/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9164 --serve garten_schau
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_schau')
ck = lib.Checks('garten_schau')
SCHNELL = bool(os.environ.get('SCHAU_SCHNELL'))  # only the winter garden's pictures

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 768, errs, tier='mittel')
    lib.boot(pg, port, '?gg=1')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def page_shot(name):
        steps(2)
        raf()
        lib.page_shot(pg, OUT, name)

    # the building's own meshes seen, its doors, colliders; the stage's meshes
    STATE = """(i => { const L = GB3D.LIVE.get(i), sc = GAME.scene || L.group.parent; let bu = null; (sc || L.group.parent).traverse(o => { if (o.name === 'schau') bu = o; });
      return { own: !!(L && L.group.visible && L.group.parent), doors: L ? L.doors.length : -1, stage: bu ? bu.children.length : 0,
        an: GGSCHAU.an, i: GGSCHAU.B ? GGSCHAU.B.i : -1, laeuft: !!(GGSCHAU.B && GGSCHAU.B.laeuft), body: document.body.dataset.ggschau || '', ui: !!document.getElementById('ggschau') }; })"""

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        ck('the workplace is on, nothing of the show yet', E("!!(window.GG && GG.on) && !GGSCHAU.an && !document.getElementById('ggschau')"))
        if not SCHNELL:
            a = E("GBAU.add('schuppen', 4, -30, { az: 180 })")
            steps(8)
            time.sleep(0.4)
            E(f"GBAU.select({a}); GG.ansicht('vogel')")
            steps(30)
            raf()
            v0 = J(f"({STATE})({a})")
            ck('the section „Echt bauen“ is in the properties of a planned building, before „Aufbau“',
               E("(() => { const t = GG.teile.find(q => q.id === 'schau'), u = GG.teile.find(q => q.id === 'aufbau'); return !!t && t.order < u.order && !!document.querySelector('#ggeig [data-schau=\"zu\"]'); })()"))
            SICHT = "(P => ({ m: P.mode, r: +P.r.toFixed(2), az: +P.az.toFixed(1), el: +P.el.toFixed(1), x: +P.tgt[0].toFixed(2), y: +P.tgt[1].toFixed(2), sel: GBAU.ui.sel }))(GAME.P)"
            sicht0 = J(SICHT)
            n0 = E("GAME.R.info.memory.geometries")
            t0 = time.time()
            E(f"document.querySelector('#ggeig [data-schau=\"zu\"]').click()")
            steps(2)
            s1 = J(f"({STATE})({a})")
            z = J("({ sel: GBAU.ui.sel, zonen: !!(window.GGZONEN && GGZONEN.zustand().netz), sonne: !!(window.GGSONNE && GGSONNE.an) })")
            ck('the layers of planning are away: nothing chosen, no colours on the ground', not z['sel'] and not z['zonen'] and not z['sonne'], json.dumps(z))
            ck('„Zuschauen“: the planned building rests, its site is there, the card and the bar stand, it runs', s1['an'] and not s1['own'] and s1['stage'] >= 3 and s1['ui'] and s1['laeuft'] and s1['body'] == 'zu', json.dumps(s1))
            lib.until(pg, "GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da())", 60)
            ck('the four builders are there', E("GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da() && q.fig.g.visible)"))
            for k in range(8):
                steps(5, 0.1)
            page_shot('a1_schuppen')
            # the end of a step leads into the next without a stop
            i0 = E("GGSCHAU.B.i")
            E("GGSCHAU.B.tf = GGSCHAU.B.D.dauer - 0.2")
            steps(8, 0.1)
            ck('at the end of a step the next one begins', E("GGSCHAU.B.i") == i0 + 1 and E("GGSCHAU.B.laeuft"))
            # jumping: at once the state of that step, forwards and back; what stands is where it belongs
            STEHT = """(() => { const B = GGSCHAU.B, P = B.P; let steht = 0, falsch = 0; for (const T of B.W.teile) { const z = B.Z.TE.get(T.id); if (!z) continue; const s = GGSCHREIN.zustand(P, T.id, B.i), m = P.M.get(T.id).c, da = Math.hypot(z.z[0] - m[0], z.z[1] - m[1], z.z[2] - m[2]) < 1e-6 && z.z[6] === 1 && z.z[8] === 1; if (s === 'steht') { steht++; if (!da) falsch++; } else if (da && s === 'lager') falsch++; } return { i: B.i, steht, falsch, n: B.N }; })()"""
            j = []
            for z in ['Math.floor(GGSCHAU.B.N / 2)', 'GGSCHAU.B.N - 1', '3', 'GGSCHAU.B.N', '0']:
                E(f"GGSCHAU.B.zu({z})")
                j.append(J(STEHT))
            ck('a jump sets the state at once, forwards and back', all(q['falsch'] == 0 for q in j) and j[2]['steht'] < j[0]['steht'] < min(j[1]['steht'], j[3]['steht']) and j[4]['steht'] == 0, json.dumps(j))
            # the keys
            E("GGSCHAU.B.zu(2); GGSCHAU.B.spiel(true)")
            pg.keyboard.press('Space')
            p1 = E("GGSCHAU.B.laeuft")
            pg.keyboard.press('Space')
            pg.keyboard.press('ArrowRight')
            p2 = [E("GGSCHAU.B.laeuft"), E("GGSCHAU.B.i")]
            pg.keyboard.press('ArrowLeft')
            p3 = E("GGSCHAU.B.i")
            ck('Leertaste pauses and plays, the arrows go a step', p1 is False and p2 == [True, 3] and p3 in (2, 3), json.dumps([p1, p2, p3]))
            pg.keyboard.press('Escape')
            steps(4)
            raf()
            s2 = J(f"({STATE})({a})")
            sicht1 = J(SICHT)
            ck('Esc ends it: the building stands again with its door, stage and panels are gone, the view is the one before',
               not s2['an'] and s2['own'] and s2['doors'] == v0['doors'] and not s2['ui'] and s2['stage'] == 0 and s2['body'] == '' and sicht1 == sicht0, json.dumps([s2, sicht0, sicht1]))
            # (people and their tools stay for the next time: what a second show leaves behind is counted)
            n1 = E("GAME.R.info.memory.geometries")
            E(f"GGSCHAU.starte({a}, {{ art: 'zuschauen', schritt: 12 }})")
            steps(20)
            raf()
            E("GGSCHAU.ende()")
            steps(4)
            raf()
            n2 = E("GAME.R.info.memory.geometries")
            ck('a second show gives its geometries back', n2 <= n1 + 25, f'{n0} -> {n1} -> {n2}')
            E(f"GBAU.remove({a})")
            steps(4)
        # ---- the winter garden at the bungalow ----
        E("void KERN.scenario('wintergarten').run()")
        lib.until(pg, "GGSCHAU.an && GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da())", 90)
        steps(4)
        w = J("({ n: GGSCHAU.B.N, teile: GGSCHAU.B.W.teile.length, name: GGSCHAU.S.name, not: !!GGSCHAU.B.W.not, form: GGSCHAU.S.L.B.o.form || '', geister: GGSCHAU.B.P.geister })")
        print('wintergarten', json.dumps(w, ensure_ascii=False), flush=True)
        ck('?szenario=wintergarten: the winter garden stands at the bungalow and is being built', w['n'] >= 20 and not w['not'], json.dumps(w, ensure_ascii=False))
        for i, t in [(4, 5), (11, 6), (15, 5), (21, 4), (28, 5), (35, 8)]:
            if i >= w['n']:
                continue
            E(f"(() => {{ const B = GGSCHAU.B; B.zu({i}); B.spiel(true); B.springe(); }})()")
            for k in range(int(t / 0.1)):
                E("GAME.step(0.1)")
            E("GGSCHAU.B.springe()")
            page_shot(f'w{i + 1:02d}')
        # ---- building it oneself: on foot from step 11, a runner walks to the marker and presses E ----
        i0 = 10
        E(f"GGSCHAU.B.zu({i0})")
        E("GGSCHAU.wechsle('selbst')")
        steps(6)
        lib.until(pg, "GGSCHAU.B.LEUTE.every((q, w) => w === GGMIT.M.ich || (q.fig && q.fig.da()))", 60)  # (one's own figure comes with the first grip)
        m0 = J("({ an: GGSCHAU.an, art: GGSCHAU.S.art, mode: GAME.P.mode, i: GGMIT.M.i, j: GGMIT.M.J.length, ui: !!document.getElementById('ggmit'), body: document.body.dataset.ggschau, act: KERN.acts().some(a => a.id === 'mit:tun') })")
        ck('„Selbst bauen“: on foot, at the same step, its card stands, the button knows what to do', m0['an'] and m0['art'] == 'selbst' and m0['mode'] == 'walk' and m0['i'] == i0 and m0['j'] > 3 and m0['ui'] and m0['act'], json.dumps(m0))
        LAUF = """(n => { const M = GGMIT.M, i0 = M.i, P = GAME.P, A = GGMIT.AKT, R = GGSCHREIN, B = GGSCHAU.B; if (!window.LAUF) window.LAUF = { weg: null, k: '', e: 0 }; const L = window.LAUF;
          for (let j = 0; j < n; j++) { GAME.step(0.05); if (!GGMIT.M || GGMIT.M.i !== i0 || PLAY.hold) continue; const p = GGMIT.M.tat && A.pos(); if (!p) continue;
            const d = Math.hypot(p[0] - P.x, p[1] - P.y);
            if (d < A.r() * 0.6) { P.yaw = Math.atan2(p[0] - P.x, p[1] - P.y) * 180 / Math.PI; if (PLAY.best && PLAY.best.id === 'mit:tun' && GGMIT.M.tat.geht) { PLAY.primary(); L.e++; L.weg = null; } continue; }
            const a = B.vonOrt(P.x, P.y), z = B.vonOrt(p[0], p[1]), k = z.map(v => v.toFixed(2)).join();
            if (!L.weg || L.k !== k) { L.weg = { w: R.wegAus(R.pfad(GGMIT.M.F, a, z, []).p), s: 0 }; L.k = k; }
            L.weg.s += 0.125; const q = B.zuOrt(...R.aufWeg(L.weg.w, L.weg.s, [0, 0])); P.yaw = P.body = Math.atan2(q[0] - P.x, q[1] - P.y) * 180 / Math.PI; P.x = q[0]; P.y = q[1]; }
          const m = GGMIT.M, u = m && m.mein; return JSON.stringify({ i: m && m.i, u: u && [u.art, u.ph], fertig: m && m.J.filter(q => q.stand === 'fertig').length, e: L.e, tat: m && m.tat && m.tat.label, best: PLAY.best && PLAY.best.id }); })"""
        E("window.GGLEBEN && GGLEBEN.einstellung && GGLEBEN.einstellung('probe', false)")
        bild = set()
        for k in range(160):
            z = json.loads(E(f"{LAUF}(30)"))
            if z['u'] and z['u'][1] not in bild and len(bild) < 5:
                bild.add(z['u'][1])
                page_shot('m_' + z['u'][1])
            if z['i'] != i0:
                break
        print('mitbauen', json.dumps(z, ensure_ascii=False), flush=True)
        ck('a runner builds the step with the button: the next one begins', z['i'] == i0 + 1 and z['e'] >= 6, json.dumps(z, ensure_ascii=False))
        steps(20)
        page_shot('m_schritt12')
        n1 = E("GGMIT.M.J.filter(q => q.stand === 'fertig').length")
        E("GGMIT.lass()")
        ck('what one leaves to the others is done', E("GGMIT.M.J.filter(q => q.stand === 'fertig').length") > n1)
        E("GGMIT.lassSchritt()")
        steps(60)
        ck('a whole step can be left to them', E("GGMIT.M.i") == i0 + 2)
        E("GGSCHAU.wechsle('zuschauen')")
        steps(6)
        w2 = J("({ art: GGSCHAU.S.art, mode: GAME.P.mode, i: GGSCHAU.B.i, act: KERN.acts().some(a => a.id === 'mit:tun'), stumm: KERN.mute('game/avatar'), stand: GGMIT.stand(GGSCHAU.S.L.it) })")
        ck('back to watching at the step one got to; it is remembered', w2['art'] == 'zuschauen' and w2['mode'] == 'orbit' and w2['i'] == i0 + 2 and not w2['act'] and not w2['stumm'] and w2['stand'] == i0 + 2, json.dumps(w2))
        # the time of a frame's work: people, parts, camera – without the drawing
        ms = E("(() => { const B = GGSCHAU.B; B.zu(11); B.spiel(true); const t0 = performance.now(); for (let k = 0; k < 120; k++) B.takt(0.05); return (performance.now() - t0) / 120; })()")
        print('ms per frame (stage)', round(ms, 2), flush=True)
        ck('the stage needs little time per frame', ms < 14, f'{ms:.2f} ms')
        E("GGSCHAU.B.zu(GGSCHAU.B.N); GGSCHAU.B.springe()")
        steps(20, 0.1)
        page_shot('w99_fertig')
        E("GGSCHAU.ende()")
        steps(4)
        ck('and it ends', not E("GGSCHAU.an") and E("document.body.dataset.ggschau === undefined"))
        okgl, gl = lib.check_gl(pg, 16)
        ck('no broken shader', okgl, json.dumps(gl)[:300])
    except Exception as ex:
        ck('the test ran through', False, repr(ex)[:600])
        try:
            page_shot('fehler')
        except Exception:
            pass
    ck.errors(errs)
ck.done()

# natur-erleben (23.12.2026): a day in the garden, from the gate into the night. Falko: „… für ein absolut großartiges Erlebnis aus allen erdenklichen
# Perspektiven“, „… der aber insgesamt immer noch stimmig, harmonisch und funktional ist“. As a person at a laptop (1280 × 631) meets it, with today's garage:
#   rundgang   the finished garden shows itself: a real click under „Abendgarten“, a picture of every place, cameras free, the end, back as before, staying
#   heute      the same without a draft, from the window „Werkzeuge“
#   wechsel    plan · bird's-eye view · on foot: no jump, coming down is an arrival
#   ton        how loud it is at the plan, from above, on foot, on the way down; no silence, no crack
#   tag        the moments one after the other: gate in the morning, noon, evening, night, rain, snow, with guests – a picture and a level of each
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9221 --serve natur_erleben          (:rundgang,ton … some sections)
import sys, os, json, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_erleben')
ck = lib.Checks('natur_erleben')
T0 = time.time()
HELP = r"""window.EL = {
  // the game's day and minute
  uhr(m, t, min) { const d = Math.floor(CLOCK.t / 1440); DN.e0 = Date.UTC(2026, m - 1, t) / 864e5 - d; CLOCK.t = d * 1440 + min; if (DN.active) DN.update(true); const r = DN.riseSet(CLOCK.t, 'sun'); return [Math.round(r.up), Math.round(r.down)]; },
  kam() { const c = GAME.cam, e = c.matrixWorld.elements; return { p: [c.position.x, -c.position.z, c.position.y], f: [-e[8], e[10], -e[9]], fov: c.fov }; },
  // what of the page lies over the picture: a grid of points, everything but the canvas and the walk's own signs
  drueber() { const S = document.getElementById('stage').getBoundingClientRect(), D = {}; let n = 0, da = 0;
    for (let i = 1; i < 16; i++) for (let j = 1; j < 9; j++) { n++; const x = S.left + S.width * i / 16, y = S.top + S.height * j / 9;
      for (const e of document.elementsFromPoint(x, y)) { if (e.tagName === 'CANVAS' || e.id === 'stage') break; if (e.closest('#ggrund')) continue; let o = 1; for (let q = e; q && q !== document.body; q = q.parentElement) o *= +getComputedStyle(q).opacity;
        if (o > 0.05 && e.id !== 'topsvg' && !e.closest('#topsvg')) { const k = (e.closest('[id]') || e).id; D[k] = (D[k] || 0) + 1; da++; break; } } }
    return { anteil: +(da / n).toFixed(3), was: D }; },
  vorher() { const P = GAME.P; return { mode: P.mode, x: P.x, y: P.y, yaw: P.yaw, tx: P.tx, ty: P.ty, th: P.th, tgt: P.tgt.slice(), r: P.r, az: P.az, el: P.el, t: CLOCK.t, e0: DN.e0, w: WETTER.S.preset, dritte: CAM3.want, musik: GGMUSIK.an, hook: !!window.GGRUNDGANG.S.an }; },
  // an ear at the bus of nature and one at the very end
  ohr() { const r = GAME.audio.raw(); if (!r) return false; if (!EL.an) { const c = r.ctx; EL.an = c.createAnalyser(); EL.an.fftSize = 8192; EL.an.smoothingTimeConstant = 0; (r.master || r.nat).connect(EL.an); EL.x = new Float32Array(8192); EL.f = new Float32Array(4096); } return r.ctx.state; },
  mess() { EL.an.getFloatTimeDomainData(EL.x); let s = 0, p = 0; for (const v of EL.x) { s += v * v; p = Math.max(p, Math.abs(v)); } EL.an.getFloatFrequencyData(EL.f); const hz = EL.an.context.sampleRate / 8192; let hoch = 0, tief = 0;
    for (let i = 4; i < 4096; i++) { const e = Math.pow(10, EL.f[i] / 10); if (i * hz > 2600 && i * hz < 12000) hoch += e; else if (i * hz < 2600) tief += e; }
    return [+(10 * Math.log10(s / 8192 + 1e-12)).toFixed(1), +p.toFixed(3), +(10 * Math.log10((hoch + 1e-14) / (tief + 1e-14))).toFixed(1)]; }
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='hoch'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=1, dt=0.05):
        for _ in range(n): E(f'GAME.step({dt})')
    def raf(n=2):
        for _ in range(n): E("new Promise(r => requestAnimationFrame(() => r()))")
    def warte(cond, sec=90):
        t0 = time.time()
        while time.time() - t0 < sec:
            if E('!!(' + cond + ')'): return True
            steps(1); raf(1); time.sleep(0.15)
        print('note not reached:', cond[:120], flush=True); return False
    def teil(name, f):
        if NUR and name not in NUR: return
        n0 = len(errs); print('---', name, round(time.time() - T0), 's', flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))
        if E("!!(window.GGRUNDGANG && GGRUNDGANG.an)"): E("GGRUNDGANG.ende(false); 0"); steps(4)
    def bild(name):
        lib.shot(pg, OUT, name, 0.9); print('     ', name, round(time.time() - T0), 's', flush=True)
    E(HELP)
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()"); warte('window.GG && GG.on')
    E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1'); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
    E('GAME.setView3(false); 0')
    # (a frozen page skips dissolves and ways in – here they are what is looked at)
    E('BLENDE.S.immer = true; window.GGHINEIN && (GGHINEIN.S.immer = true); 0')
    steps(20); lib.settle_light(pg)
    print('modules', E("[!!window.GGRUNDGANG, !!window.BLENDE, !!window.GGVERWEILEN]"), flush=True)

    # ---------------- one walk: pictures of every place, what it promises checked on the way ----------------
    def gang(vor, bilder, prefix):
        """after start(): goes through all pictures. bilder: at which part of each a picture is taken. → what stood()"""
        st = J('GGRUNDGANG.stand()'); L = st['bilder']; print('      film', json.dumps(L, ensure_ascii=False), flush=True)
        ck(f'{prefix}: from the gate into the night, five to eight pictures, a good minute', L[0][0] == 'tor' and L[-1][0] == 'nacht' and 5 <= len(L) <= 8 and 38 < sum(q[2] for q in L) < 75, json.dumps([q[0] for q in L]))
        ck(f'{prefix}: every place has a plain name', all(q[1] or q[0] == 'nacht' for q in L) and not any('undefined' in q[1] for q in L), json.dumps([q[1] for q in L], ensure_ascii=False))
        zeit, haus, warten, kalls = [], [], [], []
        for i, q in enumerate(L):
            t0 = time.time(); n = 0
            while (E('GGRUNDGANG.S.halt') or E('!!GGRUNDGANG.S.flug')) and n < 400:
                steps(1); n += 1
                if n % 6 == 0: raf(1)
            s = J('GGRUNDGANG.stand()'); warten.append(n)
            if s['art'] != q[0]: ck(f'{prefix}: picture {i} is {q[0]}', False, json.dumps(s)); break
            zeit.append(J('[CLOCK.t % 1440, DN.state ? DN.state.sunEl : null]'))
            letzte = 0
            for a in bilder:
                k = max(0, int((a * q[2] - letzte) / 0.05)); letzte = a * q[2]; steps(k)
                soll = J(f"(() => {{ const S = GGRUNDGANG.S, c = S.film[S.i].kam(S.u); return {{ c, k: EL.kam(), innen: PLAY.indoors ? !!PLAY.indoors() : null, mode: GAME.P.mode, xy: [GAME.P.x, GAME.P.y] }}; }})()")
                ab = math.dist(soll['c']['p'], soll['k']['p'])
                if ab > 0.02: ck(f'{prefix}/{q[0]}: the camera is where the film says', False, json.dumps(soll))
                haus.append([q[0], soll['innen']])
                bild(f"{prefix}_{i}_{q[0]}_{int(a * 100)}")
                kalls.append([q[0], E('GAME.R.info.render.calls'), E('GAME.R.info.render.triangles'), E('GAME.R.info.programs.length')])
            if i < len(L) - 1:
                rest = 0
                while E(f'GGRUNDGANG.S.i === {i}') and rest < 400: steps(1); rest += 1
        print('      waited (steps of 0.05 s) for the light', warten, flush=True); print('      cost', json.dumps(kalls), flush=True)
        ck(f'{prefix}: the clock only goes on', all(zeit[k][0] < zeit[k + 1][0] for k in range(len(zeit) - 1)) and zeit[-1][1] < -4, json.dumps(zeit))
        return L

    def rundgang():
        E("GGSONNE.jahreszeit('sommer'); 0"); steps(6)
        E("GG.bibliothek.zeige('ideen'); 0"); raf(3); warte('GPLAN.ready', 90)
        E("window.__f = null; GGFERTIG.zeige('abendgarten').then(r => { window.__f = JSON.stringify(r || 1); }).catch(e => { window.__f = 'x' + e; }); 0"); warte('window.__f', 120); steps(10); raf(3); time.sleep(0.8); steps(10)
        E("GGANSICHT.geh('vogel', { ganz: true, sofort: true }); 0"); steps(6); raf(2); lib.settle_light(pg); lib.page_shot(pg, OUT, 'r_a_vorher')
        kn = J("[...document.querySelectorAll('#ggbib [data-fertig]')].map(b => [b.dataset.fertig, b.textContent.trim(), b.getClientRects().length > 0])")
        ck('under the garden drawn stands „Rundgang“, once', len([k for k in kn if k[0] == 'rundgang' and k[2]]) == 1, json.dumps(kn, ensure_ascii=False))
        vor = J('EL.vorher()'); prog = E('GAME.R.info.programs.length'); ruf = E('GAME.R.info.render.calls')
        t0 = time.time(); pg.click('#ggbib [data-fertig="rundgang"]', timeout=60000)
        ck('a real click starts it', E('GGRUNDGANG.an') and E("document.body.dataset.rundgang") == '1', f"{round(time.time() - t0, 1)} s")
        ck('the picture of before is held while the first one is made', E('BLENDE.an'), json.dumps(J('BLENDE.S')))
        time.sleep(0.8); steps(2); raf(2); d = J('EL.drueber()')
        ck('nothing of the planner stands over the picture', d['anteil'] == 0, json.dumps(d))
        # the way down to the gate
        n = 0; Z = []
        while (E('GGRUNDGANG.S.halt') or E('!!GGRUNDGANG.S.flug')) and n < 300:
            steps(1); n += 1; Z.append(J('EL.kam()'))
            if E('!!GGRUNDGANG.S.flug && !GGRUNDGANG.S.halt') and E('GGRUNDGANG.S.flug.t / GGRUNDGANG.S.flug.T') > 0.55 and not os.path.exists(os.path.join(OUT, 'r_b_hinab.jpg')): bild('r_b_hinab')
        sp = max([math.dist(Z[i]['p'], Z[i + 1]['p']) for i in range(len(Z) - 1)] or [0])
        ck('the way down to the gate has no jump', sp < 4.5, f'{n} steps, longest {sp:.2f} m in 0.05 s, from {Z[0]["p"]} to {Z[-1]["p"]}')
        L = gang(vor, [0.25, 0.85], 'r')
        n = 0
        while not E('GGRUNDGANG.S.schluss') and n < 300: steps(1); n += 1
        time.sleep(1.6); raf(2); lib.page_shot(pg, OUT, 'r_y_schluss')
        s = J("({ schluss: GGRUNDGANG.S.schluss, h: document.querySelector('#ggrund h2').textContent, k: [...document.querySelectorAll('#ggrund .gr-schluss button')].filter(b => b.getClientRects().length).map(b => b.textContent) })")
        ck('at the end the last picture stands and one is asked', s['schluss'] and s['k'] == ['Hier bleiben', 'Noch einmal', 'Zurück'], json.dumps(s, ensure_ascii=False))
        neu = E('GAME.R.info.programs.length') - prog
        ck('the walk costs little: hardly more shader programs than the garden itself', neu <= 14, f'{neu} more programs, {ruf} calls before')
        pg.click('#ggrund [data-gr="zurueck"]', timeout=60000); steps(6); raf(2); nach = J('EL.vorher()')
        ab = {k: [vor[k], nach[k]] for k in vor if (abs(vor[k] - nach[k]) > (0.6 if k == 't' else 1e-6) if isinstance(vor[k], (int, float)) and not isinstance(vor[k], bool) else vor[k] != nach[k])}
        ck('„Zurück“: view, hour, weather, figure as before', not ab, json.dumps(ab))
        ck('the planner is back, nothing left over it', E("document.body.dataset.rundgang") != '1' and E("document.getElementById('ggrund').hidden") and not E('!!GAME.CAMSET && !!GAME.CAMSET.fn') and E("GG.fenster !== undefined && document.getElementById('ggbib').getClientRects().length > 0"), '')
        lib.settle_light(pg); steps(30); raf(2); lib.page_shot(pg, OUT, 'r_z_zurueck')
        # staying: keys only, straight to the end, then the finest seat in the evening
        E("GGRUNDGANG.start(); 0"); steps(4)
        for _ in range(12):
            if E('GGRUNDGANG.S.schluss'): break
            pg.keyboard.press('ArrowRight'); steps(2)
        ck('the arrow key goes through it', E('GGRUNDGANG.S.schluss'), json.dumps(J('GGRUNDGANG.stand()'), ensure_ascii=False)[:300])
        pg.click('#ggrund [data-gr="bleiben"]', timeout=60000); warte('GGVERWEILEN.an || PLAY.seat', 60); lib.settle_light(pg); steps(40); raf(2)
        s = J("({ an: GGVERWEILEN.an, sitz: !!PLAY.seat, sonne: DN.state && DN.state.sunEl, rund: GGRUNDGANG.an, mode: GAME.P.mode })")
        ck('„Hier bleiben“: one sits (or lies) there in the evening', (s['an'] or s['sitz']) and s['sonne'] < -3 and not s['rund'] and s['mode'] == 'walk', json.dumps(s))
        lib.page_shot(pg, OUT, 'r_zz_bleiben')
        E("GGVERWEILEN.an && PLAY.stand(true); PLAY.seat && PLAY.stand(true); GGSONNE.heute(); 0"); steps(10)
        # in the middle of it Esc
        E("GGANSICHT.geh('plan', { ganz: true, sofort: true }); 0"); steps(4); vor = J('EL.vorher()'); E("GGRUNDGANG.start(); 0"); steps(12); pg.keyboard.press('Escape'); steps(6); nach = J('EL.vorher()')
        ck('Esc ends it at any time; the plan is where it was', not E('GGRUNDGANG.an') and nach['mode'] == 'top' and abs(nach['th'] - vor['th']) < 1e-6 and abs(nach['t'] - vor['t']) < 1, json.dumps([vor['th'], nach['th'], vor['t'], nach['t']]))

    def heute():
        E("GG.waehle(null); 0")
        E("(() => { const S = GBAU.state; for (const it of S.items.slice()) GBAU.remove ? GBAU.remove(it.id) : 0; })(); 0"); steps(6)
        E("GGANSICHT.geh('fuss', { sofort: true, ganz: true }); 0"); steps(10)
        print('      items', E('GBAU.state.items.length'), flush=True)
        lib.werkzeug(pg, 'rundgang'); steps(1)
        ck('it stands in the window „Werkzeuge“ and works without a draft too', E('GGRUNDGANG.an'))
        gang(None, [0.5], 'h')
        E('GGRUNDGANG.ende(false); 0'); steps(6)

    # ---------------- plan · bird's-eye view · on foot ----------------
    def wechsel():
        E("GGSONNE.jahreszeit('sommer'); EL.uhr(6, 20, 1080); 0"); steps(8); lib.settle_light(pg)
        def flug(v, o='{}'):
            K = [J('EL.kam()')]; E(f"GGANSICHT.geh('{v}', {o}); 0"); n = 0
            while (E('GGANSICHT.fliegt') or n < 4) and n < 60: steps(1); n += 1; K.append(J('EL.kam()'))
            steps(6); K.append(J('EL.kam()')); D = [math.dist(K[i]['p'], K[i + 1]['p']) for i in range(len(K) - 1)]
            W = [math.degrees(math.acos(max(-1, min(1, sum(p * q for p, q in zip(K[i]['f'], K[i + 1]['f'])))))) for i in range(len(K) - 1)]
            return n * 0.05, D, W, K
        E("GGANSICHT.geh('plan', { ganz: true, sofort: true }); 0"); steps(6)
        for v, o, name in [('vogel', '{ ganz: true }', 'plan → bird\'s-eye view'), ('fuss', '{ x: 3, y: 12, yaw: 200 }', 'bird\'s-eye view → on foot'), ('plan', '{}', 'on foot → plan'), ('fuss', '{ x: 3, y: 12, yaw: 200 }', 'plan → on foot')]:
            T, D, W, K = flug(v, o); print('     ', name, f'{T:.2f} s', 'm', [round(d, 2) for d in D], 'degrees', [round(w, 1) for w in W], flush=True)
            hoch = max(K[0]['p'][2], K[-1]['p'][2])
            ck(f'{name}: starts and lands softly, no jump on the way', D[0] < 0.25 * max(D) + 0.02 and D[-1] < 0.12 * max(D) + 0.05 and max(D) < 0.34 * hoch, json.dumps([round(max(D), 2), round(hoch, 1)]))
        lib.page_shot(pg, OUT, 'w_zu_fuss')
        # coming down: the first time slowly, the figure walks the last steps to its place; right after that quickly
        E("GGHINEIN.S.zuletzt = -99; GGANSICHT.geh('vogel', { ganz: true, sofort: true }); GAME.setView3(true); 0"); steps(6)
        E("GGHINEIN.S.zuletzt = -99; GGANSICHT.geh('fuss', { x: 3, y: 12, yaw: 200 }); 0"); g = J("GGHINEIN.S.geht && { L: GGHINEIN.S.geht.L, x: GAME.P.x, y: GAME.P.y, T: GGANSICHT.S.fl.T }"); n = 0; V = []
        while E('GGANSICHT.fliegt') and n < 60:
            steps(1); n += 1; V.append([round(v, 2) for v in J('[GAME.P.x, GAME.P.y, GAME.P.speed]')])
            if n in (16, 26): bild(f'w_hinein_{n}')
        steps(4); z = J('[GAME.P.x, GAME.P.y, GGHINEIN.S.geht]')
        ck('coming down on foot takes its time; the figure walks the last steps and stands exactly where one wanted to', bool(g) and g['L'] > 0.8 and 1.5 < g['T'] < 1.9 and 28 < n < 38 and max(v[2] for v in V) > 0.7 and abs(z[0] - 3) < 0.02 and abs(z[1] - 12) < 0.02 and z[2] is None, json.dumps([g, n, V[::4], z]))
        bild('w_hinein_da')
        E("GGANSICHT.geh('vogel', { ganz: true }); 0"); steps(30); E("GGANSICHT.geh('fuss', { x: 3, y: 12, yaw: 200 }); 0"); T = E('GGANSICHT.S.fl.T'); ck('up and down again right away is quick', T < 1.1, str(T)); steps(40)
        E('GAME.setView3(false); 0'); steps(4)
        n0 = E('BLENDE.S.n'); E("GGANSICHT.geh('plan'); 0"); n1 = E('BLENDE.S.n'); steps(30); time.sleep(0.8); steps(4)
        ck('into the plan its noon light dissolves in, and nothing stays over it', n1 == n0 + 1 and not E('BLENDE.an'), json.dumps(J('BLENDE.S')))
        # another season with a real click dissolves too
        E("GGANSICHT.geh('vogel', { ganz: true, sofort: true }); 0"); steps(6); pg.click('#ggtop [data-knopf=jahreszeit]', timeout=60000); steps(2); raf(2); n0 = E('BLENDE.S.n'); pg.click('#ggzeit [data-stim]', timeout=60000); da = E('BLENDE.an')
        warte('!BLENDE.S.wartet', 60); time.sleep(1.2); steps(2); ck('a mood dissolves into the picture', da and E('BLENDE.S.n') == n0 + 1 and not E('BLENDE.an'), json.dumps(J('BLENDE.S')))
        E("GGSONNE.heute(); GGSONNE.jahreszeit('sommer'); EL.uhr(6, 20, 1080); 0"); steps(6); lib.settle_light(pg)
        # the first time: in by the gate, then up over the garden
        E("GGANSICHT.geh('vogel', { ganz: true, sofort: true }); 0"); steps(4); ref = J('EL.kam()'); E("GGANSICHT.geh('plan', { ganz: true, sofort: true }); 0"); steps(4)
        E("GGHINEIN.S.da = false; GGANSICHT.geh('vogel', { ganz: true }); window.__a = GGHINEIN.ankommen(true); 0"); K = [J('EL.kam()')]; n = 0; zu = []
        while E('GGANSICHT.fliegt') and n < 140:
            steps(1); n += 1; K.append(J('EL.kam()'))
            if n in (10, 44, 66, 80): bild(f'w_ankommen_{n}')
            if n == 20: time.sleep(0.7); zu = J('EL.drueber()')
        steps(4); time.sleep(1.4); steps(2); end = J('EL.kam()'); D = [math.dist(K[i]['p'], K[i + 1]['p']) for i in range(len(K) - 1)]
        ck('the first time one comes in by the gate at eye height, then rises over the garden', E('window.__a') is True and K[1]['p'][2] < 4 and 70 < n < 120 and max(D) < 3.5 and math.dist(end['p'], ref['p']) < 0.05, json.dumps([n * 0.05, K[1]['p'], round(max(D), 2), end['p'], ref['p']]))
        ck('… the tools come to hand only up there', bool(zu) and zu['anteil'] == 0 and J('EL.drueber()')['anteil'] > 0.05 and not E('document.body.dataset.ankommen'), json.dumps([zu, J('EL.drueber()')]))
        lib.page_shot(pg, OUT, 'w_da')

    # ---------------- the sound ----------------
    def ton():
        E("GAME.audio.enable(true); 0"); time.sleep(1.5); E('GAME.step(0.2)')
        laeuft = E('EL.ohr()') == 'running'; ck('the sound engine runs', laeuft, E('GAME.audio.state()'))
        def lauf(sek):
            M = []; t0 = time.time()
            for i in range(int(sek / 0.1)):
                E('GAME.step(0.1)')
                if i % 2 == 0: M.append(E('EL.mess()'))
                w = t0 + (i + 1) * 0.1 - time.time()
                if w > 0: time.sleep(w)
            return M
        q = lambda M, k, i=0: sorted(m[i] for m in M)[min(len(M) - 1, int(len(M) * k))]
        E("EL.uhr(5, 20, 330); WETTER.preset('sonnig'); WETTER.snap(); KLANG.probe && KLANG.probe({ regen: 0, wind: 1 }); 0"); R = {}
        for name, geh in [('plan', "GGANSICHT.geh('plan', { ganz: true, sofort: true })"), ('vogel', "GGANSICHT.geh('vogel', { ganz: true, sofort: true })"), ('fuss', "GGANSICHT.geh('fuss', { sofort: true, x: 3, y: 12, yaw: 200 })")]:
            E(geh + '; 0'); lauf(3); M = lauf(14); R[name] = [q(M, 0.5), q(M, 0.9), max(m[1] for m in M), q(M, 0.5, 2)]
        print('      level (half, 90 %, peak, treble over bass)', json.dumps(R), flush=True)
        ck('the plan is quieter than the lawn, the bird\'s-eye view between or like it', R['plan'][1] < R['fuss'][1] - 3 and R['vogel'][1] < R['fuss'][1] - 1, json.dumps(R))
        ck('never silent, never near clipping', all(r[1] > -62 and r[2] < 0.92 for r in R.values()), json.dumps(R))
        # coming down into the garden it opens: no step in it louder than the birds themselves make
        E("GGANSICHT.geh('vogel', { ganz: true, sofort: true }); 0"); lauf(3); A = lauf(2); E("GGANSICHT.geh('fuss', { x: 3, y: 12, yaw: 200 }); 0"); B = lauf(3); C = lauf(5)
        print('      above', [m[0] for m in A], '\n      coming down', [m[0] for m in B], '\n      below', [m[0] for m in C], flush=True)
        ck('coming down into the garden nothing cracks', max(m[1] for m in B) < 0.92, str(max(m[1] for m in B)))
        E("KLANG.probe && KLANG.probe(null); WETTER.preset(null); WETTER.snap(); 0")

    # ---------------- the day, moment after moment ----------------
    def tag():
        E("GGFERTIG.stand.gezeigt || (window.__f = null, GGFERTIG.zeige('abendgarten').then(() => { window.__f = 1; })); 0"); warte("GGFERTIG.stand.gezeigt && !GGFERTIG.stand.laeuft", 120); steps(10)
        A = J('(() => { const L = GGRUNDGANG.lies(), q = L.weg; return { tor: q[0], ziel: q[Math.min(q.length - 1, 6)], sitz: GGFERTIG.platz(0) }; })()'); print('      places', json.dumps(A)[:300], flush=True)
        yaw = math.degrees(math.atan2(A['ziel'][0] - A['tor'][0], A['ziel'][1] - A['tor'][1]))
        am = lambda p, y: f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p[0]}, y: {p[1]}, yaw: {y} }}); GAME.P.x = {p[0]}; GAME.P.y = {p[1]}; GAME.P.feet = KERN.ground({p[0]}, {p[1]}); GAME.P.yaw = {y}; GAME.P.pitch = -4; 0"
        s = A['sitz']; SZ = ([s['x'], s['y']], s['yaw'])
        for name, uhr, wetter, wo in [('morgen_tor', (6, 20, 345), 'sonnig', (A['tor'], yaw)), ('mittag', (6, 20, 790), 'sonnig', SZ), ('abend', (6, 20, 1245), 'sonnig', SZ), ('nacht', (6, 20, 1370), 'sonnig', SZ), ('regen', (6, 21, 900), 'regen', SZ), ('nachregen', (6, 21, 1080), 'nachregen', SZ), ('schnee', (1, 20, 700), 'verschneit', SZ), ('schnee_abend', (1, 20, 1010), 'verschneit', SZ)]:
            E(f"EL.uhr({uhr[0]}, {uhr[1]}, {uhr[2]}); WETTER.preset('{wetter}'); WETTER.snap(); 0"); E(am(*wo)); steps(30); lib.settle_light(pg); E('window.GGABEND && GGABEND.sofort(); 0'); raf(2); time.sleep(0.4); steps(12)
            bild('t_' + name)
        E("WETTER.preset(null); WETTER.snap(); 0")
    teil('rundgang', rundgang); teil('wechsel', wechsel); teil('ton', ton); teil('tag', tag); teil('heute', heute)
    ck.errors([e for e in errs if '404' not in e and 'marked for update' not in e])
    ck.done()

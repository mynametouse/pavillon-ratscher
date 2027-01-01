# natur-erleben (23.12.2026): a day in the garden, from the gate into the night. Falko: „… für ein absolut großartiges Erlebnis aus allen erdenklichen
# Perspektiven“, „… der aber insgesamt immer noch stimmig, harmonisch und funktional ist“. As a person at a laptop (1280 × 631) meets it, with today's garage:
#   rundgang   the finished garden shows itself: a real click under „Abendgarten“, a picture of every place, cameras free, the end, back as before, staying
#   film       „Als Film sichern“: the walk as an MP4 file, played back
#   heute      the same without a draft, from the window „Werkzeuge“
#   mehr       … and for a second finished garden and one of the styles
#   wechsel    plan · bird's-eye view · on foot: no jump, coming down is an arrival
#   ton        how loud it is at the plan, from above, on foot, on the way down; no silence, no crack
#   tag        the moments one after the other: gate in the morning, noon, evening, night, rain, snow, with guests – a picture and a level of each
#   licht      the hour the planner opens in, compared with others; the game's own hour comes back on leaving
#   weg        in from the gate on foot along every way: nobody gets stuck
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
  // the camera as the view sets it now (SITEPLAN.ground asks applyCam)
  kam() { SITEPLAN.ground({ clientX: 5, clientY: 5 }); const c = GAME.cam; c.updateMatrixWorld(); const e = c.matrixWorld.elements; return { p: [c.position.x, -c.position.z, c.position.y], f: [-e[8], e[10], -e[9]], fov: c.fov }; },
  // what of the page lies over the picture: a grid of points, everything but the canvas and the walk's own signs
  drueber() { const S = document.getElementById('stage').getBoundingClientRect(), D = {}; let n = 0, da = 0;
    for (let i = 1; i < 16; i++) for (let j = 1; j < 9; j++) { n++; const x = S.left + S.width * i / 16, y = S.top + S.height * j / 9;
      for (const e of document.elementsFromPoint(x, y)) { if (e.tagName === 'CANVAS' || e.id === 'stage') break; if (e.closest('#ggrund')) continue; let o = 1; for (let q = e; q && q !== document.body; q = q.parentElement) o *= +getComputedStyle(q).opacity;
        if (o > 0.05 && e.id !== 'topsvg' && !e.closest('#topsvg')) { const k = (e.closest('[id]') || e).id; D[k] = (D[k] || 0) + 1; da++; break; } } }
    return { anteil: +(da / n).toFixed(3), was: D }; },
  vorher() { const P = GAME.P; return { mode: P.mode, x: P.x, y: P.y, yaw: P.yaw, tx: P.tx, ty: P.ty, th: P.th, tgt: P.tgt.slice(), r: P.r, az: P.az, el: P.el, t: CLOCK.t, e0: DN.e0, w: WETTER.S.preset, dritte: CAM3.want, musik: GGMUSIK.an, hook: !!window.GGRUNDGANG.S.an }; },
  // what one picture costs
  kosten() { const R = GAME.R, I = [0, 0], rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) { const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0;
      if (scene) { I[0]++; I[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); } return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { GAME.shot(); } finally { R.renderBufferDirect = rbd; } return [I[0], I[1], R.info.programs.length]; },
  // walks along a line as somebody does who holds the forward key and turns towards where he wants to go → how long, where he hung (then lifted past it)
  laufe(L, o = {}) { const P = GAME.P, G = (x, y) => KERN.ground(x, y), H = [], ax = o.max || 120; let i = 1, t = 0, st = 0, weg = 0;
    GGANSICHT.geh('fuss', { sofort: true, x: L[0][0], y: L[0][1], ganz: true }); P.x = L[0][0]; P.y = L[0][1]; P.feet = G(P.x, P.y);
    while (i < L.length && t < ax) { const z = L[i], d = Math.hypot(z[0] - P.x, z[1] - P.y); if (d < 0.75) { i++; continue; }
      P.yaw = Math.atan2(z[0] - P.x, z[1] - P.y) * 180 / Math.PI; const x = P.x, y = P.y; GAME.step(0.1, 1, 0, 0, 1); t += 0.1; const v = Math.hypot(P.x - x, P.y - y); weg += v;
      if (v < 0.035) { if ((st += 0.1) > 0.8) { H.push([+P.x.toFixed(1), +P.y.toFixed(1), KERN.where ? null : 0]); P.x = z[0]; P.y = z[1]; P.feet = G(z[0], z[1]); st = 0; i++; } } else st = 0; }
    return { s: +t.toFixed(1), m: +weg.toFixed(1), da: i >= L.length, haengt: H }; },
  // points of a line every q metres
  punkte(L, q = 1.2) { const A = [L[0].slice(0, 2)]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / q)); for (let k = 1; k <= n; k++) A.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    const R = [A[0]]; for (const p of A) if (Math.hypot(p[0] - R[R.length - 1][0], p[1] - R[R.length - 1][1]) > q * 0.7) R.push(p); return R; },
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
    E('BLENDE.S.immer = GGABEND.S.immer = true; window.GGHINEIN && (GGHINEIN.S.immer = true); 0')
    steps(20); lib.settle_light(pg)
    print('modules', E("[!!window.GGRUNDGANG, !!window.BLENDE, !!window.GGVERWEILEN]"), flush=True)

    # ---------------- one walk: pictures of every place, what it promises checked on the way ----------------
    def gang(vor, bilder, prefix):
        """after start(): goes through all pictures. bilder: at which part of each a picture is taken. → what stood()"""
        st = J('GGRUNDGANG.stand()'); L = st['bilder']; print('      film', json.dumps(L, ensure_ascii=False), 'worked out in ms', st['ms'], flush=True)
        ck(f'{prefix}: from the gate into the night, five to eight pictures, a good minute', L[0][0] == 'tor' and L[-1][0] == 'nacht' and 5 <= len(L) <= 8 and 38 < sum(q[2] for q in L) < 75, json.dumps([q[0] for q in L]))
        ck(f'{prefix}: every place has a plain name', all(q[1] or q[0] == 'nacht' for q in L) and not any('undefined' in q[1] for q in L), json.dumps([q[1] for q in L], ensure_ascii=False))
        zeit, haus, warten, kalls = [], [], [], []
        for i, q in enumerate(L):
            t0 = time.time(); n = 0
            while E('GGRUNDGANG.S.halt') and n < 400:
                steps(1); n += 1
                if n % 6 == 0: raf(1)
            s = J('GGRUNDGANG.stand()'); warten.append(n)
            if s['art'] != q[0]: ck(f'{prefix}: picture {i} is {q[0]}', False, json.dumps(s)); break
            zeit.append(J('[CLOCK.t % 1440, DN.state ? DN.state.sunEl : null]'))
            letzte = 0
            if q[0] == 'licht' and prefix == 'r':
                # the lights come on one after the other
                Li = []
                for _ in range(22): Li.append(E('GGABEND.S.lampen')); steps(5)
                letzte = 5.5; print('      lamps, four times a second', Li, flush=True); ck('the lights come on one after the other, not all at once', Li[0] <= 1 and max(Li) >= 5 and len(set(Li)) >= 4, json.dumps(Li))
            for a in bilder:
                k = max(0, int((a * q[2] - letzte) / 0.05)); letzte = a * q[2]; steps(k)
                soll = J(f"(() => {{ const S = GGRUNDGANG.S, c = S.film[S.i].kam(S.u); return {{ c, k: EL.kam(), innen: PLAY.indoors ? !!PLAY.indoors() : null, mode: GAME.P.mode, xy: [GAME.P.x, GAME.P.y] }}; }})()")
                ab = math.dist(soll['c']['p'], soll['k']['p'])
                if ab > 0.02: ck(f'{prefix}/{q[0]}: the camera is where the film says', False, json.dumps(soll))
                haus.append([q[0], soll['innen']])
                bild(f"{prefix}_{i}_{q[0]}_{int(a * 100)}")
            kalls.append([q[0]] + J('EL.kosten()'))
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
        vor = J('EL.vorher()'); ruf = J('EL.kosten()'); prog = ruf[2]
        t0 = time.time(); pg.click('#ggbib [data-fertig="rundgang"]', timeout=60000)
        ck('a real click starts it', E('GGRUNDGANG.an') and E("document.body.dataset.rundgang") == '1', f"{round(time.time() - t0, 1)} s")
        ck('the picture of before is held while the first one is made', E('BLENDE.an'), json.dumps(J('BLENDE.S')))
        time.sleep(0.8); steps(2); raf(2); d = J('EL.drueber()')
        ck('nothing of the planner stands over the picture', d['anteil'] == 0, json.dumps(d))
        L = gang(vor, [0.25, 0.85], 'r')
        n = 0
        while not E('GGRUNDGANG.S.schluss') and n < 300: steps(1); n += 1
        time.sleep(1.6); raf(2); lib.page_shot(pg, OUT, 'r_y_schluss')
        s = J("({ schluss: GGRUNDGANG.S.schluss, h: document.querySelector('#ggrund h2').textContent, k: [...document.querySelectorAll('#ggrund .gr-schluss>div button')].filter(b => b.getClientRects().length).map(b => b.textContent) })")
        ck('at the end the last picture stands and one is asked', s['schluss'] and s['k'] == ['Hier bleiben', 'Ein Jahr ansehen', 'Noch einmal', 'Zurück'], json.dumps(s, ensure_ascii=False))
        neu = E('GAME.R.info.programs.length') - prog
        ck('the walk costs little: hardly more shader programs than the garden itself', neu <= 14, f'{neu} more programs; before it {ruf} (calls, triangles, programs)')
        pg.click('#ggrund [data-gr="zurueck"]', timeout=60000); steps(6); raf(2); nach = J('EL.vorher()')
        ab = {k: [vor[k], nach[k]] for k in vor if (abs(vor[k] - nach[k]) > (0.6 if k == 't' else 1e-6) if isinstance(vor[k], (int, float)) and not isinstance(vor[k], bool) else vor[k] != nach[k])}
        ck('„Zurück“: view, hour, weather, figure as before', not ab, json.dumps(ab))
        ck('the planner is back, nothing left over it', E("document.body.dataset.rundgang") != '1' and E("document.getElementById('ggrund').hidden") and not E('!!GAME.CAMSET && !!GAME.CAMSET.fn') and E("GG.fenster !== undefined && document.getElementById('ggbib').getClientRects().length > 0"), '')
        lib.settle_light(pg); steps(30); raf(2); lib.page_shot(pg, OUT, 'r_z_zurueck')
        jahr(vor)
        # staying: keys only, straight to the end, then the finest seat in the evening
        E("GGRUNDGANG.start(); 0"); steps(4)
        for _ in range(12):
            if E('GGRUNDGANG.S.schluss'): break
            pg.keyboard.press('ArrowRight'); steps(2)
        ck('the arrow key goes through it', E('GGRUNDGANG.S.schluss'), json.dumps(J('GGRUNDGANG.stand()'), ensure_ascii=False)[:300])
        pg.click('#ggrund [data-gr="bleiben"]', timeout=60000); warte('GGVERWEILEN.an || PLAY.seat', 60); lib.settle_light(pg); steps(40); raf(2)
        s = J("({ an: GGVERWEILEN.an, sitz: !!PLAY.seat, sonne: DN.state && DN.state.sunEl, rund: GGRUNDGANG.an, mode: GAME.P.mode })")
        ck('„Hier bleiben“: one sits (or lies) there in the evening', (s['an'] or s['sitz']) and s['sonne'] < -3 and not s['rund'] and s['mode'] == 'walk', json.dumps(s))
        if not s['an']: print('      seat', E("(() => { const z = GGVERWEILEN.platz(); if (!z) return 'none'; let f = ''; try { z.a.run(); } catch (e) { f = String(e.stack || e); } return JSON.stringify({ id: z.a.id, l: z.a.label(), vor: z.vor, seat: !!PLAY.seat, f, P: [GAME.P.x, GAME.P.y], hold: !!PLAY.hold }); })()"), flush=True)
        ck('… and the garden stays alone with one: no tools', E("document.body.dataset.ruhe") == '1' and J('EL.drueber()')['anteil'] < 0.08, json.dumps(J('EL.drueber()')))
        lib.page_shot(pg, OUT, 'r_zz_bleiben')
        E("GGVERWEILEN.an && PLAY.stand(true); PLAY.seat && PLAY.stand(true); GGSONNE.heute(); 0"); steps(10)
        # in the middle of it Esc
        E("GGANSICHT.geh('plan', { ganz: true, sofort: true }); 0"); steps(4); vor = J('EL.vorher()'); E("GGRUNDGANG.start(); 0"); steps(12); pg.keyboard.press('Escape'); steps(6); nach = J('EL.vorher()')
        ck('Esc ends it at any time; the plan is where it was', not E('GGRUNDGANG.an') and nach['mode'] == 'top' and abs(nach['th'] - vor['th']) < 1e-6 and abs(nach['t'] - vor['t']) < 1, json.dumps([vor['th'], nach['th'], vor['t'], nach['t']]))

    # other gardens: a second finished one, one of the styles – a picture of every place
    def mehr():
        E("GGSONNE.jahreszeit('sommer'); GG.bibliothek.zeige('ideen'); 0"); raf(3); warte('GPLAN.ready', 90)
        def zeig(name, leg):
            E(leg); warte('window.__f', 150); steps(20); raf(3); time.sleep(0.8); steps(20); E("GGRUNDGANG.start(); 0"); gang(None, [0.5], name); E("GGRUNDGANG.ende(false); 0"); steps(8)
        zeig('g', "window.__f = null; GGFERTIG.zeige('haengematte').then(() => { window.__f = 1; }); 0")
        E("document.querySelector('[data-ideen-bestand=\"1\"]').click(); 0"); warte('ENTEIN.stand.fertig && ENTEIN.stand.karten.length >= 2', 300)  # (a building may give way: the templates drawn on the plot as it is then, V65 by the one engine)
        # a garden in a style comes up as the finished ones do, behind the picture of the garden before it, and offers its walk
        # (chosen from the plan: the change to the view from above must not let the held picture go while the garden still rises)
        E("GGANSICHT.geh('plan', { ganz: true, sofort: true }); 0"); steps(4)
        E('window.__f = null; window.__luecke = 0; (function f() { if (GB3D.steigt() && !(BLENDE.haelt && !BLENDE.S.wartet)) window.__luecke++; if (!window.__f) requestAnimationFrame(f); })(); ENTEIN.zeige(ENTEIN.stand.karten[1]).then(() => { window.__f = 1; }); 0'); warte('BLENDE.an || window.__f', 120); deck = J('({ an: BLENDE.an, steigt: GB3D.steigt(), da: GB3D.LIVE.size })'); warte('window.__f', 180)
        st = J('({ da: GB3D.LIVE.size, soll: GBAU.state.items.length, steigt: GB3D.steigt(), name: GGIDEEN.regal.gezeigt })'); print('      style garden', json.dumps([deck, st], ensure_ascii=False), flush=True)
        ck('a garden in a style comes up behind the picture of the one before it, and all of it stands', deck['an'] and st['da'] == st['soll'] and st['soll'] > 10 and not st['steigt'] and E('window.__luecke') == 0 and E('GAME.P.mode') == 'orbit', json.dumps([deck, st, E('window.__luecke')], ensure_ascii=False))
        for _ in range(6):
            steps(12)
            if not E('BLENDE.S.wartet'): break
        time.sleep(1.6); steps(8); raf(3); ck('… and the picture of before is gone', not E('BLENDE.an'), json.dumps(J('BLENDE.S'))); lib.page_shot(pg, OUT, 's_regal')
        kn = J("[...document.querySelectorAll('#ggbib [data-ideen-rundgang], #ggbib [data-fertig=rundgang]')].filter(b => b.getClientRects().length).map(b => b.textContent)"); ck('under it stands „Rundgang“ too, once', kn == ['Rundgang'], json.dumps(kn))
        pg.click('#ggbib :is([data-ideen-rundgang], [data-fertig=rundgang])', timeout=60000); ck('a real click starts the walk of the style garden', E('GGRUNDGANG.an'), ''); gang(None, [0.5], 's'); E('GGRUNDGANG.ende(false); 0'); steps(8)

    # „Als Film sichern“: the walk written into a file. (A picture every second and a half of the film instead of thirty a second – a picture takes seconds here)
    def film():
        E("GGSONNE.jahreszeit('sommer'); GG.bibliothek.zeige('ideen'); 0"); raf(3); warte('GPLAN.ready', 90)
        E("GGFERTIG.stand.gezeigt === 'abendgarten' ? (window.__f = 1) : (window.__f = null, GGFERTIG.zeige('abendgarten').then(() => { window.__f = 1; })); 0"); warte('window.__f', 120); steps(20); raf(3); steps(10)
        E("GGRUNDGANG.start(); 0"); steps(4)
        for _ in range(12):
            if E('GGRUNDGANG.S.schluss'): break
            pg.keyboard.press('ArrowRight'); steps(2)
        kn = J("[...document.querySelectorAll('#ggrund [data-gr^=\"film:\"]')].filter(b => b.getClientRects().length).map(b => b.textContent)")
        ck('at the end of the walk stands „Als Film sichern“: with a voice, music only, silent', E('GGFILM.kann()') and kn == ['mit Stimme', 'nur Musik', 'ohne Ton'], json.dumps([kn, E('GGFILM.kann()')], ensure_ascii=False)); lib.page_shot(pg, OUT, 'f_a_schluss')
        # V48: what is said and heard, worked out as for a file: the garden by its name, the voice over the rest, never two sentences at once
        B = json.loads(E('''(async () => { const F = GGRUNDGANG.S.film, B = await GGFILMTON.mische(F, Object.assign({ stimme: true }, GGRUNDGANG.woran())), M = await GGFILMTON.mische(F, { stimme: false }), U = await GGFILMTON.mische(F, Object.assign({ stimme: true, unter: true }, GGRUNDGANG.woran())), g = F.reduce((s, q) => s + q.t, 0);
          const laut = (b, a, z) => { const x = b.getChannelData(0).subarray(Math.round(a * 48000), Math.round(z * 48000)); let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / Math.max(1, x.length)); };
          return JSON.stringify({ ganz: g, s: B.duration, plan: B.plan.map(q => [q.id, q.t, q.d]), worte: B.plan.map(q => +laut(B, q.t + 0.1, q.t + q.d - 0.1).toFixed(3)), musik: +laut(M, 6, 12).toFixed(4), ende: +laut(B, g - 0.15, g).toFixed(4), unter: B.plan.map(q => +laut(U, q.t + 0.1, q.t + q.d - 0.1).toFixed(4)) }); })().catch(e => JSON.stringify({ fehler: String(e) }))''')); print('      sound', json.dumps(B, ensure_ascii=False), flush=True)
        P = B.get('plan') or []
        ck('its sound: the garden by its name first, at least four sentences, none into another, each at least 18 dB over music, birds and fire (Falko: „nicht lauter als die Stimme“), silence at the end', not B.get('fehler') and abs(B['s'] - B['ganz']) < 0.1 and len(P) >= 4 and P[0][0] == 'n-abendgarten' and all(a[1] + a[2] + 0.5 < b[1] for a, b in zip(P, P[1:])) and min(B['worte']) > 0.04 and B['musik'] > 0.02 and all(u * 7.9 < w for u, w in zip(B['unter'], B['worte'])) and B['ende'] < 0.01, json.dumps(B, ensure_ascii=False)[:500])
        # (three pictures of the walk are enough here: a picture takes seconds in this browser. The whole was seen on Falko's laptop, 26.12.2026: 62 s in two minutes)
        E("(() => { const F = GGRUNDGANG.S.film.slice(0, 3); F[2] = Object.assign({}, F[2], { ende: true }); GGRUNDGANG.S.film = F; return 0; })()")
        pg.click('#ggrund [data-gr="film:stimme"]', timeout=60000); t0 = time.time()
        while time.time() - t0 < 20 and not E('GGFILM.an'): time.sleep(0.2)
        ck('a click begins to write it', E('GGFILM.an') and E("document.querySelector('#ggrund .gr-film').getClientRects().length > 0"), E("document.querySelector('#ggrund .gr-film').textContent"))
        lib.page_shot(pg, OUT, 'f_b_schreibt')
        # the page's own loop writes it, as on a real computer – only nearly two seconds of the film a picture instead of a thirtieth, because a picture takes that long here
        E('window.__eile = 1; KERN.tick(() => { const S = GGRUNDGANG.S; if (window.__eile && GGFILM.an && !S.halt && !S.schluss) S.t += 1.4; }, "test/film"); window.FREEZE = false; 0'); t0 = time.time(); st = []
        while time.time() - t0 < 1000 and E('GGFILM.an'): time.sleep(3); st.append(round(E('GGFILM.anteil'), 2))
        E('window.__eile = 0; window.FREEZE = true; 0'); print('      how far, every three seconds', st, flush=True)
        f = J("GGFILM.letzter && { name: GGFILM.letzter.name, mb: GGFILM.letzter.mb, s: GGFILM.letzter.s, codec: GGFILM.letzter.codec, bilder: GGFILM.letzter.bilder, ton: GGFILM.letzter.ton }"); print('      film', json.dumps(f, ensure_ascii=False), round(time.time() - t0), 's', flush=True)
        ck('the film is written, named after the garden', bool(f) and f['name'] == 'Abendgarten.mp4' and 15 < f['s'] < 35 and f['bilder'] > 10, json.dumps(f, ensure_ascii=False))
        if not f: E('GGRUNDGANG.ende(false); 0'); steps(6); return
        v = json.loads(E('''(async () => { const v = document.createElement('video'), c = document.createElement('canvas'); v.muted = true; v.src = URL.createObjectURL(GGFILM.letzter.blob); await new Promise((r, x) => { v.onloadedmetadata = r; v.onerror = () => x(new Error('video ' + (v.error && v.error.message))); });
          const o = { s: v.duration, w: v.videoWidth, h: v.videoHeight, hell: [] }; c.width = 64; c.height = 32; for (const t of [3, 9, 15]) { v.currentTime = t; await new Promise(r => { v.onseeked = r; }); const q = c.getContext('2d'); q.drawImage(v, 0, 0, 64, 32); const d = q.getImageData(0, 0, 64, 32).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; o.hell.push(Math.round(s / 64 / 32 / 3)); }
          return JSON.stringify(o); })().catch(e => JSON.stringify({ fehler: String(e) }))''')); print('      played back', json.dumps(v), flush=True)
        ck('a player opens it: its length, its size, pictures in it', not v.get('fehler') and abs(v['s'] - f['s']) < 1.6 and [v['w'], v['h']] == [1280, 720] and min(v['hell']) > 12, json.dumps(v))
        d = E("(async () => { const b = new Uint8Array(await GGFILM.letzter.blob.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); })()"); import base64; open(os.path.join(OUT, 'f_abendgarten.mp4'), 'wb').write(base64.b64decode(d))
        ck('afterwards one is asked again, and told where the film lies – and that it is silent, where the browser writes no sound', (bool(f['ton']) or 'stumm' in E("document.querySelector('#ggrund .gr-schluss p').textContent")) and E('GGRUNDGANG.S.schluss') and 'Abendgarten.mp4' in E("document.querySelector('#ggrund .gr-schluss p').textContent"), E("document.querySelector('#ggrund .gr-schluss p').textContent")); lib.page_shot(pg, OUT, 'f_c_gesichert')
        E("GGRUNDGANG.ende(false); 0"); steps(6)

    # „Ein Jahr ansehen“: the same place from April to the snow
    def jahr(vor):
        E("GGRUNDGANG.start(); 0"); steps(4)
        for _ in range(12):
            if E('GGRUNDGANG.S.schluss'): break
            pg.keyboard.press('ArrowRight'); steps(2)
        pg.click('#ggrund [data-gr="jahr"]', timeout=60000); L = J('GGRUNDGANG.stand()')['bilder']; print('      year', json.dumps(L, ensure_ascii=False), flush=True)
        ck('„Ein Jahr ansehen“: eight months at the finest place', len(L) == 8 and L[0][1] == 'April' and L[-1][1] == 'Januar', json.dumps([q[1] for q in L]))
        K, T = [], []
        for i in range(len(L)):
            n = 0
            while E('GGRUNDGANG.S.halt') and n < 200:
                steps(1); n += 1
                if n % 6 == 0: raf(1)
            letzt = i == len(L) - 1; K.append(J('EL.kam()')['p']); T.append([n, J("[new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5).getUTCMonth() + 1, WETTER.S.preset, +WETTER.S.snowC.toFixed(2)]")]); steps(110 if letzt else 30); raf(2); bild(f'j_{i}_{L[i][1].lower()}')
            m = 0
            while E(f'GGRUNDGANG.S.i === {i} && !GGRUNDGANG.S.schluss') and m < 200: steps(1); m += 1
            K.append(J('EL.kam()')['p']) if i == len(L) - 1 else None
        print('      steps waited, month, weather, snow', json.dumps(T), flush=True)
        ck('the months follow each other, the last lies in snow', [t[1][0] for t in T] == [4, 5, 6, 8, 9, 10, 12, 1] and T[-1][1][2] > 0.5, json.dumps(T))
        ck('the last evening in the snow: the lights are on', E('GGABEND.an') and E('DN.state.sunEl') < -1.5, json.dumps([E('DN.state.sunEl'), E('GGABEND.S.lampen')]))
        D = [math.dist(K[i], K[i + 1]) for i in range(len(K) - 1)]; ck('the camera hardly moves from month to month, and never jumps', max(D) < 1.1, json.dumps([round(d, 2) for d in D]))
        ck('at its end one may stay, see it again or go back', J("[...document.querySelectorAll('#ggrund .gr-schluss>div button')].filter(b => b.getClientRects().length).map(b => b.textContent)") == ['Hier bleiben', 'Noch einmal', 'Zurück'])
        pg.click('#ggrund [data-gr="zurueck"]', timeout=60000); steps(6); raf(2); nach = J('EL.vorher()')
        ab = {k: [vor[k], nach[k]] for k in vor if (abs(vor[k] - nach[k]) > (3 if k == 't' else 1e-6) if isinstance(vor[k], (int, float)) and not isinstance(vor[k], bool) else vor[k] != nach[k])}
        ck('… and the day, the weather, the view are as before', not ab, json.dumps(ab)); lib.settle_light(pg)

    def heute():
        E("GG.waehle(null); 0")
        E("(() => { const S = GBAU.state; for (const it of S.items.slice()) GBAU.remove ? GBAU.remove(it.id) : 0; })(); 0"); steps(6)
        E("GGANSICHT.geh('fuss', { sofort: true, ganz: true }); 0"); steps(10)
        print('      items', E('GBAU.state.items.length'), flush=True)
        pg.click('#ggtop [data-gg=werkzeuge]', timeout=60000); steps(2); raf(2); lib.page_shot(pg, OUT, 'h_werkzeuge'); lib.werkzeug(pg, 'rundgang'); steps(1)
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
            ck(f'{name}: starts and lands softly, no jump on the way', D[0] < 0.3 * max(D) + 0.02 and D[-1] < 0.12 * max(D) + 0.05 and max(D) < 0.34 * hoch, json.dumps([round(max(D), 2), round(hoch, 1)]))
        lib.page_shot(pg, OUT, 'w_zu_fuss')
        # coming down: the first time slowly, the figure walks the last steps to its place; right after that quickly
        E("GGHINEIN.S.zuletzt = -99; GGANSICHT.geh('vogel', { ganz: true, sofort: true }); GAME.setView3(true); 0"); steps(6)
        E("GGHINEIN.S.zuletzt = -99; GGANSICHT.geh('fuss', { x: 3, y: 12, yaw: 200 }); 0"); g = J("GGHINEIN.S.geht && { L: GGHINEIN.S.geht.L, z: [GGHINEIN.S.geht.z.x, GGHINEIN.S.geht.z.y], x: GAME.P.x, y: GAME.P.y, T: GGANSICHT.S.fl.T, steil: GGANSICHT.S.fl.steil }"); n = 0; V = []
        while E('GGANSICHT.fliegt') and n < 60:
            steps(1); n += 1; V.append([round(v, 2) for v in J('[GAME.P.x, GAME.P.y, GAME.P.speed]')])
            if n in (16, 26): bild(f'w_hinein_{n}')
        steps(4); z = J('[GAME.P.x, GAME.P.y, GGHINEIN.S.geht]')
        ck('coming down on foot takes its time; the figure walks the last steps and stands exactly where one wanted to', bool(g) and g['L'] > 0.8 and 1.5 < g['T'] < 1.9 and 28 < n < 38 and max(v[2] for v in V) > 0.7 and math.dist(z[:2], g['z']) < 0.02 and z[2] is None, json.dumps([g, n, V[::4], z]))
        bild('w_hinein_da')
        E("GGANSICHT.geh('vogel', { ganz: true }); 0"); steps(30); E("GGANSICHT.geh('fuss', { x: 3, y: 12, yaw: 200 }); 0"); T = E('GGANSICHT.S.fl.T'); ck('up and down again right away is quick', T < 1.1, str(T)); steps(40)
        E('GAME.setView3(false); 0'); steps(4)
        n0 = E('BLENDE.S.n'); E("GGANSICHT.geh('plan'); 0"); n1 = E('BLENDE.S.n'); steps(30); time.sleep(0.8); steps(4)
        ck('into the plan its noon light dissolves in, and nothing stays over it', n1 == n0 + 1 and not E('BLENDE.an'), json.dumps(J('BLENDE.S')))
        # (what is left out of the picture while its shader program is being made would jump in after the dissolve: render/programme.js, off on this browser's graphics)
        E('PROGRAMME.S.offen = 1; BLENDE.ueber(() => 0, { min: 0.1, max: 2 }); 0'); steps(12); da = E('!!BLENDE.S.wartet'); E('PROGRAMME.S.offen = 0; 0'); steps(2); weg = E('!!BLENDE.S.wartet'); time.sleep(1); steps(2)
        ck('a picture in which something is still missing stays covered until it is there', da and not weg and not E('BLENDE.an'), json.dumps([da, weg]))
        # another season with a real click dissolves too
        E("GGANSICHT.geh('vogel', { ganz: true, sofort: true }); GG.waehle(null); 0"); steps(6); pg.click('#ggtop [data-knopf=jahreszeit]', timeout=60000); steps(2); raf(2); n0 = E('BLENDE.S.n'); pg.click('#ggzeit [data-stim]', timeout=60000); da = E('BLENDE.an')
        warte('!BLENDE.S.wartet', 60); time.sleep(1.2); steps(2); ck('a mood dissolves into the picture', da and E('BLENDE.S.n') == n0 + 1 and not E('BLENDE.an'), json.dumps(J('BLENDE.S')))
        pg.click('#ggzeit [data-zu]', timeout=60000); E("GGSONNE.heute(); GGSONNE.jahreszeit('sommer'); EL.uhr(6, 20, 1080); 0"); steps(6); lib.settle_light(pg)
        # the first time: in by the gate, then up over the garden
        E("GGANSICHT.geh('vogel', { ganz: true, sofort: true }); 0"); steps(4); ref = J('EL.kam()'); E("GGANSICHT.geh('plan', { ganz: true, sofort: true }); 0"); steps(4)
        E("GGHINEIN.S.da = false; GGANSICHT.geh('vogel', { ganz: true }); window.__a = GGHINEIN.ankommen(true); 0"); K = [J('EL.kam()')]; n = 0; zu = []
        while E('!!GGHINEIN.S.tor') and n < 100:
            steps(1); n += 1; K.append(J('EL.kam()'))
            if n in (4, 50): bild(f'w_ankommen_{n}')
            if n == 20: time.sleep(0.7); zu = J('EL.drueber()')
        da = E('BLENDE.an'); K.pop(); steps(4); raf(2); lib.page_shot(pg, OUT, 'w_ankommen_oben'); steps(56); time.sleep(1.4); steps(2); end = J('EL.kam()'); D = [math.dist(K[i]['p'], K[i + 1]['p']) for i in range(len(K) - 1)]
        # (3.8 s since the way leads over the bridge – 76 steps of 0.05 s, and one or two more while the light of the planner comes in)
        ck('the first time one comes in by the gate at eye height, a few steps, then the garden from above dissolves in', E('window.__a') is True and all(k['p'][2] < 2.5 for k in K) and 70 < n < 90 and max(D) < 0.12 and da and math.dist(end['p'], ref['p']) < 0.05, json.dumps([n * 0.05, K[0]['p'], round(max(D), 3), da, end['p'], ref['p']]))
        ck('… the tools come to hand only up there', bool(zu) and zu['anteil'] == 0 and J('EL.drueber()')['anteil'] > 0.05 and not E('document.body.dataset.ankommen'), json.dumps([zu, J('EL.drueber()')]))
        E("GGHINEIN.S.zuletzt = -99; GGANSICHT.geh('fuss'); 0"); steps(44); bild('w_erster_schritt'); E("GGANSICHT.geh('vogel', { ganz: true, sofort: true }); 0"); steps(4)
        # a click ends it at once
        E("GGHINEIN.S.da = false; GGANSICHT.geh('vogel', { ganz: true }); GGHINEIN.ankommen(true); 0"); steps(8); pg.keyboard.press('Shift'); steps(1)
        ck('a key or a click ends it at once', not E('!!GGHINEIN.S.tor') and not E('!!GGHINEIN.S.sinkt') and math.dist(J('EL.kam()')['p'], ref['p']) < 0.05, json.dumps(J('EL.kam()')['p'])); steps(4); time.sleep(1.2)
        lib.page_shot(pg, OUT, 'w_da')

    # ---------------- the light one plans by ----------------
    def licht():
        E("GGSONNE.heute(); GG.waehle(null); 0"); steps(4)
        a = J("({ vor: GGTAGLICHT.S.vor, t: CLOCK.t % 1440, schoen: GGTAGLICHT.schoen(), sonne: DN.state && DN.state.sunEl })")
        print('      the planner opened at', json.dumps(a), flush=True)
        ck('the planner opens in the finest light of the day; the game keeps its own hour', bool(a['vor']) and 900 < a['schoen'] < 1080 and a['vor']['t'] % 1440 != a['schoen'], json.dumps(a))
        def reihe(name, wo):
            for m in (450, 615, 970, 1035, 1095):
                E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {m}; DN.update(true); 0"); E(wo + '; 0'); steps(8); lib.settle_light(pg); steps(4); bild(f'l_{name}_{m // 60:02d}{m % 60:02d}')
        reihe('heute', "GGANSICHT.geh('vogel', { ganz: true, sofort: true })")
        E("window.__f = null; GGFERTIG.zeige('haengematte').then(() => { window.__f = 1; }); 0"); warte('window.__f', 120); steps(20); raf(3); time.sleep(0.8); steps(20)
        reihe('garten', "GGANSICHT.geh('vogel', { ganz: true, sofort: true })")
        p = J('GGFERTIG.platz(0)'); reihe('fuss', f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p['x']}, y: {p['y']}, yaw: {p['yaw']} }})")
        # leaving gives the game its hour back, coming again brings the light again; a mood tried in between does not stay either
        E("GGSTIMMUNG.waehle('schnee'); 0"); steps(6); E("GBAU.exit(); 0"); steps(6); b = J("({ t: CLOCK.t, e0: DN.e0, w: WETTER.S.preset, on: !!(window.GG && GG.on) })")
        ck('leaving the planner, day, hour and weather of the game are as they were', not b['on'] and abs(b['t'] - a['vor']['t']) < 2 and b['e0'] == a['vor']['e0'] and b['w'] is None, json.dumps([a['vor'], b]))
        E("GBAU.enter(); 0"); warte('window.GG && GG.on', 60); steps(6); c = J("({ t: CLOCK.t % 1440, vor: GGTAGLICHT.S.vor })")
        ck('… and coming again it is light again', abs(c['t'] - a['schoen']) < 3 and bool(c['vor']), json.dumps(c))
        E('BLENDE.S.immer = true; GGHINEIN.S.immer = true; 0')

    # ---------------- the pace of whoever walks through the garden he plans ----------------
    def tempo():
        # the pace, with the real key and the page's own loop: a stroll at first, the usual pace only on a longer way
        a = J("(() => { const L = EL.punkte(GGRUNDGANG.lies().weg, 1), k = L.findIndex(p => Math.hypot(p[0] - STREAM.bridgeGardenEnd[0], p[1] - STREAM.bridgeGardenEnd[1]) < 1.2) + 1, p = L[k], z = L[Math.min(L.length - 1, k + 11)]; return { p, yaw: Math.atan2(z[0] - p[0], z[1] - p[1]) * 180 / Math.PI }; })()")
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {a['p'][0]}, y: {a['p'][1]}, yaw: {a['yaw']} }}); 0"); steps(6); E("document.activeElement && document.activeElement.blur(); window.FREEZE = false; 0"); pg.keyboard.down('w'); t0 = time.time(); V = []
        while time.time() - t0 < 40 and len([v for v in V if 1.45 < v < 1.75]) < 4: V.append(round(E('GAME.P.speed'), 2)); time.sleep(0.25)
        pg.keyboard.up('w'); time.sleep(0.5); E('window.FREEZE = true; 0'); steps(4)
        # (the rest step by step: this browser draws so slowly that the page's own three seconds take more than a minute)
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {a['p'][0]}, y: {a['p'][1]}, yaw: {a['yaw']} }}); 0"); steps(4)
        G = J('(() => { const o = []; GAME.gangart(1, 0, 0); for (let i = 0; i < 120; i++) { GAME.step(0.05, 1, 0, 0, GAME.gangart(0.05, 1, 0)); if (i % 10 === 9) o.push(+GAME.P.speed.toFixed(2)); } return o; })()')
        ck('one sets off at a stroll and gets into the usual pace only on a longer way', len([v for v in V if 1.45 < v < 1.75]) >= 2 and max(V) < 1.8 and all(v < 1.75 for v in G[:6]) and max(G) > 2.3, json.dumps([V[:40], G]))

    # ---------------- walking in from the gate: does the figure get through? ----------------
    def weg():
        def garten(gid):
            E(f"window.__f = null; GGFERTIG.zeige('{gid}').then(r => {{ window.__f = 1; }}).catch(e => {{ window.__f = 'x' + e; }}); 0"); warte('window.__f', 120); steps(20); raf(3); time.sleep(0.8); steps(20)
        for gid in [''] + GAERTEN:
            if gid: garten(gid)
            r = J("(() => { const W = GGRUNDGANG.lies(), a = EL.laufe(EL.punkte(W.weg)), T = GPLAN.site(), S = GBAU.state.items.filter(i => i.typ === 'weg-frei').map(i => GBFORM.welt(i, GBFORM.kurve(i.o.f.p, false, 0.5))).filter(L => GGRUNDREIN.linie(L).lang > 5); return { haupt: a, neben: S.slice(0, 5).map(L => EL.laufe(EL.punkte(L), { max: 60 })) }; })()")
            n = [r['haupt']] + r['neben']
            ck(f"{gid or 'heute'}: from the gate along every way without getting stuck", all(q['da'] and not q['haengt'] for q in n), json.dumps(n))

    # ---------------- the sound ----------------
    def lauf(sek):
        # as fast as in reality, so that what is worked out is also heard
        M = []; t0 = time.time()
        for i in range(int(sek / 0.1)):
            E('GAME.step(0.1)')
            if i % 2 == 0: M.append(E('EL.mess()'))
            w = t0 + (i + 1) * 0.1 - time.time()
            if w > 0: time.sleep(w)
        return M
    q = lambda M, k, i=0: sorted(m[i] for m in M)[min(len(M) - 1, int(len(M) * k))]
    def horch():
        if E('!!EL.an'): return True
        E("GAME.audio.enable(true); 0"); time.sleep(1.5); E('GAME.step(0.2)')
        return E('EL.ohr()') == 'running'
    def ton():
        laeuft = horch(); ck('the sound engine runs', laeuft, E('GAME.audio.state()'))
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
        E("KLANG.probe && KLANG.probe(null); 0")
        # the whole walk, listened to as fast as it goes: every picture has its sound, nothing breaks off, nothing leaps out
        E("GGMUSIK.schalte(false); GGRUNDGANG.start(); 0"); L = [q[0] for q in J('GGRUNDGANG.stand()')['bilder']]; B = {}; t0 = time.time(); k = 0
        while not E('GGRUNDGANG.S.schluss') and time.time() - t0 < 110:
            E('GAME.step(0.1)'); k += 1
            if k % 2 == 0: B.setdefault(E('GGRUNDGANG.S.i'), []).append(E('EL.mess()'))
            w = t0 + k * 0.1 - time.time()
            if w > 0: time.sleep(w)
        G = {L[i]: [q(M, 0.1), q(M, 0.5), q(M, 0.9), max(m[1] for m in M)] for i, M in B.items() if 0 <= i < len(L)}
        print('      the walk (quiet 10 %, half, 90 %, peak)', json.dumps(G), round(time.time() - t0), 's, music', E('GGMUSIK.an'), flush=True)
        # (heard before the compressor of audio/audio.js, which takes 1.6 down to about 0.75; since V48 somebody speaks in it, his loudest syllables reach 1.0 to 1.35)
        ck('the walk: every picture has its sound, none silent, none leaps out', all(g[1] > -58 and g[3] < 1.6 for g in G.values()) and max(g[2] for g in G.values()) - min(g[2] for g in G.values()) < 26, json.dumps(G))
        E("GGRUNDGANG.ende(false); WETTER.preset(null); WETTER.snap(); 0"); steps(4)

    # ---------------- the day, moment after moment ----------------
    def tag():
        E("GGFERTIG.stand.gezeigt || (window.__f = null, GGFERTIG.zeige('abendgarten').then(() => { window.__f = 1; })); 0"); warte("GGFERTIG.stand.gezeigt && !GGFERTIG.stand.laeuft", 120); steps(10)
        A = J('(() => { const L = GGRUNDGANG.lies(), q = L.weg; return { tor: q[0], ziel: q[Math.min(q.length - 1, 6)], sitz: GGFERTIG.platz(0) }; })()'); print('      places', json.dumps(A)[:300], flush=True)
        yaw = math.degrees(math.atan2(A['ziel'][0] - A['tor'][0], A['ziel'][1] - A['tor'][1]))
        am = lambda p, y: f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p[0]}, y: {p[1]}, yaw: {y} }}); GAME.P.x = {p[0]}; GAME.P.y = {p[1]}; GAME.P.feet = KERN.ground({p[0]}, {p[1]}); GAME.P.yaw = {y}; GAME.P.pitch = -4; 0"
        s = A['sitz']; SZ = ([s['x'], s['y']], s['yaw']); PEGEL = {}; horch()
        for name, uhr, wetter, wo in [('morgen_tor', (6, 20, 345), 'sonnig', (A['tor'], yaw)), ('mittag', (6, 20, 790), 'sonnig', SZ), ('abend', (6, 20, 1245), 'sonnig', SZ), ('nacht', (6, 20, 1370), 'sonnig', SZ), ('regen', (6, 21, 900), 'regen', SZ), ('nachregen', (6, 21, 1080), 'nachregen', SZ), ('schnee', (1, 20, 700), 'verschneit', SZ), ('schnee_abend', (1, 20, 1010), 'verschneit', SZ)]:
            E(f"EL.uhr({uhr[0]}, {uhr[1]}, {uhr[2]}); WETTER.preset('{wetter}'); WETTER.snap(); 0"); E(am(*wo)); steps(30); lib.settle_light(pg); E('window.GGABEND && GGABEND.sofort(); 0'); raf(2); time.sleep(0.4); steps(12)
            bild('t_' + name)
            lauf(2); M = lauf(7); PEGEL[name] = [q(M, 0.5), q(M, 0.9), max(m[1] for m in M), q(M, 0.5, 2), E('KLANG.zeile ? KLANG.zeile() : 0')]
        print('      level (half, 90 %, peak, treble over bass), what is to be heard', json.dumps(PEGEL, ensure_ascii=False), flush=True)
        ck('no moment of the day is silent, none cracks', all(p[1] > -60 and p[2] < 0.95 for p in PEGEL.values()), json.dumps({k: p[:3] for k, p in PEGEL.items()}))
        L = [p[1] for p in PEGEL.values()]; ck('no moment is far louder than another (within 24 dB)', max(L) - min(L) < 24, f'{min(L)} … {max(L)} dB')
        E("WETTER.preset(null); WETTER.snap(); EL.uhr(6, 20, 1110); 0")
        # with friends, in the evening
        E("GGGAESTE.schalte(true); GGGAESTE.lade('grill', 8, { k: 6, still: true }); 0"); t0 = time.time()
        while time.time() - t0 < 150 and E("GGGAESTE.S.stand === 'laeuft' && GGGAESTE.S.F.min < 1215"): steps(6); time.sleep(0.02)
        E(am(*SZ)); steps(10); lib.settle_light(pg); E('window.GGABEND && GGABEND.sofort(); 0'); steps(8); bild('t_gaeste'); lauf(2); M = lauf(8)
        print('      with eight guests', json.dumps([q(M, 0.5), q(M, 0.9), max(m[1] for m in M)]), J('GGGAESTE.S.F ? { min: GGGAESTE.S.F.min, z: GGGAESTE.S.F.G.map(a => a.zust) } : 0'), flush=True)
        E("GGGAESTE.schalte(false); 0"); steps(6)
    GAERTEN = ['abendgarten', 'haengematte', 'familiengarten']
    teil('rundgang', rundgang); teil('wechsel', wechsel); teil('ton', ton); teil('tag', tag); teil('heute', heute); teil('tempo', tempo); teil('weg', weg); teil('licht', licht); teil('mehr', mehr); teil('film', film)
    ck.errors([e for e in errs if '404' not in e and 'marked for update' not in e])
    ck.done()

# natur-gaeste: „Gäste einladen“ – guests come into one's own draft, sit, eat, stand together, children use the swing, somebody grills, the lights come on,
# they leave; five findings with marks in the plan and remedies by one click. With the garden at its real place (?lage=echt).
#   nichts   before the button is pressed nothing exists: no figure, no fetch, no mesh
#   fest     the button, the window, twelve come over the bridge, everybody stays out of beds, water, walls; what they do; the cost of a frame; the lights
#   befund   worked out to the end: five findings, the marks in the plan, a remedy sets a thing and „Rückgängig“ takes it back
#   weg      closed: the garden, the clock, the scene as before
# Pictures in out/natur_gaeste/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve natur_gaeste
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_gaeste')
ck = lib.Checks('natur_gaeste')
ENTWURF = """(() => { const a = (t, x, y, az, o) => { const p = LAGE.nach(x, y); return GBAU.add(t, p[0], p[1], { az: LAGE.az(az), o: o || {} }); };
  a('mulchweg', 1.5, -7, 0, { w: 9, d: 0.9 }); a('sitzplatz', -2, -13, 90); a('gartenbank', 3.6, -12.4, 150); a('feuerstelle', 3, -17.5, 90);
  a('teich-rund', 8, -16, 90); a('stauden', -7.4, -8.5, 0); a('rosenbogen', 1.5, -2, 90); a('schaukel', -6.3, -18.5, 90); a('sandkasten', -9, -14, 90);
  GG.waehle(null); return GBAU.state.items.length; })()"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    asked = []
    pg.on('request', lambda r: asked.append(r.url) if '/chars/' in r.url else None)
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f'GAME.step({dt})')

    def bis(minute, sec=400):
        t0 = time.time()
        while time.time() - t0 < sec and E(f"GGGAESTE.S.stand === 'laeuft' && GGGAESTE.S.F.min < {minute}"):
            steps(4, 0.2)

    def bild(name, x, y, z, yaw, pitch, fov=52):
        E(f'window.CAM3 && (CAM3.want = false); GAME.view({x}, {y}, {z}, {yaw}, {pitch}, {fov}); 0')
        steps(8, 0.03)
        lib.shot(pg, OUT, name)

    def bei(name, js, d=2.6, z=1.6, w=35, fov=50):
        q = J(f"(() => {{ const a = GGGAESTE.S.F.G.find({js}); return a ? [a.x, a.y, a.az] : null; }})()")
        if q:
            r = math.radians(q[2] + w)
            bild(name, q[0] + math.sin(r) * d, q[1] + math.cos(r) * d, z, q[2] + w + 180, -9, fov)
        return bool(q)

    try:
        if not E('!!(window.GG && GG.on)'):
            E("KERN.scenario('gartenbau').run(); 0")
        steps(20)
        n = E(ENTWURF)
        steps(10)
        time.sleep(1)
        # ---- nothing before ----
        vor = J("({ meshes: (() => { let n = 0; scene.traverse(o => { if (o.isMesh) n++; }); return n; })(), t: CLOCK.t, da: GGGAFIG.S.da, progs: GAME.R.info.programs.filter(p => !p.pavAnkunft).length })") if E("typeof scene !== 'undefined'") else \
            J("({ meshes: (() => { let n = 0; GAME.scene.traverse(o => { if (o.isMesh) n++; }); return n; })(), t: CLOCK.t, da: GGGAFIG.S.da, progs: GAME.R.info.programs.filter(p => !p.pavAnkunft).length })")
        ck('nothing before the button: no guest, no figure asked for', vor['da'] == 0 and n == 9 and not any('vk_f07' in u for u in asked), json.dumps(vor))
        # ---- the button and the window ----
        E("GGGAESTE.schalte(true); 0")
        E("document.querySelector('#gggaeste [data-ga=fest][data-k=grill]').click(); document.querySelector('#gggaeste [data-ga=n][data-n=\"12\"]').click(); 0")
        w = J("({ knopf: GG.funktionen().some(f => f.id === 'gaeste' && f.name === 'Gäste'), text: document.getElementById('gggaeste').innerText })")
        ck('the button „Gäste“ in the bar, four parties and four numbers in the window', w['knopf'] and all(t in w['text'] for t in ('Grillabend', 'Weinabend', 'Kindergeburtstag', '12')), w['text'][:120].replace('\n', ' '))
        lib.page_shot(pg, OUT, '0_fenster')
        E("GGGAESTE.lade('grill', 12, { k: 5, still: true }); 0")
        t0 = time.time()
        while time.time() - t0 < 240 and E('GGGAFIG.S.da') < 12:
            steps(1)
            time.sleep(0.3)
        ck('twelve figures loaded, a base file each', E('GGGAFIG.S.da') == 12, json.dumps(J('GGGAFIG.S')))
        # ---- on the way, at the party: never in something closed ----
        ZU = "(() => { const F = GGGAESTE.S.F, W = F.N.W; let n = 0; for (const a of F.G) { if (['draussen', 'weg', 'sitzt', 'setzt', 'auf', 'schaukelt'].includes(a.zust)) continue; if (W.zu.some(P => GBGAESTE.inP(P, a.x, a.y)) || STREAM.inWater && STREAM.inWater(a.x, a.y) && !STREAM.onBridge(a.x, a.y)) n++; } return n; })()"
        falsch, war = 0, set()
        bis(17.5 * 60 + 9)
        lib.settle_light(pg)
        br = J("(() => { const e = GGGAESTE.S.welt.zugang[2]; return e; })()")
        bild('1_ankunft', *J(f"(() => {{ const w = GGGAESTE.S.welt.wege[0].L, p = w[Math.min(2, w.length - 1)]; return [p[0], p[1], 1.65, Math.atan2({br[0]} - p[0], {br[1]} - p[1]) * 180 / Math.PI, -5]; }})()"))
        for m in range(17 * 60 + 40, 19 * 60 + 5, 6):
            bis(m)
            falsch += E(ZU)
            war |= set(J("GGGAESTE.S.F.G.map(a => a.zust + ':' + (a.tun ? a.tun.art : ''))"))
        ck('nobody in a bed, in the water, in a wall', falsch == 0, f'{falsch}')
        ck('somebody grills, some sit, some stand together, food is fetched', all(any(q.startswith(k) for q in war) for k in ('grillt', 'sitzt', 'steht:runde', 'geht:holen')), ' '.join(sorted(war)))
        lib.settle_light(pg)
        bei('2_grill', "a => a.zust === 'grillt'", 2.7, 1.6, 50)
        bei('3_runde', "a => a.zust === 'steht' && a.tun.Q && a.tun.Q.L.filter(i => i !== null && GGGAESTE.S.F.G[i].zust === 'steht').length > 1", 3.4, 1.65, 70)
        bei('4_essen', 'a => a.teller && a.v < 0.05', 2.1, 1.5, 30)
        # ---- the cost ----
        E("GGGAESTE.S.msMax = 0; 0")
        steps(120, 0.033)
        k = J("({ ms: GGGAESTE.S.ms, max: GGGAESTE.S.msMax, da: GGGAFIG.S.da, geladen: GGGAFIG.S.geladen })")
        ck('twelve guests cost under 6 ms of the processor per frame', k['ms'] < 6, json.dumps(k))
        # ---- the evening ----
        for _ in range(60):
            if E("GGGAESTE.S.F.G.some(a => a.zust === 'schaukelt' && Math.abs(a.tun.s.th) > 0.4)") or E('GGGAESTE.S.F.min > 1240'):
                break
            steps(5, 0.15)
        bei('5_schaukel', "a => a.zust === 'schaukelt'", 4, 1.3, 40)
        bis(21 * 60 + 55)
        lib.settle_light(pg)
        ck('at dusk the lights are on', E('GGGAESTE.STIM.S.brennt'), json.dumps(J('GGGAESTE.STIM.S')))
        P0 = J('GGGAESTE.S.P0.m')
        bild('6_abend', P0[0] + 5.5, P0[1] + 5, 1.65, 228, -5, 58)
        bild('7_abend', P0[0] - 6, P0[1] + 1, 1.65, 100, -5, 58)
        # ---- the findings ----
        E('GGGAESTE.gleich(); 0')
        L = J('GGGAESTE.S.L')
        ck('five findings, plain words, each with a place', len(L) == 5 and all(q['ort'] and len(q['text']) > 20 for q in L), ' | '.join(q['titel'] for q in L))
        i = next((i for i, q in enumerate(L) if q['abhilfe']), -1)
        E(f'GGGAESTE.zeig({max(0, i)}); 0')
        for _ in range(60):
            steps(1)
            if E("GAME.P.mode === 'top' && document.body.dataset.ggFlug !== '1'"):
                break
        steps(4)
        ck('five marks in the plan', E("document.querySelectorAll('.gg-gaeste-m').length") == 5, '')
        lib.page_shot(pg, OUT, '8_befunde')
        if i >= 0:
            v = E('GBAU.state.items.length')
            ids = J(f'GGGAESTE.hilf({i})')
            steps(4)
            v2 = E('GBAU.state.items.length')
            E('GG.verlauf.zurueck(); 0')
            steps(4)
            ck('a remedy by one click, one step of „Rückgängig“', bool(ids) and v2 >= v and E('GBAU.state.items.length') == v, f'{v} → {v2} {ids}')
        # ---- gone ----
        E('GGGAESTE.schalte(false); 0')
        time.sleep(1)
        steps(6)
        nach = J("({ da: GGGAFIG.S.da, t: CLOCK.t, gast: (() => { let n = 0; GAME.R; for (const o of (window.BLOBSN ? [] : [])) n++; return n; })(), fest: GGGAESTE.STIM.S.an, stand: GGGAESTE.S.stand })")
        ck('closed: nobody there, the hour as before', nach['da'] == 0 and abs(nach['t'] - vor['t']) < 1 and not nach['fest'], json.dumps(nach))
        ok, r = lib.check_gl(pg)
        ck('textures per program within 16, none broken', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'maxVert')}))
    except Exception as e:
        ck('ran to the end', False, repr(e)[:300])
    ck.errors(errs)
ck.done()

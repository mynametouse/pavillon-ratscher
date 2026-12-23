# natur-gaeste: „Gäste einladen“ – friends come into one's own draft: they drive up and park, carry in what they bring, sit, eat, grill, dance, sit by the fire, need a
# toilet, sleep in tents and go home; afterwards plain findings with marks in the plan and remedies by one click. With the garden at its real place (?lage=echt).
#   nichts    before the button is pressed nothing exists: no figure, no fetch, no mesh
#   fenster   the button, nine occasions, the shopping list
#   fest      twelve come by car, bicycle and on foot; nobody through beds, walls, water; what they carry and do; what a frame costs
#   zufuss    among them: a key starts a toast, one can talk to a guest, the group picture comes as a card
#   abend     string of lights, fire, embers
#   befund    worked out to the end: the findings, five marks in the plan, a remedy sets a thing and „Rückgängig“ takes it back
#   nacht     a kettle over the fire, tents; the two neighbours are there only once; a shower comes and goes
#   weg       closed: the garden, the clock, the date, the weather, the neighbours as before
# Pictures in out/natur_gaeste/. The rules themselves: test/unit/natur_gaeste*.test.mjs.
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
# what is there, to compare before and after
STAND = """(() => { let n = 0; GAME.scene.traverse(o => { if (o.isMesh && /^(gast|fest|gartenfest)/.test(o.name + ' ' + (o.parent ? o.parent.name : ''))) n++; });
  const H = NPC.NPCS.hubert, R = NPC.NPCS.ronald;
  return { meshes: n, t: CLOCK.t, e0: DN.e0, wetter: WETTER.state().preset, da: GGGAFIG.S.da, fest: GGGASTIM.S.an, dinge: GGGADING.S.da,
    daten: document.body.dataset.gggaeste || '', nachbarn: [H.away, R.away].map(v => !!v), haken: SITEPLAN.hooks.length }; })()"""
# somebody in something closed? (whoever sits, gets up or is on the road does not count)
ZU = """(() => { const F = GGGAESTE.S.F, W = F.N.W; let n = 0; for (const a of F.G) { if (a.drin || !['geht', 'steht', 'wartet', 'moment', 'gruesst', 'grillt'].includes(a.zust)) continue;
  if (W.zu.some(P => GBGAESTE.inP(P, a.x, a.y))) n++; } return n; })()"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    asked = []
    pg.on('request', lambda r: asked.append(r.url) if '/chars/' in r.url else None)
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0&tex=quarter')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))
    # how bright the picture is on average (0 … 255): a black one has passed unnoticed before
    HELL = """(() => { GAME.shot(); const c = document.createElement('canvas'); c.width = 32; c.height = 19; const g = c.getContext('2d');
      g.drawImage(document.querySelector('#stage canvas'), 0, 0, 32, 19); const d = g.getImageData(0, 0, 32, 19).data;
      let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return +(s / (d.length / 4) / 3).toFixed(1); })()"""

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f'GAME.step({dt})')

    def bis(minute, sec=300):
        t0 = time.time()
        while time.time() - t0 < sec and E(f"GGGAESTE.S.stand === 'laeuft' && GGGAESTE.S.F.min < {minute}"):
            steps(4, 0.2)

    def vor(minute):
        """the party worked out up to a minute, without watching"""
        E(f'(() => {{ const F = GGGAESTE.S.F; F.wirt = null; GBGAESTE.durch(F, {minute}); F.E.length = 0; for (const f of GGGAESTE.S.figs) if (f) f.bz = undefined; }})(); 0')
        steps(3)

    def geladen(sec=240):
        t0 = time.time()
        while time.time() - t0 < sec and E('GGGAFIG.S.da < GGGAESTE.S.F.G.length'):
            steps(1, 0.0001)
            time.sleep(0.25)
        return E('GGGAFIG.S.da === GGGAESTE.S.F.G.length')

    def warte(cond, sec=90, dt=0.15):
        t0 = time.time()
        while time.time() - t0 < sec:
            if E(cond):
                return True
            steps(2, dt)
        return bool(E(cond))

    def bild(name, x, y, z, yaw, pitch, fov=52):
        E(f'window.CAM3 && (CAM3.want = false); GAME.view({x}, {y}, {z}, {yaw}, {pitch}, {fov}); 0')
        steps(6, 0.03)
        lib.shot(pg, OUT, name)

    def bei(name, js, d=2.8, z=1.6, w=35, fov=52):
        q = J(f"(() => {{ const a = GGGAESTE.S.F.G.find({js}); return a ? [a.x, a.y, a.az] : null; }})()")
        if q:
            r = math.radians(q[2] + w)
            bild(name, q[0] + math.sin(r) * d, q[1] + math.cos(r) * d, z, q[2] + w + 180, -9, fov)
        return bool(q)

    def rund(name, o, d=5, yaw=205, z=1.6, fov=56):
        r = math.radians(yaw)
        bild(name, o[0] + math.sin(r) * d, o[1] + math.cos(r) * d, z, yaw + 180, -8, fov)

    try:
        if not E('!!(window.GG && GG.on)'):
            E("KERN.scenario('gartenbau').run(); 0")
        steps(20)
        n = E(ENTWURF)
        steps(10)
        time.sleep(1)
        E("WETTER.preset('regen'); 0")  # (whatever it was before has to come back)
        steps(4)
        # ---- nothing before ----
        vorher = J(STAND)
        progs = lib.progs_liste(pg)
        ck('nothing before the button: no guest, no figure asked for', vorher['da'] == 0 and vorher['meshes'] == 0 and n == 9 and not any('vk_f07' in u for u in asked), json.dumps(vorher))
        # ---- the button and the window ----
        E('GGGAESTE.schalte(true); 0')
        w = J("({ knopf: GG.funktionen ? GG.funktionen().some(f => f.id === 'gaeste') : [...document.querySelectorAll('#ggtop button')].some(b => /Gäste/.test(b.textContent)), feste: document.querySelectorAll('#gggaeste [data-ga=fest]').length, text: document.getElementById('gggaeste').innerText.replace(/\\u00ad/g, '') })")
        ck('the button „Gäste“; the window: nine occasions, four numbers', w['knopf'] and w['feste'] == 9 and all(t in w['text'] for t in ('Grillabend', 'Weinabend', 'Kindergeburtstag', 'Sommerfest über Nacht', '12')), w['text'][:160].replace('\n', ' '))
        pg.set_viewport_size({'width': 1280, 'height': 631}); time.sleep(.3)
        h = J("(() => { const e = document.getElementById('gggaeste'), r = e.getBoundingClientRect(), u = document.getElementById('gghebel')?.getBoundingClientRect(); return { inhalt: e.scrollHeight, hoch: e.clientHeight, unten: Math.round(r.bottom), hebel: u ? Math.round(u.top) : 9999 }; })()")
        ck('it fits a laptop of 1280 × 631 without scrolling, above the lever', h['inhalt'] <= h['hoch'] + 1 and h['unten'] <= h['hebel'], json.dumps(h))
        pg.set_viewport_size({'width': 1280, 'height': 760}); time.sleep(.3)
        E("document.querySelector('#gggaeste [data-ga=fest][data-k=grill]').click(); document.querySelector('#gggaeste [data-ga=n][data-n=\"12\"]').click(); 0")
        lib.page_shot(pg, OUT, '0_fenster')
        E("document.querySelector('#gggaeste [data-ga=zettel]').click(); 0")
        z = E("document.getElementById('gggaeste').innerText")
        ck('the shopping list: sausages, coal, what it costs', all(t in z for t in ('Rostbratwürste', 'Holzkohle', '€')) and 'undefined' not in z, z[:200].replace('\n', ' '))
        lib.page_shot(pg, OUT, '1_zettel')
        E("document.querySelector('#gggaeste [data-ga=zettelzu]').click(); 0")
        # ---- twelve come ----
        E("GGGAESTE.lade('grill', 12, { k: 5, still: true }); 0")
        ck('twelve figures loaded, a base file each', geladen() and E('GGGAFIG.S.geladen') <= 12, json.dumps(J('GGGAFIG.S')))
        falsch, war, auto, trug = 0, set(), set(), set()
        warte("GGGAESTE.S.F.autos.some(a => a.zust === 'kommt' && a.s > 16)", 60)
        bild('2_strasse', *J("(() => { const p = GGGAESTE.S.F.strasse, q = GBGAANREISE.auf(p, 40, -3), r = GBGAANREISE.auf(p, 30, 1); return [q.x, q.y, 1.7, Math.atan2(r.x - q.x, r.y - q.y) * 180 / Math.PI, -6]; })()"))
        for m in list(range(17 * 60 + 30, 18 * 60 + 10, 4)) + list(range(18 * 60 + 10, 19 * 60 + 20, 14)):
            bis(m)
            falsch += E(ZU)
            war |= set(J("GGGAESTE.S.F.G.map(a => a.zust + ':' + (a.tun ? a.tun.art : ''))"))
            auto |= set(J("GGGAESTE.S.F.autos.map(a => (a.rad ? 'rad' : 'auto') + ':' + a.zust)"))
            trug |= set(q for q in J('GGGAESTE.S.F.G.map(a => a.traegt)') if q)
        ck('they drive up and park; what they bring is carried in', any(q == 'auto:steht' for q in auto) and len(trug) >= 2, f'{sorted(auto)} {sorted(trug)}')
        ck('nobody in a bed, in the water, in a wall', falsch == 0, f'{falsch}')
        ck('somebody grills, some sit, some stand together, food is fetched', all(any(q.startswith(k) for q in war) for k in ('grillt', 'sitzt', 'steht:runde')) and any(k in q for q in war for k in ('holen', 'wurst')), ' '.join(sorted(war)))
        ck('everybody has come', E('GGGAESTE.S.F.mess.kommt') == 12, E('GGGAESTE.S.F.mess.kommt'))
        lib.settle_light(pg)
        bei('3_grill', "a => a.zust === 'grillt'", 2.9, 1.6, 40)
        bei('4_runde', "a => a.zust === 'steht' && a.tun && a.tun.Q", 3.4, 1.65, 70)
        # ---- the cost ----
        E('GGGAESTE.S.msMax = 0; 0')
        steps(120, 0.033)
        k = J('({ ms: GGGAESTE.S.ms, max: GGGAESTE.S.msMax, netz: GGGAESTE.S.netzMs })')
        ck('twelve guests cost under 6 ms of the processor per frame', k['ms'] < 6, json.dumps(k))
        neu = lib.progs_neu(progs, lib.progs_liste(pg))
        ck('hardly any drawing program of its own', len(neu) <= 14, f'{len(neu)}: ' + ' | '.join(neu)[:600])
        # ---- among them ----
        E("if (GAME.P.mode === 'walk') GG.ansicht('vogel', {}); 0")  # (the pictures above stood on foot already)
        warte("GAME.P.mode !== 'walk' && document.body.dataset.ggFlug !== '1'", 60)
        E('GGGAESTE.dazu(); 0')
        ck('down among them', warte("GAME.P.mode === 'walk' && document.body.dataset.ggFlug !== '1'", 60), E('GAME.P.mode'))
        E('GGGAESTE.S.F.M && GGGAESTE.S.F.M.schluss(); 0')
        steps(3)
        pg.keyboard.press('1')
        ck('the key 1: a toast', warte("(GGGAESTE.S.F.mess.moment.anstossen || {}).ging === true && GGGAESTE.S.F.M && GGGAESTE.S.F.M.phase === 'los'", 60), json.dumps(J('GGGAESTE.S.F.mess.moment')))
        steps(10, 0.2)
        o = J('(() => { const M = GGGAESTE.S.F.M; return M && M.ort ? [M.ort.x, M.ort.y] : GGGAESTE.S.P0.mi; })()')
        rund('5_anstossen', o, 4.4)
        q = J("GGGAESTE.S.figs.filter(f => f && f.g.visible && f.gesicht).map(f => { const s = f.gesicht.stand(); return [+f.naehe.toFixed(1), +s.froh.toFixed(2), +s.auf.toFixed(2), s.ruht]; })")
        nah, fern = [s for s in q if s[0] < 12], [s for s in q if s[0] > 15]
        ck('faces: whoever is near smiles, whoever is far is at rest', len(nah) > 0 and not any(s[3] for s in nah) and max(s[1] for s in nah) > 0.4 and all(s[3] for s in fern), json.dumps(q)[:400])
        warte("!GGGAESTE.S.F.M", 60, 0.25)
        warte("GGGAESTE.S.F.G.some(a => !a.drin && ['steht', 'sitzt'].includes(a.zust))", 60)
        E("(() => { const a = GGGAESTE.S.F.G.find(a => !a.drin && ['steht', 'sitzt'].includes(a.zust)); GAME.view(a.x + 1.1, a.y, 1.6, 270, -8, 60); })(); 0")
        steps(2)
        r = E("KERN.acts().find(a => a.id === 'gaeste-reden').label()")
        ck('one can talk to the guest beside one', bool(r) and ('reden' in r or 'wecken' in r), r)
        g0 = E('GGGASPIEL.S.geredet')
        E("KERN.acts().find(a => a.id === 'gaeste-reden').run(); 0")
        steps(3)
        ck('and gets an answer', E('GGGASPIEL.S.geredet') == g0 + 1 and E("!!document.querySelector('.gg-gaeste-sp')"), E('GGGASPIEL.S.letzte'))
        # ---- the picture of them all ----
        E("GGGAESTE.mach('foto'); 0")
        ok = warte("!!document.getElementById('gggaestebild')", 150, 0.25)
        ck('the group picture comes as a card one can keep', ok and E("document.querySelector('#gggaestebild img').src.length > 4000 && !!document.querySelector('#gggaestebild a[download]')"), json.dumps(J("GGGAESTE.S.F.mess.moment.foto || null"), ensure_ascii=False))
        lib.page_shot(pg, OUT, '6_foto')
        E("(() => { const b = document.querySelector('#gggaestebild button'); if (b) b.click(); })(); 0")
        # ---- the evening ----
        vor(21 * 60 + 44)
        lib.settle_light(pg)
        steps(20, 0.2)
        s = J('({ stim: GGGASTIM.S, feuer: GGGAESTE.S.F.feuerAn, kohle: GGGAESTE.S.F.kohle.zust, uhr: GGGAFEN.uhr(GGGAESTE.S.F.min) })')
        ck('at dusk the string of lights is on and the fire burns', s['stim']['brennt'] and s['feuer'], json.dumps(s))
        f = J('(() => { const f = GGGAESTE.S.P0.feuer; return [f.x, f.y]; })()')
        rund('7_feuer', f, 4.8, 195)
        ck('the evening can be seen: not a black picture', E(HELL) > 12, E(HELL))
        # ---- the findings ----
        E('GGGAESTE.gleich(); 0')
        L = J('GGGAESTE.S.L')
        oben = [q for q in L if q.get('oben')]
        ck('five findings that matter, plain words, each with a place; more on demand', len(oben) == 5 and all(q['ort'] and len(q['text']) > 15 for q in oben) and len(L) >= 5, ' | '.join(q['titel'] for q in L))
        ck('all have gone home', E('GGGAESTE.S.F.mess.geht') == 12 and E('GGGAESTE.S.F.autos.every(a => a.zust === "weg")'), E('GGGAESTE.S.F.mess.geht'))
        i = next((i for i, q in enumerate(L) if q.get('abhilfe') and q['abhilfe']['art'] != 'mietklo'), -1)
        j = next(i for i, q in enumerate(L) if q.get('oben'))
        E(f'GGGAESTE.zeig({j}); 0')
        warte("GAME.P.mode === 'top' && document.body.dataset.ggFlug !== '1'", 60)
        steps(4)
        ck('five marks in the plan', E("document.querySelectorAll('.gg-gaeste-m').length") == 5, E("document.querySelectorAll('.gg-gaeste-m').length"))
        lib.page_shot(pg, OUT, '8_befunde')
        if i >= 0:
            v = E('GBAU.state.items.length')
            ids = J(f'GGGAESTE.hilf({i})')
            steps(4)
            v2 = E('GBAU.state.items.length')
            E('GG.verlauf.zurueck(); 0')
            steps(4)
            ck('a remedy by one click, one step of „Rückgängig“', bool(ids) and v2 >= v and E('GBAU.state.items.length') == v, f"{L[i]['abhilfe']['art']}: {v} → {v2} {ids}")
        # ---- the night in tents, the neighbours, a shower ----
        E("GGGAESTE.S.nachbarn = true; GGGAESTE.S.schauer = true; GGGAESTE.lade('nacht', 4, { k: 2, still: true }); 0")
        geladen()
        q = J("({ G: GGGAESTE.S.F.G.map(a => a.name), H: [NPC.NPCS.hubert, NPC.NPCS.ronald].map(w => w.fig.g.visible) })")
        steps(4)
        ck('Hubert and Ronald are guests, and are there only once', q['G'][-2:] == ['Hubert', 'Ronald'] and not any(J('[NPC.NPCS.hubert, NPC.NPCS.ronald].map(w => w.fig.g.visible)')), json.dumps(q))
        m = E("(GGGAESTE.S.F.programm.find(p => p.id === 'schauer') || {}).min || 0")
        vor(m - 1)
        k = J("({ zust: GGGAESTE.S.F.kohle.zust, topf: +GGGAESTE.S.F.topf.toFixed(2), da: (() => { let n = 0; GAME.scene.traverse(o => { if (o.name === 'fest dreibein') n++; }); return n; })(), geschnitten: (GGGAESTE.S.F.mess.moment.schnippeln || {}).ging })")
        ck('the vegetables are cut, the kettle hangs over its fire', k['da'] == 1 and k['zust'] == 'an' and 0 < k['topf'] < 1 and k['geschnitten'], json.dumps(k))
        ck('a shower falls', warte("GGGAESTE.S.F.regen && WETTER.state().cur.rain > 1", 90, 0.2), json.dumps(J('[WETTER.state().preset, WETTER.state().cur.rain]')))
        vor(m + 90)
        ck('and is over', warte("!GGGAESTE.S.F.regen && WETTER.state().preset === 'heiter'", 120, 0.25), E('WETTER.state().preset'))
        vor(22 * 60 + 40)
        # (asked when the meal is over: the kettle is ready at about seven and stands there until nine, at twenty to eight two were still on their way to it)
        ck('everybody had a bowl of it', E('GGGAESTE.S.F.mess.grill.wer.size') >= E('GGGAESTE.S.F.G.length') - 1, E('GGGAESTE.S.F.mess.grill.wer.size'))
        s = J('({ zelte: GGGASZENE.S.zelte, auf: GGGAESTE.S.F.zelte.filter(z => z.auf >= 1).length })')
        ck('the tents stand', s['zelte'] >= 1 and s['auf'] >= 1, json.dumps(s))
        lib.settle_light(pg)
        zt = J('GGGAESTE.S.F.zelte.find(z => z.auf >= 1)')
        if zt:
            rund('9_zelte', [zt['x'], zt['y']], 5, zt['az'] - 60)
        # ---- gone ----
        E('GGGAESTE.schalte(false); 0')
        time.sleep(1)
        steps(6)
        E('window.FREEZE = true; 0')
        nach = J(STAND)
        gleich = {k: (vorher[k], nach[k]) for k in ('meshes', 't', 'e0', 'wetter', 'da', 'fest', 'daten', 'nachbarn', 'haken') if (abs(vorher[k] - nach[k]) > 1 if k == 't' else vorher[k] != nach[k])}
        ck('closed: garden, hour, date, weather, neighbours as before', not gleich, json.dumps(gleich))
        ok, r = lib.check_gl(pg)
        ck('textures per program within 16, none broken', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'maxVert')}))
    except Exception as e:
        ck('ran to the end', False, repr(e)[:400])
    ck.errors(errs)
ck.done()

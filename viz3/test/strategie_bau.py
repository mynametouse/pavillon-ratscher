# feat/strategie-bau (Falko 5.11.2026, plan_strategie.md 4, 6, 12, 13): „Ratscher von oben“ – the pavilion phase by phase as real projects and
# the garden from above (viz3/src/strategie/st_bau*.js, st_garten.js). Starts the scene in construction phase 0 (?szenario=strategie&bauphase=0)
# and checks with numbers: the building site's panel (preparation, the next phase with costs, the weather window, „Warum?“), the savings for the
# building; the slab uncovered and checked (its findings known – exploration), the preliminary decision of the building authority on a weekday
# of a holiday week, the structural engineer, the permit and the notice of the start (time-lapse over weeks), material ordered and delivered;
# phase 1 with Hubert's tractor in a weather window (refused in a storm with its reason), the world's phase advanced (the garage at the south
# end in both lenses), Euro booked; phase 2 refused in the rain and the cold, done when dry and warm; a tree planted, watered, protected,
# growing, harvested from above (the garden planner's state, the stock „Obst“); the result in the first-person world; everything after a
# reload; no new shader program; no page error. Pictures in out/strategie_bau/ (from above, close up, first person).
#   python3 viz3/test/strategie_bau.py 9005 [sections]     sections: bau,holz,garten,welt,reload (default all)
import sys, os, json, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib
port = sys.argv[1] if len(sys.argv) > 1 else '8951'
want = set((sys.argv[2] if len(sys.argv) > 2 else 'bau,holz,garten,welt,reload').split(','))
ck = lib.Checks('strategie_bau')
OUT = lib.out('strategie_bau')
QUERY = '?szenario=strategie&bauphase=0'
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1200, 760, errs)
    # a feature's error in a tick or an event is caught by KERN and only warned once – shown here with its place
    pg.on('console', lambda m: print('WARN', m.text[:400], flush=True) if m.type == 'warning' and ('KERN' in m.text or 'strategie' in m.text) else None)
    lib.boot(pg, port, QUERY)
    E = pg.evaluate
    J = lambda js: json.loads(E("JSON.stringify(" + js + ")"))
    steps = lambda secs, dt=0.25: E(f"for (let i = 0; i < {max(1, int(secs / dt))}; i++) GAME.step({dt})")
    E("document.head.insertAdjacentHTML('beforeend', '<style>*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}</style>')")
    def page_pic(name):
        try:
            E("GAME.shot(); STHUD.draw()"); pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=120000); print('page shot', name, flush=True)
        except Exception as e: print('note: page shot', name, 'failed:', repr(e)[:160], flush=True)
    def until(cond, secs=120, dt=0.25):
        for i in range(int(secs / 5)):
            steps(5, dt)
            if E(cond): return True
        return E(cond)
    def job(defn, who):
        return J(f"(() => {{ const j = STRAT.job.add('{defn}', {json.dumps(who)}); return j && j.id ? {{ id: j.id, dur: Math.round(j.dur) }} : j; }})()")
    def done(jid):
        return f"(() => {{ const j = STRAT.job.of('{jid}'); return !j || j.st === 'done'; }})()"
    def jstate(jid):
        return J(f"(() => {{ const j = STRAT.job.of('{jid}'); return j ? {{ st: j.st, k: +(j.done / j.dur).toFixed(3), need: j.need, why: j.why }} : null; }})()")
    def skip(days):
        # paused while the time-lapse runs, then stepped in small steps: no overshoot at 30× after the warp ends
        sp = J("STRAT.S.speed")
        E("STRAT.setSpeed(0)")
        E(f"STRAT.skip({max(1, int(days * 1440))})")
        for i in range(600):
            steps(0.5, 0.25)
            if not E("!!CLOCK.warp"): break
        # a second of frames with the clock standing (speed 0): the modules' throttled ticks see the new moment
        steps(1.0)
        E(f"STRAT.setSpeed({sp})")
    # errors the game caught in a tick or an event handler of the mode (KERN logs them once into LOADLOG)
    def tick_errors():
        return J("(window.LOADLOG && LOADLOG.errs || []).filter(e => /strategie|STBAU|STGARTEN|st_bau|st_garten/.test(e)).slice(-5)")
    # forward in game time (a time-lapse: everything in between happens) to the next moment at weekday wd (0 Sunday … 6 Saturday, or
    # 'werktag') and minute m, not before game time `after` – STRAT.setDate only moves the calendar, the game's own times stay
    E("""window.__nextAt = (wd, m, after) => { let t = Math.floor(after / 1440) * 1440 + m; if (t < after) t += 1440;
      for (let k = 0; k < 40; k++, t += 1440) { const d = STRAT.W.dateOf(t), w = d.getUTCDay(), hol = STRAT.W.day(t, STRAT.S.plan).hol;
        if (wd === 'werktag' ? w >= 1 && w <= 5 && !hol : w === wd) return t; } return t; }""")
    def goto(wd, m, after='CLOCK.t', holiday=False):
        t = J(f"__nextAt({json.dumps(wd)}, {m}, {after})")
        if holiday:
            d = J(f"STRAT.W.dateOf({t}).toISOString().slice(0, 10)")
            E(f"STRAT.S.plan.urlaub = [{{ from: '{d}', to: '{d}' }}]")
        mins = t - J("CLOCK.t")
        if mins > 0: skip(mins / 1440)
        return J("STRAT.W.dateOf(CLOCK.t).toISOString().slice(0, 10) + ' ' + CLOCK.hm()")
    progs = lambda: E("GAME.R.info.programs.length")
    # the programs of our own things – the pavilion's parts of every phase (built and compiled at boot), what came onto the scene since the
    # mark (the garden planner's trees, pots, holes), no figures (their programs are warmed by npc/npc_real.js): each must have been there
    def mark():
        E("window.__sb_roots = GAME.scene.children.map(o => o.uuid)")
        return set(J("GAME.R.info.programs.map(p => p.cacheKey)"))
    OWN = """(() => { const R = GAME.R, out = [], seen = new Set(), base = new Set(window.__sb_roots || []);
      const addM = (m, what) => { if (!m.material || m.isSkinnedMesh) return; for (const M of [].concat(m.material)) { if (seen.has(M)) continue; seen.add(M);
        const p = R.properties.get(M).currentProgram; if (p) out.push([what + ' ' + (M.name || M.type), p.cacheKey]); } };
      GAME.scene.traverse(o => { if (o.userData && o.userData.ph !== undefined) o.traverse(m => addM(m, 'Pavillon')); });
      for (const o of GAME.scene.children) if (!base.has(o.uuid)) { let sk = false; o.traverse(m => { if (m.isSkinnedMesh) sk = true; }); if (!sk) o.traverse(m => addM(m, 'neu ' + (o.name || o.type))); }
      return out; })()"""
    def own_new(K):
        own = J(OWN)
        return own, sorted(set(n for n, k in own if k not in K))
    steps(1.0)
    E("GAME.shot()")
    p0 = progs()
    K0 = mark()
    E("STRAT.W.force = { cloud: 0.3, rain: 0, wind: 10, storm: false, temp: 12, src: 'Test' }")
    # Saturday 7 November 2026, then a holiday week (the building authority keeps office hours on weekdays)
    J("STRAT.setDate('2026-11-07', 8 * 60 + 30)")
    E("STRAT.S.plan.urlaub = [{ from: '2026-11-09', to: '2026-11-13' }]")
    steps(0.5)
    st0 = J("({ ph: window.PHASE, on: STRAT.on, eur: STRAT.S.eur, places: STRAT.place.list().map(p => p.id) })")
    ck('the scene starts in construction phase 0 with the building site and the building authority as places', st0['on'] and st0['ph'] == 0 and 'bauplatz' in st0['places'] and 'bauamt' in st0['places'], str(st0))
    if 'bau' in want:
        E("STHUD.openPlace('bauplatz')")
        steps(0.6)
        pan = E("document.getElementById('stpan').textContent")
        ck('the building site\'s panel: savings, preparation, the next phase with costs and a weather window', all(w in pan for w in ['Baukasse', 'Vorbereitung', 'Nächste Bauphase 1', 'Wetterfenster', '€']), pan[:300])
        page_pic('01_bauplatz')
        e0 = J("STRAT.S.eur")
        r = J("STBAU.begin()")
        e1 = J("STRAT.S.eur")
        ck('„Bauprojekt beginnen“ puts the savings for the building into the cash (an assumption one can set)', r.get('ok') and abs(e1 - e0 - 15000) < 0.01, f'{r} {e0} → {e1}')
        # the slab: its findings are drawn once a game – the test sets a good one
        E("STBAU.forcePlatte = { thick: 15, rebar: true, apron: 80, flat: 8 }")
        jp = job('bau_platte', ['falko', 'christoph'])
        E("STRAT.setSpeed(30)")
        until(done(jp['id']), 200)
        pl = J("({ p: STBAU.st().platte, k: STRAT.known('bau', 'platte') })")
        ck('Falko and Christoph uncover and check the slab: 15 cm, reinforced, frost apron 80 cm – known now (exploration)', pl['p'] and pl['p']['ok'] and pl['k'], str(pl))
        js = job('bau_statik', ['falko'])
        until(done(js['id']), 60)
        ck('the structural engineer is commissioned (Euro, a date in some weeks)', J("!!STBAU.waiting('statik')"), str(J("STBAU.st().waits")))
        q = J("STRAT.job.check('bau_voranfrage', ['sarah'])")
        ck('on a Saturday the building authority is closed – refused with the reason', q and 'zu' in q.get('text', '') and q.get('why'), str(q))
        at = goto('werktag', 8 * 60, holiday=True)
        print('Bauvoranfrage am', at, flush=True)
        jv = job('bau_voranfrage', ['sarah'])
        until(done(jv['id']), 240)
        ck('Monday of the holiday week: Sarah asks the building authority (preliminary decision)', J(f"STRAT.job.of('{jv['id']}').st") == 'done' and J("!!STBAU.waiting('vb')"), str(jstate(jv['id'])))
        skip(43)
        pre = J("({ vb: !!STBAU.st().vb, statik: !!STBAU.st().statik, notes: STRAT.S.notes.slice(-6).map(n => n.text.slice(0, 60)) })")
        ck('six weeks later (time-lapse): the preliminary decision and the statics are there', pre['vb'] and pre['statik'], str(pre))
        # the discovery book (feat/wissen): the Vorbescheid finds „Die Bauordnung“; the permit's reason is a rule of the book with § 63 and its link
        if J("!!window.WISSEN"):
            bk = J("({ has: WISSEN.has('p_bauordnung'), w: WISSEN.why('bau_genehmigung'), rule: !!(STRAT.D.RULES && STRAT.D.RULES.bau_genehmigung), n: Object.keys(WISSEN.data.WHY).length })")
            okw = bk['w'] and any('§ 63 Abs. 1 Nr. 1' in q[0] and (q[1] or '').startswith('https://') for q in bk['w']['src'])
            ck('the book: the Vorbescheid finds „Die Bauordnung“; „Warum?“ of the permit = a rule of the book (§ 63 Abs. 1 Nr. 1 Buchst. a/b ThürBO with link)', bk['has'] and okw and bk['rule'], str(bk)[:400])
        at = goto('werktag', 8 * 60 + 15, holiday=True)
        print('Bauantrag am', at, flush=True)
        e2 = J("STRAT.S.eur")
        ja = job('bau_antrag', ['sarah'])
        until(done(ja['id']), 240)
        fee = e2 - J("STRAT.S.eur")
        ck('the application for the permit (plans by an engineer, the fee about 0,5 % of the costs)', J("!!STBAU.waiting('gen')") and fee > 1000, f'{fee:.0f} € · {jstate(ja["id"])}')
        skip(57)
        gen = J("STBAU.st().gen || null")
        ck('the permit comes – building may start a week after the notice', gen and gen['start'] > gen['t'], str(gen))
        steps(1)
        sg = J("(() => { const g = STBAU.sign(); return g ? { vis: g.visible, x: g.position.x, z: g.position.z } : null; })()")
        ck('… and the construction sign stands by the garden gate (building code: readable from the street)', sg and sg['vis'], str(sg))
        # order the material of phase 1 (delivery in a few days), then the next Saturday after the start
        E("STHUD.select(['falko'])")
        steps(0.2)
        start = gen['start'] if gen else J("CLOCK.t")
        at = goto(6, 8 * 60, after=max(start, J("CLOCK.t")))
        print('erster Bausamstag', at, flush=True)
        e3 = J("STRAT.S.eur")
        jm = job('bau_bestellen', ['falko'])
        until(done(jm['id']), 60)
        od = J("STBAU.st().order[1]")
        ck('material for phase 1 ordered: Euro out (with VAT), a delivery date', od and e3 - J("STRAT.S.eur") > 250, f'{od} {e3} → {J("STRAT.S.eur")}')
        q = J("STRAT.job.check('bau1', ['falko', 'sarah', 'christoph', 'hubert'])")
        ck('… before the delivery the phase waits for its material', q and 'Material' in q.get('text', ''), str(q))
        at = goto(6, 7 * 60 + 50, after=J("CLOCK.t + 1440"))
        print('Samstag darauf', at, flush=True)
        steps(1)
        pv = J("(() => { const g = STBAU.pile(); return g ? { vis: g.visible, x: +g.position.x.toFixed(1), z: +g.position.z.toFixed(1) } : null; })()")
        ck('the delivery lies on the site (a pallet with timber west of the slab – in both lenses)', pv and pv['vis'], str(pv))
        q3 = J("STRAT.job.check('bau1', ['falko', 'sarah', 'christoph'])")
        q = J("STRAT.job.check('bau1', ['falko', 'sarah', 'christoph', 'ronald'])")
        ck('phase 1 needs four people – and Hubert with the tractor (the garage\'s roof parts)', q3 and '4 Leute' in q3.get('text', '') and q and 'Hubert' in q.get('text', ''), f'{q3} | {q}')
        E("STRAT.W.force = { cloud: 0.6, rain: 0, wind: 48, storm: false, temp: 9, src: 'Test' }")
        q = J("STRAT.job.check('bau1', ['falko', 'sarah', 'christoph', 'hubert'])")
        ck('a windy day: refused – the sheets become sails (weather window with its reason)', q and 'windig' in q.get('text', '') and q.get('why'), str(q))
        E("STRAT.W.force = { cloud: 0.3, rain: 0, wind: 12, storm: false, temp: 9, src: 'Test' }")
        fav0 = J("STRAT.S.favours.hubert")
        e4 = J("STRAT.S.eur")
        j1 = job('bau1', ['falko', 'sarah', 'christoph', 'hubert'])
        ck('phase 1 is given to four (Falko, Sarah, Christoph, Hubert)', j1 and j1.get('id'), str(j1))
        steps(3)
        page_pic('02_phase1_laeuft')
        until(done(j1['id']), 300)
        if not E(done(j1['id'])):
            # a phase may need a second Saturday (Hubert only helps on Saturdays when your people are there)
            print('phase 1 not done on its first Saturday:', jstate(j1['id']), tick_errors(), flush=True)
            goto(6, 7 * 60 + 50, after=J("CLOCK.t + 60"))
            until(done(j1['id']), 300)
        print('tick errors so far:', tick_errors(), flush=True)
        w1 = J("({ ph: window.PHASE, built: STBAU.built(), gar: GARAGE.at(window.PHASE).id, fav: STRAT.S.favours.hubert, next: STBAU.next() })")
        ck('phase 1 done: the world\'s phase advanced – the garage stands at the south end', w1['ph'] == 1 and w1['built'] == 1 and w1['gar'] == 'sued', str(w1) + ' ' + str(jstate(j1['id'])))
        ck('… Hubert helped for a favour', w1['fav'] < fav0, f"{fav0} → {w1['fav']}")
        E("GAME.P.th = 46; GAME.P.tx = 2; GAME.P.ty = -6")
        steps(0.5)
        lib.shot(pg, OUT, '03_phase1_oben')
        # phase 2: the sealing – dry and from +5 °C
        jm2 = job('bau_bestellen', ['falko'])
        until(done(jm2['id']), 60)
        at = goto(6, 9 * 60, after=J("CLOCK.t + 1440"))
        print('nächster Samstag', at, flush=True)
        E("STRAT.W.force = { cloud: 0.9, rain: 1.2, wind: 10, storm: false, temp: 8, src: 'Test' }")
        qr = J("STRAT.job.check('bau2', ['falko', 'christoph'])")
        E("STRAT.W.force = { cloud: 0.5, rain: 0, wind: 10, storm: false, temp: 2, src: 'Test' }")
        qc = J("STRAT.job.check('bau2', ['falko', 'christoph'])")
        ck('phase 2 (torch-on sealing) refused in the rain and in the cold, each with why', qr and 'regnet' in qr.get('text', '') and qc and 'kalt' in qc.get('text', ''), f'{qr} | {qc}')
        E("STRAT.W.force = { cloud: 0.2, rain: 0, wind: 8, storm: false, temp: 9, src: 'Test' }")
        j2 = job('bau2', ['falko', 'christoph'])
        until(done(j2['id']), 200)
        led = J("STRAT.S.ledger.filter(e => e.cat === 'bau').length")
        ck('phase 2 done in a dry, mild window: the world is in phase 2, the building\'s costs are in the ledger', E('window.PHASE') == 2 and led >= 6, f"{E('window.PHASE')} {led} {jstate(j2['id'])}")
        E("STHUD.openPlace('bauplatz')")
        steps(0.6)
        page_pic('04_bauplatz_phase3')
    if 'holz' in want and 'bau' in want:
        # own timber for phase 3 (sill plates 6/14 larch – structural, so graded): a marked tree felled and worked up, skidded, sawn into
        # 52-mm planks, stacked (the core's chain, called directly here); the months of drying stood in for by the test (moisture 16 %)
        tid = J("(FELL.marked || []).find(t => !t.gone) ? FELL.marked.find(t => !t.gone).id : null")
        r = J(f"(() => {{ const r = FELL.simFell({json.dumps(tid)}, {{ q: 0.9, who: 'Test' }}); return r ? {{ n: r.n, vol: r.vol }} : null; }})()") if tid is not None else None
        steps(1)
        nf = J("STHOLZ.logsForest().length")
        E("STHOLZ.toYard(STHOLZ.logsForest().map(l => l.id))")
        steps(1)
        ny = J("STHOLZ.logsYard().length")
        nb = 0
        for lid in J("STHOLZ.logsYard().filter(l => l.L <= 4.6).map(l => l.id)"):
            q = J(f"(() => {{ const r = HOLZSAW.simSaw({json.dumps(lid)}, 0.052); return r ? r.boards : 0; }})()")
            nb += q or 0
            steps(0.5)
        ns = J("HOLZDRY.simStack()")
        E("for (const b of HOLZSAW.boards) if (b.st === 'stack') b.mc = 16")
        steps(0.5)
        print('felled', r, 'logs in the forest', nf, 'in the yard', ny, 'planks', nb, 'stacked', ns, flush=True)
        js = job('bau_sortieren', ['falko'])
        if not (js and js.get('id')):
            ck('own planks graded by a sorter (DIN 4074-1)', False, str(js))
            js = None
        else:
            until(done(js['id']), 120)
        gr = J("({ kvh: STBAU.st().kvh, used: HOLZSAW.boards.filter(b => b.bau === 'S10').length, left: HOLZSAW.boards.filter(b => b.st === 'stack').length })")
        if js: ck('own planks graded by a sorter (DIN 4074-1, S10 ≙ C24): structural timber in stock, the graded planks gone from the drying stack', gr['kvh'] > 0.16 and gr['used'] >= 1, f'{gr} {jstate(js["id"])}')
        E("STBAU.st().mat[STBAU.next()] = 'eigen'")
        e5 = J("STRAT.S.eur")
        jm3 = job('bau_bestellen', ['falko'])
        if jm3 and jm3.get('id'): until(done(jm3['id']), 60)
        o3 = J("STBAU.st().order[3]")
        ck('phase 3 with own larch: the rest bought (anchors, angles, EPDM strips), cheaper than all bought', o3 and o3['eigen'] and e5 - J("STRAT.S.eur") < J("STBAU.costOf(3, 'kauf').eur"), f'{o3} {e5} → {J("STRAT.S.eur")}')
        at = goto(6, 9 * 60, after=J("CLOCK.t + 1440"))
        print('Samstag für Phase 3', at, flush=True)
        E("STRAT.W.force = { cloud: 0.3, rain: 0, wind: 10, storm: false, temp: 8, src: 'Test' }")
        k0 = J("STBAU.st().kvh")
        j3 = job('bau3', ['falko', 'christoph'])
        if not (j3 and j3.get('id')): print('phase 3 refused:', j3, flush=True)
        else: until(done(j3['id']), 200)
        w3 = J("({ ph: window.PHASE, kvh: STBAU.st().kvh })")
        ck('phase 3 built with own timber: the sill plates came out of the stock, the world is in phase 3', w3['ph'] == 3 and w3['kvh'] < k0 - 0.1, f'{w3} (vorher {k0}) {j3}')
    if 'garten' in want:
        # a Saturday in March 2027 (planting season October–April): the planner's data, a suggestion, buying, planting, protecting
        E("STRAT.W.force = { cloud: 0.3, rain: 0, wind: 8, storm: false, temp: 9, src: 'Test' }")
        J("STRAT.setDate('2027-03-27', 9 * 60)")
        E("GPLAN.loadData()")
        ok = until("GPLAN.ready", 60)
        steps(0.5)
        ck('the garden planner\'s data load when the mode needs them', ok, str(J("({ ready: GPLAN.ready, items: GPLAN.state.items.length })")))
        E("STHUD.openPlace('obstgarten')")
        steps(0.5)
        jg = job('g_vorschlag', ['sarah'])
        until(done(jg['id']), 60)
        it = J("GPLAN.state.items.map(i => ({ id: i.id, x: i.x, y: i.y, st: i.st }))")
        ck('from above: two apple trees planned – ‚Rebella‘ and its pollinator ‚Rewena‘ (apples are self-sterile)', len(it) >= 2 and {'apfel-rebella', 'apfel-rewena'} <= set(i['id'] for i in it), str(it))
        e0 = J("STRAT.S.eur")
        jk = job('g_kaufen', ['sarah'])
        until(done(jk['id']), 200)
        kb = J("GPLAN.state.kuebel.map(c => c.loc)")
        ck('bought at the Baumschule Kammbach (Euro), delivered to the gate the next morning', e0 - J("STRAT.S.eur") > 100 and kb.count('liefer') >= 2, f'{kb} {e0} → {J("STRAT.S.eur")}')
        J("STRAT.setDate('2027-03-28', 8 * 60)")
        steps(3)
        kb = J("GPLAN.state.kuebel.map(c => c.loc)")
        ck('… Sunday morning the trees stand at the garden gate (the planner\'s containers)', kb.count('tor') >= 2, str(kb))
        jp = job('g_pflanzen', ['sarah', 'falko'])
        until(done(jp['id']), 200)
        pl = J("GPLAN.state.items.filter(i => i.st === 'gepflanzt').map(i => ({ id: i.id, pd: i.pd }))")
        ck('Sarah and Falko plant them step by step (hole, vole basket, stake, tree, tying, watering in)', len(pl) >= 2, str(pl) + ' ' + str(jstate(jp['id'])))
        if J("!!window.WISSEN"):
            ck('… the apple and its pollinator in the ground: the book has „Äpfel brauchen einen Partner“', J("WISSEN.has('n_bestaeubung')"), str(J("WISSEN.state().how")) [:300])
        js = job('g_schutz', ['falko'])
        until(done(js['id']), 100)
        gs = J("STGARTEN.planted().map(x => STGARTEN.guarded(x))")
        ck('… and protect them against browsing (wire sleeve, white coat)', gs and all(gs), str(gs))
        page_pic('06_obstgarten')
        # June: a dry week – the young trees are thirsty
        J("STRAT.setDate('2027-06-12', 9 * 60)")
        steps(2)
        th = J("STGARTEN.planted().filter(x => GPLAN.M.thirst(x.it, GPLAN.gday()) !== null).length")
        jw = job('g_giessen', ['sarah'])
        until(done(jw['id']), 100)
        th2 = J("STGARTEN.planted().filter(x => GPLAN.M.thirst(x.it, GPLAN.gday()) !== null).length")
        ck('in June the young trees are thirsty, Sarah waters them', th >= 2 and th2 == 0, f'{th} → {th2}')
        # September 2031: grown (four and a half years), the first apples
        J("STRAT.setDate('2031-09-13', 9 * 60)")
        steps(3)
        gr = J("STGARTEN.planted().map(x => ({ id: x.it.id, age: +((GPLAN.gday() - x.it.pd) / 365).toFixed(1), h: +GPLAN.M.sizeAt(x.p, (GPLAN.gday() - x.it.pd) / 365, GPLAN.M.seedOf(x.it)).h.toFixed(1) }))")
        ck('four years later the trees have grown', gr and all(g['age'] > 4 and g['h'] > 2.6 for g in gr), str(gr))
        je = job('g_ernten', ['sarah', 'falko'])
        until(done(je['id']), 160)
        kg = J("STGARTEN.obstKg()")
        book = J("GPLAN.state.ernte")
        ck('the first harvest from above: apples in the stock „Obst“ and in the planner\'s harvest book', kg > 1 and '2031' in book, f'{kg} kg {book}')
        f0 = J("STRAT.S.favours.hubert")
        jx = job('g_schenken', ['sarah'])
        until(done(jx['id']), 60)
        ck('a basket for Hubert and Ronald: favours and your style', J("STRAT.S.favours.hubert") > f0 and J("STGARTEN.obstKg()") < kg, f'{f0} → {J("STRAT.S.favours.hubert")}')
        c = J("STRAT.place.pos('obstgarten')")
        E(f"GAME.P.th = 36; GAME.P.tx = {c[0]}; GAME.P.ty = {c[1]}")
        steps(1)
        lib.shot(pg, OUT, '07_obstgarten_oben')
        own, nw = own_new(K0)
        # the garden planner's own tree kinds (gplan_3d.js builds them when first needed) are the planner's: its tests (gartenplaner,
        # gartenplaner_kammbach) check their programs – here only a note, so this test guards what this theme makes
        gp = [n for n in nw if n.startswith('neu gplan')]
        mine = [n for n in nw if not n.startswith('neu gplan')]
        if gp: print('NOTE the garden planner compiled a new program for its trees:', gp[:4], '– see its own tests', flush=True)
        ck('no new shader program for our things (the pavilion in every phase, the sign, the delivery stack; the planner\'s trees noted)', not mine and len(own) > 5, f'{len(own)} own materials, new: {mine[:8]}, planner: {gp[:4]}')
        # chickens (feat/tiere's TIERE.huehner): the coop and five hens from above, eggs into the meals
        if J("!!(window.TIERE && TIERE.huehner)"):
            jh = job('g_huehner', ['sarah', 'falko'])
            until(done(jh['id']), 120)
            c = J("STGARTEN.coop()")
            ck('chickens from above: a coop and five hens on the meadow (feat/tiere), Ronald looks after them on weekdays', c and c.get('n') == 5, str(c) + ' ' + str(jstate(jh['id'])))
            goto(0, 9 * 60)
            e0 = J("STRAT.S.essen")
            eg = J("Math.floor((STGARTEN.coop() || {}).eier || 0)")
            if eg >= 1:
                je2 = job('g_eier', ['sarah'])
                until(done(je2['id']), 40)
            ck('… the next morning there are eggs; collected they become meals', eg >= 2 and J("STRAT.S.essen") > e0, f'{eg} eggs, meals {e0} → {J("STRAT.S.essen")}')
    if 'welt' in want:
        E("STRAT.stop()")
        steps(0.5)
        E("GAME.P.x = 2.0; GAME.P.y = 11.5; GAME.P.yaw = 180; GAME.P.pitch = -8")
        E("GAME.P.feet = KERN.ground(GAME.P.x, GAME.P.y, 0.5)")
        lib.settle_light(pg)
        steps(0.5)
        w = J("({ on: STRAT.on, mode: GAME.P.mode, ph: window.PHASE })")
        # (Falko, 23.12.2026: the pavilion is an idea, the world outside the mode starts from the garden of today)
        ck('left, the first-person world is the garden of today again; what was built in the mode is kept there', not w['on'] and w['mode'] == 'walk' and w['ph'] == st0['ph'] and E("STBAU.built()") >= w['ph'], str(w) + f" {st0['ph']} {E('STBAU.built()')}")
        lib.shot(pg, OUT, '05_ich_sicht')
        # through one's own eyes (the figure would stand in front of the sign)
        E("window.CAM3 && (CAM3.want = false); GAME.P.x = -8.3; GAME.P.y = 38.8; GAME.P.yaw = 153; GAME.P.pitch = -6")
        E("GAME.P.feet = KERN.ground(GAME.P.x, GAME.P.y, 0.5)")
        steps(0.5)
        lib.shot(pg, OUT, '05b_bauschild')
        tr = J("STGARTEN.planted().map(x => [x.it.x, x.it.y])")
        if tr:
            E(f"GAME.P.x = {tr[0][0] + 6}; GAME.P.y = {tr[0][1] - 1}; GAME.P.yaw = -80; GAME.P.pitch = -4")
            E("GAME.P.feet = KERN.ground(GAME.P.x, GAME.P.y, 0.5)")
            steps(1)
            lib.shot(pg, OUT, '08_obstbaum_ich_sicht')
        E("window.CAM3 && (CAM3.want = true)")
    if 'reload' in want:
        E("STRAT.start({ keepView: true })")
        steps(0.5)
        before = J("({ ph: STBAU.built(), eur: STRAT.S.eur, gen: !!STBAU.st().gen, trees: GPLAN.state.items.filter(i => i.st === 'gepflanzt').length, obst: STGARTEN.obstKg() })")
        E("STRAT.save(); CLOCK.save()")
        time.sleep(0.5)
        pg.reload(wait_until='domcontentloaded', timeout=300000)
        pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
        time.sleep(4)
        E("window.FREEZE = true")
        steps(3)
        E("GAME.shot()")
        p0 = progs()
        after = J("({ ph: STBAU.built(), world: window.PHASE, eur: STRAT.S.eur, gen: !!STBAU.st().gen, trees: GPLAN.state.items.filter(i => i.st === 'gepflanzt').length, obst: STGARTEN.obstKg() })")
        heute = after['world']
        E("STRAT.start({ keepView: true })")
        steps(0.5)
        after['world'] = E("window.PHASE")
        ck('after a reload (with ?bauphase=0) the world is the garden of today; in the mode the project and the world are in the same phase again, the cash kept', heute == 0 and after['ph'] == before['ph'] and after['world'] == before['ph'] and abs(after['eur'] - before['eur']) < 0.01 and after['gen'], f'{before} → {after}')
        ck('… the planted trees and the fruit in the stock are still there', after['trees'] == before['trees'] and abs(after['obst'] - before['obst']) < 0.05, f'{before} → {after}')
    ck('no new shader programs', progs() <= p0 + 0, f'{p0} → {progs()}')
    te = tick_errors()
    ck('no error caught in a tick or an event of the mode', not te, ' | '.join(e[:240] for e in te))
    ck.errors(errs)
    ck.done()

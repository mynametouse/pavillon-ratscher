# feat/garten-ideen: whole gardens as ideas in the running model (gg/gg_ideen.js, gbau/gb_ideen.js). Nothing at the start; the site of
# today as the generator reads it equals the fixture of the unit tests (viz3/test/unit/fixtures/garten_site0.json); an idea is made in
# slices and laid into a free draft – construction phase 0, the garden from above; the app's own advisers (the buildings', the plants')
# have nothing to warn about; the next idea takes another draft, a full set of drafts is never overwritten; pictures from above and on
# foot for three themes; what an idea costs to draw. Pictures in out/garten_ideen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9074 --serve garten_ideen
#   … garten_ideen:export   also writes the fixture anew from the running model (after the garden's buildings or trees changed)
#   … garten_ideen:nur=wellness+natur   pictures of these themes only
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = sys.argv[2] if len(sys.argv) > 2 else ''
EXPORT = 'export' in ARG.split(',')
NUR = next((a[4:].split('+') for a in ARG.split(',') if a.startswith('nur=')), None)
OUT = lib.out('garten_ideen')
FIX = os.path.join(lib.ROOT, 'viz3', 'test', 'unit', 'fixtures', 'garten_site0.json')
ck = lib.Checks('garten_ideen')
# notes that come with a thing itself (as in the unit test): everything else the advisers say must not be in an idea
# (strauch-heute, since V25: a hedge says which wild shrub of today gives way for it – good to know, nothing wrong; as in garten_ideen_regal.py)
MIT_DEM_DING = {'aussenbereich', 'ofen', 'feuer-regel', 'frost', 'strauch-heute'}
PFL_MIT = {'frost', 'boden', 'schutz'}

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port, '?szenario=gartenbau')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    # a picture of the whole page (with the windows): it may time out on Actions – no check depends on it, after two misses none is tried
    miss = [0]

    def page_shot(name):
        if miss[0] >= 2:
            return
        steps(3)
        E("GAME.shot()")
        try:
            pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=40000)
            print('shot', name, flush=True)
        except Exception as e:
            miss[0] += 1
            print('page shot missed', name, str(e)[:80], flush=True)

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        steps(8)
        st = J("({ gg: !!window.GGIDEEN, gb: !!window.GBIDEEN, wach: GGIDEEN.wach, items: GBAU.state.items.length, on: GBAU.on })")
        ck('nothing at the start: the generator is there, it has read nothing and made nothing', st['gg'] and st['gb'] and not st['wach'] and st['on'], json.dumps(st))

        # ---- the site of today ----
        t0 = time.time()
        site = J("GGIDEEN.site0()")
        if EXPORT:
            json.dump(site, open(FIX, 'w'), ensure_ascii=False, separators=(',', ':'))
            print('fixture written', FIX, os.path.getsize(FIX), 'bytes', flush=True)
        fix = json.load(open(FIX))
        json.dump(site, open(os.path.join(OUT, 'site0_live.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

        def diff_things(A, B):
            # the boxes of A that have no box of the same kind in B within 0.3 m
            return [t for t in A if not any(t[4] == u[4] and all(abs(t[i] - u[i]) <= 0.3 for i in range(4)) for u in B)]
        keys = lambda s: sorted(set(b['key'] for b in s['buildings']))
        near = lambda a, b, tol=0.03: abs(a - b) <= tol
        same_poly = lambda p, q: len(p) == len(q) and all(near(a[0], c[0]) and near(a[1], c[1]) for a, c in zip(p, q))
        d = {
            'boundary': same_poly(site['boundary'], fix['boundary']),
            'buildings': keys(site) == keys(fix) and len(site['buildings']) == len(fix['buildings']) and all(same_poly(a['foot'], c['foot']) for a, c in zip(site['buildings'], fix['buildings'])),
            'reserve': [b['key'] for b in site['reserve']] == [b['key'] for b in fix['reserve']] and all(same_poly(a['foot'], c['foot']) for a, c in zip(site['reserve'], fix['reserve'])),
            'trees': len(site['trees']) == len(fix['trees']) and all(near(a[0], c[0]) and near(a[1], c[1]) and near(a[2], c[2]) for a, c in zip(site['trees'], fix['trees'])),
            'bach': len(site['bach']['line']) == len(fix['bach']['line']) and same_poly(site['bach']['line'], fix['bach']['line']),
            'doors': sorted(d['key'] for d in site['doors']) == sorted(d['key'] for d in fix['doors']),
            # small things of today (their colliders): some come with the time of day or a figure's job – two may differ
            'things': len(diff_things(site['things'], fix['things'])) + len(diff_things(fix['things'], site['things'])) <= 2,
            'paths': len(site['paths']) == len(fix['paths']),
        }
        ck('the site of today (phase 0: the garage on the slab, no pavilion, all trees) equals the fixture of the unit tests',
           all(d.values()) and site['phase'] == 0 and 'pavillon' not in keys(site), json.dumps(d) + f" things {len(site['things'])}/{len(fix['things'])} (only live: {diff_things(site['things'], fix['things'])}, only fixture: {diff_things(fix['things'], site['things'])}) in {round(time.time() - t0, 1)} s")

        # ---- an idea: made in slices, laid into a free draft, shown from above in phase 0 ----
        progs0 = E("(GAME.R.info.programs || []).length")
        base = None
        seen = {}
        THEMEN = [t for t in J("GBIDEEN.THEMEN.filter(t => t.stuecke.every(e => typeof GBIDEEN.STUECK[e[0]] === 'function')).map(t => t.id)")]
        BILD = [t for t in (NUR or ['natur', 'werkhof', 'feste', 'familie']) if t in THEMEN]
        first = True
        for ti, thema in enumerate(BILD):
            # a fresh set of drafts for every theme (the drafts are the old ones A, B, C until the frame brings its own)
            E("localStorage.removeItem('pav-gbau-v1'); for (const k of ['A', 'B', 'C']) { GBAU.draft(k); while (GBAU.state.items.length) GBAU.remove(GBAU.state.items[0].id); } GBAU.draft('A'); while (GPLAN.state.items.length) GPLAN.remove(0)")
            steps(4)
            if base is None:
                E("GAME.setPhase(0); GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])"); steps(6); E("GAME.shot()")
                base = J("(() => { const I = GAME.R.info; I.autoReset = false; I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles }; I.autoReset = true; return o; })()")
                lib.shot(pg, OUT, '0_heute_vogel', 0.9)
            t0 = time.time()
            idee = json.loads(E(f"GGIDEEN.neu({{ thema: '{thema}', seed: {11 + ti}, dichte: 0.6 }}).then(i => JSON.stringify(i))"))
            dt = time.time() - t0
            ok = idee and len(idee['items']) >= 8 and idee['name'] and len(idee['text']) > 40 and idee['kosten']['alles'] > 300 and not idee['knapp']
            ck(f'{thema}: an idea is made ({len(idee["items"])} things, {len(idee["pflanzen"])} plants, „{idee["name"]}“)', ok, f"{round(dt, 1)} s · {idee['kosten']['alles']} € · {', '.join(idee['stuecke'])} · {idee['text'][:160]}")
            r = J("GGIDEEN.zeige(GGIDEEN.idee)")
            steps(12); time.sleep(0.8); steps(6)
            st = J("""({ n: GBAU.state.items.length, cur: GBAU.state.entw.cur, pl: GPLAN.state.items.length, phase: GAME.phase(), mode: GAME.P.mode, view: GBAU.ui.view, age: GPLAN.state.age, show: GPLAN.state.show,
              built: GB3D.S.n, warn: GBAU.warnings.filter(w => w.lvl === 'warn' || w.lvl === 'hint').map(w => w.lvl + ' ' + w.k + ': ' + w.text), pw: GPLAN.warnings.map(w => w.level + ' ' + w.key + ': ' + w.text) })""")
            ck(f'{thema}: the idea lies in a free draft, phase 0, seen from above, the plants ten years on',
               r['ok'] and st['n'] == len(idee['items']) and st['pl'] == len(idee['pflanzen']) and st['phase'] == 0 and st['mode'] == 'orbit' and st['built'] == st['n'] and (not idee['pflanzen'] or (st['age'] == 10 and st['show'])),
               json.dumps({k: st[k] for k in ('n', 'cur', 'pl', 'phase', 'mode', 'age', 'built')}) + ' ' + json.dumps(r))
            bad = [w for w in st['warn'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in MIT_DEM_DING]
            badp = [w for w in st['pw'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in PFL_MIT]
            ck(f'{thema}: the app\'s advisers have nothing to warn about (buildings {len(st["warn"])} notes, plants {len(st["pw"])})', not bad and not badp, ' | '.join((bad + badp)[:4]))
            # pictures: the plan, from above (two sides), on foot at the main piece and on the main path
            E("GBAU.view('plan')"); steps(8); time.sleep(0.5)
            E("GAME.P.th = 92; GAME.P.tx = 2; GAME.P.ty = -3"); steps(4)
            lib.shot(pg, OUT, f'{thema}_1_plan', 0.9)
            if first:
                page_shot(f'{thema}_1_plan_seite')
            E("GBAU.ui.focus = null; GBAU.view('3d'); GAME.orbit(205, 40, 74, [2, -5, 1])"); steps(8); time.sleep(0.4); steps(3); E("GAME.shot()")
            cost = J("(() => { const I = GAME.R.info; I.autoReset = false; I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles }; I.autoReset = true; return o; })()")
            lib.shot(pg, OUT, f'{thema}_2_vogel', 0.9)
            E("GAME.orbit(25, 34, 60, [1, -8, 1])"); steps(6); lib.shot(pg, OUT, f'{thema}_3_vogel_nord', 0.9)
            # close to the main piece
            haupt = idee['items'][0]
            E(f"GAME.orbit(215, 30, 24, [{haupt['x']}, {haupt['y']}, 1.2])"); steps(6); lib.shot(pg, OUT, f'{thema}_4_nah', 0.9)
            # on foot: on the main path south of the slab looking south, and before the main piece
            for nm, (x, y, yaw) in {'5_fuss_weg': (-2.0, -3.0, 185), '6_fuss_haupt': (haupt['x'] + 7, haupt['y'] + 5, 235)}.items():
                E(f"GBAU.view('walk'); GAME.P.x = {x}; GAME.P.y = {y}; GAME.P.feet = KERN.ground({x}, {y}) || 0; GAME.P.yaw = {yaw}; GAME.P.body = {yaw}; GAME.P.pitch = -6; GAME.setView3 && GAME.setView3(false)")
                steps(14); time.sleep(0.3); steps(4)
                lib.shot(pg, OUT, f'{thema}_{nm}', 0.9)
            seen[thema] = {'items': len(idee['items']), 'pflanzen': len(idee['pflanzen']), 'eur': idee['kosten']['alles'], 's': round(dt, 1), 'calls': cost['calls'] - base['calls'], 'tris': cost['tris'] - base['tris']}
            first = False
        print('cost of an idea in the bird\'s view (draw calls, triangles over the empty garden):', json.dumps(seen), flush=True)
        ck('pictures of three themes', len(seen) >= min(3, len(THEMEN)), json.dumps(seen))
        progs1 = E("(GAME.R.info.programs || []).length")
        ok_gl, gl = lib.check_gl(pg, 16)
        ck('shader programs: the ideas bring none of their own (they are catalogue things and planner plants), textures per shader within 16', ok_gl, f"programs {progs0} → {progs1}, max {gl['maxFrag']}")

        # ---- an idea never overwrites a draft: each takes a free one (A–H since the frame, else A–C), with all taken it is refused ----
        E("""(() => { const A = GBAU.ALLE || ['A', 'B', 'C']; GBAU.draft(A[0]); while (GBAU.state.items.length) GBAU.remove(GBAU.state.items[0].id);
              while (GPLAN.state.items.length) GPLAN.remove(0); for (const k of A.slice(1)) { if (GBAU.draftClear) GBAU.draftClear(k); else { GBAU.draft(k); while (GBAU.state.items.length) GBAU.remove(GBAU.state.items[0].id); } } GBAU.draft(A[0]); })()""")
        steps(3)
        alle = J("GBAU.ALLE || ['A', 'B', 'C']")
        res = []
        for i in range(len(alle) + 1):
            E(f"GGIDEEN.neu({{ thema: '{THEMEN[i % len(THEMEN)]}', seed: {40 + i}, dichte: 0.3 }}).then(i => !!i)")
            res.append(J("GGIDEEN.zeige(GGIDEEN.idee, { still: true, bleib: true })"))
            steps(2)
        cnt = J("(GBAU.ALLE || ['A', 'B', 'C']).map(k => k === GBAU.state.entw.cur ? GBAU.state.items.length : ((GBAU.state.entw.rest[k] || {}).items || []).length)")
        ok_r = [r for r in res if r['ok']]
        by = {r['entwurf']: r['items'] for r in ok_r}
        ck(f'ideas fill the free drafts ({len(alle)} in all; the empty one shown counts as free once another is shown), each its own; when all are taken the next is refused and nothing is overwritten',
           len(ok_r) == len(alle) and not res[-1]['ok'] and len(set(by)) == len(alle) and all(cnt[alle.index(k)] == n for k, n in by.items()) and 'belegt' in res[-1].get('warum', ''),
           json.dumps(res) + ' ' + json.dumps(cnt))

        # ---- the end: the mode off, nothing left of the generator on screen ----
        E("(() => { const A = GBAU.ALLE || ['A', 'B', 'C']; GBAU.draft(A[0]); while (GBAU.state.items.length) GBAU.remove(GBAU.state.items[0].id); while (GPLAN.state.items.length) GPLAN.remove(0); for (const k of A.slice(1)) if (GBAU.draftClear) GBAU.draftClear(k); GBAU.exit(); })()")
        steps(6)
        st = J("({ on: GBAU.on, n: GB3D.S.n, laeuft: GGIDEEN.laeuft })")
        ck('after „Beenden“: the mode is off, nothing of the ideas stands in the garden', not st['on'] and st['n'] == 0 and not st['laeuft'], json.dumps(st))
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, str(e)[:300])
    ck.errors(errs)
    ck.done()

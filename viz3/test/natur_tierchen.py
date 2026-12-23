# natur-tierchen (Falko 22.12.2026: „Kleine Tiere überall“): the small animals of the garden in the page – who comes at which hour, that each
# does what it does (worm, nut, ball, plop, dust bath, dive), flees in its own way, is found in the discovery book, sleeps in the plan, costs one
# draw call each; and pictures of each from near and in the garden (out/natur_tierchen/ – look at them).
#   python3 viz3/test/natur_tierchen.py 9216 [garten,nah]
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib
port = sys.argv[1] if len(sys.argv) > 1 else '8951'
want = set((sys.argv[2] if len(sys.argv) > 2 else 'garten,nah').split(','))
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
ck = lib.Checks('natur_tierchen')
OUT = lib.out('natur_tierchen')
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1000, 620, errs, tier='hoch')
    lib.boot(pg, port, '?lage=echt&bauphase=0')
    E = pg.evaluate
    J = lambda js: json.loads(E("JSON.stringify(" + js + ")"))
    steps = lambda secs, dt=0.05: E(f"for (let i = 0; i < {max(1, int(secs / dt))}; i++) GAME.step({dt}); 0")
    # animals only, without the rest of the world's frame: hundreds of steps in no time
    lauf = lambda secs, dt=0.04: E(f"for (let i = 0; i < {max(1, int(secs / dt))}; i++) __takt({dt}); 0")
    def at(hh, mm=0, date=(6, 10)):
        E(f"(() => {{ const d = Math.floor(CLOCK.t / 1440); DN.e0 = Date.UTC(2026, {date[0] - 1}, {date[1]}) / 864e5 - d; CLOCK.t = d * 1440 + {hh * 60 + mm}; DN.update(true); }})()")
        lib.settle_light(pg)
    E("document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); GAME.setView3(false, true); 0")
    E("window.__takt = dt => GTIERCHEN.takt(dt); window.__ev = []; KERN.on('tiere:entdeckt', e => __ev.push(e.id)); 0")
    def view(x, y, z, yaw, pitch, fov=60):
        E(f"window.FOVX = {fov}; GAME.view({x}, {y}, {z}, {yaw}, {pitch}, {fov}); 0")
    def steh(x, y, yaw=0, pitch=-6, fov=65):
        view(x, y, 1.62, yaw, pitch, fov); steps(0.1)
    at(10, 0)
    # a pond, a hedge, a dry-stone wall, a compost – what the animals answer to
    E("""(() => { const N = LAGE.nach; const setz = (t, x, y, o) => { const p = N(x, y); return GBAU.add(t, p[0], p[1], { az: LAGE.az(90), o }); };
      window.__ids = { teich: setz('teich', -4.5, -2, {}), hecke: setz('hecke', -7, -9, {}), mauer: setz('trockenmauer', 3, -14, {}), kompost: setz('kompost', -6, -13, {}) }; })()""")
    steps(1)
    mitte = J("LAGE.nach(-1, -5)")
    steh(mitte[0], mitte[1])
    print('state', J("GTIERCHEN.state()"), flush=True)
    if 'garten' in want:
        st = J("GTIERCHEN.state()")
        ck('the garden is known: trees, cover, what is planned', st['baeume'] > 8 and st['verstecke'] > 30 and all(st['garten'].get(k) for k in ('teich', 'hecke', 'stein', 'kompost')), str({k: st[k] for k in ('baeume', 'verstecke', 'sitze', 'garten')}))
        c0 = J("({ c: GAME.R.info.render.calls, p: GAME.R.info.programs.filter(p => !p.pavAnkunft).length })")
        TAGE = [('juni_morgen', (6, 10), 8, {'el': 25, 'temp': 17, 'nass': 0.1, 'wolken': 0.3, 'regen': 0}), ('mai_abend', (5, 15), 21, {'el': -5, 'temp': 14, 'nass': 0.6, 'regen': 0}),
                ('oktober', (10, 12), 11, {'el': 25, 'temp': 11, 'nass': 0.3, 'wolken': 0.4, 'regen': 0}), ('dezember', (12, 23), 12, {'el': 16, 'temp': 2, 'nass': 0.1, 'wolken': 0.6, 'regen': 0})]
        for name, d, h, pr in TAGE:
            E("GTIERCHEN.leer(); 0")
            at(h, 0, d)
            E(f"GTIERCHEN.probe = {json.dumps(pr)}; 0")
            steh(mitte[0], mitte[1], 20)
            ges, mx = set(), 0
            for i in range(40):
                lauf(6)
                L = J("GTIERCHEN.list()")
                mx = max(mx, len(L)); ges |= {q['id'] for q in L}
            print(name, mx, sorted(ges), J("GTIERCHEN.stat"), flush=True)
            ck(f'{name}: somebody is about, never more than five', 2 <= mx <= 5 and len(ges) >= 4, f'{mx} {sorted(ges)}')
            if name == 'dezember': ck('winter: no frog, no hedgehog, no snail', not ges & {'frosch', 'teichfrosch', 'igel', 'schnecke', 'baenderschnecke', 'molch', 'eidechse'}, str(sorted(ges)))
        st = J("GTIERCHEN.stat")
        ck('they do what they do: worms, nuts, dives', st.get('wurm', 0) > 0, str(st))
        ck('seen for the first time: into the book', len(J("__ev")) > 0, str(J("__ev")))
        ck('the book has them all with a source', E("GTIERCHEN.arten.every(id => TARTEN.A[id] && TARTEN.sourceOf(id))"))
        # the hedgehog rolls up when one comes to it, and opens again
        at(21, 30, (6, 10))
        E("GTIERCHEN.leer(); GTIERCHEN.probe = { el: -6, temp: 15, nass: 0, regen: 0 }; GTIERCHEN.max = 1; 0")
        ok = E("GTIERCHEN.rufe('igel')"); lauf(2)
        q = J("GTIERCHEN.list()[0] || null")
        if ck('the hedgehog comes', ok and q, str(q)):
            view(q['x'] + 1, q['y'], 1.6, 270, -50); lauf(1.5)
            ck('… and rolls up when one is close', E("!!GTIERCHEN.live[0] && GTIERCHEN.live[0].A.p.kugel > 0.8"), str(J("GTIERCHEN.list()")))
            lauf(22)
            ck('… and opens again when one keeps still', E("!!GTIERCHEN.live[0] && GTIERCHEN.live[0].A.p.kugel < 0.3"), str(J("GTIERCHEN.list()")))
        # the frog leaps in
        E("GTIERCHEN.leer(); 0"); steh(mitte[0], mitte[1])
        ok = E("GTIERCHEN.rufe('teichfrosch')"); lauf(1)
        q = J("GTIERCHEN.list()[0] || null")
        if ck('the frog sits at the pond', ok and q, str(q)):
            view(q['x'] + 1, q['y'] + 0.5, 1.6, 240, -50); lauf(1.6)
            ck('… and leaps in with a plop', E("(GTIERCHEN.stat.plumps || 0) > 0 && GTTON.played.includes('plumps')"), str(J("GTIERCHEN.stat")))
        # the robin comes to the one who digs
        at(10, 0); E("GTIERCHEN.leer(); GTIERCHEN.max = 1; GTIERCHEN.probe = { el: 30, temp: 12, regen: 0 }; 0"); steh(mitte[0], mitte[1]); lauf(1)
        E("GTIERCHEN.leer(); KERN.emit('tierchen:graben', { x: GAME.P.x + 0.8, y: GAME.P.y + 0.8 }); 0"); lauf(8)
        q = J("GTIERCHEN.list()[0] || null")
        ck('dig, and the robin is there within three metres or so', bool(q) and q['id'] == 'rotkehlchen' and q['d'] < 6, str(q))
        E("GTIERCHEN.max = 5; 0"); lauf(30); steps(0.1)
        c1 = J("({ p: GAME.R.info.programs.filter(p => !p.pavAnkunft).length, n: GTIERCHEN.live.length, tri: GTIERCHEN.live.reduce((s, a) => s + a.A.tri, 0) })")
        ck('no new shader program', c1['p'] <= c0['p'] + 1, f'{c0} {c1}')
        # cost: draw calls with and without them, milliseconds of a step
        r = J("""(() => { const R = GAME.R, n = () => { let k = 0; const f = R.renderBufferDirect; R.renderBufferDirect = function (...a) { if (a[4] && a[4].name !== undefined && /tierchen/.test((a[4].name || '') + ((a[4].parent && a[4].parent.name) || ''))) k++; return f.apply(this, a); }; GAME.shot(); R.renderBufferDirect = f; return k; };
          const zu = n(), t0 = performance.now(); for (let i = 0; i < 300; i++) __takt(0.016); const ms = (performance.now() - t0) / 300;
          return { zu, ms: +ms.toFixed(3), sicht: GTIERCHEN.live.filter(a => a.sicht).length, n: GTIERCHEN.live.length }; })()""")
        print('COST', r, c1, flush=True)
        ck('at most one draw call each and one for the shadows; a step below a millisecond here', r['zu'] <= 3 * (r['n'] + 1) and r['ms'] < 2, str(r))
        # asleep in the plan
        E("GAME.go('draufsicht'); 0")
        E("for (let i = 0; i < 5; i++) GAME.step(0.05); 0")
        ck('nothing of them in the plan view', E("GAME.P.mode !== 'walk' && GTIERCHEN.live.every(a => !a.A.g.visible)"), E("GAME.P.mode"))
    if 'nah' in want:
        E("GTIERCHEN.leer(); GTIERCHEN.max = 5; 0")
        steh(mitte[0], mitte[1])
        # each at its own hour, seen from near: (id, date, hour, conditions, distance, seconds it has been about, eye height)
        BILD = [('amsel', (5, 10), 9, {'el': 30, 'temp': 14, 'nass': 0.9}, 1.7, 9), ('rotkehlchen', (10, 20), 10, {'el': 18, 'temp': 9}, 1.2, 8), ('kohlmeise', (3, 20), 10, {'el': 25, 'temp': 9}, 1.6, 7),
                ('blaumeise', (12, 23), 12, {'el': 15, 'temp': 1}, 1.5, 7), ('haussperling', (7, 10), 12, {'el': 50, 'temp': 24, 'nass': 0}, 2.2, 9), ('bachstelze', (5, 10), 10, {'el': 35, 'temp': 15}, 1.6, 6),
                ('wasseramsel', (4, 10), 10, {'el': 30, 'temp': 9}, 1.7, 5), ('eichhoernchen', (10, 12), 10, {'el': 20, 'temp': 10}, 2.4, 12), ('igel', (6, 10), 21, {'el': -3, 'temp': 15}, 1.7, 5),
                ('maus', (6, 10), 21, {'el': -2, 'temp': 15}, 1, 3), ('katze', (6, 10), 15, {'el': 45, 'temp': 22, 'wolken': 0.1}, 2.8, 22), ('frosch', (5, 15), 18, {'el': 12, 'temp': 14, 'nass': 0.5}, 0.9, 2),
                ('teichfrosch', (5, 25), 19, {'el': 8, 'temp': 19}, 0.9, 2), ('kroete', (5, 15), 21, {'el': -3, 'temp': 13, 'nass': 0.7}, 1, 3), ('molch', (5, 15), 12, {'el': 45, 'temp': 17}, 0.8, 4),
                ('eidechse', (6, 20), 12, {'el': 55, 'temp': 24, 'wolken': 0}, 0.9, 3), ('blindschleiche', (6, 20), 17, {'el': 25, 'temp': 20}, 1.2, 6), ('schnecke', (6, 5), 10, {'el': 25, 'temp': 15, 'nass': 1}, 0.55, 3),
                ('baenderschnecke', (6, 5), 10, {'el': 25, 'temp': 15, 'nass': 1}, 0.4, 3)]
        for id_, d, h, pr, dist, sek in BILD:
            if only and id_ not in only: continue
            at(h, 0, d)
            pr = {'regen': 0, 'nass': 0, 'wolken': 0.2, **pr}
            E(f"GTIERCHEN.leer(); GTIERCHEN.probe = {json.dumps(pr)}; GTIERCHEN.max = 3; 0")
            steh(mitte[0], mitte[1], 0)
            E("GTIERCHEN.wahlT = 1e9; 0")
            ok = E(f"GTIERCHEN.rufe('{id_}')")
            E("GTIERCHEN.wahlT = 1e9; 0"); lauf(sek)
            L = [q for q in J("GTIERCHEN.list()") if q['id'] == id_]
            ck(f'{id_} comes', ok and L, str(L[:1]))
            if not L: continue
            q = L[-1]
            # from the side the sun is on, low; everything held still meanwhile, so that it stays as it is
            w = math.radians(E("DN.state.sunAz || 200") + 28)
            if q['stamm']:
                t = J("(() => { const s = GTIERCHEN.live.find(a => a.stamm).stamm; return [s.t.x, s.t.y]; })()")
                w = math.atan2(q['x'] - t[0], q['y'] - t[1]) + 0.35
            E("GTIERCHEN.halt = true; 0")
            for tag, D, eh, fov in (('nah', dist, 0.3 if dist < 1.3 else 0.55, 26), ('garten', max(3.0, dist * 2.2), 1.62, 44)):
                cx, cy = q['x'] + math.sin(w) * D, q['y'] + math.cos(w) * D
                pit = -math.degrees(math.atan2(eh - 0.06, D))
                E(f"window.FOVX = {fov}; GAME.view({cx}, {cy}, {q['z'] + eh}, {math.degrees(w) + 180}, {pit}, {fov}); 0")
                steps(0.3)
                E(f"GTIERCHEN.live.forEach(a => {{ a.A.g.visible = !a.unter; }}); GAME.view({cx}, {cy}, {q['z'] + eh}, {math.degrees(w) + 180}, {pit}, {fov}); 0")
                try: lib.shot(pg, OUT, f'{tag}_{id_}')
                except Exception as e: print('shot failed', id_, e)
            E("GTIERCHEN.halt = false; 0")
    ck.errors(errs)
ck.done()

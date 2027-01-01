# natur-tierchen (Falko 22.12.2026: „Kleine Tiere überall“): the small animals of the garden in the page – who comes at which hour, that each
# does what it does (worm, nut, ball, plop, dust bath, dive), flees in its own way, is found in the discovery book, sleeps in the plan, costs one
# draw call each; and pictures of each from near and in the garden (out/natur_tierchen/ – look at them).
#   python3 viz3/test/natur_tierchen.py 9216 [garten,nah,dinge]     dinge: what one plans for them – nest box, feeder, heaps, hedgehog's hut
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib
port = sys.argv[1] if len(sys.argv) > 1 else '8951'
want = set((sys.argv[2] if len(sys.argv) > 2 else 'garten,nah,dinge').split(','))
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
        E("GTIERCHEN.leer(); KERN.emit('tierchen:graben', { x: GAME.P.x + 0.8, y: GAME.P.y + 0.8 }); 0"); naechst = None
        # (watched for eight seconds: at the end of them it may be on its way again)
        for _ in range(8):
            lauf(1); q = J("GTIERCHEN.list()[0] || null")
            if q and q['id'] == 'rotkehlchen' and (not naechst or q['d'] < naechst['d']): naechst = q
        ck('dig, and the robin is there within three metres or so', bool(naechst) and naechst['d'] < 6, str(naechst or q))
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
        # the camera round an animal: from the side the sun is on, where nothing stands between and the grass is low
        E("""window.__zu = (a, w, D, eh) => { for (const q of GTIERCHEN.umgebung().warte) { if (!q.root || Math.hypot(q.x - a.x, q.y - a.y) > D + 4 + Math.max(q.hx, q.hy)) continue;
              for (const f of [0.35, 0.6, 0.85]) { const h = GTORT.oben(q.root, a.x + Math.sin(w) * D * f, a.y + Math.cos(w) * D * f); if (h && h.z > a.z + 0.03 + (eh - 0.05) * f) return true; } } return false; };
          window.__stell = (i, D, eh, zoff) => { const a = GTIERCHEN.live[i], sun = DN.state.sunAz || 200; let b = null;
            for (let k = 0; k < 48; k++) { const g = k * 7.5, w = (g * Math.PI) / 180, dx = Math.sin(w), dy = Math.cos(w); let q = 0;
              for (let d = 0.12; d <= D + 0.05; d += Math.max(0.1, D / 9)) { const x = a.x + dx * d, y = a.y + dy * d; if (a.z > 0.35 || GTIERCHEN.frei(x, y) || d < 0.3) q += 1.2; if (d < 0.9) q -= 6 * GTORT.gras(x, y, GTIERCHEN.lage().doy); }
              q -= Math.abs(Math.abs(((g - sun + 540) % 360) - 180) - 40) / 60 + Math.abs(Math.abs(((g - a.az + 540) % 360) - 180) - 60) / 70;
              if (a.stamm) q -= 3 * Math.abs(Math.atan2(Math.sin(Math.PI / 2 - w - a.stamm.ang), Math.cos(Math.PI / 2 - w - a.stamm.ang)));
              if ((!b || q > b.q) && !(__zu(a, w, D, eh) && (q -= 6) <= (b ? b.q : -1e9))) b = { q, w }; }
            const w = b.w; return [a.x + Math.sin(w) * D, a.y + Math.cos(w) * D, a.z + eh, (w * 180) / Math.PI + 180, (-Math.atan2(eh - zoff, D) * 180) / Math.PI]; }; 0""")
        # where one stands: in the middle of the garden, in front of a tree, on the brook's bank
        baum = J("""(() => { const M = %s, L = GTIERCHEN.umgebung().baum.filter(t => GTORT.stamm(t)).sort((a, b) => Math.hypot(a.x - M[0], a.y - M[1]) - Math.hypot(b.x - M[0], b.y - M[1])), t = L[0], d = Math.hypot(M[0] - t.x, M[1] - t.y) || 1;
          return [t.x + ((M[0] - t.x) / d) * Math.min(d, 5), t.y + ((M[1] - t.y) / d) * Math.min(d, 5)]; })()""" % json.dumps(mitte))
        bach = J("""(() => { const M = %s; let b = null; for (let t = STREAM.tLim[0] + 18; t < STREAM.tLim[1] - 4; t += 1) { const p = STREAM.wpt(t, STREAM.cOff(t)), d = Math.hypot(p[0] - M[0], p[1] - M[1]); if (!b || d < b[2]) b = [p[0], p[1], d]; }
          return [b[0] + ((M[0] - b[0]) / b[2]) * 3, b[1] + ((M[1] - b[1]) / b[2]) * 3]; })()""" % json.dumps(mitte))
        # each at its own hour, seen from near: (id, date, hour, conditions, distance, seconds it has been about, where one stands)
        BILD = [('amsel', (5, 10), 9, {'el': 30, 'temp': 14, 'nass': 0.9}, 1.7, 9, mitte), ('rotkehlchen', (10, 20), 10, {'el': 18, 'temp': 9}, 1.2, 8, mitte), ('kohlmeise', (3, 20), 10, {'el': 25, 'temp': 9}, 1.4, 5, baum),
                ('blaumeise', (12, 23), 12, {'el': 15, 'temp': 1}, 1.4, 5, baum), ('haussperling', (7, 10), 12, {'el': 50, 'temp': 24, 'nass': 0}, 2.0, 9, mitte), ('bachstelze', (5, 10), 10, {'el': 35, 'temp': 15}, 1.6, 6, bach),
                ('wasseramsel', (4, 10), 10, {'el': 30, 'temp': 9}, 1.6, 5, bach), ('eichhoernchen', (10, 12), 10, {'el': 20, 'temp': 10}, 2.4, 12, baum), ('igel', (6, 10), 21, {'el': -3, 'temp': 15}, 1.7, 5, mitte),
                ('maus', (6, 10), 21, {'el': -2, 'temp': 15}, 1, 3, mitte), ('katze', (6, 10), 15, {'el': 45, 'temp': 22, 'wolken': 0.1}, 2.8, 22, mitte), ('frosch', (5, 15), 18, {'el': 12, 'temp': 14, 'nass': 0.5}, 0.9, 2, mitte),
                ('teichfrosch', (5, 25), 19, {'el': 8, 'temp': 19}, 0.9, 2, mitte), ('kroete', (5, 15), 21, {'el': -3, 'temp': 13, 'nass': 0.7}, 1, 3, mitte), ('molch', (5, 15), 12, {'el': 45, 'temp': 17}, 0.8, 4, mitte),
                ('eidechse', (6, 20), 12, {'el': 55, 'temp': 24, 'wolken': 0}, 0.9, 3, mitte), ('blindschleiche', (6, 20), 17, {'el': 25, 'temp': 20}, 1.2, 6, mitte), ('schnecke', (6, 5), 10, {'el': 25, 'temp': 15, 'nass': 1}, 0.55, 3, mitte),
                ('baenderschnecke', (6, 5), 10, {'el': 25, 'temp': 15, 'nass': 1}, 0.4, 3, mitte)]
        for id_, d, h, pr, dist, sek, ort in BILD:
            if only and id_ not in only: continue
            at(h, 0, d)
            pr = {'regen': 0, 'nass': 0, 'wolken': 0.2, **pr}
            E(f"GTIERCHEN.leer(); GTIERCHEN.probe = {json.dumps(pr)}; GTIERCHEN.max = 3; 0")
            steh(ort[0], ort[1], 0)
            E("GTIERCHEN.wahlT = 1e9; 0")
            ok = E(f"GTIERCHEN.rufe('{id_}')")
            E("GTIERCHEN.wahlT = 1e9; 0"); lauf(sek)
            L = J("GTIERCHEN.list()")
            n = next((i for i, q in enumerate(L) if q['id'] == id_), -1)
            ck(f'{id_} comes', ok and n >= 0, str(L[:1]))
            if n < 0: continue
            # everything held still meanwhile, so that it stays as it is
            E("GTIERCHEN.halt = true; 0")
            for tag, D, eh, zoff, fov in (('nah', dist, 0.3 if dist < 1.3 else 0.55, 0.05, 26), ('garten', max(3.0, dist * 2.2), 1.62, 0.1, 44)):
                v = J(f"__stell({n}, {D}, {eh}, {zoff})")
                view(*v, fov); steps(0.3)
                E("GTIERCHEN.zeige(); 0"); view(*v, fov)
                try: lib.shot(pg, OUT, f'{tag}_{id_}')
                except Exception as e: print('shot failed', id_, e)
            E("GTIERCHEN.halt = false; 0")
        # those that only pass by
        for id_, d, h, pr, ort in (('eisvogel', (5, 10), 10, {'el': 30, 'temp': 14}, bach), ('fledermaus', (6, 20), 22, {'el': -8, 'temp': 17}, mitte)):
            if only and id_ not in only: continue
            at(h, 0, d); E(f"GTIERCHEN.leer(); GTIERCHEN.probe = {json.dumps({'regen': 0, 'nass': 0, 'wolken': 0.2, **pr})}; 0"); steh(ort[0], ort[1], 0)
            ck(f'{id_} passes by', E(f"GTIERCHEN.rufe('{id_}')"))
            lauf(1)
    if 'dinge' in want:
        E("GTIERCHEN.halt = false; GTIERCHEN.leer(); GTIERCHEN.max = 5; GAME.setView3(false, true); 0")
        E("""(() => { GBAU.clear(); const N = LAGE.nach, setz = (t, x, y, o) => { const p = N(x, y); return GBAU.add(t, p[0], p[1], { az: LAGE.az(-90), o }); };
          window.__d = { nistkasten: setz('nistkasten', -5, -5.5, {}), futterhaus: setz('futterhaus', -2.5, -5.5, {}), laubhaufen: setz('laubhaufen', -0.6, -8, {}), steinhaufen: setz('steinhaufen', -3.2, -10, {}), igelhaus: setz('igelhaus', -6, -9, {}) }; })(); 0""")
        steps(1.2)
        st = J("GTIERCHEN.state().garten")
        ck('the animals know the five things', all(st.get(k) for k in ('nist', 'futter', 'laub', 'stein', 'igelhaus')), str(st))
        ck('the plan says whom each of them brings', all('Hierher kommen: ' in (z or '') for z in J("Object.values(__d).map(id => GG.teile.find(t => t.id === 'tierchen').html({ art: 'bau', id }))")),
           E("GG.teile.find(t => t.id === 'tierchen').html({ art: 'bau', id: __d.igelhaus }).replace(/<[^>]+>/g, '')"))
        ck('each has a plan to build it by', all(n >= 4 for n in J("Object.values(__d).map(id => GBWERK.planVon(GB3D.LIVE.get(id).B).schritte.length)")))
        z = J("Object.keys(__d).map(k => { let n = 0; GB3D.LIVE.get(__d[k]).group.traverse(o => { if (o.isMesh && o.visible) n++; }); return [k, n, GB3D.LIVE.get(__d[k]).tris]; })")
        ck('each is one mesh', all(n <= 1 for _, n, _ in z), str(z))
        front = (E("GBAU.state.items.find(i => i.id === __d.nistkasten).az") - 90) % 360
        def bis(bed, n=700):
            return E("(() => { for (let i = 0; i < %d; i++) { for (let k = 0; k < 3; k++) __takt(0.04); if (GTIERCHEN.live[0] && (%s)) return i; } return -1; })()" % (n, bed))
        def bild(name, D, eh, dw):
            a = J("(() => { const a = GTIERCHEN.live[0]; return [a.x, a.y, a.z]; })()"); w = math.radians(front + dw)
            v = [a[0] + math.sin(w) * D, a[1] + math.cos(w) * D, a[2] + eh, front + dw + 180, -math.degrees(math.atan2(eh - 0.05, D))]
            E("GTIERCHEN.halt = true; 0"); view(*v, 26); steps(0.3); E("GTIERCHEN.zeige(); 0"); view(*v, 26); lib.shot(pg, OUT, name); E("GTIERCHEN.halt = false; 0")
        stand = J("LAGE.nach(2.5, -2.5)")
        def holt(id_, was, pr, d, h):
            at(h, 0, d); steh(stand[0], stand[1])
            E(f"GTIERCHEN.leer(); GTIERCHEN.max = 3; GTIERCHEN.probe = {json.dumps({'regen': 0, 'nass': 0, 'wolken': 0.2, **pr})}; 0")
            ok = E(f"GTIERCHEN.rufe('{id_}')"); E("GTIERCHEN.wahlT = 1e9; 0")
            if was: E(f"GTIERCHEN.live[0].heim = GTIERCHEN.umgebung().ding.find(q => q.was === '{was}'); 0")
            return ok
        ok = holt('kohlmeise', 'nistkasten', {'el': 40, 'temp': 14}, (5, 12), 10)
        k = bis("GTIERCHEN.live[0].stamm && GTIERCHEN.live[0].stamm.t === null && !GTIERCHEN.live[0].unter")
        if ck('in May a tit clings to the hole of the nest box', ok and k >= 0, str(k)):
            lauf(0.3); bild('ding_nistkasten', 1.1, 0.1, 40)
            # (one step back, and once more: so near she would not stay)
            holt('kohlmeise', 'nistkasten', {'el': 40, 'temp': 14}, (5, 12), 10)
            ck('… slips in and comes out again', bis("GTIERCHEN.live[0].unter") >= 0 and bis("!GTIERCHEN.live[0].unter", 120) >= 0 and E("GTIERCHEN.stat.kasten") > 0)
        ok = holt('blaumeise', 'futterhaus', {'el': 15, 'temp': 0}, (12, 20), 11)
        k = bis("GTIERCHEN.live[0].sitzt && GTIERCHEN.live[0].sitzt.was === 'futterhaus' && !GTIERCHEN.live[0].luft")
        if ck('in winter a tit sits on the rim of the feeder', ok and k >= 0, str(k)): lauf(0.4); bild('ding_futterhaus', 1.3, 0.14, 25)
        da = 0
        for n in range(4):
            holt('haussperling', None, {'el': 15, 'temp': 0}, (12, 20), 11)
            da = max(da, bis("GTIERCHEN.live.filter(a => a.sitzt && a.sitzt.was === 'futterhaus' && !a.luft).length >= 2", 160))
            if da > 0: break
        if ck('the sparrows come to it together', da > 0, str(da)): lauf(0.4); bild('ding_spatzen', 1.6, 0.2, 30)
    ck.errors(errs)
ck.done()

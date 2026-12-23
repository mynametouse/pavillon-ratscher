# feat/garten-innen: the planned buildings furnished with real things and used (gbau/gb_innen.js, gg/gg_innen.js, gg/gg_nutzen.js).
# Nothing at the start; an arbour: its set stands as things of the library in the building's own group (no baked boxes), at the
# places of the list; the walker stops at the table (colliders); sitting on a chair with E, standing up; at night the ceiling lamp comes
# on by itself, the shared garden light goes to it, the switch by the door with E; a sauna: bucket, head rests, thermometer, sitting
# and lying on the benches; other size, moved, removed, undone – the things follow; a second building adds no shader program; after
# „Beenden“ the things stay and can be used in the open world. Pictures in out/garten_innen/ (3D *.jpg; page pictures *.png, optional).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9079 --serve garten_innen
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_innen')
ck = lib.Checks('garten_innen')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def warte(cond, s=90):
        """step the world until cond (a JS expression) holds – models load in the background"""
        t0 = time.time()
        while time.time() - t0 < s:
            steps(2)
            if E(f"!!({cond})"):
                return True
            time.sleep(0.4)
        return False

    # building frame → site, and the walker put there looking along yaw (compass, site)
    E("""window.GI = {
      it: id => GBAU.state.items.find(q => q.id === id),
      L: id => GB3D.LIVE.get(id),
      site(id, x, y) { const L = GB3D.LIVE.get(id); return GB3D.toSite(L.r, x, y); },
      lok(id, x, y) { const r = GB3D.LIVE.get(id).r, dx = x - r.cx, dy = y - r.cy; return [dx * r.c + dy * r.s, -dx * r.s + dy * r.c]; },
      stell(id, x, y, yawLocal, pitch) { const L = GB3D.LIVE.get(id), p = GB3D.toSite(L.r, x, y), P = GAME.P; GBAU.view('walk'); P.x = p[0]; P.y = p[1];
        P.feet = L.gz + L.B.innen.raum.zf; P.yaw = (((yawLocal + L.it.az - 90) % 360) + 360) % 360; P.body = P.yaw; P.pitch = pitch || -6; P.vz = 0; GAME.setView3 && GAME.setView3(false); },
      best: () => (PLAY.best ? PLAY.best.label() : null),
      progs: () => (GAME.R.info.programs || []).length,
      acts: id => KERN.acts().filter(a => a.id && a.id.startsWith('gginnen:' + id + ':')).length,
    }""")

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        st = J("""({ api: ['vorschlag', 'pruefe', 'nutzen', 'stelle'].every(k => typeof GBINNEN[k] === 'function'), hook: !!(GBBAU.EXT && GBBAU.EXT.innen),
          gebaut: GGINNEN.S.gebaut, eigen: GGINNEN.S.eigen, acts: KERN.acts().filter(a => a.id && a.id.startsWith('gginnen:') && a.id !== 'gginnen:waehle').length, waehle: !!KERN.acts().find(a => a.id === 'gginnen:waehle' && !a.label()), lamps: GGNUTZEN.LAMPEN.size,
          groups: (() => { let n = 0; GAME.scene.traverse(o => { if (o.name && o.name.startsWith('gginnen:')) n++; }); return n; })(), ticks: KERN.ticks().filter(t => t.startsWith('gg/gg_innen') || t.startsWith('gg/gg_nutzen')) })""")
        ck('nothing at the start: no things made, no actions, no lamps; the module is hooked into the construction',
           st['api'] and st['hook'] and st['gebaut'] == 0 and st['eigen'] == 0 and st['acts'] == 0 and st['lamps'] == 0 and st['groups'] == 0, json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        p0 = E("GI.progs()")
        # ---- an arbour with its own set
        a = E("GBAU.add('laube', -6, -24, { az: 180 })")
        E(f"GBAU.select({a})")
        ok = warte(f"(() => {{ const i = GGINNEN.info({a}); return i && i.n > 0 && i.da === i.n && i.wait === 0; }})()")
        inf = J(f"GGINNEN.info({a})")
        lst = J(f"GI.L({a}).B.innen")
        p1 = E("GI.progs()")
        print('arbour', json.dumps(inf), 'set', json.dumps(lst['liste']), 'programs', p0, p1, flush=True)
        ck('the arbour\'s set stands as things of the library: every thing of the list loaded, in the building\'s own group',
           ok and inf['n'] == len(lst['liste']) >= 5 and inf['inGruppe'] and inf['sichtbar'] and lst['satz'] == 'gemuetlich', json.dumps(inf))
        base = J(f"""(() => {{ const L = GI.L({a}), ms = L.B.parts.map(p => p.m); return {{ tasse: ms.includes('tasse'), lampe: ms.includes('lampe'), teppich: ms.includes('teppich'), kiste: ms.includes('kiste'), stoff: ms.includes('stoff'), cols: L.B.cols.length }}; }})()""")
        ck('no baked loose pieces any more (cups, lantern, rug, boxes), the built-ins stay (coat rail with the jacket)',
           not base['tasse'] and not base['lampe'] and not base['teppich'] and not base['kiste'] and base['stoff'], json.dumps(base))
        # every thing where the list says: its world position against the building frame
        pos = J(f"""(() => {{ const L = GI.L({a}), zf = L.B.innen.raum.zf, out = []; for (const t of GGINNEN.dinge({a})) {{ if (!t.g) continue; const w = new THREE.Vector3(); t.g.getWorldPosition(w);
            const p = GB3D.toSite(L.r, t.e.x, t.e.y), d = GBINNEN.ding(t.e.d), z = L.gz + zf + (t.e.z || 0);
            out.push({{ d: t.e.d, dx: +(w.x - p[0]).toFixed(3), dy: +(-w.z - p[1]).toFixed(3), dz: +(w.y - z).toFixed(3) }}); }} return out; }})()""")
        ck('every thing stands at its place of the list (site position and height within 2 cm)',
           len(pos) == inf['n'] and all(abs(q['dx']) < 0.02 and abs(q['dy']) < 0.02 and abs(q['dz']) < 0.02 for q in pos), json.dumps(pos))
        ck('a furnished arbour costs at most about 25 000 triangles more', inf['tris'] <= 26000, f"{inf['tris']} triangles, {inf['meshes']} meshes")
        # pictures: inside from the door, looking in
        R = J(f"GI.L({a}).B.innen.raum")
        E(f"GI.stell({a}, 0.25, {R['hd']} - 0.25, 180, -14)")
        steps(6)
        lib.shot(pg, OUT, 'a1_laube_innen')
        E(f"GI.stell({a}, -{R['hw']} + 0.35, {R['hd']} - 0.35, 140, -16)")
        steps(4)
        lib.shot(pg, OUT, 'a2_laube_ecke')
        # ---- the walker stops at the table (colliders from the list)
        tisch = [e for e in lst['liste'] if e['d'].startswith('tisch') or e['d'] == 'beistelltisch']
        ck('the set has a table', len(tisch) == 1, json.dumps(lst['liste']))
        t = tisch[0]
        tf = J(f"GBINNEN.huelle({json.dumps(t)}, GI.L({a}).B.innen.raum)")
        x0 = (tf[0] + tf[1]) / 2
        E(f"GI.stell({a}, {x0}, {R['hd']} - 0.3, 180, -10)")
        steps(2)
        E("GAME.step(3.0, 1)")
        stop = J(f"GI.lok({a}, GAME.P.x, GAME.P.y)")
        print('walked to', stop, 'table front', tf[3], flush=True)
        ck('walking at the table: the walker stops in front of it', stop[1] > tf[3] + 0.05 and stop[1] < R['hd'], f'local y {stop[1]:.2f}, table front {tf[3]:.2f}')
        # ---- sitting on a chair with E
        stuhl = [i for i, e in enumerate(lst['liste']) if e['d'] in ('holzstuhl', 'hocker')]
        ck('the set has a chair', bool(stuhl), json.dumps(lst['liste']))
        n = J(f"GBINNEN.nutzenR(GI.L({a}).B.innen.raum, GI.L({a}).B.innen.liste).find(q => q.i === {stuhl[0]} && q.art === 'sitzen')")
        yaw_front = n['yaw']
        fx, fy = math.sin(math.radians(yaw_front)), math.cos(math.radians(yaw_front))
        E(f"GI.stell({a}, {n['x']} + {fx} * 0.75, {n['y']} + {fy} * 0.75, {(yaw_front + 180) % 360}, -20)")
        steps(3)
        lbl = E("GI.best()")
        pg.keyboard.press('e')
        steps(14)
        se = J("PLAY.seat ? { kind: PLAY.seat.kind, eye: PLAY.seat.eye, x: PLAY.seat.x, y: PLAY.seat.y, yaw: PLAY.seat.yaw } : null")
        Ls = J(f"{{ gz: GI.L({a}).gz, zf: GI.L({a}).B.innen.raum.zf }}")
        lib.shot(pg, OUT, 'a3_sitzt')
        cam = J("[GAME.cam.position.x, -GAME.cam.position.z, GAME.cam.position.y]")
        ck('E on a chair: one sits down – the eyes at the seat\'s height, looking out from the chair',
           lbl and lbl.startswith('Hinsetzen') and se and se['kind'] == 'sit' and abs(se['eye'] - (Ls['gz'] + Ls['zf'] + n['eye'])) < 0.02
           and abs(cam[2] - se['eye']) < 0.1, f'label {lbl} seat {json.dumps(se)} cam {cam}')
        E("GAME.step(0.3, 1)")
        steps(8)
        ck('walking stands up again', not E("!!PLAY.seat"), '')
        # ---- night: the ceiling lamp by itself, the shared light goes to it; the switch by the door
        lamp = [i for i, e in enumerate(lst['liste']) if e['d'] == 'haengelampe']
        ck('the set has a ceiling lamp', bool(lamp), '')
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 22 * 60; DN.update(true)")
        lib.settle_light(pg)
        E(f"GI.stell({a}, 0.1, {R['hd']} - 0.5, 180, -8)")
        steps(10)
        li = J(f"""(() => {{ const ls = GGNUTZEN.lampen({a}), k = ls.length ? ls[0].key : null, l = GARTEN.light, w = [l.position.x, -l.position.z, l.position.y], loc = GI.lok({a}, w[0], w[1]);
          return {{ ls, cur: GARTEN.cur(), k, inten: +l.intensity.toFixed(2), loc, z: w[2], gz: GI.L({a}).gz, nacht: GGNUTZEN.nacht() }}; }})()""")
        lib.shot(pg, OUT, 'a4_nacht_licht')
        E(f"GI.stell({a}, -0.6, {R['hd']} - 0.6, 150, -12)")
        steps(3)
        lib.shot(pg, OUT, 'a5_nacht_tisch')
        ck('at night the ceiling lamp comes on by itself; the garden\'s one light goes to it, inside the arbour',
           li['nacht'] and li['ls'] and li['ls'][0]['an'] and li['cur'] == li['k'] and li['inten'] > 0.5 and abs(li['loc'][0]) < R['hw'] and abs(li['loc'][1]) < R['hd'], json.dumps(li))
        sw = J(f"GBINNEN.nutzenR(GI.L({a}).B.innen.raum, GI.L({a}).B.innen.liste).find(q => q.art === 'licht' && q.schalter).schalter")
        E(f"GI.stell({a}, {sw[0]} - 0.15, {sw[1]} - 0.55, 0, -10)")
        steps(3)
        l1 = E("GI.best()")
        pg.keyboard.press('e')
        steps(4)
        off = J(f"{{ an: GGNUTZEN.lampen({a})[0].an, cur: GARTEN.cur(), best: GI.best() }}")
        lib.shot(pg, OUT, 'a6_licht_aus')
        pg.keyboard.press('e')
        steps(4)
        on2 = J(f"GGNUTZEN.lampen({a})[0].an")
        ck('the switch by the door: „Licht aus“ with E, then on again', l1 == 'Licht aus' and not off['an'] and off['cur'] != li['k'] and off['best'] == 'Licht an' and on2,
           f'{l1} {json.dumps(off)} {on2}')
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        lib.settle_light(pg)
        # ---- a sauna: its things, sitting and lying on the benches
        s = E("GBAU.add('sauna', 8, -29, { az: 270 })")
        E(f"GBAU.select({s})")
        ok = warte(f"(() => {{ const i = GGINNEN.info({s}); return i && i.n > 0 && i.da === i.n && i.wait === 0; }})()")
        si = J(f"GGINNEN.info({s})")
        RS = J(f"GI.L({s}).B.innen.raum")
        print('sauna', json.dumps(si), flush=True)
        ck('the sauna: bucket with ladle on the lower bench, lamp, thermometer and sand glass on the wall, head rests – loaded; no baked ladle',
           ok and all(d in si['dinge'] for d in ('saunakuebel', 'saunalampe', 'kopfstuetze', 'klimamesser', 'sanduhr')) and not E(f"GI.L({s}).B.parts.some(p => p.m === 'stiel')"), json.dumps(si))
        E(f"GI.stell({s}, 0, {RS['hd']} - 0.3, 180, -18)")
        steps(5)
        lib.shot(pg, OUT, 'b1_sauna_innen')
        # sitting on the lower bench with E: in front of it, looking at it
        B = RS['baenke']
        E(f"GI.stell({s}, {(B['x0'] + B['x1']) / 2 * 0} + {-0.6 if RS['ofen']['x'] > 0 else 0.6}, {B['u0'] + B['ud'] + B['ld'] + 0.45}, 180, -25)")
        steps(3)
        l2 = E("GI.best()")
        pg.keyboard.press('e')
        steps(14)
        s2 = J("PLAY.seat ? { kind: PLAY.seat.kind, eye: PLAY.seat.eye } : null")
        lib.shot(pg, OUT, 'b2_sauna_sitzt')
        E("GAME.step(0.3, 1)")
        steps(6)
        # lying on the upper bench (its own action – several are near one another on the benches)
        lie = J(f"""(() => {{ const a = KERN.acts().find(q => q.id && q.id.startsWith('gginnen:{s}:') && /hinlegen/.test(q.label() || '')); if (!a) return null; PLAY.run(a); return a.label === undefined ? null : 1; }})()""")
        steps(14)
        s3 = J("PLAY.seat ? { kind: PLAY.seat.kind, eye: PLAY.seat.eye, prim: PLAY.seat.primaryLabel ? PLAY.seat.primaryLabel() : null } : null")
        lib.shot(pg, OUT, 'b3_sauna_liegt')
        G = J(f"GI.L({s}).gz")
        ck('the sauna benches: E sits down on the lower one, „Oben hinlegen“ lies on the upper one',
           l2 and 'hinsetzen' in l2.lower() and s2 and s2['kind'] == 'sit' and abs(s2['eye'] - (G + RS['zf'] + B['zu'] + 0.8)) < 0.05
           and lie and s3 and s3['kind'] == 'lie' and abs(s3['eye'] - (G + RS['zf'] + B['zo'] + 0.28)) < 0.05, f'{l2} {json.dumps(s2)} {json.dumps(s3)}')
        E("GAME.step(0.3, 1)")
        steps(6)
        # ---- a second arbour: no new shader program
        p2 = E("GI.progs()")
        a2 = E("GBAU.add('laube', 4, -30, { az: 180 })")
        E(f"GBAU.select({a2})")
        ok2 = warte(f"(() => {{ const i = GGINNEN.info({a2}); return i && i.n > 0 && i.da === i.n; }})()")
        E(f"GI.stell({a2}, 0.25, GI.L({a2}).B.innen.raum.hd - 0.25, 180, -14)")
        steps(6)
        lib.shot(pg, OUT, 'c1_zweite_laube')
        p3 = E("GI.progs()")
        print('programs', p0, p1, p2, p3, flush=True)
        ck('a second furnished building adds no shader program', ok2 and p3 == p2, f'{p0} → {p1} (first arbour) → {p2} → {p3}')
        okgl, gl = lib.check_gl(pg, 16)
        ck('no broken shader, 16 textures per shader kept', okgl, json.dumps(gl)[:300])
        # ---- other size, moved, removed, undone: the things follow
        E(f"GBAU.setOpt({a}, 'w', 4.0); GBAU.setOpt({a}, 'd', 3.0)")
        steps(10)
        w4 = J(f"{{ i: GGINNEN.info({a}), n: GI.L({a}).B.innen.liste.length, hw: GI.L({a}).B.innen.raum.hw }}")
        ck('a bigger arbour: built anew, its set laid out for the new size, the things taken over by the new building',
           w4['i'] and w4['i']['inGruppe'] and w4['n'] >= inf['n'] and abs(w4['hw'] - (2.0 - 0.09)) < 0.01, json.dumps(w4))
        E(f"GBAU.setOpt({a}, 'x', -5)")
        steps(10)
        mv = J(f"""(() => {{ const t = GGINNEN.dinge({a}).find(q => q.g), w = new THREE.Vector3(); t.g.getWorldPosition(w); const p = GB3D.toSite(GI.L({a}).r, t.e.x, t.e.y); return [+(w.x - p[0]).toFixed(3), +(-w.z - p[1]).toFixed(3)]; }})()""")
        ck('moved: the things move along', abs(mv[0]) < 0.02 and abs(mv[1]) < 0.02, json.dumps(mv))
        nl = E("GGNUTZEN.LAMPEN.size")
        E(f"GBAU.remove({a})")
        steps(10)
        gone = J(f"{{ info: GGINNEN.info({a}), acts: GI.acts({a}), lamps: GGNUTZEN.lampen({a}).length, glamps: GARTEN.lamps.filter(l => l.key.startsWith('gginnen:{a}:')).length, n: GGNUTZEN.LAMPEN.size }}")
        ck('removed: its things, actions and lamps are gone', gone['info'] is None and gone['acts'] == 0 and gone['lamps'] == 0 and gone['glamps'] == 0 and gone['n'] < nl, json.dumps(gone))
        E("GBAU.undo()")
        steps(4)
        E(f"GBAU.select({a})")
        back = warte(f"(() => {{ const i = GGINNEN.info({a}); return i && i.n > 0 && i.da === i.n; }})()")
        ck('undone: the arbour and its things are back', back and E(f"GI.acts({a})") > 0, '')
        # ---- the list as an option: one chair less, one undo step
        L0 = J(f"GI.L({a}).B.innen.liste")
        L1 = [e for e in L0 if e['d'] not in ('holzstuhl', 'hocker')]
        E(f"GBAU.setOpt({a}, 'moebel', {json.dumps(L1)})")
        steps(10)
        e1 = J(f"{{ n: GGINNEN.info({a}).n, satz: GI.L({a}).B.innen.satz, eigen: GI.L({a}).B.innen.eigen, o: GI.it({a}).o.moebel.length }}")
        E("GBAU.undo()")
        steps(10)
        e2 = J(f"{{ n: GGINNEN.info({a}).n, satz: GI.L({a}).B.innen.satz }}")
        ck('a list of its own in the options: the things follow; one undo brings the set back',
           e1['eigen'] and e1['satz'] == 'eigen' and e1['o'] == len(L1) and e1['n'] == len(L1) and e2['satz'] == 'gemuetlich' and e2['n'] == len(L0), json.dumps([e1, e2]))
        # ---- after „Beenden“: the things stay and can be used in the open world
        E("GBAU.exit()")
        steps(8)
        lst = J(f"GI.L({a}).B.innen")
        n = J(f"GBINNEN.nutzenR(GI.L({a}).B.innen.raum, GI.L({a}).B.innen.liste).find(q => q.art === 'sitzen' && q.d && q.d !== 'bank')")
        if n:
            fx, fy = math.sin(math.radians(n['yaw'])), math.cos(math.radians(n['yaw']))
            E(f"GI.stell({a}, {n['x']} + {fx} * 0.75, {n['y']} + {fy} * 0.75, {(n['yaw'] + 180) % 360}, -20); GBAU.on || (GAME.P.mode = 'walk')")
        steps(3)
        l3 = E("GI.best()")
        pg.keyboard.press('e')
        steps(12)
        out = J(f"{{ on: GBAU.on, info: GGINNEN.info({a}), seat: PLAY.seat ? PLAY.seat.kind : null }}")
        lib.shot(pg, OUT, 'd1_draussen_sitzt')
        ck('after „Beenden“ the things stay in the garden and E sits down there too',
           not out['on'] and out['info'] and out['info']['n'] > 0 and l3 and l3.startswith('Hinsetzen') and out['seat'] == 'sit', f'{l3} {json.dumps(out)}')
        E("GAME.step(0.3, 1)")
        steps(4)
        print('COST', json.dumps({'arbour': inf, 'sauna': si, 'S': J("GGINNEN.S"), 'nutzen': J("GGNUTZEN.S"), 'programs': [p0, p1, p2, p3]}), flush=True)
        json.dump({'arbour': inf, 'sauna': si, 'programs': [p0, p1, p2, p3]}, open(os.path.join(OUT, 'ergebnis.json'), 'w'), indent=1)
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('test ran through', False, str(e)[:300])
    ck.errors(errs)
ck.done()

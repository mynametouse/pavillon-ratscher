# natur-innen: ready rooms in the planned buildings (gbau/gb_innen_saetze.js, gb_innen_raum.js; gg/gg_dinge_innen*.js, gg_innen_raum.js, gg_innen_buendel.js).
# A click on „Leseecke“ furnishes the arbour and finishes its walls, ceiling and floor; „Anders einrichten“ makes another room of it; the walls' swatches; the
# things merged per material while nobody furnishes, single again while one does; hidden from behind a closed wall; daylight inside by day from the one
# shared lamp; sitting with E; the stove. Pictures of every room by day and in the evening: out/natur_innen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9221 --serve natur_innen            (natur_innen:kurz without the round of pictures)
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
KURZ = 'kurz' in ' '.join(sys.argv[2:])
OUT = lib.out('natur_innen')
ck = lib.Checks('natur_innen')
A = dict(w=4, d=3.4)
RAEUME = [('laube', dict(A, einr=e), v) for e in ('leseecke', 'gaestebett', 'atelier', 'kinderbude', 'winterabend') for v in (0,)]
RAEUME += [('pulthaus', dict(w=4, d=3.2, einr='kueche'), 0), ('kubus', dict(w=3.6, d=3.4, einr='werkraum'), 0), ('laube', dict(A, einr='leseecke-2'), 0),
           ('orangerie', dict(einr='wintergarten'), 0), ('orangerie', dict(einr='fruehstueck'), 0), ('gewaechshaus', dict(w=3.2, d=4, einr='anzucht'), 0),
           ('sauna', dict(w=3, d=2.6, einr='ruhe'), 0), ('schuppen', dict(w=3, d=2.2, einr='werkstatt'), 0)]

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1100, 700, errs, tier='mittel')
    lib.boot(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def warte(cond, s=60):
        t0 = time.time()
        while time.time() - t0 < s:
            steps(2)
            if E(f"!!({cond})"):
                return True
            time.sleep(0.3)
        return False

    def zeit(h):
        E(f"if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h} * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)

    da = lambda i: f"(() => {{ const q = GGINNEN.info({i}); return q && q.da === q.n && !q.wait; }})()"
    E("""window.NI = {
      L: id => GB3D.LIVE.get(id), it: id => GBAU.state.items.find(q => q.id === id),
      stell(id, u, v, yaw, pitch, aus) { const L = GB3D.LIVE.get(id), R = L.B.innen.raum, p = GB3D.toSite(L.r, R.hw * u, R.hd * v), P = GAME.P; GBAU.view('walk'); P.x = p[0]; P.y = p[1];
        P.feet = aus ? KERN.ground(p[0], p[1]) : L.gz + R.zf; P.yaw = (((yaw + L.it.az - 90) % 360) + 360) % 360; P.body = P.yaw; P.pitch = pitch || -8; P.vz = 0; GAME.setView3 && GAME.setView3(false); },
      mats: id => [...new Set(GB3D.LIVE.get(id).B.parts.map(p => p.m))].filter(m => /^i[wbcl]_/.test(m)),
      calls(id) { const E = GGINNEN.ALL.get(id); let n = 0; E.group.traverseVisible(m => { if (m.isMesh) n++; }); return n; },
      einzeln(id) { const E = GGINNEN.ALL.get(id); let n = 0; for (const t of E.things) if (t.g) t.g.traverse(m => { if (m.isMesh && !m.userData.flamme) n++; }); return n; },
      best: () => (PLAY.best ? PLAY.best.label() : null),
    }""")
    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        zeit(13)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1)
        steps(4)
        a = E(f"GBAU.add('laube', -6, -24, {{ az: 180, o: {json.dumps(A)} }})")
        E(f"GBAU.select({a}); GG.waehle && GG.waehle('bau', {a})")
        warte(da(a))
        ck('as before without a choice: no finish inside', J(f"NI.mats({a})") == [], '')
        # ---- the click on a room in the properties
        E(f"GGEINR.start({a})")
        steps(4)
        knopf = E("""(() => { const q = document.querySelector('[data-ri="raum"][data-v="leseecke"]'); if (!q) return 0; q.click(); return 1; })()""")
        warte(da(a))
        st = J(f"{{ einr: NI.it({a}).o.einr, satz: NI.L({a}).B.innen.satz, n: NI.L({a}).B.innen.liste.length, m: NI.mats({a}) }}")
        ck('„Leseecke“ in the properties: furnished, white boards, oiled floor', knopf and st['einr'] == 'leseecke' and st['n'] >= 12 and 'iw_weiss' in st['m'] and 'ib_geoelt' in st['m'], json.dumps(st))
        einz = E(f"NI.calls({a})")
        ck('while one furnishes the things are drawn one by one', not E(f"!!GGINNEN.ALL.get({a}).buendel"), str(einz))
        E("""(() => { const q = document.querySelector('[data-ri="anders"]'); q && q.click(); })()""")
        warte(da(a))
        s2 = J(f"{{ einr: NI.it({a}).o.einr, l: NI.L({a}).B.innen.liste.map(e => e.d + e.x) }}")
        ck('„Anders einrichten“: the next variant, another room', s2['einr'] == 'leseecke-2', json.dumps(s2)[:200])
        E("""(() => { const q = document.querySelector('[data-ri="iw"][data-v="lehm"]'); q && q.click(); })()""")
        steps(6)
        ck('a swatch changes the walls, the furniture stays', 'iw_lehm' in J(f"NI.mats({a})") and J(f"NI.L({a}).B.innen.liste.length") == len(s2['l']), json.dumps(J(f"NI.mats({a})")))
        E("GBAU.undo()")
        steps(4)
        ck('one undo brings the walls back', 'iw_weiss' in J(f"NI.mats({a})"), '')
        E("GGEINR.stop()")
        # ---- drawn together
        E(f"NI.stell({a}, 0.5, 0.8, 200, -12)")
        warte(da(a))
        ok = warte(f"!!GGINNEN.ALL.get({a}).buendel", 20)
        c1, c0 = E(f"NI.calls({a})"), E(f"NI.einzeln({a})")
        inf = J(f"GGINNEN.info({a})")
        print('merged', c1, 'instead of', c0, 'triangles', inf['tris'], J("GGINNENBUENDEL.S"), flush=True)
        ck('inside: one mesh per material instead of one per thing and material', ok and c1 <= 36 and c1 < c0, f'{c1} of {c0}')
        ck('a ready room has at most 90 000 triangles', inf['tris'] <= 90000, str(inf['tris']))
        warte("GARTEN.cur() === 'gginnen-tag'", 15)  # (it looks every third of a second who stands where)
        tag = J("[GARTEN.cur(), GARTEN.light.intensity]")
        ck('by day the shared lamp stands in for the daylight thrown back in the room', tag[0] == 'gginnen-tag' and tag[1] > 1, json.dumps(tag))
        # ---- from behind nothing of it is drawn (this arbour has no window in its back wall)
        fen = J(f"NI.L({a}).B.innen.raum.fenster.map(f => f.wand)")
        E(f"NI.stell({a}, 0, -3.2, 0, -5, 1)")
        steps(12)
        ck('from behind the closed wall nothing inside is drawn', 'h' in fen or not E(f"GGINNEN.ALL.get({a}).group.visible"), json.dumps(fen))
        E(f"NI.stell({a}, 0, 3.2, 180, -5, 1)")
        steps(12)
        ck('from the front one looks in', E(f"GGINNEN.ALL.get({a}).group.visible"), '')
        # ---- sitting down
        n = J(f"GBINNEN.nutzenR(NI.L({a}).B.innen.raum, NI.L({a}).B.innen.liste).find(q => q.art === 'sitzen')")
        act = E(f"(() => {{ NI.stell({a}, 0, 0.5, 180, -20); const q = KERN.acts().find(z => z.id === 'gginnen:{a}:' + GBINNEN.nutzenR(NI.L({a}).B.innen.raum, NI.L({a}).B.innen.liste).findIndex(q => q.art === 'sitzen')); if (!q) return 0; q.run(); return 1; }})()")
        steps(10)
        ck('one sits down in the room', act and E("!!PLAY.seat"), json.dumps(n))
        lib.shot(pg, OUT, 'sitzt')
        E("GAME.step(0.3, 1)")
        steps(6)
        # ---- a small thing to do: the page of the book on the table
        E(f"(() => {{ const t = NI.L({a}).B.innen.liste.find(e => e.d === 'lesezeug'), R = NI.L({a}).B.innen.raum; NI.stell({a}, (t.x + (t.x > 0 ? -0.75 : 0.75)) / R.hw, (t.y + 0.55) / R.hd, 180, -25); }})()")
        time.sleep(0.4)
        steps(6)
        l = E("KERN.acts().find(q => q.id === 'gginnen:tun').label()")
        E("KERN.acts().find(q => q.id === 'gginnen:tun').run()")
        ck('something to do with the things: reading, the cat, a record …', bool(l) and E("GGINNENTUN.S.getan") == 1, str(l))
        E(f"GBAU.remove({a})")
        steps(4)
        # ---- every room
        kosten = {}
        if not KURZ:
            for typ, o, _ in RAEUME:
                i = E(f"GBAU.add('{typ}', -6, -24, {{ az: 180, o: {json.dumps(o)} }})")
                E(f"NI.stell({i}, 0.45, 0.82, 200, -12)")
                name = f"{typ}_{o['einr']}"
                gut = warte(da(i))
                steps(10)
                q = J(f"GGINNEN.info({i})")
                kosten[name] = dict(n=q['n'], tris=q['tris'], calls=E(f"NI.calls({i})"))
                ck(f'{name}: everything loaded', gut and q['n'] >= 2, json.dumps(q['dinge']))
                lib.shot(pg, OUT, name)
                E(f"NI.stell({i}, -0.6, -0.55, 40, -12)")
                steps(6)
                lib.shot(pg, OUT, name + '_zurueck')
                if o['einr'] in ('winterabend', 'leseecke', 'wintergarten', 'ruhe'):
                    zeit(22)
                    E(f"for (const [k, z] of GGFEUER.Q) if (z.id === {i}) {{ GGFEUER.einlegen(k); GGFEUER.anzuenden(k); }}")
                    E(f"for (const l of GGNUTZEN.lampen({i})) if (!l.an) GGNUTZEN.schalte(l.key, true)")
                    E(f"NI.stell({i}, 0.45, 0.82, 200, -12)")
                    steps(12)
                    lib.shot(pg, OUT, name + '_abend')
                    zeit(13)
                E(f"GBAU.remove({i})")
                steps(3)
            print('COST', json.dumps(kosten), flush=True)
            json.dump(kosten, open(os.path.join(OUT, 'kosten.json'), 'w'), indent=1)
        okgl, gl = lib.check_gl(pg, 16)
        ck('no broken shader, 16 textures per shader kept', okgl, json.dumps(gl)[:300])
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('test ran through', False, str(e)[:300])
    ck.errors(errs)
ck.done()

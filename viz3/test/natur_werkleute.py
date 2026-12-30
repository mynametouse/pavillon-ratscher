# V65, the people in the workshop (30.12.2026): goggles, ear defenders and mask at every loud machine, on and off at their board; the trolley loaded and unloaded by hand; they come in at the
# beginning and go home at the end; nothing stands before the eye. Falko, 26.12.2026: „Ja, bitte achte genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte“.
# Pictures: out/natur_werkleute/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9431 --serve natur_werkleute:schutz
#   parts: schutz, wagen, kommen (today's workshop), halle (a planned hall), umzug, balken (the workshop is built up: nobody walks through anything, the camera keeps out of the rafters)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_werkleute')
ck = lib.Checks('natur_werkleute')
T0 = time.time()
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='schnell'); lib.garten(pg, port, '?gg&lage=echt&modus=garten'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def seite(name): lib.page_shot(pg, OUT, name); print('shot', name, round(time.time() - T0), 's', flush=True)
    # (the planner opens a moment after the page is there; whatever plays then is closed by it)
    try: pg.wait_for_function("window.GG && GG.on", timeout=40000)
    except Exception: E("KERN.scenario('gartenbau').run(); 0"); pg.wait_for_function("window.GG && GG.on", timeout=40000)
    E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 14 * 60; DN.update(true); 0")
    steps(8); time.sleep(0.5); steps(4); print(J("({ tier: GAME.RENDER.tier, on: GG.on })"), round(time.time() - T0), 's', flush=True)
    # ---- the film ----
    def film(stufe='heute', brett="{ l: 398, b: 250, h: 30, holz: 'eiche', rille: true, unten: 'schweizer' }", fraese=False):
        E(f"GGFBLOCK.zeig({{ B: {brett}, wege: FABLAUF.stufeVon('{stufe}').wege, plan: 1, stufe: '{stufe}', steht: () => {json.dumps(fraese)}, lauf: false, gleich: true }}); 0")
        pg.wait_for_function("GGFZWEI.da()", timeout=90000); steps(3); ck(f'{stufe}: the film is open', J("GGFBLOCK.S.an && !!GGFBLOCK.rig"), json.dumps(J("[GGFBLOCK.S.an, !!GGFBLOCK.rig, GG.on]")))
    def zu():
        E("GGFBLOCK.S.an && (GGFBLOCK.zu(), 0)"); time.sleep(0.4); steps(8)
    # the story up to the moment u of a step, running at its own pace: hands arrive, people walk (moved on while it stands still, feet and hands stay behind)
    def bei(sid, u, name=None, lauf=1.4):
        E(f"""(() => {{ const F = GGFBLOCK, s = F.S.A.schritte.find(q => q.id === {json.dumps(sid)}), z = s.t0 + {u} * s.d; F.springe(Math.max(0, z - {lauf})); F.lauf(true);
          for (let i = 0; i < 140 && F.S.t < z - 1e-6 && !F.S.halt; i++) GAME.step(Math.min(0.05, z - F.S.t + 1e-4)); F.lauf(false); GAME.step(0.001); }})()""")
        if name: seite(name)
    AN = "GGFSCHUTZ.an"
    HAND = "FSCHUTZ && [0, 1].map(i => { const f = GGFZWEI.figur(i); return f && f.g.visible ? +(f.mess.hand || 0).toFixed(3) : null; })"
    def teil(name, f):
        if NUR and name not in NUR: return
        n0 = len(errs); print('---', name, round(time.time() - T0), 's', flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))

    # every loud step of the story, one moment each: whoever is there has goggles and ear defenders on, at the sander the mask; where it is quiet nobody has
    LAUTE = """(() => { const F = GGFBLOCK, R = [];
      for (const s of F.S.A.schritte) { if (s.schutzt || s.fahrt || /^(leim|scheibe)-([4-9]|1[1-9]|2[0-9])$/.test(s.id)) continue; F.springe(s.t0 + 0.5 * s.d); for (let i = 0; i < 2; i++) GAME.step(0.01);
        const n = FSCHUTZ.braucht(s), da = [0, 1].map(i => { const f = GGFZWEI.figur(i); return !!f && f.g.visible; }), an = GGFSCHUTZ.an;
        // (who has hung up his things and walks home, more than four metres from the machine, is not at it)
        const fern = i => { const w = F.S.gang[i].find(q => q.t0 <= F.S.t && F.S.t <= q.t1), [p, q] = [i, 1 - i].map(k => GGFZWEI.figur(k).g.position); return !!w && w.art === 'geht' && Math.hypot(p.x - q.x, p.z - q.z) > 4; };
        da.forEach((d, i) => { if (!d || fern(i)) return; if (n > 0 && !(an[i].includes('brille') && an[i].includes('ohr') && (n < 2 || an[i].includes('maske')))) R.push(s.id + '/' + i + ' without'); if (n < 0 && an[i].length) R.push(s.id + '/' + i + ' still ' + an[i]); }); }
      return R; })()"""
    def schutz():
        film('heute'); z = J("({ n: GGFBLOCK.S.A.schritte.filter(s => s.schutzt).map(s => [s.id, s.d, s.text]), wo: GGFBLOCK.S.schutz, d: GGFBLOCK.S.A.d })"); print('     ', json.dumps(z, ensure_ascii=False), flush=True)
        bei('ueberblick', 0.5, 'schutz_ueberblick')
        for k, u in enumerate((0.3, 0.62, 0.8, 0.97)): bei('schutz-1', u, f'schutz_an_{k}')
        a = J(AN); h = J(HAND); ck('before the saw runs both have put on goggles and ear defenders', z['n'][0][2] == 'Brille und Gehörschutz auf', json.dumps([a, h]))
        bei('gerade', 0.4, 'schutz_saege'); a = J(AN); ck('at the running saw both wear them', a == [['brille', 'ohr'], ['brille', 'ohr']], json.dumps(a))
        bei('trommel-o', 0.5, 'schutz_trommel'); bei('saeumen', 0.5, 'schutz_kreissaege'); bei('schutz-2', 0.75, 'schutz_maske'); bei('g120', 0.5, 'schutz_schleifen'); a = J(AN); ck('at the sander the mask besides', a[0] == ['maske', 'brille', 'ohr'], json.dumps(a))
        bei('schutz-5', 0.5, 'schutz_ab'); bei('oelen', 0.5, 'schutz_oelen'); a = J(AN); ck('the oil is rubbed in without', a[0] == [], json.dumps(a))
        r = J(LAUTE); ck('at every step: goggles and ear defenders where a machine runs, the mask where it is sanded, nothing of it where it is quiet', r == [], json.dumps(r)); zu()
        ck('afterwards nobody has anything on, the board is gone', J(AN) == [[], []] and not E("!!GAME.scene.getObjectByName('fert-schutzbrett')"), '')
    def halle():
        E("GGWB.oeffne(); 0"); steps(3); E("GGWB.zeige('giebel', 'schnell'); 0"); pg.wait_for_function("GGWB.S.id === 'giebel' && GGWB.S.st === 'schnell' && GGWB.S.E && !GGWB.S.baut", timeout=120000); steps(6)
        film('schnell'); z = J("({ wo: GGFBLOCK.S.schutz, n: GGFBLOCK.S.A.schritte.filter(s => s.schutzt).map(s => [s.id, s.d, s.text]) })"); print('     ', json.dumps(z, ensure_ascii=False), flush=True); q = z['wo']; T = J("GGFHALLE.tore(GGFBLOCK.S.halle.P)")
        # (this hall is full, with shelves and all that stands in the garden: no dry place within a few steps, so it stands outside, where the two go in and out)
        neben = [t for t in T if t[2] - 0.5 < q['y'] < t[3] + 0.5 and -1 < max(t[0] - q['x'], q['x'] - t[1])]; ck('in the hall the board stands under the roof, or if it is full right beside its gate, never in it', not any(t[0] < q['x'] < t[1] and t[2] < q['y'] < t[3] for t in T) and (q['dach'] is True or any(max(t[0] - q['x'], q['x'] - t[1]) < 1 for t in neben)), json.dumps([q, T]))
        bei('ueberblick', 0.5, 'halle_ueberblick')
        for k, u in enumerate((0.3, 0.62, 0.8, 0.97)): bei('schutz-1', u, f'halle_an_{k}')
        for k, u in enumerate((0.3, 0.9)): bei('ueberblick', u, f'halle_kommen_{k}', 4.5)
        a = J("[GGFBLOCK.S.aussen, GGFBLOCK.S.gang.map(L => L.map(w => w.art))]"); print('     ', json.dumps(a), flush=True); ck('they come in through the gate and go out by it', a[0] and a[1][0][0] == 'kommt' and a[1][0][-1] == 'geht', json.dumps(a)[:300])
        bei('laden-1', 0.25, 'halle_stapel'); bei('laden-4', 0.6, 'halle_brett'); bei('feierabend', 0.2, 'halle_gehen_0'); bei('feierabend', 0.7, 'halle_gehen_1')
        bei('gerade', 0.4, 'halle_saege'); bei('schutz-2', 0.7, 'halle_maske'); bei('g120', 0.5, 'halle_schleifen'); r = J(LAUTE); ck('the same in a planned hall', r == [], json.dumps(r)); zu()
    # the trolley: every carry of the story, three moments of it – hands at the board, one board less on the trolley than all of them; pictures of some
    TRAGEN = """(() => { const F = GGFBLOCK, R = [], s = F.S.A.schritte.filter(q => q.laden); for (const q of s) for (const u of [0.3, 0.55, 0.85]) { const z = q.t0 + u * q.d; F.springe(Math.max(0, z - 1.1)); F.lauf(true);
        for (let i = 0; i < 40 && F.S.t < z - 1e-6; i++) GAME.step(Math.min(0.05, z - F.S.t + 1e-4)); F.lauf(false); GAME.step(0.001);
        const h = [0, 1].map(i => { const f = GGFZWEI.figur(i); return f && f.g.visible ? Math.round(1000 * (f.mess.hand || 0)) : null; }); R.push([q.id, q.laden.art + ' ' + (q.laden.bei || ''), u, h]); } return R; })()"""
    def wagen():
        film('heute'); z = J("GGFBLOCK.S.A.schritte.filter(s => s.laden).map(s => [s.id, s.laden.art, s.laden.n, s.laden.bei || '', s.d, s.text, s.tun])"); print('     ', json.dumps(z, ensure_ascii=False), flush=True)
        ck('the blanks go onto the trolley by hand, at every machine the first board comes off it and the last one goes back', [q[1] for q in z[:3]] == ['stapel', 'holt', 'bringt'] and len(z) >= 10, str(len(z))); ck('the time lapse says how much faster', 'so schnell' in z[0][6], z[0][6])
        for k, u in enumerate((0.1, 0.17, 0.3, 0.7)): bei('laden-1', u, f'wagen_stapel_{k}')
        for i, u in ((2, 0.4), (3, 0.45), (4, 0.6), (6, 0.6), (9, 0.3), (11, 0.6), (12, 0.35)): bei(f'laden-{i}', u, f'wagen_{i}')
        r = J(TRAGEN); weit = [q for q in r if max([v or 0 for v in q[3]]) > 40]; ck('their hands are at what they carry', not weit, json.dumps(weit)); zu()
    # the whole film in strides: who is there or gone from one moment to the next within a shot (a trip has a cut in it: then the camera is elsewhere at once), how near the two come to each other
    GANZ = """(() => { const F = GGFBLOCK, S = F.S, V = GGFZWEI.figur(0).g.position.constructor, R = { weg: [], nah: [], n: 0 }; F.springe(0.02); F.lauf(false); let da = [true, false], alt = null, auge = null;
      while (S.t < S.A.d - 0.3) { S.t += 0.2; GAME.step(0.05); const s = F.wo.s, L = [0, 1].map(i => { const f = GGFZWEI.figur(i); return f && f.g.visible ? f.g.position : null; }), c = GAME.cam.getWorldPosition(new V()), neu = s !== alt || !auge || c.distanceTo(auge) > 0.8; alt = s; auge = c; R.n++;
        L.forEach((p, i) => { if (!!p !== da[i] && !neu) { const q = p || F.S.war[i], a = S.aussen && F.rig.G.worldToLocal(new V(q.x, q.y, q.z)); R.weg.push([i, s.id, p ? 'there' : 'gone', a ? +Math.hypot(a.x - S.aussen.aussen[0], -a.z - S.aussen.aussen[1]).toFixed(1) : null]); } da[i] = !!p; if (p) (S.war = S.war || [])[i] = p.clone(); });
        if (L[0] && L[1]) { const d = Math.hypot(L[0].x - L[1].x, L[0].z - L[1].z); if (d < 0.42) R.nah.push([s.id, +d.toFixed(2)]); } } return R; })()"""
    def kommen():
        film('heute'); z = J("({ aussen: GGFBLOCK.S.aussen, d: GGFBLOCK.S.A.d, gang: GGFBLOCK.S.gang.map(L => L.map(w => [w.art, +w.t0.toFixed(1), +w.t1.toFixed(1), +w.l.toFixed(1), !!w.halt])) })"); print('     ', json.dumps(z), flush=True)
        for k, u in enumerate((0.25, 0.6, 0.95)): bei('ueberblick', u, f'kommen_{k}', 4.5)
        a = J("[0, 1].map(i => GGFZWEI.figur(i).g.visible)"); ck('both have come in from the garden while one looks round', a == [True, True], json.dumps(a))
        bei('fahrt-3', 0.3, 'kommen_christoph_geht'); bei('fahrt-3', 0.75, 'kommen_christoph_weg')
        for k, u in enumerate((0.12, 0.5, 0.9)): bei('feierabend', u, f'gehen_{k}')
        a = J("[GGFBLOCK.S.A.schritte.at(-1).text, [0, 1].map(i => GGFZWEI.figur(i).g.visible), GGFSCHUTZ.an]"); ck('at the end of the day the last one goes home, his things hang at the board', a == ['Feierabend', [True, False], [[], []]], json.dumps(a, ensure_ascii=False))
        r = J(GANZ); print('      in between:', json.dumps(r)[:1500], flush=True); weg = [q for q in r['weg'] if not (q[3] is not None and q[3] < 1.5) and q[1] != 'ueberblick']; ck('nobody is there or gone in the middle of a shot', not weg, json.dumps(weg[:12])); ck('nobody walks through the other one', not r['nah'], json.dumps(r['nah'][:8])); zu()
    # today's lean-to: on the trips nothing of the garden between the eye and him or his hands
    PFOSTEN = """(() => { const F = GGFBLOCK, S = F.S, T = window.THREE, V = T.Vector3, cam = GAME.cam, R = { n: 0, vor: [] }, ray = new T.Raycaster(), M = [], K = new T.Sphere(), P = S.halle.P;
      // (what stands within twenty metres of the mill and can be seen, once: plants are left out, the film itself as well)
      const geh = o => { if (!o.visible || o === F.rig.G || o === S.halle.G || o === GGFZWEI.figur(0).g || o === GGFZWEI.figur(1).g) return; const m = o.material; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && m && !Array.isArray(m) && !m.transparent && !m.alphaTest && o.layers.test(cam.layers)) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); K.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (Math.hypot(K.center.x - P.x, -K.center.z - P.y) - K.radius < 20) M.push(o); } o.children.forEach(geh); }; GAME.scene.updateMatrixWorld(true); geh(GAME.scene);
      for (const s of S.A.schritte.filter(q => q.fahrt)) for (let k = 0; k < 6; k++) { F.springe(s.t0 + ((k + 0.5) / 6) * s.d); for (let i = 0; i < 3; i++) GAME.step(0.01); const f = GGFZWEI.figur(0); if (!f.g.visible) continue; const e = cam.getWorldPosition(new V());
        for (const h of [1.5, 1.0]) { const z = f.g.position.clone(); z.y += h; const d = z.sub(e), l = d.length(); ray.set(e, d.normalize()); ray.near = 0.05; ray.far = l - 0.35; ray.camera = cam; R.n++;
          const H = ray.intersectObjects(M.filter(o => o.visible), false); if (H.length) { const o = H[0].object; R.vor.push([s.id, k, h, o.name || (o.parent && o.parent.name) || (o.material && o.material.name) || '?', +H[0].distance.toFixed(1), +l.toFixed(1)]); } } } R.M = M.length; return R; })()"""
    def pfosten():
        film('heute'); r = J(PFOSTEN); print('     ', json.dumps(r)[:1500], flush=True); ck('on the trips no post of the lean-to stands before him or his hands', r['n'] > 40 and not r['vor'], json.dumps(r['vor'][:10]))
        for k in (1, 2, 4, 7): bei(f'fahrt-{k}', 0.45, f'pfosten_{k}')
        zu()
    # ---- the workshop is built up (gg/gg_werkbau.js) ----
    def etappe(form, wort):
        E("GGWB.oeffne(); 0"); steps(4); E(f"GGWB.zeige('{form}', 'schnell'); 0"); pg.wait_for_function(f"GGWB.S.id === '{form}' && GGWB.S.E && !GGWB.S.baut", timeout=120000); steps(6)
        pg.locator('#ggwb [data-wbk="kaufen"]').first.click(timeout=20000, force=True); steps(3)
        if E("document.querySelector('#ggwb [data-wbf=\"bauen\"]').getAttribute('aria-expanded')") != 'true': pg.locator('#ggwb [data-wbf="bauen"]').first.click(timeout=20000, force=True); steps(3)
        i = J(f"[...document.querySelectorAll('#ggwb .wb-etappen b')].findIndex(e => /{wort}/.test(e.textContent))"); pg.locator(f'#ggwb [data-wbz="{i}"]').first.click(timeout=20000, force=True)
        pg.wait_for_function("GGWBAU.an && GGSCHAU.an && GGSCHAU.B", timeout=60000); steps(3)
    def weiter():
        k = J("GGWBAU.S.k"); E("GGSCHAU.B.zu(GGSCHAU.B.N - 1); GGSCHAU.B.spiel(true); GGSCHAU.B.tf = GGSCHAU.B.D.dauer - 0.04; 0")
        for _ in range(60):
            steps(1)
            if not J("GGWBAU.an") or J("GGWBAU.S.k") != k or J("!!(GGSCHAU.B && GGSCHAU.B.fertig)"): break
        return J("GGWBAU.an && !(GGSCHAU.B && GGSCHAU.B.fertig)")
    def umzug():
        etappe('umzug', 'Garage umsetzen'); G = []; n = 0
        while n < 8:
            n += 1; f = J("[GGWBAU.S.filme[GGWBAU.S.k].id, GGSCHAU.B.N]")
            for i in range(f[1]):
                E(f"GGSCHAU.B.zu({i}); 0"); g = J("[GGSCHAU.B.D.geister, GGSCHAU.B.D.s.titel, GGSCHAU.B.D.geisterWo || null]")
                if g[0]: G.append([f[0], i, *g])
                if 'Binder' in (g[1] or ''): E("GGSCHAU.B.spiel(true); GGSCHAU.B.tf = GGSCHAU.B.D.dauer * 0.5; GGSCHAU.B.springe(); 0"); steps(2); seite('umzug_binder')
            if not weiter(): break
        ck('while the garage is set up again nobody walks through anything', not G, json.dumps(G, ensure_ascii=False)[:900]); E("GGSCHAU.ende(); 0"); steps(6)
    # the eye from picture to picture against the timbers of the hall
    BALKEN = """(tempo) => { const B = GGSCHAU.B, T = GAME.THREE || window.THREE, cam = GAME.cam || GAME.camera, V = cam.position.constructor, M = [], ray = new T.Raycaster(); GAME.scene.traverse(o => { if (o.userData && o.userData.geruest) M.push(o); }); const R = { n: 0, durch: [], M: M.length }; if (!B || !B.D) return R;
        B.spiel(true); let a = null; const d0 = B.D; for (let i = 0; i < 900 && B.D === d0 && B.tf < d0.dauer - 0.1; i++) { B.tf = Math.min(d0.dauer - 0.05, B.tf + 0.05 * (tempo - 1)); GAME.step(0.05); const e = cam.getWorldPosition(new V()); if (a) { const d = e.clone().sub(a), l = d.length(); if (l > 1e-4) { ray.set(a, d.normalize()); ray.near = 0; ray.far = l + 0.12; const H = M.filter(m => m.visible).length ? ray.intersectObjects(M.filter(m => m.visible), false) : []; if (H.length) R.durch.push([i, +B.tf.toFixed(1), +H[0].distance.toFixed(2)]); } } a = e; R.n++; } return R; }"""
    def balken():
        for form in ('scheune', 'umzug'):
            etappe(form, 'inrichten|inräumen|Maschinen'); D = []; n = 0; bilder = 0
            while n < 6:
                n += 1; f = J("[GGWBAU.S.filme[GGWBAU.S.k].id, GGSCHAU.B.N, GGWBAU.S.filme[GGWBAU.S.k].stufe]")
                for i in range(f[1]):
                    E(f"GGSCHAU.B.zu({i}); 0"); r = J(f"({BALKEN})(3)"); bilder += r['n']
                    if r['durch']: D.append([f[0], i, len(r['durch']), r['durch'][:3]])
                seite(f'balken_{form}_{n}')
                if not weiter(): break
            print('     ', form, bilder, 'pictures', json.dumps(D)[:900], flush=True); ck(f'{form}: while it is furnished the camera goes through no post and no rafter', bilder > 50 and not D, json.dumps(D)[:600]); E("GGSCHAU.ende(); 0"); steps(6); E("GGWB.an && GGWB.zu(); 0"); steps(4)
    teil('schutz', schutz)
    teil('wagen', wagen)
    teil('kommen', kommen)
    teil('pfosten', pfosten)
    teil('halle', halle)
    teil('umzug', umzug)
    teil('balken', balken)
    ck.errors(errs)
ck.done()

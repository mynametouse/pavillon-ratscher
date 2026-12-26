# natur-sinn: kann das so stehen, laufen, wachsen? What tools/pruef/sinn.mjs found and what was repaired, looked at in the browser: the places a carpenter, a
# stove fitter and a gardener would walk to first, one picture each, and whole gardens by day, in the evening and in the snow.
#   bauten     the repaired places of the buildings and things, from near
#   ecken      ready-made corners whose fire, pots and plants moved
#   strauch    a shed set into today's hedge: the shrubs in its way go, the adviser says when one may dig them out; they are back when it goes
#   gaerten    today's garden, two ready-made ones and one of a style: from above, along the way, at dusk, in winter
#   blueten    of these only the one full of shrubs (only when asked for)
#   maschinen  what hung on nothing at the machines of the workshop and the production, from near
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9241 --serve natur_sinn:bauten
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('natur_sinn')
ck = lib.Checks('natur_sinn')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='mittel')
    pg.set_default_timeout(120000)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def teil(name, f):
        if only and name not in only:
            return
        print('---', name, flush=True)
        try:
            f()
        except Exception as ex:
            ck(name + ' ran to its end', False, repr(ex)[:600])
            try:
                lib.shot(pg, OUT, 'z_fehler_' + name)
            except Exception:
                pass

    def uhr(h, tag=None):
        E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h} * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true); 0")
        steps(4)
        lib.settle_light(pg)

    def foto(name):
        steps(3)
        if E("!!(window.SCHATTEN && SCHATTEN.settle)"):
            E("SCHATTEN.settle(); 0")
        raf()
        lib.shot(pg, OUT, name)

    def leer():
        E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); 0")
        steps(2)

    # (a free place, its front looks east; no tree before it)
    X, Y = 4, -30

    # one thing, seen from daz degrees beside its front, el up, dist metres, the camera looks at the point (lx, ly, z) of its own frame
    def bau(name, typ, o, daz, el, dist, ziel, az=180, h=None):
        leer()
        i = E(f"GBAU.add('{typ}', {X}, {Y}, {{ az: {az}, o: {json.dumps(o)} }})")
        steps(4)
        ok = bool(i) and E(f"!!GBAU.state.items.find(q => q.id === {i})")
        ck(f'{name}: it can be built', ok)
        if not ok:
            return
        if h is not None:
            uhr(h)
        lx, ly, z = ziel
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), p = GBREGELN.corners(it, [{lx}, {lx}, {ly}, {ly}])[0], g = KERN.ground(it.x, it.y) || 0;
          GAME.orbit(GBREGELN.frontDeg(it) + {daz}, {el}, {dist}, [p[0], p[1], g + {z}]); }})(); 0""")
        foto(name)

    def anfang():
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        uhr(14.2)
        E("document.querySelectorAll('#toast').forEach(e => (e.style.visibility = 'hidden')); window.GGZONEN && GGZONEN.zeige(null); 0")

    DING = lambda d, w=1.6, t=1.2: {'w': w, 'd': t, 'moebel': [{'d': d, 'x': 0, 'y': 0, 'az': 90}]}

    def bauten():
        anfang()
        bau('a_laube_fallrohr', 'laube', {}, 118, 10, 5.2, (-1.7, -0.6, 1.2))
        bau('a_laube_vorn', 'laube', {}, 32, 14, 8.5, (0, 0, 1.3))
        bau('b_gewaechshaus_tonne', 'gewaechshaus', {}, -150, 14, 5.0, (1.5, -1.2, 0.8))
        bau('c_sauna_kamin', 'sauna', {}, 30, 24, 6.5, (0, 0.4, 2.7))
        bau('d_pergola_tisch', 'pergola', {}, 24, -2, 4.4, (0, 0, 0.55))
        bau('e_teehaus_stufen', 'teehaus', {}, 38, 12, 5.0, (0, 1.6, 0.6))
        bau('f_fasssauna_tuer', 'fass-sauna', {}, 14, 8, 4.2, (0, 1.5, 1.2))
        bau('g_kueche_holz', 'hirnkueche', {}, 12, 8, 3.6, (0.6, 0.2, 0.6))
        bau('h_hecke', 'hecke', {}, 20, 6, 4.0, (0, 0.3, 0.5))
        bau('i_grill', 'grill', {}, 18, 22, 3.0, (0, 0, 0.7))
        bau('j_ofenbank', 'vs-ofenbank', {}, 22, 16, 3.4, (0.1, 0, 0.7))
        bau('k_holzhausen', 'vs-holzhausen', {}, 20, 10, 5.0, (0, 0, 1.2))
        bau('l_wegweiser', 'wegweiser', {}, 60, 6, 2.6, (0, 0, 1.3))
        bau('g_kueche_rohr', 'hirnkueche', {'feuer': 'holz', 'dach2': 'mit'}, 34, 12, 6.0, (0, 0, 2.0))
        bau('g_kueche_bogen', 'hirnkueche-bogen', {'feuer': 'holz', 'dach2': 'mit'}, 150, 24, 6.5, (0, 0, 2.2))
        bau('a_laube_traufe', 'laube', {'first': 'traufe'}, 60, 6, 5.0, (0, 1.2, 1.7))
        bau('m_insektenhaus', 'ding', DING('insektenhaus'), 28, 14, 2.6, (0, 0, 1.2))
        bau('n_lagerfeuer', 'ding', DING('lagerfeuer'), 200, 24, 2.6, (0, 0, 0.15))
        bau('o_pizzaofen', 'ding', DING('pizzaofen'), 14, 6, 3.0, (0, 0, 0.7))
        bau('p_steingrill', 'ding', DING('steingrill', 2.2), 14, 8, 3.4, (0, 0, 0.6))
        bau('q_steinbank', 'ding', DING('steinbank', 2), 16, 4, 2.8, (0, 0, 0.3))
        bau('r_stehlampe', 'ding', DING('stehlampe'), 16, 2, 2.8, (0, 0, 1.0), h=20.5)
        bau('s_rundhaus_kamin', 'rundhaus', {}, 30, 20, 11, (0, 0, 2.6), h=14.2)
        leer()

    def maschinen():
        anfang()
        bau('w_absaugung', 'ws-absaugung', {}, 24, 10, 2.6, (0, 0, 0.5))
        bau('w_bohrmaschine', 'ws-bohrmaschine', {}, 40, 6, 1.5, (0, 0.1, 1.3))
        bau('w_trockenkammer', 'ws-trockenkammer', {}, 24, 8, 3.6, (0.1, 0.4, 1.0))
        bau('w_trommelschleifer', 'ws-trommelschleifer', {}, 30, 14, 1.9, (0, 0.1, 0.95))
        bau('w_hobelbank', 'ws-hobelbank', {}, 20, 6, 2.6, (0, 0.2, 0.6))
        bau('w_trockenwagen', 'fert-wagen', {}, 62, 12, 2.4, (0.2, 0, 1.0))
        bau('w_kamera', 'fert-kamera', {}, 26, 8, 2.2, (0, 0, 1.15))
        bau('w_fraese_rechen', 'fert-fraese', {}, 158, 26, 2.2, (0, -0.35, 0.95))
        leer()

    def strauch():
        anfang()
        leer()
        n = J("STRAUCHREG.length")
        ck('the shrubs of today are known one by one, each with its picture in the scene', n > 20 and J("STRAUCHREG.every(s => s.inst.length === 1 && s.col != null)"), n)
        # the place in the hedge with the most shrubs round it, inside the garden, away from the houses and the brook
        q = J("""(() => { const S = GPLAN.site(), N = (x, y, r) => STRAUCHREG.filter(s => Math.hypot(s.x - x, s.y - y) < r).length;
          const L = STRAUCHREG.filter(s => GBREGELN.inP([s.x, s.y], S.boundary) && s.y < 10 && !S.buildings.some(b => b.foot.some(p => Math.hypot(p[0] - s.x, p[1] - s.y) < 5)));
          L.sort((a, b) => N(b.x, b.y, 2.6) - N(a.x, a.y, 2.6)); return L.length ? { x: Math.round(L[0].x * 2) / 2, y: Math.round(L[0].y * 2) / 2, n: L.length } : null; })()""")
        ck('there is a place in the hedge', bool(q), q)
        if not q:
            return
        blick = f"(() => {{ const g = KERN.ground({q['x']}, {q['y']}) || 0; GAME.orbit(%d, 24, 11, [{q['x']}, {q['y']}, g + 1.2]); }})(); 0"
        az = J(f"(() => {{ const a = Math.atan2(-10 - {q['y']} , 0 - {q['x']}) * 180 / Math.PI; return Math.round(a); }})()")
        E(blick % (90 - az))
        foto('strauch_1_heute')
        i = E(f"GBAU.add('schuppen', {q['x']}, {q['y']}, {{ az: 0 }})")
        steps(6)
        weg = J(f"GBSTRAUCH.weg({i}).map(s => s.kind)")
        w = J(f"GBAU.warnings.filter(w => w.id === {i} && w.k === 'strauch-heute')")
        foto('strauch_2_schuppen')
        ck('the shrubs in its way go, those beside it stay', 1 <= len(weg) < n, json.dumps(weg))
        ck('the adviser says so in one sentence, and when one may dig them out', len(w) == 1 and 'von heute' in w[0]['text'] and 'Oktober' in w[0]['grund'], json.dumps(w, ensure_ascii=False)[:400])
        null = "STRAUCHREG.filter(s => s.inst.some(([m, k]) => Math.abs(m.instanceMatrix.array[k * 16 + 5]) < 1e-6)).length"
        ck('… none of them is drawn', J(null) == len(weg), J(null))
        E(f"GBAU.remove({i}); 0")
        steps(4)
        ck('the shed gone, they are back', J(null) == 0 and J("GBSTRAUCH.AUS.size") == 0)
        # V48: the two planting holes of today and the heap beside them: their earth stood out of a boules court laid there (seen in the film „Genießen“)
        leer()
        loch = "HEUTE.get('pflanzloecher').root.children.filter(m => m.isMesh).map(m => +m.scale.x.toFixed(2))"
        a0 = J(loch)
        i = E("(c => GBAU.add('boulebahn', c[0], c[1], { az: LAGE.az(180), o: {} }))(HEUTE.get('pflanzloecher').c)")
        steps(4)
        a1 = J(loch)
        E(f"GBAU.remove({i}); 0")
        steps(4)
        ck('a court over the planting holes: their earth is gone, and back without it', a0 == [1, 1, 1] and a1 == [0, 0, 0] and J(loch) == a0, json.dumps([a0, a1]))
        # snow slides off glass: a bench at the long side of the greenhouse, then before its door
        leer()
        E(f"GBAU.add('gewaechshaus', {X}, {Y}, {{ az: 90 }}); 0")
        j = E(f"GBAU.add('gartenbank', {X} + 2.1, {Y}, {{ az: 0 }})")
        steps(4)
        # (the planner works its hints out a moment after a change, by itself: wait for that, not for a call of ours)
        DL = "GBAU.warnings.filter(w => w.k === 'dachlawine')"

        def bis(n):
            try:
                pg.wait_for_function(DL + f".length === {n}", timeout=20000)
            except Exception:
                pass

        bis(1)
        w = J(DL)
        ck('the adviser says what the snow slides onto', len(w) == 1 and 'rutscht der Schnee' in w[0]['text'], json.dumps(w, ensure_ascii=False)[:400])
        E(f"GBAU.remove({j}); 0")
        steps(4)
        bis(0)
        ck('… and nothing when nothing is there', J(DL + '.length') == 0, J(DL))
        leer()

    def ecken():
        anfang()
        for id_, g in (('abendbank', 2), ('winter', 1), ('regenplatz', 1), ('schaeferwagen', 1), ('kinderecke', 1), ('rosenbogen', 1)):
            leer()
            n = J(f"""(() => {{ const S = GBSZENEN.setze(GBSZENEN.baue('{id_}', {{ g: {g}, k: 0 }}), {{ x: {X}, y: {Y}, az: 180 }}, {{}}, {{}});
              for (const it of S.items) GBAU.add(it.typ, it.x, it.y, {{ az: it.az, o: it.o, still: true }}); return S.items.length; }})()""")
            steps(6)
            ck(f'{id_}: the corner stands', n >= 4 and J("GBAU.state.items.length") >= n - 1, n)
            E(f"(() => {{ const g = KERN.ground({X}, {Y}) || 0; GAME.orbit(60, 34, {8 + 2 * g}, [{X}, {Y}, g + 0.6]); }})(); 0")
            foto('ecke_' + id_)
        leer()

    def gaerten(nur=None):
        anfang()
        for name, art, seed in (('abendgarten', 'abendgarten', None), ('tafelgarten', 'tafelgarten', None), ('landhaus', 'landhaus', None), ('waldrandgarten', 'waldrandgarten', None)):
            if nur and name not in nur:
                continue
            leer()
            if art:
                n = J(f"""(() => {{ const S = [...GBIDEEN.D.GAERTEN, ...GBIDEEN.D.GESTALT].find(s => s.id === '{art}');
                  const I = GBIDEEN.erzeuge({{ gestalt: '{art}', seed: (S.beste || [1])[0], zeit: 90000 }}); GGIDEEN.zeige(I, {{ still: true, bleib: true }}); return I.items.length; }})()""")
                steps(10)
                time.sleep(1.0)
                ck(f'{name}: the garden lies there', n > 15, n)
            uhr(15)
            E("GAME.orbit(200, 52, 52, [0, -4, 1]); 0")
            foto(f'garten_{name}_oben')
            E("GAME.orbit(188, 9, 17, [0.5, 2, 1.4]); 0")
            foto(f'garten_{name}_weg')
            E("GAME.orbit(250, 13, 17, [-4, 4, 1.0]); 0")
            foto(f'garten_{name}_platz')
            if name == 'waldrandgarten':
                # the blossoms from near: elder, guelder rose, dog rose
                for id_ in ('holunder', 'gemeiner-schneeball', 'hundsrose'):
                    q = J(f"(() => {{ const p = GPLAN.state.items.find(q => q.id === '{id_}'); return p ? [p.x, p.y] : null; }})()")
                    if q:
                        E(f"(() => {{ const g = KERN.ground({q[0]}, {q[1]}) || 0; GAME.orbit(250, 6, 3.4, [{q[0]}, {q[1]}, g + 1.7]); }})(); 0")
                        foto('bluete_' + id_)
                # one umbel from as near as one's own nose: the outermost one of an elder at the height of the eyes
                q = J("""(() => { let m = null; GAME.scene.getObjectByName('gplan').traverse(o => { if (o.isInstancedMesh && o.visible && o.geometry.attributes.position.count === 180) m = o; });
                  const H = GPLAN.state.items.filter(q => GPBLFORM.wie(q.id).f < 1); if (!m || !H.length) return null;
                  const a = m.instanceMatrix.array; let b = null;
                  for (let i = 0; i < m.count; i++) { const x = a[16 * i + 12], y = -a[16 * i + 14], z = a[16 * i + 13], h = z - (KERN.ground(x, y) || 0);
                    if (h < 1.3 || h > 2.6) continue;
                    for (const p of H) { const d = Math.hypot(x - p.x, y - p.y); if (d < 2.6 && (!b || d > b.d)) b = { d, x, y, z, w: Math.round(90 - Math.atan2(y - p.y, x - p.x) * 180 / Math.PI) }; } }
                  return b; })()""")
                ck('an umbel hangs at the height of the eyes', bool(q), q)
                if q:
                    E(f"GAME.orbit({q['w']}, 14, 1.1, [{q['x']}, {q['y']}, {q['z']}]); 0")
                    foto('bluete_nah')
                d = J("({ d: GPLAN.G3.stats.dots, t: GPLAN.G3.stats.trees + GPLAN.G3.stats.bushes })")
                ck('blossoms on the planned shrubs', d['d'] > 20, d)
            for art in ('abend', 'winter'):
                E(f"GGSZENEN.anblick('{art}'); 0")
                # (the snow on the ways and the bare trees of the plan come a few seconds later)
                steps(30, 0.25) if art == 'winter' else steps(8)
                if art == 'winter' and name in ('abendgarten', 'tafelgarten'):
                    f = J("(() => { const D = STIMMUNG.state().dach, L = [...GGABEND.L.values()].filter(l => l.an && l.fl > 0.2 && l.cd >= 14); return { feuer: L.length, frei: L.filter(l => [0, 1, 2, 3, 4, 5].some(i => Math.hypot(D[4 + i * 8] - l.p[0], D[5 + i * 8] - l.p[2]) < 0.3)).length, cd: L.map(l => Math.round(l.cd)) }; })()")
                    ck(f'{name}: round the burning fire the snow has melted', f['feuer'] >= 1 and f['frei'] >= 1, f)
                foto(f'garten_{name}_{art}')
                E("GGSZENEN.anblick(''); 0")
                steps(4)
        leer()

    try:
        lib.boot(pg, port, '?gg&lage=echt&bauphase=0&wetter=heiter')
        teil('bauten', bauten)
        teil('maschinen', maschinen)
        teil('strauch', strauch)
        teil('ecken', ecken)
        teil('gaerten', gaerten)
        if 'blueten' in only:
            teil('blueten', lambda: gaerten(['waldrandgarten']))
        ok, r = lib.check_gl(pg)
        ck('no broken program, at most 16 textures', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'maxVert', 'broken')}))
    except Exception as ex:
        ck('ran to the end', False, repr(ex)[:600])
    ck.errors(errs)
    ck.done()

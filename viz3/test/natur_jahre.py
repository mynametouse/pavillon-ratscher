# natur-jahre: „Jahre“ in the garden workplace (gg/gg_jahre.js): a draft with a bed, a vegetable bed, a hedge, a wild hedge, a meadow, a raised bed of
# in two years, fruit trees, berries, perennials. The button opens the bar; time makes trees taller, the hedge higher and closed, the raised bed
# come in its year, wood grey; annuals only in the meadow of the first summer; little care: nettles and grass come up, the page says fewer hours; ten
# years played in 20 seconds without a new shader program and without building the plan anew; closing gives back everything: date, ages, meshes.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9301 --serve natur_jahre
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_jahre')
ck = lib.Checks('natur_jahre')

GARTEN = """(() => { GBAU.clear(); GPLAN.plannedClear();
  const n = (x, y) => (LAGE.an ? LAGE.nach(x, y) : [x, y]), H = GGPROJEKTE.heute(), R = {};
  const B = (k, t, x, y, o, a = 90) => { const q = n(x, y); R[k] = GBAU.add(t, q[0], q[1], { az: (((a + GBLAGE.achse) % 360) + 360) % 360, o: o || {} }); };
  const P = (k, id, x, y) => { const q = n(x, y); R[k] = GPLAN.add(id, q[0], q[1]); };
B('beet', 'stauden', -0.5, -6, { w: 5, d: 2 }); B('gem', 'gemuese', 5, -6.4, { w: 4, d: 2.7 }); B('hecke', 'hecke', 3, -16.5, { w: 11, d: 0.7, h: 1.8 });
  B('wiese', 'wiese', 0.2, -11.6, { w: 6, d: 4.5 }); B('hoch', 'hochbeet', 8.2, -5.4, { jahr: H + 2 }); B('bank', 'sichtschutz', -4.6, -10, {}, 0);
  B('wild', 'wildhecke', 10.4, -13.5, { w: 6, d: 1.6 }, 0);
  P('apfel', 'apfel-topaz', 5.4, -10.6); P('zwetsche', 'zwetsche-jojo', 7.4, -13.2); P('beere', 'johannisbeere-rot', 2.4, -4); P('phlox', 'phlox', 3, -8.6);
  P('lavendel', 'lavendel', -3.4, -7.2); P('sonnenhut', 'sonnenhut', 2.4, -8.4);
  GG.waehle(null); return JSON.stringify(R); })()"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def st(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")
        for _ in range(2):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def bild(name):
        st(4)
        lib.settle_light(pg, 20)
        lib.page_shot(pg, OUT, name)

    try:
        lib.boot(pg, port, '?gg&modus=garten&bauphase=0')
        pg.wait_for_function("GPLAN.ready", timeout=90000)
        R = json.loads(E(GARTEN))
        st(10)
        E("(() => { const q = LAGE.an ? LAGE.nach(2.6, -11.4) : [2.6, -11.4]; GG.schau(q[0], q[1], 0.6, 13, 19); })()")
        st(30)
        ck('the draft stands: seven things, six plants', E("GBAU.state.items.length") == 7 and E("GPLAN.state.items.length") == 6, json.dumps(R))
        SZ = f"""(() => {{ const e = GPLAN.entries(), M = GPLAN.M, h = i => {{ const q = e.find(z => z.i === i); return q && q.age !== null ? +M.sizeAt(q.p, q.age, q.seed).h.toFixed(2) : null; }};
          const L = GB3D.LIVE.get({R['hecke']}), m = L.group.children.filter(c => c.material === GBKARTEN.laubMaterial())[0], k = L.group.children.filter(c => c.material === GBKARTEN.kernMaterial())[0];
          const p = m.geometry.attributes.position, n = Math.min(p.count, m.geometry.drawRange.count); let hi = -1e9, lo = 1e9; for (let i = 0; i < n; i++) {{ hi = Math.max(hi, p.getY(i)); lo = Math.min(lo, p.getY(i)); }}
          return {{ apfel: h({R['apfel']}), hecke: +(m.scale.y * (hi - lo)).toFixed(2), voll: m.geometry.drawRange.count === Infinity ? 1 : m.geometry.drawRange.count / m.geometry.attributes.position.count, kern: k.visible,
            hoch: GB3D.LIVE.get({R['hoch']}).group.visible, e0: DN.e0, t: CLOCK.t, age: GPLAN.state.age, prog: GAME.R.info.programs.filter(p => !p.pavAnkunft).length, z: GGJAHRE.zustand(),
            grau: [...GB3D.LIVE.values()].reduce((n, q) => n + q.group.children.filter(c => c.userData && c.userData.ggGrau0).length, 0) }}; }})()"""
        E("GAME.shot()")
        a = J(SZ)
        BAUM = "(() => { const o = []; for (const [i, R] of BAUMREG) for (const [im, j] of R.inst) o.push(...[0, 5, 13].map(k => +im.instanceMatrix.array[j * 16 + k].toFixed(4))); return o; })()"
        baum0 = J(BAUM)
        PROG0 = J("GAME.R.info.programs.map(p => p.name + ' ' + p.cacheKey.length)")
        E("window.__geo = [...GB3D.LIVE.values()].map(L => L.group.children.map(c => c.geometry && c.geometry.uuid).join())")
        bild('0_heute')
        lib.werkzeug(pg, 'jahre', timeout=20000)  # (natur-ordnung: in the window „Werkzeuge“)
        st()
        h0 = J(SZ)
        ck('„Jahre“ opens the bar at today: a whip of a tree, a low thin hedge, the raised bed of in two years away',
           h0['z']['an'] and E("!document.getElementById('ggjahre').hidden") and h0['hecke'] < 1.35 and h0['voll'] < 0.5 and not h0['kern'] and not h0['hoch'], json.dumps(h0)[:500])
        # the first and the second June … (the test's garden starts on 1 June)
        f0 = h0['z']['wann']['f']
        juni = lambda j: j + (0.46 - f0 if f0 < 0.46 else 1.46 - f0)
        pg.wait_for_function("GGJAHRE.zustand().bild", timeout=30000)
        E(f"GGJAHRE.zeit({juni(0)})")
        w0 = J("(GGJAHRE.zustand())")
        bild('1_erster_sommer')
        E(f"GGJAHRE.zeit({juni(4)})")
        m4 = J(SZ)
        bild('2_fuenfter_sommer')
        E(f"GGJAHRE.zeit({juni(9) if juni(9) <= 10 else 9.98})")
        m9 = J(SZ)
        bild('3_zehnter_sommer')
        ck('time grows the garden: tree taller, hedge at its height and closed, the raised bed there, wood grey',
           h0['apfel'] < m4['apfel'] < m9['apfel'] and m4['hecke'] > 1.7 and m4['voll'] > 0.98 and m4['kern'] and m4['hoch'] and m9['grau'] > 0, json.dumps([h0['apfel'], m4['apfel'], m9['apfel'], m4['hecke'], m4['voll'], m4['hoch'], m9['grau']]))
        b9 = J(BAUM)
        ck('the trees of today grow too: every one higher after nine years, none more than twice', all(1.0 < y / x < 2 for x, y in zip(baum0[1::3], b9[1::3]) if x) and len(b9) > 20,
           json.dumps([round(y / x, 2) for x, y in zip(baum0[1::3], b9[1::3]) if x][:40]))
        ck('the meadow flowers in the first summer and in the fifth', w0['wiese'] > 20 and m4['z']['wiese'] > 20 and w0['bild'], json.dumps([w0['wiese'], m4['z']['wiese']]))
        # the page and the care
        E("GG.zeigeFenster('jahre')")
        st()
        SAT = "(document.querySelector('#ggpop .gj-satz') || {}).textContent || ''"
        s1 = E(SAT)
        lib.page_shot(pg, OUT, '4_seite')
        pg.click('#ggpop [data-akt="jahre:wenig"]', timeout=8000)
        st()
        s2 = E(SAT)
        zw = J("GGJAHRE.zustand()")
        ck('the page: hours, tasks, harvest, bloom; „wenig Zeit“ says less work and lets nettles and grass come', 'Stunde' in s1 and s1 != s2 and zw['wild'] > 100 and E("!!document.querySelector('#ggpop [data-akt=\"jahre:kalender\"]') && !document.querySelector('#ggpop .gj-band')")  # v26-praxis: what blooms stands in „Gartenjahr“ only
           and E("document.querySelectorAll('#ggpop .gj-tab tr').length") > 6, json.dumps([s1, s2, zw['wild']], ensure_ascii=False))
        E("GG.zeigeFenster('listen'); document.querySelector('#ggpop [data-akt=zu]').click()")
        bild('5_wenig_zeit')
        gw = J("GGJAHRE.zustand()")['gras']
        E("GGJAHRE.stufe('normal')")
        zn = J("GGJAHRE.zustand()")
        ck('normal care: nothing wild, the lawn of today mown; without time it is a wild margin', zn['wild'] == 0 and zn['gras'] == 0 and gw == 7, json.dumps([zn['gras'], gw]))
        # ten years played
        n0 = E("GB3D.S ? GB3D.S.builds : 0")
        E("GGJAHRE.zeit(0); GGJAHRE.spiele(true)")
        T = J("(() => { const T = []; let n = 0; while (GGJAHRE.zustand().spiel && n++ < 600) { const a = performance.now(); GAME.step(0.05); T.push(performance.now() - a); } T.sort((x, y) => x - y); return { n, med: +T[T.length >> 1].toFixed(1), p95: +T[Math.floor(T.length * 0.95)].toFixed(1), z: GGJAHRE.zustand() }; })()")
        ck('played: ten years in about 20 seconds, then it stands still at the end', 380 <= T['n'] <= 420 and T['z']['t'] == 10 and not T['z']['spiel'], json.dumps(T))
        ck('playing builds nothing of the plan anew', E("GB3D.S ? GB3D.S.builds : 0") == n0)
        st(2)
        E("GAME.shot()")
        # (the view walks round the garden while it plays: what comes into sight for the first time – a tractor in the meadow – brings its own
        # programs; the years' own materials must not)
        neu = [x for x in J("GAME.R.info.programs.map(p => p.name + ' ' + p.cacheKey.length)") if x not in PROG0]
        ck('no new shader program for the years', not [x for x in neu if any(k in x for k in ('jahre', 'pflanzen-karten', 'hecke-', 'grau'))], json.dumps(neu)[:600])
        print('info ms/step', T['med'], T['p95'], 'calls', E("GAME.R.info.render.calls"), 'tris', E("GAME.R.info.render.triangles"), flush=True)
        E("GG.ansicht('plan')")
        st(30)
        ck('the plan says where it is too close by then', E("document.querySelectorAll('.gj-engt').length") == J("GGJAHRE.zustand()")['eng'] >= 1)
        lib.page_shot(pg, OUT, '5b_plan')
        E("GG.ansicht('vogel')")
        st(30)
        pg.click('#ggjahre [data-j=zu]', timeout=8000)
        st()
        z = J(SZ)
        same = E("JSON.stringify(window.__geo) === JSON.stringify([...GB3D.LIVE.values()].map(L => L.group.children.map(c => c.geometry && c.geometry.uuid).join()))")
        ck('closed: date, clock, ages, hedge, things and meshes as before', z['e0'] == a['e0'] and abs(z['t'] - a['t']) < 30 and z['age'] == a['age'] and z['hecke'] == a['hecke'] and z['voll'] == a['voll'] and z['hoch'] and z['grau'] == 0 and same and J(BAUM) == baum0 and not E("SITE_KLASSE.some(q => q.id === 'jahre:heute')"),
           json.dumps([a, z, same])[:900])
        bild('6_wieder_heute')
        # opened right after another season was chosen: the beds are built anew for today, and the years take them up again
        E("GGSONNE.jahreszeit('herbst')")
        st(10)
        E("GGJAHRE.zeige(true)")
        st(10)
        E(f"GGJAHRE.zeit({juni(4)})")
        st(6)
        fr = E(f"(() => {{ const L = GB3D.LIVE.get({R['beet']}), m = L.group.children.find(c => c.material === GBKARTEN.material()); return !!m && !!L.group.parent && !window.__geo.some(q => q.includes(m.geometry.uuid)); }})()")
        n1 = E("GB3D.S.builds")
        st(30)
        ck('opened from another season: the beds follow the years, nothing is built over and over', fr and E("GB3D.S.builds") == n1, json.dumps([fr, n1]))
        E("GGJAHRE.zeige(false)")
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
        lib.page_shot(pg, OUT, '99_fehler')
    ck.errors(errs)
    ck.done()

# garten-wasser2: what a brook and a pond still need – checks in the browser.
#   - the shelf „Flächen & Wege“ shows the spring stone with its picture; it is staked out as an area
#   - a spring stone at a brook's first stake: a boulder on a bed of pebbles, water on its crown and round its foot, level with
#     the brook; the brook's tip no longer misses a spring, the spring's tip sizes the pump for the brook
#   - the plan's list carries exactly one pump, a hose and a basin for the brook – the spring stone's
#   - its four sizes are its classes (a real click on the size in the properties): another pump, another price
#   - the boulder stops the walker
#   - no new shader program; what it costs to draw
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9085 --serve garten_wasser2
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_wasser2')
ck = lib.Checks('garten_wasser2')

HELP = """window.W2 = {
  // staked out as the handle does it (gg/gg_griff.js pflockSetze): pieces along the line, the next line starts where the last ends
  stecke(typ, pts, o) { const T = GBKAT.typ(typ), ids = []; let a = pts[0];
    for (let i = 1; i < pts.length; i++) { const st = GGGRIFFREIN.linie(a, pts[i], T.lim.w);
      for (const q of st) ids.push(GBAU.add(typ, q.x, q.y, { az: q.az, o: Object.assign({}, o || {}, { w: q.w }) }));
      a = GGGRIFFREIN.linienEnde(a, st); }
    return ids; },
  // a thing as it is drawn: its level, per material the mesh's material name, its program, triangles, the lowest and highest
  // world height of its vertices
  ding(id) { const L = GB3D.LIVE.get(id); if (!L || !L.own) return null; const ms = []; L.group.traverse(x => { if (x.isMesh) ms.push(x); });
    return { lvl: L.lvl, lvl0: L.lvl0, gz: L.gz, tris: L.tris, meshes: ms.length, x: L.it.x, y: L.it.y, first: L.B.facts.first, cols: L.B.cols.length,
      teile: L.own.map(e => { const p = e.g.attributes.position; let lo = 1e9, hi = -1e9; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + L.gz; lo = Math.min(lo, y); hi = Math.max(hi, y); }
        const me = ms.find(x => x.geometry === e.g), m = me && me.material, P = m && GAME.R.properties.get(m);
        return { m: e.m, name: m ? m.name : null, prog: P && P.currentProgram ? P.currentProgram.id : null, tris: p.count / 3, lo: +lo.toFixed(3), hi: +hi.toFixed(3), cast: !!(me && me.castShadow) }; }) }; },
  // the garden brook's own material and program
  bach() { let b = null; GAME.scene.traverse(x => { const m = x.material; if (b || !m || Array.isArray(m) || !m.normalMap || typeof m.customProgramCacheKey !== 'function' || (m.userData && m.userData.wasser)) return;
      try { if (m.customProgramCacheKey() === 'brook') b = m; } catch (e) {} });
    const P = b && GAME.R.properties.get(b); return b ? { prog: P && P.currentProgram ? P.currentProgram.id : null } : null; },
  // one picture drawn: draw calls and triangles of all passes
  kosten() { const I = GAME.R.info; GAME.shot(); I.autoReset = false; I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles, progs: I.programs.length }; I.autoReset = true; return o; },
  steh(x, y, yaw, pitch) { const P = GAME.P; if (P.mode !== 'walk') GBAU.view('walk'); P.x = x; P.y = y; P.feet = KERN.ground(x, y) || 0; P.yaw = yaw; P.body = yaw; P.pitch = pitch; P.vz = 0; GAME.setView3 && GAME.setView3(false); },
}"""

with lib.browser() as b:
    errs = []
    # (tier „mittel“: what Falko's laptop draws)
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def berater():
        # the adviser checks 120 ms after the last change (gb_modus.js changed → recheck): wait for it before reading its notes
        time.sleep(0.5)
        raf(1)
        return J("GBAU.warnings.map(w => [w.id, w.lvl, w.k, w.text, w.grund])")

    def blick(az, el, dist, x, y, z=0.3):
        E(f"GAME.orbit({az}, {el}, {dist}, [{x}, {y}, {z}])")
        steps(8)
        E("GAME.shot()")

    def druck(sel):
        # a real click; pressed through the DOM when the machine holds the page's frames back (viz3/test/garten_umbau.py)
        try:
            pg.click(sel, timeout=20000)
        except Exception as e:
            print('note pressed through the DOM', sel, repr(e)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        # ---- the shelf
        druck('#ggbib [data-regal=flaechen]')
        raf()
        time.sleep(1.5)
        cards = J("[...document.querySelectorAll('#ggbib .gg-card')].map(c => [c.querySelector('b').textContent, !!c.querySelector('.gg-bild img'), (c.querySelector('.gg-bild img') || {}).naturalWidth || 0, c.innerText.replace(/\\s+/g, ' ').slice(0, 90)])")
        namen = [c[0] for c in cards]
        got = [c for c in cards if c[0] == 'Quellstein']
        ck('the shelf „Flächen & Wege“ shows the spring stone after the brook, with its picture from the model and its price',
           len(got) == 1 and got[0][1] and got[0][2] == 400 and '€' in got[0][3] and 'Bachlauf' in namen and namen.index('Quellstein') > namen.index('Bachlauf'),
           json.dumps(got, ensure_ascii=False) + ' ' + json.dumps(namen, ensure_ascii=False)[:300])
        lib.page_shot(pg, OUT, 'a_regal')
        pa = J("['quellstein', 'wasserlauf', 'teich-rund'].map(id => GGGRIFF.pflockArt({ art: 'bau', id }))")
        ck('the spring stone is staked out as an area (two corners: its size is its class), a brook as a line', pa == ['flaeche', 'linie', 'flaeche'], json.dumps(pa))
        # ---- a brook of two lines on the lawn (inside the plot: the adviser has nothing else to say there)
        P = [(-8, -9), (-4.5, -8), (-2, -5.5)]
        pts = lambda Q: json.dumps([list(q) for q in Q])
        blick(215, 34, 12, -5, -7.5)
        p0 = E("GAME.R.info.programs.length")
        lauf = J(f"W2.stecke('wasserlauf', {pts(P)}, {{}})")
        steps(6)
        E("GG.waehle(null)")
        blick(215, 34, 12, -5, -7.5)
        k0 = J("W2.kosten()")
        tip = berater()
        fehlt = [w for w in tip if w[2] == 'bachlauf']
        ck('a brook without a spring stone: the tip of every piece says that one is missing – and that pump, hose and basin come with it',
           len(fehlt) == len(lauf) and all('ein Quellstein fehlt noch' in w[3] and 'kommen mit einem Quellstein in die Materialliste' in w[4] for w in fehlt), json.dumps([w[3][-60:] for w in fehlt], ensure_ascii=False))
        txt0 = E("GBAU.listText()")
        ck('… and the plan’s list has no pump yet', 'umpe' not in txt0 and 'Teichfolie' in txt0, txt0[:200])
        # ---- the spring stone at the first stake
        q = E(f"GBAU.add('quellstein', {P[0][0]} - 0.3, {P[0][1]} - 0.1, {{}})")
        steps(6)
        E("GG.waehle(null)")
        blick(235, 30, 5.2, P[0][0] + 0.6, P[0][1] + 0.1, 0.2)
        lib.page_shot(pg, OUT, 'b_quelle_am_bach')
        blick(215, 34, 12, -5, -7.5)
        k1 = J("W2.kosten()")
        lib.page_shot(pg, OUT, 'c_bach_mit_quelle')
        D, L0 = J(f"W2.ding({q})"), J(f"W2.ding({lauf[0]})")
        bp = J("W2.bach()")
        T = {t['m']: t for t in D['teile']}
        ck('the spring stone lies level, at the level of the brook’s first piece: bed, boulder, water – nothing follows the ground',
           all(m.startswith('w_') for m in T) and abs(D['lvl'] - L0['lvl']) < 1e-6 and abs(T['w_ufer']['lo'] - (D['lvl'] + 0.03)) < 2e-3 and abs(T['w_ufer']['hi'] - T['w_ufer']['lo']) < 1e-3,
           json.dumps([D['lvl'], L0['lvl'], T.get('w_ufer')]))
        ck('a boulder of 60 cm, two thirds of it above the pebbles; water wells on its crown and lies round its foot – the brook’s running water',
           0.3 < T['w_nass']['hi'] - D['lvl'] < 0.5 and T['w_nass']['lo'] < D['lvl'] + 0.03 and abs(T['w_bach']['hi'] - T['w_nass']['hi']) < 0.03 and T['w_bach']['lo'] < D['lvl'] + 0.06
           and T['w_bach']['name'] == 'bachwasser' and bool(bp) and T['w_bach']['prog'] == bp['prog'] and not T['w_bach']['cast'] and T['w_nass']['cast'],
           json.dumps([T.get('w_nass'), T.get('w_bach'), bp, D['first']]))
        p1 = E("GAME.R.info.programs.length")
        ck('no new shader program; every part is drawn', p1 == p0 and all(t['prog'] is not None for t in D['teile']), json.dumps([p0, p1, [[t['m'], t['prog']] for t in D['teile']]]))
        ck('what it costs: seven draw calls of its own (one per material), under 5000 triangles', D['meshes'] <= 7 and D['tris'] < 5000 and k1['calls'] - k0['calls'] <= 16,
           json.dumps({'meshes': D['meshes'], 'tris': D['tris'], 'vorher': k0, 'nachher': k1}))
        tip = berater()
        lt = [w for w in tip if w[2] == 'bachlauf']
        qt = [w for w in tip if w[0] == q]
        ck('with the spring stone: no piece misses one any more – pump, hose and basin stand in its list',
           len(lt) == len(lauf) and all('fehlt' not in w[3] and 'stehen beim Quellstein dieses Laufs in der Materialliste' in w[4] for w in lt), json.dumps([w[3][-50:] for w in lt], ensure_ascii=False))
        ck('the spring’s note sizes the pump for this brook: 0,5 m of water ask for 4800 to 7200 litres an hour – 6000 fits; hose and basin in numbers',
           len(qt) == 1 and qt[0][1] == 'gut' and qt[0][2] == 'quellstein' and 'passt – 6000 Liter in der Stunde, nötig sind 4800 bis 7200' in qt[0][3] and 'Schlauch: 32 mm' in qt[0][4] and 'das Becken fasst 240 Liter' in qt[0][4],
           json.dumps(qt, ensure_ascii=False)[:500])
        txt = E("GBAU.listText()")
        ck('the plan’s list: exactly one pump for the whole brook, with hose, basin and stone',
           txt.lower().count('pumpe') == 1 and 'Bachlaufpumpe 6000 l/h (65 W) – 1 Stück' in txt and 'Spiralschlauch 32 mm – 10,0 m' in txt and 'Wasserbecken 240 l mit Abdeckgitter' in txt and 'Quellstein 60 cm, gebohrt' in txt,
           txt[txt.find('Quellstein'):][:420])
        # ---- its size is its class: a real click on the smallest size in the properties
        E(f"GG.waehle('bau', {q})")
        raf()
        time.sleep(0.4)
        chips = J("[...document.querySelectorAll('#ggeig [data-gr]')].map(c => [c.textContent, c.dataset.gr, c.getAttribute('aria-pressed')])")
        ck('the properties offer its four sizes: allein, für ein Rinnsal, für einen Bach (chosen), für einen breiten Bach',
           [c[0] for c in chips] == ['allein', 'für ein Rinnsal', 'für einen Bach', 'für einen breiten Bach'] and [c[2] for c in chips] == ['false', 'false', 'true', 'false'], json.dumps(chips, ensure_ascii=False))
        lib.page_shot(pg, OUT, 'd_eigenschaften')
        druck('#ggeig [data-gr="1,1"]')
        steps(4)
        raf()
        tip = berater()
        qt = [w for w in tip if w[0] == q and w[2] == 'quellstein']
        txt2 = E("GBAU.listText()")
        o = J(f"GBAU.built(GBAU.state.items.find(i => i.id === {q})).o")
        ck('the smallest size at the same brook: its small pump is in the list now, and the adviser says which size the brook needs',
           o['w'] == 1 and o['d'] == 1 and 'Quellsteinpumpe 600 l/h (8 W) – 1 Stück' in txt2 and txt2.lower().count('pumpe') == 1 and len(qt) == 1 and qt[0][1] == 'hint'
           and 'die Pumpe in der Liste schafft 600' in qt[0][3] and 'Größe „für einen Bach“ wählen' in qt[0][3], json.dumps([o['w'], o['d'], qt], ensure_ascii=False)[:400])
        druck('#ggeig [data-gr="1.4,1.4"]')
        steps(4)
        E("GG.waehle(null)")
        # ---- the boulder stops the walker: from 2 m south of it straight north (yaw 0) for two seconds
        E(f"W2.steh({D['x']}, {D['y']} - 2, 0, -12)")
        steps(4)
        w0 = J("GAME.step(0.05)")
        w1 = J("GAME.step(2.0, 1)")
        ck('the boulder stops the walker (two seconds of walking towards it end before it)', w1['y'] > w0['y'] + 0.8 and w1['y'] < D['y'] - 0.3, json.dumps([w0, w1, D['y']]))
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'e_zu_fuss')
        # ---- alone on the lawn, in its smallest size
        allein = E("GBAU.add('quellstein', -6, -12, { o: { w: 1, d: 1 } })")
        steps(6)
        E("GG.waehle(null)")
        blick(240, 28, 4.2, -6, -12, 0.15)
        lib.page_shot(pg, OUT, 'f_allein')
        A = J(f"W2.ding({allein})")
        at = [w for w in berater() if w[0] == allein]
        ck('a spring stone alone: the smallest size on the level of the lawn, a boulder of 40 cm; the adviser: the water runs in a circle',
           abs(A['lvl']) < 0.02 and 0.2 < A['first'] < 0.36 and len(at) == 1 and at[0][1] == 'tipp' and '600 Liter in der Stunde, 8 W' in at[0][3] and 'Becken fasst 90 Liter' in at[0][4],
           json.dumps([A['lvl'], A['first'], at], ensure_ascii=False)[:400])
        p2 = E("GAME.R.info.programs.length")
        ck('still no new shader program', p2 == p0, json.dumps([p0, p2]))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

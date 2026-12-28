# feat/gartenbau: the mode „Garten & Bau planen“ (gbau/gb_modus.js). Nothing at the start; the mode with its bar and panel over the plan
# view; a garden hut chosen in the catalogue and set; its options change plan and 3D garden; walls stop the walker, the door opens; the
# adviser (boundary, stove, building law); the timber list with a rough cost; the views Plan, 3D, Begehen; undo; the plan survives a
# reload and stands in the garden without the mode; small things of the garden (raised bed, hot tub); drafts A, B, C; the dimensioned
# plan for printing; the adviser's remarks are seen; areas and beds follow the ground; ready-made groups. Pictures in out/gartenbau/ (page pictures *.png with the panel, 3D pictures *.jpg).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8965 --serve gartenbau
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('gartenbau')
ck = lib.Checks('gartenbau')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def page_shot(name):
        # optional by design (lib.page_shot): on Actions a page screenshot is sometimes held back past any time-out
        steps(3)
        lib.page_shot(pg, OUT, name)

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        st = J("({ panel: !!document.getElementById('gbau'), n: GB3D.S.n, on: GBAU.on, scen: !!KERN.scenario('gartenbau'), btn: !!document.getElementById('gbaubtn') })")
        ck('nothing at the start: no panel, no building, the mode off; the scenario and the menu button are there',
           not st['panel'] and st['n'] == 0 and not st['on'] and st['scen'] and st['btn'], json.dumps(st))
        progs0 = E("(GAME.R.info.programs || []).length")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        st = J("""({ on: GBAU.on, mode: GAME.P.mode, bar: !document.getElementById('gbbar').hidden, panel: !document.getElementById('gbau').hidden,
          cards: document.querySelectorAll('#gbau .gb-card').length, groups: document.querySelectorAll('#gbau h4').length, kat: document.body.dataset.gbkat,
          gplanHidden: !document.getElementById('gplan') || getComputedStyle(document.getElementById('gplan')).display === 'none' })""")
        ck('the mode: bar and panel over the plan view, the catalogue with all types in groups, the plants\' panel out of the way',
           st['on'] and st['mode'] == 'top' and st['bar'] and st['panel'] and st['cards'] >= 19 and st['groups'] >= 5 and st['kat'] == 'bauten' and st['gplanHidden'], json.dumps(st))
        page_shot('a_katalog')
        # choose in the catalogue (a click), set it (API – the tap in the plan goes through world/siteplan.js)
        E("document.querySelector('#gbau .gb-card[data-arm=laube]').click()")
        arm = E("GBAU.ui.arm")
        E("GBAU.arm(null)")
        a = E("GBAU.add('laube', 4, -30, {})")
        steps(8)
        time.sleep(0.4)
        steps(3)
        st = J(f"""(() => {{ const i = GB3D.info({a}); return {{ arm: '{arm}', sel: GBAU.ui.sel, tris: i.tris, meshes: i.meshes, doors: i.doors.length, first: i.facts.first,
          svg: document.querySelectorAll('#topsvg .gb-f').length, door: document.querySelectorAll('#topsvg .gb-door').length, handle: document.querySelectorAll('#topsvg .gb-h').length,
          name: (document.querySelector('#gbau .gb-selh b') || {{}}).textContent, cols: GAME.COLS ? 0 : 0 }}; }})()""")
        ck('a garden hut chosen and set: it stands in the 3D garden, its outline, door and turning handle in the plan, its properties in the panel',
           st['arm'] == 'laube' and st['sel'] == a and st['tris'] > 2000 and st['meshes'] >= 8 and st['doors'] == 1 and st['svg'] == 1 and st['door'] == 1 and st['handle'] == 1 and st['name'] == 'Gartenlaube', json.dumps(st))
        page_shot('b_plan_laube')
        # options by clicks in the panel: mono-pitch roof, another colour, the large size, a porch
        b0 = E("GB3D.S.builds")
        first0 = st['first']
        E("document.querySelector('#gbau [data-set=dach][data-v=pult]').click()")
        E("document.querySelector('#gbau [data-set=farbe][data-v=schwarz]').click()")
        E("document.querySelector('#gbau [data-gr=\"4,3\"]').click()")
        E("document.querySelector('#gbau [data-set=veranda][data-v=\"1.8\"]').click()")
        steps(6)
        st = J(f"""(() => {{ const it = GBAU.state.items[0], B = GBAU.built(it), i = GB3D.info({a}); return {{ o: it.o, w: B.o.w, d: B.o.d, dach: B.o.dach, farbe: B.o.farbe, ver: B.foot.ver,
          first: i.facts.first, builds: GB3D.S.builds, ver2: document.querySelectorAll('#topsvg .gb-ver').length }}; }})()""")
        ck('options change it at once: roof, colour, size, porch – built anew, the porch in the plan',
           st['dach'] == 'pult' and st['farbe'] == 'schwarz' and st['w'] == 4 and st['d'] == 3 and st['ver'] == 1.8 and st['builds'] >= b0 + 3 and st['ver2'] == 1 and st['first'] != first0, json.dumps(st))
        # the walker: walls are colliders of the walk grid, the floor a walk surface, the door a door of the walk controller
        st = J(f"""(() => {{ const it = GBAU.state.items[0], B = GBAU.built(it), r = GB3D.rotOf(it), k = GB3D.info({a}).doors[0], d = DOORS[k];
          const inside = GB3D.toSite(r, 0, 0), wall = GB3D.toSite(r, B.o.w / 2 - 0.04, 0);
          return {{ key: k, kind: d && d.kind, t: d && d.t, cols: GB3D.LIVE.get({a}).B.cols.length, walks: GB3D.LIVE.get({a}).B.walks.length,
            floor: KERN.floor ? KERN.floor(inside[0], inside[1]) : null }}; }})()""")
        E(f"DOORS['{st['key']}'].target = 1")
        for i in range(30):
            steps(2)
        t1 = E(f"DOORS['{st['key']}'].t")
        ck('walls, floor and the door are the walker\'s: colliders, walk surfaces, a hinged door that opens',
           st['kind'] == 'hinge' and st['cols'] >= 8 and st['walks'] >= 2 and t1 > 0.95, json.dumps(st) + ' t ' + str(t1))
        # the adviser: a sauna 1 m from the east boundary – 3 m (stove), the chimney sweep, building law in the Außenbereich
        s = E("""(() => { const g = GPLAN.site().boundary; let best = null; for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (!best || L > best.L) best = { L, p, q }; } const m = [(best.p[0] + best.q[0]) / 2, (best.p[1] + best.q[1]) / 2], n = [-(best.q[1] - best.p[1]) / best.L, (best.q[0] - best.p[0]) / best.L];
          let c = [m[0] + n[0] * 2.4, m[1] + n[1] * 2.4]; if (!GBREGELN.inP(c, g)) c = [m[0] - n[0] * 2.4, m[1] - n[1] * 2.4]; return GBAU.add('sauna', c[0], c[1], {}); })()""")
        steps(4)
        time.sleep(0.4)
        E("GBAU.recheck()")
        W = J("GBAU.warnings.map(w => [w.id, w.lvl, w.k])")
        ks = [w[2] for w in W if w[0] == s]
        ck('the adviser: 3 m to the boundary with a stove, the chimney sweep, building law for the whole plan',
           'grenze-3m' in ks and 'ofen' in ks and any(w[2] == 'aussenbereich' and w[0] is None for w in W), json.dumps(W)[:500])
        E("GBAU.select(0); GBAU.ui.tab = 'hinweise'; GBAU.select(0)")
        page_shot('c_hinweise')
        # the timber and material list with a rough cost
        txt = E("GBAU.listText()")
        ck('the timber and material list: posts, areas, round timber from one\'s own wood, a rough cost for both buildings',
           'Pfosten 7/7' in txt and 'Festmeter Rundholz' in txt and 'Saunaofen' in txt and 'Zusammen:' in txt and '€' in txt, txt[:300])
        E("GBAU.select(0); GBAU.ui.tab = 'listen'; GBAU.select(0)")
        page_shot('d_liste')
        # views: from outside, on foot inside, back to the plan
        E(f"GBAU.select({a}); GBAU.view('3d')")
        steps(10)
        time.sleep(0.4)
        m3 = E("GAME.P.mode")
        page_shot('e_3d')
        lib.shot(pg, OUT, 'e_3d_laube')
        E(f"GBAU.select({s}); GBAU.view('3d')")
        steps(8)
        lib.shot(pg, OUT, 'f_3d_sauna')
        E(f"GBAU.select({a}); GBAU.view('walk')")
        steps(10)
        mw = E("GAME.P.mode")
        lib.shot(pg, OUT, 'g_vor_der_tuer')
        E(f"""(() => {{ const it = GBAU.state.items.find(i => i.id === {s}), B = GBAU.built(it), r = GB3D.rotOf(it), p = GB3D.toSite(r, 0.3, B.foot.hy - 0.5);
          GAME.P.x = p[0]; GAME.P.y = p[1]; GAME.P.feet = (KERN.ground(p[0], p[1]) || 0) + 0.25; GAME.P.yaw = (GBREGELN.frontDeg(it) + 180) % 360; GAME.P.pitch = -14; GAME.P.body = GAME.P.yaw;
          GAME.setView3 && GAME.setView3(false); }})()""")
        steps(10)
        time.sleep(0.3)
        lib.shot(pg, OUT, 'h_in_der_sauna')
        E("GBAU.view('plan')")
        steps(6)
        ck('the views: 3D from outside, on foot, back in the plan', m3 == 'orbit' and mw == 'walk' and E("GAME.P.mode") == 'top', f'{m3} {mw}')
        # undo, then the plan survives a reload and stands without the mode
        E(f"GBAU.remove({s})")
        n1 = E("GBAU.state.items.length")
        E("GBAU.undo()")
        steps(3)
        ck('undo brings a removed building back', n1 == 1 and E("GBAU.state.items.length") == 2 and E("GB3D.S.n") == 2, str(n1))
        # small things of the garden: a raised bed lying north–south, a hot tub – in the plan without a roof line, few options, their own advice
        hb = E("GBAU.add('hochbeet', -3, -24, { az: 0 })")
        bz = E("GBAU.add('badezuber', 10, -25, {})")
        steps(6)
        time.sleep(0.3)
        E("GBAU.recheck()")
        E(f"GBAU.select({hb})")
        steps(3)
        # (garten-pflanzen, V20s: the raised bed's plants are pictures of the bed atlas – fewer triangles than the balls they replaced)
        st = J(f"""(() => {{ const W = GBAU.warnings, i = GB3D.info({hb}), z = GB3D.info({bz}); let karten = 0;
          GB3D.LIVE.get({hb}).group.traverse(o => {{ if (o.isMesh && o.material && (o.material.name === 'pflanzen-karten' || o.material.name === 'gruen')) karten++; }}); return {{ tris: i.tris, ztris: z.tris, first: i.facts.first, karten, bereit: GBKARTEN.bereit,
          klein: document.querySelectorAll('#topsvg .gb-f.klein').length, roofs: document.querySelectorAll('#topsvg .gb-roof').length, n: GBAU.state.items.length,
          dach: !!document.querySelector('#gbau [data-set=dach]'), tuer: !!document.querySelector('#gbau [data-set=tuer]'), h: !!document.querySelector('#gbau [data-num=h]'),
          name: (document.querySelector('#gbau .gb-selh b') || {{}}).textContent, cards: document.querySelectorAll('#gbau .gb-card').length,
          beet: (W.find(w => w.id === {hb} && w.k === 'beet-sonne') || {{}}).lvl, zuber: W.some(w => w.id === {bz} && w.k === 'zuber-wasser'),
          permit: W.filter(w => w.k === 'aussenbereich').map(w => w.text)[0] }}; }})()""")
        txt = E("GBAU.listText()")
        ck('small things: a raised bed and a hot tub stand in the garden, drawn without a roof line, with size options only, their own advice and list rows; they need no permit',
           st['tris'] > 150 and (st['karten'] >= 1 or not st['bereit']) and st['ztris'] > 300 and st['klein'] == 2 and st['roofs'] == st['n'] - 2 and not st['dach'] and not st['tuer'] and st['h'] and st['name'] == 'Hochbeet'
           and st['beet'] == 'gut' and st['zuber'] and 'die 2 geplanten' in (st['permit'] or '') and 'Lärchenbohlen' in txt and 'Badefass' in txt, json.dumps(st, ensure_ascii=False))
        page_shot('i_hochbeet')
        E(f"GBAU.select({bz}); GBAU.view('3d')")
        steps(10)
        time.sleep(0.4)
        steps(3)
        lib.shot(pg, OUT, 'j_badezuber')
        E("GBAU.view('plan')")
        steps(6)
        # drafts A, B, C: a copy into B, B changed, A untouched; the garden shows the draft chosen
        nA = E("GBAU.state.items.length")
        okc = E("GBAU.draftCopy('B')")
        E("document.querySelector('#gbau .gb-entw [data-entw=B]').click()")
        steps(4)
        E(f"GBAU.remove({bz})")
        steps(3)
        stB = J("({ cur: GBAU.state.entw.cur, n: GBAU.state.items.length, live: GB3D.S.n, pressed: document.querySelector('#gbau .gb-entw [aria-pressed=true]').dataset.entw })")
        E("GBAU.draft('C')")
        steps(3)
        stC = J("({ cur: GBAU.state.entw.cur, n: GBAU.state.items.length, live: GB3D.S.n })")
        E("GBAU.draft('A')")
        steps(4)
        stA = J("({ cur: GBAU.state.entw.cur, n: GBAU.state.items.length, live: GB3D.S.n, chips: [...document.querySelectorAll('#gbau .gb-entw [data-entw]')].map(b => b.textContent) })")
        ck('drafts: A copied to B and changed there, C empty, A as it was; the garden shows the draft chosen',
           okc and stB == {'cur': 'B', 'n': nA - 1, 'live': nA - 1, 'pressed': 'B'} and stC == {'cur': 'C', 'n': 0, 'live': 0} and stA['cur'] == 'A' and stA['n'] == nA and stA['live'] == nA
           and stA['chips'] == ['A' + str(nA), 'B' + str(nA - 1), 'C'], json.dumps([stB, stC, stA]))
        # the drafts side by side in the list tab
        E("GBAU.select(0); GBAU.ui.tab = 'listen'; GBAU.select(0)")
        steps(2)
        vg = J("""(() => { const t = document.querySelector('#gbau .gb-vgl'); if (!t) return null; const rows = [...t.querySelectorAll('tr')].map(r => [...r.children].map(c => c.textContent.trim()));
          return { rows: rows.length, head: rows[0], teile: rows[1], cur: t.querySelectorAll('td.cur').length, euro: rows[4].filter(c => c.includes('€')).length }; })()""")
        ck('the drafts side by side: parts, buildings, timber, cost and warnings of A, B and C in one table',
           bool(vg) and vg['rows'] == 8 and vg['head'][1:] == ['A', 'B', 'C'] and vg['teile'] == ['Teile', str(nA), str(nA - 1), '–'] and vg['cur'] == 8 and vg['euro'] == 2,
           json.dumps(vg, ensure_ascii=False))
        page_shot('k_vergleich')
        # the dimensioned plan for printing
        E("GBAU.recheck()")
        mp = E("GBAU.massplan()")
        ck('the dimensioned plan: boundary, every planned thing with its number, sizes and distance to the boundary, a table with cost, the print button',
           mp.count('class="neu') == nA and mp.count('class="mass"') == nA and '<svg' in mp and 'Entwurf A' in mp and mp.count('<tr>') == nA + 1 and 'Hochbeet' in mp and 'Saunahaus' in mp
           and 'onclick="print()"' in mp and 'zur Grenze' in mp and '€' in mp, mp[:200])
        open(os.path.join(OUT, 'massplan.html'), 'w', encoding='utf-8').write(mp)
        pp = b.new_page(viewport={'width': 1000, 'height': 1300})
        pp.set_content(mp)
        try:
            pp.screenshot(path=os.path.join(OUT, 'k_massplan.png'), full_page=True, timeout=40000)
            print('shot k_massplan', flush=True)
        except Exception as ex:
            print('no shot k_massplan (optional):', repr(ex)[:160], flush=True)
        pp.close()
        # the adviser's remarks are seen: the page's own class .hint (key hints, hidden in the plan view) must not catch them
        E("GBAU.select(0); GBAU.ui.tab = 'hinweise'; GBAU.select(0)")
        steps(2)
        st = J("""(() => { const li = [...document.querySelectorAll('#gbau .gb-warns li')], f = [...document.querySelectorAll('#topsvg .gb-f')];
          return { n: li.length, w: GBAU.warnings.length, seen: li.filter(e => e.offsetParent !== null && getComputedStyle(e).display !== 'none').length,
            hints: li.filter(e => e.classList.contains('lv-hint')).length, svg: f.length, svgSeen: f.filter(e => getComputedStyle(e).display !== 'none').length,
            flagged: f.filter(e => e.classList.contains('lv-hint') || e.classList.contains('lv-warn')).length }; })()""")
        ck('every remark of the adviser is seen in the list and every outline in the plan – also those with a hint',
           st['n'] == st['w'] and st['seen'] == st['n'] and st['hints'] >= 2 and st['svg'] == st['svgSeen'] and st['flagged'] >= 1, json.dumps(st))
        # areas lie on the ground and follow it; a vegetable bed is planted; nothing of them stops the walker
        n0 = E("GBAU.state.items.length")
        gm = E("GBAU.add('gemuese', -3, 22, {})")
        rs = E("GBAU.add('rasen', 4, 26, { o: { w: 10, d: 6 } })")
        steps(6)
        time.sleep(0.3)
        E("GBAU.recheck()")
        # garten-pflanzen (V20s): a lawn is no green plane any more – the vegetation template's mown lawn grows there (the class stamped
        # for bewuchs/bw_karte.js: window.SITE_KLASSE); a bed is planted with the pictures of the bed atlas (gbau/gb_karten.js)
        # natur-ernte (23.12.2026): vegetables and herbs of the planned beds are real small plants now (material 'gruen'), no pictures any more
        st = J(f"""(() => {{ const L = GB3D.LIVE.get({rs}), K = (window.SITE_KLASSE || []).find(q => q.id === 'gbau:{rs}'), G = GB3D.LIVE.get({gm});
          let karten = 0; G.group.traverse(o => {{ if (o.isMesh && o.material && (o.material.name === 'pflanzen-karten' || o.material.name === 'gruen')) karten++; }});
          const W = GBAU.warnings; return {{ own: L.own.length, klasse: K ? K.k : null, rect: K ? [K.r.hx, K.r.hy] : null, cols: L.B.cols.length, fl: document.querySelectorAll('#topsvg .gb-f.fl').length,
            tipp: W.filter(w => w.id === {gm} && w.lvl === 'tipp').length, tris: GB3D.info({gm}).tris, karten, bereit: GBKARTEN.bereit, h: !!document.querySelector('#gbau [data-num=h]'),
            name: (document.querySelector('#gbau .gb-selh b') || {{}}).textContent }}; }})()""")
        ck("areas: a lawn of 10 × 6 m is the template's mown lawn (class 1 over its outline, no plane), a vegetable bed is planted with pictures; both in the plan, no colliders, a tip from the adviser",
           st['klasse'] == 1 and st['rect'] == [5, 3] and st['cols'] == 0 and st['fl'] == 2 and st['tipp'] == 1 and st['tris'] > 300 and (st['karten'] >= 1 or not st['bereit'])
           and not st['h'] and st['name'] == 'Rasenfläche', json.dumps(st, ensure_ascii=False))
        E(f"GBAU.select({gm}); GBAU.view('3d')")
        steps(10)
        time.sleep(0.4)
        steps(3)
        lib.shot(pg, OUT, 'm_gemuesebeet')
        E("GBAU.view('plan')")
        steps(6)
        # a ready-made group: chosen in the catalogue, set in one piece, taken back with one undo
        E("document.querySelector('#gbau [data-tab=katalog]').click()")
        E("document.querySelector('#gbau [data-grp=vorlagen]').click()")
        cards = E("document.querySelectorAll('#gbau .gb-card').length")
        E("document.querySelector('#gbau .gb-card[data-arm=\"v:saunaplatz\"]').click()")
        armed = E("GBAU.ui.arm")
        E("GBAU.arm(null)")
        ids = J("GBAU.addGroup('saunaplatz', 2, 24)")
        steps(6)
        time.sleep(0.4)
        stv = J("({ n: GBAU.state.items.length, live: GB3D.S.n, tab: GBAU.ui.tab })")
        page_shot('n_vorlage')
        # „3D“ right after it shows the group just set (nothing chosen), „Begehen“ stands before it
        E("GBAU.view('3d')")
        steps(8)
        time.sleep(0.4)
        steps(3)
        f3 = J("({ tgt: GAME.P.tgt.slice(0, 2), r: GAME.P.r, mode: GAME.P.mode })")
        lib.shot(pg, OUT, 'n_vorlage_3d')
        E("GBAU.view('walk')")
        steps(6)
        fw = J("({ d: +Math.hypot(GAME.P.x - 2, GAME.P.y - 24).toFixed(1), mode: GAME.P.mode })")
        E("GBAU.view('plan')")
        steps(6)
        ck('after a ready-made group „3D“ shows it from close by and „Begehen“ stands before it',
           f3['tgt'] == [2, 24] and f3['r'] == 26 and f3['mode'] == 'orbit' and fw['d'] == 11 and fw['mode'] == 'walk', json.dumps([f3, fw]))
        E("GBAU.undo()")
        steps(3)
        ck('a ready-made group: every one of them in the catalogue, chosen there, set in one piece (the adviser speaks), taken back with one undo',
           cards == E("GBKAT.VORLAGEN.length") >= 6 and armed == 'v:saunaplatz' and len(ids) == 4 and stv['n'] == n0 + 6 and stv['live'] == stv['n'] and stv['tab'] == 'hinweise' and E("GBAU.state.items.length") == n0 + 2,
           json.dumps([cards, armed, ids, stv]))
        # a pond: its water lies level on falling ground, the adviser (who asks the terrain) says so; „Heranholen“ brings the plan close
        tp = E("GBAU.add('teich', 4, 26, {})")
        steps(6)
        time.sleep(0.3)
        E("GBAU.recheck()")
        E(f"GBAU.select({tp})")
        steps(2)
        st = J(f"""(() => {{ const L = GB3D.LIVE.get({tp}), w = L.own.find(e => e.m === 'w_wasser').g.attributes.position; let lo = 1e9, hi = -1e9;
          for (let i = 0; i < w.count; i++) {{ lo = Math.min(lo, w.getY(i)); hi = Math.max(hi, w.getY(i)); }}
          const th0 = GAME.P.th; document.querySelector('#gbau [data-gb=zoom]').click();
          return {{ flat: +(hi - lo).toFixed(3), relief: +GB3D.info({tp}).relief.toFixed(2), hang: GBAU.warnings.some(w => w.id === {tp} && w.k === 'teich-hang'),
            tipp: GBAU.warnings.some(w => w.id === {tp} && w.k === 'teich'), th0: +th0.toFixed(1), th1: +GAME.P.th.toFixed(1) }}; }})()""")
        steps(4)
        page_shot('o_teich_nah')
        ck('a pond on falling ground: its water lies level, the adviser names the fall; „Heranholen“ brings the plan close to it',
           st['flat'] < 0.02 and st['relief'] > 0.3 and st['hang'] and st['tipp'] and st['th1'] < st['th0'] * 0.5, json.dumps(st))
        E("GBAU.view('plan')")
        steps(3)
        time.sleep(0.3)
        steps(3)
        # a hedge half a metre inside the boundary: the neighbour law asks for 0.75 m at 1.6 m height; it stops the walker
        hk = E("""(() => { const g = GPLAN.site().boundary; let best = null; for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (!best || L > best.L) best = { L, p, q }; } const m = [(best.p[0] + best.q[0]) / 2, (best.p[1] + best.q[1]) / 2], n = [-(best.q[1] - best.p[1]) / best.L, (best.q[0] - best.p[0]) / best.L];
          let c = [m[0] + n[0] * 0.5, m[1] + n[1] * 0.5]; if (!GBREGELN.inP(c, g)) c = [m[0] - n[0] * 0.5, m[1] - n[1] * 0.5];
          return GBAU.add('hecke', c[0], c[1], { az: ((Math.atan2(best.q[0] - best.p[0], best.q[1] - best.p[1]) * 180) / Math.PI + 360) % 360 }); })()""")
        steps(4)
        time.sleep(0.3)
        E("GBAU.recheck()")
        st = J(f"""(() => {{ const w = GBAU.warnings.find(w => w.id === {hk} && w.k === 'hecke-grenze') || {{}}, L = GB3D.LIVE.get({hk});
          return {{ lvl: w.lvl, text: w.text, law: /§ 45/.test(w.grund || ''), cols: L.B.cols.length, own: !!L.own, hin: !!document.querySelector('#gbau [data-num=h]'), gr: document.querySelectorAll('#gbau [data-gr]').length }}; }})()""")
        ck('a hedge half a metre from the boundary: a warning with the distance the neighbour law asks for at its height; it lies on the ground and stops the walker; its height can be set',
           st['lvl'] == 'warn' and '0,75 m' in (st['text'] or '') and st['law'] and st['cols'] == 1 and st['own'] and st['hin'] and st['gr'] == 3, json.dumps(st, ensure_ascii=False))
        E(f"GBAU.remove({hk})")
        E(f"GBAU.remove({tp}); GBAU.remove({gm}); GBAU.remove({rs})")
        steps(3)
        # an empty draft: the outline follows the pointer before the first thing is set (a real mouse over the plan)
        E("GBAU.draft('C')")
        steps(2)
        pg.click('#gbau [data-tab=katalog]')
        pg.click('#gbau [data-grp=alle]')
        pg.click('#gbau .gb-card[data-arm=laube]')
        pg.mouse.move(560, 500)
        time.sleep(0.15)
        pg.mouse.move(600, 520)
        time.sleep(0.3)
        steps(2)
        gh = J("({ n: GBAU.state.items.length, ghost: document.querySelectorAll('#topsvg .gb-f.ghost').length, hover: !!GBAU.ui.hover })")
        E("GBAU.arm(null); GBAU.draft('A')")
        steps(3)
        ck('an empty plan: the chosen thing\'s outline follows the pointer', gh['n'] == 0 and gh['ghost'] == 1 and gh['hover'], json.dumps(gh))
        E("GBAU.select(0); GBAU.ui.tab = 'katalog'; GBAU.ui.grp = 'alle'; GBAU.select(0)")
        page_shot('l_katalog')
        E("document.querySelector('#gbau [data-grp=\"Flächen und Beete\"]').click()")
        page_shot('l_katalog_flaechen')
        progs1 = E("(GAME.R.info.programs || []).length")
        print('programs', progs0, '->', progs1, 'draw', J("GB3D.S"), flush=True)
        E("GBAU.exit()")
        steps(4)
        ck('leaving the mode: bar and panel gone, the buildings stay in the garden',
           E("document.getElementById('gbbar').hidden && document.getElementById('gbau').hidden && !GBAU.on") and E("GB3D.S.n") == 4, '')
        pg.reload()
        lib.garten(pg, port)
        steps(10)
        for i in range(20):
            if E("GB3D.S.n") == 4:
                break
            steps(4)
            time.sleep(0.3)
        st = J("({ n: GB3D.S.n, items: GBAU.state.items.length, on: GBAU.on, panel: !!document.getElementById('gbau'), cur: GBAU.state.entw.cur, b: (GBAU.state.entw.rest.B || { items: [] }).items.length })")
        ck('after a reload the planned buildings stand in the garden – without the mode, without its panel; the drafts are kept',
           st['n'] == 4 and st['items'] == 4 and not st['on'] and not st['panel'] and st['cur'] == 'A' and st['b'] == 3, json.dumps(st))
        E("GBAU.state.items.slice().forEach(i => GBAU.remove(i.id))")
    except Exception as ex:
        ck('section ran: gartenbau', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()

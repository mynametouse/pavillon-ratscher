# feat/garten-listen, step 2: the year slider (tool „Jahr“ over the view, gg/gg_projekte.js) in the workplace of the garden mode (`?gg=1`).
# Three things with years and states and a tree: the tool with a real mouse shows the garden of this year – the idea and next year's
# raised bed leave the 3D garden, their doors and colliders go, the sauna of this year stays; ▶ one year on; the slider dragged with the
# mouse to 2040: the tree that much older and taller, the wood of things older than three years grey without a new shader program; in
# the plan the idea and later things veiled with their year; „Heute“ restores everything exactly (groups, doors, colliders, floors, the
# planner's age, no grey wood, no veil). Pictures in out/garten_listen_jahr/ (3D pictures *.jpg, page pictures *.png – optional).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9081 --serve garten_listen_jahr
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_listen_jahr')
ck = lib.Checks('garten_listen_jahr')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def settle(n=4):
        steps(n)
        raf()

    def page_shot(name):
        """a picture of the page for the eye – never a condition of a check"""
        steps(2)
        raf()
        lib.page_shot(pg, OUT, name)

    MISS = []

    def click(sel):
        """a real click; where something lies over the control, a click by script (counted)"""
        try:
            pg.click(sel, timeout=5000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[:120])
            E("document.querySelector(%s).click()" % json.dumps(sel))
        raf()

    try:
        lib.boot(pg, port, '?modus=garten&gg=1')
        E("localStorage.removeItem('pav-gbau-v1')")
        settle(10)
        # natur-jahre (22.12.2026): the tool „Jahr“ gave way to „Jahre“ in the bar (gg/gg_jahre.js, own test natur_jahre); this slider stays for the
        # list and for „Jahre“, which moves the things of a year through it – so the test calls it by name
        ck('the year slider is there, nothing made before it is used', E("!document.querySelector('#ggwerk [data-w=jahr]') && !!document.querySelector('#ggtop [data-knopf=jahre]') && !document.getElementById('ggjahr') && GGPROJEKTE.jahrNun === null"))
        E("GBAU.clear(); GPLAN.plannedClear && GPLAN.plannedClear()")
        settle()
        H = E("GGPROJEKTE.heute()")
        # the arbour an idea of next year, the raised bed next year, the sauna this year (no year of its own)
        a = E(f"GBAU.add('laube-veranda', 4, -30, {{ az: 180, o: {{ jahr: {H + 1}, stand: 'idee' }} }})")
        hb = E(f"GBAU.add('hochbeet', -3, -24, {{ az: 0, o: {{ jahr: {H + 1} }} }})")
        sa = E("GBAU.add('sauna', 10, -26, {})")
        settle(6)
        pg.wait_for_function("GPLAN.ready", timeout=60000)
        pid = E("GPLAN.data.db.list.find(p => p.schicht === 'baum').id")
        pi = E(f"GPLAN.add('{pid}', 6.5, -21, {{ jahr: {H + 1} }})")
        settle(4)
        E(f"GG.waehle(null); GG.ansicht('vogel', {{ ganz: true }})")
        settle(40)
        ck('the plan: an idea and a raised bed of next year, a sauna of this year, a tree planted next year',
           J(f"[GBAU.state.items.map(i => i.o), GPLAN.state.items[{pi}].jahr]") == [[{'jahr': H + 1, 'stand': 'idee'}, {'jahr': H + 1}, {}], H + 1])
        GRP = f"""(() => {{ const v = i => {{ const L = GB3D.LIVE.get(i); return L ? [L.group.visible, L.doors.length] : null; }};
          const cols = GAME.COL.filter(e => e[6] === 'gbau' && e[5] > e[4]).length, walks = GAME.WALK.filter(e => e[9] && e[4] > -40).length;
          const grau = [...GB3D.LIVE.values()].reduce((n, L) => n + L.group.children.filter(c => c.userData && c.userData.ggGrau0).length, 0);
          const e = GPLAN.entries().find(q => q.i === {pi});
          return {{ a: v({a}), hb: v({hb}), sa: v({sa}), cols, walks, grau, age: GPLAN.state.age, tree: e ? e.age : 'x', jahr: GGPROJEKTE.jahrNun, weg: GGPROJEKTE.jahrWeg.sort((x, y) => x - y),
            bar: (() => {{ const b = document.getElementById('ggjahr'); return b && !b.hidden ? {{ y: b.querySelector('.gg-projekte-jz').textContent, t: b.querySelector('.gg-projekte-jt').textContent, r: b.querySelector('input').value }} : null; }})(),
            chip: document.body.dataset.ggJahr === '1' ? 'on' : '' }}; }})()"""
        g0 = J(GRP)
        colsSa = E(f"GB3D.LIVE.get({sa}).B.cols.length")
        print('heute', H, 'g0', json.dumps(g0), flush=True)
        lib.shot(pg, OUT, 'j0_alles')
        E('GGPROJEKTE.jahrAn(true)')
        raf()
        settle()
        g1 = J(GRP)
        lib.shot(pg, OUT, f'j1_{H}')
        page_shot('j1_regler')
        ck(f'the tool „Jahr“: the slider at {H}; the idea and next year\'s raised bed leave the garden, their doors and colliders go; the sauna stays',
           g0['jahr'] is None and g1['jahr'] == H and g1['bar'] is not None and g1['bar']['y'] == str(H) and 'on' in g1['chip']
           and g1['a'] == [False, 0] and g1['hb'] == [False, 0] and g1['sa'][0] is True and g1['sa'][1] == g0['sa'][1] and g1['weg'] == sorted([a, hb])
           and g1['cols'] == colsSa and g1['cols'] < g0['cols'] and g1['tree'] is None, json.dumps([g0, g1], ensure_ascii=False))
        click('#ggjahr [data-jahr="+"]')
        settle()
        g2 = J(GRP)
        lib.shot(pg, OUT, f'j2_{H + 1}')
        p0 = E("(GAME.R.info.programs || []).length")
        ck('▶ one year on: the raised bed is there, the idea stays away; the tree is planted that year',
           g2['jahr'] == H + 1 and g2['hb'][0] is True and g2['a'][0] is False and g2['weg'] == [a] and g2['age'] == 1 and g2['tree'] == 0, json.dumps(g2))
        # the slider dragged with the mouse to the end
        E("document.querySelector('#ggjahr input').__mark = 1")
        bb = pg.locator('#ggjahr input').bounding_box()
        lo, hi = H, 2040
        xat = lambda v: bb['x'] + 8 + (bb['width'] - 16) * (v - lo) / (hi - lo)
        yy = bb['y'] + bb['height'] / 2
        pg.mouse.move(xat(H + 1), yy)
        pg.mouse.down()
        for v in (H + 4, H + 8, 2036, 2040):
            pg.mouse.move(xat(v), yy, steps=3)
        mid = J("({ j: GGPROJEKTE.jahrNun, same: !!document.querySelector('#ggjahr input').__mark })")
        pg.mouse.move(xat(2040) + 30, yy, steps=2)
        pg.mouse.up()
        settle(4)
        g3 = J(GRP)
        size = J(f"(() => {{ const e = GPLAN.entries().find(q => q.i === {pi}); return [GPLAN.M.sizeAt(e.p, 0, e.seed).h, GPLAN.M.sizeAt(e.p, e.age, e.seed).h]; }})()")
        lib.shot(pg, OUT, 'j3_2040')
        page_shot('j3_2040_seite')
        p1 = E("(GAME.R.info.programs || []).length")
        prog = J("""(() => { let same = 0, diff = 0; for (const L of GB3D.LIVE.values()) for (const c of L.group.children) if (c.userData && c.userData.ggGrau0) {
          const a = GAME.R.properties.get(c.material).currentProgram, b = GAME.R.properties.get(c.userData.ggGrau0).currentProgram; if (a && a === b) same++; else diff++; } return { same, diff }; })()""")
        print('programs', p0, '->', p1, json.dumps(prog), flush=True)
        okgl, gl = lib.check_gl(pg, 16)
        ck('the slider dragged to 2040: the tree 2040 − its planting year old and taller, the wood of the sauna and the raised bed grey',
           mid['j'] >= 2036 and mid['same'] and g3['jahr'] == 2040 and g3['tree'] == 2040 - (H + 1) and g3['age'] == 2040 - H and size[1] > size[0] * 1.5
           and g3['grau'] >= 2 and g3['hb'][0] is True and g3['sa'][0] is True, json.dumps([mid, g3, size]))
        ck('grey wood costs no new shader program (every grey copy draws with its original\'s program); 16 textures per shader kept',
           okgl and prog['diff'] == 0 and prog['same'] >= 2, f'{json.dumps(prog)} programs {p0} -> {p1}, {json.dumps(gl)[:200]}')
        # the plan: what comes later or is an idea stays, veiled, with its year
        click('#gghebel [data-v=plan]')
        settle(6)
        E("SITEPLAN.drawOverlay()")
        v40 = J("[...document.querySelectorAll('.gg-projekte-ab')].map(t => t.textContent)")
        E(f"GGPROJEKTE.jahr({H})")
        settle(2)
        E("SITEPLAN.drawOverlay()")
        vH = J("[...document.querySelectorAll('.gg-projekte-ab')].map(t => t.textContent)")
        page_shot('j4_plan')
        ck('in the plan the idea and the things of later years are veiled with their year', v40 == ['Idee'] and sorted(vH) == sorted(['Idee', f'ab {H + 1}']), json.dumps([v40, vH]))
        # „Heute“: everything as before
        click('#ggjahr [data-jahr=heute]')
        settle(4)
        E("SITEPLAN.drawOverlay()")
        g4 = J(GRP)
        veil = E("document.querySelectorAll('.gg-projekte-schleier').length")
        ck('„Heute“ restores everything exactly: all things, doors, colliders, floors, the plants\' age, no grey wood, no veil, the tool off',
           g4['jahr'] is None and g4['bar'] is None and g4['a'] == g0['a'] and g4['hb'] == g0['hb'] and g4['sa'] == g0['sa'] and g4['cols'] == g0['cols']
           and g4['walks'] == g0['walks'] and g4['grau'] == 0 and g4['age'] == g0['age'] and g4['tree'] == g0['tree'] and veil == 0 and 'on' not in g4['chip'],
           json.dumps([g0, g4]))
        # a change of the plan while a year is shown: the year holds; the end of the mode ends it
        click('#gghebel [data-v=vogel]')
        settle(4)
        E('GGPROJEKTE.jahrAn(GGPROJEKTE.jahrNun === null)')
        raf()
        E(f"GBAU.setOpt({sa}, 'w', 3)")
        settle(4)
        g5 = J(GRP)
        click('#ggtop [data-gg=ende]')
        settle(4)
        g6 = J(GRP)
        ck('a change of the plan while a year is shown keeps the year; „Beenden“ ends it and shows everything',
           g5['jahr'] == H and g5['a'][0] is False and g5['hb'][0] is False and g5['sa'][0] is True and g6['jahr'] is None and g6['a'][0] is True and g6['hb'][0] is True and g6['age'] == g0['age'],
           json.dumps([g5, g6]))
        if MISS:
            print('note clicks by script', json.dumps(MISS)[:600], flush=True)
        ck('every click with the real mouse', not MISS, json.dumps(MISS)[:300])
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
        try:
            page_shot('99_fehler')
        except Exception:
            pass
    ck.errors(errs)
    ck.done()

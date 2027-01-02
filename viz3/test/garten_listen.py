# feat/garten-listen: the project list with year and state (gbau/gb_projekte.js, gg/gg_projekte.js) in the workplace of the garden mode
# (GG, `?gg=1`). Nothing before the mode but registering; the button „Projekte“ in the bar opens the window under the bar with a real
# mouse: what this year asks for, the years with their things, state chips that cycle Idee → geplant → gebaut, years − / +, the plants'
# planting years, sums per year equal to the plan's (the bar's) sum; one undo for a change of year (Strg+Z); the section „Jahr · Stand“ in
# the properties; Esc closes the window first; the frame's „Plan & Listen“ and this window take turns; „Als Text“; another draft has its
# own years; saved in pav-gbau-v1; the end of the mode closes it; without the frame GGPROJEKTE.oeffne(). Pictures in out/garten_listen/
# (page pictures *.png, optional – lib.page_shot).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9081 --serve garten_listen
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_listen')
ck = lib.Checks('garten_listen')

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
            # (on Actions a change can keep the page busy a few seconds: a longer wait than at the desk)
            pg.click(sel, timeout=15000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[-400:])
            E("document.querySelector(%s).click()" % json.dumps(sel))
        raf()

    def vis(i):
        return E(f"(() => {{ const e = document.getElementById('{i}'); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }})()")

    it = lambda i: J(f"(GBAU.state.items.find(q => q.id === {i}) || {{}}).o || null")
    # the window as the eye sees it: the years shown, per thing its year section, chip, year and cost; what this year asks for
    PAN = """(() => { const p = document.getElementById('ggproj'); if (!p || p.hidden) return null;
      const rows = s => [...p.querySelectorAll(s)].map(li => ({ id: +(li.dataset.id || 0), i: li.dataset.i === undefined ? -1 : +li.dataset.i,
        name: li.querySelector('.gg-projekte-n').textContent, chip: (li.querySelector('.gg-projekte-st, .gg-projekte-pf') || {}).textContent,
        jahr: +(li.querySelector('.gg-projekte-j b') || {}).textContent, k: (li.querySelector('.gg-projekte-k') || {}).textContent }));
      return { jahre: [...p.querySelectorAll('.gg-projekte-jahr')].map(s => ({ j: s.dataset.jahr, kopf: s.querySelector('header').textContent, rows: rows('.gg-projekte-jahr[data-jahr=\"' + s.dataset.jahr + '\"] li') })),
        jetzt: rows('.gg-projekte-jetzt li'), jetztText: (p.querySelector('.gg-projekte-jetzt') || {}).textContent || '', ges: (p.querySelector('.gg-projekte-ges') || {}).textContent || '',
        w: p.offsetWidth, top: p.getBoundingClientRect().top }; })()"""

    try:
        lib.garten(pg, port, '?modus=garten&gg=1')
        E("localStorage.removeItem('pav-gbau-v1')")
        settle(10)
        st = J("""({ pan: !!document.getElementById('ggproj'), api: !!window.GGPROJEKTE && !!window.GBPROJ, gg: !!(window.GG && GG.on),
          teil: ((GG.teile || []).find(t => t.id === 'projekt') || {}).order, knopf: GG.funktionen().some(f => f.id === 'projekte'), n: GGPROJEKTE.n })""")
        ck('nothing made before it is used: no window, nothing drawn; the button (natur-ordnung: in the window „Werkzeuge“) and the section of the properties (order 25) registered',
           not st['pan'] and st['api'] and st['gg'] and st['teil'] == 25 and st['knopf'] and st['n'] == 0, json.dumps(st))
        # a clean plan: no things, no plants of the planner
        E("GBAU.clear(); GPLAN.plannedClear && GPLAN.plannedClear()")
        settle()
        H = E("GGPROJEKTE.heute()")
        print('heute', H, flush=True)
        a = E("GBAU.add('laube-veranda', 4, -30, { az: 180 })")
        hb = E("GBAU.add('hochbeet', -3, -24, { az: 0 })")
        sa = E("GBAU.add('sauna', 10, -26, {})")
        settle(6)
        pg.wait_for_function("GPLAN.ready", timeout=60000)
        pid = E("GPLAN.data.db.list.find(p => p.schicht === 'baum').id")
        pi = E(f"GPLAN.add('{pid}', 6.5, -21)")
        settle(4)
        E("GG.waehle(null)")
        settle()
        ck('three things and a tree in the plan, none with a year or state of its own yet',
           [it(a).get('jahr'), it(hb).get('jahr'), it(sa).get('stand')] == [None, None, None] and pi >= 0, json.dumps([it(a), it(hb), it(sa), pi]))

        # ---- the window: opened with the mouse from the bar ----
        lib.werkzeug(pg, 'projekte'); raf()
        settle()
        p1 = J(PAN)
        d1 = J("(() => { const R = GGPROJEKTE.daten(); return { ges: R.gesamt.summe.alles + R.gesamt.pflanzEur, eig: R.gesamt.summe.eigen + R.gesamt.pflanzEur, frame: GG.summe().alles, frameE: GG.summe().eigen, n: R.gesamt.summe.n, pf: R.gesamt.pflanzN, an: R.ansteht.length }; })()")
        page_shot('a1_projekte')
        print('panel', json.dumps(p1, ensure_ascii=False)[:900], flush=True)
        y0 = next((s for s in (p1 or {}).get('jahre', []) if s['j'] == str(H)), None)
        ck('„Projekte“ opens the window under the bar: this year with all three things and the tree, what this year asks for on top',
           p1 is not None and vis('ggproj') and E("GG.werkzeugAn('projekte')")
           and y0 is not None and sorted(r['id'] for r in y0['rows'] if r['id']) == sorted([a, hb, sa]) and any(r['i'] == pi for r in y0['rows'])
           and len(p1['jetzt']) == 4 and all(r['chip'] in ('geplant', 'pflanzen') for r in p1['jetzt']) and p1['w'] <= 470 and p1['top'] >= 60,
           json.dumps(p1, ensure_ascii=False)[:600])
        # (V64: the bar counts the trees and shrubs too, as the window's head always did)
        ck('the sums are the plan\'s: the whole list costs what the bar says (bought and with own wood)',
           d1['ges'] == d1['frame'] and d1['eig'] == d1['frameE'] and d1['n'] == 3 and d1['pf'] == 1 and d1['ges'] > 0, json.dumps(d1))

        # ---- the state chip cycles with every click: geplant → gebaut → Idee → geplant ----
        SEL = lambda i, q: f'#ggproj .gg-projekte-jahr li[data-id="{i}"] {q}'
        seen = []
        for _ in range(3):
            click(SEL(a, '[data-proj=stand]'))
            seen.append([it(a).get('stand'), E(f"(document.querySelector('{SEL(a, '.gg-projekte-st')}') || {{}}).textContent")])
        ck('a click on the state chip: geplant → gebaut → Idee → geplant, the chip says it', seen == [['gebaut', 'gebaut'], ['idee', 'Idee'], ['geplant', 'geplant']], json.dumps(seen))

        # ---- years − / +: the thing moves to its year; sums per year follow ----
        click(SEL(hb, '[data-proj="j+"]'))
        click(f'#ggproj .gg-projekte-jahr li[data-id="{hb}"] [data-proj="j+"]')
        p2 = J(PAN)
        yrs = {s['j']: sorted(r['id'] for r in s['rows'] if r['id']) for s in (p2 or {}).get('jahre', [])}
        sums = J(f"""(() => {{ const R = GGPROJEKTE.daten(), F = R.jahre.find(f => f.jahr === {H + 2}), G = R.jahre.find(f => f.jahr === {H});
          const S = id => GBLISTE.summe(GBAU.built(GBAU.state.items.find(q => q.id === id))).alles;
          return {{ f2: F.summe.alles, hb: S({hb}), f0: G.summe.alles, rest: S({a}) + S({sa}) }}; }})()""")
        ck('year + twice: the raised bed stands two years later, in its own year with its own sum',
           it(hb).get('jahr') == H + 2 and yrs.get(str(H + 2)) == [hb] and hb not in yrs.get(str(H), []) and sums['f2'] == sums['hb'] and sums['f0'] == sums['rest'],
           json.dumps([it(hb), yrs, sums]))
        page_shot('a2_jahre')
        # one undo for a change of year (the frame's Strg+Z)
        pg.keyboard.press('Control+z')
        settle()
        ck('Strg+Z takes the last year back', it(hb).get('jahr') == H + 1, json.dumps(it(hb)))
        # the planting year of the tree: − / + in its row
        jy = E(f"GPLAN.state.items[{pi}].jahr")
        click(f'#ggproj .gg-projekte-jahr li[data-i="{pi}"] [data-proj="p+"]')
        jy1 = E(f"GPLAN.state.items[{pi}].jahr")
        p3 = J(PAN)
        tree_in = [s['j'] for s in (p3 or {}).get('jahre', []) if any(r['i'] == pi for r in s['rows'])]
        ck('the tree\'s planting year + : it moves to the next year', jy1 == jy + 1 and tree_in == [str(jy + 1)], json.dumps([jy, jy1, tree_in]))

        # ---- the section of the properties: year and state of the chosen thing ----
        E(f"GG.waehle('bau', {a})")
        settle()
        # (v26-praxis: „Projekte“ stands at the left, so the properties of what is chosen now stand open beside it)
        SEC = '#ggeig section[data-teil=projekt]'
        # (menues-schlank: year and state stand behind the line „Wann“ – opened as a click on it does)
        E("GG.falt.setze('eig:projekt', true); GG.neu(); 0")
        settle()
        u0 = J(f"""(() => {{ const e = document.getElementById('ggeig'), t = [...e.querySelectorAll('section.gg-teil')].map(s => s.dataset.teil), q = s => e.querySelector('{SEC} ' + s);
          return {{ shown: !e.hidden, teile: t, jahr: q('.gb-az b') && q('.gb-az b').textContent, chips: [...e.querySelectorAll('{SEC} [data-stand]')].map(b => [b.textContent, b.getAttribute('aria-pressed')]) }}; }})()""")
        click(f'{SEC} [data-proj="j+"]')
        click(f'{SEC} [data-stand=idee]')
        settle()
        u1 = J(f"""(() => {{ const e = document.getElementById('ggeig'), q = s => e.querySelector('{SEC} ' + s);
          return {{ jahr: q('.gb-az b').textContent, on: (q('[aria-pressed=true]') || {{}}).textContent }}; }})()""")
        page_shot('a3_eigenschaften')
        ck('the properties have „Jahr“ and „Stand“ below the thing\'s own section: year − / + and three chips',
           u0['shown'] and 'bau' in u0['teile'] and 'projekt' in u0['teile'] and u0['teile'].index('projekt') > u0['teile'].index('bau')
           and u0['jahr'] == str(H) and u0['chips'] == [['Idee', 'false'], ['geplant', 'true'], ['gebaut', 'false']], json.dumps(u0, ensure_ascii=False))
        ck('a click on + and on „Idee“: the thing is an idea of next year – in the properties and in the list',
           it(a).get('jahr') == H + 1 and it(a).get('stand') == 'idee' and u1 == {'jahr': str(H + 1), 'on': 'Idee'}
           and E(f"(document.querySelector('{SEL(a, '.gg-projekte-st')}') || {{}}).textContent") == 'Idee', json.dumps([it(a), u1]))

        # ---- Esc closes the window first; the selection stays ----
        pg.keyboard.press('Escape')
        raf()
        ck('Esc closes the window first, the chosen thing stays chosen', not vis('ggproj') and E(f"!!GG.sel && GG.sel.id === {a}"), json.dumps(J("GG.sel")))
        # ---- v26-praxis: „Bauen: Projekte“ stands at the left like every tool, „Plan & Listen“ at the right: beside each other, neither on the other ----
        lib.werkzeug(pg, 'projekte'); raf()
        o1 = [vis('ggproj'), vis('ggpop')]
        click('#ggtop [data-gg=listen]')
        raf(3); settle()
        o2 = [vis('ggproj'), vis('ggpop')]
        frei = J("(q => q('ggpop').left - q('ggproj').right)(i => document.getElementById(i).getBoundingClientRect())")
        click('#ggproj [data-proj=zu]'); raf()
        o3 = [vis('ggproj'), vis('ggpop')]
        lib.werkzeug(pg, 'projekte'); raf(3)
        o4 = [vis('ggproj'), vis('ggpop')]
        ck('„Plan & Listen“ and „Projekte“ stand beside each other, each closes by itself', o1 == [True, False] and o2 == [True, True] and frei >= 0 and o3 == [False, True] and o4 == [True, False], json.dumps([o1, o2, frei, o3, o4]))
        # ---- „Als Text“ ----
        txt = ''
        try:
            with pg.expect_popup(timeout=20000) as pi_:
                pg.click('#ggproj [data-proj=text]', timeout=10000)
            pop = pi_.value
            pop.wait_for_load_state()
            txt = pop.inner_text('body')
            pop.close()
        except Exception as ex:
            print('popup', repr(ex)[:200], flush=True)
        open(os.path.join(OUT, 'projekte.txt'), 'w', encoding='utf-8').write(txt or E("GBPROJ.text(GGPROJEKTE.daten(), { datum: '9.12.2026' })"))
        ck('„Als Text“ opens the list as text: years, states, the plants, the whole',
           # (since 2.1.2027 a page like the other lists: its buttons first, then the heading)
           '\nProjekte nach Jahren\n' in txt and f'{H} (dieses Jahr)' in txt and 'Idee' in txt and 'Zusammen:' in txt, txt[:300])

        # ---- another draft has its own things; back, the years and states are there ----
        E("GBAU.draft('B')")
        settle()
        pB = J(PAN)
        E("GBAU.draft('A')")
        settle()
        pA = J(PAN)
        ck('another draft: its own list; back to A, years and states are kept',
           pB is not None and not any(r['id'] for s in pB['jahre'] for r in s['rows']) and it(a).get('stand') == 'idee' and it(hb).get('jahr') == H + 1
           and any(s['j'] == str(H + 1) and any(r['id'] == a for r in s['rows']) for s in pA['jahre']), json.dumps([pB, it(a), it(hb)], ensure_ascii=False)[:500])
        saved = J(f"(() => {{ const v = JSON.parse(localStorage.getItem('pav-gbau-v1')); const f = i => (v.items.find(q => q.id === i) || {{}}).o; return [f({a}), f({hb}), f({sa})]; }})()")
        ck('saved with the plan (pav-gbau-v1): year and state in the options', saved[0] == {'jahr': H + 1, 'stand': 'idee'} and saved[1].get('jahr') == H + 1 and 'jahr' not in saved[2], json.dumps(saved))

        # ---- the end of the mode closes it; without the frame the window of its own ----
        click('#ggtop [data-gg=ende]')
        settle(4)
        e1 = [vis('ggproj'), E("GG.on")]
        E("GGPROJEKTE.oeffne()")
        raf(3)
        e2 = J("(() => { const p = document.getElementById('ggproj'); return { on: !p.hidden, rows: p.querySelectorAll('li[data-id]').length }; })()")
        E("GGPROJEKTE.zu()")
        ck('„Beenden“ closes the window; without the frame it opens through GGPROJEKTE.oeffne()', e1 == [False, False] and e2['on'] and e2['rows'] >= 3, json.dumps([e1, e2]))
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

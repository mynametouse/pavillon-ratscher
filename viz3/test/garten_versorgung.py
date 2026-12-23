# natur versorgung: the tool „Versorgung“ in the garden mode (gg/gg_versorgung*.js, vs/*.js). Nothing is made before it is opened; two questions
# change the answers; the steps are installed one after the other (one step of „Rückgängig“ each) until all three lines say „reicht“ for a whole year; the lines follow
# a device that is moved and go with it; a click on a line in the plan says what flows; the day hour by hour; the adviser stays quiet about devices in a
# building; no error, no new shader program. Pictures in out/garten_versorgung/ (for the eye only).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9301 --serve garten_versorgung
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_versorgung')
ck = lib.Checks('garten_versorgung')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1360, 820, errs, tier='schnell')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4):
        for _ in range(n):
            E("GAME.step(0.05)")
        for _ in range(2):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def rest():
        """the panel has worked everything out"""
        time.sleep(0.4)
        pg.wait_for_function("GGVS.stand.S && GGVS.stand.S.every(s => s.steht || s.plan)", timeout=60000)
        steps(3)

    try:
        # the garden of today with the old garage: the pavilion is only an idea (Falko, 23.12.2026)
        lib.boot(pg, port, '?gg=1&modus=garten&lage=echt&bauphase=0')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-vs-v1')")
        steps(10)
        ck('nothing before it is asked for', J("[!document.getElementById('ggvs'), !document.getElementById('ggvs-ov'), !GGVS.stand.N]") == [True, True, True])
        # (the plan's own programs are there before the count)
        E("GG.ansicht('plan')"); steps(20)
        E("GBAU.add('gewaechshaus', -6, -6, {}); GBAU.add('dusche', -2, -9, {}); GBAU.add('laube', -10, -12, {}); GBAU.add('wassertank', -3, -12, {}); GG.ansicht('vogel', { x: -5, y: -9, r: 16, fokus: null })")
        steps(40)
        E("GBAU.clear()"); steps(6)
        E("window.K0 = new Set(GAME.R.info.programs.map(p => p.id)); window.K1 = new Set(GAME.R.info.programs.map(p => p.name).filter(Boolean))")
        lib.werkzeug(pg, 'versorgung', 20000)  # (natur-ordnung: in the window „Werkzeuge“ of the bar)
        rest()
        st = J("({ gew: [...document.querySelectorAll('#ggvs .gg-vs-l b')].map(e => e.textContent), m: document.querySelectorAll('#ggvs .gg-vs-m').length, st: document.querySelectorAll('#ggvs ol.gg-vs-st li').length, bib: getComputedStyle(document.getElementById('ggbib')).display, ms: GGVS.stand.ms })")
        ck('three lines, twelve months each, ten steps, in the place of the library', st['gew'] == ['Strom', 'Wasser', 'Wärme'] and st['m'] == 36 and st['st'] == 10 and st['bib'] == 'none', json.dumps(st))
        lib.page_shot(pg, OUT, '1_heute')
        a0 = J("GGVS.stand.J.antwort")
        pg.click('#ggvs [data-wie="jahr"]', timeout=20000)
        rest()
        a1 = J("GGVS.stand.J.antwort")
        ck('a whole year asks for more than a weekend', len(a1['strom']['knapp']) >= len(a0['strom']['knapp']) and a1['strom']['lv'] != 'gut', json.dumps([a0, a1]))
        # step after step
        n0 = E("GG.sel ? 1 : 0")
        for i in range(12):
            s = J("(GGVS.stand.S.find(s => !s.dazu && !s.steht && s.frei) || {}).id || null")
            if not s:
                break
            if i == 0:
                E("document.querySelector('#ggvs [data-ein]').scrollIntoView({ block: 'center' })")
                pg.click('#ggvs [data-ein]', timeout=20000)
            else:
                E(f"GGVS.einbauen('{s}')")
            rest()
            ck(f'step {s} stands after it was installed', E(f"GGVS.stand.S.find(q => q.id === '{s}').steht"), J(f"GGVS.stand.S.find(q => q.id === '{s}').teil"))
        ck('all ten stand, power, water and heat last the whole year', J("[GGVS.stand.S.every(s => s.dazu || s.steht), ...Object.values(GGVS.stand.J.antwort).map(a => a.lv)]") == [True, 'gut', 'gut', 'gut'],
           json.dumps(J("[GGVS.stand.J.antwort, GGVS.stand.S.map(s => [s.id, s.teil])]")))
        drin = J("[...GGVS.stand.N.knoten.values()].filter(k => typeof k.id === 'number').map(k => [k.art, k.im])")
        ck('battery, filter and tank stand in a building', all(x[1] for x in drin if x[0] in ('speicher', 'filter', 'tank')), json.dumps(drin))
        out = J("GBAU.state.items.filter(i => GBKAT.typ(i.typ).vs).filter(i => !GPLAN.RULES.inPoly(i.x, i.y, GPLAN.site().boundary)).map(i => i.typ)")
        ck('everything stands on the plot', out == [], json.dumps(out))
        time.sleep(0.5)
        steps(4)
        w = J("GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.text)")
        ck('the adviser has nothing against it', w == [], json.dumps(w, ensure_ascii=False))
        ck('no check of the core says „so it does not work“', J("GGVS.stand.P.filter(p => p.lv === 2).map(p => p.text)") == [], json.dumps(J("GGVS.stand.P.map(p => p.text)"), ensure_ascii=False))
        # the lines over the plan: a click says what flows
        E("GG.ansicht('plan')")
        steps(30)
        n = J("[document.querySelectorAll('#ggvs-ov g').length, GBAU.state.items.filter(i => i.typ === 'leitung').length]")
        ck('every line is drawn over the plan', n[0] == n[1] and n[1] >= 6, json.dumps(n))
        lib.page_shot(pg, OUT, '2_plan')
        # (the plan's signs, the ladder, the lines: today the old garage stands on the slab)
        h = J("(() => { const T = [...document.querySelectorAll('#topsvg text, #ggvs, #ggvs-ov, #ggw-ov, #ggeig')].map(e => e.textContent).join(' | '); return { phase: window.PHASE | 0, wort: /Pavillon/.test(T.replace(/Sitzpavillon/g, '')), garage: /Garage/.test(T) }; })()")
        kn = J("[...GGVS.stand.N.knoten.keys()].filter(k => /^b:/.test(k))")
        ck('the garden of today: no pavilion on the plan, in the ladder or at the end of a cable, the garage is there', h['phase'] == 0 and not h['wort'] and h['garage'] and 'b:pavillon' not in kn, json.dumps([h, kn], ensure_ascii=False))
        E("""(() => { const g = [...document.querySelectorAll('#ggvs-ov g')].pop(); g.querySelector('.r').dispatchEvent(new MouseEvent('click', { bubbles: true })); })()""")
        steps(2)
        t = E("(document.querySelector('.gg-vs-leit') || {}).textContent || ''")
        ck('a click on a line says what flows there', '→' in t and 'm lang' in t, t)
        E("GGVS.linie(GGVS.stand.linie)")
        # a module is moved: its line follows; taken away: the line goes with it
        r = J("""(() => { const L = GBAU.state.items, l = L.find(i => i.typ === 'leitung' && i.o.netz === 'pv'), m = L.find(i => i.id === l.o.von[0]), k0 = JSON.stringify([l.x, l.y, l.o.f]);
          GBAU.setze(m.id, { x: m.x + 0.6, y: m.y - 0.8 }); const l1 = GBAU.state.items.find(i => i.id === l.id), neu = JSON.stringify([l1.x, l1.y, l1.o.f]) !== k0;
          GBAU.remove(m.id); const weg = !GBAU.state.items.some(i => i.id === l.id); GBAU.undo(); const da = GBAU.state.items.some(i => i.id === l.id); GBAU.undo(); return [neu, weg, da]; })()""")
        ck('a line follows its device and goes with it, undo brings both back', r == [True, True, True], json.dumps(r))
        # one step of undo for a whole step of the ladder
        n1 = E("GBAU.state.items.length")
        E("GBAU.undo()")
        n2 = E("GBAU.state.items.length")
        E("GBAU.redo()")
        ck('a step of the ladder is one step of „Rückgängig“', n2 < n1 and E("GBAU.state.items.length") == n1, json.dumps([n1, n2]))
        # the day
        rest()
        E("document.querySelector('#ggvs [data-tag]').click()")
        steps(2)
        s = J("[3, 7, 12, 19].map(h => GGVSTAG.stelle(h))")
        ck('a dark January day in plain sentences', all(' Uhr, ' in q and 'undefined' not in q and 'NaN' not in q for q in s) and len(set(s)) == 4, json.dumps(s, ensure_ascii=False))
        lib.page_shot(pg, OUT, '3_tag')
        # the draft given on (as a file, a copy): new ids, the lines still hold their devices
        d = J("""(() => { const L = JSON.parse(JSON.stringify(GBAU.state.items)), n = L.filter(i => i.typ === 'leitung').length, k0 = GBAU.state.entw.cur, k = GBAU.draftNew('Kopie', { items: L.slice().reverse() }),
          N = GGVS.graph(), m = N.kanten.length, frei = N.mangel.length; GBAU.draft(k0); GBAU.draftClear(k); return [n, m, frei]; })()""")
        ck('a draft given on keeps its lines at their devices', d[0] == d[1] and d[0] > 5 and d[2] == 0, json.dumps(d))
        # nice to have: rain and sprinkler, the mower, the sauna – where nothing speaks against it
        x = J("(() => { const s = GGVS.stand.S.find(q => q.id === 'daemmen'), D = VSSTUFEN.plan(GGVS.graph(), 'daemmen', GGVS.stand.nutz); return [GGVS.stand.S.filter(q => q.dazu).length, s.steht, D.eur]; })()")
        ck('three things „wenn du magst“ below the ladder', x[0] == 3, json.dumps(x))
        for s in ['giessen', 'maeher', 'sauna']:
            ck(f'{s}: set in one click', len(J(f"GGVS.einbauen('{s}')")) >= 1)
            steps(2)
        rest()
        ck('all three stand', J("GGVS.stand.S.filter(q => q.dazu).every(q => q.steht)"))
        w = J("GBAU.warnings.filter(w => /Weg|Grenze|Bach|Apfel|heute/.test(w.text) && ['vs-regentank', 'vs-regner', 'vs-maeher', 'sauna'].includes((GBAU.state.items.find(i => i.id === w.id) || {}).typ)).map(w => w.text)")
        ck('the adviser has nothing against their places', w == [], json.dumps(w, ensure_ascii=False))
        lib.page_shot(pg, OUT, '4_dazu')
        # closed: the library is back, nothing runs on
        pg.keyboard.press('Escape')
        steps(3)
        ck('Esc closes it, the library is back', J("[GGVS.an, document.getElementById('ggvs').hidden, getComputedStyle(document.getElementById('ggbib')).display !== 'none']") == [False, True, True])
        # „Was ist neu?“ opens it with the dark January day at once
        E("GGVS.auf('tag')")
        rest()
        t = J("(e => e && { da: !e.hidden && !!e.querySelector('svg'), hoch: Math.round(e.getBoundingClientRect().height), sicht: e.getBoundingClientRect().top < innerHeight - 60 })(document.querySelector('#ggvs .gg-vs-tag'))")
        ck('opened from the news it shows the January day at once', bool(t) and t['da'] and t['hoch'] > 80 and t['sicht'], json.dumps(t))
        lib.page_shot(pg, OUT, '5_neu_tag')
        E("GGVS.zu()")
        steps(3)
        E("GGVS.auf()")
        rest()
        ck('opened from the bar it is closed there', E("(e => !e || e.hidden || !e.querySelector('svg'))(document.querySelector('#ggvs .gg-vs-tag'))"))
        E("GGVS.zu()")
        steps(3)
        ck('watching: a device brings its steps along', E("(() => { const i = GBAU.state.items.find(q => GBKAT.typ(q.typ).vs && GBKAT.typ(q.typ).vs.art === 'speicher'); return !!i && GGSCHAU.plan(GBAU.built(i)).schritte.length >= 4; })()"))
        # (the garden's own boards – program „boards“ – are compiled once more under other lights: that is no new one)
        # (a flight may bring a far thing with a program of its own into the picture: only the devices' own materials count)
        pr = J("""(() => { const out = []; for (const L of GB3D.LIVE.values()) if (GBKAT.typ(L.it.typ).vs || L.it.typ === 'leitung') L.group.traverse(o => { if (!o.isMesh) return;
          const p = GAME.R.properties.get(o.material).currentProgram; if (p && !K0.has(p.id) && !(p.name && K1.has(p.name))) out.push([L.it.typ, p.name, o.material.color ? o.material.color.getHexString() : o.material.type]); }); return out; })()""")
        ck('the devices bring no new shader program', pr == [], json.dumps(pr))
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, repr(ex)[:300])
ck.errors(errs)
ck.done()

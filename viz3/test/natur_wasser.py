# natur wasser: the water devices in the garden (vs/vs_wasser*.js, gg/gg_wasser.js). All stand in the picture with one shared material and without a new
# shader program after the first; the sprinkler's circle over the plan is as wide as it throws, and moves with it; taps, pump, shower and sprinkler run and
# stop on foot and leave nothing behind; the price list, the work plan and the check know them; no error. Pictures in out/natur_wasser/ (for the eye only).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9232 --serve natur_wasser
import sys, os, json, base64, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_wasser')
ck = lib.Checks('natur_wasser')
ALLE = [('vs-brunnen', {'produkt': 'pumpe-hand'}), ('vs-brunnen', {'produkt': 'pumpe-solar'}), ('vs-druck', {}), ('vs-filter', {'stufen': 'voll'}), ('vs-tischfilter', {}),
        ('vs-wassertank', {}), ('vs-erdtank', {}), ('vs-regentank', {}), ('vs-warmwasser', {}), ('vs-dusche', {}), ('vs-dusche', {'bauart': 'kabine'}), ('vs-spuele', {}),
        ('vs-toilette', {}), ('vs-schilfbeet', {}), ('vs-zapfstelle', {}), ('vs-zapfstelle', {'bauart': 'uhr'}), ('vs-regner', {}), ('vs-tropf', {})]

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4):
        for _ in range(n):
            E('GAME.step(0.05)')

    def bild(name):
        jpg = E("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.88); })()")
        open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(jpg.split(',')[1]))

    try:
        # the garden of today with the old garage: the pavilion is only an idea (Falko, 23.12.2026)
        lib.boot(pg, port, '?gg=1&modus=garten&lage=echt&bauphase=0')
        E("localStorage.removeItem('pav-gbau-v1')")
        steps(8)
        ck('nothing over the picture before there is a sprinkler', J("[!document.getElementById('ggw-ov'), GGWASSER.AN.size]") == [True, 0])
        # all of them in rows on the free lawn; the first alone, then the programs are counted
        E("GBAU.state.items.slice().forEach(i => GBAU.remove(i.id))")
        ids = []
        prog = None
        # (the places of the drawing carried into the real garden: beside it, on the neighbour's uneven yard, the sprinkler's circle is none)
        for k, (t, o) in enumerate(ALLE):
            ids.append(E(f"GBAU.add('{t}', ...LAGE.nach({-18 + 4 * (k % 6)}, {2 + 4 * (k // 6)}), {{ az: 270, o: {json.dumps(o)} }})"))
            if k == 3:
                steps(6)
                prog = E('GAME.R.info.programs.length')
        steps(8)
        ck('all eighteen stand', all(ids) and E('GB3D.LIVE.size') == len(ALLE), json.dumps(ids))
        q = J("""(() => { const M = new Set(); let n = 0, t = 0; for (const L of GB3D.LIVE.values()) L.group.traverse(o => { if (!o.isMesh) return; n++;
                 t += o.geometry.attributes.position.count / 3; if (/^vsw/.test(o.material.name)) M.add(o.material.name); });
                 return { M: [...M].sort(), n, t: Math.round(t), p: GAME.R.info.programs.length, leer: [...GB3D.LIVE.values()].filter(L => !L.group.children.length).length }; })()""")
        ck('their own parts share four materials', set(q['M']) <= {'vsw', 'vsw_klar', 'vsw_nass', 'vsw_lose'} and 'vsw' in q['M'], json.dumps(q))
        ck('none is empty, together under 140 000 triangles', q['leer'] == 0 and q['t'] < 140000, json.dumps(q))
        ck('at most two new programs after the first four', q['p'] - prog <= 2, f"{prog} -> {q['p']}")
        # list and check
        ck('every one has a price', J("GBAU.state.items.map(i => { const s = GBLISTE.summe(GBBAU.build(i.typ, i.o)); return s.alles > 20; })") == [True] * len(ALLE))
        ck('the check speaks German and has an answer for each finding', J("VSWASSER.pruefe(VSKERN.netz(GBAU.state.items, GPLAN.site())).every(p => p.text.length > 20 && p.warum.length > 20 && !/undefined|NaN/.test(p.text + p.warum))"))
        # the circle in the plan
        rid = ids[16]
        E("GG.ansicht('plan')")
        steps(30)
        # (the flight sets the camera when a picture is drawn, the overlay follows it with the tick after that – as every frame does in the page)
        E('GAME.shot()')
        steps(2)
        r = J(f"""(() => {{ const it = GBAU.state.items.find(i => i.id === {rid}), g = document.querySelectorAll('#ggw-ov path'), b = [...g].map(p => p.getBBox()).sort((a, b) => b.width - a.width)[0],
                 S = (x, y) => {{ const v = new THREE.Vector3(...GGGRIFFREIN.szene(x, y, KERN.ground(x, y))).project(GAME.cam), c = document.getElementById('stage'); return [(v.x + 1) / 2 * c.clientWidth, (1 - v.y) / 2 * c.clientHeight]; }},
                 a = S(it.x - 8, it.y), e = S(it.x + 8, it.y); return {{ n: g.length, w: b.width, soll: Math.hypot(e[0] - a[0], e[1] - a[1]), t: document.querySelector('#ggw-ov').textContent }}; }})()""")
        ck('the circle over the plan is 16 m wide, the drip bed is shown too', r['n'] == 2 and abs(r['w'] - r['soll']) < 0.03 * r['soll'], json.dumps(r))
        lib.page_shot(pg, OUT, '1_plan')
        h = J("(() => { const T = [...document.querySelectorAll('#topsvg text, #ggvs, #ggvs-ov, #ggw-ov, #ggeig')].map(e => e.textContent).join(' | '); return { phase: window.PHASE | 0, wort: /Pavillon/.test(T.replace(/Sitzpavillon/g, '')), garage: /Garage/.test(T) }; })()")
        ck('the garden of today: no pavilion on the plan, the old garage stands there', h['phase'] == 0 and not h['wort'] and h['garage'], json.dumps(h))
        E(f"GBAU.remove({rid})")
        steps(3)
        ck('it goes with the sprinkler', E("document.querySelectorAll('#ggw-ov path').length") == 1)
        E("GG.waehle(null); GG.ansicht('vogel')")
        steps(60)
        ck('in the Vogelblick it is quiet while the tool is closed', E("getComputedStyle(document.getElementById('ggw-ov')).display") == 'none')
        ids[16] = E("GBAU.add('vs-regner', ...LAGE.nach(6, 10), { az: 270, o: {} })")
        steps(4)
        # water runs and stops (the Vogelblick's own programs are there before the count)
        steps(20)
        E('GAME.shot()')
        vor = E('GAME.R.info.programs.length')
        for k in (0, 7, 9, 10, 11, 14, 15, 16):
            i = ids[k]
            t = ALLE[k][0]
            ck(f'{t} {k}: runs', E(f'GGWASSER.auf({i})') is True and E(f'GGWASSER.laeuft({i})'))
        steps(6)
        n = E("(() => { let n = 0; GAME.scene.traverse(o => { if (o.name === 'gg-wasser' && o.visible) n++; }); return n; })()")
        ck('jets in the picture, all of one material', n >= 8 and E("(() => { const M = new Set(); GAME.scene.traverse(o => { if (o.name === 'gg-wasser') M.add(o.material.uuid); }); return M.size; })()") == 1, str(n))
        ck('running water brings no further program than one', E('GAME.R.info.programs.length') - vor <= 1, f"{vor} -> {E('GAME.R.info.programs.length')}")
        bild('2_wasser')
        E(f'GGWASSER.auf({ids[0]}); GGWASSER.auf({ids[16]}); for (let i = 0; i < 8; i++) GAME.step(0.05)')
        w = J(f"[{ids[0]}, {ids[16]}].map(i => {{ const m = GB3D.LIVE.get(i).group.children.find(m => m.material && m.material.name === 'vsw_lose'), a = GGWASSER.AN.get(i); return [m ? +(Math.abs(m.rotation.x) + Math.abs(m.rotation.y)).toFixed(3) : -1, a ? +a.t.toFixed(2) : -1, !!(a && a.lose)]; }})")
        ck('the lever and the head of the sprinkler move', all(q[0] > 0.02 for q in w), json.dumps(w))
        for _ in range(8):
            E('for (let i = 0; i < 10; i++) GAME.step(0.05)')
        ck('the pump stops by itself', not E(f'GGWASSER.laeuft({ids[0]})'))
        E('[...GGWASSER.AN.keys()].forEach(GGWASSER.zu)')
        ck('closed: nothing is left in the scene', E("(() => { let n = 0; GAME.scene.traverse(o => { if (o.name === 'gg-wasser') n++; }); return n; })()") == 0)
        # „Was die Stufen herausholen“ at the filter wall: the stages, what stays in the water, the laboratory's numbers
        E(f"localStorage.removeItem('pav-vs-labor'); GG.ansicht('vogel'); GG.waehle('bau', {ids[3]}); GG.falt.setze('eig:wasser-filter', true); GG.neu()")
        steps(6)
        f = J("[document.querySelectorAll('#ggeig .gg-ws-k li').length, [...document.querySelectorAll('#ggeig .gg-ws-t li')].map(l => l.className + ' ' + l.textContent)]")
        ck('six stages and what stays behind them', f[0] == 6 and any('r2' in t and 'Nitrat' in t for t in f[1]), json.dumps(f, ensure_ascii=False))
        E("(() => { const i = document.querySelector('#ggeig [data-lab=nitrat]'); i.value = '80'; i.dispatchEvent(new Event('change', { bubbles: true })); })()")
        steps(6)
        ck('80 mg of nitrate in the laboratory: the wall says so', 'Nitrat: 80' in E("document.querySelector('#ggeig').textContent"))
        E("document.querySelector('#ggeig .gg-ws-k').scrollIntoView({ block: 'start' })")
        lib.page_shot(pg, OUT, '3_filter')
        E("document.querySelector('#ggeig .gg-ws-l').scrollIntoView({ block: 'center' })")
        lib.page_shot(pg, OUT, '4_labor')
        E("localStorage.removeItem('pav-vs-labor')")
        # January: outdoors nothing runs, the frost-proof tap does
        fr = E("GBAU.add('vs-zapfstelle', ...LAGE.nach(0, 12), { az: 270, o: { bauart: 'frost' } })")
        steps(3)
        w = J(f"(() => {{ const t = CLOCK.t; CLOCK.t += 214 * 1440; const r = [GGWASSER.auf({ids[14]}), GGWASSER.auf({fr})]; CLOCK.t = t; GGWASSER.zu({fr}); r.push(GGWASSER.auf({ids[14]})); GGWASSER.zu({ids[14]}); return r; }})()")
        ck('January: the plain tap is empty, the frost-proof one runs; in June both do', w == [False, True, True], json.dumps(w))
        # on foot: the button offers it
        E("GG.ansicht('fuss')")
        steps(30)
        lab = J(f"""(() => {{ const a = KERN.acts().find(a => a.id === 'gg-wasser:{ids[14]}'), p = a.pos(); return [a.label(), p.every(Number.isFinite)]; }})()""")
        ck('the tap is an entry of the action button', lab == ['Wasser holen', True], json.dumps(lab))
        E("GBAU.state.items.slice().forEach(i => GBAU.remove(i.id))")
        steps(4)
        ck('gone with the devices', J("KERN.acts().filter(a => /^gg-wasser/.test(a.id || '')).length") == 0)
        # „Was darf es kosten?“: four levels, the slider with the real mouse, what if, installing in one step
        E("localStorage.removeItem('pav-vs-wasser-eur'); GGWBUDGET.S.eur = null; GG.ansicht('vogel'); GGVS.nutzung({ wie: 'wochenende', leute: 2 }); GGVS.auf()")
        pg.wait_for_function("GGVS.stand.S && document.querySelector('#ggvs [data-wb=auf]')", timeout=60000)
        pg.click('#ggvs [data-wb="auf"]')
        w = J("[...document.querySelectorAll('#ggvs [data-wb=stufe]')].map(b => b.textContent)")
        ck('four levels with a price', len(w) == 4 and all('€' in t for t in w), json.dumps(w, ensure_ascii=False))
        lib.page_shot(pg, OUT, '5_budget_einfach')
        E("document.querySelector('#ggvs [data-wb=regler]').scrollIntoView({ block: 'center' })")
        b0 = pg.query_selector('#ggvs [data-wb="regler"]').bounding_box()
        pg.mouse.move(b0['x'] + 12, b0['y'] + b0['height'] / 2)
        pg.mouse.down()
        pg.mouse.move(b0['x'] + b0['width'] * 0.56, b0['y'] + b0['height'] / 2, steps=8)
        t1 = E("document.querySelector('#ggvs .gg-wb-e').textContent")
        pg.mouse.up()
        ck('the slider shows what the sum buys while it is drawn', 'Badeofen' in t1 or 'Solarpumpe' in t1, t1[:300])
        pg.click('#ggvs [data-wb="wenn"]')
        f = J("[...document.querySelectorAll('#ggvs .gg-wb-f li')].map(l => l.textContent)")
        ck('what if: six cases, each with a sentence', len(f) == 6 and all(len(t) > 25 for t in f), json.dumps(f, ensure_ascii=False))
        E("document.querySelector('#ggvs .gg-wb-f').scrollIntoView({ block: 'end' })")
        lib.page_shot(pg, OUT, '6_budget_wenn')
        pg.click('#ggvs [data-wb="stufe"] >> nth=0')
        n0 = E('GBAU.state.items.length')
        pg.click('#ggvs [data-wb="ein"]', timeout=20000)
        steps(8)
        g = J("GBAU.state.items.map(i => [i.typ, GBKAT.opts(i.typ, i.o).bauart || GBKAT.opts(i.typ, i.o).huette || '', GPLAN.RULES.inPoly(i.x, i.y, GPLAN.site().boundary)])")
        ck('„Einbauen“ sets canisters, toilet, tank and shower on the plot', n0 == 0 and sorted(q[0] for q in g) == ['vs-dusche', 'vs-kanister', 'vs-regentank', 'vs-toilette'] and all(q[2] for q in g), json.dumps(g))
        time.sleep(0.6)
        steps(4)
        ck('afterwards the level stands', 'steht' in E("document.querySelector('#ggvs [data-wb=stufe]').textContent") and 'schon im Entwurf' in E("document.querySelector('#ggvs .gg-wb-e').textContent"))
        lib.page_shot(pg, OUT, '7_budget_steht')
        ck('one step of „Rückgängig“', E('(GBAU.undo(), GBAU.state.items.length)') == 0)
        E('GGVS.zu()')
        ck('no error on the page', not errs, json.dumps(errs[:4]))
    except Exception as ex:
        ck('ran through', False, str(ex)[:600])
ck.done()

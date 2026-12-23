# natur waerme: heat in the garden mode – a stove set into a planned house by one click takes floor, roof and chimney from it; insulation by one click
# boards the house inside and cuts the loss; the section „Wärme“ of a planned building and of the bungalow; the stove is lit by the action button, its
# flames show only then; watching how it is put up opens the house to its floor and closes it again. The garden of today at its real place, the old garage
# on the slab, no pavilion (Falko, 23.12.2026). No page error, few new programs.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9231 --serve natur_waerme
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur-waerme')
ck = lib.Checks('natur_waerme')
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 800, errs)
    lib.boot(pg, port, '?gg=1&lage=echt&bauphase=0&nogeo=1')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))

    def steps(n=6):
        for _ in range(n):
            E('GAME.step(0.05)')

    def zeige(art, i):
        """select it and wait until the panel is drawn (it draws on the next frame, late on a slow machine)"""
        E(f"GG.waehle('{art}', {json.dumps(i)}); GG.neu()"); steps(1)
        for _ in range(3):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    PROG = {'n': 0, 'neu': []}

    def ruhe():
        """until the garden round it has loaded what it still loads: the number of shader programs rests"""
        alt, k = -1, 0
        for _ in range(60):
            steps(3); time.sleep(.15)
            n = E('GAME.R.info.programs.length')
            k = k + 1 if n == alt else 0
            alt = n
            if k >= 4:
                break
        return alt

    def klick(js):
        """one of our own clicks: how many shader programs come with it"""
        ruhe()
        alt = set(J('GAME.R.info.programs.map(p => p.id)'))
        E(js); steps(6); time.sleep(.3); steps(2)
        neu = [p for p in J('GAME.R.info.programs.map(p => [p.id, p.name])') if p[0] not in alt]
        # (what every fire of the garden shares – the soft flames and the plume of smoke, gg/gg_dinge_schein.js, gg/gg_feuer_rauch.js – comes with the first one)
        PROG['neu'] += [p[1] for p in neu]
        PROG['n'] = len(PROG['neu']) - (2 if E('!!window.GGSCHEIN') else 0)

    try:
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        # (a slow machine needs longer until the workplace is open – wait for it, not for a second)
        for _ in range(120):
            if E("!!(window.GG && GG.on && window.GBAU && GBAU.active !== false && document.getElementById('ggeig'))"):
                break
            time.sleep(.5); steps(2)
        steps(4)
        E("GAME.setMode && DN.active === false && GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 11 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        for i in J('GBAU.state.items.map(i => i.id)'):
            E(f'GBAU.remove({i})')
        ck('the garden of today: phase 0, nothing reckons with a pavilion', E("(window.PHASE | 0) === 0 && !GGWAERME.netz().knoten.has('b:pavillon') && GGWAERME.netz().knoten.has('b:bungalow')"))
        # (a free place on the meadow, given as it was drawn)
        a = E("(p => GBAU.add('blockhaus', p[0], p[1], { az: LAGE.az(270), genau: true, o: { w: 4.6, d: 3.4 } }))(LAGE.nach(5, -20))")
        steps(4)
        t0 = ''
        for _ in range(60):
            zeige('bau', a)
            t0 = E("(document.querySelector('#ggeig') || {}).textContent || ''")
            if E("!!document.querySelector('[data-wa=ofen]')"):
                break
            time.sleep(.5)
        if not t0:
            print('   state:', E("JSON.stringify({ on: !!(window.GG && GG.on), act: window.GBAU && GBAU.active, eig: !!document.getElementById('ggeig'), n: GBAU.state.items.length, sel: GG.sel || null })"))
        ck('the house shows its section „Wärme“ with where the heat goes and a stove to set in', 'Wo die Wärme hingeht' in t0 and 'Ofen hineinstellen' in t0, t0[:200])
        klick("document.querySelector('[data-wa=ofen]').click()")
        st = J("(() => { const o = GBAU.state.items.find(i => i.typ === 'vs-ofen'), h = GBAU.state.items[0]; return { o: o && o.o, id: o && o.id, first: GBAU.built(h).facts.first, warn: GBAU.warnings.filter(w => /^ueber/.test(w.k)).length, drin: o && Math.hypot(o.x - h.x, o.y - h.y) }; })()")
        ck('one click: the stove stands inside on the floor, its chimney ends 40 cm over the ridge, the adviser has nothing against the place',
           st['o'] and abs(st['o']['zb'] - 0.25) < 0.02 and 0.2 < st['o']['zk'] - st['first'] < 0.6 and st['warn'] == 0 and st['drin'] < 2.2, json.dumps(st))
        # … and so it stands in the picture: its plate on the boards, the cap of the chimney over the ridge (a floor counted twice would lift it; the pipe for
        # the air, of zinc, goes down through the boards)
        H3 = J(f"(() => {{ const l = GB3D.LIVE.get({st['id']}), h = GB3D.LIVE.get({a}), b = new THREE.Box3(); let u = 9, o = 0; for (const c of l.group.children) {{ if (/gbecht/.test(c.name) || c.material === GB3D.mat('zink', l.B.o)) continue; b.setFromObject(c); u = Math.min(u, b.min.y); o = Math.max(o, b.max.y); }} return {{ u, o, boden: h.gz + h.B.innen.raum.zf, first: h.gz + h.B.facts.first }}; }})()")
        ck('… in the picture its plate lies on the boards and the chimney ends over the ridge', abs(H3['u'] - H3['boden']) < 0.02 and 0.3 < H3['o'] - H3['first'] < 0.75, json.dumps(H3))
        v0 = E(f"VSWHAUS.verlust(GGWAERME.lage({{ art: 'bau', id: {a} }}).S).h")
        zeige('bau', a)
        klick("document.querySelector('[data-wa=cm][data-v=\"16\"]').click()")
        v1 = E(f"VSWHAUS.verlust(GGWAERME.lage({{ art: 'bau', id: {a} }}).S).h")
        haut = E(f"!!GBAU.built(GBAU.state.items.find(i => i.id === {a})).o.innenhaut")
        ck('insulation by one click: less than a third of the loss, the house is boarded inside', v1 < v0 / 3 and haut, f'{v0:.0f} -> {v1:.0f} W/K')
        E('GBAU.undo()'); steps(3)
        ck('one step back takes it away again, the boards too', E("!GBAU.state.items.some(i => i.typ === 'vs-daemmung' || (i.o && i.o.innenhaut))"))
        zeige('bau', a)
        E("document.querySelector('[data-wa=cm][data-v=\"16\"]').click()"); steps(4)
        o = st['id']
        zeige('bau', o)
        t1 = E("document.querySelector('#ggeig').textContent")
        ck('the stove says how long it takes here, its price and its source', ('bis 18 Grad' in t1 or '18 Grad warm' in t1) and '€' in t1 and 'Quelle' in t1, t1[:300])
        lib.page_shot(pg, OUT, 'a_ofen')
        # moved along its wall until a rafter is in the way of the pipe: the panel says so, one click sets it between two of them
        weg = f"VSWORT.ruecken(GBAU.state.items.find(i => i.id === {o}), GBAU.state.items, GPLAN.site(), GBAU.built)"
        frei = E(weg + ' === null')
        k = E(f"""(() => {{
          const it = GBAU.state.items.find(i => i.id === {o});
          for (let k = 1; k < 40; k++) {{
            const [q] = GBFORM.welt(it, [[k * 0.02, 0]]);
            if (!VSWORT.ruecken(Object.assign({{}}, it, {{ x: q[0], y: q[1] }}), GBAU.state.items, GPLAN.site(), GBAU.built)) continue;
            GBAU.setze({o}, {{ x: q[0], y: q[1] }});
            return k;
          }}
          return 0;
        }})()"""); steps(3)
        zeige('bau', o)
        knopf = E("(document.querySelector('#ggeig [data-wa=ruecken]') || {}).textContent || ''")
        E("(document.querySelector('#ggeig [data-wa=ruecken]') || { click() {} }).click()"); steps(4)
        ck('set by itself it stands clear of the rafters; moved under one a click brings it out', frei and k > 0 and 'cm rücken' in knopf and E(weg + ' === null'), json.dumps([frei, k, knopf]))
        E('GBAU.undo(); GBAU.undo()'); steps(4)
        zeige('bestand', 'bungalow')
        t2 = E("document.querySelector('#ggeig').textContent")
        ck('the bungalow of today has the section too', 'Wo die Wärme hingeht' in t2 and 'Raummeter' in t2, t2[-300:])
        # the fire
        E('setView3(false, true)')
        E("GBAU.view('walk')"); steps(4)
        # the stove's own tongues, or the soft flames all fires of the garden share (gg/gg_dinge_schein.js) – one of them, never both
        weich = lambda i: f"!!(window.GGSCHEIN && GGSCHEIN.WELT && GGSCHEIN.WELT.has('vsw:{i}'))"
        sicht = f"(() => {{ const l = GB3D.LIVE.get({o}), m = GB3D.mat('vsw_flamme', l.B.o); return [l.group.children.some(c => c.material === m && c.visible), {weich(o)}]; }})()"
        time.sleep(.3); steps(10)
        kalt = J(sicht)
        p = J(f"(() => {{ const l = GB3D.LIVE.get({o}), h = GB3D.LIVE.get({a}), q = GB3D.toSite(l.r, 0.35, 1.3), t = GB3D.toSite(l.r, 0, 0); return [q, t]; }})()")
        (x, y), (tx, ty) = p
        E(f'GAME.view({x}, {y}, 1.98, {math.degrees(math.atan2(tx - x, ty - y))}, -20, 65)'); steps(2)
        akt = J("(KERN.acts() || []).filter(a => a && /^gg-waerme:/.test(a.id)).map(a => typeof a.label === 'function' ? a.label() : a.label)")
        E(f"(KERN.acts().find(a => a.id === 'gg-waerme:{o}') || {{ run() {{}} }}).run()"); steps(4)
        klick(f"(KERN.acts().find(a => a.id === 'gg-waerme:{o}') || {{ run() {{}} }}).run()"); steps(20)
        warm = J(sicht)
        ck('the stove: lay wood, light it – the flames show only while it burns', akt and 'Holz einlegen' in (akt[0] or '') and kalt == [False, False] and sum(warm) == 1, json.dumps([akt, kalt, warm]))
        E(f'GAME.view({x}, {y}, 1.98, {math.degrees(math.atan2(tx - x, ty - y))}, -20, 65)'); steps(1)
        lib.shot(pg, OUT, 'b_feuer')
        # from outside its light hardly passes the wall (no shadows: it would stand red on the snow behind the house)
        (vx, vy) = J(f"GB3D.toSite(GB3D.LIVE.get({o}).r, 0, -1.6)")
        E(f'GAME.view({vx}, {vy}, 1.7, {math.degrees(math.atan2(tx - vx, ty - vy))}, -10, 60)'); steps(10)
        vor = J("[GARTEN.cur(), +GARTEN.light.distance.toFixed(2)]")
        ck('behind the house its light stays inside', vor[0] == f'gginnen-feuer:vsw:{o}' and vor[1] < 1.1, json.dumps(vor))
        ck('stove, insulation and fire bring at most one new shader program', PROG['n'] <= 1, json.dumps([PROG['n'], PROG['neu']]))
        # ---- watching how the stove is put up: the house opens to its floor, people walk on it, afterwards all is there again ----
        ganz = f"(() => {{ const g = GB3D.LIVE.get({a}).group; return g.children.filter(c => !(c.name || '').startsWith('gginnen:')).map(c => c.visible); }})()"  # (the furniture comes and goes with the distance)
        vorher = J(ganz)
        E("GBAU.view('3d')"); steps(4)
        E(f"GBAU.select({o}); GGSCHAU.starte({o}, {{ art: 'zuschauen' }})")
        for _ in range(40):
            steps(6); time.sleep(.1)
            if E("GGSCHAU.an && !!GGSCHAU.B"):
                break
        steps(60)
        S = J(f"(() => {{ const P = GGSCHAU.B.P, G = P.G; let hoch = 0; for (const h of G.innen || []) if (h > 0.2) hoch++; return {{ an: GGSCHAU.an, offen: GB3D.LIVE.get({a}).group.children.filter(c => !c.visible).length, hoch }}; }})()")
        ck('watching: the house shows its floor only, and one walks on it', S['an'] and S['offen'] >= 3 and S['hoch'] > 100, json.dumps(S))
        glut = J("(L => (GGSCHAU.B.G.traverse(m => /^schau:(vsw_flamme|glut)$/.test(m.name) && L.push(m.visible)), L))([])")
        glut += [E(weich(o))]
        ck('… no fire before the chimney stands', len(glut) == 3 and not any(glut), json.dumps(glut))
        lib.shot(pg, OUT, 'c_zuschauen')
        E('GGSCHAU.ende()'); steps(8); time.sleep(.6); steps(4)
        ck('… afterwards the house is whole again', J(ganz) == vorher, json.dumps([vorher, J(ganz)]))
        # ---- the same in a building of today: roof and walls of the wooden house go, and come back ----
        holz = "GPLAN.site().buildings.find(b => b.key === 'holzhaus').foot"
        hx = J(f"(f => [0, 1].map(k => f.reduce((s, p) => s + p[k] / f.length, 0)))({holz})")
        oh = E(f"GBAU.add('vs-ofen', {hx[0]}, {hx[1]}, {{ az: LAGE.az(90), genau: true, o: {{ produkt: 'ofen-klein' }} }})"); steps(6); time.sleep(.3); steps(2)
        E(f"GBAU.select({oh}); GGSCHAU.starte({oh}, {{ art: 'zuschauen' }})")
        for _ in range(40):
            steps(6); time.sleep(.1)
            if E("GGSCHAU.an && !!GGSCHAU.B && GGWAERME.OFFEN.weg.length"):
                break
        steps(40)
        S = J("({ an: GGSCHAU.an, id: GGWAERME.OFFEN.id, weg: GGWAERME.OFFEN.weg.length, zu: GGWAERME.OFFEN.weg.filter(c => c.visible).length })")
        ck('… a building of today opens as well', S['an'] and S['id'] == 'holzhaus' and S['weg'] > 12 and S['zu'] == 0, json.dumps(S))
        E("window.__weg = GGWAERME.OFFEN.weg.slice(); 0")
        lib.shot(pg, OUT, 'd_holzhaus')
        E('GGSCHAU.ende()'); steps(8); time.sleep(.6); steps(4)
        ck('… and closes again, nothing stays away', E("GGWAERME.OFFEN.weg.length === 0 && GGWAERME.OFFEN.dazu.length === 0 && window.__weg.every(c => c.visible)"))
        for i in J('GBAU.state.items.map(i => i.id)'):
            E(f'GBAU.remove({i})')
        steps(10)
        ck('all gone: no fire is left', E("GGWAERME.FEUER.size === 0 && ![...GGFEUER.Q.keys(), ...((window.GGSCHEIN && GGSCHEIN.WELT) || new Map()).keys()].some(k => k.startsWith('vsw:'))"))
    except Exception as e:
        ck('ran to the end', False, repr(e)[:400])
    bad = [e for e in errs if '404' not in e]
    ck('no page errors', not bad, ' | '.join(bad)[:400])
ck.done()

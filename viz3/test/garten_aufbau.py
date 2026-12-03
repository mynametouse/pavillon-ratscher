# feat/garten-aufbau: „Aufbau zeigen“ (gbau/gb_aufbau.js, gg/gg_aufbau.js). Nothing at the start; an arbour with a porch built up in its
# eight phases with a picture each – only the foundation, then the floor, the frame … –, the door leaf from the façade on, the time of a
# phase change; „Röntgen“ (cladding and roofing translucent, one shared material, no broken shader); whole again (stand-ins gone,
# geometries freed); other options, another selection, the end of the mode and removing the thing while it is shown; small things
# (raised bed), a glass house, a pergola; areas have no phases; the section of the properties (own panel without the frame: slider,
# steps, chips, text, parts, cost), the sheet „Zuschnittliste“ in its own window; the registration with the frame (a stand-in for GG).
# Pictures in out/garten_aufbau/ (3D pictures *.jpg, page pictures *.png, the sheet z_blatt.png).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9078 --serve garten_aufbau
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_aufbau')
ck = lib.Checks('garten_aufbau')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def page_shot(name):
        steps(2)
        E("GAME.shot()")
        pg.screenshot(path=os.path.join(OUT, name + '.png'))
        print('shot', name, flush=True)

    MISS = []

    def click(sel):
        """a real click; where something lies over the control, a click by script (counted)"""
        try:
            pg.click(sel, timeout=5000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[:120])
            E("document.querySelector(%s).click()" % json.dumps(sel))

    def look(i, daz=38, el=24, k=2.5, up=1.1):
        """the orbit camera before the front of thing i, a little to the side and above"""
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), B = GBAU.built(it), g = KERN.ground(it.x, it.y) || 0;
          GAME.orbit(GBREGELN.frontDeg(it) + {daz}, {el}, Math.max(5.5, Math.max(B.o.w, B.o.d + B.foot.ver) * {k}), [it.x, it.y, g + {up}]); }})()""")
        steps(3)

    # what stands for thing i: its own meshes seen, the stand-ins seen and their triangles, the door leaves seen
    STATE = """(i => { const L = GB3D.LIVE.get(i); if (!L) return null; const g = L.group.children.find(c => c.name === 'gbau-aufbau:' + i), own = L.group.children.filter(c => c !== g);
      const vis = g ? g.children.filter(c => c.visible) : [], xr = vis.filter(c => c.material.transparent && c.material.type === 'MeshStandardMaterial');
      return { own: own.filter(c => c.visible).length, ownAll: own.length, stand: g ? g.children.length : -1, seen: vis.length, tris: vis.reduce((s, c) => s + c.geometry.attributes.position.count / 3, 0),
        doors: L.doors.map(k => DOORS[k] && DOORS[k].group.visible), st: GBAUFBAU.stand(), clear: xr.length, mats: [...new Set(xr.map(c => c.material.uuid))].length,
        opac: xr.length ? xr[0].material.opacity : 0, shadow: vis.filter(c => c.castShadow).length }; })"""

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        st = J("({ pan: !!document.getElementById('ggaufbau'), builds: GGAUFBAU.S.builds, st: GBAUFBAU.stand(), q: (window.GGQ || []).length, api: ['phasen', 'zuschnitt', 'text', 'blatt', 'zeige', 'roentgen'].every(k => typeof GBAUFBAU[k] === 'function') })")
        ck('nothing at the start: no panel, no stand-in built, nothing shown; the interface and the registration for the frame are there',
           not st['pan'] and st['builds'] == 0 and st['st'] == {'id': 0, 'n': None, 'rx': False} and st['q'] >= 1 and st['api'], json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        a = E("GBAU.add('laube-veranda', 4, -30, {})")
        steps(8)
        time.sleep(0.4)
        E(f"GBAU.select({a}); GBAU.view('3d')")
        steps(8)
        look(a)
        lib.shot(pg, OUT, 'a0_ganz')
        base = J(f"({STATE})({a})")
        P = J(f"GBAUFBAU.phasenVon(GB3D.LIVE.get({a}).B).map(p => ({{ n: p.n, ph: p.ph, id: p.id, name: p.name, teile: p.teile, alles: p.kosten.alles, bis: p.bis.alles }}))")
        print('phasen', json.dumps(P, ensure_ascii=False), flush=True)
        ck('an arbour with a porch has eight phases, from the foundation to the furnishing',
           [p['id'] for p in P] == ['fundament', 'boden', 'geruest', 'dachstuhl', 'dach', 'fassade', 'anbau', 'innen'] and base['stand'] == -1 and base['own'] == base['ownAll'] >= 8, json.dumps(base))
        # ---- phase by phase: a picture each, more and more stands, the thing's own meshes rest, the door hangs from the façade on
        S, ms = [], []
        for p in P:
            t = E(f"(() => {{ const t0 = performance.now(); const r = GBAUFBAU.zeige({a}, {p['n']}); return r ? performance.now() - t0 : -1; }})()")
            ms.append(round(t, 2))
            steps(2)
            S.append(J(f"({STATE})({a})"))
            lib.shot(pg, OUT, f"a{p['n']}_{p['id']}")
        print('states', json.dumps(S), 'ms', ms, 'cost', J("GGAUFBAU.S"), flush=True)
        ck('phase by phase more stands: the stand-ins seen grow with every phase, the thing\'s own meshes rest',
           all(s['own'] == 0 and s['st'] == {'id': a, 'n': i + 1, 'rx': False} for i, s in enumerate(S)) and all(S[i]['seen'] > S[i - 1]['seen'] and S[i]['tris'] > S[i - 1]['tris'] for i in range(1, 8))
           and S[0]['seen'] == 1 and S[7]['seen'] == S[7]['stand'], json.dumps([[s['seen'], s['tris']] for s in S]))
        ck('the door leaf hangs only from the façade\'s phase on', [s['doors'] for s in S] == [[False]] * 5 + [[True]] * 3, json.dumps([s['doors'] for s in S]))
        ck('a change of phase costs next to nothing: the stand-ins are built once, then only switched', all(t >= 0 for t in ms) and max(ms[1:]) < 12 and E("GGAUFBAU.S.builds") == 1, f'ms {ms}')
        # back and forth
        tb = E(f"(() => {{ const t0 = performance.now(); for (let k = 0; k < 40; k++) GBAUFBAU.zeige({a}, 1 + (k * 3) % 8); return (performance.now() - t0) / 40; }})()")
        print('ms per change', round(tb, 3), flush=True)
        # ---- X-ray: everything there, cladding and roofing translucent – one material; of a phase too
        p0 = E("(GAME.R.info.programs || []).length")
        E(f"GBAUFBAU.zeige({a}, null); GBAUFBAU.roentgen({a}, true)")
        steps(2)
        x = J(f"({STATE})({a})")
        lib.shot(pg, OUT, 'a_roentgen')
        p1 = E("(GAME.R.info.programs || []).length")
        look(a, daz=-150, el=30)
        lib.shot(pg, OUT, 'a_roentgen_hinten')
        look(a)
        E(f"GBAUFBAU.zeige({a}, 5)")
        steps(2)
        x5 = J(f"({STATE})({a})")
        lib.shot(pg, OUT, 'a_roentgen_phase5')
        okgl, gl = lib.check_gl(pg, 16)
        ck('„Röntgen“: everything stands, cladding and roofing translucent with one shared material and no shadow; a phase keeps it',
           x['st'] == {'id': a, 'n': None, 'rx': True} and x['seen'] == x['stand'] and x['clear'] >= 4 and x['mats'] == 1 and x['shadow'] < S[7]['shadow']
           and x5['st'] == {'id': a, 'n': 5, 'rx': True} and x5['mats'] == 1 and 1 <= x5['clear'] < x['clear'], json.dumps([x, x5]))
        ck('no broken shader, at most one new program for the translucent material, 16 textures per shader kept', okgl and p1 - p0 <= 1, f'programs {p0} -> {p1}, {json.dumps(gl)[:200]}')
        # ---- whole again: the stand-ins gone, their geometries freed, the door back
        E(f"GBAUFBAU.roentgen({a}, false)")
        nst = E(f"""(() => {{ window.__frei = 0; const g = GB3D.LIVE.get({a}).group.children.find(c => c.name === 'gbau-aufbau:{a}');
          for (const c of g.children) c.geometry.addEventListener('dispose', () => window.__frei++); return g.children.length; }})()""")
        E(f"GBAUFBAU.zeige({a}, null)")
        steps(2)
        lib.shot(pg, OUT, 'a9_wieder_ganz')
        w = J(f"({STATE})({a})")
        frei = E("window.__frei")
        ck('whole again: the thing as before, no stand-in left, every geometry of them freed, nothing shown',
           w['stand'] == -1 and w['own'] == base['own'] and w['doors'] == [True] and w['st'] == {'id': 0, 'n': None, 'rx': False} and frei == nst > 20, f'{json.dumps(w)} freed {frei} of {nst}')
        # ---- other options while a phase is shown: built anew, the phase stays; a porch gone: one phase less
        E(f"GBAUFBAU.zeige({a}, 4)")
        steps(2)
        E(f"GBAU.setOpt({a}, 'dach', 'pult')")
        steps(3)
        o1 = J(f"({STATE})({a})")
        lib.shot(pg, OUT, 'b4_pultdach_dachstuhl')
        E(f"GBAUFBAU.zeige({a}, 8); GBAU.setOpt({a}, 'veranda', 0); GBAU.setOpt({a}, 'regen', false)")
        steps(3)
        o2 = J(f"({STATE})({a})")
        ck('other options while it is shown: the stand-ins follow at once, the phase stays as far as it still exists',
           o1['st'] == {'id': a, 'n': 4, 'rx': False} and o1['own'] == 0 and o1['seen'] >= 4 and o1['doors'] == [False]
           and o2['st'] == {'id': a, 'n': 7, 'rx': False} and o2['own'] == 0 and o2['seen'] == o2['stand'], json.dumps([o1, o2]))
        E(f"GBAU.undo(); GBAU.undo(); GBAU.undo()")
        steps(3)
        # ---- leaving the selection, the mode; removing the thing
        hb = E("GBAU.add('hochbeet', -3, -24, { az: 0 })")
        steps(4)
        E(f"GBAU.select({a}); GBAUFBAU.zeige({a}, 3)")
        steps(2)
        s1 = J(f"({STATE})({a})")
        E(f"GBAU.select({hb})")
        steps(2)
        s2 = J(f"({STATE})({a})")
        E(f"GBAU.select({a}); GBAUFBAU.zeige({a}, 2)")
        steps(2)
        E("GBAU.exit()")
        steps(2)
        s3 = J(f"({STATE})({a})")
        E("GBAU.enter()")
        steps(4)
        E(f"GBAU.select({a}); GBAU.view('3d'); GBAUFBAU.zeige({a}, 2)")
        steps(2)
        E(f"GBAU.remove({a})")
        steps(2)
        s4 = J("({ st: GBAUFBAU.stand(), live: GB3D.LIVE.has(%d) })" % a)
        E("GBAU.undo()")
        steps(3)
        s5 = J(f"({STATE})({a})")
        ck('another selection shows the thing whole again; so does the end of the mode; a thing removed while shown leaves nothing behind',
           s1['st']['n'] == 3 and s2['st']['id'] == 0 and s2['stand'] == -1 and s2['own'] == base['own'] and s3['st']['id'] == 0 and s3['stand'] == -1
           and s4['st']['id'] == 0 and not s4['live'] and s5['stand'] == -1 and s5['own'] == base['own'] and s5['doors'] == [True], json.dumps([s1['st'], s2, s3, s4, s5]))
        # ---- a small thing in its steps; an area has none
        E(f"GBAU.select({hb}); GBAU.view('3d')")
        steps(6)
        look(hb, el=30, k=3.2, up=0.5)
        H = J(f"GBAUFBAU.phasenVon(GB3D.LIVE.get({hb}).B).map(p => p.name)")
        hs = []
        for n in range(1, len(H) + 1):
            E(f"GBAUFBAU.zeige({hb}, {n})")
            steps(2)
            hs.append(J(f"({STATE})({hb})")['seen'])
            lib.shot(pg, OUT, f'h{n}_hochbeet')
        E(f"GBAUFBAU.zeige({hb}, null)")
        rs = E("GBAU.add('rasen', 10, -22, {})")
        steps(3)
        ar = J(f"({{ r: GBAUFBAU.zeige({rs}, 1), x: GBAUFBAU.roentgen({rs}, true), st: GBAUFBAU.stand(), n: GBAUFBAU.phasenVon(GB3D.LIVE.get({rs}).B).length, pan: GGAUFBAU.oeffne({rs}), html: GGAUFBAU.html({rs}) }})")
        ck('a raised bed in three steps (box, filling, plants); an area has no phases and is left alone',
           H == ['Kasten', 'Füllung', 'Bepflanzung'] and hs[0] < hs[1] < hs[2] and ar == {'r': False, 'x': False, 'st': {'id': 0, 'n': None, 'rx': False}, 'n': 0, 'pan': False, 'html': ''}, json.dumps([H, hs, ar], ensure_ascii=False))
        E(f"GBAU.remove({rs})")
        # ---- a glass house and a pergola: frame, rafters, glass
        gw = E("GBAU.add('gewaechshaus', 11, -24, {})")
        pe = E("GBAU.add('pergola', -4, -31, {})")
        steps(6)
        for i, nm, ns in ((gw, 'g', (3, 4, 5, 6)), (pe, 'p', (1, 2, 3, 4))):
            E(f"GBAU.select({i}); GBAU.view('3d')")
            steps(6)
            look(i, el=22)
            nms = J(f"GBAUFBAU.phasenVon(GB3D.LIVE.get({i}).B).map(p => p.id)")
            for n in ns:
                E(f"GBAUFBAU.zeige({i}, {n})")
                steps(2)
                lib.shot(pg, OUT, f'{nm}{n}_{nms[n - 1]}')
            E(f"GBAUFBAU.zeige({i}, null)")
        steps(2)
        # ---- the section of the properties, here in a panel of its own (no frame): button, slider, steps, chips, X-ray, the sheet
        E(f"GBAU.select({a}); GBAU.view('3d')")
        steps(6)
        look(a)
        closed = E(f"GGAUFBAU.html({a})")
        ok = E(f"GGAUFBAU.oeffne({a})")
        steps(2)
        u1 = J("""(() => { const p = document.getElementById('ggaufbau'), q = s => p.querySelector(s); return { hidden: p.hidden, title: q('h3').textContent, name: q('.gg-aufbau-name').textContent, max: q('[data-aufbau=n]').max,
          val: q('[data-aufbau=n]').value, chips: [...p.querySelectorAll('.gg-aufbau-marken button')].map(b => b.textContent), on: q('.gg-aufbau-marken .on').textContent, text: q('.gg-aufbau-text').textContent,
          teile: p.querySelectorAll('.gg-aufbau-teile li').length, kosten: q('.gg-aufbau-kosten').textContent, w: p.offsetWidth, h: p.offsetHeight, st: GBAUFBAU.stand() }; })()""")
        page_shot('u1_fundament')
        click('#ggaufbau [data-aufbau="+"]')
        click('#ggaufbau [data-aufbau="+"]')
        steps(2)
        u3 = J("({ st: GBAUFBAU.stand(), name: document.querySelector('#ggaufbau .gg-aufbau-name').textContent, val: document.querySelector('#ggaufbau [data-aufbau=n]').value, teile: [...document.querySelectorAll('#ggaufbau .gg-aufbau-teile li')].map(l => l.textContent) })")
        page_shot('u3_wandgeruest')
        # the slider, as a drag sets it
        E("(() => { const r = document.querySelector('#ggaufbau [data-aufbau=n]'); r.value = 5; r.dispatchEvent(new Event('input', { bubbles: true })); })()")
        steps(2)
        u5 = J("({ st: GBAUFBAU.stand(), name: document.querySelector('#ggaufbau .gg-aufbau-name').textContent, same: !!document.querySelector('#ggaufbau [data-aufbau=n]'), kosten: document.querySelector('#ggaufbau .gg-aufbau-kosten').textContent })")
        click('#ggaufbau .gg-aufbau-marken [data-n="7"]')
        click('#ggaufbau [data-aufbau=rx]')
        steps(2)
        u7 = J("({ st: GBAUFBAU.stand(), rx: document.querySelector('#ggaufbau [data-aufbau=rx]').getAttribute('aria-pressed'), on: document.querySelector('#ggaufbau .gg-aufbau-marken .on').textContent })")
        page_shot('u7_veranda_roentgen')
        ck('the section: one button while the thing stands whole; opened it shows slider, eight steps, text, parts and cost of the phase',
           'data-aufbau="auf"' in closed and 'Aufbau zeigen' in closed and ok and not u1['hidden'] and u1['title'] == 'Laube mit Veranda' and u1['name'] == '1 von 8 Fundament' and u1['max'] == '8' and u1['val'] == '1'
           and len(u1['chips']) == 8 and u1['on'] == '1Fundament' and 'Punktfundamente' in u1['text'] and u1['teile'] >= 1 and '€' in u1['kosten'] and u1['st'] == {'id': a, 'n': 1, 'rx': False} and u1['w'] <= 320,
           json.dumps(u1, ensure_ascii=False))
        ck('steps, the slider, a chip and „Röntgen“ set the phase; the slider keeps its element while it is moved',
           u3['st']['n'] == 3 and u3['name'] == '3 von 8 Wandgerüst' and u3['val'] == '3' and any('Pfosten 7/7' in t for t in u3['teile'])
           and u5['st']['n'] == 5 and u5['name'].startswith('5 von 8') and u5['same'] and 'Bis hierher' in u5['kosten']
           and u7['st'] == {'id': a, 'n': 7, 'rx': True} and u7['rx'] == 'true' and u7['on'] == '7Veranda', json.dumps([u3, u5, u7], ensure_ascii=False))
        # „Abspielen“ builds it up step by step
        click('#ggaufbau [data-aufbau=rx]')
        click('#ggaufbau .gg-aufbau-marken [data-n="6"]')
        click('#ggaufbau [data-aufbau=spiel]')
        steps(30)
        pl1 = J("({ st: GBAUFBAU.stand(), b: document.querySelector('#ggaufbau [data-aufbau=spiel]').textContent })")
        steps(60)
        pl2 = J("({ st: GBAUFBAU.stand(), b: document.querySelector('#ggaufbau [data-aufbau=spiel]').textContent, val: document.querySelector('#ggaufbau [data-aufbau=n]').value })")
        ck('„Abspielen“ builds on phase by phase and stops at the last', pl1['st']['n'] == 7 and pl1['b'] == 'Halt' and pl2['st']['n'] == 8 and pl2['b'] == 'Abspielen' and pl2['val'] == '8', json.dumps([pl1, pl2]))
        # „Zuschnittliste“: the sheet in a window of its own
        blatt = ''
        try:
            with pg.expect_popup(timeout=20000) as pi:
                pg.click('#ggaufbau [data-aufbau=liste]')
            pop = pi.value
            pop.wait_for_load_state()
            blatt = pop.content()
            pop.set_viewport_size({'width': 940, 'height': 1200})
            pop.screenshot(path=os.path.join(OUT, 'z_blatt.png'), full_page=True)
            print('shot z_blatt', flush=True)
            pop.close()
        except Exception as ex:
            print('popup', repr(ex)[:200], flush=True)
        open(os.path.join(OUT, 'zuschnitt.html'), 'w', encoding='utf-8').write(blatt or E(f"GBAUFBAU.blattVon(GB3D.LIVE.get({a}).B, {{ datum: '3.12.2026' }})"))
        open(os.path.join(OUT, 'zuschnitt.txt'), 'w', encoding='utf-8').write(E(f"GBAUFBAU.textVon(GB3D.LIVE.get({a}).B, {{ datum: '3.12.2026' }})"))
        ck('„Zuschnittliste“ opens the sheet to print: the phases, every cross-section with its pieces and a sketch of the timbers',
           'Aufbau und Zuschnitt – Laube mit Veranda' in blatt and blatt.count('<svg viewBox') == 8 and 'Wandgerüst' in blatt and 'Sparren – schräge Enden' in blatt and 'Drucken' in blatt, blatt[:160])
        click('#ggaufbau [data-aufbau=zu]')
        steps(2)
        z = J(f"({{ s: ({STATE})({a}), btn: !!document.querySelector('#ggaufbau [data-aufbau=auf]'), on: !!document.querySelector('#ggaufbau .gg-aufbau.on') }})")
        click('#ggaufbau [data-aufbau=x]')
        ck('every control of the panel is reached by a real click', not MISS, ' | '.join(MISS[:3]))
        ck('„Fertig“ shows the thing whole and the button again; × closes the panel', z['s']['stand'] == -1 and z['s']['st']['id'] == 0 and z['btn'] and not z['on'] and E("document.getElementById('ggaufbau').hidden"), json.dumps(z))
        # ---- the frame: registered through the queue, the section handed over, clicks and inputs taken, the frame's selection followed
        E(f"""(() => {{ window.__T = []; window.__neu = 0;
          const GG = {{ on: true, sel: {{ art: 'bau', id: {a} }}, neu() {{ window.__neu++; }}, eigenschaften: {{ teil(t) {{ window.__T.push(t); }} }} }};
          for (const f of window.GGQ || []) f(GG); window.GG = GG; }})()""")
        f1 = J(f"""(() => {{ const t = window.__T.find(q => q.id === 'aufbau'), sel = {{ art: 'bau', id: {a} }}, box = document.createElement('div'); document.body.appendChild(box); box.id = 'ggtest'; box.innerHTML = t.html(sel);
          const r = {{ n: window.__T.filter(q => q.id === 'aufbau').length, id: t.id, fuer: [t.fuer(sel), t.fuer({{ art: 'pflanze', id: 0 }}), t.fuer(null), t.fuer({{ art: 'bau', id: 99999 }})], closed: !!box.querySelector('[data-aufbau=auf]') }};
          t.klick(box.querySelector('[data-aufbau=auf]'), sel); box.innerHTML = t.html(sel); r.open = !!box.querySelector('.gg-aufbau.on'); r.neu = window.__neu; r.st = GBAUFBAU.stand();
          const s = box.querySelector('[data-aufbau=n]'); s.value = 4; t.eingabe(s, sel); r.st4 = GBAUFBAU.stand(); r.name = box.querySelector('.gg-aufbau-name').textContent; return r; }})()""")
        steps(2)
        E(f"GG.sel = {{ art: 'bau', id: {hb} }}")
        steps(2)
        f2 = J("({ st: GBAUFBAU.stand(), neu: window.__neu })")
        E("document.getElementById('ggtest').remove(); delete window.GG; delete window.__T")
        ck('with the frame: one section „aufbau“ for buildings with phases; its button, slider and the frame\'s selection work as in the panel',
           f1['n'] == 1 and f1['id'] == 'aufbau' and f1['fuer'] == [True, False, False, False] and f1['closed'] and f1['open'] and f1['neu'] >= 1 and f1['st'] == {'id': a, 'n': 1, 'rx': False}
           and f1['st4']['n'] == 4 and f1['name'] == '4 von 8 Dachstuhl' and f2['st']['id'] == 0 and f2['neu'] > f1['neu'], json.dumps([f1, f2], ensure_ascii=False))
        print('cost', J("GGAUFBAU.S"), 'programs', p0, '->', E("(GAME.R.info.programs || []).length"), flush=True)
        E("GBAU.state.items.slice().forEach(i => GBAU.remove(i.id))")
        steps(2)
        E("GBAU.exit()")
    except Exception as ex:
        ck('section ran: garten_aufbau', False, repr(ex)[:500])
    ck.errors(errs)
ck.done()

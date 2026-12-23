# feat/garten-aufbau: „Aufbau zeigen“ (gbau/gb_aufbau.js, gg/gg_aufbau.js) with the workplace of the garden mode (GG, `?gg=1`). Nothing at
# the start but the section registered; an arbour with a porch built up in its eight phases with a picture each – only the foundation,
# then the floor, the frame with the porch's purlins … –, the door leaf from the façade on, the time of a phase change; „Röntgen“
# (cladding and roofing translucent, one shared material, no broken shader); whole again (stand-ins gone, geometries freed); other
# options, another selection, the end of the mode and removing the thing while it is shown; small things (raised bed), a glass house, a
# pergola; areas have no phases; the section in the frame's properties with a real mouse (button, steps, a slider dragged and held,
# chips, „Röntgen“, „Abspielen“, the sheet „Zuschnittliste“ in its own window, „Fertig“); without the frame the panel of its own.
# Pictures in out/garten_aufbau/ (3D pictures *.jpg, page pictures *.png – optional, lib.page_shot –, the sheet z_blatt.png).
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
    # the workplace of the garden mode under a test only with ?gg (gg/gg_rahmen.js)
    lib.garten(pg, port, '?gg=1')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def page_shot(name):
        """a picture of the page for the eye – never a condition of a check (lib.page_shot: 40 s at most, none after two misses)"""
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

    def look(i, daz=32, el=26, k=2.5, up=1.1):
        """the orbit camera before the front of thing i, a little to the side and above"""
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), B = GBAU.built(it), g = KERN.ground(it.x, it.y) || 0;
          GAME.orbit(GBREGELN.frontDeg(it) + {daz}, {el}, Math.max(5.5, Math.max(B.o.w, B.o.d + B.foot.ver) * {k}), [it.x, it.y, g + {up}]); }})()""")
        steps(3)

    # what stands for thing i: its own meshes seen, the stand-ins seen and their triangles, the door leaves seen. The loose furniture
    # (gg/gg_innen.js: the group 'gginnen:<id>' in the building's group, added by its throttled tick, seen from the last phase on) is not
    # the building's own: garten_innen checks it.
    STATE = """(i => { const L = GB3D.LIVE.get(i); if (!L) return null; const g = L.group.children.find(c => c.name === 'gbau-aufbau:' + i), own = L.group.children.filter(c => c !== g && !/^gginnen:/.test(c.name));
      const vis = g ? g.children.filter(c => c.visible) : [], xr = vis.filter(c => c.material.transparent && c.material.type === 'MeshStandardMaterial');
      return { own: own.filter(c => c.visible).length, ownAll: own.length, stand: g ? g.children.length : -1, seen: vis.length, tris: vis.reduce((s, c) => s + c.geometry.attributes.position.count / 3, 0),
        doors: L.doors.map(k => DOORS[k] && DOORS[k].group.visible), st: GBAUFBAU.stand(), clear: xr.length, mats: [...new Set(xr.map(c => c.material.uuid))].length,
        opac: xr.length ? xr[0].material.opacity : 0, shadow: vis.filter(c => c.castShadow).length }; })"""

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        st = J("({ pan: !!document.getElementById('ggaufbau'), builds: GGAUFBAU.S.builds, st: GBAUFBAU.stand(), gg: !!(window.GG && GG.on), teil: ((window.GG && GG.teile || []).find(t => t.id === 'aufbau') || {}).order, api: ['phasen', 'zuschnitt', 'text', 'blatt', 'zeige', 'roentgen'].every(k => typeof GBAUFBAU[k] === 'function') })")
        ck('nothing at the start: no panel, no stand-in built, nothing shown; the interface is there, the section registered with the frame (order 30)',
           not st['pan'] and st['builds'] == 0 and st['st'] == {'id': 0, 'n': None, 'rx': False} and not st['gg'] and st['teil'] == 30 and st['api'], json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        ck('the workplace is on with the mode', E("!!(window.GG && GG.on)"))
        # turned round: its front (door and porch) looks to the east, where no tree stands before it
        a = E("GBAU.add('laube-veranda', 4, -30, { az: 180 })")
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
        # the frame's rafters over the porch on their purlins, from the side and below
        E(f"GBAUFBAU.zeige({a}, 4)")
        look(a, daz=75, el=10, k=1.5, up=1.9)
        lib.shot(pg, OUT, 'a4_fusspfetten')
        look(a)
        ck('phase by phase more stands: the stand-ins seen grow with every phase, the thing\'s own meshes rest',
           all(s['own'] == 0 and s['st'] == {'id': a, 'n': i + 1, 'rx': False} for i, s in enumerate(S)) and all(S[i]['seen'] > S[i - 1]['seen'] and S[i]['tris'] > S[i - 1]['tris'] for i in range(1, 8))
           and S[0]['seen'] == 1 and S[7]['seen'] == S[7]['stand'], json.dumps([[s['seen'], s['tris']] for s in S]))
        ck('the door leaf hangs only from the façade\'s phase on', [s['doors'] for s in S] == [[False]] * 5 + [[True]] * 3, json.dumps([s['doors'] for s in S]))
        ck('a change of phase costs next to nothing: the stand-ins are built once, then only switched', all(t >= 0 for t in ms) and max(ms[1:]) < 12 and E("GGAUFBAU.S.builds") == 1, f'ms {ms}')
        # back and forth
        tb = E(f"(() => {{ const t0 = performance.now(); for (let k = 0; k < 40; k++) GBAUFBAU.zeige({a}, 1 + (k * 3) % 8); return (performance.now() - t0) / 40; }})()")
        print('ms per change', round(tb, 3), flush=True)
        # ---- X-ray: everything there, cladding and roofing translucent – one material; of a phase too
        p0 = E("(GAME.R.info.programs || []).filter(p => !p.pavAnkunft).length")
        E(f"GBAUFBAU.zeige({a}, null); GBAUFBAU.roentgen({a}, true)")
        steps(2)
        x = J(f"({STATE})({a})")
        lib.shot(pg, OUT, 'a_roentgen')
        p1 = E("(GAME.R.info.programs || []).filter(p => !p.pavAnkunft).length")
        look(a, daz=32, el=62, k=2.2)
        lib.shot(pg, OUT, 'a_roentgen_oben')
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
           w['stand'] == -1 and w['own'] == base['own'] and w['doors'] == [True] and w['st'] == {'id': 0, 'n': None, 'rx': False} and frei == nst >= 16, f'{json.dumps(w)} freed {frei} of {nst}')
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
        # garten-pflanzen (V20s): the bed's plants are pictures of the bed atlas – loaded once a planted thing stands
        for _ in range(60):
            if E("!window.GBKARTEN || GBKARTEN.bereit"):
                break
            steps(2)
            time.sleep(0.25)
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
        look(hb, daz=38, el=30, k=3.2, up=0.5)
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
        pe = E("GBAU.add('pergola', -9, -31, {})")
        steps(6)
        # the pergola (front to the south, az 270) seen from the east-south-east like the arbour – from its front trees stand before it
        for i, nm, ns, dz in ((gw, 'g', (3, 4, 5, 6), 38), (pe, 'p', (1, 2, 3, 4), -58)):
            E(f"GBAU.select({i}); GBAU.view('3d')")
            steps(6)
            look(i, daz=dz, el=24)
            nms = J(f"GBAUFBAU.phasenVon(GB3D.LIVE.get({i}).B).map(p => p.id)")
            for n in ns:
                E(f"GBAUFBAU.zeige({i}, {n})")
                steps(2)
                lib.shot(pg, OUT, f'{nm}{n}_{nms[n - 1]}')
            E(f"GBAUFBAU.zeige({i}, null)")
        steps(2)
        # ---- the section in the frame's properties, with a real mouse: button, steps, the slider dragged and held, chips, X-ray, play, sheet
        E(f"GBAU.select({a}); GBAU.view('3d')")
        steps(6)
        raf()
        look(a)
        SEC = '#ggeig section[data-teil=aufbau]'
        u0 = J(f"""(() => {{ const e = document.getElementById('ggeig'); return {{ shown: !!e && !e.hidden, teile: [...e.querySelectorAll('section.gg-teil')].map(s => s.dataset.teil),
          auf: !!e.querySelector('{SEC} [data-aufbau=auf]'), sel: GG.sel }}; }})()""")
        click(f'{SEC} [data-aufbau=auf]')
        steps(2)
        raf()
        UI = f"""(() => {{ const p = document.querySelector('{SEC}'), q = s => p && p.querySelector(s); if (!q('.gg-aufbau.on')) return {{ on: false, st: GBAUFBAU.stand(), auf: !!q('[data-aufbau=auf]') }};
          return {{ on: true, name: q('.gg-aufbau-name').textContent, max: q('[data-aufbau=n]').max, val: q('[data-aufbau=n]').value, chips: [...p.querySelectorAll('.gg-aufbau-marken button')].map(b => b.textContent),
            an: (q('.gg-aufbau-marken .on') || {{}}).textContent, text: q('.gg-aufbau-text').textContent, teile: [...p.querySelectorAll('.gg-aufbau-teile > div')].map(d => d.textContent),
            kosten: q('.gg-aufbau-kosten').textContent, rx: q('[data-aufbau=rx]').getAttribute('aria-pressed'), spiel: q('[data-aufbau=spiel]').textContent, w: p.offsetWidth,
            pad: getComputedStyle(q('.gg-aufbau-teile')).paddingLeft, st: GBAUFBAU.stand() }}; }})()"""
        u1 = J(UI)
        E(f"document.querySelector('{SEC}').scrollIntoView({{ block: 'end' }})")
        page_shot('u1_fundament')
        click(f'{SEC} [data-aufbau="+"]')
        raf()
        click(f'{SEC} [data-aufbau="+"]')
        steps(2)
        raf()
        u3 = J(UI)
        page_shot('u3_wandgeruest')
        # the slider dragged with the mouse: while it is held the phase follows and the element stays; let go, the section is drawn anew
        E(f"(() => {{ const r = document.querySelector('{SEC} [data-aufbau=n]'); r.scrollIntoView({{ block: 'center' }}); r.__mark = 1; }})()")
        raf()
        bb = pg.locator(f'{SEC} [data-aufbau=n]').bounding_box()
        xat = lambda v: bb['x'] + 8 + (bb['width'] - 16) * (v - 1) / 7
        yy = bb['y'] + bb['height'] / 2
        pg.mouse.move(xat(3), yy)
        pg.mouse.down()
        for v in (3.5, 4, 4.5, 5):
            pg.mouse.move(xat(v), yy, steps=2)
            steps(1)
        raf()
        u5h = J(f"({{ st: GBAUFBAU.stand(), same: !!(document.querySelector('{SEC} [data-aufbau=n]') || {{}}).__mark, name: document.querySelector('{SEC} .gg-aufbau-name').textContent, seen: ({STATE})({a}).seen }})")
        pg.mouse.up()
        steps(2)
        raf(3)
        u5 = J(UI)
        u5['frisch'] = not E(f"!!(document.querySelector('{SEC} [data-aufbau=n]') || {{}}).__mark")
        click(f'{SEC} .gg-aufbau-marken [data-n="7"]')
        raf()
        click(f'{SEC} [data-aufbau=rx]')
        steps(2)
        raf()
        u7 = J(UI)
        page_shot('u7_veranda_roentgen')
        ck('the section in the frame\'s properties: below the thing\'s own section, a button while it stands whole; opened: slider, eight steps, text, parts, cost',
           u0['shown'] and 'bau' in u0['teile'] and 'aufbau' in u0['teile'] and u0['teile'].index('aufbau') > u0['teile'].index('bau') and u0['auf'] and u0['sel'] == {'art': 'bau', 'id': a}
           and u1['on'] and u1['name'] == '1 von 8 Fundament' and u1['max'] == '8' and u1['val'] == '1' and len(u1['chips']) == 8 and u1['an'] == '1Fundament'
           and 'Punktfundamente' in u1['text'] and len(u1['teile']) >= 1 and '€' in u1['kosten'] and u1['st'] == {'id': a, 'n': 1, 'rx': False} and u1['w'] <= 312 and u1['pad'] == '9px',
           json.dumps([u0, u1], ensure_ascii=False))
        ck('steps, the slider held and let go, a chip and „Röntgen“ set the phase; while the slider is held the frame keeps its element and the 3D follows',
           u3['st']['n'] == 3 and u3['name'] == '3 von 8 Wandgerüst' and u3['val'] == '3' and any('Pfosten 7/7' in t for t in u3['teile'])
           and u5h['st']['n'] == 5 and u5h['same'] and u5h['name'].startswith('5 von 8') and u5h['seen'] > S[2]['seen']
           and u5['st']['n'] == 5 and u5['val'] == '5' and u5['frisch'] and 'Bis hierher' in u5['kosten']
           and u7['st'] == {'id': a, 'n': 7, 'rx': True} and u7['rx'] == 'true' and u7['an'] == '7Veranda', json.dumps([u3, u5h, u5, u7], ensure_ascii=False))
        # „Abspielen“ builds it up step by step
        click(f'{SEC} [data-aufbau=rx]')
        raf()
        click(f'{SEC} .gg-aufbau-marken [data-n="6"]')
        raf()
        click(f'{SEC} [data-aufbau=spiel]')
        steps(30)
        raf()
        pl1 = J(UI)
        steps(60)
        raf()
        pl2 = J(UI)
        ck('„Abspielen“ builds on phase by phase and stops at the last', pl1['st']['n'] == 7 and pl1['spiel'] == 'Halt' and pl2['st']['n'] == 8 and pl2['spiel'] == 'Abspielen' and pl2['val'] == '8', json.dumps([pl1['st'], pl1['spiel'], pl2['st'], pl2['spiel']]))
        # „Zuschnittliste“: the sheet in a window of its own
        blatt = ''
        try:
            with pg.expect_popup(timeout=20000) as pi:
                pg.click(f'{SEC} [data-aufbau=liste]', timeout=10000)
            pop = pi.value
            pop.wait_for_load_state()
            blatt = pop.content()
            pop.set_viewport_size({'width': 940, 'height': 1200})
            try:
                pop.screenshot(path=os.path.join(OUT, 'z_blatt.png'), full_page=True, timeout=40000)
                print('shot z_blatt', flush=True)
            except Exception as ex:
                print('note no picture z_blatt', repr(ex)[:160], flush=True)
            pop.close()
        except Exception as ex:
            print('popup', repr(ex)[:200], flush=True)
        open(os.path.join(OUT, 'zuschnitt.html'), 'w', encoding='utf-8').write(blatt or E(f"GBAUFBAU.blattVon(GB3D.LIVE.get({a}).B, {{ datum: '3.12.2026' }})"))
        open(os.path.join(OUT, 'zuschnitt.txt'), 'w', encoding='utf-8').write(E(f"GBAUFBAU.textVon(GB3D.LIVE.get({a}).B, {{ datum: '3.12.2026' }})"))
        ck('„Zuschnittliste“ opens the sheet to print: the phases, every cross-section with its pieces and a sketch of the timbers',
           'Aufbau und Zuschnitt – Laube mit Veranda' in blatt and blatt.count('<svg viewBox') == 8 and 'Wandgerüst' in blatt and 'Fußpfette' in blatt and 'Sparren – schräge Enden' in blatt and 'Drucken' in blatt, blatt[:160])
        click(f'{SEC} [data-aufbau=zu]')
        steps(2)
        raf()
        z = J(f"({{ s: ({STATE})({a}), ui: {UI} }})")
        ck('„Fertig“ shows the thing whole and the button again', z['s']['stand'] == -1 and z['s']['st']['id'] == 0 and not z['ui']['on'] and z['ui']['auf'], json.dumps(z))
        # ---- without the frame (narrow screens, ?gartenalt=1): the same section in a panel of its own
        E("GG.stop()")
        steps(2)
        raf()
        E(f"GBAU.select({a})")
        ok = E(f"GGAUFBAU.oeffne({a})")
        steps(2)
        v1 = J("""(() => { const p = document.getElementById('ggaufbau'), q = s => p.querySelector(s); return { hidden: p.hidden, title: q('h3').textContent, name: q('.gg-aufbau-name').textContent, st: GBAUFBAU.stand(), w: p.offsetWidth }; })()""")
        page_shot('v1_eigenes_fenster')
        click('#ggaufbau [data-aufbau="+"]')
        E("(() => { const r = document.querySelector('#ggaufbau [data-aufbau=n]'); r.__mark = 1; r.value = 5; r.dispatchEvent(new Event('input', { bubbles: true })); })()")
        v2 = J("({ st: GBAUFBAU.stand(), same: !!document.querySelector('#ggaufbau [data-aufbau=n]').__mark, name: document.querySelector('#ggaufbau .gg-aufbau-name').textContent })")
        E("document.querySelector('#ggaufbau [data-aufbau=n]').dispatchEvent(new Event('change', { bubbles: true }))")
        v3 = J("({ st: GBAUFBAU.stand(), name: document.querySelector('#ggaufbau .gg-aufbau-name').textContent })")
        click('#ggaufbau [data-aufbau=x]')
        v4 = J(f"({{ hidden: document.getElementById('ggaufbau').hidden, st: GBAUFBAU.stand(), s: ({STATE})({a}).stand }})")
        ck('without the frame a panel of its own: title, steps, the slider live and let go; × closes it and shows the thing whole',
           ok and not v1['hidden'] and v1['title'] == 'Laube mit Veranda' and v1['name'] == '1 von 8 Fundament' and v1['st'] == {'id': a, 'n': 1, 'rx': False} and v1['w'] <= 320
           and v2['st']['n'] == 5 and v2['same'] and v2['name'].startswith('5 von 8') and v3['st']['n'] == 5 and v4['hidden'] and v4['st']['id'] == 0 and v4['s'] == -1,
           json.dumps([v1, v2, v3, v4], ensure_ascii=False))
        ck('every control is reached by a real click', not MISS, ' | '.join(MISS[:3]))
        print('cost', J("GGAUFBAU.S"), 'programs', p0, '->', E("(GAME.R.info.programs || []).filter(p => !p.pavAnkunft).length"), flush=True)
        E("GBAU.state.items.slice().forEach(i => GBAU.remove(i.id))")
        steps(2)
        E("GBAU.exit()")
    except Exception as ex:
        ck('section ran: garten_aufbau', False, repr(ex)[:500])
    ck.errors(errs)
ck.done()

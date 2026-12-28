# feat/garten-stile: named styles of a planned thing in the properties of „Garten gestalten“ (gbau/gb_stile.js, gg/gg_stile.js) with the
# workplace (`?gg=1`) and a real mouse and keys: nothing at the start but the section registered (order 12); an arbour shows nine styles,
# „wie im Katalog“ and no style on; a click sets a style as one step of „Rückgängig“ (one gbau:schritt), its chip is on and the name shows;
# another style (roof form, door, windows), Strg+Z back to the first, Strg+Z back to the catalogue's look, Strg+Y again; a colour by hand
# is „eigener Stil“ with no chip on; a click on the style the thing has makes no step; a glass house gets only frame colours; a small thing
# has no section; GGSTILE without the frame; „Varianten“: six pictures of 300 × 180 rendered in the page (not empty, scrolled into view),
# a click on one applies it in one step, the pictures of the new state, no new shader program, closed again nothing left behind (geometries,
# textures), Strg+Z; age neu – vergraut – bemoost: one step each, tinted twins of the thing's materials and door leaf, no new shader program,
# the variants keep the age, Strg+Z back to new. Pictures in out/garten_stile/ (3D *.jpg, the variants v0…v5.jpg, the page *.png – optional).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve garten_stile
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_stile')
ck = lib.Checks('garten_stile')
SEC = '#ggeig section[data-teil=stile]'

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.garten(pg, port, '?gg=1')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def settle(n=3):
        steps(n)
        raf()

    def ruhig_mem():
        """Block 3b (lead, 16.12.2026): the geometries counted once the garden has settled – GBBUENDEL (gbau/gb_buendel.js) closes the
        holes of changed things STILL (1.5 s) after the last change with a new merge, SCHATTENWAHL (render/schatten_wahl.js) builds its
        nets a while after things stand still; both swap geometries, so a count taken in between is a moment, not a leak"""
        time.sleep(1.8)
        settle(3)
        E("if (window.SCHATTENWAHL && SCHATTENWAHL.fertig) SCHATTENWAHL.fertig(); GAME.R.shadowMap.needsUpdate = true; 0")
        settle(2)
        return json.loads(E(MEM))

    def page_shot(name):
        """a picture of the page for the eye – never a condition of a check"""
        settle(2)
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

    def look(i, daz=35, el=22, k=2.6):
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), B = GBAU.built(it), g = KERN.ground(it.x, it.y) || 0;
          GAME.orbit(GBREGELN.frontDeg(it) + {daz}, {el}, Math.max(6, Math.max(B.o.w, B.o.d + B.foot.ver) * {k}), [it.x, it.y, g + 1.2]); }})()""")
        steps(3)

    # the section as the page shows it: chips, the one on, the line under „Stil“
    UI = f"""(() => {{ const s = document.querySelector('{SEC}'); if (!s) return null;
      return {{ chips: [...s.querySelectorAll('[data-stil]')].map(b => b.dataset.stil), on: [...s.querySelectorAll('[data-stil].on')].map(b => b.dataset.stil),
        pressed: [...s.querySelectorAll('[data-stil][aria-pressed=true]')].map(b => b.dataset.stil), was: (s.querySelector('.gg-stile-was') || {{}}).textContent,
        alter: [...s.querySelectorAll('[data-alter]')].map(b => b.dataset.alter), alterOn: [...s.querySelectorAll('[data-alter][aria-pressed=true]')].map(b => b.dataset.alter),
        svg: s.querySelectorAll('[data-stil] svg').length, order: [...document.querySelectorAll('#ggeig section.gg-teil')].map(q => q.dataset.teil) }}; }})()"""
    opts = lambda i: J(f"GBKAT.opts(GBAU.state.items.find(q => q.id === {i}).typ, GBAU.state.items.find(q => q.id === {i}).o)")

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        st = J("({ teil: ((window.GG && GG.teile || []).find(t => t.id === 'stile') || {}).order, gg: !!(window.GG && GG.on), api: !!(window.GBSTILE && window.GGSTILE && GBSTILE.fuer('laube').length >= 8), sec: !!document.querySelector('section[data-teil=stile]') })")
        ck('nothing at the start: the section registered with the frame (order 12), the styles there, nothing shown', st == {'teil': 12, 'gg': False, 'api': True, 'sec': False}, json.dumps(st))
        E("KERN.scenario('gartenbau').run()")
        settle(8)
        time.sleep(0.8)
        settle(4)
        ck('the workplace is on with the mode', E("!!(window.GG && GG.on)"))
        E("window.__st = 0; KERN.on('gbau:schritt', () => window.__st++); 0")
        a = E("GBAU.add('laube', 4, -30, { az: 180 })")
        settle(4)
        E(f"GG.waehle('bau', {a})")
        settle(3)
        u = J(UI)
        ck('an arbour chosen: the section „Stil“ right after its name, size and turning, nine styles each with a small house, „wie im Katalog“, none on',
           u and len(u['chips']) == 9 and u['svg'] == 9 and u['on'] == [] and u['was'] == 'wie im Katalog'
           # (echt-bauen: the assistant's „Stimmen diese Maße?“ – section 'assi' – stands between the two; natur-ordnung, 23.12.2026: size, kind and
           # turning – what one uses most – stand open right after the name, „Stil“ is the first of the folded ones; natur-last: where the roof is too weak
           # for the snow of the place „Schnee und Sturm“ – section 'last' – goes before it, in red)
           and [q for q in u['order'] if q not in ('assi', 'last')][:3] == ['bau', 'bau-rest', 'stile'], json.dumps(u, ensure_ascii=False))
        page_shot('01_stile_katalog')
        E(f"GBAU.view('3d')")
        settle(4)
        look(a)
        lib.shot(pg, OUT, 'a0_katalog')

        # garten-klar (15.12.2026): „Stil“ is a fold-out of the properties now – one line with the style that is set until it is
        # clicked; a real click on that line opens it, and it stays open from then on (for every thing chosen later)
        zu = J(f"""(() => {{ const d = document.querySelector('{SEC} details.gg-falt'); return d ? {{ open: d.open, zeile: d.querySelector('summary').textContent }} : null; }})()""")
        click(f'{SEC} summary')
        ck('garten-klar: the styles are one line („Stil“, „wie im Katalog“) until it is clicked, then they are open',
           zu and not zu['open'] and 'Stil' in zu['zeile'] and 'wie im Katalog' in zu['zeile'] and E(f"document.querySelector('{SEC} details.gg-falt').open"), json.dumps(zu, ensure_ascii=False))
        # ---- a style with one click: one step, the chip on, the name shown
        n0 = E("__st")
        click(f'{SEC} [data-stil=schwedenrot]')
        settle(2)
        o1 = opts(a)
        u = J(UI)
        ck('„Schwedenrot“ clicked: Falun red, vertical boards, black felt, a board door – in one step of „Rückgängig“',
           [o1['farbe'], o1['wand'], o1['deck'], o1['tuer']] == ['rot', 'deckel', 'pappe', 'einfach'] and E("__st") - n0 == 1, json.dumps(o1) + f' steps {E("__st") - n0}')
        ck('its chip is on, the line says „Schwedenrot“', u['on'] == ['schwedenrot'] and u['pressed'] == ['schwedenrot'] and u['was'] == 'Schwedenrot', json.dumps(u, ensure_ascii=False))
        look(a)
        lib.shot(pg, OUT, 'a1_schwedenrot')
        page_shot('02_schwedenrot')

        # ---- another style: roof form, door and windows change too
        click(f'{SEC} [data-stil=modern]')
        settle(2)
        o2 = opts(a)
        u = J(UI)
        ck('„Grau modern“: a mono-pitch roof of 10° in metal, grey vertical boards, a glass door and a band of windows; one more step',
           [o2['dach'], o2['neig'], o2['deck'], o2['farbe'], o2['wand'], o2['tuer'], o2['fenster']] == ['pult', 10, 'blech', 'grau', 'deckel', 'glas', 'band'] and E("__st") - n0 == 2 and u['on'] == ['modern'],
           json.dumps(o2) + ' ' + json.dumps(u['on']))
        look(a)
        lib.shot(pg, OUT, 'a2_modern')
        click(f'{SEC} [data-stil=modern]')
        settle(1)
        ck('a click on the style it has: no change, no empty step', E("__st") - n0 == 2 and opts(a) == o2, f'steps {E("__st") - n0}')

        # ---- Strg+Z, Strg+Z, Strg+Y with the keys
        pg.keyboard.press('Control+z')
        settle(2)
        u = J(UI)
        ck('Strg+Z: back to „Schwedenrot“ exactly, its chip on', opts(a) == o1 and u['on'] == ['schwedenrot'], json.dumps(opts(a)) + ' ' + json.dumps(u['on']))
        pg.keyboard.press('Control+z')
        settle(2)
        u = J(UI)
        ck('Strg+Z again: the catalogue\'s look, no style on', J(f"GBAU.state.items.find(q => q.id === {a}).o") == {} and u['on'] == [] and u['was'] == 'wie im Katalog', json.dumps(J(f"GBAU.state.items.find(q => q.id === {a}).o")) + ' ' + json.dumps(u, ensure_ascii=False))
        pg.keyboard.press('Control+y')
        settle(2)
        u = J(UI)
        ck('Strg+Y: „Schwedenrot“ again', opts(a) == o1 and u['on'] == ['schwedenrot'], json.dumps(u['on']))

        # ---- by hand: „eigener Stil“ (the colour row may sit under „Mehr einstellen“ once styles are on top)
        E("(() => { const b = document.querySelector('#ggeig [data-set=farbe][data-v=blau]'), d = b && b.closest('details'); if (d && !d.open) d.open = true; })()")
        raf()
        click('#ggeig [data-set=farbe][data-v=blau]')
        settle(2)
        u = J(UI)
        ck('a colour chosen by hand: „eigener Stil“, no chip on', opts(a)['farbe'] == 'blau' and u['on'] == [] and u['was'] == 'eigener Stil', json.dumps(u, ensure_ascii=False))
        click(f'{SEC} [data-stil=laerche]')
        settle(2)
        o3 = opts(a)
        ck('„Lärche natur“ on a saddle roof of 25°: natural larch, vertical boards, green shingles (no green roof that steep)',
           [o3['farbe'], o3['wand'], o3['deck']] == ['natur', 'deckel', 'schindel'] and J(UI)['on'] == ['laerche'], json.dumps(o3))
        lib.shot(pg, OUT, 'a3_laerche')

        # ---- a glass house: frame colours only
        g = E("GBAU.add('gewaechshaus', 12, -30, { az: 180 })")
        settle(3)
        E(f"GG.waehle('bau', {g})")
        settle(3)
        u = J(UI)
        ck('a glass house: five styles, its own white frame is „Weiß skandinavisch“', u and len(u['chips']) == 5 and u['on'] == ['skandi'], json.dumps(u, ensure_ascii=False))
        click(f'{SEC} [data-stil=geflammt]')
        settle(2)
        og = opts(g)
        ck('„Schwarz geflämmt“ on a glass house: a black frame, glass walls and roof stay', [og['farbe'], og['wand'], og['deck']] == ['schwarz', 'glas', 'glas'], json.dumps(og))
        look(g)
        lib.shot(pg, OUT, 'g1_glas_schwarz')

        # ---- a small thing: no section
        h = E("GBAU.add('hochbeet', 8, -36, { az: 180 })")
        settle(3)
        E(f"GG.waehle('bau', {h})")
        settle(3)
        ck('a raised bed has no styles: no section', J(UI) is None and E("!!document.querySelector('#ggeig section[data-teil=bau]')"))

        # ---- through the API (the old window, tests): GGSTILE
        r = J(f"[GGSTILE.anwenden({a}, 'waldhuette'), GGSTILE.erkenne({a}), GGSTILE.anwenden({a}, 'waldhuette'), GGSTILE.anwenden({h}, 'skandi'), GGSTILE.anwenden({a}, 'nichtda')]")
        ck('GGSTILE without the frame: applies, recognises, nothing twice, nothing for a raised bed or an unknown style', r == [True, 'waldhuette', False, False, False], json.dumps(r))
        E(f"GG.waehle('bau', {a})")
        settle(2)
        page_shot('03_waldhuette')

        # ---- „Varianten“: six pictures rendered in the page, one by one; a click applies one; no new program after the first set; freed
        # Block 3b (lead, 16.12.2026): this section runs with the batches of GBBUENDEL off, as before Block 3b. With them on, the planned
        # things' own geometries reach the graphics chip only while a thing is on its own (the rig hides and shows the log hut for every
        # picture, a variant rebuilds it) and the batches swap theirs – three counts what it has uploaded, so on Actions the count after
        # the second open and close was 3 lower (1136 → 1133, runs 49758170086 and 49764772230); switched off only before closing, the
        # rig's cameras uploaded what they saw first (+16). The leftovers of the rig itself are what this section counts.
        E("if (window.GBBUENDEL) GBBUENDEL.schalte(false); 0")
        settle(3)
        MEM = "JSON.stringify({ p: (GAME.R.info.programs || []).length, g: GAME.R.info.memory.geometries, t: GAME.R.info.memory.textures })"
        m0 = json.loads(E(MEM))
        vl = J(f"GGSTILE.varianten({a})")
        print('varianten', json.dumps(vl, ensure_ascii=False), flush=True)
        ck('six variants of the log hut: other styles in its size, then the other sizes; none as it is now',
           len(vl) == 6 and len({v['id'] for v in vl}) == 6 and sum(1 for v in vl if v['gr']) >= 1 and sum(1 for v in vl if not v['gr']) >= 4 and all(v['stil'] != 'waldhuette' or v['gr'] for v in vl),
           json.dumps([v['name'] for v in vl], ensure_ascii=False))
        click(f'{SEC} [data-stil-var]')
        t0 = time.time()
        pg.wait_for_function("GGSTILE.fertig", timeout=300000, polling=500)
        tv = round(time.time() - t0, 1)
        settle(1)
        PICS = f"""(() => {{ const L = [...document.querySelectorAll('{SEC} .gg-stile-v')]; const c = document.createElement('canvas'); c.width = 60; c.height = 36; const x = c.getContext('2d');
          return L.map(b => {{ const im = b.querySelector('img'); if (!im || !im.complete) return {{ ok: false }}; x.drawImage(im, 0, 0, 60, 36); const d = x.getImageData(0, 0, 60, 36).data; let s = 0, q = 0, n = d.length / 4;
            for (let i = 0; i < d.length; i += 4) {{ const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; q += l * l; }} const m = s / n;
            return {{ ok: im.src.startsWith('data:image/jpeg'), w: im.naturalWidth, h: im.naturalHeight, mean: Math.round(m), sd: Math.round(Math.sqrt(Math.max(0, q / n - m * m))), name: b.querySelector('.gg-stile-vn').textContent, k: im.src.length }}; }}); }})()"""
        pv = J(PICS)
        m1 = json.loads(E(MEM))
        print('pictures', json.dumps(pv, ensure_ascii=False), 'cost', J("GGSTILE.S"), 'in', tv, 's', 'mem', m0, m1, flush=True)
        ck('„Varianten“ clicked: six pictures of 300 × 180 in the panel, each with its name, none empty or all one colour',
           len(pv) == 6 and all(p['ok'] and p['w'] == 300 and p['h'] == 180 and p['sd'] >= 6 and 15 <= p['mean'] <= 245 for p in pv) and len({p['k'] for p in pv}) >= 5,
           json.dumps(pv, ensure_ascii=False)[:600])
        # the six pictures as files for the eye (the page's own JPEGs)
        import base64
        for i, src in enumerate(J(f"[...document.querySelectorAll('{SEC} .gg-stile-v img')].map(im => im.src)")):
            open(os.path.join(OUT, f'v{i}.jpg'), 'wb').write(base64.b64decode(src.split(',', 1)[1]))
        sv = J("(() => { const v = document.querySelector('#ggeig .gg-stile-var'), e = document.getElementById('ggeig'); if (!v) return null; const a = v.getBoundingClientRect(), b = e.getBoundingClientRect(); return [Math.round(a.top), Math.round(a.bottom), Math.round(b.top), Math.round(b.bottom)]; })()")
        ck('the pictures are scrolled into view in the panel', sv and sv[0] >= sv[2] - 2 and sv[0] < sv[3], str(sv))
        page_shot('04_varianten')
        n1 = E("__st")
        v0 = vl[0]
        click(f'{SEC} .gg-stile-v[data-var="0"]')
        settle(2)
        o4 = opts(a)
        ck('a click on the first picture applies that variant in one step',
           E("__st") - n1 == 1 and all(o4[k] == v for k, v in v0['vals'].items()), json.dumps(v0['vals']) + ' ' + json.dumps(o4))
        pg.wait_for_function("GGSTILE.fertig", timeout=300000, polling=500)
        m2 = json.loads(E(MEM))
        ck('the six pictures of the new state come; no new shader program after the first set', m2['p'] == m1['p'], f'{m0} {m1} {m2}')
        click(f'{SEC} [data-stil-var]')
        settle(1)
        mA = ruhig_mem()
        ck('„Varianten“ again closes them: pictures gone, the targets freed', J(UI) and not E("!!document.querySelector('.gg-stile-var')") and not E("GGSTILE.rig") and E("GGSTILE.offen") == 0, f'{mA}')
        def auf_zu():
            click(f'{SEC} [data-stil-var]')
            pg.wait_for_function("GGSTILE.fertig", timeout=300000, polling=500)
            click(f'{SEC} [data-stil-var]')
            settle(1)
            return ruhig_mem()
        m9, mB = mA, auf_zu()
        if mB != mA: print('once more', mA, mB, flush=True); mA, mB = mB, auf_zu()  # (what came late from the world round it is no leak: it happens once)
        # (V55: nor what comes and goes, 398 → 396 → 398 textures; a leak is more every time)
        ck('open and closed once more: no geometry, texture or program left behind', all(mB[k] <= max(mA[k], m9[k]) for k in mB), f'{m9} → {mA} → {mB}')
        E("if (window.GBBUENDEL) GBBUENDEL.schalte(true); 0")
        pg.keyboard.press('Control+z')
        settle(2)
        ck('Strg+Z takes the variant back', E(f"GGSTILE.erkenne({a})") == 'waldhuette', str(E(f"GGSTILE.erkenne({a})")))
        url = E(f"GGSTILE.bild({a}, 1)")
        ck('without the frame: GGSTILE.bild renders one picture', url.startswith('data:image/jpeg') and len(url) > 3000, f'{len(url)}')
        E(f"GGSTILE.zu()")

        # ---- age: neu – vergraut – bemoost (the thing's materials get tinted twins with the same shader)
        AGE = f"""(() => {{ const L = GB3D.LIVE.get({a}); if (!L) return null; const ms = L.group.children.filter(c => c.isMesh).map(c => c.material), old = m => /:(grau|moos)$/.test(m.name || '');
          let dl = 0; for (const k of L.doors) if (DOORS[k]) DOORS[k].group.traverse(c => {{ if (c.isMesh && c.material && old(c.material)) dl++; }});
          const f = ms.find(m => /^boards/.test(m.name || ''));
          return {{ n: ms.length, alt: ms.filter(old).length, names: [...new Set(ms.map(m => m.name))], doors: dl, wand: f ? [f.color.r, f.color.g, f.color.b].map(v => +v.toFixed(3)) : null }}; }})()"""
        E(f"GG.waehle('bau', {a})")
        settle(2)
        u = J(UI)
        g0 = J(AGE)
        ck('the row „Alter“ under the styles: neu, vergraut, bemoost – neu on, nothing tinted', u['alter'] == ['neu', 'grau', 'moos'] and u['alterOn'] == ['neu'] and g0['alt'] == 0, json.dumps([u['alter'], u['alterOn'], g0]))
        pa = E("(GAME.R.info.programs || []).length")
        n2 = E("__st")
        click(f'{SEC} [data-alter=grau]')
        settle(3)
        g1 = J(AGE)
        u = J(UI)
        look(a)
        lib.shot(pg, OUT, 'a5_vergraut')
        ck('„vergraut“ clicked: o.alter grau in one step, the boards, trim, timber and roof in tinted twins, the door leaf too; the style stays',
           J(f"GBAU.state.items.find(q => q.id === {a}).o.alter") == 'grau' and E("__st") - n2 == 1 and g1['alt'] >= 2 and g1['doors'] >= 1 and u['alterOn'] == ['grau'] and u['was'] == 'Waldhütte',
           json.dumps(g1) + ' ' + json.dumps(u['alterOn']))
        click(f'{SEC} [data-alter=moos]')
        settle(3)
        g2 = J(AGE)
        look(a)
        lib.shot(pg, OUT, 'a6_bemoost')
        pb = E("(GAME.R.info.programs || []).length")
        lw = lambda c: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
        ck('„bemoost“: darker and greener boards than vergraut; no new shader program for the aged looks',
           g2['alt'] >= 2 and g1['wand'] and g2['wand'] and lw(g2['wand']) < lw(g1['wand']) and g2['wand'][1] / g2['wand'][0] > g1['wand'][1] / g1['wand'][0] and pb == pa,
           f"{g1['wand']} → {g2['wand']} programs {pa} → {pb}")
        click(f'{SEC} [data-stil-var]')
        pg.wait_for_function("GGSTILE.fertig", timeout=300000, polling=500)
        im = J(f"[...document.querySelectorAll('{SEC} .gg-stile-v img')].map(i => i.src)")
        if im:
            open(os.path.join(OUT, 'v_bemoost.jpg'), 'wb').write(base64.b64decode(im[0].split(',', 1)[1]))
        ck('the variants of a mossy thing are mossy too (they keep its age)', all('alter' not in v['vals'] for v in J(f"GGSTILE.varianten({a})")) and len(im) == 6, f'{len(im)}')
        click(f'{SEC} [data-stil-var]')
        pg.keyboard.press('Control+z')
        settle(2)
        pg.keyboard.press('Control+z')
        settle(3)
        g3 = J(AGE)
        ck('Strg+Z twice: new again, the materials of the catalogue', E(f"GBAU.state.items.find(q => q.id === {a}).o.alter ?? null") is None and g3['alt'] == 0 and g3['doors'] == 0 and J(UI)['alterOn'] == ['neu'], json.dumps(g3))
        r = J(f"[GGSTILE.alter({a}, 'moos'), GGSTILE.alter({a}, 'moos'), GGSTILE.alter({h}, 'grau'), GGSTILE.alter({a}, 'alt')]")
        ck('GGSTILE.alter without the frame: sets, nothing twice, not for a raised bed or an unknown age', r == [True, False, False, False], json.dumps(r))
        ck('clicks went to the controls themselves (nothing lay over them)', not MISS, ' | '.join(MISS[:3]))
        ck.errors(errs)
        gl = lib.check_gl(pg)
        ck('textures per shader within the limit, no broken program', gl[0], json.dumps(gl[1])[:300])
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
        try:
            page_shot('99_fehler')
        except Exception:
            pass
    ck.done()

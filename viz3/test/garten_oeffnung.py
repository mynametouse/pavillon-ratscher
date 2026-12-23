# garten-oeffnung: the windows and doors of a planned house one by one – checks with a real mouse.
# Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können …“ – angeklickt: „Umbauen“ (Fenster, Türen).
#   - a house set from the catalogue keeps its presets: no list in its options, nothing written by looking at „Fenster und Türen“
#   - the small plan of the four walls: a tap on a wall, a width – a window stands there, framed; dragged along the wall; another
#     width; 10 cm to the side; away again; each one step of „Rückgängig“
#   - a door in the back wall and one in a side wall: closed they stop the walker, open one walks through (colliders, floor, step)
#   - the old rows still work: another set of windows is a preset again
#   - the passage: a room built on at a wall of the house, „Durchgang zum Haus“ in the room's properties – with a door (closed it
#     stops the walker, open he walks from the room into the house), open, none; the room's back wall follows the house's wall
#   - the list and the cost follow; no new shader program
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9084 --serve garten_oeffnung
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_oeffnung')
ck = lib.Checks('garten_oeffnung')

HELP = """window.OE = {
  sek() { return document.querySelector('#ggeig section[data-teil="oeffnung"]'); },
  // the shader programs there are, and those the house wears: id → name of the material
  prog() { return GAME.R.info.programs.map(p => p.id); },
  traegt(id) { const M = {}; GB3D.LIVE.get(id).group.traverse(o => { for (const m of o.isMesh ? [].concat(o.material) : []) { const p = (GAME.R.properties.get(m) || {}).currentProgram; if (p) M[p.id] = m.name || m.type; } }); return M; },
  svg() { const s = OE.sek(); return s ? s.querySelector('svg.gg-oe-plan') : null; },
  // a point of wall w at a (metres along it) on the page – the same arithmetic as the plan's own, read from its marks
  wand(id, w, a, aus) { const svg = OE.svg(); if (!svg) return null; svg.scrollIntoView({ block: 'center' }); const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = +svg.dataset.oeK, cx = +svg.dataset.oeCx, cy = +svg.dataset.oeCy,
      o = GBAU.built(GBAU.state.items.find(q => q.id === id)).o, hw = o.w / 2, hd = o.d / 2, d = aus || 0;
    const p = w === 'v' ? [cx - a * k, cy + hd * k + d] : w === 'h' ? [cx - a * k, cy - hd * k - d] : w === 'r' ? [cx - hw * k - d, cy + a * k] : [cx + hw * k + d, cy + a * k];
    return [r.left + p[0] * r.width / vb.width, r.top + p[1] * r.height / vb.height]; },
  text() { const s = OE.sek(); return s ? s.textContent : null; },
  chips() { const s = OE.sek(); return s ? [...s.querySelectorAll('button')].map(b => (b.dataset.oeNeu ? 'neu:' + b.dataset.oeNeu + ':' + b.dataset.b : b.dataset.oeB ? 'b:' + b.dataset.art + ':' + b.dataset.oeB : b.dataset.oeD ? 'd:' + b.dataset.oeD : b.dataset.oeWeg ? 'weg' : b.dataset.oeVor ? 'vor' : '?') + (b.disabled ? ':zu' : '') + (b.getAttribute('aria-pressed') === 'true' ? ':an' : '')) : null; },
  zeichen() { const s = OE.svg(); return s ? { n: s.querySelectorAll('[data-oe-i]').length, an: [...s.querySelectorAll('[data-oe-i].on')].map(g => +g.dataset.oeI), glas: s.querySelectorAll('.gg-oe-glas').length, blatt: s.querySelectorAll('.gg-oe-blatt').length, neu: s.querySelectorAll('.gg-oe-neu').length, txt: [...s.querySelectorAll('.gg-oe-txt')].map(t => t.textContent) } : null; },
  // the house as it is built: glass panes and studs per wall, the doors, what the walker meets
  haus(id) { const it = GBAU.state.items.find(q => q.id === id), B = GBAU.built(it), hw = B.o.w / 2, hd = B.o.d / 2, wandVon = p => (p.a[3] < -hd + 0.12 ? 'h' : p.a[2] > hd - 0.12 ? 'v' : p.a[1] < -hw + 0.12 ? 'l' : p.a[0] > hw - 0.12 ? 'r' : '-');
    const glas = {}; for (const p of B.parts) if (p.t === 'box' && p.m === 'glas') { const w = wandVon(p); (glas[w] = glas[w] || []).push(w === 'v' || w === 'h' ? [+p.a[0].toFixed(3), +p.a[1].toFixed(3)] : [+p.a[2].toFixed(3), +p.a[3].toFixed(3)]); }
    return { oeff: it.o.oeff || null, oeffv: it.o.oeffv || null, fenster: B.o.fenster, tuer: B.o.tuer, glas, doors: B.doors.map(d => ({ key: d.key, x: +d.x.toFixed(3), y: +d.y.toFixed(3), w: +d.w.toFixed(3), ay: !!d.ay, sign: d.sign })), cols: B.cols.length, walks: B.walks.length,
      zeilen: B.list.filter(q => q.kat === 'Türen und Fenster').map(q => q.bez), kosten: Math.round(GBLISTE.summe(B).alles), inf: GB3D.info(id) && { tris: GB3D.info(id).tris, meshes: GB3D.info(id).meshes, doors: GB3D.info(id).doors } }; },
  // a door leaf of the walk controller: where its hinge is and which way the closed leaf runs, in the building's own frame
  blatt(id, key) { const L = GB3D.LIVE.get(id), D = DOORS['gbau:' + id + ':' + key]; if (!L || !D) return null; const r = L.r, lx = D.a[0] * r.c + D.a[1] * r.s, ly = -D.a[0] * r.s + D.a[1] * r.c, dx = D.hx - r.cx, dy = D.hy - r.cy;
    return { lx: +lx.toFixed(3), ly: +ly.toFixed(3), hx: +(dx * r.c + dy * r.s).toFixed(3), hy: +(-dx * r.s + dy * r.c).toFixed(3), t: D.t, rot: +(D.group.rotation.y - D.theta).toFixed(3), sichtbar: D.group.visible }; },
  // the walker set down at a point of the building's frame, looking along (ux, uy) of that frame; where it is afterwards, in that frame
  stell(id, x, y, ux, uy, hoch) { const L = GB3D.LIVE.get(id), p = GB3D.toSite(L.r, x, y), q = GB3D.toSite(L.r, x + ux, y + uy), P = GAME.P; P.x = p[0]; P.y = p[1]; P.feet = (KERN.ground(p[0], p[1]) || 0) + (hoch || 0); P.vz = 0;
    P.yaw = ((Math.atan2(q[0] - p[0], q[1] - p[1]) * 180 / Math.PI) % 360 + 360) % 360; P.body = P.yaw; P.pitch = -4; GAME.setView3 && GAME.setView3(false); },
  wo(id) { const L = GB3D.LIVE.get(id), r = L.r, dx = GAME.P.x - r.cx, dy = GAME.P.y - r.cy; return { x: +(dx * r.c + dy * r.s).toFixed(2), y: +(-dx * r.s + dy * r.c).toFixed(2), feet: +(GAME.P.feet - L.gz).toFixed(2), mode: GAME.P.mode }; },
  schritte: () => GBAU.ui.undo.length,
  // the most open spot of the garden: far from trees, buildings, the boundary and the brook (the pictures want a clear view)
  frei() { const S = GPLAN.site(), B = S.boundary, xs = B.map(p => p[0]), ys = B.map(p => p[1]), T = (S.trees || []).map(t => (Array.isArray(t) ? [t[0], t[1]] : [t.x, t.y])); let best = null;
    const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
    for (let x = Math.ceil(Math.min(...xs)); x <= Math.max(...xs); x++) for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) { const p = [x, y]; if (!GBREGELN.inP(p, B)) continue;
      let d = S.brook(x, y) - 4; for (const t of T) d = Math.min(d, Math.hypot(t[0] - x, t[1] - y)); for (let i = 0; i < B.length; i++) d = Math.min(d, seg(p, B[i], B[(i + 1) % B.length]) + 1);
      for (const b of S.buildings) for (let i = 0; i < b.foot.length; i++) d = Math.min(d, seg(p, b.foot[i], b.foot[(i + 1) % b.foot.length]) - 1);
      if (!best || d > best.d) best = { x, y, d: +d.toFixed(1) }; }
    return best; },
  // a room built on and its house: where the room leans, its passage, the house's list and leaves
  raum(rm, h) { const it = GBAU.state.items.find(q => q.id === rm), B = GBAU.built(it), H = GBAU.built(GBAU.state.items.find(q => q.id === h));
    return { an: it.o.an || null, durch: it.o.durch || null, lage: GBOEFF.durchLage(rm), liste: GBOEFF.liste(h), raumTueren: B.doors.map(d => d.key), hausTueren: H.doors.map(d => d.key + (d.ay ? ':y' : '')),
      futter: [B, H].map(X => X.list.filter(q => q.bez.startsWith('Futter')).length), zeilen: H.list.filter(q => q.kat === 'Türen und Fenster').map(q => q.bez), blaetter: Object.keys(DOORS).filter(k => k.startsWith('gbau:' + h + ':') || k.startsWith('gbau:' + rm + ':')).sort() }; },
  knoepfe() { return [...document.querySelectorAll('#ggeig section[data-teil="anbau"] [data-anbau="durch"]')].map(b => b.dataset.v + ':' + b.getAttribute('aria-pressed')); },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def landen(n=120):
        k = 0
        while k < n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1

    def sicht(v):
        E(f"GGANSICHT.geh('{v}', {{ sofort: true, ganz: true }})")
        steps(8)
        landen()
        raf(2)

    def druck(sel):
        # a real click; where the page's compositor is held back (GitHub's machines without a graphics card) the button is pressed
        # through the DOM: the same handler, the checks after it stay as they are
        try:
            pg.click(sel, timeout=20000)
        except Exception as e:
            print('note pressed through the DOM', sel, repr(e)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")
        steps(4)
        raf(2)

    SEK = '#ggeig section[data-teil="oeffnung"]'
    nah = lambda a, b, tol=0.011: abs(a - b) <= tol

    def tipp(p, pruefe, sel):
        # a real tap at a point of the small plan; if nothing came of it (events held back), the same tap through the DOM
        pg.mouse.click(p[0], p[1])
        steps(2)
        raf(2)
        if not E(pruefe):
            print('note tapped through the DOM', sel, flush=True)
            E(f"""(() => {{ const el = OE.sek().querySelector({json.dumps(sel)}); el.dispatchEvent(new MouseEvent('click', {{ bubbles: true, clientX: {p[0]}, clientY: {p[1]} }})); }})()""")
            steps(2)
            raf(2)

    def zieh(p0, p1, pruefe, sel, n=6):
        # a real drag; the same through pointer events of the DOM where the mouse did not arrive
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n, steps=2)
        pg.mouse.up()
        steps(3)
        raf(2)
        if not E(pruefe):
            print('note dragged through the DOM', sel, flush=True)
            E(f"""(() => {{ const el = OE.sek().querySelector({json.dumps(sel)}), ev = (t, x, y) => new PointerEvent(t, {{ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, button: 0 }});
              el.dispatchEvent(ev('pointerdown', {p0[0]}, {p0[1]})); for (let k = 1; k <= 4; k++) document.dispatchEvent(ev('pointermove', {p0[0]} + ({p1[0]} - {p0[0]}) * k / 4, {p0[1]} + ({p1[1]} - {p0[1]}) * k / 4));
              document.dispatchEvent(ev('pointerup', {p1[0]}, {p1[1]})); }})()""")
            steps(3)
            raf(2)

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        # ---- a house from the catalogue: its presets, no list
        ort = J("OE.frei()")
        X0, Y0 = ort['x'], ort['y']
        print('spot', json.dumps(ort), flush=True)
        h = E(f"GBAU.add('laube', {X0}, {Y0}, {{ az: 270, o: {{ w: 4, d: 3, fenster: 'eins', innen: 'leer' }} }})")
        steps(6)
        sicht('vogel')
        E(f"GG.waehle('bau', {h})")
        E(f"GAME.orbit(25, 16, 8.5, [{X0}, {Y0}, 1.2])")
        steps(8)
        E("GAME.shot()")
        prog0 = E("GAME.R.info.programs.length")
        progs0 = J("OE.prog()")
        H0 = J(f"OE.haus({h})")
        s0 = E("OE.schritte()")
        ck('a house set from the catalogue has its presets and no list of openings: one door, one window in the front wall',
           H0['oeff'] is None and H0['oeffv'] is None and [d['key'] for d in H0['doors']] == ['a'] and len(H0['glas'].get('v', [])) == 1 and not H0['glas'].get('h') and H0['zeilen'] == ['Fenster 80 × 90 cm', 'Tür 85 × 193 cm'],
           json.dumps(H0))
        # ---- „Fenster und Türen“: collapsed until asked for; opened with the mouse it shows the four walls
        t0 = E("OE.text()")
        zu = E("!!OE.sek() && !OE.svg()")
        druck(SEK + ' summary')
        Z0 = J("OE.zeichen()")
        ck('the properties have „Fenster und Türen“ – one line until it is opened; then the four walls from above, the front at the bottom, each wall saying where it looks',
           bool(t0) and 'Fenster und Türen' in t0 and '1 Tür · 1 Fenster' in t0 and zu and Z0 is not None and Z0['n'] == 2 and Z0['glas'] == 1 and Z0['blatt'] == 1 and Z0['txt'] == ['vorn · S', 'W', 'N', 'O'],
           json.dumps([t0, zu, Z0], ensure_ascii=False))
        # looking and choosing writes nothing
        p = J(f"OE.wand({h}, 'v', 0)")
        tipp(p, "GGOEFF.zustand.i === 0", '[data-oe-i="0"]')
        H1 = J(f"OE.haus({h})")
        c1 = J("OE.chips()")
        ck('a tap on the door chooses it (single or double, 10 cm to either side – it cannot be taken away); nothing is written by looking',
           E("GGOEFF.zustand.i") == 0 and H1['oeff'] is None and E("OE.schritte()") == s0 and 'weg' not in c1 and 'b:tuer:0.9' in c1 and 'b:doppel:1.6' in c1 and 'Haustür' in E("OE.text()"),
           json.dumps(c1))
        lib.page_shot(pg, OUT, 'a_plan_der_waende')
        # ---- a tap on the back wall, a width: a window stands there
        p = J(f"OE.wand({h}, 'h', 0.5)")
        tipp(p, "!!GGOEFF.zustand.neu", '[data-oe-wand="h"]')
        neu = J("GGOEFF.zustand.neu")
        c2 = J("OE.chips()")
        ck('a tap on the back wall marks the place and offers what fits there: windows 0,6 / 0,9 / 1,2 m, floor-to-ceiling 0,9 / 1,8 m, a door, a double door',
           neu is not None and neu['w'] == 'h' and nah(neu['a'], 0.5, 0.06) and [c for c in c2 if c.startswith('neu:')] == ['neu:fenster:0.6', 'neu:fenster:0.9', 'neu:fenster:1.2', 'neu:tief:0.9', 'neu:tief:1.8', 'neu:tuer:0.9', 'neu:doppel:1.6'] and J("OE.zeichen()")['neu'] == 1,
           json.dumps([neu, c2]))
        druck(SEK + ' [data-oe-neu="fenster"][data-b="0.9"]')
        H2 = J(f"OE.haus({h})")
        L2 = H2['oeff'] or []
        a_f = L2[2]['a'] if len(L2) == 3 else None
        ck('a click on „0,90 m“ sets the window: the list is written (door, the preset’s window, the new one), the house built anew with a pane in the back wall, one step of „Rückgängig“; the list of material has it',
           len(L2) == 3 and L2[2]['art'] == 'fenster' and L2[2]['w'] == 'h' and nah(L2[2]['a'], neu['a'], 0.001) and L2[2]['b'] == 0.9 and L2[1]['w'] == 'v' and len(H2['glas'].get('h', [])) == 1
           and nah(H2['glas']['h'][0][0], a_f - 0.4) and nah(H2['glas']['h'][0][1], a_f + 0.4) and H2['glas'].get('v') == H0['glas'].get('v') and E("OE.schritte()") == s0 + 1 and 'Fenster 90 × 90 cm' in H2['zeilen'] and H2['kosten'] > H0['kosten'] + 150
           and E("GGOEFF.zustand.i") == 2 and H2['inf']['tris'] > H0['inf']['tris'],
           json.dumps([H2, H0['kosten'], H0['inf']]))
        E("GAME.shot()")
        lib.shot(pg, OUT, 'b_fenster_hinten')
        lib.page_shot(pg, OUT, 'b_fenster_hinten_seite')
        # ---- dragged along its wall
        p0 = J(f"OE.wand({h}, 'h', {a_f})")
        p1 = J(f"OE.wand({h}, 'h', {a_f - 1.2})")
        zieh(p0, p1, f"Math.abs(GBOEFF.liste({h})[2].a - ({a_f})) > 0.3", '[data-oe-i="2"]')
        L3 = J(f"GBOEFF.liste({h})")
        H3 = J(f"OE.haus({h})")
        ck('dragged with the mouse along the wall it follows by the same way (1,2 m), the pane with it – one step of „Rückgängig“',
           nah(L3[2]['a'], a_f - 1.2, 0.06) and nah(H3['glas']['h'][0][0], L3[2]['a'] - 0.4) and E("OE.schritte()") == s0 + 2 and E("GGOEFF.zustand.i") == 2,
           json.dumps([L3, H3['glas']]))
        # ---- another width, 10 cm to the side
        druck(SEK + ' [data-oe-b="1.2"]')
        L4 = J(f"GBOEFF.liste({h})")
        druck(SEK + ' [data-oe-d="0.1"]')
        L5 = J(f"GBOEFF.liste({h})")
        ck('„1,20 m“ widens it where it stands, „10 cm“ moves it by a hand’s breadth', L4[2]['b'] == 1.2 and nah(L4[2]['a'], L3[2]['a'], 0.001) and nah(L5[2]['a'], L4[2]['a'] + 0.1, 0.001), json.dumps([L4, L5]))
        # ---- „Rückgängig“ and „Wiederholen“
        pg.keyboard.press('Control+z')
        steps(3)
        pg.keyboard.press('Control+z')
        steps(3)
        L6 = J(f"GBOEFF.liste({h})")
        pg.keyboard.press('Control+y')
        steps(3)
        pg.keyboard.press('Control+y')
        steps(4)
        raf(2)
        L7 = J(f"GBOEFF.liste({h})")
        ck('Strg+Z takes the two changes back one by one, Strg+Y brings them again', L6 == L3 and L7 == L5, json.dumps([L6, L7]))
        # ---- a door in the back wall: closed it stops the walker, open one walks through
        p = J(f"OE.wand({h}, 'h', 1.2)")
        tipp(p, "!!GGOEFF.zustand.neu", '[data-oe-wand="h"]')
        druck(SEK + ' [data-oe-neu="tuer"][data-b="0.9"]')
        H8 = J(f"OE.haus({h})")
        L8 = H8['oeff']
        t_h = next((e for e in L8 if e['art'] == 'tuer' and e['w'] == 'h'), None)
        d_h = next((d for d in H8['doors'] if d['key'] != 'a'), None)
        bl = J(f"OE.blatt({h}, '{d_h['key']}')") if d_h else None
        ck('a door set into the back wall with the mouse: a leaf of the walk controller hangs there, hinged at its end, lying in the wall; its own row in the list',
           t_h is not None and d_h is not None and nah(d_h['y'], -1.5 + 0.035) and nah(d_h['x'], t_h['a'] - 0.45) and bl is not None and nah(bl['lx'], 1) and nah(bl['hy'], -1.465) and len(H8['inf']['doors']) == 2
           and 'Tür 90 × 193 cm (2. Tür)' in H8['zeilen'] and H8['kosten'] > H2['kosten'] + 180,
           json.dumps([t_h, d_h, bl, H8['zeilen']]))
        E("GAME.shot()")
        lib.shot(pg, OUT, 'c_tuer_hinten')
        # ---- no new shader program for windows and doors (the same view as before the first change)
        prog1 = E("GAME.R.info.programs.length")
        # (V26: asked of the house itself – in the garden of today the animals and what the wind moves come into the picture meanwhile with programs of their own)
        neu = {k: v for k, v in J(f"OE.traegt({h})").items() if int(k) not in progs0}
        ck('windows and a further door bring no new shader program', not neu, f'{json.dumps(neu)}, in the whole garden {prog0} → {prog1}')
        sicht('fuss')
        key = f"gbau:{h}:{d_h['key']}"
        E(f"GAME.setDoorNow('{key}', false); OE.stell({h}, {t_h['a']}, -2.6, 0, 1)")
        steps(2)
        lib.shot(pg, OUT, 'd_vor_der_hintertuer')
        E("GAME.step(1.1, 1)")
        w_zu = J(f"OE.wo({h})")
        E(f"GAME.setDoorNow('{key}', true); OE.stell({h}, {t_h['a']}, -2.6, 0, 1)")
        steps(2)
        E("GAME.step(1.1, 1)")
        w_auf = J(f"OE.wo({h})")
        lib.shot(pg, OUT, 'e_durch_die_hintertuer')
        ck('on foot: the closed back door stops the walker outside; opened, he walks through it onto the floor of the house',
           w_zu['mode'] == 'walk' and w_zu['y'] < -1.5 and w_auf['y'] > -1.2 and w_auf['y'] < 1.5 and abs(w_auf['x'] - t_h['a']) < 0.4 and nah(w_auf['feet'], 0.247, 0.03),
           json.dumps([w_zu, w_auf]))
        # beside the door the wall is as closed as before
        E(f"OE.stell({h}, {t_h['a'] - 1.3}, -2.6, 0, 1)")
        E("GAME.step(1.1, 1)")
        w_wand = J(f"OE.wo({h})")
        ck('… and beside the door the wall stops him as before', w_wand['y'] < -1.5, json.dumps(w_wand))
        # ---- a door in a side wall: its leaf lies along that wall, and one walks through
        i_r = E(f"GBOEFF.dazu({h}, 'tuer', 'r', 0.2, 0.9)")
        steps(4)
        H9 = J(f"OE.haus({h})")
        d_r = next((d for d in H9['doors'] if d['ay']), None)
        br = J(f"OE.blatt({h}, '{d_r['key']}')") if d_r else None
        ck('a door in a side wall: its leaf runs along that wall (the building’s y axis), hinged 3,5 cm inside the wall’s face',
           i_r >= 0 and d_r is not None and br is not None and nah(abs(br['ly']), 1) and nah(br['lx'], 0, 0.02) and nah(br['hx'], 2 - 0.035) and nah(br['hy'], 0.2 - 0.45) and br['rot'] == 0,
           json.dumps([d_r, br]))
        keyr = f"gbau:{h}:{d_r['key']}"
        E(f"GAME.setDoorNow('{keyr}', false); OE.stell({h}, 3.1, 0.2, -1, 0)")
        steps(2)
        E("GAME.step(1.1, 1)")
        s_zu = J(f"OE.wo({h})")
        E(f"GAME.setDoorNow('{keyr}', true); OE.stell({h}, 3.1, 0.2, -1, 0)")
        steps(2)
        lib.shot(pg, OUT, 'f_vor_der_seitentuer_offen')
        E("GAME.step(1.1, 1)")
        s_auf = J(f"OE.wo({h})")
        ck('closed it stops the walker outside, opened he walks through the side wall into the house', s_zu['x'] > 2 and s_auf['x'] < 1.7 and s_auf['x'] > -2 and abs(s_auf['y'] - 0.2) < 0.45 and nah(s_auf['feet'], 0.247, 0.03), json.dumps([s_zu, s_auf]))
        lib.shot(pg, OUT, 'g_im_haus')
        # ---- away again with the mouse
        sicht('vogel')
        E(f"GAME.setDoorNow('{keyr}', false); GG.waehle(null)")
        E(f"GAME.orbit(25, 16, 8.5, [{X0}, {Y0}, 1.2])")
        steps(8)
        E("GAME.shot()")
        lib.shot(pg, OUT, 'h_fenster_und_tueren')
        E(f"GAME.orbit(295, 14, 8.5, [{X0}, {Y0}, 1.2])")
        steps(6)
        lib.shot(pg, OUT, 'i_seitentuer')
        E(f"GG.waehle('bau', {h})")
        E(f"GAME.orbit(25, 16, 8.5, [{X0}, {Y0}, 1.2])")
        steps(6)
        raf(2)
        n9 = len(H9['oeff'])
        p = J(f"OE.wand({h}, 'h', {L5[2]['a']})")
        tipp(p, "GGOEFF.zustand.i === 2", '[data-oe-i="2"]')
        druck(SEK + ' [data-oe-weg]')
        H10 = J(f"OE.haus({h})")
        ck('the window chosen and „Entfernen“: the wall is closed there again, the doors stay',
           len(H10['oeff']) == n9 - 1 and not H10['glas'].get('h') and len(H10['doors']) == 3 and 'Fenster 120 × 90 cm' not in H10['zeilen'], json.dumps(H10['oeff']))
        lib.page_shot(pg, OUT, 'j_nach_entfernen')
        E("GAME.shot()")
        prog2 = E("GAME.R.info.programs.length")
        # ---- the old rows: another set of windows is a preset again; „Rückgängig“ brings the own arrangement back
        E(f"GBAU.setOpt({h}, 'fenster', 'zwei')")
        steps(4)
        H11 = J(f"OE.haus({h})")
        pg.keyboard.press('Control+z')
        steps(4)
        H12 = J(f"OE.haus({h})")
        ck('„Fenster: zwei“ in the old row is a preset again (door and two windows, no list); Strg+Z brings the own arrangement back',
           H11['oeff'] is None and [d['key'] for d in H11['doors']] == ['a'] and H11['fenster'] == 'zwei' and H12['oeff'] == H10['oeff'] and len(H12['doors']) == 3, json.dumps([H11['oeff'], H12['oeff']]))
        # ---- „Wieder wie vorgegeben“
        druck(SEK + ' [data-oe-vor]')
        H13 = J(f"OE.haus({h})")
        ck('„Wieder wie vorgegeben“ drops the list: the house is the catalogue’s again, part for part', H13['oeff'] is None and H13['zeilen'] == H0['zeilen'] and H13['kosten'] == H0['kosten'] and H13['glas'] == H0['glas'], json.dumps(H13))
        print('cost', json.dumps({'ohne': H0['inf'], 'fenster': H2['inf'], 'tueren': H9['inf'], 'programme': [prog0, prog1, prog2]}), flush=True)
        # ---- the passage: a room built on at the house's east wall (its left side wall, seen from above with the front at the bottom)
        AN = '#ggeig section[data-teil="anbau"]'
        # (echt-bauen passung: under the eaves of walls of 2,05 m no one could stand in a room – it would stand free before the house)
        E(f"GBAU.setOpt({h}, 'h', 2.5)")
        steps(4)
        rm = E(f"GBAU.add('anbau-raum', {X0 + 3.3}, {Y0}, {{ o: {{ w: 2.4, d: 1.8, fenster: 'keine' }} }})")
        steps(6)
        E(f"GG.waehle('bau', {rm})")
        steps(3)
        raf(2)
        R0 = J(f"OE.raum({rm}, {h})")
        k0 = J("OE.knoepfe()")
        ck('a room set at the house’s side wall leans on it; its properties offer „Durchgang“: keiner (pressed), offen, mit Tür',
           R0['an'] == f'p:{h}' and R0['durch'] is None and R0['lage']['kann'] and R0['lage']['jetzt'] == '' and k0 == [':true', 'offen:false', 'tuer:false'], json.dumps([R0, k0]))
        s1 = E("OE.schritte()")
        druck(AN + ' [data-anbau="durch"][data-v="tuer"]')
        R1 = J(f"OE.raum({rm}, {h})")
        e1 = next((e for e in (R1['liste'] or []) if e['art'] == 'dtuer'), None)
        i1 = (R1['liste'] or []).index(e1) if e1 else -1
        dk = f"gbau:{h}:t{i1}a"
        d1 = R1['durch'] or {}
        ck('„mit Tür“: one step – the house’s wall gets a door into the room (its leaf hangs in the house’s wall, along it), the room’s back wall the same opening without a leaf',
           e1 is not None and e1['w'] == 'l' and e1['b'] == 0.9 and R1['durch'] is not None and d1.get('b') == 0.9 and nah(d1.get('h', 0), 1.95) and abs(d1.get('a', 9)) <= 1.2 - 0.25 - 0.45 + 0.001
           and f't{i1}a:y' in R1['hausTueren'] and R1['raumTueren'] == ['a'] and dk in R1['blaetter'] and R1['futter'] == [1, 0] and 'Tür 90 × 195 cm (zum Anbau)' in R1['zeilen']
           and R1['lage']['jetzt'] == 'tuer' and E("OE.schritte()") == s1 + 1 and J("OE.knoepfe()") == [':false', 'offen:false', 'tuer:true'],
           json.dumps([R1, s1]))
        lib.page_shot(pg, OUT, 'k_raum_am_haus_seite')
        E("GG.waehle(null)")
        E(f"GAME.orbit(140, 18, 10, [{X0 + 1.5}, {Y0}, 1.3])")
        steps(8)
        E("GAME.shot()")
        lib.shot(pg, OUT, 'k_raum_am_haus')
        # on foot, in the room, looking at the house
        sicht('fuss')
        a_d = d1.get('a', 0)
        E(f"GAME.setDoorNow('{dk}', false); OE.stell({rm}, {a_d}, 0.3, 0, -1, 0.25)")
        steps(2)
        lib.shot(pg, OUT, 'l_im_raum_tuer_zu')
        E("GAME.step(1.0, 1)")
        zu = J(f"[OE.wo({rm}), OE.wo({h})]")
        E(f"GAME.setDoorNow('{dk}', true); OE.stell({rm}, {a_d}, 0.3, 0, -1, 0.25)")
        steps(2)
        lib.shot(pg, OUT, 'm_im_raum_tuer_offen')
        E("GAME.step(1.0, 1)")
        auf = J(f"[OE.wo({rm}), OE.wo({h})]")
        lib.shot(pg, OUT, 'n_im_haus_angekommen')
        ck('on foot: the closed door stops the walker in the room; opened, he walks through both walls onto the floor of the house',
           zu[0]['y'] > -0.9 and zu[1]['x'] < -2 and auf[1]['x'] > -1.85 and auf[1]['x'] < 2 and abs(auf[1]['y'] - e1['a']) < 0.4 and nah(auf[1]['feet'], 0.247, 0.03) and nah(zu[0]['feet'], 0.247, 0.03),
           json.dumps([zu, auf]))
        # ---- open: no leaf, one walks through
        sicht('vogel')
        E(f"GG.waehle('bau', {rm})")
        steps(3)
        raf(2)
        druck(AN + ' [data-anbau="durch"][data-v="offen"]')
        R2 = J(f"OE.raum({rm}, {h})")
        sicht('fuss')
        E(f"OE.stell({rm}, {a_d}, 0.3, 0, -1, 0.25)")
        steps(2)
        lib.shot(pg, OUT, 'o_durchgang_offen')
        E("GAME.step(1.0, 1)")
        off = J(f"[OE.wo({rm}), OE.wo({h})]")
        ck('„offen“: the leaf is gone, the lining stays in both walls – he walks through',
           any(e['art'] == 'durch' and e['w'] == 'l' for e in R2['liste']) and dk not in R2['blaetter'] and R2['futter'] == [1, 1] and R2['durch'] is not None and R2['lage']['jetzt'] == 'offen' and off[1]['x'] > -1.85 and off[1]['x'] < 2,
           json.dumps([R2, off]))
        # ---- none: both walls closed again; „Rückgängig“ opens them
        sicht('vogel')
        E(f"GG.waehle('bau', {rm})")
        steps(3)
        raf(2)
        druck(AN + ' [data-anbau="durch"][data-v=""]')
        R3 = J(f"OE.raum({rm}, {h})")
        sicht('fuss')
        E(f"OE.stell({rm}, {a_d}, 0.3, 0, -1, 0.25)")
        steps(2)
        E("GAME.step(1.0, 1)")
        gz = J(f"[OE.wo({rm}), OE.wo({h})]")
        pg.keyboard.press('Control+z')
        steps(4)
        R4 = J(f"OE.raum({rm}, {h})")
        ck('„keiner“: the house’s wall and the room’s back wall are whole again and stop him; Strg+Z opens both again',
           not any(e['art'] in ('durch', 'dtuer') for e in R3['liste']) and R3['durch'] is None and R3['futter'] == [0, 0] and gz[0]['y'] > -0.9 and R4['durch'] == R2['durch'] and R4['liste'] == R2['liste'],
           json.dumps([R3, gz, R4['durch']]))
        # ---- the house moved away: the room stands free, its back wall closed (the house keeps its opening)
        E(f"GBAU.setze({h}, {{ x: {X0 - 6} }})")
        steps(6)
        R5 = J(f"OE.raum({rm}, {h})")
        ck('the house moved away: the room stands free and its back wall is closed', R5['an'] is None and R5['durch'] is None and R5['futter'][0] == 0 and R5['lage']['grund'] == 'frei', json.dumps(R5))
        # ---- the plan and the measure plan: every opening of the list, on its wall
        # a house with its own list (a door, a second door, two windows) and one set with its presets
        listA = [{"art": "tuer", "w": "v", "a": 0, "b": 0.9}, {"art": "tuer", "w": "l", "a": 0, "b": 0.9}, {"art": "fenster", "w": "r", "a": 0, "b": 0.9}, {"art": "fenster", "w": "h", "a": 0, "b": 0.9}]
        hA = E(f"GBAU.add('laube', {X0 + 9}, {Y0}, {{ az: 270, o: {{ w: 4, d: 3, fenster: 'keine', tuerpos: 'mitte', oeff: {json.dumps(listA)} }} }})")
        hB = E(f"GBAU.add('laube', {X0 - 9}, {Y0}, {{ az: 270, o: {{ w: 4, d: 3, fenster: 'zwei', tuerpos: 'mitte' }} }})")
        steps(6)
        sicht('plan')
        nA = J(f"(GBOEFFREIN.liste(GBAU.state.items.find(q => q.id == {hA}).o, GBKAT.typ('laube')) || []).length")
        nB = J(f"(GBOEFFREIN.liste(GBAU.state.items.find(q => q.id == {hB}).o, GBKAT.typ('laube')) || []).length")
        planA = J(f"document.querySelectorAll('#topsvg [data-gboff=\"{hA}\"]').length")
        planB = J(f"document.querySelectorAll('#topsvg [data-gboff=\"{hB}\"]').length")
        ck('the plan draws every opening of the list – the house with its own list (a door, a second door, two windows) and the one with its presets',
           nA == 4 and nB >= 2 and planA == nA and planB == nB,
           json.dumps([hA, nA, planA, hB, nB, planB]))
        mp = J("GBAU.massplan()") or ""
        mpA = mp.count('data-gboff="%s"' % hA)
        mpB = mp.count('data-gboff="%s"' % hB)
        ck('the measure plan draws every opening of the list – doors a thick line, windows a thin dashed one',
           mpA == nA and mpB == nB and '.fenster{stroke:#fff' in mp,
           json.dumps([mpA, nA, mpB, nB]))
        def aufWand(hid):
            return J(f"(() => {{ const it = GBAU.state.items.find(q => q.id == {hid}), o = GBAU.built(it).o, T = GBKAT.typ('laube'), S = GBOEFFREIN.striche(o, T), hw = o.w / 2, hd = o.d / 2; if (!S) return false; return S.every(e => (e.n[0] !== 0 ? Math.abs(Math.abs(e.p[0]) - hw) : Math.abs(Math.abs(e.p[1]) - hd)) < 1e-9 && e.n[0] * e.p[0] + e.n[1] * e.p[1] > 0); }})()")
        wA, wB = aufWand(hA), aufWand(hB)
        ck('every opening lies on the outer wall: both ends on the wall, the normal pointing out', wA is True and wB is True, json.dumps([wA, wB]))
        lib.page_shot(pg, OUT, 'plan_oeffnungen')
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

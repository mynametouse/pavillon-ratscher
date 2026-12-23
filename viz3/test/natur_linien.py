# natur-linien: hedges and fences that follow a curve as one thing (gbau/gb_linie.js, gb_linie_bild.js) – checks and pictures in the browser.
# Falko, 22.12.2026: „… Zäune … letztendlich alles ist sehr gerade, eckig, kantig, rechtwinklig. Ich möchte aber auch organische Strukturen“.
#   - every kind of fence and of hedge stands along its line: few draw calls, two new shader programs for all of them together, no broken one
#   - the walker is stopped along the curve and comes through where the gate is; the gate opens and closes
#   - the lawn goes along the hedge's curve only; the list knows the length of the way; the adviser measures along the curve
#   - pictures from eye height, near and far, on the laptop's tier „mittel“ at the garden's real place
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9203 --serve natur_linien
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ALLES = len(sys.argv) > 2 and sys.argv[2] == 'alle'
OUT = lib.out('natur_linien')
ck = lib.Checks('natur_linien')
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGL2RenderingContext); pat(window.WebGLRenderingContext); })()"""
HELP = r"""window.LT = {
  // what a planned line is made of: its meshes, their triangles, the program each draws with
  teile(id) { const L = GB3D.LIVE.get(id); if (!L) return null; const o = {}; L.group.traverse(x => { if (!x.isMesh || !x.userData.gbau) return; const m = x.material, P = GAME.R.properties.get(m);
      o[m.name] = { tris: x.geometry.attributes.position.count / 3, cast: x.castShadow, farbe: !!x.geometry.attributes.color, bild: !m.map || !!(m.map.image && (m.map.image.width || m.map.source.data)) }; });
    return { teile: o, n: Object.keys(o).length, lang: L.B.facts.lang, name: L.B.facts.name, cols: L.B.cols.length }; },
  zaehl() { const R = GAME.R, rbd = R.renderBufferDirect, I = [0, 0, 0, 0]; R.renderBufferDirect = function (c, s, g, m, o, gr) { const n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0; const k = s ? 0 : 2;
      I[k]++; I[k + 1] += Math.round(Math.min(n, g.drawRange.count) / 3) * (o.isInstancedMesh ? o.count : 1); return rbd.call(this, c, s, g, m, o, gr); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; } return { calls: I[0], tris: I[1], shCalls: I[2], shTris: I[3], programs: R.info.programs.filter(p => !p.pavAnkunft).length }; },
  // walks from (x0, y0) towards (x1, y1) for t seconds → how far along that way he came
  geh(x0, y0, x1, y1, t = 3) { const P = GAME.P, l = Math.hypot(x1 - x0, y1 - y0); P.mode = 'walk'; P.x = x0; P.y = y0; P.feet = KERN.ground(x0, y0); P.vz = 0; P.yaw = P.body = Math.atan2(x1 - x0, y1 - y0) * 180 / Math.PI; P.pitch = 0;
    GAME.sim(1, 0, 0, t); return +(((P.x - x0) * (x1 - x0) + (P.y - y0) * (y1 - y0)) / l).toFixed(2); },
  // the site point s metres along a thing's line, `quer` metres to its left
  bei(id, s, quer = 0) { const L = GB3D.LIVE.get(id), W = GBLINIE.linie(L.B.o.f), q = W.at(s); return GB3D.toSite(GB3D.rotOf(L.it), q.x + q.nx * quer, q.y + q.ny * quer); },
  tor(id) { const k = Object.keys(DOORS).find(k => DOORS[k].gbau === id); if (!k) return null; const D = DOORS[k]; let t = 0; D.group.traverse(x => { if (x.isMesh) t += x.geometry.attributes.position.count / 3; }); return { label: D.label, t: +D.t.toFixed(2), tris: t, w: +D.w.toFixed(2) }; },
}"""
# (site metres at the garden's real place: the open lawn between the apple trees, 4 m from the next tree or house and well inside the border)
SCHWUNG = [[-5, -0.9], [-2.6, 0.7], [0.4, -0.2], [3, -1], [5.2, 0.8]]

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    pg.add_init_script(GPU)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def bild(name, x, y, zx, zy, h=1.62, zh=0.6, fov=55):
        """from (x, y) at eye height towards (zx, zy)"""
        E(f"""(() => {{ const x = {x}, y = {y}, d = Math.hypot({zx} - x, {zy} - y), g = KERN.ground(x, y); GGANSICHT.geh('fuss', {{ sofort: true, x, y }}); GAME.step(0.05); GAME.setView3 && GAME.setView3(false);
            GAME.view(x, y, g + {h}, Math.atan2({zx} - x, {zy} - y) * 180 / Math.PI, Math.atan2(KERN.ground({zx}, {zy}) + {zh} - g - {h}, d) * 180 / Math.PI, {fov}); }})(); 0""")
        steps(5)
        if E("!!(window.SCHATTEN && SCHATTEN.settle)"):
            E("SCHATTEN.settle(); 0")
        lib.shot(pg, OUT, name)

    try:
        lib.boot(pg, port, '?gg&lage=echt&bauphase=0&wetter=klar')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15.3 * 60; DN.update(true); 0")
        steps(6)
        lib.settle_light(pg)
        E("document.querySelectorAll('#toast').forEach(e => (e.style.visibility = 'hidden'))")
        k0 = J("LT.zaehl()")
        # ---- one line of every kind, one after the other at the same place, a picture far and near
        ZX, ZY = -6.5, -18.5
        f = lambda b: json.dumps({'p': SCHWUNG, 'b': b})
        ALLE = [('zaun-frei', z, {'zaun': z, 'tor': 7}, h) for z, h in J("Object.keys(GBLINIE.ZAEUNE).map(z => [z, 1.05])")] + \
               [('zaun-frei', 'rosen', {'zaun': 'lattenzaun', 'ranke': 'rosen', 'tor': 7}, 1.1)] + \
               [('hecke-frei', h, {'hecke': h}, {'schnitt': 1.5, 'wolke': 1.3, 'buchs': 0.35, 'wild': 1.8, 'lavendel': 0.45}.get(h, 1.05)) for h in J("Object.keys(GBLINIE.HECKEN)")] + \
               [('mauer-frei', m, {'mauer': m, 'stein': st or 'sand', 'wuchs': 'viel' if m == 'kalk' else 'etwas'}, h) for m, st, h in J("Object.entries(GBLINIE.MAUERN).map(([k, m]) => [k, m.stein, m.h[1]])")]
        T, teuer = {}, []
        for typ, art, o, h in ALLE:
            br = {'buchs': 0.32, 'wolke': 1.0, 'lavendel': 0.45, 'wild': 1.6, 'benjes': 0.9}.get(art, 0.5 if typ == 'mauer-frei' else 0.7)
            i = E(f"GBAU.add('{typ}', {ZX}, {ZY}, {{ az: 90, o: Object.assign({json.dumps(o)}, {{ h: {h}, f: {f(br)} }}) }})")
            steps(8)
            E("GG.waehle(null)")
            steps(3)
            # (every picture of this thing, not only those of the leaves: the turf behind the first wall with a bed fetches the lawn's photo only now. One that never
            # comes stays red: after 30 s the check below reads what is there)
            E(f"(async () => {{ const M = [...GBLINBILD.M.values()]; GB3D.LIVE.get({i}).group.traverse(x => {{ if (x.isMesh && x.userData.gbau) M.push(x.material); }}); for (let n = 0; n < 300; n++) {{ if (M.every(m => !m.map || (m.map.image && (m.map.image.width || m.map.source.data)))) return; await new Promise(r => setTimeout(r, 100)); }} }})()")
            T[art] = J(f"LT.teile({i})")
            # (every kind near; far and at the gate with ‚natur_linien:alle‘ – a picture takes this machine half a minute)
            bild(f'{art}_nah', ZX - 1.6, ZY - 3.0, ZX + 0.6, ZY, zh=0.6 if h > 0.6 else 0.2, fov=52)
            if ALLES or art in ('trocken', 'wild'):
                bild(f'{art}_fern', ZX - 3.6, ZY - 5.8, ZX + 0.8, ZY + 0.2)
            if typ == 'zaun-frei' and ALLES:
                bild(f'{art}_tor', *J(f"LT.bei({i}, 5.6, -2.6)"), *J(f"LT.bei({i}, 7, 0)"), zh=0.5)
            k = J("LT.zaehl()")
            teuer.append([art, k['calls'], k['tris'], k['shCalls'], k['programs']])
            E(f"GBAU.remove({i})")
            steps(4)
        ck('every kind of fence, hedge and wall stands: at most nine meshes (a flowering hedge: what flowers in one month is one), each with colours of its own or a covering’s, pictures loaded',
           all(T[a] and 1 <= T[a]['n'] <= (9 if a in ('wild', 'benjes') else 6 if a == 'rosen' else 5) and all(q['bild'] for q in T[a]['teile'].values()) and any(q['farbe'] for q in T[a]['teile'].values()) for _, a, _, _ in ALLE), json.dumps({a: T[a] and [T[a]['n'], [q['bild'] for q in T[a]['teile'].values()]] for a in T}))
        ck('its length is the way’s, not its box’s', all(T[a] and abs(T[a]['lang'] - 11.7) < 0.3 for _, a, _, _ in ALLE), json.dumps({a: T[a] and T[a]['lang'] for _, a, _, _ in ALLE}))
        print('cost', json.dumps({'without': k0, 'with': teuer}), flush=True)
        # (two programs for wood, bark, stone and for leaves, two to three for the bark strip of natur-wege, one or two for the plants of natur-flaechen in the joints)
        ck('at most two new shader programs for all fences, hedges and walls (and those of the strip under a hedge, of the plants in a wall)', J("LT.zaehl()")['programs'] - k0['programs'] <= 8, json.dumps([k0['programs'], teuer[-1]]))
        # ---- the walker: stopped along the curve, through at the gate
        i = E(f"GBAU.add('zaun-frei', {ZX}, {ZY}, {{ az: 90, o: {{ zaun: 'lattenzaun', tor: 7, h: 1.1, f: {f(0.12)} }} }})")
        steps(8)
        halt = []
        for s in (1.0, 2.6, 4.4, 9.0, 11.0):
            a, z = J(f"LT.bei({i}, {s}, -1.6)"), J(f"LT.bei({i}, {s}, 1.6)")
            halt.append(E(f"LT.geh({a[0]}, {a[1]}, {z[0]}, {z[1]})"))
        ck('the fence stops the walker wherever he walks against its curve', all(0.7 < v < 1.55 for v in halt), json.dumps(halt))
        a, z = J(f"LT.bei({i}, 7, -1.6)"), J(f"LT.bei({i}, 7, 1.6)")
        zu, t0 = E(f"LT.geh({a[0]}, {a[1]}, {z[0]}, {z[1]})"), J(f"LT.tor({i})")
        E(f"Object.values(DOORS).filter(D => D.gbau === {i}).forEach(D => {{ D.target = 1; }})")
        steps(50)
        auf, t1 = E(f"LT.geh({a[0]}, {a[1]}, {z[0]}, {z[1]})"), J(f"LT.tor({i})")
        E("GG.waehle(null)")
        steps(3)
        bild('tor_offen', *J(f"LT.bei({i}, 5.2, -3.0)"), *J(f"LT.bei({i}, 7, 0)"), zh=0.5)
        ck('the closed gate stops him, the open one lets him through', zu < 1.55 and auf > 2.2 and t0['t'] == 0 and t1['t'] == 1 and t0['label'] == 'Tor', json.dumps([zu, auf, t0, t1]))
        E(f"GBAU.remove({i})")
        steps(4)
        # ---- the panel: „Durchgang“ sets a gate, moves it along the line, makes a gap of it, closes the line again
        i = E(f"GBAU.add('zaun-frei', {ZX}, {ZY}, {{ az: 90, o: {{ zaun: 'zaun', h: 1.1, f: {f(0.12)} }} }})")
        steps(6)
        E(f"GG.waehle('bau', {i})")
        steps(4)
        knopf = lambda a: E(f"(() => {{ const b = document.querySelector('[data-lin-art=\"{a}\"]'); if (b) b.click(); return !!b; }})()")
        tore = lambda: E(f"Object.values(DOORS).filter(D => D.gbau === {i}).length")
        da = [knopf('tor')]
        steps(6)
        n1 = tore()
        schieb = "(() => { const r = document.querySelector('[data-lin=s]'); if (!r) return null; r.value = '%s'; r.dispatchEvent(new Event('input', { bubbles: true })); const z = !!(GGLINIEN.S.zeig && GGLINIEN.S.zeig.visible); r.dispatchEvent(new Event('change', { bubbles: true })); return z; })()" % 3
        geist = E(schieb)
        steps(6)
        wo = J(f"GGLINIEN.stand({i})")
        lib.page_shot(pg, OUT, 'durchgang')
        da.append(knopf('luecke'))
        steps(6)
        n2 = tore()
        da.append(knopf('-'))
        steps(6)
        ck('„Durchgang“ in the panel: a gate at once, moved with the slider (a pale shape shows where), a gap, closed again', all(da) and n1 == 1 and geist and abs(wo['s'] - 3) < 0.06 and wo['art'] == 'tor' and n2 == 0 and J(f"GGLINIEN.stand({i})")['art'] == '', json.dumps([da, n1, geist, wo and [wo['s'], wo['art']], n2]))
        E(f"GBAU.remove({i})")
        steps(4)
        # ---- the lawn: bare along the hedge only
        i = E(f"GBAU.add('hecke-frei', {ZX}, {ZY}, {{ az: 90, o: {{ hecke: 'schnitt', h: 1.4, f: {f(0.7)} }} }})")
        steps(8)
        # (six places on its line, six a metre beside it – with the hedge, and the same ones once it is gone: beside it nothing may change)
        wo = J(f"[[1, 3, 5, 7, 9, 11].map(s => LT.bei({i}, s, 0)), [1, 3, 5, 7, 9, 11].map((s, j) => LT.bei({i}, s, j % 2 ? 1 : -1))]")
        KAHL = "((P) => { const R = GRASS.footRects(); return P.map(L => L.map(([x, y]) => R.some(q => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1 && GRASS.imFleck(q.r, x, y)))); })(%s)" % json.dumps(wo)
        kahl = J(KAHL)
        E(f"GBAU.remove({i})")
        steps(6)
        frei = J(KAHL)
        ck('the lawn goes along the hedge’s curve only', all(kahl[0]) and not all(frei[0]) and kahl[1] == frei[1] and not all(kahl[1]), json.dumps([kahl, frei]))
        # ---- a wall stops the walker, too, and its plants follow the year
        i = E(f"GBAU.add('mauer-frei', {ZX}, {ZY}, {{ az: 90, o: {{ mauer: 'trocken', h: 0.9, tor: 6, wuchs: 'viel', f: {f(0.5)} }} }})")
        steps(8)
        halt = []
        for s in (1.5, 4.2, 8.4, 10.5):
            a, z = J(f"LT.bei({i}, {s}, -1.9)"), J(f"LT.bei({i}, {s}, 1.9)")
            halt.append(E(f"LT.geh({a[0]}, {a[1]}, {z[0]}, {z[1]})"))
        a, z = J(f"LT.bei({i}, 6, -1.9)"), J(f"LT.bei({i}, 6, 1.9)")
        durch = E(f"LT.geh({a[0]}, {a[1]}, {z[0]}, {z[1]})")
        ck('the wall stops the walker, its gap lets him through', all(0.8 < v < 1.75 for v in halt) and durch > 2.4, json.dumps([halt, durch]))
        E("GG.waehle(null)")
        steps(3)
        bild('mauer_luecke', *J(f"LT.bei({i}, 4.6, -3.0)"), *J(f"LT.bei({i}, 6, 0)"), zh=0.4)
        E(f"GBAU.remove({i})")
        steps(4)
        # ---- the sitting wall: one walks up to its oak boards and sits down, looking back to where one came from
        i = E(f"GBAU.add('mauer-frei', {ZX}, {ZY}, {{ az: 90, o: {{ mauer: 'sitz', h: 0.45, f: {f(0.5)} }} }})")
        E("GG.waehle(null)")
        steps(8)
        a = J(f"""(() => {{ const L = GB3D.LIVE.get({i}), Z = L.B.extra.sitze[0], r = GB3D.rotOf(L.it), [x, y] = GB3D.toSite(r, Z[0], Z[1]), [ex, ey] = GB3D.toSite(r, Z[0] - Z[3] * 0.85, Z[1] - Z[4] * 0.85);
            const P = GAME.P; P.mode = 'walk'; P.x = ex; P.y = ey; P.feet = KERN.ground(ex, ey); P.vz = 0; P.yaw = P.body = Math.atan2(x - ex, y - ey) * 180 / Math.PI; P.pitch = -15; return {{ n: L.B.extra.sitze.length, yaw: (Math.atan2(ex - x, ey - y) * 180 / Math.PI + 360) % 360 }}; }})()""")
        steps(12)
        wort = E("(() => { const a = KERN.acts().find(q => q.id === 'linien:sitz'); return a ? a.label() : null; })()")
        E("(() => { const a = KERN.acts().find(q => q.id === 'linien:sitz'); if (a) a.run(); })()")
        steps(20)
        sitzt = J("(PLAY.seat && { art: PLAY.seat.kind, yaw: PLAY.seat.yaw, hoch: PLAY.seat.eye - KERN.ground(PLAY.seat.x, PLAY.seat.y) })")
        if E("!!(window.SCHATTEN && SCHATTEN.settle)"):
            E("SCHATTEN.settle(); 0")
        lib.shot(pg, OUT, 'sitz_blick')
        E("PLAY.stand()")
        steps(12)
        ck('the sitting wall has its oak seats; one sits down on one, at the height of a bench, looking the way one came from',
           a['n'] == 2 and wort == 'Auf die Mauer setzen' and sitzt and sitzt['art'] == 'sit' and abs((sitzt['yaw'] - a['yaw'] + 180) % 360 - 180) < 3 and 1.1 < sitzt['hoch'] < 1.45 and not J("!!PLAY.seat"), json.dumps([a, wort, sitzt]))
        E(f"GBAU.remove({i})")
        steps(4)
        # ---- where lines meet: two fences share a post, a hedge begins at the first one, a fence ends at the wall of the garage of today
        def zieh(typ, P, o, b=0.12):
            i = E(f"GGZEICHNEN.neu('{typ}', {json.dumps(P)}, {json.dumps(o)}, {{ b: {b} }})")
            steps(4)
            return i
        EX = ZX + 3.2  # (further from the open workshop: its outline reached over the first fence, which then rightly ended there)
        stoss = lambda i: J(f"(GBAU.state.items.find(q => q.id === {i}).o.stoss || null)")
        a = zieh('zaun-frei', [[EX - 4, ZY], [EX, ZY + 0.2]], {'zaun': 'lattenzaun', 'h': 1.1})
        c = zieh('zaun-frei', [[EX + 0.16, ZY + 0.3], [EX + 0.7, ZY + 4]], {'zaun': 'lattenzaun', 'h': 1.1})
        d = zieh('hecke-frei', [[EX - 4, ZY], [EX - 4.4, ZY + 4]], {'hecke': 'schnitt', 'h': 1.2}, 0.6)
        E("GG.waehle(null)")
        steps(6)
        # against the corner, from outside inwards
        ecke = E(f"LT.geh({EX + 1.3}, {ZY - 0.9}, {EX - 1.1}, {ZY + 1.4})")
        # (he slides along the pales then: what counts is that he is still outside)
        wo = J('[GAME.P.x, GAME.P.y]')
        durch = wo[0] < EX + 0.1 and wo[1] > ZY + 0.2
        S1, S2 = stoss(c), stoss(a)
        bild('stoss_ecke', EX + 1.9, ZY - 2.6, EX - 0.4, ZY + 0.4, zh=0.6, fov=52)
        ck('two fences that meet share one post, the hedge takes the end of the fence into its leaves; nobody slips through at the corner',
           bool(S1) and bool((S1.get('a') or {}).get('ohne')) and bool(S2) and (S2.get('a') or {}).get('k') == 'hecke' and not durch, json.dumps([S1, S2, ecke, wo]))
        for i in (a, c, d):
            E(f"GBAU.remove({i})")
        steps(4)
        # the side of the garage with the most room before it
        G = J("""(() => { const S = GPLAN.site(), B = S.buildings.find(b => b.key === 'garage'); if (!B) return null; const P = B.foot, M = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length]; let best = null;
            P.forEach((p, i) => { const q = P[(i + 1) % P.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(m[0] - M[0], m[1] - M[1]), n = [(m[0] - M[0]) / l, (m[1] - M[1]) / l], z = [m[0] + n[0] * 4, m[1] + n[1] * 4];
              const frei = Math.min(...S.buildings.filter(b => b !== B).flatMap(b => b.foot.map(f => Math.hypot(f[0] - z[0], f[1] - z[1]))), GBREGELN.inP(z, S.boundary) ? 99 : 0); if (!best || frei > best.frei) best = { frei, m, n }; }); return best; })()""")
        if G:
            (mx, my), (nx, ny) = G['m'], G['n']
            i = zieh('zaun-frei', [[mx + nx * 0.3, my + ny * 0.3], [mx + nx * 3.6, my + ny * 3.6]], {'zaun': 'lattenzaun', 'h': 1.1})
            E("GG.waehle(null)")
            steps(4)
            # how far the fence's line ends before the wall
            vor = E(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), W = GBLINIE.linie(GBKAT.opts(it.typ, it.o).f, 0.1, it.o.stoss), q = W.at(0), [x, y] = GB3D.toSite(GB3D.rotOf(it), q.x, q.y); return (x - {mx}) * {nx} + (y - {my}) * {ny}; }})()")
            bild('stoss_garage', mx + nx * 2.4 - ny * 2.6, my + ny * 2.4 + nx * 2.6, mx + nx * 0.5, my + ny * 0.5, zh=0.7, fov=55)
            ck('a fence that ends before the garage of today runs on to its wall and has its last post there', (stoss(i) or {}).get('a', {}).get('k') == 'haus' and 0.03 < vor < 0.2, json.dumps([stoss(i), round(vor, 3), G['frei']]))
            E(f"GBAU.remove({i})")
            steps(4)
        # ---- the adviser: along the whole curve
        i = E(f"GBAU.add('hecke-frei', {ZX}, {ZY}, {{ az: 90, o: {{ hecke: 'schnitt', h: 1.4, f: {f(0.7)} }} }})")
        steps(4)
        time.sleep(0.6)
        steps(3)
        W = J(f"GBAU.warnings.filter(w => w.id === {i}).map(w => [w.k, w.lvl, w.text])")
        ck('the hedge has its tip, no warning in the middle of the meadow', any(w[0] == 'hecke' for w in W) and not any(w[1] == 'warn' for w in W), json.dumps(W))
        E(f"GBAU.remove({i})")
        steps(4)
        # ---- a corner of a garden: a hedge swings behind, a fence with a gate before it, a low edging
        E("""(([X, Y]) => { const p = [['hecke-frei', X + 0.2, Y + 3.0, { hecke: 'wolke', h: 1.5, f: { p: [[-6, 0.4], [-3, -0.6], [0.5, 0.5], [3.4, -0.3], [5.6, 0.7]], b: 1.05 } }],
              ['zaun-frei', X + 0.3, Y - 0.8, { zaun: 'kastanie', tor: 5.2, h: 1, f: { p: [[-6, -0.8], [-3, 0.6], [0.5, 0.2], [3.6, -0.9], [5.6, 0.3]], b: 0.12 } }],
              ['hecke-frei', X + 0.4, Y + 1.1, { hecke: 'buchs', h: 0.32, f: { p: [[-3.4, 0.3], [-1.2, -0.7], [1.2, -0.6], [3.2, 0.5]], b: 0.32 } }]]; for (const [t, x, y, o] of p) GBAU.add(t, x, y, { az: 90, o }); GG.waehle(null); })(%s); 0""" % json.dumps([ZX, ZY]))
        steps(8)
        bild('ecke', ZX + 0.6, ZY - 5.4, ZX - 0.2, ZY + 1.2, zh=0.5, fov=62)
        bild('ecke_schraeg', ZX + 5.6, ZY - 4.2, ZX - 1.6, ZY + 0.8, zh=0.5, fov=60)
        E(f"GAME.orbit(200, 34, 15, [{ZX}, {ZY + 1}, 0.4]); 0")
        steps(6)
        lib.shot(pg, OUT, 'ecke_vogel')
        ok, gl = lib.check_gl(pg)
        ck('at most 16 textures per shader program, none broken', ok, f"{gl['programs']} programs, max {gl['maxFrag']} / {gl['maxVert']}")
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:400])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

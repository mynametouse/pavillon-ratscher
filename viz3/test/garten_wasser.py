# garten-wasser (V21f): more waters in the garden mode – checks in the browser.
# Falko, 10.12.2026: „Teiche und Gewässer anlegen“. Before: one pond in one shape.
#   - the shelf „Flächen & Wege“ shows a round pond, a long pond, a pond in any shape and a brook, each with its picture
#   - the pond in any shape and the brook are staked out as lines (a corner at every click), the other ponds as areas
#   - a pond's water lies level and still; a pond staked out in pieces is one water: its pieces lie at one level, the highest of
#     theirs – also after one of them is taken away (the adviser warns of falling ground)
#   - a brook's pieces keep their own level (it runs down in steps); its water runs from the first stake to the next
#     (the garden's model is level – the only falling ground is the bank of the brook's ditch, the staking goes down there)
#   - the pieces meet at the corners, the lawn is cleared under the half discs beyond a piece's ends
#   - no new shader program (the brook's own is used); a tip of the adviser for every water
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9080 --serve garten_wasser
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_wasser')
ck = lib.Checks('garten_wasser')
NEU = ['teich-rund', 'teich-lang', 'teichfrei', 'wasserlauf']

HELP = """window.WA = {
  // a water's surface: its material, the world height of its vertices (lowest, highest), how its picture's u runs along the piece
  // (the slope of u over local x), the level of its own and the level it lies at
  wasser(id) { const L = GB3D.LIVE.get(id); if (!L) return null; const o = { lvl0: L.lvl0, lvl: L.lvl, relief: +(L.relief || 0).toFixed(3), hx: L.B.foot.hx, bareX: L.B.foot.bareX || 0 };
    const ms = []; L.group.traverse(x => { if (x.isMesh) ms.push(x); });
    for (const e of L.own) if (e.m === 'w_wasser' || e.m === 'w_bach') { const p = e.g.attributes.position, uv = e.g.attributes.uv, n = p.count; let lo = 1e9, hi = -1e9, sx = 0, su = 0, sxx = 0, sxu = 0;
      for (let i = 0; i < n; i++) { const y = p.getY(i) + L.gz; lo = Math.min(lo, y); hi = Math.max(hi, y); const x = e.base[i * 3], u = uv.getX(i); sx += x; su += u; sxx += x * x; sxu += x * u; }
      const me = ms.find(x => x.geometry === e.g), m = me && me.material, P = m && GAME.R.properties.get(m);
      Object.assign(o, { m: e.m, tris: n / 3, lo: +lo.toFixed(4), hi: +hi.toFixed(4), steig: +((sxu - sx * su / n) / (sxx - sx * sx / n)).toFixed(3), name: m ? m.name : null,
        tempo: m && m.userData.wasser ? m.userData.wasser.tempo : null, cast: !!(me && me.castShadow), prog: P && P.currentProgram ? P.currentProgram.id : null }); }
    o.enden = [GB3D.toSite(L.r, -o.hx, 0), GB3D.toSite(L.r, o.hx, 0)];
    const R = (GRASS.footRects() || []).map(q => q.r).find(r => Math.hypot(r.c[0] - L.it.x, r.c[1] - L.it.y) < 0.2 && Math.abs(r.hy - (L.B.foot.hy + 0.05)) < 0.02);
    o.rasen = R ? +R.hx.toFixed(3) : null;
    return o; },
  // staked out as the handle does it (gg/gg_griff.js pflockSetze): pieces along the line, the next line starts where the last ends
  stecke(typ, pts, o) { const T = GBKAT.typ(typ), ids = []; let a = pts[0];
    for (let i = 1; i < pts.length; i++) { const st = GGGRIFFREIN.linie(a, pts[i], T.lim.w);
      for (const q of st) ids.push(GBAU.add(typ, q.x, q.y, { az: q.az, o: Object.assign({}, o || {}, { w: q.w }) }));
      a = GGGRIFFREIN.linienEnde(a, st); }
    return ids; },
  // The garden's ground is level; only the brook's ditch cuts into it. A line for staking over falling ground: a – on the lawn,
  // 5 m from the ditch's bottom; b – on the bottom; c – on the bottom 4 m further along the ditch
  graben() { const tief = (x0, y0, r) => { let best = null; for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, x = x0 + Math.sin(a) * r, y = y0 + Math.cos(a) * r, z = KERN.ground(x, y);
        if (Number.isFinite(z) && (!best || z < best[2])) best = [x, y, z]; } return best; };
    let b = null; for (let x = 0; x <= 60; x += 0.25) { const z = KERN.ground(x, 6); if (Number.isFinite(z) && (!b || z < b[2])) b = [x, 6, z]; }
    if (!b || b[2] > -0.8) return null;
    for (let i = 0; i < 3; i++) { const q = tief(b[0], b[1], 0.4); if (q && q[2] < b[2] - 1e-3) b = q; }       // down to the bottom
    const c = tief(b[0], b[1], 4); if (!c || c[2] > -0.8) return null;
    const ux = (c[0] - b[0]) / 4, uy = (c[1] - b[1]) / 4;
    const a = [[b[0] - uy * 5, b[1] + ux * 5], [b[0] + uy * 5, b[1] - ux * 5]].find(p => Math.abs(KERN.ground(p[0], p[1])) < 0.02);
    return a ? { a: a.map(v => +v.toFixed(2)), b: [+b[0].toFixed(2), +b[1].toFixed(2)], c: [+c[0].toFixed(2), +c[1].toFixed(2)], zb: +b[2].toFixed(2), zc: +c[2].toFixed(2) } : null; },
  bach() { let b = null; GAME.scene.traverse(x => { const m = x.material; if (b || !m || Array.isArray(m) || !m.normalMap || typeof m.customProgramCacheKey !== 'function' || (m.userData && m.userData.wasser)) return;
      try { if (m.customProgramCacheKey() === 'brook') b = m; } catch (e) {} });
    const P = b && GAME.R.properties.get(b); return b ? { prog: P && P.currentProgram ? P.currentProgram.id : null } : null; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def berater():
        # the adviser checks 120 ms after the last change (gb_modus.js changed → recheck): wait for it before reading its notes
        time.sleep(0.5)
        raf(1)
        return J("GBAU.warnings.map(w => [w.id, w.lvl, w.k, w.text])")

    def blick(az, el, dist, x, y, z=0.3):
        E(f"GAME.orbit({az}, {el}, {dist}, [{x}, {y}, {z}])")
        steps(8)
        E("GAME.shot()")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        # ---- the shelf
        E("0")   # (garten-gestalt3) the page answers again first: on a slow runner the start held it past the click's 30 s twice
        # (natur-ordnung, 23.12.2026: the waters are one group of the shelf „Wege“ – ways, beds, water, fences; the pond staked out corner by corner is a small button
        # on the card of the one drawn by hand; a card gets its picture when it comes into view)
        lib.regal(pg, 'wege', 'Teich und Wasser', timeout=120000)
        raf(); time.sleep(1.0)
        ab = J("(c => c && c.querySelector('.gg-auch') ? [c.querySelector('.gg-auch').textContent, c.querySelector('.gg-auch').title] : null)([...document.querySelectorAll('#ggbib .gg-card')].find(c => c.querySelector('b').textContent === 'Naturteich'))")
        ck('the pond in any shape: drawn by hand, and on its card the button that stakes it out', ab and ab[0] == 'abstecken', json.dumps(ab, ensure_ascii=False))
        for n in ('Gartenteich', 'Runder Teich', 'Langer Teich', 'Bachlauf'):
            E("n => { const c = [...document.querySelectorAll('#ggbib .gg-card')].find(c => c.querySelector('b').textContent === n); if (c) c.scrollIntoView({ block: 'center' }); }", n)
            raf()
            # (a slow runner needs its time to load a picture – up to a minute)
            for _ in range(60):
                time.sleep(1.0)
                if E("n => { const c = [...document.querySelectorAll('#ggbib .gg-card')].find(c => c.querySelector('b').textContent === n), i = c && c.querySelector('.gg-bild img'); return !!(i && i.naturalWidth); }", n): break
        cards = J("[...document.querySelectorAll('#ggbib .gg-card')].map(c => [c.querySelector('b').textContent, !!c.querySelector('.gg-bild img'), (c.querySelector('.gg-bild img') || {}).naturalWidth || 0])")
        want = ['Gartenteich', 'Runder Teich', 'Langer Teich', 'Bachlauf']
        got = [c for c in cards if c[0] in want]
        ck('„Teich und Wasser“ shows the ponds and the brook, each with its picture from the model',
           sorted(c[0] for c in got) == sorted(want) and all(c[1] and c[2] == 400 for c in got), json.dumps([got, len(cards)], ensure_ascii=False))
        lib.page_shot(pg, OUT, 'a_regal')
        pa = J("['teich', 'teich-rund', 'teich-lang', 'teichfrei', 'wasserlauf', 'kies'].map(id => GGGRIFF.pflockArt({ art: 'bau', id }))")
        ck('a pond in any shape and a brook are staked out as lines, the other ponds as areas', pa == ['flaeche', 'flaeche', 'flaeche', 'linie', 'linie', 'flaeche'], json.dumps(pa))
        # ---- a round and a long pond on the lawn
        X, Y = -10, 6
        blick(250, 25, 9, X, Y)
        p0 = lib.progs_liste(pg)
        rund = E(f"GBAU.add('teich-rund', {X}, {Y}, {{}})")
        lang = E(f"GBAU.add('teich-lang', {X} + 1, {Y} + 5, {{ az: 90 }})")
        steps(6)
        E("GG.waehle(null)")
        blick(230, 32, 11, X + 0.5, Y + 2.5)
        lib.page_shot(pg, OUT, 'b_rund_lang')
        R, Lg = J(f"WA.wasser({rund})"), J(f"WA.wasser({lang})")
        ck('a round and a long pond: still water at one height each, a hand above the highest ground under it; it throws no shadow',
           all(w and w['m'] == 'w_wasser' and w['name'] == 'teichwasser' and abs(w['hi'] - w['lo']) < 1e-3 and abs(w['lo'] - (w['lvl'] + 0.05)) < 1e-3 and not w['cast'] and w['bareX'] == 0 for w in (R, Lg))
           and Lg['tris'] > R['tris'], json.dumps([R, Lg])[:500])
        # ---- staked out on the lawn: a brook in three lines
        P = [(-10, -7), (-6, -6), (-3.5, -3), (0, -2.5)]
        pts = lambda Q: json.dumps([list(q) for q in Q])
        lauf = J(f"WA.stecke('wasserlauf', {pts(P)}, {{}})")
        steps(6)
        E("GG.waehle(null)")
        blick(215, 34, 12, -5, -4.5)
        lib.page_shot(pg, OUT, 'c_bachlauf')
        W = [J(f"WA.wasser({i})") for i in lauf]
        ck('a brook staked out in three lines: pieces of at most 4 m, each level; its water runs – the ripples many times faster than a pond’s, along the piece from the first stake to the next (the picture turned)',
           len(W) >= 4 and all(w['m'] == 'w_bach' and w['name'] == 'bachwasser' and w['hx'] <= 2.001 and abs(w['hi'] - w['lo']) < 1e-3 and w['tempo'] > Lg['tempo'] * 5 and w['steig'] < -0.5 and not w['cast'] for w in W) and R['steig'] > 0.5,
           json.dumps([[w['name'], w['hx'], w['tempo'], w['steig']] for w in W] + [R['tempo'], R['steig']]))
        dist = lambda a, b_: ((a[0] - b_[0]) ** 2 + (a[1] - b_[1]) ** 2) ** 0.5
        # (the plan keeps places on a grid of 10 cm – GBAU.add: two neighbours' ends may be up to 14 cm apart, their end discs
        # overlap by more)
        ck('the pieces meet: every piece begins where the one before ends, within the plan’s grid', all(dist(W[i]['enden'][1], W[i + 1]['enden'][0]) < 0.15 for i in range(len(W) - 1)),
           json.dumps([round(dist(W[i]['enden'][1], W[i + 1]['enden'][0]), 3) for i in range(len(W) - 1)]))
        ck('the lawn is cleared under the half discs beyond a piece’s ends too', all(w['rasen'] is not None and w['bareX'] > 0.2 and abs(w['rasen'] - (w['hx'] + w['bareX'] + 0.05)) < 0.01 for w in W),
           json.dumps([[w['hx'], round(w['bareX'], 3), w['rasen']] for w in W]))
        tip = [w[:3] for w in berater()]
        ck('the adviser has a tip for every water: litres for the ponds, pump and steps for every piece of the brook',
           [rund, 'tipp', 'teich'] in tip and [lang, 'tipp', 'teich'] in tip and all([i, 'tipp', 'bachlauf'] in tip for i in lauf), json.dumps(tip)[:300])
        # ---- the same line as a pond in any shape
        E(f"{json.dumps(lauf)}.forEach(i => GBAU.remove(i))")
        steps(4)
        frei = J(f"WA.stecke('teichfrei', {pts(P)}, {{ d: 2.2 }})")
        steps(6)
        E("GG.waehle(null)")
        blick(215, 36, 13, -5, -4.5)
        lib.page_shot(pg, OUT, 'd_teich_frei')
        F = [J(f"WA.wasser({i})") for i in frei]
        ck('the same lines as a pond in any shape: still water in three pieces that meet, all at one height',
           len(F) == 3 and all(w['m'] == 'w_wasser' and w['name'] == 'teichwasser' and abs(w['hi'] - w['lo']) < 1e-3 and abs(w['lo'] - F[0]['lo']) < 1e-3 for w in F)
           and all(dist(F[i]['enden'][1], F[i + 1]['enden'][0]) < 0.15 for i in range(len(F) - 1)), json.dumps([[w['m'], w['lo'], w['hx']] for w in F]))
        E(f"{json.dumps(frei)}.forEach(i => GBAU.remove(i))")
        steps(4)
        # ---- over falling ground (the only fall of the garden's model is the bank of the brook's ditch): from the lawn down to the
        # ditch's bottom and along it
        G = J("WA.graben()")
        ck('a line over falling ground is found: from the lawn to the bottom of the ditch and along it', bool(G), json.dumps(G))
        gp = pts([G['a'], G['b'], G['c']])
        lauf2 = J(f"WA.stecke('wasserlauf', {gp}, {{ d: 0.7 }})")
        steps(6)
        W2 = [J(f"WA.wasser({i})") for i in lauf2]
        ck('a brook down the bank: each piece level at the height of its own – it runs down in steps',
           len(W2) >= 3 and all(abs(w['hi'] - w['lo']) < 1e-3 and abs(w['lvl'] - w['lvl0']) < 1e-6 for w in W2)
           and all(W2[i + 1]['lvl'] <= W2[i]['lvl'] + 1e-6 for i in range(len(W2) - 1)) and W2[-1]['lvl'] < W2[0]['lvl'] - 0.5,
           json.dumps([[round(w['lvl0'], 3), round(w['lvl'], 3), w['relief']] for w in W2]))
        E(f"{json.dumps(lauf2)}.forEach(i => GBAU.remove(i))")
        steps(4)
        frei2 = J(f"WA.stecke('teichfrei', {gp}, {{ d: 1.6 }})")
        steps(6)
        F = [J(f"WA.wasser({i})") for i in frei2]
        top = max(w['lvl0'] for w in F)
        ck('a pond staked out in pieces is one water: all pieces at one level, the highest of theirs – the lower pieces know how far the ground falls',
           len(F) == 2 and all(abs(w['lvl'] - top) < 1e-4 and abs(w['lo'] - (top + 0.05)) < 1e-3 and abs(w['hi'] - w['lo']) < 1e-3 for w in F)
           and min(w['lvl0'] for w in F) < top - 0.3 and max(w['relief'] for w in F) > 0.3,
           json.dumps([[round(w['lvl0'], 3), round(w['lvl'], 3), w['relief']] for w in F]))
        hang = [[w[0], w[3]] for w in berater() if w[2] == 'teich-hang']
        ck('the adviser says so: „… ein Teich braucht einen ebenen Platz“', any(h[0] in frei2 and 'ebenen Platz' in h[1] and h[1].startswith('Teich in freier Form') for h in hang), json.dumps(hang, ensure_ascii=False)[:300])
        # the highest piece goes: the rest lies at the highest of what is left
        ih = max(range(len(F)), key=lambda i: F[i]['lvl0'])
        E(f"GBAU.remove({frei2[ih]})")
        steps(6)
        F2 = [J(f"WA.wasser({i})") for k, i in enumerate(frei2) if k != ih]
        top2 = max(w['lvl0'] for w in F2)
        ck('the highest piece taken away: the rest lies lower, at the highest of what is left', top2 < top - 0.3 and all(abs(w['lvl'] - top2) < 1e-4 and abs(w['lo'] - (top2 + 0.05)) < 1e-3 for w in F2),
           json.dumps([ih, round(top, 3), round(top2, 3), [round(w['lvl'], 3) for w in F2]]))
        neu = lib.progs_neu(p0, lib.progs_liste(pg))
        bp = J("WA.bach()")
        ck('no new shader program: all waters are drawn with the garden brook’s own', not neu and bool(bp) and bp['prog'] is not None and R['prog'] == bp['prog'] and W[0]['prog'] == bp['prog'],
           json.dumps([len(p0), neu, bp, R['prog'], W[0]['prog']]))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

# garten-anbau (V20x): lean-tos against the wall of a building that stands – checks with a real mouse.
# Falko, 10.12.2026: „… bestehende Gebäude verändern … oder erweitern zu können, denn das passiert ja auch im echten Leben, dass man
# Bestehendes verändert, vielleicht Anbauten macht. Anbauten finde ich sogar wichtiger als verschieben.“
#   - the library has the group „Anbauten“: the canopy and the veranda, each with its picture
#   - set down near a wall of a building of today, a lean-to takes hold of it: flush, square, under its eaves (gbau/gb_anbau.js);
#     its roof ends at the wall and stays below the house's roof there
#   - dragged into the open it stands free (two rows of posts), dragged to another wall it takes hold of that one; with Alt it stays free
#   - under the bungalow's low eaves it is set on the roof (brackets, a plate above the eaves) and one can stand under it
#   - a planned house is a wall to lean on too; the adviser does not call the house a neighbour too near
#   - the properties say where it leans; the veranda's railings can be switched off; the deck is walked on
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9074 --serve garten_anbau
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_anbau')
ck = lib.Checks('garten_anbau')

HELP = """window.AN = {
  scr(x, y, z) { SITEPLAN.ground({ clientX: 0, clientY: 0 }); const v = new THREE.Vector3(x, z || 0, -y); GAME.cam.updateMatrixWorld(); v.project(GAME.cam);
    const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  // a wall of a building of today: its middle, its outward normal, its length (the part r of the building, its side j)
  wand(key, r, j) { const f = GPLAN.site().buildings.filter(b => b.key === key)[r].foot, a = f[j], b = f[(j + 1) % f.length], cx = f.reduce((s, p) => s + p[0], 0) / f.length, cy = f.reduce((s, p) => s + p[1], 0) / f.length;
    let n = [b[1] - a[1], -(b[0] - a[0])]; const l = Math.hypot(n[0], n[1]); n = [n[0] / l, n[1] / l]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if ((m[0] - cx) * n[0] + (m[1] - cy) * n[1] < 0) n = [-n[0], -n[1]]; return { a, b, m, n, l }; },
  // a planned thing: its state, how it leans, how far its back corners are from the line a–b, whether its y axis is the normal n
  ding(id, W) { const it = GBAU.state.items.find(q => q.id === id); if (!it) return null; const B = GBAU.built(it), a = it.az * Math.PI / 180, u = [Math.sin(a), Math.cos(a)], v = [-Math.cos(a), Math.sin(a)], o = { x: it.x, y: it.y, az: it.az, o: it.o, anbau: B.facts.anbau, w: B.o.w, d: B.o.d,
      reihen: new Set(B.parts.filter(p => p.t === 'box' && p.m === 'holz' && p.g === 'z' && p.a[5] - p.a[4] > 1.4).map(p => Math.round(p.a[2] * 10))).size, rat: GBAU.ui.warns.filter(w => w.id === id).map(w => w.k) };
    if (W) { const e = [(W.b[0] - W.a[0]) / W.l, (W.b[1] - W.a[1]) / W.l]; o.ab = [-1, 1].map(s => { const p = [it.x + u[0] * B.o.w / 2 * s - v[0] * B.o.d / 2, it.y + u[1] * B.o.w / 2 * s - v[1] * B.o.d / 2]; return Math.round(((p[0] - W.a[0]) * W.n[0] + (p[1] - W.a[1]) * W.n[1]) * 1000) / 1000; });
      o.quer = Math.round((v[0] * W.n[0] + v[1] * W.n[1]) * 1e4) / 1e4; o.entlang = Math.round(((it.x - W.a[0]) * e[0] + (it.y - W.a[1]) * e[1]) * 100) / 100; }
    return o; },
  // the house's roof just inside a wall's line under the lean-to's middle, and the lean-to's own highest point as it is drawn
  hoehen(id, key, W) { const it = GBAU.state.items.find(q => q.id === id), rc = new THREE.Raycaster(), t = Math.max(0.1, Math.min(0.9, ((it.x - W.a[0]) * (W.b[0] - W.a[0]) + (it.y - W.a[1]) * (W.b[1] - W.a[1])) / (W.l * W.l)));
    const p = [W.a[0] + (W.b[0] - W.a[0]) * t - W.n[0] * 0.06, W.a[1] + (W.b[1] - W.a[1]) * t - W.n[1] * 0.06]; rc.set(new THREE.Vector3(p[0], 30, -p[1]), new THREE.Vector3(0, -1, 0));
    const h = rc.intersectObject(BUILD[key].root, true).find(q => q.object.visible), L = GB3D.LIVE.get(id); L.group.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(L.group);
    return { haus: h ? Math.round(h.point.y * 100) / 100 : null, oben: Math.round(bb.max.y * 100) / 100 }; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.boot(pg, port, '?gg')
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

    def drag(p0, p1, n=6, alt=False):
        pg.mouse.move(p0[0], p0[1])
        if alt:
            pg.keyboard.down('Alt')
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + (p1[0] - p0[0]) * k / n, p0[1] + (p1[1] - p0[1]) * k / n, steps=2)
            steps(1)
        pg.mouse.up()
        if alt:
            pg.keyboard.up('Alt')
        steps(4)
        raf(2)

    def plan(x, y, th=22):
        E(f"GAME.P.tx = {x}; GAME.P.ty = {y}; GAME.P.th = {th}")
        steps(3)
        raf(2)

    nah = lambda a, b, tol=0.02: abs(a - b) <= tol
    aussen = lambda W, d: [W['m'][0] + W['n'][0] * d, W['m'][1] + W['n'][1] * d]

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        # ---- the library: the group „Anbauten“ with its cards and their pictures (V20y: the room and the conservatory too)
        for _ in range(40):
            if E("window.GBBILD && GBBILD.url('bau', 'anbau-vordach') !== ''"):
                break
            time.sleep(0.25)
        bib = J("""(() => { const T = GBKAT.TYPEN.filter(t => t.anbau).map(t => [t.id, t.gruppe, GBBILD.url('bau', t.id)]);
          const el = document.querySelector('#ggbib'); return { T, kopf: !!el && [...el.querySelectorAll('h4, h5, .gg-kopf, .gg-mono')].some(h => /Anbauten/i.test(h.textContent)), karten: !!el && ['Vordach am Haus', 'Veranda am Haus', 'Raum am Haus', 'Wintergarten am Haus'].every(n => el.textContent.includes(n)) }; })()""")
        ck('the library has „Anbauten“ right after the houses: the canopy, the veranda, the room and the conservatory, each with a picture rendered from the model',
           [t[0] for t in bib['T']] == ['anbau-vordach', 'anbau-veranda', 'anbau-raum', 'anbau-wintergarten'] and all(t[1] == 'Anbauten' and t[2].endswith('.jpg') for t in bib['T']) and bib['kopf'] and bib['karten'], json.dumps(bib, ensure_ascii=False))
        # ---- the plan: armed and set down a metre before the studio's high wall – it takes hold of the wall
        sicht('plan')
        W = J("AN.wand('holzhaus', 0, 1)")
        p = aussen(W, 1.3)
        plan(p[0], p[1])
        E("GBAU.arm('anbau-vordach')")
        s = J(f"AN.scr({p[0]}, {p[1]}, 0)")
        pg.mouse.click(s[0], s[1])
        steps(6)
        raf(2)
        v = E("(GBAU.state.items.find(q => q.typ === 'anbau-vordach') || {}).id || 0")
        d1 = J(f"AN.ding({v}, {json.dumps(W)})")
        h1 = J(f"AN.hoehen({v}, 'holzhaus', {json.dumps(W)})")
        ck('a canopy set down 1.3 m before the studio’s wall takes hold of it: its back on the wall’s line, square to it, the studio named as its house, one row of posts',
           v and d1 and all(abs(q) < 0.02 for q in d1['ab']) and d1['quer'] > 0.9999 and d1['o'].get('an') == 'holzhaus' and d1['o'].get('traufe', 0) > 2 and d1['reihen'] == 1 and d1['anbau']['an'] == 'holzhaus',
           json.dumps([d1, W]))
        ck('its roof ends under the studio’s roof at the wall (as drawn: the lean-to’s highest point is below the roof’s skin there); the adviser does not call the studio a neighbour too near',
           h1['haus'] and h1['oben'] < h1['haus'] and nah(h1['oben'], d1['anbau']['wand'] + 0.14, 0.2) and not any(k.startswith(('nah-holzhaus', 'ueber-holzhaus', 'anbau-frei', 'weg')) for k in d1['rat']),
           json.dumps([h1, d1['anbau'], d1['rat']]))
        lib.page_shot(pg, OUT, 'a_vordach_am_atelier_plan')
        # ---- dragged into the open: it stands free on two rows of posts; back to the wall: it leans again; with Alt: it stays free
        f0 = J(f"AN.scr({d1['x']}, {d1['y']}, 0)")
        frei = aussen(W, 5.5)
        drag(f0, J(f"AN.scr({frei[0]}, {frei[1]}, 0)"), 6)
        d2 = J(f"AN.ding({v}, {json.dumps(W)})")
        ck('dragged 5 m away from the wall it stands free: no house, two rows of posts, and the adviser says how it would lean',
           'an' not in d2['o'] and 'traufe' not in d2['o'] and d2['reihen'] == 2 and min(d2['ab']) > 3 and 'anbau-frei' in d2['rat'], json.dumps(d2))
        f1 = J(f"AN.scr({d2['x']}, {d2['y']}, 0)")
        zur = aussen(W, 1.6)
        drag(f1, J(f"AN.scr({zur[0] + 0.4}, {zur[1]}, 0)"), 6)
        d3 = J(f"AN.ding({v}, {json.dumps(W)})")
        pg.keyboard.press('Control+z')
        steps(4)
        d3u = J(f"AN.ding({v}, {json.dumps(W)})")
        pg.keyboard.press('Control+y')
        steps(4)
        d3r = J(f"AN.ding({v}, {json.dumps(W)})")
        ck('dragged back within reach it leans on the wall again; „Rückgängig“ and „Wiederholen“ go between standing free and leaning',
           d3['o'].get('an') == 'holzhaus' and all(abs(q) < 0.02 for q in d3['ab']) and d3['reihen'] == 1 and 'an' not in d3u['o'] and nah(d3u['x'], d2['x'], 0.011) and d3r['o'].get('an') == 'holzhaus' and nah(d3r['x'], d3['x'], 0.011),
           json.dumps([d3, d3u, d3r]))
        f2 = J(f"AN.scr({d3['x']}, {d3['y']}, 0)")
        ziel = aussen(W, 1.9)
        drag(f2, J(f"AN.scr({ziel[0]}, {ziel[1]}, 0)"), 6, alt=True)
        d4 = J(f"AN.ding({v}, {json.dumps(W)})")
        ck('dragged with Alt held it stays free although the wall is within reach', d4['o'].get('frei') is True and 'an' not in d4['o'] and d4['reihen'] == 2 and min(d4['ab']) > 0.2, json.dumps(d4))
        E(f"GBAU.remove({v})")
        steps(3)
        # ---- the bungalow's eaves are too low to stand under: the veranda is set on its roof
        Wb = J("AN.wand('bungalow', 0, 2)")
        pb = aussen(Wb, 1.6)
        vr = E(f"GBAU.add('anbau-veranda', {pb[0]}, {pb[1]}, {{}})")
        steps(6)
        b1 = J(f"AN.ding({vr}, {json.dumps(Wb)})")
        hb = J(f"AN.hoehen({vr}, 'bungalow', {json.dumps(Wb)})")
        ck('a veranda at the bungalow’s eaves side: its back on the wall’s line; the eaves are too low to stand under, so it sits on the roof – a plate above the eaves, standing room under the front; the adviser explains it',
           all(abs(q) < 0.02 for q in b1['ab']) and b1['quer'] > 0.9999 and b1['o'].get('an') == 'bungalow' and b1['o'].get('aufz', 0) > b1['o'].get('traufe', 9) and b1['anbau']['auf'] and b1['anbau']['licht'] >= 1.99
           and hb['haus'] and hb['oben'] > hb['haus'] and hb['oben'] < hb['haus'] + 1.2 and 'anbau-auf' in b1['rat'] and not any(k.startswith(('nah-bungalow', 'ueber-bungalow')) for k in b1['rat']),
           json.dumps([b1, hb]))
        # the properties: where it leans; the railings switched off and on
        E(f"GG.waehle('bau', {vr})")
        steps(3)
        raf(2)
        eig = J("""(() => { const s = document.querySelector('#ggeig section[data-teil="anbau"]'); return s ? { text: s.textContent, knopf: (q => q && q.getAttribute('aria-pressed'))(s.querySelector('[data-anbau="gelaender"]')) } : null; })()""")
        n0 = J(f"GBAU.built(GBAU.state.items.find(q => q.id === {vr})).cols.length")
        pg.click('#ggeig [data-anbau="gelaender"]')
        steps(4)
        raf(2)
        n1 = J(f"({{ n: GBAU.built(GBAU.state.items.find(q => q.id === {vr})).cols.length, o: GBAU.state.items.find(q => q.id === {vr}).o, knopf: document.querySelector('#ggeig [data-anbau=\"gelaender\"]').getAttribute('aria-pressed') }})")
        ck('the properties of the veranda say that it sits on the bungalow’s roof and how much headroom it has; „Geländer“ takes the railings away (it still leans)',
           eig and 'Bungalow' in eig['text'] and 'Durchgangshöhe' in eig['text'] and eig['knopf'] == 'true' and n1['knopf'] == 'false' and n1['o'].get('gelaender') is False and n1['n'] < n0 - 3 and n1['o'].get('an') == 'bungalow',
           json.dumps([eig, n0, n1], ensure_ascii=False))
        sicht('vogel')
        E(f"GG.waehle(null)")
        cb = [b1['x'] + Wb['n'][0] * 1.0, b1['y'] + Wb['n'][1] * 1.0]
        E(f"GAME.orbit({(math.degrees(math.atan2(Wb['n'][0], Wb['n'][1])) + 215) % 360}, 14, 11, [{cb[0]}, {cb[1]}, 1.5])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'b_veranda_am_bungalow')
        # the deck is walked on: the walker stands 16 cm above the ground on it
        geh = J(f"GBAU.built(GBAU.state.items.find(q => q.id === {vr})).walks")
        ck('the veranda’s deck is a floor to walk on, 16 cm above the ground', len(geh) == 1 and nah(geh[0][4], 0.16, 0.001), json.dumps(geh))
        # ---- the Vogelblick: dragged along the wall it slides, flush all the way
        E(f"GG.waehle('bau', {vr})")
        steps(3)
        E(f"GAME.orbit({(math.degrees(math.atan2(Wb['n'][0], Wb['n'][1])) + 20) % 360}, 55, 20, [{b1['x']}, {b1['y']}, 0.3])")
        steps(8)
        raf(2)
        e = [(Wb['b'][0] - Wb['a'][0]) / Wb['l'], (Wb['b'][1] - Wb['a'][1]) / Wb['l']]
        g0 = J(f"AN.scr({b1['x'] + Wb['n'][0] * 0.6}, {b1['y'] + Wb['n'][1] * 0.6}, 0.2)")
        g1 = J(f"AN.scr({b1['x'] + Wb['n'][0] * 0.9 + e[0] * 0.7}, {b1['y'] + Wb['n'][1] * 0.9 + e[1] * 0.7}, 0.2)")
        drag(g0, g1, 6)
        b2 = J(f"AN.ding({vr}, {json.dumps(Wb)})")
        ck('dragged in the Vogelblick along the wall (and a little off it) the veranda slides along, flush and square all the way',
           all(abs(q) < 0.02 for q in b2['ab']) and b2['quer'] > 0.9999 and b2['o'].get('an') == 'bungalow' and abs(b2['entlang'] - b1['entlang']) > 0.25, json.dumps([b1['entlang'], b2]))
        # ---- a planned house is a wall to lean on: the canopy at a garden house, under the top of its wall
        hx, hy = -3.0, -24.0
        hs = E(f"GBAU.add('laube', {hx}, {hy}, {{ az: 270 }})")
        steps(4)
        LB = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {hs}), B = GBAU.built(it), c = GBREGELN.corners(it, GBREGELN.wallRect(B)); return {{ c, wand: B.facts.wand, w: B.o.w, d: B.o.d }}; }})()")
        # its back wall: the side opposite the door (corners: back left, back right, front right, front left)
        a, b2c = LB['c'][0], LB['c'][1]
        m = [(a[0] + b2c[0]) / 2, (a[1] + b2c[1]) / 2]
        cx = sum(q[0] for q in LB['c']) / 4
        cy = sum(q[1] for q in LB['c']) / 4
        l = math.hypot(m[0] - cx, m[1] - cy)
        n = [(m[0] - cx) / l, (m[1] - cy) / l]
        Wp = {'a': a, 'b': b2c, 'm': m, 'n': n, 'l': math.hypot(b2c[0] - a[0], b2c[1] - a[1])}
        pp = [m[0] + n[0] * 1.2, m[1] + n[1] * 1.2]
        vp = E(f"GBAU.add('anbau-vordach', {pp[0]}, {pp[1]}, {{ o: {{ w: 2 }} }})")
        steps(6)
        p1 = J(f"AN.ding({vp}, {json.dumps(Wp)})")
        ck('a canopy behind a planned garden house leans on it: flush, square, its roof under the top of the house’s wall; neither is called too near the other',
           all(abs(q) < 0.02 for q in p1['ab']) and p1['quer'] > 0.9999 and p1['o'].get('an') == f'p:{hs}' and nah(p1['o'].get('traufe', 0), LB['wand'] - 0.02, 0.011) and p1['anbau']['wand'] <= LB['wand']
           and not any(k in (f'nah-{hs}', f'ueber-{hs}') for k in p1['rat']) and not any(w for w in J(f"GBAU.ui.warns.filter(w => w.id === {hs}).map(w => w.k)") if w in (f'nah-{vp}', f'ueber-{vp}')),
           json.dumps([p1, LB]))
        # the house taken away: the canopy stands free
        E(f"GBAU.remove({hs})")
        steps(4)
        p2 = J(f"AN.ding({vp}, null)")
        ck('the house removed: the canopy stands free where it stood', 'an' not in p2['o'] and p2['reihen'] == 2 and nah(p2['x'], p1['x'], 0.011), json.dumps(p2))
        # ---- (V20y) a timber terrace set down before the carport's wall lies flush against it
        Wc = J("AN.wand('carport', 0, 0)")
        pc = aussen(Wc, 2.0)
        td = E(f"GBAU.add('holzdeck', {pc[0]}, {pc[1]}, {{}})")
        steps(6)
        t1 = J(f"AN.ding({td}, {json.dumps(Wc)})")
        ck('a timber terrace set down before the carport lies flush against its wall, square to it; the carport is no overlap',
           all(abs(q) < 0.02 for q in t1['ab']) and t1['quer'] > 0.9999 and t1['o'].get('an') == 'carport' and not any(k.startswith('ueber-carport') for k in t1['rat']), json.dumps(t1))
        lib.page_shot(pg, OUT, 'c_ende')
        # ---- (V20y) a stone terrace set down before the bungalow's wall lies flush against it, like the timber terrace
        Wp = J("AN.wand('bungalow', 0, 0)")
        pp = aussen(Wp, 2.0)
        tp = E(f"GBAU.add('platten', {pp[0]}, {pp[1]}, {{}})")
        steps(6)
        tp1 = J(f"AN.ding({tp}, {json.dumps(Wp)})")
        ck('a stone terrace set down before the bungalow lies flush against its wall, square to it; the bungalow is no overlap',
           all(abs(q) < 0.02 for q in tp1['ab']) and abs(tp1['quer']) > 0.9999 and tp1['o'].get('an') == 'bungalow' and not any(k.startswith('ueber-bungalow') for k in tp1['rat']), json.dumps(tp1))
        # ---- (V20y) a narrow one (a path, under 1.5 m deep) keeps its place; an old one does not jump to the wall
        pn = aussen(Wp, 1.1)
        tn = E(f"GBAU.add('platten', {pn[0]}, {pn[1]}, {{ o: {{ d: 1.2 }} }}")
        steps(6)
        tn1 = J(f"AN.ding({tn}, {json.dumps(Wp)})")
        ck('a narrow stone terrace (a path, under 1.5 m deep) does not snap to the wall; it stays where it was set',
           'an' not in tn1['o'] and tn1['o'].get('d', 0) < 1.5, json.dumps(tn1))
        far = aussen(Wp, 10)
        to = E(f"GBAU.add('platten', {far[0]}, {far[1]}, {{}})")
        steps(4)
        near = aussen(Wp, 1.9)
        E(f"GBAU.setze({to}, {{ x: {near[0]}, y: {near[1]} }}")
        steps(6)
        to1 = J(f"AN.ding({to}, {json.dumps(Wp)})")
        ck('a stone terrace standing 40 cm beside the bungalow does not jump to its wall when set there (it is old, not fresh)',
           'an' not in to1['o'] and min(to1['ab']) > 0.3, json.dumps(to1))
        E(f"GBAU.add('rasen', {aussen(Wp, 14)[0]}, {aussen(Wp, 14)[1]}, {{}})")
        steps(4)
        to2 = J(f"AN.ding({to}, {json.dumps(Wp)})")
        ck('after a change to another thing, the stone terrace still stands beside the wall (no jump)',
           'an' not in to2['o'] and min(to2['ab']) > 0.3, json.dumps(to2))
        # a picture: the stone terrace at the bungalow wall (it runs on GitHub, not in this check)
        E(f"GBAU.remove({tn}); GBAU.remove({to})")
        steps(4)
        E(f"GAME.orbit({(math.degrees(math.atan2(Wp['n'][0], Wp['n'][1])) + 215) % 360}, 16, 11, [{tp1['x']}, {tp1['y']}, 1.5])")
        steps(8)
        lib.shot(pg, OUT, 'platten_an_bungalow')
        E(f"GBAU.remove({tp})")
        steps(4)
        # ---- (V20y) a room built on to the bungalow, at its eaves side (where the veranda stood): it does not fit under the eaves –
        # built as wished and higher than them, with a valley gutter on the bungalow's roof
        E(f"GBAU.remove({vr})")
        steps(3)
        RAUM = """(id => { const it = GBAU.state.items.find(q => q.id === id), B = GBAU.built(it), hd = B.o.d / 2;
          return { tuer: B.doors.map(d => Math.round((d.y - hd) * 100) / 100), boden: B.walks.map(w => w[4]), kehle: B.list.some(e => /Kehlrinne/.test(e.bez)), blech: B.list.some(e => /Wandanschlussblech/.test(e.bez)),
            anker: B.list.some(e => /Schwerlastanker/.test(e.bez)), glasdach: B.parts.some(p => p.m === 'dach_glas'), zu: B.facts.geschlossen, h: B.o.h, neig: B.o.neig }; })"""
        rb = E(f"GBAU.add('anbau-raum', {pb[0]}, {pb[1]}, {{}})")
        steps(6)
        r1 = J(f"AN.ding({rb}, {json.dumps(Wb)})")
        rh = J(f"AN.hoehen({rb}, 'bungalow', {json.dumps(Wb)})")
        rx = J(f"{RAUM}({rb})")
        ck('a room at the bungalow’s eaves side stands with its back on the wall’s line, square to it; under the eaves it would be too low, so it is built as wished and higher than them, a valley gutter on the bungalow’s roof; the adviser explains it',
           all(abs(q) < 0.02 for q in r1['ab']) and r1['quer'] > 0.9999 and r1['o'].get('an') == 'bungalow' and r1['anbau']['art'] == 'raum' and r1['anbau']['ueber'] and r1['anbau']['kehle'] and nah(r1['anbau']['licht'], rx['h'], 0.006)
           and rh['haus'] and rh['oben'] > rh['haus'] + 0.2 and rx['kehle'] and rx['anker'] and 'anbau-ueber' in r1['rat'] and not any(k.startswith(('nah-bungalow', 'ueber-bungalow', 'anbau-niedrig')) for k in r1['rat']),
           json.dumps([r1, rh, rx]))
        ck('it is a closed room: its door in the front wall, away from the house, a floor to walk on', rx['zu'] and len(rx['tuer']) >= 1 and all(abs(t) < 0.1 for t in rx['tuer']) and len(rx['boden']) >= 1, json.dumps(rx))
        E(f"GG.waehle('bau', {rb})")
        steps(3)
        raf(2)
        eigr = J("""(() => { const s = document.querySelector('#ggeig section[data-teil="anbau"]'); return s ? s.textContent : null; })()""")
        ck('the properties of the room say where it stands and how it meets the roof', bool(eigr) and 'Bungalow' in eigr and 'Kehlrinne' in eigr and 'Wandhöhe vorn' in eigr, json.dumps(eigr, ensure_ascii=False))
        E("GG.waehle(null)")
        E(f"GAME.orbit({(math.degrees(math.atan2(Wb['n'][0], Wb['n'][1])) + 140) % 360}, 26, 11, [{r1['x']}, {r1['y']}, 1.5])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'd_raum_am_bungalow')
        # ---- at the bungalow's gable a narrow room fits under the roof's edge: flatter, its roof ending on the wall with a flashing
        Wg = J("AN.wand('bungalow', 0, 3)")
        pgb = aussen(Wg, 1.6)
        rg = E(f"GBAU.add('anbau-raum', {pgb[0]}, {pgb[1]}, {{ o: {{ w: 2.4 }} }})")
        steps(6)
        g1 = J(f"AN.ding({rg}, {json.dumps(Wg)})")
        gx = J(f"{RAUM}({rg})")
        ck('a narrow room at the bungalow’s gable fits under the roof’s edge there: laid flatter, 1.95 m or more at the front, a flashing where its roof ends on the wall',
           all(abs(q) < 0.02 for q in g1['ab']) and g1['quer'] > 0.9999 and g1['o'].get('an') == 'bungalow' and not g1['anbau']['ueber'] and g1['anbau']['flacher'] and g1['anbau']['licht'] >= 1.95 - 1e-6
           and g1['anbau']['wand'] <= g1['o'].get('traufe', 0) + 0.011 and gx['blech'] and not gx['kehle'] and 'anbau-passt' in g1['rat'], json.dumps([g1, gx]))
        # ---- the conservatory at the studio: glass walls and roof, its back the studio's wall
        E(f"GBAU.remove({rg})")
        pw = aussen(W, 1.6)
        wg = E(f"GBAU.add('anbau-wintergarten', {pw[0]}, {pw[1]}, {{}})")
        steps(6)
        w1 = J(f"AN.ding({wg}, {json.dumps(W)})")
        wx = J(f"{RAUM}({wg})")
        ck('a conservatory at the studio: flush and square, glass on the roof, the studio no neighbour too near',
           all(abs(q) < 0.02 for q in w1['ab']) and w1['quer'] > 0.9999 and w1['o'].get('an') == 'holzhaus' and wx['glasdach'] and wx['zu'] and not any(k.startswith(('nah-holzhaus', 'ueber-holzhaus')) for k in w1['rat']), json.dumps([w1, wx]))
        E(f"GAME.orbit({(math.degrees(math.atan2(W['n'][0], W['n'][1])) + 215) % 360}, 16, 11, [{w1['x']}, {w1['y']}, 1.5])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'e_wintergarten_am_atelier')
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

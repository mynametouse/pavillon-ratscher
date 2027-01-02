# the general garden planner: using what was built after a picture (src/grund/ideen/bau_orte.js, bau_tun.js, bau_haus.js; Falko, 1.1.2027, F23), on foot, with the real key E.
#   bank    a bench: nobody walks through it, one sits down on it and gets up again; a lantern comes on by itself when it gets dark
#   haus    a garden house: the closed door stops one, E opens it, one goes in, stands on its floor, no wall lets one through, E closes it behind one; moved, its doors come along; the garden
#           opened anew, they hang there again
#   klotz   a house that a plan has drawn as one solid block: inside it has boards, a floor, a ceiling and a window; made half as large it is a block on the lawn again
#   wagen   a real answer: up the stairs of a wagon and through its door; a garden gate that opens; over a bridge
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_ideen_nutzen[:bank,haus,klotz,wagen]
import sys, os, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); TEILE = lib.parts(['bank', 'haus', 'klotz', 'wagen']); OUT = lib.out('planer_ideen_nutzen'); ck = lib.Checks('planer_ideen_nutzen'); errs = []
def plan(n):
    with open(os.path.join(HIER, '..', 'extra', *n.split('/')) + '.json', encoding='utf8') as f: return f.read()
BANK, HAUS, WAGEN = plan('planer-ideen/plaene/bank'), plan('planer-ideen/plaene/gartenhaus'), plan('planer-ideen-ki/antworten/schaeferwagen')
MATS = {'w': {'kind': 'paint', 'color': '7f9a8a', 'pattern': 'boards'}, 't': {'kind': 'wood', 'color': '8a6a47'}, 'g': {'kind': 'glass', 'color': 'cfdcd4'}, 'd': {'kind': 'felt', 'color': '444444'}, 'e': {'kind': 'metal', 'color': '222222'}, 'l': {'kind': 'glow', 'color': 'ffd9a0'}}
box = lambda at, size, mat, **kw: {'is': 'box', 'at': at, 'size': size, 'mat': mat, **kw}
text = lambda name, kind, parts: json.dumps({'v': 1, 'name': name, 'kind': kind, 'mats': MATS, 'parts': parts})
KLOTZ = text('Gartenhaus', 'gartenhaus', [box([0, 1.15, 0], [3, 2.3, 2.5], 'w'), box([0, 2.35, 0], [3.4, .1, 2.9], 'd'), box([-.5, 1, 1.265], [.84, 1.96, .03], 't'), {'is': 'ball', 'at': [-.16, 1.05, 1.31], 'size': .05, 'mat': 'e'}, box([.8, 1.35, 1.255], [.8, .7, .012], 'g')])
LATERNE = text('Laterne', 'laterne', [box([0, .6, 0], [.08, 1.2, .08], 'e'), box([0, 1.3, 0], [.16, .2, .16], 'l'), box([0, 1.43, 0], [.24, .05, .24], 'e')])
TOR = text('Gartentor', 'gartentor', [box([.6, .6, 0], [.12, 1.2, .12], 't', mirror='x'), box([0, .6, 0], [1.02, 1, .03], 'w'), {'is': 'ball', 'at': [.42, .7, .04], 'size': .05, 'mat': 'e'}])
BRUECKE = text('Brücke', 'bruecke', [box([-1.1 + .2 * i, .36 - .024 * (i - 5.5) ** 2 * .36, 0], [.19, .05, 1], 't') for i in range(12)])

# (nothing is drawn unless somebody looks at it: a machine without a graphics card spends a second on every picture)
ZEICHNET = "an => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) an ? delete g[k] : (g[k] = () => {}); }"
DA = "window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.IDEEN && window.IDEIGEN && !!document.querySelector('.gp-id-tuer')"
NU = """window.NU = {
  L: id => GB3D.LIVE.get(id), g: id => ((GGINNEN.dinge(id) || [])[0] || {}).g,
  tuer(id, k = 0) { const D = Object.values(DOORS).filter(d => d.gbau === id)[k]; return D && { k: D.key, p: D.pos, a: D.a, n: [-D.a[1] * D.sign, D.a[0] * D.sign], w: D.w, t: D.t, offen: D.target > .5, wie: D.label }; },
  // l metres out of a place that looks along n, a to its side, and one looks at it
  steh([x, y], [nx, ny], l, a = 0, h = 0) { const P = GAME.P; P.mode = 'walk'; P.x = x + nx * l - ny * a; P.y = y + ny * l + nx * a; P.feet = (KERN.ground(P.x, P.y) || 0) + h; P.vz = 0; P.air = false; P.yaw = P.body = (Math.atan2(-nx, -ny) * 180 / Math.PI + 360) % 360; P.pitch = -6; return GAME.step(.1); },
  vor(id, l, a = 0, k = 0, h = 0) { const T = NU.tuer(id, k); return NU.steh(T.p, T.n, l, a, h); },
  // where one is, seen from a door: so far before it, so far beside its middle, so high over the ground
  wo(id, k = 0) { const T = NU.tuer(id, k), P = GAME.P, d = [P.x - T.p[0], P.y - T.p[1]], r = v => +v.toFixed(2); return { vor: r(d[0] * T.n[0] + d[1] * T.n[1]), neben: r(d[0] * T.a[0] + d[1] * T.a[1]), hoch: r(P.feet - NU.L(id).gz) }; },
  front: id => { const a = (NU.L(id).it.az * Math.PI) / 180; return [-Math.cos(a), Math.sin(a)]; },
  // for the log of a machine where a key did nothing (2.1.2027: three times E, and no door was open; here it never happened)
  sagt() { const P = GAME.P; return { best: PLAY.best && PLAY.best.label(), tueren: Object.values(DOORS).filter(d => d.gbau).map(d => [d.key, +d.t.toFixed(4), d.target]), wer: [P.mode, +P.x.toFixed(2), +P.y.toFixed(2), +P.feet.toFixed(2), P.yaw | 0], fokus: document.activeElement && document.activeElement.tagName, bau: GB3D.S && GB3D.S.gebaut, baut: [...GB3D.LIVE.keys()].length }; },
}; 0"""
# a thing built after this text, set down on the free lawn behind the house (its apple tree has a wish of its own for the key E)
STELL = """async t => { const K = await IDEEN.bau.baue(t); if (K.fehler) throw new Error(K.fehler); const R = await IDEEN.eigen.dazu(await IDEEN.bau.stueck(K, {})), M = R.mass, r = (v, u) => Math.max(u, +v.toFixed(1));
  return GBAU.add('ding', 0, -6, { az: 90, genau: true, o: { w: r(M[0], .3), d: r(M[2], .3), h: r(M[1], .2), moebel: [{ d: IDEEN.eigen.id(R), x: 0, y: 0, az: 90 }] } }); }"""
def seite(b):
    cx = b.new_context(viewport={'width': 1280, 'height': 720}, bypass_csp=True); cx.add_init_script("try { localStorage.setItem('gp-beispiel-eben-tier', 'schnell'); } catch (e) {}"); cx.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort())
    pg = cx.new_page(); pg.set_default_timeout(90000); w = pg.wait_for_function; pg.wait_for_function = lambda js, **k: w(js, **{'polling': 60, **k})  # (looked at by the clock: on a slow machine the page hardly draws)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); auf(pg); return pg
def auf(pg):
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel'); pg.wait_for_function(DA); pg.evaluate(ZEICHNET, False); pg.evaluate(NU)
def bild(pg, n): pg.evaluate(ZEICHNET, True); lib.page_shot(pg, OUT, n); pg.evaluate(ZEICHNET, False)
def fuss(pg): pg.evaluate("GG.waehle(null); GG.ansicht('fuss', { x: 0, y: 0, yaw: 0, fokus: null })"); pg.wait_for_function("() => { GAME.step(.1); return GAME.P.mode === 'walk' && !!window.PLAY && !GGANSICHT.fliegt; }")
def stell(pg, t, tueren=0):
    id = pg.evaluate(STELL, t); pg.wait_for_function("([id, n]) => !!NU.g(id) && Object.values(DOORS).filter(d => d.gbau === id).length >= n", arg=[id, tueren]); return id
def weg(pg, id): pg.evaluate("id => GBAU.remove(id)", id); pg.wait_for_function("id => !NU.L(id) && !Object.values(DOORS).some(d => d.gbau === id)", arg=id)
geh = lambda pg, s, f=1: pg.evaluate("([s, f]) => GAME.step(s, f)", [s, f])
def taste(pg, soll, was='e'):  # (a slow machine may still be putting the house together when the key comes: its doors are hung anew then, shut; one presses once more)
    for i in range(3):
        pg.keyboard.press(was)
        try: pg.wait_for_function("s => { GAME.step(.1); return !!(0, eval)(s); }", arg=soll, timeout=90000 if i == 2 else 15000); return
        except Exception:
            if i == 2: print('note', pg.evaluate('JSON.stringify(NU.sagt())'), flush=True); raise
            print('note once more', was, soll, pg.evaluate('JSON.stringify(NU.sagt())'), flush=True)
# its door is what E is for; E: it turns until it is open, or shut
def tuer(pg, id, auf=True): pg.wait_for_function("t => { GAME.step(.05); return !!PLAY.best && PLAY.best.label().endsWith(t); }", arg=' öffnen' if auf else ' schließen'); taste(pg, f"NU.tuer({id}).t === {1 if auf else 0}")
best = lambda pg: pg.evaluate("PLAY.best ? PLAY.best.label() : ''")

with lib.browser() as b:
    if 'bank' in TEILE:
        pg = seite(b); id = stell(pg, BANK); fuss(pg)
        q = pg.evaluate("id => { const L = NU.L(id); NU.steh([L.it.x, L.it.y], NU.front(id), 1.6); const r = GAME.step(3, 1), d = [r.x - L.it.x, r.y - L.it.y]; return [Math.hypot(...d), L.B.o.d / 2]; }", id); ck('walking at the bench: one stops before it', q[1] < q[0] < q[1] + .45, q)
        pg.wait_for_function("() => { GAME.step(.1); return PLAY.best && PLAY.best.label().startsWith('Hinsetzen'); }"); t = best(pg); ck('before it: sit down', t.startswith('Hinsetzen'), t); taste(pg, "!!PLAY.seat"); s = pg.evaluate("({ kind: PLAY.seat.kind, hoch: +(PLAY.seat.eye - (KERN.ground(PLAY.seat.x, PLAY.seat.y) || 0)).toFixed(2), d: Math.abs(((PLAY.seat.yaw - Math.atan2(NU.front(" + str(id) + ")[0], NU.front(" + str(id) + ")[1]) * 180 / Math.PI) % 360 + 540) % 360 - 180) })")
        ck('E: one sits on it, as high as it is, and looks to its front', s['kind'] == 'sit' and 1 < s['hoch'] < 1.4 and s['d'] < 2, s); bild(pg, '1-bank'); geh(pg, .4); ck('… and walks on', not pg.evaluate("!!PLAY.seat")); weg(pg, id)
        id = stell(pg, LATERNE); pg.wait_for_function("id => GGNUTZEN.lampen(id).length > 0", arg=id); a = pg.evaluate("id => GGNUTZEN.lampen(id).map(l => l.an)", id); pg.evaluate("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 22 * 60; DN.update(true)"); geh(pg, 1, 0); pg.wait_for_function("id => GGNUTZEN.lampen(id).every(l => l.an)", arg=id); ck('a lantern comes on by itself when it gets dark, by day it was off', a == [False], a); pg.context.close()

    if 'haus' in TEILE:
        pg = seite(b); id = stell(pg, HAUS, 6); fuss(pg); q = pg.evaluate("id => { let n = [0, 0]; NU.g(id).traverse(m => m.userData.blatt && n[m.visible ? 1 : 0]++); return n; }", id); ck('its six leaves hang on their hinges, and are not in the house a second time', q[0] >= 12 and q[1] == 0, q)
        pg.evaluate("id => NU.vor(id, 1.5)", id); t = best(pg); ck('before the door: open it', t == 'Tür öffnen', t); geh(pg, 2); q = pg.evaluate("id => NU.wo(id)", id); ck('closed, it stops one', .15 < q['vor'] < .45, q); bild(pg, '2-vor-der-tuer')
        tuer(pg, id); ck('E opens it', True); pg.evaluate("id => NU.vor(id, 1.5)", id); bild(pg, '3-offen'); geh(pg, 1.6); q = pg.evaluate("id => NU.wo(id)", id); ck('one goes in and stands on its floor', q['vor'] < -.5 and abs(q['neben']) < .2 and abs(q['hoch'] - .06) < .03, q); bild(pg, '4-drinnen')
        # something set into it stands on its boards, not on the lawn below them; taken out again, it stands on the lawn
        k = pg.evaluate("""async ([t, id]) => { const K = await IDEEN.bau.baue(t), R = await IDEEN.eigen.dazu(await IDEEN.bau.stueck(K, {})), M = R.mass, r = (v, u) => Math.max(u, +v.toFixed(1)), H = NU.L(id).it;
          return GBAU.add('ding', H.x, H.y, { az: 90, genau: true, o: { w: r(M[0], .3), d: r(M[2], .3), h: r(M[1], .2), moebel: [{ d: IDEEN.eigen.id(R), x: 0, y: 0, az: 90 }] } }); }""", [LATERNE, id]); pg.wait_for_function("k => !!NU.L(k)", arg=k)
        hoch = lambda: pg.evaluate("k => +(NU.L(k).gz - KERN.ground(NU.L(k).it.x, NU.L(k).it.y)).toFixed(3)", k); q = [hoch()]; pg.evaluate("([k, id]) => GBAU.setze(k, { x: NU.L(id).it.x + 9 })", [k, id]); pg.wait_for_function("([k, id]) => NU.L(k).it.x > NU.L(id).it.x + 8", arg=[k, id]); q.append(hoch()); pg.evaluate("k => GBAU.remove(k)", k)
        ck('a lantern set into it stands on its floor, set outside again on the lawn', abs(q[0] - .06) < .02 and abs(q[1]) < .01, q)
        # every wall, from inside: turned round and round one never gets out
        pg.evaluate("id => { NU.vor(id, -.45); DOORS[NU.tuer(id).k].target = 0; GAME.step(1); }", id); w = []
        for k in range(8): w.append(pg.evaluate("([id, k]) => { NU.vor(id, -.8); GAME.P.yaw = GAME.P.body = (GAME.P.yaw + 45 * k) % 360; GAME.step(4, 1); const L = NU.L(id), d = [GAME.P.x - L.it.x, GAME.P.y - L.it.y], r = L.r; return [Math.abs(d[0] * r.c + d[1] * r.s), Math.abs(-d[0] * r.s + d[1] * r.c)]; }", [id, k]))
        ck('no wall lets one through, whichever way one walks', all(x < 1.6 and y < 3.1 for x, y in w), w); pg.evaluate("id => NU.vor(id, -.8, 0, 0, .06)", id); t = best(pg); tuer(pg, id); ck('from inside it opens too', t == 'Tür öffnen', t)
        pg.evaluate("id => NU.vor(id, 1)", id); t = best(pg); tuer(pg, id, False); ck('… and closes', t == 'Tür schließen', t)
        # moved and turned: the doors come along
        a = pg.evaluate("id => [NU.L(id).it.x, NU.L(id).it.y, NU.tuer(id).p]", id); pg.evaluate("id => GBAU.setze(id, { x: NU.L(id).it.x + 1, az: 180 })", id); pg.wait_for_function("id => NU.L(id).it.az === 180 && NU.L(id).doors.length === 6", arg=id); e = pg.evaluate("id => [NU.L(id).it.x, NU.L(id).it.y, NU.tuer(id).p]", id)
        d = [[p[2][i] - p[i] for i in (0, 1)] for p in (a, e)]; ck('moved and turned a quarter: its doors come along', abs(d[0][0] ** 2 + d[0][1] ** 2 - d[1][0] ** 2 - d[1][1] ** 2) < .01 and abs(d[0][0] * d[1][0] + d[0][1] * d[1][1]) < .05, [a, e])
        pg.evaluate("window.dispatchEvent(new Event('pagehide')); 0"); auf(pg); pg.wait_for_function("GBAU.state.items.some(i => i.typ === 'ding' && Object.values(DOORS).filter(d => d.gbau === i.id).length === 6)"); ck('the garden opened anew: they hang there again', True); pg.context.close()

    if 'klotz' in TEILE:
        pg = seite(b); id = stell(pg, KLOTZ, 1); fuss(pg); pg.evaluate("id => NU.vor(id, 1.4)", id); tuer(pg, id); pg.evaluate("id => NU.vor(id, 1.4)", id); geh(pg, 1.8); q = pg.evaluate("id => NU.wo(id)", id); ck('drawn as one block, and one goes in all the same', q['vor'] < -.5 and 0 < q['hoch'] < .1, q)
        # what one sees from its middle: rays to all sides, down and up
        q = pg.evaluate("""id => { const L = NU.L(id), g = NU.g(id), R = new THREE.Raycaster(), o = new THREE.Vector3(L.it.x, L.gz + 1.3, -L.it.y), aus = []; g.updateMatrixWorld(true);
          const S = [...Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12), 0, Math.sin(i * Math.PI / 12)]), [0, -1, 0], [0, 1, 0]];
          for (const d of S) { R.set(o, new THREE.Vector3(...d)); const h = R.intersectObject(g, true).filter(h => h.object.visible)[0]; aus.push(h ? [h.object.material.name, +h.distance.toFixed(2), h.object.material.transparent] : null); } return aus; }""", id)
        ck('boards all round, a floor and a ceiling', sum(1 for h in q[:24] if h and h[1] < 2.1) >= 20 and q[24] and abs(q[24][1] - 1.24) < .03 and q[25] and .6 < q[25][1] < 1.1, q); ck('… and a window one looks out of', any(h and h[2] for h in q[:24]), q); pg.evaluate("id => NU.steh([NU.L(id).it.x, NU.L(id).it.y], [-1, 0], .9)", id); bild(pg, '5-innen'); pg.evaluate("id => NU.vor(id, 3)", id); geh(pg, .1, 0); bild(pg, '6-aussen')
        pg.evaluate("id => GBAU.setze(id, {}, { f: .5 })", id); pg.wait_for_function("id => { let n = 0; if (NU.L(id).doors.length || !NU.g(id)) return false; NU.g(id).traverse(m => m.userData.blatt && m.visible && n++); return n > 0; }", arg=id); q = pg.evaluate("id => { let n = [0, 0]; NU.g(id).traverse(m => m.userData.blatt && n[m.visible ? 1 : 0]++); return [NU.L(id).B.cols.length, n]; }", id); ck('half as large it is a model on the lawn: a block, its door is part of it', q[0] == 1 and q[1][1] > 0 and q[1][0] == 0, q); pg.context.close()

    if 'wagen' in TEILE:
        pg = seite(b); id = stell(pg, WAGEN, 1); fuss(pg); pg.evaluate("id => NU.vor(id, 1.9)", id); geh(pg, 4); q = pg.evaluate("id => NU.wo(id)", id); ck('up the stairs, and the door stops one', .1 < q['vor'] < .6 and q['hoch'] > .55, q); t = best(pg); tuer(pg, id); ck('… it opens from the stairs', t == 'Tür öffnen', t)
        pg.evaluate("id => NU.vor(id, .9, 0, 0, .3)", id); pg.evaluate("id => { DOORS[NU.tuer(id).k].target = 0; GAME.step(1); }", id); t = [a['id'] for a in pg.evaluate("id => KERN.acts().filter(a => String(a.id).startsWith('gginnen:' + id + ':')).map(a => ({ id: a.label() }))", id)]; ck('its seats are not used through its closed door', not any(x and x.startswith('Hinsetzen') for x in t), t); pg.evaluate("id => { DOORS[NU.tuer(id).k].target = 1; GAME.step(1); }", id)
        pg.evaluate("id => NU.vor(id, 1.9)", id); bild(pg, '7-wagen'); geh(pg, 4); q = pg.evaluate("id => NU.wo(id)", id); ck('up and in, onto its floor', q['vor'] < -.4 and abs(q['hoch'] - .8) < .05, q); pg.evaluate("GAME.P.yaw = GAME.P.body = (GAME.P.yaw + 20) % 360"); geh(pg, .1, 0); bild(pg, '8-im-wagen'); weg(pg, id)
        id = stell(pg, TOR, 1); pg.evaluate("id => NU.vor(id, 1.3)", id); t = best(pg); geh(pg, 2); q = pg.evaluate("id => NU.wo(id)", id); ck('a gate: closed, it stops one', t == 'Tor öffnen' and q['vor'] > .1, [t, q]); tuer(pg, id); pg.evaluate("id => NU.vor(id, 1.3)", id); geh(pg, 2); q = pg.evaluate("id => NU.wo(id)", id); ck('… open, one goes through', q['vor'] < -.5, q); weg(pg, id)
        id = stell(pg, BRUECKE); pg.wait_for_function("id => NU.L(id).B.walks.length > 3", arg=id); q = pg.evaluate("id => { const L = NU.L(id), n = [-NU.front(id)[1], NU.front(id)[0]]; NU.steh([L.it.x, L.it.y], n, 1.9); let h = 0; for (let i = 0; i < 90; i++) h = Math.max(h, GAME.step(.05, 1).feet - L.gz); const d = (GAME.P.x - L.it.x) * n[0] + (GAME.P.y - L.it.y) * n[1]; return [+h.toFixed(2), +d.toFixed(2)]; }", id); ck('over a bridge, on its boards', q[0] > .3 and q[1] < -1.2, q); pg.context.close()
    ck.errors(errs); ck.done()

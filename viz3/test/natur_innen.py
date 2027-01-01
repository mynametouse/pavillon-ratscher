# natur-innen: ready rooms in the planned buildings (gbau/gb_innen_saetze.js, gb_innen_raum.js; gg/gg_dinge_innen*.js, gg_innen_raum.js, gg_innen_buendel.js,
# gg_innen_schatten.js). A click on „Leseecke“ furnishes the arbour and finishes its walls, ceiling and floor; „Anders einrichten“ makes another room of it; the
# walls' swatches; the colours of the cloths, a flat ceiling, the light of the evening; the things merged per material while nobody furnishes, single again
# while one does; hidden from behind a closed wall; daylight inside by day from the one shared lamp; sitting with E; the bungalow of today open up to its roof; a lit
# house by night from the garden (gg/gg_innen_fenster.js): shining windows, light on the grass, none through the walls.
# Then every room by day and four in the evening: out/natur_innen/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9221 --serve natur_innen            (natur_innen:kurz without the round of pictures, natur_innen:bilder only that: two machines)
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
KURZ = 'kurz' in ' '.join(sys.argv[2:])
NUR_BILDER = 'bilder' in ' '.join(sys.argv[2:])
OUT = lib.out('natur_innen')
ck = lib.Checks('natur_innen')
A = dict(w=4, d=3.4)
RAEUME = [('laube', dict(A, einr=e)) for e in ('leseecke', 'gaestebett', 'atelier', 'kinderbude', 'winterabend')]
RAEUME += [('pulthaus', dict(w=4, d=3.2, einr='kueche')), ('kubus', dict(w=3.6, d=3.4, einr='werkraum')), ('laube', dict(A, einr='leseecke-2')),
           ('orangerie', dict(einr='wintergarten')), ('orangerie', dict(einr='fruehstueck')), ('orangerie', dict(einr='winterquartier')), ('orangerie', dict(einr='lichter')),
           ('gewaechshaus', dict(w=3.2, d=4, einr='anzucht')), ('gewaechshaus', dict(w=3.2, d=4, einr='pause')), ('gewaechshaus', dict(w=3.2, d=4, einr='lichter')),
           ('sauna', dict(w=3, d=2.6, einr='ruhe')), ('sauna', dict(w=3, d=2.6, einr='kraeuter')), ('schuppen', dict(w=3, d=2.2, einr='werkstatt')),
           ('schuppen', dict(w=3, d=2.2, einr='holz')), ('schuppen', dict(w=3, d=2.2, einr='erntekammer'))]
ABEND = [('laube', dict(A, einr='winterabend')), ('laube', dict(A, einr='leseecke', **{'is': 'gruen'})), ('laube', dict(A, einr='gaestebett', **{'is': 'beere'})), ('orangerie', dict(einr='lichter'))]

HELP = """window.NI = {
      L: id => GB3D.LIVE.get(id), it: id => GBAU.state.items.find(q => q.id === id),
      stell(id, u, v, yaw, pitch, aus) { const L = GB3D.LIVE.get(id), R = L.B.innen.raum, p = GB3D.toSite(L.r, R.hw * u, R.hd * v), P = GAME.P; GBAU.view('walk'); P.x = p[0]; P.y = p[1];
        P.feet = aus ? KERN.ground(p[0], p[1]) : L.gz + R.zf; P.yaw = (((yaw + L.it.az - 90) % 360) + 360) % 360; P.body = P.yaw; P.pitch = pitch || -8; P.vz = 0; GAME.setView3 && GAME.setView3(false); },
      mats: id => [...new Set(GB3D.LIVE.get(id).B.parts.map(p => p.m))].filter(m => /^i[wbcl]_/.test(m)),
      calls(id) { const E = GGINNEN.ALL.get(id); let n = 0; E.group.traverseVisible(m => { if (m.isMesh) n++; }); return n; },
      einzeln(id) { const E = GGINNEN.ALL.get(id); let n = 0; for (const t of E.things) if (t.g) t.g.traverse(m => { if (m.isMesh && !m.userData.flamme) n++; }); return n; },
      // the materials of the cloths in a room (sofa, rug), and what burns in it
      stoffe: id => GGINNEN.dinge(id).filter(t => /sofa|kelim|teppich/.test(t.e.d) && t.g).flatMap(t => { const L = []; t.g.traverse(m => m.isMesh && L.push(m.material.uuid)); return L; }).sort().join(),
      abend: id => ({ ofen: [...GGFEUER.Q.values()].filter(q => q.id === id).map(q => q.brennt), lampen: Object.fromEntries(GGNUTZEN.lampen(id).map(l => [NI.L(id).B.innen.liste[l.i].d, l.an])) }),
    }"""


class Seite:
    def __init__(s, b, errs, gross=(1100, 700)):
        s.pg = lib.page(b, *gross, errs, tier='mittel')
        lib.boot(s.pg, port, '?gg')
        s.schwarz = []
        s.E = s.pg.evaluate
        s.E("localStorage.removeItem('pav-gbau-v1')")
        s.zeit(13)
        s.E(HELP)
        s.E("KERN.scenario('gartenbau').run()")
        s.steps(10)
        time.sleep(1)
        s.steps(4)

    def J(s, js):
        return json.loads(s.pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(s, n=4, dt=0.05):
        for _ in range(n):
            s.E(f"GAME.step({dt})")

    def warte(s, cond, sek=60):
        t0 = time.time()
        while time.time() - t0 < sek:
            s.steps(2)
            if s.E(f"!!({cond})"):
                return True
            time.sleep(0.3)
        return False

    def da(s, i, sek=60):
        return s.warte(f"(() => {{ const q = GGINNEN.info({i}); return q && q.da === q.n && !q.wait; }})()", sek)

    def zeit(s, h):
        s.E(f"if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h} * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(s.pg)

    def klick(s, sel):
        """a click on a button of the properties – they draw their sections on a frame of their own (late on a slow machine): it is waited for"""
        s.warte(f"document.querySelector('{sel}')", 30)
        return s.E(f"(() => {{ const q = document.querySelector('{sel}'); if (!q) return 0; q.click(); return 1; }})()")

    def bild(s, name):
        """a picture for the eye – and a black one is a lost graphics context: noted"""
        lib.shot(s.pg, OUT, name)
        # (one black area packs into 5 kB, a room into 100 and more)
        if os.path.getsize(os.path.join(OUT, name + '.jpg')) < 20000:
            s.schwarz.append(name)

    def haus(s, typ, o):
        return s.E(f"GBAU.add('{typ}', -2, -18, {{ az: 180, o: {json.dumps(o)} }})")


def raum(S):
    E, J, steps, warte, da = S.E, S.J, S.steps, S.warte, S.da
    a = S.haus('laube', A)
    E(f"GBAU.select({a}); GG.waehle && GG.waehle('bau', {a})")
    da(a)
    ck('as before without a choice: no finish inside', J(f"NI.mats({a})") == [], '')
    # ---- the click on a room in the properties
    E(f"GGEINR.start({a})")
    steps(4)
    # from above, with the roof off: no crown over the room, no ring, handles or coloured ground across it, the line of hints speaks of the furniture
    ober = """(() => { const L = NI.L(%d), nah = [...BAUMREG.keys()].map(i => GBBEST.baum(i)).filter(t => t && !t.weg && Math.hypot(t.x - L.it.x, t.y - L.it.y) < 2.6 + t.r),
      m = new THREE.Matrix4(), da = nah.filter(t => BAUMREG.get(t.idx).inst.some(([im, i]) => { im.getMatrixAt(i, m); return Math.abs(m.elements[5]) > 1e-6; }));
      return { nah: nah.length, da: da.length, ring: (document.querySelector('.gg-griff-r') || { getAttribute: () => '' }).getAttribute('d') || '', griffe: document.querySelectorAll('.gg-masse *').length,
        zonen: !!(document.querySelector('.gg-zonen-leg') && !document.querySelector('.gg-zonen-leg').hidden), hin: document.body.innerText.includes('Möbel anklicken und ziehen'), art: GAME.P.mode }; })()""" % a
    warte("GAME.P.mode === 'orbit' && !document.body.dataset.ggFlug && document.body.innerText.includes('Möbel anklicken und ziehen')", 30)
    steps(6)
    x = J(ober)
    if not x['hin']: print('the line of hints:', J("({ f: GGGRIFF.S.fehler, hin: GGGRIFF.S.hin, einr: GGEINR.id, sel: GG.sel, arm: GG.armiert, zug: !!GGGRIFF.S.zug, flug: document.body.dataset.ggFlug, el: (e => e && [e.hidden, e.innerText, getComputedStyle(e).display, getComputedStyle(e).visibility, getComputedStyle(e).opacity, e.getClientRects().length])(document.getElementById('gghin')), body: { ...document.body.dataset } })"), flush=True)
    ck('furnishing from above: no tree over the room, no ring, no handles, no coloured ground', x['nah'] >= 1 and x['da'] == 0 and not x['ring'] and x['griffe'] == 0 and not x['zonen'] and x['hin'], json.dumps(x))
    knopf = S.klick('[data-ri="raum"][data-v="leseecke"]')
    da(a)
    st = J(f"{{ einr: NI.it({a}).o.einr || '', satz: NI.L({a}).B.innen.satz, n: NI.L({a}).B.innen.liste.length, m: NI.mats({a}) }}")
    ck('„Leseecke“ in the properties: furnished, white boards, oiled floor', knopf and st['einr'] == 'leseecke' and st['n'] >= 12 and 'iw_weiss' in st['m'] and 'ib_geoelt' in st['m'], json.dumps(st))
    einz = E(f"NI.calls({a})")
    ck('while one furnishes the things are drawn one by one', not E(f"!!GGINNEN.ALL.get({a}).buendel"), str(einz))
    S.klick('[data-ri="anders"]')
    da(a)
    s2 = J(f"{{ einr: NI.it({a}).o.einr, l: NI.L({a}).B.innen.liste.map(e => e.d + e.x) }}")
    ck('„Anders einrichten“: the next variant, another room', s2['einr'] == 'leseecke-2', json.dumps(s2)[:200])
    S.klick('[data-ri="iw"][data-v="lehm"]')
    steps(6)
    ck('a swatch changes the walls, the furniture stays', 'iw_lehm' in J(f"NI.mats({a})") and J(f"NI.L({a}).B.innen.liste.length") == len(s2['l']), json.dumps(J(f"NI.mats({a})")))
    E("GBAU.undo()")
    steps(4)
    ck('one undo brings the walls back', 'iw_weiss' in J(f"NI.mats({a})"), '')
    E("GGEINR.stop()")
    steps(4)
    x = J(ober)
    ck('furnished: the trees stand again', x['da'] == x['nah'], json.dumps(x)[:200])
    # ---- drawn together
    E(f"NI.stell({a}, 0.5, 0.8, 200, -12)")
    da(a)
    ok = warte(f"!!GGINNEN.ALL.get({a}).buendel", 20)
    c1, c0 = E(f"NI.calls({a})"), E(f"NI.einzeln({a})")
    inf = J(f"GGINNEN.info({a})")
    print('merged', c1, 'instead of', c0, 'triangles', inf['tris'], J("[GGINNENBUENDEL.S, GGINNENSCHATTEN.S]"), flush=True)
    ck('inside: one mesh per material instead of one per thing and material', ok and c1 <= 36 and c1 < c0, f'{c1} of {c0}')
    ck('a ready room has at most 90 000 triangles', inf['tris'] <= 90000, str(inf['tris']))
    ck('soft shades under the things, one mesh', E(f"GGINNEN.ALL.get({a}).group.children.filter(c => c.name === 'gginnen-schatten').length") == 1 and 100 < E("GGINNENSCHATTEN.S.dreiecke") < 1200, json.dumps(J("GGINNENSCHATTEN.S")))
    # (since V25 every room works out its own daylight, drinnen/raumlicht.js; before, the shared lamp stood in for it;
    # the stand-in lamp switches off on its own 0.35 s tick after RAUMLICHT.in was set (worker, asynchronous) – wait for the lamp being off, not only for RAUMLICHT.in)
    warte(f"RAUMLICHT.in === {a} && GARTEN.cur() !== 'gginnen-tag'", 15)
    tag = J("[RAUMLICHT.in, GARTEN.cur()]")
    ck('by day the room has its own light from its windows, no lamp stands in for it', tag[0] == a and tag[1] != 'gginnen-tag', json.dumps(tag))
    # ---- from behind nothing of it is drawn (this arbour has no window in its back wall)
    fen = J(f"NI.L({a}).B.innen.raum.fenster.map(f => f.wand)")
    E(f"NI.stell({a}, 0, -3.2, 0, -5, 1)")
    steps(12)
    ck('from behind the closed wall nothing inside is drawn', 'h' in fen or not E(f"GGINNEN.ALL.get({a}).group.visible"), json.dumps(fen))
    E(f"NI.stell({a}, 0, 3.2, 180, -5, 1)")
    steps(12)
    ck('from the front one looks in', E(f"GGINNEN.ALL.get({a}).group.visible"), '')
    # ---- sitting down
    n = J(f"GBINNEN.nutzenR(NI.L({a}).B.innen.raum, NI.L({a}).B.innen.liste).find(q => q.art === 'sitzen')")
    act = E(f"(() => {{ NI.stell({a}, 0, 0.5, 180, -20); const q = KERN.acts().find(z => z.id === 'gginnen:{a}:' + GBINNEN.nutzenR(NI.L({a}).B.innen.raum, NI.L({a}).B.innen.liste).findIndex(q => q.art === 'sitzen')); if (!q) return 0; q.run(); return 1; }})()")
    steps(10)
    ck('one sits down in the room', act and E("!!PLAY.seat"), json.dumps(n))
    S.bild('sitzt')
    E("GAME.step(0.3, 1)")
    steps(6)
    # ---- a small thing to do: the page of the book on the table
    E(f"(() => {{ const t = NI.L({a}).B.innen.liste.find(e => e.d === 'lesezeug'), R = NI.L({a}).B.innen.raum; NI.stell({a}, (t.x + (t.x > 0 ? -0.75 : 0.75)) / R.hw, (t.y + 0.55) / R.hd, 180, -25); }})()")
    time.sleep(0.4)
    steps(6)
    l = E("KERN.acts().find(q => q.id === 'gginnen:tun').label()")
    E("KERN.acts().find(q => q.id === 'gginnen:tun').run()")
    ck('something to do with the things: reading, the cat, a record …', bool(l) and E("GGINNENTUN.S.getan") == 1, str(l))
    E(f"GBAU.remove({a})")
    steps(4)


def bungalow(S):
    # ---- the bungalow of today (Falko, 23.12.2026: „innen Schrägen haben müsste“): over the middle of its room the boards of the roof, not a flat ceiling
    x = S.J("""(() => { const g = GAME.scene, r = new THREE.Raycaster(), b = BUILD.bungalow.descs[0].b, a = b.az * Math.PI / 180, H = {};
      for (const [k, y] of [['mitte', -0.3], ['wand', 2.1], ['anbau', -3.2]]) {
        const X = b.c[0] - y * Math.cos(a), Y = b.c[1] + y * Math.sin(a);
        r.set(new THREE.Vector3(X, 1.6, -Y), new THREE.Vector3(0, 1, 0)); r.far = 4;
        const h = r.intersectObject(BUILD.bungalow.root, true)[0]; H[k] = h ? +h.point.y.toFixed(2) : 0; }
      return H; })()""") if S.E("!!window.BUILD && !!BUILD.bungalow") else None
    ck('the bungalow is open up to its roof: high in the middle, low at the wall, the annex with its flat ceiling', x and x['mitte'] > 2.6 and 1.95 < x['wand'] < 2.45 and 1.9 < x['anbau'] < 2.05, json.dumps(x))


def stimmung(S):
    # ---- the mood of a room: the colours of its cloths, its ceiling, what burns in the evening
    E, J, steps, warte, da = S.E, S.J, S.steps, S.warte, S.da
    w = S.haus('laube', dict(A, einr='winterabend'))
    E(f"GBAU.select({w}); GG.waehle && GG.waehle('bau', {w}); NI.stell({w}, 0.45, 0.82, 200, -12)")
    da(w)
    warte("document.querySelector('[data-ri=\"is\"][data-v=\"blau\"]')", 30)
    steps(8)
    m0 = E(f"NI.stoffe({w})")
    S.klick('[data-ri="is"][data-v="blau"]')
    steps(8)
    da(w)
    m1, o1 = E(f"NI.stoffe({w})"), E(f"NI.it({w}).o.is")
    E("GBAU.undo()")
    steps(8)
    da(w)
    ck('„Meerblau“ dyes sofa and rug, one undo brings the colours back', o1 == 'blau' and m0 and m0 != m1 and not E(f"NI.it({w}).o.is") and E(f"NI.stoffe({w})") == m0, f'{o1} {m0[:60]} {m1[:60]}')
    kann = E(f"GGINNENRAUM.kann(NI.L({w}).B.innen).join(' · ')")
    ck('what the room can do in one line', 'Sitzpl' in kann and 'Ofen' in kann and 'Boden frei' in kann, kann)
    E(f"GBAU.setOpt({w}, 'ik', 'flach')")
    steps(8)
    da(w)
    fl = J(f"[NI.L({w}).B.innen.raum.dach, NI.L({w}).B.parts.some(p => p.m === 'ic_hell'), NI.L({w}).B.innen.liste.every(e => !GBINNEN.ding(e.d).decke || e.z <= NI.L({w}).B.innen.raum.zh + 0.01)]")
    ck('a flat ceiling: the lamp hangs under the boards, nothing from the rafters', fl == [None, True, True], json.dumps(fl))
    E(f"GBAU.remove({w})")


def lichter(S):
    # ---- what burns by itself in the evening (a page of its own that begins at night: the garden by day and by night in one page takes too much memory)
    E, J, steps, warte, da = S.E, S.J, S.steps, S.warte, S.da
    S.zeit(22)
    w = S.haus('laube', dict(A, einr='winterabend'))
    E(f"GBAU.select({w}); NI.stell({w}, 0.45, 0.82, 200, -12)")
    da(w)
    steps(40)
    x = J(f"NI.abend({w})")
    ck('in the evening by itself: the stove burns, lamp and candles too', x['ofen'] == [True] and len(x['lampen']) >= 2 and all(x['lampen'].values()), json.dumps(x))
    S.bild('stimmung_gemuetlich')
    E(f"GBAU.setOpt({w}, 'il', 'kerzen')")
    steps(8)
    da(w)
    steps(30)
    x = J(f"NI.abend({w})")
    ck('„Nur Kerzen“: the ceiling lamp is dark, stove and candles burn', x['ofen'] == [True] and x['lampen'].get('glaslampe') is False and x['lampen'].get('windlichter') is True, json.dumps(x))
    S.bild('stimmung_kerzen')
    E(f"GBAU.setOpt({w}, 'il', 'hell')")
    steps(8)
    da(w)
    steps(30)
    x = J(f"NI.abend({w})")
    ck('„Hell“: the lamp shines, no fire by itself', x['ofen'] == [False] and x['lampen'].get('glaslampe') is True, json.dumps(x))
    E(f"GBAU.remove({w})")
    steps(4)


def aussen(S):
    # ---- a lit house by night from the garden: its windows shine, the light falls onto the grass before them, out of the open door too – and not through its walls
    E, J, steps, warte, da = S.E, S.J, S.steps, S.warte, S.da
    S.zeit(22)
    i = S.haus('laube', dict(A, einr='winterabend'))
    E(f"GBAU.select(null); NI.stell({i}, -0.5, 2.6, 160, -4, 1)")
    da(i)
    steps(40)
    ja = f"(h => ({{ licht: h.boden.visible, tuer: h.tuer.visible, k: h.k, cur: GARTEN.cur(), weit: GARTEN.light.distance, R: [NI.L({i}).B.innen.raum.w, NI.L({i}).B.innen.raum.d], klein: GGABEND.FELD.filter(f => f.k > 0.05).length }}))(GGINNENFENSTER.H.get({i}))"
    x = J(ja)
    ck('by night from outside: the windows shine and light the grass, the closed door does not', x['licht'] and x['k'] > 0.4 and not x['tuer'], json.dumps(x))
    ck('the shared lamp stands in the middle of the room and reaches just to its walls, no flame lights through them', x['cur'] == 'gginnen-aussen' and x['weit'] <= min(x['R']) / 2 + 0.3 and x['klein'] == 0, json.dumps(x))
    S.bild('laube_nachts')
    E(f"DOORS[NI.L({i}).doors[0]].target = 1")
    steps(40)
    ck('through the open door the light falls out', J(ja)['tuer'], '')
    S.bild('laube_nachts_offen')
    p0 = J(f"GGINNENFENSTER.H.get({i}).boden.matrixWorld.elements.slice(12, 15)")
    E(f"GBAU.setze({i}, {{ x: -1, y: -17 }})")
    steps(20)
    p1 = J(f"[GGINNENFENSTER.H.get({i}).boden.matrixWorld.elements.slice(12, 15), NI.L({i}).group.matrixWorld.elements.slice(12, 15)]")
    ck('the light goes with the house when it is moved', p1[0] == p1[1], json.dumps([p0, p1]))
    E(f"NI.stell({i}, 0.3, 0.5, 200, -8)")
    steps(30)
    c = E("GARTEN.cur()")
    ck('inside the shared lamp is one of the room again', c and c.startswith('gginnen') and c != 'gginnen-aussen', str(c))
    S.zeit(13)
    steps(30)
    x = J(ja)
    ck('by day nothing of it is drawn', not x['licht'] and not x['tuer'] and E("GGINNENFENSTER.S.an") == 0, json.dumps(x))
    E(f"GBAU.remove({i})")
    steps(12)
    ck('… and it goes with the house', E("GGINNENFENSTER.H.size") == 0 and E("GGINNENFENSTER.ROOT.children.length") == 0, E("GGINNENFENSTER.H.size + ' ' + GGINNENFENSTER.ROOT.children.length"))
    S.zeit(22)


kosten = {}


def bilder(S, von=0):
    for typ, o in RAEUME[von:von + 10]:
        i = S.haus(typ, o)
        S.E(f"GBAU.select(null); NI.stell({i}, 0.45, 0.82, 200, -12)")
        name = f"{typ}_{o['einr']}"
        gut = S.da(i)
        S.steps(10)
        q = S.J(f"GGINNEN.info({i})")
        kosten[name] = dict(n=q['n'], tris=q['tris'], calls=S.E(f"NI.calls({i})"))
        ck(f'{name}: everything loaded', gut and q['n'] >= 2, json.dumps(q['dinge']))
        S.bild(name)
        S.E(f"NI.stell({i}, -0.6, -0.55, 40, -12)")
        S.steps(6)
        S.bild(name + '_zurueck')
        S.E(f"GBAU.remove({i})")
        S.steps(3)
    print('COST', json.dumps(kosten), flush=True)
    json.dump(kosten, open(os.path.join(OUT, 'kosten.json'), 'w'), indent=1)


def bilder2(S):
    bilder(S, 10)


def abends(S):
    S.zeit(22)
    for typ, o in ABEND:
        i = S.haus(typ, o)
        S.E(f"GBAU.select(null); NI.stell({i}, 0.45, 0.82, 200, -12)")
        S.da(i)
        S.steps(40)
        S.bild(f"{typ}_{o['einr']}_abend")
        S.E(f"GBAU.remove({i})")
        S.steps(3)


errs = []
# (a page each for the evening and for ten rooms: without a graphics card the pictures of the garden alone take 5 GB, and 8 is all there is)
for was in ([[raum, bungalow], [stimmung], [lichter], [aussen]] if KURZ else [[abends], [bilder], [bilder2]] if NUR_BILDER else [[raum, bungalow], [stimmung], [lichter], [aussen, abends], [bilder], [bilder2]]):
    teil = ' (' + was[0].__name__ + ')'
    with lib.browser() as b:
        try:
            # (the garden by night takes the most memory: a smaller picture)
            S = Seite(b, errs, (820, 520) if was[0] in (aussen, abends) else (1100, 700))
            for f in was:
                f(S)
            okgl, gl = lib.check_gl(S.pg, 16)
            ck('no broken shader, 16 textures per shader kept' + teil, okgl, json.dumps(gl)[:300])
            ck('no picture is black, the graphics context held' + teil, not S.schwarz, ' '.join(S.schwarz))
        except Exception as e:
            import traceback
            traceback.print_exc()
            ck('test ran through' + teil, False, str(e)[:300])
ck.errors(errs)
ck.done()

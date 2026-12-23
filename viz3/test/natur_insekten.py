# natur-insekten: the garden hums (tiere/insekten*.js) – Falko, 22.12.2026: „Vielleicht gibt es auch mal Bienen, vielleicht gibt es
# Bienengeräusche, Fliegen, vielleicht auch mal Mücken und so weiter“.
#   - a perennial bed on a warm July morning: bees, bumblebees, hoverflies and butterflies come, bees sit on the drawn blossoms
#   - nobody in January, in the rain, at night, in the plan view: no mesh drawn, no picture asked for
#   - two draw calls and two programs at the most, cheap to work out
#   - the nearest are heard: at most five voices, the wing beat of a bee in the spectrum; silent with the sound off
#   - seen for the first time: an entry in the discovery book with one sentence
#   - pictures: the studio (every kind large, sitting and in flight), a bee at a hand's breadth, the bed from two metres, the lawn
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9208 --serve natur_insekten
import sys, os, time, json, base64, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from natur_insekten_hilfe import HELP, bis, speicher as _speicher

port = sys.argv[1]
OUT = lib.out('natur_insekten')
ck = lib.Checks('natur_insekten')
speicher = lambda name, url: _speicher(OUT, name, url)

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&bauphase=0')  # today's garden with the garage: the pavilion is only an idea
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))
    E(HELP + '; 0')

    # ---- the studio: every kind large ----
    try:
        for teil in range(3):
            speicher(f'01_studio_sitzt_{teil}', E(f"NI.studio('sitzt', {teil})"))
            speicher(f'01_studio_fliegt_{teil}', E(f"NI.studio('fliegt', {teil})"))
        speicher('01_studio_wahr', E("NI.studio('wahr')"))
        speicher('00_atlas', E('NI.atlas()'))
        E('NI.st.R.dispose(); NI.st = null; 0')
    except Exception as e:
        ck('the studio pictures', False, repr(e)[:300])

    # ---- the garden mode, a perennial bed, a July morning ----
    E("void KERN.scenario('gartenbau').run()")
    for i in range(20):
        E('GAME.step(0.1)')
    E('NI.tag(7, 9, 10, 40)')
    lib.settle_light(pg)
    prog0 = E('GAME.R.info.programs.length')
    ort = J('LAGE.nach(4.2, -13.5)')
    E(f"NI.id = GBAU.add('stauden', {ort[0]}, {ort[1]}, {{ az: 90, o: {{ w: 4, d: 2 }} }}); GBAU.select(0); 0")
    lib.until(pg, 'window.GBKARTEN && GBKARTEN.bereit', 60)
    # in front of the bed, a grown-up's eye, looking down at it
    E(f"GBAU.view && GBAU.view('walk'); GAME.setView3 && GAME.setView3(false); GAME.view({ort[0]}, {ort[1]} - 2.3, 1.62, 0, -24, 50); INSEKTEN.debug.neu(); 0")
    for i in range(30):
        E('GAME.step(0.1)')
        if i % 10 == 9: time.sleep(0.5)
    # the perennials' models come from a worker, and they name their flowers when a picture is drawn (gbau/gb_staude.js): the insects have to notice by themselves
    karten = {}
    for i in range(30):
        E('GAME.shot(); 0')
        for k in range(8): E('GAME.step(0.1)')
        karten = J("INSEKTEN.debug.orte().filter(o => !o.wiese).reduce((a, o) => (a[o.art] = (a[o.art] || 0) + 1, a), {})")
        if sum(karten.values()) > 10 and not E('window.GBSTAUDE ? GBSTAUDE.S.offen : 0'): break
        time.sleep(0.5)
    print('perennials', json.dumps(J("window.GBSTAUDE ? { bereit: GBSTAUDE.S.bereit, offen: GBSTAUDE.S.offen, nah: GBSTAUDE.S.nah, fehler: GBSTAUDE.S.fehler } : null")), json.dumps(karten), flush=True)
    E('INSEKTEN.debug.neu(); 0')
    for i in range(12): E('GAME.step(0.1)')
    st = J('INSEKTEN.stand()')
    print('stand', json.dumps(st), flush=True)
    ck('no error in the module', not st['err'], st['err'])
    ck('blossoms found', st['orte'] > 20, f"{st['orte']} places")
    ck('blossoms read from the drawn bed', sum(karten.values()) > 10, json.dumps(karten))
    ck('bees and bumblebees at the bed', st['zahl'].get('biene', 0) >= 2 and st['zahl'].get('biene', 0) + st['zahl'].get('hummel', 0) >= 3, json.dumps(st['zahl']))
    # let them work for a while: bees sit down on the drawn blossoms
    sass, arten, kn = 0, set(), 0
    for i in range(60):
        E('GAME.step(0.2)')
        for t in J('INSEKTEN.debug.tiere()'):
            arten.add(t['id'])
            if t['st'] == 'sitz' and t['id'] in ('biene', 'hummel'):
                sass += 1
                kn = max(kn, t['d'])
    ck('they sit at their blossoms', sass > 5 and kn < 0.05, f'{sass} times, at most {kn} m off')
    print('kinds in 12 s:', sorted(arten), flush=True)
    ck('two draw calls at the most', E('NI.zieht()') <= 2, str(E('NI.zieht()')))
    prog1 = E('GAME.R.info.programs.length')
    print('programs', prog0, '->', prog1, flush=True)
    st = J('INSEKTEN.stand()')
    print('made in', st['baute'], 'ms (all, the longest piece)', flush=True)
    ck('cheap to work out', st['ms'] < 1.5, f"{st['ms']} ms a frame here (software, a busy machine)")

    lib.shot(pg, OUT, '10_beet_stehend')
    x0, y0 = ort
    speicher('11_beet_kniend', E(f'NI.bild({x0} + 0.3, {y0} - 1.75, 0.95, {x0}, {y0} - 0.4, 0.42, 42)'))
    # close to one that sits, one in the air
    FALTER = ('pfauenauge', 'fuchs_kl', 'zitronenfalter', 'weissling', 'blaeuling')
    def nah(name, f, d=0.17, fov=30):
        for i in range(400 if '24_' in name else 80):
            q = J(f"INSEKTEN.debug.tiere().filter(t => {f})")
            if q: break
            E('GAME.step(0.05)')
        if not q:
            print('note nobody for', name, flush=True)
            return
        t = q[0]
        # the camera on the side the blossom looks to (nothing in between), a little above
        n = t['n'] or [0.5, -0.86, 0]
        if abs(n[2]) > 0.7 or t['st'] != 'sitz': n = [0.5, -0.86, 0]
        q = math.hypot(n[0], n[1]) or 1
        nx, ny = n[0] / q, n[1] / q
        nx, ny = nx * 0.87 - ny * 0.5, ny * 0.87 + nx * 0.5
        hoch = 0.5
        if t['st'] == 'sitz' and abs((t['n'] or [0, 0, 0])[2]) > 0.7 and t['id'] in FALTER:
            # (a butterfly on top of a head: from above and before it, where no other spike stands in the way)
            f = t['f']
            q = math.hypot(f[0], f[1]) or 1
            nx, ny = (f[0] * 0.8 - f[1] * 0.6) / q * 0.75, (f[1] * 0.8 + f[0] * 0.6) / q * 0.75
            hoch = 0.8
        speicher(name, E(f"NI.bild({t['x']} + {nx * d}, {t['y']} + {ny * d}, {t['z']} + {d * hoch}, {t['x']}, {t['y']}, {t['z']}, {fov})"))
    nah('20_biene_sitzt', "t.id === 'biene' && t.st === 'sitz'")
    nah('21_hummel_sitzt', "t.id === 'hummel' && t.st === 'sitz'")
    nah('22_biene_fliegt', "t.id === 'biene' && (t.st === 'zu' || t.st === 'pruef')")
    nah('23_schwebfliege', "t.id === 'schwebfliege' && t.st === 'steht'")
    E("INSEKTEN.debug.zwinge('pfauenauge', 2); INSEKTEN.debug.zwinge('zitronenfalter', 2); INSEKTEN.debug.zwinge('blaeuling', 2); INSEKTEN.debug.zwinge('fuchs_kl', 2); INSEKTEN.debug.zwinge('weissling', 2); 0")
    for i in range(40): E('GAME.step(0.1)')
    for id in ['pfauenauge', 'fuchs_kl', 'zitronenfalter', 'weissling', 'blaeuling']:
        nah('24_' + id, f"t.id === '{id}' && t.st === 'sitz'", 0.24, 32)
    nah('25_falter_fliegt', "t.st === 'flug'", 0.45, 34)
    st = J("INSEKTEN.S.tiere.filter(a => INSREIN.istFalter(a.id) && a.st === 'sitz' && a.site).map(a => a.site.oben || 0)")
    print('butterflies on top of a head', st, flush=True)
    speicher('26_beet_falter', E(f'NI.bild({x0} + 0.3, {y0} - 1.9, 1.15, {x0}, {y0} - 0.2, 0.5, 46)'))
    # two of a kind meet on the wing and whirl round each other
    E("INSEKTEN.debug.zwinge('weissling', 7); 0")
    if bis(E, 'INSEKTEN.S.tiere.some(a => a.tanz && a.tanz.a === a && a.tanz.r < 0.2)', 500):
        q = J('INSEKTEN.S.tiere.filter(a => a.tanz && a.tanz.a === a && a.tanz.r < 0.2).map(a => [a.tanz.x, a.tanz.y, a.tanz.z])[0]')
        speicher('27_zwei_wirbeln', E(f'NI.bild({q[0]} + 0.35, {q[1]} - 0.85, {q[2]} + 0.1, {q[0]}, {q[1]}, {q[2]}, 32)'))
        ck('two whites whirl round each other', True)
    else:
        ck('two whites whirl round each other', False, json.dumps(J("INSEKTEN.S.tiere.filter(a => a.id === 'weissling').map(a => a.st)")))
    E("for (const k of ['pfauenauge', 'zitronenfalter', 'blaeuling', 'fuchs_kl', 'weissling']) INSEKTEN.debug.zwinge(k, null); 0")

    # ---- the sound ----
    E("GAME.setSound(true); 0")
    time.sleep(1.5)
    for i in range(30):
        E('GAME.step(0.1)')
        time.sleep(0.06)
    ton = J('INSTON.stand()')
    laeuft = E('GAME.audio.state()')
    print('sound', json.dumps(ton), laeuft, flush=True)
    if laeuft == 'running':
        mx = 0
        for i in range(40):
            E('GAME.step(0.05)')
            time.sleep(0.03)
            mx = max(mx, E('INSTON.stand().stimmen'))
        ck('the nearest are heard, five voices at the most', 1 <= mx <= 5, f'{mx} voices')
        E('GAME.setSound(false)')
        time.sleep(0.2)
        for i in range(4): E('GAME.step(0.05)')
        ck('silent with the sound off', E('INSTON.stand().stimmen') == 0, json.dumps(J('INSTON.stand()')))
    else:
        print('note no running audio here', flush=True)

    # ---- the discovery book ----
    ev = J("KERN.events().filter(e => e.name === 'tiere:entdeckt').map(e => [e.data.id, e.data.title, e.data.text])")
    print('book', json.dumps(ev, ensure_ascii=False), flush=True)
    # (which of the insects one makes out first is chance, and birds and others stand in the same book)
    INS = J('Object.keys(INSREIN.ARTEN)')
    ck('entered in the discovery book with a sentence', any(e[0] in INS and len(e[2] or '') > 20 for e in ev), json.dumps(ev, ensure_ascii=False)[:300])

    # ---- the lawn of today: clover and daisies ----
    r = J('NI.wiese()')
    E(f"GAME.view({r[0]}, {r[1]}, 1.62, {r[2]}, -30, 55); INSEKTEN.debug.neu(); 0")
    for i in range(25): E('GAME.step(0.1)')
    st = J('INSEKTEN.stand()')
    print('lawn', json.dumps(st), flush=True)
    ck('clover in the lawn draws some too', st['zahl'].get('biene', 0) + st['zahl'].get('hummel', 0) >= 1, json.dumps(st['zahl']))
    lib.shot(pg, OUT, '30_rasen')
    # the graphics card said where the clover stands: the places are where flowers are drawn
    lib.until(pg, 'INSWIESE.stand().pflanzen > 0 || !INSWIESE.geht()', 20)
    w = J('INSWIESE.stand()')
    print('asked back', json.dumps(w), flush=True)
    ck('the graphics card tells where the flowers stand', w['geht'] and w['orte'] > 5, json.dumps(w))
    Q = J("(INSWIESE.S.L || []).filter(o => Math.hypot(o.x - GAME.P.x, o.y - GAME.P.y) < 5).sort((a, b) => b.r - a.r).slice(0, 40).filter((o, i) => i % 6 === 0).map(o => ({ x: o.x, y: o.y, z: o.z, n: o.n, art: o.art }))")
    treffer = []
    for o in Q:
        treffer.append([o['art'], round(E(f"NI.probe({json.dumps(o)})"), 2)])
    print('probes', json.dumps(treffer), flush=True)
    gut = sum(1 for t in treffer if t[1] > 0.25)
    ck('a flower is drawn where they think there is one', len(treffer) >= 4 and gut >= len(treffer) * 0.7, f'{gut} of {len(treffer)}')
    E("INSEKTEN.debug.zwinge('biene', 10); INSEKTEN.debug.zwinge('hummel', 8); INSEKTEN.debug.zwinge('blaeuling', 4); 0")
    for i in range(60): E('GAME.step(0.1)')
    # (with a long lens from 85 cm: closer than 70 cm no wild flower is drawn, bewuchs/bw_blume.js)
    nah('31_klee_biene', "t.id === 'biene' && t.st === 'sitz'", 0.85, 6.4)
    nah('32_klee_hummel', "t.id === 'hummel' && t.st === 'sitz'", 0.85, 6.4)
    nah('33_wiese_blaeuling', "t.id === 'blaeuling' && t.st === 'sitz'", 0.85, 6.8)
    # who kneels down: daisies and clover stay in sight from a hand's breadth away, only what stands tall goes out of sight right before the lens (bewuchs/bw_blume.js)
    Q = J("(INSWIESE.S.L || []).filter(o => o.fh < 0.19 && Math.hypot(o.x - GAME.P.x, o.y - GAME.P.y) < 5).sort((a, b) => b.r - a.r).slice(0, 40).filter((o, i) => i % 6 === 0).map(o => ({ x: o.x, y: o.y, z: o.z, n: o.n, art: o.art, fh: o.fh }))")
    treffer = [[o['art'], round(o['fh'], 2), round(E(f"NI.probe({json.dumps(o)}, 0.26, 24)"), 2)] for o in Q]
    gut = sum(1 for t in treffer if t[2] > 0.25)
    ck('small flowers are drawn from a hand\'s breadth away too', len(treffer) >= 3 and gut >= len(treffer) * 0.7, json.dumps(treffer))
    # … and nobody sits on one that is not drawn
    knie = vorn = None
    for i in range(60):
        knie = J("(() => { const q = INSEKTEN.S.tiere.find(a => a.st === 'sitz' && a.site && a.site.fh); return q ? [q.id, q.site.fx, q.site.fy, q.site.fz, q.site.fh] : null; })()")
        if knie: break
        E('GAME.step(0.1)')
    if knie:
        E(f"PLAY.sit({{ x: {knie[1]}, y: {knie[2] - 0.3}, eye: {knie[3] + 0.3}, yaw: 0, pitch: -45, kind: 'sit' }}); 0")
        # (down on the knees takes half a second; a step alone does not move the camera, a picture does – and the insects go by the camera)
        for i in range(8): E('GAME.step(0.1)')
        E('GAME.shot(); 0')
        for i in range(14): E('GAME.step(0.1)')
        vorn = J("""(() => { const c = GAME.cam.position, b = [c.x, -c.z, c.y], T = INSEKTEN.S.tiere.filter(a => a.site && a.site.fh && ['sitz', 'land', 'steigt', 'oben'].includes(a.st));
          return { auge: b.map(v => +v.toFixed(2)), da: T.length, vorn: T.filter(a => INSREIN.vorLinse(b, a.site, 0)).map(a => [a.id, a.st, a.site.fh]) }; })()""")
        lib.shot(pg, OUT, '39_knien')
        E('PLAY.stand(true); 0')
        for i in range(8): E('GAME.step(0.1)')
        E('GAME.shot(); 0')
    ck('who kneels down: nobody sits on a flower that is not drawn there', bool(vorn) and not vorn['vorn'] and vorn['auge'][2] < knie[3] + 0.6, json.dumps([knie, vorn]))
    E("for (const k of ['biene', 'hummel', 'blaeuling']) INSEKTEN.debug.zwinge(k, null); 0")
    # who sits still for a while gets a visit
    E("window.NIB = { x: GAME.P.x + 0.3, y: GAME.P.y + 0.9, z: KERN.ground(GAME.P.x, GAME.P.y) + 0.5, n: [0, 0, 1] }; INSEKTEN.besuch(() => NIB); PLAY.sit({ x: GAME.P.x, y: GAME.P.y, eye: 1.15, yaw: 0, pitch: -30, kind: 'sit' }); 0")
    sass = False
    for i in range(700):
        E('GAME.step(0.12)')
        if E("INSEKTEN.S.tiere.some(a => a.besuch && a.st === 'sitz' && a.site && a.site.art === 'besuch')"):
            sass = True
            break
    ck('a butterfly comes to who sits still', sass, json.dumps(J("[INSEKTEN.stand().besuche, INSEKTEN.S.ruhT, INSEKTEN.S.tiere.filter(a => a.besuch).map(a => [a.id, a.st])]")))
    E('PLAY.stand && PLAY.stand(); 0')
    ck('the houses are known', st['haeuser'] >= 2, str(st['haeuser']))
    # many of them round the houses for half a minute: nobody flies through a wall
    E("INSEKTEN.debug.zwinge('biene', 24); INSEKTEN.debug.zwinge('weissling', 8); INSEKTEN.debug.zwinge('hummel', 10); 0")
    drin = 0
    for i in range(60):
        E('GAME.step(0.5)')
        drin += E('INSEKTEN.debug.tiere().filter(t => t.imHaus).length')
    ck('nobody flies through a wall', drin == 0, f"{drin} of {E('INSEKTEN.debug.tiere().length') * 60} looks")
    E("for (const k of ['biene', 'weissling', 'hummel']) INSEKTEN.debug.zwinge(k, null); 0")

    # ---- early May: the garden's own cherry and apple trees in blossom hum ----
    E('NI.tag(5, 3, 12, 30); LAUBJAHR.setze(); INSEKTEN.debug.lage({ T: 18, wind: 0.5, regen: 0, wolken: 0 }); 0')
    o = J('''(() => { const J = LAUBJAHR.jetzt().traegt, c = LAGE.C, w = t => Math.hypot(t.x - c[0], t.y - c[1]),
      B = (window.BAUMLISTE || []).filter(t => /^(apple|kirsche)$/.test(t.kind) && J[t.kind] === 'bluete' && !(t.phEnd != null && (window.PHASE | 0) >= t.phEnd)).sort((a, b) => w(a) - w(b));
      return { traegt: J, baeume: (window.BAUMLISTE || []).length, bluehen: B.length, t: B[0] ? [B[0].kind, B[0].x, B[0].y, B[0].h, B[0].r] : null }; })()''')
    ck("today's fruit trees say that they blossom", bool(o['t']), json.dumps(o)[:260])
    if o['t']:
        _, tx, ty, th, tr = o['t']
        E(f"GAME.view({tx}, {ty - tr - 1.6}, 1.62, 0, 14, 60); INSEKTEN.debug.neu(); 0")
        da = bis(E, "INSEKTEN.S.orte.some(o => o.art === 'apfel' || o.art === 'kirsche') && INSEKTEN.S.tiere.filter(a => a.id === 'biene').length > 2", 120, 15)
        ck('bees in the blossoming tree', da, json.dumps(J("[INSEKTEN.S.orte.filter(o => o.art === 'apfel' || o.art === 'kirsche').length, INSEKTEN.stand().zahl]")))
        lib.shot(pg, OUT, '37_obstbaum')
        nah('38_biene_obstbluete', "t.id === 'biene' && t.st === 'sitz' && (t.art === 'apfel' || t.art === 'kirsche')", 0.2, 34)
    E('INSEKTEN.debug.lage(null); 0')

    # ---- April: mason bees at an insect hotel, at the holes that are really drawn (felt out by rays) ----
    hx, hy = r[0] + 0.2, r[1] + 1.9
    E(f"NI.tag(4, 22, 12, 30); GBAU.add('insektenhotel', {hx}, {hy}, {{ az: 270 }}); GBAU.select(0); GAME.view({r[0]}, {r[1]}, 1.62, 0, -14, 50); INSEKTEN.debug.zwinge('mauerbiene', 6); INSEKTEN.debug.neu(); 0")
    da = bis(E, "INSEKTEN.S.orte.some(o => o.art === 'nest')")
    N = J("INSEKTEN.S.orte.filter(o => o.art === 'nest').map(o => [o.x, o.y, o.z, o.n[1]].map(v => +v.toFixed(2)))")
    ck('the holes of the insect hotel are found where they are drawn', da and len(N) >= 8 and all(o[3] < -0.85 for o in N), f'{len(N)} {N[:3]}')
    bis(E, "INSEKTEN.S.tiere.some(a => a.id === 'mauerbiene' && a.st === 'sitz' && a.site && a.site.art === 'nest')")
    nah('34_mauerbiene_hotel', "t.id === 'mauerbiene' && t.st === 'sitz' && t.art === 'nest'", 0.2, 34)
    speicher('35_insektenhotel', E(f"(() => {{ const g = KERN.ground({hx}, {hy}); return NI.bild({hx} + 0.45, {hy} - 1.2, g + 1.35, {hx}, {hy}, g + 1.0, 50); }})()"))
    E("INSEKTEN.debug.zwinge('mauerbiene', null); 0")

    # ---- when nobody flies ----
    def nichts(name):
        E('INSEKTEN.debug.neu(); 0')
        for i in range(12): E('GAME.step(0.1)')
        s = J('INSEKTEN.stand()')
        ck('nobody ' + name, not s['zahl'] and s['nah'] + s['fern'] == 0 and E('NI.zieht()') == 0, json.dumps(s['zahl']) + ' ' + json.dumps(s['lage']))
    E("INSEKTEN.debug.lage({ regen: 1.2 }); 0"); nichts('in the rain')
    E("INSEKTEN.debug.lage(null); NI.tag(1, 14, 12); 0"); nichts('in January')
    # ---- but on a mild, sunny winter day a few gnats dance in the low sun ----
    E("NI.tag(12, 23, 12, 10); INSEKTEN.debug.lage({ T: 7, wind: 0.4, wolken: 0, regen: 0 }); INSEKTEN.debug.neu(); 0")
    lib.settle_light(pg)
    da = bis(E, "INSEKTEN.S.schwarm.length > 0 && INSEKTEN.S.schwarm[0].id === 'wintermuecke'")
    s = J('INSEKTEN.stand()')
    ck('winter gnats in the sun, and nobody else', da and not s['zahl'], json.dumps([s['zahl'], s['um'], s['lage']]))
    speicher('36_wintermuecken', E("""(() => { const s = INSEKTEN.S.schwarm[0], P = GAME.P; if (!s) return NI.bild(P.x, P.y, 1.6, P.x, P.y + 1, 1.6, 60);
      const dx = s.x - P.x, dy = s.y - P.y, l = Math.hypot(dx, dy) || 1; return NI.bild(s.x - dx / l * 2.6, s.y - dy / l * 2.6, s.z + 0.45, s.x, s.y, s.z + 0.5, 46); })()"""))
    E("INSEKTEN.debug.lage(null); 0")
    E("NI.tag(7, 9, 11); GAME.P.mode = 'top'; document.body.dataset.mode = 'top'; 0"); nichts('in the plan view')

    ok, gl = lib.check_gl(pg)
    ck('the programs stay within what a laptop allows', ok, json.dumps({k: gl[k] for k in ('programs', 'maxFrag', 'maxVert')}))
    ck.errors(errs)
ck.done()

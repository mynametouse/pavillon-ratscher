# natur-insekten: at the water and in the evening (tiere/insekten*.js) – Falko, 23.12.2026: „alles was sozusagen gemütlich macht … ob jetzt bei
# Tag oder Nacht“.
#   - dragonflies over the brook on a warm June noon, a damselfly on a stalk that is really drawn
#   - midges dancing in the low sun, small ones and moths round the lamp at the bungalow; a moth sits down on something, not in the air
#   - glow-worms by the brook in the nights round midsummer, none in August, none in a cold night
#   - crickets: heard from their places, silent at once when somebody walks up, singing again for who stands still; the three plain ones of
#     audio/audio.js quiet meanwhile
#   - the switch in the settings: an – leise – aus; two draw calls at the most, no more programs than by day
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9208 --serve natur_insekten_abend
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from natur_insekten_hilfe import HELP, bis, speicher as _speicher

port = sys.argv[1]
OUT = lib.out('natur_insekten_abend')
ck = lib.Checks('natur_insekten_abend')
speicher = lambda name, url: _speicher(OUT, name, url)

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&bauphase=0')  # today's garden with the garage: the pavilion is only an idea
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))
    E(HELP + '; 0')
    E("void KERN.scenario('gartenbau').run()")
    for i in range(20): E('GAME.step(0.1)')

    def stehe(x, y, yaw, pitch=-8, n=30, neu=True):
        E(f"GBAU.view && GBAU.view('walk'); GAME.setView3 && GAME.setView3(false); GAME.view({x}, {y}, 1.62, {yaw}, {pitch}, 60); {'INSEKTEN.debug.neu();' if neu else ''} 0")
        for i in range(n): E('GAME.step(0.1)')

    def nah(name, f, d=0.2, fov=30, hoch=0.5, tries=120):
        q = None
        for i in range(tries):
            q = J(f"INSEKTEN.debug.tiere().filter(t => {f})")
            if q: break
            E('GAME.step(0.05)')
        if not q:
            print('note nobody for', name, flush=True)
            return None
        t = q[0]
        w = J(f"[GAME.P.x - {t['x']}, GAME.P.y - {t['y']}]")
        l = math.hypot(*w) or 1
        nx, ny = w[0] / l, w[1] / l
        n = t['n']
        if t['st'] == 'ruht' and n:
            # (at a wall: from the side it looks to; on a table or the ground: from above)
            if abs(n[2]) < 0.7: nx, ny = n[0] / (math.hypot(n[0], n[1]) or 1), n[1] / (math.hypot(n[0], n[1]) or 1)
            else: hoch = 1.0
        nx, ny = nx * 0.8 - ny * 0.6, ny * 0.8 + nx * 0.6
        speicher(name, E(f"NI.bild({t['x'] + nx * d}, {t['y'] + ny * d}, {t['z'] + d * hoch}, {t['x']}, {t['y']}, {t['z']}, {fov})"))
        return t

    # ---- the brook at noon ----
    E('NI.tag(6, 25, 13, 40)')
    lib.settle_light(pg)
    # on the garden's bank, the water before one: [x, y, yaw, wx, wy, wz]
    ufer = J("""(() => { const [t] = STREAM.loc(LAGE.C[0], LAGE.C[1]), o = STREAM.cOff(t), w = STREAM.wpt(t, o), p = STREAM.wpt(t, o + 3.1);
      return [p[0], p[1], Math.atan2(w[0] - p[0], w[1] - p[1]) * 57.2958, w[0], w[1], STREAM.WZ * STREAM.kD(t)]; })()""")
    stehe(ufer[0], ufer[1], ufer[2], -22)
    # (the graphics card's answer about the plants takes a moment the first time)
    bis(E, "INSEKTEN.stand().um.halm > 2 && INSEKTEN.S.tiere.some(a => a.id === 'pracht')", 300, 60)
    st = J('INSEKTEN.stand()')
    print('brook', json.dumps({k: st[k] for k in ('lage', 'zahl', 'um', 'orte', 'sicht', 'nah', 'fern', 'ms', 'err')}), flush=True)
    ck('no error in the module', not st['err'], st['err'])
    ck('the brook and stalks over it are known', st['um']['nass'] >= 1 and st['um']['halm'] >= 3, json.dumps(st['um']))
    ck('demoiselles at the brook', st['zahl'].get('pracht', 0) >= 1, json.dumps(st['zahl']))
    lib.shot(pg, OUT, '40_bach')
    # one sits on a stalk that is drawn there
    sitzt = nah('41_prachtlibelle', "t.id === 'pracht' && t.st === 'sitz'", 0.26, 26, 0.3, 400)
    # (it counts as sitting from 2 cm beside its seat 1.2 cm over the stalk on: at the first moment up to 3.2 cm)
    ck('a demoiselle sits on its stalk', bool(sitzt) and sitzt['d'] < 0.033, json.dumps(sitzt))
    E("INSEKTEN.debug.zwinge('mosaik', 2); 0")
    for i in range(20): E('GAME.step(0.1)')
    nah('42_mosaikjungfer', "t.id === 'mosaik'", 0.4, 26, 0.35)
    E("INSEKTEN.debug.zwinge('mosaik', null); 0")

    # ---- a planned pond: azure damselflies on its reeds ----
    t = J("LAGE.nach(4.2, -15)")
    E(f"window.NIT = GBAU.add('teich', {t[0]}, {t[1]}, {{ az: 90 }}); GBAU.select(0); 0")
    lib.until(pg, "[...GB3D.LIVE.values()].some(e => e.it.typ === 'teich')", 20)
    stehe(t[0], t[1] - 2.9, 0, -26, 50)
    st = J('INSEKTEN.stand()')
    ck('azure damselflies at the pond', st['zahl'].get('azur', 0) >= 1, json.dumps([st['zahl'], st['um']]))
    a = nah('45_azurjungfer', "t.id === 'azur' && t.st === 'sitz'", 0.2, 26, 0.3, 400)
    ck('one sits on a reed', bool(a) and a['d'] < 0.033, json.dumps(a))
    E("GBAU.undo && GBAU.undo(); 0")

    # ---- flies, a ladybird, grasshoppers, ants: small finds of a day in August ----
    E('NI.tag(8, 6, 13, 10)')
    lib.settle_light(pg)
    # (nothing chosen: a chosen thing colours the ground where it may stand)
    E("window.NIK = GBAU.add('kompost', LAGE.nach(6.5, -10)[0], LAGE.nach(6.5, -10)[1], { az: 90 }); GBAU.select(0); 0")
    k = J("GB3D.LIVE.size ? [...GB3D.LIVE.values()].filter(e => /kompost/.test(e.it.typ)).map(e => [e.it.x, e.it.y])[0] : null")
    if k:
        stehe(k[0], k[1] - 2.2, 0, -28, 50)
        st = J('INSEKTEN.stand()')
        ck('flies at the compost', st['zahl'].get('fliege', 0) >= 2, json.dumps([st['zahl'], st['um']]))
        nah('43_fliege', "t.id === 'fliege' && t.st === 'sitz'", 0.1, 26, 0.6)
        E("GBAU.undo && GBAU.undo(); 0")
    # a table of its own on the lawn (the one of today may stand indoors, where no wasp comes)
    # (a thing of the furnishing set down in the garden, as gg/gg_einrichten.js setzeFrei does it)
    E("window.NIT2 = GBAU.add('ding', LAGE.nach(6.5, -10)[0], LAGE.nach(6.5, -10)[1], { az: 90, o: { w: 1.3, d: 0.9, h: 0.7, moebel: [{ d: 'tisch-holz', x: 0, y: 0, az: 90 }] } }); GBAU.select(0); 0")
    lib.until(pg, "[...GB3D.LIVE.values()].some(e => e.it.typ === 'ding')", 20)
    q = J("INSORTE.dung(LAGE.nach(6.5, -10)[0], LAGE.nach(6.5, -10)[1], 3).filter(o => o.art === 'tisch').map(o => [o.x, o.y, o.z])[0] || null")
    ck('the table is known as one', bool(q), json.dumps(J("[...GB3D.LIVE.values()].map(e => [e.it.typ, e.it.o && e.it.o.moebel])")))
    if q:
        E('NI.tag(8, 28, 13, 20)')
        lib.settle_light(pg)
        stehe(q[0], q[1] - 1.7, 0, -30, 60)
        # (the table top and what stands on it are felt out by rays first)
        bis(E, "INSEKTEN.S.um.dung.some(o => o.art === 'tisch' && o.r < 0.05)", 300, 60)
        T = J("INSEKTEN.S.um.dung.filter(o => o.art === 'tisch').map(o => +o.z.toFixed(3))")
        ck('the table top is found where it is drawn', len(T) >= 3 and max(T) - min(T) < 0.5 and abs(min(T) - q[2]) < 0.25, f'{T} against {q[2]:.3f}')
        st = J('INSEKTEN.stand()')
        ck('one wasp at the laid table, no more', st['zahl'].get('wespe', 0) == 1, json.dumps([st['zahl'], st['um']]))
        nah('46_wespe_am_tisch', "t.id === 'wespe' && t.st === 'sitz'", 0.13, 26, 0.6, 300)
        # who sits down there and keeps still: a butterfly settles beside him, without anybody naming a place
        E(f"PLAY.sit({{ x: {q[0]}, y: {q[1] - 0.75}, eye: 1.2, yaw: 0, pitch: -34, kind: 'sit' }}); INSEKTEN.S.besuchT = 0; 0")
        da = False
        for i in range(800):
            E('GAME.step(0.12)')
            if E("INSEKTEN.S.tiere.some(a => a.besuch && a.st === 'sitz' && a.site && a.site.art === 'besuch')"):
                da = True
                break
        ck('a butterfly settles beside who sits at the table', da, json.dumps(J("[INSEKTEN.S.ruhT, INSEKTEN.S.sitz && [INSEKTEN.S.sitz.da, INSEKTEN.S.sitz.L.length], INSEKTEN.S.tiere.filter(a => a.besuch).map(a => [a.id, a.st])]")))
        lib.shot(pg, OUT, '47_besuch_am_tisch')
        nah('48_besuch_nah', "t.art === 'besuch' && t.st === 'sitz'", 0.22, 32, 0.6, 20)
        E('PLAY.stand && PLAY.stand(); 0')
    h = J('NI.hauswand()')
    if h:
        stehe(h[0], h[1], h[2], -35, 20)
        bis(E, 'INSEKTEN.S.strasse && INSEKTEN.S.strasse.da')
        st = J('INSEKTEN.stand()')
        ck('ants on their road at the foot of the wall', st['um']['strasse'] >= 10, json.dumps(st['um']))
        speicher('44_ameisen', E("""(() => { const s = INSEKTEN.S.strasse; if (!s) return NI.bild(GAME.P.x, GAME.P.y, 1.6, GAME.P.x, GAME.P.y + 1, 0, 50);
          // (where the most of them are)
          const O = s.s.A.map(a => INSREIN.strasseOrt(s.s, a)), n = O.map(o => O.filter(q => Math.hypot(q[0] - o[0], q[1] - o[1]) < 0.12).length), [mx, my] = O[n.indexOf(Math.max(...n))],
            i = s.s.P.reduce((b, p, k) => Math.hypot(p[0] - mx, p[1] - my) < Math.hypot(s.s.P[b][0] - mx, s.s.P[b][1] - my) ? k : b, 0), z = s.z[i], dx = GAME.P.x - mx, dy = GAME.P.y - my, l = Math.hypot(dx, dy) || 1;
          return NI.bild(mx + dx / l * 0.2, my + dy / l * 0.2, z + 0.13, mx, my, z, 36); })()"""))

    # ---- midges in the low sun ----
    E('NI.tag(6, 25, 20, 25); INSEKTEN.debug.lage({ wind: 0.4, T: 18 }); 0')
    lib.settle_light(pg)
    stehe(ufer[0], ufer[1], 300, 2, 12)
    so = J('INSEKTEN.stand().sonne')
    az = math.degrees(math.atan2(so[0], so[1]))
    stehe(ufer[0], ufer[1], az, 2, 40)
    st = J('INSEKTEN.stand()')
    print('evening', json.dumps({k: st[k] for k in ('lage', 'zahl', 'um', 'fern', 'ms', 'err')}), 'sun at', az, flush=True)
    ck('midges dance in the evening', st['um']['schwarm'] >= 1, json.dumps(st['um']))
    speicher('50_mueckentanz', E("""(() => { const s = INSEKTEN.S.schwarm[0], P = GAME.P; if (!s) return NI.bild(P.x, P.y, 1.6, P.x, P.y + 1, 1.6, 60);
      const dx = s.x - P.x, dy = s.y - P.y, l = Math.hypot(dx, dy) || 1; return NI.bild(s.x - dx / l * 3.4, s.y - dy / l * 3.4, s.z + 0.25, s.x, s.y, s.z + 0.55, 46); })()"""))

    # ---- the lamp at the bungalow, a warm night ----
    E('NI.tag(7, 12, 22, 50); INSEKTEN.debug.lage({ wind: 0.5, T: 17 }); 0')
    lib.settle_light(pg)
    l = J("(() => { GARTEN.set('aussen', true, true); const q = INSORTE.lampen(LAGE.C[0], LAGE.C[1], 60, [], () => false).find(o => o.key === 'aussen'), b = GARTEN.lamps.find(o => o.key === 'aussen'); return q && [q.x, q.y, q.z, b.b.c[0], b.b.c[1]]; })()")
    print('lamp', l, flush=True)
    if l:
        dx, dy = l[0] - l[3], l[1] - l[4]
        n = math.hypot(dx, dy) or 1
        px, py = l[0] + dx / n * 2.4, l[1] + dy / n * 2.4
        yaw = math.degrees(math.atan2(l[0] - px, l[1] - py))
        stehe(px, py, yaw, 6, 60)
        st = J('INSEKTEN.stand()')
        print('lamp', json.dumps({k: st[k] for k in ('lage', 'zahl', 'um', 'nah', 'fern', 'ms', 'err')}), flush=True)
        ck('the lamp is known', st['um']['lampe'] >= 1, json.dumps(st['um']))
        ck('moths round it', st['zahl'].get('motte', 0) >= 1, json.dumps(st['zahl']))
        lib.shot(pg, OUT, '51_lampe')
        speicher('52_lampe_nah', E(f"NI.bild({l[0] + dx / n * 0.9}, {l[1] + dy / n * 0.9}, {l[2] + 0.1}, {l[0]}, {l[1]}, {l[2]}, 50)"))
        # let some sit down: on the wall or on the ground
        ruht, luft = 0, 0
        for i in range(240):
            E('GAME.step(0.12)')
            for t in J("INSEKTEN.S.tiere.filter(a => a.id === 'motte' && a.st === 'ruht').map(a => Math.hypot(a.x - a.rast.x, a.y - a.rast.y, a.z - a.rast.z))"):
                ruht += 1
                if t > 0.02: luft += 1
        ck('a moth sits down beside the lamp, on something', ruht > 0 and luft == 0, f'{ruht} looks, {luft} in the air')
        nah('53_nachtfalter_ruht', "t.id === 'motte' && t.st === 'ruht'", 0.2, 26, 0.3, 300)
        nah('54_nachtfalter_kreist', "t.id === 'motte' && t.st === 'kreist'", 0.3, 26, 0.2)
        E("GARTEN.set('aussen', false, true); 0")
        for i in range(30): E('GAME.step(0.1)')
        ck('no lamp, no moths', E("INSEKTEN.S.um.lampe.filter(l => l.key === 'aussen').length") == 0 and E("INSEKTEN.S.tiere.filter(a => a.id === 'motte' && a.st === 'kreist' && a.L && a.L.key === 'aussen').length") == 0)
        # a lamp in the room: its light falls out of the windows, moths flutter there, outside
        E("GARTEN.set('bungalow', true, true); 0")
        da = bis(E, "INSEKTEN.S.um.lampe.some(l => l.n)", 120, 20)
        F = J("INSEKTEN.S.um.lampe.filter(l => l.n).map(o => [o.x, o.y, o.z, o.n[0], o.n[1]].map(v => +v.toFixed(2)))")
        # (the bungalow's own: since natur-stimmung the caravan's lamp comes on by itself at dusk, and its panes shine too)
        c = J("(b => b && b.b && b.b.c)(GARTEN.lamps.find(o => o.key === 'bungalow'))")
        n = len(F)
        F = [f for f in F if not c or math.hypot(f[0] - c[0], f[1] - c[1]) < 6]
        ck('the windows are found where the light falls out', da and 1 <= len(F) <= 9, json.dumps([n, c, F]))
        if F:
            f = F[0]
            stehe(f[0] + f[3] * 2.3, f[1] + f[4] * 2.3, math.degrees(math.atan2(-f[3], -f[4])), 2, 90)
            m = J("INSEKTEN.S.tiere.filter(a => a.id === 'motte').map(a => [a.st, a.L ? a.L.key : ''])")
            ck('moths at the lit window, outside', len(m) >= 1 and E("INSEKTEN.debug.tiere().filter(t => t.imHaus).length") == 0, json.dumps(m))
            lib.shot(pg, OUT, '55_fenster')
            nah('56_falter_am_fenster', "t.id === 'motte' && (t.st === 'ruht' || t.st === 'kreist')", 0.35, 30, 0.1, 200)
        E("GARTEN.set('bungalow', false, true); 0")

    # ---- glow-worms by the brook ----
    E('NI.tag(6, 24, 23, 5); INSEKTEN.debug.lage({ wind: 0.5, T: 16 }); 0')
    lib.settle_light(pg)
    g = J("(() => { const [t] = STREAM.loc(LAGE.C[0], LAGE.C[1]), o = STREAM.cOff(t), p = STREAM.wpt(t, o + 5.5), q = STREAM.wpt(t + 9, o); return [p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1]) * 57.2958]; })()")
    stehe(g[0], g[1], g[2], -9, 50)
    st = J('INSEKTEN.stand()')
    print('midsummer', json.dumps({k: st[k] for k in ('lage', 'zahl', 'um', 'nah', 'fern', 'ms', 'err', 'sang')}), flush=True)
    ck('glow-worms by the brook', st['zahl'].get('leucht', 0) >= 6, json.dumps(st['zahl']))
    ck('two draw calls at the most', E('NI.zieht()') <= 2, str(E('NI.zieht()')))
    ck('cheap to work out', st['ms'] < 1.5, f"{st['ms']} ms a frame here")
    lib.shot(pg, OUT, '60_gluehwuermchen')
    speicher('61_gluehwuermchen_weit', E("(() => { const P = GAME.P, y = P.yaw / 57.2958; return NI.bild(P.x, P.y, 1.6, P.x + Math.sin(y) * 8, P.y + Math.cos(y) * 8, 0.6, 74); })()"))
    nah('62_gluehwuermchen_nah', "t.id === 'leucht' && t.st === 'schwebt' && INSEKTEN.S.tiere.some(a => a.id === 'leucht' && a.glut > 0.5 && Math.abs(a.x - t.x) < 0.01)", 0.12, 26, 0.1)
    nah('63_weibchen_im_gras', "t.id === 'leucht' && t.st === 'sitzt'", 0.35, 30, 0.8)

    # ---- the crickets: heard, silent, heard again ----
    E('GAME.setSound(true); 0')
    time.sleep(1.2)
    def hoere(n=25):
        for i in range(n):
            E('GAME.step(0.1)')
            time.sleep(0.02)
        return J('INSSANG.stand()')
    if E('GAME.audio.state()') == 'running':
        s = hoere(60)
        print('crickets', json.dumps(s), flush=True)
        ck('field crickets sing on a midsummer night', s['zahl'].get('grille', 0) >= 1 and s['stimmen'] >= 1 and s['da'], json.dumps(s))
        # walk up to one: silent at once; stand there: it begins again
        r = J("""(() => { const s = INSSANG.S.L.filter(o => o.id === 'grille').sort((a, b) => a.d - b.d)[0]; if (!s) return null; window.NIG = s; return [s.x, s.y]; })()""")
        if r:
            E(f"GAME.P.x = {r[0]} + 2.4; GAME.P.y = {r[1]}; GAME.P.speed = 1.3; GAME.step(0.02); 0")
            for i in range(6): E('GAME.P.speed = 1.3; GAME.step(0.05)')
            ck('silent when one walks up', E('NIG.an === 0 && NIG.ruhe > 0'), str(E('[NIG.an, NIG.ruhe, NIG.d].join()')))
            for i in range(330): E('GAME.P.speed = 0; GAME.step(0.1)')
            ck('and it sings again for who stands still', E('NIG.an > 0.3'), str(E('[NIG.an, NIG.ruhe, NIG.d].join()')))
        E("NI.tag(8, 14, 22, 0); INSEKTEN.debug.lage({ wind: 0.5, T: 17 }); 0")
        s = hoere(60)
        ck('bush-crickets in August, no field crickets any more', s['zahl'].get('heupferd', 0) + s['zahl'].get('strauch', 0) >= 1 and not s['zahl'].get('grille'), json.dumps(s))
        E("NI.tag(8, 14, 14, 0); INSEKTEN.debug.lage({ wind: 0.5, T: 24, el: 48 }); 0")
        s = hoere(140)
        ck('grasshoppers by day', s['zahl'].get('huepfer', 0) >= 1 and s['rufe'] >= 1, json.dumps(s))
        E('GAME.setSound(false); 0')
        for i in range(4): E('GAME.step(0.1)')
        ck('silent with the sound off', J('INSSANG.stand()')['stimmen'] == 0)
    else:
        print('note no running audio here', flush=True)

    # ---- not in August, not in a cold night ----
    E("NI.tag(8, 20, 23, 0); INSEKTEN.debug.lage({ wind: 0.5, T: 16 }); INSEKTEN.debug.neu(); 0")
    for i in range(12): E('GAME.step(0.1)')
    ck('no glow-worms in August', not J('INSEKTEN.stand()')['zahl'].get('leucht'))
    E("NI.tag(6, 24, 23, 0); INSEKTEN.debug.lage({ wind: 0.5, T: 7 }); INSEKTEN.debug.neu(); 0")
    for i in range(12): E('GAME.step(0.1)')
    st = J('INSEKTEN.stand()')
    ck('nobody in a cold night', not st['zahl'] and st['nah'] + st['fern'] == 0, json.dumps(st['zahl']))

    # ---- the switch in the settings ----
    ck('a switch in the settings', E("!!document.querySelector('[data-page=\"einstellungen\"] #insbtn')"))
    m = []
    for i in range(3):
        E("document.getElementById('insbtn').click()")
        m.append([E('INSEKTEN.modus()'), E("document.querySelector('#insbtn span').textContent")])
    ck('an – leise – aus and round again', m == [['leise', 'leise'], ['aus', 'aus'], ['an', 'an']], json.dumps(m))
    E("INSEKTEN.modus('aus'); NI.tag(7, 9, 11); INSEKTEN.debug.lage(null); 0")
    for i in range(12): E('GAME.step(0.1)')
    st = J('INSEKTEN.stand()')
    ck('off means off', not st['zahl'] and E('NI.zieht()') == 0, json.dumps(st['zahl']))
    E("INSEKTEN.modus('an'); 0")

    ok, gl = lib.check_gl(pg)
    ck('the programs stay within what a laptop allows', ok, json.dumps({k: gl[k] for k in ('programs', 'maxFrag', 'maxVert')}))
    ck.errors(errs)
ck.done()

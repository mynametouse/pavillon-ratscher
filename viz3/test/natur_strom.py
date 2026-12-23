# natur-strom: power for the garden (vs/vs_strom*.js) in the workplace, in the garden at its real place, today (phase 0): modules drawn over the carport lie
# down on its roof, off it they stand on the ground again, a place found moves them in one step back; the best places come in seconds and are really
# free; a switchboard in the workshop, a cable between them: the check finds nothing dangerous, four in a row at a 60-volt input it calls dangerous; the
# section „Strom“ of the properties shows the year, the wiring, the meter, what a station starts; the shade at the place reaches the year of the core;
# no new shader program beyond the first module. Pictures in out/natur_strom/.
# Installed by a click of „Versorgung“ the switchboard has a real wall at its back (or its cupboard outside), the mower's dock too, no module stands over the
# fire place; on foot the cupboard opens, a meter held to its points shows what is there.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve natur_strom
import sys, os, json, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_strom')
ck = lib.Checks('natur_strom')
SEC = '#ggeig section[data-teil=strom]'

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier=os.environ.get('TIER', 'schnell'))
    lib.boot(pg, port, '?gg=1&lage=echt&bauphase=0')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))
    E("KERN.scenario('gartenbau').run(); 0")

    def steps(n=4):
        for _ in range(n):
            E("GAME.step(0.05)")
        for _ in range(2):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def ruhig():
        E("GBAU.arm(null); GBAU.select(0); window.GGZONEN && GGZONEN.zeige && GGZONEN.zeige(null); 0")
        steps(3)

    def add(typ, o, x, y, az):
        return E("GBAU.add(%s, %s, %s, { az: %s, o: %s })" % (json.dumps(typ), x, y, az, json.dumps(o)))

    def it(i):
        return J("GBAU.state.items.find(q => q.id === %d)" % i)

    def bild(name, i, daz, el, r, h):
        ruhig()
        E("(() => { const q = GBAU.state.items.find(q => q.id === %d); GAME.orbit(((q.az + 270) %% 360) + %s, %s, %s, [q.x, q.y, %s]); })()" % (i, daz, el, r, h))
        steps(4)
        lib.shot(pg, OUT, name)

    def seite(name):
        E("(s => s && s.scrollIntoView())(document.querySelector('%s')); 0" % SEC)
        steps(2)
        lib.page_shot(pg, OUT, name)

    E("window.CLOCK && (CLOCK.t = 750); 0")
    steps(8)
    ck('the garden of today, the mode is on', E("GBAU.on && (window.PHASE | 0) === 0"))
    # ---- the roofs as they stand today ----
    D = J("VSORTE.daecher().map(f => ({ n: f.name, b: f.b, h: f.h, neig: f.neig, front: VSSONNE.richtung(f.az) }))")
    ck('roofs measured: carport, bungalow, workshop, wooden house', all(any(k in d['n'] for d in D) for k in ('Carport', 'Bungalow', 'Werkstatt', 'Holzhaus')), D)
    # ---- the best places ----
    P = J("VSORTE.suche({ zahl: 4 })")
    ms = E("VSORTE.S.ms")
    print('best places', ms, 'ms', [(p['titel'], round(p['kwh']), round(p['dez'], 1)) for p in P])
    ck('best places: at least five, on roofs and on the ground', len(P) >= 5 and {'dach', 'boden'} <= {p['art'] for p in P}, len(P))
    ck('… in under eight seconds even here', ms < 8000, ms)
    ck('… four modules: 600 to 1700 kWh a year, December a small part of it', all(400 < p['kwh'] < 1750 and p['dez'] < p['kwh'] / 25 for p in P if p['front']), [(p['kwh'], p['dez']) for p in P])
    ck('… sorted for the winter', all(P[i]['winter'] >= P[i + 1]['winter'] - 1e-6 for i in range(len(P) - 1)))
    boden = next(p for p in P if p['art'] == 'boden')
    car = next(p for p in P if p['art'] == 'dach' and 'Carport' in p['titel'])
    # ---- lying down on a roof ----
    prog0 = E("GAME.R.info.programs.length")
    m = add('vs-modul', dict(anz='4'), car['x'] + 0.3, car['y'] + 0.2, 10)
    ruhig()
    a = it(m)
    ck('drawn over the carport: on its roof, turned with it', a['o'].get('ort') == 'dach' and a['o']['hoch'] > 2.5 and abs((a['az'] - car['az'] + 180) % 360 - 180) < 1, a)
    bild('dach', m, 35, 26, 11, 2.4)
    bild('dach_nah', m, 25, 34, 4.2, 3.2)
    # (the scenery of that place first, without devices: its trees and banks bring programs of their own)
    for daz, el, r, h in ((35, 14, 5, 1.2), (155, 12, 4.4, 1.1), (14, 6, 2.6, 1.05)):
        E("GAME.orbit(((%s + 270) %% 360) + %s, %s, %s, [%s, %s, %s]); 0" % (boden['az'], daz, el, r, boden['x'], boden['y'], h))
        steps(4)
        lib.shot(pg, OUT, 'platz')
    prog1 = E("GAME.R.info.programs.length")
    m2 = add('vs-modul', dict(anz='2'), boden['x'], boden['y'], boden['az'])
    z = add('vs-zentrale', dict(sys='48x2'), boden['x'] + 5, boden['y'], boden['az'])
    ck('on the ground they stand on their stand', it(m2)['o'].get('ort', 'boden') == 'boden' and it(m2)['o'].get('hoch', 0) == 0, it(m2))
    bild('boden', m2, 35, 14, 5, 1.2)
    bild('boden_hinten', m2, 155, 12, 4.4, 1.1)
    bild('zentrale', z, 14, 6, 2.6, 1.05)
    ck('no shader program beyond the first module', E("GAME.R.info.programs.length") <= prog1 + 1, (prog0, prog1, E("GAME.R.info.programs.length")))
    # ---- wired: roof → switchboard ----
    E("""(() => { const N = VSSUI.graph(), d = VSKERN.leitung(N, 'pv', [%d, 'pv'], [%d, 'pv']); GBAU.add('leitung', d.x, d.y, { az: d.az, o: d.o }); return 0; })()""" % (m, z))
    ruhig()
    W = J("VSTROM.pruefe(VSSUI.graph()).filter(w => w.wo === %d)" % m)
    s = J("(q => ({ n: q.n, par: q.par, lv: q.S.lv, v: q.S.vocKalt }))(VSTROM.schaltung(VSSUI.graph(), VSSUI.graph().knoten.get(%d)))" % m)
    ck('four 440 W modules at the 150-volt controller: two rows of two, right', s['n'] == 2 and s['par'] == 2 and s['lv'] < 2 and s['v'] < 150, s)
    E("GBAU.setOpt(%d, 'schalt', 'reihe'); 0" % m)
    W = J("VSTROM.pruefe(VSSUI.graph()).filter(w => w.wo === %d && w.lv === 2).map(w => w.text)" % m)
    ck('all four in a row: too many volts on a frosty morning, said so', any('Frost' in t for t in W), W)
    E("GBAU.setOpt(%d, 'schalt', 'auto'); 0" % m)
    # ---- the cable: too thin a wire is said so ----
    k = E("GBAU.state.items.find(q => q.typ === 'leitung').id")
    E("GBAU.setOpt(%d, 'q', 10); 0" % k)
    V = J("[4, 10].map(q => { GBAU.setOpt(%d, 'q', q); const N = VSSUI.graph(), m = VSTROM.messen(N, %d); return { w: m.werte.map(e => e[1]), lv: m.lv, h: VSSUI.messwerte(N, %d).length }; })" % (k, k, k))
    verl = [float(v['w'][5].split(' ')[0].replace(',', '.')) for v in V]
    ck('a thicker wire loses less, both are shown', verl[0] > 2 * verl[1] > 0 and all(v['h'] > 500 for v in V), V)
    # ---- the shade reaches the core's year ----
    J0 = J("(() => { const N = VSSUI.graph(), a = VSKERN.jahr(N, { wie: 'jahr', leute: 2 }), l = VSTROM.EXT.licht; VSTROM.EXT.licht = null; const b = VSKERN.jahr(N, { wie: 'jahr', leute: 2 }); VSTROM.EXT.licht = l; return [a, b].map(j => j.monat.map(m => m.strom.moeglich)); })()")
    ck('the year of the core counts the shade at the place', 0 < sum(J0[0]) < sum(J0[1]), [round(sum(q)) for q in J0])
    # ---- the properties ----
    E("GBAU.select(%d); 0" % m)
    steps(4)
    ck('the section „Strom“ shows year, wiring, meter', E("(s => !!s && !!s.querySelector('.vs-jahr') && !!s.querySelector('.vs-plan') && !!s.querySelector('.vs-messen'))(document.querySelector('%s'))" % SEC))
    E("document.querySelector('%s [data-vs-suche]').click(); 0" % SEC)
    steps(4)
    n = E("document.querySelectorAll('%s [data-vs-ort]').length" % SEC)
    ck('… and the best places on a click', n >= 4, n)
    seite('eigenschaften')
    vor = it(m)
    steps(1)
    E("(L => { const i = L.findIndex(p => p.art === 'boden'); document.querySelector('%s [data-vs-ort=\"' + i + '\"]').click(); return 0; })(VSSUI.plaetze(%d))" % (SEC, m))
    steps(4)
    nach = it(m)
    ck('a click moves them there, down from the roof', abs(vor['x'] - nach['x']) + abs(vor['y'] - nach['y']) > 2 and nach['o'].get('ort', 'boden') == 'boden', nach)
    E("GBAU.undo(); 0")
    steps(3)
    ck('one step back: on the roof again', it(m)['o'].get('ort') == 'dach' and abs(it(m)['x'] - vor['x']) < 0.02, it(m))
    E("GBAU.select(%d); 0" % z)
    steps(4)
    ck('the switchboard says what it starts, the sauna honestly', E("(s => /Tischkreissäge/.test(s.textContent) && /Buche/.test(s.textContent))(document.querySelector('%s'))" % SEC))
    seite('zentrale_eig')
    # ---- the small ones ----
    x, y, az = boden['x'], boden['y'], boden['az']
    L = [add('vs-station', dict(produkt='s3', zusatz='1'), x - 4, y, az), add('vs-maeher', dict(produkt='frei'), x - 6.5, y, az), add('vs-dose', {}, x - 8, y, az), add('vs-licht', {}, x - 9, y, az)]
    bild('station', L[0], 25, 16, 2.3, 0.4)
    bild('maeher', L[1], 32, 20, 2.2, 0.2)
    bild('dose', L[2], 28, 12, 2.4, 0.45)
    # ---- alive: the mower drives and comes home, wheels turn, lamps at dusk; only on foot ----
    E("GBAU.remove(%d); GBAU.remove(%d); 0" % (L[1], m2))
    mm = add('vs-maeher', dict(produkt='frei'), x, y, az)
    w = add('vs-wind', {}, x + 4, y + 3, az)
    ruhig()
    E("VSLEBEN.schritt(20); 0")
    ck('in the Vogelblick nothing is moved', E("Object.keys(VSLEBEN.S.maeher).length") == 0 and E("GAME.P.mode") != 'walk')
    E("GG.ansicht('fuss', { x: %s, y: %s }); 0" % (x + 3, y - 4))
    steps(16)
    E("(() => { for (let i = 0; i < 900; i++) VSLEBEN.schritt(0.1); return 0; })()")
    z0 = J("VSLEBEN.S.maeher[%d]" % mm)
    ck('by day the mower is out on the lawn', z0['tut'] in ('maehen', 'wenden') and z0['weg'] > 5, z0)
    ck('… inside the plot, not in the brook', E("(z => GBREGELN.inP([z.x, z.y], GPLAN.site().boundary) && GPLAN.site().brook(z.x, z.y) > 3)(VSLEBEN.S.maeher[%d])" % mm))
    ck('the wind wheel has turned', E("VSLEBEN.TEIL.get(%d).w" % w) > 0.5)
    E("(z => GAME.orbit(%s, 16, 5, [z.x, z.y, 0.3]))(VSLEBEN.S.maeher[%d]); 0" % ((az + 300) % 360, mm))
    lib.shot(pg, OUT, 'maeht')
    E("CLOCK.t = 22 * 60 + 15; 0")
    steps(6)
    lib.settle_light(pg)
    E("GG.ansicht('fuss', { x: %s, y: %s }); 0" % (x + 3, y - 4))
    steps(10)
    E("(() => { for (let i = 0; i < 2500; i++) VSLEBEN.schritt(0.1); return 0; })()")
    ck('at dusk it is home, the garden lamp is on', E("VSLEBEN.S.maeher[%d].tut" % mm) == 'laden' and E("[...VSLEBEN.LAMPE.values()].every(l => l.an && l.hof.visible)"), J("VSLEBEN.S.maeher[%d]" % mm))
    E("GAME.orbit(%s, 14, 6, [%s, %s, 0.5]); 0" % ((az + 290) % 360, x - 9, y))
    lib.shot(pg, OUT, 'nacht')
    E("GBAU.remove(%d); 0" % L[3])
    steps(2)
    ck('a lamp taken away leaves no light behind', E("VSLEBEN.LAMPE.size") == 0)
    # ---- installed by a click in „Versorgung“: every device where an electrician would put it ----
    E("GBAU.state.items.slice().forEach(q => GBAU.remove(q.id)); CLOCK.t = 1440 * 120 + 13 * 60; 0")
    steps(6)
    E("GG.ansicht('vogel'); GGVS.auf(); 0")
    FERTIG = "GGVS.stand.S && GGVS.stand.S.every(s => s.steht || s.plan)"
    pg.wait_for_function(FERTIG, timeout=60000)
    for q in ('werkstatt', 'winter', 'maeher'):
        E("GGVS.einbauen('%s'); 0" % q)
        steps(3)
        pg.wait_for_function(FERTIG, timeout=60000)
    E("GGVS.zu(); 0")
    steps(4)
    alle = J("GBAU.state.items.filter(q => q.typ !== 'leitung')")
    typ = lambda t: [q for q in alle if q['typ'] == t]
    zen, felder, dock = typ('vs-zentrale'), typ('vs-modul'), typ('vs-maeher')
    ck('switchboard, modules and mower are in the draft', len(zen) in (1, 2) and felder and len(dock) == 1, [q['typ'] for q in alle])
    # its back at a real wall, no window, no door behind it: [distance of its back to the wall, metres to the next opening]
    WAND = """(id => { const it = GBAU.state.items.find(q => q.id === id), o = GBKAT.opts(it.typ, it.o), a = ((it.az + 270) %% 360) * Math.PI / 180, f = [Math.sin(a), Math.cos(a)], N = GGVS.graph();
      let best = null; for (const h of N.haus) for (const w of VSPLATZ.waende(h, N.items)) { const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), u = [(w.b[0] - w.a[0]) / l, (w.b[1] - w.a[1]) / l];
        const s = (it.x - w.a[0]) * u[0] + (it.y - w.a[1]) * u[1], t = (it.x - w.a[0]) * w.n[0] + (it.y - w.a[1]) * w.n[1], g = f[0] * w.n[0] + f[1] * w.n[1]; if (Math.abs(g) < 0.999 || s < 0 || s > l) continue;
        const d = Math.abs(t) - o.d / 2, frei = Math.min(9, ...(w.oeff || []).filter(e => e.s < o.h).map(e => Math.max(e.a - s, s - e.b) - o.w / 2)); if (!best || d < best[0]) best = [d, frei, h.id]; } return best; })(%d)"""
    for q in zen:
        w = J(WAND % q['id'])
        ck('the switchboard has a wall at its back, no window behind it', w and w[0] < 0.45 and w[1] > 0, (w, q))
        ck('… outside it stands in its cupboard', q['o'].get('schrank') is True or E("VSTROM.pruefe(GGVS.graph()).every(p => p.lv < 2)"), q['o'])
    w = J(WAND % dock[0]['id'])
    ck('the dock of the mower stands at a wall, not in the middle of the lawn', w and w[0] < 0.3, (w, dock[0]))
    f = J("(d => d && d.r.c)(GBBEST.dinge().find(d => d.key === 'h:feuerstelle'))")
    ck('no module over the fire place', all(q['o'].get('ort') != 'boden' or abs(q['x'] - f[0]) + abs(q['y'] - f[1]) > 2.5 for q in felder), (f, [(q['x'], q['y']) for q in felder]))
    ck('the bungalow has power: the check finds nothing dangerous', J("VSTROM.pruefe(GGVS.graph()).filter(p => p.lv === 2).map(p => p.text)") == [])
    # ---- on foot: open the cupboard, hold the meter to it ----
    z = zen[0]
    a = math.radians(z['az'] + 270)
    vx, vy = z['x'] + math.sin(a) * 1.5, z['y'] + math.cos(a) * 1.5
    prog2 = E("GAME.R.info.programs.length")
    E("GG.ansicht('fuss', { x: %s, y: %s }); 0" % (vx, vy))
    steps(12)
    E("(P => { P.x = %s; P.y = %s; P.yaw = %s; P.pitch = -4; })(GAME.P); 0" % (vx, vy, math.degrees(a) + 180))
    steps(8)
    AKT = "KERN.acts().find(a => a.id === 'vsm:%d')" % z['id']
    ck('its doors are closed, the action button opens them', E(AKT + ".label()") == 'Schrank öffnen' and not E("VSLEBEN.offen(%d)" % z['id']))
    lib.shot(pg, OUT, 'schrank_zu')
    E(AKT + ".run(); 0")
    steps(24)
    ck('open: now one can measure', E("VSLEBEN.offen(%d)" % z['id']) and E(AKT + ".label()").startswith('Messen'), E(AKT + ".label()"))
    W = {}
    for p in ('module', 'sicherung', 'schiene', 'strom', 'dose'):
        E("VSMESSEN.an(%d, '%s'); 0" % (z['id'], p))
        steps(26)
        steps(14)
        W[p] = J("[VSMESSEN.S.sel, VSMESSEN.S.wert]")
        if p in ('schiene', 'strom'):
            lib.page_shot(pg, OUT, 'messen_' + p)
    print('meter', {k: (v[0], v[1] and round(v[1]['zahl'], 1), v[1] and v[1]['einheit']) for k, v in W.items()})
    ck('looking at a point measures there, one after the other', [W[p][0] for p in ('module', 'sicherung', 'schiene', 'strom', 'dose')] == [0, 1, 2, 3, 4], {k: v[0] for k, v in W.items()})
    ck('230 volts at the socket, 0 across the good fuse, the battery between 45 and 54, the modules above it', abs(W['dose'][1]['zahl'] - 230) < 3 and W['sicherung'][1]['zahl'] == 0 and 45 < W['schiene'][1]['zahl'] < 54 and W['module'][1]['zahl'] > W['schiene'][1]['zahl'], W)
    # the current one can see: yellow in from the modules, blue out to the house; in the evening the battery's beads turn round
    FL = "({ F: VSMESSEN.S.fluss, W: VSFLUSS.stand().W.map(w => [w.f, w.zeigt, w.farbe === VSFLUSS.GELB]) })"
    f = J(FL)
    print('current', {k: round(v) for k, v in f['F'].items()})
    ck('beads run where current flows, and only there', all(z == (abs(f['F'][k]) >= 3) for k, z, g in f['W']) and any(k == 'pv' and z and g for k, z, g in f['W']) and any(k == 'wr' and z and not g for k, z, g in f['W']), f)
    a0 = J("VSFLUSS.stand().W.find(w => w.f === 'wr').x")
    steps(2)
    ck('… they move', J("VSFLUSS.stand().W.find(w => w.f === 'wr').x") != a0)
    E("CLOCK.t = 1440 * 120 + 21 * 60 + 50; 0")
    steps(20)
    f = J(FL)
    ck('… in the evening none from the sun, blue ones out of the battery', f['F']['pv'] < 3 and f['F']['akku'] < -3 and all(z == (k in ('akku', 'wr', 'ac')) and not (z and g) for k, z, g in f['W']), f)
    lib.page_shot(pg, OUT, 'messen_abend')
    E("CLOCK.t = 1440 * 120 + 13 * 60; 0")
    steps(8)
    ck('the planner steps aside meanwhile', J("['ggtop', 'gghebel'].every(i => { const e = document.getElementById(i); return !e || !e.offsetParent; })"))
    ck('the display of the inverter shows its charge', J("[...VSMESSEN.ANZ.values()].some(a => a.m.visible && /^\\d+,/.test(a.war))"))
    E("PLAY.stand(true); 0")
    steps(12)
    ck('put away: nothing is left over the picture', E("VSMESSEN.S.id === 0 && document.getElementById('vsmess').hidden && !document.body.dataset.vsmess && VSFLUSS.stand() === null"))
    ck('no shader program beyond one for the displays', E("GAME.R.info.programs.length") <= prog2 + 2, (prog2, E("GAME.R.info.programs.length")))
    # ---- „Was darf es kosten?“: a level, how far it reaches, what if …, built in with one click ----
    E("GBAU.state.items.slice().forEach(q => GBAU.remove(q.id)); CLOCK.t = 750; GG.ansicht('vogel'); GGVS.auf(); 0")
    steps(4)
    pg.wait_for_function(FERTIG, timeout=60000)

    def klick(sel, i=0):
        E("(L => L[%d] && L[%d].click())(document.querySelectorAll('#ggvs [data-vst=strom]%s')); 0" % (i, i, sel))
        steps(3)

    klick('[data-sb=auf]')
    n = E("document.querySelectorAll('#ggvs [data-vst=strom][data-sb=stufe]').length")
    klick('[data-sb=stufe]', 2)
    klick('[data-sb=wenn]')
    T = "document.querySelector('#ggvs .gg-wb.strom')"
    ck('four levels, twelve months, six cases', n == 4 and E(T + ".querySelectorAll('.vs-bm i').length") == 12 and E(T + ".querySelectorAll('.vs-sb-f li').length") == 6, n)
    ck('the third level: power all year, and the honest comparison with the grid', E("/reicht der Strom das ganze Jahr/.test(%s.innerText) && /Netzbetreiber/.test(%s.innerText)" % (T, T)))
    lib.page_shot(pg, OUT, 'kosten')
    klick('[data-sb=ein]')
    pg.wait_for_function(FERTIG, timeout=60000)
    steps(4)
    alle = J("GBAU.state.items")
    zahl = lambda t: sum(q['typ'] == t for q in alle)
    ck('built in: switchboard, two fields of modules, four lamps, their cables', zahl('vs-zentrale') == 1 and zahl('vs-modul') == 2 and zahl('vs-licht') == 4 and zahl('leitung') >= 9, [(t, zahl(t)) for t in ('vs-zentrale', 'vs-modul', 'vs-licht', 'leitung')])
    ck('… the core agrees: enough in every month, nothing dangerous', J("GGVS.stand.J.monat.every(m => m.strom.deckung > 0.93)") and J("VSTROM.pruefe(GGVS.graph()).filter(p => p.lv === 2).map(p => p.text)") == [], J("[GGVS.stand.J.monat.map(m => Math.round(m.strom.deckung * 100)), VSTROM.pruefe(GGVS.graph()).filter(p => p.lv === 2).map(p => p.text)]"))
    ck('… it says that everything stands', E("/steht alles schon im Entwurf/.test(%s.innerText)" % T))
    ck('… the lamps stand along the path', J("GBAU.state.items.filter(q => q.typ === 'vs-licht').every(q => Math.min(...GPLAN.site().paths.map(p => { const P = p.pts || p; return Math.min(...P.slice(1).map((e, i) => GBFORM.fuss([q.x, q.y], P[i], e).d)); })) < 1.4)"))
    E("GAME.orbit(225, 34, 24, [5, 9, 0.5]); 0")
    steps(4)
    lib.shot(pg, OUT, 'anlage')
    E("GGVS.zu(); 0")
    st = J("GB3D.S || {}")
    print('GB3D', st, 'calls', E("GAME.R.info.render.calls"), 'programs', prog0, prog1, E("GAME.R.info.programs.length"))
    ck.errors(errs)
ck.done()

# natur-strom: the power of the garden as „Versorgung“ builds it in with one click, today (phase 0) at its real place: the switchboard has a real wall at its back
# (or stands in its cupboard outside), the mower's dock too, no module over the fire place, the check finds nothing dangerous. On foot the cupboard opens, a
# meter held to its points shows what is there, beads show the current: yellow from the sun, blue into the house, turned round in the evening. „Was darf es
# kosten?“: a level, twelve months, six cases, built in with one click. Pictures in out/natur_strom_anlage/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve natur_strom_anlage
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_strom_anlage')
ck = lib.Checks('natur_strom_anlage')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1120, 640, errs, tier=os.environ.get('TIER', 'schnell'))  # (small: the picture of a night with all lamps needs its memory)
    lib.boot(pg, port, '?gg=1&lage=echt&bauphase=0')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))
    E("KERN.scenario('gartenbau').run(); 0")

    def steps(n=4):
        for _ in range(n):
            E("GAME.step(0.05)")
        for _ in range(2):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    steps(8)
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
    # what grows at the foot of the wall was pulled where the cupboard stands: no leaf in it, and it comes back when the cupboard goes (vs/vs_strom_saum.js)
    pg.wait_for_function("VSSAUM.S.ms >= 0 && !VSSAUM.wartet", timeout=20000)
    E("VSSAUM.neu(); 0")
    SAUM = "VSSAUM.S.weg"
    n0 = E(SAUM)
    w = J(WAND % dock[0]['id'])
    ck('the dock of the mower stands at a wall, not in the middle of the lawn', w and w[0] < 0.3, (w, dock[0]))
    f = J("(d => d && d.r.c)(GBBEST.dinge().find(d => d.key === 'h:feuerstelle'))")
    ck('no module over the fire place', all(q['o'].get('ort') != 'boden' or abs(q['x'] - f[0]) + abs(q['y'] - f[1]) > 2.5 for q in felder), (f, [(q['x'], q['y']) for q in felder]))
    ck('the bungalow has power: the check finds nothing dangerous', J("VSTROM.pruefe(GGVS.graph()).filter(p => p.lv === 2).map(p => p.text)") == [])
    # ---- on foot: open the cupboard, hold the meter to it ----
    z = zen[0]
    a = math.radians(z['az'] + 270)
    vx, vy = z['x'] + math.sin(a) * 1.5, z['y'] + math.cos(a) * 1.5
    prog2 = lib.progs_liste(pg)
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
    neu = lib.progs_neu(prog2, lib.progs_liste(pg))
    # (stones and plants of the brook bring theirs, named, when one first walks: ufer:…)
    ck('two shader programs at most: the displays, the beads', len([n for n in neu if n.startswith(('?', 'vs'))]) <= 2, [n[:60] for n in neu])
    # ---- „Was darf es kosten?“: a level, how far it reaches, what if …, built in with one click ----
    E("GBAU.state.items.slice().forEach(q => GBAU.remove(q.id)); CLOCK.t = 750; GG.ansicht('vogel'); GGVS.auf(); VSSAUM.neu(); 0")
    steps(4)
    ck('nettles at the wall made room for the cupboard and are back without it', E(SAUM) == 0 and (n0 > 0 or not any(q['o'].get('schrank') and q['x'] < 4 for q in zen)), (n0, E(SAUM), zen))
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
    # ---- at night the lamps along the path light up what stands round them, they obey the switch for all lights, and one taken away leaves no light behind ----
    E("CLOCK.t = 22 * 60 + 15; 0")
    steps(6)
    lib.settle_light(pg)
    steps(40)
    LI = "[...VSLEBEN.LAMPE.values()].map(l => l.an && l.licht && GGABEND.L.get(l.rec.key).an)"
    ck('at night the four lamps burn and light the path', J(LI) == [True] * 4, J(LI))
    E("GAME.orbit(215, 20, 11, [6, 8, 0.5]); 0")
    steps(20)
    lib.shot(pg, OUT, 'nacht')
    E("GGABEND.alle(false); 0")
    steps(50)
    aus = J("[...VSLEBEN.LAMPE.values()].map(l => l.an)")
    E("GGABEND.alle(null); GBAU.state.items.filter(q => q.typ === 'vs-licht').forEach(q => GBAU.remove(q.id)); 0")
    steps(6)
    ck('… off with the switch, and gone with the lamp', aus == [False] * 4 and E("VSLEBEN.LAMPE.size === 0 && ![...GGABEND.L.keys()].some(k => /^vslicht/.test(k))"), aus)
    ck.errors(errs)
ck.done()

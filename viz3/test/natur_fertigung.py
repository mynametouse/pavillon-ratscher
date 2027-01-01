# natur-fertigung (23.12.2026): end-grain boards as automatically as it goes, at the garden's real place, today's garden (?gg&lage=echt&modus=garten&bauphase=0).
# Falko: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden. Dafür gibt es ja diese eine Fräse …“ Pictures: out/natur_fertigung/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9241 --serve natur_fertigung:fraese
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_fertigung')
ck = lib.Checks('natur_fertigung')
T0 = time.time()
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='mittel'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5, dt=0.05):
        for _ in range(n): E(f'GAME.step({dt})')
    def warte(sec=0.4, n=6): time.sleep(sec); steps(n)
    def bild(name): lib.shot(pg, OUT, name); print('shot', name, round(time.time() - T0), 's', flush=True)
    def seite(name): lib.page_shot(pg, OUT, name)
    def klick(sel):
        """a real click; where the machine is too slow for one, a click by script (said)"""
        try: pg.click(sel, timeout=120000)
        except Exception as ex: print('note click by script', sel, repr(ex)[:900], flush=True); E(f"document.querySelector({json.dumps(sel)}).click()")
        steps(2)
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
    E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 14 * 60; DN.update(true); 0")
    steps(6); lib.settle_light(pg)
    print(J("({ tier: GAME.RENDER.tier, on: GG.on, n: GBAU.state.items.length })"), round(time.time() - T0), 's', flush=True)
    def teil(name, f, immer=True):
        if name not in NUR if NUR else not immer: return
        n0 = len(errs); print('---', name, round(time.time() - T0), 's', flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))

    # ---- the router at work ----
    def zu(sid, u=0.5, n=14, tempo=1, dt=0.05):
        """to a share of a step, then a little of real running, so that chips fly and the camera is there"""
        E(f"(() => {{ const s = GGFRAESE.S.prog.schritte.find(q => q.id === {json.dumps(sid)}); GGFRAESE.springe(s.t0 + s.t * {u}); GGFRAESE.tempo({tempo}); GGFRAESE.lauf(true); }})()"); steps(n, dt)
    def oeffne():
        if E("!!(window.GGFBLOCK && GGFBLOCK.S.an)"): E("GGFBLOCK.zu(); 0"); warte(0.8, 8) # (a film that still runs is put away first: over it there is no menu)
        # (V52: the sheet is „Alle Zahlen“ in the area „Werkstatt“; the way there, over the bar and the page „Kaufen, bauen“: natur_werk)
        if not J("GGFERTIGUNG.zustand().an"): E("GGFERTIGUNG.zeige(true); 0"); steps(2); warte(0.3, 4)
    def fertig(n=4):
        """V42: „Die Werkstatt wird aufgebaut …“ a piece at a time; here all of it at once"""
        E("GGFBLOCK.S.an && GGFBLOCK.fertig(); 0"); steps(n)
    def film(n=10): klick('#ggfertigung [data-akt="block"]'); warte(1.2, n); fertig()
    def fraese():
        p0 = E("GAME.R.info.programs.length"); n0 = J("GBAU.state.items.length")
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        oeffne(); ck('the sheet with all the numbers opens', J("GGFERTIGUNG.zustand().an") and E("document.getElementById('ggfertigung').getClientRects().length > 0")); seite('blatt')
        # (V29, Falko, 24.12.2026: it stands where it was put; if it is not set up yet one reads so)
        n0 = J("GBAU.state.items.length"); a = E("GGFERTIGUNG.fraese() === false && !GGFRAESE.S.an"); t = E("document.body.innerText"); ck('no router yet: it says so, nothing appears by itself', a and J("GBAU.state.items.length") == n0 and 'Die Fräse steht noch nicht im Garten' in t, str(a))
        klick('#ggfertigung [data-akt="stelle"]'); warte(0.8, 8)
        z = J("({ an: GGFRAESE.S.an, typ: (GBAU.state.items.find(q => q.typ === 'fert-fraese') || {}).typ, bau: GGFRAESE.S.msBau, t: GGFRAESE.S.prog.t, s: GGFRAESE.S.prog.schritte.map(s => s.id) })"); print('     ', json.dumps(z), flush=True)
        ck('the router stands in the draft and comes alive', z['an'] and z['typ'] == 'fert-fraese', json.dumps(z))
        ck('its day begins with the reference run, it trims the sides itself', z['s'][0] == 'start' and 'eingeben' in z['s'] and [s for s in z['s'] if s.startswith('kontur')] == ['kontur-A', 'kontur-B'], json.dumps(z['s']))
        eng = J("WPLATZ.pruefe('g:' + GGFRAESE.S.id).map(w => w.text)"); ck('it stands free: nothing in the way, nothing overlapped', eng == [], json.dumps(eng)[:300])
        weg = J("['ggtop', 'ggbib', 'ggeig', 'ggwerk', 'gghebel'].filter(i => { const e = document.getElementById(i); return e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; })"); ck('nothing else stands over the picture', weg == [], json.dumps(weg))
        wort = lambda: J("[...document.querySelectorAll('#ggfraese .ggf-was > *')].map(e => e.textContent)")
        wo = lambda: J("(w => ({ x: w.x, y: w.y, n: w.n, z: w.z, wz: w.wz, absaug: w.absaug, rpm: Math.round(w.rpm), blick: GGFRAESE.S.blick }))(GGFRAESE.wo)")
        for _ in range(60):
            if E("GGFRAESE.netz.bild.fertig"): break
            steps(2)
        zu('start', 0.3, 10); seite('referenzfahrt')
        zu('einlegen', 0.3, 30); seite('einlegen_mensch'); E("GGFRAESE.kamera('augen'); 0"); zu('einlegen', 0.3, 12); seite('einlegen_1'); steps(10); seite('einlegen'); ck('one’s own hands carry the blank, the strip says where to', E("!!(window.GGERNTEHAND && GGERNTEHAND.S.an)") and 'Anschlag' in ' '.join(wort()), json.dumps(wort(), ensure_ascii=False))
        zu('spannen-A', 0.2, 16); seite('spannen'); a = E("GGFHAND.S.was"); zu('spannen-A', 0.66, 16); seite('spannen_hinten'); zu('eingeben', 0.5, 16); seite('eingeben'); ck('a hand turns the key in the clamps, a hand types', a == 'drehen' and E("GGFHAND.S.was") == 'tippen', json.dumps([a, E("GGFHAND.S.was")])); E("GGFRAESE.kamera('auto'); 0"); w = wort(); ck('the measures to type in stand there', 'Länge 500, Breite 306' in w[1] and 'Dicke 38' in w[1], json.dumps(w, ensure_ascii=False))
        h0 = J("GGFRAESE.S.feld.hoehe('A', 60, 0)"); zu('planen-A', 0.3, 26); seite('planen'); s = J("({ t: GGFRAESE.S.t, weg: GGFRAESE.S.feld.weg, da: GGFRAESE.SP.da, liegt: GGFRAESE.SP.z.reduce((n, v) => n + (v === 2), 0), ms: +GGFRAESE.S.ms.toFixed(1), max: +GGFRAESE.S.msMax.toFixed(1), blick: GGFRAESE.S.blick, licht: KERN.lights.status().find(l => l.id === 'fert-fraese') })"); print('     ', json.dumps(s), flush=True)
        h = J("[GGFRAESE.S.feld.hoehe('A', 60, -130), GGFRAESE.S.feld.hoehe('A', 60, 130)]"); ck('the cutter really takes the wood: planed on one side, still rough on the other', h[1] < 37.02 < h[0] and s['weg'] > 20000, json.dumps([h0, h, s])); mx = max([s['da']] + [(steps(1), E('GGFRAESE.SP.da'))[1] for _ in range(16)]); ck('chips whirl to the hose', mx > 3, json.dumps([mx, s])); bild('planen_nah')
        q = wo(); ck('the shoe of the extraction floats on the wood, the motor turns', abs(q['absaug'] - 0.038) < 0.002 and q['rpm'] == 14000 and q['blick'] == 'nah', json.dumps(q))
        ck('lamps of the store light it', (s['licht'] or {}).get('has', 0) > 0, json.dumps(s['licht']))
        zu('wechsel-kehl', 0.3, 12); seite('wechsel'); q = wo(); ck('a change of tools: the motor stands, the shoe is lifted, one looks at the magazine', q['rpm'] < 5 and q['absaug'] > q['n'] - 0.84 + 0.045 and q['blick'] == 'rechen', json.dumps(q)); bild('wechsel_nah')
        zu('wechsel-kehl', 0.47, 12); seite('wechsel_greift'); zu('wechsel-kehl', 0.84, 12); seite('laengensensor'); q = wo(); ck('its length is felt at the sensor', abs(q['x'] + 0.235) < 0.001 and q['wz'] == 'kehl', json.dumps(q))
        zu('rille', 0.45, 24); seite('rille'); g = J("GGFRAESE.S.feld.hoehe('A', 0, 150 - GGFRAESE.S.B.ra)"); print('      groove', g, flush=True)
        zu('kante-A', 0.6, 24); seite('kante'); zu('loesen-A', 0.5, 10); seite('loesen')
        zu('wenden', 0.42, 14); seite('wenden'); zu('planen-B', 0.3, 22); seite('planen_unten'); zu('schweizer', 0.4, 30); zu('schweizer', 0.62, 30); seite('schweizer'); bild('schweizer_nah')
        s = J("({ da: GGFRAESE.SP.da, liegt: GGFRAESE.SP.z.reduce((n, v) => n + (v === 2), 0) })"); ck('at the edge, where the bristles hang half in the air, a few chips slip out and lie', s['liegt'] > 0, json.dumps(s))
        E("GGFRAESE.kamera('schnitt'); 0"); zu('planen-B', 0.7, 34); seite('schnitt_planen'); zu('schweizer', 0.4, 34); seite('schnitt_kante'); ck('right at the cutter: the shoe and its hose are taken away for it', J("GGFRAESE.S.blick") == 'schnitt' and not E("GGFRAESE.rig.absaug.visible"), str(J("GGFRAESE.S.blick")))
        E("GGFRAESE.kamera('ganz'); 0"); steps(50); seite('ganz'); ck('… and back again', E("GGFRAESE.rig.absaug.visible")); ck('the whole machine: nothing stands between', J("GGFRAESE.S.verdeckt") == 0, str(J("GGFRAESE.S.verdeckt"))); E("GGFRAESE.kamera('auto'); 0")
        E("GGFRAESE.springe(GGFRAESE.S.prog.t - 0.2); GGFRAESE.tempo(10); GGFRAESE.lauf(true); 0"); steps(62); seite('fertig')
        F = J("({ fertig: GGFRAESE.S.fertig, t: GGFRAESE.S.prog.t / 60, mitte: GGFRAESE.S.feld.hoehe('B', 0, 0), rille: GGFRAESE.S.feld.T - GGFRAESE.S.feld.hoehe('A', 0, 150 - GGFRAESE.S.B.ra), kante: GGFRAESE.S.B.h - GGFRAESE.S.feld.hoehe('B', 0, 149.5), h: GGFRAESE.S.B.h })"); print('     ', json.dumps(F), flush=True)
        ck('the finished board has its measures: thickness, groove, bevel', F['fertig'] and abs(F['mitte'] - F['h']) < 0.05 and 4.6 < F['rille'] < 5.4 and F['kante'] > 11, json.dumps(F)); ck('it takes as long as such a machine needs: 20 to 45 minutes', 20 < F['t'] < 45, str(F['t']))
        k = J("(document.querySelector('#ggfraese .ggf-schluss') || {}).innerText"); ck('the numbers stand under it, the days too', bool(k) and 'Maschine' in k and 'Tage warten' in k, str(k)); steps(120); seite('fertig_kante')
        p1 = E("GAME.R.info.programs.length"); print('      programs', p0, p1, flush=True); ck('hardly any new shader programs', p1 - p0 <= 8, json.dumps([p0, p1]))
        pg.keyboard.press('Escape'); steps(4); warte(0.4, 4); ck('Esc closes it, the machine stands there still', not J("GGFRAESE.S.an") and E("(() => { const L = GB3D.LIVE.get(GBAU.state.items.find(q => q.typ === 'fert-fraese').id); let v = 0; L.group.traverse(m => { if (m.isMesh && m.visible) v++; }); return v; })()") >= 3, '')
        E("(() => { const q = GBAU.state.items.find(q => q.typ === 'fert-fraese'); GG.schau(q.x, q.y, KERN.ground(q.x, q.y) + 0.7, 8, 24, (q.az - 90 + 26 + 360) % 360); })()"); steps(14); warte(0.4, 6); seite('steht_da'); ck('the finished board lies on the table beside it', E("!!GGFRAESE.liegt && !!GGFRAESE.liegt.parent && GGFRAESE.liegt.children.length === 2"))
        # the other way to its measures: the probe out of the magazine
        E("GGFRAESE.zeig(GBAU.state.items.find(q => q.typ === 'fert-fraese').id, { B: GGFKETTE.Z.B, mass: 'taster' }); 0"); warte(0.4, 6); zu('tasten', 0.3, 14); seite('taster'); w = wort(); q = wo(); ck('the probe feels the edges, its motor stands', q['wz'] == 'taster' and q['rpm'] == 0 and 'Kugel' in w[1], json.dumps([w, q], ensure_ascii=False)); pg.keyboard.press('Escape'); steps(4); warte(0.4, 4)
        ck('taken back in one step', E("GG.verlauf.zurueck(), GBAU.state.items.length") == n0, '')

    # ---- V28: from the glued panels to the smoked board: block, sawmill, router, box, oil ----
    # V39: which way a step goes – the film's own pictures of today, or a scene of its own
    def wahl(*L):
        for q in L: E('GGFKETTE.waehle(%s, %s); 0' % tuple(json.dumps(v) for v in q.split(':')))
    AUGEN = "GGFBLOCK.S.kam = 'augen'; 0"; FOLGT = "GGFBLOCK.S.kam = 'auto'; 0"

    # (three parts that run side by side: gluing and sawing; where it waits, the router, box and oil; shops, long panels, a full garden)
    def block(nur=''):
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        n0 = J("GBAU.state.items.length"); p0 = E("GAME.R.info.programs.length")
        E("Object.assign(GGFKETTE.Z.B, { l: 398, b: 250, h: 30, holz: 'raeucher' }); GGFKETTE.merke(); 0")
        E("for (const q of GBAU.state.items.filter(q => q.typ === 'fert-fraese')) GBAU.remove(q.id); 0"); n0 = J("GBAU.state.items.length")
        oeffne(); klick('#ggfertigung [data-stufe="halb"]'); w = J("[...document.querySelectorAll('#ggfertigung .ff-preise tr.an b, #ggfertigung .ff-wahl button.on')].map(b => b.textContent)"); ck('above the button: which wood, what is on top of it, which size', w == ['geräuchert', 'Saftrille', 'Schweizer Kante', 'Mittel'], json.dumps(w, ensure_ascii=False)); seite('block_blatt'); wahl('leimen:rahmen', 'saegen:klotz', 'raeuchern:kiste', 'oelen:lappen'); film(10)
        z = J("({ an: GGFBLOCK.S.an, ort: GGFBLOCK.S.ort, bau: GGFBLOCK.S.msBau, n: GGFBLOCK.S.A.schritte.length, P: GGFBLOCK.S.A.P })"); print('     ', json.dumps(z), flush=True)
        m = J("(() => { const E = WPLATZ.eintrag('h:ws-saege'), G = GGFBLOCK.rig.G.position; return [E.x - G.x, E.y + G.z, E.o.bau, E.w, WORKS.stk.get('saege').g.visible]; })()"); ck('one click: it plays at the mill where it stands in the workshop, the small one on its stones; nothing of it in the draft', z['an'] and z['ort']['key'] == 'h:ws-saege' and abs(m[0]) < 0.01 and abs(m[1]) < 0.01 and m[2:] == ['klein', 1.5, False] and J("GBAU.state.items.length") == n0, json.dumps([z, m])); ck('fourteen panels, twenty-two blanks of 3.3 cm in three goes', z['P']['platten'] == 14 and [z['P']['n'], z['P']['n1'], z['P']['n2'], z['P']['dicke'], z['P']['rest']] == [22, 10, 20, 33, 20], json.dumps(z['P']))
        h = J("(() => { const H = GGFBLOCK.S.halle, z = GGFHALLE.zahl(H); return [GGFBLOCK.wo.s.id, H.plan.L.map(e => e.id).filter(id => !H.da.has(id) && id !== 'fraese'), z.bilder, z.netze, z.dreiecke, Math.round(GGFBLOCK.S.msHalle), H.plan.L.length, H.plan.m2, GGFBLOCK.S.A.schritte.filter(s => s.fahrt).length]; })()"); print('      the workshop', json.dumps(h), flush=True); ck('V42: it begins with a look over the whole workshop: something stands at every place, in few nets', h[0] == 'ueberblick' and h[1] == [] and h[3] <= 60 and h[6] >= 7, json.dumps(h)); E("GGFBLOCK.springe(1.5); GGFBLOCK.lauf(false); 0"); steps(6); seite('block_ueberblick')
        weg = J("['ggtop', 'ggbib', 'ggeig', 'ggwerk', 'ggfertigung'].filter(i => { const e = document.getElementById(i); return e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; })"); ck('nothing else stands over the picture', weg == [], json.dumps(weg))
        q = J("(e => [e.scrollWidth, e.clientWidth])(document.querySelector('#ggfblock .ggf-leiste'))"); ck('the strip fits', q[0] <= q[1], json.dumps(q))
        def an(sid, u, n=26, name=None):
            E(f"(() => {{ const s = GGFBLOCK.S.A.schritte.find(q => q.id === {json.dumps(sid)}); GGFBLOCK.springe(s.t0 + s.d * {u}); GGFBLOCK.lauf(false); }})()"); steps(n); seite('block_' + (name or sid))
        for _ in range(80):
            if E("GGFBLOCK.rig.hirn.fertig && GGFBLOCK.rig.dunkel.fertig && !!GGFBLOCK.rig.langDa"): break
            steps(2)
        fig = E("!!(window.AVATAR && AVATAR.ready)"); hd = lambda was: not fig or (lambda q: q[0] == was and q[1] > 0.99)(J("[GGFHAND.S.was, GGFHAND.S.da]"))
        E("""window.PRE = (v, i) => { const m = v.G.children[0], M = GGFBLOCK.rig.G.matrix.clone(); m.getMatrixAt(i, M); const e = M.elements; return [+e[12].toFixed(4), +(-e[14]).toFixed(4), +e[13].toFixed(4), +Math.hypot(e[0], e[1], e[2]).toFixed(3)]; }; 0""")
        karte = lambda: J("(() => { const e = document.querySelector('#ggfblock .ggf-druck'), r = e.getBoundingClientRect(), l = document.querySelector('#ggfblock .ggf-leiste').getBoundingClientRect(); return { zu: e.hidden, wert: (e.querySelector('strong') || {}).textContent, fest: e.querySelectorAll('i.fest').length, frei: r.bottom < l.top && r.right <= innerWidth && r.top > 0, breit: e.scrollWidth <= e.clientWidth, text: e.innerText }; })()")
        for _ in range(240):
            if not fig or E("GGFZWEI.da()"): break
            steps(1); time.sleep(0.25)
        zwei = E("GGFZWEI.da()"); LAGE = "GGFZWEI.WER.map(w => { const f = GGHAND.figur(w); return [f.g.visible, +(f.mess.hand || 0).toFixed(3), Math.round(f.mess.gelenk || 0)]; })"
        if not zwei: print('note: the two are not loaded', flush=True)
        def zu_zweit(sid, u, name, n=16):
            an(sid, u, n, name)
            if zwei: a = J(LAGE); ck(f'two carry it ({name}): four hands on its edges, none of one’s own', all(q[0] and q[1] < 0.07 and q[2] < 50 for q in a) and not E("GGFHAND.S.da"), json.dumps(a))
        def zwingen(sid, name):
            an(sid, 0.55, 16, name)
            if zwei: a = J(LAGE); ck(f'one holds it, one is on his knees at the end of the rails, a handle in either hand ({name})', all(q[0] and q[1] < 0.02 for q in a) and a[0][2] < 60, json.dumps(a))
            an(sid, 1.0, 20, name + '_fest')
            if zwei: a = J(LAGE); ck('the saw stands before the block, one of them at its bar, the other waits behind the rails', a[0][0] and a[1][0] and a[0][1] < 0.03 and E("GGFBLOCK.rig.kopf.position.x") > 0.2, json.dumps(a))
        FUSS = "+(GGFBLOCK.rig.block.position.y).toFixed(3)"; BAND = "+(GGFBLOCK.rig.einheit.position.y).toFixed(3)"
        if nur in ('', 'a'):
            E(AUGEN); an('leim-1', 0.2, name='leim'); ck('one’s own hand holds the roller', hd('greifen'), str(J("[GGFHAND.S.was, GGFHAND.S.da]"))); an('leim-2', 0.85, 22, 'platte_drauf'); ck('both hands lay the panel down', hd('tragen'), str(J("[GGFHAND.S.was, GGFHAND.S.da]"))); E(FOLGT); an('leim-1', 0.3, 40, 'leim_zu_zweit'); a = J(LAGE); ck('V39: seen from outside one rolls the glue, the other has the next panel', not zwei or all(q[0] and q[1] < 0.07 for q in a) and not E("GGFHAND.S.da"), json.dumps(a)); an('auflegen', 0.45); an('auflegen', 1.0, name='auflegen_liegt'); an('ausrichten', 0.3); an('ausrichten', 1.0, name='ausrichten_fest')
            # V29a: the press (Falko, 24.12., 11:30: „gut aneinander gepresst … auf der Fläche gut verteilt … mit möglichst einfachen, aber effizienten Mitteln“)
            k = J("(() => { const r = GGFBLOCK.rig.pr, l = i => PRE(r.leisten, i), M = FPRESSE.M; return { L: [l(0), l(1)], K: [0, 1].map(i => PRE(r.keil, i)), anschlag: r.anschlag.visible, auf: r.auflage, w: r.P.w / 2000, x: M.x[3], y: M.y }; })()"); ck('nothing can slide on the wet glue: the fixed corner behind, two battens in front, each wedged against its rod, before the pressure comes on', k['anschlag'] and all(abs(q[2] - k['auf']) < 1e-3 and abs(q[1] - k['w']) < 0.002 and q[3] > 0.9 for q in k['L']) and all(k['w'] < q[1] < k['y'] and q[3] > 0.9 for q in k['K']), json.dumps(k))
            k = J("(() => { const r = GGFBLOCK.rig.pr, M = FPRESSE.M; return { oben: r.oben, platte: r.platteO.position.y, holz: [0, 1].map(i => PRE(r.laengsO, i)), balken: [0, 1, 2, 3, 4].map(i => PRE(r.balkenO, i)), stangen: Array.from({ length: 10 }, (_, i) => PRE(r.stangen, i)), M, w: r.P.w / 1000 }; })()"); M = k['M']; xt = k['balken'][0][0]
            ck('plate, two timbers down its length, five beams across them, ten rods in their slots: each lies on the one below', abs(k['platte'] - k['oben']) < 1e-3 and all(abs(abs(h[1]) - k['w'] * M['q']) < 1e-3 and abs(h[2] - k['oben'] - M['platte']) < 1e-3 for h in k['holz']) and all(abs(b[0] - xt - x) < 1e-3 and abs(b[2] - k['oben'] - M['platte'] - M['laengs'][1]) < 1e-3 for b, x in zip(k['balken'], M['x'])) and all(abs(abs(q[1]) - M['y']) < 1e-3 and q[3] > 0.9 for q in k['stangen']), json.dumps(k))
            E(AUGEN); an('pressen', 0.12, 20); ck('the first nut one draws tight oneself, the hand on the key', hd('greifen') and E("GGFBLOCK.rig.pr.keys[0].visible"), str(J("[GGFHAND.S.was, GGFHAND.S.da]"))); E(FOLGT)
            an('pressen', 0.6, name='pressen_halb'); a = karte(); an('pressen', 1.0, name='pressen_fest'); b = karte(); ck('nut after nut from the middle outwards the joints get their pressure: 0,43 N/mm², all ten nuts tight, 40 Nm', not a['zu'] and 0 < a['fest'] < 10 and a['wert'] < b['wert'] == '0,43' and b['fest'] == 10 and '40 Newtonmeter' in b['text'] and b['frei'] and b['breit'], json.dumps([a, b], ensure_ascii=False))
            an('trocknen', 0.5); an('loesen', 0.55); an('loesen', 1.0, name='loesen_ab'); k = J("(() => { const r = GGFBLOCK.rig.pr; return { stangen: Array.from({ length: 10 }, (_, i) => PRE(r.stangen, i)[3]), balken: [0, 4].map(i => PRE(r.balkenO, i)[2]), platte: r.platteO.position.y, karte: document.querySelector('#ggfblock .ggf-druck').hidden }; })()"); ck('the press is off: rods away, beams, timbers and plate on their pile, nothing over the block', max(k['stangen']) < 0.01 and all(abs(z - 0.09) < 1e-3 for z in k['balken']) and abs(k['platte'] - 0.29) < 1e-3 and k['karte'], json.dumps(k))
            # V28c, V29: two let the block down between the rails, pull it to the strut with two clamps; later out with the rest, a board, back onto it
            an('heben', 0.2, 16, 'heben_rollt'); zu_zweit('heben', 0.38, 'heben'); zu_zweit('heben', 0.55, 'heben_gehen'); zu_zweit('heben', 0.8, 'heben_kippen'); zu_zweit('heben', 0.985, 'heben_steht'); ck('it stands on the ground between the rails, the blade above it as high as it goes', E(FUSS) < 0.005 and E(BAND) == 0.791, str([E(FUSS), E(BAND)]))
            zwingen('spannen', 'spannen')
            an('gerade', 0.45); an('scheibe-1', 0.42)
            if zwei: a = J(LAGE); ck('V32: one pushes it through, both hands on the bar', a[0][0] and a[1][0] and a[0][1] < 0.03 and not E("GGFHAND.S.da"), json.dumps(a))
            a = J("(() => { const K = GGFBLOCK.rig.H.agg; return [K.key.replace(/[-0-9].*/, ''), K.kabel.visible, K.stecker.map(g => g.visible), GGFBLOCK.rig.H.sl.m.visible]; })()"); ck('V34: the band mill hangs on the generator with its blue plug', a == ['block', True, [False, True], True], json.dumps(a))
            an('scheibe-1', 0.84, 24, 'scheibe_nehmen')
            if zwei: a = J(LAGE); ck('the other bends over the blank and has it in his hands', a[1][0] and a[1][1] < 0.03 and a[1][2] < 85 and not E("GGFHAND.S.da"), json.dumps(a))
            an('scheibe-1', 0.93, 24, 'scheibe_ab')
            if zwei: a = J(LAGE); ck('… and lays it on the pile', a[1][0] and a[1][1] < 0.05, json.dumps(a))
            an('scheibe-6', 0.2, 16, 'scheibe_schnell'); k = J("(() => { const r = GGFBLOCK.rig; return [r.scheibe.userData.h.visible, r.scheibe2.userData.h.visible, r.stapel.G.children[0].count]; })()"); ck('in the quick cuts the one before is still on its way when the next begins', k == [True, True, 4], json.dumps(k)); an('scheibe-10', 0.45); an('tief', 0.3); t0 = E(BAND); an('tief', 1.0, 10, 'tief_hoch'); ck('lower than 5 cm over the rails it does not go; up again', t0 == 0.44 and E(BAND) == 0.791, str([t0, E(BAND)]))
            zu_zweit('ausheben', 0.36, 'ausheben'); zu_zweit('ausheben', 0.68, 'ausheben_gehen'); an('brett', 0.3); an('brett', 1.0, 10, 'brett_liegt'); y = E("+(GGFBLOCK.rig.unterlage.position.y).toFixed(3)"); ck('the board lies on the inner legs of the rails', y == 0.336, str(y))
            zu_zweit('drauf', 0.45, 'drauf'); zu_zweit('drauf', 0.97, 'drauf_steht'); ck('the rest stands on the board', E(FUSS) == 0.354, str(E(FUSS))); zwingen('wieder', 'wieder')
            an('scheibe-11', 0.4); an('scheibe-20', 0.5)
            # V29b: what is left goes onto a wooden block and once more under the blade
            an('klotz', 0.5); an('klotz', 0.99, 12, 'klotz_drauf'); k = J("[+(GGFBLOCK.rig.block.position.y).toFixed(3), +(GGFBLOCK.rig.klotz.position.y).toFixed(3), GGFBLOCK.rig.klotz.visible, GGFBLOCK.rig.ganz.userData.mm]"); ck('the last nine centimetres stand on a wooden block of ten', k == [0.454, 0.354, True, 90], json.dumps(k)); an('scheibe-22', 0.5); an('stapel', 0.5)
            f = J("GGFBLOCK.S.A.schritte.filter(s => s.fahrt).map(s => [s.id, s.fahrt.a, s.fahrt.b, s.fahrt.was, s.fahrt.n, s.d])"); ck('V42: from place to place somebody brings the wood, never longer than seven seconds', len(f) >= 6 and all(2 <= q[5] <= 7.01 for q in f), json.dumps(f)); an(f[0][0], 0.5, 20, 'fahrt_platten')
            if zwei: a = J(LAGE); ck('… one pushes the cart, his hands on its bar', a[0][0] and a[0][1] < 0.04, json.dumps(a))
            an('stapel', 0.9, 8, 'stapel_ende')
            s = J("(() => { const r = GGFBLOCK.rig; return { ganz: r.ganz.userData.mm, stapel: r.stapel.G.children[0].count }; })()"); ck('twenty-two blanks on the pile, two centimetres are left', s == {'ganz': 20, 'stapel': 22}, json.dumps(s))
        if nur in ('', 'b'):
            E("GGFBLOCK.springe(GGFBLOCK.S.A.halt - 0.4); GGFBLOCK.lauf(true); 0"); steps(20); t = E("(document.querySelector('#ggfblock .ggf-schluss') || {}).innerText"); seite('block_halt'); ck('there it waits; no router yet: it has to be set up, or on without it', E("GGFBLOCK.S.halt") == 'fraesen' and 'Die Fräse steht noch nicht' in t and 'Fräse aufstellen' in t and ('Ohne Fräse weiter' in t or 'Von Hand weiter' in t), str(t).replace('\n', ' | '))
            an('kiste', 0.35); an('kiste', 0.98, name='kiste_voll'); an('schale', 0.38); an('schale', 0.85, 14, 'schale_hinein'); an('nacht', 0.12); an('nacht', 0.75, name='nacht_spaet'); d = E("GGFBLOCK.S.dunkel"); ck('it darkens over night', 0.8 < d <= 1, str(d)); an('auf', 0.55); an('heraus', 0.8, 34); an('oelen', 0.4, 40, 'oelen_mensch'); a = J(LAGE); ck('V39: one sees him with the cloth, the other hand holds the board', not zwei or a[0][0] and a[0][1] < 0.07 and not a[1][0], json.dumps(a)); E(AUGEN); an('oelen', 0.5, 50); ck('the cloth goes with the hand, on the bench', hd('greifen') and E("Math.abs(GGFBLOCK.rig.brett.position.y - GGFWERK.brett(GGFBLOCK.rig.H).z - 0.016) < 0.002"), str(J("[GGFHAND.S.was, GGFHAND.S.da, GGFBLOCK.rig.brett.position.y]"))); an('fertig', 0.8, 34)
            E("GGFBLOCK.S.kam = 'ganz'; GGFBLOCK.springe(GGFBLOCK.S.A.schritte.find(q => q.id === 'scheibe-9').t0 + 0.4); 0"); steps(50); seite('block_ganz'); c = J("(() => { const i = GAME.R.info; i.autoReset = false; i.reset(); GAME.shot(); const a = [i.render.calls, i.render.triangles]; i.autoReset = true; return a; })()"); print('      calls and triangles', c, 'ms', E("GGFBLOCK.S.ms"), flush=True)
            # the router takes one of the blanks, trims it, and gives the story back
            E("GGFBLOCK.kapitel('fraesen'); 0"); warte(0.6, 6); ck('… the chapter „Fräsen“ says the same', J("[GGFBLOCK.S.an, GGFRAESE.S.an, GGFBLOCK.S.halt]") == [True, False, 'fraesen'] and J("GBAU.state.items.length") == n0, str(J("GGFBLOCK.S.halt")))
            klick('#ggfblock [data-f="stelle"]'); warte(1.4, 12); a = J("[GGFBLOCK.S.an, GGFRAESE.S.an, GGFRAESE.S.B.l, GGFRAESE.S.B.holz, !!GGFRAESE.netz.saum]"); ck('set up from there it takes one of these blanks, rough all round', a == [False, True, 398, 'raeucher', True], json.dumps(a))
            for _ in range(60):
                if E("GGFRAESE.netz.bild.fertig"): break
                steps(2)
            zu('planen-A', 0.7, 26); seite('block_fraese_planen'); zu('kontur-A', 0.55, 30); r = E("GGFRAESE.S.saum.steht()"); seite('block_fraese_besaeumen'); bild('block_fraese_besaeumen_nah'); ck('the cutter goes round and takes the rough rim away', 0.3 < r < 0.98, str(r))
            zu('kontur-B', 0.98, 20); seite('block_fraese_rest'); r = E("GGFRAESE.S.saum.steht()"); ck('turned over, the rest goes too', r < 0.05, str(r))
            E("GGFRAESE.springe(GGFRAESE.S.prog.t - 0.2); GGFRAESE.tempo(10); GGFRAESE.lauf(true); 0"); steps(62); seite('block_fraese_fertig'); klick('#ggfraese [data-f="weiter"]'); warte(1.4, 12); fertig(); a = J("[GGFBLOCK.S.an, GGFRAESE.S.an, GGFBLOCK.wo.s.kap]"); ck('… and on with the story: what is left to sand', a == [True, False, 'hand'], json.dumps(a))
            pg.keyboard.press('Escape'); steps(4); warte(0.8, 6); p1 = E("GAME.R.info.programs.length"); print('      programs', p0, p1, flush=True); ck('Esc closes it, the mill of the garden stands there again', not J("GGFBLOCK.S.an") and not E("document.body.dataset.ggfblock") and not E("GGFZWEI.an") and E("WORKS.stk.get('saege').g.visible"))
            # light oak: where it waits it offers the box, too
            E("Object.assign(GGFKETTE.Z.B, { holz: 'eiche' }); GGFKETTE.merke(); 0"); oeffne(); film(10); ck('light oak has no night in the box', J("GGFBLOCK.S.A.kapitel.map(k => k.id)") == ['leimen', 'saegen', 'fraesen', 'hand', 'oel', 'packen'], json.dumps(J("GGFBLOCK.S.A.kapitel.map(k => k.id)")))
            E("GGFBLOCK.springe(GGFBLOCK.S.A.halt - 0.4); GGFBLOCK.lauf(true); 0"); steps(20); t = E("(document.querySelector('#ggfblock .ggf-schluss') || {}).innerText"); ck('now there is a router: into it, smoke it, or on', 'Einen Rohling fräsen' in t and 'räuchern' in t.lower(), str(t)); klick('#ggfblock [data-holz="raeucher"]'); warte(1.6, 14); fertig(); a = J("[GGFBLOCK.S.an, GGFBLOCK.S.B.holz, GGFBLOCK.wo.s.kap, GGFKETTE.Z.B.holz]"); ck('… unless one wants it smoked: on it goes at the box, and the sheet knows', a == [True, 'raeucher', 'rauch', 'raeucher'], json.dumps(a)); pg.keyboard.press('Escape'); steps(4); warte(0.8, 6)
            # V29b: as they really do it today (Falko, 24.12., 12:15: „Wir nutzen nur Schraubzwingen bisher und … kleine Mini-Balken“): five beams, ten clamps, on by hand after the saw
            oeffne(); klick('#ggfertigung [data-stufe="heute"]'); klick('#ggfertigung [data-br="holz:eiche"]'); film(10); id = J("GGFBLOCK.S.A.schritte.map(s => s.id)"); ck('today: the corner, small beams, clamps; no wooden block, twenty boards', J("[GGFBLOCK.S.A.presse, GGFBLOCK.S.A.P.n]") == ['zwingen', 20] and id.index('ausrichten') < id.index('auflegen') < id.index('pressen') and 'klotz' not in id, json.dumps(id[:20]))
            an('ausrichten', 0.8, 16, 'heute_ausrichten'); an('auflegen', 0.5, 16, 'heute_balken'); an('pressen', 0.4, 16, 'heute_zwingen')
            if zwei: a = J(LAGE); ck('two of them tighten the clamps, one in front, one behind', all(q[0] and q[1] < 0.03 and q[2] < 60 for q in a), json.dumps(a))
            an('pressen', 1.0, 16, 'heute_fest'); k = J("(() => { const r = GGFBLOCK.rig.pr; return { zw: Array.from({ length: 10 }, (_, i) => PRE(r.zwUnten, i)[3]), balken: Array.from({ length: 10 }, (_, i) => PRE(r.balken, i)[2]), auf: r.auflage, oben: r.oben, karte: document.querySelector('#ggfblock .ggf-druck').innerText }; })()"); ck('five beams under the stack, five on it, ten clamps; the card says what arrives in the joint', all(v == 1 for v in k['zw']) and all(abs(v + 0.06 - k['auf']) < 1e-3 for v in k['balken'][:5]) and all(abs(v - k['oben']) < 1e-3 for v in k['balken'][5:]) and '0,19' in k['karte'], json.dumps(k, ensure_ascii=False)[:500])
            klick('#ggfblock [data-presse="rahmen"]'); warte(1.6, 12); fertig(); a = J("[GGFBLOCK.S.an, GGFBLOCK.S.A.presse, GGFKETTE.wege().leimen]"); ck('one click in the card: the same block in the frame, the sheet knows', a == [True, 'rahmen', 'rahmen'], json.dumps(a))
            E("GGFBLOCK.springe(Math.max(...GGFBLOCK.S.A.schritte.filter(q => q.kap === 'saegen').map(q => q.t0 + q.d)) - 0.4); GGFBLOCK.lauf(true); 0"); steps(24); a = J("[GGFBLOCK.S.halt, GGFBLOCK.wo.s.kap, GGFBLOCK.S.A.kapitel.map(k => k.name)]"); ck('after the saw it goes on by hand without a stop; the router is another way', a[:2] == ['', 'hand'] and a[2] == ['Leimen', 'Sägen', 'Von Hand', 'Mit Fräse', 'Ölen', 'Packen'], json.dumps(a, ensure_ascii=False)); pg.keyboard.press('Escape'); steps(4); warte(0.8, 6)
        if nur in ('', 'c'):
            # the shopping list
            oeffne(); klick('#ggfertigung [data-falt="block"]'); pg.fill('#ggfertigung input[data-bedarf="gross"]', '10'); pg.keyboard.press('Tab'); warte(0.3, 4); t = E("document.querySelector('#ggfertigung .gg-inhalt').innerText"); E("document.querySelector('#ggfertigung [data-falt=\"block\"]').scrollIntoView(); 0"); seite('block_einkauf'); ck('the block in numbers, what to buy for so many boards', '14 Platten 80 × 40 cm' in t and '40 × 80 × 1,8 cm' in t and '6 Platten 2,20 m × 50 cm' in t and 'je 3 Stücke' in t and '29,90 €' in t and '4 Stunden' in t, t[-1800:])
            # V33: their panels (Falko, 24.12., 16:22): another shop, and the large board: long panels are divided first, by two
            klick('#ggfertigung [data-laden="globus"]'); warte(0.3, 4); t = E("document.querySelector('#ggfertigung .gg-inhalt').innerText"); seite('block_globus'); ck('the other shop: fetched, no delivery', 'selbst holen' in t and '29,90 €' not in t and J("GGFKETTE.Z.laden") == 'globus', t[-1500:]); klick('#ggfertigung [data-laden="bauhaus"]'); klick('#ggfertigung [data-falt="block"]')
            E("Object.assign(GGFKETTE.Z.B, { l: 498, b: 300, h: 35, holz: 'eiche' }); GGFKETTE.merke(); 0"); klick('#ggfertigung [data-stufe="heute"]'); film(14)
            a = J("(() => { const A = GGFBLOCK.S.A; return [A.schritte.slice(0, 3).map(s => s.id), A.P.l, A.P.n, GGFBLOCK.rig.platten.length]; })()"); ck('the large board: long panels first (V65: goggles and ear muffs on before the saw), the block is 73 cm high', a == [['ueberblick', 'schutz-1', 'teilen'], 731, 15, 17], json.dumps(a))
            for u, name in ((0.18, 'teilen'), (0.8, 'teilen_unten')):
                an('teilen', u, 22, name); a = J("[GGFTEIL.wo(GGFBLOCK.rig.teil), GGFZWEI.da() ? GGFZWEI.WER.map(w => { const f = GGHAND.figur(w); return [f.g.visible, +(f.mess.hand || 0).toFixed(3)]; }) : null]"); ck(f'the saw goes through the wood along its rail, one saws, one holds ({name})', a[0]['saegt'] and (a[1] is None or all(q[0] and q[1] < 0.03 for q in a[1])), json.dumps(a))
            an('ausrichten', 0.1, 14, 'platten_gross'); ck('then the pieces lie beside the table', not E("GGFBLOCK.rig.teil.g.visible"), ''); E("GGFBLOCK.zu(); Object.assign(GGFKETTE.Z.B, { l: 398, b: 250, h: 30, holz: 'raeucher' }); GGFKETTE.merke(); 0"); warte(0.8, 8)
            # a garden that is full (Falko, 24.12.2026: „Da steht immer es wäre nicht genug Platz neben der Werkstatt“): the story plays at the mill all the same
            E("for (const q of GBAU.state.items.filter(q => q.typ === 'fert-fraese' || q.typ === 'werkschuppen')) GBAU.remove(q.id); window.__i = null; GGIDEEN.neu({ gestalt: 'bauerngarten', seed: 3, bestand: true }).then(i => { window.__i = i; }); 0")
            for _ in range(300):
                if E("!!window.__i"): break
                steps(1); time.sleep(0.2)
            E("GGIDEEN.zeige(window.__i); 0"); warte(1.0, 20); n1 = J("GBAU.state.items.length")
            oeffne(); film(14); a = J("[GGFBLOCK.S.an, GGFBLOCK.S.ort && GGFBLOCK.S.ort.key]"); E("GGFBLOCK.S.kam = 'ganz'; GGFBLOCK.springe(GGFBLOCK.S.A.schritte.find(q => q.id === 'scheibe-9').t0 + 0.4); 0"); steps(40); seite('block_voll'); ck('a full garden: at the mill as always, nothing of it in the draft', n1 > n0 + 20 and a == [True, 'h:ws-saege'] and J("GBAU.state.items.length") == n1, json.dumps([a, n0, n1]))
            E("GGFBLOCK.zu(); 0"); warte(0.8, 8); f = J("(() => { const r = GGFERTIGUNG.stelle(); return [r === false, !!(GG.armiert && GG.armiert.id === 'fert-fraese'), GBAU.state.items.filter(q => q.typ === 'fert-fraese').length]; })()"); ck('the router: set up beside the workshop, or – no room – in the hand to be put down', f[2] == 1 or f[:2] == [True, True], json.dumps(f)); E("GGFRAESE.S.an && GGFRAESE.zu(); GG.arm(null); 0"); warte(0.8, 8)
            E("while (GBAU.state.items.length > " + str(n0) + " && GG.verlauf.zurueck()) ; 0"); pg.keyboard.press('Escape'); steps(3)
    def block_a(): block('a')
    def block_b(): block('b')
    def block_c(): block('c')

    # ---- V39 (Falko, 24.12.2026, 21:36: „… ich will sehen, wie ein Mensch bzw. maximal zwei von Anfang bis Ende Bretter bauen, jeweils mit den verschiedenen Optionen“) ----
    def zusehen(nur=''):
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        E("Object.assign(GGFKETTE.Z.B, { l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher', rille: true, unten: 'schweizer' }); GGFKETTE.merke(); 0")
        LAGE = "GGFZWEI.WER.map(w => { const f = GGHAND.figur(w); return [f.g.visible, +(f.mess.hand || 0).toFixed(3)]; })"; gesehen = set()
        FEST = {'platten': 'wagen', 'leimen': 'geraet', 'format': 'format', 'planen-o': 'breitband', 'planen-u': 'breitband', 'rille': 'tisch', 'kante': 'tisch', 'schweizer': 'hobel', 'schleifen': 'zwei', 'waessern': 'spruehen', 'fein': 'eins', 'raeuchern': 'gross', 'oelen': 'spitzen', 'gravur': 'stempel', 'kontrolle': 'lehre', 'verpacken': 'platz'}
        # (four sets of ways: together with the stage „Ideen“, which the part `ideen` watches, every scene there is; on three machines side by side)
        SATZ = {'a': [('zelle', {}), ('linie', {})], 'b': [('heute', FEST)], 'c': [('schnell', {'saegen': 'hub', 'format': 'schiene', 'planen-o': 'lohn', 'planen-u': 'lohn', 'kante': 'hand', 'fein': 'breitband', 'raeuchern': 'schrank', 'oelen': 'regal', 'gravur': 'vier'})]}
        SOLL = "(L => [...new Set(L.flatMap(([id, w]) => Object.entries(Object.assign({}, FABLAUF.stufeVon(id).wege, w)).map(([k, v]) => (FSTATION.fuer(k, v) || {}).id).filter(Boolean)))])"
        fehlt = set(J("FSTATION.L.map(d => d.id)")) - set(J(f"{SOLL}({json.dumps(sum(SATZ.values(), []) + [('ideen', {}), ('fraesplatz', {})])})")) - {'scheibeteilen', 'streifenkleben'}; ck('the four sets of ways, „Ideen“ and „Fräsplatz“ show every scene there is but the two of the whole panels (part `ganz`)', not fehlt, json.dumps(sorted(fehlt)))
        MEIN = SATZ[nur] if nur else sum(SATZ.values(), [])
        for n, (stufe, wege) in enumerate(MEIN):
            oeffne(); klick(f'#ggfertigung [data-stufe="{stufe}"]'); wahl(*[f'{k}:{w}' for k, w in wege.items()]); film(10)
            if not n:
                for _ in range(240):
                    if E("GGFZWEI.da() && GGFBLOCK.rig.hirn.fertig && GGFBLOCK.rig.dunkel.fertig"): break
                    steps(1); time.sleep(0.4)
            zwei = E("GGFZWEI.da()"); q = J("(e => [e.scrollWidth, e.clientWidth])(document.querySelector('#ggfblock .ggf-leiste'))"); ck(f'{stufe}: the strip fits with all its chapters', q[0] <= q[1], json.dumps(q))
            E("GGFBLOCK.springe(1.5); GGFBLOCK.lauf(false); 0"); steps(6); seite('ueberblick_' + stufe); f = J("GGFBLOCK.S.A.schritte.filter(s => s.fahrt).map(s => s.id)"); schief = []
            for sid in (f[1], f[-1]):
                E(f"(() => {{ const s = GGFBLOCK.S.A.von.get({json.dumps(sid)}); GGFBLOCK.springe(s.t0 + 0.5 * s.d); GGFBLOCK.lauf(false); }})()"); steps(16); seite(f'{sid}_{stufe}'); a = J(LAGE)
                if zwei and not (a[0][0] and a[0][1] < 0.04): schief.append([sid, a])
            ck(f'{stufe}: V42: on his way with the cart, both hands on its bar', not schief, json.dumps(schief))
            S = J("GGFBLOCK.S.A.schritte.filter(s => s.szene).map(s => [s.id, s.szene, s.teil, s.d])"); ids = [q[1] for q in S]; ck(f'{stufe}: from the panel to the parcel', S and ids[-1] in ('packen', 'arm_packen'), json.dumps(sorted(set(ids))))
            schlecht = []; ms = 0
            for sz in dict.fromkeys(ids):
                if sz in gesehen: continue
                gesehen.add(sz); T = [q for q in S if q[1] == sz]; mitte = T[len(T) // 2]
                E(f"(() => {{ const s = GGFBLOCK.S.A.von.get({json.dumps(mitte[0])}); GGFBLOCK.springe(s.t0 + 0.55 * s.d); GGFBLOCK.lauf(false); }})()"); steps(16); seite('zu_' + sz); a = J(LAGE); ms = max(ms, E("GGFBLOCK.S.ms"))
                if zwei and mitte[3] and not any(q[0] for q in a) and sz not in ('leimstation', 'rahmenpresse', 'grossekiste', 'schrank', 'spruehen', 'nebel', 'leisten', 'kamera', 'arm_laser', 'arm_tauch', 'arm_schleif', 'arm_packen'): schlecht.append([mitte[0], 'nobody'])
                schlecht += [[mitte[0], q[1]] for q in a if q[0] and q[1] > 0.09]
            ck(f'{stufe}: at every machine somebody is at work, his hands where they belong', not schlecht, json.dumps(schlecht)); ck(f'{stufe}: hardly any time per picture', ms < 14, str(round(ms, 1)))
        c = J("(() => { const i = GAME.R.info; i.autoReset = false; i.reset(); GAME.shot(); const a = [i.render.calls, i.render.triangles]; i.autoReset = true; return a; })()"); print('      calls and triangles', c, 'scenes', sorted(gesehen), flush=True)
        alle = set(J(f"{SOLL}({json.dumps(MEIN)})")); ck('every scene of these ways has been seen', alle <= gesehen, json.dumps(sorted(alle - gesehen)))
        if nur in ('a', 'b'): pg.keyboard.press('Escape'); steps(4); warte(0.8, 6); return
        # it plays on by itself from scene to scene to the end
        E("GGFBLOCK.tempo(4); GGFBLOCK.kapitel('packen'); 0"); L = []
        for _ in range(420):
            steps(1, 0.1); q = J("[GGFBLOCK.wo.s.id, GGFBLOCK.S.fertig]")
            if not L or L[-1] != q[0]: L.append(q[0])
            if q[1]: break
        seite('zu_ende'); ck('to the last parcel without a stop', J("GGFBLOCK.S.fertig") and len(L) >= 5, json.dumps(L)); pg.keyboard.press('Escape'); steps(4); warte(0.8, 6)
        ck('closed: nobody is left standing there', not J("GGFBLOCK.S.an") and (not zwei or not any(q[0] for q in J(LAGE))), ''); E("Object.assign(GGFKETTE.Z.B, { holz: 'eiche', gravur: '' }); GGFKETTE.merke(); 0")

    def zusehen_a(): zusehen('a')
    def zusehen_b(): zusehen('b')
    def zusehen_c(): zusehen('c')

    # ---- V41: one film with the router in it: where it stands, the film goes on there by itself and comes back from it ----
    def durch():
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        E("Object.assign(GGFKETTE.Z.B, { l: 398, b: 250, h: 30, holz: 'eiche', gravur: '', rille: true, unten: 'schweizer' }); GGFKETTE.merke(); 0"); oeffne()
        f = J("(() => { const r = GGFERTIGUNG.stelle(); return [r === false, GBAU.state.items.filter(q => q.typ === 'fert-fraese').length]; })()"); steps(6); warte(0.6, 6); E("GGFRAESE.S.an && GGFRAESE.zu && GGFRAESE.zu(); 0"); steps(4); ck('a router is set up beside the workshop', f[1] == 1, json.dumps(f))
        oeffne(); klick('#ggfertigung [data-stufe="halb"]'); film(12)
        E("GGFBLOCK.springe(GGFBLOCK.S.A.schritte.find(q => q.id === 'stapel').t0 + 5.4); GGFBLOCK.lauf(true); 0"); L = []
        for i in range(260):
            steps(1, 0.1); q = J("[GGFBLOCK.S.an ? GGFBLOCK.wo.s.id + '/' + GGFBLOCK.S.halt : '', !!GGFRAESE.S.an, !!GGFRAESE.S.film]")
            if not L or L[-1] != q: L.append(q)
            if q[1]: break
            if i % 20 == 19: time.sleep(0.2)
        seite('durch_halt'); ck('where the router stands the film goes on there by itself', bool(L) and L[-1][1] and L[-1][2], json.dumps(L))
        for _ in range(80):
            if E("!!(GGFRAESE.netz && GGFRAESE.netz.bild && GGFRAESE.netz.bild.fertig)"): break
            steps(2)
        a = J("[GGFBLOCK.S.ruht, !!(GGFBLOCK.S.halle && GGFBLOCK.S.halle.G.visible), GGFBLOCK.S.halle ? GGFBLOCK.S.halle.da.size : 0]"); ck('V42: … the workshop stands there meanwhile', a[0] and a[1] and a[2] >= 8, json.dumps(a))
        steps(30); seite('durch_fraese'); E("GGFRAESE.springe(GGFRAESE.S.prog.t - 0.4); GGFRAESE.lauf(true); 0"); L = []
        for i in range(300):
            steps(1, 0.1); q = J("[!!GGFRAESE.S.an, GGFBLOCK.S.an ? GGFBLOCK.wo.s.kap : '', !!(GGFBLOCK.S.an && GGFBLOCK.S.lauf)]")
            if not L or L[-1] != q: L.append(q)
            if not q[0] and q[2]: break
            if i % 20 == 19: time.sleep(0.2)
        steps(20); seite('durch_weiter'); ck('… and comes back from it: sanding, by itself', bool(L) and not L[-1][0] and L[-1][1:] == ['hand', True], json.dumps(L))
        # (V65: first the boards are laid on the trolley by hand, then it goes)
        for _ in range(400):
            a = J("GGFBLOCK.wo.s.fahrt ? [GGFBLOCK.wo.s.fahrt.a, GGFBLOCK.wo.s.fahrt.zu] : null")
            if a: break
            steps(1, 0.1)
        ck('V42: … with the boards on the trolley, planed', a == ['fraese', 'fein'], json.dumps([a, J("GGFBLOCK.wo.s.id")]))
        E("GGFBLOCK.springe(GGFBLOCK.S.A.halt - 0.4); GGFBLOCK.lauf(true); 0")
        for i in range(80):
            steps(1, 0.1)
            if E("GGFRAESE.S.an"): break
        E("GGFRAESE.zu(); 0"); warte(0.8, 6); a = J("[GGFRAESE.S.an, GGFBLOCK.S.an, GGFBLOCK.S.ruht, !!GGFBLOCK.S.halle, WORKS.stk.get('saege').g.visible]"); ck('V42: closed at the router: the workshop of the film goes as well, the garden is as before', a == [False, False, False, False, True], json.dumps(a))
        E("GGFBLOCK.zu(); 0"); warte(0.8, 6); E("for (const q of GBAU.state.items.filter(q => q.typ === 'fert-fraese')) GBAU.remove(q.id); 0"); steps(3)

    # ---- V30: from the blank to the sanded board by hand, as they do it today, at the machines of the workshop and on a bench ----
    def hand():
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        n0 = J("GBAU.state.items.length")
        E("Object.assign(GGFKETTE.Z.B, { l: 398, b: 250, h: 30, holz: 'eiche' }); GGFKETTE.merke(); 0")
        oeffne(); klick('#ggfertigung [data-stufe="heute"]'); film(10)
        for _ in range(100):
            if E("GGFBLOCK.rig.hirn.fertig && !!GGFBLOCK.rig.langDa && GGFBLOCK.rig.H.da"): break
            steps(1)
        for _ in range(240):
            if E("GGFZWEI.da() && window.AVATAR && AVATAR.ready"): break
            steps(1); time.sleep(0.5)
        zwei = E("GGFZWEI.da()"); print('      the two are there' if zwei else 'note: the two are not loaded', round(time.time() - T0), 's', flush=True)
        HAND = ['plane', 'trommel-o', 'trommel-u', 'saeumen', 'fase', 'rille', 'schweizer', 'g120', 'wasser', 'trocken', 'k150', 'k240', 'k320']
        # V65: between these steps the two put goggles and ear muffs on and off and carry boards to and from the trolley (natur_werkleute looks at that)
        OHNE = lambda L: [q for q in L if not q.startswith(('schutz-', 'laden-'))]
        klick('#ggfblock [data-kap="hand"]'); a = J("[!!GGFBLOCK.wo.s.fahrt, GGFBLOCK.S.A.schritte.filter(s => s.kap === 'hand' && !s.fahrt).map(s => s.id)]"); ck('the chapter „Von Hand“: on the trolley to the drum sander, its sheet off, drum, table saw, edge router, template, tilted blade, 120, water, 150, 240, 320', [a[0], OHNE(a[1])] == [True, HAND], json.dumps(a))
        a = J("GGFBLOCK.S.A.schritte.filter(s => s.kap === 'hand').map(s => s.id)"); i = [n for n, q in enumerate(a) if q.startswith('fahrt-')]; ck('V65: at every place the first board comes off the trolley, before the next trip the last one goes back onto it', len(i) == 5 and all(any(q.startswith('laden-') for q in a[n + 1:n + 3]) for n in i) and all(any(q.startswith('laden-') for q in a[n - 2:n]) for n in i[1:]), json.dumps(a))
        def an(sid, u, n=22, name=None):
            E(f"(() => {{ const s = GGFBLOCK.S.A.schritte.find(q => q.id === {json.dumps(sid)}); GGFBLOCK.springe(s.t0 + s.d * {u}); GGFBLOCK.lauf(false); }})()"); steps(n); seite('hand_' + (name or sid))
        # both of them are the film's from the first picture to the last (V42; two drum sanders stood in one another, a little twisted: Falko, 25.12.2026, 0:17): the garden's own out of sight, a
        # copy where one works, a still picture where nobody does, each just where and how the garden has it: [copy, the garden's, dx, dy, degrees, still picture]
        STEHT = "(() => { const H = GGFBLOCK.rig.H, p = new H.brett.position.constructor(); return ['trommel', 'saege'].map(k => { const S = WSTUECK.von(k === 'trommel' ? 'h:ws-schleifer' : 'h:ws-kreissaege'), e = WPLATZ.eintrag(k === 'trommel' ? 'h:ws-schleifer' : 'h:ws-kreissaege'), M = (H.st[k].updateWorldMatrix(true, false), H.st[k].matrixWorld.elements), d = Math.atan2(M[0], -M[2]) * 180 / Math.PI - e.az; H.st[k].getWorldPosition(p); return [H.st[k].visible, S.g ? S.g.visible : null, Math.abs(+(p.x - e.x).toFixed(3)), Math.abs(+(-p.z - e.y).toFixed(3)), Math.abs(Math.round(((d % 360) + 540) % 360 - 180)), GGFBLOCK.S.halle.da.has(k === 'trommel' ? 'trommel' : 'kreis')]; }); })()"
        ARBEIT, RUHT = [True, False, 0, 0, 0, False], [False, False, 0, 0, 0, True]
        LEUTE = "GGFZWEI.WER.map(w => { const f = GGHAND.figur(w); return [f.g.visible, +(f.mess.hand || 0).toFixed(3), Math.round(f.mess.gelenk || 0)]; })"
        FORM = "(() => { const f = GGFBLOCK.rig.H.o.form; return [f.dick, Math.min(...f.saum), f.fase, f.rille, Math.min(...f.bevel)]; })()"
        an('plane', 0.02, 8, 'plane_drauf'); an('plane', 0.55, 20, 'plane_ab')
        if zwei: a = J(LEUTE); ck('V42: two take the sheet off, first of all', all(q[0] and q[1] < 0.04 for q in a), json.dumps(a))
        an('trommel-o', 0.08, 26, 'trommel'); a = J(STEHT); ck('the drum sander stands where it stands in the workshop, once; the table saw, too', a == [ARBEIT, RUHT], json.dumps(a)); ck('one lays the blank in oneself', J("GGFHAND.S.was") == 'tragen' if E("GGFHAND.S.an") else True, str(J("[GGFHAND.S.was, GGFHAND.S.an]")))
        an('trommel-o', 0.3, 14, 'trommel_drin'); an('trommel-o', 0.52, 26, 'trommel_zurueck')
        a = J("(() => { const K = GGFBLOCK.rig.H.agg, z = K.P; return [K.key.replace(/[-0-9].*/, ''), K.kabel.visible, +GGFAGG.auf(K).toFixed(4), +Math.max(...z.filter((v, i) => i % 3 === 2).slice(8, 100)).toFixed(3)]; })()"); ck('V34: the long cord lies on the lawn and on the pavers of the workshop up to the drum sander, nowhere below them', a[:2] == ['trommel', True] and a[2] > 0.004 and a[3] < 0.12, json.dumps(a))
        if zwei: a = J(LEUTE); ck('one before the machine, one behind it, who has the board has his hands on it', all(q[0] for q in a) and all(q[1] < 0.05 for q in a), json.dumps(a))
        an('trommel-u', 0.6, 14, 'trommel_unten'); an('saeumen', 0.12, 26, 'saege'); a = J(STEHT); ck('at the table saw: now that one works, the drum sander rests', a == [RUHT, ARBEIT], json.dumps(a)); k = J("(() => { const H = GGFBLOCK.rig.H; return [H.lade.visible, H.auszug.visible, H.o.form.saum[0] > 0.1 && H.o.form.saum[0] < 1, GGFHAND.S.was, GGFHAND.S.an, Object.values(PLAY.things).filter(T => T.id === 'push').map(T => T.world.visible)]; })()"); ck('the blank on the sled, both hands on its grips, the push stick is not left lying there', k[0] and not k[1] and k[2] and (not k[4] or k[3] == 'beide') and k[5] == [False], json.dumps(k))
        an('saeumen', 0.42, 26, 'saege_seite')
        # (V65: the other one is not simply gone any more, he is on his way home while the saw runs: so he may be seen, far behind)
        if zwei: a = J(LEUTE); w = J("(() => { const [p, q] = GGFZWEI.WER.map(w => GGHAND.figur(w).g.position); return Math.round(10 * Math.hypot(p.x - q.x, p.z - q.z)) / 10; })()"); ck('from the side one sees him push it, nobody beside him', a[0][0] and (not a[1][0] or w > 4) and a[0][1] < 0.05, json.dumps([a, w]))
        an('fase', 0.3, 26); a = J("[GGFHAND.S.was, GGFHAND.S.an, GGFBLOCK.rig.H.schablone.visible, GGFBLOCK.rig.H.kehl.visible]"); f = J(FORM); ck('the edges: level, trimmed, half way round with the small router', f[0] == 30 and f[1] == 1 and 0.1 < f[2] < 0.9 and f[3] == 0 and a[2:] == [False, False], json.dumps([a, f])); an('fase', 0.6, 20, 'fase_nah')
        # V34: his router has a cord, his sander cord and hose; everything runs on the generator outside, one thing at a time
        STROM = "(() => { const K = GGFBLOCK.rig.H.agg; return [K.key.replace(/[-0-9].*/, ''), K.kabel.visible, K.stecker.map(g => g.visible), K.an]; })()"
        LEINE = "(() => { const H = GGFBLOCK.rig.H, L = H.leinen, k = L.k, p = H.w.fraese.position, z = H.zeug.position; let tief = 9; for (let i = 0; i < 29; i++) tief = Math.min(tief, k[3 * i + 2]); return [+Math.hypot(k[0] - p.x - z.x, -k[1] - p.z - z.z).toFixed(3), +(k[2] - p.y - z.y).toFixed(3), +tief.toFixed(3), +k[k.length - 1].toFixed(2), L.kabel.m.visible]; })()"
        a = J(LEINE); ck('the cord leaves the router behind its head, lies on board and bench, hangs down to the reel', abs(a[0] - 0.0735) < 0.002 and abs(a[1] - 0.1925) < 0.002 and 0.899 < a[2] < 0.93 and a[3] < 0.35 and a[4], json.dumps(a))
        a = J(STROM); E("GGFBLOCK.lauf(true); 0"); steps(5); b = J(STROM); E("GGFBLOCK.lauf(false); 0"); ck('one long cord from the generator to the reel at the bench; it runs while the router runs', a == ['tisch', True, [True, False], False] and b[3], json.dumps([a, b]))
        an('rille', 0.1, 20, 'rille_schablone'); an('rille', 0.5, 20, 'rille'); k = J("(() => { const H = GGFBLOCK.rig.H; return [H.schablone.visible, H.zu[0].G.children[0].count, H.kehl.visible, H.o.form.rille]; })()"); ck('the template held by two clamps, inside it the groove grows', k[:3] == [True, 2, True] and 0.05 < k[3] < 0.95, json.dumps(k))
        an('schweizer', 0.12, 26); k = J("(() => { const H = GGFBLOCK.rig.H; return [+(H.o.kipp).toFixed(3), H.lade.visible, H.stock.visible, H.o.form.bevel[0], GGFWERK.MASCH.saege.haube.visible]; })()"); ck('the blade leans by 45 degrees, the board runs along the fence, pushed with the stick', abs(k[0] + 0.785) < 0.001 and not k[1] and k[2] and 0 < k[3] < 1 and not k[4], json.dumps(k)); an('schweizer', 0.36, 26, 'schweizer_seite')
        an('g120', 0.4, 20); an('g120', 0.85, 20, 'g120_kante'); an('wasser', 0.5, 20); an('trocken', 0.5, 14); an('k150', 0.5, 16); an('k320', 0.6, 16); f = J(FORM); ck('at the end the board of the design', f == [30, 1, 1, 1, 1], json.dumps(f))
        ck('hardly any time per picture', E("GGFBLOCK.S.ms") < 12, str(E("GGFBLOCK.S.ms"))); E("GGFBLOCK.S.kam = 'ganz'; 0"); steps(20); seite('hand_ganz')
        if zwei: a = J(LEUTE); ck('from far one sees him at the bench', a[0][0] and not a[1][0], json.dumps(a))
        an('oelen', 0.5, 20); a = J("(() => { const r = GGFBLOCK.rig, b = GGFWERK.brett(r.H); return [r.brett.visible, r.H.brett.visible, +(r.brett.position.x - b.x).toFixed(3), +(-r.brett.position.z - b.y).toFixed(3)]; })()"); ck('it is oiled on the same bench', a == [True, False, 0, 0], json.dumps(a)); ck('V39: he oils it, a hand on the cloth, a hand on the board', not zwei or J(LEUTE)[0][0] and J(LEUTE)[0][1] < 0.07, json.dumps(J(LEUTE)) if zwei else '')
        # it plays on by itself from the last blank to the oil
        E("GGFBLOCK.kapitel('hand'); GGFBLOCK.tempo(4); 0"); L = []
        for _ in range(620):
            steps(1, 0.1); q = J("[GGFBLOCK.wo.s.id, GGFBLOCK.S.halt]")
            if not L or L[-1] != q[0]: L.append(q[0])
            if q[0] == 'oelen' or q[1]: break
        ck('step after step without a stop, between two places somebody brings the boards', L[0].startswith('fahrt-') and [q for q in OHNE(L) if not q.startswith('fahrt-')] == HAND + ['oelen'], json.dumps(L)); E("GGFBLOCK.tempo(1); 0")
        klick('#ggfblock [data-kap="fraesen"]'); warte(0.6, 6); t = E("(document.querySelector('#ggfblock .ggf-schluss') || {}).innerText"); ck('„Mit Fräse“: there is none yet, one can go on by hand', 'steht noch nicht' in t and 'Von Hand weiter' in t, str(t)); klick('#ggfblock .ggf-schluss [data-kap="hand"]'); ck('… and does', J("GGFBLOCK.wo.s.kap") == 'hand')
        pg.keyboard.press('Escape'); steps(4); warte(0.8, 6); a = J("['h:ws-schleifer', 'h:ws-kreissaege'].map(k => WSTUECK.von(k).g.visible).concat([PLAY.things.push.world.visible, GBAU.state.items.length])"); ck('closed: both machines stand there as before, nothing in the draft', a == [True, True, True, n0], json.dumps(a))
        # quicker with the same machines: what one switches on one sees
        oeffne(); klick('#ggfertigung [data-stufe="schnell"]'); film(10); a = J("GGFBLOCK.S.A.schritte.map(s => s.id)"); ck('quicker: the block is planed, no side is trimmed, no 320', 'hobeln' in a and 'saeumen' not in a and 'k320' not in a and 'klotz' in a, json.dumps(a))
        k = J("[GGFBLOCK.S.A.P.dicke, GGFBLOCK.S.B.mehr]"); ck('the blanks are sawn two millimetres thicker, not three', k == [32, 2], json.dumps(k))
        an('hobeln', 0.4, 20, 'schnell_hobeln'); an('trommel-o', 0.6, 20, 'schnell_reihe'); k = J("(() => { const H = GGFBLOCK.rig.H, L = H.reihe.filter(m => m.visible); return [L.length, new Set(L.map(m => m.material)).size, H.brett.visible]; })()"); ck('board after board, two side by side, every row a little more level; the first ones lie on the pile again', k[0] >= 4 and k[1] >= 3 and not k[2], json.dumps(k)); an('rille', 0.06, 12, 'schnell_rahmen'); an('rille', 0.45, 20, 'schnell_rille'); k = J("(() => { const H = GGFBLOCK.rig.H; return [H.schablone.visible, H.zu[0].G.children[0].count]; })()"); ck('the template falls into place, no clamps', k == [True, 0], json.dumps(k))
        an('schweizer', 0.12, 20, 'schnell_schweizer'); k = J("(() => { const H = GGFBLOCK.rig.H; return [+(H.o.kipp).toFixed(3), H.lade.visible, H.stock.visible]; })()"); ck('the bevel in the sled, no stick', abs(k[0] + 0.785) < 0.001 and k[1:] == [True, False], json.dumps(k)); an('wasser', 0.5, 16, 'schnell_spitzen'); ck('it lies on points', E("GGFBLOCK.rig.H.spitzen.visible"))
        pg.keyboard.press('Escape'); steps(4); warte(0.8, 6)

    # ---- the chain: one number, where it jams, the ways, one’s own numbers ----
    # ---- V47 (Falko, 26.12.2026, 0:30: „Denk einmal mit mir tiefer darüber nach wie wir noch effizienter Bretter produzieren können“): the same machines, thought further ----
    def ideen():
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        E("Object.assign(GGFKETTE.Z.B, { l: 398, b: 250, h: 30, holz: 'eiche' }); GGFKETTE.merke(); 0"); oeffne(); klick('#ggfertigung [data-stufe="ideen"]'); warte(0.3, 4); seite('ideen_blatt')
        t = E("document.querySelector('#ggfertigung').innerText"); ck('V47: „Ideen“ says forty minutes a board, and that it is reckoned, not measured', 'noch nicht' in t and 'Neue Ideen' in t and '40' in t, t[:300])
        r = J("(() => { const b = [...document.querySelectorAll('#ggfertigung .ff-stufen [data-stufe]')].map(e => e.getBoundingClientRect()); return [b.length, Math.max(...b.map(q => q.top)) - Math.min(...b.map(q => q.top))]; })()"); ck('seven stages lie in two rows', r[0] == 7 and 30 <= r[1] <= 36, json.dumps(r))
        m = J("['heute', 'schnell', 'ideen', 'halb'].map(k => Math.round(FABLAUF.rechne({ B: GGFKETTE.Z.B, wege: FABLAUF.stufeVon(k).wege }).m))"); ck('each stage is quicker than the one before: 88, 47, 40, 28 minutes', m == [88, 47, 40, 28], json.dumps(m))
        E("GGFERTIGUNG.block({ wege: FABLAUF.stufeVon('ideen').wege, ab: 'blockrund:schleifen' }); 0"); warte(1.2, 10); fertig()
        for _ in range(240):
            if E("GGFBLOCK.S.an && GGFZWEI.da() && window.AVATAR && AVATAR.ready"): break
            steps(1); time.sleep(0.5)
        zwei = E("GGFZWEI.da()"); L = J("GGFBLOCK.S.A.schritte.filter(s => !s.fahrt).map(s => s.id)"); ck('the block is finished all round, grooved for every cut; nothing is trimmed or chamfered board by board', [q for q in L if q.startswith(('blockrund', 'vnut', 'feld'))] == ['blockrund:schleifen', 'blockrund:ecken', 'blockrund:fuehlen', 'vnut:nuten', 'vnut:weiter', 'vnut:probe', 'feld:legen', 'feld:bahnen', 'feld:fuehlen'] and 'saeumen' not in L and 'fase' not in L, json.dumps(L))
        ck('„Der Block wird fertig“ begins there', J("GGFBLOCK.wo.s.id") == 'blockrund:schleifen', str(J("GGFBLOCK.wo.s.id")))
        HAND = "GGFZWEI.WER.map(w => { const f = GGHAND.figur(w); return [f.g.visible, +(f.mess.hand || 0).toFixed(3)]; })"
        def an(sid, u, n=24):
            E(f"(() => {{ const s = GGFBLOCK.S.A.schritte.find(q => q.id === {json.dumps(sid)}); GGFBLOCK.springe(s.t0 + s.d * {u}); GGFBLOCK.lauf(false); }})()"); steps(n); seite('ideen_' + sid.replace(':', '_'))
        for sid, u in (('blockrund:schleifen', 0.5), ('blockrund:ecken', 0.6), ('blockrund:fuehlen', 0.5), ('vnut:nuten', 0.6), ('vnut:weiter', 0.5), ('vnut:probe', 0.6), ('feld:legen', 0.5), ('feld:bahnen', 0.5), ('feld:fuehlen', 0.5)):
            an(sid, u); a = J(HAND); ck(f'{sid}: he is at it, his hands where the work is', not zwei or a[0][0] and a[0][1] < 0.05, json.dumps(a))
        ck('hardly any time per picture', E("GGFBLOCK.S.ms") < 12, str(E("GGFBLOCK.S.ms")))

    # ---- V58 (Falko, 29.12.2026, 11:11: „Vielleicht machen wir einfach einen 60er-Block, schneiden immer 10 cm Stirnholz dann ab und kleben die 10 cm dann zum Beispiel zu 5 zu einem 50 x 30 Brett“,
    # 20:25: „… sodass man diese Vorgehensweise in allen Varianten … aber auch für große, kleine, mittlere Bretter eben sehen kann … im Film“): the block of whole panels, a switch beside the stages
    def ganz():
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        def brett(g): E(f"Object.assign(GGFKETTE.Z.B, FBLOCK.GROESSEN.find(q => q.id === '{g}') && (({{ l, b, h }}) => ({{ l, b, h }}))(FBLOCK.GROESSEN.find(q => q.id === '{g}')), {{ holz: 'eiche', rille: false, unten: 'gerade' }}); GGFKETTE.merke(); 0")
        text = lambda: E("document.querySelector('#ggfertigung').innerText"); an = lambda: J("[...document.querySelectorAll('#ggfertigung [data-stufe], #ggfertigung [data-platte]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.stufe || b.dataset.platte)")
        brett('gross'); oeffne(); klick('#ggfertigung [data-stufe="heute"]'); warte(0.3, 4); ck('today’s way is what is chosen at first', an() == ['heute', 'heute'], json.dumps(an()))
        klick('#ggfertigung [data-platte="ganz"]'); warte(0.3, 4); t = text(); ck('V58: „Ganze Platten“: 17 of 80 × 60, cut at 49.5 cm, 22 boards – and that nobody has tried it yet', an() == ['heute', 'ganz'] and '17 Platten' in t and '49,5' in t and '22 Bretter' in t and 'noch nicht ausprobiert' in t, json.dumps([an(), t[:500]]))
        E("document.querySelector('#ggfertigung .ff-platte').scrollIntoView({ block: 'center' }); 0"); seite('ganz_blatt')
        klick('#ggfertigung [data-stufe="schnell"]'); warte(0.3, 4); ck('it goes with another stage, too', an() == ['schnell', 'ganz'] and J("GGFKETTE.wege().platte") == 'ganz', json.dumps(an()))
        klick('#ggfertigung [data-platte="heute"]'); warte(0.3, 4); ck('… and back', an() == ['schnell', 'heute'] and J("GGFKETTE.wege().platte") != 'ganz', json.dumps(an()))
        klick('#ggfertigung [data-stufe="heute"]'); klick('#ggfertigung [data-platte="ganz"]'); warte(0.3, 4)
        IDS = "GGFBLOCK.S.A.schritte.filter(s => !s.fahrt).map(s => s.id)"; HAND = "GGFZWEI.WER.map(w => { const f = GGHAND.figur(w); return [f.g.visible, +(f.mess.hand || 0).toFixed(3)]; })"
        def an_(sid, u, n=20):
            E(f"(() => {{ const s = GGFBLOCK.S.A.schritte.find(q => q.id === {json.dumps(sid)}); GGFBLOCK.springe(s.t0 + s.d * {u}); GGFBLOCK.lauf(false); }})()"); steps(n); seite('ganz_' + sid.replace(':', '_'))
        for g, soll in (('gross', 5), ('mittel', 0), ('klein', 3)):
            brett(g); oeffne(); film(10)
            for _ in range(240):
                if E("GGFBLOCK.S.an && GGFZWEI.da() && window.AVATAR && AVATAR.ready"): break
                steps(1); time.sleep(0.5)
            zwei = E("GGFZWEI.da()"); L = J(IDS); n = [q for q in L if q.startswith(('scheibeteilen', 'streifenkleben'))]
            ck(f'{g}: ' + {'gross': 'glued in two halves; a slice becomes a board and a strip, strips a board', 'mittel': 'nothing to divide', 'klein': 'a slice becomes two boards'}[g], len(n) == {'gross': 8, 'mittel': 0, 'klein': 3}[g] and ('ruhen' in L) == (g == 'gross'), json.dumps(n))
            for sid, u in {'gross': (('ausrichten-u', 0.6), ('pressen-u', 0.5), ('loesen-u', 0.8), ('scheibeteilen:schneiden', 0.45), ('streifenkleben:legen', 0.3), ('streifenkleben:leimen', 0.5), ('streifenkleben:spannen', 0.3), ('streifenkleben:fertig', 0.9)), 'mittel': (('stapel', 0.7),), 'klein': (('scheibeteilen:abnehmen', 0.4),)}[g]:
                an_(sid, u); a = J(HAND); ck(f'{g}, {sid}: he is at it, his hands where the work is', not zwei or a[0][0] and a[0][1] < 0.05, json.dumps(a))
            if g == 'gross': w = J("GGFBLOCK.S.A.schritte.filter(s => s.fahrt).map(s => [s.fahrt.was, s.fahrt.zu, s.fahrt.n, s.fahrt.mit])"); ck('the trolley takes 19 slices to the saw, then 19 boards and 19 strips to the gluing table', ['bretter', 'scheibe', 19] in [q[:3] for q in w] and any(q[3] == 19 for q in w), json.dumps(w))
            ck(f'{g}: hardly any time per picture', E("GGFBLOCK.S.ms") < 12, str(E("GGFBLOCK.S.ms")))
        # with the router nothing of the film's own is done at the table saw any more: the garden's own steps aside for the scene all the same
        brett('gross'); E("GGFERTIGUNG.block({ wege: FABLAUF.mitPlatte(FABLAUF.stufeVon('halb').wege, 'ganz') }); 0"); warte(1.2, 10); fertig(); an_('scheibeteilen:schneiden', 0.45)
        s = J("(e => { const S = window.WSTUECK && WSTUECK.von(e.key); return [e.key, !!(S && S.g), !!(S && S.g && S.g.visible)]; })(WPLATZ.liste().find(q => q.typ === 'ws-tischkreissaege' && !q.weg))"); ck('with the router: one saw stands there, not two', s[1] and not s[2], json.dumps(s))

    # ---- V50 (Falko, 26.12.2026, 20:55: „… solche … manuellen Fräsvorrichtungen, wo ich die fräse selbst über den Frästisch in x, y … fahre“; 21:03: „… achte genaustens auf Details und Umsetzbarkeit und
    # jegliche Zwischenschritte“): one table for all that is routed, every grip to be seen
    def platz():
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        E("Object.assign(GGFKETTE.Z.B, { l: 398, b: 250, h: 30, holz: 'eiche', rille: true, unten: 'schweizer' }); GGFKETTE.merke(); 0"); oeffne(); klick('#ggfertigung [data-stufe="fraesplatz"]'); warte(0.3, 4); seite('platz_blatt')
        t = E("document.querySelector('#ggfertigung').innerText"); ck('V50: „Fräsplatz“ says that it is counted, not tried, and stands between today and the big router', 'ausprobiert ist es noch nicht' in t and 'Fräsplatz von Hand' in t and 'Mit Fräse' in t, t[:400])
        m = J("['heute', 'schnell', 'fraesplatz', 'halb'].map(k => Math.round(FABLAUF.rechne({ B: GGFKETTE.Z.B, wege: FABLAUF.stufeVon(k).wege }).m))"); ck('88, 47, 41, 28 minutes a board', m == [88, 47, 41, 28], json.dumps(m))
        klick('#ggfertigung [data-stufe="heute"]'); klick('#ggfertigung [data-tippauf="fraesplatz"]'); warte(0.2, 3); seite('platz_karte'); t = E("document.querySelector('#ggfertigung .ffk-karte').innerText"); ck('its card: the bare table first, how it goes together, how it is used, what every part costs', all(q in t for q in ('So baust du es auf', 'So benutzt du es', 'Darauf achten', 'Selbst bauen', 'Zyklon', 'Zusehen', 'dritte Fräse')), t[:1500])
        klick('#ggfertigung [data-ffk="stelle"]'); warte(0.4, 4); a = J("[GGFERTIGUNG.zustand().an, GG.armiert && GG.armiert.id]"); E("GG.arm(null); 0"); ck('„In den Garten stellen“: one has it in the hand', a == [False, 'fert-fraesplatz'], json.dumps(a))
        TEILE = "GGFBLOCK.S.A.schritte.filter(s => s.szene === 'handfraes').map(s => s.teil)"
        def spiele(w):
            E(f"GGFERTIGUNG.block({{ wege: {w}, ab: 'handfraes:richten' }}); 0"); warte(1.2, 10); fertig()
            for _ in range(240):
                if E("GGFBLOCK.S.an && GGFZWEI.da() && window.AVATAR && AVATAR.ready"): break
                steps(1); time.sleep(0.5)
        spiele("Object.assign({}, FABLAUF.stufeVon('schnell').wege, { rille: 'platz', kante: 'platz' })"); L = J(TEILE); ck('the bare table: laid in once, frame, groove, edge – the drum has planed it before', L == ['richten', 'legen', 'rahmen', 'rille', 'kante', 'weiter'] and J("GGFBLOCK.S.A.schritte.findIndex(s => s.id === 'trommel-u') < GGFBLOCK.S.A.schritte.findIndex(s => s.id === 'handfraes:richten')"), json.dumps(L))
        spiele("FABLAUF.stufeVon('fraesplatz').wege"); L = J(TEILE); ck('all of it: the edge is broken before the bridge comes, once turned, the Swiss edge last', L == ['richten', 'legen', 'brechen', 'planen', 'rahmen', 'rille', 'kante', 'wenden', 'unten', 'klotz', 'schweizer', 'weiter'], json.dumps(L))
        L = J("GGFBLOCK.S.A.schritte.filter(s => !s.fahrt).map(s => s.id)"); ck('no other machine routes or saws it; then the drum with 120 and 150, water, 240 once', not set(L) & {'trommel-o', 'fase', 'rille', 'schweizer', 'saeumen', 'k150'} and [q for q in L if q in ('fein-o', 'fein-u', 'g120', 'wasser', 'trocken', 'k240')] == ['fein-o', 'fein-u', 'g120', 'wasser', 'trocken', 'k240'], json.dumps(L))
        ck('the film begins there', J("GGFBLOCK.wo.s.id") == 'handfraes:richten', str(J("GGFBLOCK.wo.s.id"))); zwei = E("GGFZWEI.da()")
        for teil_, u in (('richten', 0.2), ('legen', 0.86), ('brechen', 0.5), ('planen', 0.5), ('rahmen', 0.5), ('rille', 0.5), ('kante', 0.5), ('wenden', 0.5), ('unten', 0.7), ('klotz', 0.8), ('schweizer', 0.6), ('weiter', 0.5)):
            sid = 'handfraes:' + teil_; E(f"(() => {{ const s = GGFBLOCK.S.A.schritte.find(q => q.id === {json.dumps(sid)}); GGFBLOCK.springe(s.t0 + s.d * {u}); GGFBLOCK.lauf(false); }})()"); steps(24); seite('platz_' + teil_)
            a = J("GGFZWEI.WER.map(w => { const f = GGHAND.figur(w); return [f.g.visible, +(f.mess.hand || 0).toFixed(3)]; })"); ck(f'{teil_}: he is at it, his hands where the work is', not zwei or a[0][0] and a[0][1] < 0.05, json.dumps(a))
        ck('hardly any time per picture', E("GGFBLOCK.S.ms") < 12, str(E("GGFBLOCK.S.ms")))

    def kette():
        oeffne(); T = lambda: E("document.querySelector('#ggfertigung .gg-inhalt').innerText")
        zahl = lambda: J("[...document.querySelectorAll('#ggfertigung .ff-gross b')].map(b => b.textContent)")
        werte = {}
        ck('it opens with the way they work today', J("GGFKETTE.Z.stufe") == 'heute', str(J("GGFKETTE.Z.stufe")))
        for st in ('heute', 'schnell', 'halb', 'zelle', 'linie'):
            klick(f'#ggfertigung [data-stufe="{st}"]'); warte(0.2, 3); werte[st] = zahl(); seite('kette_' + st)
        print('     ', json.dumps(werte), flush=True); m = [int(werte[k][0]) for k in ('heute', 'schnell', 'halb', 'zelle', 'linie')]; ck('less work from stage to stage', m == sorted(m, reverse=True) and m[0] > 1.5 * m[1] and m[1] > 1.5 * m[2], json.dumps(m))
        # V42: the plan of purchases (Falko, 25.12., 0:23: „… die Reihenfolge vorschlagen der Beschaffung, aber auch um was es genau geht, wie es geht“): one number to set, a picture, the order, a card for each
        G = lambda: dict(J("[...document.querySelectorAll('#ggfertigung .ffk-g')].map(g => [g.querySelector('h5 span').textContent, [...g.querySelectorAll('[data-ffk-z]')].map(z => z.dataset.ffkZ)])")); haken = lambda q: klick(f'#ggfertigung #fft-{q}')
        klick('#ggfertigung [data-stufe="heute"]'); E("document.querySelector('#ggfertigung .ffk').scrollIntoView(); 0"); warte(0.2, 3); seite('kette_plan'); g = G(); t = T(); ck('the order: what costs next to nothing, then for lungs and joints, the router too early at twenty boards a month', list(g)[:2] == ['Sofort', 'Als Nächstes'] and len(g['Sofort']) >= 6 and g['Als Nächstes'][:2] == ['staub', 'presse'] and 'fraese' in g['Erst ab mehr Brettern im Monat'] and g['Lohnt sich nicht'] == [] and all(w in t for w in ('nichts zu kaufen', 'bezahlt im ersten Monat', 'Angenommen')), json.dumps(g, ensure_ascii=False))
        w = E("document.querySelector('#ggfertigung .ffk-svg').getAttribute('aria-label')"); n = J("document.querySelectorAll('#ggfertigung .ffk-svg .kauf').length"); ck('the picture: today, with the plan, with the router; a dot for every purchase', all(q in w for q in (f'{m[0]} Minuten', 'Mit dem Plan', 'Mit Portalfräse')) and n == 1 + sum(len(g.get(k, [])) for k in ('Sofort', 'Als Nächstes', 'Später')), json.dumps([w, n], ensure_ascii=False))
        pg.focus('#ggfertigung [data-ffk="monat"]'); [pg.keyboard.press('ArrowRight') for _ in range(8)]; warte(0.4, 3); seite('kette_plan_60'); a = J("[GGFKAUF.Z.monat, document.activeElement.dataset.ffk, SAVE.get('pav-fertigung-kauf-v1').monat]"); g6 = G(); [pg.keyboard.press('ArrowLeft') for _ in range(8)]; ck('sixty boards a month, set with the keys: now the routing place worked by hand is paid in half a year (V50), the big router still not in two; and back', a == [60, 'monat', 60] and 'fraesplatz' in g['Später'] and 'fraesplatz' in g6['Als Nächstes'] and 'fraese' in g6['Erst ab mehr Brettern im Monat'] and G() == g, json.dumps([a, g6], ensure_ascii=False))
        klick('#ggfertigung [data-tippauf="presse"]'); warte(0.2, 3); seite('kette_karte'); t = E("document.querySelector('#ggfertigung .ffk-karte').innerText"); ck('a card: what it is about, how it goes together, how it is used, what to look out for, what one needs for it', all(q in t for q in ('So baust du es auf', 'So benutzt du es', 'Darauf achten', 'Selbst bauen', 'Gewindestangen', 'Zusehen', 'Haben wir jetzt')) and E("document.querySelector('#ggfertigung [data-tippauf=presse]').getAttribute('aria-expanded')") == 'true', t[:900])
        klick('#ggfertigung [data-tippauf="packen"]'); klick('#ggfertigung [data-ffk="stelle"]'); warte(0.4, 4); a = J("[GGFERTIGUNG.zustand().an, GG.armiert && GG.armiert.id]"); E("GG.arm(null); 0"); oeffne(); ck('„In den Garten stellen“: one has it in the hand', a == [False, 'ws-packtisch'], json.dumps(a)); a = J("[GGFKETTE.seh('hub'), GGFKETTE.wege().saegen]"); klick('#ggfertigung [data-stufe="heute"]'); ck('„Zusehen“ begins where one sees it at work, with all that comes before', a == [{'ab': 'hubtisch:kanten'}, 'hub'], json.dumps(a))
        klick('#ggfertigung [data-tippauf="serie"]'); haken('serie'); warte(0.2, 3); n = zahl(); ck('one of them switched on: less work, the stage is one’s own', int(n[0]) < m[0] and J("GGFKETTE.Z.stufe") == 'eigen' and J("GGFKETTE.wege()['planen-o']") == 'serie', json.dumps([m[0], n]))
        for q in J("FABLAUF.TIPPS.map(t => t.id)"):
            if not J(f"document.getElementById('fft-{q}').checked"): haken(q); warte(0.1, 2)
        ck('all that goes with their machines: that is the stage „Schneller“', J("GGFKETTE.Z.stufe") == 'schnell', str(J("GGFKETTE.Z.stufe"))); haken('serie'); ck('… and off again', J("GGFKETTE.wege()['planen-o']") == 'trommel', '')
        haken('grob'); a = J("[GGFKETTE.wege()['planen-o'], document.getElementById('fft-serie').checked]"); haken('grob'); b = J("GGFKETTE.wege()['planen-o']"); ck('a coarse belt on the first drum takes in „one after the other“; without it that stays', a == ['grob', True] and b == 'serie', json.dumps([a, b])); haken('serie')
        klick('#ggfertigung [data-tippauf="zugabe"]'); warte(0.2, 3); t = T(); haken('zugabe'); a = J("[GGFKETTE.wege().zugabe, GGFKETTE.Z.stufe]"); haken('zugabe'); a += J("[GGFKETTE.wege().zugabe]"); ck('sawn straighter: two millimetres instead of three, and back', a == [3, 'eigen', 2] and 'ein Drittel weniger Planschleifen' in t and '{' not in t, json.dumps(a)); haken('zugabe')
        # „Eure Zeiten“: their own minutes for a whole block, step by step; the drum sander's hours go with all its ways
        klick('#ggfertigung [data-stufe="heute"]'); klick('#ggfertigung [data-falt="messen"]'); m0 = int(zahl()[0]); mess = lambda k, v: (E(f"(() => {{ const e = document.querySelector('#ggfertigung [data-mess={k}]'); e.value = '{v}'; e.dispatchEvent(new Event('change', {{ bubbles: true }})); }})()"), warte(0.2, 3)); mess('planen-o', 600); m1 = int(zahl()[0]); mess('oelen', 200); seite('kette_messen'); m2 = int(zahl()[0]); t = T(); a = J("[GGFKETTE.Z.plan, GGFKETTE.Z.tempo.oelen, document.querySelector('#ggfertigung [data-mess=planen-o]').value]"); E("(() => { const e = document.querySelector('#ggfertigung [data-platz]'); e.value = '4'; e.dispatchEvent(new Event('change', { bubbles: true })); })()"); warte(0.2, 3); eng = E("document.querySelector('#ggfertigung .ff-klemmt').innerText"); klick('#ggfertigung [data-akt="block-merken"]'); warte(0.4, 4); bl = J("SAVE.get('pav-fertigung-v1').bloecke"); klick('#ggfertigung [data-akt="messen-weg"]'); warte(0.2, 3); klick('#ggfertigung [data-akt="block-weg"]'); ck('a block is written down with what it really took a board', len(bl) == 1 and abs(bl[0]['m'] - m2) < 8 and bl[0]['n'] > 10 and J("GGFKETTE.Z.bloecke.length") == 0, json.dumps([bl, m2])); ck('room for four boards to dry: there it jams, else it is their hands', 'beim Ölen' in eng and 'Platz ist für 4' in eng and 'an euren Händen' in E("document.querySelector('#ggfertigung .ff-klemmt').innerText"), eng)
        ck('what they timed for a block: all of it reckons with it, and back to the estimates', m1 > m0 + 3 and m2 > m1 + 2 and a[0] > 1.5 and a[1] > 1.2 and a[2] == '600' and '2 von ' in t and int(zahl()[0]) == m0 and J("[GGFKETTE.Z.plan, Object.keys(GGFKETTE.Z.tempo).length]") == [None, 0], json.dumps([m0, m1, m2, a])); h = E("FMESSEN.blatt(GGFKETTE.E())"); ck('a sheet to take along: every step with a line to write on', all(w in h for w in ('Messblatt', 'Block verleimen', 'Planschleifen, beide Seiten', 'Was hat gehakt?')), h[-600:]); klick('#ggfertigung [data-falt="messen"]')
        klick('#ggfertigung [data-tippauf="nicht"]'); warte(0.2, 3); seite('kette_nicht'); t = T(); ck('what is not worth it, each with its reason', all(q in t for q in ('Planschleifen beim Tischler', 'rund 3 € je Brett', '400 Volt', 'Nur für geräucherte Bretter')) and len(G()['Lohnt sich nicht']) >= 8, t[-1500:])
        # „Haben wir jetzt“: it becomes part of today, everything reckons on from there and it is kept; „doch nicht“ takes it back
        klick('#ggfertigung [data-stufe="heute"]'); klick('#ggfertigung .ffk [data-tippauf="serie"]'); klick('#ggfertigung [data-habe="serie"]'); warte(0.5, 5); seite('kette_haben'); t = T(); n = zahl(); a = J("[GGFKETTE.Z.stufe, GGFKETTE.Z.hat.map(e => e.id), FABLAUF.STUFEN[0].wege['planen-o'], SAVE.get('pav-fertigung-v1').hat.length]")
        ck('what they have by now is part of today, and is kept', a == ['heute', ['serie'], 'serie', 1] and int(n[0]) < m[0] and 'Das habt ihr schon' in t and 'weniger je Brett als am Anfang' in t and 'serie' not in G()['Sofort'], json.dumps([a, n]))
        klick('#ggfertigung [data-nicht="serie"]'); warte(0.5, 5); ck('… and taken back', J("[GGFKETTE.Z.hat.length, FABLAUF.STUFEN[0].wege['planen-o']]") == [0, 'trommel'] and int(zahl()[0]) == m[0], json.dumps(zahl()))
        klick('#ggfertigung [data-falt="presse"]'); E("document.querySelector('#ggfertigung [data-falt=\"presse\"]').scrollIntoView(); 0"); warte(0.2, 3); seite('kette_pressen'); t = T(); ck('three ways to press, cheapest first', 'Hölzer längs' in t and 'Genug Zwingen' in t and 'Pressrahmen, rund 370' in t and J("document.querySelectorAll('#ggfertigung .ff-druck img').length") == 3, t[-900:]); klick('#ggfertigung [data-falt="presse"]')
        klick('#ggfertigung [data-stufe="halb"]'); t = T(); ck('it says where it jams, and that it is not the router', 'Es klemmt' in t and 'Die Fräse bremst nicht' in t, t[:500])
        q = J("(() => { const e = document.querySelector('#ggfertigung .gg-inhalt'); return [e.scrollWidth, e.clientWidth, [...e.querySelectorAll('.ff-stufen button')].map(b => [b.scrollWidth, b.clientWidth])]; })()"); ck('nothing is cut off at the side', q[0] <= q[1] and all(a <= b for a, b in q[2]), json.dumps(q))
        # V36: what a board costs, every size, today and tomorrow (Falko, 24.12., 16:22: „gerne Zeit- und Kostenschätzung“, 19:17: „Je Größe ist doch entscheidend“)
        klick('#ggfertigung [data-stufe="heute"]'); n = J("[...document.querySelectorAll('#ggfertigung .ff-preise tr')].map(r => [...r.children].map(c => c.innerText.trim()))"); e = lambda t: float(t.replace(' €', '').replace('.', '').replace(',', '.')); z = [[e(c) for c in r[1:]] for r in n[1:4]]
        ck('in front: three sizes, three columns; a larger board costs more, a better way less', n[0][1:] == ['Heute', 'Schneller', 'Mit Fräse'] and [r[0].split()[0] for r in n[1:4]] == ['Klein', 'Mittel', 'Groß'] and all(z[0][i] < z[1][i] < z[2][i] for i in range(3)) and all(r[0] > r[1] > r[2] for r in z), json.dumps(n, ensure_ascii=False))
        klick('#ggfertigung .ff-preise [data-br="nimm:300x198x25"]'); a = J("[GGFKETTE.Z.B.l, document.querySelector('#ggfertigung .ff-preise tr.an b').textContent]"); klick('#ggfertigung .ff-preise [data-br="nimm:398x250x30"]'); ck('a click on a row takes that board', a == [300, 'Klein'], json.dumps(a, ensure_ascii=False))
        klick('#ggfertigung [data-akt="satz"]'); warte(1.2, 6); ck('what an hour is worth is one click away', J("document.querySelectorAll('#ggfertigung #ff-satz').length") == 1, ''); klick('#ggfertigung .ff-falt [data-falt="zahlen"]'); klick('#ggfertigung [data-akt="kosten"]'); warte(1.2, 6); seite('kette_kosten'); K = lambda: J("[...document.querySelectorAll('#ggfertigung .ff-kosten tr')].map(r => [...r.children].map(c => c.textContent))"); k = K(); w = lambda name: [e(c.replace('+ ', '')) for c in next(r for r in k if r[0].startswith(name))[1:]]
        summe = [round(sum(w(p)[i] for p in ('Eiche', 'Lieferung', 'Leim', 'Schleifmittel', 'Fräser', 'Karton', 'Pflegeset', 'Benzin')), 2) for i in range(3)]; ck('every item by itself, size by size, and it adds up to the cent – the same sum as in front', k[0][1:] == ['Klein', 'Mittel', 'Groß'] and w('Material') == summe and all(abs(w('Zusammen')[i] - w('Material')[i] - w('Eure Zeit')[i]) < 0.006 for i in range(3)) and all(abs(w('Zusammen')[i] - z[i][0]) < 0.006 for i in range(3)), json.dumps(k, ensure_ascii=False))
        # V37 (Falko, 24.12., 20:04: „Rechne akkurat“): the sum behind every item, what costs extra, and boards that went wrong
        ck('under each item the sum behind it', '14 Platten zu 21,95 €, geteilt durch 20 Bretter' in k[1][0] and w('Lieferung')[:2] == [0, 0] and w('Lieferung')[2] > 1.9, json.dumps(k, ensure_ascii=False))
        vorn = lambda: [e(c) for c in J("[...document.querySelectorAll('#ggfertigung .ff-preise tbody tr')].map(r => r.children[1].innerText.trim())")]; mit = vorn(); rille = w('Saftrille'); klick('#ggfertigung [data-br="extra:rille"]'); ohne = vorn(); ck('groove off with one click: every size is cheaper by what the sheet says', J("GGFKETTE.Z.B.rille") is False and all(abs(mit[i] - ohne[i] - rille[i]) < 0.03 for i in range(3)) and min(rille) > 4, json.dumps([mit, ohne, rille])); klick('#ggfertigung [data-br="extra:rille"]'); klick('#ggfertigung [data-br="extra:schweizer"]'); a = J("GGFKETTE.Z.B.unten"); klick('#ggfertigung [data-br="extra:schweizer"]'); ck('the Swiss edge the same way, and both back', a == 'fase' and J("[GGFKETTE.Z.B.unten, GGFKETTE.Z.B.rille]") == ['schweizer', True] and vorn() == mit, json.dumps([a, vorn(), mit]))
        klick('#ggfertigung [data-falt="messen"]'); gut = lambda v: (E(f"(() => {{ const e = document.querySelector('#ggfertigung [data-gut]'); e.value = '{v}'; e.dispatchEvent(new Event('change', {{ bubbles: true }})); }})()"), warte(0.2, 3)); gut(16); a = J("GGFKETTE.Z.gut"); weniger = vorn(); gut(''); ck('sixteen good ones out of twenty: each of them costs more', abs(a - 0.8) < 1e-9 and weniger[1] > mit[1] * 1.15 and J("GGFKETTE.Z.gut") is None and vorn() == mit, json.dumps([a, weniger, mit]))
        # V38: what is used up, as one sees it in the shop: two blocks for a bucket of glue instead of one and a half; kept, and gone again
        menge = lambda k, v: (E(f"(() => {{ const e = document.querySelector('#ggfertigung [data-menge={k}]'); e.value = '{v}'; e.dispatchEvent(new Event('change', {{ bubbles: true }})); }})()"), warte(0.2, 3)); feld = lambda k: J(f"(e => [e.value, e.placeholder, e.closest('tr').lastElementChild.textContent])(document.querySelector('#ggfertigung [data-menge={k}]'))")
        L = J("[...document.querySelectorAll('#ggfertigung [data-menge]')].map(e => e.dataset.menge)"); a = feld('leim'); menge('leim', 2.8); b1 = feld('leim'); weniger = vorn(); E("document.querySelector('#ggfertigung .ff-menge').scrollIntoView({ block: 'center' })"); seite('kette_verbrauch'); menge('benzin', 40); b2 = feld('benzin'); ck('what they use up: seven things, two blocks more for a bucket and the board is cheaper, more petrol and it costs more', len(L) == 7 and a[0] == '' and b1[0] in ('2.8', '2,8') and e(b1[2]) < e(a[2]) * 0.51 and weniger[1] < mit[1] - 0.4 and b2[0] == '40', json.dumps([L, a, b1, b2, weniger, mit]))
        klick('#ggfertigung [data-akt="messen-weg"]'); warte(0.3, 4); ck('estimated again: as before', vorn() == mit and J("Object.keys(GGFKETTE.Z.reicht).length") == 0 and feld('leim')[0] == '', json.dumps([vorn(), mit])); klick('#ggfertigung [data-falt="messen"]')
        klick('#ggfertigung [data-kosten="stufe"]'); k = K(); seite('kette_kosten_stufe'); ck('or today and tomorrow for this one board', k[0][0].startswith('Mittel') and k[0][1:] == ['Heute', 'Schneller', 'Mit Fräse'] and w('Zusammen') == sorted(w('Zusammen'), reverse=True), json.dumps(k, ensure_ascii=False)); klick('#ggfertigung [data-kosten="groesse"]'); klick('#ggfertigung .ff-falt [data-falt="geld"]'); klick('#ggfertigung [data-stufe="halb"]')
        klick('#ggfertigung [data-gr="block"]'); klick('#ggfertigung [data-schritt="leimen"]'); warte(0.2, 3); seite('kette_schritt'); n0 = zahl()
        klick('#ggfertigung input[data-weg="leimen"][value="zwingen"]'); warte(0.2, 3); n1 = zahl(); ck('another way: more work', int(n1[0]) >= int(n0[0]) and J("GGFKETTE.Z.stufe") == 'eigen', json.dumps([n0, n1]))
        pg.fill('#ggfertigung input[data-zahl="leimen.zwingen.m"]', '40'); pg.keyboard.press('Tab'); warte(0.2, 3); n2 = zahl(); ck('one’s own number counts', int(n2[0]) >= int(n1[0]) + 20, json.dumps([n1, n2]))
        klick('#ggfertigung [data-akt="zahl-weg"]'); klick('#ggfertigung [data-stufe="halb"]')
        # V28: the router trims the sides itself, or the table saw does it before; laid into the corner, its measures typed in
        klick('#ggfertigung [data-gr="fraes"]'); warte(0.2, 3); t = T(); ck('trimming comes first, by the router itself; laying in and turning over stay by hand', 'Seiten besäumen' in t and 'Schaftfräser rundum' in t and 'Maße eintippen' in t and t.index('Seiten besäumen') < t.index('Planen oben') and 'Haube' not in t, t[:900]); seite('kette_fraes'); klick('#ggfertigung [data-gr="fraes"]')
        for f in ('geld', 'zahlen', 'quelle'): klick(f'#ggfertigung [data-falt="{f}"]')
        E("document.querySelector('#ggfertigung .gg-inhalt').scrollTop = 1e6"); warte(0.2, 3); seite('kette_geld'); t = T(); ck('money, own numbers, where the numbers are from', 'Dazu zu kaufen' in t and 'sind angenommen' in t and 'Arbeitstag' in t, t[-600:]); ck('the router alone: its price, from how many boards on it is paid', 'Davon die Fräse allein' in t and '7.000–7.600 €' in t, t[-1500:])
        for f in ('geld', 'zahlen', 'quelle'): klick(f'#ggfertigung [data-falt="{f}"]')
        pg.keyboard.press('Escape'); steps(3); ck('Esc closes the sheet', not J("GGFERTIGUNG.zustand().an"))

    # ---- feat/natur-werkstrom: petrol today, the power stations, the sun, into the garden ----
    def strom():
        """the fold „Strom“ of the sheet; a station, then the fixed system with their modules set into the garden"""
        oeffne(); klick('#ggfertigung [data-stufe="heute"]'); K = lambda: E("document.querySelector('#ggfertigung [data-falt=\"strom\"] span').innerText")
        ck('closed it says what a board costs in petrol', 'Liter Benzin je Brett' in K(), K()); klick('#ggfertigung [data-falt="strom"]'); T = lambda: E("document.querySelector('#ggfertigung .ff-kraft').innerText")
        hin = lambda: (E("document.querySelector('#ggfertigung .ff-kraft').scrollIntoView(); 0"), warte(0.2, 3))
        eng = lambda: J("(() => { const e = document.querySelector('#ggfertigung .gg-inhalt'); return [e.scrollWidth - e.clientWidth, [...e.querySelectorAll('.ff-kraft .ff-stufen button, .ff-kl b, .ff-kl span')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent)]; })()")
        hin(); seite('strom_heute'); t = T(); ck('today: litres a board and a block, every machine with the station it would need', all(w in t for w in ('Liter Benzin', 'Für einen Block', 'Blockbandsäge', 'Trommelschleifer', 'ab 2 kWh mit Sanftanlauf', 'Portalfräse', 'ab 4 kWh')), t[:900])
        ck('… and what it takes to do without petrol', 'Ganz ohne Benzin' in t and 'genügt' in t, t[900:1700]); e = eng(); ck('nothing cut off', e[0] <= 1 and not e[1], json.dumps(e, ensure_ascii=False))
        for q, worte in (('s1', ('bleiben am Generator', 'zu schwach')), ('s2', ('ganz ohne Benzin', 'Für die Portalfräse ist sie zu schwach', 'mit Sanftanlauf')), ('s3', ('ganz ohne Benzin', 'Juni', 'Oktober', 'Dezember', 'Bezahlt ist es nach')), ('fest', ('Elektriker', 'ganz ohne Benzin'))):
            klick(f'#ggfertigung [data-kraft="q:{q}"]'); hin(); seite('strom_' + q); t = T(); e = eng(); ck(f'{q}: what it drives, how long, what it costs', all(w in t for w in worte), t[:1200]); ck(f'{q}: nothing cut off', e[0] <= 1 and not e[1], json.dumps(e, ensure_ascii=False))
        # fewer modules: longer until the battery is full, less money
        z = lambda: J("[GGFSTROM.rechne(GGFKETTE.rechnung().J)].map(r => [r.n, r.eur, r.monate[1].voll])[0]"); klick('#ggfertigung [data-kraft="q:s3"]'); a = z(); klick('#ggfertigung [data-kraft="n:2"]'); b2 = z(); ck('two modules instead of four', a[0] == 4 and b2[0] == 2 and b2[1] < a[1] and b2[2] > a[2], json.dumps([a, b2])); klick('#ggfertigung [data-kraft="n:4"]')
        # into the garden, in one step
        n0 = J("GBAU.state.items.length"); S = "GBAU.state.items.filter(q => /^vs-(station|zentrale|modul)$/.test(q.typ) || q.typ === 'leitung').map(q => [q.typ, q.o.produkt || q.o.sys || '', q.o.anz || '', q.id])"
        vor = J(S); P0 = J("VSTROM.pruefe(GGVS.graph()).filter(p => p.lv === 2).map(p => p.text)")
        klick('#ggfertigung [data-kraft="ein"]'); steps(10); warte(0.6, 8); L = [q for q in J(S) if q not in vor]; print('     ', json.dumps(L, ensure_ascii=False), flush=True)
        weit = J("(() => { const N = GGVS.graph(), w = N.knoten.get('b:werkstatt').p; return GBAU.state.items.filter(q => q.typ === 'vs-modul').map(q => Math.round(Math.hypot(q.x - w[0], q.y - w[1]))); })()"); ck('the modules lie near the workshop', max(weit) <= 20, str(weit))
        ck('a station, two fields of modules and their cables stand in the draft', [q[0] for q in L].count('vs-station') == 1 and sum(int(q[2] or 0) for q in L if q[0] == 'vs-modul') == 4 and [q[0] for q in L].count('leitung') >= 2, json.dumps(L, ensure_ascii=False))
        P1 = [p for p in J("VSTROM.pruefe(GGVS.graph()).filter(p => p.lv === 2).map(p => p.text)") if p not in P0]; ck('the check of the supply finds nothing dangerous', not P1, json.dumps(P1, ensure_ascii=False)); print('      hints', json.dumps(J("VSTROM.pruefe(GGVS.graph()).filter(p => p.lv < 2).map(p => p.text)"), ensure_ascii=False)[:700], flush=True)
        r2 = J("(r => [!!r.echt, r.monate.map(e => +e.tag.toFixed(2))])(GGFSTROM.rechne(GGFKETTE.rechnung().J))"); ck('the sheet now reckons with the sun at that place', r2[0] and 'mit dem Platz im Garten' in T() and 0.3 < r2[1][0] < 8, json.dumps(r2))
        for _ in range(8): steps(8); time.sleep(0.1)
        bild('strom_garten_station')
        klick('#ggfertigung [data-kraft="q:fest"]') if J("GGFERTIGUNG.zustand().an") else (oeffne(), klick('#ggfertigung [data-kraft="q:fest"]')); klick('#ggfertigung [data-kraft="ein"]'); steps(10); warte(0.6, 8); L = [q for q in J(S) if q not in vor]; print('     ', json.dumps(L, ensure_ascii=False), flush=True)
        ck('the fixed system takes the place of the station', not [q for q in L if q[0] == 'vs-station'] and [q[1] for q in L if q[0] == 'vs-zentrale'] == ['48x2g'] and sum(int(q[2] or 0) for q in L if q[0] == 'vs-modul') == 6, json.dumps(L, ensure_ascii=False))
        P1 = [p for p in J("VSTROM.pruefe(GGVS.graph()).filter(p => p.lv === 2).map(p => p.text)") if p not in P0]; ck('… nothing dangerous either', not P1, json.dumps(P1, ensure_ascii=False))
        for _ in range(8): steps(8); time.sleep(0.1)
        bild('strom_garten_fest'); pg.keyboard.press('Control+z'); steps(6); pg.keyboard.press('Control+z'); steps(6); ck('two steps back: the garden is as before', J("GBAU.state.items.length") == n0, str([J("GBAU.state.items.length"), n0]))
        if not J("GGFERTIGUNG.zustand().an"): oeffne()
        klick('#ggfertigung [data-kraft="q:benzin"]'); klick('#ggfertigung [data-falt="strom"]'); ck('… and the generator again', 'Liter Benzin' in K(), K())
    # ---- V34: who does what when, alone or in pairs; how far everything is carried, the workshop stood anew ----
    def aufbau():
        oeffne(); klick('#ggfertigung [data-stufe="heute"]'); klick('#ggfertigung [data-falt="lauf"]'); warte(0.2, 3); seite('aufbau_plan')
        T = lambda: E("document.querySelector('#ggfertigung [data-falt=\"lauf\"]').parentNode.innerText"); t = T()
        ck('a block for two: when it is sanded, when the oil is dry, when it is packed', 'Zu zweit ist ein Block' in t and 'Geschliffen am' in t and 'das Öl trocken am' in t and 'alles verpackt am' in t, t[:420])
        q = J("""(() => { const B = [...document.querySelectorAll('#ggfertigung .ffl-bahn')], w = document.querySelector('#ggfertigung .gg-inhalt');
            return { tage: B.length, balken: B.map(b => b.querySelectorAll('i').length), raus: B.flatMap(b => { const r = b.getBoundingClientRect(); return [...b.querySelectorAll('i')].filter(i => { const e = i.getBoundingClientRect(); return e.left < r.left - 1 || e.right > r.right + 1 || e.bottom > r.bottom + 1; }); }).length, breit: [w.scrollWidth, w.clientWidth] }; })()""")
        ck('the days as bars, each inside its day, nothing wider than the sheet', q['tage'] >= 3 and min(q['balken']) > 0 and q['raus'] == 0 and q['breit'][0] <= q['breit'][1] + 1, json.dumps(q))
        wann = lambda: J("(p => [p.schliff, p.ende, p.o.leute, p.o.bloecke, p.stunden.map(v => +v.toFixed(1))])(GGFLAUF.plan(GGFKETTE.rechnung().J))"); zwei = wann()
        klick('#ggfertigung [data-lauf-leute="1"]'); warte(0.1, 2); allein = wann(); t = T(); ck('alone it takes longer, and one glues in two goes', 'Allein ist ein Block' in t and allein[0] > zwei[0] and 'in zwei Hälften' in t, json.dumps([zwei, allein])); seite('aufbau_allein')
        klick('#ggfertigung [data-lauf-leute="2"]'); klick('#ggfertigung label[for="ffl-abend"]'); warte(0.1, 2); abend = wann(); ck('glued the evening before: sooner done', abend[0] < zwei[0] and 'Fr' in J("[...document.querySelectorAll('#ggfertigung .ffl-tag > b')].map(b => b.firstChild.textContent)"), json.dumps([zwei, abend])); seite('aufbau_abend')
        klick('#ggfertigung [data-lauf-bloecke="2"]'); klick('#ggfertigung [data-lauf-wann="taeglich"]'); warte(0.1, 2); t = T(); ck('two blocks, every day', 'sind zwei Blöcke in' in t and 'Tagen' in t, t[:300])
        klick('#ggfertigung [data-lauf-bloecke="1"]'); klick('#ggfertigung [data-lauf-wann="wochenende"]'); ids = J("[...document.querySelectorAll('#ggfertigung [data-lauf]')].map(e => e.dataset.lauf)"); ck('at most four things that make it easier', 2 <= len(ids) <= 4 and 'abend' in ids, json.dumps(ids))
        m0 = J("GGFKETTE.rechnung().J.m"); klick('#ggfertigung #fft-packen'); warte(0.1, 2); m1 = J("[GGFKETTE.rechnung().J.m, GGFKETTE.wege().kontrolle, GGFKETTE.wege().verpacken]"); ck('a place to check and pack counts in the whole sheet', m1[0] < m0 - 3 and m1[1:] == ['lehre', 'platz'], json.dumps([m0, m1])); klick('#ggfertigung #fft-packen')
        ck('… and off again: today’s way', J("GGFKETTE.Z.stufe") == 'heute', str(J("GGFKETTE.Z.stufe")))
        # the ways lie on the floor, the roof is off while one looks
        lage = lambda: J("Object.fromEntries(WPLATZ.liste().map(E => [E.key, [E.x, E.y, E.az].map(v => +v.toFixed(2))]))"); L0 = lage(); n0 = J("[WPLATZ.pruefe().length, Math.round(GGFLAUF.wege(GGFKETTE.rechnung().J).m)]")
        klick('#ggfertigung [data-akt="lauf-wege"]'); [steps(2) for _ in range(22)]; E("document.querySelector('#ggfertigung [data-akt=\"lauf-wege\"]').scrollIntoView({ block: 'center' }); 0"); warte(0.4, 6); seite('aufbau_wege'); z = J("[!!GGFLAUF.band && GGFLAUF.band.children.length, GGWERK.dach, document.querySelectorAll('#ggfertigung .ffl-orte li').length]")
        ck('the ways on the floor, numbered as in the sheet, the roof off', z[0] == 2 and z[1] and z[2] >= 5, json.dumps(z))
        klick('#ggfertigung [data-akt="lauf-um"]')
        for _ in range(240):
            if not J("GGFLAUF.F.laeuft"): break
            time.sleep(0.25)
        warte(0.6, 8); L1 = lage(); n1 = J("[WPLATZ.pruefe().length, Math.round(GGFLAUF.wege(GGFKETTE.rechnung().J).m)]"); weg = [k for k in L0 if L0[k] != L1.get(k)]; seite('aufbau_neu')
        ck('stood anew: shorter ways, less in the way, the band saw where it was', len(weg) >= 3 and 'h:ws-saege' not in weg and n1[0] < n0[0] and n1[1] < n0[1], json.dumps([n0, n1, weg]))
        if E("!!(window.GG && GG.ansicht)"): E("GG.ansicht('fuss', { fokus: { art: 'bestand', id: 'werkstatt' } }); 0"); warte(1.2, 24); seite('aufbau_fuss'); E("GG.ansicht('vogel'); 0"); warte(0.8, 10)
        if not J("GGFERTIGUNG.zustand().an"): oeffne()
        if E("!!document.querySelector('#ggfertigung [data-akt=\"lauf-zurueck\"]')"): klick('#ggfertigung [data-akt="lauf-zurueck"]')
        warte(0.6, 6); L2 = lage(); ck('one click and everything stands as before', all(max(abs(a - b) for a, b in zip(L0[k], L2[k])) < 0.03 for k in L0), json.dumps([k for k in L0 if L0[k] != L2[k]]))
        pg.keyboard.press('Escape'); steps(4); ck('the sheet closed: no lines, the roof is on again', not J("GGFERTIGUNG.zustand().an") and not J("!!GGFLAUF.band") and not J("GGWERK.dach"), json.dumps(J("[!!GGFLAUF.band, GGWERK.dach]")))

    # ---- set up: a stage under its roof in one step ----
    def einrichten():
        # (the big board, whatever a part before this one left: the middle one is too thin for the pads of the arm, FZELLE.kann)
        E("Object.assign(GGFKETTE.Z.B, { l: 498, b: 300, h: 35, holz: 'eiche', gravur: '', rille: true, unten: 'schweizer' }); GGFKETTE.merke(); 0"); n0 = J("GBAU.state.items.length")
        for st in ('halb', 'zelle', 'linie'):
            oeffne(); klick(f'#ggfertigung [data-stufe="{st}"]'); t0 = time.time(); E("GGFERTIGUNG.einrichten(); 0"); print('      set in', round(time.time() - t0, 1), 's', flush=True)
            for _ in range(8): steps(8); time.sleep(0.15)
            s = J("GGFPLATZ.steht()"); n = J("GBAU.state.items.length"); print('     ', st, json.dumps(s), n - n0, flush=True); ck(f'{st}: it stands, the one before is gone', bool(s) and s['stufe'] == st and n - n0 == len(s['keys']), json.dumps([s, n0, n])); ck(f'{st}: the way of the wood lies on the floor', E("!!GGFPLATZ.band"))
            eng = J("WPLATZ.pruefe().filter(w => w.key.startsWith('g:')).map(w => w.text)"); print('      eng', json.dumps(eng, ensure_ascii=False)[:600], 'hints', json.dumps(J("(GG.hinweise ? (Array.isArray(GG.hinweise()) ? GG.hinweise().map(h => h.text || h.t || String(h)) : []) : [])"), ensure_ascii=False)[:900], flush=True); seite('ein_' + st); q = J("(e => [e.scrollWidth, e.clientWidth])(document.querySelector('#ggfertigung .ff-knoepfe'))"); ck(f'{st}: no button is cut off', q[0] <= q[1], json.dumps(q))
            v = J("(() => { const s = GGFPLATZ.steht(), it = GBAU.state.items.find(q => 'g:' + q.id === s.keys[0]), r = v => Math.round(v * 100) / 100, L = GB3D.LIVE.get(it.id).group.children.filter(m => m.userData.dachhaut), P = GAME.P, S = GPLAN.site(); return { ort: [it.x, it.y, it.az], nahe: WPLATZ.gebaeude() && [WPLATZ.gebaeude().x, WPLATZ.gebaeude().y].map(r), zu: GGFPLATZ.F.zu, blick: [P.az, P.el, P.r, ...P.tgt].map(r), haut: L.length, dachzu: L.filter(m => m.visible).length, baum: S.trees.filter(t => Math.hypot(t[0] - it.x, t[1] - it.y) < 20).map(t => t.slice(0, 4).map(r)) }; })()"); print('      place', json.dumps(v), flush=True)
            ck(f'{st}: a free view into it, its roof open', v['zu'] < 0.25 and v['haut'] > 0 and v['dachzu'] == 0, json.dumps(v)); t = json.dumps(J("GBAU.warnings.filter(w => GGFPLATZ.steht().keys.includes('g:' + w.id)).map(w => w.lvl + ': ' + w.text)"), ensure_ascii=False); print('      adviser', t[:900], flush=True); ck(f'{st}: the adviser has nothing against hall and machines', 'warn: ' not in t and 'hält so nicht' not in t and 'überschneiden' not in t, t[:900]); ck(f'{st}: the roof runs along with the rails of the mill', abs(((v['ort'][2] - J("GGFBLOCK.ort().az")) % 90 + 45) % 90 - 45) < 0.1, json.dumps(v['ort']))
            # V42: what the film shows stands there, and the film finds every bit of it: a thing for every place, within a centimetre of where the plan has it, nothing that must stay dry in the rain
            f = J("(() => { const st = GGFPLATZ.steht().stufe, V = GGFPLATZ.entwurf(st), L = V.plan.L.filter(e => !e.aussen && e.id !== 'saege'), leer = GGFPLATZ.entwurf(st, { ohne: GGFPLATZ.steht().keys }), r = v => Math.round(v * 1000) / 1000; return { ohne: L.filter(e => !V.G.dinge[e.id]).map(e => e.id), weit: L.map(e => { const q = leer.plan.ort[e.id]; return q ? [e.id, r(Math.hypot(q.x - e.x, q.y - e.y)), r(Math.abs(((q.az - e.az + 540) % 360) - 180))] : [e.id, 9, 9]; }).filter(q => q[1] > 0.02 || q[2] > 0.5), nass: GBAU.state.items.filter(q => GGFPLATZ.steht().keys.includes('g:' + q.id) && GGFDACH.nass('g:' + q.id) === 'muss').map(q => q.typ), wagen: Object.keys(V.G.dinge).filter(k => k.startsWith('park')) }; })()")
            print('      film', json.dumps(f), flush=True); ck(f'{st}: the film finds every thing where it has it itself', not f['ohne'] and not f['weit'] and f['wagen'], json.dumps(f)); ck(f'{st}: what must stay dry stands under a roof', not f['nass'], json.dumps(f['nass']))
            E("(() => { const P = GAME.P; GG.schau(P.tgt[0], P.tgt[1], P.tgt[2] - 0.1, 6.6, 15); })()"); steps(10); warte(0.3, 5); bild('ein_' + st + '_nah')
            # through the hall with the wood: stop by stop, back to the sheet
            m0 = E("document.querySelector('#ggfertigung .ff-gross b').textContent"); E("GGFERTIGUNG.folgen(); 0"); steps(10); W = J("({ an: GGFWEG.S.an, L: GGFWEG.S.L.map(h => [h.typ, h.name, Math.round(h.m * 10) / 10, h.w]), blatt: GGFERTIGUNG.zustand().an })"); print('      stops', json.dumps(W, ensure_ascii=False), flush=True); ck(f'{st}: the walk along the machines starts at the panels', W['an'] and not W['blatt'] and len(W['L']) >= 5 and W['L'][0][0] == 'ws-plattenwagen' and not any('Gravur' in h[1] for h in W['L']), json.dumps(W, ensure_ascii=False))  # (V37: no stop at the laser, nobody has ordered a name)
            zuviel = []
            for i, h in enumerate(W['L']):
                E(f"GGFWEG.geh({i}); 0"); steps(40, 0.1); o = J(f"GGFWEG.S.O[{i}].zu"); t = E("document.querySelector('#ggfweg .ggf-schluss').innerText"); zuviel += [h[0]] if o > 0.2 or not t.strip() else []; seite(f'weg_{st}_{i + 1:02d}') if st == 'zelle' or i in (1, 3, 5) else None
            ck(f'{st}: every machine is seen, every stop has its numbers', not zuviel, json.dumps(zuviel)); E("(() => { GGFWEG.S.lauf = true; })()"); steps(90, 0.1); s = J("({ ende: GGFWEG.S.ende, t: document.querySelector('#ggfweg .ggf-schluss').innerText, was: document.querySelector('#ggfweg .ggf-was').innerText })"); seite(f'weg_{st}_ende'); ck(f'{st}: it ends with the number of the sheet', s['ende'] and m0 in s['t'], json.dumps([m0, s], ensure_ascii=False))
            if st == 'halb':
                j = next(i for i, h in enumerate(W['L']) if h[0] == 'fert-fraese'); E(f"GGFWEG.geh({j}); 0"); steps(30, 0.1); klick('#ggfweg [data-w="fraese"]'); warte(0.5, 6); a1 = J("[GGFRAESE.S.an, GGFWEG.S.an]"); pg.keyboard.press('Escape'); warte(0.4, 6); a2 = J("[GGFRAESE.S.an, GGFWEG.S.an, GGFWEG.S.i]"); ck('from the walk to the router at work and back to the same stop', a1 == [True, False] and a2 == [False, True, j], json.dumps([a1, a2, j]))
            pg.keyboard.press('Escape'); steps(6); ck(f'{st}: Esc leads back to the sheet', not E("GGFWEG.S.an") and J("GGFERTIGUNG.zustand().an") and not E("document.body.dataset.ggfweg"), '')
            if st != 'zelle': continue
            # nobody lays it in here: the arm takes it off the magazine
            klick('#ggfertigung [data-akt="fraese"]'); warte(0.8, 8); ck('the arm serves the router', bool(J("GGFRAESE.S.arm")) and E("!!GGFARM.S.H"), str(J("GGFRAESE.S.arm")))
            for sid, u, name in (('einlegen', 0.24, 'arm_hebt'), ('einlegen', 0.42, 'arm_schwenkt'), ('einlegen', 0.73, 'arm_einlegen'), ('wenden', 0.5, 'arm_wenden'), ('entnehmen', 0.8, 'arm_ablegen')): zu(sid, u, 24); seite(name)
            ck('its yoke holds the board by both narrow sides', E("(() => { const c = GGFRAESE.netz.o.position, W = GGFARM.S.lage.W, d = Math.hypot(c.x - W[0], -c.z - W[1]); return Math.abs(d - GGFARM.S.D) < 0.02; })()") and J("GGFARM.S.weit") < 1.17, str(J("[GGFARM.S.weit, GGFARM.S.D]")))
            E("GGFRAESE.springe(GGFRAESE.S.prog.t - 0.2); GGFRAESE.tempo(10); GGFRAESE.lauf(true); 0"); steps(62); seite('arm_fertig'); E("GGFRAESE.springe(0); 0"); steps(2)
            # … and on into the evening (at ten it stops: an open machine is loud)
            E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 21 * 60 + 40; DN.update(true); 0"); steps(4); zu('einlegen', 0.42, 24); seite('abend_arm'); zu('planen-A', 0.6, 26); seite('abend_fraese')
            E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 14 * 60; DN.update(true); 0"); steps(4)
            pg.keyboard.press('Escape'); steps(4); ck('closed: the still arm stands there again', not E("!!GGFARM.S.H") and E("(() => { let v = 0; GB3D.LIVE.get(GBAU.state.items.find(q => q.typ === 'fert-arm').id).group.traverse(m => { if (m.isMesh && m.visible) v++; }); return v; })()") > 1)
        c = J("(() => { const i = GAME.R.info; i.autoReset = false; i.reset(); GAME.shot(); const a = [i.render.calls, i.render.triangles]; i.autoReset = true; return a; })()"); print('      calls and triangles', c, flush=True)
        # V42: whoever moves a machine changes the ways, and the film plays there; one „Rückgängig“ and it is as before
        W = lambda: J("(V => [V.plan.ort.kamera.x, V.plan.ort.kamera.y, Math.round(V.m)])(GGFPLATZ.entwurf(GGFPLATZ.steht().stufe))"); a = W()
        E("(() => { const it = GBAU.state.items.find(q => q.typ === 'fert-kamera'); WPLATZ.setze('g:' + it.id, { x: it.x + 1.5, y: it.y + 0.6 }); })()"); steps(6); warte(0.5, 6); b2 = W(); seite('ein_verschoben')
        ck('a machine moved: its place in the film moves with it, the ways are others', abs(((a[0] - b2[0]) ** 2 + (a[1] - b2[1]) ** 2) ** 0.5 - 1.616) < 0.03 and a[2] != b2[2], json.dumps([a, b2])); pg.keyboard.press('Control+z'); steps(6); warte(0.4, 5); ck('… and back', abs(W()[0] - a[0]) < 0.02, json.dumps([a, W()]))
        klick('#ggfertigung [data-akt="weg"]'); warte(0.3, 5); ck('put away again', J("GBAU.state.items.length") == n0 and not E("!!GGFPLATZ.band"), str(J("GBAU.state.items.length")))
        # ---- the rain: a machine by itself under the open sky says so, one button roofs it and its neighbour ----
        pg.keyboard.press('Escape'); steps(4)
        wo = J("(() => { const P = GGFBLOCK.ort(), p = WPREIN.welt(P, -9, 9), q = WPREIN.welt(P, -6.4, 9); const k = WPLATZ.setzeAlle([{ typ: 'fert-fraese', x: p[0], y: p[1], az: P.az, o: {} }, { typ: 'fert-oeltisch', x: q[0], y: q[1], az: P.az, o: { mit: 'regal' } }], 'Probe'); GB3D.sync(GBAU.state.items); GG.ansicht('vogel', { x: p[0], y: p[1], r: 9 }); return k; })()"); steps(10); warte(1.2, 12)
        E(f"GG.waehle('bau', +'{wo[0]}'.slice(2)); 0"); steps(6); warte(0.4, 5); t = E("(document.querySelector('.ggf-regen') || { innerText: '' }).innerText"); seite('regen'); print('      ', t.replace('\n', ' | '), flush=True)
        ck('in the rain: one quiet sentence and a button', 'Steht im Freien. Bei Regen abdecken oder überdachen.' in t and 'Überdachung dazu' in t and '€' in t and 'Bauamt' in t, t)
        n1 = J("GBAU.state.items.length"); klick('.ggf-regen [data-ggdach="dach"]'); steps(8); warte(0.6, 8); d = J(f"({{ n: GBAU.state.items.length, nass: {json.dumps(wo)}.map(k => GGFDACH.nass(k)), typ: GBAU.state.items[GBAU.state.items.length - 1].typ, warn: GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.text), da: !!document.querySelector('.ggf-regen') }})"); seite('regen_dach')
        ck('a roof over both, the sentence is gone, nothing against it', d['n'] == n1 + 1 and d['nass'] == ['', ''] and d['typ'] == 'werkschuppen' and not d['da'] and not [w for w in d['warn'] if 'schneide' in w or 'hält so nicht' in w], json.dumps(d, ensure_ascii=False))
        pg.keyboard.press('Control+z'); steps(5); ck('one step back: only the roof goes', J("GBAU.state.items.length") == n1, str(J("GBAU.state.items.length"))); pg.keyboard.press('Control+z'); steps(5); ck('… and the two machines', J("GBAU.state.items.length") == n0, str(J("GBAU.state.items.length")))
        if E("!!(window.GG && GG.ansicht)"): E("GG.waehle(null); GG.ansicht('vogel'); 0"); warte(0.8, 10)

    # ---- the board designed: the board itself hangs in the picture and follows the finger ----
    def brett():
        oeffne()
        if not E("!!document.querySelector('#ggfertigung .ffb')"): klick('#ggfertigung [data-falt="brett"]')
        for _ in range(30): steps(3)
        ck('no board hangs in the picture before one asks for it', not J("GGFBRETT.S.an")); klick('#ggfertigung [data-br="zeig:1"]'); steps(3)
        z = J("({ an: GGFBRETT.S.an, da: !!GGFBRETT.S.m && GGFBRETT.S.G.visible, tri: GGFBRETT.S.m.geometry.index.count / 3 })"); ck('the board hangs beside the sheet', z['an'] and z['da'] and z['tri'] > 800, json.dumps(z)); seite('brett')
        q = J("(() => { const b = GGFBRETT.S.G.position.clone().project(GAME.cam || cam), W = document.getElementById('stage').clientWidth; return [(b.x + 1) / 2 * W, b.y]; })()") if E("typeof GAME.cam !== 'undefined' || typeof cam !== 'undefined'") else None; print('      where', q, flush=True)
        t0 = E("document.querySelector('.ffb-kurz').innerText"); klick('#ggfertigung [data-br="nimm:300x198x25"]'); steps(20); t1 = E("document.querySelector('.ffb-kurz').innerText"); ck('a smaller board: fewer minutes, less weight', t0 != t1 and J("GGFKETTE.Z.B.l") == 300, json.dumps([t0, t1], ensure_ascii=False)); klick('#ggfertigung [data-br="nimm:398x250x30"]')
        klick('#ggfertigung [data-br="holz:raeucher"]'); klick('#ggfertigung [data-br="muster:streifen"]'); klick('#ggfertigung [data-br="rr:8"]')
        for _ in range(16): steps(4)
        seite('brett_streifen'); v = E("GGFBRETT.S.m.geometry.attributes.position.array.join().length")
        E("(() => { const r = document.getElementById('ffb-tief'); r.value = 18; r.dispatchEvent(new Event('input', { bubbles: true })); })()"); steps(3); ck('while a slider moves the form follows', E("GGFBRETT.S.m.geometry.attributes.position.array.join().length") != v and J("GGFKETTE.Z.B.tief") > 14, str(J("GGFKETTE.Z.B")))
        E("document.getElementById('ffb-tief').dispatchEvent(new Event('change', { bubbles: true }))")
        for _ in range(14): steps(4)
        seite('brett_unten'); h = E("FBLATT.blatt(GGFKETTE.Z.B, { mass: 'tippen' })"); ck('the sheet for the shop: blank, corner, measures to type in, magazine, order, what to look at', all(w in h for w in ('Rohling', 'Ecke am Anschlag', 'eintippen', 'Magazin', 'Ablauf', 'Vor dem Start', '8 bar', 'Not-Halt', 'in der Luft', '39,8 × 25', 'Scheibe vom Block')), h[:200])
        open(os.path.join(OUT, 'ruestblatt.html'), 'w', encoding='utf8').write(h); p2 = b.new_page(viewport={'width': 794, 'height': 1123}); p2.set_content(h); p2.screenshot(path=os.path.join(OUT, 'ruestblatt.png'), full_page=True); breit = p2.evaluate("[document.documentElement.scrollWidth, innerWidth]"); ck('nothing on it runs over the side', breit[0] <= breit[1], json.dumps(breit)); n = 0
        try: p2.pdf(path=os.path.join(OUT, 'ruestblatt.pdf'), prefer_css_page_size=True); n = open(os.path.join(OUT, 'ruestblatt.pdf'), 'rb').read().count(b'/Type /Page\n')
        except Exception as ex: print('note no pdf here', repr(ex)[:200], flush=True)
        print('      pages', n, flush=True); ck('both sides of one sheet of paper, no more', n <= 2, str(n)); p2.close()
        # V27c: what the router cannot take is never cut down in silence; every millimetre can be typed
        def tippe(k, v): pg.fill(f'#ggfertigung input[data-bs="{k}"][data-cm]', v); pg.keyboard.press('Tab'); warte(0.2, 3)
        vor = J("GGFKETTE.Z.B"); tippe('l', '72'); w = E("document.querySelector('#ggfertigung [data-bz=zu]').innerText"); seite('brett_zu_gross'); ck('too long: a sentence, a proposal, the board stays as it was', 'zu groß' in w and 'nehmen' in w and J("GGFKETTE.Z.B") == vor and E("document.querySelector('#ggfertigung .ffb [data-akt=fraese]').disabled"), json.dumps([w, vor], ensure_ascii=False))
        klick('#ggfertigung [data-bz="zu"] [data-br^="nimm"]'); ck('one click takes what fits', J("GGFKETTE.Z.B.l") == 598 and not E("document.querySelector('#ggfertigung [data-bz=zu]').innerText.trim()"), str(J("GGFKETTE.Z.B"))); tippe('l', '43.7'); ck('typed to the millimetre', J("GGFKETTE.Z.B.l") == 437, str(J("GGFKETTE.Z.B.l")))
        klick('#ggfertigung [data-br="messen:taster"]'); w = E("document.querySelector('#ggfertigung .ffb').innerText"); ck('the probe: it is said that it needs a program of its own', 'eigenes Messprogramm' in w, w[-500:]); klick('#ggfertigung [data-br="messen:tippen"]')
        klick('#ggfertigung [data-br="holz:eiche"]'); klick('#ggfertigung [data-br="muster:block"]'); klick('#ggfertigung [data-br="rr:6"]'); klick('#ggfertigung [data-br="nimm:498x300x35"]'); klick('#ggfertigung [data-falt="brett"]'); steps(3); ck('closed: the picture is free again', not E("GGFBRETT.S.G.visible"))

    try:
        teil('kette', kette); teil('ideen', ideen); teil('ganz', ganz); teil('platz', platz); teil('strom', strom); teil('aufbau', aufbau); teil('einrichten', einrichten); teil('brett', brett); teil('fraese', fraese); teil('block', block, False); teil('block_a', block_a); teil('block_b', block_b); teil('block_c', block_c); teil('hand', hand); teil('zusehen', zusehen, False); teil('zusehen_a', zusehen_a); teil('zusehen_b', zusehen_b); teil('zusehen_c', zusehen_c); teil('durch', durch)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()

# natur-ernte (23.12.2026): the bloom calendar, and from the bed to the plate, at the garden's real place (?gg&lage=echt&modus=garten).
# Falko ticked: „Vom Beet auf den Teller – Kräuter und Gemüse ernten, trocknen, einkochen, am Feuer kochen“ and „Blühkalender – was wann blüht, wo Lücken
# sind, welche Pflanze sie füllt“. Pictures: out/natur_ernte/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9226 --serve natur_ernte:bluete
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_ernte')
ck = lib.Checks('natur_ernte')
T0 = time.time()
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 768, errs, tier='mittel'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    def warte(sec=0.4, n=6): time.sleep(sec); steps(n)
    def bild(name, v=None):
        if v: E(v + '; 0'); steps(3); E(v + '; 0')
        lib.shot(pg, OUT, name); print('shot', name, round(time.time() - T0), 's', flush=True)
    def seite(name): lib.page_shot(pg, OUT, name)
    def klick(sel):
        """a real click; where the machine is too slow for one, a click by script (said)"""
        try: pg.click(sel, timeout=120000)
        except Exception as ex: print('note click by script', sel, repr(ex)[:900], flush=True); E(f"document.querySelector({json.dumps(sel)}).click()")
        steps(2)
    def fuss(x, y, yaw, pitch, fov=60, h=1.6): return f"GAME.view({x}, {y}, KERN.ground({x}, {y}) + {h}, {yaw}, {pitch}, {fov})"
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
    E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 14 * 60; DN.update(true); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
    pg.wait_for_function("GPLAN.ready", timeout=90000); steps(6); lib.settle_light(pg)
    print(J("({ tier: GAME.RENDER.tier, on: GG.on, doy: GBKARTEN.doy(), n: GBAU.state.items.length, pf: GPLAN.state.items.length })"), round(time.time() - T0), 's', flush=True)
    def teil(name, f):
        if NUR and name not in NUR: return
        n0 = len(errs); print('---', name, round(time.time() - T0), 's', flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))
    TAG = "(() => { const d = new Date((DN.jdOf(CLOCK.t) - 2440587.5) * 864e5); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; })()"

    def bluete():
        p0, t0 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"), J(TAG)
        lib.werkzeug(pg, 'bluete', timeout=120000); steps(2); warte(1.2, 8); warte(0.6, 6)
        z = J("GGBLUETE.zustand()"); print('     ', json.dumps(z, ensure_ascii=False)[:900], flush=True)
        ck('one click on „Blühkalender“ opens the sheet; the old trees stand in it', z['an'] and any(q['name'] == 'Apfelbaum' for q in z['zeilen']) and any(q['name'] == 'Kirschbaum' for q in z['zeilen']), json.dumps([q['name'] for q in z['zeilen']], ensure_ascii=False))
        ck('the garden of today has a gap all summer, three plants fill it', [i + 1 for i, s in enumerate(z['monate']) if s == 'luecke'] == [6, 7, 8, 9, 10] and len(z['vorschlaege']) == 3, json.dumps(z['monate']))
        frei = J("(() => { const a = document.getElementById('ggbluete').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return [Math.round(a.top - s.top), Math.round(a.height), document.getElementById('ggbib').offsetParent === null]; })()")
        ck('the garden stays in view above the sheet, the library makes room', frei[0] > 300 and frei[2], json.dumps(frei)); seite('kalender_heute')
        # the mouse over May: the garden blooms in May, away from it everything is as before
        r = J("(() => { const r = document.querySelector('#ggbluete [data-m=\"5\"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        pg.mouse.move(r[0], r[1]); warte(0.5, 8); lib.settle_light(pg); d = J(TAG); z = J("GGBLUETE.zustand()")
        ck('the mouse over May shows the garden on the best day of May', d[1] == 5 and 3 <= d[2] <= 29 and z['zeigt'] == 5, json.dumps([t0, d])); seite('kalender_mai'); bild('mai_vogel')
        pg.mouse.move(640, 200); warte(0.6, 6); d = J(TAG); ck('away from it the garden has its own day again', d == t0, json.dumps([t0, d]))
        # one click sets the first suggestion at a good place; one step back takes the whole group away
        v = z['vorschlaege'] or J("GGBLUETE.zustand().vorschlaege"); n0 = J("GPLAN.state.items.length")
        klick(f'#ggbluete [data-setz="{v[0]}"]'); warte(1.0, 10); warte(0.4, 6); lib.settle_light(pg)
        L = J("GPLAN.state.items.map(i => [i.id, +i.x.toFixed(2), +i.y.toFixed(2)])"); z = J("GGBLUETE.zustand()")
        ck('„Setzen“ plants a group of it', len(L) - n0 >= 1 and all(i[0] == v[0] for i in L[n0:]), json.dumps(L[n0:]))
        ck('… inside the garden, and the adviser has nothing against it', all(J(f"GPRULESX.inPoly({x}, {y}, GPLAN.site().boundary)") for _, x, y in L[n0:]) and not J("GPLAN.warnings.filter(w => w.level === 'warn').map(w => w.text)"), json.dumps(J("GPLAN.warnings.map(w => [w.level, w.text])"), ensure_ascii=False)[:400])
        seite('kalender_gesetzt'); bild('gesetzt_vogel')
        E("GG.verlauf.zurueck()"); steps(4); ck('one step back takes the whole group away', J("GPLAN.state.items.length") == n0, str(J("GPLAN.state.items.length"))); E("GG.verlauf.vor()"); steps(4)
        # filling gap after gap
        gesetzt = [v[0]]
        for _ in range(5):
            z = J("GGBLUETE.zustand()")
            if 'luecke' not in z['monate']: break
            E(f"GGBLUETE.waehle(0); GGBLUETE.waehle({z['monate'].index('luecke') + 1}); 0"); warte(0.5, 6); q = J("GGBLUETE.zustand().vorschlaege")
            if not q: break
            klick(f'#ggbluete [data-setz="{q[0]}"]'); gesetzt.append(q[0]); warte(0.8, 8)
        z = J("GGBLUETE.zustand()"); ck('a few clicks close every gap from March to October', 'luecke' not in z['monate'] and len(gesetzt) <= 5, json.dumps([gesetzt, z['monate']]))
        E("GGBLUETE.setze('narzisse'); GGBLUETE.setze('hundsrose'); GGBLUETE.setze('mirabelle'); 0"); warte(0.8, 10); W = J("GPLAN.warnings.filter(w => w.level === 'warn').map(w => w.text)")
        ck('a bulb, a rose, a plum tree: each at a place the adviser accepts', not W, json.dumps(W, ensure_ascii=False)[:400])
        for m, n in ((4, 'april'), (6, 'juni'), (7, 'juli'), (9, 'september')):
            E(f"GGBLUETE.waehle(0); GGBLUETE.waehle({m}); GGBLUETE.blick(GPLAN.state.items[0].x, GPLAN.state.items[0].y, 13, 26); 0"); warte(0.9, 8); lib.settle_light(pg); seite('kalender_' + n)
        p1 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"); print('      programs', p0, p1, flush=True); ck('no new shader programs for it (what plants bring themselves aside)', p1 - p0 <= 6, json.dumps([p0, p1]))
        pg.keyboard.press('Escape'); steps(2); pg.keyboard.press('Escape'); warte(0.5, 6)
        z = J("GGBLUETE.zustand()"); d = J(TAG); ck('Esc closes it, the garden has its own day and age again', not z['an'] and d == t0 and J("GPLAN.state.age") == 0, json.dumps([z['an'], d, t0, J("GPLAN.state.age")]))

    # ---- from the bed into the basket ----
    def lauf_bis(stufe, n=80):
        for _ in range(n):
            if E(f"GGERNTE.U.lauf && GGERNTE.U.lauf.stufe === {json.dumps(stufe)}"): return True
            if not E("!!GGERNTE.U.lauf"): return False
            E('GAME.step(0.08)')
        return False
    def lauf_ende(n=160):
        for _ in range(n):
            if not E("!!GGERNTE.U.lauf"): return True
            E('GAME.step(0.1)')
        return False
    def nah(o, ab=1.5, h=1.25, seite=0.0):
        """a look at one place of harvest from the walker's side"""
        return f"(() => {{ const o = GGERNTE.U.L.find(q => q.key === {json.dumps(o)}), t = o.pts[0], a = Math.atan2(P.x - t.x, P.y - t.y) + {seite}, x = t.x + Math.sin(a) * {ab}, y = t.y + Math.cos(a) * {ab}, z = KERN.ground(x, y) + {h}; GAME.view(x, y, z, Math.atan2(t.x - x, t.y - y) * 180 / Math.PI, Math.atan2(t.z + o.h * 0.45 - z, {ab}) * 180 / Math.PI, 52); }})()"
    def ernte():
        p0 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        # (v27-zusammen: the calendar's part before it leaves its plants standing, and since V27b it fills a gap with nasturtium – to be eaten, ripe in June: an empty garden first)
        E("(() => { for (let i = 0; i < 60 && GPLAN.state.items.length; i++) GG.verlauf.zurueck(); return 0; })()"); steps(6)
        lib.werkzeug(pg, 'ernte', timeout=120000); steps(2); warte(0.8, 6); z = J("GGERNTE.zustand()")
        ck('„Ernten“ opens the sheet; before anything is planted it says that nothing is ripe', z['an'] and not z['reif'] and 'nichts reif' in E("document.querySelector('#ggernte .gg-kopf-s').textContent"), json.dumps(z)[:300]); seite('ernte_winter')
        n0 = J("GBAU.state.items.length"); klick('#ggernte [data-akt="anlegen"]'); warte(1.5, 12); warte(0.6, 6); lib.settle_light(pg)
        z = J("GGERNTE.zustand()"); arten = sorted({q['s'] for q in z['reif']}); print('     ', json.dumps(z, ensure_ascii=False)[:1200], flush=True)
        ck('one click lays out a kitchen garden, it is the middle of August, tomatoes, beans, carrots and herbs are ripe', J("GBAU.state.items.length") == n0 + 1 and 220 <= z['tag'] <= 235 and {'tomate', 'moehre', 'thymian'} <= set(arten), json.dumps([z['tag'], arten]))
        W = J("GBAU.state.items.map(i => [i.id, i.typ, i.x, i.y])")[-1]; ck('… inside the garden', J(f"GPLAN.RULES.inPoly({W[2]}, {W[3]}, GPLAN.site().boundary)"), json.dumps(W)); seite('ernte_blatt'); bild('ernte_vogel')
        klick('#ggernte [data-hin="tomate"]'); warte(2.4, 14); lib.settle_light(pg); warte(0.5, 6)
        ck('„Hin“ closes the sheet', not E("GGERNTE.an"))
        ck('„Hin“ goes there on foot', E("P.mode") == 'walk' and J("Math.min(...GGERNTE.U.L.filter(o => o.s === 'tomate').map(o => Math.hypot(o.x - P.x, o.y - P.y)))") < 1.6, json.dumps([E("P.mode"), J("[P.x, P.y]")])); z = J("GGERNTE.zustand()")
        print('      near', z['nah'], 'far', z['fern'], json.dumps(z['n']), flush=True); ck('the fruit near by is drawn as models', z['nah'] > 4000 and z['nah'] < 90000, str(z['nah'])); seite('ernte_fuss')
        ids = {q['s']: q['key'] for q in z['reif']}
        x, y = W[2], W[3]; bild('beet_sued', fuss(x, y - 3.6, 0, -16, 60, 1.65)); bild('beet_schraeg', fuss(x - 3.4, y - 2.4, 52, -20, 55, 1.6))
        bild('tomaten_nah', nah(ids['tomate'], 0.85, 0.9)); bild('thymian_nah', nah(ids['thymian'], 0.8, 0.75))
        if 'zucchini' in ids: bild('zucchini_nah', nah(ids['zucchini'], 1.2, 1.1))
        # E: the hand picks, the basket fills
        def pflueck(s, name, grip=1):
            key = ids[s]; E(f"GGERNTE.hin({json.dumps(key)}); 0"); warte(0.3, 8)
            lab = J("(() => { const b = document.getElementById('doorbtn'); return b ? b.textContent : ''; })()"); st = J(f"GGERNTE.U.L.find(o => o.key === {json.dumps(key)}).st"); k0 = J(f"(GGERNTE.Z.korb.find(q => q.s === {json.dumps(s)}) || {{ kg: 0 }}).kg")
            pg.keyboard.press('e'); steps(3)
            if not E("!!GGERNTE.U.lauf"): print('note: E did not start it, label', lab, flush=True); E(f"GGERNTE.ernte({json.dumps(key)}); 0")
            an = E("!!GGERNTE.U.lauf"); warte(0.3, 4); ok = lauf_bis(f'halt{grip}'); [E('GAME.step(0.06)') for _ in range(8 if s in ('moehre', 'zwiebel', 'kartoffel') else 1)]; lib.settle_light(pg); seite('griff_' + name); h = J("GGERNTE.zustand().haende"); lauf_bis(f'los{grip}'); seite('korb_' + name)
            lauf_ende(); warte(0.3, 6); k1 = J(f"(GGERNTE.Z.korb.find(q => q.s === {json.dumps(s)}) || {{ kg: 0 }}).kg")
            ck(f'{name}: E says what it does, the hand goes there, the basket gets exactly these', an and ok and st['menge'] in lab and abs(k1 - k0 - st['kg']) < 0.002, json.dumps([lab, st['menge'], k0, k1, 'Hände' if h else 'ohne Hände'], ensure_ascii=False)); return key, h
        k, h = pflueck('tomate', 'tomaten'); ck('one sees one’s own hands', h, '')
        r = J(f"GGERNTE.U.L.find(o => o.key === {json.dumps(k)}).st"); ck('the same plant has to ripen again', not r['reif'] and r['warum'] == 'gerade' and 'Gerade geerntet' in r['satz'], json.dumps(r, ensure_ascii=False)[:300])
        n1 = J("(() => { const l = GB3D.LIVE.get(%d); return l.B.parts.filter(p => p.t === 'gruen').reduce((s, p) => s + p.liste.length, 0); })()" % W[0]); pflueck('moehre', 'moehren'); n2 = J("(() => { const l = GB3D.LIVE.get(%d); return l.B.parts.filter(p => p.t === 'gruen').reduce((s, p) => s + p.liste.length, 0); })()" % W[0])
        ck('pulled carrots are gone from the bed', n2 < n1, json.dumps([n1, n2])); bild('nach_moehren', nah(ids['moehre'], 1.0, 1.0)); pflueck('thymian', 'thymian', 0)
        for s in ('salat', 'zwiebel', 'kartoffel', 'zucchini', 'kohl'):
            if s in ids: E(f"GGERNTE.ernte({json.dumps(ids[s])}, true); 0"); steps(1)
        z = J("GGERNTE.zustand()"); ck('the basket shows what lies in it', z['inhalt'] > 8000 and len(z['korb']) >= 6, json.dumps([z['inhalt'], z['korb']])[:400])
        E("P.pitch = -38; 0"); steps(4); seite('korb_getragen'); E("GGERNTE.U.trage = false; GGERNTE.korbAn('boden', P.x + 0.2, P.y + 1.1, KERN.ground(P.x + 0.2, P.y + 1.1)); 0"); steps(2); bild('korb_voll', "GAME.view(P.x, P.y + 0.35, KERN.ground(P.x, P.y) + 0.95, 14, -46, 46)")
        # not ripe: one sentence
        g = J("GGERNTE.U.L.filter(o => !o.st.reif && o.st.warum === 'frueh').map(o => [o.key, o.s, o.st.satz])"); r = E(f"GGERNTE.ernte({json.dumps(g[0][0])})") if g else None; txt = E("(document.getElementById('subs') || document.querySelector('.think') || {}).textContent") or ''
        ck('what is not ripe says so in a sentence', bool(g) and r is False and 'noch nicht reif' in g[0][2], json.dumps([g[:2], txt], ensure_ascii=False)[:400])
        p1 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"); print('      programs', p0, p1, 'calls', J("GAME.R.info.render.calls"), 'tris', J("GAME.R.info.render.triangles"), flush=True); ck('no flood of new shader programs', p1 - p0 <= 8, json.dumps([p0, p1])); klick('#ggwerk [data-w="ernte"]') if E("GGERNTE.an && !document.querySelector('#ggwerk').offsetParent") is None else E("GGERNTE.zeige(false); 0"); steps(3)

    # ---- hanging up, jars, the fire, the table ----
    def korb(L):
        E("GGERNTE.leere(); 0")
        for s, kg in L: E(f"GGERNTE.E.korb.dazu(GGERNTE.Z.korb, {json.dumps(s)}, {kg}, GGERNTE.tag()); 0")
        E("GGERNTE.korbDa(); GGERNTE.fuelle(); GGERNTE.neu(true); 0"); steps(2)
    def spiel_bis(js, n=120, dt=0.08):
        for _ in range(n):
            if E(js): return True
            if not E("!!GGERNTEKUECHE.SP.L || !!GGERNTEKUECHE.U.warte"): return False
            E(f'GAME.step({dt})')
        return False
    def spiel_ende(n=400):
        for _ in range(n):
            if not E("!!GGERNTEKUECHE.SP.L || !!GGERNTEKUECHE.U.warte"): return True
            E('GAME.step(0.1)')
        return False
    def regalbild(name, ab=1.55, h=1.35, dreh=0.0, fov=50):
        bild(name, f"(() => {{ const r = GGERNTEKUECHE.U.regal, w = r.localToWorld(new r.position.constructor(Math.sin({dreh}) * {ab}, 1.12, 0.14 + Math.cos({dreh}) * {ab})), m = r.localToWorld(new r.position.constructor(0, 1.12, 0.14)); GAME.view(w.x, -w.z, KERN.ground(w.x, -w.z) + {h}, Math.atan2(m.x - w.x, -(m.z - w.z)) * 180 / Math.PI, Math.atan2(m.y - KERN.ground(w.x, -w.z) - {h}, {ab}) * 180 / Math.PI, {fov}); }})()")
    def vorrat():
        E("GGERNTE.datum(200); GGERNTE.zeige(true); 0"); warte(0.6, 6); korb([('thymian', 0.075), ('salbei', 0.07), ('minze', 0.07), ('lavendel', 0.08), ('ringelblume', 0.03), ('apfel', 1.2)]); seite('vorrat_korb')
        klick('#ggernte [data-akt="aufhaengen"]'); ok = spiel_bis("P.mode === 'walk' && GGERNTEKUECHE.SP.i === 2 && GGERNTEKUECHE.SP.t > 0.5", 160); E('GAME.step(0.05)'); lib.settle_light(pg); seite('aufhaengen_hand'); spiel_ende(); warte(0.4, 6)
        z = J("GGERNTEKUECHE.zustand()"); print('     ', json.dumps(z, ensure_ascii=False)[:900], flush=True)
        ck('the bunches hang on the rail, one hook each, the basket has none left', ok and len(z['trocken']) >= 9 and not z['spielt'] and J("GGERNTE.Z.korb.map(q => q.s)") == ['apfel'], json.dumps([len(z['trocken']), J("GGERNTE.Z.korb.map(q => q.s)")]))
        r = J("(() => { const p = GGERNTEKUECHE.U.regal.position; return [p.x, -p.z, p.y - KERN.ground(p.x, -p.z)]; })()"); ck('the rack stands on the ground under the porch', abs(r[2]) < 0.03, json.dumps(r)); regalbild('regal_frisch'); regalbild('regal_nah', 0.75, 1.5, 0.35, 48)
        E("GGERNTEKUECHE.ringe(); GGERNTEKUECHE.regalInhalt(true); 0"); steps(3); E("GGERNTE.zeige(true); 0"); steps(2); klick('#ggernte [data-akt="woche"]'); warte(0.5, 6); z = J("GGERNTEKUECHE.zustand()")
        ck('a week later the bunches are a week drier', all(q['tage'] == 7 for q in z['trocken']), json.dumps(z['trocken'])[:300]); E("GGERNTE.tage(3); GGERNTEKUECHE.regalInhalt(); 0"); warte(0.4, 4); regalbild('regal_zehn_tage'); seite('vorrat_blatt')
        n0 = len(z['trocken']); n = E("GGERNTEKUECHE.abnehmen()"); warte(0.3, 4); z = J("GGERNTEKUECHE.zustand()"); ck('what rustles goes into jars with a label', n >= 4 and len(z['trocken']) == n0 - n and len(z['glaeser']) >= 3, json.dumps([n, z['glaeser']], ensure_ascii=False)); regalbild('regal_glaeser', 0.95, 1.2)
    def koche(rid, name, phase=None):
        E("GGERNTE.zeige(true); GGERNTE.neu(true); 0"); steps(2); klick(f'#ggernte [data-akt="koche"][data-r="{rid}"]')
        ok = spiel_bis("P.mode === 'walk' && !!GGERNTEKUECHE.U.koch", 200)
        if phase: phase()
        n = E("GGERNTEKUECHE.SP.L ? GGERNTEKUECHE.SP.L.length : 0"); spiel_bis(f"GGERNTEKUECHE.SP.i === {n - 2} && GGERNTEKUECHE.SP.t > 2.4", 300); lib.settle_light(pg); steps(1); seite('koch_' + name); z = J("GGERNTEKUECHE.zustand()"); spiel_ende(); warte(0.4, 5); return ok, z
    def tischbild(name, ab=1.35, h=1.42, dreh=0.5):
        bild(name, f"(() => {{ const r = GGERNTEKUECHE.U.tisch.g, w = r.localToWorld(new r.position.constructor(Math.sin({dreh}) * {ab}, 0.74, Math.cos({dreh}) * {ab})), m = r.localToWorld(new r.position.constructor(0, 0.74, 0)); GAME.view(w.x, -w.z, KERN.ground(w.x, -w.z) + {h}, Math.atan2(m.x - w.x, -(m.z - w.z)) * 180 / Math.PI, Math.atan2(m.y - KERN.ground(w.x, -w.z) - {h}, {ab}) * 180 / Math.PI, 50); }})()")
    def feuer():
        p0 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"); E("GGERNTE.datum(228); GGERNTE.zeige(true); 0"); warte(0.6, 6); korb([('kartoffel', 1.6), ('moehre', 0.5), ('zwiebel', 0.4), ('lauch', 0.4), ('zucchini', 0.6), ('tomate', 1.6), ('rosmarin', 0.035), ('schnittlauch', 0.025), ('erdbeere', 1.1)]); seite('kochen_blatt')
        def zutat(): spiel_bis("GGERNTEKUECHE.SP.i >= 2 && GGERNTEKUECHE.SP.t > 0.7", 120); lib.settle_light(pg); steps(1); seite('koch_zutaten')
        n0 = J("GBAU.state.items.length"); ok, z = koche('eintopf', 'eintopf', zutat); print('     ', json.dumps(z, ensure_ascii=False)[:700], flush=True)
        ck('a fire place is set, the pot hangs over it, it steams', ok and J("GBAU.state.items.length") == n0 + 1 and z['koch'] and z['koch']['voll'] > 0.8 and z['dampf'] > 1, json.dumps([z['koch'], z['dampf']]))
        z = J("GGERNTEKUECHE.zustand()"); ck('then the table beside it is laid', z['tisch'] and z['tisch']['name'] == 'Gemüseeintopf' and not z['tisch']['leer'], json.dumps(z['tisch'], ensure_ascii=False)); seite('tisch_vom_feuer'); tischbild('tisch_eintopf'); tischbild('tisch_weit', 3.4, 1.7, 0.9)
        ck('one sits down and eats: five spoons, then the bowl is empty', bool(E("GGERNTEKUECHE.iss()"))); spiel_bis("GGERNTEKUECHE.SP.i === 2 && GGERNTEKUECHE.SP.t > 0.35", 80); lib.settle_light(pg); steps(1); seite('essen'); spiel_ende(); warte(0.3, 4); z = J("GGERNTEKUECHE.zustand()"); ck('… empty', z['tisch'] and z['tisch']['leer'] and z['tisch']['rest'] < 0.05, json.dumps(z['tisch'], ensure_ascii=False))
        for rid, nm in (('pfanne', 'pfanne'), ('stockbrot', 'stockbrot'), ('glutkartoffeln', 'glut')):
            ok, z = koche(rid, nm); ck(nm + ': cooked over the fire', ok and bool(z['koch']), json.dumps(z['koch'])); tischbild('tisch_' + nm, 1.15, 1.4, 0.35)
        # preserving: at the cooker of the bungalow, the jars filled one after the other beside it
        E("GGERNTE.zeige(true); GGERNTE.neu(true); 0"); steps(2); klick('#ggernte [data-akt="koche"][data-r="marmelade"]'); ok = spiel_bis("P.mode === 'walk' && !!GGERNTEKUECHE.U.koch && GGERNTEKUECHE.U.koch.herd && GGERNTEKUECHE.SP.i === 2 && GGERNTEKUECHE.SP.t > 2.5", 400); lib.settle_light(pg); steps(1); seite('herd_kocht')
        spiel_bis("GGERNTEKUECHE.SP.i === 4 && GGERNTEKUECHE.SP.t > 0.6", 200); steps(1); seite('herd_glaeser'); spiel_ende(); warte(0.4, 5); z = J("GGERNTEKUECHE.zustand()")
        ck('jam: at the stove of the bungalow, hot into jars, they cool beside it', ok and len(z['glaeser']) >= 3 and all('Erdbeer' in g for g in z['glaeser']), json.dumps([ok, z['glaeser']], ensure_ascii=False)); E("P.pitch = -30; 0"); steps(4); seite('herd_fertig')
        E("GGERNTEKUECHE.insRegal(); GGERNTEKUECHE.zumRegal(); 0"); warte(0.6, 8); regalbild('regal_marmelade', 0.95, 1.2)
        p1 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"); print('      programs', p0, p1, 'calls', J("GAME.R.info.render.calls"), flush=True); ck('no flood of new shader programs at the fire', p1 - p0 <= 10, json.dumps([p0, p1]))

    # ---- V41: the basket set down and taken again, cooking from it in the kitchen, the plate carried out and eaten, all of it still there after a reload ----
    def zu_fuss(x, y, yaw, pitch):
        E(f"GG.ansicht('fuss', {{ x: {x}, y: {y}, yaw: {yaw}, fokus: null }}); 0")
        for _ in range(80):
            steps(2)
            if E("P.mode === 'walk' && !(window.GGANSICHT && GGANSICHT.fliegt)"): break
            time.sleep(0.1)
        E(f"P.x = {x}; P.y = {y}; P.feet = KERN.ground({x}, {y}); P.yaw = {yaw}; P.pitch = {pitch}; 0"); steps(2)
    def bis(js, n=240):
        for _ in range(n):
            if E(js): return True
            E('GAME.step(0.05)')
        return False
    def korbteil():
        KORB = [('tomate', 1.3), ('zwiebel', 0.25), ('moehre', 0.4), ('zucchini', 0.5), ('petersilie', 0.03), ('apfel', 0.9), ('erdbeere', 0.25), ('rosmarin', 0.035)]
        ZU = "GGKORB.zustand()"; KN = "[...document.querySelectorAll('#doorbtn,#act2,#ggkoch button')].filter(b => b.getClientRects().length).map(b => b.textContent.trim())"
        p0 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
        E("GGERNTE.datum(228); 0"); korb(KORB); E("GGERNTE.U.trage = true; 0"); t = J("HEUTE.get('tisch').r0.c")
        # the garden table of today, in the look of the walker
        zu_fuss(t[0] - 0.4, t[1] - 1.35, 14, -30); ok = bis("GGKORB.zustand().hinweis"); steps(3); z = J(ZU); k = J(KN)
        ck('with the basket on the arm the table is offered as a place, one hint', ok and z['ziel']['art'] == 'platte' and any('Korb abstellen' in q for q in k) and len(k) == 1, json.dumps([z['ziel'], k], ensure_ascii=False)); seite('korb_hinweis')
        pg.keyboard.press('q'); steps(16); z = J(ZU); k = J(KN)
        ck('Q sets it on the table, the hands are free', z['traegt'] == '' and z['steht'] and z['steht']['art'] == 'platte' and 0.6 < z['steht']['z'] - J("P.feet") < 0.9, json.dumps(z['steht'])); seite('korb_tisch')
        ck('E takes it up again', any('Korb nehmen' in q for q in k), json.dumps(k, ensure_ascii=False)); pg.keyboard.press('e'); steps(14); ck('… it hangs on the arm', J(ZU)['traegt'] == 'korb', '')
        E(f"P.x = {t[0]} - 3.2; P.y = {t[1]} - 2.6; P.yaw = 200; P.pitch = -58; P.feet = KERN.ground(P.x, P.y); 0"); steps(6); bis("GGKORB.zustand().hinweis"); pg.keyboard.press('q'); steps(16); z = J(ZU)
        ck('on the grass, too', z['steht'] and z['steht']['art'] == 'boden' and abs(z['steht']['z'] - J(f"KERN.ground({z['steht']['x']}, {z['steht']['y']})")) < 0.05, json.dumps(z['steht'])); seite('korb_wiese'); E("GGKORB.holen(); 0"); steps(2)
        # the kitchen of the bungalow
        E("(() => { const B = GGERNTEKUECHE.B, p = B.imHaus(1.36, 1.28, 0.14), q = B.imHaus(1.36, 2.28, 0.14); P.x = p.x; P.y = -p.z; P.feet = 0.14; P.yaw = Math.atan2(q.x - p.x, -(q.z - p.z)) * 180 / Math.PI; P.pitch = -40; })(); 0")
        steps(6); bis("GGKORB.zustand().hinweis"); pg.keyboard.press('q'); steps(16); ok = bis("GGKOCHEN.zustand().zeigt"); v = J("GGKOCHEN.zustand().vorschlaege"); k = J(KN); n0 = J("GGERNTE.Z.korb.reduce((s, q) => s + q.kg, 0)")
        ck('on the worktop the kitchen offers one to three dishes', ok and 1 <= len(v) <= 3 and len(set(v)) == len(v), json.dumps([v, k], ensure_ascii=False)); seite('kueche_angebot')
        pg.keyboard.press('e'); steps(3); n = J("GGERNTEKUECHE.SP.L ? GGERNTEKUECHE.SP.L.length : 0"); ck('E starts the first of them', n > 5 and J("GGKOCHEN.zustand().kocht") == v[0], json.dumps([n, J("GGKOCHEN.zustand()")], ensure_ascii=False))
        for i, name in ((1, 'waschen'), (4, 'schneiden'), (n - 5, 'herd'), (n - 2, 'anrichten')): bis(f"!GGERNTEKUECHE.SP.L || (GGERNTEKUECHE.SP.i === {i} && GGERNTEKUECHE.SP.t > 0.5 * GGERNTEKUECHE.SP.L[{i}].d)", 900); seite('kueche_' + name)
        spiel_ende(); steps(6); z = J(ZU); ck('at the end a plate stands there, the basket has less in it', len(z['teller']) == 1 and z['teller'][0]['name'] == v[0] and J("GGERNTE.Z.korb.reduce((s, q) => s + q.kg, 0)") < n0, json.dumps(z['teller'], ensure_ascii=False)); seite('kueche_teller')
        bis("[...document.querySelectorAll('#doorbtn')].some(b => /nehmen/.test(b.textContent))", 60); k = J(KN); pg.keyboard.press('e'); steps(14); ck('one takes it', J(ZU)['traegt'] == 'teller', json.dumps(k, ensure_ascii=False))
        # out to the table with it
        E(f"P.x = {t[0]} - 0.4; P.y = {t[1]} - 1.35; P.yaw = 14; P.pitch = -30; P.feet = KERN.ground(P.x, P.y); 0"); steps(6); bis("GGKORB.zustand().hinweis"); lib.settle_light(pg); seite('teller_getragen'); pg.keyboard.press('q'); steps(16); z = J(ZU)
        ck('it stands on the garden table', z['traegt'] == '' and z['teller'][0]['wo'] == 'platte', json.dumps(z['teller'], ensure_ascii=False)); pg.keyboard.press('e'); steps(4); s = J("PLAY.seat ? PLAY.seat.kind : ''")
        bis("GGERNTEKUECHE.SP.i === 2 && GGERNTEKUECHE.SP.t > 0.4", 200); w = J("(() => { const t = GGKORB.L[0], s = PLAY.seat || P, h = Math.atan2(t.x - s.x, t.y - s.y) * 180 / Math.PI; return Math.round((((h - P.yaw) % 360) + 540) % 360 - 180); })()"); seite('teller_essen'); BE = "[GGKORB.S.besteck, !!GGKORB.L[0].ohne, GGKORB.L[0].g.art]"; b1 = J(BE)
        spiel_ende(); steps(4); z = J(ZU); b2 = J(BE); ck('with the spoon or fork that lay on its rim; afterwards it lies there again', b1[0] in ('loeffel', 'gabel') and b1[1] and b2[:2] == ['', False], json.dumps([b1, b2])); ck('one sits down there, the eyes on the plate, and eats it up', s == 'sit' and abs(w) < 15 and z['teller'][0]['rest'] < 0.05, json.dumps([s, w, z['teller']], ensure_ascii=False))
        p1 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"); ck('no flood of new shader programs', p1 - p0 <= 10, json.dumps([p0, p1]))
        # the basket on the table, the page loaded anew
        E(f"PLAY.stand(true); GGKORB.holen(); P.x = {t[0]} - 0.4; P.y = {t[1]} - 1.35; P.yaw = 14; P.pitch = -30; P.feet = KERN.ground(P.x, P.y); 0"); bis("GGKORB.zustand().hinweis"); pg.keyboard.press('q'); steps(16); a = J(ZU); ka = J("GGERNTE.Z.korb.map(q => q.s)")
        lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E("window.P = GAME.P; 0"); pg.wait_for_function("window.GGKORB && GPLAN.ready", timeout=90000); steps(6); z = J(ZU)
        ck('after a reload it still stands there, as full as it was, and so does the plate', z['steht'] and a['steht'] and abs(z['steht']['x'] - a['steht']['x']) + abs(z['steht']['y'] - a['steht']['y']) < 0.02 and z['traegt'] == '' and J("GGERNTE.Z.korb.map(q => q.s)") == ka and len(z['teller']) == 1, json.dumps([a['steht'], z['steht'], ka], ensure_ascii=False))

    def schritt(i, k=0.5, n=900):
        """on to step i of the show, k of its time"""
        return bis(f"!GGERNTEKUECHE.SP.L || GGERNTEKUECHE.SP.i > {i} || (GGERNTEKUECHE.SP.i === {i} && GGERNTEKUECHE.SP.t > {k} * GGERNTEKUECHE.SP.L[{i}].d)", n)
    def kuechen():
        weg = "GGKOCHEN.raeume(); for (const t of GGKORB.L.slice()) GGKORB.weg(t, true); 0"
        E(weg); steps(2)  # (V54: „korb“ leaves its empty plate on the garden table)
        def koch(ort, name, L, bilder, vor=lambda: None):
            korb(L); vor(); k = E(f"GGKOCHEN.vor({json.dumps(ort)})"); ok = bis("GGKOCHEN.zustand().zeigt", 90); v = J("GGKOCHEN.zustand().vorschlaege"); lib.settle_light(pg); seite(name + '_angebot')
            ck(f'{name}: this kitchen offers something, too', bool(k) and ok and 1 <= len(v) <= 3, json.dumps([k, v], ensure_ascii=False))
            E("GGKOCHEN.koche(0); 0"); steps(2); n = J("GGERNTEKUECHE.SP.L ? GGERNTEKUECHE.SP.L.length : 0")
            for i, b in bilder: schritt(i if i >= 0 else n + i); seite(f'{name}_{b}')
            spiel_ende(); steps(6); z = J("GGKORB.zustand().teller"); ck(f'{name}: the plate stands on its worktop', n > 4 and len(z) == 1 and z[0]['name'] == v[0] and z[0]['wo'] == 'kueche', json.dumps([n, z], ensure_ascii=False)); seite(name + '_teller'); E(weg); steps(2)
        E("GGERNTE.datum(228); 0"); t = J("HEUTE.get('tisch').r0.c"); zu_fuss(t[0] - 0.4, t[1] - 1.35, 14, -30)
        koch('wagen', 'wagen', [('kartoffel', 1.0), ('zwiebel', 0.3), ('petersilie', 0.03)], ((0, 'waschen'), (4, 'schneiden'), (-6, 'herd'), (-3, 'anrichten')))
        i = E(f"GBAU.add('hirnkueche', {t[0]} - 9, {t[1]} - 4, {{ az: 180, o: {{}} }})"); steps(8)
        def draussen(): E(f"(() => {{ const q = GBAU.state.items.find(q => q.id === {i}); P.x = q.x; P.y = q.y - 1.6; P.feet = KERN.ground(P.x, P.y); }})(); 0"); steps(4)
        koch('draussen', 'aussen', [('tomate', 1.2), ('zwiebel', 0.2), ('basilikum', 0.03)], ((1, 'waschen'), (-7, 'topf'), (-6, 'ruehren')), draussen)
        # the second dish with the key 2, its plate out to a table one has planned, sat down there, eaten (a way the helper of „Garten genießen“ found, 24.12.2026)
        T = E(f"GBAU.add('ding', {t[0]} - 12, {t[1]} - 18, {{ az: 180, o: {{ w: 2, d: 1.8, moebel: [{{ d: 'picknicktisch', x: 0, y: 0, az: 90 }}] }} }})"); steps(6)
        korb([('tomate', 1.3), ('zwiebel', 0.25), ('moehre', 0.4), ('zucchini', 0.5), ('petersilie', 0.03), ('apfel', 0.9), ('erdbeere', 0.25), ('rosmarin', 0.035)])
        draussen(); E("GGKOCHEN.vor('draussen'); 0"); ok = bis("GGKOCHEN.zustand().zeigt", 160); v = J("GGKOCHEN.zustand().vorschlaege"); steps(4); pg.keyboard.press('2'); steps(4); k = J("GGKOCHEN.zustand().kocht"); arm = J("window.GGGRIFF && GGGRIFF.armiert ? GGGRIFF.armiert() : null")
        ck('the key 2 cooks the second dish, nothing of the planner is taken up', ok and len(v) > 1 and k == v[1] and not arm, json.dumps([v, k, arm], ensure_ascii=False)); schritt(4); seite('aussen_schneiden')
        spiel_ende(); steps(6); bis("[...document.querySelectorAll('#doorbtn')].some(b => /nehmen/.test(b.textContent))", 60); pg.keyboard.press('e'); steps(20); ck('E takes the plate', J("GGKORB.traegt()") == 'teller', '')
        E(f"(() => {{ const q = GBAU.state.items.find(q => q.id === {T}); Object.assign(P, {{ x: q.x, y: q.y - 1.5, yaw: 0, pitch: -30, feet: KERN.ground(q.x, q.y - 1.5) }}); }})(); 0")
        for _ in range(80):
            steps(2)
            if E(f"!!GGINNEN.ALL.get({T}) && GGINNEN.info({T}).wait === 0 && GGINNEN.info({T}).da > 0"): break
            time.sleep(0.25)
        ok = bis("GGKORB.zustand().hinweis && GGKORB.zustand().ziel.art === 'platte'", 300); steps(3); lib.settle_light(pg); seite('tisch_hinweis'); pg.keyboard.press('q'); steps(16); z = J("GGKORB.zustand().teller")
        ck('a planned table takes the plate', ok and len(z) == 1 and z[0]['wo'] == 'platte' and abs(z[0]['z'] - J(f"KERN.ground({z[0]['x']}, {z[0]['y']})") - 0.74) < 0.06, json.dumps([ok, z], ensure_ascii=False)); pg.keyboard.press('e'); steps(4); s = J("PLAY.seat ? PLAY.seat.kind : ''")
        bis("GGERNTEKUECHE.SP.i === 2 && GGERNTEKUECHE.SP.t > 0.4", 200); seite('tisch_essen'); spiel_ende(); steps(4); z = J("GGKORB.zustand().teller"); ck('one sits down at it and eats', s == 'sit' and z[0]['rest'] < 0.05, json.dumps([s, z], ensure_ascii=False)); E("PLAY.seat && PLAY.stand(true); 0"); E(weg); steps(2)
        j = E(f"GBAU.add('laube', {t[0]} - 12, {t[1]} - 12, {{ az: 180, o: {{ einr: 'kueche' }} }})"); steps(8)
        def drinnen():
            E(f"(() => {{ const q = GBAU.state.items.find(q => q.id === {j}); P.x = q.x; P.y = q.y; P.feet = KERN.ground(P.x, P.y) + 0.25; }})(); 0")
            for _ in range(80):
                steps(2)
                if E(f"!!GGINNEN.ALL.get({j}) && GGINNEN.info({j}).wait === 0 && GGINNEN.info({j}).n > 0"): break
                time.sleep(0.25)
        koch('zeile', 'laube', [('erdbeere', 0.4), ('himbeere', 0.2), ('minze', 0.02)], ((0, 'waschen'), (-7, 'ruehren')), drinnen)
        d = J(f"(() => {{ const l = GB3D.LIVE.get({j}), R = l.B.innen.raum, o = GB3D.toSite(l.r, 0, 0), k = (x, y) => {{ const q = GB3D.toSite(l.r, x, y); return (P.x - o[0]) * (q[0] - o[0]) + (P.y - o[1]) * (q[1] - o[1]); }}; return [k(1, 0), k(0, 1), R.hw, R.hd]; }})()")
        ck('in the planned house one stands in the room, before its kitchen', abs(d[0]) < d[2] - 0.15 and abs(d[1]) < d[3] - 0.15, json.dumps(d))
        # what the plates look like: one of each kind, close by, in the bungalow
        E("(() => { const p = GGERNTEKUECHE.B.imHaus(1.36, 1.28, 0.14); P.x = p.x; P.y = -p.z; P.feet = 0.14; })(); 0"); steps(4); namen = []
        for name, L, h in (('kuchen', [('apfel', 1.4)], 15), ('brot', [('schnittlauch', 0.03), ('petersilie', 0.03)], 18), ('tee', [('minze', 0.07)], 16), ('pell', [('kartoffel', 1.2), ('schnittlauch', 0.03)], 12), ('salat', [('salat', 0.4), ('gurke', 0.4), ('radieschen', 0.15)], 12), ('ei', [('mangold', 0.4), ('zwiebel', 0.15)], 9)):
            korb(L); E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h} * 60; GGKOCHEN.vor('bungalow'); 0"); steps(14); bis("GGKOCHEN.zustand().zeigt", 90); g = J("GGKOCHEN.koche(0, true)"); steps(3); namen.append([name, g and g['name'], J("GGKOCHEN.zustand().vorschlaege")])
            if g: bild('teller_' + name, "(() => { const t = GGKORB.L[GGKORB.L.length - 1], h = P.yaw * Math.PI / 180; GAME.view(t.x - Math.sin(h) * 0.42, t.y - Math.cos(h) * 0.42, t.z + 0.4, P.yaw, -42, 44); })()")
            E(weg); steps(2)
        print('     ', json.dumps(namen, ensure_ascii=False), flush=True); ck('cake, bread, tea, potatoes, salad, eggs: each of them can be made', all(q[1] for q in namen), json.dumps(namen, ensure_ascii=False))

    try:
        E("window.GPRULESX = GPLAN.RULES; window.P = GAME.P; 0")
        teil('bluete', bluete)
        teil('ernte', ernte)
        teil('vorrat', vorrat)
        teil('feuer', feuer)
        teil('korb', korbteil)
        teil('kuechen', kuechen)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()

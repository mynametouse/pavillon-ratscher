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
        try: pg.click(sel, timeout=15000)
        except Exception as ex: print('note click by script', sel, repr(ex)[:160], flush=True); E(f"document.querySelector({json.dumps(sel)}).click()")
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
        p0, t0 = E("GAME.R.info.programs.length"), J(TAG)
        klick('#ggwerk [data-w="bluete"]'); warte(1.2, 8); warte(0.6, 6)
        z = J("GGBLUETE.zustand()"); print('     ', json.dumps(z, ensure_ascii=False)[:900], flush=True)
        ck('one click on „Blühkalender“ opens the sheet; the old trees stand in it', z['an'] and any(q['name'] == 'Apfelbaum' for q in z['zeilen']) and any(q['name'] == 'Kirschbaum' for q in z['zeilen']), json.dumps([q['name'] for q in z['zeilen']], ensure_ascii=False))
        ck('the garden of today has a gap all summer, three plants fill it', [i + 1 for i, s in enumerate(z['monate']) if s == 'luecke'] == [6, 7, 8, 9, 10] and len(z['vorschlaege']) == 3, json.dumps(z['monate']))
        frei = J("(() => { const a = document.getElementById('ggbluete').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return [Math.round(a.top - s.top), Math.round(a.height), document.getElementById('ggbib').offsetParent === null]; })()")
        ck('the garden stays in view above the sheet, the library makes room', frei[0] > 300 and frei[2], json.dumps(frei)); seite('kalender_heute')
        # the mouse over May: the garden blooms in May, away from it everything is as before
        r = J("(() => { const r = document.querySelector('#ggbluete [data-m=\"5\"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
        pg.mouse.move(r[0], r[1]); warte(0.5, 8); lib.settle_light(pg); d = J(TAG); z = J("GGBLUETE.zustand()")
        ck('the mouse over May shows the garden in the middle of May', d[1:] == [5, 15] and z['zeigt'] == 5, json.dumps([t0, d])); seite('kalender_mai'); bild('mai_vogel')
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
        p1 = E("GAME.R.info.programs.length"); print('      programs', p0, p1, flush=True); ck('no new shader programs for it (what plants bring themselves aside)', p1 - p0 <= 6, json.dumps([p0, p1]))
        pg.keyboard.press('Escape'); steps(2); pg.keyboard.press('Escape'); warte(0.5, 6)
        z = J("GGBLUETE.zustand()"); d = J(TAG); ck('Esc closes it, the garden has its own day and age again', not z['an'] and d == t0 and J("GPLAN.state.age") == 0, json.dumps([z['an'], d, t0, J("GPLAN.state.age")]))

    try:
        E("window.GPRULESX = GPLAN.RULES; 0")
        teil('bluete', bluete)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()

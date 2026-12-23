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
    def teil(name, f):
        if NUR and name not in NUR: return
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
    def fraese():
        p0 = E("GAME.R.info.programs.length"); c0 = J("(GAME.shot(), [GAME.R.info.render.calls, GAME.R.info.render.triangles])"); n0 = J("GBAU.state.items.length")
        try: pg.wait_for_function("window.AVATAR && AVATAR.ready", timeout=60000)
        except Exception: print('note: the figure is not loaded yet', flush=True)
        lib.werkzeug(pg, 'fertigung', timeout=120000); steps(2); warte(0.4, 4); ck('one click on „Fertigung“ opens the sheet', J("GGFERTIGUNG.zustand().an") and E("document.getElementById('ggfertigung').getClientRects().length > 0")); seite('blatt')
        klick('#ggfertigung [data-akt="fraese"]'); warte(0.8, 8)
        z = J("({ an: GGFRAESE.S.an, n: GBAU.state.items.length, typ: (GBAU.state.items.find(q => q.typ === 'fert-fraese') || {}).typ, bau: GGFRAESE.S.msBau, t: GGFRAESE.S.prog.t, s: GGFRAESE.S.prog.schritte.length })"); print('     ', json.dumps(z), flush=True)
        ck('the router stands in the draft and comes alive', z['an'] and z['typ'] == 'fert-fraese' and z['n'] == n0 + 1, json.dumps(z))
        weg = J("['ggtop', 'ggbib', 'ggeig', 'ggwerk', 'gghebel'].filter(i => { const e = document.getElementById(i); return e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; })"); ck('nothing else stands over the picture', weg == [], json.dumps(weg))
        for _ in range(60):
            if E("GGFRAESE.netz.bild.fertig"): break
            steps(2)
        zu('einlegen', 0.45, 16); seite('einlegen'); ck('one’s own hands carry the blank', E("!!(window.GGERNTEHAND && GGERNTEHAND.S.an)"), '')
        h0 = J("GGFRAESE.S.feld.hoehe('A', 60, 0)"); zu('planen-A', 0.36, 26); seite('planen'); s = J("({ t: GGFRAESE.S.t, weg: GGFRAESE.S.feld.weg, da: GGFRAESE.SP.da, ms: +GGFRAESE.S.ms.toFixed(1), max: +GGFRAESE.S.msMax.toFixed(1) })"); print('     ', json.dumps(s), flush=True)
        h = J("[GGFRAESE.S.feld.hoehe('A', 60, -120), GGFRAESE.S.feld.hoehe('A', 60, 120)]"); ck('the cutter really takes the wood: planed on one side, still rough on the other', h[0] < 37.6 < h[1] and s['weg'] > 20000, json.dumps([h0, h, s])); ck('chips fly', s['da'] > 5, str(s['da'])); bild('planen_nah')
        zu('wechsel-kehl', 0.62, 20); seite('wechsel')
        zu('rille', 0.45, 24); seite('rille'); g = J("GGFRAESE.S.feld.hoehe('A', 0, 150 - GGFRAESE.S.B.ra)"); print('      groove', g, flush=True)
        zu('kontur-A', 0.55, 24); seite('kontur'); zu('kante-A', 0.6, 24); seite('kante')
        zu('wenden', 0.5, 16); seite('wenden'); zu('schweizer', 0.62, 26); seite('schweizer'); bild('schweizer_nah')
        E("GGFRAESE.kamera('ganz'); 0"); steps(40); seite('ganz'); c1 = J("(GAME.shot(), [GAME.R.info.render.calls, GAME.R.info.render.triangles])"); E("GGFRAESE.kamera('auto'); 0")
        E("GGFRAESE.springe(GGFRAESE.S.prog.t - 0.2); GGFRAESE.tempo(10); GGFRAESE.lauf(true); 0"); steps(30); seite('fertig')
        F = J("({ fertig: GGFRAESE.S.fertig, t: GGFRAESE.S.prog.t / 60, mitte: GGFRAESE.S.feld.hoehe('B', 0, 0), rille: GGFRAESE.S.feld.T - GGFRAESE.S.feld.hoehe('A', 0, 150 - GGFRAESE.S.B.ra), kante: GGFRAESE.S.B.h - GGFRAESE.S.feld.hoehe('B', 0, 149.5), h: GGFRAESE.S.B.h })"); print('     ', json.dumps(F), flush=True)
        ck('the finished board has its measures: thickness, groove, bevel', F['fertig'] and abs(F['mitte'] - F['h']) < 0.05 and 4.6 < F['rille'] < 5.4 and F['kante'] > 11, json.dumps(F)); ck('it takes as long as such a machine needs: 20 to 45 minutes', 20 < F['t'] < 45, str(F['t']))
        p1 = E("GAME.R.info.programs.length"); print('      programs', p0, p1, 'calls and triangles', c0, c1, flush=True); ck('hardly any new shader programs', p1 - p0 <= 8, json.dumps([p0, p1]))
        pg.keyboard.press('Escape'); steps(4); warte(0.4, 4); ck('Esc closes it, the machine stands there still', not J("GGFRAESE.S.an") and E("(() => { const L = GB3D.LIVE.get(GBAU.state.items.find(q => q.typ === 'fert-fraese').id); let v = 0; L.group.traverse(m => { if (m.isMesh && m.visible) v++; }); return v; })()") >= 3, ''); seite('steht_da')

    try: teil('fraese', fraese)
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:400])
    ck.errors([e for e in errs if '404' not in e]); ck.done()

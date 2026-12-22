# lage (22.12.2026): places, actions, tasks and what is kept follow the garden to its real place (?lage=echt): every place to jump to is free and has the
# right name, the pavilion's switches and stove answer where they stand, homes and the fallbacks of the strategy lie by their buildings,
# places kept in the browser come back where they were, the sun stands 2.99° further clockwise in the model.
#   bash tools/browser_lock.sh python3 viz3/test/lage_leben.py <port> [folder for pictures]
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; BILD = sys.argv[2] if len(sys.argv) > 2 else None
ok = n = 0
def check(name, good, info=''):
    global ok, n; n += 1; ok += bool(good); print(('ok   ' if good else 'FEHL ') + name, '' if good else info, flush=True)
near = lambda a, b, e=0.06: math.hypot(a[0] - b[0], a[1] - b[1]) < e
with lib.browser() as b:
    errs = []; pg = lib.page(b, 1000, 640, errs, tier='schnell'); lib.boot(pg, port, '?gg&lage=echt'); J = pg.evaluate
    J("window.OV = (x, y) => { const p = [x, y], q = ORT.pav(x, y); return q.map(v => +v.toFixed(3)); }")
    def ort(k, ph):
        J(f"GAME.setPhase({ph}); GAME.go('{k}')"); a = J("[GAME.P.x, GAME.P.y, GAME.P.feet, GAME.P.yaw]")
        # a step forward and back: who stands in a wall is pushed out of it
        J("GAME.step(0.1, 0.4); GAME.step(0.1, -0.4)"); c = J("[GAME.P.x, GAME.P.y, GAME.P.feet, GAME.P.yaw]")
        return a, c, J("KERN.place(GAME.P.x, GAME.P.y, GAME.P.feet)"), J("OV(GAME.P.x, GAME.P.y)")
    last = J("PHASES.length - 1")
    for k in ['garten', 'carport', 'eingang', 'wohnwagen', 'holzhaus', 'bungalow', 'garage', 'atelier', 'werkstatt', 'ziegen', 'hubert']:
        a, c, pl, g = ort(k, 0); print(f'     {k:10s} Welt ({a[0]:.2f}|{a[1]:.2f}) Garten {g} Blick {a[3]:.0f}° · {pl}')
        check(f'{k}: man steht frei', near(a, c, 0.35) and abs(a[2] - c[2]) < 0.3, (a, c))
        if BILD: J("GAME.setView3(false, true)"); lib.shot(pg, BILD, 'ort_' + k)
    for k, w in [('eingang', None), ('bibliothek', 'Bibliothek'), ('treppe', None), ('arbeitsraum', 'Arbeitsraum'), ('lounge', 'Arbeitsraum'), ('dach', 'Dachterrasse')]:
        a, c, pl, g = ort(k, last); print(f'     {k:10s} Welt ({a[0]:.2f}|{a[1]:.2f}) Garten {g} Blick {a[3]:.0f}° · {pl}')
        check(f'{k} (fertig): man steht frei', near(a, c, 0.35) and abs(a[2] - c[2]) < 0.4, (a, c))
        if w: check(f'{k}: heißt „{w}“', pl == w, pl)
        if k in ('bibliothek', 'arbeitsraum'): check(f'{k}: drinnen', J("inHouseNow() && GAME.audio.inside()"))
        if k == 'bibliothek':
            L = J("KERN.acts().map(q => { let l = null; try { l = typeof q.label === 'function' ? q.label() : q.label; } catch (e) {} let p = q.pos; try { p = typeof p === 'function' ? p() : p; } catch (e) { p = null; } return [q.id, l, p ? OV(p[0], p[1]) : null]; }).filter(q => /^light:|^fire:/.test(q[0]))")
            D = {q[0]: q for q in L}; print('     ', L)
            check('Licht und Ofen am alten Platz im Pavillon', near(D['light:eg'][2], (1.95, 2)) and near(D['fire:stove'][2], (0.95, 2.63)), D)
            check('Licht im Erdgeschoss zu schalten', D['light:eg'][1] in ('Licht an', 'Licht aus'), D['light:eg'])
        if BILD: lib.shot(pg, BILD, 'pav_' + k)
    # what is kept: there and back
    r = J("""(() => { let w = 0, m = 0; for (let i = 0; i < 4000; i++) { const r = 44 * Math.sqrt((i + 0.5) / 4000), x = LAGE.C[0] + r * Math.cos(i * 2.39996), y = LAGE.C[1] + r * Math.sin(i * 2.39996); const a = ORT.merke(x, y), b = ORT.lies(a[0], a[1]), d = Math.hypot(b[0] - x, b[1] - y); if (d > 0.01) m++; w = Math.max(w, d); } return [m / 4000, w]; })()""")
    check('gemerkte Orte im Umkreis von 44 m kommen zurück (höchstens 2 %, wo die Zeichnung ein Haus hat, daneben)', r[0] < 0.02 and r[1] < 5.1, r)
    # the pictures of the strategy, the animals, the sun
    s = J("""(() => { const o = {}; const g = p => (p ? ORT.pav(p[0], p[1]).map(v => +v.toFixed(2)) : null); for (const k of ['werkstatt', 'holzlager', 'garage', 'garten', 'bungalow', 'wohnwagen', 'atelier', 'bauplatz', 'obstgarten', 'hubert', 'ronald']) { try { o[k] = g(STRAT.place.pos(k)); } catch (e) { o[k] = String(e); } } for (const k in STRAT.HOME || {}) o['heim ' + k] = g(STRAT.HOME[k]); o.ankunft = g(STRAT.ARRIVE); o.hund = g(HUND.home); o.jung = (TEINFLUSS.E.garden || []).map(t => [t.id, ...g([t.x, t.y])]); return o; })()""")
    for k, v in s.items(): print('     ', k, v)
    check('Bungalow-Platz vor dem Bungalow', near(s['bungalow'], (6.27, 18.8), 0.6), s['bungalow'])
    J("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; GAME.go('garten'); DN.update(true)")
    d = J("""(() => { const q = DN.state, v = DN.SU.sunD.value; return [q.sunAz, q.sunEl, (Math.atan2(v.x, -v.z) * 180 / Math.PI + 360) % 360]; })()"""); print('      Sonne', d)
    check('Sonne im Modell 2,99° weiter', abs(((d[2] - d[0] + 540) % 360) - 180 - 2.99) < 0.05, d)
    check('keine Fehler', not [e for e in errs if '404' not in e], [e for e in errs if '404' not in e][:5])
print(f'\n{ok}/{n}'); sys.exit(0 if ok == n else 1)

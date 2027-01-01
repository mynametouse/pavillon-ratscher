# v27 (docs/features/natur-v27.md): what stands today put right with the real mouse, as Falko does it – a tree at Hubert's, one at the track, a shrub of the hedge, Hubert's workshop,
# a house of the village, birches and other trees set as „steht schon da“ –, in the Vogelblick, in the plan over the aerial photo and on foot, with a picture before and after each.
# The numbers in detail (every building, every kind, stored and loaded anew) are checked without a browser: viz3/test/nachbau/bestand.mjs.
#   python3 viz3/test/natur_bestand.py <port> [vogel|setzen|plan|fuss]           (several with commas; default all four)
# Pictures in out/natur_bestand/.
import sys, os, json, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ALLE = ['vogel', 'setzen', 'plan', 'fuss']
WAS = [w for w in (sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else ','.join(ALLE)).split(',') if w]
OUT = lib.out('natur_bestand')
ck = lib.Checks('natur_bestand' + ('' if WAS == ALLE else '_' + '_'.join(WAS)))
SEITE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nachbau', 'bestand_seite.js'), encoding='utf-8').read()

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.garten(pg, port, '?gg&lage=echt&modus=garten')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')

    def steps(n=3):
        for _ in range(n): E('GAME.step(0.05)')

    def ruhig(n=3):
        # (what the page puts off for a moment: the choice after a click, the properties, a flight of the camera)
        for _ in range(3):
            steps(1); E('new Promise(r => setTimeout(r, 15))')
        steps(n)

    def bild(name): lib.shot(pg, OUT, name)

    def wer():  # … and by whom: { material|names|corners: calls }
        return J("""(() => { const M = {}, alt = [], wort = o => { let p = o, N = []; while (p && N.length < 3) { if (p.name) N.push(p.name); p = p.parent; } return (o.material && (o.material.name || o.material.type)) + '|' + N.join('<') + '|' + (o.geometry.attributes.position || { count: 0 }).count; };
          GAME.scene.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; const f = o.onAfterRender; alt.push([o, f]); o.onAfterRender = function () { const k = wort(o); M[k] = (M[k] || 0) + 1; return f.apply(this, arguments); }; });
          GAME.shot(); for (const [o, f] of alt) o.onAfterRender = f; return M; })()""")

    def rufe():  # draw calls of one picture as it stands now
        return E('(() => { const I = GAME.R.info; I.autoReset = false; I.reset(); GAME.shot(); const n = I.render.calls; I.autoReset = true; return n; })()')

    def klick(p):
        pg.mouse.move(*p); pg.mouse.down(); pg.mouse.up(); ruhig()

    def zieh(p, q):
        pg.mouse.move(*p); pg.mouse.down()
        for k in range(1, 9):
            pg.mouse.move(p[0] + (q[0] - p[0]) * k / 8, p[1] + (q[1] - p[1]) * k / 8); steps(1)
        pg.mouse.up(); ruhig()

    def frei():
        for _ in range(4):
            if not E('!!(GG.sel || GG.armiert)'): break
            pg.keyboard.press('Escape'); ruhig(1)

    def knopf(wort, wo='#ggeig'):
        # the button one sees, with a real click
        r = J("""((w, wo) => { const b = [...document.querySelectorAll(wo + ' button')].find(b => (b.textContent + ' ' + (b.title || '')).includes(w) && !b.disabled && b.getClientRects().length);
          if (!b) return null; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })(%s, %s)""" % (json.dumps(wort), json.dumps(wo)))
        if not r: return False
        pg.mouse.click(*r); ruhig()
        return True

    def ansicht(v):
        E(f"GG.ansicht('{v}'); 0")
        for _ in range(60):
            ruhig(1)
            if not E('!!(window.GGANSICHT && GGANSICHT.fliegt)') and E('GG.ansichtNow()') == v: break
        ruhig(3)

    nah = lambda a, c, t=0.2: bool(a) and bool(c) and ((a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2) ** 0.5 <= t
    gewaehlt = lambda art, i: E(f"(s => !!s && s.art === {json.dumps(art)} && String(s.id) === {json.dumps(str(i))})(BE.sel())")
    gesetzt = lambda: J("GBBEST.grundState().filter(e => e[0] === 'neu')") or []

    def baum_bei(x, y, h=5):  # the measured tree nearest to a place
        return E(f"(() => {{ let b = -1, d = 1e9; (RATSCHER.treeRecs || []).forEach((t, i) => {{ const e = Math.hypot(t.x - {x}, t.y - {y}); if (t.h >= {h} && e < d) {{ d = e; b = i; }} }}); return b < 0 ? null : 1e6 + b; }})()")

    def strauch_bei(x, y):
        return E(f"(() => {{ let b = -1, d = 1e9; STRAUCHREG.forEach((t, i) => {{ const e = Math.hypot(t.x - {x}, t.y - {y}); if (t.h > 1.4 && e < d) {{ d = e; b = i; }} }}); return b < 0 ? null : 2e6 + b; }})()")

    try:
        E(SEITE + ';0')
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)"); lib.settle_light(pg)
        if not E('!!(window.GG && GG.on)'): E("KERN.scenario('gartenbau').run(); 0")
        for _ in range(80):
            ruhig(1)
            if E('!!(GG.on && GPLAN.ready && RATSCHER.ready)'): break
        E('window.GGNEU && GGNEU.zu && GGNEU.zu(); 0'); ruhig(4)
        best0 = E('BE.best()')
        ansicht('vogel'); E('GAME.orbit(20, 38, 70, [0, -8, 0]); 0'); ruhig(4)
        rufe(); calls0 = rufe(); wer0 = wer(); netze0 = J('BE.netze()'); bild('00_heute_vogel')
        print('calls', calls0, 'nets', json.dumps(netze0), flush=True)

        if 'vogel' in WAS:
            for name, i, d, r in [('Baum bei Hubert', baum_bei(-50, -20), [5, 3], 42), ('Baum am Weg', baum_bei(60, -40), [-5, 3], 42), ('Strauch der Hecke', strauch_bei(12.3, 16), [-2, -1.5], 26)]:
                kurz = name.split()[0].lower() + '_' + name.split()[-1].lower()
                frei(); v = J(f'BE.baum({i})') if i is not None else None
                if not ck(f'{name}: ist da', v is not None, str(i)): continue
                p = J(f"BE.sicht('baum', {i}, {v['x']}, {v['y']}, {v['h']}, {r})"); ruhig(3)
                if not ck(f'{name}: liegt unter dem Zeiger', bool(p)): continue
                bild(f'10_{kurz}_vorher'); klick(p)
                if not ck(f'{name}: ein Klick wählt ihn', gewaehlt('baum', i), E('JSON.stringify(BE.sel())')): continue
                g = J(f'SITEPLAN.ground(BE.wie({json.dumps(p)}))'); q = J(f'BE.boden({g[0] + d[0]}, {g[1] + d[1]})')
                zieh(p, q); m = J(f'BE.baum({i})'); lib.page_shot(pg, OUT, f'11_{kurz}_gezogen')
                ck(f'{name}: gezogen steht er dort und wird dort gezeichnet', nah([m['x'] - v['x'], m['y'] - v['y']], d, 0.35 * math.hypot(*d)) and nah([m['bild'][0] - v['bild'][0], m['bild'][1] - v['bild'][1]], [m['x'] - v['x'], m['y'] - v['y']], 0.05), json.dumps([v, m]))
                pg.keyboard.press('Control+z'); ruhig(); z = J(f'BE.baum({i})')
                ck(f'{name}: Strg+Z bringt ihn zurück', nah([z['x'], z['y']], [v['x'], v['y']], 0.01), json.dumps([z['x'], z['y']]))
            # a building of a neighbour
            NB = J("[...HEUTE].filter(a => /^nb-/.test(a[0])).map(a => [a[0], a[1].name])") or []
            print('neighbours:', ', '.join(n for _, n in NB), flush=True)
            ck('Gebäude der Nachbarn sind da', len(NB) >= 6, len(NB))
            for k, name in [a for a in NB if 'erkstatt' in a[1]][:1] + [a for a in NB if 'cheune' in a[1]][:1]:
                kurz = 'nb_' + k.replace('nb-', '')
                frei(); v = J(f'BE.mitte({json.dumps(k)})'); weite = max(38, 2.7 * max(v['b'][1] - v['b'][0], v['b'][3] - v['b'][2]))
                p = J(f"BE.sicht('heute', {json.dumps(k)}, {v['m'][0]}, {v['m'][1]}, {v['h']}, {weite})"); ruhig(3)
                if not ck(f'{name}: liegt unter dem Zeiger', bool(p), json.dumps(v)): continue
                bild(f'20_{kurz}_vorher'); klick(p)
                if not ck(f'{name}: ein Klick wählt es', gewaehlt('heute', k), E('JSON.stringify(BE.sel())')): continue
                g = J(f'SITEPLAN.ground(BE.wie({json.dumps(p)}))'); q = J(f'BE.boden({g[0] + 2.4}, {g[1] - 1.8})')
                zieh(p, q); m = J(f'BE.mitte({json.dumps(k)})')
                ck(f'{name}: 3 m gezogen steht es dort', nah([m['m'][0] - v['m'][0], m['m'][1] - v['m'][1]], [2.4, -1.8], 0.9), json.dumps([v['m'], m['m']]))
                pg.keyboard.press('r'); ruhig(); lib.page_shot(pg, OUT, f'21_{kurz}_gezogen_gedreht')
                ck(f'{name}: R dreht es, der Entwurf bleibt, wie er war', abs(J(f'((BE.heute().ding || {{}})[{json.dumps(k)}] || {{}}).da || 0')) > 0.5 and E('BE.best()') == best0, E('JSON.stringify(BE.heute().ding || {})'))
                pg.keyboard.press('Control+z'); ruhig(1); pg.keyboard.press('Control+z'); ruhig(); z = J(f'BE.mitte({json.dumps(k)})')
                ck(f'{name}: zweimal Strg+Z, und es steht wie vorher', nah(z['m'], v['m'], 0.02), json.dumps([z['m'], v['m']])); bild(f'22_{kurz}_zurueck')
            # a house of the village
            frei()
            H = J("""(() => { if (!window.GBHAUS) return null; for (const [x, y] of [[-60, 30], [60, 40], [-70, -40], [0, 90], [90, 0], [-100, 0], [0, -110]]) for (const el of [58, 40]) { GAME.orbit(20, el, 85, [x, y, 0]); GAME.step(0.02);
              for (let py = 190; py < 600; py += 16) for (let px = 340; px < 930; px += 16) { const g = BE.treffer([px, py]); if (g && /^haus:/.test(g.id)) return { g, p: [px, py] }; } } return null; })()""")
            if ck('ein Haus ringsum liegt unter dem Zeiger', bool(H), json.dumps(H)):
                w0 = J('BE.waende()'); ruhig(3); bild('30_haus_vorher'); klick(H['p'])
                ck('ein Haus ringsum: ein Klick wählt es', gewaehlt(H['g']['art'], H['g']['id']), E('JSON.stringify(BE.sel())'))
                g = J(f"SITEPLAN.ground(BE.wie({json.dumps(H['p'])}))"); q = J(f'BE.boden({g[0] + 4}, {g[1] + 2})')
                zieh(H['p'], q); lib.page_shot(pg, OUT, '31_haus_gezogen')
                ck('ein Haus ringsum: es geht mit, samt Wänden', E(f'BE.anders({json.dumps(w0)}, BE.waende())') > 3 and any(k.startswith('haus:') for k in (J('BE.heute().ding || {}') or {})), E('JSON.stringify(BE.heute().ding || {})'))
                pg.keyboard.press('Control+z'); ruhig(); ck('ein Haus ringsum: Strg+Z', E(f'BE.anders({json.dumps(w0)}, BE.waende())') == 0); bild('32_haus_zurueck')

        if 'setzen' in WAS:
            frei(); ansicht('vogel'); n0 = len(gesetzt()); da = 0; zuletzt = None
            ORTE = [('birch', -8, -20), ('birch', -5, -25), ('trauerweide', -45, -6), ('spruce', -50, 2), ('apple', -40, 1), ('pappel', -55, -8), ('kastanie', -38, -14), ('kopfweide', -47, 8)]
            E('GAME.orbit(20, 40, 62, [-28, -10, 0]); 0'); ruhig(3); bild('40_setzen_vorher')
            for art, x, y in ORTE:
                if art != zuletzt: frei(); E(f"GG.arm('heutebaum', '{art}'); 0"); ruhig(1); zuletzt = art
                # (each place in the middle of the picture: beside it lie the library and the properties)
                E(f'GAME.orbit(20, 46, 40, [{x}, {y}, 0]); 0'); steps(1); p = J(f'BE.boden({x}, {y})')
                if not ck(f'{art}: der Platz ist im Bild', bool(p)): continue
                klick(p); L = gesetzt(); t = L[-1] if L else [0] * 7
                ok = len(L) == n0 + da + 1 and t[4] == art and nah([t[2], t[3]], [x, y], 0.3); da = len(L) - n0
                ck(f'{art}: mit einem Klick gesetzt', ok, json.dumps(t))
            ck('die Art bleibt in der Hand, bis Esc kommt', E("!!GG.armiert && GG.armiert.art === 'heutebaum'")); lib.page_shot(pg, OUT, '41_gesetzt_mit_leiste')
            frei(); ck('Esc legt sie weg', not E('!!GG.armiert')); E('GAME.orbit(20, 40, 62, [-28, -10, 0]); 0'); ruhig(3); bild('42_gesetzt_vogel')
            E("GG.ansicht('fuss'); GAME.view(-30, -22, 1.65, 315, 6); 0"); ruhig(4); bild('43_gesetzt_vom_boden'); ansicht('vogel')
            for _ in range(da): pg.keyboard.press('Control+z'); ruhig(1)
            ck('jeder Baum war ein Schritt „Rückgängig“', len(gesetzt()) == n0, f'{da} gesetzt, {len(gesetzt())} übrig'); ck('gesetzte Bäume: der Entwurf ist, wie er war', E('BE.best()') == best0)

        if 'plan' in WAS:
            frei(); ansicht('plan'); E('GGLUFT.zeige(true); 0'); i = baum_bei(-50, -20); v = J(f'BE.baum({i})') or {'x': -50.4, 'y': -19.7}
            for _ in range(40):
                ruhig(1)
                if E('GGLUFT.an && GGLUFT.zustand().zeigt'): break
            E("GGLUFT.was && GGLUFT.was('baum'); 0"); E('GAME.P.tx = -30; GAME.P.ty = -8; GAME.P.th = 62; 0'); ruhig(4); lib.page_shot(pg, OUT, '50_plan_luftbild')
            p = J(f"BE.boden({v['x']}, {v['y']})")
            if ck('Plan mit Luftbild: der Baum bei Hubert ist im Bild', bool(p)):
                klick(p); ck('Plan mit Luftbild: am Stamm angetippt ist er gewählt', gewaehlt('baum', i), E('JSON.stringify(BE.sel())')); q = J(f"BE.boden({v['x'] + 3}, {v['y'] - 2})")
                zieh(p, q); m = J(f'BE.baum({i})') or v; ck('Plan mit Luftbild: gezogen steht er dort', nah([m['x'], m['y']], [v['x'] + 3, v['y'] - 2], 0.3), json.dumps([m['x'] - v['x'], m['y'] - v['y']])); lib.page_shot(pg, OUT, '51_plan_gezogen')
                pg.keyboard.press('Control+z'); ruhig(); z = J(f'BE.baum({i})') or v; ck('Plan mit Luftbild: Strg+Z', nah([z['x'], z['y']], [v['x'], v['y']], 0.01))
            NB = J("[...HEUTE].filter(a => /Werkstatt/.test(a[1].name) && /^nb-/.test(a[0])).map(a => a[0])") or []
            if NB:
                E("GGLUFT.was && GGLUFT.was('dinge'); 0"); frei(); v = J(f'BE.mitte({json.dumps(NB[0])})'); E(f"GAME.P.tx = {v['m'][0]}; GAME.P.ty = {v['m'][1]}; GAME.P.th = 40; 0"); ruhig(4); p = J(f"BE.boden({v['m'][0]}, {v['m'][1]})")
                klick(p); ck('Plan mit Luftbild: Huberts Werkstatt lässt sich antippen', gewaehlt('heute', NB[0]), E('JSON.stringify(BE.sel())'))
                zieh(p, J(f"BE.boden({v['m'][0] + 2}, {v['m'][1] + 1})")); m = J(f'BE.mitte({json.dumps(NB[0])})'); ck('… und ziehen', nah([m['m'][0] - v['m'][0], m['m'][1] - v['m'][1]], [2, 1], 0.25), json.dumps([v['m'], m['m']])); lib.page_shot(pg, OUT, '52_plan_werkstatt')
                pg.keyboard.press('Control+z'); ruhig()
            E('GGLUFT.zeige(false); 0'); ruhig(2)

        if 'fuss' in WAS:
            frei(); v = J('BE.baum(9)'); p = None
            for dx, dy in [(0, -7), (7, 0), (0, 7), (-7, 0), (5, 5), (-5, -5)]:
                yaw = math.degrees(math.atan2(-dx, -dy)); E(f"GG.ansicht('fuss'); GAME.setView3 && GAME.setView3(false, true); GAME.view({v['x'] + dx}, {v['y'] + dy}, 1.65, {yaw}, 4); 0"); ruhig(3)
                for _ in range(4): ruhig(2) # (whoever stands in a bush or a wall there is pushed out of it first)
                p = J(f"BE.wo('baum', 9, {v['x']}, {v['y']}, 1.7, 90)")
                if p: break
            if ck('zu Fuß: ein Baum im Garten liegt unter dem Zeiger', bool(p)):
                bild('60_fuss_vorher'); p = J(f"BE.wo('baum', 9, {v['x']}, {v['y']}, 1.7, 90)") or p; klick(p); steps(6); ck('zu Fuß: ein Klick wählt ihn', gewaehlt('baum', 9), E('JSON.stringify(BE.sel())')); lib.page_shot(pg, OUT, '61_fuss_gewaehlt')
                P0 = J('[GAME.P.x, GAME.P.y, GAME.P.yaw]'); ck('zu Fuß: eine Zeile sagt, wie man ihn mitnimmt', 'E nimmt ihn mit' in E('document.body.innerText')); ruhig(4); pg.keyboard.down('e'); steps(3); pg.keyboard.up('e'); ruhig(2)  # (since V66 with a key, on a phone „Umsetzen“)
                E(f'GAME.view({P0[0]}, {P0[1]}, 1.65, {P0[2]} + 38, -10); 0'); ruhig(2); r = J("(r => [r.left + r.width / 2, r.top + r.height * 0.55])(BE.cv().getBoundingClientRect())")
                pg.mouse.move(*r); ruhig(3); lib.page_shot(pg, OUT, '62_fuss_in_der_hand'); klick(r); steps(4); m = J('BE.baum(9)'); bild('63_fuss_abgesetzt')
                ck('zu Fuß: abgesetzt steht er dort, wohin man zeigt', 1.5 < math.hypot(m['x'] - v['x'], m['y'] - v['y']) < 40, json.dumps([m['x'] - v['x'], m['y'] - v['y']]))
                pg.keyboard.press('Control+z'); ruhig(); z = J('BE.baum(9)'); ck('zu Fuß: Strg+Z', nah([z['x'], z['y']], [v['x'], v['y']], 0.01))

        frei(); ansicht('vogel'); E('GAME.orbit(20, 38, 70, [0, -8, 0]); 0'); ruhig(4); rufe(); calls1 = rufe(); bild('90_wieder_heute')
        wer1 = wer(); mehr = {k: [wer0.get(k, 0), n] for k, n in wer1.items() if n > wer0.get(k, 0)}; print('more than at the start:', json.dumps(mehr, ensure_ascii=False), flush=True)
        ck('alles zurückgenommen kostet ein Bild so viel wie am Anfang', calls1 <= calls0 + 12, f'{calls0} → {calls1} ' + json.dumps(mehr, ensure_ascii=False)[:900]); ck('der Entwurf blieb leer', E('BE.best()') == best0, E('BE.best()'))
        ok, r = lib.check_gl(pg); ck('alle Programme passen auf eine übliche Grafikkarte', ok, json.dumps(r)[:200])
    except Exception as ex:
        import traceback; traceback.print_exc(); ck('ran through', False, repr(ex)[:300])
    pg.close(); ck.errors(errs); ck.done()

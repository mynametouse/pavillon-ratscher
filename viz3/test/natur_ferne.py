# v27-ferne: every tree and shrub of today one sees can be put right, the neighbours' too – with a real mouse, in all three views, and pictures of it.
# Falko, 23.12.2026: „ich möchte auch bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken.“
#   Vogelblick: a click chooses a tree at the neighbours', a drag moves it, Strg+Z takes it back, + makes it higher, „Steht nicht (mehr)“ / „Steht doch“
#   plan:       a tap at its trunk, a drag, the arrows; the aerial photo on
#   on foot:    a click chooses it, „Umsetzen“ takes it along, a click sets it down
#   after loading anew it stands where it was put; no mesh, no draw call more, no new shader
# (chosen, dragged, saved, taken back one by one without a browser: viz3/test/nachbau/fernbaum.mjs)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9083 --serve natur_ferne
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_ferne')
ck = lib.Checks('natur_ferne')

HELP = """window.FB = {
  cv: () => document.querySelector('#stage canvas'),
  pix(x, y, z) { if (GAME.P.mode === 'orbit') GAME.orbit(GAME.P.az, GAME.P.el, GAME.P.r, GAME.P.tgt); else SITEPLAN.ground({ clientX: 0, clientY: 0 });
    GAME.cam.updateMatrixWorld(); const r = FB.cv().getBoundingClientRect(), p = new THREE.Vector3(x, z, -y).project(GAME.cam);
    return p.z > 1 || Math.abs(p.x) > 0.96 || Math.abs(p.y) > 0.96 ? null : [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height]; },
  // is the picture itself there (no window of the planner over it)
  frei: p => document.elementFromPoint(p[0], p[1]) === FB.cv(),
  satz: idx => (idx >= 2e6 ? STRAUCHREG[idx - 2e6] : RATSCHER.treeRecs[idx - 1e6]),
  bild(idx) { const q = FB.satz(idx), m = new THREE.Matrix4(), [im, i] = q.inst[0]; im.getMatrixAt(i, m); const e = m.elements;
    return { x: +e[12].toFixed(2), y: +(-e[14]).toFixed(2), hoch: +Math.hypot(e[4], e[5], e[6]).toFixed(4), h: +q.h.toFixed(2), stamm: idx < 2e6 ? WCOL.treeAt(q.x, q.y, 0.1) >= 0 : null }; },
  // the point where a click meets this tree in the picture as it is now, or null
  punkt(idx) { const b = GBBEST.baum(idx); for (const f of [0.62, 0.5, 0.75, 0.3]) { const p = FB.pix(b.x, b.y, (b.z || 0) + b.h * f); if (!p || !FB.frei(p)) continue;
      const g = GGBEST.treffer({ target: FB.cv(), clientX: p[0], clientY: p[1] }); if (g && g.art === 'baum' && g.id === idx) return p; } return null; },
  kosten() { const R = GAME.R; GAME.shot(); R.info.autoReset = false; R.info.reset(); GAME.shot(); const o = { calls: R.info.render.calls, tris: R.info.render.triangles, prog: R.info.programs.length }; R.info.autoReset = true; return o; },
}"""

with lib.browser() as b:
    errs = []
    ctx = b.new_context(viewport={'width': 1360, 'height': 800})

    def seite():
        pg = ctx.new_page()
        lib.preset(pg, 'mittel')
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        lib.garten(pg, port, '?gg')
        pg.evaluate(HELP)
        pg.evaluate("GG.on || KERN.scenario('gartenbau').run(); 0")
        lib.until(pg, 'window.GG && GG.on && GPLAN.ready', 120)
        pg.evaluate("window.GGNEU && GGNEU.zu && GGNEU.zu(); 0")
        return pg

    pg = seite()
    E = lambda js: pg.evaluate(js)
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ') ?? "null"'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f'GAME.step({dt})')
        E("new Promise(r => requestAnimationFrame(() => r()))")

    def sicht(v):
        E(f"GGANSICHT.geh('{v}', {{ sofort: true, ganz: true }})")
        steps(8)
        for _ in range(120):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
                break
            steps(1)

    def zug(p0, dx, dy, n=8):
        pg.mouse.move(p0[0], p0[1])
        pg.mouse.down()
        for k in range(1, n + 1):
            pg.mouse.move(p0[0] + dx * k / n, p0[1] + dy * k / n)
            steps(1)
        pg.mouse.up()
        steps(3)

    def klick(p):
        pg.mouse.move(p[0], p[1])
        pg.mouse.down()
        pg.mouse.up()
        time.sleep(0.1)
        steps(3)

    sel = lambda: J('GG.sel && [GG.sel.art, GG.sel.id]')
    knopf = lambda s: E(f"document.querySelector('#ggeig {s}').click()") or steps(3)
    ort = lambda i: J(f'GBBEST.grundVon({i})')

    n = J('(RATSCHER.treeRecs || []).length')
    print('gemessene Bäume', n, 'Sträucher', J('STRAUCHREG.length'), 'echter Ort', J('!!(window.LAGE && LAGE.an)'), flush=True)
    ck('die gemessenen Bäume sind da', n > 1000, n)
    if n > 1000:
        # ---------------- the Vogelblick: over the neighbours' ----------------
        sicht('vogel')
        wahl = None
        for az in (250, 220, 280, 190, 310, 130, 60, 0):
            E(f'GAME.orbit({az}, 30, 62, GAME.P.tgt)')
            steps(3)
            wahl = J("(() => { for (const q of GBFERN.imBild(-80, -60, 80, 60).filter(q => q.idx < 2e6 && q.wo === 'nachbar' && q.h > 5 && q.h < 18)) { const p = FB.punkt(q.idx); if (p) return { idx: q.idx, p }; } return null; })()")
            if wahl:
                break
        ck('ein Baum beim Nachbarn ist im Vogelblick unter dem Zeiger', wahl is not None, wahl)
        if wahl:
            i, p = wahl['idx'], wahl['p']
            v0 = J(f'FB.bild({i})')
            lib.page_shot(pg, OUT, '1_vogel_vorher')
            klick(p)
            ck('ein Klick wählt ihn', sel() == ['baum', i], sel())
            t = E("document.querySelector('#ggeig').textContent")
            ck('das Fenster sagt, woher er kommt, und bietet kein Fällen', 'Gemessen 2024' in t and 'Steht nicht (mehr)' in t and 'Fällen' not in t, t[:200])
            ck('der Klick allein verschiebt nichts', J(f'FB.bild({i})') == v0)
            # (counted in one breath, with the tree chosen before and after: the world goes on building and walking about meanwhile)
            k0, k1 = J(f"(() => {{ const a = FB.kosten(); GGBEST.richte({i}, {{ dx: 3, dy: 1 }}); const b = FB.kosten(); GG.verlauf.zurueck(); return [a, b]; }})()")
            print('Zeichenaufrufe vorher', k0, 'versetzt', k1, flush=True)
            ck('kein Zeichenaufruf und kein Programm mehr', k1['calls'] <= k0['calls'] + 2 and k1['prog'] <= k0['prog'], [k0, k1])
            zug(p, 90, 34)
            v1, o = J(f'FB.bild({i})'), ort(i)
            ck('ein Zug versetzt ihn', o is not None and (o['dx'] ** 2 + o['dy'] ** 2) ** 0.5 > 0.5 and abs(v1['x'] - v0['x'] - o['dx']) < 0.05 and v1['stamm'], [v0, v1, o])
            lib.page_shot(pg, OUT, '2_vogel_versetzt')
            pg.keyboard.press('Control+z')
            steps(3)
            ck('Strg+Z stellt ihn zurück', J(f'FB.bild({i})') == v0, J(f'FB.bild({i})'))
            pg.keyboard.press('Control+y')
            steps(3)
            ck('Strg+Y versetzt ihn wieder', J(f'FB.bild({i})') == v1)
            E(f"GG.waehle('baum', {i})")
            steps(3)
            for _ in range(4):
                knopf('[data-gbest="h+"]')
            v2 = J(f'FB.bild({i})')
            ck('„+“ macht ihn höher', v2['h'] > v1['h'] + 1.5 and v2['hoch'] > v1['hoch'] * 1.08, [v1, v2])
            lib.page_shot(pg, OUT, '3_vogel_hoeher')
            knopf('[data-gbest="fehlt"]')
            ck('„Steht nicht (mehr)“ nimmt ihn weg', J(f'FB.bild({i})')['hoch'] == 0 and sel() == ['fehlt', f'b:{i}'], sel())
            lib.page_shot(pg, OUT, '4_vogel_steht_nicht')
            knopf('[data-gbest="doch"]')
            ck('„Steht doch“ holt ihn zurück', J(f'FB.bild({i})') == v2 and sel() == ['baum', i], sel())
            # ---------------- a shrub the map's growth has strewn: it can only be taken out ----------------
            w = J("(() => { const L = []; if (window.BWSTRAUCH && BWSTRAUCH.G) BWSTRAUCH.umkreis(GAME.cam.position.x, -GAME.cam.position.z, 140, (x, y, h) => h > 1.2 && L.push([x, y, h])); return L.slice(0, 60); })()")
            print('gestreute Sträucher in der Nähe', len(w), J('window.BWSTRAUCH ? BWSTRAUCH.state() : null'), flush=True)
            g = None
            for x, y, h in w[:12]:
                E(f'GAME.orbit(20, 40, 18, [{x}, {y}, 1])')
                steps(2)
                g = J(f"(() => {{ const p = FB.pix({x}, {y}, (KERN.ground({x}, {y}) || 0) + {h} * 0.5), t = p && GGBEST.treffer({{ target: FB.cv(), clientX: p[0], clientY: p[1] }}); return t && t.art === 'baum' && t.id >= 3e6 ? {{ id: t.id, p }} : null; }})()")
                if g:
                    break
            if w:
                ck('ein gestreuter Strauch ist unter dem Zeiger', g is not None, w[:2])
            if g:
                n0 = J('BWSTRAUCH.state().placed')
                E(f"GG.waehle('baum', {g['id']})")
                steps(3)
                lib.page_shot(pg, OUT, '4b_strauch')
                knopf('[data-gbest="fehlt"]')
                steps(3)
                n1 = J('BWSTRAUCH.state().placed')
                lib.page_shot(pg, OUT, '4c_strauch_weg')
                pg.keyboard.press('Control+z')
                steps(3)
                ck('„Steht nicht (mehr)“ nimmt ihn weg, Strg+Z holt ihn zurück', n1 < n0 and J('BWSTRAUCH.state().placed') == n0, [n0, n1, J('BWSTRAUCH.state().placed')])
            # ---------------- the plan ----------------
            sicht('plan')
            q = J(f'GBBEST.baum({i})')
            E(f"GG.waehle(null); GAME.P.tx = {q['x']}; GAME.P.ty = {q['y']}; GAME.P.th = 48")
            steps(5)
            p = J(f"FB.pix({q['x']}, {q['y']}, 0.05)")
            klick(p)
            ck('Plan: ein Tipp auf den Stamm wählt ihn', sel() == ['baum', i], sel())
            a = ort(i)
            zug(p, 60, 0)
            c = ort(i)
            ck('Plan: ein Zug versetzt ihn', c is not None and abs(c['dx'] - a['dx']) + abs(c['dy'] - a['dy']) > 0.5, [a, c])
            pg.keyboard.press('ArrowRight')
            steps(2)
            d = ort(i)
            ck('Plan: die Pfeiltaste schiebt ihn um 10 cm', 0.05 < ((d['dx'] - c['dx']) ** 2 + (d['dy'] - c['dy']) ** 2) ** 0.5 < 0.16, [c, d])
            lib.page_shot(pg, OUT, '5_plan')
            # ---------------- on foot ----------------
            q = J(f'GBBEST.baum({i})')
            sicht('fuss')
            E(f"HUD.LOCK.want = false; GG.waehle(null); GAME.setView3(false, true); GAME.view({q['x']} + 9, {q['y']} - 3, KERN.ground({q['x']} + 9, {q['y']} - 3) + 1.62, Math.atan2(-9, 3) * 180 / Math.PI, 8)")
            steps(4)
            p = J(f'FB.punkt({i})')
            ck('zu Fuß ist er unter dem Zeiger', p is not None)
            if p:
                klick(p)
                ck('zu Fuß: ein Klick wählt ihn', sel() == ['baum', i], sel())
                lib.page_shot(pg, OUT, '6_fuss_gewaehlt')
                E(f'GGBEST.nimmMit({i})')
                # a place on the ground nearer to the walker where the picture itself is under the pointer (no bar, no window)
                z = J(f"(() => {{ for (let a = 1; a < 7; a += 0.5) for (const s of [0, -1, 1, -2, 2, -3, 3]) {{ const x = {q['x']} + a, y = {q['y']} - a / 3 + s, p = FB.pix(x, y, KERN.ground(x, y) || 0); if (p && FB.frei(p)) return {{ p, x, y }}; }} return null; }})()")
                ck('zu Fuß: der Boden ist frei im Bild', z is not None)
                z = z or {'p': [900, 600], 'x': 0, 'y': 0}
                pg.mouse.move(z['p'][0], z['p'][1])
                steps(4)
                w = J(f'FB.bild({i})')
                ck('zu Fuß: er steht, wohin man auf den Boden zeigt', abs(w['x'] - z['x']) < 0.6 and abs(w['y'] - z['y']) < 0.6, [z, w])
                lib.page_shot(pg, OUT, '7_fuss_getragen')
                klick(z['p'])
                w2 = J(f'FB.bild({i})')
                ck('zu Fuß: ein Klick setzt ihn ab', J('!GGBEST.S.traegt') and w2['stamm'] and abs(w2['x'] - w['x']) < 0.3, [w, w2])
            soll, liste = J(f'FB.bild({i})'), J('GBFERN.liste()')
            pg.close()
            # ---------------- loaded anew ----------------
            pg = seite()
            ck('neu geladen: er steht, wo er hingestellt wurde', J(f'FB.bild({i})') == soll, [soll, J(f'FB.bild({i})')])
            ck('neu geladen: die Liste ist dieselbe', J('GBFERN.liste()') == liste, J('GBFERN.liste()'))
    ck.errors(errs)
ck.done()

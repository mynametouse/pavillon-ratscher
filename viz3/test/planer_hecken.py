# the general garden planner: hedges along the border (docs/planer/hecken.md). The net that sees them runs beside the page (viz3/src/grund/baeume/hecken_netz.js), and what the photo shows
# at a side is ticked already in „Was steht an deiner Grenze?“ (nachfrage.js, ringsum_foto.js). On invented photos whose truth is known (…/planer/probe/baeume.html)
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_hecken
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_hecken'); ck = lib.Checks('planer_hecken'); errs = []; fehlt = []; geholt = []
with lib.browser() as b:
    pg = b.new_page(viewport={'width': 1280, 'height': 631})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.on('response', lambda r: (fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None, geholt.append(r.url)))
    bild = lambda name: pg.screenshot(path=os.path.join(OUT, name + '.png'))
    def ruhe(): pg.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    def oeffne(q):
        pg.goto(f'http://localhost:{port}/planer/probe/baeume.html{q}', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=30000); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=40000); ruhe()
    F = lambda: pg.evaluate('PROBE.funde.zustand().fragen'); D = lambda t='hecke': pg.evaluate("t => PROBE.funde.zustand().dinge.filter(d => d.typ === t)", t)
    text = lambda: pg.inner_text('[data-frage=ringsum]').replace('\u00a0', ' ') if pg.locator('[data-frage=ringsum]').count() else ''
    def seite(i, t=.4):  # a click on side i of the border
        p = pg.evaluate("""([i, t]) => { const G = PROBE.paket.grenze, a = G[i], b = G[(i + 1) % G.length], r = PROBE.karte.el.getBoundingClientRect(), p = PROBE.funde.zustand().auf(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); return [p[0] + r.left, p[1] + r.top]; }""", [i, t])
        pg.mouse.move(*p); pg.mouse.click(*p); ruhe()
    gruen = lambda: pg.evaluate("""() => { // ticks in the picture: white on the green of „Stimmt“
      const c = document.querySelector('main canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += Math.abs(d[i] - 63) + Math.abs(d[i + 1] - 122) + Math.abs(d[i + 2] - 55) < 6; return n; }""")

    # ---- what the photo shows is ticked, and the question is about the others ----
    oeffne('?finder=wahrheit'); s = F(); h = D()
    ck('two of four sides have their hedge from the photo, two are open', len(s['foto']) == 2 and len(s['offen']) == 2 and s['seiten'] == 4, json.dumps(s))
    ck('the question says so and asks about the others', 'An 2 von 4 Seiten zeigt das Foto eine Hecke' in text() and 'an den anderen' in text() and pg.locator('[data-frage=ringsum] button').count() == 4, text()); bild('1_angekreuzt')
    ck('… with a tick on each in the picture', gruen() > 100, gruen())
    # one of them alone: „Hecke“ is pressed; it is a fence after all
    i, j = s['foto']; seite(i); ck('a click on such a side: „Hecke“ is ticked', 'Das Foto zeigt hier eine Hecke' in text() and pg.get_attribute('[data-ring=hecke]', 'aria-pressed') == 'true', text()); bild('2_seite')
    pg.click('[data-ring=zaun]'); ruhe(); s = F(); ck('… and becomes a fence: the hedge is gone, the others are still asked about', s['foto'] == [j] and len(D('zaun')) == 1 and len(s['offen']) == 2 and 'An einer von 4 Seiten' in text(), json.dumps([s, text()])); bild('3_zaun')
    pg.keyboard.press('Control+z'); ruhe(); ck('Strg+Z: the hedge and its tick are back', len(F()['foto']) == 2 and not D('zaun') and len(D()) == len(h))
    seite(i); pg.click('[data-ring=hecke]'); ruhe(); ck('„Hecke“ at such a side: the photo’s own one is right, no second one', len(D()) == len(h) and F()['foto'] == [j] and sum(d['sicher'] == 1 for d in D()) == 1)
    pg.click('[data-ring=mauer]'); ruhe(); s = F(); ck('a wall at the others; what was ticked is right now, and nobody is asked again', len(D('mauer')) == 2 and not s['fragt'] and pg.locator('[data-frage=ringsum]').count() == 0 and sum(d['sicher'] == 1 for d in D()) >= 2, json.dumps(s)); bild('4_fertig')
    # nothing is open: one click says that it is right
    pg.evaluate("""() => { const p = structuredClone(PROBE.paket), G = p.grenze, Z = PROBE.funde.zustand().fragen; p.umgebung.linien = [0, 1, 2, 3].map(i => ({ typ: 'zaun', linie: [G[i], G[(i + 1) % 4]] })); return PROBE.noch(p); }"""); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=20000); ruhe()
    ck('nothing open: only „Stimmt“', pg.locator('[data-frage=ringsum] button').count() == 1 and 'klick sie im Bild an' in text(), text()); bild('5_stimmt')
    pg.click('[data-ring=stimmt]'); ruhe(); ck('… and it is', not F()['fragt'] and sum(d['sicher'] == 1 for d in D()) >= 2 and not [d for d in D() if d['quelle'] == 'hand'])
    # ---- while the photo is looked at, everything that does not hang on it can be done ----
    Z = lambda: pg.evaluate("(() => { const z = PROBE.funde.zustand(); return { sucht: z.sucht, werkzeug: z.werkzeug, hand: z.dinge.filter(d => d.quelle === 'hand').map(d => d.typ).sort(), foto: z.dinge.filter(d => d.quelle === 'luftbild').length }; })()")
    pg.goto(f'http://localhost:{port}/planer/probe/baeume.html?finder=wahrheit&dauer=6', wait_until='load'); pg.wait_for_function('window.PROBE && PROBE.funde && PROBE.funde.zustand().sucht', timeout=30000); ruhe()
    ck('it says that it is looking, and asks nothing about the border yet', 'Ich suche' in pg.inner_text('.gp-fu-karte') and not text(), pg.inner_text('aside')[:200])
    seite(i); pg.click('[data-ring=zaun]'); ruhe(); pg.click('[data-wz=baum]'); q = pg.evaluate("(() => { const r = PROBE.karte.el.getBoundingClientRect(), p = PROBE.funde.zustand().auf(0, 0); return [p[0] + r.left, p[1] + r.top]; })()"); pg.mouse.move(*q); pg.mouse.click(*q); ruhe(); z = Z(); bild('6_waehrend')
    ck('… meanwhile a side of the border is answered and a tree is set', z['sucht'] and z['hand'] == ['baum', 'zaun'], json.dumps(z))
    pg.keyboard.press('Escape'); pg.wait_for_function('!PROBE.funde.zustand().sucht', timeout=20000); ruhe(); z, s = Z(), F(); ck('then what it has found is there, too, and no hedge where somebody has said fence', z['hand'] == ['baum', 'zaun'] and z['foto'] > 4 and i not in s['foto'] and j in s['foto'] and i not in s['offen'], json.dumps([z, s])); bild('7_danach')
    # ---- the net itself, beside the page ----
    for g, hat in ((1, [0, 3]), (4, [0, 1]), (7, [0, 1])):
        t0 = time.time(); oeffne(f'?garten={g}&finder=netz'); s = F(); ck(f'garden {g}: the net sees the hedges on the photo, and the page does not wait long', all(i in s['foto'] for i in hat) and time.time() - t0 < 20, json.dumps([s, round(time.time() - t0, 1)])); bild(f'6_netz_{g}')
    ck('its weights are fetched, once a page', len([u for u in geholt if u.endswith('/netz/hecken.bin')]) in (1, 3), json.dumps([u for u in geholt if 'hecken' in u]))
    # without the weights it is the finder of before
    pg.route('**/netz/hecken.*', lambda r: r.abort()); errs0 = len(errs); oeffne('?garten=1&finder=netz'); ck('no weights: the finder of before, nothing breaks', len(pg.evaluate('PROBE.funde.zustand().dinge')) > 4 and not pg.evaluate('PROBE.funde.zustand().ausfall')); del errs[errs0:]
    ck('nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
    ck('nothing is missing', not fehlt, json.dumps(fehlt[:6]))
    ck.errors(errs); ck.done()

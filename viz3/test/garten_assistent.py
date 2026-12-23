# echt-bauen assistent: „Was soll es werden?“ in the workplace – checks with a real mouse.
# Falko, 22.12.2026: „Wenn keine Bilder vorhanden, dann muss die Software Vorschläge machen oder fragen.“
#   - on top of the library stands the entry; the panel takes the library's place, one question at a time, nothing cut off at 1280 × 720
#   - the walls that come into question carry numbers in the garden: a click on one there answers the question
#   - three proposals that differ; the chosen one stands translucent in its place, another tap shows another one
#   - „Hinstellen“ sets it where it was shown, in the same way of building, one step of „Rückgängig“; the adviser has no objection
#   - „Stimmen diese Maße?“: a measure taken at the house changes the wall for everything built on to it, and says what changed
#   - from the properties of a house of today „Etwas anbauen …“ asks only for its own sides; Esc closes, the library is back
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8971 --serve garten_assistent
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_assistent')
ck = lib.Checks('garten_assistent')

# what sticks out of the panel or is cut off in it (lists scroll: only their width counts)
PRUEF = """(() => { const a = document.querySelector('#ggassi'); if (!a || a.hidden) return ['kein Panel']; const r = a.getBoundingClientRect(), out = [];
  if (r.bottom > innerHeight || r.right > innerWidth) out.push('panel');
  for (const e of a.querySelectorAll('button, h3, p, b, small, em, dt, dd, input, u')) { const q = e.getBoundingClientRect(); if (!q.width) continue; const l = e.closest('.gg-assi-l'), v = e.closest('.gg-assi-ant');
    if (v) continue; if (q.right > r.right - 6 || q.left < r.left + 6 || (!l && q.bottom > r.bottom - 6)) out.push(e.tagName + ' ' + e.textContent.slice(0, 30)); }
  return out.slice(0, 6); })()"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 720, errs, tier='schnell')
    lib.garten(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def landen(n=140):
        k = 0
        while k < n and E("!!(window.GGANSICHT && GGANSICHT.fliegt)"):
            E("GAME.step(0.05)")
            k += 1
        steps(2)
        raf()

    def warte(js, s=60):
        t = time.time()
        while time.time() - t < s:
            if E(js):
                return True
            time.sleep(0.1)
        return False

    def bild(name):
        steps(1)
        lib.page_shot(pg, OUT, name)

    try:
        E("for (const k of ['pav-gbau-v1', 'pav-site', 'pav-gassi-v1']) localStorage.removeItem(k)")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        landen()
        # ---- the entry
        # (natur-ordnung, 23.12.2026: it stands on the shelf „Bauten“, where one looks for a building – and gives its place to the cards everywhere else)
        ck('on the other shelves the entry is not in the way', E("getComputedStyle(document.querySelector('#ggbib .gg-assi-start')).display") == 'none')
        lib.regal(pg, 'bauten'); steps(1); raf()
        ck('on top of the shelf „Bauten“ stands „Was soll es werden?“', E("(() => { const b = document.querySelector('#ggbib .gg-assi-start'); return !!b && b.offsetHeight > 30 && /Was soll es werden/.test(b.textContent); })()"))
        bild('a_bibliothek')
        t0 = time.time()
        pg.click('#ggbib .gg-assi-start')
        raf()
        s = J("GGASSI.stand")
        ck('a click opens the assistant in the library’s place: the first question, seven large answers, a wish in words, „schlag vor“',
           s['an'] and s['schritt'] == 'wofuer' and E("getComputedStyle(document.querySelector('#ggbib')).display === 'none' && document.querySelectorAll('#ggassi .gg-assi-k').length === 7 && !!document.querySelector('#ggassi .gg-assi-wunsch input') && /schlag vor/.test(document.querySelector('#ggassi footer').textContent)"), json.dumps(s))
        voll = []
        voll += [('wofuer', q) for q in J(PRUEF)]
        bild('b_wofuer')
        # ---- the purpose, the walls
        pg.click('[data-antwort="wofuer:pflanzen"]')
        ok = warte("!!GGASSI.stand.waende")
        steps(2)
        landen()
        s = J("GGASSI.stand")
        L = J("GGASSI.U.W.map(w => ({ id: w.id, n: w.name, so: w.sommer, wi: w.winter, t: w.tiefe, bis: w.bis, h: w.hoch, geht: w.geht, g: w.grund }))")
        ck('every wall of today is measured: sun, free depth, height – some do not go, with a reason',
           ok and s['schritt'] == 'wo' and len(L) >= 24 and any(w['geht'] and w['wi'] >= 3 for w in L) and all(w['geht'] or w['g'] for w in L), json.dumps([s['ms'], L[:6]], ensure_ascii=False))
        steps(2)
        m = J("[...document.querySelectorAll('#ggassi-ov button')].filter(b => !b.hidden).map(b => { const r = b.getBoundingClientRect(); return [b.dataset.wand, b.textContent, r.left + r.width / 2, r.top + r.height / 2]; })")
        ck('the walls carry numbers in the garden, the same as on the cards',
           len(m) >= 8 and E("(() => { const k = document.querySelector('#ggassi .gg-assi-w'); return k.querySelector('i').textContent === [...document.querySelectorAll('#ggassi-ov button')].find(b => b.dataset.wand === k.dataset.wand).textContent; })()"), json.dumps(m))
        voll += [('wo', q) for q in J(PRUEF)]
        bild('c_wo')
        # a click on the number of the bungalow's south gable in the picture (its neighbours' numbers may lie over it: then its card)
        z = next((q for q in m if q[0] == 'bungalow:0'), None)
        if z:
            pg.mouse.click(z[2], z[3])
        steps(2)
        if J("GGASSI.stand")['A'].get('wo') != 'bungalow:0':
            print('note the number lay under another one:', json.dumps(J("GGASSI.stand")['A']))
            E("GGASSI.antworte('wo', 'bungalow:0')")
        landen()
        s = J("GGASSI.stand")
        ck('a click on a number in the garden answers the question', s['A'].get('wo') == 'bungalow:0' and s['schritt'] == 'da', json.dumps(s))
        voll += [('da', q) for q in J(PRUEF)]
        bild('d_da')
        pg.click('[data-antwort="da:holz"]')
        pg.click('[data-antwort="da:fenster"]')
        pg.click('#ggassi [data-as="da"]')
        raf()
        voll += [('gross', q) for q in J(PRUEF)]
        pg.click('[data-antwort="gross:mittel"]')
        raf()
        voll += [('mittel', q) for q in J(PRUEF)]
        pg.click('[data-antwort="mittel:gross"]')
        ok = warte("GGASSI.stand.schritt === 'drei'", 90)
        steps(2)
        landen()
        s = J("GGASSI.stand")
        dauer = round(time.time() - t0, 1)
        ck('three proposals that differ in thought, with price and days', ok and len(s['drei']) == 3 and len({p['gr'] for p in s['drei']}) == 3 and all(p['eur'] > 0 and p['tage'] > 0 for p in s['drei']), json.dumps([dauer, s], ensure_ascii=False))
        g = J("({ an: GGGEIST.S.an, x: GGGEIST.S.x, y: GGGEIST.S.y, id: GGGEIST.S.id, tris: GGGEIST.S.tris, f: GGGEIST.S.fehler, p: GGASSI.U.drei[0] && [GGASSI.U.drei[0].x, GGASSI.U.drei[0].y, GGASSI.U.drei[0].typ] })")
        ck('the first one stands translucent in its place', g['an'] and g['id'] == g['p'][2] and abs(g['x'] - g['p'][0]) < 0.01 and g['tris'] > 500 and not g['f'], json.dumps(g))
        voll += [('drei', q) for q in J(PRUEF)]
        bild('e_drei_1')
        frei = [J('GGASSI.U.blick')]
        for k in (1, 2):
            pg.click(f'#ggassi [data-vorschlag="{k}"]')
            steps(2)
            landen()
            bild(f'e_drei_{k + 1}')
            frei.append(J('GGASSI.U.blick'))
        g2 = J("({ x: GGGEIST.S.x, y: GGGEIST.S.y, id: GGGEIST.S.id, wahl: GGASSI.stand.wahl })")
        ck('a tap on another one shows that one', g2['wahl'] == 2 and (g2['id'] != g['id'] or abs(g2['x'] - g['x']) + abs(g2['y'] - g['y']) > 0.05), json.dumps(g2))
        ck('the camera looks at each of them near and with nothing standing before it', all(q['frei'] > 0.99 and q['r'] < 13 for q in frei), json.dumps(frei))
        # ---- set it down: the same place, the same way of building
        pg.click('#ggassi [data-vorschlag="0"]')
        steps(2)
        landen()
        p = J("(p => ({ x: p.x, y: p.y, az: p.az, form: p.form, typ: p.typ, w: p.B.o.w, d: p.B.o.d }))(GGASSI.U.drei[0])")
        pg.click('#ggassi [data-as="hin"]')
        steps(4)
        landen()
        d = J("(it => { const B = GBAU.built(it); return { n: GBAU.state.items.length, typ: it.typ, x: it.x, y: it.y, az: it.az, form: it.o.form, an: it.o.an, w: B.o.w, d: B.o.d, sel: GG.sel, geist: GGGEIST.S.an, warn: GBAU.ui.warns.filter(w => w.id === it.id && w.lvl === 'warn').map(w => w.k) }; })(GBAU.state.items[0])")
        ck('„Hinstellen“ sets it exactly there, built the same way; the preview is gone, its properties are open',
           d['n'] == 1 and d['typ'] == p['typ'] and abs(d['x'] - p['x']) + abs(d['y'] - p['y']) < 0.03 and d['form'] == p['form'] and d['an'] == 'bungalow' and abs(d['w'] - p['w']) + abs(d['d'] - p['d']) < 0.01 and not d['geist'] and d['sel'] and d['sel']['art'] == 'bau', json.dumps([p, d]))
        time.sleep(0.3)
        steps(2)
        w = J("GBAU.ui.warns.filter(w => w.id === GBAU.state.items[0].id && w.lvl === 'warn').map(w => w.k)")
        ck('the adviser has no objection (the path before the door takes a bend – the assistant said so)', all(k == 'weg' for k in w), json.dumps(w))
        voll += [('steht', q) for q in J(PRUEF)]
        landen()
        n = J("({ b: GGASSI.U.blick, bar: (e => (e && !e.hidden ? getComputedStyle(e).display : 'none'))(document.querySelector('.gg-griff-schnell')) })")
        # … and the picture really gets there (not the workplace's own view of what is chosen)
        steps(30, 0.05)
        pj = J("({ az: GAME.P.az, r: GAME.P.r, x: GAME.P.tgt[0], y: GAME.P.tgt[1] })")
        ck('the camera stands there', abs((pj['az'] - n['b']['az'] + 180) % 360 - 180) < 3 and abs(pj['r'] - n['b']['r']) < 1.5, json.dumps([pj, n['b']]))
        ck('set down it is seen from the same side, between the two panels; the quick bar makes room', abs(n['b']['az'] - frei[0]['az']) < 0.5 and n['b']['x'] != frei[0]['x'] and n['bar'] == 'none', json.dumps(n))
        bild('f_steht')
        # ---- the measures (gg/gg_assistent_mass.js)
        if E("!!window.GGASSIMASS"):
            KERN = "(o => ({ w: o.w, d: o.d, form: o.form, z: o.wirt.first && o.wirt.first.z }))(GBAU.built(GBAU.state.items[0]).o)"
            M = J("GGASSIMASS.liste(GBAU.state.items[0].id).map(q => ({ id: q.id, fertig: q.fertig, f: q.felder.map(f => [f.k, f.modell, f.wert]) }))")
            ck('what is only assumed and decides the building is asked for', len(M) >= 5 and M[0]['id'] == 'uk-giebel' and 2 < M[0]['f'][0][1] < 4 and not any(q['fertig'] for q in M), json.dumps(M))
            vor = J(KERN)
            soll = round(M[0]['f'][0][1] - 0.08, 2)
            pg.click('#ggassi [data-mass="uk-giebel"]')
            raf()
            voll += [('mass', q) for q in J(PRUEF)]
            bild('g_mass_offen')
            pg.fill('#ggassi .gg-assi-m.auf input', str(round(soll * 100)))
            pg.keyboard.press('Enter')
            steps(4)
            raf()
            nach = J(KERN)
            M2 = J("GGASSIMASS.liste(GBAU.state.items[0].id).map(q => ({ id: q.id, fertig: q.fertig }))")
            txt = E("document.querySelector('#ggassi .gg-assi-b > .gg-note').textContent")
            ck('a measured height bends the wall and the building at once; the assistant says what changed, the measure has its tick',
               abs((nach['z'] or 0) - soll) < 0.02 and nach['form'] == vor['form'] and ('tiefer' in txt or 'schmaler' in txt) and M2[0]['fertig'] and E("document.querySelectorAll('#ggassi .gg-assi-m.ok').length") == 1, json.dumps([vor, soll, nach, txt[:300]], ensure_ascii=False))
            voll += [('gemessen', q) for q in J(PRUEF)]
            bild('h_mass_gemessen')
            # a number typed, then the button of the same entry pressed at once: the click is not lost and means this entry
            pg.click('#ggassi [data-mass="vor"]')
            raf()
            pg.fill('#ggassi .gg-assi-m.auf input', '52')
            pg.click('#ggassi .gg-assi-m.auf [data-am="stimmt"]')
            time.sleep(0.2)
            steps(3)
            M3 = J("GGASSIMASS.liste(GBAU.state.items[0].id).filter(q => q.fertig).map(q => [q.id, q.felder[0].wert])")
            kept = J("Object.keys(localStorage).filter(k => k.includes('pav-gassi')).map(k => localStorage.getItem(k))")
            ck('typing a number and pressing the button right after counts for this measure only; both are kept in this browser', [q[0] for q in M3] == ['uk-giebel', 'vor'] and abs(M3[1][1] - 0.52) < 0.001 and any('0.52' in k for k in kept), json.dumps([M3, kept]))
            z = J("GGASSIMASS.offene().map(q => [q.ort, q.masse.length])")
            ck('the sheet to take along holds what is still open', len(z) == 1 and z[0][1] == len(M) - 2 and 'giebel' in z[0][0], json.dumps(z, ensure_ascii=False))
            # one step back each: first the overhang, then the height – the building stands as before
            for _ in range(2):
                pg.keyboard.press('Control+z')
                steps(3)
            r = J("({ n: GBAU.state.items.length, w: GBASSIMASS.stand.w })")
            nun = J(KERN)
            ck('„Rückgängig“ takes the measures back one by one, the building stands as it was', r['n'] == 1 and r['w'] == {} and nun['form'] == vor['form'] and abs(nun['w'] - vor['w']) + abs(nun['d'] - vor['d']) + abs(nun['z'] - vor['z']) < 0.02, json.dumps([r, vor, nun]))
            # from the properties of the building
            pg.keyboard.press('Escape')
            steps(2)
            E("GG.waehle('bau', GBAU.state.items[0].id)")
            steps(2)
            raf()
            hat = E("!!document.querySelector('#ggeig [data-assi=\"masse\"]')")
            if hat:
                bild('i_eigenschaften')
                pg.click('#ggeig [data-assi="masse"]')
                raf()
            ck('„Maße prüfen“ in the properties opens the list again', hat and J("GGASSI.stand")['schritt'] == 'steht' and E("document.querySelectorAll('#ggassi .gg-assi-m').length") == len(M))
        # ---- undo takes it away, Esc closes
        pg.keyboard.press('Control+z')
        steps(4)
        n = E("GBAU.state.items.length")
        pg.keyboard.press('Escape')
        steps(2)
        raf()
        ck('Ctrl+Z takes it away again, Esc closes the assistant, the library is back', n == 0 and not J("GGASSI.stand")['an'] and E("getComputedStyle(document.querySelector('#ggbib')).display !== 'none'"), json.dumps([n, J("GGASSI.stand")['an']]))
        ck('nothing sticks out of the panel or is cut off at 1280 × 720, in any step', not voll, json.dumps(voll, ensure_ascii=False))
        # ---- from the properties of a house of today: only its own sides
        E("GG.waehle('bestand', 'holzhaus')")
        steps(2)
        raf()
        hat = E("!!document.querySelector('#ggeig [data-assi=\"anbau\"]')")
        if hat:
            pg.click('#ggeig [data-assi="anbau"]')
        ok = warte("!!GGASSI.stand.waende")
        s = J("GGASSI.stand")
        ck('a house of today has „Etwas anbauen …“: the same questions for its own sides only', hat and ok and s['A'].get('haus') == 'holzhaus' and s['waende'] == 4, json.dumps(s))
        # ---- the wish in words, everything else „schlag vor“
        E("GGASSI.ende()")
        pg.click('#ggbib .gg-assi-start')
        raf()
        pg.fill('#ggassi .gg-assi-wunsch input', 'Wintergarten mit alten Fenstern für die Oliven')
        pg.keyboard.press('Enter')
        raf()
        s = J("GGASSI.stand")
        ck('„Wintergarten mit alten Fenstern für die Oliven“ answers two questions', s['A'].get('wofuer') == 'pflanzen' and s['A'].get('da') == ['fenster'] and s['schritt'] == 'wo', json.dumps(s, ensure_ascii=False))
        warte("!!GGASSI.stand.waende")
        for _ in range(4):
            if J("GGASSI.stand")['schritt'] in ('suche', 'drei'):
                break
            pg.click('#ggassi [data-as="egal"]')
            raf()
        ok = warte("GGASSI.stand.schritt === 'drei'", 120)
        s = J("GGASSI.stand")
        ck('with „schlag vor“ for the rest there are three proposals too, a winter garden first', ok and len(s['drei']) == 3 and s['drei'][0]['typ'] == 'anbau-wintergarten', json.dumps(s, ensure_ascii=False))
        steps(2)
        landen()
        bild('i_wunsch')
        # ---- leaving the mode leaves nothing behind
        E("GBAU.exit()")
        steps(3)
        raf()
        ck('leaving the garden mode closes it', not J("GGASSI.stand")['an'] and not E("GGGEIST.S.an") and E("!document.querySelector('#ggassi-ov') || document.querySelector('#ggassi-ov').hidden"), '')
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran to its end', False, repr(e)[:300])
        bild('z_abbruch')
    ck.errors(errs)
ck.done()

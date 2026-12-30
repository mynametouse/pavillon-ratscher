# garten-umbau (V21u, Falko 20.12.2026: „Ich will einstellen können, was bleibt oder vielleicht angebaut und verändert werden kann“):
# „Bestand darf sich ändern“ shows a row per building of today. V65: which building stands where is settled before a garden is drawn (gbau/gb_umzug.js) – the garage at the back, a pergola on
# its slab –, the shelf says it, and the one engine draws all the templates on the plot as it is then; the draft has the building moved, painted, built on to (GBAU.state.best).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8951 --serve stil_umbau
import sys, os, re, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('stil_umbau')
ck = lib.Checks('stil_umbau')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.boot(pg, port, '?gg&lage=echt')  # (at its real place, as everybody sees it; on the test server the finished pavilion stands there at first)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def warte(js, s=240):
        t0 = time.time()
        while time.time() - t0 < s:
            steps(2)
            if E(js):
                return True
            time.sleep(0.5)
        return False

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site'); localStorage.removeItem('pav-ideen-umbau')")
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("0")
        pg.click('#ggbib [data-regal=ideen]', timeout=120000)
        ok = warte("window.ENTEIN && ENTEIN.stand.plaetze.length > 10"); N = J("ENTEIN.stand.plaetze.length"); namen = J("[...document.querySelectorAll('#ggbib .gg-card')].filter(k => k.querySelector('[data-vorlage]')).map(k => k.querySelector('b').textContent)")
        ck('the templates as they stand, nothing of today moved for them', ok and N >= 14 and E("GGIDEEN.umzug === null && !ENTEIN.stand.karten.length"), json.dumps([N, namen], ensure_ascii=False))
        # V65: the step before the engine (gbau/gb_umzug.js) – the same templates on the plot as it is with the garage at the back
        KOPF = "(e => e ? e.innerText.replace(/\\s+/g, ' ').trim() : '')(document.querySelector('#ggbib .gg-ideen-umzug'))"
        gezeichnet = lambda: warte("ENTEIN.stand.fertig && ENTEIN.stand.karten.length >= 15 && ENTEIN.stand.karten.length === ENTEIN.stand.plaetze.length", 900)
        def lege(id):
            E(f"ENTEIN.zeige('{id}'); 0"); ok = warte(f"ENTEIN.stand.gezeigt === '{id}' && !ENTEIN.stand.wird && !GGIDEEN.laeuft", 300); steps(20); time.sleep(1.0); E('GBAU.recheck(); 0'); steps(10); return ok
        WARNT = "GBAU.warnings.filter(w => w.lvl === 'warn').map(w => [w.id, w.k, w.text])"
        pg.click('[data-ideen-bestand="1"]', timeout=60000)
        steps(4)
        z = J("[...document.querySelectorAll('.gg-ideen-umbau-zeile')].map(e => e.querySelector('.gg-ideen-umbau-name').textContent + ':' + [...e.querySelectorAll('.gg-chip.on')].map(c => c.textContent).join('+'))")
        ck('„Bestand darf sich ändern“: a row per building of today, set as Falko said (Holzhaus, Bungalow, Carport stay)',
           len(z) == 7 and any(x == 'Garage:versetzen+abreißen+streichen' for x in z) and not any(('Holzhaus' in x or 'Bungalow' in x or 'Carport' in x) and ('versetzen' in x or 'abreißen' in x) for x in z), json.dumps(z, ensure_ascii=False))
        ck('it says at once what changes, and what is gained by it', bool(re.search(r'^Garage: steht hinten .* Von der Terrasse schaut man jetzt \d+ m weit statt \d+\.$', E(KOPF))), E(KOPF))
        ok = gezeichnet(); K = J("[...document.querySelectorAll('#ggbib .gg-card')].filter(k => k.querySelector('[data-vorlage]')).map(k => ({ n: k.querySelector('b').textContent, plan: !!k.querySelector('img.entein-plan') }))")
        ck('the same templates by the same names, each once, each drawn for the plot as it is then – the Kiesgarten too', ok and sorted(k['n'] for k in K) == sorted(namen) and all(k['plan'] for k in K) and 'Kiesgarten' in namen, json.dumps(K, ensure_ascii=False)[:600])
        lib.page_shot(pg, OUT, 'a_regal')
        p0 = J("GARAGE.GAR.alt.leaves[0].g.children.map(m => m.material.color.getHexString())")
        ok = lege('skandinavisch'); B = J("({ best: GBAU.state.best, stand: GARAGE.stand, foot: GPLAN.site().buildings.filter(b => b.key === 'garage').map(b => b.foot)[0], soll: GGIDEEN.umzug.zieht[0].foot[0], items: GBAU.state.items.map(i => i.typ) })"); w = J(WARNT)
        # (GPLAN.site() is read in the garden's own directions, the plan in those of the drawing: compared by their middle)
        m = J("(() => { const P = GGIDEEN.umzug.zieht[0], q = GPLAN.site().buildings.find(b => b.key === 'garage').foot, m = L => [0, 1].map(i => L.reduce((a, p) => a + p[i], 0) / L.length), z = m(P.foot[0]), a = m(q), b = LAGE.nach(...z); return Math.min(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a[0] - z[0], a[1] - z[1])); })()")
        ck('laid: the garage stands where the plan has it, a pergola on its slab, nothing in the way', ok and B['stand'] == 'neu' and 'dx' in B['best']['garage'] and m < 0.4 and 'pergola' in B['items'] and not w, json.dumps([m, {k: v for k, v in B.items() if k != 'items'}, w], ensure_ascii=False)[:900])
        lib.page_shot(pg, OUT, 'b_entwurf')
        f = J("({ um: GBAU.state.best.umbau, an: Object.fromEntries(GBUMBAU.KEYS.map(k => [k, (GBUMBAU.fakten(k) || {}).farbe])) })"); p1 = J("GARAGE.GAR.alt.leaves[0].g.children.map(m => m.material.color.getHexString())")
        ck('its draft has the houses painted in its colour, the models wear it (the old garage too)',
           bool(f['um']) and len(f['um']) >= 5 and all(v.get('farbe') == 'rot' and 'dach' not in v for v in f['um'].values()) and all(f['an'][k] == 'rot' for k in f['um']) and p0 != p1, json.dumps([f, p0, p1], ensure_ascii=False))
        q = J("(k => k && [k.preis, GG.summe().alles])(ENTEIN.karte('skandinavisch'))"); ck('its card says what the draft costs, paint included', bool(q) and abs(q[0] - q[1]) < 1, json.dumps(q))
        # „Warum so?“ says it first, and its plan shows it
        E("document.querySelector('#ggbib [data-entein=eins]').click(); 0"); pg.wait_for_selector('.entw-plan svg', timeout=120000); pg.wait_for_timeout(500)
        r = J("({ erst: document.querySelector('.entw-w li').innerText.replace(/\\s+/g, ' '), namen: F_NAMEN() })".replace('F_NAMEN()', "[...document.querySelectorAll('.entb-n')].map(e => e.textContent)")); ck('the window begins with what moved, and has it in its plan', r['erst'].startswith('Garage Sie steht jetzt hinten') and 'Garage' in r['namen'] and 'Pergola' in r['namen'], json.dumps(r, ensure_ascii=False)[:500])
        pg.screenshot(path=os.path.join(OUT, 'c_fenster.png')); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); ck('Escape closes it', not E("document.querySelector('.entw')"))
        # the head of the shelf is short: the settings are folded away
        E("(d => d && !d.open && d.querySelector('summary').click())(document.querySelector('#ggbib [data-falt=\"ideen:mehr\"]')); 0"); steps(3)
        k = J("[...document.querySelectorAll('#ggbib .gg-ideen-kopf details')].filter(d => d.dataset.falt === 'ideen:umbau').map(d => d.open)")
        ck('the settings are folded away under the short head', k == [False], json.dumps(k))
        pg.click('#ggbib [data-falt="ideen:umbau"]>summary', timeout=60000)
        steps(3)
        ck('they unfold and stay open', E("document.querySelector('#ggbib [data-falt=\"ideen:umbau\"]').open"))
        # a setting off: never again; then one new roof at a house instead
        pg.click('[data-umbau="garage:versetzen"]', timeout=60000)
        pg.click('[data-umbau="garage:abreissen"]', timeout=60000); steps(4)
        ck('what is switched off for a building is not done to it (the garage stays), the wooden house gets a covered terrace instead, and the setting is kept',
           E('GGIDEEN.umzug.zieht.length + GGIDEEN.umzug.weg.length') == 0 and 'Holzhaus: Überdachte Terrasse angebaut.' in E(KOPF) and J("JSON.parse(localStorage.getItem('pav-ideen-umbau') || 'null')")['garage'] == ['farbe'], E(KOPF))
        ok = lege('landhaus')  # (a card clicked before all are drawn: its garden comes first)
        A = J("GBAU.state.items.filter(i => /^anbau-/.test(i.typ)).map(i => ({ id: i.id, typ: i.typ, an: i.o.an || null }))"); W = J(WARNT)
        ck('its draft has the lean-to standing at the house, fitted, no adviser warns', ok and [a['an'] for a in A] == ['holzhaus'] and not W and 'garage' not in J('Object.keys(GBAU.state.best)'), json.dumps([A, W], ensure_ascii=False))
        lib.page_shot(pg, OUT, 'd_anbau')
        # off again: everything stands where it stands
        E("document.querySelector('[data-ideen-bestand=\"0\"]').click(); 0"); steps(4); ck('switched off, everything of today stays again', E('GGIDEEN.umzug === null') and warte('ENTEIN.stand.fertig', 60))
        # the rest on the garden as it was drawn before it got its real place: its numbers are of that time
        E("for (const k of ['pav-gbau-v1', 'pav-site', 'pav-ideen-umbau']) localStorage.removeItem(k); 0"); lib.boot(pg, port, '?gg'); E("KERN.scenario('gartenbau').run()"); steps(10)
        # the garage moved by the generator: today's old one goes from its slab, 4 × 4 m (natur-haus2, 23.12.2026 – the ideas start from the garden of
        # today; before, the longer one of the later phases came) – where the idea draws it, there it stands, and the adviser finds nothing in its way
        for st, sd in (('modern', 5), ('landhaus', 6), ('bauerngarten', 2)):
            E(f"window.__p = null; GGIDEEN.probe({{ gestalt: '{st}' }}, {sd}, {{ versetzen: ['garage'] }}).then(i => (window.__p = i || 0)); 0")
            warte("window.__p !== null", 120)
            v = J("window.__p && window.__p.versetzt[0]")
            if not v:
                print('no place for the garage', st, sd, flush=True)
                continue
            E("for (const k of ['A', 'B', 'C']) { GBAU.draft(k); GBAU.clear && GBAU.clear(); } GBAU.draft('A'); 0")
            E("GGIDEEN.zeige(window.__p, { still: true, bleib: true }); 0")
            steps(10)
            q = J("({ foot: GPLAN.site().buildings.filter(b => b.key === 'garage').map(b => b.foot)[0], warn: GBAU.warnings.filter(w => w.lvl === 'warn').map(w => [w.k, w.text]), stand: GARAGE.stand })")
            mitte = lambda P: [sum(p[i] for p in P) / len(P) for i in (0, 1)]
            naechst = max(min(abs(a[0] - b[0]) + abs(a[1] - b[1]) for b in v['foot'][0]) for a in q['foot']) if q['foot'] else 99
            ck(f'the garage moved by a style garden ({st}): it stands where the plan has it, nothing in its way',
               q['stand'] == 'neu' and naechst < 0.35 and not q['warn'], json.dumps([naechst, v, q], ensure_ascii=False)[:900])
            if st == 'landhaus':
                lib.page_shot(pg, OUT, 'g_garage_idee')
        # the old garage on the slab (construction phase 0 – the garden the ideas start from): a draft that takes the garage down or moves
        # it takes that one off the slab; moved it stands itself at its new place in phase 0 (natur-haus2: not the garage of the later phases,
        # which has the same place from its phase on), the adviser's site knows it, the mower goes along; undone, everything is as before
        # (garden/garage.js GARAGE.entwurf)
        GAR = """(() => {
          const alt = GARAGE.GAR.alt.leaves[0].g.parent, B = BUILD.garage, sieht = o => { let v = 0; o.traverse(m => { if (m.isMesh && m.visible) v++; }); return v; };
          const zu = (x, y) => GAME.COL.some(e => e && !e[9] && e[7] <= PHASE && (e[8] == null || PHASE < e[8]) && x >= e[0] && x <= e[1] && y >= e[2] && y <= e[3]);
          const s = GPLAN.site().buildings.filter(b => b.key === 'garage').map(b => b.foot.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]).map(v => Math.round(v * 10) / 10));
          return { ph: PHASE, alt: alt.visible && sieht(alt) > 0, neu: B.root.visible && sieht(B.root) > 0, wand: zu(0.06, 2), site: s,
            c: B.tf(B.pivot[0], B.pivot[1]).map(v => Math.round(v * 10) / 10), m: [GPLAY.M.x, GPLAY.M.y].map(v => Math.round(v * 10) / 10) };
        })()"""
        E("GAME.setPhase(0); GBAU.draft('C'); GBAU.state.best = {}; GBBEST.setze({})")
        steps(6)
        g0 = J(GAR)
        E("GBBEST.setze({ garage: { weg: true } })")
        steps(6)
        g1 = J(GAR)
        lib.page_shot(pg, OUT, 'd_garage_weg')
        E("GBBEST.setze({ garage: { dx: -2, dy: 22, da: 0 } })")
        steps(6)
        g2 = J(GAR)
        lib.page_shot(pg, OUT, 'e_garage_versetzt')
        E("GAME.setPhase(3)")
        steps(4)
        g3 = J(GAR)
        E("GAME.setPhase(0)")
        steps(4)
        g4 = J(GAR)
        E("GBBEST.setze({})")
        steps(6)
        g5 = J(GAR)
        nah = lambda a, b, d=3.0: abs(a[0] - b[0]) < d and abs(a[1] - b[1]) < d
        # (natur-heute, 23.12.2026: the adviser's site knows today's garage on its slab)
        ck('phase 0 as it is: the old garage on the slab, no other', g0['alt'] and not g0['neu'] and g0['wand'] and g0['site'] == [[2, 2]], json.dumps(g0))
        ck('the garage taken down: the slab is bare (phase 0)', not g1['alt'] and not g1['neu'] and not g1['wand'] and g1['site'] == [], json.dumps(g1))
        ck('the garage moved: gone from the slab, the same one standing at its new place in phase 0, known to the adviser, the mower in it',
           g2['alt'] and not g2['neu'] and not g2['wand'] and len(g2['site']) == 1 and nah(g2['site'][0], g2['c'], 0.3) and nah(g2['m'], g2['c']), json.dumps(g2))
        ck('… a later phase and back: the same', g3['neu'] and not g3['alt'] and g4 == g2, json.dumps([g3, g4]))
        ck('… taken back: as before', g5 == g0, json.dumps([g0, g5]))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())

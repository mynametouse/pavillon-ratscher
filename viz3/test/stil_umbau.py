# garten-umbau (V21u, Falko 20.12.2026: „Ich will einstellen können, was bleibt oder vielleicht angebaut und verändert werden kann“):
# „Bestand darf sich ändern“ shows a row per building of today; the style cards are drawn again and weigh what may change – a card whose
# garden moves or pulls down a building says so, and its draft has the building moved or taken away (GBAU.state.best).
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
    lib.boot(pg, port, '?gg')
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
        ck('the templates as they stand, none of them drawn with other buildings', ok and N >= 14 and J("GGIDEEN.regal.stile") == 0, json.dumps([N, namen], ensure_ascii=False))
        pg.click('[data-ideen-bestand="1"]', timeout=60000)
        steps(4)
        # (from here on the generator that can move buildings: the four templates of V57 have no garden there, one of them, the Kiesgarten, stands on the shelf of this garden)
        N = J("document.querySelectorAll('#ggbib .gg-card svg.gg-ideen-skizze').length"); print('templates with rebuilding', N, flush=True)
        z = J("[...document.querySelectorAll('.gg-ideen-umbau-zeile')].map(e => e.querySelector('.gg-ideen-umbau-name').textContent + ':' + [...e.querySelectorAll('.gg-chip.on')].map(c => c.textContent).join('+'))")
        ck('„Bestand darf sich ändern“: a row per building of today, set as Falko said (Holzhaus, Bungalow, Carport stay)',
           len(z) == 7 and any(x == 'Garage:versetzen+abreißen+streichen' for x in z) and not any(('Holzhaus' in x or 'Bungalow' in x or 'Carport' in x) and ('versetzen' in x or 'abreißen' in x) for x in z), json.dumps(z, ensure_ascii=False))
        ok = warte(f"GGIDEEN.regal.stile >= {N} && GGIDEEN.regal.stileFertig", 1500)
        U = J("GGIDEEN.regal.stilUmbau")
        mit = [i for i, u in enumerate(U) if u]
        # (the first that moves or pulls down a building)
        bau = [i for i, u in enumerate(U) if any('versetzt' in x or 'abgerissen' in x for x in u)]
        ck('the cards are drawn again with the changes weighed – some gardens change a building and say so', ok and N >= 15 and len(U) == N and len(mit) >= 1, json.dumps(U, ensure_ascii=False))
        K = J("[...document.querySelectorAll('#ggbib .gg-card')].map(k => k.querySelector('b').textContent)")
        ck('… the same templates by the same names, each once', sorted(set(namen) - {'Bachgarten', 'Kiesgarten'}) == sorted(set(K) & set(namen) - {'Bachgarten'}) and len(set(K)) == len(K), json.dumps(K, ensure_ascii=False))
        lib.page_shot(pg, OUT, 'a_regal')
        if bau:
            i = bau[0]
            E(f"GGIDEEN.stilKarte({i})")
            steps(20)
            time.sleep(1.0)
            steps(10)
            best = J("GBAU.state.best")
            u = U[i]
            # (the paint – „alle Gebäude in …“ – is checked below)
            ok2 = bool(best) and all((('abgerissen' in x and any(v.get('weg') for v in best.values())) or ('versetzt' in x and any(('dx' in v or 'da' in v) and not v.get('weg') for v in best.values()))) for x in u if 'versetzt' in x or 'abgerissen' in x)
            ck('its draft has the building moved or taken away', ok2, json.dumps([u, best], ensure_ascii=False))
            lib.page_shot(pg, OUT, 'b_entwurf')
        # (V21u, Teil 2) an add-on at a building of today: a card that has one, its draft has the lean-to at that building – fitted by
        # the planner (under the eaves, on the roof or free before it), without a warning
        an = [i for i, u in enumerate(U) if any(' mit ' in x for x in u)]
        # Teil 3: the style's paint – every card says it, its draft has it, the house wears it
        ck('some style gardens build on to a building of today and say so', len(an) >= 1, json.dumps(U, ensure_ascii=False))
        if an:
            E(f"GGIDEEN.stilKarte({an[0]})")
            steps(20)
            time.sleep(1.0)
            steps(10)
            A = J("GBAU.state.items.filter(i => /^anbau-/.test(i.typ)).map(i => ({ id: i.id, typ: i.typ, an: i.o.an || null, form: i.o.form || null }))")
            W = J("GBAU.warnings.filter(w => w.lvl === 'warn').map(w => [w.id, w.k])")
            ids = {a['id'] for a in A}
            ck('its draft has the lean-to standing at the building, fitted, no warning about it',
               bool(A) and all(a['an'] and not a['an'].startswith('p:') for a in A) and not any(w[0] in ids for w in W), json.dumps([U[an[0]], A, W], ensure_ascii=False))
            lib.page_shot(pg, OUT, 'c_anbau')
        # Teil 3: the style's paint: every card says so, its draft has it, the model wears it – the old garage on the slab too
        far = [i for i, u in enumerate(U) if any(re.search(r' in (Tannengrün|Silbergrau|Schwarz|Weiß|Taubenblau|Ocker|Schwedenrot)$', x) for x in u)]
        ck('the gardens paint the buildings in their colour and say so', len(far) >= 8, json.dumps(U, ensure_ascii=False))
        w = next((i for i, u in enumerate(U) if any('Schwedenrot' in x for x in u)), None)
        if w is not None:
            p0 = J("GARAGE.GAR.alt.leaves[0].g.children.map(m => m.material.color.getHexString())")
            E(f"GGIDEEN.stilKarte({w})")
            steps(20)
            time.sleep(1.0)
            steps(10)
            f = J("({ um: GBAU.state.best.umbau, an: Object.fromEntries(GBUMBAU.KEYS.map(k => [k, (GBUMBAU.fakten(k) || {}).farbe])), stand: GARAGE.stand })")
            p1 = J("GARAGE.GAR.alt.leaves[0].g.children.map(m => m.material.color.getHexString())")
            ck('its draft has the buildings painted, the models wear the colour (the old garage on the slab too)',
               bool(f['um']) and len(f['um']) >= 5 and all(v.get('farbe') == 'rot' and 'dach' not in v for v in f['um'].values()) and all(f['an'][k] == 'rot' for k in f['um']) and (f['stand'] == 'weg' or p0 != p1), json.dumps([f, p0, p1], ensure_ascii=False))
            lib.page_shot(pg, OUT, 'f_farbe')
        # the head of the shelf is short: the settings are folded away, a card with a finished garden is in sight
        E("document.querySelector('#ggbib .gg-bb') && (document.querySelector('#ggbib .gg-bb').scrollTop = 0); 0")
        k = J("(() => { const p = document.querySelector('#ggbib').getBoundingClientRect(), c = document.querySelector('#ggbib .gg-card').getBoundingClientRect(), f = [...document.querySelectorAll('#ggbib .gg-ideen-kopf details')].map(d => [d.dataset.falt, d.open]); return { karte: Math.round(c.top), bild: Math.round(Math.min(p.bottom, innerHeight) - c.top), f }; })()")
        ck('the finished gardens are in sight below a short head (settings folded)', k['bild'] >= 90 and k['f'] == [['ideen:umbau', False]], json.dumps(k))
        pg.click('#ggbib [data-falt="ideen:umbau"]>summary', timeout=60000)
        steps(3)
        ck('the settings unfold and stay open', E("document.querySelector('#ggbib [data-falt=\"ideen:umbau\"]').open"))
        # a setting off: never again in a card
        pg.click('[data-umbau="garage:versetzen"]', timeout=60000)
        pg.click('[data-umbau="garage:abreissen"]', timeout=60000)
        ok = warte(f"GGIDEEN.regal.stile >= {N} && GGIDEEN.regal.stileFertig", 1500)
        U2 = J("GGIDEEN.regal.stilUmbau")
        ck('what is switched off for a building is never done to it (the garage stays), and the setting is kept',
           ok and not any(re.search(r'^Garage (versetzt|abgerissen)', x) for u in U2 for x in u) and J("JSON.parse(localStorage.getItem('pav-ideen-umbau') || 'null')")['garage'] == ['farbe'], json.dumps(U2, ensure_ascii=False))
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

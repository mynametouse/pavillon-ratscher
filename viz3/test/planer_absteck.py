# Staking the garden out with two tapes (viz3/src/gg/gg_papier_absteck*.js, viz3/planer/abstecken.*): the sheets „Abstecken“ of the printed folder, and the same list on the phone
#   mappe   out of the 3D garden: the drawing and the lengths are there, nothing is cut off, the two lengths of a tree lead to the tree; whoever has the function finds a code and a link beside
#           them, and the page behind it says word for word what the paper says; whoever has not sees neither
#   handy   the page on a phone: the first time above everything what pegs are good for (abstecken_film.js); the peg one is at, „Steht, weiter“, ticked again after coming back, a house that is longer than in the plan, a damaged address, English
#   breit   the same at the table: the map beside the list, the code to take it outside
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_absteck        one part only: planer_absteck:handy
import sys, os, json, re, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
nur = lib.parts(['mappe', 'handy', 'breit'])
OUT = lib.out('planer_absteck'); ck = lib.Checks('planer_absteck'); errs = []
j = lambda v: json.dumps(v, ensure_ascii=False)
z = lambda t: float(re.sub(r'[^\d,]', '', t).replace(',', '.'))
SEITE = f'http://localhost:{port}/planer/abstecken.html'
# an invented allotment, 71 pegs, as its code has it
LISTE = 'QNZ237NZ+5AN19O1RPMRI6B$JM$JMR9D80OG0-6A2HV0$42$QXZ4910N80N10WC0$QHL601P0IU0MIC9W9E7Z6OJ1-0+RN+-4RVEPU99078P7ZIA0LJJ00AQE5HA1Y5GY2G5MCZ91ZC-QG.81QNRVBIYN7565WQ04BT9932UUIH50O1C9LA15MAYZ.5LC1DU5T46.EY$Z82PPTK049C*V6-D0D80MCFCKGEG7I33$BTP$FHGTF7KZGT3C1NMJ-VA$9T2DA.NP3$$PU9KTTR20MX1MQ0P44BD2*1S*61*W0$LCQ+9.R8980+POXPEYKUU9MK18TVKDY5FG92D0*H2*AEQ4YM5DU3010098CQ5B.FPI*OPATSFG*PS.V9KC01J28W9SEL291OYME*6U6EF*25X3JM16DL$538O22HCH4R040B+WP8CT90.OP2ZTKZ3GUMU916M8ONBQY9LHI6-LFOPQ.99AT5NC321170S.CV.4B*80+46A0LCLXGFX+153462*+831EL$DC1CB5M5OF34TRAN1HIM74LJ5ANKOYWJQ7CRPEIZZRFAXC37Y6701N$I36HL50O+5NY9-LJ1V9GMGS05UW4VS6ZIBUX91POVR7+L8XI1Y0EC50JFOIY21E1CKJ2DT1FOIU0VJ1AE0EY96647-FEUBL00QG7RZMHM1.B1F80AXQ3K1B744009R3B910S1N63K200X06M7D-4E-BF-3-$55JKD$14X3$RPYHP*76KA2AVPT74C10JVOTJY.LJ7J3Q+9GO8-LCMTC043H83Y9T4149AAAQCF20+WUFV2ADTXZ4.O$SN1HIMFV2J5AFKO10N7+FE6S9LJSQQT3ARU2M080LJV90W$6+XB6JO-P0W$P0LJ0-C1-7QATS23GYE$13N.4MY0Q59'
RECHT = lambda b, t: f"{{ p: [[{-b / 2}, {-t / 2}, 1], [{b / 2}, {-t / 2}, 1], [{b / 2}, {t / 2}, 1], [{-b / 2}, {t / 2}, 1]], zu: true }}"
DINGE = f"""(() => {{ const a = (t, x, y, o = {{}}) => GBAU.add(t, x, y, {{ az: 0, o }});
  a('gewaechshaus', 2, -17); a('platz-frei', 2, -12, {{ f: {RECHT(5, 3)} }}); a('beet-frei', -5, -12, {{ f: {RECHT(4, 1.6)} }}); a('hochbeet', 7, -10); a('gartenbank', 2, -9);
  a('weg-frei', 0, -8, {{ f: {{ p: [[-4, 0, 1], [0, 0.6], [4, 0, 1]], b: 1, zu: false }} }});
  const L = GPLAN.data.db.list; GPLAN.add(L.find(p => p.schicht === 'baum').id, -4, -6); const S = L.find(p => p.schicht === 'strauch').id; GPLAN.add(S, -8, -16); GPLAN.add(S, 9, -20); GBAU.select(null); return GBAU.state.items.length; }})()"""
# the document without its pictures, in a window of its own, broken into sheets as the button does it
MAPPE = "(() => { const w = window.open('', '_blank'); w.document.write(GGPAPIER.html()); w.document.close(); GGPAPIERBLATT.umbruch(w.document); return w.document.querySelectorAll('.blatt').length; })()"
BLATT = """() => ({ titel: [...document.querySelectorAll('h2')].map(e => e.firstChild.textContent), ab: [...document.querySelectorAll('.blatt .inhalt')].map((e, i) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 ? i + 1 : 0).filter(Boolean),
  zeilen: [...document.querySelectorAll('.ab p:not(.da)')].map(p => [...p.children].map((e, i) => i && e.firstElementChild && !e.matches('.w') ? e.firstElementChild.textContent + ' ' + e.lastChild.textContent : e.textContent.trim()).filter(Boolean)), ecken: [...document.querySelectorAll('.ab-e li')].map(e => e.innerText.replace(/\\s+/g, ' ').trim()),
  namen: [...document.querySelectorAll('.gp-absteck text')].map(e => e.textContent), codes: [...document.querySelectorAll('.ab-c svg')].map(e => e.getBoundingClientRect().width * 25.4 / 96), link: (document.querySelector('a.gp-handy') || {}).href || '',
  handy: document.body.textContent.includes('Zum Abhaken am Handy') })"""
# what stands on the page: the peg one is at, how far one is, the rows
STAND = """() => ({ jetzt: document.querySelector('.was b').textContent, zahl: document.querySelector('.was').lastChild.textContent, laengen: document.querySelector('.laengen').innerText.replace(/\\s+/g, ' ').trim(), knopf: document.querySelector('.steht').textContent,
  reihen: [...document.querySelectorAll('.pflock .wahl')].map(e => [...e.children].map(k => k.textContent.trim())), fertig: document.querySelectorAll('.pflock.fertig').length, breit: document.documentElement.scrollWidth, karte: document.querySelectorAll('.jetzt svg path[stroke="#955c0c"]').length })"""

# what it is good for: a picture (and the film, once there is one), two sentences, a way on – the first time it is opened, afterwards a button at the end of the list
WOZU = """() => { const w = document.querySelector('.wozu'), k = [...document.querySelectorAll('.fuss button')].find(e => e.textContent === 'Wozu Pflöcke?'); if (!w) return { da: false, knopf: !!k && !k.hidden }; const r = w.getBoundingClientRect(), i = w.querySelector('img'), g = w.querySelector('.gut').getBoundingClientRect(), l = w.querySelector('.los'), v = w.querySelector('video');
  return { da: true, oben: Math.round(r.top), text: w.innerText, bild: !!i && i.complete && i.naturalWidth > 0, gut: [Math.round(g.height), Math.round(g.bottom)], film: !!v || (!!l && !l.hidden), laeuft: !!v, knopf: !!k && !k.hidden, vor: !!(w.compareDocumentPosition(document.querySelector(innerWidth < 860 ? '.jetzt' : '.pflock')) & 4) }; }"""
FILM = os.path.exists(os.path.join(lib.ROOT, 'viz3/planer/schau/pflock/pflock.mp4'))

with lib.browser() as b:
    def seite(pg):
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None); return pg
    if 'mappe' in nur:
        for hat in (True, False):
            ctx = b.new_context(viewport={'width': 1280, 'height': 631}); lib.preset(ctx); pg = seite(ctx.new_page()); pg.set_default_timeout(120000); E = pg.evaluate
            if hat: ctx.add_init_script("window.SEITE_FUNKTIONEN = ['mappe', 'abstecken']")
            pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='load'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=120000)
            E("window.FREEZE = true"); E('GPLAN.loadData().then(() => 0)'); leer = E("GGPAPIER.html().includes('<h2>Abstecken')"); n = E(DINGE); E('(() => { for (let i = 0; i < 6; i++) GAME.step(0.05); })()')
            with pg.expect_popup() as pi: E(MAPPE)
            w = pi.value; B = w.evaluate(BLATT)
            if not hat:
                ck('whoever does not have the list on the phone finds no code and no link, but the sheets', not B['codes'] and not B['link'] and not B['handy'] and len(B['zeilen']) > 12, j([B['codes'], B['link'], len(B['zeilen'])])); ctx.close(); continue
            ck('nothing planned yet: no sheet for staking out', not leer and n >= 6)
            ck('„Abstecken“ is a drawing, after it the lengths', 'Abstecken' in B['titel'] and 'Abstecken: die Maße in Metern' in B['titel'] and B['titel'].index('Abstecken') < B['titel'].index('Abstecken: die Maße in Metern'), j(B['titel']))
            ck('nothing is cut off at the end of a sheet', not B['ab'], j(B['ab']))
            ck('every peg of the list has its name in the drawing', len(B['zeilen']) > 12 and all(q[0] in B['namen'] for q in B['zeilen']), j([len(B['zeilen']), [q[0] for q in B['zeilen'] if q[0] not in B['namen']]]))
            # with ruler and compass: from the corners of the house as the 3D garden has them, by the lengths on the paper, to the tree as it stands there
            O = E("(() => { const A = GGABSTECK.plan(GGPAPIER.lies(), { Z: GGPAPIERREIN.sorten(GGPAPIER.lies()) }); return { haus: GGPAPIER.lies().haus.filter(h => !h.nachbar).flatMap(h => h.P), ecken: A.ecken.map(e => [e.b, e.x, e.y, !!e.hilf]), pfl: A.teile.flatMap(t => t.Z.flatMap(z => z.L.map(e => [e.id, e.x, e.y]))), pflanzen: GPLAN.state.items.map(i => [i.x, i.y]) }; })()")
            EK = {e[0]: (e[1], e[2]) for e in O['ecken']}
            ck('A, B … are corners of a building that stands there, or pegs measured from such', len(EK) >= 2 and all(e[3] or min(math.dist(e[1:3], q) for q in O['haus']) < 0.02 for e in O['ecken']), j(O['ecken']))
            WO = {**{e[0]: (e[1], e[2]) for e in O['pfl']}, **EK}  # (where a tape finds no way, two pegs beside it stand in for the corners)
            def treffer(q):
                m = [re.fullmatch(r'([A-Z]|\d+[a-z]*) (\d+,\d\d)', t) for t in q[1:3]]
                if len(m) < 2 or not all(m): return []
                (a, r), (c, s) = [(WO[k[1]], z(k[2])) for k in m]; d = math.dist(a, c); x = (r * r - s * s + d * d) / (2 * d); y = math.sqrt(max(0, r * r - x * x)); u = ((c[0] - a[0]) / d, (c[1] - a[1]) / d)
                return [(a[0] + u[0] * x - u[1] * y * v, a[1] + u[1] * x + u[0] * y * v) for v in (1, -1)]
            P = [p for q in B['zeilen'] for p in treffer(q)]
            fern = [round(min(math.dist(p, t) for p in P), 3) for t in O['pflanzen']]
            ck('two lengths from the paper lead to every tree and shrub, to within a hand’s breadth, the one behind the shed too', len(fern) == 3 and max(fern) < 0.08, j(fern))
            ck('one code, large enough for a camera, and a link in the bar', len(B['codes']) == 1 and 40 < B['codes'][0] < 70 and '/planer/abstecken.html#L' in B['link'], j([B['codes'], B['link'][:80]]))
            w.close(); h = seite(ctx.new_page()); h.goto(B['link']); h.wait_for_selector('.pflock'); S = h.evaluate(STAND)
            nur_zahl = lambda L: [[q[0]] + [re.sub(r'\s', '', t) for t in q[1:]] for q in L if len(q) == 3]
            hilf = [q for q in S['reihen'] if q[0].isalpha()]; pf = [q for q in S['reihen'] if not q[0].isalpha()]
            ck('the page behind it says what the paper says, peg by peg', len(pf) == len(B['zeilen']) and nur_zahl(pf) == nur_zahl(B['zeilen']) and len(nur_zahl(pf)) > 10 and all(any(''.join(q) in e.replace(' ', '').replace('Hilfspflock', '') for e in B['ecken']) for q in hilf), j([len(pf), len(B['zeilen']), nur_zahl(pf)[:3], nur_zahl(B['zeilen'])[:3], hilf, B['ecken']]))
            ctx.close()
    if 'handy' in nur:
        ctx = b.new_context(viewport={'width': 375, 'height': 629}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = seite(ctx.new_page()); E = pg.evaluate
        pg.goto(SEITE + '#' + LISTE); pg.wait_for_selector('.pflock'); pg.wait_for_timeout(1500); w = E(WOZU); pg.screenshot(path=os.path.join(OUT, 'wozu.png'))
        ck('opened for the first time it says above everything what pegs are good for, and how to go on without scrolling', w['da'] and w['vor'] and w['bild'] and 'bevor du gräbst' in w['text'] and w['gut'][0] >= 44 and w['gut'][1] <= 629 and w['film'] == FILM and not w['knopf'], j(w))
        pg.tap('.wozu .gut'); w = E(WOZU); ck('… afterwards it is a button at the end of the list', not w['da'] and w['knopf'], j(w)); E('scrollTo(0, 0)'); S = E(STAND)
        ck('71 pegs, the first one above with its two lengths, two tapes on the map', len(S['reihen']) == 71 and S['jetzt'] == '1a' and S['laengen'] == 'A 13,73 B 12,12' and S['zahl'] == '0 von 71' and S['karte'] == 2 and S['breit'] <= 375, j([len(S['reihen']), S['jetzt'], S['laengen'], S['zahl'], S['karte'], S['breit']]))
        G = E("""() => ({ klein: [...document.querySelectorAll('button, .probe input, .fuss label')].filter(e => e.getClientRects().length).map(e => [e.textContent.slice(0, 20), Math.round(e.getBoundingClientRect().height), Math.round(e.getBoundingClientRect().width)]).filter(q => q[1] < 44 || q[2] < 40), ohne: [...document.querySelectorAll('button, input')].filter(e => !(e.textContent.trim() || e.getAttribute('aria-label') || (e.labels && e.labels.length))).length,
          zahl: Math.round(parseFloat(getComputedStyle(document.querySelector('.laengen strong')).fontSize)), unten: Math.round(document.querySelector('.steht').getBoundingClientRect().bottom) })""")
        ck('for fingers and for eyes at arm’s length: every button 44 px high and named, the lengths 33 px and more, the button in sight', not G['klein'] and not G['ohne'] and G['zahl'] >= 33 and G['unten'] < 600, j(G))
        pg.screenshot(path=os.path.join(OUT, 'handy.png'))
        for i in range(3): pg.tap('.steht')
        S = E(STAND); ck('„Steht, weiter“ ticks it and goes to the next', S['jetzt'] == '1d' and S['zahl'] == '3 von 71' and S['fertig'] == 3, j([S['jetzt'], S['zahl'], S['fertig']]))
        pg.locator('.pflock', has=pg.locator('b', has_text=re.compile('^13$'))).locator('.haken').tap(); S = E(STAND)
        ck('any other peg is ticked in the list, and one stays where one is', S['jetzt'] == '1d' and S['zahl'] == '4 von 71', j([S['jetzt'], S['zahl']]))
        pg.locator('.pflock', has=pg.locator('b', has_text=re.compile('^3c$'))).locator('.wahl').tap(); S = E(STAND); ck('a tap on a line brings that peg up', S['jetzt'] == '3c' and S['laengen'] == 'A 6,16 B 1,52', j([S['jetzt'], S['laengen']]))
        pg.goto('about:blank'); pg.goto(SEITE + '#' + LISTE); pg.wait_for_selector('.pflock'); S = E(STAND); ck('coming back one goes on where one was', S['zahl'] == '4 von 71' and S['jetzt'] == '1d' and S['fertig'] == 4 and not E(WOZU)['da'], j([S['jetzt'], S['zahl']]))
        pg.locator('.fuss button', has_text='Wozu Pflöcke?').tap(); pg.wait_for_timeout(700); w = E(WOZU); ck('… the button brings it back, at the top, and the film begins', w['da'] and w['vor'] and abs(w['oben']) < 40 and w['laeuft'] == FILM, j(w)); pg.tap('.wozu .gut'); E('scrollTo(0, 0)')
        # the house is 14 cm longer than in the plan
        F = pg.locator('.probe input').first; F.fill('6,14'); F.press('Enter'); F.blur(); T = E(STAND); sagt = E("document.querySelector('.sagt').innerText")
        a, a2 = [[z(t) for t in S['reihen'][0][1:]], [z(t) for t in T['reihen'][0][1:]]]
        ck('the house is a hand longer: every length moves with its corners, and it says so', 'umgerechnet' in sagt and a != a2 and max(abs(p - q) for p, q in zip(a, a2)) < 0.13, j([sagt, a, a2]))
        pg.tap('.sagt button'); ck('… and back to the plan', E(STAND)['reihen'] == S['reihen'])
        F.fill('16'); F.blur(); ck('a length that cannot be is not taken', 'weit weg vom Plan' in E("document.querySelector('.sagt').innerText") and E(STAND)['reihen'] == S['reihen']); F.fill(''); F.blur()
        # all of them
        E("[...document.querySelectorAll('.pflock:not(.fertig) .haken')].forEach(e => e.click())"); S = E(STAND); ck('all pegs stand', S['zahl'] == '71 von 71' and S['fertig'] == 71 and S['knopf'] == 'Alle Pflöcke stehen', j([S['zahl'], S['knopf']]))
        pg.goto('about:blank'); pg.goto(SEITE); pg.wait_for_selector('.leer a'); t = E("document.querySelector('main').innerText"); ck('without a list the page says where to find one, and names those this phone has', 'Abstecken' in t and 'Kleingarten' in t and '71 von 71' in t, t[:200])
        pg.goto('about:blank'); pg.goto(SEITE + '#' + LISTE[:300]); pg.wait_for_selector('.leer'); t = E("document.querySelector('main').innerText"); ck('half an address: it says so, and what to do', 'nicht vollständig' in t and 'Scanne den Code' in t, t[:200])
        pg.goto('about:blank'); pg.goto(SEITE + '?sprache=en#' + LISTE); pg.wait_for_selector('.pflock'); pg.wait_for_function("document.querySelector('.steht').textContent !== 'Alle Pflöcke stehen'", timeout=8000); t = E("document.querySelector('main').innerText + document.querySelector('.jetzt').innerText")
        rest = [w for w in ('Ecke', 'Pflock', 'Pflöcke', 'sonst', 'Mittellinie', 'Zuerst', 'Bildschirm', 'Längen', ' von ', 'steht', 'Beete') if re.search(r'\b' + w.strip() + r'\b', t)]
        ck('in English: nothing of the page’s own is left in German', not rest and 'corner' in t and 'Paths, seats and walls' in t, j([rest, t[:160]])); ctx.close()
    if 'breit' in nur:
        ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = seite(ctx.new_page()); E = pg.evaluate; pg.goto(SEITE + '#' + LISTE); pg.wait_for_selector('.pflock'); pg.wait_for_timeout(1200); w = E(WOZU); pg.screenshot(path=os.path.join(OUT, 'wozu_breit.png')); ck('at the table it stands above the list, beside the map', w['da'] and w['vor'] and w['bild'], j(w)); pg.click('.wozu .gut')
        K = E("(() => { const r = s => { const q = document.querySelector(s).getBoundingClientRect(); return [q.left, q.right, q.top, q.bottom].map(Math.round); }; return { karte: r('.jetzt svg'), liste: r('main'), knopf: r('.steht'), breit: document.documentElement.scrollWidth }; })()")
        ck('at the table: the map on the left, the list beside it, everything in sight', K['karte'][1] <= K['liste'][0] + 2 and K['karte'][3] - K['karte'][2] > 200 and K['knopf'][3] <= 631 and K['breit'] <= 1280, j(K))
        pg.click('text=Aufs Handy holen'); pg.wait_for_selector('dialog[open] svg'); m = E("(() => { const s = document.querySelector('dialog svg'), r = s.getBoundingClientRect(), n = s.viewBox.baseVal.width; return [Math.round(r.width), n, r.bottom < innerHeight, r.width / n]; })()")
        ck('the code to take it outside: whole on the screen, three points and more to a field', m[2] and m[3] >= 3, j(m)); pg.screenshot(path=os.path.join(OUT, 'breit.png'))
        pg.click('dialog button'); ck('… and closed again', not E("document.querySelector('dialog').open")); ctx.close()
ck.errors(errs, ['404']); ck.done()

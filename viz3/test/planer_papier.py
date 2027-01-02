# „Gartenplan drucken“ (viz3/src/gg/gg_papier.js and its three pure neighbours): from the button to the sheets. A window opens on the click and says how far it is; then there are
# sheets of A4: nothing is cut off, every picture is there, the drawings are as large on the paper as their scale says, the same number means the same thing everywhere, and
# afterwards the garden's day, hour and camera are what they were. On a slope: contour lines with their heights.
# A narrow garden of 168 m² is drawn at 1:100, in two parts beside each other. One sheet shows the property as it is today: with a ruler the lengths written at its sides are true.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_papier        one part only: planer_papier:eben   planer_papier:hang   planer_papier:reihe
import sys, os, json, time, re, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
nur = lib.parts(['eben', 'hang', 'reihe'])
OUT = lib.out('planer_papier'); ck = lib.Checks('planer_papier'); errs = []
j = lambda v: json.dumps(v, ensure_ascii=False)
sys.excepthook = lambda art, e, tb: (print('FAIL stopped:', ' '.join(str(e).split())[:200] or art.__name__, flush=True), sys.__excepthook__(art, e, tb))
RECHT = lambda b, t: f"{{ p: [[{-b / 2}, {-t / 2}, 1], [{b / 2}, {-t / 2}, 1], [{b / 2}, {t / 2}, 1], [{-b / 2}, {t / 2}, 1]], zu: true }}"
# a few things of each sort: a building, a yard, two beds of one kind, raised beds, furniture, a tree and bushes
DINGE = f"""(() => {{ const a = (t, x, y, o = {{}}) => GBAU.add(t, x, y, {{ az: 0, o }});
  a('gewaechshaus', 2, -17); a('platz-frei', 2, -12, {{ f: {RECHT(5, 3)} }}); a('beet-frei', -5, -12, {{ f: {RECHT(4, 1.6)} }}); a('beet-frei', -5, -16, {{ f: {RECHT(3, 1.6)} }});
  a('hochbeet', 7, -10); a('hochbeet', 7, -13); a('gartenbank', 2, -9);
  const L = GPLAN.data.db.list, B = L.find(p => p.schicht === 'baum').id, S = L.find(p => p.schicht === 'strauch').id;
  GPLAN.add(B, -4, -6); GPLAN.add(S, 8, -16); GPLAN.add(S, 8, -18); GPLAN.add(S, -8, -9); GBAU.select(null); return GBAU.state.items.length; }})()"""
# … and in a garden six metres wide, behind its terrace
SCHMAL = f"""(() => {{ const a = (t, x, y, o = {{}}) => GBAU.add(t, x, y, {{ az: 0, o }}), P = GRUNDSTUECK.grenze, X = P.map(p => p[0]), x = (Math.min(...X) + Math.max(...X)) / 2, y = Math.min(...P.map(p => p[1]));
  a('hochbeet', x - 1.6, y + 3); a('hochbeet', x + 1.2, y + 3); a('beet-frei', x, y + 6, {{ f: {RECHT(4, 1.6)} }}); a('beet-frei', x, y + 9, {{ f: {RECHT(3, 1.2)} }}); a('platz-frei', x, y + 1, {{ f: {RECHT(4, 1.4)} }}); a('gartenbank', x, y + 11);
  const L = GPLAN.data.db.list; GPLAN.add(L.find(p => p.schicht === 'baum').id, x - 1, y + 8); GPLAN.add(L.find(p => p.schicht === 'strauch').id, x + 2, y + 7); GBAU.select(null); return GBAU.state.items.length; }})()"""
# how many pages come out of the printer; None where the browser cannot print into a file (one with a window)
def blaetter(w, name='eins'):
    try:
        pfad = os.path.join(OUT, name + '.pdf'); w.pdf(path=pfad, prefer_css_page_size=True, print_background=True); d = open(pfad, 'rb').read()
        return max([int(q) for q in re.findall(rb'/Count (\d+)', d)] or [0])
    except Exception as ex:
        print('note no pdf', repr(ex)[:160], flush=True)
STAND = "({ tag: GGSONNE.zeit().datum, t: Math.round(CLOCK.t), licht: GGSTIMMUNG.cur, wetter: WETTER.S.preset, sicht: [GAME.P.mode, GAME.P.r, GAME.P.az, GAME.P.el, ...GAME.P.tgt].map(v => typeof v === 'number' ? +v.toFixed(3) : v), fov: +GAME.cam.fov.toFixed(3), ab: GAME.cam.view && GAME.cam.view.enabled ? 1 : 0 })"

with lib.browser() as b:
    for name in nur:
        ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); errs.clear(); pg.set_default_timeout(120000); E = pg.evaluate
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' or 'gg_papier' in m.text else None)
        # (the narrow one is an invented property of the acceptance: tools/planer/abnahme_orte.mjs)
        if name == 'reihe':
            paket = subprocess.run(['node', '--no-warnings', os.path.join(lib.ROOT, 'tools/planer/abnahme_orte.mjs'), 'reihe'], capture_output=True, text=True, check=True).stdout
            pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=paket, content_type='application/json'))
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={"eben" if name == "reihe" else name}&gg&novoegel', wait_until='load')
        pg.wait_for_function('window.PAV_LOADED', timeout=120000)
        pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000)
        # nothing planned yet: four sheets, the last one to draw into
        if name == 'eben':
            pg.click('#ggtop [data-gg=listen]'); pg.wait_for_selector('[data-akt=gartenplan]:not([disabled])')
            with pg.expect_popup(timeout=60000) as pi:
                pg.click('[data-akt=gartenplan]', no_wait_after=True)
            w = pi.value; t0 = time.time()
            while time.time() - t0 < 400 and not E('GGPAPIER.S.fertig'): pg.wait_for_timeout(250)
            L = w.evaluate("[document.querySelectorAll('.blatt').length, [...document.querySelectorAll('h2')].map(e => e.textContent), document.body.innerText.includes('noch nichts geplant')]")
            ck('an empty garden: four sheets, the last one to draw into', L == [4, ['Der Plan', 'Das GrundstückWie es heute ist', 'Zum Einzeichnen'], True], j(L))
            # one sheet alone, to take along into the garden: its button prints it and nothing else, and whoever comes back to the window has them all again
            w.evaluate("() => { window.GEDRUCKT = 0; window.print = () => { window.GEDRUCKT++; }; }")
            seiten = lambda: (w.evaluate('GEDRUCKT'), w.evaluate("(() => { const e = [...document.querySelectorAll('.gp-eins')]; return [e.length, e.every(k => { const r = k.getBoundingClientRect(), b = k.parentNode.getBoundingClientRect(), h = k.parentNode.querySelector('header'); return r.width > 90 && r.height >= 24 && r.right <= b.right && (!h || r.bottom <= h.getBoundingClientRect().top + 1); })]; })()"), blaetter(w))
            ck('a button on each sheet, over what stands there', seiten()[:2] == (0, [4, True]), j(seiten()))
            w.locator('.blatt.lage .gp-eins').click(); S = seiten()
            ck('„Nur dieses Blatt drucken“: one page', S[0] == 1 and S[2] in (1, None), j(S))
            w.mouse.move(300, 300); S = seiten()
            ck('… afterwards all of them again', S[2] in (4, None), j(S))
            # (2.1.2027) the same window as narrow as a phone: a sheet was a third as large as it should be, and its button thirteen points high
            w.set_viewport_size({'width': 375, 'height': 629}); w.wait_for_timeout(400); w.screenshot(path=os.path.join(OUT, 'handy.png'))
            r = w.evaluate("(() => { const b = document.querySelector('.blatt').getBoundingClientRect(), K = [...document.querySelectorAll('.gp-leiste button')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()); return [document.documentElement.scrollWidth, Math.round(b.left), Math.round(b.right), K.length, Math.min(...K.map(k => k.height)), Math.round(Math.max(...K.map(k => k.right)))]; })()")
            ck('on a phone a sheet is as wide as the screen, above it a way back and a button one can hit', r[0] <= 375 and 0 <= r[1] <= 12 and 363 <= r[2] <= 375 and r[3] == 2 and r[4] >= 44 and r[5] <= 375, j(r))
            n = blaetter(w, 'handy'); ck('… and on paper it is A4 as before', n in (4, None), str(n)); w.close()
            pg.click('#ggtop [data-gg=listen]')
        E('GPLAN.loadData().then(() => 0)'); n = E(SCHMAL if name == 'reihe' else DINGE); E('(() => { for (let i = 0; i < 12; i++) GAME.step(0.05); })()'); pg.wait_for_timeout(600)
        ck(name + ': there is something to print', n >= 6, str(n))
        vor = E(STAND); t0 = time.time(); f0 = E('GGPAPIER.S.fertig')
        # the way a visitor goes: „Plan & Listen“, „Gartenplan drucken“
        pg.click('#ggtop [data-gg=listen]')
        pg.wait_for_selector('[data-akt=gartenplan]:not([disabled])')
        with pg.expect_popup(timeout=60000) as pi:
            pg.click('[data-akt=gartenplan]', no_wait_after=True)
        w = pi.value; gesagt = set()
        ck(name + ': a second click while it works brings no second window', E('[GGPAPIER.S.n, GGPAPIER.drucke(), GGPAPIER.S.n]') == [f0 + 1, True, f0 + 1], str(E('GGPAPIER.S.n')))
        # (it ends when the sheets are there; the seconds are only the end of all patience: six pictures without a graphics card took 100 s on one of GitHub's machines and 178 s on another)
        while time.time() - t0 < 500 and E('GGPAPIER.S.fertig') == f0:
            try: gesagt.add(w.evaluate("(document.querySelector('.gp-weit') || {}).textContent || ''"))
            except Exception: pass  # (the page in it is being changed)
            pg.wait_for_timeout(250)
        print(name, 'done in', round(time.time() - t0, 1), 's', E('GGPAPIER.S'), flush=True)
        ck(name + ': the sheets are there', E('GGPAPIER.S.fertig') == f0 + 1, j(E('GGPAPIER.S')))
        ck(name + ': while it works it says how far it is', any(re.match(r'Bild \d+ von \d+', s) for s in gesagt), j(sorted(gesagt)))
        ck(name + ': day, hour, light, weather and view are what they were', E(STAND) == vor, j([vor, E(STAND)]))
        B = w.evaluate("""() => { const mm = v => v * 25.4 / 96, L = [...document.querySelectorAll('.blatt')], bild = [...document.querySelectorAll('.blatt img, .blatt image')];
          return { n: L.length, gross: L.filter(e => Math.abs(mm(e.offsetWidth) - 210) > 0.5 || Math.abs(mm(e.offsetHeight) - 297) > 0.5).length,
            ab: L.map((e, i) => [i + 1, e.querySelector('.inhalt')]).filter(([i, e]) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map(q => q[0]),
            fuss: L.map(e => e.querySelector('footer .z').textContent), streifen: document.querySelectorAll('.fluss').length, titel: [...document.querySelectorAll('h2')].map(e => e.textContent),
            bilder: bild.map(e => (e.src || e.getAttribute('href') || '').length), breit: [...document.querySelectorAll('.blatt img')].filter(e => !e.naturalWidth).length,
            massstab: [...document.querySelectorAll('.gp-ms b')].map(e => e.textContent),
            balken: [...document.querySelectorAll('.gp-balken')].map(e => { const r = e.querySelectorAll('rect'), t = e.querySelectorAll('text')[1].textContent; return [mm(r[r.length - 1].getBoundingClientRect().right - r[0].getBoundingClientRect().left), parseFloat(t)]; }),
            linien: document.querySelectorAll('.gp-werk path[stroke="#a9845a"]').length, hoehen: [...document.querySelectorAll('.gp-werk text[fill="#80602f"]')].map(e => e.textContent),
            summen: [document.querySelector('.was .summe .z'), document.querySelector('h2.ort em')].map(e => e ? e.textContent : ''), teile: [...document.querySelectorAll('.paar h3')].map(e => e.textContent), werk: document.querySelectorAll('.gp-werk').length,
            text: document.body.innerText }; }""")
        ck(name + ': sheets of A4, each numbered', B['n'] >= 6 and B['gross'] == 0 and B['fuss'] == [f'{i + 1} von {B["n"]}' for i in range(B['n'])] and B['streifen'] == 0, j([B['n'], B['gross'], B['fuss'][:3], B['streifen']]))
        ck(name + ': nothing is cut off at the end of a sheet', not B['ab'], j(B['ab']))
        ck(name + ': every picture is there', len(B['bilder']) >= 3 and min(B['bilder']) > 8000 and B['breit'] == 0, j([B['bilder'], B['breit']]))
        # the property as it is today (gg/gg_papier_grund.js): one millimetre of its drawing is one on the paper, and every length at a side is the length of that side
        G = w.evaluate("""() => { const L = [...document.querySelectorAll('.blatt.lage')], s = L[0] && L[0].querySelector('.gp-lage'); if (!s) return null;
          const K = [...s.querySelectorAll('circle[r=".75"]')].map(e => [+e.getAttribute('cx'), +e.getAttribute('cy')]);
          return { n: L.length, mm: s.getBoundingClientRect().width * 25.4 / 96 / s.viewBox.baseVal.width, m: +L[0].querySelector('.gp-ms b').textContent.split(':')[1].replace('.', ''),
            seiten: K.map((a, i) => ((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))(K[(i + 1) % K.length])), mass: [...s.querySelectorAll('text[font-size="2.9"]')].map(e => parseFloat(e.textContent.replace(',', '.'))),
            teile: [...L[0].querySelectorAll('h3')].map(e => e.firstChild.textContent), sonne: [...L[0].querySelectorAll('.kl em')].map(e => +e.textContent.replace(/\\D/g, '').slice(0, -1) || 0) }; }""")
        ck(name + ': the property on a sheet of its own', bool(G) and G['n'] == 1 and G['teile'][:2] == ['Sonne und Schatten', 'Gelände und Boden'] and 'Vorher fragen' in G['teile'] and any(t.startswith('Abstand zur Grenze in ') for t in G['teile']), j(G))
        ck(name + ': … and true to scale, side by side', bool(G) and abs(G['mm'] - 1) < 0.01 and len(G['mass']) >= 3 and all(any(abs(s * G['m'] / 1000 - v) < 0.08 for s in G['seiten']) for v in G['mass']), j(G))
        for want in ('Der Plan', 'Bauen und pflanzen', 'Bauten, Wege und Flächen', 'Bäume und Sträucher', 'Stauden, Gräser und Kräuter', 'So wird jedes Beet bepflanzt', 'Material zum Bestellen', 'Gut zu wissen'):
            ck(f'{name}: „{want}“', any(want in t for t in B['titel']), j(B['titel']))
        # the bar on the paper, with a ruler: metres × 1000 / scale
        M = [int(re.sub(r'\D', '', t.split(':')[1])) for t in B['massstab']]
        ck(name + ': the scale stands on it, and a ruler finds it true', len(M) == len(B['balken']) >= 2 and all(abs(q[0] - q[1] * 1000 / m) < 0.4 for q, m in zip(B['balken'], M)), j([M, B['balken']]))
        ck(name + ': nobody else’s garden is named', not re.search(r'Ratscher|Hildburghausen|undefined|NaN', B['text']), (re.findall(r'.{0,40}(?:Ratscher|Hildburghausen|undefined|NaN).{0,40}', B['text']) or [''])[0])
        # what the first sheet says it costs is what the list adds up to
        S = [int(re.sub(r'\D', '', t)) for t in B['summen']]
        ck(name + ': the first sheet and the shopping list come to the same sum', len(S) == 2 and S[0] > 100 and S[0] == S[1], j(B['summen']))
        if name == 'reihe': ck('reihe: drawn at 1:100, two parts on one sheet, each says where it goes on (after it the pegs on one drawing: planer_absteck)', M[1:] == [150, 100, 150] and B['teile'] == ['Teil 1', 'Teil 2'] and B['werk'] == 2 and 'weiter in Teil 2' in B['text'] and 'weiter in Teil 1' in B['text'], j([M, B['teile'], B['werk']]))
        if name == 'hang': ck('hang: contour lines, with their heights', B['linien'] > 3 and len(B['hoehen']) > 1 and all(re.fullmatch(r'\d+(,\d+)?', h) for h in B['hoehen']), j([B['linien'], B['hoehen'][:8]]))
        else: ck(name + ': no contour lines on level ground', B['linien'] == 0, str(B['linien']))
        n = blaetter(w, name)
        if n is not None: ck(name + ': printed there are as many pages as sheets', n == B['n'], j([n, B['n']]))
        w.close()
        ck(name + ': no word of its own trouble', not any('gg_papier' in e for e in errs), j([e for e in errs if 'gg_papier' in e][:2])); ck.errors(errs, ['404']); ctx.close()
ck.done()

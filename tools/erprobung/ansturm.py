#!/usr/bin/env python3
"""The dress rehearsal of the product test: many visitors at the same time, each with a plot of his own on the real map (docs/planer/erprobung.md, „Generalprobe“).
    ansturm.py besuch <address> <machine> <machines> <visitors on this machine> <start, seconds since 1970>     → out/ansturm/<n>.json and two pictures each
    ansturm.py sammeln <folder>                                                                                  → what came of it, as a table for the run's page
The places are public houses with a garden: museums, memorials, artists' houses, in all sixteen states. Nobody's private address. The visitors come within a minute, as people do after a mail,
and one after the other asks the address search: it allows a website one question a second. Not to be repeated without a reason: the maps are other people's machines.
"""
import collections, concurrent.futures as cf, glob, json, os, statistics, sys, time
ORTE = """Colomierstraße 3, Berlin|Argentinische Allee 30, Berlin|Bussardsteig 9, Berlin|Sensburger Allee 25, Berlin|Am Raubfang 6, Potsdam|Bertolt-Brecht-Straße 30, Buckow|Am Waldrand 15, Caputh
Haus am Horn, Weimar|Belvederer Allee 58, Weimar|Humboldtstraße 36, Weimar|Schillers Gartenhaus, Jena|Aachener Straße 7, Leipzig|Karl-May-Straße 5, Radebeul|Kirschallee 1b, Löbau|Meißner Straße 7, Moritzburg
Ebertallee 63, Dessau|Finkenherd 5a, Quedlinburg|Heidberg 15, Güstrow|Zum Bohnenwerder 2, Feldberger Seenlandschaft|Kirchweg 13, Insel Hiddensee|Wasserreihe 31, Husum|Barlachplatz 3, Ratzeburg
Seebüll 31, Neukirchen|Baron-Voght-Straße 50a, Hamburg|Am Wall 208, Bremen|Schwachhauser Heerstraße 240, Bremen|Hembergstraße 19, Worpswede|Ostendorfer Straße 10, Worpswede|In der Bredenau 95, Fischerhude
Hauptstraße 68, Wiedensahl|Unter den Eichen 13, Eldingen|Wilhelmshofallee 91, Krefeld|Hochstadenring 36, Bonn|Am Rüschhaus 81, Münster|Konrad-Adenauer-Straße 8c, Bad Honnef|Mathildenhöhweg 2, Darmstadt
Brüder-Grimm-Straße 80, Steinau an der Straße|Ludwig-Dörfler-Allee 9, Rüsselsheim|Klosterstraße 170, Edenkoben|Brückenstraße 10, Trier|Kaiser-Wilhelm-Straße 2, Saarlouis|Im Meeswald 1, Perl
Hermann-Hesse-Weg 2, Gaienhofen|Otto-Dix-Weg 6, Gaienhofen|Rathenaustraße 1, Stuttgart|Feuerbacher Weg 46, Stuttgart|Stettener Straße 11, Meersburg|Kottmüllerallee 6, Murnau am Staffelsee
Franz-Marc-Park 8, Kochel am See|Richard-Wagner-Straße 48, Bayreuth|Prinzregentenstraße 60, München""".replace('\n', '|').split('|')
AUS = os.path.join('out', 'ansturm'); UA = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'


def besuch(adresse, n, start):
    """one visitor, in a browser of his own"""
    from playwright.sync_api import sync_playwright
    ort, Z = ORTE[n % len(ORTE)], {'n': n, 'ort': ORTE[n % len(ORTE)], 'zeit': {}, 'dienste': {}, 'fehler': [], 'bis': 'anfang'}
    D = collections.Counter(); time.sleep(max(0, start + 1.2 * n - time.time())); t0 = time.time()
    def seit(was): Z['zeit'][was] = round(time.time() - t0, 1); Z['bis'] = was
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        # (every third comes with a phone)
        handy = n % 3 == 2; Z['handy'] = handy
        c = b.new_context(locale='de-DE', **(dict(viewport={'width': 390, 'height': 720}, is_mobile=True, has_touch=True, device_scale_factor=2, user_agent=UA) if handy else dict(viewport={'width': 1280, 'height': 631}))); c.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })"); g = c.new_page(); g.set_default_timeout(240000)
        g.on('pageerror', lambda e: Z['fehler'].append(str(e)[:200]))
        g.on('response', lambda r: r.url.startswith('http') and D.update([r.url.split('/')[2] + (f' {r.status}' if r.status >= 400 else '')]))
        g.on('requestfailed', lambda r: r.url.startswith('http') and 'ERR_ABORTED' not in str(r.failure) and D.update([r.url.split('/')[2] + ' keine Antwort']))
        def bis(js, s):
            try: g.wait_for_function(js, timeout=s * 1000, polling=500); return True
            except Exception: return False
        def bild(was):
            try: g.screenshot(path=os.path.join(AUS, f'{n:02d}_{was}.jpg'), type='jpeg', quality=70, timeout=90000)
            except Exception: pass
        try:
            g.goto(adresse + '/', wait_until='load'); g.wait_for_selector('#form:not([hidden])', timeout=60000); g.check('input[value=haus]'); g.check('#ja'); g.click('#los'); g.wait_for_url('**/planer/'); g.wait_for_selector('.gp-suche input'); seit('planer')
            s = g.locator('.gp-suche input'); s.fill(ort); s.press('Enter'); g.wait_for_url('**/neu*')
            da = bis("window.PLANER && PLANER.grenze.stand().zu", 150); Z['selbst'] = da
            Z['gefunden'] = g.evaluate("window.PLANER ? [PLANER.S.ort || '', PLANER.S.bundesland || ''] : null")
            if not da: g.mouse.click(195 if handy else 814, 200 if handy else 338); da = bis("PLANER.grenze.stand().zu", 40)
            bild('grenze')
            if not da: raise RuntimeError('kein Grundstück: ' + g.evaluate("(document.getElementById('tafel') || document.body).innerText.replace(/\\s+/g, ' ').slice(0, 300)"))
            seit('grenze'); g.click('button:has-text("Das ist mein Grundstück")', timeout=60000)
            if not bis("PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht", 240): raise RuntimeError('die Suche nach Häusern und Bäumen endet nicht')
            seit('funde'); Z['tafel'] = g.evaluate("document.getElementById('tafel').innerText.replace(/\\s+/g, ' ').slice(0, 500)"); bild('funde')
            g.evaluate("try { localStorage.setItem('gp-' + PLANER.S.id + '-tier', 'schnell'); } catch (e) {} 0")
            g.click('button:has-text("Passt so, in 3D öffnen")', timeout=60000); g.wait_for_url('**/garten*g=*', timeout=180000)
            if not bis("window.PAV_LOADED && window.GG && GG.on", 480): raise RuntimeError('der Garten öffnet sich nicht')
            seit('garten')
            # the greeting is closed as one closes it, then one looks
            for _ in range(3):
                try: g.locator('#ggneu:not([hidden]) button:has-text("Los geht"), #ggeinhub:not([hidden]) button:has-text("Los geht"), #ggeinhub:not([hidden]) .geh-x').first.click(timeout=45000 if _ == 0 else 4000)
                except Exception: break
                g.wait_for_timeout(900)
            g.wait_for_timeout(5000); bild('garten')
            if bis("window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft", 420):
                seit('vorschlaege'); Z['vorschlaege'] = g.evaluate("document.querySelectorAll('#ggbib .gg-card').length")
                # one tap lays a whole garden
                if handy: g.evaluate("GG.bibliothek.zeige('ideen'); 0"); g.wait_for_timeout(1500)
                try:
                    g.locator('#ggbib .gg-card').first.click(timeout=60000)
                    if bis("!GGIDEEN.laeuft && !ENTEIN.stand.wird && ENTEIN.stand.gezeigt && !(window.GB3D && GB3D.steigt())", 240): seit('vorlage'); Z['dinge'] = g.evaluate('GBAU.state.items.length'); g.wait_for_timeout(3000); bild('vorlage')
                except Exception as e: Z['vorlage'] = str(e)[:200]
            # something is said, and arrives; afterwards the visitor deletes everything of his own
            g.evaluate("MITMACHEN.P.sag('meldung', { art: 'lob', text: 'Generalprobe', seite: 'garten' })"); Z['angekommen'] = bis('MITMACHEN.P.offen() === 0', 60); seit('gesagt')
            Z['geloescht'] = g.evaluate('MITMACHEN.P.weg()')
        except Exception as e: Z['abbruch'] = str(e)[:400]; bild('abbruch')
        Z['dienste'] = dict(D); b.close()
    json.dump(Z, open(os.path.join(AUS, f'{n:02d}.json'), 'w', encoding='utf8'), ensure_ascii=False)
    print(json.dumps({k: v for k, v in Z.items() if k not in ('dienste', 'tafel')}, ensure_ascii=False), flush=True); return Z


def sammeln(ordner):
    L = sorted((json.load(open(p, encoding='utf8')) for p in glob.glob(os.path.join(ordner, '**', '*.json'), recursive=True)), key=lambda z: z['n']); N = len(L)
    mitte = lambda k: (lambda V: f'{statistics.median(V):.0f} s (längstens {max(V):.0f})' if V else '–')([z['zeit'][k] for z in L if k in z['zeit']])
    zahl = lambda f: sum(1 for z in L if f(z)); D = collections.Counter()
    for z in L: D.update(z['dienste'])
    wer = collections.defaultdict(list)
    for z in L:
        if 'abbruch' in z: wer[z['bis']].append(f"{z['ort']}: {z['abbruch'][:160]}")
    T = [f'## Generalprobe: {N} Besucher gleichzeitig', '| Schritt | Geschafft | Mitte |', '|---|---|---|']
    for k, t in (('planer', 'Eingewilligt, im Planer'), ('grenze', 'Grundstück gefunden'), ('funde', 'Häuser und Bäume gelesen'), ('garten', 'Garten in 3D offen'), ('vorschlaege', 'Eigene Vorschläge gerechnet'), ('vorlage', 'Fertigen Garten darauf gelegt'), ('gesagt', 'Rückmeldung geschickt')): T.append(f"| {t} | {zahl(lambda z: k in z['zeit'])} | {mitte(k)} |")
    T += ['', f"Grenze von selbst: {zahl(lambda z: z.get('selbst'))}, nach einem Klick: {zahl(lambda z: not z.get('selbst') and 'grenze' in z['zeit'])} · Rückmeldung angekommen: {zahl(lambda z: z.get('angekommen'))} · Fehler der Seite bei {zahl(lambda z: z['fehler'])}", '', '### Dienste', '| Dienst | Anfragen |', '|---|---|'] + [f'| {k} | {v} |' for k, v in D.most_common(60)]
    T += ['', '### Abgebrochen'] + [f'- nach „{k}“: ' + '; '.join(v) for k, v in wer.items()] + ['', '### Fehler der Seite'] + [f'- {n}×: {t}' for t, n in collections.Counter(f for z in L for f in set(z['fehler'])).most_common(12)]
    t = '\n'.join(T) + '\n'; print(t)
    if os.environ.get('GITHUB_STEP_SUMMARY'): open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8').write(t)
    schlecht = [f'{k}: {v}' for k, v in D.items() if ' ' in k]
    print(f"::notice title=Generalprobe::{N} Besucher, {zahl(lambda z: 'garten' in z['zeit'])} im Garten, {zahl(lambda z: 'grenze' in z['zeit'])} mit Grundstück; Garten offen nach {mitte('garten')}; Absagen: {', '.join(schlecht[:12]) or 'keine'}")
    for k, v in wer.items(): print(f'::warning title=nach {k}::' + '; '.join(v)[:900])


if sys.argv[1] == 'sammeln': sammeln(sys.argv[2])
else:
    adresse, nr, von, je, start = sys.argv[2].rstrip('/'), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), float(sys.argv[6]); os.makedirs(AUS, exist_ok=True)
    print(f'{je} visitors, start in {start - time.time():.0f} s', flush=True)
    with cf.ProcessPoolExecutor(je) as P: L = list(P.map(besuch, [adresse] * je, [nr + von * i for i in range(je)], [start] * je))

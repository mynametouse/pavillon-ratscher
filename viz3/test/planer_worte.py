# „nothing of the other garden is to be seen“: none of its pictures, and no name of the people, the houses, the village, the nursery of the garden this program was first made for, and nobody
# called „ihr“ – (dateien) in what the build made: the program, its side programs, the page, (seite) in everything a visitor can open: the shelves with all their groups, the
# search, the menu, every tool with every tab, „Plan & Listen“ with what it prints, the hints, the windows of the things, on foot. An observer reads every text, title,
# aria-label, placeholder and alt from the first moment on, also what is there for a second only. The rules that make the words general: viz3/planer/naht_worte.py; the pictures:
# viz3/planer/naht_bilder.py, tools/planer/bilder.py.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_worte        one part only: planer_worte:dateien   planer_worte:seite
import sys, os, json, re, time, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
teile = sys.argv[2:] or ['dateien', 'seite']
OUT = lib.out('planer_worte'); ck = lib.Checks('planer_worte')
sys.excepthook = lambda art, e, tb: (print(f'FAIL ran through: {art.__name__} {e}'.replace('\n', ' '), flush=True), sys.__excepthook__(art, e, tb))  # (so that run.py says why)
PLANER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist', 'planer')
NAMEN = r'Falko|Sarah|Christoph|Ronald|Hubert|Hasso|Bungalow|Holzhaus(?!en)|Waschhaus|Wohnwagen|Atelier|Klingenholz|Ratscher|Hildburghausen|Schleusing|Kammbach|Veßra|Auenlehm|Pavillon Ratscher'
VERB = 'habt|seid|könnt|wollt|macht|schafft|braucht|kommt|geht|wisst|steht|schaut|müsst|dürft|sollt|kennt|seht|nehmt|baut|plant|bekommt|findet|messt|wart|hattet'
IHR = r'\b(?:[Ee]uch|[Ee]uer|[Ee]ure[mnrs]?)\b|\b(?:' + VERB + r') ihr\b|\b[Ii]hr (?:' + VERB + r')\b'
WORT = f'(?:{NAMEN})|{IHR}'
# what may stand there: (what the place looks like, why)
# (T(…) has a name of one or two signs in the finished program, and a dollar is one of them)
ERLAUBT = [
    (r'mynametouse(\.github\.io)?/pavillon-ratscher', 'the address of the page and of its repository'),
    (r'\|Bernd\|Christoph\|Kasper\|', 'names of the voices a computer can speak with'),
    (r"// past Hubert's yard track", 'a comment in a shader'),
    (r'==="Wohnwagen"', 'compared, never shown: no such thing stands here'),
    (r'atelier:\{name:"Atelier"|^\s*Atelier\s*$', 'a way to furnish a room: with an easel'),
    (r'Bekommt ihr Futter', 'the cat'),
    (r'Zurück zu Falkos Garten', 'the way back for whoever came out of that garden (von-falko.md F1); that nobody else sees it: planer_zurueck'),
    (r'name:"Ratscher",text:[\w$]+\("Falkos Garten"\),bild:', 'its card in „Meine Gärten“ for whoever came from there (F4); that nobody else sees it: planer_zurueck'),
    (r'id:"ratscher",name:[\w$]+\("Falkos Garten „Ratscher“"\)', 'the same garden on the page „Was alles geht“; that nobody else sees it: planer_alles'),
    (r'\|Ballast\|Budget\|Bungalow\|Carport\|', 'words that are written the same in English and in German (grund/sprache/uebersetzer.js)'),
    (r'Laube:"an der Laube",Bungalow:"am Bungalow"', 'how the staking plan says beside which house: the grammar of the names people give their houses (gg/gg_papier_absteck_liste.js)'),
    (r'\.titel\|\|"Garten bei Ratscher"|\.bauamt\|\|"das Bauamt des Landkreises Hildburghausen"', 'a value of the garden and what it is where the garden has none (gbau/gb_blatt.js): the planner gives both to every garden, grund/grund_ort.js'),
    (r'Spielfigur \(m Falko, f Sarah, c Christoph\)', 'the note to a key in the store, in the program of the start page, which shows it nowhere'),
    (r'garden office / garden studio : Gartenbüro|log cabin / wooden cabin : Blockhaus', 'words one may type into the search for pictures: looked up, never shown (grund/ideen/id_suche.js)'),
]
# what the website has of the other garden: its ready gardens and corners, its films, its photo from above, its rooms, its houses and its brook
BILDER = r'^(gaerten|gbau/szenen|film|luftbild|modus|laden|vor|pano|img)/|^gbau/bilder/(bestand-|heute-(?!jung-|pflanzloecher)|bau-(ufer|lichterkette)-|bau-vs-(modul|zentrale)|vorlage-bach-)'
# nobody sees comments, nor the list that makes the sentences of the plant data general while they are read (naht_worte.py DATEN)
UNSICHTBAR = [r'<!--.*?-->', r'/\*.*?\*/', r'(?m)^[ \t]*//[^\n]*$', r'\[\["nicht in der Kammbach.*?\]\]\.reduce']


def findet(text, um=70):
    L = []
    for m in re.finditer(WORT, text):
        k = text[max(0, m.start() - um):m.end() + um]
        if not any(re.search(p, k) for p, _ in ERLAUBT): L.append(' '.join(k.split()))
    return L


if 'dateien' in teile:
    D = sorted(glob.glob(os.path.join(PLANER, 'garten-*.js')) + glob.glob(os.path.join(PLANER, 'lazy', '*.js')) + glob.glob(os.path.join(PLANER, '*.html')) + glob.glob(os.path.join(PLANER, 'start.*')) + glob.glob(os.path.join(PLANER, 'gaerten.js')) + glob.glob(os.path.join(PLANER, 'beispiele', '*.json')))
    ck('the program, its page and its side programs are there', len(D) >= 8 and any('garten-' in d for d in D), str(len(D)))
    for d in D:
        # (dashes and quotation marks stand as numbers in the program, so that it fits into one byte a character: bauen3d.py)
        text = re.sub(r'\\u(20[0-9a-fA-F]{2})', lambda m: chr(int(m[1], 16)), open(d, encoding='utf8').read()); n = os.path.relpath(d, PLANER)
        for u in UNSICHTBAR[3 if d.endswith('.js') else 0:]: text = re.sub(u, ' ', text, flags=re.S)
        L = findet(text)
        for z in L: print('   ', n, '…', z)
        ck(f'{n}: no word of the other garden', not L, f'{len(L)}: {L[0][:140]}' if L else '')

SEHER = """(() => {
  const RE = new RegExp(%s), GUT = %s.map(q => new RegExp(q)), E = new Map(), B = new Set(), AT = ['title', 'aria-label', 'placeholder', 'alt', 'data-tip'];
  let wo = 'beim Laden', n = 0;
  const lies = (s, art) => { n++; if (s && RE.test(s) && !E.has(s) && !GUT.some(g => g.test(s))) E.set(s, wo + ' · ' + art); };
  const geh = k => {
    if (k.nodeType === 3) { const p = k.parentNode; if (k.data.trim() && !(p && /^(SCRIPT|STYLE)$/i.test(p.nodeName))) lies(k.data, 'Text'); return; }
    if (![1, 9, 11].includes(k.nodeType) || /^(SCRIPT|STYLE)$/i.test(k.nodeName)) return;
    if (k.nodeType === 1) for (const a of AT) if (k.hasAttribute(a)) lies(k.getAttribute(a), a);
    if (k.nodeName === 'IMG' && k.src) B.add(k.src);
    for (const q of k.childNodes) geh(q);
  };
  new MutationObserver(L => { for (const m of L) { if (m.type === 'childList') m.addedNodes.forEach(geh); else if (m.attributeName === 'src') geh(m.target); else if (m.type === 'attributes') lies(m.target.getAttribute(m.attributeName), m.attributeName); else geh(m.target); } })
    .observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...AT, 'src'] });
  window.SEHER = { bilder: () => [...B].filter(b => !/^(data|blob):/.test(b)), wo: s => { wo = s; n = 0; }, n: () => n, alles: () => { geh(document); lies(document.title, 'Titel'); return [...E].map(([s, w]) => [w, s.trim().slice(0, 300)]); }, geh };
})()""" % (json.dumps(WORT), json.dumps([p for p, _ in ERLAUBT]))

if 'seite' in teile:
    with lib.browser() as b:
        ctx = b.new_context(viewport={'width': 1280, 'height': 631}); fenster = []; errs = []
        # as a visitor sees it, who is no test: with the welcome, the menu of the mode; nothing leaves this machine
        ctx.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })"); ctx.add_init_script(SEHER)
        # (GitHub's browser gives a page without a graphics card hardly a frame, and the shelves are drawn with one: by the clock here)
        ctx.add_init_script("window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16); window.cancelAnimationFrame = clearTimeout")
        # (a headless browser floods a locked pointer with events, a hundred megabytes a second: „Genießen“ gets none)
        ctx.add_init_script("Element.prototype.requestPointerLock = function () {}")
        ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
        pg = ctx.new_page(); ctx.on('page', lambda p: fenster.append(p))
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        t0 = time.time(); E = pg.evaluate; leer = []; uhr = [t0]

        def zeit(was): print(f'  {time.time() - uhr[0]:5.1f} s  {was}', flush=True); uhr[0] = time.time()

        # one step of the walk: a click (or a call), a moment, and how many texts came – none means that it did not open
        def tu(name, was, warte=250, muss=True):
            E('s => SEHER.wo(s)', name)
            if was.startswith('js:'): E(was[3:])
            else:
                L = pg.locator(was)
                if not L.count(): leer.append(f'{name}: {was} is not there'); return 0
                L.first.dispatch_event('click')
            pg.wait_for_timeout(warte); n = E('SEHER.n()')
            if muss and not n: leer.append(name)
            return n

        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang', wait_until='load')
        pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=120000, polling=200)
        pg.wait_for_selector('#gpankunft', timeout=60000); zeit('loaded, the card of the first moment stands there'); tu('Ankunft', '#gpankunft [data-an=selbst]', muss=False); pg.evaluate('GGNEU.zeige()'); pg.wait_for_selector('[data-neu=x]', timeout=30000); tu('Willkommen', '[data-neu=x]', muss=False)
        # ---- in the garden: on foot, „Genießen“ and back ----
        tu('zu Fuß', '[data-v=fuss]', 500, muss=False); tu('Genießen', '[data-bereich=geniessen]', 1200, muss=False); tu('Garten', '[data-bereich=garten]', 300, muss=False); zeit('on foot, „Genießen“')
        # (the picture rests from here on, only the windows count – but not before the plan is there: on foot the shelves are folded away, and nothing unfolds them in a frozen garden)
        E("GBAU.view('plan')"); pg.wait_for_function("document.body.dataset.ggv === 'plan' && !document.querySelector('#ggbib').classList.contains('zu')", timeout=30000, polling=200); pg.wait_for_timeout(300); E("window.FREEZE = true"); zeit('plan')
        # ---- the shelves: every group, every card with kinds, the search ----
        # (the library starts to draw its own gardens once it is touched; the clicks below are only events)
        E("document.querySelector('#ggbib').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))")
        faecher = E("[...document.querySelectorAll('#ggbib .gg-regale [data-fach]')].map(e => e.dataset.fach)"); gruppen = 0
        for f in faecher:
            # (the shelf that is open already brings nothing new when it is clicked once more: its gardens began to be drawn when it unfolded)
            tu('Regal ' + f, f'#ggbib .gg-regale [data-fach={f}]', 60, muss=E('GG.bibliothek.fachId') != f)
            if f == 'gaerten':  # (the templates are drawn one after the other)
                for _ in range(240):
                    if E('!!(window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft)'): break
                    pg.wait_for_timeout(1000)
                else: ck('the templates are drawn', False, E('JSON.stringify([document.body.dataset.ggv, GG.bibliothek.fachId, GG.bibliothek.regalId, GG.bibliothek.offen, window.ENTEIN && ENTEIN.stand, document.querySelectorAll("#ggbib .gg-liste .gg-card").length])')[:280])
            for g in E("[...document.querySelectorAll('#ggbib .gg-liste [data-gruppe]')].map(e => e.dataset.gruppe)"):
                gruppen += 1; tu(f'Regal {f}, {g}', f'#ggbib .gg-liste [data-gruppe="{g}"]', 30, muss=False)
                E("document.querySelectorAll('#ggbib .gg-liste [data-arten]').forEach((e, i) => i < 3 && e.click())")
        ck('all eight shelves and their groups were open', len(faecher) == 8 and gruppen >= 20, f'{len(faecher)} shelves, {gruppen} groups'); zeit('shelves')
        for q in ('haus', 'weg', 'bank', 'apfel', 'licht', 'wasser', 'zaun'):
            E('s => SEHER.wo(s)', 'Suche ' + q); pg.fill('#ggbib input', q); pg.wait_for_timeout(200)
        pg.fill('#ggbib input', ''); zeit('search')
        # ---- one of each thing there is, chosen one after the other: its window with facts, choices and the adviser's hints ----
        n = E("""async () => { const T = GBKAT.TYPEN.map(t => t.id), da = new Set();
          for (let k = 0; k < T.length; k += 30) { SEHER.wo('Dinge hinstellen'); GBAU.mehrere(add => T.slice(k, k + 30).forEach((typ, i) => add({ typ, x: -13 + (i % 6) * 5, y: 14 - Math.floor(i / 6) * 5, az: 180, o: {} })));
            for (const it of GBAU.state.items.slice(k)) { SEHER.wo('Ding ' + it.typ); GG.waehle('bau', it.id); await new Promise(r => setTimeout(r, 0)); if (SEHER.n()) da.add(it.typ); } GG.waehle(null); }
          return [T.length, T.filter(t => !da.has(t))]; }""")
        ck('every kind of thing was chosen once and has a window', n[0] >= 150 and not n[1], json.dumps(n)); zeit('things')
        # ---- one of each plant, on the border and by the water: its window, the law, the soil, the frost ----
        n = E("""async () => { await GPLAN.loadData(); const L = GPLAN.data.db.list, S = GPLAN.site(), R = S.boundary, da = new Set(); SEHER.wo('Pflanzen setzen');
          const m = R.reduce((s, q) => [s[0] + q[0] / R.length, s[1] + q[1] / R.length], [0, 0]); let ort = 0;
          for (const p of L) { const k = ort++ % R.length, a = R[k], b = R[(k + 1) % R.length], f = ((ort * 7) % 11 + 0.5) / 11, q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], l = Math.hypot(m[0] - q[0], m[1] - q[1]) || 1;
            GPLAN.add(p.id, q[0] + (m[0] - q[0]) / l * 0.4, q[1] + (m[1] - q[1]) / l * 0.4); }
          for (let i = 0; i < GPLAN.state.items.length; i++) { SEHER.wo('Pflanze ' + GPLAN.state.items[i].id); GG.waehle('pflanze', i); await new Promise(r => setTimeout(r, 0)); if (SEHER.n()) da.add(i); } GG.waehle(null);
          SEHER.wo('Berater, alles'); const H = GG.hinweise(); for (const h of H) { const e = document.createElement('p'); e.textContent = JSON.stringify(h); SEHER.geh(e); }
          SEHER.wo('Pflanzendaten'); for (const p of L) { const e = document.createElement('p'); e.textContent = JSON.stringify([p.name, p.text, p.bezug && p.bezug.hinweis]); SEHER.geh(e); } for (const f of GPLAN.data.db.facts) { const e = document.createElement('p'); e.textContent = f.text; SEHER.geh(e); }
          return [L.length, da.size, H.length]; }""")
        ck('every kind of plant was chosen once, and the adviser has much to say', n[0] > 100 and n[1] >= n[0] - 2 and n[2] > 40, json.dumps(n)); zeit('plants')
        # ---- the tools, each with its own window ----
        tu('Werkzeuge', '#ggtop [data-gg=werkzeuge]', 80); W = E("[...document.querySelectorAll('#ggpop [data-w], #ggpop [data-knopf]')].map(e => [e.dataset.w ? 'w' : 'knopf', e.dataset.w || e.dataset.knopf])"); auf = 0
        for art, w in W:
            if E("GG.fenster !== 'werkzeuge'"): tu('Werkzeuge', '#ggtop [data-gg=werkzeuge]', 40, muss=False)
            auf += bool(tu('Werkzeug ' + w, f'#ggpop [data-{art}="{w}"]', 60)); E("GAME.step(0.05)")
            # what lies behind the tabs, the folded parts and the switches of this window
            E("document.querySelectorAll('#p-3d details:not([open]) > summary').forEach(e => e.getClientRects().length && e.click())")
            for i in range(min(8, E("[...document.querySelectorAll('#p-3d [role=tab]')].filter(e => e.getClientRects().length && !e.closest('#ggbib')).length"))):
                E("i => { const L = [...document.querySelectorAll('#p-3d [role=tab]')].filter(e => e.getClientRects().length && !e.closest('#ggbib')); if (L[i]) L[i].click(); }", i); pg.wait_for_timeout(20)
            pg.keyboard.press('Escape')
        ck('every tool opened', len(W) >= 20 and auf == len(W), f'{auf} of {len(W)}')
        zeit('tools')
        # ---- „Plan & Listen“ and what it prints: pages of their own ----
        tu('Plan & Listen', '#ggtop [data-gg=listen]', 80); A = [a for a in E("[...document.querySelectorAll('#ggpop [data-akt]')].map(e => e.dataset.akt)") if a != 'zu']
        # (the garden plan without its pictures, they take their time)
        for a in A:
            if a == 'gartenplan': E("(SEHER.wo('Gartenplan'), (d => { SEHER.geh(d); if (d.textContent.length < 400) throw new Error('leer'); })(new DOMParser().parseFromString(GGPAPIER.html(), 'text/html').documentElement))"); continue
            if E("GG.fenster !== 'listen'"): tu('Plan & Listen', '#ggtop [data-gg=listen]', 40, muss=False)
            n = len(fenster); tu('Liste ' + a, f'#ggpop [data-akt="{a}"]', 60, muss=False)
            pg.keyboard.press('Escape')
        blatt = [E("""([t, w]) => { const d = new DOMParser().parseFromString(t, 'text/html'); SEHER.wo('Druck ' + w); SEHER.geh(d.documentElement); return d.body.textContent.trim().length; }""", [p.content(), p.title()]) for p in fenster]
        ck('the lists open pages of their own, none of them empty', len(A) >= 6 and len(blatt) >= 4 and min(blatt) > 200, json.dumps([A, blatt])); zeit('lists')
        for p in fenster[:]: p.close()
        # ---- what else the bar has: hints, cost, drafts, season, help, the menu with its pages, the introduction step by step ----
        for a in ('hinweise', 'kosten', 'entwplus'): tu(a, f'#ggtop [data-gg={a}]', 80); pg.keyboard.press('Escape')
        tu('Jahreszeit', '#ggtop [data-knopf=jahreszeit]', 80); pg.keyboard.press('Escape'); tu('Hilfe', '[data-hilfe]', 80); pg.keyboard.press('Escape')
        tu('Was ist neu', '#ggtop [data-gg=werkzeuge]', 40); tu('Was ist neu', '#ggpop [data-akt=neu]', 80, muss=False); pg.keyboard.press('Escape')
        tu('Menü', '#ggtop [data-gg=menu]', 80, muss=False); ck('the menu opens', E("!document.getElementById('menu').hidden"))
        for g in E("[...document.querySelectorAll('#menu [data-go]')].map(e => e.dataset.go)"): tu('Menü ' + g, f'#menu [data-go={g}]', 40, muss=False); tu('Menü ' + g, '#mback', 20, muss=False)
        tu('Einführung', '#tutbtn2', 100); schritte = 0
        while E("window.TUT && TUT.step") and schritte < 12: schritte += 1; E("(k => k && k.click())([...document.querySelectorAll('#tutcard [data-tut=skip], #tutcard [data-tut=go]')].find(e => !e.hidden))"); pg.wait_for_timeout(30)
        ck('the introduction goes from its first to its last step', 3 <= schritte < 12, str(schritte)); zeit('bar, menu, introduction')
        # ---- the ready gardens, each set down; the corners; the assistant ----
        E("GBAU.view('plan')"); tu('Fertige Gärten', '#ggbib .gg-regale [data-fach=gaerten]', 60); G = E("[...document.querySelectorAll('#ggbib .gg-liste .gg-card')].length")
        for i in range(G):
            E('s => SEHER.wo(s)', f'fertiger Garten {i}'); E("i => { const c = document.querySelectorAll('#ggbib .gg-liste .gg-card')[i]; if (c) (c.querySelector('button') || c).click(); }", i); pg.wait_for_timeout(120)
        zeit(f'{G} gardens')
        L = E('SEHER.alles()')
        for w, s in L: print('   ', w, '…', s)
        ck('in all of this: no word of the other garden, nobody called „ihr“', not L, f'{len(L)}: {L[0][0]} … {L[0][1][:120]}' if L else ''); ck('everything that was clicked opened', not leer, json.dumps(leer, ensure_ascii=False)[:400])
        # the pictures by their names in the page, loaded or not (the cards of the ready-made gardens show plans of this property, no photos)
        bilder = [u.split('?')[0].split('/', 3)[-1] for u in E('SEHER.bilder()')]; fremd = sorted(b for b in bilder if re.search(BILDER, b)); eigen = [b for b in bilder if b.startswith('planer/beispiele/bilder/')]
        weg = [b for b in bilder if not os.path.exists(os.path.join(PLANER, '..', b))]
        ck('no picture of the other garden, the planner’s own instead', not fremd and len(eigen) >= 60, json.dumps([len(bilder), len(eigen), len(fremd), fremd[:12]])); ck('no picture is missing', not weg, json.dumps(weg[:8]))
        ck('the guard had nothing to stop', E('GP_WACHE.verstoesse.length') == 0, E('JSON.stringify(GP_WACHE.verstoesse)')[:300]); ck.errors(errs)
        print('took', round(time.time() - t0), 's'); ctx.close()
ck.done()

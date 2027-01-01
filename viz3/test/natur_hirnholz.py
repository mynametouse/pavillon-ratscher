# natur-hirnholz: things of end grain and of one's own trunk in „Garten planen“ – the garden at its real place (?lage=echt). Falko, 22.12.2026: „Klingenholz im Garten –
# Wege aus Hirnholz, Außenküche mit deinem Stirnholzbrett, Möbel aus dem eigenen Stamm.“
#   regal    the shelf „Stamm“: its cards, „Was wird aus diesem Stamm?“ by real clicks – another wood, thicker, cut to slices –, a thing taken from it
#   dinge    every thing stands there: built without an error, wood in its own materials, no new shader program after the first one, what it costs
#   boden    a way of slices and one of wooden paving, the place with split robinia; no lawn inside
#   bauen    „Zuschauen“ at the bench runs to its end
#   schild   the signpost: own words, a board turned towards a building
#   nacht    the glowing trunk after sunset
#   bilder   pictures to look at, out/natur_hirnholz/
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9215 --serve natur_hirnholz            (some: natur_hirnholz:regal+dinge)
import sys, os, re, time, json, math, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('natur_hirnholz')
ck = lib.Checks('natur_hirnholz')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 768, errs, tier='mittel')
    pg.emulate_media(reduced_motion='reduce')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=3, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def bild(name):
        try:
            E("Promise.all([GBHIRN3D.bereit, GBWEG3D.bereit]).then(() => 1)")
            steps(3)
            data = E("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9); })()")
            open(os.path.join(OUT, name + '.jpg'), 'wb').write(base64.b64decode(data.split(',')[1]))
            print('shot', name, flush=True)
        except Exception as ex:
            print('note no picture', name, repr(ex)[:160], flush=True)

    def teil(name, fn):
        if only and name not in only:
            return
        t0 = time.time()
        try:
            fn()
        except Exception as ex:
            import traceback
            traceback.print_exc()
            ck('the part „' + name + '“ ran through', False, repr(ex)[:400])
        print('part', name, round(time.time() - t0), 's', flush=True)

    def druck(css):
        # the real mouse; on a slow machine through the DOM
        try:
            pg.locator(css).first.click(timeout=15000)
        except Exception as ex:
            print('note pressed through the DOM', css, repr(ex)[:90], flush=True)
            E(f"document.querySelector({json.dumps(css)}).click()")
        steps(2)
        raf(2)

    lib.boot(pg, port, '?gg&lage=echt&bauphase=0')
    E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
    E("KERN.scenario('gartenbau').run()")
    steps(10)
    for _ in range(30):
        steps(2)
        if E("!!(window.GG && GG.on)"):
            break
        time.sleep(0.5)
    E("window.leer = () => { GBAU.state.items.slice().forEach(i => GBAU.remove(i.id)); GG.waehle(null); }; leer()")
    steps(4)
    CX, CY = -5, -9
    ck('the workplace runs', E("!!(window.GG && GG.on && window.GGHIRN)"))

    def setz(typ, o='{}', az=-60, x=0, y=0):
        i = E(f"GBAU.add('{typ}', {CX + x}, {CY + y}, {{ az: {az}, o: {o} }})")
        E("GG.waehle(null)")
        steps(4)
        return i

    def schau(name, d, h, w, ziel, fov=50):
        x, y = CX + math.sin(math.radians(w)) * d, CY + math.cos(math.radians(w)) * d
        E("window.CAM3 && (CAM3.want = false), 0")
        E(f"GAME.view({x}, {y}, {h}, {(w + 180) % 360}, {-math.degrees(math.atan2(h - ziel, d))}, {fov})")
        bild(name)

    def regal():
        E("GG.bibliothek.zeige('stamm')")
        steps(1)
        raf(3)
        n = E("document.querySelectorAll('#ggbib .gg-grid:not([hidden]) .gg-card').length")
        # (v26-menue: a table of one's own trunk stands with the tables; asked for as a whole the search shows them all, with the trunk's question on top)
        ck('„Aus dem eigenen Stamm“: all of it at once, and the question what becomes of this trunk', n >= 10 and E("!!document.querySelector('#ggbib .gg-kopf[data-regal=stamm] .gg-stamm')"), n)
        E("GG.falt.setze('bib:stamm-frage', true); GG.neu()")
        steps(1)
        raf(3)
        f = lambda: E("(document.querySelector('.gg-stamm-e') || {}).textContent || ''")
        a = f()
        ck('„Was wird aus diesem Stamm?“ says boards', 'Bretter' in a and 'Brennholz' in a, a)
        druck('[data-stamm="d+"]')
        c = f()
        ck('a thicker log gives other boards', c != a and J("GGHIRN.S.d") == 45, c)
        druck('[data-stamm="ziel:scheiben"]')
        c = f()
        ck('cut across it gives slices for a way', 'Scheiben' in c and 'm² Weg' in c, c)
        druck('[data-stamm="art:eiche"]')
        ck('the plan is drawn over the picture of that slice', E("!!document.querySelector('.gg-stamm-svg image') && document.querySelectorAll('.gg-stamm-svg .cut line').length > 5"))
        E("GGHIRN.setze({ d: 90, l: 4 })")
        steps(1)
        raf(2)
        R = J("GGHIRN.reicht()")
        ck('a thick one is enough for the slab table, a thin one is not', 'baumtisch' in R and 'baumtisch' not in J("GGHIRN.reicht({ art: 'eiche', d: 30, l: 2 })"), R)
        druck('[data-stamm="bau:baumtisch"]')
        ck('a click takes it into the hand', J("GG.armiert") and J("GG.armiert.id") == 'baumtisch', J("GG.armiert"))
        E("GG.arm(null)")

    def dinge():
        p0, liste = None, J("HIRNHOLZ.TYPEN")
        for t in liste:
            E("leer()")
            i = setz(t)
            r = J(f"(() => {{ const L = GB3D.LIVE.get({i}); if (!L) return null; const M = L.group.children.filter(m => m.isMesh); return {{ n: M.length, tri: Math.round(L.tris), hirn: M.filter(m => /^hirn_/.test(m.material.name)).length, farbe: M.filter(m => /^hirn_(stirn|lang|fein|satz)/.test(m.material.name)).every(m => !!m.geometry.attributes.color), stamm: (GBAU.built(GBAU.state.items[0]).extra || {{}}).stamm }}; }})()")
            print('cost', t, r and {k: r[k] for k in ('n', 'tri', 'hirn')}, flush=True)
            ck(t + ' stands there in its own wood', r and r['hirn'] >= 1 and r['farbe'] and r['tri'] < 13000 and r['stamm'], r)
            E("GAME.shot()")
            p = lib.progs_liste(pg)
            if p0 is None:
                p0 = p
        # (screws and moss close to the eye, insects, small animals wake up when something stands there: other topics bring them, once for all things)
        # (and the word burnt into a bench is cut out of its ground: one program of its own the first time – in V23c nothing else in the garden is drawn like that any more)
        neu = [(n, k) for n, k in p if k not in {q for _, q in p0}]
        fremd = [k for _, k in neu if re.search(r'(^|,)(nah|insekten[^,]*|tierchen[^,]*|stimmung[^,]*)(,|$)', k)] + [k for n, k in neu if n == 'hirn_wort_x_x'][:1]
        ck('no further shader program after the first thing', len(neu) == len(fremd), [len(p0), len(p), lib.progs_neu(p0, p)])
        E(f"GG.waehle('bau', {i})")
        steps(2)
        raf(3)
        ck('its properties say which log it takes', 'Aus welchem Stamm' in E("document.getElementById('ggeig') ? document.getElementById('ggeig').textContent : document.body.textContent"))
        E("leer()")

    def weg(o, b=1.2):
        E("leer()")
        L = [[CX - 5 + 10 * i / 8, CY + 1.3 * math.sin(i / 8 * 6.28)] for i in range(9)]
        i = E(f"GGZEICHNEN.neu('weg-frei', {json.dumps(L)}, {o}, {{ b: {b} }})")
        E("GG.waehle(null)")
        steps(4)
        return i

    def boden():
        t0 = time.time()
        i = weg("{ belag: 'hirnholz' }")
        r = J(f"(() => {{ const B = GBAU.built(GBAU.state.items[0]), L = GB3D.LIVE.get({i}); return {{ h: B.extra.hirn, tri: Math.round(L.tris), n: L.group.children.length, name: B.facts.name }}; }})()")
        ck('a way of slices of many sizes', r['h']['n'] > 250 and r['tri'] < 24000 and r['n'] <= 7, [r, round(time.time() - t0, 1)])
        ck('no lawn grows through it', J(f"(() => {{ const f = GRASS.footRects().filter(r => r.r.P); return f.some(r => GRASS.imFleck(r.r, {CX}, {CY})); }})()"))
        schau('weg_scheiben', 5.5, 1.68, 275, 0, 60)
        weg("{ belag: 'hirnholz', muster: 'pflaster', rand: 'robinie', holzart: 'eiche' }")
        ck('and one of wooden paving', J("GBAU.built(GBAU.state.items[0]).extra.hirn.n") > 700)
        schau('weg_pflaster', 5.5, 1.68, 275, 0, 60)
        E("leer()")
        setz('hirnplatz')
        schau('platz', 3.6, 1.7, 185, 0, 60)

    def bauen():
        E("leer()")
        i = setz('halbstammbank')
        E(f"GGSCHAU.starte({i})")
        for _ in range(20):
            steps(1)
        ck('„Zuschauen“ starts', J("!!GGSCHAU.an"))
        c = J("(() => { let n = 0, ohne = 0; GAME.scene.traverse(o => { if (o.isMesh && /^schau:hirn_(stirn|lang)/.test(o.name)) { n++; if (!o.geometry.attributes.color) ohne++; } }); return { n, ohne }; })()")
        ck('the pieces keep the tones of their wood', c['n'] >= 1 and c['ohne'] == 0, c)
        E("GGSCHAU.ende()")
        steps(3)
        E("leer()")

    def schild():
        E("leer()")
        # (the ways were looked at on foot, where the panel keeps small: back up into the air)
        E("GG.ansicht('vogel')")
        for _ in range(60):
            steps(1)
            if E("GG.ansichtNow() === 'vogel' && !document.body.dataset.ggFlug"): break
        i = setz('wegweiser')
        E(f"GG.waehle('bau', {i})")
        steps(2)
        raf(3)
        Z = J("[...document.querySelector('[data-wegz=\"0\"]').options].map(o => o.textContent)")
        ck('a board can point to every building, each once', 'zum Bungalow' in Z and len(set(Z)) == len(Z), Z)
        ck('the pavilion is only an idea: no board points to it, one can point to the old garage', 'zum Pavillon' not in Z and 'zur Garage' in Z, Z)
        # (where it points to stands behind a line: opened as one does it)
        if not J("document.querySelector('[data-wegz=\"0\"]').getClientRects().length"): pg.click('#ggeig details:has([data-wegz]) > summary'); steps(2); raf(3)
        pg.select_option('[data-wegz="0"]', label='zum Bungalow')
        steps(2)
        raf(3)
        w = J("(() => { const it = GBAU.state.items[0], P = GPLAN.site().buildings.filter(b => b.name === 'Bungalow').flatMap(b => b.foot), x = P.reduce((s, p) => s + p[0], 0) / P.length, y = P.reduce((s, p) => s + p[1], 0) / P.length; return ((it.o.schilder[0].w - it.az + 90 - Math.atan2(y - it.y, x - it.x) * 180 / Math.PI) % 360 + 540) % 360 - 180; })()")
        ck('and then does', abs(w) < 1, w)
        dunkel = lambda: J("(() => { const c = GBHIRN3D.mat('hirn_wort_x_x').map.image, d = c.getContext('2d').getImageData(0, 0, 1024, 1024).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n; })()")
        a = dunkel()
        pg.fill('[data-weg="1"]', 'Süße Ecke')
        pg.keyboard.press('Tab')
        steps(2)
        raf(3)
        ck('an own word is burnt in', J("GBAU.state.items[0].o.schilder[1].t") == 'Süße Ecke' and dunkel() > a, [a, dunkel()])
        E("GG.waehle(null)")
        schau('schilder', 2.4, 1.75, 185, 1.4)

    def nacht():
        E("leer()")
        setz('stammlampe')
        hell = lambda: J("GB3D.mat('hirn_licht_x_x', {}).emissiveIntensity")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        steps(14, 0.1)
        a = hell()
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 22.5 * 60; DN.update(true)")
        steps(14, 0.1)
        c = hell()
        ck('the trunk glows after sunset', c > a * 3, [a, c])
        schau('lampe_nacht', 2.2, 1.4, 185, 0.4)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        steps(8, 0.1)

    def bilder():
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)")
        for t, d, h, z, az in [('hirnkueche', 3.6, 1.7, 1.0, -75), ('hirnkueche-ecke', 4.2, 1.9, 0.7, -60), ('hirnkueche-bogen', 4, 1.9, 0.7, -80), ('baumtisch', 2.8, 1.6, 0.5, -60), ('stirntisch', 1.3, 1.5, 0.6, -60),
                               ('skulptursitz', 2, 1.4, 0.5, -60), ('schwebebank', 3.8, 1.6, 1.1, -60), ('hohlstamm', 1.8, 1.3, 0.3, -60)]:
            E("leer()")
            setz(t, az=az)
            schau('ding_' + t, d, h, 185, z)
        E("leer()")

    for name, fn in [('regal', regal), ('dinge', dinge), ('boden', boden), ('bauen', bauen), ('schild', schild), ('nacht', nacht), ('bilder', bilder)]:
        teil(name, fn)
    ck.errors(errs)
    ck.done()

# V60 (Falko, 30.12.2026, 0:54: „Arbeite parallel auch an einer vollständigen Version, die fürs Handy geeignet ist, z. B. für iPhone 12 mini“): Falko's garden on a phone of that size, with fingers
# only (boot/geraet.js, gg/gg_blatt.js, shell/css/handy.css; gg/gg_finger.js and css/ruhig.css come from the general planner, docs/features/handy.md)
#   garten     the start page, then the garden mode by itself: the bar fits, with a hint in it, too; a bench is set with two taps, chosen it is not under its own properties; plan, on foot
#   fenster    every window of the bar and of „Werkzeuge“ as wide as the screen, closed with a tap, no word about a mouse or keys
#   werkstatt  its window is a sheet from below, the hall stands in the picture above it; the head is the handle; the four steps; the film's bar with all its chapters
#   geniessen  the circle to walk with, a way back, evening with a tap; and the phone held sideways: nothing sticks out
#   lernen     the lesson „Garten“ from its first card to its last, done by the planner: every card in sight, in words for fingers, the library out of the way where the garden is meant
#   speicher   compressed pictures, let go in the page's memory once the graphics card has them; one asked for again comes back (core/assets.js TEX2.leicht)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9357 --serve natur_handy[:garten,fenster,werkstatt,geniessen,lernen,speicher]
import sys, os, json, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['garten', 'fenster', 'werkstatt', 'geniessen', 'lernen', 'speicher']
OUT = lib.out('natur_handy'); ck = lib.Checks('natur_handy')
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
# what stands out of the picture at a side (inside something that can be pushed it may)
ENG = """() => { const L = [], W = innerWidth, wer = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) + ' „' + (e.innerText || '').replace(/\\s+/g, ' ').slice(0, 24) + '“';
  for (const e of document.querySelectorAll('#p-3d *')) { if (!(e instanceof HTMLElement) || /^(CANVAS|IMG)$/.test(e.tagName) || !e.getClientRects().length) continue; const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (c.visibility === 'hidden' || c.opacity < 0.1 || r.width < 4 || r.height < 4 || r.right < 0 || e.closest('#ggwbn,#gggwink,.gg-schild')) continue;
    if (r.left < -1 || r.right > W + 1) { let p = e.parentElement, in_ = false; for (; p && p.id !== 'p-3d'; p = p.parentElement) { const q = p.getBoundingClientRect(); if (/auto|scroll/.test(getComputedStyle(p).overflowX) && q.left >= -1 && q.right <= W + 1) { in_ = true; break; } } if (!in_) L.push(wer(e)); } }
  return L.slice(0, 5); }"""
MAUS = r'[^.\n]*(?:[Kk]lick|\bMaus\b|Strg|Pfeiltaste|Leertaste|Umschalt|\b(?:drück|Taste) [A-Z]\b)[^.\n]*'
with lib.browser() as b:
    errs = []
    def seite(w=375, h=629, query='?modus=garten&lage=echt&bauphase=0', start=False):
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA, locale='de-DE')
        c.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })"); pg = c.new_page(); lib.preset(pg, 'schnell'); pg.set_default_timeout(90000)
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        if start: pg.goto(f'http://localhost:{port}/index.html{query}', wait_until='domcontentloaded', timeout=300000)
        else: lib.boot(pg, port, query)
        return c, pg
    def werk(pg):
        E = pg.evaluate; J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
        def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
        def ruhe(n=4):
            # (until the view stands still: some flights nobody tells of)
            steps(n); pg.wait_for_timeout(120); alt = None
            for _ in range(60):
                steps(4); jetzt = J("[...GAME.cam.position.toArray(), GGBLATT.versatz].map(v => Math.round(v * 50))")
                if jetzt == alt and not E("!!(window.GGANSICHT && GGANSICHT.fliegt) || !!document.body.dataset.ggFlug"): break
                alt = jetzt; pg.wait_for_timeout(40)
        def bis(js, sek=90):
            for _ in range(int(sek / 0.2)):
                if J(js): return True
                steps(2); pg.wait_for_timeout(200)
            return False
        def tap(s, n=0): q = pg.locator(s).nth(n).bounding_box(); pg.touchscreen.tap(q['x'] + q['width'] / 2, q['y'] + q['height'] / 2)
        bild = lambda name: (lib._missed.clear(), lib.page_shot(pg, OUT, name))
        return E, J, steps, ruhe, bis, tap, bild
    def frei(pg):
        """The garden stands, the introduction is closed."""
        E, J, steps, ruhe, bis, tap, bild = werk(pg)
        ok = bis("!!(window.GG && GG.on && GPLAN.ready)", 150); bis("!!(window.GGEIN && GGEIN.offen)", 14)
        r = J("(e => e && (q => [q.left, q.top, innerWidth - q.right, innerHeight - q.bottom])(e.getBoundingClientRect()))(document.querySelector('#ggeinhub .geh-k'))")
        E("window.GGEIN && GGEIN.offen && GGEIN.zu(); window.GGNEU && GGNEU.offen && GGNEU.zu(); document.querySelectorAll('.toast').forEach(e => (e.hidden = true)); 0"); ruhe(); return ok, r
    TOP = "[...document.querySelectorAll('#ggtop button')].filter(e => e.getClientRects().length).map(e => [e.dataset.gg || e.dataset.bereich || e.textContent.trim().slice(0, 9), Math.round(e.getBoundingClientRect().left), Math.round(e.getBoundingClientRect().right)])"
    if 'garten' in ARG:
        c, pg = seite(query='', start=True); pg.wait_for_selector('#modus .md-karte, #modus a, #modus button', timeout=120000); pg.wait_for_timeout(1500); E = pg.evaluate
        r = json.loads(E("JSON.stringify([document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll('#modus button, #modus a')].filter(e => e.getClientRects().length && (e.getBoundingClientRect().left < 0 || e.getBoundingClientRect().right > innerWidth)).length])"))
        lib.page_shot(pg, OUT, '0_start'); ck('the start page is as wide as the phone', r[0] <= r[1] and r[2] == 0, str(r)); c.close()
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); ok, r = frei(pg)
        ck('on a phone the garden mode comes by itself, made for fingers', ok and J("[GERAET.handy, GGFINGER.an(), document.documentElement.dataset.look]") == [True, True, 'ruhig'], str(J("[GERAET, document.documentElement.dataset.look]")))
        ck('the introduction fits into the picture', bool(r) and min(r) >= 0, str(r)); bild('1_garten')
        W = J('innerWidth'); L = J(TOP); ck('the bar is there as a whole: garden, workshop, enjoying, undo, light, tools, lists', all(q[1] >= 0 and q[2] <= W for q in L) and {'garten', 'werkstatt', 'geniessen', 'undo', 'werkzeuge', 'listen'} <= {q[0] for q in L}, str(L)); ck('nothing sticks out', not E(ENG), str(E(ENG)))
        n = J("GBAU.state.items.length"); tap('.gg-griff-schnell .gg-griff-sl', 5); ruhe(); pg.touchscreen.tap(150, 330); ruhe(8); ck('two taps, and a bench stands there', J("GBAU.state.items.length") == n + 1, f"{n} → {J('GBAU.state.items.length')}")
        L = J(TOP); ck('… the bar still fits, with the hint in it', 'hinweise' in {q[0] for q in L} and all(q[1] >= 0 and q[2] <= W for q in L) or 'hinweise' not in {q[0] for q in L} and all(q[2] <= W for q in L), str(L)); bild('2_bank')
        E("GG.arm(null); 0"); ruhe(); p = J("(i => { const v = new THREE.Vector3(i.x, KERN.ground(i.x, i.y) + 0.4, -i.y).project(GAME.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; })(GBAU.state.items.at(-1))"); pg.touchscreen.tap(*p); ruhe(12)
        r = J("(() => { const s = GG.sel, e = document.getElementById('ggeig'), D = GGFENSTER.dingKasten(), q = e.getBoundingClientRect(); return { s, auf: q.height > 40 && !e.hidden, oben: q.top, ding: D && (D[1] + D[3]) / 2, versatz: GGBLATT.versatz }; })()"); bild('3_gewaehlt')
        ck('a tap on it chooses it, and it can be seen above its properties', bool(r['s']) and (not r['auf'] or r['ding'] < r['oben']), json.dumps(r))
        E("GG.waehle(null); 0"); ruhe(8); ck('… let go the picture is back where it was', abs(J("GGBLATT.versatz")) < 1, str(J("GGBLATT.versatz")))
        for k in ('plan', 'fuss'): E("k => { GG.ansicht(k); }", k); ruhe(6); bild('4_' + k); ck(f'{k}: nothing sticks out', not E(ENG), str(E(ENG)))
        ck('on foot there is a circle to walk with', J("(q => q.width > 60 && q.left >= 0)(document.getElementById('joy').getBoundingClientRect())")); c.close()
    if 'fenster' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg)
        KREUZ = "(() => { const k = [...document.querySelectorAll('#p-3d .gg-kopf-x, #p-3d .gg-tb-x, #p-3d .gg-fenster:not([hidden]) header .gg-sq, #ggpop .gg-popx')].filter(k => k.getClientRects().length).pop(); if (!k) return null; const r = k.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, frei: k.contains(document.elementFromPoint(x, y)) }; })()"
        eng, maus, zu, auf = {}, {}, {}, 0
        for id in ('werkzeuge', 'listen', 'hinweise', 'bluete', 'arbeiten', 'ernte', 'entwurf', 'luftbild', 'projekte', 'wochenende', 'tagebuch', 'jahre', 'sonne', 'zonen', 'pfade', 'pflege', 'versorgung', 'miteinander', 'essen', 'tiere', 'aufbau', 'gaeste', 'hilfe'):
            E("id => { GG.tue(id); }", id); ruhe(3); pg.wait_for_timeout(350); x = None
            for _ in range(24):
                if x := E(KREUZ): break
                steps(2); pg.wait_for_timeout(250)
            auf += bool(x)
            if L := E(ENG): eng[id] = L
            if L := re.findall(MAUS, E("[...document.querySelectorAll('#p-3d > *')].filter(e => e.getClientRects().length).map(e => e.innerText).join('\\n')")): maus[id] = L[:3]
            if id in ('werkzeuge', 'luftbild', 'essen', 'tagebuch'): bild('f_' + id)
            if x and x['frei']: pg.touchscreen.tap(x['x'], x['y']); ruhe(2); pg.wait_for_timeout(200)
            if not x or not x['frei'] or E(KREUZ): zu[id] = x
            E("GG.zuFenster(); 0"); steps(2)
        ck('every window fits on the phone', auf >= 22 and not eng, json.dumps([auf, eng], ensure_ascii=False)[:900]); ck('… is closed with a tap', not zu, json.dumps(zu)); ck('… and none of them speaks of a mouse or of keys', not maus, json.dumps(maus, ensure_ascii=False)[:900]); c.close()
    if 'werkstatt' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg); tap('#ggtop [data-bereich="werkstatt"]'); ruhe(6)
        E("[...document.querySelectorAll('#ggtipp [data-get=zu]')].forEach(e => e.click()); 0"); K = "(q => [q.left, q.top, q.right, q.bottom].map(Math.round))(document.getElementById('ggwb').getBoundingClientRect())"; H = J('innerHeight')
        k = J(K); ck('the workshop’s window is a sheet: the lower half, as wide as the phone', k[0] == 0 and k[2] == J('innerWidth') and k[3] == H and 0.4 * H < k[1] < 0.62 * H, str(k))
        tap('#ggwb [data-wb="umzug"]'); ok = bis("GGWB.S.E && !GGWB.S.baut", 150); ruhe(8); bild('5_werkstatt')
        HALLE = "(() => { const R = GGWB.W.umriss(GGWB.S.E.W), P = R.flatMap(r => [[r[0], r[2]], [r[1], r[2]], [r[0], r[3]], [r[1], r[3]]]).map(q => { const [x, y] = LAGE.nach(...q), v = new THREE.Vector3(x, KERN.ground(x, y) + 1, -y).project(GAME.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); return [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))].map(Math.round); })()"
        L = {}
        for s in ('hof', 'schraeg', 'oben'): E("s => { GGWB.sicht(s); }", s); ruhe(10); L[s] = J(HALLE); bild('6_' + s)
        ck('the hall stands in the picture above it, from every side', ok and all((q[2] + q[3]) / 2 < J(K)[1] and q[3] > 40 for q in L.values()) and L['oben'][0] > -25 and L['oben'][1] < J('innerWidth') + 25 and L['oben'][3] < J(K)[1], json.dumps(L))
        ck('nothing sticks out', not E(ENG), str(E(ENG)))
        q = pg.locator('#ggwb header').bounding_box(); pg.touchscreen.tap(q['x'] + 170, q['y'] + 12); ruhe(6); pg.wait_for_timeout(350); a = J(K); ck('a tap on its head: the whole height, below the bar', a[1] < 0.15 * H and a[3] == H, str(a)); bild('7_ganz')
        pg.mouse.move(170, a[1] + 12); pg.mouse.down(); [pg.mouse.move(170, a[1] + 12 + (H - a[1] - 60) * i / 8) for i in range(1, 9)]; pg.mouse.up(); ruhe(6); pg.wait_for_timeout(350); z = J(K); ck('pulled down only its head is left', z[1] > 0.75 * H, str(z)); bild('8_klein')
        E("GGBLATT.stand('ggwb', 'halb'); 0"); ruhe(4); eng = {}
        for s in ('einrichten', 'zusehen', 'kaufen', 'halle'):
            tap(f'#ggwb [data-wbk="{s}"]'); ruhe(6)
            if L := E(ENG): eng[s] = L
        ck('its four steps fit', not eng, json.dumps(eng, ensure_ascii=False)); maus = re.findall(MAUS, E("document.getElementById('ggwb').innerText")); ck('no word about a mouse', not maus, str(maus[:3]))
        tap('#ggwb [data-wbk="zusehen"]'); ruhe(3); E("document.querySelector('#ggwb [data-wba=\"film\"]').click(); 0"); ok = bis("GGFBLOCK.S.an && GGFBLOCK.S.A && !GGFBLOCK.S.bau", 200); ruhe(20); bild('9_film')
        r = J("[...document.querySelectorAll('#ggfblock [data-kap], #ggfblock .ggf-zeit')].filter(e => e.getClientRects().length).map(e => (q => [Math.round(q.left), Math.round(q.right)])(e.getBoundingClientRect()))"); ck('the film’s bar has room for its chapters and its time', ok and len(r) >= 6 and all(a >= 0 and z <= J('innerWidth') and z - a > 24 for a, z in r) and r[-1][1] - r[-1][0] > 200, str(r)); ck('nothing sticks out of it', not E(ENG), str(E(ENG)))
        E("GGFBLOCK.zu(); 0"); ruhe(4); E("GGWB.zu(); 0"); ruhe(8); ck('closed, the picture is back where it was', abs(J("GGBLATT.versatz")) < 1 and not J("!!GAME.cam.view && GAME.cam.view.enabled"), str(J("GGBLATT.versatz"))); c.close()
    if 'geniessen' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg); tap('#ggtop [data-bereich="geniessen"]'); ok = bis("GGGENUSS.an", 30); ruhe(10); bild('10_geniessen')
        r = J("['joy', 'gggzurueck'].map(id => (q => [q.left, q.top, innerWidth - q.right, innerHeight - q.bottom, q.width].map(Math.round))(document.getElementById(id).getBoundingClientRect()))"); ck('„Genießen“: the circle to walk with and the way back, both in sight', ok and all(min(q[:4]) >= 0 and q[4] > 60 for q in r), str(r))
        u = J("CLOCK.t % 1440"); tap('#ggglicht'); ck('„Anderes Licht“ makes it evening', bis(f"Math.abs(CLOCK.t % 1440 - {u}) > 45", 20), str([u, J("CLOCK.t % 1440")])); ruhe(6); bild('10_abend')
        tap('#gggzurueck'); ck('a tap leads back to planning', bis("!GGGENUSS.an", 30)); c.close()
        c, pg = seite(740, 331); E, J, steps, ruhe, bis, tap, bild = werk(pg); ok, r = frei(pg); eng = {'garten': E(ENG)}; bild('11_quer')
        E("GG.bibliothek.zeige('ideen'); 0"); ruhe(4); eng['bibliothek'] = E(ENG); E("GG.tue('listen'); 0"); ruhe(3); eng['listen'] = E(ENG); E("GG.zuFenster(); GGWB.oeffne(); 0"); ruhe(6); eng['werkstatt'] = E(ENG); bild('12_quer_werkstatt')
        ck('held sideways everything is there as well, nothing sticks out', ok and not any(eng.values()), json.dumps(eng, ensure_ascii=False)); c.close()
    if 'lernen' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg); E("GGEIN.lerne('garten'); 0"); ruhe(4); G, eng, zu, lang = {}, {}, {}, 0
        KARTE = "(() => { const e = document.querySelector('#ggein .ge-karte'); if (!e || e.hidden || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [e.innerText.replace(/\\s+/g, ' '), Math.min(r.left, r.top, innerWidth - r.right, innerHeight - r.bottom), !!document.querySelector('#ggbib:not(.zu)')]; })()"
        t0 = time.time(); alt = ''
        while time.time() - t0 < 240:
            k = J(KARTE)
            if k:
                nr = re.search(r'(\d) von (\d)', k[0]); nr = nr and nr.group(1); G.setdefault(nr, []).append(k[0])
                if k[1] < 0: eng[nr] = k
                lang = lang + 1 if nr in '567' and k[2] else 0 # (it goes a moment after the card has come)
                if lang > 5: zu[nr] = k[0][:90]
                if nr != alt[:1]: bild(f'13_lernen_{nr}')
                if nr == '8': break
                if nr + k[0] != alt: alt = nr + k[0]; E("(() => { const b = [...document.querySelectorAll('#ggein .ge-karte button')].find(b => /Mach du/.test(b.textContent)); if (b) b.click(); })(); 0")
            steps(3); pg.wait_for_timeout(250)
        W = [q for L in G.values() for q in L]; maus = sorted({x for q in W for x in re.findall(MAUS, q)})
        ck('the lesson leads through all its eight steps', sorted(G) == list('12345678'), str(sorted(G))); ck('… every card whole in the picture', not eng, json.dumps(eng, ensure_ascii=False)[:500]); ck('… in words for fingers', not maus and not any(re.search('Mausrad|gedrückt', q) for q in W), json.dumps(maus, ensure_ascii=False)[:500])
        ck('… and where the garden is meant the library is out of the way', not zu, json.dumps(zu, ensure_ascii=False)[:500]); E("GGEIN.halt && GGEIN.halt(); 0"); c.close()
    if 'speicher' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg); ok = bis("TEX2.on && TEX2.leicht.mb > 25 && !THREE.Cache.enabled", 60); r = J("[TEX2.on, TEX2.why, TEX2.leicht, TEX2.fails, Object.keys(THREE.Cache.files || {}).length]")
        ck('compressed pictures; what the graphics card has is let go, the files as well', ok and r[4] == 0 and r[3] == 0, json.dumps(r))
        # one of them handed over anew: a moment of its mean colour, then the picture again
        E("(() => { const T = new Set(); GAME.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) { const v = m[k]; if (v && v.isCompressedTexture && v.onUpdate && v.mipmaps.length > 3) T.add(v); } }); window.__t = [...T].find(t => GAME.R.properties.get(t).__webglTexture); window.__g = TEX2.leicht.geholt; __t.needsUpdate = true; GAME.R.initTexture(__t); })(); 0")
        a = J("[TEX2.leicht.geholt - __g, [...__t.mipmaps[0].data.slice(0, 64)]]"); ok = bis("(d => d.slice(0, 4096).some((v, i) => v !== d[i % 16]))(__t.mipmaps[0].data)", 40)
        ck('one asked for again comes back from the browser’s store', a[0] == 1 and ok and J("GAME.R.getContext().getError()") == 0, str(a)[:200]); c.close()
    ck.errors(errs)
ck.done()

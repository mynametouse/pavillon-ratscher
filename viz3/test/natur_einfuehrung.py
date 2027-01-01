# natur-einfuehrung (Falko, 25.12.2026, 21:47: „eine richtig schöne Intro und Einführung in … den ganzen Planer“; clicked: film, trying it oneself, a guided tour, hints by the way): the window
# comes at the first visit; „Garten“ is gone through here with a real mouse and real keys, „Werkstatt“ and „Genießen“ by the planner's own hands; what was tried goes away again, one's own
# draft, light and view are as before; a hint comes once; the film plays over everything and gives the keys back. Pictures: out/natur_einfuehrung/*.png
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve natur_einfuehrung
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('natur_einfuehrung')
ck = lib.Checks('natur_einfuehrung')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='schnell'); lib.garten(pg, port, '?gg&lage=echt&modus=garten&neu&einf'); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    # (f = 1: walking on – a stepped page does not read the keys, it is told)
    def steps(n=4, dt=0.05, f=0): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}, {f}); }})()")
    def raf(): E("new Promise(r => requestAnimationFrame(() => r()))")
    def lauf(js, sek=30, dt=0.05, n=3, f=0):
        """The page's own time until js is true; False when it is not after sek seconds of it."""
        t = 0
        while t < sek:
            steps(n, dt, f); raf(); t += n * dt
            if E('!!(' + js + ')'): return True
        return False
    def echt(js, sek=240):
        """As long as it really takes: what the page works out beside its clock (a hall taken apart) has its own pace on this machine."""
        t0 = time.time()
        while time.time() - t0 < sek:
            steps(2); raf()
            if E('!!(' + js + ')'): return True
            pg.wait_for_timeout(60)
        return False
    def bild(name): lib.page_shot(pg, OUT, name)
    def klick(s):
        # (the card glides to what it speaks of: a click beside it was a click into the garden – only what stands still is hit)
        b = pg.locator(s).first; r = None
        for _ in range(60):
            a, r = r, b.bounding_box()
            if a and a == r: break
            pg.wait_for_timeout(50)
        b.click(timeout=20000, force=True)
    schritt = lambda: J("GGEIN.S.L[GGEIN.S.i] && GGEIN.S.L[GGEIN.S.i].id")
    satz = lambda: E("(document.querySelector('#ge-s') || {}).textContent || ''")
    ruhe = "!GGEIN.S.flug && !document.body.dataset.ggFlug"
    mitte = lambda s: E("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }", s)
    # a place of the garden's drawing → where it is in the window
    ort = lambda x, y, z=0: E("([x, y, z]) => { GAME.shot(); const p = GGEINLEKTION.ort(x, y, z), v = new THREE.Vector3(p[0], p[2], -p[1]).project(GAME.cam), r = document.querySelector('#stage').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }", [x, y, z])
    def zieh(L, n=6):
        pg.mouse.move(*L[0]); pg.mouse.down()
        for a, z in zip(L, L[1:]):
            for i in range(1, n + 1): pg.mouse.move(a[0] + (z[0] - a[0]) * i / n, a[1] + (z[1] - a[1]) * i / n); steps(1)
        pg.mouse.up(); steps(3)
    stand = lambda: J("({ cur: GBAU.state.entw.cur, items: GBAU.state.items.map(i => [i.typ, +i.x.toFixed(2), +i.y.toFixed(2)]), belegt: GBAU.ALLE.filter(k => GBAU.draftUsed(k)), t: Math.round(CLOCK.t), e0: DN.e0, sicht: GG.ansichtNow(), wetter: WETTER.S.preset })")

    # ---- the first visit ----
    ok = False
    for _ in range(60):
        steps(4); raf(); pg.wait_for_timeout(250)
        if J("GGEIN.offen"): ok = True; break
    ck('at the first visit the introduction opens, not the news', ok and not J("GGNEU.offen"), str(J("[GGEIN.offen, GGNEU.offen, GGEIN.neuHier]")))
    if not ok: E("GGNEU.zu(); GGEIN.oeffne(); 0")
    t = E("document.querySelector('#ggeinhub').innerText"); bild('fenster')
    ck('it offers the film and the three areas, each to try and to be shown', all(w in t for w in ('Willkommen im Garten', 'Der Film', 'Garten', 'Werkstatt', 'Genießen')) and t.count('Selbst probieren') == 3 and 'Rundgang' in t and t.count('Film, 4 min') == 3, t[:200]); r = J("[...document.querySelectorAll('#ggeinhub section')].map(e => new Set([...e.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().top))).size)"); ck('its three buttons in one row each', r == [1, 1, 1], str(r))
    r = J("[...document.querySelectorAll('#ggeinhub .geh-k')].map(e => { const q = e.getBoundingClientRect(); return [q.left, q.top, innerWidth - q.right, innerHeight - q.bottom, e.scrollHeight - e.clientHeight]; })[0]"); ck('all of it fits his window, nothing has to be scrolled', min(r[:4]) >= 0 and r[4] <= 2, str(r))
    pg.keyboard.press('Escape'); steps(2); ck('Esc closes it', not J("GGEIN.offen"))
    klick('#gghebel [data-hilfe]'); steps(3); klick('#gpzeig [data-zeig="einf"]'); steps(2); ck('it is behind „?“', J("GGEIN.offen")); pg.keyboard.press('Escape'); steps(2)
    r = J("GG.funktionen ? GG.funktionen().some(f => f.id === 'einf') : null"); ck('… and in the search', r in (True, None), str(r))

    # ---- the garden, with one's own hand ----
    E("(() => { const [x, y] = LAGE.nach(3, -14); GBAU.add('laube', x, y); GG.waehle(null); return 0; })()"); steps(8); vor = stand()
    E("GGEIN.oeffne(); 0"); klick('#ggeinhub [data-geh="mach:garten"]'); lauf(ruhe, 6); steps(3)
    z = stand(); ck('what is tried lies in a draft of its own, the first step waits', z['cur'] != vor['cur'] and not z['items'] and schritt() == 'umsehen', json.dumps([z['cur'], len(z['items']), schritt()]))
    zieh([[640, 420], [860, 430]]); lauf('false', 0.4); ck('… turned: now the wheel', schritt() == 'umsehen' and 'Mausrad' in satz(), satz())
    pg.mouse.move(700, 420); [(pg.mouse.wheel(0, -240), steps(2)) for _ in range(3)]
    ck('nearer: the step is done by itself, the next one comes', lauf("GGEIN.S.L[GGEIN.S.i].id === 'bank'", 5), str(schritt())); lauf(ruhe, 4)
    for name in ('Dinge', 'Sitzen und Tische', 'Bank'):
        pg.wait_for_timeout(500); steps(1)  # (the ring glides there in the browser's own time)
        k = J("(() => { const s = GGEIN.S.L[GGEIN.S.i], z = s.ziel(GGEIN.S.c), r = z.getBoundingClientRect(), q = document.querySelector('#ggein .ge-ring').getBoundingClientRect(), c = document.querySelector('#ggein .ge-karte').getBoundingClientRect(); return { ring: Math.abs(q.left + q.width / 2 - r.left - r.width / 2), frei: c.left >= r.right || c.right <= r.left || c.top >= r.bottom || c.bottom <= r.top, p: [r.left + r.width / 2, r.top + r.height / 2] }; })()")
        ck(f'the card says „{name}“, the ring is round it, the card beside it', name in satz() and k['ring'] < 6 and k['frei'], satz() + ' ' + json.dumps(k))
        if name == 'Sitzen und Tische': bild('bank')
        pg.mouse.move(*k['p']); pg.mouse.down(); pg.mouse.up(); lauf('false', 0.4)
    p = ort(-4.6, -11.2); pg.mouse.move(p[0] - 30, p[1]); steps(2); pg.mouse.move(*p); steps(2); pg.mouse.down(); pg.mouse.up()
    ck('a click into the garden: the bench stands', lauf("GGEIN.S.L[GGEIN.S.i].id === 'schieben'", 6) and J("GBAU.state.items.length") == 1, json.dumps([schritt(), J("GBAU.state.items.length")]))
    lauf('false', 0.5); a = J("GBAU.state.items[0]"); zieh([ort(-4.6, -11.2, 0.35), ort(-6.8, -8.8, 0.35)]); lauf('false', 0.4); m = J("GBAU.state.items[0]")
    ck('dragged: it lies elsewhere, now R', abs(m['x'] - a['x']) + abs(m['y'] - a['y']) > 0.5 and 'dreht' in satz(), satz()); bild('schieben')
    pg.keyboard.press('r'); steps(2); pg.keyboard.press('r'); ck('turned: on to the path', lauf("GGEIN.S.L[GGEIN.S.i].id === 'weg'", 5), str(schritt()))
    for _ in range(4):
        if J("GG.armiert"): break
        k = J("(() => { const z = GGEIN.S.L[GGEIN.S.i].ziel(GGEIN.S.c); if (!z.getBoundingClientRect) return null; const r = z.getBoundingClientRect(); return [r.left + r.width / 2, r.top + Math.min(40, r.height / 2)]; })()")
        if k: pg.mouse.move(*k); pg.mouse.down(); pg.mouse.up(); lauf('false', 0.4)
    zieh([ort(*q) for q in J("GGEINLEKTION.WEG")], 5); ck('a path drawn with the mouse', lauf("GGEIN.S.L[GGEIN.S.i].id === 'zurueck'", 6) and J("GBAU.state.items.length") == 2, json.dumps([schritt(), J("GBAU.state.items.map(i => i.typ)")]))
    klick('#ggtop [data-gg="undo"]'); lauf('false', 0.4); s1 = satz(); klick('#ggtop [data-gg="redo"]'); ck('back, and here again', 'wieder her' in s1 and lauf("GGEIN.S.L[GGEIN.S.i].id === 'licht'", 5), s1 + ' ' + str(schritt()))
    klick('#ggtop [data-knopf="jahreszeit"]'); lauf('false', 0.4); s1 = satz(); bild('licht'); klick('#ggzeit [data-stim="abend"]'); ck('the evening light', 'Abendlicht' in s1 and lauf("GGEIN.S.L[GGEIN.S.i].id === 'hinein'", 6) and J("DN.sky(DN.jdOf(CLOCK.t)).sunEl") < 12, s1 + ' ' + str(schritt()))
    klick('#gghebel [data-v="fuss"]'); lauf("GAME.P.mode === 'walk' && !document.body.dataset.ggFlug", 8); s1 = satz(); ok = lauf("GGEIN.S.L[GGEIN.S.i].id === 'umstellen'", 8, f=1); bild('hinein')
    ck('in and a few steps', 'zu deiner Bank' in s1 and ok, s1 + ' ' + str(schritt()))
    # (V65: … and the bench is moved while one stands before it, with the free mouse: pulled a little to the side)
    BANK = "GBAU.state.items.find(i => i.typ !== 'weg-frei')"
    E("(it => { const P = GAME.P; P.yaw = P.body = Math.atan2(it.x - P.x, it.y - P.y) * 180 / Math.PI; P.pitch = -12; })(" + BANK + ")"); steps(8); raf(); s2, b0 = satz(), J(BANK)
    q = E("(it => { const v = new THREE.Vector3(it.x, (KERN.ground(it.x, it.y) || 0) + 0.4, -it.y).project(GAME.cam), r = document.querySelector('#stage').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; })(" + BANK + ")")
    pg.mouse.move(q[0] - 60, q[1] + 60); steps(2); pg.mouse.move(*q); steps(12); lib.erst_klick(pg, q); steps(3); zieh([q, [q[0] + 90, q[1] + 8]], 5); ok = lauf("GGEIN.S.L[GGEIN.S.i].id === 'ende'", 6); b1 = J(BANK)
    ck('the bench pulled to the side: all of it is done', 'dann zieh sie' in s2 and ok and abs(b1['x'] - b0['x']) + abs(b1['y'] - b0['y']) > 0.3, json.dumps([s2, schritt(), b0['x'], b0['y'], b1['x'], b1['y']], ensure_ascii=False))
    klick('#ggein [data-ge="wegraeumen"]'); lauf(ruhe, 6); steps(6); z = stand(); z['t'] = vor['t'] if abs(z['t'] - vor['t']) <= 2 else z['t']
    ck('„Wegräumen“: one’s own draft, the light, the weather and the view are as before, the exercise is gone', z == vor, json.dumps([vor, z])[:420])
    ck('the lesson is ticked, the next one is offered', J("GGEIN.offen && GGEIN.stand.fertig.garten === 1") and 'dran' in E("document.querySelectorAll('#ggeinhub section')[1].className"), json.dumps(J("GGEIN.stand")))

    # ---- being shown: the planner has a pointer of its own, the real mouse waits ----
    klick('#ggeinhub [data-geh="zeig:garten"]'); lauf(ruhe, 6); ok = lauf("GGEIN.S.tut && GGEIN.S.maus", 6); a = J("GAME.P.az"); lauf('false', 1.2); bild('zeigmir')
    r = J("({ da: !document.querySelector('#ggein .ge-maus').hidden && document.querySelector('#ggein .ge-maus').getClientRects().length > 0, az: GAME.P.az })"); ck('„Zeig mir“: its pointer is there and turns the view', ok and r['da'] and abs(r['az'] - a) > 0.5, json.dumps([a, r]))
    f = J("document.querySelector('#ggbib .gg-regale [data-fach=dinge]').getAttribute('aria-selected')"); p = mitte('#ggbib .gg-regale [data-fach="pflanzen"]') if E("!!document.querySelector('#ggbib .gg-regale [data-fach=\"pflanzen\"]')") else [178, 145]
    v = J("GAME.P.az") if J("GGEIN.S.tut") else None
    if v is not None: pg.mouse.move(700, 330); pg.mouse.down(); pg.mouse.move(400, 330); pg.mouse.up(); w = J("GAME.P.az"); ck('meanwhile the real mouse does not reach the garden', abs(w - v) < 0.01, f'{v} {w}')
    lauf("!GGEIN.S.tut", 12); lauf('false', 0.5); ck('it waits for „Weiter“', schritt() == 'umsehen' and 'Weiter' in E("document.querySelector('#ggein footer').innerText"))
    klick('#ggein [data-ge="weiter"]'); ok = lauf("GBAU.state.items.length === 1", 14); ck('… and puts the bench there itself', ok, str(schritt()))
    pg.keyboard.press('Escape'); steps(2)
    # (the card glides beside what it speaks of: on a slow machine it can have moved on under the pointer, then one presses again)
    for i in range(4):
        klick('#ggein [data-ge="zu"]'); steps(4)
        if not J("GGEIN.an"): break
        print('note: the card had moved on, pressed again', i + 1, flush=True); lauf('false', 0.6)
    z = stand(); ck('broken off: one’s own draft again', not J("GGEIN.an") and z['items'] == vor['items'] and z['belegt'] == vor['belegt'], json.dumps(z)[:200])

    # ---- all eight drafts taken: tried in one's own, and out of it again ----
    E("(() => { const cur = GBAU.state.entw.cur; let k; while ((k = GG.entwurf.neu('voll', {}))) GBAU.add('laube', ...LAGE.nach(3, -14)); GBAU.draft(cur); GG.neu(); return 0; })()"); steps(6); voll = J("GBAU.ALLE.filter(k => GBAU.draftUsed(k)).length"); a = stand()
    E("GGEIN.lerne('garten'); 0"); lauf(ruhe, 6); E("GGEIN.weiter(); 0"); lauf(ruhe, 3); E("GGEIN.vormachen(); 0"); lauf("GGEIN.S.i > 1", 20); n = J("GBAU.state.items.length"); E("GGEIN.schluss(); 0"); lauf(ruhe, 5); z = stand()
    ck('all drafts taken: it still works, and what was tried goes', voll == 8 and n == len(a['items']) + 1 and z['items'] == a['items'] and z['cur'] == a['cur'], json.dumps([voll, n, z['cur'], len(z['items'])]))
    E("for (const k of GBAU.ALLE) if (k !== GBAU.state.entw.cur) GBAU.draftClear(k); GG.neu(); 0"); steps(6)

    # ---- the workshop: chosen, furnished from above, where one watches; only lent ----
    E("GGEIN.zu(); GGEIN.lerne('werkstatt'); 0"); lauf(ruhe, 5); da = []
    for i in range(5):
        da.append(schritt()); E("GGEIN.vormachen(); 0"); echt(f"GGEIN.S.i > {i}")
        if i == 3: steps(6); bild('haken')
    # (V52: from above into the real hall, a tick, a machine moved)
    da.append(schritt()); ck('area, choice, from above, a tick and a machine moved go through', da == ['bereich', 'wahl', 'einrichten', 'haken', 'umstellen', 'zusehen'] and J("GGWB.S.id") == 'giebel', json.dumps(da)); steps(6); bild('umstellen')
    r = J("({ st: GGWB.S.st, an: GGWB.S.E.an.includes('walze'), hand: Object.keys(GGWB.merk.hand.giebel || {}), blick: GGWB.S.blick })"); ck('… the roller is ticked, the machine stands somewhere else, one still looks in from above', r['st'] == 'eigen' and r['an'] and len(r['hand']) == 1 and r['blick'] == 'oben', json.dumps(r))
    E("GGEIN.vormachen(); 0"); lauf("!GGEIN.S.tut", 10); ck('the page that shows a board being made', J("GGWB.S.schritt") == 'zusehen' and schritt() == 'zusehen'); klick('#ggein [data-ge="weiter"]'); steps(3); ck('the last word: only lent', schritt() == 'ende' and 'geliehen' in satz(), satz()[:80])
    klick('#ggein [data-ge="werkzu"]'); lauf("!GGWB.S.an", 10); lauf(ruhe, 6); steps(10); z = stand(); ck('closed: the garden is as it was', z['items'] == vor['items'] and z['cur'] == vor['cur'], json.dumps(z)[:200])

    # ---- enjoying it: the card stays where everything else is gone ----
    E("GGEIN.zu(); GGEIN.lerne('geniessen'); 0"); steps(4); klick('#ggtop [data-bereich="geniessen"]'); ok = lauf("GGEIN.S.L[GGEIN.S.i] && GGEIN.S.L[GGEIN.S.i].id === 'gehen'", 8); lauf('false', 1)
    r = J("(e => { const q = getComputedStyle(e), r = e.querySelector('.ge-karte').getBoundingClientRect(); return [q.visibility, +q.opacity, r.width > 200]; })(document.querySelector('#ggein'))"); ck('„Genießen“: the bars are gone, the card stays', ok and J("GGGENUSS.an") and r == ['visible', 1, True], json.dumps(r)); bild('geniessen')
    ok = lauf("GGEIN.S.L[GGEIN.S.i].id === 'nutzen'", 12, f=1); ck('a few steps', ok, str(schritt()))
    E("GGEIN.vormachen(); 0"); lauf("GGEIN.S.L[GGEIN.S.i].id === 'abend'", 12); lauf('false', 0.5); r = J("(e => { const q = getComputedStyle(e); return [q.visibility, +q.opacity]; })(document.querySelector('#ggein'))"); ck('… also while one sits', r == ['visible', 1], json.dumps(r))
    E("GGEIN.vormachen(); 0"); lauf("GGEIN.S.L[GGEIN.S.i].id === 'heim'", 12); E("GGEIN.vormachen(); 0"); ok = lauf("!GGEIN.S.an && !GGGENUSS.an", 12); lauf(ruhe, 6); z = stand(); z['t'] = vor['t'] if abs(z['t'] - vor['t']) <= 2 else z['t']
    ck('home again, everything as before', ok and z == vor, json.dumps([vor, z])[:420]); ck('all three are done', J("Object.keys(GGEIN.stand.fertig).length") == 3)

    # ---- the hints ----
    E("GGEIN.zu(); GG.zuFenster(); GGEIN.S.tippT = -1e9; 0"); steps(4); klick('#ggtop [data-knopf="jahreszeit"]'); ok = lauf("GGEIN.S.tippAn === 'ggzeit'", 5); t = E("document.querySelector('#ggtipp').innerText"); bild('tipp')
    r = J("(() => { const a = document.querySelector('#ggtipp').getBoundingClientRect(), b = document.querySelector('#ggzeit').getBoundingClientRect(); return a.left >= b.right || a.right <= b.left || a.top >= b.bottom || a.bottom <= b.top; })()")
    ck('a window opened for the first time: one sentence beside it', ok and 'Licht' in t and r, t[:120]); klick('#ggtop [data-knopf="jahreszeit"]'); lauf('false', 1.2); ck('it goes with its window', not J("GGEIN.S.tippAn"))
    E("GGEIN.S.tippT = -1e9; 0"); klick('#ggtop [data-knopf="jahreszeit"]'); lauf('false', 2); ck('… and does not come twice', J("GGEIN.S.tippAn") != 'ggzeit', str(J("GGEIN.S.tippAn"))); E("GG.zuFenster(); 0"); klick('#ggtop [data-knopf="jahreszeit"]') if E("document.querySelector('#ggzeit') && !document.querySelector('#ggzeit').hidden") else None; lauf('false', 1)
    E("GGEIN.S.tippT = -1e9; 0"); klick('#ggtop [data-gg="werkzeuge"]'); ok = lauf("!!GGEIN.S.tippAn", 5)
    if ok: klick('#ggtipp [data-get="aus"]'); steps(2)
    ck('„Keine Tipps mehr“ is the last word', ok and J("GGEIN.stand.aus") and not J("GGEIN.S.tippAn")); E("GG.zuFenster(); 0")

    # ---- the film ----
    E("GGEIN.oeffne(); 0"); klick('#ggeinhub [data-geh="film"]'); pg.wait_for_timeout(1500); r = J("({ an: GGEINFILM.an, src: document.querySelector('#ggfilm video').currentSrc || document.querySelector('#ggfilm video').src, h: document.querySelector('#ggfilm').getBoundingClientRect().height })")
    ck('the film lies over everything', r['an'] and 'film/garten.mp4' in r['src'] and r['h'] > 600, json.dumps(r)); E("GGEINFILM.ende(); 0"); pg.wait_for_timeout(300); t = E("document.querySelector('#ggfilm .gf-ende').innerText"); bild('film')
    ck('at its end one chooses where to begin', all(w in t for w in ('Garten planen', 'Werkstatt planen', 'Genießen')), t[:160])
    v = J("GAME.P.az"); pg.keyboard.press('Escape'); steps(2); ck('Esc: back in the window', not J("GGEINFILM.an") and J("GGEIN.offen")); pg.keyboard.press('Escape'); steps(2)

    # ---- the longer films (Falko, 26.12.2026: „Ein ausführlicher Intro Film je Bereich“): they lie beside the program on the site, here only their player is tried ----
    E("GGEIN.oeffne(); 0"); klick('#ggeinhub [data-geh="film:werkstatt"]'); pg.wait_for_timeout(1500); r = J("({ an: GGEINFILM.an, film: GGEINFILM.S.film, src: document.querySelector('#ggfilm video').src, dank: document.querySelector('#ggfilm .gf-dank').textContent, lang: document.querySelector('#ggfilm').classList.contains('lang') })")
    d = J("[...document.querySelectorAll('#ggfilm a[data-gf=datei]')].map(a => [a.getAttribute('href'), a.download])"); ck('it can be saved as a file with a name one can read', d and all(h.endswith('filme/werkstatt.mp4') and n == 'Die Werkstatt.mp4' for h, n in d), json.dumps(d, ensure_ascii=False))
    ck('an area has a film of its own', r['an'] and r['film'] == 'werkstatt' and 'filme/werkstatt.mp4' in r['src'] and r['lang'] and 'Wholesome' in r['dank'] and 'elevenlabs.io' in r['dank'], json.dumps(r))
    E("GGEINFILM.ende(); 0"); pg.wait_for_timeout(300); t = E("document.querySelector('#ggfilm .gf-ende').innerText"); ck('after it one tries it, or sees the next one', all(w in t for w in ('Selbst probieren', 'Garten planen', 'Genießen')) and 'Film: Werkstatt' not in t, t[:200])
    pg.keyboard.press('Escape'); steps(2); ck('Esc: back in the window again', not J("GGEINFILM.an") and J("GGEIN.offen")); pg.keyboard.press('Escape'); steps(2)
    # „Was ist neu?“ names them, first what the newest version brought
    E("GGNEU.zeige(); 0"); steps(3); t = E("(document.querySelector('#ggneu') || document.body).innerText"); bild('neu'); ck('„Was ist neu?“ leads to the boards, and says that there is a film', 'Bretter' in t and 'Film' in t, t[:420])  # (six cards of the newest version: gg/gg_neu.js); E("GGNEU.zu(); 0")

    # ---- a stroke that begins on a bar marks none of its words ----
    p = mitte('#ggbib'); pg.mouse.move(p[0], p[1] + 200); pg.mouse.down(); pg.mouse.move(700, 300, steps=6); pg.mouse.up(); steps(2); t = E("String(getSelection())"); ck('a stroke that begins on a bar marks none of its words', not t.strip(), t[:80])
    ck.errors([e for e in errs if '404' not in e]); ck.done()  # (the longer films are not here)

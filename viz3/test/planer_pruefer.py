# what somebody new stumbled over in the 3D garden (viz3/planer/naht_pruefer.py, laden.js; docs/planer/pruefer.md), on the invented garden on the slope: while it loads one
# sees its plan and no bar of the plain view, the welcome does not interrupt who has begun, both views from above show all of the garden and not much more, a lamp hangs on
# the wall of its own house, the hints speak of „dem Haus“ and say nothing twice, „Laufwege“ finds the ways of this garden; the first walk begins before
# the own house, „Genießen“ in the garden with what is planned before one's eyes, the menu has a short help. Then the shelf (the name of a garden opens it) and a phone, where the whole garden is seen before the catalogue.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_pruefer
import sys, os, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_pruefer'); ck = lib.Checks('planer_pruefer'); errs = []
FILM = """(() => {
  const da = e => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.opacity > 0.05; };
  const F = window.LADEFILM = { n: 0, bild: 0, alt: new Set(), saetze: 0, foto: '' };
  const t = setInterval(() => {
    const L = document.getElementById('ladebild');
    if (!document.body || !L) return;
    if (document.body.dataset.gg) return clearInterval(t);
    const i = L.querySelector('img'); F.n++;
    if (i && i.naturalWidth > 100 && i.getClientRects().length) F.bild++;
    F.saetze = Math.max(F.saetze, [...L.querySelectorAll('.lb-satz span')].filter(da).length);
    const b = getComputedStyle(L).backgroundImage; if (b !== 'none') F.foto = b.slice(0, 80);
    for (const s of ['.where', '#hudtr', '#orbithud']) if (document.querySelectorAll(s).length && [...document.querySelectorAll(s)].some(da)) F.alt.add(s);
  }, 100);
})()"""
# the border in the picture and what the panels leave free of it
RAHMEN = """() => {
  const P = SITE.garden.map(q => { const v = new THREE.Vector3(q[0], KERN.ground(q[0], q[1]), -q[1]).project(GAME.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  const l = document.querySelector('#ggbib').getBoundingClientRect().right, o = document.querySelector('#ggtop').getBoundingClientRect().bottom;
  const [x0, x1] = [Math.min(...P.map(q => q[0])), Math.max(...P.map(q => q[0]))], [y0, y1] = [Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[1]))];
  return { x: [x0 - l, innerWidth - x1].map(Math.round), y: [y0 - o, innerHeight - y1].map(Math.round), fuellt: Math.max((x1 - x0) / (innerWidth - l), (y1 - y0) / (innerHeight - o)) };
}"""
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631})
    # as a visitor sees it, who is no test; nothing leaves this machine (the test server's own policy refuses the weather service, too)
    ctx.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })"); ctx.add_init_script(FILM)
    ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); E = pg.evaluate
    pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' and not re.search('ERR_FAILED|Content Security Policy', m.text) else None)
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang', wait_until='commit')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.ANKUNFT", timeout=180000)

    # --- the first press of the pointer, before the card of the first moment (grund/pruefer/ankunft.js, planer_ankunft.py): it stays away. The welcome with its pictures never comes by itself
    # (asked at the very moment of the press: on a slow machine seconds pass between a question from here and the press itself, and the card may come in between)
    E("addEventListener('pointerdown', () => (window.DA_SCHON = ANKUNFT.offen), { once: true, capture: true })"); pg.mouse.move(700, 330); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(5000)
    offen = E("window.DA_SCHON"); ck('who has begun is not interrupted', offen is not None and (offen or not E("ANKUNFT.offen")), f'open before the press: {offen}'); ck('no window stands before the garden', not E("!!GGNEU.offen")); E("ANKUNFT.zu()")

    Z = E("[GAME.P.x - SITE.start.pos[0], GAME.P.y - SITE.start.pos[1], GAME.P.yaw - SITE.start.yaw].map(Math.abs)")
    ck('the walker waits where the first walk begins, before the own house (grund/pruefer/erster_blick.js and its unit test)', max(Z) < 0.5, json.dumps(Z))

    # --- while it loaded
    F = E("(F => ({ ...F, alt: [...F.alt] }))(LADEFILM)")
    ck('while it loads one sees the plan of the property', F['n'] > 5 and F['bild'] >= 0.6 * F['n'], json.dumps(F))
    ck('and no picture of another garden, no bar of the plain view, one sentence at a time', not F['foto'] and not F['alt'] and F['saetze'] <= 1, json.dumps(F))

    # --- both views from above
    E("GG.waehle && GG.waehle(null)"); R = E(RAHMEN)
    ck('the bird’s view shows the whole garden beside the library, and it fills the picture', min(R['x'] + R['y']) > -12 and R['fuellt'] > 0.6, json.dumps(R))
    E("document.querySelector('[data-v=plan]').click()"); pg.wait_for_function("document.body.dataset.ggv === 'plan' && !GGANSICHT.fliegt", timeout=30000); pg.wait_for_timeout(800); R = E(RAHMEN); lib.page_shot(pg, OUT, 'plan')
    ck('the plan does, too', min(R['x'] + R['y']) > -4 and R['fuellt'] > 0.7, json.dumps(R))

    # --- „Laufwege“: the ways of this garden
    W = E("(async () => { document.querySelector('#ggtop [data-gg=werkzeuge]').click(); await new Promise(r => setTimeout(r, 300)); document.querySelector('#ggpop [data-w=pfade]').click(); await new Promise(r => setTimeout(r, 1500)); return GGPFADE.wege().length; })()")
    # (a route is named after the two places it joins: the gate, the doors, a building; the terrace door is one of the house. A route that has its path already is not listed)
    N = E("[...document.querySelectorAll('[data-pf-l] span')].map(e => e.innerText.trim())")
    ORTE = E("['Tor', 'Terrassentür', ...GPLAN.site().buildings.map(b => b.name)]")
    ck('„Laufwege“ finds ways of this garden', W >= 3 and len(N) >= 1, f'{W} {N}')
    ck('and each is named after two places of this garden', all(len(T) == 2 and T[0] in ORTE and T[1] in ORTE and T[0] != T[1] for T in [n.split(' – ') for n in N]), f'{N} of {ORTE}')
    # (its window stands over the top of the picture, taller where the letters are wider: it had lain on the wall the lamp is meant for, 31.12.2026)
    # (Esc, as somebody would, until nothing is open: the line of the tool is a switch, and on a slow computer a window that was just closing was opened by it once more)
    for _ in range(20):
        if not E("GGFENSTER.offen().length"): break
        pg.keyboard.press('Escape'); pg.wait_for_timeout(900)
    ck('Esc closes what is open, one after the other', not E("GGFENSTER.offen().length"), E("JSON.stringify(GGFENSTER.offen())"))

    # --- a lamp on the wall of the own house, with the mouse
    S = E("""() => {
      window.FREEZE = true; const d = GRUNDSTUECK.bestand.find(q => q.typ === 'haus'), F = d.grundriss.map(q => BUILD[d.id].tf(q[0], q[1])), n = F.length;
      const rum = F.reduce((s, a, i) => s + a[0] * F[(i + 1) % n][1] - F[(i + 1) % n][0] * a[1], 0) > 0 ? 1 : -1;
      const K = F.map((a, i) => { const b = F[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, l, n: [rum * (b[1] - a[1]) / l, -rum * (b[0] - a[0]) / l] }; }).sort((p, q) => q.l - p.l)[0];
      const m = [(K.a[0] + K.b[0]) / 2, (K.a[1] + K.b[1]) / 2], g = KERN.ground(m[0], m[1]);
      GBAU.view('3d'); window.WAND = K; window.HAUSID = d.id;
      GAME.orbit(((Math.atan2(K.n[0], K.n[1]) * 180) / Math.PI + 360) % 360, 14, 15, [m[0], m[1], g + 1.6]); for (let i = 0; i < 4; i++) GAME.step(0.05);
      const R = GG.regale.flatMap(r => r.eintraege().map(e => ({ r, e }))).find(q => q.e.id === 'wandlaterne') || GG.regale.flatMap(r => r.eintraege().map(e => ({ r, e }))).find(q => /laterne/i.test(q.e.name) && /wand/i.test(q.e.id + q.e.name));
      return R ? [R.r.id, R.e.id, R.e.name] : null; }""")
    print('lamp:', S)
    # (what the page looks like where something does not work – on a busy machine it had been different, and nobody could see how)
    LAGE = """p => { const k = e => e ? (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).split(' ')[0]) : null, B = document.getElementById('ggbib'), r = B && B.getBoundingClientRect(), a = p && document.elementFromPoint(p[0], p[1]);
      return { bei: p && [k(a), k(a && a.closest('[id]'))], armiert: GG.armiert || null, ansicht: GG.ansichtNow(), mode: GAME.P.mode, fenster: GG.fenster || '', offen: window.GGFENSTER ? GGFENSTER.offen().map(w => w.id) : [], bib: B && [B.className, B.hidden, getComputedStyle(B).visibility, getComputedStyle(B).opacity, Math.round(r.width), Math.round(r.height)], nur: !!(window.GGNUR && GGNUR.an),
        dialoge: [...document.querySelectorAll('dialog[open], [role=dialog]')].filter(e => e.getClientRects().length).map(e => k(e) + ' ' + e.innerText.slice(0, 60)), worte: [...document.querySelectorAll('.toast, .gg-geist-w, #gghin')].filter(e => e.getClientRects().length).map(e => e.innerText.slice(0, 90)), daten: { ...document.body.dataset }, dinge: GBAU.state.items.length }; }"""
    vor = E("GBAU.state.items.length"); neu = []
    for t in (0.2, 0.5, 0.8):
        p = E("""([r, id, t]) => { const R = GG.regale.find(q => q.id === r), e = R.eintraege().find(q => q.id === id), K = WAND; if (e.klick) e.klick(); else GG.arm(e.art || R.art || 'bau', e.id); GAME.step(0.05);
          const x = K.a[0] + (K.b[0] - K.a[0]) * t, y = K.a[1] + (K.b[1] - K.a[1]) * t, v = new THREE.Vector3(x, KERN.ground(x, y) + 2, -y).project(GAME.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }""", [*S[:2], t])
        # (mouse.click sends press and release together; one after the other, a busy machine makes a long press of them)
        # (… and it hears of the pointer with its next picture only: without that wait the press came before the lamp hung under it, 31.12.2026)
        BILD = "new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(0))))"; n0 = E("GBAU.state.items.length")
        for _ in range(4):
            pg.mouse.move(p[0] - 3, p[1]); pg.mouse.move(*p); E(BILD); E("GAME.step(0.05)"); pg.mouse.click(*p); E(BILD); E("GAME.step(0.05)")
            if E("GBAU.state.items.length") > n0 or not E("!!GG.armiert"): break
            pg.wait_for_timeout(500)
            print('   again:', json.dumps(E(LAGE, p), ensure_ascii=False)[:900], flush=True)
        E("GG.arm(null)")
    if E("GBAU.state.items.length") == vor: lib.page_shot(pg, OUT, 'lampe_fehlt')
    L = E("""v => GBAU.state.items.slice(v).map(q => { const K = WAND, d = (q.x - K.a[0]) * K.n[0] + (q.y - K.a[1]) * K.n[1]; return { id: q.id, art: q.type || q.kind || q.art, ab: +d.toFixed(2) }; })""", vor)
    ck('a lamp hangs on the wall of the own house', len(L) >= 1 and all(-0.1 < q['ab'] < 0.5 for q in L), json.dumps(L))
    pg.wait_for_timeout(900); H = E("GG.hinweise().map(h => h.text)")
    ck('and nobody complains about it', not [h for h in H if 'Haus' in h or 'Hier steht heute' in h], json.dumps(H, ensure_ascii=False))

    # --- a bench in the middle of the house: said once, with the article
    E("""() => { const F = WAND, m = [(F.a[0] + F.b[0]) / 2 - F.n[0] * 2.5, (F.a[1] + F.b[1]) / 2 - F.n[1] * 2.5]; GBAU.add('gartenbank', m[0], m[1]); GAME.step(0.05); }""")
    pg.wait_for_timeout(900); H = [h for h in E("GG.hinweise().map(h => h.text)") if 'Haus' in h or 'Hier steht heute' in h]
    ck('a bench in the house: „… mit dem Haus“, once', len(H) == 1 and 'dem Haus' in H[0], json.dumps(H, ensure_ascii=False))

    # --- a poisonous plant set after the sandpit beside it: the adviser looks again, the plant's own panel says it too; when it goes, the word goes
    Z = E("""async () => { const W = () => GBAU.warnings.filter(w => w.k === 'gift').map(w => w.text), wann = async f => { for (let i = 0; i < 100 && !f(); i++) await new Promise(r => setTimeout(r, 100)); return f(); };
      const F = WAND, x = (F.a[0] + F.b[0]) / 2 + F.n[0] * 7, y = (F.a[1] + F.b[1]) / 2 + F.n[1] * 7, id = GBAU.add('sandkasten', x, y, {}); await wann(() => GBAU.warnings.some(w => w.id === id)); const vor = W();
      GPLAN.add('kirschlorbeer', x + 2.6, y, {}); await wann(() => W().length); const n = GPLAN.state.items.length - 1, da = W(); GPLAN.select(n);
      const eig = await wann(() => (document.querySelector('.gg-neben') || {}).innerText || ''); GPLAN.remove(n); await wann(() => !W().length); const weg = W(); GBAU.remove(id); return { vor, da, eig, weg }; }""")
    ck('a poisonous plant set after the sandpit: the adviser says it, the plant’s own panel too, until it is gone', not Z['vor'] and len(Z['da']) == 1 and 'Kirschlorbeer' in Z['da'][0] and 'Kirschlorbeer' in Z['eig'] and not Z['weg'], json.dumps(Z, ensure_ascii=False))

    # --- „Genießen“: not at the gate but in the garden, looking at what is planned (only the place is asked for: a headless browser floods a locked pointer with events)
    Z = E("""() => { GBAU.state.items.slice().forEach(q => GBAU.remove ? GBAU.remove(q.id) : 0); for (const [x, y] of [[-3, -17], [-1, -15], [-4, -15]]) GBAU.add('gartenbank', x, y); GAME.step(0.05);
      const q = GGGENUSS.eingang(), F = SITE.garden, zu = (Math.atan2(-3 - q.x, -15.5 - q.y) * 180) / Math.PI; let j = false;
      F.forEach((a, i) => { const b = F[(i + 1) % F.length]; if (a[1] > q.y !== b[1] > q.y && q.x < ((b[0] - a[0]) * (q.y - a[1])) / (b[1] - a[1]) + a[0]) j = !j; });
      return { drin: j, weg: Math.hypot(-3 - q.x, -15.5 - q.y), neben: Math.abs((zu - q.yaw + 900) % 360 - 180) }; }""")
    ck('„Genießen“ begins in the garden, a few steps before what is planned, looking at it', Z['drin'] and 2 < Z['weg'] < 16 and Z['neben'] < 50, json.dumps(Z))

    # --- „Genießen“ clicked while a garden is still being laid: one goes in when it stands, and not at all when something else was clicked in between
    Z = E('''async () => { const alt = Object.getOwnPropertyDescriptor(GGFERTIG, 'stand'), warte = ms => new Promise(q => setTimeout(q, ms)), W = [], lock = Element.prototype.requestPointerLock; let l = 'x';
      Element.prototype.requestPointerLock = function () {}; Object.defineProperty(GGFERTIG, 'stand', { configurable: true, get: () => ({ laeuft: l }) });
      GGGENUSS.start(); await warte(400); W.push(GGGENUSS.an); l = null; await warte(700); W.push(GGGENUSS.an); GGGENUSS.ende();
      l = 'x'; GGGENUSS.start(); document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })); l = null; await warte(700); W.push(GGGENUSS.an); GGGENUSS.ende();
      Object.defineProperty(GGFERTIG, 'stand', alt); Element.prototype.requestPointerLock = lock; return W; }''')
    ck('„Genießen“ waits for a garden still being laid', Z == [False, True, False], json.dumps(Z))

    # --- „Winter“, and no hour named: by day
    h = E("() => { GGSONNE.jahreszeit('sommer'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 17.5 * 60; GGSONNE.jahreszeit('winter'); const h = (CLOCK.t % 1440) / 60; GGSONNE.heute && GGSONNE.heute(); return h; }")
    ck('winter is shown by day', 10 <= h <= 15, str(h))

    # --- a thing of the brook's bank sprang to the brook of the other garden, a hundred kilometres off: it stands where it is put, and the shelf offers nothing that belongs to such a bank
    Z = E("""() => { const K = GG.regale.flatMap(r => r.eintraege()), v = GBAU.state.items.length; GBAU.add('ufer-bank', 3, -20); const q = GBAU.state.items[v], weit = Math.hypot(q.x - 3, q.y + 20); GBAU.remove(q.id);
      return { weit, angeboten: K.filter(e => /^(v:bach|ufer)-/.test(e.id)).map(e => e.id), kaputt: K.filter(e => /undefined|NaN/.test(e.bild || '')).map(e => e.id), ecken: K.filter(e => /^szene:(bachbank|bachspiel|insel-bach)$/.test(e.id)).length }; }""")
    ck('nothing springs out of the garden, no card without its picture; one runs past, so the corners beside it are there, but not the one round a water wheel', Z['weit'] < 0.2 and not Z['angeboten'] and not Z['kaputt'] and Z['ecken'] == 2, json.dumps(Z))

    # --- a slow machine: the picture keeps the click waiting for nine tenths of a second, it was a short one all the same
    Z = E("""async () => { window.FREEZE = false; const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0 }, c = document.querySelector('#stage canvas'), warte = ms => new Promise(q => setTimeout(q, ms));
      const P = GAME.P, v = GBAU.state.items.length; GG.ansicht('vogel', { ganz: true }); await warte(300); for (let i = 0; i < 100 && GGANSICHT.fliegt; i++) await warte(200); GG.arm('bau', 'rosenbogen'); await warte(600);
      const p = new THREE.Vector3(3, KERN.ground(3, -12), 12).project(GAME.cam); o.clientX = ((p.x + 1) / 2) * innerWidth; o.clientY = ((1 - p.y) / 2) * innerHeight;
      const lahm = () => { const t = performance.now(); while (performance.now() - t < 900); }; addEventListener('pointerdown', lahm, { once: true, capture: true });
      c.dispatchEvent(new PointerEvent('pointermove', { ...o, button: -1 })); const ab = new PointerEvent('pointerdown', { ...o, buttons: 1 }), auf = new PointerEvent('pointerup', o); c.dispatchEvent(ab); c.dispatchEvent(auf);
      await warte(500); GG.arm(null); return [GBAU.state.items.length - v, GAME.P.mode]; }""")
    ck('a click is a click, however long the machine takes to answer it', Z[0] == 1, json.dumps(Z)); E("window.FREEZE = true")  # (a whole garden seen from above, drawn without a graphics card: a click by hand waited half a minute for its picture)

    # --- the drafts' window lies on the library's cards: it goes with the next click there, and the name just typed is kept; what things cost is one price
    pg.click('#ggtop [data-gg=entwplus]')
    # (a busy machine draws the window anew between the click and the first letter, and the rest are keys of the garden then: G puts all menus away)
    for _ in range(6):
        E("window.GGNUR && GGNUR.an && GGNUR.setze(false); GG.fenster === 'entwplus' || document.querySelector('#ggtop [data-gg=entwplus]').click(); 0"); pg.click('#ggpop [data-entwname]'); pg.keyboard.press('Control+a'); pg.keyboard.type('Am Hang')
        if E("(e => e && 'entwname' in e.dataset && e.value === 'Am Hang')(document.activeElement)"): break
        print('   again:', json.dumps(E(LAGE, None), ensure_ascii=False)[:900], E("(e => e && e.outerHTML.slice(0, 120))(document.activeElement)"), flush=True); pg.wait_for_timeout(700)
    if not E("(e => !!e && e.getClientRects().length > 0)(document.querySelector('#ggbib input'))"): print('   no library:', json.dumps(E(LAGE, None), ensure_ascii=False)[:1200], flush=True); lib.page_shot(pg, OUT, 'bibliothek_fehlt')
    offen = E("GG.fenster"); pg.wait_for_selector('#ggbib input:visible', timeout=60000); r = pg.locator('#ggbib input:visible').first.bounding_box(); pg.mouse.click(r['x'] + 8, r['y'] + r['height'] / 2); pg.wait_for_timeout(400)
    Z = [offen, E("GG.fenster"), E("GBAU.draftName(GBAU.state.entw.cur)")]; ck('the drafts’ window goes with a click on the library', Z == ['entwplus', None, 'Am Hang'], json.dumps(Z))
    Z = E("document.querySelector('#ggtop [data-gg=kosten]').innerText + ' ' + document.querySelector('#ggtop [data-gg=kosten]').title"); ck('one price: nobody is asked for a forest of their own', '€' in Z and 'Holz' not in Z, Z)

    # --- the soil: three questions, and once more if one likes
    # (every step waits for what it needs, however long the machine takes to show it)
    Z = E("""async () => { const bis = async f => { for (let i = 0; i < 300; i++) { const r = f(); if (r) return r; await new Promise(q => setTimeout(q, 100)); } return null; },
      knopf = t => [...document.querySelectorAll('#ggbib button')].find(b => b.innerText.trim() === t && b.getClientRects().length), k = async (...T) => { const b = await bis(() => T.map(knopf).find(Boolean)); if (b) b.click(); return !!b; },
      sagt = async s => !!(await bis(() => ((document.querySelector('#ggbib .gp-so') || {}).innerText || '').includes(s)));
      await k('Pflanzen'); const W = [await k('Boden prüfen', 'Boden bestimmen')]; for (let i = 1; i < 4; i++) if (await sagt(`Frage ${i} von 3`)) document.querySelector('#ggbib .gp-so-a button').click();
      W.push(await sagt('Sandboden'), await k('Noch einmal prüfen'), await sagt('Frage 1 von 3')); await k('Später'); return W; }""")
    ck('the soil can be tested again', Z == [True] * 4, json.dumps(Z))

    # --- the garden is shared from the menu, too (an example that lies on no shelf is not)
    E("document.querySelector('#ggtop [data-gg=menu]').click()"); pg.wait_for_timeout(400); Z = E("[...document.querySelectorAll('#menu [data-gp-teilen]')].map(a => a.getClientRects().length)"); E("document.querySelector('#menu [data-mclose]').click()"); pg.wait_for_timeout(300)
    ck('an example that lies on no shelf offers no sharing in the menu', Z == [0], json.dumps(Z))

    # --- what is printed, for a garden with many things: nothing stands out of the sheet (the browser would shrink the whole page, and the scale with it), a metre is as long as the scale says,
    # what is there today is in the plan, equal beds are one row, and to buy there is every stuff once
    E("""() => { const L = []; for (let i = 0; i < 18; i++) L.push({ typ: 'stauden', x: -9 + (i % 6) * 3.4, y: -8 - Math.floor(i / 6) * 4, az: 0, o: { w: 2 + (i % 4) * 0.3, d: 1.4 } });
      L.push({ typ: 'laube', x: 4, y: -22, az: 180, o: {} }, { typ: 'hochbeet', x: -8, y: -23, az: 0, o: {} }, { typ: 'hochbeet', x: -5, y: -23, az: 0, o: {} }, { typ: 'platten', x: 0, y: -21, az: 0, o: {} }); GBAU.ersetze([], L); GPLAN.add('apfel-remo', 9, -10, {}); }""")
    dr = b.new_page(viewport={'width': 703, 'height': 1000}); dr.emulate_media(media='print')
    for name, js in (('massplan', 'GBAU.massplan()'), ('materialliste', 'GBAU.listSeite()'), ('gartenplan', 'GGGARTENPLAN.html({})')):
        dr.set_content(E(js)); T = dr.inner_text('body')
        Z = dr.evaluate("""() => { const s = document.querySelector('svg'), w = s && s.getBoundingClientRect().width / 96 * 25.4, b = s && s.querySelector('.sb').getBBox(), M = s && +/1 : (\\d+)/.exec(s.querySelector('.mst').textContent)[1], m = s && +/(\\d+) m/.exec([...s.querySelectorAll('.kant')].map(t => t.textContent).filter(t => / m$/.test(t)).pop())[1];
          return { breit: document.documentElement.scrollWidth, leiste: s ? (b.width / s.viewBox.baseVal.width) * w / ((m * 1000) / M) : 1, M }; }""")
        # (only for looking at: once a machine could take no picture, 31.12.2026, and the whole test broke off over it)
        try: dr.screenshot(path=os.path.join(OUT, 'druck_' + name + '.png'), full_page=True)
        except Exception as e: print('note no picture of', name, repr(e)[:120], flush=True)
        ck(f'„{name}“ fits on its sheet, to scale', Z['breit'] <= 703 and abs(Z['leiste'] - 1) < 0.005 and 'Garten am Hang' in T and not re.search(r'NaN|undefined|Ratscher|Hildburghausen', T), json.dumps(Z) + ' ' + T[:80])
        if name == 'gartenplan':
            ck('the garden plan: what is there today, equal beds in one row, everything to buy once by the shop', all(w in T for w in ('Weg', 'Eingang', 'Einkaufen, nach Händler', 'Sägewerk, Holzhandel', 'dein Bauamt')) and re.search(r'Staudenbeet\s+18\s', T) and T.count('Lärchenbohlen 4 cm\t') == 1, T[:900])
    dr.close()
    # (2.1.2027) the same on a phone: a page to read – with the shopping list one stands in the shop
    hy = b.new_page(viewport={'width': 375, 'height': 629})
    for name, js in (('massplan', 'GBAU.massplan()'), ('materialliste', 'GBAU.listSeite()')):
        hy.set_content(E(js)); hy.wait_for_timeout(200)
        r = hy.evaluate("(() => { const K = [...document.querySelectorAll('.gp-druck, .gp-zu')].map(e => e.getBoundingClientRect()), k = [...document.querySelectorAll('td, p, h1, h2, h3')].filter(e => e.innerText.trim()).map(e => parseFloat(getComputedStyle(e).fontSize)); return [document.documentElement.scrollWidth, K.map(q => [Math.round(q.left), Math.round(q.right), Math.round(q.height)]), Math.min(...k)]; })()")
        try: hy.screenshot(path=os.path.join(OUT, 'handy_' + name + '.png'), full_page=True)
        except Exception as e: print('note no picture of', name, repr(e)[:120], flush=True)
        ck(f'„{name}“ on a phone: as wide as the screen, letters one can read, two buttons one can hit', r[0] <= 375 and len(r[1]) == 2 and all(q[0] >= 0 and q[1] <= 375 and q[2] >= 44 for q in r[1]) and r[2] >= 13, json.dumps(r))
    hy.close(); E("GBAU.undo()")

    # --- the short help
    E("window.FREEZE = false; document.querySelector('#ggtop [data-gg=menu]').click()"); pg.wait_for_timeout(500)
    hilfe = E("(document.querySelector('#menu [data-go=hilfe]').click(), document.querySelector('#menu [data-page=hilfe]').innerText)")
    ck('the menu’s help begins with how one plans and what is good to know', all(w in hilfe for w in ('Schnell anfangen', 'Gespeichert?', 'Darf ich das bauen?')) and 'Einführung' not in hilfe, hilfe[:160])
    ck('no error on the way', not errs, json.dumps(errs[:5], ensure_ascii=False)); ctx.close()

    # --- the shelf: an example is a garden of one's own as soon as it is opened, and its name opens it again
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); pg.route('**/garten-*.js', lambda r: r.abort())
    pg.goto(f'http://localhost:{port}/planer/'); pg.get_by_text('Garten am Hang').first.click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); da = pg.url
    pg.goto(f'http://localhost:{port}/planer/'); pg.locator('.gp-blatt .gp-name').first.click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000)
    ck('the name of a garden on the shelf opens it', pg.url == da, pg.url)
    pg.wait_for_function("window.PLANER_TEILEN", timeout=30000); Z = pg.evaluate("(() => { const a = document.querySelector('#menu [data-gp-teilen]'), da = !a.hidden; a.click(); return da; })()"); TEILEN = 'dialog[open][aria-label*="teilen"]'; pg.wait_for_selector(TEILEN, timeout=20000)
    ck('and it is shared from the menu', Z and 'Link kopieren' in pg.inner_text(TEILEN), pg.inner_text(TEILEN)[:120]); ctx.close()  # (the program is held back here, a window of its own says so)

    # --- a phone: the garden mode by itself, no word about a mouse, every window as wide as the screen, a way out of „Genießen“ without a key
    ctx = b.new_context(viewport={'width': 390, 'height': 780}, is_mobile=True, has_touch=True); ctx.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })")
    ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
    pg = ctx.new_page(); E = pg.evaluate; pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang', wait_until='commit')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.ANKUNFT", timeout=180000); pg.wait_for_timeout(3000); lib.page_shot(pg, OUT, 'handy')
    Z = E("""() => { const P = SITE.garden.map(q => { const v = new THREE.Vector3(q[0], KERN.ground(q[0], q[1]), -q[1]).project(GAME.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
      return { zu: document.getElementById('ggbib').classList.contains('zu'), mode: GAME.P.mode, drin: P.filter(q => q[0] > -30 && q[0] < innerWidth + 30 && q[1] > 60 && q[1] < innerHeight).length / P.length }; }""")
    ck('on a phone one sees the garden first, all of it, not the catalogue', Z['zu'] and Z['mode'] == 'orbit' and Z['drin'] > 0.8, json.dumps(Z))
    # (only windows are asked about now: nothing more is drawn)
    E("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()")
    ENG = """() => { const L = [], W = innerWidth, wer = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) + ' „' + (e.innerText || '').replace(/\\s+/g, ' ').slice(0, 24) + '“';
      for (const e of document.querySelectorAll('#p-3d *')) { if (!(e instanceof HTMLElement) || e.tagName === 'CANVAS' || !e.getClientRects().length) continue; const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (c.visibility === 'hidden' || c.opacity < 0.1 || r.width < 4 || r.height < 4 || r.right < 0) continue;
        if (r.left < -1 || r.right > W + 1) { let p = e.parentElement, in_ = false; for (; p && p.id !== 'p-3d'; p = p.parentElement) { const q = p.getBoundingClientRect(); if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX) && q.left >= -1 && q.right <= W + 1) { in_ = true; break; } } if (!in_) L.push('ragt hinaus: ' + wer(e)); }
        if (!e.children.length && e.closest('header.gg-kopf') && e.scrollWidth > e.clientWidth + 2 && c.overflowX !== 'visible') L.push('abgeschnitten: ' + wer(e)); } return L.slice(0, 4); }"""
    pg.locator('#gpankunft [data-an=selbst]').tap(timeout=20000); pg.wait_for_timeout(600)
    eng, maus, zu, auf = {}, {}, {}, 0
    # (its ×: in sight, on top and as good as its word)
    KREUZ = "(() => { const k = [...document.querySelectorAll('#p-3d .gg-kopf-x, #p-3d .gg-tb-x')].find(k => k.getClientRects().length); if (!k) return null; const r = k.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, frei: k.contains(document.elementFromPoint(x, y)) }; })()"
    for id in E("Object.keys(GGORD.REITER).filter(k => !GGORD.REITER[k].ohne)"):
        E("id => GG.tue(id)", id); pg.wait_for_timeout(900); x = E(KREUZ)
        for _ in range(16):  # (the aerial photo opens its window when the camera has come to rest over the plan: on a busy computer later than the others)
            if x: break
            pg.wait_for_timeout(500); x = E(KREUZ)
        auf += bool(x)
        if L := E(ENG): eng[id] = L
        if L := re.findall(r'[^.\n]*(?:[Kk]lick|\bMaus\b|Strg)[^.\n]*', E("[...document.querySelectorAll('#p-3d > *')].filter(e => e.getClientRects().length).map(e => e.innerText).join('\\n')")): maus[id] = L[:3]
        if x and x['frei']: pg.touchscreen.tap(x['x'], x['y']); pg.wait_for_timeout(400)
        if not x or E(KREUZ): zu[id] = x; E("GG.zuFenster()")
    ck('every window of a tool fits on the phone', auf >= 18 and not eng, json.dumps([auf, eng], ensure_ascii=False)[:900])
    ck('… is closed with a tap', not zu, json.dumps(zu))
    ck('… and none of them speaks of a mouse or of keys', not maus, json.dumps(maus, ensure_ascii=False)[:900])
    pg.locator('#gghebel [data-gd=mehr]').tap(); pg.locator('#ggpop [data-bereich=geniessen]').tap(); pg.wait_for_function("GGGENUSS.an", timeout=20000); pg.wait_for_timeout(8000)
    Z = E("(() => { const k = document.getElementById('gggzurueck'), r = k.getBoundingClientRect(), o = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return [+getComputedStyle(k).opacity, k.contains(o), (r.left + r.right) / 2, (r.top + r.bottom) / 2]; })()")
    if Z[1]: pg.touchscreen.tap(*Z[2:]); pg.wait_for_timeout(1500)
    ck('„Genießen“ is left with a tap, however long one stayed', Z[0] > 0.6 and not E("GGGENUSS.an") and E("document.body.dataset.gg") == '1', json.dumps(Z))
    ck('no error on the phone', not errs, json.dumps(errs[:5], ensure_ascii=False)); ctx.close()
ck.done()

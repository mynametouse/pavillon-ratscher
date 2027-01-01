# natur-menue (docs/features/natur-menue.md; Falko, 23.12.2026: „Achte auch auf die Menüführung, dass keine Menüs im Weg sind oder im Zweifel ausgeblendet
# werden können“): every window of the garden workplace is opened with real clicks and measured, in the window of his laptop (1280 × 631) and two larger ones.
#   start      the start page: „Garten planen“ first, the draft one has begun with one click; it begins with today's garden, never with the pavilion
#   nur        „Nur der Garten“: key G, the eye, the small button, Esc – everything goes, everything comes back where it was
#   fenster    every window: nothing lies on anything else, how much of the garden is left, Esc closes it – one at a time; one window at one place
#   weg        dragging, setting, a slider: the windows step back and are there again; the properties give way to the thing
#   fuss       on foot: the library waits folded, the small plan folds, G there as well (remembered for the next visit)
#   einstieg   the first two minutes: a finished garden, a house, a bench with the mouse alone
#   schau      three ready-made gardens without the menus, by day, in the evening, in winter
#   schmal     a laptop window pulled narrow: 712 × 1182, 900 × 700, 1100 × 631
#   eig        the properties of every single thing in the library: inside the picture, no word cut off, no error
#   ding       what opens from a thing's properties: the test with snow and storm, watching, building oneself, the kit – free picture, Esc leads back
# Pictures in out/natur_menue/ (page_shot: optional on machines without a graphics card).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9231 --serve natur_menue
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('natur_menue')
ck = lib.Checks('natur_menue')
W, H = 1280, 631

# a plan as somebody left it: the draft shown last is empty, the one worked on has a name, three things and two plants
PLAN = {'v': 1, 'nid': 1, 'items': [], 'best': {}, 'entw': {'cur': 'A', 'namen': {'B': 'Abendplatz'}, 'rest': {'B': {'nid': 4, 'best': {}, 'items': [
    {'id': 1, 'typ': 'laube', 'x': 1.4, 'y': -15.6, 'az': 270, 'o': {}}, {'id': 2, 'typ': 'gartenbank', 'x': -3, 'y': -12, 'az': 270, 'o': {}},
    {'id': 3, 'typ': 'gartenbank', 'x': -6, 'y': -20, 'az': 180, 'o': {}}], 'pfl': [{'id': 'apfel', 'x': -4, 'y': -26, 'jahr': 2026}, {'id': 'apfel', 'x': 4, 'y': -26, 'jahr': 2026}]}}}}

HELF = """window.MN = {
  host: () => document.getElementById('npcpanel').parentNode,
  // everything one sees over the picture: the children of the 3D view's panel, the handles' quick bar, the guests' window
  // tief: a layer over the whole picture that holds cards of its own (watching, the test with snow) – its parts one by one
  teile: (alles, tief) => {
    const h = MN.host(), H = h.getBoundingClientRect(), o = {};
    const nimm = (e, n) => {
      const c = getComputedStyle(e), r = e.getBoundingClientRect();
      if (e.hidden || c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.03 || r.width < 3 || r.height < 3) return;
      const b = [r.left - H.left, r.top - H.top, r.right - H.left, r.bottom - H.top].map(v => Math.round(v));
      // (a layer for drawing over the whole picture, through which every click goes)
      if (!alles && c.pointerEvents === 'none' && r.width >= H.width * 0.95 && r.height >= H.height * 0.95) {
        if (tief && e.tagName !== 'svg') for (const k of e.children) nimm(k, String(k.id || (k.className && k.className.baseVal === undefined ? k.className : '')).split(' ')[0] || k.tagName);
        return;
      }
      // (a row that is only a frame for buttons that are not there)
      if (!alles && c.pointerEvents === 'none' && ![...e.children].some(k => k.getClientRects().length)) return;
      while (o[n]) n += "'";
      o[n] = b;
    };
    for (const e of h.children) if (!['SCRIPT', 'STYLE', 'CANVAS'].includes(e.tagName) && !['stage', 'loading'].includes(e.id)) nimm(e, e.id || String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).split(' ')[0] || e.tagName);
    for (const e of document.querySelectorAll('#stage .gg-griff-schnell')) nimm(e, 'schnellleiste');
    const g = document.querySelector('#stage #gggaeste'); if (g) nimm(g, 'gggaeste');
    return o;
  },
  bild: () => { const r = MN.host().getBoundingClientRect(); return [0, 0, r.width, r.height]; },
  // pairs that lie on each other, the share of the picture that is covered
  mass: tief => { const t = MN.teile(false, tief); return { auf: GGFREIN.ueberlappt(t, 3), zu: Math.round(GGFREIN.bedeckt(MN.bild(), t) * 100) / 100, t }; },
  offen: () => GGFENSTER.offen().map(w => w.id),
};"""
# the buttons of the small bar at the chosen thing that one sees
KN = "(e => e && e.getClientRects().length ? [...e.querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => b.dataset.ad) : [])(document.getElementById('ggamding'))"
# what may lie on something else: a list that drops from the bar and the „?“ (they go with the next click), the toast
DARF = {'ggpop', 'toast', 'ggzeit', 'hint', 'where'}

with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier='mittel')
    pg.set_default_timeout(120000)  # (a slow runner holds the page's frames back, above all right after the start)
    pg.add_init_script("if (!localStorage.getItem('mn-da')) { localStorage.setItem('mn-da', '1'); localStorage.setItem('pav-gbau-v1', " + json.dumps(json.dumps(PLAN)) + "); }")
    # (what a tick throws is caught by the kernel and only written to the console: it counts here as well)
    pg.add_init_script("(() => { const e = console.error; window.MNF = []; console.error = (...a) => { if (window.MNF.length < 40) window.MNF.push(a.map(q => (q && q.stack) || String(q)).join(' ').slice(0, 220)); e.apply(console, a); }; })()")
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def settle(n=5):
        steps(n); raf(); time.sleep(0.2)

    def lande():
        settle(4)
        for _ in range(60):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt) || !!document.body.dataset.ggFlug"): break
            settle(2)

    def bild(name):
        steps(3); raf(3); time.sleep(0.35); raf()
        lib.page_shot(pg, OUT, name)

    def teil(name):
        ok = not only or name in only
        if ok: print('---', name, flush=True)
        return ok

    def groesse(w, h):
        pg.set_viewport_size({'width': w, 'height': h}); raf(3); settle(6)

    def frei():
        """back to the picture without anything open: every window closed, nothing chosen, nothing in the hand"""
        E("GGNUR.setze(false); GG.arm(null); GG.waehle(null)")
        # (tools that stay on without a window: before and after, resting, measuring)
        E("GG.funktionen().forEach(f => { if (!['zonen', 'musik'].includes(f.id) && GG.werkzeugAn(f.id)) f.tu(); })")
        if E("GG.ansichtNow() === 'fuss'"): E("GG.ansicht('vogel', { ganz: true })"); lande()
        for _ in range(8):
            if not J("MN.offen()"): break
            E("GGFENSTER.esc()"); settle(2)
        settle(3)

    def oeffne(i):
        """a tool or a window: with a real click in „Werkzeuge“, or the way the search opens it (Plan & Listen, the adviser, the season …)"""
        if E(f"!!(GGORD.WERKZEUG['{i}'] || GGORD.REITER['{i}']) && !GGORD.LEISTE.has('{i}')"): lib.werkzeug(pg, i)
        else: E(f"GG.funktionen().find(f => f.id === '{i}').tu(); 0")

    def schlecht(m):
        """overlaps that are none of the allowed ones"""
        return [q for q in m['auf'] if not (set(x.rstrip("'") for x in q[:2]) & DARF)]

    try:
        # ---- the start page with a draft of one's own; the click waits until the model stands ----
        pg.goto(f'http://localhost:{port}/index.html?modus=wahl&gg=1&bauphase=0', timeout=300000, wait_until='domcontentloaded')
        pg.wait_for_function("document.getElementById('modus') && !document.getElementById('modus').hidden", timeout=300000, polling=500)
        s = J("""(() => { const m = document.getElementById('modus'), g = m.querySelector('.md-garten'); return { erste: m.querySelector('.md-tile').dataset.m, alle: m.querySelectorAll('.md-tile').length,
          karte: g ? [g.querySelector('small').textContent, g.querySelector('b').textContent, g.querySelector('em').textContent, g.dataset.entw] : null, box: g ? g.getBoundingClientRect().bottom : 0, h: innerHeight }; })()""")
        try: pg.screenshot(path=os.path.join(OUT, '00_start.png'), timeout=40000)
        except Exception as ex: print('note no picture 00_start', repr(ex)[:80])
        ck('the start page: „Garten planen“ is the first tile, and the garden one has begun stands at the top with its name and what is in it',
           s['erste'] == 'garten' and s['alle'] == 8 and s['karte'] == ['Weitermachen', 'Abendplatz', '3 Dinge und 2 Pflanzen geplant', 'B'] and s['box'] < s['h'], json.dumps(s, ensure_ascii=False))
        pg.click('#modus .md-garten', no_wait_after=True)
        pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1500000, polling=2000)
        time.sleep(3); E("window.FREEZE = true")
        for i in range(40):
            steps(3)
            if E("!!(window.GG && GG.on)"): break
            time.sleep(0.3)
        E(HELF)
        settle(8)
        pg.wait_for_function("GPLAN.ready", timeout=120000)
        lande()
        # (natur-erleben: who comes from the start page walks in by the gate first, without menus; a key ends that for somebody in a hurry. The page's clock is frozen
        # here, so the walk is put past its first moment by hand)
        if E("!!(window.GGHINEIN && GGHINEIN.S.tor)"):
            t0 = J("Object.keys(MN.teile())"); E("GGHINEIN.S.tor.t = 0.3"); pg.keyboard.press('Shift'); steps(4); time.sleep(1.3); steps(3); lande()
            ck('coming in by the gate: only the garden; a key ends it and the menus are there', not ({'ggtop', 'ggbib'} & set(t0)) and J("[document.body.dataset.ankommen || '', !!GGHINEIN.S.tor]") == ['', False] and {'ggtop', 'ggbib', 'gghebel'} <= set(J("Object.keys(MN.teile())")), json.dumps([t0, J("Object.keys(MN.teile())")]))
        a = J("({ an: GG.on, k: GBAU.state.entw.cur, n: GBAU.state.items.length, kat: GBAU.ui.kat, v: GG.ansichtNow(), phase: window.PHASE | 0, alt: ['gbau', 'gbbar', 'gplan'].filter(i => { const e = document.getElementById(i); return e && e.getClientRects().length; }), modus: document.getElementById('modus').hidden })")
        bild('01_weiter')
        ck('one click leads into it: the draft with its three things, the Vogelblick of today\'s garden (phase 0), no old window, not the pavilion',
           a == {'an': True, 'k': 'B', 'n': 3, 'kat': 'bauten', 'v': 'vogel', 'phase': 0, 'alt': [], 'modus': True}, json.dumps(a))
        E("CLOCK.setRate && CLOCK.setRate('stop')")
        # the picture for the next time
        f = J("(() => { const ok = MODGARTEN.nimm(), k = MODGARTEN.karte(); return { ok, n: k && k.bild.length, satz: k && k.satz }; })()")
        ck('the garden as one sees it is kept as a small picture for the start page', f['ok'] and 5000 < (f['n'] or 0) < 120000 and f['satz'].endswith('zuletzt heute'), json.dumps(f, ensure_ascii=False))

        if teil('nur'):
            frei()
            E("GG.waehle('bau', GBAU.state.items[0].id)"); lande(); E("GG.bibliothek.zeige('dinge')"); settle(5)
            vor = J("MN.teile()"); m0 = J("MN.mass()")
            bild('10_mit_menues')
            pg.keyboard.press('g'); settle(5); time.sleep(0.4)
            n = J("({ t: Object.keys(MN.teile()), zu: MN.mass().zu, an: GGNUR.an, griffe: [...document.querySelectorAll('#stage > *')].filter(e => e.tagName !== 'CANVAS' && getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length).map(e => e.id || e.className) })")
            bild('11_nur_der_garten')
            ck('G: only the garden is left, and two small signs at the corner', n['an'] and set(n['t']) <= {'ggnur', 'ggfoto', 'actrow'} and n['zu'] < 0.02 and n['griffe'] == [], json.dumps(n))
            # the camera above the button: this picture as a file, as large as the canvas, nothing written on it
            with pg.expect_download(timeout=90000) as dl: pg.click('#ggfoto')
            f_ = os.path.join(OUT, '17_gesichert.jpg'); dl.value.save_as(f_); roh = open(f_, 'rb').read(); g_ = J("[GAME.R.domElement.width, GAME.R.domElement.height]")
            k_ = 2
            while roh[k_] == 0xFF and not 0xC0 <= roh[k_ + 1] <= 0xC2: k_ += 2 + roh[k_ + 2] * 256 + roh[k_ + 3]
            gr = [roh[k_ + 7] * 256 + roh[k_ + 8], roh[k_ + 5] * 256 + roh[k_ + 6]]
            ck('the camera keeps the garden without menus as a picture in the downloads, named after the draft and the day', dl.value.suggested_filename.startswith('Garten-Abendplatz-20') and dl.value.suggested_filename.endswith('.jpg') and roh[:2] == b'\xff\xd8' and gr == g_ and len(roh) > 60000,
               json.dumps([dl.value.suggested_filename, gr, g_, len(roh)]))
            pg.keyboard.press('g'); settle(5); time.sleep(0.4)
            nach = J("MN.teile()")
            # (a message that stood there when it began may have gone meanwhile, as on a slow machine on 1.1.2027: it is no window)
            for q in (vor, nach): q.pop('toast', None)
            ck('G again: every window is back where it was, the same thing is chosen', nach == vor and J("GG.sel") is not None, json.dumps([vor, nach]))
            pg.click('#gghebel [data-nur]'); settle(4)
            an1 = E("GGNUR.an"); pg.mouse.move(640, 300); pg.mouse.move(660, 310)
            pg.click('#ggnur'); settle(4)
            an2 = E("GGNUR.an")
            pg.keyboard.press('g'); settle(3); pg.keyboard.press('Escape'); settle(4)
            e = J("({ an: GGNUR.an, sel: GG.sel && GG.sel.art, menu: !!HUD.open })")
            ck('the eye at the lever and the button do the same; Esc brings the menus back and does nothing else', an1 and not an2 and e == {'an': False, 'sel': 'bau', 'menu': False}, json.dumps([an1, an2, e]))
            print('with menus covered', m0['zu'], flush=True)
            # „Mehr“ in that bar brings the menus with the properties of the thing taken
            E("GG.waehle(null)"); pg.keyboard.press('g'); settle(4); E("GG.waehle('bau', GBAU.state.items[0].id)"); settle(5)
            k1 = J(KN); bild('15_leiste_am_ding'); pg.click('#ggamding [data-ad=mehr]'); settle(5); time.sleep(0.3)
            me = J("({ an: GGNUR.an, sel: GG.sel && GG.sel.id, eig: (MN.teile().ggeig || [0, 0, 0, 0]), leiste: " + KN + " })")
            ck('without the menus „Mehr“ at the thing brings its properties, and the small bar goes', 'mehr' in k1 and not me['an'] and me['sel'] == E("GBAU.state.items[0].id") and me['eig'][3] - me['eig'][1] > 200 and me['leiste'] == [], json.dumps([k1, me]))
            # the plan with a house chosen: no name of the site under or over the sign of a distance
            E("GG.waehle('bau', GBAU.state.items[0].id); GG.ansicht('plan', { ganz: true })"); lande(); settle(5); bild('16_plan_haus')
            v = J("""(() => { const r = e => e.getBoundingClientRect(), S = [...document.querySelectorAll('#topsvg .gg-masse-p rect')].map(r), T = [...document.querySelectorAll('#topsvg text.bl, #topsvg text.nb, #topsvg text.gb-lb')].map(e => [e.textContent, r(e)]);
              return { schilder: S.length, namen: T.length, auf: T.filter(([t, a]) => S.some(b => a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 3 && a.bottom > b.top + 3)).map(q => q[0]) }; })()""")
            ck('the plan with a house chosen: its distances stand free, the names of the site keep clear of them', v['schilder'] >= 2 and v['namen'] >= 3 and v['auf'] == [], json.dumps(v, ensure_ascii=False))
            # in the plan: the plan as a drawing, with its scale and its sources
            E("GG.waehle(null); GG.ansicht('plan', { ganz: true })"); lande()
            pg.keyboard.press('g'); settle(4); time.sleep(0.3); pl = J("Object.keys(MN.teile())"); bild('13_plan_nur')
            pg.keyboard.press('g'); settle(3); E("GG.ansicht('vogel', { ganz: true })"); lande(); E("GG.waehle('bau', GBAU.state.items[0].id)"); lande()
            ck('G in the plan: the drawing, its scale and the line with its sources stay, nothing else', set(pl) <= {'ggnur', 'topsvg', 'topscale', 'geoattr'} and 'geoattr' in pl, json.dumps(pl))
            # working without the menus: a click takes the thing and shows its handles, Esc lets go of it, the next Esc brings the menus with what was chosen before
            k = J("GGFENSTER.dingKasten()"); o = J("(() => { const r = MN.host().getBoundingClientRect(); return [r.left, r.top]; })()")
            pg.keyboard.press('g'); settle(4); w0 = J("({ sel: GG.sel, greif: document.body.dataset.gggreif || '' })")
            # … and the pointer resting on something is told what it is
            cx, cy = o[0] + (k[0] + k[2]) / 2, o[1] + (k[1] + k[3]) / 2
            pg.mouse.move(cx - 40, cy - 10); pg.mouse.move(cx, cy); settle(2); time.sleep(0.4); settle(4); time.sleep(0.3)
            sch = J("[GGSCHILD.was, +getComputedStyle(document.getElementById('ggschild') || document.body).opacity]"); bild('14_schild')
            bk = J("(() => { const b = GPLAN.site().buildings.find(q => q.key === 'bungalow'), c = b.foot.reduce((s, p) => [s[0] + p[0] / b.foot.length, s[1] + p[1] / b.foot.length], [0, 0]); return c; })()")
            ck('the pointer rests on a thing: a small sign says its name and size', sch[0] and 'aube' in sch[0][0] and '×' in sch[0][1] and sch[1] > 0.5, json.dumps([sch, bk], ensure_ascii=False))
            pg.mouse.click(cx, cy); settle(5); time.sleep(0.3)
            w1 = J("({ sel: GG.sel && GG.sel.art, an: GGNUR.an, griff: getComputedStyle(document.getElementById('gggriff')).visibility, t: Object.keys(MN.teile()) })"); bild('14_ohne_menues_anfassen')
            pg.keyboard.press('Escape'); settle(4); w2 = J("({ sel: GG.sel, an: GGNUR.an })")
            pg.keyboard.press('Escape'); settle(5); w3 = J("({ sel: GG.sel && GG.sel.art, an: GGNUR.an, menu: !!HUD.open })")
            ck('without the menus one can go on working: a click shows the handles, no window comes; Esc lets go, the next Esc brings the menus back',
               w0 == {'sel': None, 'greif': ''} and w1['sel'] in ('bau', 'bestand', 'pflanze') and w1['an'] and w1['griff'] == 'visible' and not ({'ggeig', 'ggbib', 'ggtop'} & set(w1['t'])) and w2 == {'sel': None, 'an': True} and w3 == {'sel': 'bau', 'an': False, 'menu': False},
               json.dumps([w0, w1, w2, w3]))
            # the properties fold to their name, and stay so for the next thing
            h0 = J("MN.teile().ggeig"); pg.click('#ggeig .gg-eh > div'); settle(4)
            h1 = J("MN.teile().ggeig"); bild('12_eigenschaften_klein')
            # … and four handles stand under the thing itself: turned with one click, taken back with one Strg+Z
            kn = J(KN); az0 = E("GBAU.state.items[0].az"); u = J("[MN.teile().ggamding, GGFENSTER.dingKasten()]")
            pg.click('#ggamding [data-ad=dreh]'); settle(4); az1 = E("GBAU.state.items[0].az"); pg.keyboard.press('Control+z'); settle(4); az2 = E("GBAU.state.items[0].az")
            ck('with the properties folded a small bar under the thing turns it, copies it, takes it away', kn == ['dreh', 'kopie', 'weg', 'mehr'] and abs(((az1 - az0) % 360) - 15) < 1.1 and az2 == az0 and u[0] and u[1] and (u[0][1] >= u[1][3] or u[0][3] <= u[1][1]), json.dumps([kn, az0, az1, az2, u]))
            E("GG.waehle('bau', GBAU.state.items[1].id)"); lande()
            h2 = J("MN.teile().ggeig"); pg.click('#ggeig .gg-eh > div'); settle(4); h3 = J("MN.teile().ggeig")
            ck('a click on the name folds the properties to one line, the thing stays chosen; the next thing\'s are folded as well, until another click',
               h0[3] - h0[1] > 200 and h1[3] - h1[1] < 80 and h2[3] - h2[1] < 80 and h3[3] - h3[1] > 150 and J("GG.sel.id") == E("GBAU.state.items[1].id"), json.dumps([h0, h1, h2, h3]))

        if teil('fenster'):
            frei()
            ruhe = J("MN.mass()")
            print('at rest covered', ruhe['zu'], json.dumps(ruhe['auf']), flush=True)
            ck('at rest nothing lies on anything else', not schlecht(ruhe), json.dumps(schlecht(ruhe)))
            # what the measuring costs, six times a second: the layout made dirty before each time, as labels and signs do
            ms = J("(() => { const e = GG.el.hin, f = t0 => (performance.now() - t0) / 200; let t = performance.now(); for (let i = 0; i < 200; i++) GGFENSTER.ordne(); const a = f(t); t = performance.now(); for (let i = 0; i < 200; i++) { e.style.paddingRight = 12 + (i % 2) + 'px'; GGFENSTER.ordne(); } const b = f(t); e.style.paddingRight = ''; return [a, b].map(v => +v.toFixed(3)); })()")
            ck('looking after the windows costs less than a millisecond a time', ms[1] < 1, json.dumps(ms))
            werk = J("GG.funktionen().map(w => ({ id: w.id, art: w.art, wo: w.wo || null, name: w.name }))")
            print('tools', json.dumps([w['id'] for w in werk]), flush=True)
            tafel, rot, escrot, ohne = [], [], [], []
            for w in werk:
                frei()
                if w['id'] in ('messen', 'zonen', 'musik', 'rundgang', 'geniessen'):  # (no window: a tool in the picture, a sound, a film and a walk that have the page to themselves – natur_erleben:rundgang, natur_geniessen)
                    continue
                try:
                    vorher = J("MN.offen()")
                    oeffne(w['id']); settle(8); lande()
                except Exception as ex:
                    rot.append([w['id'], 'does not open', repr(ex)[:80]]); continue
                auf = [i for i in J("MN.offen()") if i not in vorher]
                ganz = E("!!(document.body.dataset.ggschau || document.body.dataset.ggtb || document.body.dataset.ruhe || document.body.dataset.ggselbst)") or bool({'ggneu', 'ggeinhub', 'gghandy'} & set(auf))  # (V46: the introduction has the page to itself, like „Was ist neu?“; V60: the way onto the phone too)
                m = J("MN.mass()")
                bild('2_' + w['id'])
                tafel.append([w['id'], auf, m['zu']])
                if schlecht(m) and not ganz: rot.append([w['id'], schlecht(m)])
                if w['id'] == 'hinweise':
                    hz = J("[GG.hinweisGruppen().length, [...document.querySelectorAll('#ggpop .gg-hl li')].filter(e => e.getClientRects().length && e.offsetHeight > 12).length]")
                    ck('the adviser\'s window shows as many lines as the bar says there are', hz[0] >= 1 and hz[0] == hz[1], json.dumps(hz))
                if m['zu'] > 0.62 and not ganz and 'ggneu' not in auf: rot.append([w['id'], 'covers', m['zu']])
                # Esc: as often as it takes to close what was opened (a window may have a step of its own first), never the menu of the game
                n = 0
                while n < 4 and (set(J("MN.offen()")) & set(auf) or E("!!(document.body.dataset.ggschau || document.body.dataset.ggtb || document.body.dataset.ruhe)")):
                    pg.keyboard.press('Escape'); n += 1; settle(4); lande()
                z = J("({ offen: MN.offen(), menu: !!HUD.open, ganz: !!(document.body.dataset.ggschau || document.body.dataset.ggtb || document.body.dataset.ruhe) })")
                if z['offen'] or z['menu'] or z['ganz'] or (auf and n > 2): escrot.append([w['id'], auf, n, z])
                if z['menu']: E("HUD.setMenu(false)")
                if not auf and not ganz: ohne.append(w['id'])
            for t in tafel: print('window', json.dumps(t, ensure_ascii=False), flush=True)
            ck('every window opens without lying on another, and leaves at least two fifths of the picture to the garden', not rot, json.dumps(rot, ensure_ascii=False)[:900])
            ck('Esc closes every one of them and never opens the game\'s menu', not escrot, json.dumps(escrot, ensure_ascii=False)[:900])
            print('tools without a window', json.dumps(ohne), flush=True)

            # two windows at one place, windows at different places, a list of the bar
            frei()
            lib.werkzeug(pg, 'projekte'); settle(5); eins = J("MN.offen()")
            lib.werkzeug(pg, 'versorgung'); settle(5); zwei = J("MN.offen()")
            # (v26-praxis: „Projekte“ stands at the left now, beside its neighbour „Dieses Wochenende“)
            ck('one place holds one window: „Versorgung“ takes the place of „Projekte“', eins == ['ggproj'] and zwei == ['ggvs'], json.dumps([eins, zwei]))
            frei(); lib.werkzeug(pg, 'gaeste'); settle(5)
            # something chosen while a window of a tool is open (lead, 23.12.2026): of the properties only the name, the window under it
            E("GG.waehle('bau', GBAU.state.items[0].id)"); lande(); settle(4)
            m = J("MN.mass()"); bild('30_gaeste_eigenschaften'); e_, g_ = m['t'].get('ggeig'), m['t'].get('gggaeste')
            ck('a window at the right and something chosen: of the properties only their name, the window under it, nothing lies on anything',
               e_ and g_ and e_[3] - e_[1] < 100 and g_[1] >= e_[3] and not schlecht(m) and m['zu'] < 0.6, json.dumps([e_, g_, schlecht(m), m['zu']]))
            pg.click('#ggeig .gg-eh > div'); settle(6)
            m = J("({ offen: MN.offen(), eig: MN.teile().ggeig })")
            ck('a click on that name brings the properties back, the window goes', m['offen'] == [] and m['eig'][3] - m['eig'][1] > 200, json.dumps(m))
            # a tool that needs little room opens: the properties are folded as well, until the next thing is chosen
            lib.werkzeug(pg, 'sonne'); settle(6); a_ = J("MN.teile().ggeig"); E("GG.waehle('bau', GBAU.state.items[1].id)"); lande(); settle(4); b__ = J("MN.teile().ggeig")
            ck('a tool opens: only the name of what is chosen stays; the next thing chosen shows its properties again', a_[3] - a_[1] < 100 and b__[3] - b__[1] > 150, json.dumps([a_, b__]))
            frei()
            pg.click('#ggtop [data-gg=listen]'); settle(6); m = J("({ ...MN.mass(), bib: GG.bibliothek.offen })")
            ck('beside a wide window the library folds by itself, nothing lies on anything', not m['bib'] and not schlecht(m), json.dumps([m['bib'], schlecht(m), m['zu']]))
            frei()
            ck('… and is there again when it is closed', E("GG.bibliothek.offen"), '')
            pg.click('#ggtop [data-gg=listen]'); settle(5); lib.werkzeug(pg, 'bluete'); settle(5)
            R = [J("MN.offen()")]
            for _ in range(3): pg.keyboard.press('Escape'); settle(4); R.append(J("MN.offen()"))
            ck('Esc closes one window at a time, the one opened last first', [len(r) for r in R] in ([2, 1, 0, 0], [1, 0, 0, 0]) and not (len(R[0]) == 2 and R[1] != R[0][:1]), json.dumps(R))
            E("HUD.setMenu(false)")

            # two windows at once, one at the top and one at a side: they stand beside each other
            rot, paare = [], 0
            for o_ in ('sonne', 'pfade', 'jahre', 'luftbild'):
                for s_ in ('versorgung', 'pflege', 'gaeste', 'projekte', 'listen'):
                    frei()
                    for i_ in (o_, s_): E(f"GG.funktionen().find(f => f.id === '{i_}').tu(); 0"); settle(5); lande()
                    settle(4); time.sleep(0.2); m = J("({ ...MN.mass(), offen: MN.offen() })"); paare += len(m['offen']) == 2
                    if schlecht(m): rot.append([o_, s_, schlecht(m)])
                    if (o_, s_) in (('luftbild', 'gaeste'), ('sonne', 'versorgung')): bild(f'32_{o_}_{s_}')
            frei(); E("GG.ansicht('vogel', { ganz: true })"); lande()
            ck('a window at the top and one at a side stand beside each other', not rot and paare >= 16, json.dumps([paare, rot])[:900])
            # the plan with the whole garden slides beside the window and back; one moved by hand stays where it is
            GR = """(() => { const P = GAME.P, st = document.getElementById('stage'), H = st.clientHeight, W = st.clientWidth, m = P.th / H, h = MN.host().getBoundingClientRect(), r = st.getBoundingClientRect(), o = [r.left - h.left, r.top - h.top];
              const L = GPLAN.site().boundary.map(q => SITEPLAN.topBild(q[0] - P.tx, q[1] - P.ty)).map(q => [o[0] + W / 2 + q[0] / m, o[1] + H / 2 - q[1] / m]), X = L.map(q => q[0]), Y = L.map(q => q[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)].map(Math.round); })()"""
            frei(); E("GG.ansicht('plan', { ganz: true })"); lande(); settle(6); r0 = J(GR)
            pg.click('#ggtop [data-gg=listen]'); settle(12); time.sleep(0.3); settle(8); r1 = J(GR); k1 = J("MN.teile()"); bild('31_plan_neben_listen')
            pg.keyboard.press('Escape'); settle(12); time.sleep(0.3); settle(8); r2 = J(GR)
            ck('the plan with the whole garden slides beside „Plan & Listen“, and back when it closes', r1[2] <= k1['ggpop'][0] and r1[0] >= 12 and r1[2] < r0[2] - 60 and r2 == r0, json.dumps([r0, r1, k1.get('ggpop'), r2]))
            E("GAME.P.th = 40; GAME.P.tx += 6"); settle(3); r3 = J(GR); pg.click('#ggtop [data-gg=listen]'); settle(12); r4 = J(GR); pg.keyboard.press('Escape'); settle(6)
            pg.click('#ggbib [data-bib=zu]'); settle(8); r5 = J(GR); pg.click('#ggbib [data-bib=auf]'); settle(6)
            ck('… a plan that was zoomed or moved by hand stays as it is, also when the library folds', r3 == r4 == r5, json.dumps([r3, r4, r5]))
            E("GG.ansicht('vogel', { ganz: true })"); lande()

            # the same windows on larger screens: only measured
            for (w, h) in ((1536, 730), (1920, 950)):
                groesse(w, h); rot = []
                for q in werk:
                    if q['id'] in ('messen', 'zonen', 'musik', 'rundgang', 'geniessen', 'tagebuch', 'verweilen', 'neu', 'handylink', 'einf', 'schau', 'selbst'): continue
                    frei()
                    try: oeffne(q['id']); settle(5); lande()  # (the aerial photo flies to the plan first and opens there)
                    except Exception as ex: rot.append([q['id'], repr(ex)[:60]]); continue
                    m = J("MN.mass()")
                    if schlecht(m): rot.append([q['id'], schlecht(m)])
                frei(); E("GG.waehle('bau', GBAU.state.items[0].id)"); lande(); bild(f'40_{w}')
                ck(f'the same windows at {w} x {h}: nothing lies on anything else', not rot, json.dumps(rot)[:700])
            groesse(W, H)

        if teil('weg'):
            frei()
            iid = E("GBAU.state.items[1].id")
            E(f"GG.waehle('bau', {iid})"); lande()
            E(f"GG.ansicht('vogel', {{ x: GBAU.state.items[1].x, y: GBAU.state.items[1].y, r: 16, fokus: null }})"); lande()
            k = J("GGFENSTER.dingKasten()"); o = J("(() => { const r = MN.host().getBoundingClientRect(); return [r.left, r.top]; })()")
            x, y = o[0] + (k[0] + k[2]) / 2, o[1] + (k[1] + k[3]) / 2
            t0 = J("Object.keys(MN.teile())")
            pg.mouse.move(x, y); settle(3); pg.mouse.down(); pg.mouse.move(x + 14, y + 4, steps=3); settle(2); pg.mouse.move(x + 60, y + 14, steps=5); settle(2); time.sleep(0.35)
            z = J("({ weg: GGNUR.weg, t: Object.keys(MN.teile()) })"); bild('50_ziehen')
            zo = [J("GGZONEN.zustand()")]
            pg.mouse.up(); settle(3); time.sleep(0.4)
            n = J("({ weg: GGNUR.weg, t: Object.keys(MN.teile()) })")
            for _ in range(12): steps(1); time.sleep(0.15)
            zo.append(J("GGZONEN.zustand()"))
            E("GBAU.setOpt(GG.sel.id, 'farbe', 'rot')"); steps(4); zo.append(J("GGZONEN.zustand()"))
            # (in one go: the ground shows for half a second – a slow runner needs longer for the way back and forth)
            zo.append(J("(() => { GBAU.setOpt(GG.sel.id, 'az', GBAU.state.items[1].az + 15); GAME.step(0.05); const z = GGZONEN.zustand(); z.sichtbar = z.sichtbar || z.blasst; return z; })()"))
            for _ in range(12): steps(1); time.sleep(0.15)
            zo.append(J("GGZONEN.zustand()"))
            ck('the ground takes its colours while a thing is dragged, and a moment when it is turned; then they fade with the legend – none for another colour, none for a thing merely chosen',
               [z_['sichtbar'] for z_ in zo] == [True, False, False, True, False] and not zo[1]['netz'] and not zo[1]['legende'] and not zo[4]['netz'] and not zo[0]['an'], json.dumps([[z_['sichtbar'], z_['grund'], z_['netz'], z_['legende'], z_['blasst']] for z_ in zo]))
            ck('while a thing is dragged the library and the properties are gone, and there again when it is let go',
               z['weg'] == 'zieht' and not ({'ggbib', 'ggeig'} & set(z['t'])) and n['weg'] == '' and {'ggbib', 'ggeig'} <= set(n['t']), json.dumps([t0, z, n]))
            for _ in range(3): pg.keyboard.press('Control+z'); settle(2)
            # turning the view is no work on a thing: the windows stay
            frei()
            pg.mouse.move(700, 180); settle(1); pg.mouse.down(); pg.mouse.move(760, 190, steps=4); settle(2); pg.mouse.move(800, 200, steps=4); settle(2)
            d = J("({ weg: GGNUR.weg, bib: +getComputedStyle(document.getElementById('ggbib')).opacity })"); pg.mouse.up(); settle(2)
            ck('turning the view leaves them where they are', d['weg'] == '' and d['bib'] > 0.9, json.dumps(d))
            # something in the hand
            E("GG.arm('bau', 'gartenbank')"); settle(3)
            pg.mouse.move(690, 330); pg.mouse.move(700, 340); settle(3); time.sleep(0.4)
            a1 = J("({ weg: GGNUR.weg, bib: +getComputedStyle(document.getElementById('ggbib')).opacity })"); bild('51_setzen')
            q = J("(() => { const r = document.getElementById('ggbib').getBoundingClientRect(); return [r.left + 60, r.top + 200]; })()")
            pg.mouse.move(q[0], q[1]); pg.mouse.move(q[0] + 4, q[1] + 3); settle(3); time.sleep(0.4)
            a2 = J("({ weg: GGNUR.weg, bib: +getComputedStyle(document.getElementById('ggbib')).opacity })")
            E("GG.arm(null)"); settle(3)
            ck('something in the hand: the library is a breath of itself over the garden and there again when the pointer comes back', a1['weg'] == 'setzt' and a1['bib'] < 0.3 and a2['weg'] == '' and a2['bib'] > 0.9, json.dumps([a1, a2]))
            # the thing lies where the properties would stand: they change to the other side, and come back with the next thing
            frei()
            E("(() => { const i = GBAU.state.items[1]; GG.ansicht('vogel', { x: i.x, y: i.y, r: 14, fokus: null }); })()"); lande()
            # (the camera's target a few metres beside the thing, so that it stands near the right edge)
            links = J("""(() => { const i = GBAU.state.items[1], t0 = GAME.P.tgt.slice(); let gut = null;
              GG.waehle('bau', i.id);
              for (let m = 5; m < 15 && !gut; m += 1) for (let g = 0; g < 360 && !gut; g += 10) { GAME.P.tgt = [i.x + Math.cos(g * Math.PI / 180) * m, i.y + Math.sin(g * Math.PI / 180) * m, t0[2]]; GAME.step(0.001);
                const k = GGFENSTER.dingKasten(), b = MN.bild(); if (k && k[0] > b[2] - 320 && k[2] < b[2] - 6 && k[1] > 80 && k[3] < 430) gut = [m, g, k]; }
              GG.waehle(null); return gut; })()""")
            settle(3); E("GG.waehle('bau', GBAU.state.items[1].id)"); settle(8); time.sleep(0.2); settle(6)
            s1 = J("({ seite: GGFENSTER.seite, k: GGFENSTER.dingKasten(), eig: MN.teile().ggeig })"); bild('52_weicht')
            E("GG.ansicht('vogel', { ganz: true })"); lande(); E("GG.waehle('bau', GBAU.state.items[0].id)"); lande(); settle(6)
            s2 = J("({ seite: GGFENSTER.seite, k: GGFENSTER.dingKasten() })")
            if links: ck('the properties give way to the thing they belong to; the next thing\'s stand at the right again, where they always are', s1['seite'] == 'links' and s1['eig'] and s1['eig'][2] < s1['k'][0] and s2['seite'] == 'rechts' and s2['k'][2] < W - 330, json.dumps([links, s1, s2]))
            else: print('note: no camera found with the thing under the properties', json.dumps(s1), flush=True)

        if teil('fuss'):
            frei()
            E("GG.ansicht('fuss', { x: -3, y: -9, yaw: 180, fokus: null })"); lande(); settle(6)
            m = J("({ ...MN.mass(), bib: GG.bibliothek.offen })"); bild('60_fuss')
            ck('on foot the library waits folded, and nothing lies on anything', not m['bib'] and not schlecht(m) and m['zu'] < 0.3, json.dumps([m['bib'], schlecht(m), m['zu']]))
            # the mouse caught by the picture (as in the browser after a click into it): nothing can be clicked, the menus fade, and are there again when it is free
            E("Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => document.querySelector('#stage canvas') })")
            steps(4); time.sleep(2.7); steps(4); time.sleep(0.8); steps(2)
            f1 = J("({ g: document.body.dataset.gggeht, t: Object.keys(MN.teile()) })"); bild('62_fuss_maus_gefangen')
            E("delete document.pointerLockElement"); steps(4); time.sleep(0.8); f2 = J("({ g: document.body.dataset.gggeht, t: Object.keys(MN.teile()) })")
            ck('on foot with the mouse caught the menus fade, and come back with the free mouse', f1['g'] == '1' and not ({'ggtop', 'gghebel', 'ggbib', 'gg-ansicht-mini'} & set(f1['t'])) and f2['g'] == '' and {'ggtop', 'gghebel'} <= set(f2['t']), json.dumps([f1, f2]))
            pg.click('.gg-ansicht-m-zu'); settle(3)
            kl = J("(() => { const r = document.getElementById('gg-ansicht-mini').getBoundingClientRect(); return [r.width, r.height, GG.falt.offen('fuss:plan', true)]; })()")
            pg.click('.gg-ansicht-m-zu'); settle(3)
            ck('the small plan folds to one line and is remembered', kl[1] < 40 and kl[2] is False, json.dumps(kl))
            pg.keyboard.press('g'); settle(4); time.sleep(0.4)
            g = J("({ t: Object.keys(MN.teile()), key: SAVE.get('pav-gg-nur-v1') })"); bild('61_fuss_nur')
            ck('G on foot: only the garden and what one can do here; kept for the next visit', set(g['t']) <= {'ggnur', 'ggfoto', 'actrow'} and g['key'] == {'v': 1, 'fuss': True}, json.dumps(g))
            pg.keyboard.press('Tab'); lande()
            ck('back in the plan the menus are there (planning remembers for itself)', not E("GGNUR.an") and 'ggtop' in J("MN.teile()"), '')
            E("GG.ansicht('fuss')"); lande()
            pg.keyboard.press('g'); settle(3)
            ck('G on foot again: the menus, remembered', J("SAVE.get('pav-gg-nur-v1')") == {'v': 1, 'fuss': False} and not E("GGNUR.an"), '')
            # from the Vogelblick without menus one walks into the garden without menus
            E("GG.ansicht('vogel', { ganz: true })"); lande(); pg.keyboard.press('g'); settle(3)
            E("GG.ansicht('fuss')"); lande(); settle(3)
            ck('whoever walks off from the garden without menus keeps it so', E("GGNUR.an") and J("SAVE.get('pav-gg-nur-v1')") == {'v': 1, 'fuss': False}, '')
            pg.keyboard.press('g'); settle(3)
            pg.keyboard.press('b'); settle(3); auf = E("GG.bibliothek.offen")
            pg.keyboard.press('Escape'); settle(2)
            ck('B opens the library on foot', auf, '')
            E("GG.ansicht('vogel', { ganz: true })"); lande()

        if teil('einstieg'):
            # somebody who has never seen it: a finished garden, a house, a bench, the walk – with the mouse alone, every step where one looks for it
            frei(); klicks = 0
            E("GGNEU.zeige()"); settle(4)
            # (this browser has planned before, so what is new comes first; what somebody new sees is one click further)
            if E("document.querySelector('#ggneu-t').textContent") == 'Was ist neu?': pg.click('#ggneu [data-neu="w"]'); settle(3)
            bild('90_willkommen')
            pg.click('#ggneu [data-neu="0"]'); klicks += 1; settle(4)
            g0 = J("[GG.bibliothek.fachId, document.querySelectorAll('#ggbib .gg-card').length]")
            pg.click('#ggbib .gg-card >> nth=0'); klicks += 1
            lib.until(pg, "ENTEIN.stand.gezeigt && !ENTEIN.stand.wird && !GB3D.steigt()", 200); settle(8); lande(); bild('91_garten')
            n1 = E("GBAU.state.items.length")
            ck('two clicks to a finished garden', n1 > 25, json.dumps([g0, n1]))
            # a draft of one's own for the house and the bench
            E("GBAU.draft(GBAU.ALLE.find(k => !GBAU.draftUsed(k)))"); settle(5); E("GG.ansicht('vogel', { ganz: true })"); lande()
            def setze(fach, gruppe, wort):
                k = 0
                lib.regal(pg, fach, gruppe); k += 2; settle(3)
                pg.click(f'#ggbib h5[data-gruppe="{gruppe}"] + .gg-grid .gg-card:has(b:text-is("{wort}")) >> nth=0'); k += 1; settle(3)
                p = J("""(() => { const a = GG.armiert, L = []; if (!a) return null; const r = document.querySelector('#stage canvas').getBoundingClientRect(), b = document.getElementById('ggbib').getBoundingClientRect();
                  for (let x = b.right + 60; x < r.right - 60; x += 40) for (let y = r.top + 130; y < r.bottom - 150; y += 34) L.push([x, y]); return L; })()""")
                n0 = E("GBAU.state.items.length")
                for q in p or []:
                    pg.mouse.move(q[0], q[1]); steps(2)
                    if E("GGGEIST.S.an && GGGEIST.S.lv === 0"):  # (0: it may stand here, the outline is green)
                        pg.mouse.click(q[0], q[1]); k += 1; settle(4); break
                E("GG.arm(null)"); settle(2)
                return k, E("GBAU.state.items.length") - n0
            h = setze('bauten', 'Häuser', 'Gartenlaube'); b_ = setze('dinge', 'Sitzen und Tische', 'Bank')
            bild('92_haus_und_bank')
            ck('four clicks each for a house and a bench, set where the preview is green', h[1] == 1 and b_[1] >= 1 and h[0] <= 4 and b_[0] <= 4, json.dumps([h, b_]))
            r = J("GG.funktionen().filter(f => /rundgang|verweilen/.test(f.id)).map(f => f.id)")
            print('walks at hand', json.dumps(r), 'clicks', klicks + h[0] + b_[0], flush=True)

        if teil('schau'):
            # what one sees without the menus: three of the ready-made gardens, by day, in the evening, in winter – and with them nothing lies on anything
            frei()
            ids = J('GGFERTIG.liste.map(g => g.id)')
            for (i, gid) in enumerate((ids[0], ids[len(ids) // 2], ids[-1])):
                E("GGSTIMMUNG.zurueck && GGSTIMMUNG.zurueck(); GGSONNE.jahreszeit('sommer'); 0"); settle(3)
                E(f"GGFERTIG.zeige('{gid}').then(() => 1)"); lib.until(pg, "!GGFERTIG.stand.laeuft", 120); settle(8); lande()
                m = J("MN.mass()"); bild(f'80_{gid}')
                ck(f'{gid} on the plot: nothing lies on anything', not schlecht(m), json.dumps([schlecht(m), m['zu']]))
                if i == 1: E("GGSTIMMUNG.waehle('abend'); 0")
                if i == 2: E("GGSONNE.jahreszeit('winter'); 0")
                settle(12); lib.settle_light(pg); E("GG.ansicht('vogel', { ganz: true })"); lande()
                pg.keyboard.press('g'); settle(6); time.sleep(0.4); bild(f'81_{gid}_nur')
                pg.keyboard.press('g'); settle(4)
            E("GGSTIMMUNG.zurueck && GGSTIMMUNG.zurueck(); GGSONNE.jahreszeit('sommer'); 0"); settle(4)

        if teil('eig'):
            # every type of the catalogue set once in an empty draft and chosen: its properties stand inside the picture beside the lever, nothing in them is cut off at
            # the side; how many of them have to be scrolled is only told
            frei(); E("GBAU.draft(GBAU.ALLE.find(k => !GBAU.draftUsed(k)))"); settle(5); E("GG.ansicht('vogel', { ganz: true })"); lande()
            BILD = ('teich', 'weg-frei', 'hochbeet', 'vs-modul', 'vs-brunnen', 'vs-maeher', 'pf-beetroboter', 'ws-bandsaege', 'fert-fraese', 'baumhaus', 'jurte', 'teehaus')
            alle = J("GBKAT.TYPEN.map(T => ({ id: T.id, g: T.gruppe || '' }))"); rot, roll, fehlt = [], [], []
            for T in alle:
                i = E(f"(() => {{ try {{ const i = GBAU.add('{T['id']}', -3, -14, {{}}); if (i) GG.waehle('bau', i); return i; }} catch (e) {{ return String(e.stack || e).slice(0, 160); }} }})()")
                if isinstance(i, str): rot.append([T['id'], 'error', i]); E("GBAU.clear && GBAU.clear()"); continue
                if not i: fehlt.append(T['id']); continue
                steps(2); raf(2); steps(1)
                m = J("""(() => { const e = document.getElementById('ggeig'), b = MN.teile().ggeig; if (!b) return null;
                  // (what lies in a fold that is closed has a box as well, squeezed into half the width: not to be seen. All folds are opened once and looked at likewise)
                  const R = e.getBoundingClientRect(), aus = () => [...e.querySelectorAll('button, b, small, span, p, em')].filter(q => { if (q.checkVisibility && !q.checkVisibility()) return false; const r = q.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (r.right > R.right + 1 || r.left < R.left - 1); }),
                    hin = aus(), zu = [...e.querySelectorAll('details:not([open])')]; for (const d of zu) d.setAttribute('open', ''); for (const q of aus()) if (!hin.includes(q)) hin.push(q); for (const d of zu) d.removeAttribute('open');
                  let S = e; for (const q of e.querySelectorAll('*')) if (q.scrollHeight > q.clientHeight + 3 && /auto|scroll/.test(getComputedStyle(q).overflowY)) { S = q; break; }
                  return { b, roll: S.scrollHeight - S.clientHeight, aus: hin.slice(0, 2).map(q => q.textContent.trim().slice(0, 40)), name: (e.querySelector('.gg-eh') || e).textContent.trim().slice(0, 60) }; })()""")
                if not m: rot.append([T['id'], 'no properties'])
                else:
                    if m['b'][3] > H - 10 or m['b'][1] < 60 or m['b'][2] > W: rot.append([T['id'], m['b']])
                    if m['aus']: rot.append([T['id'], 'cut off', m['aus']])
                    if m['roll'] > 3: roll.append([m['roll'], T['id'], T['g']])
                if T['id'] in BILD: lande(); bild('97_' + T['id'])
                E(f"GG.waehle(null); GBAU.remove({i})")
            roll.sort(reverse=True)
            print('properties to scroll', len(roll), 'of', len(alle), json.dumps(roll[:60], ensure_ascii=False), flush=True); print('not set', json.dumps(fehlt), flush=True)
            ck('the properties of every thing in the library stand inside the picture, no word in them is cut off', not rot, json.dumps(rot, ensure_ascii=False)[:1200])
            E("GBAU.draft('B')"); settle(5)  # (back to the draft with its three things, for what comes after)

        if teil('ding'):
            # what opens from the properties takes the picture for itself: nothing lies on anything, G does nothing meanwhile, one Esc leads back to where one was
            frei()
            E("GG.waehle('bau', GBAU.state.items[0].id)"); lande(); settle(4)
            iid = E("GBAU.state.items[0].id"); vor = J("MN.teile()"); rot = []
            for (n, auf, da) in (('haertetest', f"void GGLAST.start({iid})", 'GGLAST.S.an'), ('zuschauen', f"void GGSCHAU.starte({iid}, {{ art: 'zuschauen', schritt: 9 }})", 'GGSCHAU.an'),
                                 ('selbst', f"void GGSCHAU.starte({iid}, {{ art: 'selbst', schritt: 9 }})", 'GGSCHAU.an')):
                E(auf); lib.until(pg, f"!!({da})", 60); settle(12); time.sleep(0.5); settle(8)
                m = J("MN.mass(true)"); bild('95_' + n); print('from the properties', n, m['zu'], json.dumps(m['t']), flush=True)
                fremd = [k for k in m['t'] if k.rstrip("'") in ('ggtop', 'ggbib', 'ggeig', 'gghebel', 'ggwerk', 'gghin', 'ggnur', 'ggamding', 'gg-ansicht-mini')]
                if n == 'zuschauen':
                    # its bar holds everything: nothing over the edge, the choice of the tempo to be seen (it was squeezed to a line at 1280 px)
                    LEI = "(() => { const t = document.querySelector('.gg-schau-tasten'), r = t.getBoundingClientRect(), L = [...t.children].map(e => e.getBoundingClientRect()).filter(q => q.width); return [Math.round(Math.max(...L.map(q => q.right)) - r.right), Math.round(document.querySelector('.gg-schau-tempo').getBoundingClientRect().width)]; })()"
                    le = [J(LEI)]
                    for q_ in (1100, 960): groesse(q_, 700); le.append(J(LEI))
                    groesse(W, H); ck('the bar while one watches: every button inside it, the tempo to be chosen, at 1280, 1100 and 960 px', all(a[0] <= 1 and a[1] > 60 for a in le), json.dumps(le))
                pg.keyboard.press('g'); settle(3); nur = E("GGNUR.an")
                pg.keyboard.press('Escape'); settle(4); time.sleep(0.4); lande(); settle(4)
                z = J(f"({{ an: !!({da}), menu: !!HUD.open, sel: GG.sel && GG.sel.id, v: GG.ansichtNow(), t: Object.keys(MN.teile()) }})")
                if schlecht(m) or fremd or nur or m['zu'] > 0.6: rot.append([n, schlecht(m), fremd, nur, m['zu']])
                if z['an'] or z['menu'] or z['sel'] != iid or z['v'] != 'vogel' or not {'ggtop', 'ggbib', 'ggeig', 'gghebel'} <= set(z['t']): rot.append([n, 'back', z])
                E("HUD.setMenu(false)")
            ck('the test with snow and storm, watching, building oneself: the picture is theirs, nothing lies on anything, one Esc leads back to the same thing', not rot, json.dumps([rot, sorted(vor)], ensure_ascii=False)[:900])
            # the kit: its bar stands in the free middle between the library and the properties
            frei()
            k = J("GBAU.addGroup('frei-podest', -3, -14, 270)")[0]; settle(4)
            E("GG.ansicht('vogel', { x: -3, y: -14, r: 14, fokus: null })"); lande(); E(f"GG.waehle('bau', {k})"); lande(); E(f"void GGFREI.oeffne({k})"); settle(8); lande()
            m = J("({ ...MN.mass(true), bib: GG.bibliothek.offen })"); bild('96_baukasten')
            pg.keyboard.press('Escape'); settle(4); offen = E("GGFREI.id || 0"); pg.keyboard.press('Escape'); settle(5); b3 = E("GG.bibliothek.offen")
            ck('the kit: its bar stands beside the properties, the library is folded and back afterwards, Esc closes it', 'ggfrei' in m['t'] and not m['bib'] and b3 and m['zu'] < 0.5 and not schlecht(m) and not offen and not E("!!HUD.open"), json.dumps([schlecht(m), m['zu'], m['bib'], b3, m['t'].get('ggfrei'), offen]))
            E(f"GBAU.remove && GBAU.remove({k}); HUD.setMenu(false); 0"); settle(3)

        if teil('schmal'):
            for (w, h) in ((712, 1182), (900, 700), (1100, 631)):
                groesse(w, h); frei(); lande()
                a = J("({ ...MN.mass(), bib: GG.bibliothek.offen, leiste: [document.getElementById('ggtop').scrollWidth, document.getElementById('ggtop').clientWidth], hebel: [document.getElementById('gghebel').scrollWidth, document.getElementById('gghebel').clientWidth] })")
                bild(f'70_{w}')
                E("GG.waehle('bau', GBAU.state.items[0].id)"); lande(); settle(4)
                s = J("({ ...MN.mass(), leiste: [document.getElementById('ggtop').scrollWidth, document.getElementById('ggtop').clientWidth], hebel: [document.getElementById('gghebel').scrollWidth, document.getElementById('gghebel').clientWidth] })")
                bild(f'71_{w}_gewaehlt')
                ok = all(q['leiste'][0] <= q['leiste'][1] + 1 and q['hebel'][0] <= q['hebel'][1] + 1 and not schlecht(q) for q in (a, s))
                ck(f'{w} x {h}: the bar and the lever fit, nothing lies on anything, the library ' + ('waits folded' if w < 900 else 'is open'), ok and a['bib'] == (w >= 900),
                   json.dumps([a['bib'], a['leiste'], a['hebel'], schlecht(a), s['leiste'], s['hebel'], schlecht(s), a['zu'], s['zu']]))
            groesse(W, H)
        f = J("window.MNF.filter(t => /TypeError|ReferenceError|RangeError/.test(t))")
        ck('nothing in the workplace throws, not even inside a tick', not f, json.dumps([len(f), f[:2]]))
    except Exception as ex:
        import traceback; traceback.print_exc()
        ck('section ran: natur_menue', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()

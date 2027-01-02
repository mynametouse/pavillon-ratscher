# V60 (Falko, 30.12.2026, 0:54: „Arbeite parallel auch an einer vollständigen Version, die fürs Handy geeignet ist, z. B. für iPhone 12 mini“): Falko's garden on a phone of that size, with fingers
# only (boot/geraet.js, gg/gg_blatt.js, shell/css/handy.css; gg/gg_finger.js and css/ruhig.css come from the general planner, docs/features/auf-dem-handy.md)
#   garten     the start page, then the garden mode by itself: the bar fits, with a hint in it, too; a bench is set with two taps, chosen it is not under its own properties; plan, on foot
#   fenster    every window of the bar and of „Werkzeuge“ as wide as the screen, closed with a tap, no word about a mouse or keys
#   vorlage    V66: the way most people go – the library with the first tap, a ready-made garden with the next, and into it; notices and tips stand in nobody's way
#   werkstatt  its window is a sheet from below, the hall stands in the picture above it; the head is the handle; the four steps; the film's bar with all its chapters
#   geniessen  the circle to walk with, a way back, evening with a tap; a tap sits one down, a button gets one up again; and the phone held sideways: nothing sticks out
#   spiele     the keys of a game are buttons (gg/gg_spass.js): boule thrown by holding one down, a swing going higher, the catapult let go
#   hand       a building going up: its bar in two rows; one's own hand (gg/gg_selbst.js): a finger marks a beam – letting go is the click – and saws it through
#   lernen     the lesson „Garten“ from its first card to its last, done by the planner: every card in sight, in words for fingers, the library out of the way where the garden is meant
#   speicher   compressed pictures and the nets' rows of numbers, let go in the page's memory once the graphics card has them; what is asked for again comes back (core/assets.js TEX2.leicht,
#              core/netz_leicht.js); a visit the phone cut off is followed by the simple view (boot/ohne_3d.js)
#              V63: rows go up narrower, what nobody has seen yet sleeps, the text of the programs goes (core/netz_schmal.js, netz_leicht.js); a tap unpacks the steps and the birds, not
#              everything there is to hear (audio/ton_lager.js)
#   ohnenetz   V62: it lies down on the phone (gg/gg_ohne_netz.js, extra/ohne-netz/dist/sw.js); the server is switched off, and it opens all the same, with what was planned in it
#              V63: the page as the site has it, its program a file of its own (tools/site/wie_live.sh)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9357 --serve natur_handy[:garten,fenster,vorlage,werkstatt,geniessen,spiele,hand,lernen,speicher,ohnenetz]
import sys, os, json, re, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['garten', 'fenster', 'vorlage', 'werkstatt', 'geniessen', 'spiele', 'hand', 'lernen', 'speicher', 'ohnenetz']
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
    def seite(w=375, h=629, query='?modus=garten&lage=echt&bauphase=0', start=False, netz=False):
        # (the worker beside the page only where it is meant: it copies a hundred megabytes)
        c = b.new_context(service_workers='allow' if netz else 'block', viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA, locale='de-DE')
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
    class finger:
        """One finger that comes down, moves and is lifted (touchscreen.tap can only tap)."""
        def __init__(self, pg): self.pg, self.c, self.unten = pg, pg.context.new_cdp_session(pg), False
        def an(self, x, y): self.c.send('Input.dispatchTouchEvent', {'type': 'touchMove' if self.unten else 'touchStart', 'touchPoints': [{'x': x, 'y': y}]}); self.unten = True
        def weg(self): self.c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); self.unten = False
        def mitte(self, s, n=0): q = self.pg.locator(s).nth(n).bounding_box(); return q['x'] + q['width'] / 2, q['y'] + q['height'] / 2
    # stands d metres before the first use of the garden whose label begins so, the eyes on it
    VOR = """((w, d) => { const P = GAME.P, frei = GGANSICHT.steht(); for (const a of KERN.acts()) { let p = null, l = ''; const m = [P.x, P.y, P.feet];
      try { p = typeof a.pos === 'function' ? a.pos() : a.pos; if (p) { [P.x, P.y, P.feet] = [p[0], p[1], KERN.ground(p[0], p[1])]; l = a.label() || ''; } } catch (e) {} [P.x, P.y, P.feet] = m; if (!p || !l.startsWith(w)) continue;
      for (let k = 0; k < 24; k++) { const g = k * Math.PI / 12, x = p[0] + Math.sin(g) * d, y = p[1] + Math.cos(g) * d; if (!frei(x, y)) continue; P.x = x; P.y = y; P.feet = KERN.ground(x, y) || 0; P.vz = 0; P.yaw = P.body = Math.atan2(p[0] - x, p[1] - y) * 180 / Math.PI; P.pitch = -Math.atan2(1.6 - (p[2] - P.feet), d) * 153 / Math.PI; return l; } } return null; })"""
    TOP = "[...document.querySelectorAll('#ggtop button, #gghebel button')].filter(e => e.getClientRects().length).map(e => [e.dataset.gg || e.dataset.bereich || e.dataset.gd || e.dataset.v || e.textContent.trim().slice(0, 9), Math.round(e.getBoundingClientRect().left), Math.round(e.getBoundingClientRect().right)])"
    if 'garten' in ARG:
        c, pg = seite(query='', start=True); pg.wait_for_selector('#modus .md-karte, #modus a, #modus button', timeout=120000); pg.wait_for_timeout(1500); E = pg.evaluate
        r = json.loads(E("JSON.stringify([document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll('#modus button, #modus a')].filter(e => e.getClientRects().length && (e.getBoundingClientRect().left < 0 || e.getBoundingClientRect().right > innerWidth)).length])"))
        lib.page_shot(pg, OUT, '0_start'); ck('the start page is as wide as the phone', r[0] <= r[1] and r[2] == 0, str(r)); c.close()
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); ok, r = frei(pg)
        ck('on a phone the garden mode comes by itself, made for fingers', ok and J("[GERAET.handy, GGFINGER.an(), document.documentElement.dataset.look]") == [True, True, 'ruhig'], str(J("[GERAET, document.documentElement.dataset.look]")))
        ck('the introduction fits into the picture', bool(r) and min(r) >= 0, str(r)); bild('1_garten')
        W = J('innerWidth'); L = J(TOP); ck('the bars are there as a whole: the draft, back; the views, the library, „Mehr“ (gg/gg_daumen.js)', all(q[1] >= 0 and q[2] <= W for q in L) and {'entwplus', 'undo', 'plan', 'vogel', 'fuss', 'bibliothek', 'mehr'} <= {q[0] for q in L}, str(L)); ck('nothing sticks out', not E(ENG), str(E(ENG)))
        n = J("GBAU.state.items.length"); tap('#gghebel [data-gd=bibliothek]'); ruhe(4); pg.wait_for_timeout(500); pg.locator('#ggbib .gg-regale [data-fach=dinge]').scroll_into_view_if_needed(); tap('#ggbib .gg-regale [data-fach=dinge]'); ruhe(4); pg.wait_for_timeout(600); KARTEN = "[...document.querySelectorAll('#ggbib .gg-card')]"; g = J("(c => c ? { zu: !c.getClientRects().length, name: (h => h && h.dataset.gruppe || '')(c.closest('.gg-grid').previousElementSibling) } : null)(" + KARTEN + ".find(e => /bank/i.test(e.textContent)))")
        # (the benches lie in a group of their own: opened with a tap)
        if g and g['zu']: E("n => document.querySelector(`#ggbib h5[data-gruppe=\"${n}\"]`).scrollIntoView({ block: 'center' })", g['name']); ruhe(3); tap(f'#ggbib h5[data-gruppe="{g["name"]}"]'); ruhe(4); pg.wait_for_timeout(500)
        k = J("(L => { const k = L.findIndex(e => /bank/i.test(e.textContent) && e.getClientRects().length); k >= 0 && L[k].scrollIntoView({ block: 'center' }); return k; })(" + KARTEN + ")"); ruhe(3); pg.wait_for_timeout(400); tap('#ggbib .gg-card', max(0, k)); ruhe(6); pg.wait_for_timeout(500); pg.touchscreen.tap(150, 330); ruhe(8); ck('a card of the library, a tap into the garden, and a bench stands there', J("GBAU.state.items.length") == n + 1, f"{n} → {J('GBAU.state.items.length')}")
        # (the whole garden is no wider than a hand: one goes up to what has just been put down)
        bis("!document.body.dataset.ggFlug", 30); ruhe(6); r = J("(i => { const B = GBAU.built(i), q = new THREE.Vector3(i.x, KERN.ground(i.x, i.y) + 0.4, -i.y), d = GAME.cam.position.distanceTo(q), v = q.clone().project(GAME.cam); return { gross: Math.max(B.o.w, B.o.d) * innerHeight / (2 * d * Math.tan(GAME.cam.fov * Math.PI / 360)), x: (v.x + 1) / 2, y: (1 - v.y) / 2 }; })(GBAU.state.items.at(-1))")
        ck('… and one sees it: as large as two fingertips, in the middle of the picture', 55 < r['gross'] < 130 and .25 < r['x'] < .75 and .25 < r['y'] < .75, json.dumps(r))
        L = J(TOP); ck('… the bars still fit, with what it costs in them', all(q[1] >= 0 and q[2] <= W for q in L) and '€' in E("document.querySelector('#ggtop .gd-name').innerText"), str(L)); bild('2_bank')
        E("GG.arm(null); 0"); ruhe(); p = J("(i => { const v = new THREE.Vector3(i.x, KERN.ground(i.x, i.y) + 0.4, -i.y).project(GAME.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; })(GBAU.state.items.at(-1))"); pg.touchscreen.tap(*p); ruhe(12)
        r = J("(() => { const s = GG.sel, e = document.getElementById('ggeig'), D = GGFENSTER.dingKasten(), q = e.getBoundingClientRect(); return { s, auf: q.height > 40 && !e.hidden, oben: q.top, ding: D && (D[1] + D[3]) / 2, versatz: GGBLATT.versatz }; })()"); bild('3_gewaehlt')
        ck('a tap on it chooses it, and it can be seen above its properties', bool(r['s']) and (not r['auf'] or r['ding'] < r['oben']), json.dumps(r))
        E("GG.waehle(null); 0"); ruhe(8); ck('… let go the picture is back where it was', abs(J("GGBLATT.versatz")) < 1, str(J("GGBLATT.versatz")))
        # the whole garden again, and the bench chosen from up there: one goes up to it, no finger could move it from so far away
        E("GG.ansicht('vogel', { ganz: true }); 0"); bis("!document.body.dataset.ggFlug", 30); ruhe(6); E("GG.waehle('bau', GBAU.state.items.at(-1).id); 0"); ruhe(4); pg.wait_for_timeout(300); bis("!document.body.dataset.ggFlug", 30); ruhe(8)
        r = J("(i => { const B = GBAU.built(i), q = new THREE.Vector3(i.x, KERN.ground(i.x, i.y) + 0.4, -i.y), d = GAME.cam.position.distanceTo(q), D = GGFENSTER.dingKasten(), e = document.getElementById('ggeig').getBoundingClientRect(); return { gross: Math.max(B.o.w, B.o.d) * innerHeight / (2 * d * Math.tan(GAME.cam.fov * Math.PI / 360)), ding: D && (D[1] + D[3]) / 2, oben: e.top }; })(GBAU.state.items.at(-1))")
        ck('chosen from far away: one goes up to it, and it stands above its properties', 55 < r['gross'] < 130 and bool(r['ding']) and 60 < r['ding'] < r['oben'], json.dumps(r)); bild('3_von_oben_gewaehlt'); E("GG.waehle(null); 0"); ruhe(8)
        # something stands in the garden: one tip says how a draft lasts, and leads to the window with the way onto the home screen (gg/gg_handylink.js)
        for _ in range(90):
            if E("(e => !!e && !e.hidden && /Home-Bildschirm/.test(e.innerText))(document.getElementById('ggtipp'))"): break
            steps(10); pg.wait_for_timeout(10)
        t = J("(e => e && !e.hidden && [e.innerText.replace(/\\s+/g, ' '), Math.min(...(r => [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom])(e.getBoundingClientRect()))])(document.getElementById('ggtipp'))"); bild('3_heim_tipp'); 
        if t and 'Home' in t[0]: tap('#ggtipp [data-get=heim]'); ruhe(2)
        r = J("(e => e && !e.hidden && [e.querySelector('h3').textContent, e.querySelectorAll('li').length, !!e.querySelector('.hl-qr'), e.querySelector('.hl-k').scrollHeight <= e.querySelector('.hl-k').clientHeight + 1])(document.getElementById('gghandy'))"); bild('3_heim')
        ck('a tip: onto the home screen, there the drafts stay; it leads to the way', bool(t) and 'Home-Bildschirm' in t[0] and t[1] >= 0 and r[0] == 'Auf den Home-Bildschirm' and r[1] in (3, 4) and r[2:] == [False, True], str([t, r])); E("GGHANDYLINK.zu(); 0"); ruhe(2)
        for k in ('plan', 'fuss'): E("k => { GG.ansicht(k); }", k); ruhe(6); bild('4_' + k); ck(f'{k}: nothing sticks out', not E(ENG), str(E(ENG)))
        ck('on foot there is a circle to walk with', J("(q => q.width > 60 && q.left >= 0)(document.getElementById('joy').getBoundingClientRect())")); c.close()
    if 'fenster' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg)
        KREUZ = "(() => { const k = [...document.querySelectorAll('#p-3d .gg-kopf-x, #p-3d .gg-tb-x, #p-3d .gg-fenster:not([hidden]) header .gg-sq, #ggpop .gg-popx, #gpzeig .gz-zu')].filter(k => k.getClientRects().length).pop(); if (!k) return null; const r = k.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, frei: k.contains(document.elementFromPoint(x, y)) }; })()"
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
        ck('every window fits on the phone', auf >= 22 and not eng, json.dumps([auf, eng], ensure_ascii=False)[:900]); ck('… is closed with a tap', not zu, json.dumps(zu)); ck('… and none of them speaks of a mouse or of keys', not maus, json.dumps(maus, ensure_ascii=False)[:900])
        # one at a time: what is open makes room for the next (gg/gg_fenster_rein.js weicht); nothing in the browser's own type for buttons
        L = []
        for id in ('jahre', 'bluete', 'ernte', 'pflege', 'waldgarten', 'sonne'):
            E("id => { GG.tue(id); }", id); ruhe(3); L.append([id, J("GGFENSTER.offen().filter(w => w.platz !== 'menue').map(w => w.id)")])
        bild('f_eins'); ck('opened one after another there is only ever one', all(len(q[1]) <= 2 and (len(q[1]) < 2 or 'ggreiter' in q[1]) for q in L) and sum(len(q[1]) for q in L) >= 5, json.dumps(L))
        E("GG.zuFenster(); GGWB.oeffne(); 0"); ruhe(6); r = J("[...document.querySelectorAll('#p-3d *')].filter(e => e instanceof HTMLElement && e.getClientRects().length && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && /^(Arial|Times)/.test(getComputedStyle(e).fontFamily)).map(e => e.innerText.slice(0, 40))"); ck('every word in the type of the garden', not r, str(r[:4])); c.close()
    if 'vorlage' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg); BIB = "!document.getElementById('ggbib').classList.contains('zu')"; MITTE = "s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }"
        # (30.12.2026: „Ton an“ had come with the first tap and lain on „Bibliothek“, and the taps after it closed notices instead of opening the shelf)
        E("(t => { t.textContent = 'Ein Hinweis, der eine Weile dasteht und über zwei Zeilen geht, wie der zum Ton.'; t.hidden = false; })(document.getElementById('toast')); 0"); ruhe(2); p = E(MITTE, '#gghebel [data-gd=bibliothek]'); bild('v_1_zu')
        pg.touchscreen.tap(*p); ruhe(4); ok = bis(BIB, 6); pg.wait_for_timeout(500); ruhe(2); bild('v_2_offen'); ck('one tap opens the library, whatever notice stands there', ok); ck('… nothing of it sticks out', not E(ENG), str(E(ENG)))
        t = J("(t => { const a = t && !t.hidden && t.getClientRects().length ? t.getBoundingClientRect() : null, b = document.querySelector('#ggbib .gg-such').getBoundingClientRect(); return a ? [a.top, a.bottom, b.top, b.bottom] : null; })(document.getElementById('toast'))"); ck('… and no notice lies on the field to search with', not t or t[0] >= t[3] or t[1] <= t[2], str(t))
        tap('#ggbib .gg-regale [data-fach=gaerten]'); ruhe(4); pg.wait_for_timeout(800); n = J("[...document.querySelectorAll('#ggbib .gg-card')].filter(k => { const r = k.getBoundingClientRect(), b = document.getElementById('ggbib').getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom; }).length"); ck('ready-made gardens with their photos are in sight at once', n >= 2, str(n))
        m = re.findall(MAUS, E("document.getElementById('ggbib').innerText")); ck('… and nothing there speaks of a mouse', not m, str(m[:4]))
        tap('#ggbib .gg-card'); ok = bis("ENTEIN.stand.gezeigt && !ENTEIN.stand.wird && !GGIDEEN.laeuft && GBAU.state.items.length > 30", 200); ruhe(8); r = J(f"[{BIB}, document.querySelector('#ggbib .gg-dort') && document.querySelector('#ggbib .gg-dort').innerText.replace(/\\s+/g, ' ')]"); ck('a tap on one lays it, the library goes aside and says which it is', ok and not r[0] and 'Hineingehen' in (r[1] or ''), json.dumps([ok, r], ensure_ascii=False)); bild('v_3_liegt')
        tap('#ggbib .gg-dort button'); ok = bis("GAME.P.mode === 'walk'", 40); ruhe(12); bild('v_4_drin'); ck('„Hineingehen“: one stands in it, with the circle to walk', ok and J("(q => q.width > 60 && q.left >= 0)(document.getElementById('joy').getBoundingClientRect())")); c.close()
    if 'werkstatt' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg); tap('#gghebel [data-gd=mehr]'); ruhe(4); tap('#ggpop [data-bereich="werkstatt"]'); ruhe(6)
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
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg); tap('#gghebel [data-gd=mehr]'); ruhe(4); tap('#ggpop [data-bereich="geniessen"]'); ok = bis("GGGENUSS.an", 30); ruhe(10); bild('10_geniessen')
        r = J("['joy', 'gggzurueck'].map(id => (q => [q.left, q.top, innerWidth - q.right, innerHeight - q.bottom, q.width].map(Math.round))(document.getElementById(id).getBoundingClientRect()))"); ck('„Genießen“: the circle to walk with and the way back, both in sight', ok and all(min(q[:4]) >= 0 and q[4] > 60 for q in r), str(r))
        u = J("CLOCK.t % 1440"); tap('#ggglicht'); ck('„Anderes Licht“ makes it evening', bis(f"Math.abs(CLOCK.t % 1440 - {u}) > 45", 20), str([u, J("CLOCK.t % 1440")])); ruhe(6); bild('10_abend')
        # sitting down with a tap in the picture; without Q a button gets one up again (and puts down what one carries)
        w = E(VOR + "('Auf den Stuhl setzen', 1.6)"); steps(30); pg.wait_for_timeout(150); steps(6); z = J("(e => [e.classList.contains('da'), e.lastChild.textContent])(document.getElementById('gggwink'))"); pg.touchscreen.tap(200, 250); ok = bis("!!PLAY.seat", 10); ruhe(8); bild('10_sitzt')
        r = J("(e => (q => [e.innerText, q.left, q.right, q.width])(e.getBoundingClientRect()))(document.getElementById('gggweg'))"); tap('#gggweg'); ck('a tap on the picture sits one down on a chair, the button „Aufstehen“ gets one up again', bool(w) and z[0] and ok and r[0] == 'Aufstehen' and r[2] <= 375 and bis("!PLAY.seat", 10) and bis("document.getElementById('gggweg').hidden", 5), str([w, z, r]))
        # (something chosen while planning lies unseen under it: the circle stays)
        E("GG.waehle({ art: 'bau', id: GBAU.add('gartenbank', GAME.P.x + 6, GAME.P.y, { az: 0 }) }); 0"); ruhe(6); ck('… the circle stays with something chosen before', E("getComputedStyle(document.getElementById('joy')).visibility") == 'visible')
        tap('#gggzurueck'); ck('a tap leads back to planning', bis("!GGGENUSS.an", 30)); c.close()
        c, pg = seite(740, 331); E, J, steps, ruhe, bis, tap, bild = werk(pg); ok, r = frei(pg); eng = {'garten': E(ENG)}; bild('11_quer')
        E("GG.bibliothek.zeige('ideen'); 0"); ruhe(4); eng['bibliothek'] = E(ENG); E("GG.tue('listen'); 0"); ruhe(3); eng['listen'] = E(ENG); E("GG.zuFenster(); GGWB.oeffne(); 0"); ruhe(6); eng['werkstatt'] = E(ENG); bild('12_quer_werkstatt')
        ck('held sideways everything is there as well, nothing sticks out', ok and not any(eng.values()), json.dumps(eng, ensure_ascii=False)); c.close()
    if 'spiele' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg); F = finger(pg)
        SETZ = "((typ, x, y, az) => { const p = LAGE.nach(x, y), i = GBAU.add(typ, p[0], p[1], { az: (((LAGE.an ? LAGE.az(az) : az) % 360) + 360) % 360 }); GG.waehle(null); return i; })"
        HIN = "((i, x, y, zx, zy) => { const X = GGSPASS.ding(i), P = GAME.P, a = X.welt(x, y), b = X.welt(zx, zy); P.x = a[0]; P.y = a[1]; P.feet = KERN.ground(a[0], a[1]); P.vz = 0; P.yaw = P.body = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI; P.pitch = -6; })"
        LEISTE = "(e => e && !e.hidden && [...e.querySelectorAll('button')].map(b => (q => [b.innerText, q.left, q.right, q.top, q.bottom].map(v => typeof v === 'number' ? Math.round(v) : v))(b.getBoundingClientRect())))(document.getElementById('ggsfinger'))"
        i = E(SETZ + "('boulebahn', -5, -15, 180)"); E("GG.ansicht('fuss'); 0"); ruhe(10); kr = J(f"GGSPASS.ding({i}).sp.kreis"); E(f"{HIN}({i}, {kr[0]}, {kr[1] - 0.05}, 0, 5); 0"); steps(12); tap('#doorbtn'); steps(8); L = J(LEISTE); bild('14_boule')
        ck('boule: what the keys do stands on three buttons, clear of the circle and inside the picture', bool(L) and [q[0] for q in L] == ['Werfen', 'halb hoch', 'Aufhören'] and all(q[1] > 130 and q[2] <= 375 for q in L), str(L))
        x, y = F.mitte('#ggsfinger .halt'); F.an(x, y); steps(14); k = J("GGSPASS.nutzung.X.z.kraft"); bild('14_boule_holt_aus'); F.weg(); steps(6); ok = bis("GGSPASS.LAUF.size === 0", 40); ck('held down it draws back, let go it throws', k > 0.3 and ok and J("GGSPKUGEL.S.wuerfe") == 1 and J("GGSPKUGEL.S.letzter.drin"), json.dumps([k, J("GGSPKUGEL.S")]))
        tap('#ggsfinger button', 2); steps(6); ck('„Aufhören“ ends it, the buttons are gone', J("[GGSPASS.S.nutzt, document.getElementById('ggsfinger').hidden]") == [None, True]); E(f"GBAU.remove ? GBAU.remove({i}) : 0; 0"); ruhe()
        i = E(SETZ + "('riesenschaukel', -5, -15, 180)"); ruhe(8); E(f"{HIN}({i}, 0, -1.1, 0, 3); 0"); steps(12); tap('#doorbtn'); steps(24); H = []
        for n in (0, 1, 0, 1, 0, 1):
            for _ in range(70):
                if (J(f"GGSPASS.ding({i}).z.S.w") > 0.05) == (n == 0): break
                steps(1)
            F.an(*F.mitte('#ggsfinger button', n)); steps(1)
            for _ in range(40):
                steps(1)
                if (J(f"GGSPASS.ding({i}).z.S.w") > 0) != (n == 0): break
            F.weg(); steps(1); H.append(round(J(f"GGSPASS.ding({i}).z.S.hoch"), 2))
        bild('14_schaukel'); ck('the swing: „Vor“ and „Zurück“ in turn take it higher', H[-1] > H[0] + 0.2, str(H)); tap('#ggsfinger button', 2); ck('„Abspringen“ gets one off', bis("!PLAY.seat && !GGSPASS.S.nutzt", 10)); c.close()
    if 'hand' in ARG:
        c, pg = seite(); E, J, steps, ruhe, bis, tap, bild = werk(pg); frei(pg); F = finger(pg); i = E("(() => { const p = LAGE.nach(-6, -18); return GBAU.add('laube', p[0], p[1], { az: 90 }); })()"); ruhe(6); E(f"GG.waehle(null); void GGSCHAU.starte({i}, {{ art: 'zuschauen' }}); 0")
        ok = bis("GGSCHAU.an && !!GGSCHAU.B && GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da())", 120); steps(10); bild('15_aufbau')
        r = J("[...document.querySelectorAll('.gg-schau-tasten > *')].filter(e => e.offsetHeight > 4).map(e => (q => [e.dataset.s || e.className, Math.round(q.left), Math.round(q.right), Math.round(q.top / 20)])(e.getBoundingClientRect()))"); ck('a building going up: the bar has two rows, nothing sticks out', ok and len({q[3] for q in r}) == 2 and all(q[1] >= 0 and q[2] <= 375 for q in r), str(r))
        ST = "(S => S && { ph: S.ph, w: S.K && S.K.S.ph, stufe: S.stufe, l: S.K && S.K.H && S.K.H.l, top: S.K && S.K.top })(GGSELBST.S)"
        n = J("[...Array(GGSCHAU.B.N).keys()].find(k => (L => L[0] === 'anzeichnen' && L[1] === 'saegen')(GGSELBST.aufgaben(GGSCHAU.B, k).map(a => a.art)))"); E(f"GGSCHAU.B.zu({n}); 0"); steps(20); tap('#ggschau .gsb-los'); ph = lambda w, s=30: bis(f"!GGSELBST.S || !!GGSELBST.S.K && (GGSELBST.S.K.S.ph === '{w}' || GGSELBST.S.ph === '{w}')", s)
        ph('tun'); s = J(ST); top = s['top']; ck('one’s own hand comes: no word of a mouse, the circle to walk with is away', s['ph'] == 'tun' and not re.findall(MAUS, E("document.getElementById('ggselbst').innerText")) and E("getComputedStyle(document.getElementById('joy')).display") == 'none', str(s))
        # a finger lies below what it moves (gg/gg_selbst.js): so many points
        def zu(p, sek):
            for _ in range(int(sek / 0.05)):
                q = J("(p => { const K = GGSELBST.S.K, q = K.P.bild(p), r = document.querySelector('.gsb-feld').getBoundingClientRect(); return [r.left + (q[0] + 1) / 2 * r.width, r.top + (1 - q[1]) / 2 * r.height + Math.min(0.3, 120 / r.height) / 2 * r.height]; })(" + json.dumps(p) + ")"); F.an(max(1, min(373, q[0])), max(1, min(627, q[1]))); steps(1)
        pg.touchscreen.tap(180, 330); steps(4); ok = ph('strich'); zu([-0.03, 0.03, top], 0.4); da = J(ST)['w']; zu([0, 0.03, top + 0.003], 1.2); bild('15_anzeichnen'); F.weg(); steps(3); ok = ok and da == 'strich' and ph('winkel'); zu([0.035, 0.03, top], 0.4); zu([0, 0.03, top + 0.002], 1.2); F.weg(); ok = ok and ph('karte', 20); steps(4); s = J(ST); bild('15_karte'); ck('a finger marks the beam: it points as long as it lies there, letting go draws the line', ok and s['stufe'][0] >= 2, json.dumps(s))
        tap('.gsb-karte [data-g=weiter]'); ph('ansetzen'); top = J(ST)['top']; zu([0.0011, 0.03, top], 1.2); F.weg(); steps(4); ok = ph('saegen', 5); u = J("GGSELBST.S.zeig"); x0, y0, T = (u[0] + 1) / 2 * 375, (1 - u[1]) / 2 * 629 + 60, 0
        while E("!!GGSELBST.S && !!GGSELBST.S.K && GGSELBST.S.K.S.ph === 'saegen'") and T < 45: T += 0.05; F.an(x0, y0 - 75 * (1 - math.cos(T / 1.3 * 2 * math.pi))); steps(1)
        F.weg(); bild('15_gesaegt'); ck('up and down with the finger saws it through', ok and T < 40 and ph('karte', 20), f'{T:.1f} s ' + json.dumps(J(ST)))
        # what one holds down: the drill is set where the finger lets go, then it is held; the next touch may be anywhere, the machine stays where it stands
        def grif(art):
            k = J("[...Array(GGSCHAU.B.N).keys()].find(k => GGSELBST.aufgaben(GGSCHAU.B, k)[0]?.art === '" + art + "')"); E("GGSELBST.an && GGSELBST.ende(); 0"); steps(40); E(f"GGSCHAU.B.zu({k}); 0"); steps(20); E("GGSELBST.starte(); 0"); steps(4); return ph('tun', 60)
        ok = grif('bohren') and ph('ansetzen', 10); zu([0.004, 0.003, 0], 1.2); F.weg(); steps(3); da = J(ST)['w']; F.an(210, 430); steps(20); warnt = E("GGSELBST.S.K.hilfe.warn"); ok = ok and da == 'bohren' and ph('schau', 20); F.weg(); ok = ok and ph('karte', 10); steps(4); s = J(ST); ck('the drill: let go it stands on its cross, held down it goes through', ok and not warnt and s['stufe'][-1] >= 2, json.dumps([da, warnt, s]))
        ok = grif('nageln'); x, y = 190, 342
        for n in range(9):
            if J(ST)['ph'] != 'tun': break
            # (the head sinks and moves in the picture: the finger follows it, as an eye would)
            for _ in range(6 if n == 0 else 20):
                F.an(x, y); steps(1); z = J("[GGSELBST.S.K.S.zx * 1000, GGSELBST.S.K.S.zv * 1000]")
                if max(abs(z[0]), abs(z[1])) > 3 and _ > 2: x, y = x - max(-8, min(8, z[0] * 0.5)), y + max(-8, min(8, z[1] * 0.5))
            F.weg(); steps(12)
        ok = ok and ph('karte', 10); steps(4); bild('15_genagelt'); s = J(ST); ck('nails: held it draws back, let go it strikes, the finger need not hit the head by a hair', ok and s['stufe'][-1] >= 1, json.dumps([s, J("GGSELBST.S.erg.at(-1)")])); c.close()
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
        ck('one asked for again comes back from the browser’s store', a[0] == 1 and ok and J("GAME.R.getContext().getError()") == 0, str(a)[:200])
        # V64: a photo that lies compressed on the graphics card can be recoloured all the same (core/bild_lesen.js): Hubert's tractor is green, Ronald's stays red
        r = J('''(() => { const F = {}; GAME.scene.traverse(o => { const m = o.isMesh && o.material; if (!m || m.name !== 'Tractor_01' || !m.map) return; const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); if (m.map.isCompressedTexture) return (F.rot = 1); g.drawImage(m.map.image, 0, 0, 16, 16); const p = g.getImageData(0, 0, 16, 16).data; let r = 0, n = 0; for (let i = 0; i < p.length; i += 4) { r += p[i]; n += p[i + 1]; } F.gruen = [r / 256, n / 256].map(Math.round); }); return F; })()''')
        ck('Hubert’s tractor is green on a phone, too', r.get('rot') == 1 and r.get('gruen') and r['gruen'][1] > r['gruen'][0] * 1.15 and r['gruen'][1] > 30, json.dumps(r))
        # the rows of numbers of the nets (core/netz_leicht.js): let go once they are up; whoever asks gets them back, also after the net was taken down – where it is to the last digit, a colour
        # to a two hundred and fifty-fifth. (what somebody still holds in hand he gets back himself: only when it has been cleared away does the graphics card have to help)
        muell = pg.context.new_cdp_session(pg); muell.send('HeapProfiler.enable')
        def kehren(): pg.wait_for_timeout(200); muell.send('HeapProfiler.collectGarbage'); pg.wait_for_timeout(200); muell.send('HeapProfiler.collectGarbage')
        ok = bis("NETZLEICHT.S.mb > 40", 40); r = J("NETZLEICHT.S")
        E("""(() => { const n = 900, P = new Float32Array(n * 3).map((v, i) => Math.sin(i) * 2), C = new Float32Array(n * 3).map((v, i) => (i % 97) / 97), I = new Uint16Array(n).map((v, i) => (i * 7) % n), g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(P.slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(C.slice(), 3)); g.setIndex(new THREE.BufferAttribute(I.slice(), 1));
          const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.raycast = () => {}; m.frustumCulled = false; m.position.set(GAME.cam.position.x, GAME.cam.position.y - 40, GAME.cam.position.z); GAME.scene.add(m);
          window.__n = { g, m, P, C, I, fort: a => !!Object.getOwnPropertyDescriptor(a, 'array').get, gleich: (a, b, d = 0) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= d) }; })(); 0""")
        bild('16_netz'); E("NETZLEICHT.feg(true); window.__h = NETZLEICHT.S.geholt; 0"); kehren(); d = J("[__n.fort(__n.g.attributes.position), __n.fort(__n.g.attributes.color), __n.fort(__n.g.index)]")
        d += J("[__n.gleich(__n.g.attributes.position.array, __n.P), __n.fort(__n.g.attributes.position)]"); E("__n.g.dispose(); 0"); d += J("[__n.gleich(__n.g.index.array, __n.I)]"); bild('16_netz_neu'); d += J("[__n.gleich(__n.g.attributes.color.array, __n.C, 0.002), GAME.R.getContext().getError(), NETZLEICHT.S.geholt - __h >= 3]")
        ck('the rows of the nets are let go of once the graphics card has them', ok and r['geholt'] < r['n'] * 0.2, json.dumps(r)); ck('… and come back to the last digit, also after the net was taken down', d == [True, True, True, True, False, True, True, 0, True], str(d))
        # pictures the page draws itself hang on a thread once they are up: what nobody holds goes, and is read back dot by dot when somebody asks; what is drawn on again goes up again
        ok = bis("NETZLEICHT.S.bilder.mb > 40", 30); r = J("NETZLEICHT.S.bilder")
        def leeren(name): bild(name); E("NETZLEICHT.feg(true); 0"); kehren()
        E("""(() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 64; c.height = 32; for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { g.fillStyle = `rgb(${x * 4},${y * 8},${(x * y) % 256})`; g.fillRect(x, y, 1, 1); }
          const t = (__n.t = new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; __n.lies = () => [...__n.t.image.getContext('2d').getImageData(0, 0, 64, 32).data]; __n.px = [...g.getImageData(0, 0, 64, 32).data]; __n.w = new WeakRef(c); __n.m.material = new THREE.MeshBasicMaterial({ map: t }); })(); 0""")
        leeren('16_bild'); d = J("[!__n.w.deref(), NETZLEICHT.S.bilder.geholt, Math.max(...__n.lies().map((v, i) => Math.abs(v - __n.px[i]))), NETZLEICHT.S.bilder.geholt]")
        E("(() => { const c = __n.t.image, g = c.getContext('2d'); g.fillStyle = '#ff0000'; g.fillRect(3, 5, 4, 4); __n.t.needsUpdate = true; __n.w = new WeakRef(c); })(); 0"); leeren('16_bild_neu')
        d += J("[!__n.w.deref(), (p => [p[(6 * 64 + 4) * 4], p[(6 * 64 + 4) * 4 + 1], p[(20 * 64 + 30) * 4 + 1]])(__n.lies()), GAME.R.getContext().getError()]")
        ck('pictures the page has drawn hang on a thread once they are up, and hardly anybody asks for one again', ok and r['geholt'] <= 6, json.dumps(r)[:600])  # (a copy with other edges, first seen later, needs the picture once more); ck('… what nobody holds goes and comes back dot by dot, what is drawn on again goes up again', d[0] and d[1] == r['geholt'] and d[2] <= 1 and d[3] == d[1] + 1 and d[4] and d[5][0] > 250 and d[5][1] < 5 and abs(d[5][2] - 160) <= 1 and d[6] == 0, str(d))
        # V63: narrower on the graphics card, asleep in the page
        r = J("[NETZLEICHT.S.eng, NETZLEICHT.S.texte, GLCHECK.run(), GLCHECK.lite]"); ck('the rows go up in half the room and less', r[0]['mb'] < r[0]['statt'] * 0.5 and r[0]['statt'] > 30, json.dumps(r[0]))
        ck('the text of the programs is gone, what pictures they name is still known', r[1]['n'] > 80 and r[1]['mb'] > 3 and not r[2]['bad'] and not r[2]["broken"] and not r[3] and 8 < r[2]['maxFrag'] <= r[2]['limit'], json.dumps(r[1:])[:300])
        E('''(() => { const n = 1500, neu = () => { const P = new Float32Array(n * 3).map((v, i) => Math.sin(i * 1.7) * 6), N = new Float32Array(n * 3).map((v, i) => (i % 3 === 2 ? 1 : 0)), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.visible = false; GAME.scene.add(m); return { m, g, P }; };
          const a = neu(), b = neu(); window.__s = { a: { m: a.m, g: a.g, P: [...a.P] }, b }; NETZLEICHT.rundgang(); })(); 0''')
        ok = bis("NETZLEICHT.schlaeft(__s.a.g.attributes.position) && NETZLEICHT.schlaeft(__s.b.g.attributes.position)", 30); kehren(); E("__s.b.P[7] = 42; 0")
        r = J("[NETZLEICHT.S.schlaf, NETZLEICHT.schlaeft(__s.a.g.attributes.position), __s.b.g.attributes.position.array === __s.b.P, __s.b.g.attributes.position.array[7], Math.max(...__s.a.g.attributes.position.array.map((v, i) => Math.abs(v - __s.a.P[i]))), NETZLEICHT.schlaeft(__s.a.g.attributes.position)]")
        ck('what nobody has seen yet sleeps on half the room', ok and r[0]['mb'] > 5 and r[1] == 9000, json.dumps(r)); ck('… whoever still holds a row gets that very one back, written on or not', r[2] and r[3] == 42, str(r[2:4])); ck('… the others wake to a tenth of a millimetre', 0 < r[4] < 0.0001 and r[5] == 0, str(r[4:])); muell.detach()
        # a tap: the sound
        pg.touchscreen.tap(188, 330); ok = bis("GAME.audio.lager() && GAME.audio.lager().n > 30 && GAME.audio.loaded().amb_wind", 40); r = J("[GAME.audio.lager(), Object.keys(GAME.audio.loaded())]"); n = len(J("SNDMAN"))
        ck('a tap unpacks the steps, the doors and what sounds now – a seventh of all there is', ok and 'step_grass' in r[1] and not {'owl', 'tractor', 'tablesaw_run'} & set(r[1]) and r[0]['n'] < n and r[0]['mb'] < 24, json.dumps(r)); v = E("GAME.audio.has('owl')"); ck('… the owl when it calls', not v and bis("GAME.audio.has('owl')", 20))
        # a visit the phone cut off: the next one is the simple view, says why, and gives the full one back when asked
        with pg.expect_navigation(wait_until='domcontentloaded', timeout=120000): E("Storage.prototype.removeItem = () => {}; setTimeout(() => location.reload(), 50); 0")  # (a page that is cut off takes nothing back)
        pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=420000); pg.wait_for_timeout(1500)
        r = J("[OHNE3D.einfach, OHNE3D.S.abbruch, TEXHALF.level, (document.querySelector('.o3-hin') || {}).textContent || '', JSON.parse(localStorage.getItem('pav-da') || '{}').n]"); pg.screenshot(path=os.path.join(OUT, '17_einfach.png'))
        ck('cut off by the phone: the next visit is the simple view and says why', r[0] and r[1] == 1 and r[2] == 2 and 'zu wenig Speicher frei' in r[3] and r[4] == 1, json.dumps(r, ensure_ascii=False)); c.close()
    if 'ohnenetz' in ARG:
        import subprocess, threading, functools, http.server
        W = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); D = os.path.join(W, 'dist')
        # (the page as the site has it: its program a file of its own. A folder beside the build, everything else in it a link)
        import tempfile, shutil
        AUS = tempfile.mkdtemp(); [os.symlink(os.path.join(D, n), os.path.join(AUS, n)) for n in os.listdir(D) if n not in ('index.html', 'app.js', 'programm', 'dateien.txt', 'pavillon-ratscher.html')]
        shutil.copy2(os.path.join(D, 'pavillon-ratscher.html'), AUS); subprocess.run(['bash', os.path.join(W, '..', 'tools', 'site', 'wie_live.sh'), AUS], check=True, env={**os.environ, 'PYTHON': sys.executable}); D = AUS
        PROG = os.listdir(os.path.join(D, 'programm')); roh = open(os.path.join(D, 'programm', PROG[0]), 'rb').read(); ck('the published page is small, its program one file of plain letters', len(PROG) == 1 and roh.isascii() and len(roh) > 9e6 and os.path.getsize(os.path.join(D, 'index.html')) < 2e6, f'{PROG} {len(roh)}')
        # (a server of its own, to be switched off)
        class still(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        class S1(http.server.ThreadingHTTPServer):
            def handle_error(self, *a): pass  # (a browser hangs up on a film: no word about it)
        def server(p=0): q = S1(('127.0.0.1', p), functools.partial(still, directory=D)); q.daemon_threads = True; threading.Thread(target=q.serve_forever, daemon=True).start(); return q
        q = server(); P2 = q.server_address[1]; ZIEL = f'http://localhost:{P2}/?modus=garten&lage=echt&bauphase=0&ohnenetz=1'
        def auf(): pg.goto(ZIEL, wait_until='domcontentloaded', timeout=300000); pg.wait_for_function('window.GAME && GAME.loaded && GAME.loaded()', timeout=600000, polling=1000); pg.wait_for_timeout(2500); pg.evaluate('window.FREEZE = true'); return frei(pg)[0]
        # (a word stands for some seconds, and it may come while the introduction is still being waited for: from the first moment of a page every one is written down)
        c, pg = seite(start=True, query='?leer', netz=True); E, J, steps, ruhe, bis, tap, bild = werk(pg)
        pg.add_init_script("(() => { const T = (window.__T = []); new MutationObserver(() => { for (const t of document.querySelectorAll('.toast')) if (t.textContent && !T.includes(t.textContent)) T.push(t.textContent); }).observe(document, { subtree: true, childList: true, characterData: true }); })()")
        ok = auf()
        da = bis('GGOHNENETZ.S.da', 300); S = J('GGOHNENETZ.S'); ck('some time after the start it lies on the phone, whole', ok and da and S['n'] == S['von'] > 120 and S['b'] > 4e7 and not S['lager'], json.dumps(S))
        ck('one sentence says so', bis("__T.some(t => /ohne Netz/.test(t))", 20) and 'öffnet sich auch <b>ohne Netz</b>' in E('GGOHNENETZ.satz()'), json.dumps([E('GGOHNENETZ.satz()'), J('__T')], ensure_ascii=False))
        E("GGHANDYLINK.zeige(); 0"); steps(2); t = E("document.querySelector('#gghandy').innerText"); bild('ohnenetz_1_fenster'); ck('the window for the home screen, too', 'öffnet sich auch ohne Netz' in t, t[:300]); E("GGHANDYLINK.zu(); 0")
        E("GGOHNENETZ.lege(); 0"); pg.wait_for_timeout(500); bis('!GGOHNENETZ.S.laeuft', 120)  # (what the garden asked for since)
        E("GBAU.add('hochbeet', ...LAGE.nach(4, 8), { az: 40 }); 0"); steps(6); pg.wait_for_timeout(1500); n = J('GBAU.state.items.length'); fehlt = []
        q.shutdown(); q.server_close(); pg.on('requestfailed', lambda r: fehlt.append(r.url.replace(f'http://localhost:{P2}/', ''))); t0 = time.time()
        ok = auf(); ruhe(); bild('ohnenetz_2_ohne'); S = J('GGOHNENETZ.S')
        ck('the server is off: the garden opens, the raised bed of before stands in it', ok and J('GBAU.state.items.length') == n > 0, f'{time.time() - t0:.0f} s, {n}')
        weg = sorted({u.split('?')[0] for u in fehlt if not u.startswith('http') and os.path.exists(os.path.join(D, u.split('?')[0]))}); ck('nothing of it is missing but what is asked anew each time', set(weg) <= {'plan.json', 'dateien.txt', 'tour.mp4', ''}, json.dumps(weg)[:900])
        ck('it knows that it came from the phone', bis('GGOHNENETZ.S.lager', 40), json.dumps(J('GGOHNENETZ.S')))
        E("GGWB.oeffne(); 0"); ck('the workshop opens, too', bis("!!window.GGWB && GGWB.an", 40)); ruhe(); bild('ohnenetz_3_werkstatt')
        ck('its program came from there, too', J("performance.getEntriesByType('resource').filter(e => /programm\\/[0-9a-f]+\\.js$/.test(e.name)).length") >= 1 and not any('programm' in u for u in fehlt), str([u for u in fehlt if 'programm' in u]))
        q = server(P2); ok = auf(); ck('the network is back: the page comes from there again', ok and bis("GGOHNENETZ.S.da && !GGOHNENETZ.S.lager", 60), json.dumps(J('GGOHNENETZ.S'))); q.shutdown(); c.close()
        # a page so old that its program is gone: it loads once more, and if that does not help it says so
        open(os.path.join(D, 'alt.html'), 'w').write(open(os.path.join(D, 'index.html'), encoding='utf8').read().replace(PROG[0], '0000000000.js')); q = server(); c, pg = seite(start=True, query='?leer'); n = [0]; pg.on('framenavigated', lambda f: n.__setitem__(0, n[0] + 1))
        pg.goto(f'http://localhost:{q.server_address[1]}/alt.html', wait_until='commit'); ok = False
        for _ in range(60):
            pg.wait_for_timeout(500); t = pg.evaluate("(document.getElementById('loading') || {}).textContent || ''")
            if 'neu laden' in t: ok = True; break
        ck('a page whose program is gone loads once more, then it says so', ok and n[0] == 2, f'{n[0]} {t[:200]}'); errs[:] = [e for e in errs if '404' not in e and 'programm' not in e]; q.shutdown(); c.close(); shutil.rmtree(AUS, ignore_errors=True)
    ck.errors(errs)
ck.done()

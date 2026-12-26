# The planner's own pages for the three longer films (film_lang.py): a still for every click (ui_plan, 1920 × 1080), or a stretch filmed with the real mouse
# (ui_weg1x, ui_formen1x, ui_genuss1x: 1280 × 720, every third picture). Where the pointer is comes along in maus.json; the cut draws it.
import base64, json, os, time

RUHIG = '#toast, #ggtipp, #npcsub, #loading { display: none !important; } * { caret-color: transparent !important; }'


class Seiten:
    def __init__(s, pg, d):
        s.pg, s.d, s.E, s.n, s.wo, s.t0 = pg, d, pg.evaluate, 0, {}, time.time(); os.makedirs(d, exist_ok=True); pg.add_style_tag(content=RUHIG)
        s.E("window.PX = (x, y, z = 0.05) => { const c = GAME.cam; c.updateMatrixWorld(); const v = new THREE.Vector3(x, FILM.g(x, y) + z, -y).project(c); return [(v.x + 1) * innerWidth / 2, (1 - v.y) * innerHeight / 2]; }; window.MITTE = q => { const e = [...document.querySelectorAll(q)].find(e => e.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; 0")
    def ruhe(s, n=8, sek=0.3):
        for _ in range(2): s.E(f'FILM.step({n}, 0.05)'); s.E('FILM.raf(3)'); time.sleep(sek)
    def bild(s, name, ziel=None):
        q = s.E(f'MITTE({json.dumps(ziel)})') if isinstance(ziel, str) else list(ziel) if ziel else None
        if isinstance(ziel, str) and not q: print('note nothing there:', name, ziel, flush=True)
        s.E('GAME.shot(); 0'); s.pg.screenshot(path=os.path.join(s.d, name + '.jpg'), type='jpeg', quality=94, timeout=300000); s.n += 1; s.wo[name] = q
        json.dump(s.wo, open(os.path.join(s.d, 'maus.json'), 'w')); print('Seite', name, q, round(time.time() - s.t0), 's', flush=True)
    def klick(s, css, n=8):
        ok = s.E(f"(q => {{ const e = [...document.querySelectorAll(q)].find(e => e.getClientRects().length); if (!e) return false; e.scrollIntoView({{ block: 'nearest' }}); e.click(); return true; }})({json.dumps(css)})")
        if not ok: print('note no button', css, flush=True)
        s.ruhe(n); return ok
    def rollt(s, css, wohin='center'): s.E(f"(e => e && e.scrollIntoView({{ block: '{wohin}' }}))(document.querySelector({json.dumps(css)})); 0"); s.ruhe(2, 0.1)
    def vor(s, x, y, r=19, az=205, el=38, quer=0):  # the place (of the drawing) in the middle of what is free between the panels
        X, Y = s.E(f"LAGE.nach({x}, {y})"); s.E(f"GG.ansicht('vogel', {{ x: {X}, y: {Y}, sofort: true }}); FILM.step(6, 0.05); GAME.orbit(LAGE.az({az}), {el}, {r}, [{X} + {quer} * Math.cos(LAGE.az({az}) * Math.PI / 180), {Y} - {quer} * Math.sin(LAGE.az({az}) * Math.PI / 180), 0.8]); 0"); s.ruhe(6)
    def flug(s): s.E("FILM.warte(() => !(window.GGANSICHT && GGANSICHT.fliegt), 40)"); s.ruhe(6)


def ui_plan(s):
    E = s.E
    E("FILM.garten(null)"); E("FILM.sommer(); FILM.uhr(990); 0"); E("FILM.licht()"); s.ruhe(10)
    s.bild('vogel', '#gghebel [data-v=plan]')
    s.klick('#gghebel [data-v=plan]'); s.flug(); s.bild('plan', '#gghebel [data-v=fuss]')
    s.klick('#gghebel [data-v=fuss]'); s.flug(); E("GAME.setView3(false); FILM.geh(...LAGE.nach(-9, 5), ...LAGE.nach(-2, -10), -4); 0"); s.ruhe(10); s.bild('fuss', '#gghebel [data-v=vogel]')
    # the library: a shelf, a group, its cards
    s.klick('#gghebel [data-v=vogel]'); s.flug(); s.klick('#ggbib [data-fach=gaerten]'); s.bild('bib', '#ggbib [data-fach=dinge]')
    s.klick('#ggbib [data-fach=dinge]'); s.bild('kacheln', '#ggbib h5[data-gruppe]')
    s.klick('#ggbib h5[data-gruppe]'); E("FILM.laden()"); s.bild('karten', '#ggbib .gg-card')
    # what is chosen stands on the right: size, colour, price – and back
    s.vor(-6.5, -9.5)
    h = E("(p => GBAU.add('laube', p[0], p[1], { az: LAGE.az(215) }))(LAGE.nach(-6, -9))"); s.ruhe(12); E(f"GG.waehle('bau', {h}); GG.neu(); 0"); s.ruhe(8); E("GAME.P.tgt && 0"); s.bild('eig', '#ggeig [data-gr]:last-of-type')
    E("(L => L[L.length - 1].click())(document.querySelectorAll('#ggeig [data-gr]')); 0"); s.ruhe(10); s.bild('gross', '#ggeig section[data-teil=stile] summary, #ggeig [data-stil-zu], #ggeig details summary')
    E("(e => { if (e && !e.open) e.querySelector('summary').click(); })([...document.querySelectorAll('#ggeig details')].find(d => d.querySelector('[data-stil]'))); 0"); s.ruhe(8); s.rollt('#ggeig [data-stil=skandi]'); s.bild('stil', '#ggeig [data-stil=skandi]')
    s.klick('#ggeig [data-stil=skandi]', 12); s.bild('farbe', '#ggtop [data-gg=undo]')
    s.klick('#ggtop [data-gg=undo]', 12); s.bild('zurueck', '#ggtop [data-gg=undo]')
    # ready-made corners and gardens
    E("FILM.stand = ''; FILM.garten(null)"); E("FILM.uhr(1050); 0"); s.vor(-5, -11, 17); s.klick('#ggbib [data-fach=ecken]'); E("FILM.laden()"); s.bild('ecken', '#ggbib .gg-card:nth-of-type(1)')
    p = E("(() => { GG.arm('szene', 'feuerplatz'); Object.assign(GGSZENEN.S, { dreh: null, g: 1 }); const p = LAGE.nach(-5, -11); GGSZENEN.lege(p[0], p[1]); GGSZENEN.setze(); FILM.step(20, 0.05); return PX(p[0], p[1]); })()"); E("FILM.laden()"); s.bild('ecke', p)
    E("FILM.stand = ''; FILM.garten(null)"); s.klick('#ggbib [data-fach=gaerten]'); E("FILM.laden()"); s.bild('gaerten', '#ggbib .gg-card:has(b:text-is("Duftgarten"))' if False else '#ggbib .gg-card:nth-of-type(4)')
    E("document.querySelector('[data-ideen-bestand=\"1\"]').click(); 0"); s.ruhe(6); E("(e => e && e.click())([...document.querySelectorAll('#ggbib summary')].find(e => /Was darf sich/.test(e.textContent))); 0"); s.ruhe(6); s.rollt('.gg-ideen-bestand', 'start'); s.bild('bleibt', '#ggbib [data-um], #ggbib details[open] .gg-chip.on, #ggbib details[open] button.on')
    E("document.querySelector('[data-ideen-bestand=\"0\"]').click(); 0"); s.ruhe(4)
    # a tea house, what it costs, who helps
    s.klick('#ggbib [data-fach=bauten]'); s.vor(-8, -13, 17, az=118, el=34, quer=-0.6); i = E("(p => GBAU.add('teehaus', p[0], p[1], { az: LAGE.az(215), genau: true, o: {} }))(LAGE.nach(-8, -13))"); s.ruhe(14); E(f"GG.waehle('bau', {i}); GG.neu(); 0"); s.ruhe(8); E("FILM.laden()"); E("(e => { for (let q = e; q; q = q.parentElement) q.scrollTop = 0; })(document.querySelector('#ggeig [data-gr]')); 0"); s.bild('tee', '#ggeig [data-gr]')
    s.klick('#ggeig [data-gr]', 12); s.bild('klein', '#ggeig [data-schau]')
    heft(s, i)
    E(f"GGSCHAU.starte({i}, {{ art: 'zuschauen', schritt: 3 }}); 0"); E("FILM.warte(() => GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da()), 90)"); s.ruhe(30); s.bild('helfer', '#p-3d [data-trupp="4"]')
    s.klick('#p-3d [data-trupp="4"]', 20); s.bild('helfer4', '#p-3d [data-trupp="4"]'); E("GGSCHAU.ende(); 0"); s.ruhe(20)


def heft(s, i):
    """Three pages of the building booklet, as sheets over the garden."""
    E = s.E; h = E(f"GGHEFT.machen({i}).then(r => r && r.html)"); q = s.pg.context.browser.new_page(viewport={'width': 900, 'height': 1300}, device_scale_factor=1.5); q.set_content(h); L = q.query_selector_all('section.seite')
    T = q.evaluate("[...document.querySelectorAll('section.seite')].map(e => e.innerText.replace(/\\s+/g, ' ').slice(0, 90))"); [print('Heft', k, t, flush=True) for k, t in enumerate(T)]
    import re; nach = lambda w, ab=0: next((k for k, t in enumerate(T) if k >= ab and re.search(w, t, re.I)), min(ab, len(T) - 1)); wahl = [nach('Holz|Material|Zuschnitt', 1), 0, nach(r'Schritt \d|Pfosten|Balken', 3)]; B = [base64.b64encode(L[k].screenshot(type='jpeg', quality=93)).decode() for k in wahl]; q.close()
    E("""B => { const d = document.createElement('div'); d.id = 'filmheft'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(18,26,18,.42);backdrop-filter:blur(9px)';
      [[-31, 5.4, -6], [0, 0, 0], [31, 5.4, 6]].forEach(([x, y, w], i) => { const m = new Image(); m.src = 'data:image/jpeg;base64,' + B[i]; m.style.cssText = `position:absolute;height:${i === 1 ? 84 : 76}vh;left:50%;top:50%;transform:translate(-50%,-50%) translate(${x}vh,${y}vh) rotate(${w}deg);box-shadow:0 2.6vh 7vh rgba(0,0,0,.5);z-index:${i === 1 ? 2 : 1}`; d.append(m); }); document.body.append(d); return Promise.all([...d.children].map(m => m.decode())); }""", B)
    s.bild('heft'); E("document.getElementById('filmheft').remove(); 0")


def ui_zaun(s):
    E = s.E; E("FILM.stand = ''; FILM.garten(null)"); E("FILM.sommer(); FILM.uhr(1000); 0"); s.ruhe(6); E("GGLUFT.oeffne('zaun', {}); 0"); s.ruhe(14, 1.5); s.bild('zaun'); E("GGLUFT.zeige(false); 0")


def ui_wald(s):
    E = s.E
    E("FILM.garten('waldgarten')"); E("FILM.sommer(); FILM.uhr(990); 0"); E("FILM.licht()"); s.ruhe(10); E("FILM.laden()")
    for w, name in (('miteinander', 'netz'), ('essen', 'ernte')):
        s.klick('#ggtop [data-gg=werkzeuge]'); s.klick(f'#ggpop [data-w={w}]', 12); s.ruhe(12); s.bild(name)
    E("GG.fenster && 0; GAME.P.mode"); s.klick('#ggtop [data-gg=werkzeuge]'); s.klick('#ggpop [data-knopf=versorgung]', 12); s.bild('versorgung')
    s.rollt('#p-3d [data-stufe]', 'start'); s.bild('stufen'); s.rollt('#p-3d [data-stufe="winter"]', 'center'); s.bild('stufen2')
    s.klick('#ggtop [data-gg=werkzeuge]'); s.klick('#ggpop [data-knopf=wochenende]', 12)
    print('Wochenende', E("""(() => { const w = [...document.querySelectorAll('select')].filter(e => e.getClientRects().length && e.options.length > 2 && !/angefangen/.test(e.textContent)); return w.map(e => [...e.options].map(o => o.textContent.trim()).join(' | ')).join(' || '); })()""")[:700], flush=True)
    E("""(() => { for (const e of document.querySelectorAll('select')) { if (!e.getClientRects().length) continue; const o = [...e.options].find(o => /Holzdeck|Terrasse|Deck/.test(o.textContent)); if (o) { e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true })); break; } } })()"""); s.ruhe(12); s.bild('wochenende')
    s.klick('#ggtop [data-gg=listen]'); s.bild('liste', '#ggpop [data-akt=massplan]')


# ---- filmed with the real mouse: every third picture, where the mouse is for all of them ----
def strecke(s, sek, je, takt=3, tasten=None):
    """je(k): the pointer's place [x, y] and whether it is pressed, for k from 0 to 1. tasten: {picture: key}"""
    N = round(sek * 25); spur, unten, war = [], False, False
    for n in range(N):
        if n in (tasten or {}): s.pg.keyboard.press(tasten[n])
        x, y, druck = je(n / (N - 1)); s.pg.mouse.move(x, y); spur.append([round(x, 1), round(y, 1), int(bool(druck))])
        if druck == 'klick':  # (a real click is short; here a picture takes seconds)
            if not war: s.pg.mouse.click(x, y); war = True
            druck = False
        if druck and not unten: s.pg.mouse.down(); unten = True
        if unten and not druck: s.pg.mouse.up(); unten = False
        s.E('FILM.step(1, 0.04)')
        if n % takt == 0 or n == N - 1:
            s.E('FILM.raf(2)'); s.E('GAME.shot(); 0'); s.pg.screenshot(path=os.path.join(s.d, f'{n:05d}.jpg'), type='jpeg', quality=93, timeout=300000); s.n += 1
            if n % 30 == 0: print(os.path.basename(s.d), n, round(time.time() - s.t0), 's', flush=True)
    json.dump(spur, open(os.path.join(s.d, 'spur.json'), 'w'))


def zieht(s, sek, typ, punkte, zu=False, davor=0.16, danach=0.8, blick=(-5.5, -9), o=None, r=25):
    """A path, a hedge, a bed drawn along these points of the drawing: the pointer comes, is pressed, draws, lets go."""
    E = s.E; E("FILM.stand = ''; FILM.garten(null)"); E("FILM.sommer(); FILM.uhr(1000); 0"); x, y = E(f"LAGE.nach({blick[0]}, {blick[1]})")
    E(f"GG.ansicht('vogel', {{ x: {x}, y: {y}, sofort: true }}); FILM.step(8, 0.05); GAME.orbit(LAGE.az(205), 46, {r}, [{x}, {y}, 0]); 0"); s.klick('#ggbib [data-fach=wege]'); E(f"GG.arm('bau', '{typ}'); 0")
    if o: E(o)
    s.ruhe(10); E("FILM.licht()"); E("FILM.laden()"); P = [E(f"PX(...LAGE.nach({a}, {b}))") for a, b in punkte]
    if zu: P.append([P[0][0] + 3, P[0][1] + 2])
    # an even pace along the points, rounded
    [print('note the point lies under a panel', p, flush=True) for p in P if E(f"(document.elementFromPoint({p[0]}, {p[1]}) || {{}}).tagName") != 'CANVAS']
    Q = [E(f"FILM.bahn({json.dumps(P)}, {i / 80})") for i in range(81)]; L = [0]
    for a, b in zip(Q, Q[1:]): L.append(L[-1] + ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5)
    def auf(k):
        d = max(0, min(1, k)) * L[-1]; i = next((i for i in range(80) if L[i + 1] >= d), 79); t = (d - L[i]) / max(1e-6, L[i + 1] - L[i]); return Q[i][0] + (Q[i + 1][0] - Q[i][0]) * t, Q[i][1] + (Q[i + 1][1] - Q[i][1]) * t
    w = lambda k: k * k * (3 - 2 * k)
    def je(k):
        if k < davor: t = w(k / davor); return 300 + (Q[0][0] - 300) * t, 560 + (Q[0][1] - 560) * t, False
        if k < danach: return (*auf((k - davor) / (danach - davor)), True)
        x, y = auf(1); return x + 26 * w((k - danach) / (1 - danach)), y + 20 * w((k - danach) / (1 - danach)), False
    s.pg.mouse.move(300, 560); strecke(s, sek, je)


def ui_weg1x(s): zieht(s, 8.8, 'weg-frei', [(-9.8, 0.5), (-7.4, -2.4), (-7.2, -6.2), (-8.8, -10), (-6.5, -14.5), (-1, -15.5), (2.5, -12)], danach=0.72)
def ui_beet1x(s): zieht(s, 2.8, 'beet-frei', [(-12, -6), (-8.5, -4.2), (-4.5, -5.5), (-4.2, -9), (-8, -10.8), (-11.8, -9.5)], zu=True, davor=0.08, danach=0.68)
def ui_hecke1x(s): zieht(s, 2.8, 'hecke-frei', [(-9.8, -1.5), (-8.2, -5.2), (-4.6, -6.4), (-1.6, -9), (-0.6, -13.6)], davor=0.08, danach=0.66)
def ui_teich1x(s): zieht(s, 3.2, 'teich-frei', [(-11, -8), (-7.5, -5.5), (-3.2, -6.5), (-1.8, -10), (-5, -12.8), (-9.5, -12)], zu=True, davor=0.08, danach=0.66)


def ui_genuss1x(s):
    """The button „Genießen“: all menus vanish, one stands in the garden."""
    E = s.E; E("FILM.garten('haengematte')"); E("FILM.sommer(); FILM.uhr(1000); 0"); E("FILM.tourAus(); FILM.licht()"); s.ruhe(10); E("FILM.laden()"); x, y = E("MITTE('#ggtop [data-genuss]')"); w = lambda k: k * k * (3 - 2 * k)
    s.pg.mouse.move(760, 430); strecke(s, 7.6, lambda k: (760 + (x - 760) * w(min(1, k / 0.22)), 430 + (y - 430) * w(min(1, k / 0.22)), 0.25 < k < 0.265))


def ui_kueche1x(s):
    """The basket is set down on the worktop of the bungalow: the kitchen says what can be made of it."""
    E = s.E; E("FILM.stand = ''; FILM.garten('haengematte')"); E("FILM.sommer(); GGERNTE.datum(228); FILM.uhr(1080); 0"); E("FILM.fuss()"); E("GGERNTE.Z.korb.length = 0; FILM.korb(); GGERNTE.U.trage = true; 0"); E("FILM.genuss()")
    E("(() => { const B = GGERNTEKUECHE.B, p = B.imHaus(1.36, 1.28, 0.14), q = B.imHaus(1.36, 2.28, 0.14); FILM.platz ? 0 : 0; GAME.P.x = p.x; GAME.P.y = -p.z; GAME.P.feet = 0.14; GAME.P.yaw = Math.atan2(q.x - p.x, -(q.z - p.z)) * 180 / Math.PI; GAME.P.pitch = -36; })(); 0")
    E("FILM.licht()"); E("FILM.step(10, 0.05); FILM.warte(() => GGKORB.zustand().hinweis, 30)"); s.ruhe(4); s.pg.mouse.move(640, 700); strecke(s, 6.8, lambda k: (640, 700, False), 2, {26: 'q'}); print('Küche', E("JSON.stringify(GGKOCHEN.zustand().vorschlaege)"), flush=True)


def ui_zurueck1x(s):
    """Escape: the menus are back, the garden is as one left it."""
    E = s.E; E("FILM.stand = ''; FILM.garten('haengematte')"); E("FILM.sommer(); FILM.uhr(1000); 0"); E("FILM.fuss()"); E("FILM.genuss()"); E("GAME.setView3(false); FILM.geh(...LAGE.nach(-1.5, -6.5), ...LAGE.nach(-5, -14), -5); 0"); E("FILM.licht()"); s.ruhe(6); E("FILM.laden()")
    s.pg.mouse.move(640, 700); strecke(s, 6.8, lambda k: (640, 700, False), 2, {30: 'Escape'}); s.ruhe(4); print('Modus', E("document.body.className + ' ' + GAME.P.mode"), flush=True)


def ui_baum1x(s):
    """A tree of today is drawn to where it really stands, with the mouse, in the bird's view."""
    E = s.E; E("FILM.stand = ''; FILM.garten(null)"); E("FILM.sommer(); FILM.uhr(1000); 0"); w = lambda k: max(0, min(1, k)) ** 2 * (3 - 2 * max(0, min(1, k)))
    t = E("(() => { const t = GPLAN.site().trees.find(q => q[4] === 'apple'); return { x: +t[0], y: +t[1], h: +t[3] || 6 }; })()"); print('Baum', t, E(f"LAGE.zurueck({t['x']}, {t['y']})"), flush=True)
    E(f"GG.ansicht('vogel', {{ x: {t['x']}, y: {t['y']}, sofort: true }}); FILM.step(8, 0.05); GAME.orbit(LAGE.az(25), 42, 30, [{t['x']} + 1.5, {t['y']}, 0]); 0"); s.ruhe(8); E("FILM.licht()"); E("FILM.laden()")
    a = E(f"PX({t['x']}, {t['y']}, {0.6 * t['h']})")
    tr = E("""([x, y, tx, ty]) => { const cv = document.querySelector('#stage canvas'), T = p => GGBEST.treffer({ target: cv, clientX: p[0], clientY: p[1], button: 0 }); let andere = '';
      for (let a = 0; a <= 150; a += 6) for (let i = 0; i < (a ? 12 : 1); i++) { const p = [x + Math.cos(i * 0.5236) * a, y + Math.sin(i * 0.5236) * a], g = T(p); if (!g) continue; if (g.art === 'baum') { const b = BAUMREG.get(g.id) || {}; return { p, id: g.id, x: b.x, y: b.y, tx, ty }; } andere = g.art + ' ' + g.id; } return { andere }; }""", [a[0], a[1], t['x'], t['y']]); print('Treffer', tr, flush=True)
    if tr.get('p'): a = tr['p']
    f, g = E(f"PX({t['x']}, {t['y']})"), E(f"PX({t['x']} - 3.6, {t['y']} + 2.6)"); q = [a[0] + g[0] - f[0], a[1] + g[1] - f[1]]; v = [a[0] + 250, a[1] + 190]
    def je(k):
        if k < 0.24: u = w(k / 0.24); return v[0] + (a[0] - v[0]) * u, v[1] + (a[1] - v[1]) * u, False
        if k < 0.34: return a[0], a[1], 'klick' if 0.25 < k < 0.29 else False
        if k < 0.8: u = w((k - 0.38) / 0.38); return a[0] + (q[0] - a[0]) * u, a[1] + (q[1] - a[1]) * u, k > 0.355
        return q[0], q[1], False
    s.pg.mouse.move(*v); strecke(s, 4.8, je); print('gewählt', E('JSON.stringify(GG.sel ? { art: GG.sel.art, id: GG.sel.id } : null)'), E("(() => { const t = GPLAN.site().trees.find(q => q[4] === 'apple'); return LAGE.zurueck(+t[0], +t[1]).map(v => v.toFixed(2)).join(); })()"), flush=True)


def ui_werk(s):
    """The workshop: what a board costs today, with the ideas beyond, the hall's plan, what to buy when. The production's sheet is shown larger than on the screen."""
    E = s.E; s.pg.add_style_tag(content='#ggfertigung { zoom: 1.45 }')
    E("FILM.stand = ''; FILM.garten(null)"); E("FILM.tag(6, 10, 985); 0"); E("GGFERTIGUNG.zeige(true); 0"); s.ruhe(10, 0.5); s.vor(-1.1, -26, 13, az=25, el=25, quer=2.9); s.ruhe(6); E("FILM.licht()"); E("FILM.laden()")
    s.klick('#ggfertigung [data-br="nimm:398x250x30"]'); s.klick('#ggfertigung [data-stufe=heute]', 12); s.bild('kosten', '#ggfertigung [data-stufe=ideen]')
    s.klick('#ggfertigung [data-stufe=ideen]', 12); s.bild('ideen'); s.bild('vergleich')
    # the purchase plan further down
    s.klick('#ggfertigung [data-stufe=heute]', 6); E("(e => e && e.scrollIntoView({ block: 'start' }))(document.querySelector('#ggfertigung .ffk')); 0"); s.ruhe(6, 0.5); s.bild('kauf')
    E("(e => e && e.scrollIntoView({ block: 'center' }))([...document.querySelectorAll('#ggfertigung .ffk .ffk-k')].find(e => /Portalfräse/.test(e.textContent))); 0"); s.ruhe(6, 0.4); s.bild('kauf2')
    E("GGFERTIGUNG.zeige(false); 0"); E("FILM.stand = ''; FILM.werkstatt()"); E("FILM.uhr(985); GGWB.schritt('plan'); 0"); s.ruhe(12, 0.5); E("FILM.licht()"); E("FILM.laden()"); s.bild('halle', '#ggwb [data-wbo]:nth-of-type(1)')


SEITEN = dict(ui_werk=ui_werk, ui_zaun=ui_zaun, ui_kueche1x=ui_kueche1x, ui_zurueck1x=ui_zurueck1x, ui_baum1x=ui_baum1x, ui_plan=ui_plan, ui_wald=ui_wald, ui_weg1x=ui_weg1x, ui_beet1x=ui_beet1x, ui_hecke1x=ui_hecke1x, ui_teich1x=ui_teich1x, ui_genuss1x=ui_genuss1x)


def zeichne(pg, out, was):
    z = 0
    for name in was.split(','):
        q = name.split('/')[0]; s = Seiten(pg, os.path.join(out, q)); SEITEN[q](s); z += s.n
    return z

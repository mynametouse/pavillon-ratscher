# The planner's own pages for the three longer films (film_lang.py): a still for every click (ui_plan, 1920 × 1080), or a stretch filmed with the real mouse
# (ui_weg1x, ui_formen1x, ui_genuss1x: 1280 × 720, every third picture). Where the pointer is comes along in maus.json; the cut draws it.
import json, os, time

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
    def flug(s): s.E("FILM.warte(() => !(window.GGANSICHT && GGANSICHT.fliegt), 40)"); s.ruhe(6)


def ui_plan(s):
    E = s.E
    E("FILM.garten(null)"); E("FILM.sommer(); FILM.uhr(990); 0"); E("FILM.licht()"); s.ruhe(10)
    s.bild('vogel', '#gghebel [data-v=plan]')
    s.klick('#gghebel [data-v=plan]'); s.flug(); s.bild('plan', '#gghebel [data-v=fuss]')
    s.klick('#gghebel [data-v=fuss]'); s.flug(); E("GAME.setView3(false); FILM.geh(...LAGE.nach(-9, 5), ...LAGE.nach(-2, -10), -4); 0"); s.ruhe(10); s.bild('fuss', '#gghebel [data-v=vogel]')
    # the library: a shelf, a group, its cards
    s.klick('#gghebel [data-v=vogel]'); s.flug(); s.klick('#ggbib [data-fach=gaerten]'); s.bild('bib', '#ggbib [data-fach=dinge]')
    s.klick('#ggbib [data-fach=dinge]'); s.bild('kacheln', '#ggbib .gg-kacheln button, #ggbib [data-kachel], #ggbib .gg-kachel')
    s.klick('#ggbib .gg-kacheln button, #ggbib [data-kachel], #ggbib .gg-kachel'); s.bild('karten', '#ggbib .gg-grid:not([hidden]) .gg-card')
    # what is chosen stands on the right: size, colour, price – and back
    h = E("(p => GBAU.add('laube', p[0], p[1], { az: LAGE.az(215) }))(LAGE.nach(-6, -9))"); s.ruhe(12); E(f"GG.waehle('bau', {h}); GG.neu(); 0"); s.ruhe(8); E("GAME.P.tgt && 0"); s.bild('eig', '#ggeig [data-gr]:last-of-type')
    E("(L => L[L.length - 1].click())(document.querySelectorAll('#ggeig [data-gr]')); 0"); s.ruhe(10); s.bild('gross', '#ggeig section[data-teil=stile] summary, #ggeig [data-stil-zu], #ggeig details summary')
    E("(e => { if (e && !e.open) e.querySelector('summary').click(); })([...document.querySelectorAll('#ggeig details')].find(d => d.querySelector('[data-stil]'))); 0"); s.ruhe(8); s.rollt('#ggeig [data-stil=schwedenrot]'); s.bild('stil', '#ggeig [data-stil=schwedenrot]')
    s.klick('#ggeig [data-stil=schwedenrot]', 12); s.bild('farbe', '#ggtop [data-gg=undo]')
    s.klick('#ggtop [data-gg=undo]', 12); s.bild('zurueck', '#ggtop [data-gg=undo]')
    # ready-made corners and gardens
    E("FILM.stand = ''; FILM.garten(null)"); E("FILM.uhr(1050); 0"); s.klick('#ggbib [data-fach=ecken]'); E("FILM.laden()"); s.bild('ecken', '#ggbib .gg-card:nth-of-type(1)')
    p = E("(() => { GG.arm('szene', 'feuerplatz'); Object.assign(GGSZENEN.S, { dreh: null, g: 1 }); const p = LAGE.nach(-5, -11); GGSZENEN.lege(p[0], p[1]); GGSZENEN.setze(); FILM.step(20, 0.05); return PX(p[0], p[1]); })()"); E("FILM.laden()"); s.bild('ecke', p)
    E("FILM.stand = ''; FILM.garten(null)"); s.klick('#ggbib [data-fach=gaerten]'); E("FILM.laden()"); s.bild('gaerten', '#ggbib .gg-card:has(b:text-is("Duftgarten"))' if False else '#ggbib .gg-card:nth-of-type(4)')
    E("document.querySelector('[data-ideen-bestand=\"1\"]').click(); 0"); s.ruhe(6); E("(e => e && e.click())([...document.querySelectorAll('#ggbib summary')].find(e => /Was darf sich/.test(e.textContent))); 0"); s.ruhe(6); s.rollt('.gg-ideen-bestand', 'start'); s.bild('bleibt', '#ggbib [data-um], #ggbib details[open] .gg-chip.on, #ggbib details[open] button.on')
    E("document.querySelector('[data-ideen-bestand=\"0\"]').click(); 0"); s.ruhe(4)
    # a tea house, what it costs, who helps
    s.klick('#ggbib [data-fach=bauten]'); i = E("(p => GBAU.add('teehaus', p[0], p[1], { az: LAGE.az(215), genau: true, o: {} }))(LAGE.nach(-8, -13))"); s.ruhe(14); E(f"GG.waehle('bau', {i}); GG.neu(); 0"); s.ruhe(8); E("FILM.laden()"); s.bild('tee', '#ggeig [data-gr]')
    s.klick('#ggeig [data-gr]', 12); s.bild('klein', '#ggeig [data-eb], #ggeig [data-schau], #ggeig .gg-eb button')
    E(f"GBAU.undo ? 0 : 0; GGSCHAU.starte({i}, {{ art: 'zuschauen', schritt: 3 }}); 0"); E("FILM.warte(() => GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da()), 90)"); s.ruhe(30); s.bild('helfer', '#p-3d [data-trupp="4"]')
    s.klick('#p-3d [data-trupp="4"]', 20); s.bild('helfer4', '#p-3d [data-trupp="4"]'); E("GGSCHAU.ende(); 0"); s.ruhe(20)


def ui_wald(s):
    E = s.E
    E("FILM.garten('waldgarten')"); E("FILM.sommer(); FILM.uhr(990); 0"); E("FILM.licht()"); s.ruhe(10); E("FILM.laden()")
    for w, name in (('miteinander', 'netz'), ('essen', 'ernte')):
        s.klick('#ggtop [data-gg=werkzeuge]'); s.klick(f'#ggpop [data-w={w}]', 12); s.ruhe(12); s.bild(name)
    E("GG.fenster && 0; GAME.P.mode"); s.klick('#ggtop [data-gg=werkzeuge]'); s.klick('#ggpop [data-knopf=versorgung]', 12); s.bild('versorgung')
    s.rollt('#p-3d [data-stufe]', 'start'); s.bild('stufen'); s.rollt('#p-3d [data-stufe="winter"]', 'center'); s.bild('stufen2')
    s.klick('#ggtop [data-gg=werkzeuge]'); s.klick('#ggpop [data-knopf=wochenende]', 12); s.bild('wochenende')
    s.klick('#ggtop [data-gg=listen]'); s.bild('liste', '#ggpop [data-akt=massplan]')


# ---- filmed with the real mouse: every third picture, where the mouse is for all of them ----
def strecke(s, sek, je, takt=3):
    """je(k): the pointer's place [x, y] and whether it is pressed, for k from 0 to 1."""
    N = round(sek * 25); spur, unten = [], False
    for n in range(N):
        x, y, druck = je(n / (N - 1)); s.pg.mouse.move(x, y); spur.append([round(x, 1), round(y, 1), int(druck)])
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


def ui_weg1x(s): zieht(s, 8.8, 'weg-frei', [(-14, 1), (-9.5, -1), (-7.5, -5.5), (-9, -10), (-6.5, -14.5), (-1, -15.5), (2.5, -12)], danach=0.72)
def ui_beet1x(s): zieht(s, 2.8, 'beet-frei', [(-12, -6), (-8.5, -4.2), (-4.5, -5.5), (-4.2, -9), (-8, -10.8), (-11.8, -9.5)], zu=True, davor=0.08, danach=0.68)
def ui_hecke1x(s): zieht(s, 2.8, 'hecke-frei', [(-14, -3), (-10, -5.5), (-5, -5), (-1, -8), (0.5, -13)], davor=0.08, danach=0.66)
def ui_teich1x(s): zieht(s, 3.2, 'teich-frei', [(-11, -8), (-7.5, -5.5), (-3.2, -6.5), (-1.8, -10), (-5, -12.8), (-9.5, -12)], zu=True, davor=0.08, danach=0.66)


def ui_genuss1x(s):
    """The button „Genießen“: all menus vanish, one stands in the garden."""
    E = s.E; E("FILM.garten('haengematte')"); E("FILM.sommer(); FILM.uhr(1000); 0"); E("FILM.tourAus(); FILM.licht()"); s.ruhe(10); E("FILM.laden()"); x, y = E("MITTE('#ggtop [data-genuss]')"); w = lambda k: k * k * (3 - 2 * k)
    s.pg.mouse.move(760, 430); strecke(s, 7.6, lambda k: (760 + (x - 760) * w(min(1, k / 0.22)), 430 + (y - 430) * w(min(1, k / 0.22)), 0.25 < k < 0.265))


SEITEN = dict(ui_plan=ui_plan, ui_wald=ui_wald, ui_weg1x=ui_weg1x, ui_beet1x=ui_beet1x, ui_hecke1x=ui_hecke1x, ui_teich1x=ui_teich1x, ui_genuss1x=ui_genuss1x)


def zeichne(pg, out, was):
    z = 0
    for name in was.split(','):
        q = name.split('/')[0]; s = Seiten(pg, os.path.join(out, q)); SEITEN[q](s); z += s.n
    return z

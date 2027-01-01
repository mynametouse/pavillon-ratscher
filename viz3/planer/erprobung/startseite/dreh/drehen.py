"""drehen.py <take> [second …]: films one take of the minute in the 3D garden, 25 pictures a second → $ARBEIT/film/<take>_####.jpg; with seconds: only those, to look at.
   heute the garden of today · eins, zwei, drei the three proposals (drei goes on: up the steps, the apple tree, the evening) · winter · plan the printed sheets on a table (after papier.py)"""
import base64, json, math, sys, time
from bahn import TISCHWEG, cl, kurve, oben, so, zu_fuss
from ort import ARBEIT, FILM, FPS, GRENZE, H, HIER, W
from szene import Szene, browser
VON_BIS = {'heute': (10., 23.4), 'eins': (20.4, 28.4), 'zwei': (25.4, 33.4), 'drei': (30.4, 48.4), 'winter': (47.4, 50.8), 'plan': (49.8, 60.)}
VORLAGE = {'eins': 'selbstversorger', 'zwei': 'modern', 'drei': 'naturgarten', 'winter': 'naturgarten', 'plan': 'naturgarten'}
# the waves: when a garden begins to come, how long the wave runs, how far (metres) and from where
WELLE = {'eins': 20.4, 'zwei': 25.4, 'drei': 30.4}; LANG, WEIT, MITTE = 2.9, 36., (.5, -5.5)
radius = lambda take, t: WEIT * so(cl((t - WELLE[take]) / LANG)) if take in WELLE else 1e3
# the clock: morning, from second 43 to blue hour
MORGEN, ABEND, DUNKELT, STUNDE = 10.5, 21.78, 2.9, 43.
def uhr(t): f = cl((t - STUNDE) / DUNKELT); return MORGEN + (ABEND - MORGEN) * so(f)
# the apple tree somebody sets on the way up: one click, and it grows ten years while one walks on
BAUM, SETZT, WAECHST = (8.6, -1.6), 39.2, 2.9
alter = lambda t: 10 * so(cl((t - SETZT) / WAECHST)) ** .85
# a string of lights round the terrace, as one hangs it up with two clicks
KETTE = (((4.9, -8.9), (10.4, -8.6)), ((10.4, -8.6), (10.2, -1.2)), ((10.2, -1.2), (2.7, -.75)))
# the table in the meadow (x, y, turned), on it: (sheet, along, across, turned, layer, which corner lifts) and the limbs of a folding rule (from cm, along, across, turned)
TISCH = (7.3, .9, 8)
BLAETTER = [(8, .355, .035, 7, 0, 1, 1), (0, -.365, .03, -7, 0, 0, 0), (10, .13, -.02, -3.5, 1, 1, 0), (4, -.115, .0, 2, 2, 0, 1)]
STAB = [(0, -.30, -.245, 3), (20, -.093, -.236, -7), (40, .105, -.236, 6)]


def naturgarten(s, baum):
    for a, c in KETTE: s.E(f"GGZEICHNEN.neu('lichterkette-frei', [{list(a)}, {list(c)}], {{ kette: 'birnen' }}, {{ b: 0.2 }}); 0")
    # (a tree planned for a later year is not there yet: that is how it waits for the click, and how it keeps its shade off the table)
    s.E(f"window.BI = GPLAN.add('apfel-rebella', {BAUM[0]}, {BAUM[1]}, {{ quiet: true }}); GPLAN.state.items[BI].jahr = GPLAN.year() + {0 if baum else 20}; GPLAN.view3d(); 0"); s.schritte(6); s.ruhig(12)


def tisch(s):
    """a mown spot in the meadow, the table on it, the sheets and the rule on the table → where a place on the table is in the garden"""
    s.pg.route('**/blatt/*.png', lambda r: r.fulfill(path=f"{ARBEIT}/papier/tisch_{r.request.url.split('/')[-1]}", content_type='image/png'))
    x, y, az = TISCH; c, si = math.cos(math.radians(az)), math.sin(math.radians(az)); s.E(open(HIER + '/tisch.js', encoding='utf8').read())
    i = s.E(f"(() => {{ GGZEICHNEN.neu('weg-frei', [[{x - .7 * c}, {y + .7 * si}], [{x + .7 * c}, {y - .7 * si}]], {{ belag: 'gras' }}, {{ b: 1 }}); return GBAU.mehrere(add => add({{ typ: 'ding', x: {x}, y: {y}, az: {az}, o: {{ w: 1.3, d: 0.9, h: 0.74, moebel: [{{ d: 'tisch-holz', x: 0, y: 0, az: 0 }}] }} }}))[0]; }})()")
    s.schritte(8); s.ruhig(12); s.E(f"TISCH.auf(); TISCH.platte({i}); TISCH.T.z = KERN.ground({x}, {y}) + 0.742; TISCH.holz({i}, .56, .80, .98); 0")
    for n, a, b, g, l, e1, e2 in BLAETTER: s.pg.evaluate(f'TISCH.blatt({n}, {a}, {b}, {g}, {l}, [{e1}, {e2}]).then(() => 0)')
    for v, a, b, g in STAB: s.E(f'TISCH.stab({v}, {a}, {b}, {g}, .0085); 0')
    return lambda a, b, h=0: s.J(f'TISCH.ort({a}, {b}, {h})')


def dreh(b, take, nur=()):
    von, bis = VON_BIS[take]; T = list(nur) or [i / FPS for i in range(round(von * FPS), round(bis * FPS))]; s = Szene(b, W, H); s.uhr(MORGEN)
    if take in VORLAGE: s.vorlage(VORLAGE[take])
    if VORLAGE.get(take) == 'naturgarten': naturgarten(s, take == 'winter')
    if take == 'plan':
        ort = tisch(s)
        def wo(t): v = kurve(TISCHWEG, t); return ort(v[0], v[1], v[2]), ort(v[3], v[4]), v[5], None
    else:
        weg = zu_fuss(lambda x, y: s.E(f'KERN.ground({x}, {y})'))
        def wo(t): v = kurve(weg, t); return oben(t) if t <= 34. else (v[0:3], v[3:6], v[6], None)
    if take == 'winter': s.E("GGSZENEN.anblick('winter'); CLOCK.t += 26; DN.update(true); 0"); s.schritte(40)
    welle = take in WELLE; einzeln = welle
    if welle: s.E(f'FILM.bereit({MITTE[0]}, {MITTE[1]}); 0')  # (every thing on its own, so that it can come up out of the ground)
    # everything the way shows is loaded once before the first picture
    for t in T if nur else [T[0] + (T[-1] - T[0]) * k / 6 for k in range(7)]: s.stell(*wo(t)); s.schritte(3); s.ruhig(15)
    if welle: s.E(f'FILM.steig({radius(take, T[0])}, 6); 0')
    s.stell(*wo(T[0])); s.schritte(6); P = {}; t0 = time.time()
    for n, t in enumerate(T):
        blick = s.blick(*wo(t)); steigt = welle and t < WELLE[take] + LANG + .6; waechst = take == 'drei' and t >= SETZT; js = ''
        if nur: s.E(blick + ' 0'); s.schritte(2); s.ruhig(12)
        if steigt: js += f'FILM.steig({radius(take, t)}, 6);'
        elif einzeln: js += 'FILM.steig(1e3, 6); GBBUENDEL.schalte(true);'; einzeln = False
        if waechst and (nur or t <= SETZT + WAECHST + .1): js += f'GPLAN.state.items[BI].jahr = GPLAN.year() + 10 - {alter(t)}; GPLAN.view3d();'
        # (the lamps would wait for chance to go on one by one)
        if take == 'drei' and t >= STUNDE: js += f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {uhr(t)} * 60; DN.update(true); {'GGABEND.alle(true);' if uhr(t) >= 21.2 else ''} GGABEND.sofort();"
        licht = 'TISCH.licht();' if take == 'plan' else ''
        u = s.E(f"(() => {{ {licht} {js} {blick} GAME.step(0.04); {blick} {licht} {'FILM.markiere();' if steigt or waechst else ''} return FILM.bild(0.95); }})()")
        # where the picture shows the border and the place of the tree: schnitt.py draws there
        if take == 'heute' and t < 15: P[round(t * FPS)] = s.J(f'FILM.rand({json.dumps(GRENZE)})')
        if take == 'drei' and 38 <= t < 44: P[round(t * FPS)] = s.J(f"FILM.punkte({json.dumps([[*BAUM, 0], [*BAUM, 1]] + [[BAUM[0] + math.cos(k / 32 * math.pi) * 1.1, BAUM[1] + math.sin(k / 32 * math.pi) * 1.1, .03] for k in range(64)])})")
        open(f'{FILM}{take}_{round(t * FPS):04d}.jpg', 'wb').write(base64.b64decode(u.split(',')[1]))
        if n % 50 == 0: s.sag(f'{t:.2f}', f'{(time.time() - t0) / (n + 1):.2f} s a picture')
    if P and not nur: json.dump(P, open(f"{FILM}{'rand' if take == 'heute' else 'baum'}.json", 'w'))
    s.sag('done'); s.zu()


if __name__ == '__main__':
    with browser() as b: dreh(b, sys.argv[1], [float(x) for x in sys.argv[2:]])

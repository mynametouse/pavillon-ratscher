"""stand.py <quer | hoch> [part …]: the still pictures of the landing page (docs/planer/landingpage.md), each wide for a computer and tall for a telephone → $ARBEIT/stand/<name>-<quer | hoch>.png
     held: one place in the garden four times, to the point: today, planned, in the evening, in the snow · fenster: the view out of the house on today's garden and on three proposals
     gast: guests round the fire · schluss: the way home
   stand.py packen: out of them the pictures of the page (../bilder/)
   The camera stands level and the picture is shifted instead (as with an architect's camera): walls stay upright, and there is sky for the words"""
import base64, io, math, os, sys, time
from PIL import Image
from drehen import naturgarten
from ort import ARBEIT, HIER
from schnitt import ton
from szene import Szene, browser
OUT = os.path.join(ARBEIT, 'stand', ''); os.makedirs(OUT, exist_ok=True)
VORMITTAG, NACHMITTAG, ABEND = 10.5, 15.2, 21.78
FEUER = (10.9, -2.)  # (here the guests stand together at half past nine)
# for each place: the picture's size, where the camera stands (x, y, over the ground), where it looks, angle of view, how far to the right of the middle and how far below it the picture's middle sits
ORTE = {
    'quer': {'held': ((1920, 1000), (13.8, -5.4, 1.5), (3, -5.15), 61, .23, .17), 'fenster': ((1600, 860), (5.6, -5.3, 4.8), (20, -1.2), 66, .0, -.3),
             'gast': ((1920, 1000), (15.5, .44, 1.35), FEUER, 52, .17, .12), 'schluss': ((1920, 1000), (21.0, -1.0, 1.6), (3, -5.5), 50, .18, .2)},
    'hoch': {'held': ((900, 1800), (15.4, -6.4, 1.5), (3, -4.6), 82, .04, .13), 'fenster': ((900, 1000), (5.6, -5.3, 4.8), (20, -1.2), 72, .0, -.28),
             'gast': ((900, 1400), (15.84, .63, 1.35), FEUER, 64, .0, .02), 'schluss': ((900, 1500), (21.0, -1.0, 1.6), (3, -5.5), 74, .05, .16)}}


def stand(b, form, nur=()):
    O = ORTE[form]; s = Szene(b, *(n + 8 for n in O['held'][0])); da = [O['held'][0]]; will = lambda t: not nur or t in nur; bod = lambda x, y: s.E(f'KERN.ground({x}, {y})')

    def nimm(name, ort, abend=False):
        g, p, q, f, sx, sy = O[ort]; P = [p[0], p[1], bod(p[0], p[1]) + p[2]]; Q = [q[0], q[1], P[2]]
        if g != da[0]: s.pg.set_viewport_size({'width': g[0] + 8, 'height': g[1] + 8}); s.pg.wait_for_timeout(800); s.schritte(6); da[0] = g
        s.E(f'FILM.K.sx = {sx}; FILM.K.sy = {sy}; 0'); s.stell(P, Q, f); s.schritte(4); s.ruhig(20)
        u = s.E(f"(() => {{ {s.blick(P, Q, f)} {'GGABEND.sofort();' if abend else ''} GAME.step(0.02); {s.blick(P, Q, f)} return FILM.bild(0.97); }})()")
        im = ton(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'), 46 if abend else 0); w, h = im.size
        im.crop((4, 4, w - 4, h - 4)).save(f'{OUT}{name}-{form}.png'); s.sag(name, form)  # (the outermost points are darker)

    def dunkel(): s.E(f'CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {ABEND} * 60; DN.update(true); GGABEND.alle(true); GGABEND.sofort(); 0'); s.schritte(10); s.ruhig(20)
    if will('fenster'):
        s.uhr(NACHMITTAG); nimm('fenster-heute', 'fenster')
    if will('held'): s.uhr(VORMITTAG); nimm('held-heute', 'held')
    if will('fenster'):
        s.uhr(NACHMITTAG)
        for v in ('selbstversorger', 'modern', 'naturgarten'): s.vorlage(v); nimm(f'fenster-{v}', 'fenster')
    else: s.vorlage('naturgarten')
    naturgarten(s, True)
    if will('held'): s.uhr(VORMITTAG); nimm('held-geplant', 'held')
    dunkel()
    if will('held'): nimm('held-abend', 'held', True)
    if will('schluss'): nimm('schluss', 'schluss', True)
    if will('gast'):  # (half past nine: they have eaten, and somebody has brought a guitar; `immer`: it is the same evening every time)
        s.E("GGGAESTE.schalte(true); GGGAESTE.S.immer = true; GGGAESTE.lade('grill', 6, { k: 5, still: true }); 0"); t = time.time()
        while time.time() - t < 60 and s.E('GGGAESTE.S.stand') != 'laeuft': s.schritte(3); time.sleep(.2)
        s.E('(() => { const F = GGGAESTE.S.F; F.wirt = null; GBGAESTE.durch(F, 1295); F.E.length = 0; for (const f of GGGAESTE.S.figs) if (f) f.bz = undefined; })(); 0'); s.schritte(3)
        while time.time() - t < 200 and s.E('GGGAFIG.S.da < GGGAESTE.S.F.G.length'): s.schritte(1, .0001); time.sleep(.25)
        # (a younger apple tree here: under a grown one somebody stands with his head in the leaves)
        s.E('GPLAN.state.items[BI].jahr = GPLAN.year() + 5; GPLAN.view3d(); 0'); s.schritte(12); nimm('gast', 'gast', True); s.E('GGGAESTE.schalte(false); GPLAN.state.items[BI].jahr = GPLAN.year(); GPLAN.view3d(); 0'); s.schritte(6)
    if will('held'):
        s.uhr(VORMITTAG); s.E("GGSZENEN.anblick('winter'); CLOCK.t += 26; DN.update(true); 0"); s.schritte(40); nimm('held-winter', 'held', True)
    s.zu()


# ---- the pictures of the page: name, out of which takes, how wide (computer, telephone), quality (computer, telephone). The four of one place lie exactly over each other, so they are one size
PACK = [*((f'platz-{n}', f'held-{n}', (1800, 800), (62, 58)) for n in ('heute', 'geplant', 'abend', 'winter')), *((f'fenster-{n}',) * 2 + ((1440, 800), (66, 60)) for n in ('heute', 'selbstversorger', 'modern', 'naturgarten')),
        ('gast', 'gast', (1800, 800), (64, 60)), ('heim', 'schluss', (1800, 800), (62, 58))]


def packen():
    for n, von, B, Q in PACK:
        for form, hinten, breit, q in zip(('quer', 'hoch'), ('', '-hoch'), B, Q):
            im = Image.open(f'{OUT}{von}-{form}.png'); im = im.resize((breit, round(im.height * breit / im.width)), Image.LANCZOS); z = f'{HIER}/../bilder/{n}{hinten}.webp'
            im.save(z, quality=q, method=6); print(n + hinten, im.size, os.path.getsize(z) // 1000, 'kB')
    # (what a messenger shows beside the link)
    im = Image.open(f'{OUT}held-abend-quer.png'); w, h = im.size; b = round(h * 1200 / 630); im.crop((w - b, 0, w, h)).resize((1200, 630), Image.LANCZOS).save(f'{HIER}/../bilder/vorschau.jpg', quality=82, optimize=True)


if __name__ == '__main__':
    if sys.argv[1] == 'packen': packen()
    else:
        with browser() as b: stand(b, sys.argv[1], sys.argv[2:])

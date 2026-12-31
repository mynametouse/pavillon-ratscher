#!/usr/bin/env python3
"""machen.py [--pruefen] [website folder]: the lighter versions of the website's pictures for the general planner (docs/planer/tempo.md, „Leichte Bilder“).

  python3 viz3/planer/leicht/machen.py             makes what is new or has changed in viz3/dist since the last time, a second or two a picture, and writes liste.json
  python3 viz3/planer/leicht/machen.py --pruefen   only says which of them belong to an older original, or are missing (exit 1)

<how often halved>/<path>.avif: 0 for laptops, 1 for phones and tablets, 2 for the ground on a phone. liste.json: for every original the first letters of git's name for it (git hash-object), its weight, the versions
there are and the mean colour of a photo (what a surface shows until the photo is there). The page asks for them through ../leicht.js; whoever cannot read them gets the original.
Needs Pillow 11.3 or newer. The settings were chosen on 31.12.2026 with ssimulacra2 (all of them 66 to 82) and then on the garden's own pictures, seen from above and on the ground."""
import hashlib, io, json, os, re, sys
from concurrent.futures import ProcessPoolExecutor

HIER = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HIER, '..', '..', 'dist')
LISTE = os.path.join(HIER, 'liste.json')
# which pictures (the first that fits), the versions kept of them („o1“: at full size none is lighter than the original), quality, colour at every point (4:4:4) or at every second (4:2:0). Relief and shine are numbers, not colours: at every point.
BODEN = 'lawn|lawn2|gravel|forestfloor|asphalt|needles|mossfloor'  # the layers of the ground (core/detail.js): a phone shows them at a quarter
ARTEN = [
    (r'tex/(pavers|sprucebark|pinebark)_', None),  # (nothing in the planner is made of them)
    (rf'tex/({BODEN})_col\.', ('012', 60, '4:2:0')),
    (r'tex/\w+_col\.', ('01', 60, '4:2:0')),
    (r'tex/\w+_nrm\.', ('01', 60, '4:4:4')),
    (r'tex/\w+_orm\.', ('1', 60, '4:4:4')),  # (seen from near and from afar nobody can tell half the size from the whole)
    (r'tree/fir_twig|tree/(oak|willow|pine)_(normal|roughness)|tree/pine_ao', None),  # (the first is not used, the others are packed so hard that nothing gets lighter)
    (r'tree/\w+_normal_1k\.', ('01', 60, '4:4:4')),
    (r'tree/\w+_(ao|roughness)_1k\.', ('1', 60, '4:4:4')),
    (r'tree/\w+\.', ('01', 60, '4:2:0')),
    (r'(natur|nah)/\w+_nrm\.', ('01', 60, '4:4:4')),
    (r'(natur|nah)/\w+_col\.', ('01', 60, '4:2:0')),
    (r'gbau/linie/\w+\.webp', ('01', 60, '4:2:0')),
    (r'bewuchs/(blumen|beete|acker)\.webp', ('01', 60, '4:2:0')),
    (r'sky/\w+_[hl]q\.jpg', ('0', 75, '4:4:4')),
]
ORDNER = ('tex', 'tree', 'natur', 'nah', 'gbau/linie', 'bewuchs', 'sky')


def art(p):
    for muster, a in ARTEN:
        if re.match(muster, p): return a
    return None


def originale(site):
    L = {}
    for o in ORDNER:
        for f in sorted(os.listdir(os.path.join(site, o))):
            p = f'{o}/{f}'
            if re.search(r'\.(jpg|png|webp)$', f) and art(p): L[p] = art(p)
    stamm = {}
    for p in L:
        s = re.sub(r'\.\w+$', '', p)
        if s in stamm: sys.exit(f'{p} and {stamm[s]} would be the same light picture')
        stamm[s] = p
    return L




def sha(pfad):
    """what git calls a file with this content: where the website lies without its pictures, its list of files says the same (bauen3d.py)"""
    b = open(pfad, 'rb').read()
    return hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest()[:12]


STAND = 2  # (another way of making them: one more, and all are made anew)
wie = lambda a: ' '.join(map(str, a)) + f' v{STAND}'
teile = lambda e: re.match(r'o?(\d+)', e['wie']).group(1)
ziel = lambda p, t: os.path.join(HIER, t, re.sub(r'\.\w+$', '', p) + '.avif')


def veraltet(site, D, soll):
    """what of the list does not fit the website any more: { path: why }"""
    aus = {}
    for p in soll:
        if p not in D: aus[p] = 'new'
        elif D[p]['sha'] != sha(os.path.join(site, p)): aus[p] = 'the original has changed'
        elif D[p]['wie'] != wie(soll[p]): aus[p] = 'the settings have changed'
        elif not all(os.path.exists(ziel(p, t)) for t in teile(D[p])): aus[p] = 'a version is missing'
    for p in D:
        if p not in soll: aus[p] = 'the original is gone'
    return aus


def mache(a):
    site, p, A = a
    _, q, ss = A
    import numpy as np
    from PIL import Image
    im = Image.open(os.path.join(site, p))
    if im.info.get('icc_profile'): sys.exit(f'{p}: has a colour profile of its own, that is not provided for')
    durch = 'A' in im.getbands() or 'transparency' in im.info
    im = im.convert('RGBA' if durch else 'RGB')
    e = {'sha': sha(os.path.join(site, p)), 'war': os.path.getsize(os.path.join(site, p)), 'wie': wie(A)}
    if re.match(r'tex/\w+_col\.', p):
        v = np.asarray(im.convert('RGB'), np.float64) / 255
        m = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4).mean((0, 1))  # (the mean of the light, not of the numbers)
        e['ton'] = '%02x%02x%02x' % tuple(int(round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055))) for c in m)
    for t in teile(e):
        b, k = im, 2 ** int(t)
        if k > 1:
            g = (im.width // k, im.height // k)
            # (in natur/ and nah/ the fourth channel is a number of its own – height –, not what is see-through: there the colours are made smaller by themselves)
            if durch and re.match('natur|nah', p): b = Image.merge('RGBA', [c.resize(g, Image.LANCZOS) for c in im.split()])
            else: b = im.resize(g, Image.LANCZOS)
        packe = lambda b, speed: (f := io.BytesIO(), b.save(f, 'AVIF', quality=q + (6 if t > '0' else 0), speed=speed, subsampling=ss, max_threads=1))[0]  # (a small picture is seen larger)
        # the way into the format and back shifts every colour by up to one in 255, a relief leans by a third of a degree: measured once, then taken off (between two steps by chance, or
        # there would be bands)
        x = np.asarray(b, np.float64).copy(); weg = (x - np.asarray(Image.open(packe(b, 8)).convert(b.mode), np.float64))[..., :3].mean((0, 1))
        x[..., :3] += weg + np.random.default_rng(1).random(x.shape[:2] + (3,)) - 0.5
        b = Image.fromarray(np.clip(np.round(x), 0, 255).astype(np.uint8), b.mode)
        os.makedirs(os.path.dirname(ziel(p, t)), exist_ok=True)
        with open(ziel(p, t), 'wb') as g: g.write(packe(b, 4).getvalue())
    return p, e


def schreib(D):
    with open(LISTE, 'w', encoding='utf8') as g: g.write('{\n' + ',\n'.join(f'{json.dumps(p)}: {json.dumps(D[p])}' for p in sorted(D)) + '\n}\n')


if __name__ == '__main__':
    A = [a for a in sys.argv[1:] if a != '--pruefen']
    site = os.path.abspath(A[0] if A else SITE)
    D = json.load(open(LISTE, encoding='utf8')) if os.path.exists(LISTE) else {}
    soll = originale(site)
    neu = veraltet(site, D, soll)
    if '--pruefen' in sys.argv:
        for p, w in neu.items(): print(f'{p}: {w}')
        sys.exit(f'{len(neu)} light pictures do not belong to the website any more: python3 viz3/planer/leicht/machen.py' if neu else 0)
    for p in neu:
        for t in '012':
            if os.path.exists(ziel(p, t)): os.remove(ziel(p, t))
        D.pop(p, None)
    with ProcessPoolExecutor() as E:
        for p, e in E.map(mache, [(site, p, soll[p]) for p in neu if p in soll]): D[p] = e; schreib(D)  # (one by one: what is made stays made when somebody stops it)
    schreib(D)
    S = {t: sum(os.path.getsize(ziel(p, t)) for p in D if t in teile(D[p])) for t in '012'}
    print(f"{len(neu)} made, {len(D)} pictures, {sum(e['war'] for e in D.values()) / 1e6:.1f} MB as they are; light:", ' '.join(f'{t}: {s / 1e6:.1f} MB' for t, s in S.items()))

#!/usr/bin/env python3
"""v27-arten: the cards of the trees and shrubs that stand already (shelf „Heute“, heutebaum-<kind>.jpg), cut from the pictures the browser test takes of every kind.

    gh run download <run> -n out-v27_arten-bogen-reihe -D ORDNER          # v27_arten:bogen – each kind on open ground, the camera on foot, in five parts of the year
    python3 tools/garten/baum_karten.py ORDNER/v27_arten [older ones …]   # → viz3/extra/garten-bilder/dist/gbau/bilder/, the first folder that has a picture wins
    python3 tools/garten/bilder.py --index                                # the index, and the copies for the forest trees of the plant list

Seen from the ground a tree stands before the sky and one knows it by its outline; tools/garten/bilder.py looks down on it before a field. What it is known by decides the
month: chestnut, lilac and hawthorn in bloom, maple, rowan and dogwood in autumn, the rest in June. A kind without a picture of its month keeps the card it has.
"""
import io, json, math, os, subprocess, sys
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ZIEL = os.path.join(ROOT, 'viz3', 'extra', 'garten-bilder', 'dist', 'gbau', 'bilder')
MONAT = {'apple': 'oktober', 'spitzahorn': 'oktober', 'eberesche': 'oktober', 'hartriegel': 'oktober', 'kastanie': 'mai', 'weissdorn': 'mai', 'flieder': 'mai',
         'vogelkirsche': 'bluete', 'birne': 'bluete', 'schlehe': 'april', 'forsythie': 'april'}
MAX, MAX_GUT = 13000, 15500     # bytes; the larger one where the smaller would cost too much (a bush among blades of grass)
# the camera of the test (viz3/test/v27_arten.py bogen): 620 × 700, 1.62 m above the ground, so far away, looking at so much of the tree's height
BREIT, HOCH, F, AUGE = 620, 700, 438, 1.62


def masse():
    js = "import('%s/viz3/src/gbau/gb_bestand_rein.js').then(m => console.log(JSON.stringify(Object.entries(m.GBBESTREIN.ARTEN).map(([a, q]) => [a, q.h, q.r]))))" % ROOT
    return json.loads(subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout)


def karte(im, h, r):
    d = max(10 if h > 6 else 5, h * 1.2) * 0.9948
    neig = math.atan((h * 0.47 - AUGE) / d)
    unten = HOCH / 2 + F * math.tan(neig + math.atan(AUGE / d))
    oben = HOCH / 2 - F * math.tan(math.atan((h - AUGE) / d) - neig)
    hh = min(BREIT * 0.75, max((unten - oben) / 0.76, F * r / d * 2.2 * 0.75 / 0.86))
    x0, y0 = BREIT / 2 - hh * 2 / 3, min(max(0, (unten + oben) / 2 - 0.465 * hh), HOCH - hh)
    c = im.crop((round(x0), round(y0), round(x0 + hh * 4 / 3), round(y0 + hh))).resize((400, 300), Image.LANCZOS)
    # the grass before the trunk a touch out of focus: nobody looks at it, and it is what costs the most bytes
    fuss = (unten - y0) / hh * 300
    m = Image.new('L', (1, 300))
    m.putdata([int(255 * max(0, min(1, (y - fuss - 6) / 26))) for y in range(300)])
    return Image.composite(c.filter(ImageFilter.GaussianBlur(2.4)), c, m.resize((400, 300)))


def jpeg(c):
    for grenze, least in ((MAX, 58), (MAX_GUT, 40)):
        for q in range(88, least, -2):
            o = io.BytesIO()
            c.save(o, 'JPEG', quality=q, optimize=True, progressive=True, subsampling='4:2:0')
            if len(o.getvalue()) <= grenze:
                return o.getvalue(), q
    return o.getvalue(), q


def main(ordner):
    if not ordner:
        print(__doc__)
        return 1
    summe = 0
    for a, h, r in masse():
        n = f"{a}_{MONAT.get(a, 'juni')}.jpg"
        p = next((os.path.join(o, n) for o in ordner if os.path.exists(os.path.join(o, n))), None)
        if not p:
            print(f'{a}: {n} fehlt, die Karte bleibt')
            continue
        d, q = jpeg(karte(Image.open(p).convert('RGB'), h, r))
        open(os.path.join(ZIEL, f'heutebaum-{a}.jpg'), 'wb').write(d)
        summe += len(d)
        print(f'{a:14s} {n:26s} {len(d) / 1024:5.1f} kB q{q}')
    print(f'zusammen {summe / 1024:.0f} kB')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))

#!/usr/bin/env python3
"""The photos on the cards of the templates in Falko's own garden (shelf „Gärten“, viz3/src/grund/entwurf_ein.js), and what the cards say before anything is drawn.

    1. test natur_vorlagen:alle (here half an hour, on GitHub in five parts: viz3/extra/natur-v56/tests.txt) draws, lays and photographs every template of viz3/src/entwurf/entwurf_vorlagen.js
    2. python3 tools/garten/vorlagen_fotos.py out/natur_vorlagen [more folders: the unpacked artifacts of a run, each with <id>_2_tag.jpg, <id>_3_abend.jpg, <id>_4_zweiter_platz.jpg, etwa.json]
       → viz3/extra/natur-v56/dist/gaerten/v-<id>-tag.jpg, -abend.jpg (600 × 360) and the picture of the news, film/idee_vorlagen.jpg; prints ETWA for viz3/src/gg/gg_ort.js
Look at them before they go in: --blatt writes all of them on one sheet, out/vorlagen_fotos.jpg. The general planner's own photos: tools/planer/bilder.py.
"""
import glob, json, os, sys
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ZIEL = os.path.join(ROOT, 'viz3', 'extra', 'natur-v56', 'dist')
# in the evening from the second place: there the fire burns, or a lantern lights the wall
ABEND2 = {'waldgarten', 'skandinavisch', 'familiengarten', 'japanisch', 'bauerngarten'}
NEUES = ['abendgarten-abend', 'haengematte-tag', 'bauerngarten-tag', 'tafelgarten-abend']
NAH = 0.76  # so much of the picture stays: on a card as wide as a thumb the sky is not what one wants to see


def nah(im):
    w, h = im.size; b, t = w * NAH, h * NAH; x, y = (w - b) / 2, (h - t) * 0.72
    return im.crop((round(x), round(y), round(x + b), round(y + t))).resize((600, 360), Image.LANCZOS)


def main():
    O = [a for a in sys.argv[1:] if not a.startswith('--')]; Q, E = {}, {}
    for o in O:
        for p in glob.glob(os.path.join(o, '**', '*_2_tag.jpg'), recursive=True):
            i = os.path.basename(p)[:-len('_2_tag.jpg')]; Q[i] = p[:-len('_2_tag.jpg')]
        for p in glob.glob(os.path.join(o, '**', 'etwa.json'), recursive=True): E.update(json.load(open(p, encoding='utf8')))
    os.makedirs(os.path.join(ZIEL, 'gaerten'), exist_ok=True); B = {}
    for i, q in sorted(Q.items()):
        for z, n in (('tag', '_2_tag'), ('abend', '_4_zweiter_platz' if i in ABEND2 else '_3_abend')):
            if not os.path.exists(q + n + '.jpg'): n = '_3_abend'
            im = nah(Image.open(q + n + '.jpg').convert('RGB')); im.save(os.path.join(ZIEL, 'gaerten', f'v-{i}-{z}.jpg'), quality=84, progressive=True)
    for p in glob.glob(os.path.join(ZIEL, 'gaerten', 'v-*.jpg')): B[os.path.basename(p)[2:-4]] = Image.open(p).convert('RGB')
    print(f'{len(Q)} gardens, {len(B)} photos, {sum(os.path.getsize(p) for p in glob.glob(os.path.join(ZIEL, "gaerten", "v-*.jpg"))) // 1024} kB')
    if all(n in B for n in NEUES):
        w, h = 239, 134; N = Image.new('RGB', (480, 270), (250, 250, 246))
        for k, n in enumerate(NEUES): N.paste(B[n].crop((0, 12, 600, 348)).resize((w, h), Image.LANCZOS), (k % 2 * 241, k // 2 * 136))
        os.makedirs(os.path.join(ZIEL, 'film'), exist_ok=True); N.save(os.path.join(ZIEL, 'film', 'idee_vorlagen.jpg'), quality=86)
    print('ETWA', json.dumps(E))
    if '--blatt' in sys.argv:
        S = Image.new('RGB', (5 * 304, (len(B) + 4) // 5 * 184), 'white')
        for k, n in enumerate(sorted(B, key=lambda n: (n.endswith('abend'), n))): S.paste(B[n].resize((300, 180)), (k % 5 * 304, k // 5 * 184))
        S.save(os.path.join(ROOT, 'out', 'vorlagen_fotos.jpg'), quality=85)


if __name__ == '__main__': main()

#!/usr/bin/env python3
"""machen.py [--pruefen] [website folder]: the lighter versions of the website's pictures for the general planner (docs/planer/tempo.md, „Leichte Bilder“).

  python3 viz3/planer/leicht/machen.py             makes what is new or has changed in viz3/dist since the last time, a second or two a picture, and writes liste.json
  python3 viz3/planer/leicht/machen.py --pruefen   only says which of them belong to an older original, or are missing (exit 1)

<how often halved>/<path>.avif: 0 for laptops, 1 for phones and tablets, 2 for the ground on a phone. liste.json: for every original the first letters of git's name for it (git hash-object), its weight, the versions
there are and the mean colour of a photo (what a surface shows until the photo is there). The page asks for them through ../leicht.js; whoever cannot read them gets the original.
Three other kinds of file: the light of a sky (hdri/) becomes a picture of its cube root, 6 is white (the page clips the sun there anyway) – a fifteenth of the weight, and the light on
walls and ground stays the same to one percent; a model (models/) loses the parts nobody sees in the planner (OHNE), its pictures are packed like the others. And the long recordings
(snd/) for phones: a phone unpacks them at 24,000 numbers a second (src/audio/ton_lager.js), so that is how they lie here, with as many bits for each as the original has.
Needs Pillow 11.3 or newer, and ffmpeg for the recordings. The settings were chosen on 31.12.2026 with ssimulacra2 (all of them 66 to 82) and then on the garden's own pictures, seen from above and on the ground."""
import base64, hashlib, io, json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor

HIER = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HIER, '..', '..', 'dist')
LISTE = os.path.join(HIER, 'liste.json')
# which pictures (the first that fits), the versions kept of them, quality, colour at every point (4:4:4) or at every second (4:2:0). Relief and shine are numbers, not colours: at every point.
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
    (r'hdri/\w+_1k\.hdr\.json', ('0', 88, '4:4:4')),
    (r'models/island_tree_02\.', ('01', 60, '4:2:0')),
    (r'snd/(amb|stream|bells|owl|bird|crow|woodpecker)_', ('1', 48, 'mp3')),  # (thousand bits a second)
]
ORDNER = ('tex', 'tree', 'natur', 'nah', 'gbau/linie', 'bewuchs', 'sky', 'hdri', 'models', 'snd')
# the parts of a model that are not drawn: their materials. The old apple tree's leaves (four fifths of it) – a crown of sprays grows there instead (src/garden/baum_apfel.js)
OHNE = {'models/island_tree_02.glb.json': r'_leaves$'}
HELL = 6.0  # (src/render/render.js envLoad: the brightest the light of a sky gets; leicht.js licht() reads it the other way round)


def art(p):
    for muster, a in ARTEN:
        if re.match(muster, p): return a
    return None


def originale(site):
    L = {}
    for o in ORDNER:
        for f in sorted(os.listdir(os.path.join(site, o))):
            p = f'{o}/{f}'
            if re.search(r'\.(jpg|png|webp|json|mp3)$', f) and art(p): L[p] = art(p)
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
teile = lambda e: e['wie'].split()[0]
name = lambda p: p if re.match('(models|snd)/', p) else re.sub(r'\.\w+$', '', p) + '.avif'  # (as leicht.js has it)
ziel = lambda p, t: os.path.join(HIER, t, name(p))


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


def bild(im, k, q, ss, einzeln=False):
    """a picture halved k times and packed → AVIF        einzeln: its fourth channel is a number of its own, not what is see-through"""
    import numpy as np
    from PIL import Image
    if k:
        g = (im.width >> k, im.height >> k)
        im = Image.merge('RGBA', [c.resize(g, Image.LANCZOS) for c in im.split()]) if einzeln else im.resize(g, Image.LANCZOS)
    packe = lambda b, speed: (f := io.BytesIO(), b.save(f, 'AVIF', quality=q + (6 if k else 0), speed=speed, subsampling=ss, max_threads=1))[0]  # (a small picture is seen larger)
    # the way into the format and back shifts every colour by up to one in 255, a relief leans by a third of a degree: measured once, then taken off (between two steps by chance, or
    # there would be bands)
    x = np.asarray(im, np.float64).copy(); weg = (x - np.asarray(Image.open(packe(im, 8)).convert(im.mode), np.float64))[..., :3].mean((0, 1))
    x[..., :3] += weg + np.random.default_rng(1).random(x.shape[:2] + (3,)) - 0.5
    return packe(Image.fromarray(np.clip(np.round(x), 0, 255).astype(np.uint8), im.mode), 4).getvalue()


def himmel(J):
    """the light of a sky (Radiance RGBE, its rows packed by runs) → a picture of its cube root, HELL is white"""
    import numpy as np
    from PIL import Image
    u = base64.b64decode(J['b64']); i = u.index(b'\n\n') + 2; j = u.index(b'\n', i); h, w = map(int, re.fullmatch(rb'-Y (\d+) \+X (\d+)', u[i:j]).groups()); a = np.zeros((h, w, 4)); j += 1
    for y in range(h):
        j += 4
        for c in range(4):
            x = 0
            while x < w:
                n = u[j]
                if n > 128: a[y, x:x + n - 128, c] = u[j + 1]; j += 2; x += n - 128
                else: a[y, x:x + n, c] = np.frombuffer(u, np.uint8, n, j + 1); j += 1 + n; x += n
    a = a[..., :3] * np.where(a[..., 3:] > 0, 2.0 ** (a[..., 3:] - 128), 0) / 255
    a *= np.minimum(1, HELL / np.maximum(a.max(-1, keepdims=True), 1e-9))
    return Image.fromarray(np.round(255 * (a / HELL) ** (1 / 3)).astype(np.uint8))


def modell(J, ohne, k, q):
    """a model (glTF as JSON, geometry packed by meshopt) without the parts of these materials, its pictures halved k times: shine always once (nobody can tell), relief in full colour"""
    from PIL import Image
    def nur(liste, wege):  # keeps of a list what somebody points at, and moves the pointers
        L = J[liste]; da = sorted({o[f] for o, f in wege}); neu = {i: n for n, i in enumerate(da)}
        for o, f in wege: o[f] = neu[o[f]]
        J[liste] = [L[i] for i in da]
    for m in J['meshes']: m['primitives'] = [q for q in m['primitives'] if not re.search(ohne, J['materials'][q['material']]['name'])]
    teile = [q for m in J['meshes'] for q in m['primitives']]
    nur('materials', [(q, 'material') for q in teile]); nur('accessors', [(q, 'indices') for q in teile] + [(q['attributes'], a) for q in teile for a in q['attributes']])
    nur('bufferViews', [(a, 'bufferView') for a in J['accessors']])
    b, alt = b'', base64.b64decode(J['buffers'][0]['uri'].split(',', 1)[1])
    for v in J['bufferViews']:
        e = v['extensions']['EXT_meshopt_compression']; stueck = alt[e['byteOffset']:e['byteOffset'] + e['byteLength']]; e['byteOffset'] = len(b); b += stueck + bytes(-len(stueck) % 4)
    J['buffers'][0] = {**J['buffers'][0], 'byteLength': len(b), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(b).decode()}
    L = [(o[f], f) for m in J['materials'] for o in (m, m['pbrMetallicRoughness']) for f in list(o) if f.endswith('Texture')]; nur('textures', [(o, 'index') for o, _ in L])
    for t in J['textures']: t['extensions'] = {'EXT_texture_avif': t['extensions'].pop('EXT_texture_webp')}
    nur('images', [(t['extensions']['EXT_texture_avif'], 'source') for t in J['textures']])
    for o, f in L:
        i = J['images'][J['textures'][o['index']]['extensions']['EXT_texture_avif']['source']]
        if i['mimeType'] == 'image/avif': continue
        im = Image.open(io.BytesIO(base64.b64decode(i['uri'].split(',', 1)[1]))); im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB')
        i.update(mimeType='image/avif', uri='data:image/avif;base64,' + base64.b64encode(bild(im, max(k, f == 'metallicRoughnessTexture'), q, '4:2:0' if f == 'baseColorTexture' else '4:4:4')).decode())
    for f in ('extensionsUsed', 'extensionsRequired'): J[f] = [e.replace('webp', 'avif') for e in J[f]]
    return json.dumps(J, separators=(',', ':')).encode()


def mache(a):
    site, p, A = a
    _, q, ss = A
    import numpy as np
    from PIL import Image
    quelle = os.path.join(site, p)
    e = {'sha': sha(quelle), 'war': os.path.getsize(quelle), 'wie': wie(A)}
    for t in teile(e): os.makedirs(os.path.dirname(ziel(p, t)), exist_ok=True)
    if ss == 'mp3':
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', quelle, '-map_metadata', '-1', '-ar', '24000', '-b:a', f'{q}k', ziel(p, '1')], check=True)
        return p, e
    if p in OHNE: roh = open(quelle, encoding='utf8').read(); fertig = lambda k: modell(json.loads(roh), OHNE[p], k, q)
    else:
        im = himmel(json.load(open(quelle, encoding='utf8'))) if p.startswith('hdri/') else Image.open(quelle)
        if im.info.get('icc_profile'): sys.exit(f'{p}: has a colour profile of its own, that is not provided for')
        im = im.convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
        fertig = lambda k: bild(im, k, q, ss, im.mode == 'RGBA' and bool(re.match('natur|nah', p)))  # (there the fourth channel is height)
        v = np.asarray(im.convert('RGB'), np.float64) / 255
        if re.match(r'tex/\w+_col\.', p):
            m = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4).mean((0, 1))  # (the mean of the light, not of the numbers)
            e['ton'] = '%02x%02x%02x' % tuple(int(round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055))) for c in m)
        elif p.startswith('hdri/'): e['ton'] = '%02x%02x%02x' % tuple(int(round(255 * c)) for c in v.mean((0, 1)))  # (of the numbers: does this browser give back what is in the picture?)
    for t in teile(e):
        with open(ziel(p, t), 'wb') as g: g.write(fertig(int(t)))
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

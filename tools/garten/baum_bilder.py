#!/usr/bin/env python3
"""natur-baeume: the leaf sprays of the garden's trees as pictures – viz3/extra/natur-baeume/dist/tree/laub_<name>.webp (512 px, alpha).
Painted by tools/garten/baum_blatt.mjs (plain pixel arithmetic, run by node) from the tree kit's own twigs viz3/dist/tree/<twig>_color.png
(ez-tree, MIT), so no picture from elsewhere. Only needed again when a recipe changes:
    python3 tools/garten/baum_bilder.py [name …]
"""
import glob, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(H, '..', '..'))
OUT = os.path.join(ROOT, 'viz3', 'extra', 'natur-baeume', 'dist', 'tree'); os.makedirs(OUT, exist_ok=True)
# name of the file ← recipe (laub_aspen_color: the season modules know the yellow aspen twig by that name)
DATEI = {'espe': 'laub_aspen_color'}
EINZELN = ['eiche', 'esche', 'rund', 'espe', 'weide', 'birke', 'reisig', 'bluete', 'apfel', 'kirsche']   # a picture each; the hedge's: BAUMBLATT.HECKE
nur = sys.argv[1:]
with tempfile.TemporaryDirectory() as T:
    for f in glob.glob(os.path.join(ROOT, 'viz3', 'dist', 'tree', '*_color.png')):
        a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float64); al = a[..., 3:] / 255; k = a.shape[0] // 256
        q = np.concatenate([a[..., :3] * al, al], 2).reshape(256, k, 256, k, 4).mean((1, 3))
        np.concatenate([q[..., :3] / np.maximum(q[..., 3:], 1e-4), q[..., 3:] * 255], 2).clip(0, 255).round().astype(np.uint8).tofile(os.path.join(T, os.path.basename(f)[:-10] + '.rgba'))
    js = f"""import fs from 'node:fs'; const {{ BAUMBLATT: B }} = await import('{os.path.join(H, 'baum_blatt.mjs')}');
    const nur = {json.dumps(nur)}, will = n => !nur.length || nur.includes(n), Q = {{}}, twig = n => (Q[n] = Q[n] || {{ w: 256, h: 256, d: new Uint8ClampedArray(fs.readFileSync('{T}/' + n + '.rgba')) }}),
      male = n => {{ const A = B.ARTEN[n], von = (A.wie ? B.ARTEN[A.wie] : A).von; return B.male(n, twig(von)); }}, ab = (n, r) => {{ fs.writeFileSync('{T}/' + n + '.out', Buffer.from(r.d.buffer)); console.log(n); }};
    for (const n of {json.dumps(EINZELN)}) if (will(n)) ab(n, male(n));
    for (const n of Object.keys(B.HECKE)) if (will(n)) ab(n, B.viertel(B.HECKE[n].map(male)));
    if (will('boden')) ab('boden', B.viertel(Object.keys(B.BODEN).map(B.streu)));"""
    for n in subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout.split():
        im = Image.fromarray(np.fromfile(os.path.join(T, n + '.out'), dtype=np.uint8).reshape(512, 512, 4)); f = os.path.join(OUT, DATEI.get(n, 'laub_' + n) + '.webp')
        im.save(f, 'WEBP', quality=86, method=6, alpha_quality=90); print(os.path.relpath(f, ROOT), os.path.getsize(f) // 1024, 'KB')

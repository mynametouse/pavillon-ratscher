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
DATEI = {'eiche': 'laub_eiche', 'esche': 'laub_esche', 'rund': 'laub_rund', 'espe': 'laub_aspen_color'}
DATEI.update({k: 'laub_' + k for k in json.loads(subprocess.run(['node', '--input-type=module', '-e',
    f"const m = await import('{os.path.join(H, 'baum_blatt.mjs')}'); console.log(JSON.stringify(Object.keys(m.BAUMBLATT.ARTEN)))"], capture_output=True, text=True, check=True).stdout) if k not in DATEI})
nur = sys.argv[1:]
with tempfile.TemporaryDirectory() as T:
    for f in glob.glob(os.path.join(ROOT, 'viz3', 'dist', 'tree', '*_color.png')):
        a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float64); al = a[..., 3:] / 255; k = a.shape[0] // 256
        q = np.concatenate([a[..., :3] * al, al], 2).reshape(256, k, 256, k, 4).mean((1, 3))
        np.concatenate([q[..., :3] / np.maximum(q[..., 3:], 1e-4), q[..., 3:] * 255], 2).clip(0, 255).round().astype(np.uint8).tofile(os.path.join(T, os.path.basename(f)[:-10] + '.rgba'))
    js = f"""import fs from 'node:fs'; const {{ BAUMBLATT: B }} = await import('{os.path.join(H, 'baum_blatt.mjs')}');
    for (const n of {json.dumps(nur)}.length ? {json.dumps(nur)} : Object.keys(B.ARTEN)) {{ const q = fs.readFileSync('{T}/' + B.ARTEN[n].von + '.rgba'), r = B.male(n, {{ w: 256, h: 256, d: new Uint8ClampedArray(q) }}); fs.writeFileSync('{T}/' + n + '.out', Buffer.from(r.d.buffer)); console.log(n); }}"""
    for n in subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout.split():
        im = Image.fromarray(np.fromfile(os.path.join(T, n + '.out'), dtype=np.uint8).reshape(512, 512, 4)); f = os.path.join(OUT, DATEI[n] + '.webp')
        im.save(f, 'WEBP', quality=86, method=6, alpha_quality=90); print(os.path.relpath(f, ROOT), os.path.getsize(f) // 1024, 'KB')

#!/usr/bin/env python3
"""The sheets of the flowers, the beds and the crops as WebP: a sixth of the size of the PNG, the same outline to the pixel, colours that differ by 3 of 255 (31.12.2026).
Every garden waits for them, and they were 4.4 of the 18 MB that come over the line. The PNGs stay: they are what the drawing tools write (tools/bewuchs/pflanzen/), and what a
browser gets that cannot read the other one.
  python3 tools/bewuchs/webp.py      after one of the PNGs has changed: writes <sheet>.webp beside each and webp.json with the checksum of the PNG each was made from
                                     (viz3/test/unit/bewuchs_webp.test.mjs compares)"""
import hashlib, json, os, sys
from PIL import Image
HIER = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../viz3/extra'))
for ordner in ('bewuchs-pflanzen', 'natur-stauden'):
    wo = os.path.join(HIER, ordner, 'dist/bewuchs'); summen = {}
    for n in ('blumen', 'beete', 'acker'):
        # (the wild flowers of the older helper are covered by the finer sheet of natur-stauden: only that one is served)
        p = os.path.join(wo, n + '.png')
        if not os.path.exists(p) or (ordner == 'bewuchs-pflanzen' and n == 'blumen'): continue
        b = Image.open(p).convert('RGBA'); z = os.path.join(wo, n + '.webp'); b.save(z, 'WEBP', quality=92, alpha_quality=100, method=6, exact=True)
        summen[n] = hashlib.sha1(open(p, 'rb').read()).hexdigest(); print(f'{ordner}/{n}: {os.path.getsize(p) // 1000} → {os.path.getsize(z) // 1000} kB', b.size)
    with open(os.path.join(wo, 'webp.json' if ordner == 'bewuchs-pflanzen' else 'webp-blumen.json'), 'w') as f: json.dump(summen, f); f.write('\n')

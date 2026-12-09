#!/usr/bin/env python3
"""feat/garten-modelle: look at fetched models without a browser – a small software renderer (numpy, PIL).

  python3 -I tools/garten/modelle_vorschau.py <workdir> <out.jpg> [id …]     default: every <workdir>/zw/*.glb

Reads the unpacked copies tools/garten/modelle_holen.py leaves in <workdir>/zw/ (the delivered geometry and images before meshopt
packing). Per model two pictures: from the front as glTF sees it (the camera on +Z, looking to −Z) and from the front right above.
On the floor a 10 cm grid (bold every 50 cm), a red arrow along +X and a blue one along +Z; beside the model a staff of 1 m (ticks every
10 cm). The label gives width × height × depth. Good enough to tell which way a model faces, whether it stands on the floor and how it
looks after simplifying – the real check is the contact sheet from the page (viz3/test/garten_modelle.py).

  python3 -I tools/garten/modelle_vorschau.py <workdir> <out.jpg> --gebaut [id …]   the built things of gg/gg_dinge_daten.js

Built things: node turns their parts into triangles with the page's own code (GGDATEN.geo, three.js from viz3/node_modules) and this
tool draws them in the colours of GGDATEN.STOFF – from the front (+y) and from the front right above, as the contact sheet does.
"""
import sys, os, io, json, struct, glob, math, subprocess, base64
import numpy as np
from PIL import Image, ImageDraw, ImageFont

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read_glb(path):
    b = open(path, 'rb').read()
    assert b[:4] == b'glTF'
    L = struct.unpack('<I', b[12:16])[0]
    js = json.loads(b[20:20 + L])
    off = 20 + L
    binL = struct.unpack('<I', b[off:off + 4])[0]
    return js, b[off + 8:off + 8 + binL]


def accessor(js, bn, i):
    a = js['accessors'][i]
    bv = js['bufferViews'][a['bufferView']]
    dt = np.dtype(CT[a['componentType']])
    n = NC[a['type']]
    o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    st = bv.get('byteStride') or dt.itemsize * n
    if st == dt.itemsize * n:
        arr = np.frombuffer(bn, dt, a['count'] * n, o).reshape(a['count'], n)
    else:
        arr = np.stack([np.frombuffer(bn, dt, n, o + k * st) for k in range(a['count'])])
    arr = arr.astype(np.float64) if a['componentType'] != 5125 and a['type'] != 'SCALAR' else arr
    if a.get('normalized') and dt.kind in 'iu':
        arr = arr / float(np.iinfo(dt).max)
    return arr


def node_matrix(n):
    if 'matrix' in n:
        return np.array(n['matrix'], float).reshape(4, 4).T
    t = n.get('translation', [0, 0, 0])
    s = n.get('scale', [1, 1, 1])
    x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4)
    M[:3, :3] = R * np.array(s)[None, :]
    M[:3, 3] = t
    return M


def load(path):
    """→ list of (P [n,3], N [n,3], UV [n,2] | None, idx [m,3], image | None, cutout)"""
    js, bn = read_glb(path)
    imgs = {}

    def image(i):
        if i not in imgs:
            im = js['images'][i]
            bv = js['bufferViews'][im['bufferView']]
            raw = bn[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
            imgs[i] = np.asarray(Image.open(io.BytesIO(raw)).convert('RGBA')).astype(np.float32) / 255
        return imgs[i]

    out = []

    def walk(ni, M):
        n = js['nodes'][ni]
        M = M @ node_matrix(n)
        if 'mesh' in n:
            for pr in js['meshes'][n['mesh']]['primitives']:
                at = pr['attributes']
                P = accessor(js, bn, at['POSITION'])
                P = (np.c_[P, np.ones(len(P))] @ M.T)[:, :3]
                if 'NORMAL' in at:
                    N = accessor(js, bn, at['NORMAL']) @ np.linalg.inv(M[:3, :3])
                else:
                    N = np.zeros_like(P)
                UV = accessor(js, bn, at['TEXCOORD_0']) if 'TEXCOORD_0' in at else None
                idx = accessor(js, bn, pr['indices']).reshape(-1, 3).astype(np.int64) if 'indices' in pr else np.arange(len(P)).reshape(-1, 3)
                mat = js['materials'][pr['material']] if 'material' in pr else {}
                tx = (mat.get('pbrMetallicRoughness') or {}).get('baseColorTexture')
                img = None
                if tx is not None:
                    t = js['textures'][tx['index']]
                    src = t.get('source', (t.get('extensions') or {}).get('EXT_texture_webp', {}).get('source'))
                    if src is not None:
                        img = image(src)
                col = (mat.get('pbrMetallicRoughness') or {}).get('baseColorFactor', [1, 1, 1, 1])
                out.append((P, N, UV, idx, img, mat.get('alphaMode', 'OPAQUE') != 'OPAQUE', col))
        for c in n.get('children', []):
            walk(c, M)

    sc = js['scenes'][js.get('scene', 0)]
    for ni in sc['nodes']:
        walk(ni, np.eye(4))
    return out


def view_matrix(az, el):
    """Camera az degrees round +Y from +Z towards +X, el degrees above the floor; returns rows right, up, towards the camera."""
    a, e = math.radians(az), math.radians(el)
    f = np.array([math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)])   # from the target to the camera
    r = np.cross([0, 1, 0], f)
    r /= np.linalg.norm(r)
    u = np.cross(f, r)
    return np.stack([r, u, f])


def draw(parts, W, H, az, el, lo, hi):
    V = view_matrix(az, el)
    c = (lo + hi) / 2
    cor = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])])
    cv = (cor - c) @ V.T
    span = max(cv[:, 0].max() - cv[:, 0].min(), cv[:, 1].max() - cv[:, 1].min(), 0.25) * 1.25
    sc = min(W, H) / span
    zb = np.full((H, W), -1e9)
    img = np.empty((H, W, 3), np.float32)
    img[:] = (0.93, 0.92, 0.89)
    Ld = np.array([0.45, 0.8, 0.55])
    Ld /= np.linalg.norm(Ld)

    def proj(P):
        q = (P - c) @ V.T
        return np.c_[W / 2 + q[:, 0] * sc, H / 2 - q[:, 1] * sc, q[:, 2]]

    def tri(S, cols, Nn, UV, im, cut, fac):
        """S: [m,3,3] screen triangles, Nn: [m,3,3] normals, UV: [m,3,2]"""
        for k in range(len(S)):
            (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = S[k]
            xa, xb = int(max(0, math.floor(min(x0, x1, x2)))), int(min(W - 1, math.ceil(max(x0, x1, x2))))
            ya, yb = int(max(0, math.floor(min(y0, y1, y2)))), int(min(H - 1, math.ceil(max(y0, y1, y2))))
            if xa > xb or ya > yb:
                continue
            den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
            if abs(den) < 1e-12:
                continue
            xs, ys = np.meshgrid(np.arange(xa, xb + 1) + 0.5, np.arange(ya, yb + 1) + 0.5)
            w0 = ((y1 - y2) * (xs - x2) + (x2 - x1) * (ys - y2)) / den
            w1 = ((y2 - y0) * (xs - x2) + (x0 - x2) * (ys - y2)) / den
            w2 = 1 - w0 - w1
            m = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
            if not m.any():
                continue
            z = w0 * z0 + w1 * z1 + w2 * z2
            sub = zb[ya:yb + 1, xa:xb + 1]
            m &= z > sub
            if not m.any():
                continue
            if cols is not None:
                colr = np.broadcast_to(np.array(cols[k], np.float32), m.shape + (3,))
                a = None
            else:
                n = w0[..., None] * Nn[k, 0] + w1[..., None] * Nn[k, 1] + w2[..., None] * Nn[k, 2]
                ln = np.linalg.norm(n, axis=2, keepdims=True)
                n = n / np.maximum(ln, 1e-9)
                d = np.abs(n @ Ld) if cut else np.clip(n @ Ld, 0, 1)
                if im is not None and UV is not None:
                    u = w0 * UV[k, 0, 0] + w1 * UV[k, 1, 0] + w2 * UV[k, 2, 0]
                    v = w0 * UV[k, 0, 1] + w1 * UV[k, 1, 1] + w2 * UV[k, 2, 1]
                    px = im[(np.floor((v % 1) * im.shape[0]).astype(int)) % im.shape[0], (np.floor((u % 1) * im.shape[1]).astype(int)) % im.shape[1]]
                    base, a = px[..., :3] * np.array(fac[:3], np.float32), px[..., 3]
                else:
                    base, a = np.broadcast_to(np.array(fac[:3], np.float32), m.shape + (3,)), None
                colr = base * (0.42 + 0.68 * d[..., None])
                if cut and a is not None:
                    m &= a > 0.4
                    if not m.any():
                        continue
            sub[m] = z[m]
            img[ya:yb + 1, xa:xb + 1][m] = np.clip(colr, 0, 1)[m]

    # the floor: lines every 10 cm (bold every 50 cm) as thin quads, the axes as arrows
    ext = max(hi[0] - lo[0], hi[2] - lo[2], 0.3) * 0.75 + 0.1
    cx, cz = c[0], c[2]
    g0x, g1x = math.floor((cx - ext) * 10) / 10, math.ceil((cx + ext) * 10) / 10
    g0z, g1z = math.floor((cz - ext) * 10) / 10, math.ceil((cz + ext) * 10) / 10
    quads, qc = [], []

    def quad(p0, p1, wd, col, y=0.0):
        d = np.array([p1[0] - p0[0], 0, p1[1] - p0[1]])
        n = np.cross(d / (np.linalg.norm(d) + 1e-9), [0, 1, 0]) * wd / 2
        a, b = np.array([p0[0], y, p0[1]]), np.array([p1[0], y, p1[1]])
        for t in ((a - n, a + n, b + n), (a - n, b + n, b - n)):
            quads.append(proj(np.array(t)))
            qc.append(col)

    quad((g0x, (g0z + g1z) / 2), (g1x, (g0z + g1z) / 2), g1z - g0z, (0.84, 0.83, 0.8), -0.002)
    k = int(round((g1x - g0x) * 10))
    for i in range(k + 1):
        x = g0x + i / 10
        b5 = abs(round(x * 10)) % 5 == 0
        quad((x, g0z), (x, g1z), 0.012 if b5 else 0.004, (0.55, 0.55, 0.55) if b5 else (0.7, 0.7, 0.68), -0.001)
    k = int(round((g1z - g0z) * 10))
    for i in range(k + 1):
        z = g0z + i / 10
        b5 = abs(round(z * 10)) % 5 == 0
        quad((g0x, z), (g1x, z), 0.012 if b5 else 0.004, (0.55, 0.55, 0.55) if b5 else (0.7, 0.7, 0.68), -0.001)
    al = min(0.5, ext * 0.8)
    quad((0, 0), (al, 0), 0.02, (0.85, 0.15, 0.1), 0.001)
    quad((0, 0), (0, al), 0.02, (0.1, 0.25, 0.9), 0.001)
    tri(np.array(quads), qc, None, None, None, False, None)
    # a staff of 1 m at the model's left front corner (white and red every 10 cm)
    sx, sz = lo[0] - 0.06, hi[2] + 0.02
    quads, qc = [], []
    for i in range(10):
        y0, y1 = i / 10, (i + 1) / 10
        for dx, dz in ((0.012, 0), (0, 0.012)):
            p = np.array([[sx - dx, y0, sz - dz], [sx + dx, y0, sz + dz], [sx + dx, y1, sz + dz], [sx - dx, y1, sz - dz]])
            quads += [proj(p[[0, 1, 2]]), proj(p[[0, 2, 3]])]
            qc += [(0.9, 0.2, 0.15) if i % 2 else (0.97, 0.97, 0.97)] * 2
    tri(np.array(quads), qc, None, None, None, False, None)
    for P, N, UV, idx, im, cut, fac in parts:
        S = proj(P)[idx]
        tri(S, None, N[idx], UV[idx] if UV is not None else None, im, cut, fac)
    return Image.fromarray((np.clip(img, 0, 1) ** (1 / 1.0) * 255).astype(np.uint8))


NODE_GEBAUT = r"""
// written by tools/garten/modelle_vorschau.py – the parts of built things as triangles (three's frame: Y up, the front at −Z)
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const [repo, out, ...ids] = process.argv.slice(2);
const T = await import(pathToFileURL(repo + '/viz3/node_modules/three/build/three.module.js'));
const { RoundedBoxGeometry } = await import(pathToFileURL(repo + '/viz3/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'));
const { GGDATEN: D } = await import(pathToFileURL(repo + '/viz3/src/gg/gg_dinge_daten.js'));
const K = { THREE: T, RoundedBoxGeometry }, res = {};
for (const d of D.DINGE) {
  if (!d.bau || (ids.length && !ids.includes(d.id))) continue;
  const t0 = performance.now(), parts = D.teile(d.id), by = new Map();
  let tris = 0;
  for (const p of parts) {
    const g = D.geo(K, p), st = D.STOFF[p.m];
    if (!g || !st) throw new Error(d.id + ': part ' + p.t + ' material ' + p.m);
    if (d.lehnt) g.rotateX(d.lehnt * Math.PI / 180);   // as gg_dinge.js stelle(): the top leans back to the wall
    const k = p.m + (p.an ? '|an' : '');
    if (!by.has(k)) by.set(k, { m: p.m, c: st.c, zwei: !!st.zwei, an: !!p.an, pos: [], nor: [] });
    const e = by.get(k);
    e.pos.push(g.attributes.position.array); e.nor.push(g.attributes.normal.array);
    tris += g.attributes.position.count / 3;
  }
  const cat = a => { const n = a.reduce((s, x) => s + x.length, 0), f = new Float32Array(n); let o = 0; for (const x of a) { f.set(x, o); o += x.length; } return Buffer.from(f.buffer).toString('base64'); };
  res[d.id] = { name: d.name, mass: d.mass, tris, parts: parts.length, ms: +(performance.now() - t0).toFixed(1), meshes: [...by.values()].map(e => ({ m: e.m, c: e.c, zwei: e.zwei, an: e.an, pos: cat(e.pos), nor: cat(e.nor) })) };
}
fs.writeFileSync(out, JSON.stringify(res));
"""


def gebaut(work, out, ids):
    os.makedirs(os.path.join(work, 'zw'), exist_ok=True)
    js = os.path.join(work, 'zw', 'gebaut.mjs')
    open(js, 'w').write(NODE_GEBAUT)
    repo = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
    dump = os.path.join(work, 'zw', 'gebaut.json')
    r = subprocess.run(['node', js, repo, dump] + ids, capture_output=True, text=True)
    if r.returncode:
        print((r.stderr or r.stdout)[-1500:])
        return 1
    R = json.load(open(dump))
    T = int(os.environ.get('PX', '380'))
    cols = int(os.environ.get('COLS', '3'))
    names = list(R.keys())
    rows = (len(names) + cols - 1) // cols
    try:
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
    except Exception:
        f = ImageFont.load_default()
    sheet = Image.new('RGB', (cols * 2 * T, max(1, rows) * (T + 22)), (40, 40, 40))
    dr = ImageDraw.Draw(sheet)
    lit = os.environ.get('AN', '1') == '1'
    for i, k in enumerate(names):
        e = R[k]
        parts, fest = [], []
        for m in e['meshes']:
            if m['an'] and not lit:
                continue
            P = np.frombuffer(base64.b64decode(m['pos']), np.float32).reshape(-1, 3).astype(np.float64)
            N = np.frombuffer(base64.b64decode(m['nor']), np.float32).reshape(-1, 3).astype(np.float64)
            c = m['c']
            col = [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, 1]
            parts.append((P, N, None, np.arange(len(P)).reshape(-1, 3), None, m['zwei'], col))
            if not m['an']:
                fest.append(P)   # a thing's size is measured without its flames (as gg_dinge.js does)
        allp = np.concatenate(fest)
        lo, hi = allp.min(0), allp.max(0)
        c, r = i % cols, i // cols
        x, y = c * 2 * T, r * (T + 22)
        sheet.paste(draw(parts, T, T, 180, 8, lo, hi), (x, y + 22))
        sheet.paste(draw(parts, T, T, 145, 26, lo, hi), (x + T, y + 22))
        sz = hi - lo
        ms = e['mass']
        ok = all(abs(a - b) <= max(0.02, b * 0.03) for a, b in zip([sz[0], sz[1], sz[2]], ms))
        dr.text((x + 4, y + 4), f"{k}  {sz[0]:.2f} × {sz[1]:.2f} × {sz[2]:.2f} m (Daten {ms[0]} × {ms[1]} × {ms[2]}{'' if ok else ' !'})  z0 {lo[1]:+.3f}  {int(e['tris'])} △  {len(e['meshes'])} Stoffe  {e['ms']} ms",
                fill=(255, 255, 255) if ok else (255, 170, 120), font=f)
        print(k, 'size', np.round(sz, 3), 'data', ms, 'min', np.round(lo, 3), 'max', np.round(hi, 3), int(e['tris']), 'tris', e['parts'], 'parts', len(e['meshes']), 'materials', e['ms'], 'ms', '' if ok else '  ! size', flush=True)
    sheet.save(out, quality=90)
    print('→', out)
    return 0


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    work, out = os.path.abspath(argv[0]), argv[1]
    if '--gebaut' in argv:
        return gebaut(work, out, [a for a in argv[2:] if not a.startswith('--')])
    ids = argv[2:] or sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(work, 'zw', '*.glb')))
    T = int(os.environ.get('PX', '300'))
    cols = int(os.environ.get('COLS', '3'))
    rows = (len(ids) + cols - 1) // cols
    try:
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
    except Exception:
        f = ImageFont.load_default()
    sheet = Image.new('RGB', (cols * 2 * T, rows * (T + 22)), (40, 40, 40))
    dr = ImageDraw.Draw(sheet)
    for i, aid in enumerate(ids):
        parts = load(os.path.join(work, 'zw', aid + '.glb'))
        allp = np.concatenate([p[0] for p in parts])
        lo, hi = allp.min(0), allp.max(0)
        tris = sum(len(p[3]) for p in parts)
        c, r = i % cols, i // cols
        x, y = c * 2 * T, r * (T + 22)
        sheet.paste(draw(parts, T, T, 0, 8, lo, hi), (x, y + 22))
        sheet.paste(draw(parts, T, T, 35, 28, lo, hi), (x + T, y + 22))
        dr.text((x + 4, y + 4), f'{aid}  {hi[0] - lo[0]:.2f} × {hi[1] - lo[1]:.2f} × {hi[2] - lo[2]:.2f} m  y0 {lo[1]:+.2f}  {tris} tris', fill=(255, 255, 255), font=f)
        print(aid, 'bbox', np.round(hi - lo, 3), 'min', np.round(lo, 3), tris, flush=True)
    sheet.save(out, quality=88)
    print('→', out)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))

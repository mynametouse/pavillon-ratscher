#!/usr/bin/env python3
"""feat/garten-modelle: free 3D models (CC0) for the library of things of the garden mode – fetch from Poly Haven, shrink, record.

  python3 -I tools/garten/modelle_holen.py <workdir>              fetch and convert every model of MODELLE that is not there yet
  python3 -I tools/garten/modelle_holen.py <workdir> id [id …]    only these (again, even if they are there)
  python3 -I tools/garten/modelle_holen.py <workdir> --nur-listen write manifest.json and QUELLEN.md anew from what is there

<workdir> is a folder outside the repo (downloads, the node packages). Per model: api.polyhaven.com/files/<id> names the 1k glTF with
its buffer and images; they go into <workdir>/dl/<id>/ – a directory of its own per model, sizes and MD5 checked against the API. Then
node (glTF-Transform, meshoptimizer, sharp: the pinned packages of tools/gltf, installed once into <workdir>/gt with npm ci) welds,
simplifies to at most `tris` triangles, shrinks the images to WebP of `px` pixels and packs the geometry with meshopt:

  viz3/extra/garten-modelle/dist/models/<id>.glb.json   glTF JSON with everything inline – the format of viz3/dist/models
  viz3/extra/garten-modelle/manifest.json               'mm' (entries of window.MODELMAN, slot = the Poly Haven id) and 'credits_add'
  viz3/extra/garten-modelle/QUELLEN.md                  every file: name, author, URL, licence, date, size
  viz3/extra/garten-modelle/modelle.json                the same as data (the tests read it: triangles, bytes, bounds)

Only data is downloaded (glTF JSON, binary buffers, images) and nothing of it is run. Every asset of Poly Haven is CC0
(https://polyhaven.com/license). A request the proxy refuses is not tried another way – the tool stops and says which host it was.
Run with -I (the downloads are untrusted data; no module is loaded from the working directory).
"""
import sys, os, json, subprocess, hashlib, time, re, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
EXTRA = os.path.join(ROOT, 'viz3', 'extra', 'garten-modelle')
OUT = os.path.join(EXTRA, 'dist', 'models')
API = 'https://api.polyhaven.com'
LIZENZ = 'CC0 1.0'
LIMIT_KB, LIMIT_TRIS = 700, 8000

# The models: key = Poly Haven id (also the slot in window.MODELMAN and the file name). px: larger side of the images (512 is plenty for
# small things; furniture one stands next to gets 1024 for its colour image: px_col), tris: triangle budget (≤ 8 000), err: the
# simplifier's first tolerance (share of the model's size), mask: part of the name of a material that is cut out by its alpha instead of
# blended (bristles: they write depth then and need no sorting).
MODELLE = {
    # sauna and arbour (increment 1)
    'wooden_bucket_01': dict(px=512),
    'wooden_bucket_02': dict(px=512),
    'round_wooden_table_02': dict(px=512, px_col=1024),
    'vintage_day_bed': dict(px=512, px_col=1024),
    'throw_pillows_01': dict(px=512),
    'vintage_oil_lamp': dict(px=512),
    'modern_ceiling_lamp_01': dict(px=512),
    'pot_enamel_01': dict(px=512, tris=6000),
    'Rockingchair_01': dict(px=512, px_col=1024, tris=8000),
    'plastic_monobloc_chair_01': dict(px=512),
    'wooden_table_02': dict(px=512, px_col=1024),
    'folding_wooden_stool': dict(px=512),
    # the rest of the list (increment 2)
    'painted_wooden_stool': dict(px=512),
    'wooden_picnic_table': dict(px=512, px_col=1024),
    'WoodenTable_02': dict(px=512),
    'small_wooden_table_01': dict(px=512),
    'Lantern_01': dict(px=512, tris=7000),
    'hanging_industrial_lamp': dict(px=512),
    'wooden_candlestick': dict(px=256),
    'vintage_electric_kettle': dict(px=512, tris=7000),
    'tea_set_01': dict(px=512),
    'wooden_cutting_board': dict(px=512),
    'carved_wooden_plate': dict(px=512),
    'metal_jug': dict(px=512),
    'watering_can_metal_01': dict(px=512, tris=7000),
    'metal_toolbox': dict(px=512, tris=7000),
    'wooden_ladder': dict(px=512, px_col=1024),
    'steel_frame_shelves_01': dict(px=512, px_col=1024),
    'wooden_display_shelves_01': dict(px=512, px_col=1024),
    'wooden_broom': dict(px=512, tris=7000, mask='bristles'),
    'wooden_crate_01': dict(px=512),
    'planter_pot_clay': dict(px=512),
    'planter_box_01': dict(px=512),
    'planter_box_03': dict(px=512),
    'hanging_picture_frame_02': dict(px=512),
    'garden_gnome': dict(px=512, tris=7000),
    'wine_barrel_01': dict(px=512, px_col=1024),
    'painted_wooden_cabinet': dict(px=512, px_col=1024),
    'painted_wooden_nightstand': dict(px=512),
    'painted_wooden_shelves': dict(px=512),
    'painted_wooden_chair_02': dict(px=512),
    'jug_01': dict(px=512),
    'dustpan': dict(px=512),
}
# Looked at and not taken (3.12.2026) – a word mark or a label in the colour image (no brands, no logos in the model): garden_gloves_01 and
# trowel_01 (a maker's name), wall_clock (a name on the dial), hanging_picture_frame_01 (a text as the picture), ceramic_vase_01 (a bar
# code sticker), hatchet (a small stamped mark, the look of a known make); cement_bag, propane_tank, Barrel_01 (prints) were not fetched. barrel_stove is a rusty fire barrel, not a stove; stone_fire_pit
# would be a second fire place beside the catalogue's own.

NODE_SCRIPT = r"""
// written by tools/garten/modelle_holen.py – one Poly Haven glTF → glTF JSON with meshopt geometry and WebP images inline
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, textureCompress, reorder, meshopt, getBounds } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const [src, dst, px, pxCol, budget, err0, zw, mask] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src);
const root = doc.getRoot();
// plain standard materials only (no index of refraction, specular, transmission …): three would make physical materials of them – other
// shader programs than the page's models use; a flame keeps its glow (emissive strength)
const dropped = [];
for (const ext of root.listExtensionsUsed())
  if (/^KHR_materials_/.test(ext.extensionName) && ext.extensionName !== 'KHR_materials_emissive_strength') { dropped.push(ext.extensionName); ext.dispose(); }
if (mask) for (const m of root.listMaterials()) if (m.getName().includes(mask)) m.setAlphaMode('MASK').setAlphaCutoff(0.45);
await doc.transform(dedup(), prune());
const tris = () => root.listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices() ? p.getIndices().getCount() / 3 : p.getAttribute('POSITION').getCount() / 3), 0), 0);
const t0 = tris(), steps = [];
if (t0 > +budget) {
  await doc.transform(weld({ tolerance: 0.0001 }));
  // the simplifier keeps what the tolerance allows: widen it until the budget holds (the last steps drop detail one sees only close up)
  for (const e of [+err0, 0.004, 0.008, 0.015, 0.03, 0.06]) {
    if (tris() <= +budget) break;
    await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: (+budget * 0.97) / tris(), error: e, lockBorder: false }), prune());
    steps.push([e, tris()]);
  }
}
// images: colour (and emission) may be larger than normal and roughness maps
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+pxCol, +pxCol], quality: 82, slots: /baseColor|emissive/i }));
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+px, +px], quality: 84, slots: /^(?!.*(baseColor|emissive))/i }));
// an image still not WebP (in no known slot): convert it too
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+px, +px], quality: 84, formats: /png|jpe?g/ }));
await doc.transform(prune());
// for tools/garten/modelle_vorschau.py: the same model before packing (plain floats), outside the repo
if (zw) await io.write(zw, doc);
await doc.transform(reorder({ encoder: MeshoptEncoder }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
const sc = root.getDefaultScene() || root.listScenes()[0], b = getBounds(sc);
root.listTextures().forEach((t, i) => t.setURI('img' + i + '.' + (t.getMimeType() || 'image/webp').split('/')[1]));
const { json, resources } = await io.writeJSON(doc, { format: 0 });
const b64 = u8 => Buffer.from(u8).toString('base64');
for (const bf of json.buffers || []) { const r = resources[bf.uri]; if (r) bf.uri = 'data:application/octet-stream;base64,' + b64(r); }
const imgs = [];
for (const im of json.images || []) {
  const r = resources[im.uri];
  if (!r) throw new Error('image without data: ' + im.uri);
  const meta = await sharp(Buffer.from(r)).metadata();
  imgs.push({ name: im.name || '', w: meta.width, h: meta.height, kb: Math.round(r.byteLength / 102.4) / 10, mime: im.mimeType || 'image/webp' });
  im.uri = 'data:' + (im.mimeType || 'image/webp') + ';base64,' + b64(r);
}
const txt = JSON.stringify(json);
fs.writeFileSync(dst, txt);
const r3 = v => +v.toFixed(3);
console.log(JSON.stringify({
  tris0: t0, tris: tris(), steps, kb: Math.round(txt.length / 102.4) / 10,
  bbox: b.max.map((v, i) => r3(v - b.min[i])), bmin: b.min.map(r3), bmax: b.max.map(r3),
  images: imgs,
  materials: root.listMaterials().map(m => ({ name: m.getName(), alpha: m.getAlphaMode(), double: m.getDoubleSided(), col: !!m.getBaseColorTexture(), nrm: !!m.getNormalTexture(), orm: !!m.getMetallicRoughnessTexture(), emis: !!m.getEmissiveTexture() })),
  nodes: root.listNodes().filter(n => n.getMesh()).map(n => n.getName()),
  ext: json.extensionsUsed || [], dropped,
}));
"""


class Refused(Exception):
    pass


def curl(url, out, tries=2):
    """One download with curl through the session's proxy. A refusal (403/407 of the proxy, a reset) raises Refused – no other route."""
    if os.path.exists(out) and os.path.getsize(out) > 0:
        return
    tmp = out + '.part'
    r = subprocess.run(['curl', '-sS', '-L', '--fail', '--retry', str(tries), '--max-time', '300', '-o', tmp, '-w', '%{http_code}', url],
                       capture_output=True, text=True)
    code = (r.stdout or '').strip()[-3:]
    if r.returncode:
        if os.path.exists(tmp):
            os.remove(tmp)
        host = re.sub(r'^https?://([^/]+)/.*$', r'\1', url)
        raise Refused(f'{host}: curl exit {r.returncode}, HTTP {code or "–"}: {(r.stderr or "").strip()[:200]} ({url})')
    os.replace(tmp, out)


def md5(path):
    h = hashlib.md5()
    with open(path, 'rb') as f:
        for blk in iter(lambda: f.read(1 << 20), b''):
            h.update(blk)
    return h.hexdigest()


SAFE = re.compile(r'^[A-Za-z0-9_.\-]+(/[A-Za-z0-9_.\-]+)*$')


def fetch(work, aid, res='1k'):
    """Download the glTF of a model with what it includes into <work>/dl/<aid>/ (its own directory). Returns (path of the .gltf, record)."""
    d = os.path.join(work, 'dl', aid)
    os.makedirs(d, exist_ok=True)
    fj = os.path.join(d, 'files.json')
    curl(f'{API}/files/{aid}', fj)
    F = json.load(open(fj))
    g = F['gltf'][res]['gltf']
    files = [(os.path.basename(g['url']), g)] + list(g.get('include', {}).items())
    rec = []
    for rel, e in files:
        if not SAFE.match(rel) or '..' in rel or not e['url'].startswith('https://'):
            raise SystemExit(f'{aid}: unexpected file name or URL {rel!r} {e.get("url")!r}')
        p = os.path.join(d, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        curl(e['url'], p)
        if os.path.getsize(p) != e['size'] or md5(p) != e['md5']:
            os.remove(p)
            raise SystemExit(f'{aid}: {rel} does not match the size or MD5 the API states – removed, run again')
        rec.append({'datei': rel, 'url': e['url'], 'bytes': e['size'], 'md5': e['md5']})
    gl = os.path.join(d, files[0][0])
    # the glTF may only point at the files that came with it
    J = json.load(open(gl))
    names = {rel for rel, _ in files}
    for x in (J.get('buffers') or []) + (J.get('images') or []):
        u = x.get('uri', '')
        if u not in names:
            raise SystemExit(f'{aid}: the glTF points at {u[:80]!r}, which did not come with it')
    return gl, rec


def node_env(work):
    """The pinned packages of tools/gltf (package-lock.json) in <work>/gt – installed once, without install scripts."""
    gt = os.path.join(work, 'gt')
    if not os.path.isdir(os.path.join(gt, 'node_modules', '@gltf-transform')):
        os.makedirs(gt, exist_ok=True)
        for f in ('package.json', 'package-lock.json'):
            shutil.copy2(os.path.join(ROOT, 'tools', 'gltf', f), os.path.join(gt, f))
        r = subprocess.run(['npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund'], cwd=gt, capture_output=True, text=True)
        if r.returncode:
            raise SystemExit('npm ci (tools/gltf) failed: ' + (r.stderr or r.stdout)[-400:])
    open(os.path.join(gt, 'modelle_opt.mjs'), 'w').write(NODE_SCRIPT)
    return gt


def convert(work, gt, gl, aid, cfg):
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.join(work, 'zw'), exist_ok=True)
    dst = os.path.join(OUT, aid + '.glb.json')
    px = cfg.get('px', 512)
    r = subprocess.run(['node', os.path.join(gt, 'modelle_opt.mjs'), gl, dst, str(px), str(cfg.get('px_col', px)),
                        str(cfg.get('tris', LIMIT_TRIS)), str(cfg.get('err', 0.002)), os.path.join(work, 'zw', aid + '.glb'), cfg.get('mask', '')],
                       capture_output=True, text=True, cwd=gt)
    if r.returncode:
        raise SystemExit(f'{aid}: node failed: {(r.stderr or r.stdout)[-600:]}')
    return json.loads(r.stdout.strip().splitlines()[-1])


def listen():
    """manifest.json, QUELLEN.md and modelle.json from the records kept in modelle.json (only models whose file is there)."""
    mj = os.path.join(EXTRA, 'modelle.json')
    M = json.load(open(mj)) if os.path.exists(mj) else {}
    M = {k: v for k, v in sorted(M.items(), key=lambda kv: kv[0].lower()) if os.path.exists(os.path.join(OUT, v['file']))}
    json.dump(M, open(mj, 'w'), ensure_ascii=False, indent=1)
    mm = {k: {'file': v['file'], 'bbox': v['bbox'], 'bmin': v['bmin'], 'front': 0, 'nodes': []} for k, v in M.items()}
    autoren = sorted({a for v in M.values() for a in v['autoren']}, key=lambda s: s.split()[-1].lower())
    man_p = os.path.join(EXTRA, 'manifest.json')
    man = json.load(open(man_p)) if os.path.exists(man_p) else {}
    man['mm'] = mm
    man['credits_add'] = ('<li>Garten gestalten – Möbel und Kleinteile der Bibliothek (' + str(len(M)) + ' Modelle: Stühle, Tische, Lampen, '
                          'Geschirr, Eimer, Gartengerät, Regale, Töpfe): Poly Haven, CC0 – Modelle von ' + ', '.join(autoren) + '</li>') if M else ''
    json.dump(man, open(man_p, 'w'), ensure_ascii=False, indent=1)
    L = ['# Quellen der Modelle von „Garten gestalten“ (feat/garten-modelle)', '',
         'Geladen mit `tools/garten/modelle_holen.py` von Poly Haven (https://polyhaven.com) – jedes Asset dort steht unter **CC0 1.0** '
         '(https://polyhaven.com/license: gemeinfrei, keine Namensnennung nötig; wir nennen die Autoren trotzdem). Geladen wurden nur '
         'Modell- und Bilddateien (glTF, Puffer, JPG/PNG in 1k); ausgeliefert wird je Modell eine Datei `dist/models/<id>.glb.json` '
         '(Geometrie vereinfacht und mit meshopt gepackt, Bilder als WebP, alles in der Datei).', '',
         '| Modell (Poly Haven) | Name | Autor | Seite | Lizenz | veröffentlicht | geladen | Dreiecke (Original → geliefert) | Bilder | geliefert |',
         '|---|---|---|---|---|---|---|---|---|---|']
    tot = 0
    for k, v in M.items():
        tot += v['kb']
        L.append(f"| `{k}` | {v['name']} | {', '.join(v['autoren'])} | https://polyhaven.com/a/{k} | {LIZENZ} | {v['veroeffentlicht']} | {v['geladen']} | "
                 f"{v['tris0']} → {v['tris']} | {len(v['images'])} × WebP ≤ {max([max(i['w'], i['h']) for i in v['images']] or [0])} px | {v['kb']:.0f} KB |")
    L += ['', f'Zusammen {len(M)} Modelle, {tot / 1024:.1f} MB geliefert.', '', '## Geladene Dateien (Original, je Modell ein eigener Ordner im Arbeitsordner; nicht im Repo)', '']
    for k, v in M.items():
        L.append(f'**{k}**')
        L.append('')
        for f in v['quelle']:
            L.append(f"- `{f['datei']}` – {f['bytes']} Bytes, MD5 `{f['md5']}` – {f['url']}")
        L.append('')
    open(os.path.join(EXTRA, 'QUELLEN.md'), 'w').write('\n'.join(L).rstrip() + '\n')
    print(f'{len(M)} models, {tot / 1024:.2f} MB → manifest.json, QUELLEN.md, modelle.json')


def main(argv):
    if not argv:
        print(__doc__)
        return 2
    work = os.path.abspath(argv[0])
    args = argv[1:]
    if '--nur-listen' in args:
        listen()
        return 0
    ids = [a for a in args if not a.startswith('--')]
    unknown = [a for a in ids if a not in MODELLE]
    if unknown:
        raise SystemExit('not in MODELLE: ' + ', '.join(unknown))
    todo = ids or [k for k in MODELLE if not os.path.exists(os.path.join(OUT, k + '.glb.json'))]
    mj = os.path.join(EXTRA, 'modelle.json')
    M = json.load(open(mj)) if os.path.exists(mj) else {}
    os.makedirs(os.path.join(work, 'dl', 'ph_api'), exist_ok=True)
    lst = os.path.join(work, 'dl', 'ph_api', 'assets_models.json')
    try:
        curl(f'{API}/assets?t=models', lst)
    except Refused as e:
        print('REFUSED', e, flush=True)
        return 3
    A = json.load(open(lst))
    gt = node_env(work)
    bad = []
    for aid in todo:
        cfg = MODELLE[aid]
        if aid not in A:
            print('not at Poly Haven:', aid, flush=True)
            bad.append(aid)
            continue
        try:
            gl, rec = fetch(work, aid)
        except Refused as e:
            print('REFUSED', e, flush=True)
            return 3
        st = convert(work, gt, gl, aid, cfg)
        info = A[aid]
        M[aid] = {
            'file': aid + '.glb.json', 'name': info['name'], 'autoren': list(info['authors'].keys()),
            'veroeffentlicht': time.strftime('%Y-%m-%d', time.gmtime(info['date_published'])), 'geladen': time.strftime('%Y-%m-%d'),
            'lizenz': LIZENZ, 'seite': f'https://polyhaven.com/a/{aid}', 'tris0': st['tris0'], 'tris': st['tris'], 'kb': st['kb'],
            'bbox': st['bbox'], 'bmin': st['bmin'], 'images': st['images'], 'materials': st['materials'], 'ohne': st.get('dropped', []), 'quelle': rec,
        }
        json.dump(M, open(mj, 'w'), ensure_ascii=False, indent=1)
        flag = ('' if st['kb'] <= LIMIT_KB else '  ! over %d KB' % LIMIT_KB) + ('' if st['tris'] <= LIMIT_TRIS else '  ! over %d triangles' % LIMIT_TRIS)
        if flag:
            bad.append(aid)
        print(f"{aid:28s} {st['tris0']:6d} → {st['tris']:5d} tris  {st['kb']:6.0f} KB  {st['bbox']}  "
              f"{[(i['w'], i['kb']) for i in st['images']]} {[m['alpha'] for m in st['materials']]}{flag}", flush=True)
    listen()
    if bad:
        print('check:', ', '.join(bad))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))

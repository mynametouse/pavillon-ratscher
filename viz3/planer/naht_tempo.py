"""planer/tempo: places of the program changed for speed (docs/planer/tempo.md); how such a list is read: naht.py."""
TEXT = {
    # one shader program for all walls and roofs with a photo: their numbers are uniforms (grund/tempo/foto.js)
    'grund/bau/bau_wand_stoff.js': [
        ('export const WANDSTOFF = (() => {\n', "import { FOTO } from '../tempo/foto.js';\nexport const WANDSTOFF = (() => {\n"),
        ('      const q = o.grau\n', '      return m;\n', '      FOTO.kleide(m, { mittel: o.grau ? M.map(() => (M[0] + M[1] + M[2]) / 3) : M, kraft: +k, bunt: o.grau ? 0 : 1 });\n'),
        ('    M.color.setRGB(1 / Q.mittel[0], 1 / Q.mittel[1], 1 / Q.mittel[2]);\n    return M;\n', '    M.color.setRGB(1 / Q.mittel[0], 1 / Q.mittel[1], 1 / Q.mittel[2]);\n    return FOTO.auch(FOTO.weiss(THREE, M));\n'),
        # panes, the rooms behind them and the glass of a roof: one program as well
        ('    m.onBeforeCompile = sh => {\n      sh.uniforms.uAbend = u;\n', '    m.userData.abend = u;\n', "    FOTO.abend(m, u, farbe ? 'zimmer' : 'scheibe');\n"),
    ],
    'grund/bau/bau_dach_haut.js': [
        ("import { BAUNETZ } from './bau_netz.js';\n", "import { BAUNETZ } from './bau_netz.js';\nimport { FOTO } from '../tempo/foto.js';\n"),
        ('    m.onBeforeCompile = sh => {\n      sh.fragmentShader = sh.fragmentShader.replace(\n        \'#include <map_fragment>\',\n', "    return m;\n  }\n  const bild = ", '    FOTO.kleide(m, { bunt: o.bunt ?? 0.5 });\n'),
        ("      m.defines = { USE_UV: '' };\n      m.onBeforeCompile = sh => {\n        sh.uniforms.uAbend = u;\n", "      S.beiZeit(z => (u.value = z.nacht || 0));\n", "      FOTO.abend(m, u, 'dach');\n"),
    ],
    'grund/welt/haeuser.js': [
        ("import { BAUFEST } from '../bau/bau_fest.js';\n", "import { BAUFEST } from '../bau/bau_fest.js';\nimport { FOTO } from '../tempo/foto.js';\n"),
        # … and their photos are those of the other materials: one file, one place on the card, and they wait like them
        ("import { markDirty, patchSV } from '../../core/assets.js';\n", "import { markDirty, patchSV, texUse } from '../../core/assets.js';\n"),
        ('nachher: m => patchSV(m)', """nachher: m => patchSV(FOTO.auch(m)), aussen: (file, o, k, dreh) => {
      const { t } = texUse(file, !!o.farbe, [1 / k[0], 1 / k[1]], dreh, true);
      t.anisotropy = 4;
      return t;
    }"""),
    ],
    'grund/bau/bau_stoff.js': [
        ("function neu({ THREE, basis = '../', nachher, feinheit = 4 }, TAFELN = []) {", "function neu({ THREE, basis = '../', nachher, feinheit = 4, aussen }, TAFELN = []) {"),
        ('    function gelegt(file, o, kachel, dreh) {\n', """    function gelegt(file, o, kachel, dreh) {
      if (aussen && kachel) {
        const k = `${file}|${kachel}|${dreh || 0}`;
        if (!bilder.has(k)) bilder.set(k, aussen(file, o, kachel, dreh || 0));
        return bilder.get(k);
      }
"""),
    ],
    # relief and shine of a photo come after the first picture (grund/tempo/fein.js), and what comes late goes up to the card one a frame (grund/tempo/hoch.js)
    'core/assets.js': [
        ("export const VORRAT = new Set(); // photos that wait: { tex, hol(manager) }\n", "import { FEIN } from '../grund/tempo/fein.js';\nimport { HOCH } from '../grund/tempo/hoch.js';\nexport const VORRAT = new Set(); // photos that wait: { tex, hol(manager), fein: relief or shine }\n"),
        ("    rec.tex = new THREE.Texture();\n    VORRAT.add(rec);\n    rec.hol = (manager = LM) => {", '  } else rec.tex = TXL.load(BASE + file, done, undefined, fail);\n', """    const art = FEIN.art(file);
    rec.fein = !!art;
    rec.tex = art ? FEIN.leer(art) : FEIN.farbe(new THREE.Texture());
    VORRAT.add(rec);
    rec.hol = (manager = LM) => {
      rec.hol = null;
      VORRAT.delete(rec);
      return new Promise(fertig =>
        new THREE.ImageLoader(manager).setCrossOrigin('anonymous').load(
          BASE + file,
          im => HOCH.nimm(rec.tex, im, () => (done(), fertig())),
          undefined,
          () => (fail(), fertig())
        )
      );
    };
"""),
    ],
    'eztree/textures.js': [
        ("import * as THREE from 'three';\n", "import * as THREE from 'three';\nimport { FEIN } from '../grund/tempo/fein.js';\nimport { HOCH, NACHHER } from '../grund/tempo/hoch.js';\n"),
        ('  const texture = TL().load(url, t => {\n', '  texture.premultiplyAlpha = true;\n', """  const art = FEIN.art(url),
    kopieren = t => {
      // (the copies of other scales: their picture is there now, too)
      for (const c of (kopien.get(t) || new Map()).values()) if (c !== t) c.needsUpdate = true;
    },
    texture = art ? FEIN.leer(art) : TL().load(url, kopieren);
  if (art) NACHHER.dann(() => new THREE.ImageLoader().load(url, im => HOCH.nimm(texture, im)));
"""),
    ],
    # the photos in the ground (lawn, gravel, the floor of a wood …) are seen from close by only: they come after the first picture, straight to the card – no 29 MB of them in the page
    'core/detail.js': [
        ("import { ANISO, markDirty, texFile, texFileOf, TEXMAN, whenLoaded } from './assets.js';\n", "import { ANISO, markDirty, texFileOf, TEXMAN } from './assets.js';\nimport { BASE } from './head.js';\nimport { HOCH, NACHHER } from '../grund/tempo/hoch.js';\n"),
        ('const data = new Uint8Array(SZ * SZ * 4 * N);', 'const data = new Uint8Array(4 * N); // (one grey pixel a layer: „no detail“)'),
        ('new THREE.DataArrayTexture(data, SZ, SZ, N);', 'new THREE.DataArrayTexture(data, 1, 1, N);'),
        ('  S.tex = tex;\n', '  S.tex = tex;\n  S.U = { value: tex }; // (one for every shader that looks into it)\n'),
        ('  const recs = NAMES.map(', '  return S;\n})();\nwindow.DETAIL', """  NACHHER.dann(() =>
    HOCH.schichten(NAMES.map(n => TEXMAN[n] && BASE + texFileOf(n, 'col')), SZ).then(t => {
      S.U.value = S.tex = t;
      tex.dispose();
      S.ready = true;
      S.layers = N;
      markDirty(true);
    })
  );
"""),
    ],
    'garden/env.js': [
        ("import { DETAIL } from '../core/detail.js';\n", "import { DETAIL } from '../core/detail.js';\nimport { HOCH } from '../grund/tempo/hoch.js';\n"),
        ('    sh.uniforms.tDet = { value: DETAIL.tex };\n', '    sh.uniforms.tDet = DETAIL.U;\n'),
        # its two sheets (grund/tempo/boden_malen.js): the grain is a tile, the garden's soft edge is reckoned round the garden only
        ("import { LAGE } from '../core/gartenrahmen.js';\n", "import { LAGE } from '../core/gartenrahmen.js';\nimport { BODENMALEN } from '../grund/tempo/boden_malen.js';\n"),
        ("  g.globalAlpha = 0.4; // natur-boden: (seen from above", "  g.fillStyle = '#829a58';\n  // natur-boden: no lawn ends along a ruler", "  BODENMALEN.korn(g, p, '#71834d');\n"),
        ("runs out over a metre and a half\n  g.filter = ", "runs out over a metre and a half\n  BODENMALEN.nah(g, STREAM.GARTEN.map(q => toPx(q[0], q[1])), (p / GSZ) * 3);\n  g.filter = "),
        ("  g.fill();\n  g.filter = 'none';\n", "  g.fill();\n  g.restore();\n"),
        ("  g.filter = 'blur(' + (p / GSZ) * 0.8 + 'px)';\n  g.fillStyle = 'rgb(0,255,0)';\n", "  BODENMALEN.nah(g, STREAM.GARTEN.map(q => toPx(q[0], q[1])), (p / GSZ) * 3);\n  g.filter = 'blur(' + (p / GSZ) * 0.8 + 'px)';\n  g.fillStyle = 'rgb(0,255,0)';\n"),
        ("  g.fill();\n  g.filter = 'blur(' + Math.max(1,", "  g.fill();\n  g.restore();\n  g.filter = 'blur(' + Math.max(1,"),
        # … and so do the relief and the shine of the lawn and the gravel
        ("texUse(texFileOf('lawn', 'nrm'), false, rep).t", "texUse(texFileOf('lawn', 'nrm'), false, rep, 0, true).t"),
        ("texUse(texFileOf('lawn', 'orm'), false, rep).t", "texUse(texFileOf('lawn', 'orm'), false, rep, 0, true).t"),
        ("texUse(texFileOf('gravel', 'nrm'), false, [1, 1]).t : null;\n", "texUse(texFileOf('gravel', 'nrm'), false, [1, 1], 0, true).t : null;\n  if (gravN) HOCH.IMMER.add(gravN);\n"),
    ],
    # grass, ferns and dandelions of the model files stand only where a garden has them: no file for none
    'garden/grass.js': [
        ('  if (MODELS.grass1)\n', '  if (MODELS.grass1 && tufts.length)\n'),
        ('  if (MODELS.grass2)\n', '  if (MODELS.grass2 && tufts.length)\n'),
        ("  if (MODELS.fern) instanceVariants(", "  if (MODELS.fern && ferns.length) instanceVariants("),
        ('  if (MODELS.dandelion)\n', '  if (MODELS.dandelion && dand.length)\n'),
    ],
    # the ways' soft edge: painted at half the size and laid over the sheet twice as large, instead of a blur over nine million pixels
    'grund/welt/boden_bild.js': [
        ('    c.width = g.canvas.width;\n    c.height = g.canvas.height;\n', '    c.width = g.canvas.width / 2;\n    c.height = g.canvas.height / 2;\n'),
        ("    alle(c.getContext('2d', { willReadFrequently: true }), toPx, mass, kahl, 0.4);\n    g.drawImage(c, 0, 0);\n", "    const k = c.getContext('2d', { willReadFrequently: true });\n    k.scale(0.5, 0.5);\n    alle(k, toPx, mass, kahl, 0.4);\n    g.save();\n    g.filter = 'none';\n    g.drawImage(c, 0, 0, g.canvas.width, g.canvas.height);\n    g.restore();\n"),
    ],
    # a kind of tree is grown when the garden has one of it (grund/tempo/baum_spaet.js); one grown later takes the day's leaves then
    'garden/trees.js': [
        ("import { LAGE } from '../core/gartenrahmen.js';\n", "import { LAGE } from '../core/gartenrahmen.js';\nimport { BAUMSPAET } from '../grund/tempo/baum_spaet.js';\n"),
        ('      TREES[k.key] = buildTreeKind(k);\n', '      TREES[k.key] = BAUMSPAET.huelle(k, buildTreeKind);\n'),
    ],
    'wetter/wx_wind.js': [('  for (const K of Object.values(TREES)) leaf(K && K.leaf);\n', '  for (const K of Object.values(TREES)) if (!K.spaeter) leaf(K.leaf);\n')],
    'garden/laub_jahr.js': [
        ("import { TREEG, TREES } from './trees.js';\n", "import { TREEG, TREES } from './trees.js';\nimport { BAUMSPAET } from '../grund/tempo/baum_spaet.js';\n"),
        ('    for (const k of Object.keys(TREES)) {\n      const K = TREES[k];\n      if (!K || !K.leaf || !LAUBREIN.ARTEN[k]) continue;\n', '    const eine = k => {\n      const K = TREES[k];\n      if (K.spaeter || !K.leaf || !LAUBREIN.ARTEN[k]) return;\n'),
        ('      ART.set(k, A);\n      nach.set(K.leaf, A);\n    }\n', '      ART.set(k, A);\n      nach.set(K.leaf, A);\n    };\n    for (const k of Object.keys(TREES)) eine(k);\n    BAUMSPAET.folge(k => (eine(k), setze()));\n'),
    ],
    # the drawings of the bed plants: a garden with beds asks for them when they are laid out, every other one when the network is free
    'gbau/gb_karten.js': [
        ("import { GBSTAUDE } from './gb_staude.js';\n", "import { GBSTAUDE } from './gb_staude.js';\nimport { NACHHER } from '../grund/tempo/hoch.js';\n"),
        ('\nGBKARTEN.lade();', '\nNACHHER.dann(() => GBKARTEN.lade());'),
    ],
    # the pictures of the flowers (stand-ins until then: bw_blume.js)
    'bewuchs/bw_blume.js': [
        ("import { BWKARTE } from './bw_karte.js';\n", "import { BWKARTE } from './bw_karte.js';\nimport { NACHHER } from '../grund/tempo/hoch.js';\n"),
        ('    const img = file =>\n      new Promise(res => {\n        const im = new Image();\n        im.onload = () => res(im);\n        im.onerror = () => res(null);\n        im.src = base + \'bewuchs/\' + file;\n      });\n', """    const img = file =>
      new Promise(res =>
        NACHHER.dann(() => {
          const im = new Image();
          im.src = base + 'bewuchs/' + file;
          im.decode().then(
            () => res(im),
            () => res(null)
          );
        })
      );
"""),
    ],
}

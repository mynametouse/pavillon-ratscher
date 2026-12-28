"""The seam between the general planner and the other garden's program (docs/planer/KONZEPT.md): what …/planer/ takes from viz3/src and what it does otherwise.

Nothing here changes a file of viz3/src: planer/bauen3d.py copies the modules, applies this list to the copy and bundles that. So the main page is the same whatever
stands here – and when a file of the other garden changes under a patch, the planner's build stops and says where (viz3/test/planer_3d.py, .github/workflows/planer.yml).

  RAUS   modules left out (regular expressions from the start of the name, in viz3/src/modules.txt)      BLEIBT   … but not these
  a file viz3/src/grund/ersatz/<name>.js stands in for viz3/src/<name>.js (same exports as far as the kept modules ask for them)
  DAZU   modules of the planner's own (viz3/src/grund/): { name: the module it comes after }
  TEXT   { file: [(what stands there – exactly once –, what stands there instead) or (from this, up to before that – None: to the end –, what stands there instead), …] }
  SEITE  the same for the page (viz3/shell/*.html)
  WORTE  [(files, regular expression, what stands there instead) …]   words of the other garden in the sentences of the kept modules
  LAZY   programs beside the page (viz3/src/lazy/): bundled from the same copy into …/planer/lazy/

A package that needs places of its own (docs/planer/AUFTRAEGE.md) keeps them in a file beside this one, naht_<package>.py, with the same names; they are added at the end.
"""
import glob, importlib.util, os

RAUS = [
    # the village, the town, the road, the games: not of any garden
    r'(fert|zombie|grenzland|strategie|zukunft|verkehr|world|welt|laeden|dorf|einkauf|drinnen|strassen|bus|amt|schleusingen|schleusingen-ansicht|handy|haeuser|dinge)/',
    r'(ferne|fassade|weltwald|stadtgruen|navi|karte|jetpack|vehicles|gebaeude|wissen|netz)/',
    # the pavilion, the workshop of a joiner, the neighbours
    r'pavilion/', r'werk/', r'npc/', r'game/quests\.js', r'audio/(music|piper)', r'gbau/gb_pavillon',
    r'gg/(gg_werk|gg_fertigung|gg_einf|gg_fs_|gg_rundgang_werk)',
    # today's things of the other garden, built by hand
    r'garden/(details_|carport|holzhaus|greenhouse|bungalow|washhouse|stil|atelier|places|stream|workshop|garage|nachbarn_echt|hof_|ronald|baum_jung|heute_moebel)',
    r'garden/(garten_heute|dorf_jahr|dinge_jahr|boden_alt)',
    # its houses as building blocks (garden/koerper/bau.js): to be loaded by a garden that names one (haus.modell, docs/planer/paket.md)
    r'garden/koerper/',
    # proposals drawn for that one garden, and its aerial photo under the plan
    r'gg/gg_(vor|luftbild)\.js', r'gbau/gb_vor(_daten)?\.js',
]
BLEIBT = [
    r'pavilion/house_base\.js', r'npc/npc_real\.js', r'werk/mod_', r'gg/gg_werkzeug\.js', r'world/(siteplan|plan_grund)\.js',
    r'garden/details_haus1(_dinge|_stoff|_innen|_licht)?\.js',
]
DAZU = {
    'grund/welt/gelaende.js': 'garden/stream_geo.js',
    'grund/welt/boden_bild.js': 'grund/welt/gelaende.js',
    'grund/welt/wuchs.js': 'grund/welt/boden_bild.js',
    'grund/welt/haeuser.js': 'time/abend.js',
    'grund/welt/linien.js': 'grund/welt/haeuser.js',
    'grund/welt/bilder.js': 'boot/report.js',
}
TEXT = {
    # a frame of its own between the drawing and the garden is a matter of the other garden: here world = garden (metres east and north of the packet's place)
    'core/gartenrahmen.js': [("an = wahl ? wahl === 'echt' : normal;", 'an = false;')],
    # the photos of a material wait until something made of it is seen (grund/welt/bilder.js); what is drawn into canvases and what shaders take by themselves comes at once
    'core/assets.js': [
        # the pictures as they are on the published page, on a test server too: the compressed ones are more than twice as heavy on the way (?tex2=1 to compare)
        (r"  S.dflt = TEX2_LIVE || /\/vorschau\//.test(location.pathname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);", '  S.dflt = TEX2_LIVE;'),
        ('export function texFile(file, srgb, img) {\n', 'export const VORRAT = new Set(); // photos that wait: { tex, hol(manager) }\nexport function texFile(file, srgb, img, spaeter) {\n'),
        ('  if (texCache[key]) return texCache[key];\n', '  if (texCache[key]) {\n    if (!spaeter && texCache[key].hol) texCache[key].hol();\n    return texCache[key];\n  }\n'),
        ('  } else rec.tex = TXL.load(BASE + file, done, undefined, fail);\n', '''  } else if (spaeter) {
    rec.tex = new THREE.Texture();
    VORRAT.add(rec);
    rec.hol = (manager = LM) => {
      rec.hol = null;
      VORRAT.delete(rec);
      return new Promise(fertig =>
        new THREE.ImageLoader(manager).setCrossOrigin('anonymous').load(
          BASE + file,
          im => {
            rec.tex.image = im;
            rec.tex.needsUpdate = true;
            done();
            fertig();
          },
          undefined,
          () => (fail(), fertig())
        )
      );
    };
  } else rec.tex = TXL.load(BASE + file, done, undefined, fail);
'''),
        ('export function texUse(file, srgb, rep, rot = 0) {\n  const rec = texFile(file, srgb);\n', 'export function texUse(file, srgb, rep, rot = 0, spaeter = false) {\n  const rec = texFile(file, srgb, false, spaeter);\n'),
        ("true, rep, rot),\n    n = texUse(", "true, rep, rot, true),\n    n = texUse("),
        ("|| 'jpg'}`, false, rep, rot),\n    r = texUse(`tex/${name}_orm.${ex.orm || 'jpg'}`, false, rep, rot);", "|| 'jpg'}`, false, rep, rot, true),\n    r = texUse(`tex/${name}_orm.${ex.orm || 'jpg'}`, false, rep, rot, true);"),
    ],
    # the fences of today are those of the packet
    'garden/fences.js': [
        ('export const FENCE_DEFAULT = (() => {', 'export const FENCES_DEFAULT = ', 'export const FENCE_SUED = null;\n'),
        ('[FENCE_DEFAULT, FENCE_SUED].filter(Boolean);', 'window.SITE.zaeune.map(f => ({ ...f, builtin: true }));'),
        # the list and what works on it stay (plan, ideas, photo); what stands there is built by grund/welt/linien.js
        ('  const posts = [],\n    boxes = [],\n    postMat', '  FENCES.push(f);\n  return f;', '  if (window.LINIEN) LINIEN.zaun(f);\n'),
        ('  scene.remove(f.group);\n  f.group.traverse', '  scene.remove(f.group);\n  if (window.LINIEN) LINIEN.zaunWeg(f);\n  f.group.traverse'),
    ],
    # the places to jump to: the model from outside, the plan, the garden (from where the packet has its longest view); none in a pavilion
    'game/player.js': [
        ("for (const [k, v] of Object.entries({\n  modell: {", 'export const SPOTS = KERN.spots();', """const START = window.SITE.start;
for (const [k, v] of Object.entries({
  modell: { mode: 'orbit', az: 225, el: 24, r: 30, label: 'Modellansicht' },
  draufsicht: { mode: 'top', label: 'Draufsicht' },
  garten: { mode: 'walk', pos: START.pos, get z() { return KERN.ground(START.pos[0], START.pos[1]) || 0; }, yaw: START.yaw, pitch: 0, label: 'Garten' },
}))
  KERN.spot(k, v);
"""),
        ("KERN.scenario('werkstatt', { label: 'Werkstatt Klingenholz', order: 12, run: () => go('werkstatt') });", ''),
        ('// viewpoints that differ per variant (B:', 'export function applySpots(v) {', ''),
        ('Object.entries(SPOTS_VAR[v])', 'Object.entries({})'),
        ('// the pavilion and its tower, ladders and roof (only near the garden)', '// where zones and borrowed lights measure from', ''),
        ('// inside the pavilion (EG or OG, below the roof)', '// a visit to the pavilion from the places menu', 'window.inHouseNow = () => false;\n'),
    ],
    # the library of moving figures stays, the neighbours and their goats are not loaded
    'npc/npc_real.js': [
        ('const STANDIN = () => [NPCS.hubert.fig, NPCS.ronald.fig, ...GOATS.map(g => g.fig), TRACTOR, MOWER];', 'const STANDIN = () => [];'),
        ("if (!QS.get('lowfig')) whenLoaded(() => setTimeout(loadReal, 400));", ''),
        ('window.NPC.real = REAL;', ''),
    ],
    # the plan from above stays; publishing into the other garden's repository does not (grund/teilen shares a garden, as window.PLANER_TEILEN)
    'world/siteplan.js': [
        ('  // ---------- share: public link, publish for everyone (website), plan code ----------', "  // ---------- start: this browser's plan,", """  const openShare = v => window.PLANER_TEILEN && window.PLANER_TEILEN(v),
    publish = () => {},
    updateShare = () => {};
"""),
        ('  fetchPlan().then(pl => {', '  return {\n    onMode,', ''),
        # the names in the plan are those of the packet's houses
        ("    for (const [k, cls] of L) {\n      if (k === '_pav') {", '    if (window.RATSCHER && LATE.RATSCHER.ready) LATE.RATSCHER.overlay(', '''    for (const h of window.SITE.haeuser) {
      const n = h.foot.length,
        c = h.foot.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n], [0, 0]);
      if (!h.nachbar) put(pr(c[0], c[1], h.h), h.name, 'bl');
    }
'''),
    ],
    # it begins with the garden of today – on the test server, too – and right in the garden mode, without the start screen
    'boot/boot.js': [
        ("(/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname) ? 'fertig' : '0')", "'0'"),
    ],
    'modus/modus.js': [
        ("want = QS.get('modus'),", "want = QS.get('modus') || 'garten',"),
    ],
    'game/play.js': [
        ('for (const w of [NPCS.hubert, NPCS.ronald]) {', 'for (const w of []) {'),
    ],
    # sounds: „inside“ are the buildings of this garden, not the pavilion
    'audio/audio.js': [
        ("    if (P.mode !== 'walk' || P.feet >= G.zC) return false;", '    return eg || og || tw || KERN.inside(P.x, P.y, P.feet);', "    if (P.mode !== 'walk') return false;\n"),
        ('return eg || og || tw || KERN.inside(P.x, P.y, P.feet);', 'return KERN.inside(P.x, P.y, P.feet);'),
        ('    const [px, py] = ORT.pav(),\n      ds = Math.hypot(px - G.STV[0], py - G.STV[1]);', '    if (!greeted && ', ''),
    ],
    # the ground: the heights and the picture of the packet instead of the other garden's meadows, tracks, pasture, lake and houses
    'garden/env.js': [
        ("import * as THREE from 'three';\n", "import * as THREE from 'three';\nimport { GELAENDE } from '../grund/welt/gelaende.js';\nimport { BODENBILD } from '../grund/welt/boden_bild.js';\n"),
        ('const c = center || V(2, 2, 3),', 'const c = center || V(2, 2, 3 + GELAENDE.hoehe(2, 2)),'),
        ('placeSun(V(cx, cy, 3));', 'placeSun(V(cx, cy, 3 + GELAENDE.hoehe(cx, cy)));'),
        ('const PATHS_ECHT = () => [', 'export const PATHS = LAGE.an', ''),
        ('export const PATHS = LAGE.an', '// construction phase 0 – the garden of today', 'export const PATHS = [];\n'),
        ('const v = (window.PHASE | 0) === 0 ? 1 : 0;', 'const v = 0; // the ways of the packet are there today'),
        ('  for (let k = 0; k < 70; k++) {\n    const cx = rr(-GSZ / 2, GSZ / 2),', "  g.fillStyle = '#829a58';\n  // natur-boden: no lawn ends along a ruler", ''),
        ("  {\n    // Ronald's goats: the worn ground of their pasture", '  // garten-richtig (V20v): a tree put right has its worn disc', ''),
        ("  g.fillStyle = '#c9c0ae';\n  padFill(g, toPx);", "  g.strokeStyle = '#c4baa6';", '  BODENBILD.male(g, toPx, p / GSZ);\n'),
        ("const grd = g.createRadialGradient(...toPx(...LAGE.C), (p / GSZ) * 18, ...toPx(...LAGE.C), (p / GSZ) * 55);", "const grd = g.createRadialGradient(...toPx(0, 0), (p / GSZ) * 95, ...toPx(0, 0), (p / GSZ) * 118);"),
        ("  g.fillStyle = 'rgb(255,255,0)';\n  padFill(g, toPx);", "  g.strokeStyle = 'rgb(255,255,0)';", '  BODENBILD.maske(g, toPx, p / GSZ);\n'),
        # a way has the colour of its surface, the photo of gravel gives the grain
        ('vec3 nearC = mix( bC, grav * 1.1, gMsk.r );', "vec3 gvM = textureLod( tDet, vec3( 0.5, 0.5, ${LY('gravel')} ), 12.0 ).rgb; vec3 nearC = mix( bC, gPaint.rgb * mix( 1.0, dot( grav, vec3( 0.3, 0.59, 0.11 ) ) / max( dot( gvM, vec3( 0.3, 0.59, 0.11 ) ), 0.02 ), 0.5 ), gMsk.r );"),
        ('  const gm = new THREE.Mesh(new THREE.PlaneGeometry(GSZ, GSZ), groundMat);\n', "  for (const geo of [GELAENDE.netz(), GELAENDE.ring()]) {\n  const gm = new THREE.Mesh(geo, groundMat);\n"),
        ('  gm.receiveShadow = true;\n  gm.userData.noMerge = true;\n  scene.add(gm);\n', "  gm.receiveShadow = true;\n  gm.userData.noMerge = true;\n  gm.name = 'gelaende';\n  scene.add(gm);\n  }\n"),
        ('if (!GEO_REAL) landErsatz();', '// ---------- neighbour sheds, garage, bungalow, village ----------', ''),
        ('for (let i = 0; i < 42; i++) {', None, ''),
    ],
    # the packet's trees and hedges, on its ground
    'garden/trees.js': [
        ("import * as THREE from 'three';\n", "import * as THREE from 'three';\nimport { GELAENDE } from '../grund/welt/gelaende.js';\n"),
        ('m4.compose(V(x, y, -0.03), q, new THREE.Vector3(sx, sy, sx));', 'm4.compose(V(x, y, GELAENDE.hoehe(x, y) - 0.03), q, new THREE.Vector3(sx, sy, sx));'),
        ("COL.push([x - rad, x + rad, y - rad, y + rad, 0, 4, 'tree', ph != null ? 0 : undefined, ph]);", "const z0 = GELAENDE.hoehe(x, y);\n    COL.push([x - rad, x + rad, y - rad, y + rad, z0 - 0.5, z0 + 4, 'tree', ph != null ? 0 : undefined, ph]);"),
        ("GLBT.fir.push({ x, y, rot:", "GLBT.fir.push({ x, y, z: GELAENDE.hoehe(x, y), rot:"),
        ('z: -0.078 * s,', 'z: GELAENDE.hoehe(x, y) - 0.078 * s,'),
        ('if (KIND_OF[t[4]]) return addTreeInst(KIND_OF[t[4]], x, y, h, r, t[5], i);', 'if (KIND_OF[t[4]] || TREES[t[4]]) return addTreeInst(KIND_OF[t[4]] || t[4], x, y, h, r, t[5], i);'),
        ('function hedges() {\n  bankBushes();', '// distant ring: cheap crown blobs', """function hedges() {
  // the shrubs of the packet (its hedges: grund/welt/linien.js)
  const P = window.GRUNDSTUECK,
    L = [...P.bestand, ...((P.umgebung && P.umgebung.linien) || [])];
  for (const d of L) {
    if (d.typ === 'strauch') strauch(rnd(), d.x, d.y, d.hoehe || Math.max(0.8, d.krone * 0.9), d.krone / 2);
  }
  window.HECKEN = { vor: HEC, nach: HEC, fill: 0 };
}
"""),
        ('for (let i = 0; i < 260; i++) {', 'for (let i = 0; i < 0; i++) {'),
    ],
    # grass, flowers and shrubs: the classes come from the packet (grund/welt/wuchs.js), there are no maps to fetch
    'bewuchs/bewuchs.js': [
        ("if (QS.has('nobewuchs') || !window.RATSCHER || !RATSCHER.on) return S;", "if (QS.has('nobewuchs')) return S;"),
        ("if (!RATSCHER.ready || S.mode === 'aus') return;", "if (S.mode === 'aus') return;"),
    ],
    'bewuchs/bw_karte.js': [
        ("import { LAGE } from '../core/gartenrahmen.js';\n", "import { LAGE } from '../core/gartenrahmen.js';\nimport { WUCHSWELT } from '../grund/welt/wuchs.js';\n"),
        ('const SITE = { x0: -50, x1: 42, y0: -52, y1: 48 };', 'const SITE = WUCHSWELT.KASTEN;'),
        ('  function ruleAt(x, y) {\n', '  // ---------- ?lage=echt', '  const ruleAt = WUCHSWELT.at;\n'),
        ("    S.phase = 'index';\n    fetch(BASE + 'bewuchs/z/index.json')", '  // a PNG → its red channel', "    S.phase = 'none';\n    stale();\n    basisNeu();\n  }\n"),
        ("buf.fill(S.phase === 'index' ? 0 : 2 | (5 << 5), o, o + n);", 'for (let k = 0; k < n; k++) buf[o + k] = WUCHSWELT.at(x0 + (k + 0.5) * res, y);'),
        ('const SR = 0.25,', 'const SR = WUCHSWELT.RES,'),
        ('    // natur-boden: in the garden of today only the slab with the old garage keeps the grass out, later the pavilion with its gravel\n', '    if (STREAM.onBridge(x, y)) return nie;', ''),
        ('    if (STREAM.onBridge(x, y)) return nie;', '    if (!NOPATH.value && gravelMask', ''),
        ("    const T = STREAM.TERR;\n    // garten-bestand", '    return c;\n  }\n  // the ground: within', ''),
    ],
    'garden/grass.js': [
        ('  const [u, v] = LAGE.zurueck(x, y);\n  return u > -1.0 && u < 6.8 && v > -1.0 && v < 5.0;', '  return false;'),
        ('const platz = () => LAGE.kasten((window.PHASE | 0) > 0 ? [-1.0, 6.8, -1.0, 5.0] : [0, 4, 0, 4]);', 'const platz = () => ({ c: [0, 1e5], az: 0, hx: 0.1, hy: 0.1 });'),
        ('const amPavillonrand = LAGE.kasten([-2.2, 8.2, -2.2, 6.2]);', 'const amPavillonrand = platz();'),
        ('...(LAGE.an ? MOWBOX() : { x0: -14, y0: -47, nx: 128, ny: 352 }),', '...MOWBOX(),'),
        # the tufts and ferns by hand (the pavilion's edge, trunks, the brook) and the clumps from before the vegetation
        ('  const N = OFFLINE ? 22000 : HQ0 ? 22000 : 6000;\n', "  GLL.load(BASE + 'grass/grass.glb.json'", '  const N = 0,\n    pts = [];\n'),
        ('  for (let i = 0; i < (HQ0 || OFFLINE ? 260 : 80); i++) {', '  // nothing grows through the slab terrace', ''),
    ],
    # trodden ways: from the gate to the doors, not from the slab of the old garage
    'garden/boden_echt.js': [
        ('    const P = GRASS.platz();\n', '    // worn patches their owners keep', ''),
        ("    const haupt = geh(tor, T1('platte'), 0.66);\n", '    yield;\n    // the workshop', """    let haupt = null;
    for (const [p] of T) {
      yield;
      const L = geh(tor, p, 0.6);
      haupt = haupt || L;
    }
"""),
        ("geh(T1('platte'), BODENREIN.vorTuer(W, ...T1('platte'), 0.9), 0.46)", 'geh(tor, BODENREIN.vorTuer(W, ...tor, 0.9), 0.46)'),
        ("geh(T1('platte'), p, 0.34)", 'geh(tor, p, 0.34)'),
        ("window.PHASE | 0 && gravelMask(x, y) > 0.3", 'gravelMask(x, y) > 0.3'),
    ],
    # the plan and its advisers: the buildings, ways and waters of the packet
    'gplan/gplan.js': [
        ('  const BLD = {\n', '  // the site changes when a building is moved', '  const BLD = Object.fromEntries(S0.haeuser.map(h => [h.key, h]));\n'),
        ('    const slab = [\n', '    const B = STREAM.BR,', """    const garten = GBLAGE.garten,
      buildings = [];
    // a house moved in the draft stands at its new place, one taken away is not there (BUILD: grund/welt/haeuser.js)
    for (const h of S0.haeuser) {
      const b = BUILD[h.key];
      if (b && b.weg) continue;
      buildings.push({ key: h.key, name: h.name, g: h.g, h: h.h, gen: h.gen, nachbar: h.nachbar, foot: b && b.tf && (b.dx || b.dy || b.da) ? h.foot.map(q => b.tf(q[0], q[1])) : h.foot });
    }
"""),
        ('      paths: PATHS,\n', '      paths: S0.wege,\n'),
        ('      brook: (x, y) => Math.abs(STREAM.across(x, y)),\n      ditch: STREAM.WT,', '      brook: S0.wasser,\n      ditch: 0,'),
    ],
    # where the garden lies on the earth: sun, moon, weather
    'gplan/gplan_sun.js': [
        ('  const LAT = 50.4991,\n    LON = 10.7692,\n', '  const hier = () => (globalThis.GRUNDSTUECK || { ort: { lat: 51, lon: 10 } }).ort,\n'),
        ('lst = (gmst(jd) + LON) % 360,', 'lst = (gmst(jd) + hier().lon) % 360,'),
        ('la = LAT * D2R;', 'la = hier().lat * D2R;'),
        ('    LAT,\n    LON,\n', '    get LAT() {\n      return hier().lat;\n    },\n    get LON() {\n      return hier().lon;\n    },\n'),
    ],
    'lazy/entwurf.js': [('  if (o.site) site = o.site;', '  if (o.site) (site = o.site), (globalThis.GRUNDSTUECK = { ort: o.site.ort });')],
    # … and so do the two pictures of the smallest things (seen from less than three metres)
    'render/nah.js': [('      lade();\n    });', '      (function los() {\n        if (window.PAV_LOADED) lade();\n        else setTimeout(los, 300);\n      })();\n    });')],
    # the walking figure comes when the garden stands there, too
    'game/avatar.js': [
        ('      setTimeout(\n        () =>\n          setKind(A.kind).then(() => {\n            if (A.ready) setView3(CAM3.want, true);\n          }),\n        900\n      )\n',
         '      setTimeout(function los() {\n        if (!window.PAV_LOADED) return setTimeout(los, 300);\n        setKind(A.kind).then(() => {\n          if (A.ready) setView3(CAM3.want, true);\n        });\n      }, 900)\n'),
    ],
    # a garden opens in the light of the afternoon (gg/gg_tageslicht.js finds its finest hour), not at half past seven with the sun behind the trees
    'time/clock.js': [('const S = { t: 7 * 60 + 30, rate:', 'const S = { t: 15 * 60 + 10, rate:')],
    'time/daynight.js': [
        ('  const LAT = 50.4705,\n    LON = 10.7801,', '  const LAT = window.GRUNDSTUECK.ort.lat,\n    LON = window.GRUNDSTUECK.ort.lon,'),
        # the sky of the next hours is fetched ahead, but not before the garden stands there (grund/welt/bilder.js asks for it then)
        ('    if (nx) skyLoad(nx);', '    if (nx && window.PAV_LOADED) skyLoad(nx);'),
        ('    if (nx) envLoad(nx);', '    if (nx && window.PAV_LOADED) envLoad(nx);'),
        ('      tb = b ? skyLoad(b) : null;', '      tb = b && (window.PAV_LOADED || L.kTex > 0.5) ? skyLoad(b) : null;'),
        ('      rb = b ? envLoad(b) : null;', '      rb = b && (window.PAV_LOADED || L.kTex > 0.5) ? envLoad(b) : null;'),
    ],
    # the crops' picture only where there are fields
    'bewuchs/bw_blume.js': [
        ("      img('acker.png'),", "      ((window.GRUNDSTUECK.umgebung || {}).flaechen || []).some(d => d.art === 'acker') ? img('acker.png') : null,"),
    ],
    'gg/gg_wochenende_rein.js': [('    LAT = 50.47, // the garden, as the weather module has it (wetter/wx_data.js)\n    LON = 10.78,', '    LAT = (globalThis.GRUNDSTUECK || { ort: { lat: 51 } }).ort.lat,\n    LON = (globalThis.GRUNDSTUECK || { ort: { lon: 10 } }).ort.lon,')],
    # (the weather service learns the place to a tenth of a degree, about ten kilometres: nobody has to know which garden)
    'wetter/wx_data.js': [('  const LAT = 50.4705,\n    LON = 10.7801;', '  const grob = v => Math.round(v * 10) / 10,\n    LAT = grob((globalThis.GRUNDSTUECK || { ort: { lat: 51 } }).ort.lat),\n    LON = grob((globalThis.GRUNDSTUECK || { ort: { lon: 10 } }).ort.lon);')],
    # whole gardens at a click: laid onto the plot of the packet
    # „Genießen“ begins at the gate of the packet, not at the bridge over the brook
    'gg/gg_rundgang.js': [
        ('    const e = STREAM.bridgeGardenEnd,\n', '    W.tor = [e[0], e[1]];', '    const { vor, tor: e, weg: hinein } = window.SITE.ankunft;\n'),
        ('    const weg = best ? best.L : (T.paths && T.paths[0]) || null;', '    const weg = best ? best.L : hinein;'),
    ],
    # one may walk round the whole property
    'game/walkable.js': [
        ('  const r = Math.hypot(P.x - 2, P.y - 2);\n', '}', '''  const { mitte: M, umkreis: U } = window.SITE,
    r = Math.hypot(P.x - M[0], P.y - M[1]);
  if (r > U) {
    P.x = M[0] + ((P.x - M[0]) * U) / r;
    P.y = M[1] + ((P.y - M[1]) * U) / r;
  '''),
    ],
    # the last button of the bar leads back to the shelf (what was planned is kept: planer/laden.js)
    'gg/gg_rahmen.js': [
        ('title="Planung beenden – das Geplante bleibt im Garten stehen">Beenden</button>`;', 'title="Zurück zu deinen Gärten – das Geplante ist gesichert">Meine Gärten</button>`;'),
        ("else if (a === 'ende') GBAU.exit();", "else if (a === 'ende') location.href = './';"),
        ('title="Menü: Modus wechseln, Einstellungen, Hilfe (Esc)"', 'title="Menü: Meine Gärten, Einstellungen, Hilfe (Esc)"'),
    ],
    # one welcome, with what every garden can do; no news from the workshop
    'gg/gg_neu.js': [
        ("      name: 'Werkstatt und Fräse',", '    },\n  ];', '''      name: 'Hindurchgehen',
      satz: 'Zu Fuß durch den eigenen Garten, bei Tag und am Abend',
      bild: () => GGSZBILD.url('abendbank', 'tag'),
      hin: () => document.querySelector('[data-bereich="geniessen"]').click(),
'''),
        ("      { v: VERSION, L: NEUES },\n", ''),
        ('const neu = nr === NEUESTE,', 'const neu = false,'),
        ("da = kennt(),\n      NEU = LISTEN[nr].L;", "da = false,\n      NEU = LISTEN[nr].L;"),
    ],
    # the performance test: this garden's views, and how long and how much was loaded
    'render/perf.js': [
        ("    ['Modell', 'modell'],\n", "  ];\n  const rows = [];", "    ['Vogelblick', 'modell'],\n    ['Zu Fuß', 'garten'],\n    ['Plan', 'draufsicht'],\n"),
        ("    `Leistungstest Pavillon Ratscher (Variante ${VARIANT === 'A' ? 'Turm' : 'Leiter'})`,", '''    'Leistungstest Gartenplaner',
    `Geladen in ${((window.PLANER_LADEZEIT || 0) / 1000).toFixed(1)} s · ${(performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation')).reduce((s, e) => s + (e.transferSize || 0), 0) / 1e6).toFixed(1)} MB über das Netz`,'''),
    ],
    # nobody's goats graze next door
    'gplan/gplan_rules.js': [
        ("        fact(\n          db,\n          /ziege|verbiss/,\n          'Die Ziegen beim Nachbarn und Rehe oder Hasen schälen Rinde und fressen junge Triebe.'\n        ),", "        'Rehe und Hasen schälen Rinde und fressen junge Triebe.',"),
    ],
    'gplan/gplan_model.js': [("'Verbissschutz (Ziegen, Rehe, Hasen)'", "'Verbissschutz (Rehe, Hasen)'")],
    'gg/gg_ideen.js': [
        ("import { GBIDEEN } from '../gbau/gb_ideen.js';\n", "import { GBIDEEN } from '../gbau/gb_ideen.js';\nimport { ideenOrt } from '../grund/grund_ideen.js';\n"),
        ('  function lies0(key) {\n', '  // natur-ideen: the ground as it is in the draft that is shown', '  function lies0(key) {\n    S0K = key;\n    return (S0 = ideenOrt(window.HAEUSER.mitTueren(), window.SITE));\n  }\n'),
        # which of the other garden's buildings may give way, and its pavilion
        ('      `<div class="gg-row gg-ideen-bestand"', '      falt(\n        \'ideen:eigen\',', ''),
        ('    out.push(pavillon());\n', ''),
        # (price and lights a line each, as the gardens drawn for this plot have them)
        ('    zeile: `${eur(c.idee.kosten.alles)} · ${GBIDBLICK.lichter(c.idee)} Lichter`,', '    zeile: `${eur(c.idee.kosten.alles)}\\n${GBIDBLICK.lichter(c.idee)} Lichter`,'),
    ],
    'gg/gg_fertig.js': [
        # (what a garden costs is said once it has been drawn for this plot)
        ('      [preis, licht] = da ? [da.idee.kosten.alles, GBIDBLICK.lichter(da.idee)] : g.etwa;\n', '      [preis, licht] = da ? [da.idee.kosten.alles, GBIDBLICK.lichter(da.idee)] : [];\n    if (!da) return g.kurz;\n'),
        # (price and lights a line each, as the gardens drawn for this plot have them)
        ('    return `${eur(preis)} · ${licht} Lichter`;\n', '    return `${eur(preis)}\\n${licht} Lichter`;\n'),
    ],
    'gbau/gb_ideen.js': [
        ("      ['bungalow', 'am Bungalow'],\n", '    ];\n    const used', "      ...(L.site.buildings || []).map(b => [b.key, (b.g === 'f' ? 'an der ' : 'am ') + b.name]),\n"),
    ],
}
SEITE = {
    'menu.html': [
        ('<button type="button" class="mresume" data-mclose>Weiter</button>', '<button type="button" class="mresume" data-mclose>Weiter</button>\n          <a class="mresume" href="./">Meine Gärten</a>'),
        ('Ton, Spielfigur, Spielzeit, Grafik, KI&#8209;Gespräche', 'Ton, Uhr, Ansicht, Grafik'),
        ('Einführung, Steuerung, wenn etwas klemmt', 'Gehen, umschauen, benutzen'),
        ('aria-label="Spiel"><h3>Spiel</h3>', 'aria-label="Zu Fuß"><h3>Zu Fuß</h3>'),
        ('                <dt>Grünes Feld</dt>', '                <dt><kbd>Leertaste</kbd></dt><dd>springen</dd>', ''),
        ('                <dt><kbd>1</kbd>–<kbd>8</kbd></dt>', '                <dt>Uhr oben rechts</dt>', ''),
        ('Tempo, Warten, Datum; nachts aufs Tagesbett legen: Schlafen bis 7 Uhr', 'Tempo, Tageszeit, Datum'),
        ('                <dt>Fahren</dt><dd><kbd>E</kbd> einsteigen', '                <dt><kbd>Esc</kbd> / <kbd>M</kbd></dt>', ''),
        (' · <kbd>Bild ↑</kbd><kbd>Bild ↓</kbd> Bauphase</dd>', '</dd>'),
        ('                <dt>Planen</dt><dd>Möbel ziehen', '              </dl>', ''),
        ('                <dt>Leiste unten</dt>', '              </dl>', ''),
    ],
    # the picture while it loads is one of the other garden: the plain colours behind it do
    'panel_3d.html': [
        ('      <img src="laden/garten.webp" alt="" fetchpriority="high" onerror="this.remove()">\n', ''),
        ('Das Modell geht von selbst durch sechs Ansichten und dreht sich dabei. Danach kannst du das Ergebnis kopieren und mir schicken.', 'Der Garten geht von selbst durch drei Ansichten und dreht sich dabei. Danach kannst du das Ergebnis kopieren.'),
        ('<small>Entwurfsstudie, vereinfacht</small>', ''),
    ],
}
# parts of the page the planner does without: the pictures, the film and the panoramas of the other garden
SEITE_OHNE = ['panel_pano.html', 'panel_film.html', 'panel_gallery.html', 'notes.html']
WORTE = []  # naht_worte.py
LAZY = ['entwurf', 'stauden', 'roboter']

# the packages' own lists, after these and in the order of their names
for _p in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'naht_*.py'))):
    _s = importlib.util.spec_from_file_location(os.path.basename(_p)[:-3], _p); _m = importlib.util.module_from_spec(_s); _s.loader.exec_module(_m)
    for _n in ('RAUS', 'BLEIBT', 'SEITE_OHNE', 'WORTE', 'LAZY'): globals()[_n].extend(getattr(_m, _n, []))
    for _n in ('TEXT', 'SEITE'):
        for _f, _l in getattr(_m, _n, {}).items(): globals()[_n].setdefault(_f, []).extend(_l)
    for _f, _nach in getattr(_m, 'DAZU', {}).items():
        if DAZU.setdefault(_f, _nach) != _nach: raise SystemExit(f'{_s.name}.py: {_f} comes after {DAZU[_f]} already')

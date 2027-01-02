// ===================== feat/gartenbau 3: the planned buildings in the 3D garden (GB3D) =====================
// Draws what gbau/gb_bau.js describes: one group per building, its parts merged by material (a handful of draw calls each), built only
// when a building is planned. Materials are the garden's own (core/mats.js, garden/site_base.js boardMat) or plain colours – no new
// shader programs. The walker: walls and furniture as colliders, floors and steps as walk surfaces (own entries of COL and WALK, reused,
// never removed – game/walkable.js keeps indices), the doors as hinged doors of the walk controller (core/geo.js DOORS).
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { R as MALER, scene, V } from '../core/head.js';
import { GERAET } from '../boot/geraet.js';
import { PORTION } from '../boot/laden_portion.js';
import { KERN } from '../core/kern.js';
import { HAEPPCHEN } from '../core/haeppchen.js'; // v26-fluss
import { ANISO, dimIndoor, grime, markDirty, patchSV, pbrMat, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { warmUp } from '../render/render.js';
import { GBB3D } from './gb_budget_3d.js'; // natur-budget
import { GBBFEIN } from './gb_budget_fein.js'; // natur-budget
import { boardLeaf, COL, DOORS, glassLeaf, hingeDoor, rectCorners, siteUV, WALK } from '../core/geo.js';
import { boardMat, MATS as SM } from '../garden/site_base.js';
import { FENCE_MAT } from '../garden/fences.js';
import { floorAt, rebuildGrids } from '../game/walkable.js'; // (floorAt: natur-versorgung)
import { GBKAT } from './gb_katalog.js';
import { GBTON } from './gb_ton.js'; // planer „Ideen“: timber in the colour of a picture
import { GBUFERMAT } from './gb_bachufer_mat.js'; // natur-bach
import { GBBAU } from './gb_bau.js';
import { GBSTRAUCH } from './gb_strauch.js'; // v25-sinn: today's shrubs make room
import { GBKARTEN } from './gb_karten.js';
import { GBSTAUDE } from './gb_staude.js'; // natur-stauden: near as small models, far as their pictures
import { GBGRUEN3D } from './gb_gruen_3d.js'; // natur-flaechen: the plants of free beds and meadows
import { GBHUEGEL3D } from './gb_huegel_3d.js'; // natur-flaechen: gentle mounds are ground
import { GBTEICH3D } from './gb_teich_3d.js'; // natur-flaechen: … and a pond lies in it
import { GBWIESE3D } from './gb_wiese_3d.js'; // natur-flaechen: meadows, beds, pond plants from ready-made pieces
import { INNENRAUMMAT } from './gb_innen_mat.js'; // natur-innen
import { GBGEL } from './gb_gelaende.js'; // echt-bauen gelaende: the triangles of a stone
import { GBSPASS } from './gb_spass.js'; // natur-spass: shapes of its own (a pumpkin, a sail)
import { GBSPFORM } from './gb_spass_form.js'; // natur-spass: timber with broken edges, peeled trunks
import { GBSPSTOFF } from './gb_spass_stoff.js'; // natur-spass
import { HSTOFF } from './gb_haus_stoff.js'; // natur-haeuser
import { HBUNT } from './gb_haus_bunt.js'; // v26-fluss
import { VSWBILD } from '../vs/vs_wasser_bild.js'; // natur-wasser: the picture and the materials of pumps, filters, taps
import { ROBBILD } from '../pflege/rob_bild.js'; // v25-roboter
import { VSWFORM } from '../vs/vs_wasser_form.js'; // natur-wasser: their shapes
import { LAUBJAHR } from '../garden/laub_jahr.js'; // … its lawns follow the year as the garden's ground does
import { LAUBREIN } from '../garden/laub_jahr_rein.js';
import { GBLINBILD } from './gb_linie_bild.js'; // natur-linien: hedges, fences, walls along a curve
import { FSTOFF } from '../fert/fert_stoff.js'; // v25-fertigung
import { GBFORM } from './gb_form.js'; // natur-wege
import { GBWEG } from './gb_weg.js'; // natur-wege
import { GBWEG3D } from './gb_weg3d.js'; // natur-wege: gravel, mulch, slabs … of free forms
import { GBHIRN3D } from './gb_hirn3d.js'; // natur-hirnholz: wood cut across and along
import { MODSTOFF } from '../werk/mod_stoff.js'; // v25-maschinen: the machines of a workshop
export const GB3D = (() => {
  const S = { n: 0, tris: 0, ms: 0, builds: 0, drape: 0 };
  // ---------------- materials: made on first use, shared by all buildings ----------------
  const MC = {};
  const P = (hex, o = {}) => plain(Object.assign({ color: hex, roughness: 0.85 }, o));
  const FIX = {
    holz: () => MAT.kvh,
    boden: () => MAT.plank,
    // seen from inside only (the boards' back, the roof's underside, the sauna's lining): dimmed like the garden buildings' inner walls
    schal: () => dimIndoor(boardMat(0xdcc9a2, 0.12, true, { wear: 0.05 }), 0.62, 0.5),
    beton: () => MAT.conc,
    platte: () => MAT.stone,
    stahl: () => MAT.galv,
    zink: () => P(0x9aa1a4, { metalness: 0.65, roughness: 0.42, side: THREE.DoubleSide }),
    glas: () => MAT.glass,
    kies: () => korn('kies', 0xb3ab9a),
    dach_schindel: () => SM.shingle,
    dach_pappe: () => MAT.bitumen,
    dach_blech: () => MAT.roofGrey,
    dach_well: () => MAT.corr,
    dach_ziegel: () => MAT.roofRed,
    dach_gruen: () => P(0x6f7d46, { roughness: 1 }),
    dach_glas: () => MAT.glass,
    // echt-bauen: twin-wall panels of polycarbonate – milky, a little of what stands behind them shows
    wgsteg: () =>
      P(0xe9f1f2, {
        roughness: 0.35,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        depthWrite: false,
        forceSinglePass: true, // (ruckler: three draws a see-through two-sided thing twice otherwise)
      }),
    // echt-bauen umbau: a wall of a building of today while it is opened or closed (gbau/gb_huelle_plan.js; on the stage in its own boards)
    'bestand:aussen': () => MAT.larch,
    'bestand:innen': () => P(0xe6ddc8, { roughness: 0.9 }),
    'bestand:rahmen': () => P(0xf1efe8, { roughness: 0.6 }),
    'bestand:blatt': () => MAT.larch,
    'bestand:holz': () => P(0x9c8460, { roughness: 0.95 }),
    daemmung: () => P(0xcdbb86, { roughness: 1 }),
    werk_osb: () => MAT.osb, // v25-werkstatt: plywood sheets on a workshop's sides
    werk_estrich: () => {
      // v25-werkstatt: a floated floor is lighter and smoother than the concrete of a footing (the same photo, the same program)
      const m = pbrMat('concrete', { fallback: 0xb2aea6, nrm: 0.4, rough: 1.2 });
      m.color.setRGB(1.9, 1.86, 1.78);
      return m;
    },
    eiche: () => MAT.oak,
    moebel: () => MAT.larch,
    liner: () => dimIndoor(boardMat(0xecc98f, 0.09, false, { wear: 0.03 }), 0.6, 0.35),
    ofen: () => MAT.blacksteel,
    // natur-waerme (to the end mark): plain colours, no new programs
    vsw_stein: () => P(0x8f8a80, { roughness: 0.75 }), // soapstone
    vsw_putz: () => P(0xe6dcc6, { roughness: 0.95 }), // lime plaster
    vsw_klinker2: () => P(0x86473a, { roughness: 0.9 }),
    vsw_kachel: () => P(0x2f6d63, { roughness: 0.28 }),
    vsw_kachel2: () => P(0x3f8476, { roughness: 0.28 }),
    vsw_schiefer: () => MAT.slate,
    vsw_email: () => P(0xe9e4d4, { roughness: 0.3 }),
    vsw_kupfer: () => P(0xb8703f, { metalness: 0.75, roughness: 0.38 }),
    vsw_blech: () => P(0x5d6f78, { metalness: 0.2, roughness: 0.5 }),
    vsw_mantel: () => P(0xb9bfc2, { roughness: 0.7 }),
    vsw_scheit2: () => P(0xb48d5e, { roughness: 0.95 }),
    vsw_holzfaser: () => P(0xa67c4c, { roughness: 1 }),
    vsw_hanf: () => P(0xb6a47c, { roughness: 1 }),
    vsw_zellulose: () => P(0x8b8984, { roughness: 1 }),
    vsw_weich: () => P(0x8a6238, { roughness: 1 }),
    vsw_bahn: () => P(0xb9cfd6, { roughness: 0.45 }),
    vsw_band: () => P(0x2f5f8a, { roughness: 0.5 }),
    vsw_scheibe: () =>
      P(0x15110d, { roughness: 0.12, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), // the pane of a stove
    vsw_russ: () => P(0x3d342c, { roughness: 1 }), // the lining of a stove that has been burning: sooty, so the flames stand out
    vsw_kohle: () => P(0x33251b, { roughness: 1 }), // a log in the fire
    vsw_flamme: () => P(0x401a06, { emissive: 0xffa23a, emissiveIntensity: 1.7, roughness: 1 }),
    // natur-waerme end
    ofenstein: () => P(0x7b766f, { roughness: 1 }),
    glut: () => P(0x2a1208, { emissive: 0xff6a1a, emissiveIntensity: 1.1 }),
    ton: () => MAT.pot,
    erde: () => korn('erde', 0x5a4838),
    blatt: () => P(0x4f8a3c, { roughness: 0.9 }),
    blattdunkel: () => P(0x2f5f33, { roughness: 0.85 }),
    blattgrau: () => P(0x8a9a7c, { roughness: 0.9 }),
    blatthell: () => P(0x7fb24d, { roughness: 0.9 }),
    orange: () => P(0xe8862a, { roughness: 0.6 }),
    zitrone: () => P(0xe9d240, { roughness: 0.6 }),
    tomate: () => P(0xc2352a, { roughness: 0.4 }),
    stamm: () => MAT.logs,
    scheit: () => MAT.logs,
    scheitend: () => MAT.logEnd,
    stab: () => P(0xa58a5f),
    stiel: () => P(0x9a7a52),
    kiste: () => P(0xb08a5a),
    stoff: () => P(0x6b7f8d, { roughness: 1 }),
    teppich: () => P(0xa35a3c, { roughness: 1 }),
    tasse: () => P(0xf1efe8, { roughness: 0.4 }),
    lampe: () => P(0xffe2a8, { emissive: 0xffb866, emissiveIntensity: 0.5, roughness: 0.5 }),
    tonne: () => P(0x2f4a3a, { roughness: 0.6 }),
    reifen: () => SM.tyre,
    laub: () => P(0x7a5a34, { roughness: 1 }),
    asche: () => P(0x4a4641, { roughness: 1 }),
    wasser: () => stillesWasser('wasser', 0x27353a, 0.09), // (V21b) clear water in a tub, a butt, a bucket: dark, the sky in it
    sack: () => P(0x18181a, { roughness: 0.5 }),
    // areas lying on the ground: drawn a little towards the eye, so that the terrain below never flickers through
    rasen1: () => onGround(P(0x5b8a3c, { roughness: 1 })),
    rasen2: () => onGround(P(0x669643, { roughness: 1 })),
    fl_erde: () => onGround(korn('erde', 0x5a4838)),
    fl_kies: () => onGround(korn('kies', 0x928b7c)),
    kiesel1: () => P(0x6f6a60, { roughness: 1 }),
    kiesel2: () => P(0xcfc9bb, { roughness: 1 }),
    mulch: () => onGround(korn('mulch', 0x4f3a2a)),
    stroh: () => onGround(P(0xc9b072, { roughness: 1 })),
    halm: () => P(0x5d8a3e, { roughness: 1 }),
    halmgras: () => P(0xa9b06a, { roughness: 1 }),
    bl_weiss: () => P(0xf4f2e6, { roughness: 0.8 }),
    bl_gelb: () => P(0xf0c92e, { roughness: 0.8 }),
    bl_blau: () => P(0x4f6fd0, { roughness: 0.8 }),
    bl_violett: () => P(0x8a5fc4, { roughness: 0.8 }),
    bl_rot: () => P(0xd8402f, { roughness: 0.8 }),
    bl_rosa: () => P(0xe58fb0, { roughness: 0.8 }),
    tank: () => P(0xe6ebe8, { roughness: 0.45 }),
    hecke1: () => P(0x3d6a32, { roughness: 1 }),
    hecke2: () => P(0x467538, { roughness: 1 }),
    // white trim: painted wood, not a flat colour (E4.5: the 'anstrich' grain of kornBild)
    trimw: () => korn('anstrich', 0xf1efe8, 1, 0.6),
    klinker: () => P(0x9a5544, { roughness: 0.9 }),
    sand: () => korn('sand', 0xd9c79a),
    // a pond: what lies level with the water ('w_…', see drape)
    w_wasser: () => stillesWasser('teichwasser', 0x24332a, 0.14),
    // garten-wasser (V21f): a brook's running water – the same program, livelier ripples that run along the piece (gb_bau: its
    // picture turned so that they run from the first stake to the next), about 30 cm a second
    w_bach: () => stillesWasser('bachwasser', 0x2b3a31, 0.34, 0.7),
    w_damm: () => P(0x5a4838, { roughness: 1, side: THREE.DoubleSide }),
    // garten-realismus (V21b): the band of pebbles round the water, field stones of three greys, reeds and bulrushes
    w_ufer: () => korn('kies', 0x847e70, 1.9),
    w_stein1: () => P(0x7f796d, { roughness: 0.95 }),
    w_stein2: () => P(0x5d5b53, { roughness: 0.95 }),
    w_stein3: () => P(0x9a927f, { roughness: 0.95 }),
    w_halm: () => P(0x93a35c, { roughness: 1 }),
    w_kolben: () => P(0x4a3324, { roughness: 1 }),
    w_blatt: () => P(0x3f7a3a, { roughness: 0.7 }),
    w_weiss: () => P(0xf4f2e6, { roughness: 0.8 }),
    w_rosa: () => P(0xe58fb0, { roughness: 0.8 }),
    // garten-wasser2: a spring stone's boulder – wet: dark and glossy, the sky on it (a plain material, no new program); the
    // stones of a weir step (a field stone's and the wet stone's materials under keys of their own: they stand, whatever the
    // water does – stufen below), the foam at its foot; the timber of a footbridge that lies level with its water (the bench's larch, the
    // frame's squared timber)
    w_nass: () => P(0x47463f, { roughness: 0.2 }),
    w_wehr1: () => mat('w_stein2', {}),
    w_wehr2: () => mat('w_nass', {}),
    w_gischt: () => P(0xf3f6f4, { roughness: 0.55 }),
    w_holz: () => MAT.larch,
    w_balken: () => MAT.kvh,
    // garten-zaeune (V21e): wire fences (the garden's own chain-link material and program; a grid for rigid panels), their posts,
    // willow rods
    maschen: () => draht('maschen', 0x2e4a2b),
    stabmatte: () => draht('stab', 0x363b40),
    zaunpf: () => FENCE_MAT.meshPost,
    anthrazit: () => P(0x363b40, { metalness: 0.35, roughness: 0.5 }),
    weide1: () => P(0x8a6a42, { roughness: 1 }),
    weide2: () => P(0x6f5335, { roughness: 1 }),
    // echt-bauen gelaende: stones of three tints from the photo of the flagstones (the pavilion's own material, no new program), what is
    // packed between them, soil, the photo lawn on a terrace, palisades, the wire of gabions; the helpers of a work plan
    gel_stein1: () => stein(1.42, 1.42, 1.4),
    gel_stein2: () => stein(1.05, 1.1, 1.16),
    gel_stein3: () => stein(1.42, 1.22, 1.08),
    gel_fuge: () => korn('kies', 0x5d564a, 2.4),
    gel_draen: () => korn('kies', 0x98928a, 2.6),
    gel_kies: () => korn('kies', 0x9d9484),
    gel_erde: () => korn('erde', 0x5a4636),
    gel_mutter: () => korn('erde', 0x3f2f22),
    gel_tief: () => onGround(korn('erde', 0x33261b)),
    gel_mulch: () => korn('mulch', 0x4f3a2a),
    gel_rasen: () => rasenMat(),
    gel_palisade: () => boardMat(0xc7ab7c, 0.12, true, { wear: 0.12 }),
    gel_rohr: () => P(0xd9b43a, { roughness: 0.6 }),
    gel_draht: () => draht('korb', 0x8d9296),
    gel_pflock: () => MAT.kvh,
    gel_schnur: () => P(0xe8632a, { roughness: 0.6 }),
    gel_folie: () => P(0x1e2124, { roughness: 0.45 }),
    gel_vlies: () => P(0xd9dcd8, { roughness: 1 }),
    // natur-strom: solar cells, frames, cases, wires (plain materials, no new program)
    vs_zellen: () => zellen(),
    vs_alu: () => MAT.alu,
    vs_rahmen: () => P(0x1c1e21, { metalness: 0.4, roughness: 0.45 }),
    vs_dunkel: () => P(0x2b2e32, { roughness: 0.55 }),
    vs_grau: () => P(0x8d9398, { roughness: 0.5 }),
    vs_weiss: () => P(0xeceeec, { roughness: 0.45 }),
    vs_regler: () => P(0x4b5a66, { roughness: 0.5 }),
    vs_stoff: () => P(0x35393f, { roughness: 1 }),
    vs_gelb: () => P(0xe8c21c, { roughness: 0.5 }),
    vs_blau: () => P(0x2a5caa, { roughness: 0.5 }),
    vs_erde: () => P(0x9dbb1e, { roughness: 0.55 }),
    vs_glut: () => P(0xb9c3c8, { roughness: 0.25, metalness: 0.2 }),
    vs_gruen: () => P(0x2e7d42, { emissive: 0x3fd06a, emissiveIntensity: 0.8, roughness: 0.5 }),
    vs_anzeige: () => P(0xbfe6ee, { emissive: 0x9ad9e6, emissiveIntensity: 0.7, roughness: 0.4 }),
    messing: () => P(0xb08d4a, { metalness: 0.75, roughness: 0.38 }),
    vs_faser: () => P(0xc4c2bb, { roughness: 0.92 }), // fibre cement: what gets warm hangs on something that does not burn
    gruen: () => GBGRUEN3D.material(), // natur-flaechen
    wiese: () => GBWIESE3D.material(), // natur-flaechen: a meadow's light flowers and grass
    hg_haut: () => GBHUEGEL3D.boden() || rasenMat(), // natur-flaechen: a mound's skin – the garden's own ground
    // natur-bach: stones, plants, gravel and soil at the bank of the brook
    u_stein: () => GBUFERMAT.stein(),
    u_gruen: () => GBUFERMAT.gruen(),
    u_kies: () => onGround(GBUFERMAT.kies()),
    u_erde: () => onGround(korn('erde', 0x46362a)),
    u_holz: () => GBUFERMAT.holz(), // silver-grey boards, slabs with a grown edge
    u_holz2: () => GBUFERMAT.holz(true), // … darker and browner: branches, logs, some of the boards
    u_rad: () => MAT.larch, // the water wheel: a mesh of its own, it turns (gg/gg_bachufer.js)
    u_strahl: () => P(0xe3f0f2, { roughness: 0.12, transparent: true, opacity: 0.5, depthWrite: false }),
    // the brook's water where it stands higher (above a step): its own material once more, hiding the brook's surface below it
    u_wasser: () => Object.assign(stillesWasser('uferwasser', 0x1e2419, 0.34, 1), { depthWrite: true }),
    u_licht: () => P(0xf3e9d6, { emissive: 0xffb060, emissiveIntensity: 0.12, roughness: 0.42 }), // milky glass, wax (its glow: gg/gg_bachlicht.js)
    u_metall: () => P(0x5a4a3c, { metalness: 0.45, roughness: 0.62 }), // weathered bronze
    pflanze: () => GBKARTEN.material(), // garten-pflanzen: the plants of the beds as pictures (gbau/gb_karten.js)
    heckelaub: () => GBKARTEN.laubMaterial(), // garten-pflanzen: a cut hedge's leaf sprays (same program as the plant pictures)
    heckekern: () => GBKARTEN.kernMaterial(),
    eichenlaub: () => GBKRONE.stoff('eichenlaub') || GBKARTEN.laubMaterial(), // v25-blick (gb_krone.js)
    eichenrinde: () => GBKRONE.stoff('eichenrinde') || MAT.logs,
    // natur-wasser
    vsw: () => VSWBILD.fest(),
    vsw_klar: () => VSWBILD.klar(),
    vsw_nass: () => VSWBILD.nass(),
    rob: () => ROBBILD.fest(), // v25-roboter: mower, bed robot and their friends
    rob_netz: () => draht('netz', 0x3f5a44), // … the net under a fruit tree
    rob_draht: () => draht('sechseck', 0x9aa1a2), // … the fine wire of a hens' run
    rob_lampe: () => P(0xf4f0e6, { emissive: 0xffe3b4, emissiveIntensity: 0.04, roughness: 0.4 }), // … the lamp under its beam
    vsw_lose: () => VSWBILD.lose(), // what moves: a pump's lever, a sprinkler's head (gg/gg_wasser.js)
    mw: () => MODSTOFF.mat('mw'), // v25-maschinen
    mw_klar: () => MODSTOFF.mat('mw_klar'),
  };
  // natur-strom: the face of a module – 6 × 18 half cells, almost black, a hair of blue that differs from cell to cell, ten fine wires on each,
  // the gap in the middle, the pale corners of the cells; u runs along the module's long side
  function zellen() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const q = c.getContext('2d');
    q.fillStyle = '#0b0e13';
    q.fillRect(0, 0, 512, 320);
    const cw = 27,
      ch = 50.5;
    let s = 7;
    const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 6; j++) {
        const x = 9 + i * cw + (i > 8 ? 8 : 0),
          y = 8.5 + j * ch,
          a = z() * 7;
        // (v25-blick: a cell is blue-black glass, not a hole: at 20 of 255 the page's tone curve left nothing of it)
        q.fillStyle = `rgb(${30 + a * 0.8},${34 + a},${52 + a * 1.9})`;
        q.fillRect(x + 0.8, y + 0.8, cw - 1.6, ch - 1.6);
        q.fillStyle = 'rgba(175,182,194,0.30)';
        for (let k = 0; k < 10; k++) q.fillRect(x, y + 3 + k * 4.9, cw, 0.7);
        // (cut corners on the outer side of the half cell)
        q.fillStyle = '#0d1016';
        const u = i % 2 ? x + cw : x;
        for (const v of [y, y + ch]) {
          q.beginPath();
          q.arc(u, v, 3, 0, 7);
          q.fill();
        }
      }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    const m = P(0xffffff, { map: t, roughness: 0.12, metalness: 0.1 });
    m.name = 'vs_zellen';
    return m;
  }
  // garten-zaeune (V21e): a fence of wire is a thin sheet with a picture of its wires for the alpha – the material of the garden's
  // chain-link fence of today (garden/fences.js: same settings, so the same program). 'maschen': its lozenges of 5 cm; 'stab': the
  // grid of a rigid panel, upright wires every 5 cm, pairs of lying wires every 20 cm. The sheets' texture coordinates are metres.
  const DRAHT = {};
  function draht(art, hex) {
    if (DRAHT[art]) return DRAHT[art];
    let t;
    if (art === 'maschen' && FENCE_MAT.mesh && FENCE_MAT.mesh.alphaMap) {
      t = FENCE_MAT.mesh.alphaMap.clone();
      t.repeat.set(5, 5);
    } else {
      const n = 128,
        c = document.createElement('canvas');
      c.width = c.height = n;
      const q = c.getContext('2d');
      q.fillStyle = '#fff';
      // (echt-bauen gelaende: 'korb' – the basket of a gabion, a wire every 10 cm both ways)
      if (art === 'netz')
        // v25-roboter: a fine net, a thread every 2.5 cm both ways (its coordinates are metres, two and a half of them a repeat)
        for (const k of [14, 46, 78, 110]) {
          q.fillRect(k, 0, 5, n);
          q.fillRect(0, k, n, 5);
        }
      else if (art === 'sechseck') {
        // v25-roboter: chicken wire, a mesh of 25 mm: two rows of hexagons to 5 cm, their upright sides twisted
        q.strokeStyle = '#fff';
        const w = n / 4;
        for (let r = -1; r < 5; r++)
          for (let k = -1; k < 5; k++) {
            const x = k * w + (r & 1 ? w / 2 : 0),
              y = r * w;
            q.lineWidth = 1.1;
            q.beginPath();
            q.moveTo(x, y + w * 0.68);
            q.lineTo(x + w / 2, y + w);
            q.lineTo(x + w, y + w * 0.68);
            q.stroke();
            q.lineWidth = 1.9;
            q.beginPath();
            q.moveTo(x, y);
            q.lineTo(x, y + w * 0.68);
            q.stroke();
          }
      } else if (art === 'korb')
        for (const k of [29, 93]) {
          q.fillRect(k, 0, 6, n);
          q.fillRect(0, k, n, 6);
        }
      else {
        // 20 cm a repeat: four upright wires, one pair of lying wires
        for (let k = 0; k < 4; k++) q.fillRect(k * 32 + 12, 0, 7, n);
        q.fillRect(0, 54, n, 7);
        q.fillRect(0, 66, n, 7);
      }
      t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = ANISO;
      t.repeat.setScalar(art === 'netz' || art === 'sechseck' ? 10 : 5);
    }
    t.needsUpdate = true;
    const m = patchSV(
      new THREE.MeshStandardMaterial({
        color: hex,
        alphaMap: t,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.55,
        metalness: 0.25,
        depthWrite: false,
        forceSinglePass: true, // (ruckler: one pass like the fence of today, render/farb_buendel.js – else twice the calls and a program of its own)
      })
    );
    m.name = 'draht:' + art;
    return (DRAHT[art] = m);
  }
  // garten-zaeune (V21e): the leaf of a gate – pales on two rails with a brace, strap hinges and a latch. In the frame of a door
  // leaf (core/geo.js hingeDoor): x from the hinge along the leaf, y up, z across. The pales are on the gate's fair side (the
  // thing's local +y), rails, brace and hinges behind them: that is the leaf's −z when it runs along +x (dir 1), its +z for the
  // second leaf of a pair (dir −1) – sz turns the depths round. Merged: two meshes.
  function torLeaf(w, h, o, dir = 1) {
    const sz = dir < 0 ? -1 : 1,
      holz = [],
      eisen = [],
      box = (L, x0, x1, y0, y1, za, zb) => {
        const z0 = Math.min(za * sz, zb * sz),
          z1 = Math.max(za * sz, zb * sz),
          g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
        siteUV(g, (x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2, 'z');
        g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        L.push(g);
      };
    const zu = 0.16,
      zo = h - 0.2;
    // two rails, the brace from the lower hinge up to the latch side
    box(holz, 0, w, zu, zu + 0.07, 0, 0.035);
    box(holz, 0, w, zo, zo + 0.07, 0, 0.035);
    {
      const dx = w - 0.1,
        dz = zo - zu - 0.07,
        g = new THREE.BoxGeometry(Math.hypot(dx, dz) - 0.04, 0.065, 0.03);
      siteUV(g, 0, 0, 0, 'x');
      g.rotateZ(Math.atan2(dz, dx));
      g.translate(w / 2, zu + 0.07 + dz / 2, 0.017 * sz);
      holz.push(g);
    }
    // the pales, a finger apart, each a little shorter or longer at its top
    const n = Math.max(3, Math.round(w / 0.115)),
      st = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * st + (st - 0.085) / 2;
      box(holz, x, x + 0.085, 0, h - 0.02 - ((i * 7) % 3) * 0.008, -0.02, 0);
    }
    // strap hinges on the rails, the latch at the free end
    for (const y of [zu + 0.02, zo + 0.02]) box(eisen, -0.012, Math.min(w * 0.55, 0.42), y, y + 0.03, 0.035, 0.04);
    box(eisen, w - 0.16, w + 0.02, zo - 0.12, zo - 0.095, 0.035, 0.047);
    const G = new THREE.Group();
    for (const [L, m] of [
      [holz, mat('moebel', o)],
      [eisen, mat('ofen', o)],
    ]) {
      const g = BufferGeometryUtils.mergeGeometries(L, false);
      for (const q of L) q.dispose();
      const me = new THREE.Mesh(g, m);
      me.castShadow = me.receiveShadow = true;
      G.add(me);
    }
    return G;
  }
  // garten-realismus (V21d): gravel, mulch, soil and sand have grain. Before they were plain colours – a gravel seat or a bed of
  // bark mulch read as a painted board. A small picture per kind and colour, drawn once in the browser (always the same: its own
  // random numbers), half a metre wide, repeating; the surfaces' texture coordinates are metres. The material is a plain one
  // with a picture – the program of the shingle roofs, no new one. gross: the grain's size (1: pebbles 8–16 mm).
  const KORN = new Map();
  function kornBild(art, hex, gross) {
    const key = art + ':' + hex + ':' + gross;
    if (KORN.has(key)) return KORN.get(key);
    const N = 256,
      c = document.createElement('canvas');
    c.width = c.height = N;
    const q = c.getContext('2d'),
      B = new THREE.Color(hex),
      sr = B.clone().convertLinearToSRGB();
    let seed = 7919 + art.length * 131 + (hex % 9973);
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    // a tone of the colour: f its brightness, w a touch warmer (+) or cooler (−)
    const ton = (f, w = 0) =>
      `rgb(${Math.round(Math.min(255, sr.r * 255 * f * (1 + w)))},${Math.round(Math.min(255, sr.g * 255 * f))},${Math.round(Math.min(255, sr.b * 255 * f * (1 - w)))})`;
    // drawn again across the edges, so that the picture repeats without a seam
    const rund = (x, y, r, draw) => {
      for (const dx of x < r ? [0, N] : x > N - r ? [0, -N] : [0])
        for (const dy of y < r ? [0, N] : y > N - r ? [0, -N] : [0]) draw(x + dx, y + dy);
    };
    if (art === 'kies') {
      // pebbles: rounded, each its own grey, a light side and the dark gaps between them
      q.fillStyle = ton(0.6);
      q.fillRect(0, 0, N, N);
      const n = Math.round(1150 / (gross * gross));
      for (let i = 0; i < n; i++) {
        const x = rnd() * N,
          y = rnd() * N,
          a = (2.6 + rnd() * 3.6) * gross,
          b = a * (0.6 + rnd() * 0.35),
          w = rnd() * Math.PI,
          f = 0.9 + rnd() * 0.24,
          wa = (rnd() - 0.5) * 0.1;
        rund(x, y, a + 2, (X, Y) => {
          q.fillStyle = ton(f * 0.78, wa);
          q.beginPath();
          q.ellipse(X + 0.7, Y + 0.9, a, b, w, 0, 6.2832);
          q.fill();
          q.fillStyle = ton(f, wa);
          q.beginPath();
          q.ellipse(X, Y, a * 0.9, b * 0.88, w, 0, 6.2832);
          q.fill();
          q.fillStyle = ton(f * 1.08, wa);
          q.beginPath();
          q.ellipse(X - a * 0.2, Y - b * 0.25, a * 0.45, b * 0.4, w, 0, 6.2832);
          q.fill();
        });
      }
    } else if (art === 'mulch') {
      // bark chips: short splinters lying every way, dark between them
      q.fillStyle = ton(0.55);
      q.fillRect(0, 0, N, N);
      for (let i = 0; i < 1500; i++) {
        const x = rnd() * N,
          y = rnd() * N,
          l = 5 + rnd() * 11,
          b = 1.6 + rnd() * 2.6,
          w = rnd() * Math.PI,
          f = 0.7 + rnd() * 0.75,
          wa = rnd() * 0.14;
        rund(x, y, l, (X, Y) => {
          q.save();
          q.translate(X, Y);
          q.rotate(w);
          q.fillStyle = ton(f * 0.7, wa);
          q.fillRect(-l / 2 + 0.6, -b / 2 + 0.8, l, b);
          q.fillStyle = ton(f, wa);
          q.fillRect(-l / 2, -b / 2, l, b);
          q.restore();
        });
      }
    } else if (art === 'anstrich') {
      // painted wood (E4.5): fine brush strokes and soft blotches, each within 4 % of the base colour,
      // a touch warmer or cooler, here and there a tiny dark pore; no planks, no joints, no direction
      q.fillStyle = ton(1);
      q.fillRect(0, 0, N, N);
      for (let i = 0; i < 110; i++) {
        // soft blotch: low-alpha rings, so the edge fades out
        const x = rnd() * N,
          y = rnd() * N,
          r = 9 + rnd() * 24,
          f = 0.96 + rnd() * 0.08,
          wa = (rnd() - 0.5) * 0.06;
        rund(x, y, r + 2, (X, Y) => {
          for (let k = 4; k >= 1; k--) {
            q.globalAlpha = 0.045;
            q.fillStyle = ton(f, wa);
            q.beginPath();
            q.arc(X, Y, (r * k) / 4, 0, 6.2832);
            q.fill();
          }
        });
      }
      q.globalAlpha = 1;
      for (let i = 0; i < 420; i++) {
        // fine brush stroke: short, thin, every direction
        const x = rnd() * N,
          y = rnd() * N,
          l = 7 + rnd() * 20,
          b = 0.8 + rnd() * 0.8,
          w = rnd() * Math.PI,
          f = 0.96 + rnd() * 0.08,
          wa = (rnd() - 0.5) * 0.06;
        rund(x, y, l, (X, Y) => {
          q.save();
          q.translate(X, Y);
          q.rotate(w);
          q.globalAlpha = 0.05;
          q.fillStyle = ton(f, wa);
          q.fillRect(-l / 2, -b / 2, l, b);
          q.restore();
        });
      }
      q.globalAlpha = 1;
      for (let i = 0; i < 26; i++) {
        // a tiny dark pore
        const x = rnd() * N,
          y = rnd() * N,
          r = 0.4 + rnd() * 0.5;
        rund(x, y, r + 1, (X, Y) => {
          q.globalAlpha = 0.4;
          q.fillStyle = ton(0.9);
          q.beginPath();
          q.arc(X, Y, r, 0, 6.2832);
          q.fill();
        });
      }
      q.globalAlpha = 1;
    } else {
      // soil: crumbs and a few clods; sand: fine grains
      const sand = art === 'sand';
      q.fillStyle = ton(sand ? 0.97 : 0.86);
      q.fillRect(0, 0, N, N);
      for (let i = 0; i < (sand ? 5200 : 3400); i++) {
        const x = rnd() * N,
          y = rnd() * N,
          r = sand ? 0.5 + rnd() * 0.8 : 0.7 + rnd() * 2.1,
          f = sand ? 0.9 + rnd() * 0.2 : 0.68 + rnd() * 0.62,
          wa = sand ? (rnd() - 0.5) * 0.06 : rnd() * 0.08;
        rund(x, y, r + 1, (X, Y) => {
          q.fillStyle = ton(f, wa);
          q.beginPath();
          q.arc(X, Y, r, 0, 6.2832);
          q.fill();
        });
      }
      if (!sand)
        for (let i = 0; i < 70; i++) {
          const x = rnd() * N,
            y = rnd() * N,
            r = 3 + rnd() * 4,
            f = 0.8 + rnd() * 0.4;
          rund(x, y, r + 2, (X, Y) => {
            q.fillStyle = ton(f * 0.7);
            q.beginPath();
            q.arc(X + 0.8, Y + 1, r, 0, 6.2832);
            q.fill();
            q.fillStyle = ton(f);
            q.beginPath();
            q.arc(X, Y, r * 0.9, 0, 6.2832);
            q.fill();
          });
        }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    t.name = 'korn ' + key;
    KORN.set(key, t);
    return t;
  }
  const korn = (art, hex, gross = 1, ganz = 1) => {
    const m = plain({ color: 0xffffff, map: kornBild(art, hex, gross), roughness: ganz });
    m.name = 'korn:' + art;
    return m;
  };
  // garten-realismus (V21b): still water – a pond's (dark green) or a tub's (clear, dark from the wood below): the sky in it. Drawn
  // with the brook's program (garden/stream.js: its ripples from two samples of one normal map), a material of its own: opaque (a
  // pond's three discs overlap), the ripples faint and almost at rest – they drift a few centimetres a second while frames are
  // drawn anyway. Without the brook (no such material in the scene): plain dark water. Before: a turquoise disc.
  let BACH; // the brook's material (looked for once)
  function stillesWasser(name, hex, skala, tempo = 0.04) {
    if (BACH === undefined) {
      BACH = null;
      scene.traverse(o => {
        const m = o.material;
        if (BACH || !m || Array.isArray(m) || !m.normalMap || typeof m.customProgramCacheKey !== 'function') return;
        try {
          if (m.customProgramCacheKey() === 'brook') BACH = m;
        } catch (e) {
          /* not the brook */
        }
      });
    }
    if (!BACH) return P(hex, { roughness: 0.08 });
    const m0 = BACH,
      U = { value: 0 },
      m = m0.clone();
    m.onBeforeCompile = sh => {
      m0.onBeforeCompile(sh);
      sh.uniforms.uWT = U;
    };
    m.customProgramCacheKey = m0.customProgramCacheKey;
    m.name = name;
    m.color.set(hex);
    m.opacity = 1;
    m.envMapIntensity = 0.9;
    m.normalScale.set(skala, skala);
    m.userData.wasser = { tempo }; // for tests: how fast its ripples run
    m.onBeforeRender = () => {
      U.value = ((performance.now() / 1000) * tempo) % 600;
    };
    return m;
  }
  // echt-bauen gelaende: natural stone – the flagstones' photo, tinted (r, g, b may go beyond 1: the photo is dark)
  function stein(r, g, b) {
    const m = pbrMat('flagstone', { fallback: 0x9c9382, nrm: 1.1, rough: 1.4 });
    if (m.map) m.color.setRGB(r, g, b);
    else m.color.multiplyScalar((r + g + b) / 3.6);
    return m;
  }
  // … and the lawn on a terrace or a mound: the garden's lawn photo in the tone the ground's shader gives it (garden/env.js), going
  // dull and olive with the ground in winter (LAUBREIN.boden: the same day, the same colour)
  let RASEN = null;
  function rasenTon(doy) {
    if (!RASEN || !RASEN.map) return false;
    const D = LAUBREIN.boden(doy ?? LAUBJAHR.tag() ?? 180),
      S = [1.36, 1.47, 1.12], // summer: as env.js multiplies the photo
      W = [1.78, 1.25, 3.22].map((v, i) => (v * D.ton[i]) / [1.15, 1.03, 0.55][i]), // winter's tone over the photo's mean colour
      k = 0.8 * D.k;
    RASEN.color.setRGB(...S.map((v, i) => v * (1 - k) + W[i] * k));
    return true;
  }
  function rasenMat() {
    RASEN = pbrMat('lawn', { fallback: 0x5f7a38, nrm: 1 });
    rasenTon();
    // natur-linien: until its photo has come the turf would lie there black (the first wall with a bed behind it, the first terrace): it waits for it
    const m = RASEN,
      da = () => !m.map || !!(m.map.image && (m.map.image.width || (m.map.source && m.map.source.data)));
    if (!da()) {
      m.visible = false;
      const zeig = () => {
        m.visible = true;
        markDirty(true);
      };
      KERN.until(da, 20).then(zeig, zeig);
    }
    return RASEN;
  }
  LAUBJAHR.folge(rasenTon);
  const onGround = m => {
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -4;
    return m;
  };
  // surfaces of areas cast no shadow (they are the ground)
  const FLAT = new Set([
    'rasen1',
    'rasen2',
    'fl_erde',
    'fl_kies',
    'kiesel1',
    'kiesel2',
    'mulch',
    'stroh',
    'halm',
    'w_wasser',
    'w_bach',
    'w_ufer',
    'w_blatt',
  ]);
  FLAT.add('w_gischt'); // garten-wasser2: foam lies on the water
  FLAT.add('hg_haut'); // natur-flaechen: a mound is ground
  FLAT.add('gel_tief'); // echt-bauen gelaende: the dark earth of an open pit
  FLAT.add('u_kies').add('u_erde').add('u_wasser').add('u_strahl'); // natur-bach
  function mat(key, o) {
    if (key.startsWith('vsb:')) key = key.slice(key.lastIndexOf(':') + 1); // natur-strom: a part that turns – a mesh of its own, no material of its own
    if (key.startsWith('ln_')) return GBLINBILD.mat(key); // natur-linien
    if (key.startsWith('fert_')) return FSTOFF.mat(key.slice(5)); // v25-fertigung
    if (key.startsWith('sp:')) return mat(key.slice(key.lastIndexOf(':') + 1), o); // natur-spass: a part that moves – a mesh of its own, no material of its own
    if (key.startsWith('fun_')) return MC[key] || (MC[key] = GBSPSTOFF.mat(key) || MAT.kvh); // natur-spass
    // planer „Ideen“: posts, beams and seats of what is built in the colour of a picture (o.th)
    if (o && o.th && (key === 'holz' || key === 'moebel'))
      return GBTON.zwilling(mat(key, Object.assign({}, o, { th: '' })), o.th, 0xead7b4);
    // garten-stile: an aged thing (o.alter 'grau' | 'moos'): the same material's tinted twin, made once (alt below)
    if (o && (o.alter === 'grau' || o.alter === 'moos'))
      return alt(key, mat(key, Object.assign({}, o, { alter: 'neu' })), o);
    const nb = GBB3D.mat(key, o, GBKAT.FARBEN.find(f => f.id === o.farbe) || GBKAT.FARBEN[0], MC); // natur-budget: cladding by its wood, copper …
    if (nb) return nb;
    const F = GBKAT.FARBEN.find(f => f.id === o.farbe) || GBKAT.FARBEN[0];
    // natur-haeuser: shutters, wheels, cloth … – the garden's own materials in other tints (gbau/gb_haus_stoff.js)
    const hs = HSTOFF.von(key, F);
    if (hs) return MC[hs.k] || (MC[hs.k] = hs.mach({ THREE, MAT, SM, P, boardMat, pbrMat, korn, dimIndoor, onGround }));
    const k = key === 'fassV' || key === 'fassH' || key === 'trim' ? key + ':' + F.id : key;
    if (MC[k]) return MC[k];
    let m;
    // natur-nah: weathered like the garden's larch (core/mats.js: the same numbers, so its program): soil at the foot, the fine grain close up
    if (key === 'fassV') m = grime(boardMat(F.hex, 0.14, true, { wear: 0.08 }), 0.42, 0.45, 0.07);
    else if (key === 'fassH') m = grime(boardMat(F.hex, 0.14, false, { wear: 0.08 }), 0.42, 0.45, 0.07);
    else if (key === 'trim') m = P(F.trim, { roughness: 0.7 });
    else if (key.startsWith('hirn_'))
      m = GBHIRN3D.mat(key); // natur-hirnholz
    else if (key.startsWith('weg_'))
      m = GBWEG3D.mat(key, k => mat(k, {})); // natur-wege
    else if (key === 'teich_pflanze')
      m = GBKARTEN.material(); // natur-stauden: the plants of a pond
    else if (key.startsWith('teich_'))
      m = GBTEICH3D.mat(key, k => mat(k, {})); // natur-flaechen
    else m = (FIX[key] || INNENRAUMMAT[key] || (() => MAT.kvh))(); // natur-innen: INNENRAUMMAT
    return (MC[k] = m);
  }
  // garten-stile: the twin of a material for an aged thing, the colour from GBSTILE.alterFarbe (gbau/gb_stile.js, through window: it loads
  // later); shared by every thing of that colour and age. Without a tint (glass, a green roof, metal) the material itself.
  // V20p (Falko 9.12.: „realistisch und nicht so spielzeughaft“): untreated wood (natur, honig, grau: the boards outside) becomes the photo
  // of weathered boards (garden/site_base.js boardMat, photo weatherwood) instead of a tinted new board; every twin gets the garden's
  // weathering (core/assets.js grime: soil and splash near the ground, patches, rain streaks) and „bemoost“ its moss – the same grime for
  // both ages, the moss by a uniform (0 for vergraut), so the two share their programs: a handful, compiled in the background before
  // they are first needed (vorbereiten).
  const ALT = {},
    MOOS = { grau: { value: 0 }, moos: { value: 1 } },
    ROHW = new Set(['natur', 'honig', 'grau']);
  const GRIME_ALT = [0.5, 0.55, 0.11, 0.16];
  function alt(key, base, o) {
    const k = [key, o.farbe, o.alter, o.qHolz || '', o.qDaemm || '', o.qGeruest || ''].join(':'); // (natur-budget: … its wood, lining, frame)
    if (ALT[k]) return ALT[k];
    const S = window.GBSTILE,
      c =
        base && base.color && S && S.alterFarbe
          ? S.alterFarbe([base.color.r, base.color.g, base.color.b], key, o, !!base.map)
          : null;
    if (!c) return (ALT[k] = base);
    let m;
    if ((key === 'fassV' || key === 'fassH') && ROHW.has(o.farbe)) {
      const hex = new THREE.Color().setRGB(c[0], c[1], c[2]).getHex();
      m = boardMat(hex, 0.14, key === 'fassV', { wear: 0.1, photo: 'weatherwood', rough: 0.9 });
    } else {
      // a fresh copy of what the material was before the garden's patch (core/assets.js patchSV keeps it), patched anew with its own
      // weathering (a clone copies neither onBeforeCompile nor the cache key; the base's patch reads the base's settings)
      m = base.clone();
      m.userData.svPatched = false;
      m.onBeforeCompile = base.svPrev || THREE.Material.prototype.onBeforeCompile;
      m.customProgramCacheKey = base.svKeyPrev || THREE.Material.prototype.customProgramCacheKey;
      m.color.setRGB(c[0], c[1], c[2]);
      m.nahK = base.nahK; // natur-nah
    }
    grime(m, ...GRIME_ALT, MOOS[o.alter]);
    m.name = (base.name || key) + ':' + o.alter;
    return (ALT[k] = m);
  }
  // the aged twins of a thing's materials (both ages: they share their programs), compiled before they are needed – in the render-target
  // variant the composer draws with (render/render.js warmUp: compile(), the driver finishes in the background where it can) – called when
  // a thing with an age shows in the properties, so a click on „vergraut“ or „bemoost“ does not wait for a compile. → the number compiled
  const PREP = new Set();
  function vorbereiten(typ, o0) {
    const keys = [
        'fassV',
        'fassH',
        'trim',
        'holz',
        'dach_schindel',
        'dach_pappe',
        'dach_blech',
        'dach_well',
        'dach_ziegel',
      ],
      mats = [];
    for (const a of ['grau', 'moos']) {
      const o = Object.assign({}, o0, { alter: a });
      for (const key of keys) {
        const base = mat(key, Object.assign({}, o, { alter: 'neu' })),
          m = mat(key, o);
        if (m !== base && !PREP.has(m)) mats.push(m);
      }
    }
    if (!mats.length) return 0;
    const g = new THREE.Group(),
      box = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    for (const m of mats) {
      PREP.add(m);
      const x = new THREE.Mesh(box, m);
      x.castShadow = x.receiveShadow = true;
      g.add(x);
    }
    warmUp(g);
    box.dispose();
    return mats.length;
  }
  // ---------------- geometry of one part, in the group's frame (three: x = local x, y = up, z = −local y) ----------------
  const longest = (w, d, h) => (h >= w && h >= d ? 'z' : w >= d ? 'x' : 'y');
  function geoOf(p) {
    if (p.u) return GBUFERMAT.geo(p); // natur-bach: gb_bachufer.js makes its triangles
    if (p.mw) return MODSTOFF.geo(p.mw); // v25-maschinen: with colours, ready made
    if (p.t === 'gruen' || p.t === 'bausatz' || p.t === 'halme') return GBWIESE3D.geo(p); // natur-flaechen: from ready-made pieces, a tenth of the time
    if (p.t === 'gruen') return GBGRUEN3D.geo(p); // natur-flaechen: indexed, with colours and the wind's hold
    if (p.t === 'stauden') return GBKARTEN.beet(p); // natur-stauden: the plants of a free bed
    if (p.t === 'pflanze') return GBKARTEN.karte(p) || GBKARTEN.leer(); // … and a single one (nothing: not in the bed now, no pictures yet)
    if (p.krone !== undefined) return GBKRONE.geo(p); // v25-blick: the garden's own oak
    if (p.t === 'haut') return GBHUEGEL3D.haut(p); // natur-flaechen
    if (p.t === 'seerosen') return GBTEICH3D.geo(p); // natur-flaechen
    let g;
    if (p.vsw) {
      // natur-wasser: a turned, bent or softened shape – its triangles come from vs/vs_wasser_form.js
      const n = VSWFORM.netz(p);
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(n.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(n.nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(n.uv, 2));
      return g;
    }
    const nah = p.t === 'form' ? GBSPASS.netz(p) : p.fase ? GBSPFORM.holz(p) : null; // natur-spass: a shape of its own, timber seen from near
    if (nah) {
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(nah.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nah.nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(nah.uv, 2));
    } else if (p.t === 'box') {
      const [x0, x1, y0, y1, z0, z1] = p.a,
        w = x1 - x0,
        d = y1 - y0,
        h = z1 - z0,
        cx = (x0 + x1) / 2,
        cy = (y0 + y1) / 2,
        cz = (z0 + z1) / 2;
      g = new THREE.BoxGeometry(w, h, d);
      // natur-nah: the picture of level boards ('fassH') is turned already – with the wall's own direction it stood upright: seams run level now
      // the same turned picture on the slats of a sauna ('liner'): laid by their own direction the seams ran across them, like bricks – now along
      const gr = p.g || longest(w, d, h),
        leiste = p.m === 'liner' && [w, h, d].sort((a, b) => a - b)[1] < 0.2;
      siteUV(g, cx, cy, cz, p.m === 'fassH' ? 'z' : leiste ? (gr === 'x' ? 'y' : 'x') : gr, [w, d]);
      g.translate(cx, cz, -cy);
    } else if (p.t === 'prism') {
      const sh = new THREE.Shape(),
        mir = p.ax === 'y' ? -1 : 1;
      p.poly.forEach(([b, z], i) => (i ? sh.lineTo(mir * b, z) : sh.moveTo(mir * b, z)));
      sh.closePath();
      g = new THREE.ExtrudeGeometry(sh, { depth: p.a1 - p.a0, bevelEnabled: false, steps: 1 });
      // roofing: rows across the slope – the texture's v runs up the slope, u along the eaves
      if (p.m.startsWith('dach_')) {
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
      }
      // natur-budget: rafters and knee braces have their grain along them (every joint of the photo's boards crossed them)
      const holz = (p.m === 'holz' || p.m === 'moebel') && GBBFEIN.laengs(p);
      if (holz) {
        const q = g.attributes.position,
          n = g.attributes.normal,
          uv = g.attributes.uv;
        for (let i = 0; i < q.count; i++)
          uv.setXY(i, ...holz(mir * q.getX(i), q.getY(i), p.a0 + q.getZ(i), mir * n.getX(i), n.getY(i), n.getZ(i)));
      }
      if (p.ax === 'x') {
        g.rotateY(Math.PI / 2);
        g.translate(p.a0, 0, 0);
      } else {
        g.rotateY(Math.PI);
        g.translate(0, 0, -p.a0);
      }
    } else if (p.t === 'stab') {
      // echt-bauen: a bar of square cross-section at any slant from p.von to p.bis – braces, props, ladders, steel straps; q: [width,
      // height] in metres, its height upright (or along p.n, e.g. a roof slope's normal for a strap lying on it)
      const v0 = new THREE.Vector3(p.von[0], p.von[2], -p.von[1]),
        v1 = new THREE.Vector3(p.bis[0], p.bis[2], -p.bis[1]),
        dir = v1.clone().sub(v0),
        len = dir.length() || 1e-3;
      dir.divideScalar(len);
      const up = p.n
          ? new THREE.Vector3(p.n[0], p.n[2], -p.n[1])
          : Math.abs(dir.y) > 0.98
            ? new THREE.Vector3(1, 0, 0)
            : new THREE.Vector3(0, 1, 0),
        side = new THREE.Vector3().crossVectors(dir, up).normalize(),
        hoch = new THREE.Vector3().crossVectors(side, dir);
      // (echt-bauen baukasten: rund – a pole or a rope with so many sides instead of a square timber)
      if (p.rund) {
        g = new THREE.CylinderGeometry(p.q[0] / 2, p.q[0] / 2, len, p.rund, 1, false);
        g.rotateZ(-Math.PI / 2);
      } else {
        g = new THREE.BoxGeometry(len, p.q[1], p.q[0]);
        if (!p.uv1) siteUV(g, p.von[0], p.von[2], p.von[1], 'x', [len, p.q[0]]);
        else if (p.uv1 === 'q') {
          // natur-strom: the glass of a solar module – one picture over the face, u up the slope; 'q': the module lies across
          const uv = g.attributes.uv;
          for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
        }
      }
      g.applyMatrix4(new THREE.Matrix4().makeBasis(dir, hoch, side).setPosition(v0.add(v1).multiplyScalar(0.5)));
    } else if (p.t === 'pipe') {
      const seg = p.seg || (p.r > 0.15 ? 20 : p.r > 0.04 ? 12 : 8);
      if (p.scheibe) {
        // (garten-realismus, V21b) a flat disc facing up – a level surface without a rim (the discs of a pond's water)
        g = new THREE.CircleGeometry(p.r, seg);
        g.rotateX(-Math.PI / 2);
      } else {
        // garten-echt: a flat round bed with its picture in metres (the fire place's gravel) runs out in a shallow shoulder – its
        // upright rim showed the picture smeared into stripes
        const schulter = p.uvm && p.ax === 'z' && p.len <= 0.08 && p.r2 == null ? 2 * p.len : 0;
        g = new THREE.CylinderGeometry(
          p.r,
          p.r2 ?? p.r + schulter,
          p.len,
          seg,
          1,
          !p.cap,
          p.rot || 0,
          p.half ? Math.PI : Math.PI * 2
        );
        if (p.ax === 'x') g.rotateZ(-Math.PI / 2);
        else if (p.ax === 'y') {
          g.rotateZ(-Math.PI / 2);
          g.rotateY(Math.PI / 2);
        }
      }
      g.translate(p.c[0], p.c[2], -p.c[1]);
      // (garten-realismus, V21b) a level surface with its picture in metres – the discs of a pond's water share one picture
      if (p.uvm) {
        const q = g.attributes.position,
          uv = g.attributes.uv;
        for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / p.uvm, -q.getZ(i) / p.uvm);
      }
    } else if (p.t === 'plane') {
      // lying flat, cut into cells; the texture in metres like every site surface
      const [x0, x1, y0, y1] = p.a,
        w = x1 - x0,
        d = y1 - y0;
      g = new THREE.PlaneGeometry(w, d, Math.max(1, Math.ceil(w / p.cell)), Math.max(1, Math.ceil(d / p.cell)));
      g.rotateX(-Math.PI / 2);
      g.translate((x0 + x1) / 2, p.z, -(y0 + y1) / 2);
      const q = g.attributes.position,
        uv = g.attributes.uv;
      for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i), -q.getZ(i));
    } else if (p.t === 'netz') {
      g = GBWEG3D.netz(p); // natur-wege: a free surface (gb_bau.js K.netz)
    } else if (p.t === 'stein') {
      // echt-bauen gelaende: a stone of a wall, a step, a slab – its triangles come from gb_gelaende.js
      const n = p.netz || GBGEL.netz(p); // natur-haeuser: a shape that brings its triangles along (gbau/gb_haus_kit.js)
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(n.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(n.nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(n.uv, 2));
    } else if (p.t === 'huelle') {
      g = GBKARTEN.huelle(p); // garten-pflanzen: a cut hedge's skin of leaf sprays
    } else if (p.schuett != null) {
      g = heap(p);
    } else {
      g = new THREE.IcosahedronGeometry(p.r, p.det ?? 1);
      if (p.knorrig != null) {
        // (garten-realismus, V21b) a field stone: the ball pushed in and out a little – always the same for a seed –, drawn out
        // sideways, flattened; its normals those of the rounded shape (smooth: no facets)
        const q = g.attributes.position,
          nm = g.attributes.normal,
          s = p.knorrig * 1.37,
          sx = (p.s && p.s[0]) || 1,
          sy = (p.s && p.s[1]) || 1,
          sv = p.sz || 1;
        for (let i = 0; i < q.count; i++) {
          const x = q.getX(i) / p.r,
            y = q.getY(i) / p.r,
            z = q.getZ(i) / p.r,
            f =
              1 +
              0.15 * Math.sin(x * 2.3 + s) * Math.cos(y * 1.9 + s * 1.7) +
              0.1 * Math.sin(z * 3.1 + s * 0.6) +
              0.05 * Math.sin((x + y) * 4.7 + s * 2.3),
            l = Math.hypot(x / sx, y / sv, z / sy) || 1;
          q.setXYZ(i, x * p.r * f * sx, y * p.r * f * sv, z * p.r * f * sy);
          nm.setXYZ(i, x / sx / l, y / sv / l, z / sy / l);
        }
        if (p.rot) g.rotateY(p.rot);
      } else if (p.sz && p.sz !== 1) g.scale(1, p.sz, 1);
      g.translate(p.c[0], p.c[2], -p.c[1]);
    }
    // natur-budget: a wall board by board, a roof tile by tile (gb_budget_fein.js) in the place of the plain shape
    const fein = p.fein && GBBFEIN.geo(p);
    if (fein) {
      g.dispose();
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(fein.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(fein.nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(fein.uv, 2));
    }
    const n = g.index ? g.toNonIndexed() : g;
    if (n !== g) g.dispose();
    for (const k of Object.keys(n.attributes))
      if (k !== 'position' && k !== 'normal' && k !== 'uv' && !(k === 'color' && p.t === 'netz')) n.deleteAttribute(k); // natur-wege: a free surface keeps its colours
    if (p.m === 'eichenrinde') GBKRONE.borke(n); // v25-blick
    return n;
  }
  // A heap of loose soil, sand or gravel (a ball with schuett: a seed): as steep as it lies by itself, an uneven rim, a rounded top. It holds as much as the ball it was asked for, and its
  // slope goes on below the ground: on a hillside it runs down to where the lawn is. (A flattened ball hung there in the air and looked like a potato: the product film, 1.1.2027.)
  function heap(p) {
    const s = p.schuett * 1.37,
      R = p.r * 1.1,
      H = p.r * 0.78,
      [sx, sy] = p.s || [1, 1],
      NA = 40,
      NR = 15,
      WEIT = 1.6, // (1: where it meets level ground)
      P = new THREE.Vector3(),
      A = new THREE.Vector3(),
      B = new THREE.Vector3(),
      pos = [],
      nor = [],
      uv = [],
      ix = [];
    // the point l (0 the middle, 1 the rim) of the way out in the direction a
    const ort = (l, a, o) => {
      const r =
          R * l * (1 + 0.07 * Math.sin(2 * a + s) + 0.045 * Math.sin(3 * a + s * 2.1) + 0.02 * Math.sin(7 * a + s)),
        x = Math.cos(a) * r * sx,
        z = Math.sin(a) * r * sy,
        lumps = Math.sin(x * 5.1 + s) * Math.cos(z * 4.3 + s * 1.7) + 0.5 * Math.sin(x * 9.7 - z * 8.3 + s);
      return o.set(x, (H * (1.0173 - Math.sqrt(l * l + 0.035))) / 0.83 + 0.045 * p.r * lumps, z);
    };
    for (let i = 0; i <= NR; i++)
      for (let k = 0; k <= NA; k++) {
        const l = Math.max(0.004, (i / NR) * WEIT),
          a = (k / NA) * 2 * Math.PI;
        ort(l, a, P);
        ort(l + 0.01, a, A).sub(P);
        ort(l, a + 0.02, B).sub(P);
        B.cross(A).normalize();
        pos.push(P.x, P.y, P.z);
        nor.push(B.x, B.y, B.z);
        uv.push(P.x, -P.z);
        if (i && k) {
          const q = i * (NA + 1) + k;
          ix.push(q - NA - 2, q - NA - 1, q, q - NA - 2, q, q - 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    if (p.rot) g.rotateY(p.rot);
    g.translate(p.c[0], p.c[2], -p.c[1]);
    return g;
  }
  // merged geometries of a building's options: kept while a building of that kind stands (moving and turning do not build anew)
  const GEO = new Map();
  function merged(B) {
    const M = mergt(B);
    let r = M.next();
    while (!r.done) r = M.next();
    return r.value;
  }
  // (v26-fluss: part by part, so that a garden built ahead can let the picture through between them – vorbau)
  function* mergt(B) {
    const t0 = performance.now(),
      by = new Map();
    for (const p of GBKARTEN.teile(B.parts)) {
      yield;
      const g = geoOf(p); // (teile: natur-stauden)
      if (p.fuss && !p.u) GBUFERMAT.fest(g, p.fuss, p.wasser); // natur-bach: it stands as one piece on the ground at this point
      // (a plant not in the bed today has no cards)
      if (!g.attributes.position.count) {
        g.dispose();
        continue;
      }
      if (!by.has(p.m)) by.set(p.m, []);
      by.get(p.m).push(g);
    }
    const G = { used: 1, list: [], tris: 0 };
    for (const [m, list] of by) {
      yield;
      const fuss = GBUFERMAT.fuss(list); // natur-bach
      const fuege = /pflanze$/.test(m) ? GBSTAUDE.fuege : q => BufferGeometryUtils.mergeGeometries(q, false); // natur-stauden
      const g = list.length > 1 ? fuege(list) : list[0];
      if (g && list.length > 1 && list.some(q => q.userData.stk)) g.userData.stk = GBWEG3D.stuecke(list); // natur-wege
      if (list.length > 1) for (const q of list) q.dispose();
      if (!g) continue;
      g.computeBoundingSphere();
      G.list.push({ m, g });
      if (fuss) G.list[G.list.length - 1].fuss = fuss; // natur-bach
      G.tris += (g.index ? g.index.count : g.attributes.position.count) / 3; // natur-flaechen: indexed ones too
    }
    S.ms = +(performance.now() - t0).toFixed(1);
    S.builds++;
    return G;
  }
  function geos(B, key) {
    let G = GEO.get(key);
    if (G) {
      G.used++;
      return G;
    }
    G = merged(B);
    GEO.set(key, G);
    return G;
  }
  // (planer: a page asks for it with window.SITE.kroneRuhig) The crown of a wall runs calmly. It followed every dip like a cloth hung over it; now its foot lies on the
  // ground as before, its crown on the ground laid calm (GBFORM.ruhig), and over a dip the wall is higher. → (x, y, z): metres to add to what is z above the ground
  // at (x, y) in the wall's own frame, or null
  function krone(L) {
    const A = window.SITE && window.SITE.kroneRuhig ? L.B.foot.achse : null;
    if (!A || A.P.length < 6) return null;
    const H = A.P.map(p => ground(...toSite(L.r, p[0], p[1]))),
      D = GBFORM.ruhig(A.P.map((p, i) => i * A.s), H).map((v, i) => v - H[i]); // prettier-ignore
    if (Math.max(...D.map(Math.abs)) < 0.02) return null;
    return (x, y, z) => {
      if (!(z > 0)) return 0;
      let j = 0,
        d = 1e9;
      for (let i = 0; i < A.P.length; i++) {
        const q = (A.P[i][0] - x) ** 2 + (A.P[i][1] - y) ** 2;
        if (q < d) ((d = q), (j = i));
      }
      return D[j] * Math.min(1, z / A.h);
    };
  }
  // areas lie on the ground: every vertex takes the ground's height at its own place, its height above the ground stays. Their
  // geometry is their own (not shared between two lawns) and is laid anew wherever they are put.
  function drape(L, eben) {
    for (const _ of legt(L, eben));
  }
  // (planer/schoenheit 8: … with a pause to be had after every piece: saison())
  function* legt(L, eben) {
    const t0 = performance.now(),
      r = L.r;
    // water lies level: on the highest ground under it (the lower bank would be built up – a dam of earth below hides the step)
    let lvl = -1e9,
      lo = 1e9;
    for (const e of L.own)
      if (e.m.startsWith('w_') && e.m !== 'w_damm')
        for (let i = 0; i < e.base.length; i += 3) {
          const q = toSite(r, e.base[i], -e.base[i + 2]),
            z = ground(q[0], q[1]);
          lvl = Math.max(lvl, z);
          lo = Math.min(lo, z);
        }
    // garten-wasser (V21f): the level of its own (lvl0) – a pond staked out in pieces lies at one level, the highest of them (eben,
    // from teichEbene below)
    L.lvl0 = lvl;
    if (eben != null && lvl > -1e8) lvl = Math.max(lvl, eben);
    L.lvl = lvl;
    L.relief = lvl > -1e8 ? lvl - lo : 0;
    const merk = GBGRUEN3D.boden(ground), // natur-flaechen: a plant's many corners ask for the same few places
      auf = krone(L);
    for (const e of L.own) {
      if (e.m.startsWith('teich_')) {
        GBTEICH3D.lege(L, e, toSite); // natur-flaechen: at its rim on the lawn, further in level
        yield;
        continue;
      }
      if (
        /^(gruen|wiese|pflanze)$/.test(e.m) &&
        GBWIESE3D.lege(L, e, (x, y, z) => ground(...toSite(r, x, y)) - L.gz + (auf ? auf(x, y, z) : 0))
      ) {
        yield;
        continue; // natur-flaechen, natur-stauden: plant by plant
      }
      const p = e.g.attributes.position,
        b = e.base,
        flat = e.m.startsWith('w_');
      if (e.fuss)
        GBUFERMAT.stelle(e, r, toSite, ground, L.gz); // natur-bach: stones, plants, walls stay in one piece on the slope
      else
        for (let i = 0; i < p.count; i++) {
          if (flat) p.setY(i, b[i * 3 + 1] + lvl - L.gz);
          else {
            const q = toSite(r, b[i * 3], -b[i * 3 + 2]);
            p.setY(i, b[i * 3 + 1] + (e.m === 'gruen' ? merk : ground)(q[0], q[1]) - L.gz); // natur-flaechen: merk
            if (auf) p.setY(i, p.getY(i) + auf(b[i * 3], -b[i * 3 + 2], b[i * 3 + 1]));
          }
        }
      p.needsUpdate = true;
      if (e.m === 'hg_haut') GBHUEGEL3D.lege(L, e, toSite); // natur-flaechen
      if (e.m.startsWith('weg_')) GBWEG3D.lege(L, e, toSite); // natur-wege: grain and tone belong to the place, not to the thing
      e.g.computeBoundingSphere();
      yield;
    }
    S.drape = +(performance.now() - t0).toFixed(1);
  }
  // garten-wasser (V21f): a pond staked out in pieces is one water. Pieces whose ends meet (within 60 cm) lie at one level – the
  // highest of theirs; a brook's pieces keep their own (it runs down in steps). Called after every change of the plan's things.
  // garten-wasser2: the levels of every water and of what belongs to one come from GBBAU.wasserplan (pure, gb_bau.js) – a brook
  // that ends in a pond lies at the pond's level or above, above a weir step the water stands higher by its fall, a spring stone
  // stands at its brook's level, a footbridge is lifted with the water below it. What stands or carries (colliders, walk
  // surfaces) follows its thing's level.
  function teichEbene() {
    const D = [],
      by = new Map();
    for (const L of LIVE.values())
      if (L.own && L.lvl0 > -1e8 && (GBKAT.wasser(L.it.typ) || GBKAT.amWasser(L.it.typ))) {
        D.push({ id: L.it.id, typ: L.it.typ, x: L.it.x, y: L.it.y, az: L.it.az, B: L.B });
        by.set(L.it.id, L);
      }
    if (!D.length) return false;
    const W = GBBAU.wasserplan(D, it => by.get(it.id).lvl0);
    // the discs of every water in site metres: [x, y, r] – another water's bank stones may lie in them (nachbarn)
    const scheiben = new Map();
    for (const L of by.values())
      if (GBKAT.wasser(L.it.typ))
        scheiben.set(
          L.it.id,
          L.B.parts
            .filter(p => p.scheibe && (p.m === 'w_bach' || p.m === 'w_wasser'))
            .map(p => [...toSite(L.r, p.c[0], p.c[1]), p.r])
        );
    let n = 0;
    for (const L of by.values()) {
      const z = W.eben.get(L.it.id),
        S = W.schnitt.get(L.it.id),
        N = scheiben.has(L.it.id) ? nachbarn(L, scheiben) : null;
      // (what is cut at a weir step or sunk at a bend is laid anew every time: pose flattens it)
      if (z != null && (Math.abs(z - L.lvl) > 1e-4 || S || N || L.schnitt)) {
        drape(L, z);
        // (a brook's piece: how far the ground falls under it – not how far it was lifted with a pond or a weir step; the
        // adviser's note „in kürzeren Stücken abstecken“ reads it)
        if (GBKAT.wasser(L.it.typ) === 'lauf') L.relief = Math.max(0, L.relief - (L.lvl - L.lvl0));
        if (S) stufen(L, S);
        if (N) versenke(L, N);
        L.schnitt = !!(S || N);
        n++;
      }
      traeger(L);
    }
    return n > 0;
  }
  // garten-wasser2: at a bend the bank stones of one staked piece lie in the water of the next (V21f: clean only up to about
  // 50°); where a brook runs into a pond, the pond's stones lie across its mouth. The discs of the other waters that reach into
  // this one's place – or null
  function nachbarn(L, scheiben) {
    const f = L.B.foot,
      out = [];
    for (const [id, D] of scheiben) {
      if (id === L.it.id) continue;
      for (const d of D) {
        const dx = d[0] - L.r.cx,
          dy = d[1] - L.r.cy,
          lx = dx * L.r.c + dy * L.r.s,
          ly = -dx * L.r.s + dy * L.r.c;
        if (Math.abs(lx) < f.hx + (f.bareX || 0) + d[2] && Math.abs(ly) < f.hy + d[2]) out.push(d);
      }
    }
    return out.length ? out : null;
  }
  // … and what of this piece's stones and pebbles lies in a neighbour's water goes under: vertex by vertex – a stone on the
  // water's edge stands half in it
  function versenke(L, N) {
    for (const e of L.own) {
      if (!/^w_stein/.test(e.m)) continue;
      const p = e.g.attributes.position,
        b = e.base;
      let k = 0;
      for (let i = 0; i < p.count; i++) {
        const q = toSite(L.r, b[i * 3], -b[i * 3 + 2]);
        if (N.some(d => Math.hypot(q[0] - d[0], q[1] - d[1]) < d[2] - 0.03)) {
          p.setY(i, p.getY(i) - 0.3);
          k++;
        }
      }
      if (k) {
        p.needsUpdate = true;
        e.g.computeBoundingSphere();
      }
    }
  }
  // garten-wasser2: at a weir step the water falls. S: the cuts of this thing (GBBAU.wasserplan: what lies beyond the line
  // through c on n's side – within R of c when R is given – lies higher by d). A brook's piece: its water, its band of pebbles,
  // its dam and its stones (vertex by vertex – a stone on the line stretches, it stands in the fall). The step itself: its stones
  // stand ('w_wehr…'); its foam is drowned on the upper side; its sheet of water is drawn after the brook's and takes the
  // picture of the piece it lies on (the ripples run on without a seam).
  function stufen(L, S) {
    const stufe = GBKAT.amWasser(L.it.typ) === 'stufe',
      f = S[0].uv ? rotOf(S[0].uv) : null;
    for (const e of L.own) {
      if (!e.m.startsWith('w_') || e.m.startsWith('w_wehr')) continue;
      const p = e.g.attributes.position,
        b = e.base,
        gischt = e.m === 'w_gischt',
        uv = stufe && f && e.m === 'w_bach' ? e.g.attributes.uv : null;
      for (let i = 0; i < p.count; i++) {
        const q = toSite(L.r, b[i * 3], -b[i * 3 + 2]);
        let d = 0;
        for (const s of S) {
          const dx = q[0] - s.c[0],
            dy = q[1] - s.c[1];
          if (s.R && Math.hypot(dx, dy) > s.R) continue;
          if (dx * s.n[0] + dy * s.n[1] > 0) d += s.d;
          else if (gischt) d -= 0.1;
        }
        if (d) p.setY(i, p.getY(i) + d);
        if (uv) {
          const dx = q[0] - f.cx,
            dy = q[1] - f.cy;
          uv.setXY(i, -(dx * f.c + dy * f.s) / 1.2, -(-dx * f.s + dy * f.c) / 1.2);
        }
      }
      p.needsUpdate = true;
      if (uv) {
        uv.needsUpdate = true;
        const me = L.group.children.find(m => m.geometry === e.g);
        if (me) me.renderOrder = 1;
      }
      e.g.computeBoundingSphere();
    }
  }
  // garten-wasser2: what stops or carries the walker (a spring stone's boulder, a footbridge's deck and handrails, stepping
  // stones) at the level its thing lies at – setCols reads them right after
  function traeger(L) {
    if (!L.B.walks.length && !L.B.cols.length) return;
    const d = L.lvl - L.gz;
    if (!L.hub0) L.hub0 = { w: L.B.walks.map(w => w[4]), c: L.B.cols.map(c => [c[4], c[5]]) };
    L.B.walks.forEach((w, i) => (w[4] = L.hub0.w[i] + d));
    L.B.cols.forEach((c, i) => {
      c[4] = L.hub0.c[i][0] + d;
      c[5] = L.hub0.c[i][1] + d;
    });
  }
  function release(key) {
    const G = GEO.get(key);
    if (!G || --G.used > 0) return;
    for (const e of G.list) e.g.dispose();
    GEO.delete(key);
  }
  // garten-pflanzen: the pictures are loaded once a thing with plants stands; when they come and when the week changes, those things are
  // built anew (sync compares their keys)
  let pflWas = '';
  KERN.tick(() => {
    let any = false;
    for (const L of LIVE.values())
      if (PFL.has(L.it.typ) || LINIE(L.it) || L.B.o.qLaden) {
        // natur-budget: (a house with flower boxes too)
        any = true;
        break;
      }
    if (!any || SAISON) return; // (saison() is at it)
    if (!GBKARTEN.bereit) GBKARTEN.lade();
    const w = GBKARTEN.woche() + (GBKARTEN.bereit ? '' : '-');
    if (w !== pflWas) GBKARTEN.jahreszeit(GBKARTEN.doy());
    if (w === pflWas) return;
    const first = !pflWas;
    pflWas = w;
    if (first && !GBKARTEN.bereit) return;
    const G = window.GBAU;
    if (G && G.state && Array.isArray(G.state.items)) sync(G.state.items);
  }, 'gbau/gb_3d:pflanzen');
  // planer/schoenheit 8: another season without a stop. All beds of a garden built anew in one go hold the page up for a second; here those of the new week are made
  // ready between the pictures, while the old ones stand, and then take their place. Who draws through the year (gg/gg_jahrtag.js) asks again and again: the beds follow
  // as fast as they are made, the last wish counts. → a promise: true when they show the day of the clock, false when there was nothing to do (a week is a week: no other
  // pictures) or when it is the way above that does it – the pictures are not loaded yet, or somebody holds the plants' day (gg/gg_jahre.js)
  let SAISON = null;
  const wochenstand = () => GBKARTEN.woche() + (GBKARTEN.bereit ? '' : '-');
  function saison() {
    const G = window.GBAU;
    if (SAISON) return SAISON;
    if (!pflWas || !GBKARTEN.bereit || GBKARTEN.gehalten !== null || wochenstand() === pflWas)
      return Promise.resolve(false);
    if (!G || !G.state || !Array.isArray(G.state.items) || NACH || hidden) return Promise.resolve(false);
    let tag = null;
    // (on a phone the next few beds come when the last ones are drawn, as in steige() below: V69b)
    const bild = () =>
      new Promise(r => {
        requestAnimationFrame(() => r());
        setTimeout(r, 80);
      }).then(() => (GERAET.finger ? PORTION.abwarten(MALER.getContext()) : 0));
    const lauf = async () => {
      while (wochenstand() !== pflWas) {
        // (from here on the plants' day is this one, however far the strip is drawn meanwhile)
        GBKARTEN.halte((tag = GBKARTEN.doy()));
        const neu = () => G.state.items.filter(it => LIVE.has(it.id) && keyOf(it) !== LIVE.get(it.id).key);
        await vorbau(neu(), bild, false);
        if (GBKARTEN.gehalten !== tag) return false;
        let t0 = performance.now();
        const luft = async () => {
          if (performance.now() - t0 < HAEPPCHEN.ms(12)) return;
          await bild();
          t0 = performance.now();
        };
        // each is laid on the ground beside the one that stands, then the two change places
        for (const it of NACH || hidden ? [] : neu()) {
          const L = macht(it);
          if (!L) continue;
          pose(L, true);
          if (L.own) for (const _ of legt(L)) await luft();
          // (gone meanwhile, or another one: sync() below puts that right)
          const da = LIVE.get(it.id);
          if (!da || NACH || hidden || da.it.x !== it.x || da.it.y !== it.y || da.it.az !== it.az) {
            weg(L);
            continue;
          }
          const tausch = () => {
            drop(it.id);
            scene.add(L.group);
            makeDoors(L);
            bare(L, true);
            LIVE.set(it.id, L);
          };
          if (window.GRASS && GRASS.bareBuendel) GRASS.bareBuendel(tausch);
          else tausch();
          if (window.GBBUENDEL) window.GBBUENDEL.steht(it.id);
          markDirty();
          await luft();
        }
        if (GBKARTEN.gehalten !== tag) return false;
        pflWas = wochenstand();
        GBKARTEN.jahreszeit(tag);
        gestiegen = true;
        window.GB3D.sync(G.state.items); // (through the wrappers: gb_oeffnung.js sets the doors)
        vorbauWeg();
        GBKARTEN.halte((tag = null));
        await bild();
      }
      return true;
    };
    SAISON = lauf()
      .catch(e => (console.warn('saison', e), false))
      .finally(() => {
        if (tag !== null && GBKARTEN.gehalten === tag) GBKARTEN.halte(null);
        SAISON = null;
      });
    return SAISON;
  }
  // ---------------- the buildings standing ----------------
  const LIVE = new Map(); // id → { it, key, B, group, doors: [keys], r }
  // garten-pflanzen: a thing with plants carries the week of the year (their pictures change with it) and whether the pictures are there
  const PFL = new Set([
    'gemuese',
    'stauden',
    'hochbeet',
    'fruehbeet',
    'gewaechshaus',
    'sitzplatz',
    'kompost',
    'rosenbogen',
    'hecke',
    // echt-bauen gelaende: planted beds and edges
    'trockenmauer',
    'hangterrasse',
    // natur-flaechen
    'beet-frei',
    'wiese-frei',
    'weg-frei', // natur-wege: what grows at its edges
    'huegel-frei',
    'teich-frei',
  ]);
  for (const T of GBKAT.TYPEN) if (T.flora) PFL.add(T.id); // natur-bach
  PFL.add('rundhaus'); // natur-haeuser: herbs on its roof
  for (const id of [
    'hohlstamm',
    'schwellenstufen',
    'hirnkueche',
    'hirnkueche-ecke',
    'hirnkueche-bogen',
    'kuechenmodul',
  ])
    PFL.add(id); // natur-hirnholz: planters, pots of herbs
  // v25-stimmig: lavender along a path and what grows in a dry wall have their year too (a hedge of lavender stood in full bloom in January); the other hedges
  // change with their material (gb_linie_bild.js) and are not built anew
  // (every other week, and not once more when the pictures of the beds' plants have come: they need none of them)
  const LINIE = it => it.typ === 'mauer-frei' || (it.typ === 'hecke-frei' && !!it.o && it.o.hecke === 'lavendel');
  const keyOf = it =>
    it.typ +
    (it.o && it.o.qLaden ? '|w' + GBKARTEN.woche() + (GBKARTEN.bereit ? '' : '-') : '') + // natur-budget: a house with flower boxes
    '|' +
    JSON.stringify(GBKAT.opts(it.typ, it.o)) +
    (PFL.has(it.typ) ? '|w' + GBKARTEN.woche() + (GBKARTEN.bereit ? '' : '-') : '') +
    (LINIE(it) ? '|h' + (GBKARTEN.woche() >> 1) : '') +
    (PFL.has(it.typ) && window.GGERNTE ? GGERNTE.schluessel(it.id) : '') + // natur-ernte: what was harvested here
    (it.typ === 'ding' && window.IDEIGEN ? window.IDEIGEN.stand(it) : '') + // planer „Ideen“: a thing out of a picture knows what one does with it once it is built
    (GBWEG.leicht === it.id ? '|leicht' : ''); // natur-wege
  const rotOf = it => {
    const a = (it.az * Math.PI) / 180;
    return { cx: it.x, cy: it.y, c: Math.sin(a), s: Math.cos(a) };
  };
  const toSite = (r, lx, ly) => [r.cx + lx * r.c - ly * r.s, r.cy + lx * r.s + ly * r.c];
  const ground = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  // planer „Ideen“ (F23): is a thing set into a house built after a picture
  const imHaus = it =>
    it.typ === 'ding' &&
    [...LIVE.values()].some(l => {
      if (l.it.typ !== 'ding' || l.it.id === it.id || !l.B.doors || !l.B.doors.length) return false;
      const r = rotOf(l.it),
        f = l.B.foot,
        dx = it.x - r.cx,
        dy = it.y - r.cy;
      return Math.abs(dx * r.c + dy * r.s) < f.hx - 0.1 && Math.abs(dy * r.c - dx * r.s) < f.hy - 0.1;
    });
  // natur-versorgung: a device stands on the floor of the building it is in
  const boden = it => {
    const z = ground(it.x, it.y),
      T = GBKAT.typ(it.typ),
      zb = (it.o && it.o.zb) || 0;
    if (imHaus(it)) return Math.max(z, Math.min(z + 1.3, floorAt(it.x, it.y, z + 1.2))); // (not on the lawn below its boards)
    // natur-waerme: a stove in a building is built with the height of its floor in it (vs/vs_waerme_ort.js o.zb) – only the centimetres the boards really lie
    // higher or lower are left
    if (zb) {
      const d = floorAt(it.x, it.y, z + zb) - z - zb;
      return Math.abs(d) < 0.12 ? z + d : z;
    }
    return T && (T.vs || T.masch || T.aufBoden) ? Math.max(z, Math.min(z + 0.9, floorAt(it.x, it.y, z + 0.5))) : z; // (v25-maschinen: a machine too)
  };
  // no lawn under a building: garden/grass.js GRASS.bare(id, rect | null) – the vegetation template follows
  // natur-flaechen: a mound came, moved or went – everything lies on the ground anew
  let HUB = false;
  function heben() {
    if (!HUB) return;
    HUB = false;
    for (const L of LIVE.values()) {
      pose(L);
      if (L.doors.length) makeDoors(L);
    }
  }
  function bare(L, on) {
    if (GBHUEGEL3D.liegt(L, on) || GBTEICH3D.liegt(L, on)) HUB = true; // natur-flaechen
    klasse(L, on);
    const f = L.B.foot;
    // v25-sinn: … and no shrub of today through its wall
    {
      const P = f.form ? (Array.isArray(f.form[0][0]) ? null : f.form) : null,
        r = P ? null : rotOf(L.it),
        U = !on
          ? null
          : P
            ? GBFORM.welt(L.it, P)
            : [
                [-f.hx, -f.hy],
                [f.hx, -f.hy],
                [f.hx, f.hy + f.ver],
                [-f.hx, f.hy + f.ver],
              ].map(p => toSite(r, p[0], p[1]));
      GBSTRAUCH.setze(L.it.id, L.it.typ, U, L.it.o);
      // V48: where the lawn goes, a planting hole of today goes too
      GBSTRAUCH.erde(L.it.id, (f.bare || f.bareL) && (P || !f.form) ? U : null);
    }
    const G = window.GRASS;
    if (!G || !G.bare) return;
    // echt-bauen gelaende: a thing may say where the lawn goes, rectangle by rectangle (a terrace and the steps before it)
    if (f.bareL) {
      const r = rotOf(L.it);
      f.bareL.forEach(([x0, x1, y0, y1], i) =>
        G.bare(
          'gbau:' + L.it.id + ':' + i,
          on ? { c: toSite(r, (x0 + x1) / 2, (y0 + y1) / 2), az: L.it.az, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2 } : null
        )
      );
      return;
    }
    if (!on || !f.bare) return void G.bare('gbau:' + L.it.id, null);
    // natur-bach: … and what has an outline without being drawn by hand
    if (!f.form && f.bareForm)
      return void G.bare('gbau:' + L.it.id, {
        c: [L.it.x, L.it.y],
        az: L.it.az,
        hx: f.hx,
        hy: f.hy,
        P: GBFORM.welt(L.it, f.bareForm),
      });
    // natur-wege: a free form clears the lawn inside its outline only (P in site metres: garden/grass.js, bewuchs/bw_karte.js)
    if (f.form) {
      const bf = f.bareForm || f.form,
        viele = !!bf.length && Array.isArray(bf[0][0]); // (stepping stones: one outline each)
      return void G.bare('gbau:' + L.it.id, {
        c: [L.it.x, L.it.y],
        az: L.it.az,
        hx: f.hx,
        hy: f.hy,
        P: viele ? null : GBFORM.welt(L.it, bf),
        PP: viele ? bf.map(p => GBFORM.welt(L.it, p)) : null,
        weg: /^weg/.test(L.it.typ), // (natur-boden: a net of ways ends the trodden tracks of today)
      });
    }
    const c = toSite(rotOf(L.it), 0, f.ver / 2);
    // (bareX, garten-wasser V21f: staked water reaches half a disc beyond both ends)
    const frisch = !!(L.B.innen && L.B.innen.frisch); // natur-aussen: a chair put on the lawn wears no ring of bare earth (garden/boden_echt.js)
    G.bare('gbau:' + L.it.id, {
      c,
      az: L.it.az,
      hx: f.hx + 0.05 + (f.bareX || 0),
      hy: f.hy + f.ver / 2 + 0.05,
      frisch,
    });
  }
  // garten-pflanzen (V20s): a planned lawn or meadow tells the vegetation template what grows there – window.SITE_KLASSE, read by
  // bewuchs/bw_karte.js (marked hook) when it builds its site texture: [{ id, r: rect { c, az, hx, hy }, x0, x1, y0, y1, k: class }]
  const KL = (window.SITE_KLASSE = window.SITE_KLASSE || []);
  // garten-pflanzen (V20s): a wild fruit hedge's shrubs to the vegetation template – window.SITE_STRAEUCHER { v, A: [x, y, species,
  // h, w, turn] × n } (bewuchs/bw_strauch.js, marked hook), rebuilt whole when a planned thing with shrubs comes, moves or goes
  const STR = new Map(),
    XS = (window.SITE_STRAEUCHER = window.SITE_STRAEUCHER || { v: 0, A: [] });
  function straeucher(L, on) {
    const id = L.it.id,
      list = on && L.B.foot.straeucher;
    if (!list && !STR.has(id)) return;
    if (list) {
      const r = rotOf(L.it);
      STR.set(
        id,
        list.flatMap(q => {
          const [x, y] = toSite(r, q.x, q.y);
          return [x, y, q.sp, q.h, q.w, q.rot];
        })
      );
    } else STR.delete(id);
    XS.A = [...STR.values()].flat();
    XS.v++;
  }
  function klasse(L, on) {
    straeucher(L, on);
    const id = 'gbau:' + L.it.id,
      i = KL.findIndex(q => q.id === id),
      k = on ? L.B.foot.klasse || 0 : 0;
    let q = null;
    if (k) {
      const r = {
          c: [L.it.x, L.it.y],
          az: L.it.az,
          hx: L.B.foot.hx,
          hy: L.B.foot.hy,
          ...(L.B.foot.form ? { P: GBFORM.welt(L.it, L.B.foot.form) } : {}),
        }, // natur-wege: P
        cs = rectCorners(r),
        xs = cs.map(p => p[0]),
        ys = cs.map(p => p[1]);
      q = { id, r, k, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
      if (L.B.foot.rang) q.rang = L.B.foot.rang; // natur-wege: a mown path goes through whatever meadow
    }
    const was = i >= 0 ? KL[i] : null;
    if (!q && !was) return;
    if (q && was && JSON.stringify(q) === JSON.stringify(was)) return;
    if (i >= 0) KL.splice(i, 1);
    if (q) KL.push(q);
    KL.sort((a, b) => (a.rang || 0) - (b.rang || 0)); // natur-wege
    const G = window.GRASS;
    if (G && G.onFoot) G.onFoot();
  }
  function pose(L, quick) {
    const it = L.it;
    L.r = rotOf(it);
    L.gz = it.typ === 'huegel-frei' ? GBHUEGEL3D.unter(it) : boden(it); // natur-flaechen: a mound stands on the ground below it
    L.group.position.copy(V(it.x, it.y, L.gz));
    L.group.rotation.y = (-(it.az - 90) * Math.PI) / 180;
    L.group.updateMatrixWorld(true);
    if (L.own && !quick) drape(L);
    if (!quick && window.GBBUENDEL) window.GBBUENDEL.steht(it.id); // garten-buendel-plan: put down – back into the batches
  }
  function dropDoors(L) {
    for (const k of L.doors) {
      const d = DOORS[k];
      if (d) {
        scene.remove(d.halter || d.group); // natur-haeuser: a sliding leaf hangs in its holder
        d.group.traverse(o => {
          if (o.isMesh && o.geometry) o.geometry.dispose();
        });
        delete DOORS[k];
      }
    }
    L.doors = [];
  }
  // natur-haeuser: a leaf from parts (d.teile, in the leaf's own frame: x from the hinge, y across, z up) – a wagon's door, a round one
  function ausTeilen(teile, o) {
    const by = new Map(),
      G = new THREE.Group();
    for (const p of teile) {
      if (!by.has(p.m)) by.set(p.m, []);
      by.get(p.m).push(geoOf(p));
    }
    for (const [m, L] of by) {
      const g = L.length > 1 ? BufferGeometryUtils.mergeGeometries(L, false) : L[0];
      if (L.length > 1) for (const q of L) q.dispose();
      const me = new THREE.Mesh(g, mat(m, o));
      me.castShadow = me.receiveShadow = m !== 'glas';
      if (m === 'glas') me.renderOrder = 2;
      G.add(me);
    }
    return G;
  }
  // … a leaf that slides along its wall by d.schiebt metres: it moves along the x axis of a holder of its own (game/walkable.js poseDoor), offen:
  // it stands open at first
  function schieben(D, d, r, hx, hy, a, gz) {
    const O = new THREE.Group(),
      g = D.group;
    O.position.copy(V(hx, hy, gz + d.z0));
    O.rotation.y = Math.atan2(a[1], a[0]);
    scene.remove(g);
    g.position.set(d.offen ? d.schiebt : 0, 0, 0);
    g.rotation.y = 0;
    O.add(g);
    scene.add(O);
    Object.assign(D, {
      kind: 'slide',
      halter: O,
      x0: 0,
      x1: d.schiebt,
      t: d.offen ? 1 : 0,
      target: d.offen ? 1 : 0,
      box: [0, d.w, -0.03, 0.03, gz + d.z0, gz + d.z1],
      fr: { cx: hx, cy: hy, c: a[0], s: a[1] },
    });
  }
  // natur-haeuser end
  function makeDoors(L) {
    dropDoors(L);
    const o = L.B.o,
      r = L.r;
    for (const d of L.B.doors) {
      const key = 'gbau:' + L.it.id + ':' + d.key,
        h = d.z1 - d.z0,
        leaf = d.teile // natur-haeuser
          ? ausTeilen(d.teile, o)
          : d.blatt // (planer „Ideen“: a house out of a picture has its own)
            ? d.blatt()
            : d.ln
              ? GBLINBILD.torblatt(d, m => mat(m, o)) // natur-linien: … in the make of its fence
              : d.tor
                ? torLeaf(d.w, h, o, d.dir) // garten-zaeune (V21e): a gate's leaf of pales
                : d.glass
                  ? glassLeaf(d.w, h)
                  : boardLeaf(d.w, h, { mat: mat(o.wand === 'deckel' ? 'fassV' : 'fassH', o) }),
        [hx, hy] = toSite(r, d.x, d.y),
        rt = d.dreh ? gedreht(r, { x: d.x, y: d.y, w: d.dreh }) : r, // natur-linien: a gate somewhere along a curve
        a = [d.dir * rt.c, d.dir * rt.s],
        // natur-linien: it hangs over the ground at its own place, the higher of its two sides
        gz = d.ln ? Math.max(ground(hx, hy), ground(hx + a[0] * d.w, hy + a[1] * d.w)) : L.gz;
      const D = hingeDoor(key, leaf, {
        hx,
        hy,
        a,
        w: d.w,
        sign: d.sign,
        z0: gz + d.z0,
        z1: gz + d.z1,
        thick: 0.06,
      });
      if (d.schiebt) schieben(D, d, r, hx, hy, a, L.gz); // natur-haeuser
      D.label = d.tor ? 'Tor' : d.name || 'Tür'; // natur-haeuser: d.name
      D.gbau = L.it.id;
      if (!d.tor && !d.blatt && (o.qEisen || o.qSprossen || o.qHolz || o.budget))
        GBB3D.tuer(leaf, d, h, o, k => mat(k, o)); // natur-budget: ledges, smith's ironwork, glazing bars
      L.doors.push(key);
    }
  }
  // v25-fluss: a whole garden's things built ahead, a few at a time with a breath between them (gg/gg_fertig.js, gg/gg_ideen.js) – laid out in one go they
  // held the page up for two seconds. add() takes from here what fits to the letter (same type, same options); what is left over is given back.
  const VOR = new Map(), // key → [{ B, G }, …] (three alike: three builds)
    VORB = new Map(); // … and once more for the plan's drawing (gb_modus.js built), which keeps builds of its own
  // (pause(0 … 1): how far it is; plan false: only what stands in the garden)
  async function vorbau(items, pause, plan = true) {
    let t0 = performance.now(),
      t1 = t0,
      n = 0;
    const luft = async () => {
        const t = performance.now();
        if (t - t0 < HAEPPCHEN.ms(12) && t - t1 < 250) return;
        await pause(n / items.length);
        t0 = t1 = performance.now();
      },
      // (v26-fluss: waiting for the worker is no work, the pictures went on meanwhile. Taken for work it cost one more picture each time – a hundred of them)
      vom = async p => {
        const t = performance.now(),
          B = await p;
        if (performance.now() - t > 1) t0 = performance.now();
        return B;
      };
    // (the plants' pictures first: without them every bed would be built twice, now and when they come – two seconds at most)
    if (!GBKARTEN.bereit && items.some(q => PFL.has(q.typ)))
      await Promise.race([GBKARTEN.lade(), new Promise(r => setTimeout(r, 2000))]);
    t0 = performance.now();
    // v26-fluss: the worker that drew the garden builds its things too (gbau/gb_entwurf.js); what it does not have is built here
    // (a garden drawn long ago, laid out again: the worker has gone meanwhile and comes back for it)
    const E = window.GBENTWURF;
    if (E && items.length > 4) await E.warm();
    const hole = E && E.bauten(items, GBKARTEN.doy());
    t0 = performance.now();
    for (const [i, q] of items.entries()) {
      n = i;
      if (!GBKAT.typ(q.typ)) continue;
      const it = { typ: q.typ, o: q.o }, // (no id: nothing of it has been harvested yet)
        key = keyOf(it);
      const reihe = VOR.get(key) || [];
      try {
        const B = (hole && (await vom(hole(i, 0)))) || GBBAU.build(it.typ, it.o);
        if (!B) continue;
        await luft();
        if (window.GPKUECHE && PFL.has(it.typ)) GPKUECHE.beet(B, 0, GBKARTEN.doy(), null); // (as in add)
        const v = { B, G: null };
        // (the geometry of two alike is one, unless it lies on the ground)
        if (B.foot.drape || !(reihe.length || GEO.has(key))) {
          const M = mergt(B);
          let r = M.next();
          for (; !r.done; r = M.next()) await luft();
          v.G = r.value;
        }
        reihe.push(v);
        VOR.set(key, reihe);
        await luft();
        const k = it.typ + '|' + JSON.stringify(it.o);
        if (plan)
          VORB.set(k, (VORB.get(k) || []).concat((hole && (await vom(hole(i, 1)))) || GBBAU.build(it.typ, it.o)));
        await luft();
        // (what it is made of: the pictures of bark, bloom, stone are painted the first time something needs them)
        if (v.G && v.G.list.some(e => HSTOFF.bunt(e.m))) await HBUNT.vorab(luft); // v26-fluss
        for (const e of v.G ? v.G.list : []) {
          const m = mat(e.m, B.o);
          window.BILDER?.fuer(m); // (planer: … and its photos are sent for, so that nothing stands there plain first)
          await luft();
        }
        // (a thing on free ground is its furnishing: gg/gg_innen.js sets it up when the thing stands)
        if (window.GGDINGE && q.typ === 'ding')
          for (const d of new Set(((q.o || {}).moebel || []).map(e => e.d))) if (window.GGDINGE.vorrat(d)) await luft();
      } catch (e) {
        if (e && e.halt) throw (hole && hole.halt(), e); // v26-haerte: stopped with „Rückgängig“ (gg/gg_ideen.js vorlegen)
      } // (add() says what is wrong with it)
    }
  }
  function vorbauWeg() {
    for (const v of [...VOR.values()].flat()) if (v.G) for (const e of v.G.list) e.g.dispose();
    VOR.clear();
    VORB.clear();
  }
  function vorB(k) {
    const L = VORB.get(k);
    return L && L.shift();
  }
  function ausVor(it) {
    const key = VOR.size ? keyOf(it) : '',
      v = (VOR.get(key) || []).shift();
    if (!v) return null;
    if (v.G && !v.B.foot.drape && !GEO.has(key)) {
      v.G.used = 0;
      GEO.set(key, v.G); // (geos() counts it)
    } else if (v.G && !v.B.foot.drape) for (const e of v.G.list) e.g.dispose();
    return v;
  }
  // planer/ladegewicht: the plan has worked it out already, or is about to (gb_modus.js built: its checks, its sums) – once is enough. What changes while it stands is the garden's own:
  // floors and walls are lifted to the ground (traeger, GBWEG3D), the parts are replaced as a whole (GPKUECHE.beet, leicht). Houses with their rooms and doors, loose things and what stands
  // at the brook are worked out here as before, and so is a stand-in that is not in the plan (a price that is being drawn, a point that is being dragged)
  const TEILT = it => {
    const T = GBKAT.typ(it.typ);
    return !!T && T.kind === 'klein' && !T.ufer && !/^(ding$|ufer)/.test(it.typ);
  };
  function gebaut(it) {
    const G = window.GBAU,
      B = G && G.built && GBWEG.leicht !== it.id && TEILT(it) && G.state.items.includes(it) ? G.built(it) : null;
    return B
      ? { ...B, walks: B.walks.map(w => w.slice()), cols: B.cols.map(c => c.slice()) }
      : GBBAU.build(it.typ, it.o);
  }
  function add(it) {
    const L = macht(it);
    if (!L) return null;
    scene.add(L.group);
    pose(L);
    makeDoors(L);
    bare(L, true);
    LIVE.set(it.id, L);
    return L;
  }
  // … made, but not standing yet
  function macht(it) {
    const vor = ausVor(it),
      B = vor ? vor.B : gebaut(it);
    if (!B) return null;
    // natur-wege: while one of its points is dragged a free form is drawn without what is small on it (plants, loose stones) – it follows the hand
    if (GBWEG.leicht === it.id) B.parts = B.parts.filter(p => p.t !== 'gruen' && p.m !== 'weg_lose');
    if (window.GPKUECHE && PFL.has(it.typ) && !vor) GPKUECHE.beet(B, it.id, GBKARTEN.doy(), window.GGERNTE); // natur-ernte: vegetables and herbs as real plants
    const key = keyOf(it),
      own = !!B.foot.drape,
      G = own ? (vor && vor.G) || merged(B) : geos(B, key),
      group = new THREE.Group();
    group.name = 'gbau:' + it.id;
    for (const e of G.list) {
      const glass = e.m === 'glas' || e.m === 'dach_glas' || e.m.endsWith('mw_klar') || e.m === 'fert_glas', // v25-maschinen: mw_klar, v25-fertigung: the hood
        wire =
          e.m === 'maschen' || e.m === 'stabmatte' || e.m === 'gel_draht' || e.m === 'rob_netz' || e.m === 'rob_draht', // garten-zaeune (V21e): a sheet of wire throws no shadow of a sheet
        m = (e.m.startsWith('eichen') && GBKRONE.netz(e.g, e.m)) || new THREE.Mesh(e.g, mat(e.m, B.o)); // (v25-blick)
      m.castShadow = !glass && !wire && !(own && FLAT.has(e.m)) && e.m !== 'pflanze' && e.m !== 'heckelaub';
      m.receiveShadow = !glass && !wire;
      if (/^ln_(laub|bluet|beere)/.test(e.m)) m.castShadow = false; // natur-linien: the leaves' body throws the shadow
      if (e.m.startsWith('weg_')) m.castShadow = GBWEG3D.schatten(e.m); // natur-wege
      if (e.m.startsWith('teich_')) GBTEICH3D.mesh(m, e.m); // natur-flaechen: drawn before the ground
      if (e.m === 'wiese') m.castShadow = false; // natur-flaechen: fine grass – its shadows would close the meadow into a dark mat
      if (/pflanze$/.test(e.m)) GBSTAUDE.netz(m); // natur-stauden: plants throw their own shadow
      if (e.m === 'hirn_wort_x_x' || e.m === 'hirn_licht_x_x') m.castShadow = false; // natur-hirnholz: a word burnt in, light
      if (glass) m.renderOrder = 2;
      else if (wire) m.renderOrder = 1;
      m.userData.gbau = it.id;
      if (it.typ === 'werkschuppen' && /^(dach_|schal$|wgsteg$)/.test(e.m)) m.userData.dachhaut = true; // v25-werkstatt: opened while one furnishes it
      if (it.typ === 'werkschuppen' && e.m === 'wgsteg') m.userData.lichtplatte = true; // V53: it glows when somebody works in there after dark (gg/gg_werk_licht.js)
      if (it.typ === 'werkschuppen' && /^(fassV|fassH|werk_osb|glas|trim)$/.test(e.m)) m.userData.wandhaut = true; // v44-werk: … and its walls, while one watches the work in it
      if (it.typ === 'werkschuppen' && e.m === 'holz') {
        m.userData.geruest = true; // … posts and rafters only as long as they stand before the camera
        if (window.GGWOBEN && window.GGWOBEN.ohneBalken) m.layers.mask = +!!(m.visible = false); // (V52: not at all, looked at from above)
      }
      if (e.m.startsWith('sp:')) m.userData.sp = e.m; // natur-spass: gg/gg_spass.js finds what moves
      if (e.m.startsWith('vsb:')) m.userData.vsb = e.m.split(':')[1]; // natur-strom: vs/vs_strom_leben.js moves it
      group.add(m);
    }
    if (window.GBECHT && window.GBECHT.sitz) window.GBECHT.sitz(group, B); // garten-echt: the thing's soft shade on the ground
    if (B.licht && window.HSCHEIN) window.HSCHEIN.an(group, B, it.id, G.list); // natur-haeuser: its lamps light its rooms in the evening
    const L = { it: Object.assign({}, it, { o: Object.assign({}, it.o) }), key, B, group, doors: [], tris: G.tris };
    if (own) L.own = G.list.map(e => ({ g: e.g, m: e.m, base: e.g.attributes.position.array.slice() }));
    if (own) L.doy = GBKARTEN.doy(); // natur-wege: the day its plants were built for (gb_weg3d.js finds them again)
    if (own) L.own.forEach((e, i) => (e.fuss = G.list[i].fuss || null)); // natur-bach
    return L;
  }
  function drop(id) {
    const L = LIVE.get(id);
    if (!L) return;
    dropDoors(L);
    bare(L, false);
    scene.remove(L.group);
    weg(L);
    LIVE.delete(id);
  }
  function weg(L) {
    if (window.GBECHT && window.GBECHT.weg) window.GBECHT.weg(L.group); // garten-echt: … and its geometry given back
    if (window.HSCHEIN) window.HSCHEIN.weg(L.group); // natur-haeuser
    if (L.own) for (const e of L.own) e.g.dispose();
    else release(L.key);
  }
  // echt-bauen baukasten: the frame of something turned by q.w degrees about the point (q.x, q.y) of a thing's own frame
  function gedreht(r, q) {
    const [cx, cy] = toSite(r, q.x, q.y),
      a = (q.w * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    return { cx, cy, c: r.c * c - r.s * s, s: r.s * c + r.c * s };
  }
  // colliders and floors of all buildings into the walker's lists
  const MC_ = [],
    MW_ = [];
  // V65 zu Fuß (gg/gg_zufuss.js): the things carried just now – ids, or null: nothing is – have no walls and no floors till they stand again
  let getragen = null;
  function traegt(ids) {
    getragen = ids && ids.length ? new Set(ids) : null;
    setCols();
  }
  function setCols() {
    let nc = 0,
      nw = 0;
    for (const L of LIVE.values()) {
      if (getragen && getragen.has(L.it.id)) continue;
      for (const c of L.B.cols) {
        if (nc >= MC_.length) {
          MC_.push(COL.length);
          COL.push([0, 0, 0, 0, 0, -1, 'gbau', null, null, null]);
        }
        const e = COL[MC_[nc++]],
          gz = c[6] && c[6].b ? ground(...toSite(L.r, c[6].x, c[6].y)) : L.gz; // natur-linien: a field of a long fence stands on its own ground
        e[0] = c[0];
        e[1] = c[1];
        e[2] = c[2];
        e[3] = c[3];
        e[4] = gz + c[4];
        e[5] = gz + c[5];
        e[9] = c[6] ? gedreht(L.r, c[6]) : L.r; // echt-bauen baukasten: a wall standing askew in its thing
      }
      for (const w of L.B.walks) {
        if (nw >= MW_.length) {
          MW_.push(WALK.length);
          WALK.push([0, 0, 0, 0, -50, 'wood', null, null, undefined, null]);
        }
        const e = WALK[MW_[nw++]];
        e[0] = w[0];
        e[1] = w[1];
        e[2] = w[2];
        e[3] = w[3];
        e[4] = L.gz + w[4];
        e[5] = w[6] || 'wood'; // echt-bauen baukasten: a ladder's rungs
        e[9] = w[5] ? gedreht(L.r, w[5]) : L.r;
      }
    }
    // entries no longer needed: a collider with its top below its bottom, a floor far below the ground and of no size
    for (let i = nc; i < MC_.length; i++) {
      const e = COL[MC_[i]];
      e[0] = e[1] = e[2] = e[3] = 0;
      e[5] = e[4] - 1;
      e[9] = null;
    }
    for (let i = nw; i < MW_.length; i++) {
      const e = WALK[MW_[i]];
      e[0] = e[1] = e[2] = e[3] = 0;
      e[4] = -50;
      e[9] = null;
    }
    rebuildGrids();
  }
  // items: [{ id, typ, x, y, az, o }] – what shall stand; everything else of ours goes
  // v25-fluss: a whole garden rises a few things a picture, from the house outwards (gg/gg_ideen.js zeigeLangsam). After langsam() a sync writes down what is new
  // instead of putting it up; steige() puts it up. Whatever else syncs meanwhile – a change, another draft – writes the list anew.
  let NACH = null, // { mitte: [x, y], reihe: [items] }
    gestiegen = false; // put up, but not settled with the rest yet
  const steigt = () => !!NACH;
  function langsam(mitte) {
    NACH = { mitte, reihe: [] };
  }
  // v26-fluss: a garden comes up as one is made: the ground and the ways, what is built, what grows
  const STUFE = it =>
    /^(weg|platz|terrasse|rasen|teich|huegel|kies|platten|mulch|tritt|bach|boule)/.test(it.typ)
      ? 0
      : /^(beet|wiese|hecke|wildhecke|stauden|gemuese|hochbeet|fruehbeet)/.test(it.typ)
        ? 2
        : 1;
  // (ms: how much of a picture's time it may take – more while a held picture covers it, render/blende.js)
  // (welle, v26-fluss: awaited between the ground, the buildings and the plants – what is there so far dissolves in, gg/gg_ideen.js)
  async function steige(sagt, ms = 8, welle = null) {
    const N = NACH,
      // (V69b: on a phone the next few things come when the last ones are drawn. A whole garden handed over at the pace of the page had piled up before the process that draws until Safari
      // ended it – Apple's simulator, 1.1.2027; the same as with the first picture, boot/laden_portion.js)
      fertig = () => (GERAET.portion ? PORTION.abwarten(MALER.getContext()) : 0),
      bild = () =>
        new Promise(r => {
          requestAnimationFrame(() => r());
          setTimeout(r, 80);
        }).then(fertig);
    if (!N) return;
    const alle = N.reihe.length;
    let sch = 0,
      stufe = N.reihe.length ? STUFE(N.reihe[0]) : 0;
    while (NACH === N && N.reihe.length) {
      if (STUFE(N.reihe[0]) !== stufe) {
        stufe = STUFE(N.reihe[0]);
        if (welle) await welle();
        if (NACH !== N || !N.reihe.length) break;
      }
      const t0 = performance.now(),
        zeit = HAEPPCHEN.ms(ms); // v26-fluss
      const einige = () => {
        do add(N.reihe.shift());
        while (N.reihe.length && STUFE(N.reihe[0]) === stufe && performance.now() - t0 < zeit);
      };
      if (window.GRASS && GRASS.bareBuendel) GRASS.bareBuendel(einige);
      else einige();
      markDirty(t0 - sch > 150); // (their shadows a few times a second)
      if (t0 - sch > 150) sch = t0;
      if (sagt) sagt(Math.max(0, alle - N.reihe.length), alle);
      await bild();
    }
    // v26-fluss: where the ways meet each other, the beds and the meadows: one after the other as well (sync asks again and finds it done)
    while (NACH === N && !N.reihe.length && GBWEG3D.treffen(LIVE, toSite, drape, HAEPPCHEN.ms(ms))) await bild();
    if (NACH === N) NACH = null;
    gestiegen = true;
    vorbauWeg();
    if (window.GBAU) window.GB3D.sync(window.GBAU.state.items); // (through the wrappers: gb_oeffnung.js sets the doors)
  }
  function sync(items) {
    const want = new Map(items.map(it => [it.id, it]));
    let changed = gestiegen;
    if (NACH) NACH.reihe.length = 0;
    gestiegen = false;
    for (const id of [...LIVE.keys()]) {
      const it = want.get(id),
        L = LIVE.get(id);
      if (!it || keyOf(it) !== L.key) {
        drop(id);
        changed = true;
      }
    }
    for (const it of items) {
      const L = LIVE.get(it.id);
      if (!L) {
        if (NACH) NACH.reihe.push(it);
        else if (add(it)) changed = true;
      } else if (L.it.x !== it.x || L.it.y !== it.y || L.it.az !== it.az) {
        L.it.x = it.x;
        L.it.y = it.y;
        L.it.az = it.az;
        pose(L);
        makeDoors(L);
        bare(L, true);
        changed = true;
      }
    }
    if (NACH) {
      const w = it => Math.hypot(it.x - NACH.mitte[0], it.y - NACH.mitte[1]);
      NACH.reihe.sort((a, b) => STUFE(a) - STUFE(b) || w(a) - w(b));
    }
    if (changed) {
      heben(); // natur-flaechen
      teichEbene(); // garten-wasser (V21f): the pieces of one pond at one level
      GBWEG3D.treffen(LIVE, toSite, drape); // natur-wege: where paths meet their edgings open
      setCols();
      // natur-versorgung: (the floors of planned buildings are there only now)
      for (const L of LIVE.values())
        if ((L.it.typ === 'ding' || GBKAT.typ(L.it.typ).vs) && Math.abs(boden(L.it) - L.gz) > 0.01) pose(L);
      S.n = LIVE.size;
      S.tris = 0;
      for (const L of LIVE.values()) S.tris += L.tris;
      markDirty(true);
    }
    return changed;
  }
  // while dragging: only the group follows (doors and colliders when the drag ends – sync)
  function move(id, x, y, az) {
    const L = LIVE.get(id);
    if (!L) return;
    const keep = L.it;
    L.it = Object.assign({}, keep, { x, y, az });
    pose(L, true); // areas are laid on the ground anew when the drag ends
    L.it = keep;
    if (window.GBBUENDEL) window.GBBUENDEL.zieht(id); // garten-buendel-plan: drawn on its own while dragged (no merge per frame)
    for (const k of L.doors) if (DOORS[k]) DOORS[k].group.visible = false;
    markDirty();
  }
  // garten-ansicht: before | after – everything planned leaves the picture and the walker's way (v false: groups hidden, door leaves
  // taken off, the lawn back, colliders and floors emptied) and comes back as it was (v true); nothing is built anew. Without v: is it shown?
  let hidden = false;
  function sichtbar(v) {
    if (v === undefined || !v === hidden) return !hidden;
    hidden = !v;
    for (const L of LIVE.values()) {
      L.group.visible = !hidden;
      bare(L, !hidden);
      if (hidden) dropDoors(L);
      else makeDoors(L);
    }
    if (hidden) {
      for (const i of MC_) {
        const e = COL[i];
        e[0] = e[1] = e[2] = e[3] = 0;
        e[5] = e[4] - 1;
        e[9] = null;
      }
      for (const i of MW_) {
        const e = WALK[i];
        e[0] = e[1] = e[2] = e[3] = 0;
        e[4] = -50;
        e[9] = null;
      }
      rebuildGrids();
    } else {
      heben(); // natur-flaechen
      setCols();
    }
    markDirty(true);
    return !hidden;
  }
  // garten-listen: the year slider – single things leave the picture and the walker's way (ids: a Set of ids to hide; null or empty:
  // all back as they were); nothing is built anew. A change of the plan (sync) shows everything again – the caller hands its list anew.
  let jahrWeg = null;
  function jahrSicht(ids) {
    jahrWeg = ids && ids.size ? new Set(ids) : null;
    if (hidden) return 0;
    let n = 0;
    for (const L of LIVE.values()) {
      const aus = !!jahrWeg && jahrWeg.has(L.it.id);
      if (aus) n++;
      if (L.group.visible === !aus) continue;
      L.group.visible = !aus;
      bare(L, !aus);
      if (aus) dropDoors(L);
      else makeDoors(L);
    }
    setCols();
    // setCols wrote the colliders and floors of all things in the order of LIVE: those of the things away are emptied
    if (jahrWeg) {
      let nc = 0,
        nw = 0;
      for (const L of LIVE.values()) {
        const aus = jahrWeg.has(L.it.id);
        for (let k = 0; k < L.B.cols.length; k++, nc++)
          if (aus) {
            const e = COL[MC_[nc]];
            e[0] = e[1] = e[2] = e[3] = 0;
            e[5] = e[4] - 1;
            e[9] = null;
          }
        for (let k = 0; k < L.B.walks.length; k++, nw++)
          if (aus) {
            const e = WALK[MW_[nw]];
            e[0] = e[1] = e[2] = e[3] = 0;
            e[4] = -50;
            e[9] = null;
          }
      }
      rebuildGrids();
    }
    markDirty(true);
    return n;
  }
  const info = id => {
    const L = LIVE.get(id);
    return L
      ? {
          facts: L.B.facts,
          foot: L.B.foot,
          tris: L.tris,
          doors: L.doors.slice(),
          gz: L.gz,
          relief: L.relief || 0,
          meshes: L.group.children.length,
        }
      : null;
  };
  return {
    S,
    sync,
    move,
    info,
    mat,
    LIVE,
    toSite,
    rotOf,
    geoOf, // garten-aufbau: the geometry of one part in the group's frame – gg/gg_aufbau.js builds a thing's phases from it
    sichtbar, // garten-ansicht
    traegt, // V65 zu Fuß
    geos, // garten-griff: the preview (gg/gg_geist.js) takes the geometries of a thing's options from the same store …
    release, // garten-griff: … and gives them back
    keyOf, // garten-griff: the store's key of an item
    vorbereiten, // garten-stile (V20p): the aged twins compiled in the background
    jahrSicht, // garten-listen
    vorbau, // v25-fluss
    vorbauWeg,
    vorB,
    langsam,
    steige,
    steigt,
    stufe: STUFE, // v26-fluss
    // planer/schoenheit 8
    saison,
    get saisonLaeuft() {
      return !!SAISON;
    },
  };
})();
window.GB3D = GB3D;

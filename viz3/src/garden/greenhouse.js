import * as THREE from 'three';
import { rnd, V } from '../core/head.js';
import { instanceVariants, MODELS, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { beam, bldBegin, bldEnd, flapDoor, tagPh } from '../core/geo.js';
import {
  BLD,
  FOOT,
  gB,
  hauswaende, // echt-bauen passung
  INSIDE,
  lcol,
  ldoor,
  lwalk,
  MATS,
  rotDesc,
  siteGroup,
  slopeSlab,
  worldOf,
} from './site_base.js';
import { bulbMat, GACTS, GLAMPS, KM, leaf, paletteize, rng, seedTray, wateringCan } from './garten_kit.js';
import { WERKEL } from './details_haus1_garten.js'; // natur-haus1
// the panes are frosted glass (Milchglas), a few repaired ones yellowed plastic (Falko, 29.10.2026, photos of 26.10.2026) – plain transparent
// materials like MATS.tint, no new program
const PANE = plain({
  color: 0xeef0ea,
  roughness: 0.35,
  metalness: 0,
  transparent: true,
  opacity: 0.7,
  envMapIntensity: 0.8,
});
const PATCH = plain({
  color: 0xe2dcb2,
  roughness: 0.6,
  metalness: 0,
  transparent: true,
  opacity: 0.78,
  envMapIntensity: 0.5,
});
let paneN = 0;
// Falko (23.10.2026): the entrance faces north. A small greenhouse has its door in a gable end, so the gable ends face north and south. Since
// 30.10.2026 the site data say so themselves (heading 16°: local +x = the door gable) – the greenhouse stands where the 2024 aerial shows a light
// roof and Falko's photos of 26.10.2026 put it, north of the yellow hut and south-west of the washhouse (docs/plans/garten_fotos_abgleich.md).
// Older site data (heading 96°, the long side east–west) are turned here as before.
{
  const b = BLD.greenhouse;
  if (b.az === 96) {
    b.az = 6;
    const a = (6 * Math.PI) / 180;
    b.c[0] += 0.5 * Math.sin(a);
    b.c[1] += 0.5 * Math.cos(a);
  }
}
bldBegin('greenhouse', 'Gewächshaus', BLD.greenhouse.c, { short: 'Gewächshaus', pad: 0.05 });
// ===== Gewächshaus (2,0 × 1,4 m) direkt nördlich vom Holzhaus: Alu-Rahmen, Glas, Satteldach mit Lüftungsfenster, Tür im Nordgiebel, Tomaten und Gurken,
// Anzuchtregal am Südgiebel =====
// local frame (az 6): +x ≈ north (door gable), +y ≈ west
{
  const b = BLD.greenhouse,
    g = siteGroup(b),
    R = rng(2026);
  const hx = b.L / 2,
    hy = b.W / 2,
    ze = 1.45,
    zr = 2.05,
    zd = 1.78, // top of the door (it reaches into the gable)
    f = 0.03,
    dy = 0.31;
  const r = rotDesc(b);
  // echt-bauen passung: glass in thin profiles – nothing can be fixed to it
  hauswaende('greenhouse', b, [
    ['x', -hy - f, -hx, hx, -1, 'glas'],
    ['x', hy + f, -hx, hx, 1, 'glas'],
    ['y', -hx - f, -hy, hy, -1, 'glas'],
    ['y', hx + f, -hy, hy, 1, 'glas', [{ a0: -dy, a1: dy, s: 0.12, h: zd }]],
  ]);
  gB(g, -hx, hx, -hy, hy, 0, 0.12, MAT.alu, { cast: false });
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      gB(g, sx * hx - f, sx * hx + f, sy * hy - f, sy * hy + f, 0.12, ze, MAT.alu, { grain: 'z' });
  for (const sy of [-1, 1]) gB(g, -hx, hx, sy * hy - f, sy * hy + f, ze - f, ze + f, MAT.alu, { grain: 'x' });
  gB(g, -hx, hx, -f, f, zr - f, zr + f, MAT.alu, { grain: 'x' });
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) beam([sx * hx, sy * hy, ze], [sx * hx, 0, zr], 0.04, 0.04, MAT.alu, { parent: g });
  for (const i of [-0.33, 0.33])
    for (const sy of [-1, 1]) {
      gB(g, i * hx * 2 - f, i * hx * 2 + f, sy * hy - f, sy * hy + f, 0.12, ze, MAT.alu, { grain: 'z' });
      beam([i * hx * 2, sy * hy, ze], [i * hx * 2, 0, zr], 0.03, 0.03, MAT.alu, { parent: g });
    }
  // door frame in the north gable
  for (const y of [-dy, dy]) gB(g, hx - f, hx + f, y - f, y + f, 0.12, zd + f, MAT.alu, { grain: 'z' });
  gB(g, hx - f, hx + f, -dy, dy, zd, zd + 2 * f, MAT.alu, { grain: 'y' });
  const glass = (x0, x1, y0, y1, z0, z1) => {
    const m = gB(g, x0, x1, y0, y1, z0, z1, paneN++ === 2 ? PATCH : PANE, { cast: false, recv: false });
    if (m) m.renderOrder = 2;
  };
  for (const sy of [-1, 1]) glass(-hx, hx, sy * hy - 0.003, sy * hy + 0.003, 0.12, ze);
  glass(-hx - 0.003, -hx + 0.003, -hy, hy, 0.12, ze);
  // gable glass: the south one a plain triangle, the north one around the door
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape();
    if (sx < 0) {
      sh.moveTo(-hy, 0);
      sh.lineTo(hy, 0);
      sh.lineTo(0, zr - ze);
    } else {
      const z0 = 0.12 - ze;
      sh.moveTo(-hy, z0);
      sh.lineTo(-dy, z0);
      sh.lineTo(-dy, zd - ze);
      sh.lineTo(dy, zd - ze);
      sh.lineTo(dy, z0);
      sh.lineTo(hy, z0);
      sh.lineTo(hy, 0);
      sh.lineTo(0, zr - ze);
      sh.lineTo(-hy, 0);
    }
    sh.closePath();
    const geo = new THREE.ShapeGeometry(sh);
    const me = new THREE.Mesh(geo, PANE);
    me.position.copy(V(sx * hx, 0, ze));
    me.rotation.y = Math.PI / 2;
    me.renderOrder = 2;
    me.userData.noMerge = true;
    g.add(me);
    tagPh(me);
  }
  // roof glass; on the west slope a vent that opens (Dachfenster)
  const vx0 = 0.05,
    vx1 = 0.6,
    vs = 0.42; // vent: along the ridge vx0..vx1, vs down the slope
  for (const sy of [-1, 1]) {
    const m = slopeSlab(
      g,
      0,
      (sy * hy) / 2,
      (ze + zr) / 2 + 0.02,
      b.L + 0.06,
      hy + 0.02,
      0.006,
      sy * -1 * (zr - ze),
      PANE,
      { cast: false }
    );
    m.renderOrder = 2;
  }
  // natur-haus1: beds, path, plants, potting shelf, what the weather does to the panes (garden/details_haus1_garten.js). The plants that stood here
  // took numbers from the page's one stream of random numbers: they are still drawn, so whatever is planted later stands where it did
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 4; k++) {
      rnd();
      rnd();
      rnd();
      if (k > 0 && rnd() < 0.8) {
        rnd();
        rnd();
        rnd();
      }
    }
    rnd();
  }
  const kette = bulbMat(0xfff0cf);
  WERKEL.gewaechshaus({ g, hx, hy, ze, zr, kette });
  // side shoots in the leaf axils ('Geiztriebe'): a thin stem slanting out with a tuft of young leaves; own material, so pinching them out
  // ('Tomaten ausgeizen') only has to hide it, also after the merge
  const shootM = MATS.leaf.clone();
  shootM.color.set(0x7fb04e); // (natur-haus1: young green beside the older leaves)
  {
    const RS = rng(1907);
    for (let i = 0; i < 4; i++) {
      const lx = -hx + 0.35 + (i * (b.L - 0.7)) / 3;
      for (let k = 0; k < 3; k++) {
        const a = RS() * 6.28,
          z = 0.72 + k * 0.27 + RS() * 0.06,
          ex = lx + Math.cos(a) * 0.075,
          ey = -0.45 + Math.sin(a) * 0.075;
        beam([lx + Math.cos(a) * 0.012, -0.45 + Math.sin(a) * 0.012, z], [ex, ey, z + 0.09], 0.006, 0.006, shootM, {
          parent: g,
        });
        for (let j = 0; j < 3; j++)
          leaf(g, ex, ey, z + 0.085, 0.06 + RS() * 0.03, a + (j - 1) * 0.9, 0.5 + RS() * 0.4, shootM);
      }
    }
  }
  // the potting shelf across the south gable, a watering can by the door
  gB(g, -hx + 0.04, -hx + 0.3, -hy + 0.06, hy - 0.06, 0.72, 0.745, MAT.larch, { cast: false });
  for (const y of [-hy + 0.08, hy - 0.08])
    gB(g, -hx + 0.05, -hx + 0.08, y - 0.015, y + 0.015, 0.42, 0.72, MAT.larch, { cast: false });
  // feat/einrichtung: the seed trays moved here from the wooden house (now an atelier) – on a lower board of the shelf
  gB(g, -hx + 0.04, -hx + 0.3, -hy + 0.08, hy - 0.08, 0.4, 0.42, MAT.larch, { cast: false });
  seedTray(g, -hx + 0.06, -hx + 0.28, -0.6, -0.26, 0.42, R, 3, 4);
  seedTray(g, -hx + 0.06, -hx + 0.28, -0.2, 0.14, 0.42, R, 3, 4);
  seedTray(g, -hx + 0.06, -hx + 0.28, 0.2, 0.54, 0.42, R, 3, 4);
  wateringCan(g, hx - 0.3, 0.12, 0.14, 150, MAT.zinc, 0.85);
  // the door: aluminium frame, one pane; hinged at the west post, opens outwards (north)
  {
    const w = 2 * dy - 0.02,
      h = zd - 0.13,
      lg = new THREE.Group(),
      add = (bw, bh, bd, x, y, z, m) => {
        const me = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m);
        me.position.set(x, y, z);
        me.castShadow = m !== PANE;
        if (m === PANE) me.renderOrder = 2;
        lg.add(me);
      };
    add(0.035, h, 0.03, 0.0175, h / 2, 0, MAT.alu);
    add(0.035, h, 0.03, w - 0.0175, h / 2, 0, MAT.alu);
    add(w, 0.035, 0.03, w / 2, 0.0175, 0, MAT.alu);
    add(w, 0.035, 0.03, w / 2, h - 0.0175, 0, MAT.alu);
    add(w, 0.025, 0.03, w / 2, h * 0.45, 0, MAT.alu);
    add(w - 0.07, h - 0.07, 0.006, w / 2, h / 2, 0, PANE);
    add(0.02, 0.14, 0.03, w - 0.06, h * 0.52, 0.025, MAT.blacksteel);
    ldoor('greenhouse', b, lg, { lx: hx + 0.01, ly: dy - 0.01, dir: [0, -1], w, sign: 1, z0: 0.13, z1: zd - 0.01 });
  }
  // the roof vent: a pane hinged at the ridge, opened by hand (a hatch for the game: 'Dachfenster öffnen')
  {
    // group origin on the ridge at the hinge, its X along the ridge (local x); the pane runs down the west slope (three −Z) in a sub-group
    const ang = Math.atan2(zr - ze, hy),
      vg = new THREE.Group(),
      sub = new THREE.Group(),
      a = (b.az * Math.PI) / 180,
      wv = vx1 - vx0,
      add = (bw, bh, bd, x, y, z, m) => {
        const me = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m);
        me.position.set(x, y, z);
        if (m === PANE) me.renderOrder = 2;
        sub.add(me);
      };
    sub.rotation.x = -ang;
    vg.add(sub);
    add(wv, 0.006, vs, wv / 2, 0.016, -vs / 2, PANE);
    add(wv, 0.02, 0.025, wv / 2, 0.016, -vs + 0.0125, MAT.alu);
    add(0.025, 0.02, vs, 0.0125, 0.016, -vs / 2, MAT.alu);
    add(0.025, 0.02, vs, wv - 0.0125, 0.016, -vs / 2, MAT.alu);
    add(0.02, 0.012, 0.12, wv / 2, 0.03, -vs + 0.07, MAT.blacksteel);
    vg.rotation.order = 'YXZ';
    vg.rotation.y = Math.PI / 2 - a;
    const h0 = worldOf(b, vx0, 0),
      inside = worldOf(b, (vx0 + vx1) / 2, 0.15);
    const d = flapDoor('ghvent', vg, {
      hx: h0[0],
      hy: h0[1],
      z: zr + 0.03,
      rot: 'x',
      open: 0.65,
      pos: inside,
      openBox: null,
      label: 'Dachfenster',
    });
    d.z = 0.14; // the action is offered to someone standing in the greenhouse
    d.r = 1.3;
  }
  lwalk(r, -hx + 0.12, hx + 0.05, -0.27, 0.27, 0.14, 'stone');
  lcol(r, -hx - 0.03, hx + 0.03, hy - 0.02, hy + 0.05, 0, 1.4, 'glass');
  lcol(r, -hx - 0.03, hx + 0.03, -hy - 0.05, -hy + 0.02, 0, 1.4, 'glass');
  lcol(r, -hx - 0.05, -hx + 0.02, -hy, hy, 0, 1.4, 'glass');
  lcol(r, hx - 0.02, hx + 0.05, -hy, -dy, 0, 1.4, 'glass');
  lcol(r, hx - 0.02, hx + 0.05, dy, hy, 0, 1.4, 'glass');
  lcol(r, -hx + 0.1, hx - 0.1, -hy + 0.06, -0.27, 0.12, 0.8, 'bed');
  lcol(r, -hx + 0.1, hx - 0.1, 0.27, hy - 0.06, 0.12, 0.8, 'bed');
  lcol(r, -hx, -hx + 0.32, -0.27, 0.27, 0.42, 0.76, 'shelf');
  // pick the ripe tomatoes (the green ones stay)
  const ghIn = (x, y, z) => {
    const a = (b.az * Math.PI) / 180,
      dx = x - b.c[0],
      dy = y - b.c[1];
    return (
      z < 2.5 &&
      Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < hx + 0.6 &&
      Math.abs(-dx * Math.cos(a) + dy * Math.sin(a)) < hy
    );
  };
  GACTS.push({
    key: 'tomaten',
    b,
    lx: 0.1,
    ly: -0.2,
    z: 0.9,
    r: 1.3,
    room: ghIn,
    label: st => (st.done ? null : 'Tomaten ernten'),
    run: st => {
      st.done = 1;
      KM.tomato.color.set(0x8aa646);
      st.think(
        'Reife Tomaten am Knick über dem Kelch abbrechen – mit Kelch halten sie länger. Die grünen reifen an der Pflanze nach. Eine Schüssel voll!'
      );
      st.dirty();
    },
  });
  // natur-haus1: the string of bulbs under the ridge, switched by the door
  GLAMPS.push({
    key: 'gewaechshaus',
    b,
    lx: 0,
    ly: 0,
    z: 1.86,
    mat: kette,
    glow: 2.6,
    dist: 3.4,
    inten: 3,
    color: 0xffd7a0,
    sw: [hx - 0.15, 0.3, 1.4],
    label: 'Lichterkette',
    room: ghIn,
    r: 1.2,
  });
  // pinch out the side shoots, so the plant puts its strength into the fruit
  GACTS.push({
    key: 'geizen',
    b,
    lx: 0.55,
    ly: -0.35,
    z: 1.1,
    r: 1.3,
    room: ghIn,
    label: st => (st.done ? null : 'Tomaten ausgeizen'),
    run: st => {
      st.done = 1;
      shootM.visible = false;
      st.think(
        'Die Geiztriebe in den Blattachseln mit zwei Fingern ausbrechen, solange sie klein sind – dann geht die Kraft in die Früchte statt in neue Triebe.'
      );
      st.dirty();
    },
  });
  // water the seedlings (the soil in the trays darkens) – feat/einrichtung: moved here from the wooden house
  GACTS.push({
    key: 'giessen',
    b,
    lx: -hx + 0.5,
    ly: 0.0,
    z: 0.6,
    r: 1.0,
    room: ghIn,
    label: st => (st.wet ? null : 'Setzlinge gießen'),
    run: st => {
      st.wet = 1;
      st.think(
        'Mit der feinen Brause gießen, nur auf die Erde, nicht auf die Blättchen – feucht, nicht nass. Sarah wird sich freuen.'
      );
      KM.traySoil.color.copy(MAT.soil.color).multiplyScalar(0.5);
      st.dirty();
    },
  });
  INSIDE.push({ b, hx, hy, ox: 0, oy: 0, z0: 0, z1: 2.1, name: 'Gewächshaus' });
  FOOT.push({ b, hx: hx + 0.05, hy: hy + 0.05, ox: 0, oy: 0 });
  paletteize(g, [shootM]);
}

const GHB = bldEnd(BLD.greenhouse);
// the roof vent moves with the greenhouse in the plan view (hatches are not moved by bldSet, only their action point)
if (GHB && window.DOORS.ghvent) GHB.root.attach(window.DOORS.ghvent.group);

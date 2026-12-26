// ---------- the garden of today: the small things on Falko's photos of 26.10.2026 (placed where the photos see them, ±1–2 m) ----------
// A brush pile in the meadow, the white plastic table with two chairs and the pink parasol on the lawn west of the washhouse, the rusty
// clothes-line pole; along the field path (Falko 30.10.: beside it, not on it) the board stack under a white tarpaulin on the garden side
// and the logs on the field side – two long ones, a pile of short ones further west. (The painted boards are the washhouse's front: garden/washhouse.js.) Plain materials
// of the kind the garden has (no new shader programs); colliders where one would bump into them.
import * as THREE from 'three';
import { rnd, rr, scene, V } from '../core/head.js';
import { plain, whenLoaded } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { B, beam, COL, cyl, phase, tagPh } from '../core/geo.js';
import { S0 } from './env.js';
import { STREAM } from './stream_geo.js';
import { GSEATS, rng } from './garten_kit.js';
import { FENCE_MAT } from './fences.js';
import { ortBei, ortVon, worldOf } from './site_base.js';
import { LAGE } from '../core/gartenrahmen.js';
import { krume, trittplatten } from './boden_alt.js'; // natur-aussen
import { canvasTex } from './hof_hubert.js'; // v25-blick
import { GRABEN, heuteAn, heuteAus } from './heute_reg.js'; // garten-bestand (V20t): each thing below its own group (HEUTE)
import { becken, flasche, gestell, glatt, lack, lampe, laterne, schale, schuessel, ton, topf } from './heute_moebel.js'; // v26-blick
import { BAUMJUNG } from './baum_jung.js'; // natur-baeume
phase(null);
// lage (22.12.2026): with ?lage=echt each thing of today goes with the building it stands beside on the photos (ORT: the motion of that
// building from the drawing to its real place; all null without the flag). Around the washhouse this alone does not do: it really stands 4 m
// nearer to the slab, 1.2 m off the greenhouse and 5.5 m off the bungalow – what stood between them has a place of its own there (bei: where
// in the garden's own frame, clear of the doors, the ways and the pavilion of the plan). What stands along the track and the brook is placed
// from them (S0.path, STREAM: the real ones then), counted from the gate: T0V, the way of the gate along the track
const ORT = {
    carport: ortBei('carport'),
    greenhouse: ortBei('greenhouse'),
    holzhaus: ortBei('holzhaus'),
  },
  bei = (alt, neu, da = LAGE.PHI) => (LAGE.an ? ortVon(alt, LAGE.nach(neu[0], neu[1]), da) : null),
  T0V = LAGE.an ? STREAM.TB - 26.1 : 0;
const white = plain({ color: 0xf1f1ec, roughness: 0.5 }),
  pink = plain({ color: 0xd98fa0, roughness: 0.8, side: THREE.DoubleSide }),
  twig = plain({ color: 0x5a4a3a, roughness: 0.9 }),
  charred = plain({ color: 0x2a2420, roughness: 1 });
// ---- the burnt-out fire place south-east of the caravan (7230, 7231: 2–3 m in front of both confirmed standpoints): charred boards and
// twigs criss-cross on a low dark patch of ash (the same random draws as the brush pile it was until 30.10.2026) ----
heuteAn('feuerstelle', 'Alte Feuerstelle', { art: 'platz', ort: ORT.carport }); // garten-bestand (V20t)
{
  const [x, y] = [-1.25, 10.0];
  cyl(x, y, 0, 0.06, 0.62, plain({ color: 0x2f2a25, roughness: 1 }), 12, 0.75, { col: false });
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI,
      L = rr(0.8, 1.6),
      cx = x + rr(-0.45, 0.45),
      cy = y + rr(-0.45, 0.45),
      z = rr(0.18, 0.6) * 0.3;
    beam(
      [cx - (Math.cos(a) * L) / 2, cy - (Math.sin(a) * L) / 2, z],
      [cx + (Math.cos(a) * L) / 2, cy + (Math.sin(a) * L) / 2, z + rr(-0.15, 0.2)],
      0.03,
      0.03,
      i % 2 ? twig : i % 3 ? charred : MAT.plank,
      { cast: true }
    );
  }
}
heuteAus(); // garten-bestand (V20t)
// ---- white plastic table, two chairs and the pink parasol ----
heuteAn('tisch', 'Tisch mit Stühlen und Schirm', { art: 'moebel', c: [9.3, 3.7], ort: bei([9.3, 3.7], [7.3, 6.5]) }); // garten-bestand (V20t)
{
  const [x, y] = [9.3, 3.7]; // in front of the washhouse's painted front, south-west of the bungalow (photos 7236, 7237)
  cyl(x, y, 0.7, 0.73, 0.55, white, 24);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    beam(
      [x + Math.cos(a) * 0.4, y + Math.sin(a) * 0.4, 0],
      [x + Math.cos(a) * 0.22, y + Math.sin(a) * 0.22, 0.7],
      0.04,
      0.04,
      white
    );
  }
  COL.push([x - 0.5, x + 0.5, y - 0.5, y + 0.5, 0, 0.73, 'table', null, null]);
  for (const [cx, cy, f] of [
    [x + 0.95, y + 0.2, 1],
    [x - 0.8, y - 0.55, -1],
  ]) {
    B(cx - 0.24, cx + 0.24, cy - 0.24, cy + 0.24, 0.42, 0.46, white);
    B(cx + f * 0.2, cx + f * 0.24, cy - 0.24, cy + 0.24, 0.46, 0.9, white, { col: false });
    for (const [dx, dy] of [
      [-0.2, -0.2],
      [0.2, -0.2],
      [-0.2, 0.2],
      [0.2, 0.2],
    ])
      B(cx + dx - 0.02, cx + dx + 0.02, cy + dy - 0.02, cy + dy + 0.02, 0, 0.42, white, { col: false });
  }
  // natur-korb: one can sit down at it, too
  for (const [key, cx, cy, yaw] of [
    ['tisch-ost', x + 0.95, y + 0.2, 262],
    ['tisch-west', x - 0.8, y - 0.55, 62],
  ])
    GSEATS.push({
      key,
      b: { c: [cx, cy], az: 0 },
      lx: 0,
      ly: 0,
      eye: 0.46 + 0.72,
      yaw,
      pitch: -12,
      kind: 'sit',
      label: 'An den Tisch setzen',
      at: [0, 0],
      r: 1.1,
    });
  // the parasol beside it, closed – south-west of the table (7227, 7236, 7237, 7244: right of the table seen from the west and from the north-east)
  const px = x - 0.35,
    py = y - 0.85;
  cyl(px, py, 0, 2.05, 0.02, MAT.steel, 8, undefined, { col: false });
  cyl(px, py, 1.0, 2.05, 0.03, pink, 12, 0.16, { col: false });
}
heuteAus(); // garten-bestand (V20t)
// ---- the old clothes-line pole, rusty steel with a crossbar, by the lawn west of the washhouse (photo 7239) ----
heuteAn('waesche', 'Wäschestange', { art: 'ding', c: [8.9, 0.2], ort: bei([8.9, 0.2], [6.6, -1.2]) }); // garten-bestand (V20t)
{
  const [x, y] = [8.9, 0.2],
    rust = plain({ color: 0x7a4a33, roughness: 0.85, metalness: 0.3 });
  cyl(x, y, 0, 2.25, 0.035, rust, 10);
  beam([x - 0.02, y, 2.2], [x + 0.75, y + 0.02, 2.2], 0.04, 0.04, rust);
  beam([x, y, 1.75], [x + 0.45, y + 0.01, 2.18], 0.03, 0.03, rust, { cast: false });
}
heuteAus(); // garten-bestand (V20t)
// ---- along the field path (site.js path: the OSM track past the garden, heading 117°): s along it from its west end, o across (+ field side)
const [PA, PB] = S0.path,
  PL = Math.hypot(PB[0] - PA[0], PB[1] - PA[1]),
  U = [(PB[0] - PA[0]) / PL, (PB[1] - PA[1]) / PL],
  N = [-U[1], U[0]];
const at = (s, o, z = 0) => [PA[0] + U[0] * s + N[0] * o, PA[1] + U[1] * s + N[1] * o, z];
// colliders along a member lying parallel to the path: one box per metre
function colAlong(s0, s1, o, half, z1, tag) {
  for (let s = s0; s < s1 - 1e-6; s += 1) {
    const [x0, y0] = at(s, o),
      [x1, y1] = at(Math.min(s + 1, s1), o);
    COL.push([
      Math.min(x0, x1) - half,
      Math.max(x0, x1) + half,
      Math.min(y0, y1) - half,
      Math.max(y0, y1) + half,
      0,
      z1,
      tag,
      null,
      null,
    ]);
  }
}
// ---- the board stack under a white tarpaulin on the garden side of the path, along it (photos 7186, 7187) ----
// v25-blick: the tarpaulin was a smooth white box one saw from every side of the garden. Now it is a cloth: it lies on the uppermost boards, sinks a little between
// them, falls in folds over the sides, its hem uneven, two gathered corners at each end; three cords hold it. Dust and algae where the rain runs, some leaves
// ort(along, across, up) → a point of the site; L long, w broad, h high
function planeUeber(ort, L, w, h) {
  const R = rng(7186),
    P0 = [0, 1, 2, 3, 4, 5].map(() => R() * 6.283),
    stoff = plain({
      roughness: 0.72,
      side: THREE.DoubleSide,
      map: canvasTex(512, 512, (q, W, H) => {
        q.fillStyle = '#d6d6cd';
        q.fillRect(0, 0, W, H);
        for (let i = 0; i < 240; i++) {
          const x = R() * W,
            y = R() * H,
            l = 20 + R() * 90,
            g = R() * 0.5 - 0.25 + (R() < 0.5 ? Math.PI / 2 : 0);
          for (const [d, c] of [
            [0, `rgba(120,122,112,${0.1 + R() * 0.16})`],
            [1.6, `rgba(252,252,248,${0.12 + R() * 0.2})`],
          ]) {
            q.strokeStyle = c;
            q.lineWidth = 0.8 + R() * 1.4;
            q.beginPath();
            q.moveTo(x + d, y + d);
            q.quadraticCurveTo(
              x + Math.cos(g) * l * 0.5 + 5,
              y + Math.sin(g) * l * 0.5 - 4,
              x + Math.cos(g) * l + d,
              y + Math.sin(g) * l + d
            );
            q.stroke();
          }
        }
        // (the picture runs across the stack: its hems above and below, the top in the middle)
        for (let i = 0; i < 150; i++) {
          const oben = R() < 0.5,
            l = 24 + R() * 90,
            y = oben ? 0 : H,
            v = q.createLinearGradient(0, y, 0, oben ? l : H - l);
          v.addColorStop(0, `rgba(${R() < 0.6 ? '96,104,62' : '104,90,68'},${0.1 + R() * 0.2})`);
          v.addColorStop(1, 'rgba(100,100,70,0)');
          q.fillStyle = v;
          q.fillRect(R() * W, oben ? 0 : H - l, 6 + R() * 40, l);
        }
        for (let i = 0; i < 26; i++) {
          q.save();
          q.translate(R() * W, H * (0.34 + R() * 0.32));
          q.rotate(R() * 6.283);
          q.fillStyle = ['#8a6a34', '#6f5a2e', '#a4823c', '#5d5630'][(R() * 4) | 0];
          q.beginPath();
          q.ellipse(0, 0, 3 + R() * 3, 1.6 + R() * 1.4, 0, 0, 6.283);
          q.fill();
          q.restore();
        }
      }),
    }),
    welle = (s, k) =>
      Math.sin(s * 5.1 + P0[k]) * 0.5 + Math.sin(s * 11.3 + P0[k + 1]) * 0.3 + Math.sin(s * 23.7 + P0[k + 2]) * 0.2,
    // a point of the cloth: t 0 … 1 from hem to hem across the stack, s along it; how far it stands off
    punkt = (s, t, ab = 0) => {
      const seite = t < 0.5 ? -1 : 1,
        q = Math.abs(t - 0.5) * 2, // 0 the middle of the top … 1 the hem
        kante = 0.46;
      if (q < kante) {
        const u = q / kante;
        return [
          s,
          seite * u * (w / 2),
          h + 0.012 - 0.022 * Math.sin(u * 9 + 1) ** 2 + 0.008 * welle(s, 0) - 0.05 * u ** 8 + ab,
        ];
      }
      const u = (q - kante) / (1 - kante),
        falte = 0.012 + 0.085 * u * (0.5 + 0.5 * welle(s * 1.9, seite < 0 ? 1 : 3)),
        saum = h * (0.7 + 0.05 * welle(s * 0.9, seite < 0 ? 2 : 0));
      return [s, seite * (w / 2 + falte + ab), h - 0.05 - u * saum];
    },
    netz = (n, m, f, m0 = stoff) => {
      const pos = [],
        uv = [],
        idx = [];
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const [p, u, v] = f(i / n, j / m),
            [x, y, z] = ort(...p);
          pos.push(x, z, -y);
          uv.push(u, v);
          if (i < n && j < m) {
            const a = i * (m + 1) + j;
            idx.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1);
          }
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const me = new THREE.Mesh(g, m0);
      me.castShadow = me.receiveShadow = true;
      scene.add(me);
    };
  netz(44, 26, (a, t) => [punkt((a - 0.5) * L, t), a * 2, t]);
  // the ends: the cloth folded down, gathered at both corners
  for (const e of [-1, 1])
    netz(30, 7, (a, t) => {
      const q = a * 2 - 1,
        ecke = Math.abs(q) ** 6,
        u = t;
      return [
        [
          e * (L / 2 + 0.008 + u * (0.045 + 0.04 * Math.sin(q * 13 + e) + 0.02 * Math.sin(q * 29)) + 0.05 * ecke * u),
          q * (w / 2 + 0.03 + 0.05 * u * ecke),
          h - 0.03 * (1 - ecke) - 0.05 * ecke - u * h * (0.66 + 0.035 * Math.sin(q * 7 + e * 2) - 0.08 * ecke),
        ],
        0.1 + a * 0.7,
        0.34 - t * 0.32,
      ];
    });
  // the cords
  const schnur = plain({ color: 0x4a5a6a, roughness: 0.8 });
  for (const s of [-1.22, 0.07, 1.27])
    for (let j = 0; j < 22; j++) {
      const a = punkt(s + 0.02 * Math.sin(j), j / 22, 0.008),
        b = punkt(s + 0.02 * Math.sin(j + 1), (j + 1) / 22, 0.008);
      beam(ort(...a), ort(...b), 0.012, 0.012, schnur, { cast: false });
    }
}
heuteAn('bretter', 'Bretterstapel unter Plane', { art: 'holz', az: (Math.atan2(U[0], U[1]) * 180) / Math.PI }); // garten-bestand (V20t)
{
  const s = 17.0 + T0V,
    o = LAGE.an ? -2.85 : -3.0, // (lage: the real verge is narrower, two trees stand behind the stack)
    L = 3.6,
    w = 1.25,
    h = 1.1;
  for (const ds of [-1.3, 0, 1.3])
    beam(at(s + ds, o - w / 2 - 0.05, 0.06), at(s + ds, o + w / 2 + 0.05, 0.06), 0.1, 0.12, MAT.kvh);
  beam(
    at(s - L / 2 + 0.1, o, 0.12 + (h - 0.2) / 2),
    at(s + L / 2 - 0.1, o, 0.12 + (h - 0.2) / 2),
    w - 0.1,
    h - 0.2,
    MAT.plank
  );
  planeUeber((ds, q, z) => at(s + ds, o + q, z), L, w, h);
  colAlong(s - L / 2, s + L / 2, o, w / 2 + 0.05, h, 'boards');
}
heuteAus(); // garten-bestand (V20t)
// ---- the logs on the field side of the path, along it (photos 7188, 7189): two long ones on cross pieces, a pile of short ones further west ----
{
  const s0 = 9.5 + T0V,
    L = 9.0;
  for (const ds of [1.2, L - 1.2])
    beam(at(s0 + ds, 2.7, 0.07), at(s0 + ds, 4.3, 0.07), 0.14, 0.14, MAT.kvh, { cast: false });
  for (const [o, d] of [
    [3.15, 0.62],
    [3.85, 0.55],
  ])
    beam(at(s0, o, 0.14 + d / 2), at(s0 + L, o, 0.14 + d / 2), d, d, MAT.logs, { bevel: d * 0.45, cast: true });
  colAlong(s0, s0 + L, 3.5, 0.75, 0.76, 'logs');
  // the short ones: three below, two on top, 4 m long
  const s1 = 2.0 + T0V,
    L2 = 4.0;
  for (const [o, z, d] of [
    [3.0, 0, 0.4],
    [3.42, 0, 0.38],
    [3.84, 0, 0.42],
    [3.21, 0.36, 0.36],
    [3.63, 0.36, 0.4],
  ])
    beam(at(s1 + rr(-0.15, 0.15), o, z + d / 2), at(s1 + L2 + rr(-0.15, 0.15), o, z + d / 2), d, d, MAT.logs, {
      bevel: d * 0.45,
      cast: true,
    });
  colAlong(s1, s1 + L2, 3.42, 0.65, 0.76, 'logs');
}
// ---- the slab terrace at the brook west of the gate (photos 7204–7207): grey concrete slabs on the garden side, the steps down to the
// water at its north-east corner (garden/stream.js), on its west side the green bench with a little table between its two seats, a
// terracotta pot, a white plastic chair at the bank, a lantern and two grave lights by the steps ----
// garten-bestand (V20t): the terrace with its bench, pot, chair and lantern is one thing (the grave lights stay by the steps)
heuteAn('terrasse', 'Plattenterrasse am Bach', {
  art: 'platz',
  az: (Math.atan2(STREAM.U[0], STREAM.U[1]) * 180) / Math.PI,
  c: STREAM.wpt(STREAM.TERR.t, STREAM.TERR.o),
});
{
  const T = STREAM.TERR,
    u = STREAM.U, // along the brook (east-south-east)
    n = [-STREAM.N[0], -STREAM.N[1]], // towards the brook
    tp = (dt, dn, z = 0) => {
      const [x, y] = STREAM.wpt(T.t + dt, T.o - dn);
      return [x, y, z];
    }; // dt along the brook, dn towards it, from the terrace's centre
  const box = (dt0, dt1, dn0, dn1, z0, z1, m, o = {}) =>
    beam(tp(dt0, (dn0 + dn1) / 2, (z0 + z1) / 2), tp(dt1, (dn0 + dn1) / 2, (z0 + z1) / 2), dn1 - dn0, z1 - z0, m, o);
  const colBox = (dt0, dt1, dn0, dn1, z1, tag) => {
    const P = [tp(dt0, dn0), tp(dt1, dn0), tp(dt0, dn1), tp(dt1, dn1)];
    COL.push([
      Math.min(...P.map(q => q[0])),
      Math.max(...P.map(q => q[0])),
      Math.min(...P.map(q => q[1])),
      Math.max(...P.map(q => q[1])),
      0,
      z1,
      tag,
      null,
      null,
    ]);
  };
  // 5 × 5 slabs of 44 cm, sunk to 2 cm above the lawn (v25-blick: worn, none quite level, earth and moss along their edges – in three plain greys they
  // shone out of the grass like a bathroom floor)
  {
    const L = [],
      s = u[0] * n[1] - u[1] * n[0] > 0 ? -1 : 1; // (which way round the brook's frame is)
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++)
        L.push({
          x: s * (-T.ht + i * 0.44 + 0.22),
          a: -T.ho + j * 0.44 + 0.22,
          w: 0.212,
          t: 0.212,
          z: 0.02 + 0.004 * Math.sin(i * 2.3 + j * 4.1),
          dick: 0.05,
          bild: (i * 7 + j * 3) % 5,
          um: (i + 2 * j) % 3 === 1,
        });
    const m = trittplatten(L, null, { bilder: 5, n: 16 }).platten,
      X = new THREE.Vector3(s * u[0], 0, -s * u[1]),
      Y = new THREE.Vector3(0, 1, 0),
      [x, y] = tp(0, 0);
    m.geometry.applyMatrix4(
      new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y)).setPosition(x, 0, -y)
    );
    m.castShadow = false;
    scene.add(m);
  }
  // (v26-blick) a shape of garden/heute_moebel.js on the terrace: its front (z) towards the brook, turned by d
  const stell = (g, m, dt, dn, z = 0, d = 0, cast = true) => {
    const me = new THREE.Mesh(g, m);
    me.position.copy(V(...tp(dt, dn, z)));
    me.rotation.y = Math.atan2(n[0], -n[1]) + d;
    me.castShadow = cast;
    me.receiveShadow = true;
    scene.add(tagPh(me));
    return me;
  };
  // the bench: two seats and the table between, along the terrace's west edge, backrest to the west; green paint (v26-blick: old paint on boards with worn edges,
  // each a hair out of line; the table's box is made of boards)
  const green = lack(0x4b7a4c, 1),
    KANTE = { bevel: 0.006 },
    bt = -T.ht - 0.38; // the bench's middle line
  for (const [d0, d1] of [
    [-0.95, -0.3],
    [0.3, 0.95],
  ]) {
    // (the boards run from arm to arm: along the terrace's edge)
    const latte = (a0, a1, z0, z1, k) => {
      const w = 0.004 * Math.sin(k * 5.3 + d0 * 9),
        l = 0.006 * Math.sin(k * 3.1 + d0 * 7);
      beam(
        tp((a0 + a1) / 2 + w, d0 - 0.012 + l, (z0 + z1) / 2),
        tp((a0 + a1) / 2 - w, d1 + 0.012 + l, (z0 + z1) / 2 + w * 0.5),
        a1 - a0,
        z1 - z0,
        green,
        {
          ...KANTE,
          u0: k * 0.13,
          v0: k * 0.37,
        }
      );
    };
    for (const k of [-1, 0, 1]) latte(bt + k * 0.13 - 0.056, bt + k * 0.13 + 0.056, 0.412, 0.438, k + 1); // seat slats
    for (const z of [0.6, 0.76]) latte(bt - 0.235, bt - 0.207, z - 0.055, z + 0.055, z * 10); // backrest boards
    for (const d of [d0 + 0.04, d1 - 0.04]) {
      box(bt - 0.2, bt + 0.2, d - 0.024, d + 0.024, 0.352, 0.41, green, { ...KANTE, v0: d }); // seat frame
      box(bt - 0.205, bt - 0.15, d - 0.024, d + 0.024, 0, 0.83, green, { cast: false, v0: d * 2 }); // back leg up into the backrest
      box(bt + 0.14, bt + 0.195, d - 0.024, d + 0.024, 0, 0.41, green, { cast: false, v0: d * 3 }); // front leg
    }
  }
  // the little table between the seats: a top of three boards over a box of upright ones
  {
    const g = lack(0x4f8150, 2);
    for (const [k, a0, a1] of [
      [0, -0.215, -0.075],
      [1, -0.07, 0.075],
      [2, 0.08, 0.225],
    ])
      beam(
        tp(bt + (a0 + a1) / 2, -0.29 + 0.004 * k, 0.62),
        tp(bt + (a0 + a1) / 2, 0.29 - 0.003 * k, 0.621 + 0.001 * k),
        a1 - a0,
        0.026,
        g,
        {
          ...KANTE,
          u0: k * 0.17,
          v0: k * 0.4,
        }
      );
    const brett = (dt, dn, b, quer, k) => {
      const q = new THREE.BoxGeometry(b, 0.506, 0.02),
        P = q.attributes.position,
        U = q.attributes.uv;
      for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) + P.getZ(i) + k * 0.13, P.getY(i) + k * 0.31);
      stell(q, g, dt, dn, 0.355 + 0.004 * Math.sin(k * 4), quer ? Math.PI / 2 : 0);
    };
    for (let k = 0; k < 4; k++)
      for (const s of [-1, 1]) brett(bt + 0.01 + s * 0.17, -0.18 + k * 0.12, 0.116, true, k + s * 5);
    for (let k = 0; k < 3; k++)
      for (const s of [-1, 1]) brett(bt - 0.1 + k * 0.11, s * 0.232, 0.106, false, k + 9 + s * 3);
  }
  colBox(bt - 0.26, bt + 0.24, -0.98, 0.98, 0.86, 'bench');
  GSEATS.push({
    key: 'bank-am-bach',
    b: { c: tp(0, 0), az: (Math.atan2(u[0], u[1]) * 180) / Math.PI },
    lx: bt + 0.02,
    ly: -0.62,
    eye: 0.43 + 0.72,
    yaw: 0,
    pitch: -8,
    kind: 'sit',
    label: 'Auf die Bank am Bach setzen',
    at: [bt + 0.3, -0.62],
    r: 1.3,
  });
  // terracotta pot with a green bottle at the bench's north end; the white plastic chair at the bank, facing the water
  {
    const [x, y] = tp(bt, T.ho + 0.15);
    // (v26-blick: with a rim, lime and moss on the clay, soil in it, the bottle pushed into the soil)
    stell(topf(0.17, 0.26, { k: 2 }), ton(), bt, T.ho + 0.15);
    stell(flasche(), glatt(), bt + 0.05, T.ho + 0.17, 0.19, 0.3).rotation.z = 0.12;
    COL.push([x - 0.2, x + 0.2, y - 0.2, y + 0.2, 0, 0.3, 'pot', null, null]);
  }
  {
    const ct = -0.95,
      cd = T.ho + 0.2;
    // (v26-blick: a shell of one piece on bent tube, a little askew, instead of two boxes on four sticks)
    stell(schale(), glatt(), ct, cd, 0, 0.16);
    stell(gestell(), ton(), ct, cd, 0, 0.16);
    colBox(ct - 0.25, ct + 0.25, cd - 0.32, cd + 0.22, 0.9, 'chair');
  }
  // the lantern (grey metal, glass panes) at the terrace's north-east corner and two grave lights by the steps
  {
    // (v26-blick: thin posts, a roof with a rim and a ring, a candle in it; the grave lights ribbed cups with a tin lid, one red, one white)
    const L = laterne();
    stell(L.metall, ton(), 0.35, T.ho - 0.12, 0.025, 0.3);
    stell(L.kerze, glatt(), 0.35, T.ho - 0.12, 0.025, 0.3, false);
    stell(
      L.glas,
      plain({ color: 0xd6dcd8, roughness: 0.1, transparent: true, opacity: 0.22 }),
      0.35,
      T.ho - 0.12,
      0.025,
      0.3,
      false
    );
    heuteAus(); // garten-bestand (V20t)
    for (const [dt, dn, rot] of [
      [0.2, T.ho + 0.3, 1],
      [1.25, T.ho + 0.35, 0],
    ]) {
      const [gx, gy] = tp(dt, dn);
      stell(lampe(rot), glatt(), dt, dn, STREAM.zAt(gx, gy) - 0.004, dt * 3, false).rotation.x = rot ? 0.05 : -0.04;
    }
  }
}

// ===================== round 3 (30.10.2026): what the photos of 26.10.2026 still showed (docs/plans/garten_fotos_abgleich.md) =====================
const rust = plain({ color: 0x7a4a33, roughness: 0.85, metalness: 0.3 });
// a member as a box between two site points (no collider)
const bar = (p, q, w, m, o = {}) => beam(p, q, w, w, m, Object.assign({ cast: false }, o));
// chain-link between two posts: a ribbon with the fence's wire mesh (garden/fences.js FENCE_MAT.mesh – no new program)
function meshRibbon(pts, z0, z1, topAbs = null) {
  const pos = [],
    uv = [],
    idx = [];
  let s = 0;
  pts.forEach((p, k) => {
    if (k) s += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]);
    const za = (p[2] ?? 0) + z0,
      zb = topAbs ?? (p[2] ?? 0) + z1;
    pos.push(p[0], za, -p[1], p[0], zb, -p[1]);
    uv.push(s / 0.2, za / 0.2, s / 0.2, zb / 0.2);
    if (k) {
      const a = (k - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const me = new THREE.Mesh(geo, FENCE_MAT.mesh);
  me.renderOrder = 1;
  me.receiveShadow = true;
  me.userData.noMerge = true;
  return me;
}
// a thin wall collider along a member (rotated box, as the fences of garden/fences.js)
function colLine(a, b, z1, tag, ph0, ph1) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  COL.push([
    -L / 2,
    L / 2,
    -0.05,
    0.05,
    0,
    z1,
    tag,
    ph0,
    ph1,
    { cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, c: Math.cos(ang), s: Math.sin(ang) },
  ]);
}
// ---- the fence along the field path (construction phase 0; photos 7176, 7187, 7197, 7198, 7200, 7213, 7214): chain-link 1.3 m high on
// concrete posts, on the path's side of the brook along the top of its bank, from the garden's north-west corner to the east boundary; at
// the slab over the culvert the double gate of rusty frames with chain-link, both leaves open into the garden over the banks (the drive of
// v16d:bridge passes between its posts); a short piece of chain-link across the brook west of the gate (7199, 7206) ----
phase(0, 1);
// garten-bestand (V20t): taken away, never moved; its footprint along the brook
heuteAn('zaun', 'Zaun und Tor am Feldweg', {
  art: 'zaun',
  fest: true,
  az: (Math.atan2(STREAM.U[0], STREAM.U[1]) * 180) / Math.PI,
});
{
  const ST = STREAM,
    oF = t => ST.cOff(t) - ST.WT - 0.08, // just outside the top of the bank, path side
    P = t => {
      const [x, y] = ST.wpt(t, oF(t));
      return [x, y, 0];
    },
    G = 1.5, // half width of the gate opening (the tractor is 2.28 m wide)
    // (lage: the garden's edges cross the brook there – the second crossing east of it stays free)
    t0 = LAGE.an ? 17.9 : 13.5,
    t1 = LAGE.an ? 44.1 : 38.2,
    H = 1.3;
  const greyPost = MAT.conc;
  for (const [ta, tb] of [
    [t0, ST.TB - G],
    [ST.TB + G, t1],
  ]) {
    const n = Math.max(1, Math.ceil((tb - ta) / 2.6)),
      pts = [];
    for (let i = 0; i <= n * 3; i++) pts.push(P(ta + ((tb - ta) * i) / (n * 3)));
    scene.add(tagPh(meshRibbon(pts, 0.05, H)));
    for (let i = 0; i <= n; i++) {
      const [x, y] = P(ta + ((tb - ta) * i) / n),
        end = i === 0 || i === n;
      B(x - 0.055, x + 0.055, y - 0.055, y + 0.055, 0, H + 0.25, greyPost, { col: false, cast: true });
      if (end && ((i === n && tb < ST.TB) || (i === 0 && ta > ST.TB))) {
        // a strut from the gate post down to the ground, on the fence's side (7197)
        const q = P(i === 0 ? ta + 1.1 : tb - 1.1);
        bar([x, y, 1.0], [q[0], q[1], 0.02], 0.04, rust);
      }
    }
    for (let i = 0; i < pts.length - 1; i += 3) {
      bar([pts[i][0], pts[i][1], H - 0.02], [pts[i + 3][0], pts[i + 3][1], H - 0.02], 0.008, rust);
      bar([pts[i][0], pts[i][1], 0.08], [pts[i + 3][0], pts[i + 3][1], 0.08], 0.008, rust);
      colLine(pts[i], pts[i + 3], H, 'zaun0', 0, 1);
    }
  }
  // the two gate leaves: frames of rusty tube with chain-link, hinged at the posts, folded back open against the fence on the path's side
  // (the tractor with the trailer drives through: test v16d:bridge)
  for (const sgn of [-1, 1]) {
    const tp = ST.TB + sgn * G,
      [h0, h1] = P(tp),
      off = [-ST.N[0] * 0.12, -ST.N[1] * 0.12], // 12 cm in front of the fence, path side
      hx = h0 + off[0],
      hy = h1 + off[1],
      d = [ST.U[0] * sgn, ST.U[1] * sgn], // away from the gate's middle, along the fence
      Lw = G - 0.05,
      e = [hx + d[0] * Lw, hy + d[1] * Lw];
    for (const z of [0.12, H - 0.04]) bar([hx, hy, z], [e[0], e[1], z], 0.04, rust);
    bar([hx, hy, 0.12], [hx, hy, H - 0.04], 0.04, rust);
    bar([e[0], e[1], 0.12], [e[0], e[1], H - 0.04], 0.04, rust);
    bar([hx, hy, 0.14], [e[0], e[1], H - 0.06], 0.025, rust); // the diagonal brace
    const rib = meshRibbon(
      [
        [hx + d[0] * 0.03, hy + d[1] * 0.03, 0],
        [e[0] - d[0] * 0.03, e[1] - d[1] * 0.03, 0],
      ],
      0.14,
      H - 0.06
    );
    scene.add(tagPh(rib));
    colLine([hx, hy], e, H, 'zaun0', 0, 1);
  }
  // chain-link across the brook, 2.6 m west of the gate's middle: two rusty posts in the banks, the mesh down to the water
  {
    const t = ST.TB - 2.6,
      c = ST.cOff(t),
      pa = ST.wpt(t, c - 1.15),
      pb = ST.wpt(t, c + 1.15),
      za = ST.zAt(pa[0], pa[1]),
      zb = ST.zAt(pb[0], pb[1]),
      zm = ST.WZ - 0.05,
      pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = -1.15 + (2.3 * i) / 8,
        [x, y] = ST.wpt(t, c + a);
      pts.push([x, y, Math.max(zm, ST.zAt(x, y))]);
    }
    const rib = meshRibbon(pts, 0.0, 1.0, Math.max(za, zb) + 0.7); // from the ground in the ditch up to a level top
    scene.add(tagPh(rib));
    for (const [p, z] of [
      [pa, za],
      [pb, zb],
    ])
      bar([p[0], p[1], z - 0.2], [p[0], p[1], Math.max(za, zb) + 0.75], 0.045, rust);
    bar([pa[0], pa[1], Math.max(za, zb) + 0.7], [pb[0], pb[1], Math.max(za, zb) + 0.7], 0.03, rust);
  }
}
heuteAus(); // garten-bestand (V20t)
phase(null);
// ---- the green potting table at the brook (7199, 7206): a green metal stand with a white sink, pots and bowls on the top, a shelf below;
// on the garden-side top of the bank between the slab terrace and the gate, its back to the brook ----
heuteAn('pflanztisch', 'Pflanztisch', { art: 'moebel', az: (Math.atan2(STREAM.U[0], STREAM.U[1]) * 180) / Math.PI }); // garten-bestand (V20t)
{
  const t = STREAM.TB - 2.5,
    o = STREAM.cOff(t) + STREAM.WT + 0.6,
    [x, y] = STREAM.wpt(t, o),
    b = { c: [x, y], az: (Math.atan2(STREAM.U[0], STREAM.U[1]) * 180) / Math.PI }, // local x along the brook, y towards it
    W2 = (lx, ly) => worldOf(b, lx, ly),
    box = (lx0, lx1, ly0, ly1, z0, z1, m) => {
      const p = W2((lx0 + lx1) / 2, (ly0 + ly1) / 2);
      beam(
        [p[0] - (b.u[0] * (lx1 - lx0)) / 2, p[1] - (b.u[1] * (lx1 - lx0)) / 2, (z0 + z1) / 2],
        [p[0] + (b.u[0] * (lx1 - lx0)) / 2, p[1] + (b.u[1] * (lx1 - lx0)) / 2, (z0 + z1) / 2],
        ly1 - ly0,
        z1 - z0,
        m,
        { cast: z1 - z0 > 0.05 }
      );
    };
  b.u = STREAM.U;
  // (v26-blick: seen from the gate it was a flash of plain green with orange tumblers on it. Old paint with rust coming through, plates of sheet metal instead of planks
  // four centimetres thick, a basin one can look into, clay pots with rims and soil: garden/heute_moebel.js)
  const gruen = lack(0x4b7a4c, 3, 1),
    stell = (g, m, lx, ly, z, d = 0) => {
      const [px, py] = W2(lx, ly),
        me = new THREE.Mesh(g, m);
      me.position.copy(V(px, py, z));
      me.rotation.y = Math.atan2(STREAM.U[1], STREAM.U[0]) + d; // (its x along the brook)
      me.castShadow = me.receiveShadow = true;
      scene.add(tagPh(me));
      return me;
    };
  for (const lx of [-0.47, 0.47])
    for (const ly of [-0.22, 0.22]) box(lx - 0.016, lx + 0.016, ly - 0.016, ly + 0.016, 0, 0.88, gruen);
  box(-0.52, 0.52, -0.27, 0.27, 0.882, 0.9, gruen); // the top …
  for (const ly of [-0.262, 0.262]) box(-0.52, 0.52, ly - 0.008, ly + 0.008, 0.84, 0.884, gruen); // … its edge bent down
  box(-0.5, 0.5, -0.25, 0.25, 0.312, 0.326, gruen); // the shelf
  box(-0.52, 0.52, 0.258, 0.27, 0.9, 1.1, gruen); // the upstand at the back (towards the brook)
  stell(becken(0.38, 0.36, 0.1), glatt(), 0.07, 0, 0.9); // the white sink set into the top
  // pots, a blue bowl, a stack of small pots on the shelf
  for (const [lx, ly, h, r, z, erde] of [
    [-0.37, -0.09, 0.15, 0.085, 0.9, 1],
    [-0.24, 0.14, 0.11, 0.062, 0.9, 1],
    [-0.3, 0.0, 0.2, 0.105, 0.326, 0],
    [0.24, 0.06, 0.16, 0.085, 0.326, 0],
    [0.25, 0.058, 0.15, 0.079, 0.356, 0],
    [0.243, 0.066, 0.14, 0.073, 0.386, 0],
    [0.02, -0.08, 0.1, 0.055, 0.326, 0],
  ])
    stell(topf(r, h, { erde, k: lx * 10 + ly * 7 }), ton(), lx, ly, z, lx * 9).rotation.z =
      z > 0.35 && z < 0.9 ? 0.03 : 0;
  stell(schuessel(0.11, 0.07), glatt(), 0.4, -0.05, 0.9);
  const c4 = [W2(-0.55, -0.3), W2(0.55, -0.3), W2(-0.55, 0.3), W2(0.55, 0.3)];
  COL.push([
    Math.min(...c4.map(q => q[0])),
    Math.max(...c4.map(q => q[0])),
    Math.min(...c4.map(q => q[1])),
    Math.max(...c4.map(q => q[1])),
    0,
    1.1,
    'table',
    null,
    null,
  ]);
}
heuteAus(); // garten-bestand (V20t)
// ---- the white garden bench north-west of the greenhouse, facing west over the lawn (7237, 7240, 7243, 7244): slats, backrest, armrests;
// one can sit on it ----
heuteAn('bank', 'Weiße Bank', {
  art: 'moebel',
  az: 16,
  c: [9.6, -1.1],
  ort: bei([9.6, -1.1], [7.98, -0.35], ORT.greenhouse?.da),
}); // garten-bestand (V20t)
{
  const b = { c: [9.6, -1.1], az: 16 }, // local x along the bench, y to the west (its front)
    W2 = (lx, ly) => worldOf(b, lx, ly),
    seg = (lx0, lx1, ly, z, w, h) => {
      const p = W2(lx0, ly),
        q = W2(lx1, ly);
      beam([p[0], p[1], z], [q[0], q[1], z], w, h, weiss, { cast: true, bevel: 0.005, u0: z * 3 + ly, v0: ly * 7 + z });
    },
    weiss = lack(0xe0e0d4, 5); // v26-blick: old white paint
  for (let k = 0; k < 4; k++) seg(-0.72, 0.72, 0.02 + k * 0.11, 0.44, 0.09, 0.025); // seat slats
  for (const z of [0.6, 0.72, 0.84]) seg(-0.72, 0.72, -0.17, z, 0.025, 0.08); // backrest boards (east side)
  for (const lx of [-0.7, 0.7]) {
    seg(lx - 0.025, lx + 0.025, 0.3, 0.21, 0.05, 0.42); // front leg
    seg(lx - 0.025, lx + 0.025, -0.15, 0.45, 0.05, 0.9); // back leg up into the backrest
    seg(lx - 0.025, lx + 0.025, 0.07, 0.65, 0.5, 0.04); // armrest
  }
  const c4 = [W2(-0.78, -0.22), W2(0.78, -0.22), W2(-0.78, 0.36), W2(0.78, 0.36)];
  COL.push([
    Math.min(...c4.map(q => q[0])),
    Math.max(...c4.map(q => q[0])),
    Math.min(...c4.map(q => q[1])),
    Math.max(...c4.map(q => q[1])),
    0,
    0.45,
    'bench',
    null,
    null,
  ]);
  GSEATS.push({
    key: 'weisse-bank',
    b,
    lx: -0.3,
    ly: 0.1,
    eye: 0.44 + 0.72,
    yaw: -90,
    pitch: -6,
    kind: 'sit',
    label: 'Auf die weiße Bank setzen',
    at: [-0.3, 0.75],
    r: 1.2,
  });
}
heuteAus(); // garten-bestand (V20t)
// ---- a round white water tank with a black lid between the bench and the greenhouse (7240, 7242, 7243) ----
heuteAn('tank', 'Wassertank', { art: 'ding', c: [9.85, -2.4], ort: bei([9.85, -2.4], [8.15, 0.82]) }); // garten-bestand (V20t)
{
  const [x, y] = [9.85, -2.4];
  cyl(x, y, 0, 0.42, 0.32, white, 18, 0.3, { col: false });
  cyl(x, y, 0.42, 0.45, 0.17, plain({ color: 0x1e1f1d, roughness: 0.6 }), 14, undefined, { col: false, cast: false });
  COL.push([x - 0.33, x + 0.33, y - 0.33, y + 0.33, 0, 0.45, 'tank', null, null]);
}
heuteAus(); // garten-bestand (V20t)
// ---- the white plastic lounge chair south of the greenhouse (7243, 7244) ----
// (lage: greenhouse and hut really stand 60 cm closer together, the hut's ladder and door between them – the chair then west of the hut)
heuteAn('liegestuhl', 'Liegestuhl', {
  art: 'moebel',
  az: 290,
  c: [8.35, -5.65],
  ort: bei([8.35, -5.65], [5.95, -2.5]),
}); // garten-bestand (V20t)
{
  const b = { c: [8.35, -5.65], az: 290 },
    W2 = (lx, ly) => worldOf(b, lx, ly),
    seg = (lx0, lx1, ly, z0, z1, w) => {
      const p = W2(lx0, ly),
        q = W2(lx1, ly);
      beam([p[0], p[1], z0], [q[0], q[1], z1], w, 0.03, white, { cast: true });
    };
  for (const ly of [-0.22, -0.07, 0.07, 0.22]) seg(-0.3, 0.25, ly, 0.38, 0.4, 0.13); // the seat
  for (const ly of [-0.22, -0.07, 0.07, 0.22]) seg(-0.32, -0.45, ly, 0.42, 0.85, 0.13); // the backrest, leaning back
  for (const ly of [-0.27, 0.27]) {
    seg(0.22, 0.22, ly, 0.0, 0.38, 0.05);
    seg(-0.28, -0.28, ly, 0.0, 0.38, 0.05);
    seg(-0.3, 0.2, ly, 0.6, 0.58, 0.05);
  }
  const p = W2(0, 0);
  COL.push([p[0] - 0.35, p[0] + 0.35, p[1] - 0.35, p[1] + 0.35, 0, 0.6, 'chair', null, null]);
}
heuteAus(); // garten-bestand (V20t)
// ---- the young trees Falko planted in the meadow west of the hut, each in a dug patch (7248–7259): a small tree with red-orange autumn
// leaves (7254–7258), one with dark berries (7248, 7249), a young apple tree (7250); two more patches dug for planting (7251–7253); one with
// yellow leaves north of the bungalow (7212–7214). Own
// random numbers (rng), no colliders (thin stems; a vehicle would bend them) ----
// natur-baeume (23.12.2026): real young trees – fine twigs with hundreds of small leaves –, earth in clods and crumbs that runs out into the grass, holes
// one can look into and what came out of them in a heap (garden/baum_jung.js; before: four spokes with single leaves as large as a hand, a disc)
{
  const bark = plain({ color: 0x6b5a4a, roughness: 0.9 }),
    soil = plain({ color: 0xffffff, roughness: 1, map: krume(), vertexColors: true }), // (the picture: natur-aussen)
    laub = plain({ color: 0xffffff, roughness: 0.75, vertexColors: true, side: THREE.DoubleSide }),
    berry = plain({ color: 0x24161c, roughness: 0.4 }),
    LAUB = [];
  soil.name = 'erde_jung'; // (under snow it is white like the lawn round it: wetter/wx_boden.js)
  const stelle = (g, m, x, y, wirft) => {
    const me = new THREE.Mesh(g, m);
    me.position.set(x, 0, -y);
    me.castShadow = wirft;
    me.receiveShadow = true;
    scene.add(tagPh(me));
    return me;
  };
  // garten-bestand (V20t): what each is called in the garden mode's library
  const JUNG_NAME = {
    red: 'Junger Baum mit rotem Laub',
    berry: 'Junger Strauch mit Beeren',
    apple: 'Junger Apfelbaum',
    yellow: 'Junger Baum mit gelbem Laub',
  };
  for (const [x, y, h, kind] of [
    [-0.3, -10.9, 1.9, 'red'],
    [-4.0, -7.2, 1.5, 'berry'],
    [-4.4, -9.6, 2.0, 'apple'],
    [9.1, 19.9, 1.7, 'yellow'], // north of the bungalow, by the east fence (7212–7214)
  ]) {
    // garten-bestand (V20t): each young tree a thing of its own
    // (lage: the three in the meadow with the hut they stand west of; the one by the east fence between it and the brook's bank)
    heuteAn('jung-' + kind, JUNG_NAME[kind], {
      art: 'jung',
      c: [x, y],
      ort: kind === 'yellow' ? bei([x, y], [9.9, 17.8]) : ORT.holzhaus,
    });
    const B = BAUMJUNG.baum(kind, h);
    stelle(BAUMJUNG.erde(0.45, { saat: kind.length }), soil, x, y, false);
    stelle(B.holz, bark, x, y, true);
    if (B.beeren) stelle(B.beeren, berry, x, y, false);
    // (the leaves stay a net of their own: the season draws a share of them)
    const l = stelle(B.laub, laub, x, y, true);
    l.userData.noMerge = true;
    LAUB.push(l);
    heuteAus(); // garten-bestand (V20t)
  }
  heuteAn('pflanzloecher', 'Zwei Pflanzlöcher', { art: 'jung', ort: ORT.holzhaus }); // garten-bestand (V20t)
  // (V48: each a net of its own, so that it can go where something is laid over it: gbau/gb_3d.js says so)
  for (const [g, x, y, r] of [
    [BAUMJUNG.erde(0.42, { loch: true, saat: 7 }), -5.4, -9.3, 0.5],
    [BAUMJUNG.erde(0.4, { loch: true, saat: 9 }), -5.0, -10.5, 0.5],
    [BAUMJUNG.haufen(0.22), -5.19, -9.92, 0.35],
  ]) {
    const m = stelle(g, soil, x, y, false);
    m.userData.noMerge = true;
    GRABEN.L.push({ m, r });
  }
  heuteAus(); // garten-bestand (V20t)
  // no blade grows up through the dug earth (a draft that moves one leaves its place bare: it was dug there)
  whenLoaded(() => {
    if (!window.GRASS || !GRASS.bare) return;
    // v25-blick: at the garden's real place the patches went along with the wooden house – the bare ground did not, and grass and daisies stood in the earth
    const an = (O, x, y) => (O ? O.f(x, y) : [x, y]),
      kreis = (O, x, y, r = 0.5) =>
        Array.from({ length: 12 }, (_, i) =>
          an(O, x + r * Math.cos((i * Math.PI) / 6), y + r * Math.sin((i * Math.PI) / 6))
        ),
      H = ORT.holzhaus,
      G = bei([9.1, 19.9], [9.9, 17.8]);
    GRASS.bare('heute:jung', {
      // (the rect that holds them all: hx north, hy east)
      c: an(H, -2.85, -9.1),
      az: H ? -H.da : 0,
      hx: 2.5,
      hy: 3.2,
      PP: [
        kreis(H, -0.3, -10.9),
        kreis(H, -4.0, -7.2),
        kreis(H, -4.4, -9.6),
        kreis(H, -5.4, -9.3),
        kreis(H, -5.0, -10.5),
        kreis(H, -5.19, -9.92, 0.24),
      ],
    });
    GRASS.bare('heute:jung-yellow', { c: an(G, 9.1, 19.9), az: 0, hx: 0.6, hy: 0.6, P: kreis(G, 9.1, 19.9) });
  });
  // bare in winter, like the garden's other trees (garden/laub_jahr.js calls this whenever it applies a day)
  whenLoaded(() => {
    const LJ = window.LAUBJAHR;
    if (!LJ || !LJ.folge) return;
    LJ.folge(doy => {
      const k = BAUMJUNG.anteil(doy);
      let neu = false;
      for (const l of LAUB) {
        const n = k >= 1 ? Infinity : Math.round((l.geometry.index.count / 12) * k) * 12;
        if (l.geometry.drawRange.count === n) continue;
        l.geometry.setDrawRange(0, n);
        l.visible = n > 0;
        neu = true;
      }
      return neu;
    });
  });
}
// ---- phase 0: round concrete stepping stones in the lawn from the slab at the gate southwards (7197, 7201) – where the plan has its gravel
// path ----
phase(0, 1);
heuteAn('trittsteine', 'Trittsteine vom Tor', { art: 'weg', fest: true }); // garten-bestand (V20t): taken away, never moved
{
  const stone = plain({ color: 0x6f6e66, roughness: 0.95 }),
    [a, b] = [STREAM.bridgeGardenEnd, LAGE.an ? LAGE.nach(2.2, 17.5) : [2.35, 21.9]],
    L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i < 7; i++) {
    const f = (0.45 + i * 0.62) / L,
      x = a[0] + (b[0] - a[0]) * f + Math.sin(i * 2.1) * 0.06,
      y = a[1] + (b[1] - a[1]) * f;
    cyl(x, y, -0.02, 0.012, 0.21 + 0.03 * Math.sin(i * 1.7), stone, 9, undefined, { col: false, cast: false });
  }
}
heuteAus(); // garten-bestand (V20t)
phase(null);

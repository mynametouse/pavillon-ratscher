// ===================== lage (22.12.2026): Ronald's buildings at their real place, and the second crossing over the brook (RONALD) =====================
// Only with ?lage=echt (core/gartenrahmen.js); without it this module builds nothing and RONALD is null. The outlines are the official ones, what the
// roofs look like is from the aerial photo of 2024, both in garden/nachbarn_echt.js. Built here:
//   – the long barn on the meadow's east side (28 × 6 m): rendered plinth, weathered boards, red-brown tiles, a grey part on its east slope;
//   – in the middle of the meadow the pale yellow roof on posts – the goats' shelter, round it the ground is trodden bare – and north of it the grey
//     shed and the white roof beside it (straw, open to the north);
//   – K2, the second crossing over the brook 13 m east of Falko's gate: filled up to the meadow, a pipe below, two wheel tracks.
// The pasture's fence and gate, hay, rack and trough: npc/npc.js (PAD). Heights, walls and doors are estimated – neither source shows them.
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { LAGE } from '../core/gartenrahmen.js';
import { plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { STREAM } from './stream_geo.js';
import { NACHBARN } from './nachbarn_echt.js';
import {
  canvasTex,
  colTurned,
  colWall,
  decal,
  endWall,
  FLAT,
  frame,
  hausNB,
  HOF,
  inPolyXY,
  lbox,
  LOGEND,
  monoRoof,
} from './hof_hubert.js';

export const RONALD = LAGE.an ? build() : null;
window.RONALD = RONALD;

function build() {
  const D = NACHBARN.RONALD;
  // ---- sheets of a roof: ribs every 17 cm, light enough to take a tint ----
  const rib = canvasTex(96, 16, (q, w, h) => {
    q.fillStyle = '#ffffff';
    q.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const g = q.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
      g.addColorStop(0, 'rgba(60,60,60,0.32)');
      g.addColorStop(0.35, 'rgba(120,120,120,0.05)');
      g.addColorStop(0.7, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(60,60,60,0.22)');
      q.fillStyle = g;
      q.fillRect(i * 16, 0, 16, h);
    }
  });
  const sheet = color => plain({ color, map: rib, roughness: 0.55, metalness: 0.1 });
  const YELLOW = sheet(0xeadfb0),
    WHITE = sheet(0xf0efe9),
    PALE = sheet(0xb9c0bb),
    STRAW = plain({ color: 0xc2a45c, roughness: 1 });
  // one slope of a gable roof over the box x −dx/2 … dx/2 (ridge along y): side s, from y0 to y1
  function slope(g, dx, s, y0, y1, he, hr, m, ov = 0.4) {
    const ang = Math.atan2(hr, dx / 2),
      sl = (dx / 2 + ov) / Math.cos(ang),
      geo = new THREE.BoxGeometry(sl, 0.06, y1 - y0),
      p = geo.attributes.position,
      uv = geo.attributes.uv,
      nn = geo.attributes.normal;
    for (let k = 0; k < p.count; k++) {
      const flat = Math.abs(nn.getY(k)) > 0.5;
      uv.setXY(k, flat ? p.getZ(k) : p.getX(k), flat ? p.getX(k) * s : p.getY(k));
    }
    const me = new THREE.Mesh(geo, m);
    me.position.set(s * (dx / 4 + ov / 2), he + (dx / 4 - ov / 2) * Math.tan(ang) + 0.05, -(y0 + y1) / 2);
    me.rotation.z = -s * ang;
    me.castShadow = me.receiveShadow = true;
    g.add(me);
  }
  const gable = (dx, he, hr) => [
    [-dx / 2, 0],
    [dx / 2, 0],
    [dx / 2, he],
    [0, he + hr],
    [-dx / 2, he],
  ];
  // v27-nachbarn: each of his buildings is a thing that can be put right (garden/hof_hubert.js hausNB; its place in SITE.neigh: behind Hubert's)
  const nb0 = NACHBARN.HUBERT.sheds.length + NACHBARN.HUBERT.long.length;
  // ================= the long barn: local x across (front, +x: to the meadow), y along (+y: south) =================
  hausNB('scheune', 'Ronalds lange Scheune', [nb0], () => {
    const { p, eave: he, rise: hr, grey } = D.barn;
    let ux = p[1][0] - p[0][0],
      uy = p[1][1] - p[0][1];
    const w = Math.hypot(ux, uy),
      L = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]),
      c = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2],
      t = 0.22,
      hp = 0.95;
    ux /= w;
    uy /= w;
    const g = frame(c[0], c[1], ux, uy);
    lbox(g, w - 0.06, L - 0.06, 1.3, MAT.conc, 0, 0, -0.63, { cast: false, grain: 'y' }); // footing (its north end stands by the brook)
    for (const s of [-1, 1]) {
      lbox(g, t + 0.06, L, hp, MAT.wall, s * (w / 2 - t / 2), 0, hp / 2, { grain: 'z' });
      lbox(g, t, L, he - hp, MAT.weather, s * (w / 2 - t / 2 - 0.02), 0, (he + hp) / 2, { grain: 'z' });
      endWall(g, gable(w, he, hr), s * (L / 2 - t / 2), t, MAT.weather);
      lbox(g, w, 0.06, hp, MAT.wall, 0, s * (L / 2 + 0.02), hp / 2, { grain: 'z' });
    }
    slope(g, w, 1, -L / 2 - 0.35, L / 2 + 0.35, he, hr, MAT.roofRed);
    slope(g, w, -1, -L / 2 - 0.35, -L / 2 + grey, he, hr, MAT.fibre);
    slope(g, w, -1, -L / 2 + grey, L / 2 + 0.35, he, hr, MAT.roofRed);
    lbox(g, 0.26, L + 0.7, 0.09, MAT.roofRed, 0, 0, he + hr + 0.07, { grain: 'y' });
    const X = w / 2 + 0.03;
    const door = (s, y, dw, dh) => {
      lbox(g, 0.06, dw, dh, MAT.barnDoor, s * X, y, dh / 2 + 0.04, { grain: 'z' });
      lbox(g, 0.05, dw + 0.5, 0.09, MAT.black, s * (X + 0.02), y + 0.15, dh + 0.12, { grain: 'y', cast: false }); // the rail it slides on
    };
    const window_ = (s, y) => {
      lbox(g, 0.04, 0.95, 0.6, MAT.black, s * X, y, 1.75, { cast: false });
      for (const k of [-0.32, 0.32])
        lbox(g, 0.06, 1.1, 0.06, MAT.kvh, s * (X + 0.01), y, 1.75 + k, { grain: 'y', cast: false });
      for (const k of [-0.5, 0, 0.5])
        lbox(g, 0.06, 0.05, 0.66, MAT.kvh, s * (X + 0.01), y + k, 1.75, { grain: 'z', cast: false });
    };
    door(1, -8.6, 2.8, 2.25);
    door(1, 0.8, 3.2, 2.3);
    door(1, 9.6, 2.4, 2.2);
    for (const y of [-12.2, -4.9, 4.9, 12.4]) window_(1, y);
    door(-1, -6.5, 2.8, 2.25);
    door(-1, 7.5, 2.8, 2.25);
    for (const y of [-11.6, 0.5, 12.2]) window_(-1, y);
    // the gate in the north gable, to the track
    lbox(g, 3.0, 0.06, 2.45, MAT.barnDoor, 0, -L / 2 - 0.07, 1.265, { grain: 'z' });
    for (const s of [-1, 1]) lbox(g, 0.12, 0.08, 2.6, MAT.kvh, s * 1.56, -L / 2 - 0.07, 1.32, { grain: 'z' });
    lbox(g, 3.3, 0.08, 0.14, MAT.kvh, 0, -L / 2 - 0.07, 2.59, { grain: 'x' });
    // split wood under the west eaves
    const sw = lbox(g, 0.4, 3.0, 1.3, MAT.logs, w / 2 + 0.28, 5.0 + 1.9, 0.65);
    sw.material = [LOGEND, LOGEND, MAT.logs, MAT.logs, MAT.logs, MAT.logs];
    const box = (x0, x1, y0, y1, z0, z1, tag) => colTurned(c[0], c[1], ux, uy, x0, x1, y0, y1, z0, z1, tag);
    box(-w / 2 - 0.05, w / 2 + 0.05, -L / 2 - 0.08, L / 2 + 0.05, -1.2, he, 'wall');
    box(-w / 4, w / 4, -L / 2, L / 2, he, he + hr * 0.8, 'roof');
    box(w / 2 + 0.05, w / 2 + 0.5, 5.4, 8.4, 0, 1.3, 'wood');
  });
  // ================= the roofs on the meadow: the frame a, b =================
  const posts = [];
  const { O, W } = D,
    e = [W(1, 0)[0] - O[0], W(1, 0)[1] - O[1]],
    abox = (a0, a1, b0, b1, z0, z1, tag) => colTurned(O[0], O[1], e[0], e[1], a0, a1, b0, b1, z0, z1, tag);
  hausNB('ziegendach', 'Ziegendach', [nb0 + 1], () => {
    // ---- the pale yellow roof: posts, open to the west and south, a slatted wall to the north, half a wall to the east ----
    const G = frame(O[0], O[1], e[0], e[1]),
      C = D.canopy,
      da = C.a1 - C.a0,
      db = C.b1 - C.b0,
      hw = C.h + C.rise * 0.5,
      hE = C.h - C.rise * 0.5,
      hAt = a => hE + ((C.a1 - a) / da) * (hw - hE);
    for (const a of [C.a0 + 0.1, 0, C.a1 - 0.1])
      for (const b of a === 0 ? [C.b0 + 0.1, C.b1 - 0.1] : [C.b0 + 0.1, a < 0 ? D.post : 0, C.b1 - 0.1]) {
        lbox(G, 0.16, 0.16, hAt(a) - 0.1, MAT.kvh, a, b, (hAt(a) - 0.1) / 2, { grain: 'z' });
        abox(a - 0.1, a + 0.1, b - 0.1, b + 0.1, 0, hAt(a), 'post');
        posts.push([a, b]);
      }
    for (const a of [C.a0 + 0.1, 0, C.a1 - 0.1])
      lbox(G, 0.14, db + 0.3, 0.2, MAT.kvh, a, 0, hAt(a) - 0.16, { grain: 'y' });
    // the roof falls to the east: monoRoof's front is +x, so its frame looks west
    monoRoof(frame(O[0], O[1], -e[0], -e[1]), da, db, hw, hE, YELLOW, 0.35, 0.3, 0.3);
    for (let z = 0.12; z < hE - 0.25; z += 0.17)
      lbox(G, da - 0.1, 0.03, 0.13, MAT.weather, 0, C.b1 - 0.02, z + 0.06, { grain: 'x', cast: z < 0.3 });
    for (let z = 0.12; z < 1.3; z += 0.17)
      lbox(G, 0.03, db - 0.1, 0.13, MAT.weather, C.a1 - 0.02, 0, z + 0.06, { grain: 'y', cast: z < 0.3 });
    abox(C.a0, C.a1, C.b1 - 0.1, C.b1 + 0.08, 0, hE, 'wall');
    abox(C.a1 - 0.1, C.a1 + 0.08, C.b0, C.b1, 0, 1.35, 'wall');
    abox(C.a0, C.a1, C.b0, C.b1, hw, hw + 0.4, 'roof');
    // ---- the trodden ground round it: sand, trampled straw, an uneven edge ----
    const SAND = plain(
      Object.assign(
        {
          map: canvasTex(256, 256, (q, w, h) => {
            const r = (
              s => () =>
                ((s = (s * 16807) % 2147483647) - 1) / 2147483646
            )(23);
            q.fillStyle = '#a08e6e';
            q.fillRect(0, 0, w, h);
            for (let i = 0; i < 90; i++) {
              q.fillStyle = `rgba(${r() < 0.5 ? '122,104,78' : '190,172,136'},${0.12 + r() * 0.2})`;
              q.beginPath();
              q.ellipse(r() * w, r() * h, 8 + r() * 26, 5 + r() * 16, r() * 3, 0, 6.3);
              q.fill();
            }
            for (let i = 0; i < 900; i++) {
              q.strokeStyle = `rgba(${r() < 0.6 ? '206,184,128' : '96,82,60'},${0.25 + r() * 0.35})`;
              q.lineWidth = 0.8;
              const x = r() * w,
                y = r() * h,
                a = r() * 6.3,
                l = 2 + r() * 6;
              q.beginPath();
              q.moveTo(x, y);
              q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
              q.stroke();
            }
          }),
          roughness: 1,
        },
        FLAT
      )
    );
    const S = D.sand,
      ring = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2,
        k = 0.94 + 0.045 * Math.sin(3 * a + 1) + 0.03 * Math.sin(5 * a + 2.2) + 0.015 * Math.sin(9 * a);
      ring.push(W(S.a + Math.cos(a) * S.ra * k, Math.min(C.b1 + 0.1, S.b + Math.sin(a) * S.rb * k)));
    }
    decal(ring, SAND, 0.35);
    HOF.kahlDazu.push((x, y) => inPolyXY(...(window.GBHAUS ? GBHAUS.alt('nb-ziegendach', x, y) : [x, y]), ring)); // (v27-nachbarn: it goes with the roof)
  });
  {
    // ---- the grey shed (closed) and the white roof beside it (open to the north, straw under it), low gables along b ----
    const Q = D.grey,
      N = D.white;
    const bau = (q, roof) => {
      const da = q.a1 - q.a0,
        db = q.b1 - q.b0,
        he = q.eave,
        hr = q.ridge - q.eave,
        m = W((q.a0 + q.a1) / 2, (q.b0 + q.b1) / 2),
        g = frame(m[0], m[1], e[0], e[1]),
        t = 0.1;
      for (const s of [-1, 1]) slope(g, da, s, -db / 2 - 0.25, db / 2 + 0.25, he, hr, roof, 0.12);
      lbox(g, 0.18, db + 0.5, 0.05, MAT.zinc, 0, 0, he + hr + 0.08, { grain: 'y' });
      endWall(g, gable(da, he, hr), -db / 2 + t / 2, t, MAT.weather); // to the pasture
      abox(q.a0, q.a1, q.b0, q.b0 + 0.15, 0, he, 'wall');
      if (q === Q) {
        for (const s of [-1, 1]) lbox(g, t, db, he, MAT.weather, s * (da / 2 - t / 2), 0, he / 2, { grain: 'z' });
        endWall(g, gable(da, he, hr), db / 2 - t / 2, t, MAT.weather);
        lbox(g, 1.9, 0.05, 2.05, MAT.barnDoor, -0.4, db / 2 + 0.03, 1.05, { grain: 'z' });
        lbox(g, 0.05, 0.8, 0.55, MAT.black, da / 2 + 0.02, 0.8, 1.55, { cast: false });
        lbox(g, 0.07, 0.9, 0.05, MAT.kvh, da / 2 + 0.03, 0.8, 1.25, { grain: 'y', cast: false });
        abox(q.a0, q.a0 + 0.15, q.b0, q.b1, 0, he, 'wall');
        abox(q.a1 - 0.15, q.a1, q.b0, q.b1, 0, he, 'wall');
        abox(q.a0, q.a1, q.b1 - 0.15, q.b1, 0, he, 'wall');
      } else {
        lbox(g, t, db, he, MAT.weather, -da / 2 + t / 2, 0, he / 2, { grain: 'z' });
        abox(q.a0, q.a0 + 0.15, q.b0, q.b1, 0, he, 'wall');
        for (const x of [-da / 2 + 0.08, da / 2 - 0.1]) {
          lbox(g, 0.14, 0.14, he, MAT.kvh, x, db / 2 - 0.08, he / 2, { grain: 'z' });
          const a = (q.a0 + q.a1) / 2 + x;
          abox(a - 0.1, a + 0.1, q.b1 - 0.18, q.b1, 0, he, 'post');
        }
        lbox(g, da, 0.12, 0.2, MAT.kvh, 0, db / 2 - 0.08, he - 0.08, { grain: 'x' });
        // straw bales, three rows, the front one half gone
        for (let r = 0; r < 3; r++)
          for (let x = 0; x < 3; x++)
            for (let z = 0; z < (r < 2 ? 4 : 1 + ((x * 2) % 3)); z++)
              lbox(
                g,
                0.96,
                1.18,
                0.44,
                STRAW,
                -1.05 + x * 1.02 + (z % 2) * 0.05,
                -db / 2 + 0.85 + r * 1.24,
                0.24 + z * 0.46,
                {
                  grain: 'y',
                }
              );
        abox(q.a0 + 0.15, q.a1 - 0.15, q.b0 + 0.2, q.b0 + 4.0, 0, 1.9, 'furn');
      }
      abox(q.a0, q.a1, q.b0, q.b1, he + 0.15, he + hr + 0.2, 'roof');
    };
    hausNB('grauschuppen', 'Ronalds grauer Schuppen', [nb0 + 2], () => bau(Q, PALE));
    hausNB('weissdach', 'Ronalds weißes Dach', [nb0 + 3], () => bau(N, WHITE));
  }
  // ================= K2: the brook in a pipe under a filled crossing (as the yard's entrance of garden/hof_hubert.js, narrower) =================
  const PF = HOF.path,
    K = NACHBARN.K2,
    [t0, t1] = K.t;
  let lo = 1e9,
    hi = -1e9;
  for (let t = t0; t <= t1 + 1e-6; t += 0.2) {
    lo = Math.min(lo, STREAM.cOff(t));
    hi = Math.max(hi, STREAM.cOff(t));
  }
  const o0 = lo - STREAM.WT - K.pad[0],
    o1 = hi + STREAM.WT + K.pad[1];
  const inK2 = (x, y, m = 0) => {
    const [t, o] = PF.to(x, y);
    return t > t0 - m && t < t1 + m && o > o0 - m && o < o1 + m;
  };
  {
    const [cx, cy] = PF.xy((t0 + t1) / 2, (o0 + o1) / 2),
      g = frame(cx, cy, PF.U[0], PF.U[1]), // x along the track, y (−N) towards it
      oy = o => (o0 + o1) / 2 - o,
      dep = STREAM.D + 0.3;
    lbox(g, t1 - t0, o1 - o0, dep, MAT.soil, 0, 0, -dep / 2 - 0.004, { cast: false, grain: 'x' });
    for (const [t, s] of [
      [t0, -1],
      [t1, 1],
    ]) {
      // field stones hold the fill at both ends, the pipe on the brook's bed
      const oc = STREAM.cOff(t),
        lu = t - (t0 + t1) / 2,
        pz = 0.32 - STREAM.D;
      for (let k = 0; k < 13; k++) {
        const o = o0 + 0.3 + ((o1 - o0 - 0.6) * k) / 12,
          depth = -STREAM.zAt(...PF.xy(t + s * 0.4, o)),
          h = 0.3 + ((k * 7) % 5) * 0.03;
        for (let z = -0.23; z > -depth - 0.05; z -= 0.3) {
          if (Math.abs(o - oc) < 0.42 && z < pz + 0.42) continue;
          lbox(g, 0.34, (o1 - o0) / 12.4, h, MAT.stone, lu + s * 0.02, oy(o) + ((k * 5) % 3) * 0.02, z, {
            rz: ((k % 3) - 1) * 0.05,
          });
        }
      }
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), MAT.black);
      hole.position.set(lu + s * 0.215, pz, -oy(oc));
      hole.rotation.y = (s * Math.PI) / 2;
      g.add(hole);
      const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 6, 20), MAT.conc);
      ringM.position.set(lu + s * 0.22, pz, -oy(oc));
      ringM.rotation.y = (s * Math.PI) / 2;
      ringM.castShadow = true;
      g.add(ringM);
      colWall(PF.xy(t, o0), PF.xy(t, o1), 0.3, -1.4, 0.0);
    }
    // the surface: trodden earth with two wheel tracks, from the gravel of the track into the meadow, its edges worn away
    const oA = 1.6,
      oB = o1 + 3.2,
      w = t1 - t0 + 1.0,
      len = oB - oA;
    const top = canvasTex(256, 640, (q, cw, ch) => {
      const r = (
        s => () =>
          ((s = (s * 16807) % 2147483647) - 1) / 2147483646
      )(57);
      const blob = (x, y, rx, ry, col, al) => {
        const gr = q.createRadialGradient(0, 0, 0, 0, 0, 1);
        gr.addColorStop(0, `rgba(${col},${al})`);
        gr.addColorStop(0.6, `rgba(${col},${al * 0.75})`);
        gr.addColorStop(1, `rgba(${col},0)`);
        q.save();
        q.translate(x, y);
        q.scale(rx, ry);
        q.fillStyle = gr;
        q.fillRect(-1, -1, 2, 2);
        q.restore();
      };
      const yOf = o => ((o - oA) / len) * ch; // the picture's top: the track
      // the fill itself (nothing of the brook's cut ground may show through), then grass on it, then the tracks
      q.fillStyle = 'rgb(104,92,66)';
      q.fillRect((0.5 / w) * cw, yOf(o0), ((w - 1) / w) * cw, yOf(o1) - yOf(o0));
      for (let i = 0; i < 700; i++)
        blob(
          (0.4 / w) * cw + r() * ((w - 0.8) / w) * cw,
          yOf(o0) - 6 + r() * (yOf(o1) - yOf(o0) + 12),
          5 + r() * 14,
          4 + r() * 12,
          r() < 0.55 ? '92,98,58' : '112,102,72',
          0.35
        );
      // … running out into the meadow and into the track's gravel without an edge (the fill's own end is a straight one)
      for (const [o, aus] of [
        [o1, 1],
        [o0, -1],
      ])
        for (let i = 0; i < 260; i++) {
          const weg = r() * r() * 0.95 - 0.35, // metres beyond the end
            br = 1 - 0.45 * Math.max(0, weg); // … narrower the further out
          blob(
            cw / 2 + (r() - 0.5) * ((w - 0.7) / w) * cw * br,
            yOf(o + aus * weg),
            10 + r() * 20,
            9 + r() * 16,
            r() < 0.6 ? '104,92,66' : r() < 0.5 ? '92,98,58' : '118,106,78',
            0.75 - 0.5 * Math.max(0, weg)
          );
        }
      for (const s of [-1, 1])
        for (let i = 0; i < 330; i++) {
          const y = r() * ch,
            fade = Math.min(1, (ch - y) / 150);
          blob(
            cw / 2 + (s * 0.82 * cw) / w + (r() - 0.5) * 22,
            y,
            9 + r() * 15,
            10 + r() * 24,
            r() < 0.5 ? '164,152,128' : '138,124,98',
            0.3 * fade
          );
        }
      for (let i = 0; i < 1500; i++) {
        const s = r() < 0.5 ? -1 : 1,
          y = r() * ch * 0.92,
          l = 0.6 + r() * 0.5;
        q.fillStyle = `rgba(${(178 * l) | 0},${(168 * l) | 0},${(150 * l) | 0},${0.35 + r() * 0.4})`;
        q.beginPath();
        q.ellipse(
          cw / 2 + (s * 0.82 * cw) / w + (r() + r() - 1) * 24,
          y,
          0.8 + r() * 1.8,
          0.6 + r() * 1.4,
          r() * 3,
          0,
          6.3
        );
        q.fill();
      }
    });
    top.wrapS = top.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      plain(Object.assign({ map: top, transparent: true, depthWrite: false }, FLAT))
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.014, -oy((oA + oB) / 2));
    m.receiveShadow = true;
    m.renderOrder = 1;
    g.add(m);
    KERN.provide(
      'ground',
      (x, y, z) => (x < 10 || x > 32 || y < 2 || y > 22 || !inK2(x, y) || (z != null && z < -0.55) ? undefined : 0),
      15
    );
    HOF.frei.push((x, y) => inK2(x, y, 0.5));
    HOF.kahlDazu.push((x, y) => {
      const [t, o] = PF.to(x, y);
      return t > t0 && t < t1 && o > 1.6 && o < o1 + 1.5;
    });
  }
  // where on Ronald's land a point is (npc/life.js names the places)
  const inBox = (b, a, c, m = 0) => a > b.a0 - m && a < b.a1 + m && c > b.b0 - m && c < b.b1 + m;
  const [q0, q1, , q3] = D.barn.p,
    bw = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]),
    bl = Math.hypot(q3[0] - q0[0], q3[1] - q0[1]);
  const atBarn = (x, y) => {
    const dx = x - q0[0],
      dy = y - q0[1],
      u = (dx * (q1[0] - q0[0]) + dy * (q1[1] - q0[1])) / bw,
      v = (dx * (q3[0] - q0[0]) + dy * (q3[1] - q0[1])) / bl;
    return u > -2.5 && u < bw + 2.5 && v > -2.5 && v < bl + 2.5;
  };
  return Object.assign({}, D, {
    K2: { t: K.t, o: [o0, o1], c: PF.xy((t0 + t1) / 2, (o0 + o1) / 2) },
    inK2,
    posts, // of the yellow roof (a, b)
    // in one of the neighbours' buildings (Hubert's too): nothing of the surroundings grows there (world/ratscher.js)
    inHouse: (x, y) => window.SITE.neigh.some(P => inPolyXY(x, y, P)),
    // inside the fence (m: that far inside it), and not in the closed sheds
    inFence: (x, y, m = 0) => inBox(D.fence, ...D.AB(x, y), -m),
    inSheds: (x, y, m = 0) => {
      const [a, b] = D.AB(x, y);
      return inBox(D.grey, a, b, m) || inBox(D.white, a, b, m);
    },
    placeAt(x, y) {
      const [a, b] = D.AB(x, y);
      if (inK2(x, y)) return 'Überfahrt am Bach';
      if (inBox(D.canopy, a, b)) return 'Ziegenstall';
      if (inBox(D.grey, a, b) || inBox(D.white, a, b)) return 'Ronalds Schuppen';
      if (inBox(D.fence, a, b)) return 'Ziegenweide';
      if (atBarn(x, y)) return 'Ronalds Scheune';
      return a > D.fence.a0 - 8 && a < 16 && b > D.fence.b1 && b < 40 && STREAM.across(x, y) > STREAM.WT
        ? 'Ronalds Wiese'
        : null;
    },
  });
}

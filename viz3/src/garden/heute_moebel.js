// ===================== v26-blick: the furniture of today between gate and brook, as years outdoors leave it (HEUTEMOEBEL) =====================
// The bench at the brook, the potting table, the chair, pots and lantern (garden/garten_heute.js, Falko's photos 7199–7207) were boxes and cylinders in one plain
// colour each: the first thing one meets behind the gate, and it looked like toys. Here are their paint and their shapes. Plain materials with a picture or
// with colours per corner – no shader program more –, a few hundred triangles each.
//   lack(hex, k, metall)     old paint: brushed along the board (texture v = its length in metres, u across), faded, chipped to grey wood – metall: to rust
//   schale()                 the shell of a stacking chair, its seat 44 cm up, its front towards +z; ton() the material: colours per corner
//   topf(r, h, o)            a clay pot with its rim, lime and moss on it, filled with soil; o.erde 0: empty
//   laterne()                { metall, glas, kerze }: 48 cm high; lampe(rot) a grave light
//   becken(w, d, h)          an enamel basin one can look into
//   flasche()                a green bottle; schuessel(r, h) a blue enamel bowl; gestell() the chair's legs of bent tube
import * as THREE from 'three';
import { plain } from '../core/assets.js';
import { canvasTex } from './hof_hubert.js';
import { rng } from './garten_kit.js';
const C = new THREE.Color(),
  lin = hex => C.set(hex).toArray(),
  mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// ---- paint ----
const LACK = {};
export function lack(hex, k = 1, metall = 0) {
  const key = hex + '|' + k + '|' + metall;
  if (LACK[key]) return LACK[key];
  const R = rng(4100 + k * 77),
    c0 = '#' + new THREE.Color(hex).getHexString(),
    W = 256, // 32 cm across
    H = 512; // 64 cm along
  const map = canvasTex(
    W,
    H,
    q => {
      // (what runs over an edge comes in again on the other side)
      const rund = (x, y, l, b, f) => {
        for (const dx of [-W, 0, W])
          for (const dy of [-H, 0, H])
            if (x + dx > -b && x + dx < W + b && y + dy > -l && y + dy < H + l) f(x + dx, y + dy);
      };
      q.fillStyle = c0;
      q.fillRect(0, 0, W, H);
      // bleached by the sun here, darker there
      for (let i = 0; i < 26; i++) {
        const x = R() * W,
          y = R() * H,
          r = 30 + R() * 80,
          h = R() < 0.55;
        rund(x, y, r * 2, r, (a, b) => {
          q.save();
          q.translate(a, b);
          q.scale(0.6, 1.8);
          const v = q.createRadialGradient(0, 0, 0, 0, 0, r);
          v.addColorStop(0, h ? 'rgba(226,232,196,0.17)' : 'rgba(18,30,20,0.17)');
          v.addColorStop(1, h ? 'rgba(226,232,196,0)' : 'rgba(18,30,20,0)');
          q.fillStyle = v;
          q.fillRect(-r, -r, 2 * r, 2 * r);
          q.restore();
        });
      }
      // the brush, along the board
      for (let i = 0; i < 520; i++) {
        const x = R() * W,
          y = R() * H,
          l = 60 + R() * 220,
          b = 0.6 + R() * 1.6;
        q.fillStyle = R() < 0.5 ? `rgba(240,246,214,${0.03 + R() * 0.06})` : `rgba(8,20,10,${0.04 + R() * 0.08})`;
        rund(x, y, l, b, (a, d) => q.fillRect(a, d, b, l));
      }
      // cracks in it, the grain of the wood showing through
      if (!metall)
        for (let i = 0; i < 44; i++) {
          const x = R() * W,
            y = R() * H,
            l = 20 + R() * 120;
          q.strokeStyle = `rgba(30,34,24,${0.25 + R() * 0.35})`;
          q.lineWidth = 0.7;
          rund(x, y, l, 6, (a, d) => {
            q.beginPath();
            q.moveTo(a, d);
            q.bezierCurveTo(a + 2 - R() * 4, d + l * 0.3, a + 3 - R() * 6, d + l * 0.7, a, d + l);
            q.stroke();
          });
        }
      // where it has come off: a rim in the shade, bare wood gone grey – or rust
      const platz = (x, y, r, lang) => {
        const n = 9,
          Z = Array.from({ length: n }, (_, i) => {
            const a = (i / n) * 6.283,
              q1 = r * (0.55 + 0.75 * R());
            return [Math.cos(a) * q1 * 0.6, Math.sin(a) * q1 * lang];
          }),
          zug = (a, d, s) => {
            q.beginPath();
            Z.forEach(([u, v], i) => (i ? q.lineTo(a + u * s, d + v * s) : q.moveTo(a + u * s, d + v * s)));
            q.closePath();
            q.fill();
          },
          h = 0.8 + 0.4 * R(),
          f = metall ? [118 * h, 66 * h, 38 * h] : [142 * h, 132 * h, 114 * h];
        rund(x, y, r * lang * 1.4, r, (a, d) => {
          q.fillStyle = 'rgba(16,24,14,0.4)';
          zug(a + 0.9, d + 1.2, 1.12);
          q.fillStyle = `rgb(${f.map(v => v | 0).join()})`;
          zug(a, d, 1);
        });
      };
      for (let i = 0; i < (metall ? 90 : 120); i++)
        platz(R() * W, R() * H, 0.8 + 5.5 * R() * R() * R(), metall ? 1 : 2.2);
      for (let i = 0; i < 5; i++) {
        const x = R() * W,
          y = R() * H;
        for (let j = 0; j < 10; j++)
          platz(x + (R() - 0.5) * 22, y + (R() - 0.5) * 70, 1 + 5 * R() * R(), metall ? 1 : 2.4);
      }
      // dust and a little green
      for (let i = 0; i < 1500; i++) {
        q.fillStyle = R() < 0.5 ? 'rgba(66,70,40,0.2)' : 'rgba(196,190,164,0.16)';
        q.fillRect(R() * W, R() * H, 1 + R(), 1 + 2 * R());
      }
    },
    [1 / 0.32, 1 / 0.64]
  );
  return (LACK[key] = plain({ map, roughness: metall ? 0.62 : 0.78 }));
}
// ---- colours per corner: one material for clay, enamel, plastic, soil ----
let TON = null;
export const ton = () => TON || (TON = plain({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }));
let GLATT = null; // … and a smoother one
export const glatt = () => GLATT || (GLATT = plain({ vertexColors: true, roughness: 0.38, side: THREE.DoubleSide }));
const rausch = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
// soft spots of about 1 / f metres
const fleck = (x, y, z, f) =>
  0.5 +
  0.25 * Math.sin(x * f + 1.7 * Math.sin(z * f * 0.8 + 0.6)) +
  0.25 * Math.sin(z * f * 1.1 + 1.3 * Math.sin(y * f * 1.3 + x * f * 0.7));
const farben = (g, f) => {
  const p = g.attributes.position,
    n = g.attributes.normal,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set(f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)), i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
};
const dreh = (L, seg) =>
  new THREE.LatheGeometry(
    L.map(([r, h]) => new THREE.Vector2(r, h)),
    seg
  );
const zusammen = L => {
  // (positions, normals, uv and colours one after the other; every piece indexed or not)
  const P = [],
    N = [],
    U = [],
    F = [],
    I = [];
  let v = 0;
  for (const g of L) {
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    U.push(...g.attributes.uv.array);
    F.push(...g.attributes.color.array);
    const n = g.attributes.position.count;
    if (g.index) for (const i of g.index.array) I.push(v + i);
    else for (let i = 0; i < n; i++) I.push(v + i);
    v += n;
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(F, 3));
  g.setIndex(I);
  return g;
};
// ---- a clay pot: r at its rim, h high ----
export function topf(r, h, { erde = 1, k = 1, voll = 0.86 } = {}) {
  const w = Math.max(0.006, r * 0.07),
    f = 0.68 * r,
    b = h * 0.8,
    rb = f + (r - w * 1.4 - f) * (b / h),
    L = [
      [0.001, 0],
      [f, 0],
      [f + 0.002, 0.004],
      [rb, b],
      [r - w * 0.2, b + 0.003],
      [r, b + h * 0.03],
      [r, h * 0.985],
      [r - w * 0.4, h],
      [r - w, h * 0.985],
      [r - w * 1.3, h * voll],
      ...(erde
        ? []
        : [
            [f - w, w * 1.6],
            [0.001, w * 1.5],
          ]),
    ],
    t = lin(0xa3694b),
    kalk = lin(0xd2c4b2),
    moos = lin(0x5d6338),
    g = farben(dreh(L, 18), (x, y, z) => {
      const a = fleck(x + k, y, z, 34),
        u = y / h;
      // lime where the damp dries, algae at the foot, no two pots of one tone
      let c = mix(
        t,
        kalk,
        0.42 * Math.max(0, a - 0.35) + 0.12 * rausch(Math.round(x * 90), Math.round(y * 60) + k, Math.round(z * 90))
      );
      c = mix(c, moos, Math.max(0, 0.55 - u * 1.4) * (0.3 + a * 0.7));
      return c.map(v => v * (0.9 + 0.14 * Math.sin(k * 2.3)));
    }),
    T = [g];
  if (erde) {
    const e = new THREE.CircleGeometry(r - w * 1.2, 16);
    e.rotateX(-Math.PI / 2);
    const p = e.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, h * voll + 0.006 * (rausch(i, k, 3) - 0.3) + (i ? 0 : 0.008));
    e.computeVertexNormals();
    const s = lin(0x3a2f25);
    T.push(farben(e, (x, y, z) => s.map(v => v * (0.7 + 0.8 * rausch(Math.round(x * 300), k, Math.round(z * 300))))));
  }
  return zusammen(T);
}
// ---- the shell of a stacking chair: seat and back of one piece, 6 mm thick, a slot to carry it by; its legs: garten_heute.js ----
export function schale() {
  // from the front edge over the seat up the back: [z, height, half width]
  const Q = [
      [0.218, 0.405, 0.16],
      [0.222, 0.424, 0.19],
      [0.2, 0.441, 0.208],
      [0.13, 0.44, 0.215],
      [0.03, 0.431, 0.216],
      [-0.08, 0.428, 0.214],
      [-0.165, 0.436, 0.21],
      [-0.212, 0.465, 0.205],
      [-0.232, 0.52, 0.202],
      [-0.245, 0.6, 0.2],
      [-0.262, 0.69, 0.196],
      [-0.28, 0.775, 0.186],
      [-0.288, 0.81, 0.17],
      [-0.292, 0.83, 0.13],
    ],
    m = 12,
    P = [],
    I = [],
    n = Q.length;
  for (const d of [0, 1])
    Q.forEach(([z, h, w], j) => {
      const a = Q[Math.max(0, j - 1)],
        b = Q[Math.min(n - 1, j + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        // away from the one who sits: below the seat, behind the back
        nz = (a[1] - b[1]) / l,
        nh = (b[0] - a[0]) / l;
      for (let i = 0; i <= m; i++) {
        const u = (i / m) * 2 - 1,
          mulde = 0.016 * (1 - u * u) * (h < 0.47 ? 1 : 0.75),
          rand = 0.014 * Math.max(0, Math.abs(u) - 0.8) * 5; // (its edges bend over)
        P.push(u * w, h + nh * (mulde + rand * 0.6 + d * 0.006), z + nz * (mulde + rand * 0.6 + d * 0.006));
      }
    });
  const S = m + 1,
    loch = (j, i) => (j === 10 && i >= 4 && i <= 7 ? 1 : 0),
    o = n * S;
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < m; i++) {
      if (loch(j, i)) continue;
      const a = j * S + i;
      I.push(a, a + 1, a + S, a + 1, a + S + 1, a + S);
      I.push(o + a, o + a + S, o + a + 1, o + a + 1, o + a + S, o + a + S + 1);
    }
  // the rim all round
  const U = [];
  for (let i = 0; i <= m; i++) U.push(i);
  for (let j = 1; j < n; j++) U.push(j * S + m);
  for (let i = m - 1; i >= 0; i--) U.push((n - 1) * S + i);
  for (let j = n - 2; j > 0; j--) U.push(j * S);
  U.forEach((a, k) => {
    const b = U[(k + 1) % U.length];
    I.push(a, o + a, b, b, o + a, o + b);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const weiss = lin(0xdedac9),
    schmutz = lin(0x8b8669),
    alge = lin(0x6f7650);
  return farben(g, (x, y, z) => {
    // rain leaves its dirt in the hollow of the seat and in the bend, algae on the edges
    const a = fleck(x * 1.3 + 3, y, z, 23),
      sitz = y < 0.47 ? Math.max(0, 1 - Math.hypot(x / 0.17, (z + 0.06) / 0.16)) : 0,
      knick = Math.max(0, 1 - Math.abs(y - 0.47) / 0.05) * (z < -0.12 ? 1 : 0),
      kante = Math.max(0, Math.abs(x) - 0.17) * 14;
    return mix(
      mix(weiss, schmutz, Math.min(0.85, 0.8 * sitz * (0.4 + a) + 0.7 * knick * a + 0.22 * a * a)),
      alge,
      Math.min(0.5, kante * a)
    );
  });
}
// ---- the lantern: four thin posts, a roof with its rim, a ring; panes; the candle burnt halfway down ----
export function laterne() {
  const grau = lin(0x565a58),
    rost = lin(0x6f4a33),
    alt = (x, y, z) =>
      mix(grau, rost, Math.min(0.75, Math.max(0, fleck(x * 2, y, z * 2, 60) - 0.52) * 2.2 + (y < 0.05 ? 0.3 : 0))).map(
        v => v * (0.8 + 0.4 * rausch(Math.round(x * 200), Math.round(y * 90), Math.round(z * 200)))
      ),
    kiste = (w, h, d, x, y, z) => farben(new THREE.BoxGeometry(w, h, d).translate(x, y, z), alt),
    T = [kiste(0.2, 0.012, 0.2, 0, 0.026, 0), kiste(0.17, 0.02, 0.17, 0, 0.012, 0)];
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    T.push(kiste(0.011, 0.27, 0.011, a * 0.088, 0.165, b * 0.088));
  for (const y of [0.04, 0.294])
    for (const s of [-1, 1])
      T.push(kiste(0.17, 0.009, 0.008, 0, y, s * 0.088), kiste(0.008, 0.009, 0.17, s * 0.088, y, 0));
  const dach = dreh(
    [
      [0.152, 0.296],
      [0.156, 0.302],
      [0.052, 0.37],
      [0.05, 0.392],
      [0.062, 0.398],
      [0.03, 0.42],
      [0.001, 0.424],
    ],
    4
  ).rotateY(Math.PI / 4);
  T.push(farben(dach.toNonIndexed(), alt));
  T[T.length - 1].computeVertexNormals();
  T.push(farben(new THREE.TorusGeometry(0.03, 0.0032, 5, 16).translate(0, 0.452, 0), alt));
  const wachs = lin(0xe9dfc2),
    docht = lin(0x1c1814),
    kerze = zusammen([
      farben(
        dreh(
          [
            [0.032, 0.032],
            [0.032, 0.112],
            [0.029, 0.118],
            [0.02, 0.109],
            [0.001, 0.106],
          ],
          14
        ),
        (x, y) => wachs.map(v => v * (0.84 + 0.2 * (y / 0.12)))
      ),
      farben(new THREE.CylinderGeometry(0.0016, 0.0016, 0.018, 5).translate(0.002, 0.115, 0), () => docht),
    ]),
    glas = new THREE.BoxGeometry(0.168, 0.25, 0.168).translate(0, 0.167, 0);
  return { metall: zusammen(T), kerze, glas };
}
// a grave light: a ribbed cup of red or white plastic with its tin lid
export function lampe(rot) {
  const f = lin(rot ? 0x8e1f1c : 0xd9d5c6),
    gold = lin(0x9a7f42);
  const becher = [
    [0.001, 0],
    [0.03, 0],
    [0.033, 0.004],
  ];
  for (let i = 0; i <= 6; i++) becher.push([0.033 + 0.0014 * (i % 2), 0.012 + i * 0.013]);
  becher.push([0.034, 0.096]);
  return zusammen([
    farben(dreh(becher, 14), (x, y, z) =>
      f.map(v => v * (0.72 + 0.5 * (y / 0.1)) * (0.92 + 0.16 * fleck(x * 3, y, z * 3, 50)))
    ),
    farben(
      dreh(
        [
          [0.0365, 0.094],
          [0.0365, 0.104],
          [0.031, 0.112],
          [0.012, 0.118],
          [0.001, 0.118],
        ],
        14
      ),
      (x, y, z) => gold.map(v => v * (0.75 + 0.5 * fleck(x * 4, y * 4, z * 4, 40)))
    ),
  ]);
}
// ---- an enamel basin: a rim round a hollow with a drain ----
export function becken(w, d, h) {
  const R0 = [
      // [how far in from the edge, height]
      [0, 0],
      [0, h - 0.006],
      [0.004, h],
      [0.024, h],
      [0.03, h - 0.008],
      [0.045, 0.02],
      [0.07, 0.012],
    ],
    eck = 5,
    P = [],
    I = [],
    ring = ([e, y]) => {
      const L = [],
        a = w / 2 - e,
        b = d / 2 - e,
        r = Math.max(0.012, 0.045 - e * 0.4);
      for (const [sx, sz, w0] of [
        [1, 1, 0],
        [-1, 1, 1],
        [-1, -1, 2],
        [1, -1, 3],
      ])
        for (let i = 0; i <= eck; i++) {
          const t = (w0 + i / eck) * (Math.PI / 2);
          L.push(sx * (a - r) + Math.cos(t) * r, y, sz * (b - r) + Math.sin(t) * r);
        }
      return L;
    },
    n = 4 * (eck + 1);
  R0.forEach(q => P.push(...ring(q)));
  P.push(0, 0.008, 0);
  for (let j = 0; j < R0.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      I.push(a, a + n, b, b, a + n, b + n);
    }
  const o = (R0.length - 1) * n;
  for (let i = 0; i < n; i++) I.push(o + i, R0.length * n, o + ((i + 1) % n));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const weiss = lin(0xe4e3dc),
    satz = lin(0x7d7a5f);
  return farben(g, (x, y, z) =>
    mix(
      weiss,
      satz,
      Math.min(
        0.8,
        Math.max(0, 0.5 - y / h) *
          (Math.abs(x) < w / 2 - 0.02 && Math.abs(z) < d / 2 - 0.02 ? 1.1 : 0.4) *
          (0.5 + fleck(x, y, z, 30))
      )
    )
  );
}
export function flasche() {
  const g = lin(0x2c5a34);
  return farben(
    dreh(
      [
        [0.001, 0.004],
        [0.034, 0],
        [0.037, 0.006],
        [0.037, 0.15],
        [0.031, 0.178],
        [0.0145, 0.215],
        [0.013, 0.26],
        [0.0155, 0.262],
        [0.0155, 0.274],
        [0.011, 0.275],
      ],
      14
    ),
    (x, y, z) => g.map(v => v * (0.6 + 0.9 * fleck(x * 2, y * 0.4, z * 2, 40)))
  );
}
export function schuessel(r, h) {
  const b = lin(0x44688f),
    weiss = lin(0xdfe2e0);
  return farben(
    dreh(
      [
        [0.001, 0],
        [r * 0.5, 0],
        [r * 0.8, h * 0.45],
        [r * 0.97, h * 0.96],
        [r, h],
        [r * 0.95, h * 0.95],
        [r * 0.76, h * 0.45],
        [r * 0.48, 0.006],
        [0.001, 0.005],
      ],
      18
    ),
    (x, y, z) =>
      Math.hypot(x, z) > r * 0.955 && y > h * 0.9 ? weiss : b.map(v => v * (0.8 + 0.4 * fleck(x, y, z, 26)))
  );
}
// two bent tubes, a cross-bar at the back, rubber feet
export function gestell() {
  const stahl = lin(0x6d6f6c),
    rost = lin(0x70482f),
    gummi = lin(0x1f1f1d),
    A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    auf = new THREE.Vector3(0, 1, 0),
    rohr = (p, q, r, f) => {
      A.set(...p);
      B.set(...q);
      const l = A.distanceTo(B),
        g = new THREE.CylinderGeometry(r, r, l, 7, 1);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(auf, B.clone().sub(A).divideScalar(l)));
      g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
      return farben(g, f);
    },
    alt = (x, y, z) =>
      mix(stahl, rost, Math.min(0.9, Math.max(0, fleck(x * 3, y, z * 3, 30) - 0.45) * 1.6 + (y < 0.1 ? 0.35 : 0))),
    T = [];
  for (const s of [-1, 1]) {
    const L = [
      [s * 0.215, 0.012, 0.235],
      [s * 0.19, 0.36, 0.165],
      [s * 0.182, 0.394, 0.125],
      [s * 0.182, 0.394, -0.12],
      [s * 0.19, 0.36, -0.175],
      [s * 0.215, 0.012, -0.285],
    ];
    for (let i = 1; i < L.length; i++) T.push(rohr(L[i - 1], L[i], 0.0105, alt));
    for (const e of [0, 5]) T.push(rohr([L[e][0], 0, L[e][2]], [L[e][0], 0.03, L[e][2]], 0.0145, () => gummi));
  }
  for (const z of [0.11, -0.11]) T.push(rohr([-0.182, 0.394, z], [0.182, 0.394, z], 0.0095, alt));
  return zusammen(T);
}

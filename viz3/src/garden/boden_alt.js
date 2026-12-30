// ===================== natur-aussen: old ground – dug earth, the weathered concrete slab at the gate (BODENALT) =====================
// The slab over the culvert (garden/stream.js, construction phase 0) was one flat colour with ruler-straight edges: beside a fire it looked like a sheet of
// cardboard. Here it is what stands there: poured in three fields, worn by wheels, moss along its edges and in its joints, the edges crumbled, and a ragged
// strip of earth where the lawn begins. Pictures drawn once in the page, plain materials with a picture (no new program), two meshes.
//   krume()                 the picture of dug earth, half a metre of it, tileable (the planting holes of garden/garten_heute.js wear it too)
//   betonplatte(w, l, prof) { platte, rand }: half its width and length (m), prof(a): the ground beside it at the distance a from the brook's middle
//   trittplatten(L, boden, o) { platten, erde }: v25-blick, the steps down to the brook and the slabs of the terrace. L [{ x, a, w, t, z, dick, stein, bild,
//                           um }]: the middle (along the brook, away from it), half its width and depth, its top, how thick, a natural stone, which of the
//                           pictures it wears (o.bilder: how many are painted; else one each), turned round; boden(a): the bank under them (none: no earth);
//                           o.n points round each
import * as THREE from 'three';
import { LADEVORRAT } from '../boot/laden_vorrat.js'; // natur-start
import { ANISO, plain } from '../core/assets.js';
import { rng } from './garten_kit.js';
const bild = (b, h) => {
  const c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  return [c, c.getContext('2d')];
};
const textur = c => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  return t;
};
let KRUME = null;
export function krume() {
  if (KRUME) return KRUME;
  // (v25-blick: twice as fine, a brown that is garden soil and not chocolate, every crumb with its lit top and its shade below it)
  const B = 256,
    [c, q] = bild(B, B),
    R = rng(4711);
  q.fillStyle = '#4e4031';
  q.fillRect(0, 0, B, B);
  const krumen = (n, r0, r1) => {
    for (let i = 0; i < n; i++) {
      const r = r0 + r1 * R() * R(),
        h = 0.66 + 0.72 * R(),
        g = 0.9 + 0.2 * R(),
        x = R() * B,
        y = R() * B,
        d = R() * 3,
        e = 1 + 0.6 * R();
      // (what runs over an edge comes in again on the other side)
      for (const dx of [-B, 0, B])
        for (const dy of [-B, 0, B]) {
          if (x + dx < -9 || x + dx > B + 9 || y + dy < -9 || y + dy > B + 9) continue;
          for (const [vx, vy, k, a] of [
            [0.45 * r, 0.6 * r, 0.5, 0.55],
            [0, 0, 1, 1],
            [-0.22 * r, -0.3 * r, 1.22, 0.6],
          ]) {
            q.globalAlpha = a;
            q.fillStyle = `rgb(${Math.round(85 * h * k)},${Math.round(72 * h * k * g)},${Math.round(56 * h * k * g)})`;
            q.beginPath();
            q.ellipse(x + dx + vx, y + dy + vy, r * e * (k > 1 ? 0.55 : 1), r * (k > 1 ? 0.55 : 1), d, 0, 6.2832);
            q.fill();
          }
        }
    }
    q.globalAlpha = 1;
  };
  krumen(1700, 0.7, 2.6);
  krumen(260, 2.2, 4.4);
  krumen(900, 0.5, 1.3);
  // a few pale roots
  q.lineWidth = 0.9;
  for (let i = 0; i < 9; i++) {
    const x = 20 + R() * (B - 40),
      y = 20 + R() * (B - 40),
      a = R() * 6.28;
    q.strokeStyle = 'rgba(158,140,110,0.5)';
    q.beginPath();
    q.moveTo(x, y);
    q.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9 + 4, x + Math.cos(a) * 17, y + Math.sin(a) * 17);
    q.stroke();
  }
  KRUME = textur(c);
  KRUME.wrapS = KRUME.wrapT = THREE.RepeatWrapping;
  return KRUME;
}
// the top of the slab, drawn in metres: x −w … w, y −l … l (y up)
function flaeche(w, l) {
  const B = 512,
    H = 1024,
    [c, q] = bild(B, H),
    R = rng(1987),
    z = (a, b) => a + (b - a) * R();
  q.setTransform(B / (2 * w), 0, 0, -H / (2 * l), B / 2, H / 2);
  const fleck = (x, y, r, farbe, alpha, lang = 1) => {
    q.globalAlpha = alpha;
    q.fillStyle = farbe;
    q.beginPath();
    q.ellipse(x, y, r * lang, r, R() * 3.14, 0, 6.2832);
    q.fill();
  };
  q.fillStyle = '#7a766b';
  q.fillRect(-w, -l, 2 * w, 2 * l);
  // damp and dry, broad and faint; the grain of the gravel in it where the skin has worn off
  for (let i = 0; i < 90; i++) fleck(z(-w, w), z(-l, l), z(0.12, 0.6), R() < 0.55 ? '#4d4a40' : '#a39e90', 0.11, 1.5);
  for (let i = 0; i < 1500; i++) {
    const h = z(0.6, 1.35);
    fleck(z(-w, w), z(-l, l), z(0.002, 0.0065), `rgb(${(122 * h) | 0},${(116 * h) | 0},${(104 * h) | 0})`, 0.55, 1.3);
  }
  // two tracks rubbed pale by wheels
  for (const s of [-1, 1])
    for (let i = 0; i < 46; i++) fleck(s * 0.7 + z(-0.12, 0.12), z(-l, l), z(0.05, 0.13), '#aea899', 0.1, 2.2);
  const riss = (x, y, a, n, dick) => {
    q.globalAlpha = 0.75;
    q.strokeStyle = '#38352d';
    q.lineWidth = dick;
    q.beginPath();
    q.moveTo(x, y);
    for (let i = 0; i < n; i++) {
      a += z(-0.55, 0.55);
      x += Math.cos(a) * 0.09;
      y += Math.sin(a) * 0.09;
      q.lineTo(x, y);
      if (R() < 0.35) fleck(x, y, z(0.008, 0.02), '#4d5a2a', 0.7);
      q.globalAlpha = 0.75;
    }
    q.stroke();
  };
  riss(-w, -l * 0.72, 0.3, 17, 0.01);
  riss(w * 0.2, l, -1.9, 14, 0.008);
  riss(w, l * 0.12, 2.8, 12, 0.008);
  // moss: thick along the edges, thinner inwards, between the tracks, full in the two joints
  const MOOS = ['#46522a', '#566231', '#66703a', '#3b4724', '#717a45'],
    // a tuft: a handful of small patches that run into each other, ragged at the rim
    polster = (x, y, r) => {
      const f = MOOS[(R() * 5) | 0],
        n = 3 + ((r * 260) | 0);
      for (let i = 0; i < n; i++) {
        const a = R() * 6.28,
          q = r * 1.5 * Math.sqrt(R());
        fleck(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8, r * z(0.16, 0.5), f, z(0.35, 0.85), z(1, 1.9));
      }
    };
  for (const s of [-1, 1]) {
    const y0 = (s * l) / 3;
    q.globalAlpha = 0.9;
    q.strokeStyle = '#33322a';
    q.lineWidth = 0.02;
    q.beginPath();
    for (let i = 0; i <= 20; i++) q[i ? 'lineTo' : 'moveTo'](-w + (2 * w * i) / 20, y0 + 0.006 * Math.sin(i * 2.7 + s));
    q.stroke();
    for (let i = 0; i < 90; i++) polster(z(-w, w), y0 + z(-0.018, 0.018), z(0.006, 0.022));
  }
  for (let i = 0; i < 1500; i++) {
    const tief = 0.42 * R() * R() * R(),
      lang = R() < 0.78,
      s = R() < 0.5 ? -1 : 1,
      t = z(-1, 1);
    // (in tufts: not everywhere alike)
    if (R() < 0.3 + 0.4 * Math.sin(t * 9 + s * 2)) continue;
    polster(lang ? s * (w - tief) : t * w, lang ? t * l : s * (l - tief), z(0.012, 0.045) * (1 - tief));
  }
  for (let i = 0; i < 46; i++) polster(z(-0.28, 0.28), z(-l, l), z(0.006, 0.018));
  // blades and leaves the wind has left
  q.lineWidth = 0.004;
  for (let i = 0; i < 60; i++) {
    const x = z(-w, w),
      y = z(-l, l),
      a = R() * 6.28;
    q.globalAlpha = 0.7;
    q.strokeStyle = R() < 0.6 ? '#9a8c5c' : '#6f7a3c';
    q.beginPath();
    q.moveTo(x, y);
    q.lineTo(x + Math.cos(a) * z(0.04, 0.12), y + Math.sin(a) * z(0.04, 0.12));
    q.stroke();
    if (i % 5 === 0) fleck(x, y, z(0.014, 0.024), '#7d5c34', 0.85, 1.7);
  }
  return textur(c);
}
// how much of the edge has crumbled away at t along it (m); k: which edge
const bruch = (t, k) =>
  0.006 +
  0.045 * Math.max(0, Math.sin(t * 2.3 + k * 2.1) * Math.sin(t * 6.1 + k)) +
  0.01 * Math.abs(Math.sin(t * 19 + k * 5));
function netz(P, U, I, m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const me = new THREE.Mesh(g, m);
  me.receiveShadow = true;
  return me;
}
export function betonplatte(w, l, prof) {
  // ---- the slab's top: a net, its edges broken and rounded, not quite level; its rim goes down into the grass ----
  const X = [0, 0.012, 0.04, 0.2, 0.4, 0.6, 0.8, 0.96, 0.988, 1],
    ny = 30,
    Y = [0, 0.005, 0.016, ...Array.from({ length: ny - 1 }, (_, i) => 0.016 + (0.968 * (i + 1)) / ny), 0.984, 0.995, 1],
    P = [],
    U = [],
    I = [],
    n = X.length,
    rund = (i, m) => [0.02, 0.006][Math.min(i, m - 1 - i)] || 0,
    dazu = (x, y, h) => {
      P.push(x, h, -y);
      U.push((x + w) / (2 * w), (y + l) / (2 * l));
    };
  Y.forEach((v, j) =>
    X.forEach((u, i) => {
      const y0 = -l + 2 * l * v,
        x0 = -w + bruch(y0, 0),
        x = x0 + (w - bruch(y0, 1) - x0) * u,
        ya = -l + bruch(x, 2),
        y = ya + (l - bruch(x, 3) - ya) * v;
      dazu(
        x,
        y,
        0.06 - Math.max(rund(i, n), rund(j, Y.length)) + 0.003 * Math.sin(x * 2.1 + y * 1.7) * Math.sin(y * 0.9)
      );
      if (i && j) {
        const a = (j - 1) * n + i - 1;
        I.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
      }
    })
  );
  const um = [];
  for (let i = 0; i < n; i++) um.push(i);
  for (let j = 1; j < Y.length; j++) um.push(j * n + n - 1);
  for (let i = n - 2; i >= 0; i--) um.push((Y.length - 1) * n + i);
  for (let j = Y.length - 2; j > 0; j--) um.push(j * n);
  const k0 = P.length / 3;
  for (const k of um) dazu(P[k * 3], -P[k * 3 + 2], -0.02);
  um.forEach((k, i) => {
    const j = (i + 1) % um.length;
    I.push(k, k0 + i, k0 + j, k, k0 + j, um[j]);
  });
  const platte = netz(P, U, I, plain({ color: 0xffffff, roughness: 0.96, map: flaeche(w, l) }));
  // ---- where the lawn begins: earth over the edge, ragged, running out into the grass – not where the banks of the brook go down beside it ----
  let ab = l;
  while (ab > 0.4 && prof(ab - 0.1) > -0.015 && prof(0.1 - ab) > -0.015) ab -= 0.1;
  const E = [],
    F = [],
    J = [],
    R = rng(52);
  for (const s of [-1, 1]) {
    const ecke = 0.12,
      W = [];
    // down one side, round the end, up the other side: [point, outwards]
    for (let y = ab; y < l - ecke; y += 0.13) W.push([-w, s * y, -1, 0]);
    for (const a of [15, 45, 75]) {
      const c = Math.cos((a * Math.PI) / 180),
        d = Math.sin((a * Math.PI) / 180);
      W.push([-w + ecke * (1 - c), s * (l - ecke * (1 - d)), -c, s * d]);
    }
    for (let x = -w + ecke; x <= w - ecke; x += 0.13) W.push([x, s * l, 0, s]);
    for (const a of [75, 45, 15]) {
      const c = Math.cos((a * Math.PI) / 180),
        d = Math.sin((a * Math.PI) / 180);
      W.push([w - ecke * (1 - c), s * (l - ecke * (1 - d)), c, s * d]);
    }
    for (let y = l - ecke; y >= ab; y -= 0.13) W.push([w, s * y, 1, 0]);
    const e0 = E.length / 3;
    W.forEach(([x, y, a, b], i) => {
      const f = Math.min(1, Math.min(i, W.length - 1 - i) / 3), // (it ends in a point, not in a cut)
        q = 0.5 + 0.5 * Math.sin(i * 0.9 + s) * Math.sin(i * 0.37 + 2 * s);
      for (const [d, h] of [
        [-0.045 * f - 0.05 * q * R() * f, 0.063],
        [0.02 + 0.05 * q * f, 0.036],
        [0.05 + (0.05 + 0.17 * q + 0.05 * R()) * f, -0.014],
      ]) {
        const px = x + a * d,
          py = y + b * d;
        E.push(px, h, -py);
        F.push(px * 2, py * 2);
      }
      if (i)
        for (const o of [0, 1]) {
          const k = e0 + (i - 1) * 3 + o;
          if (s > 0) J.push(k, k + 3, k + 4, k, k + 4, k + 1);
          else J.push(k, k + 4, k + 3, k, k + 1, k + 4);
        }
    });
  }
  const moos = plain({ color: 0xffffff, roughness: 1, map: krume() });
  moos.color.setRGB(1.35, 1.8, 0.95); // (overgrown: the same earth, olive with moss)
  const rand = netz(E, F, J, moos);
  return { platte, rand };
}
// ---------------- v25-blick: the steps down to the brook ----------------
// (they were five sharp boxes with a stretched picture, and as the bank falls away under each of them one saw through below: they hung in the air)
// (natur-start: some twenty-five thousand dabs of the brush – painted once a version, boot/laden_vorrat.js)
const trittbild = L =>
  textur(
    LADEVORRAT.bild('tritt ' + JSON.stringify(L.map(s => [s.w, s.t, !!s.stein])), 512, 1024, q => maleTritt(q, L))
  );
function maleTritt(q, L) {
  const B = 512,
    H = 1024,
    n = L.length,
    R = rng(7207),
    z = (a, b) => a + (b - a) * R();
  L.forEach((s, k) => {
    // one strip of the picture for each: x −w … w, y −t (to the water) … t
    q.setTransform(B / (2 * s.w), 0, 0, H / n / (2 * s.t), B / 2, ((k + 0.5) * H) / n);
    q.save();
    q.beginPath();
    q.rect(-s.w, -s.t, 2 * s.w, 2 * s.t);
    q.clip();
    const fleck = (x, y, r, farbe, alpha, lang = 1, dreh = R() * 3.14) => {
      q.globalAlpha = alpha;
      q.fillStyle = farbe;
      q.beginPath();
      q.ellipse(x, y, r * lang, r, dreh, 0, 6.2832);
      q.fill();
    };
    const h0 = z(0.9, 1.08),
      ton = (h, st = s.stein) =>
        `rgb(${((st ? 112 : 134) * h * h0) | 0},${((st ? 103 : 129) * h * h0) | 0},${((st ? 90 : 115) * h * h0) | 0})`;
    q.fillStyle = ton(1);
    q.fillRect(-s.w, -s.t, 2 * s.w, 2 * s.t);
    for (let i = 0; i < 46; i++)
      fleck(z(-s.w, s.w), z(-s.t, s.t), z(0.03, 0.14), ton(R() < 0.5 ? 0.66 : 1.3), 0.12, 1.6);
    // the grain; in a natural stone its layers
    for (let i = 0; i < 1500; i++) fleck(z(-s.w, s.w), z(-s.t, s.t), z(0.001, 0.0034), ton(z(0.55, 1.45)), 0.6, 1.4);
    if (s.stein)
      for (let i = 0; i < 26; i++)
        fleck(z(-s.w, s.w), z(-s.t, s.t), z(0.003, 0.012), ton(z(0.6, 1.3)), 0.3, 9, z(-0.12, 0.2));
    // where one steps it is rubbed pale, at the back and in the corners earth and moss
    for (let i = 0; i < 26; i++) fleck(z(-0.14, 0.14), z(-0.1, 0.07), z(0.03, 0.09), ton(1.42), 0.08, 1.5);
    const MOOS = ['#46522a', '#566231', '#66703a', '#3b4724'];
    for (let i = 0; i < 700; i++) {
      const seite = R(),
        tief = 0.13 * R() * R(),
        u = z(-1, 1);
      if (R() < 0.35 + 0.4 * Math.sin(u * 7 + k * 2.1)) continue;
      const [x, y] =
          seite < 0.55
            ? [u * s.w, s.t - tief]
            : seite < 0.8
              ? [(k % 2 ? 1 : -1) * (s.w - tief), u * s.t]
              : [u * s.w, tief - s.t],
        f = R() < 0.2 ? '#453c2c' : MOOS[(R() * 4) | 0],
        m = z(0.006, 0.02);
      // (a tuft: many small dabs that run into each other, not one leaf-sized spot)
      for (let j = 0; j < 9; j++) fleck(x + z(-m, m), y + z(-0.7 * m, 0.7 * m), z(0.0012, 0.0045), f, z(0.2, 0.6), 1.3);
    }
    for (let i = 0; i < 2; i++)
      fleck(z(-s.w, s.w), z(-s.t, s.t), z(0.006, 0.011), R() < 0.5 ? '#7d5c34' : '#8f7a3c', 0.85, 1.9);
    q.restore();
  });
  q.setTransform(1, 0, 0, 1, 0, 0);
}
export function trittplatten(L, boden, o = {}) {
  const N = o.n || 36,
    nb = o.bilder || L.length,
    P = [],
    U = [],
    I = [],
    E = [],
    F = [],
    J = [],
    R = rng(7205),
    // rings of N points become a skin
    haut = (Q, k0, ringe) => {
      for (let r = 0; r < ringe - 1; r++)
        for (let i = 0; i < N; i++) {
          const a = k0 + r * N + i,
            b = k0 + r * N + ((i + 1) % N);
          Q.push(a, a + N, b, b, a + N, b + N);
        }
    };
  L.forEach((s, k) => {
    // the outline: corners knocked off, the edge crumbled here and there; none lies quite level
    const e = s.stein ? 5 : 14,
      nx = (R() - 0.5) * 0.03,
      ny = (R() - 0.5) * 0.03,
      um = Array.from({ length: N }, (_, i) => {
        const w = (i / N) * 2 * Math.PI,
          c = Math.cos(w),
          d = Math.sin(w),
          g =
            Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(d), e), -1 / e) *
            (1 -
              (s.stein ? 0.05 : 0.018) * R() -
              0.05 * Math.max(0, Math.sin(i * 1.7 + k * 2.3) * Math.sin(i * 0.9 + k)));
        return [c * g, d * g];
      }),
      k0 = P.length / 3,
      dreh = s.um ? -1 : 1,
      dazu = (u, v, h) => {
        P.push(s.x + u * s.w, s.z + h + nx * u + ny * v, s.a + v * s.t);
        U.push(
          0.5 + 0.496 * dreh * Math.max(-1, Math.min(1, u)),
          1 - ((s.bild ?? k) + 0.5 + 0.49 * dreh * Math.max(-1, Math.min(1, v))) / nb
        );
      };
    for (const [ein, h] of [
      [0.014, -s.dick],
      [0, -0.5 * s.dick],
      [0, -0.013],
      [0.009, -0.004],
      [0.034, 0],
      [Math.min(0.15, 0.6 * s.t), -0.002],
    ])
      for (const [u, v] of um) dazu(u * (1 - ein / s.w), v * (1 - ein / s.t), h);
    haut(I, k0, 6);
    dazu(0, 0, -0.005);
    for (let i = 0; i < N; i++) I.push(k0 + 5 * N + i, k0 + 6 * N, k0 + 5 * N + ((i + 1) % N));
    if (!boden) return;
    // what it lies on: earth and small stones, from under its edge out into the grass
    const j0 = E.length / 3;
    for (const r of [0, 1, 2])
      um.forEach(([u, v], i) => {
        const q = 0.5 + 0.5 * Math.sin(i * 1.3 + k * 1.9) * Math.sin(i * 0.5 + k),
          aus = [-0.012, 0.022 + 0.02 * q, 0.06 + 0.07 * q + 0.03 * R()][r],
          x = s.x + u * (s.w + aus),
          a = s.a + v * (s.t + aus),
          fuss = boden(a) - 0.016,
          kopf = s.z - s.dick + 0.012,
          h = r === 0 ? kopf : r === 2 ? fuss : fuss + (kopf - fuss) * (0.45 + 0.2 * q);
        E.push(x, h, a);
        F.push(x * 2, (a + h) * 2);
      });
    haut(J, j0, 3);
  });
  // (outside round: the skins run from below to the top, the earth from the top down)
  for (let i = 0; i < J.length; i += 3) [J[i + 1], J[i + 2]] = [J[i + 2], J[i + 1]];
  const platten = netz(P, U, I, plain({ color: 0xffffff, roughness: 0.94, map: trittbild(L.slice(0, nb)) })),
    boeden = plain({ color: 0xffffff, roughness: 1, map: krume() });
  boeden.color.setRGB(1.15, 1.25, 0.95);
  platten.castShadow = true;
  return boden ? { platten, erde: netz(E, F, J, boeden) } : { platten };
}

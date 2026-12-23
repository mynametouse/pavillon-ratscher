// natur-stauden: a look at the near plants without a browser – a small renderer of triangles on the processor (sun with its shadow, sky light, light
// through the leaves, the shade of the place), for judging shapes and pictures while building them. No three, no page.
//   node tools/garten/stauden_bild.mjs out.png art[:stufe] …            [--nah 0.6] [--hoch 0.35] [--winkel 20] [--b 1100] [--h 760] [--tag 200] [--fein 1] [--reihe] [--atlas]
//   --passend 0.84 --el 27: the camera finds its own distance · --atlas writes the painted cells of these kinds instead; several kinds stand side by side, with --beet they form a planted group
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { GBSTAUDEKIT as K } from '../../viz3/src/gbau/gb_staude_kit.js';
import { GBSTAUDEBAU as SB } from '../../viz3/src/gbau/gb_staude_bau.js';
const arg = process.argv.slice(2),
  out = arg.shift(),
  opt = (n, d) => {
    const i = arg.indexOf('--' + n);
    if (i < 0) return d;
    const v = Number(arg[i + 1]);
    arg.splice(i, 2);
    return v;
  },
  flag = n => {
    const i = arg.indexOf('--' + n);
    if (i >= 0) arg.splice(i, 1);
    return i >= 0;
  };
const nah = opt('nah', 1),
  auge = opt('hoch', 0.5),
  winkel = (opt('winkel', 20) * Math.PI) / 180,
  W = opt('b', 1100),
  H = opt('h', 760),
  tag = opt('tag', 200),
  fein = opt('fein', 1),
  fov = opt('fov', 50),
  sonneW = (opt('sonne', 130) * Math.PI) / 180,
  sonneH = (opt('sonnenhoehe', 45) * Math.PI) / 180,
  ziel = opt('ziel', -1),
  SS = opt('ss', 2),
  schritt = opt('abstand', 0),
  passend = opt('passend', 0), // the group fills this share of the picture, seen from --el degrees above (--nah, --hoch, --ziel do nothing then)
  el = (opt('el', 27) * Math.PI) / 180,
  nurAtlas = flag('atlas'),
  beet = flag('beet');
export function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const T = new Int32Array(256).map((_, n) => {
      for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
      return n;
    }),
    crc = b => {
      let c = -1;
      for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8);
      return (c ^ -1) >>> 0;
    },
    ch = (t, d) => {
      const b = Buffer.concat([Buffer.from(t, 'latin1'), d]),
        o = Buffer.alloc(b.length + 8);
      o.writeUInt32BE(d.length, 0);
      b.copy(o, 4);
      o.writeUInt32BE(crc(b), b.length + 4);
      return o;
    },
    ih = Buffer.alloc(13);
  ih.writeUInt32BE(w, 0);
  ih.writeUInt32BE(h, 4);
  ih[8] = 8;
  ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', deflateSync(raw, { level: 3 })), ch('IEND', Buffer.alloc(0))]);
}
const { ATLAS } = K,
  N = ATLAS.n;
const arten = arg.map(a => a.split(':'));
const t0 = Date.now();
// ---- the plants ----
const PFL = [];
if (nurAtlas) {
  const L = [...new Set(arten.flatMap(([a]) => (SB.ARTEN[a] ? ['bluete', 'samen', 'knospe'].flatMap(st => SB.modell(a, 0, { stufe: st }, 1).zellen) : [a])))].map(n => {
    const t = Date.now();
    ATLAS.male(n);
    const c = ATLAS.zelle(n);
    console.log(n, c.w + '×' + c.h, Date.now() - t, 'ms');
    return c;
  });
  let x = 8,
    y = 8,
    zh = 0;
  const pos = L.map(c => {
      const f = Math.max(1, Math.round(300 / Math.max(c.w, c.h)));
      if (x + c.w * f + 8 > 1500) {
        x = 8;
        y += zh + 8;
        zh = 0;
      }
      const p = [x, y, f];
      x += c.w * f + 8;
      zh = Math.max(zh, c.h * f);
      return p;
    }),
    B = 1500,
    HH = y + zh + 8,
    I = new Uint8Array(B * HH * 4);
  for (let i = 0; i < B * HH; i++) {
    const q = ((i % B >> 4) + (Math.floor(i / B) >> 4)) & 1 ? 58 : 70;
    I[i * 4] = I[i * 4 + 1] = I[i * 4 + 2] = q;
    I[i * 4 + 3] = 255;
  }
  L.forEach((c, k) => {
    const [px, py, f] = pos[k];
    for (let yy = 0; yy < c.h * f; yy++)
      for (let xx = 0; xx < c.w * f; xx++) {
        const s = ((c.y + c.h - 1 - Math.floor(yy / f)) * N + c.x + Math.floor(xx / f)) * 4,
          d = ((py + yy) * B + px + xx) * 4,
          a = ATLAS.px[s + 3] / 255;
        for (let j = 0; j < 3; j++) I[d + j] = I[d + j] * (1 - a) + ATLAS.px[s + j] * a;
      }
  });
  writeFileSync(out, png(B, HH, I));
  console.log('Atlas voll zu', ATLAS.voll.toFixed(2));
  process.exit(0);
}
let xx = 0;
arten.forEach(([a, st], i) => {
  const A = SB.ARTEN[a],
    m = SB.modell(a, i % 3, st && isNaN(+st) ? { stufe: st } : { tag: st ? +st : tag }, fein);
  if (!m) return console.log(a, 'nichts da');
  const b = (schritt || A.breit) * (beet ? 0.72 : 1.05);
  if (i) xx += b / 2;
  const n = Math.ceil(Math.sqrt(arten.length));
  PFL.push({ m, x: beet ? ((i % n) - (n - 1) / 2) * b + 0.12 * Math.sin(i * 7) : xx, z: beet ? (Math.floor(i / n) - (n - 1) / 2) * b * 0.9 + 0.1 * Math.cos(i * 5) : 0, w: i * 1.3, a });
  xx += b / 2;
  console.log(a, st || tag, 'Dreiecke', m.tris, 'Höhe', m.hoch.toFixed(2), 'Breite', (2 * m.breit).toFixed(2), 'Blüten', m.blueten.length);
});
if (!beet) for (const p of PFL) p.x -= xx / 2;
const zellen = new Set(PFL.flatMap(p => p.m.zellen));
for (const z of zellen) ATLAS.male(z);
console.log('gemalt', zellen.size, 'Zellen', Date.now() - t0, 'ms');
// ---- the pictures in all sizes ----
const MIP = [{ n: N, h: ATLAS.m, px: ATLAS.px }],
  NIP = [{ n: N / 2, h: ATLAS.m / 2, px: ATLAS.nx }],
  halb = ({ n, h, px }) => {
    const m = n >> 1,
      hh = h >> 1,
      o = new Uint8Array(m * hh * 4);
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < m; x++) {
        const i = (y * 2 * n + x * 2) * 4;
        for (let j = 0; j < 4; j++) o[(y * m + x) * 4 + j] = (px[i + j] + px[i + 4 + j] + px[i + n * 4 + j] + px[i + n * 4 + 4 + j] + 2) >> 2;
      }
    return { n: m, h: hh, px: o };
  };
for (let i = 0; i < 7; i++) MIP.push(halb(MIP[i]));
for (let i = 0; i < 6; i++) NIP.push(halb(NIP[i]));
const LIN = new Float32Array(256).map((_, i) => K.lin1(i / 255)),
  T4 = new Float32Array(4);
function tex(M, lod, u, v, srgb) {
  const L = M[Math.max(0, Math.min(M.length - 1, Math.round(lod)))],
    n = L.n,
    x = u * n - 0.5,
    y = v * L.h - 0.5,
    x0 = Math.floor(x),
    y0 = Math.floor(y),
    fx = x - x0,
    fy = y - y0;
  T4[0] = T4[1] = T4[2] = T4[3] = 0;
  for (let k = 0; k < 4; k++) {
    const X = (x0 + (k & 1)) & (n - 1),
      Y = Math.min(L.h - 1, Math.max(0, y0 + (k >> 1))),
      w = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy),
      i = (Y * n + X) * 4;
    for (let j = 0; j < 3; j++) T4[j] += (srgb ? LIN[L.px[i + j]] : L.px[i + j] / 255) * w;
    T4[3] += (L.px[i + 3] / 255) * w;
  }
}
// ---- drawing triangles: mat(x, y, z) → [sx, sy, depth, 1/w]; pixel(i, b0, b1, b2, …) ----
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  { norm, kreuz } = K;
function szene(cam, w, h, fn) {
  // cam: { e, r, u, f, persp: focal px | 0, s: px per metre (parallel) }
  const V = new Float32Array(16 * 3);
  for (const p of PFL) {
    const { m } = p,
      c = Math.cos(p.w),
      s = Math.sin(p.w),
      n = m.n,
      S = new Float32Array(n * 4),
      WP = new Float32Array(n * 3),
      WN = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = m.pos[i * 3],
        y = m.pos[i * 3 + 1],
        z = m.pos[i * 3 + 2],
        nx = m.nor[i * 3],
        ny = m.nor[i * 3 + 1],
        nz = m.nor[i * 3 + 2];
      let q = [x * c - z * s + p.x, y, x * s + z * c + p.z],
        nn = [nx * c - nz * s, ny, nx * s + nz * c];
      const br = m.zus[i * 4 + 1];
      if (br !== 0) {
        const vd = cam.persp ? norm(sub(cam.e, q)) : [-cam.f[0], -cam.f[1], -cam.f[2]],
          sd = norm(kreuz(nn, vd)),
          k = Math.sign(br);
        q = [q[0] + sd[0] * br, q[1] + sd[1] * br, q[2] + sd[2] * br];
        const fr = norm(kreuz(sd, nn));
        nn = norm([fr[0] * 0.75 + sd[0] * k * 0.8, fr[1] * 0.75 + sd[1] * k * 0.8, fr[2] * 0.75 + sd[2] * k * 0.8]);
      }
      WP.set(q, i * 3);
      WN.set(nn, i * 3);
      const d = sub(q, cam.e),
        X = dot(d, cam.r),
        Y = dot(d, cam.u),
        Z = dot(d, cam.f),
        iw = cam.persp ? 1 / Math.max(Z, 1e-3) : 1,
        k = cam.persp ? cam.persp * iw : cam.s;
      S[i * 4] = w / 2 + X * k;
      S[i * 4 + 1] = h / 2 - Y * k;
      S[i * 4 + 2] = Z;
      S[i * 4 + 3] = iw;
    }
    const I = m.idx;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t],
        b = I[t + 1],
        d = I[t + 2];
      if (S[a * 4 + 2] < 0.03 || S[b * 4 + 2] < 0.03 || S[d * 4 + 2] < 0.03) continue;
      const ax = S[a * 4],
        ay = S[a * 4 + 1],
        bx = S[b * 4],
        by = S[b * 4 + 1],
        cx = S[d * 4],
        cy = S[d * 4 + 1],
        A = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(A) < 1e-6) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))),
        x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))),
        y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))),
        y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
      if (x1 < x0 || y1 < y0) continue;
      // the picture's size on the screen → which of its smaller copies
      const ua = m.uv[a * 2] * N,
        va = m.uv[a * 2 + 1] * ATLAS.m,
        tA = Math.abs((m.uv[b * 2] * N - ua) * (m.uv[d * 2 + 1] * ATLAS.m - va) - (m.uv[d * 2] * N - ua) * (m.uv[b * 2 + 1] * ATLAS.m - va)),
        lod = 0.5 * Math.log2(Math.max(1e-6, tA / Math.abs(A))) + 0.0;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5,
            py = y + 0.5;
          let w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / A,
            w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / A,
            w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const iw = w0 * S[a * 4 + 3] + w1 * S[b * 4 + 3] + w2 * S[d * 4 + 3];
          w0 *= S[a * 4 + 3] / iw;
          w1 *= S[b * 4 + 3] / iw;
          w2 *= S[d * 4 + 3] / iw;
          fn(y * w + x, w0 * S[a * 4 + 2] + w1 * S[b * 4 + 2] + w2 * S[d * 4 + 2], m, a, b, d, w0, w1, w2, lod, WP, WN);
        }
    }
  }
}
const uvAt = (m, a, b, d, w0, w1, w2) => [m.uv[a * 2] * w0 + m.uv[b * 2] * w1 + m.uv[d * 2] * w2, m.uv[a * 2 + 1] * w0 + m.uv[b * 2 + 1] * w1 + m.uv[d * 2 + 1] * w2];
// ---- the sun's shadow ----
const sonne = norm([Math.cos(sonneW) * Math.cos(sonneH), Math.sin(sonneH), Math.sin(sonneW) * Math.cos(sonneH)]),
  mitte = [0, 0.3, 0],
  RS = Math.max(1.1 + (beet ? 0.6 : xx / 2), ...PFL.map(p => Math.hypot(p.x, p.z) + p.m.breit + 0.3 + p.m.hoch * 0.6)),
  SM = 1600,
  sr = norm(kreuz([0, 1, 0], sonne)),
  scam = { e: [mitte[0] + sonne[0] * 5, mitte[1] + sonne[1] * 5, mitte[2] + sonne[2] * 5], r: sr, u: norm(kreuz(sonne, sr)), f: [-sonne[0], -sonne[1], -sonne[2]], persp: 0, s: SM / 2 / RS },
  SD = new Float32Array(SM * SM).fill(1e9);
szene(scam, SM, SM, (i, z, m, a, b, d, w0, w1, w2, lod) => {
  if (z >= SD[i]) return;
  const [u, v] = uvAt(m, a, b, d, w0, w1, w2);
  tex(MIP, lod, u, v, false);
  if (T4[3] * (1 + 0.25 * Math.max(0, lod)) > 0.45) SD[i] = z;
});
function schatten(p) {
  const q = sub(p, scam.e),
    x = SM / 2 + dot(q, scam.r) * scam.s,
    y = SM / 2 - dot(q, scam.u) * scam.s,
    z = dot(q, scam.f) - 0.006;
  let s = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const X = Math.round(x + i * 1.6),
        Y = Math.round(y + j * 1.6);
      s += X < 0 || Y < 0 || X >= SM || Y >= SM || SD[Y * SM + X] > z ? 1 : 0;
    }
  return s / 9;
}
// the camera of --passend: its direction is given; its place, so that what it sees of the plants lies in the middle and fills the picture
function einpassen() {
  const f = [-Math.sin(winkel) * Math.cos(el), -Math.sin(el), -Math.cos(winkel) * Math.cos(el)],
    r = norm(kreuz(f, [0, 1, 0])),
    u = kreuz(r, f),
    ty = Math.tan((fov * Math.PI) / 360) * passend,
    tx = (ty * W) / H,
    L = [];
  for (const p of PFL) {
    const c = Math.cos(p.w),
      s = Math.sin(p.w);
    for (let i = 0; i < p.m.n; i += 3) L.push([p.x + p.m.pos[i * 3] * c - p.m.pos[i * 3 + 2] * s, p.m.pos[i * 3 + 1], p.z + p.m.pos[i * 3] * s + p.m.pos[i * 3 + 2] * c]);
  }
  let m = [0, hm() * 0.5, 0],
    d = 3;
  for (let k = 0; k < 12; k++) {
    let x0 = 9,
      x1 = -9,
      y0 = 9,
      y1 = -9;
    for (const P of L) {
      const q = sub(P, m),
        z = d + dot(q, f),
        X = dot(q, r) / z,
        Y = dot(q, u) / z;
      x0 = Math.min(x0, X);
      x1 = Math.max(x1, X);
      y0 = Math.min(y0, Y);
      y1 = Math.max(y1, Y);
    }
    const mx = ((x0 + x1) / 2) * d,
      my = ((y0 + y1) / 2) * d;
    m = m.map((v, j) => v + r[j] * mx + u[j] * my);
    d *= Math.max((x1 - x0) / 2 / tx, (y1 - y0) / 2 / ty) ** 0.9;
  }
  return [m.map((v, j) => v - f[j] * d), f];
}
function hm() {
  return Math.max(...PFL.map(p => p.m.hoch));
}
// ---- the picture ----
const w = W * SS,
  h = H * SS,
  zy = ziel >= 0 ? ziel : hm() * 0.52,
  [e, f] = passend ? einpassen() : [[Math.sin(winkel) * (nah + 0.2), auge, Math.cos(winkel) * (nah + 0.2)], null].map((q, i, L) => (i ? norm(sub([0, zy, 0], L[0])) : q)),
  r = norm(kreuz(f, [0, 1, 0])),
  cam = { e, r, u: kreuz(r, f), f, persp: h / 2 / Math.tan((fov * Math.PI) / 360) },
  Z = new Float32Array(w * h).fill(1e9),
  C = new Float32Array(w * h * 3),
  SUN = [3.1, 2.86, 2.45],
  HIM = [0.62, 0.74, 0.95],
  BOD = [0.3, 0.27, 0.19];
// ground and sky
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const d = norm([0, 1, 2].map(j => f[j] * cam.persp + r[j] * (x - w / 2) - cam.u[j] * (y - h / 2))),
      i = (y * w + x) * 3;
    if (d[1] < -0.01) {
      const t = -e[1] / d[1],
        p = [e[0] + d[0] * t, 0, e[2] + d[2] * t];
      if (t < (passend ? 80 : 14)) {
        const n = K.rausch(p[0] * 60, p[2] * 60) * 0.5 + K.rausch(p[0] * 190 + 9, p[2] * 190) * 0.5,
          q = 0.5 + n,
          s = Math.hypot(p[0], p[2]) < RS + 1 ? schatten([p[0], 0.004, p[2]]) : 1;
        for (let j = 0; j < 3; j++) C[i + j] = [0.075, 0.05, 0.034][j] * q * (SUN[j] * sonne[1] * s + HIM[j] * 0.8);
        Z[y * w + x] = t * dot(d, f);
        continue;
      }
    }
    const g = Math.max(0, d[1]);
    C[i] = 0.16 + 0.1 * g;
    C[i + 1] = 0.24 + 0.14 * g;
    C[i + 2] = 0.14 + 0.5 * g;
  }
let nd = 0;
szene(cam, w, h, (i, z, m, a, b, d, w0, w1, w2, lod, WP, WN) => {
  if (z >= Z[i]) return;
  const [u, v] = uvAt(m, a, b, d, w0, w1, w2);
  tex(MIP, lod, u, v, true);
  if (T4[3] * (1 + 0.25 * Math.max(0, lod)) < 0.45) return;
  Z[i] = z;
  nd++;
  const F = m.far,
    al = [0, 1, 2].map(j => T4[j] * (F[a * 4 + j] * w0 + F[b * 4 + j] * w1 + F[d * 4 + j] * w2)),
    ao = F[a * 4 + 3] * w0 + F[b * 4 + 3] * w1 + F[d * 4 + 3] * w2;
  tex(NIP, lod - 1, u, v, false);
  const nx = T4[0] * 2 - 1,
    ny = T4[1] * 2 - 1,
    durch = T4[2] * m.zus[a * 4 + 3],
    glanz = T4[3] * m.zus[a * 4 + 2],
    band = m.zus[a * 4 + 1] !== 0,
    P = [0, 1, 2].map(j => WP[a * 3 + j] * w0 + WP[b * 3 + j] * w1 + WP[d * 3 + j] * w2);
  let n = norm([0, 1, 2].map(j => WN[a * 3 + j] * w0 + WN[b * 3 + j] * w1 + WN[d * 3 + j] * w2));
  // the picture's directions on the triangle
  const e1 = [0, 1, 2].map(j => WP[b * 3 + j] - WP[a * 3 + j]),
    e2 = [0, 1, 2].map(j => WP[d * 3 + j] - WP[a * 3 + j]),
    du1 = m.uv[b * 2] - m.uv[a * 2],
    du2 = m.uv[d * 2] - m.uv[a * 2],
    dv1 = m.uv[b * 2 + 1] - m.uv[a * 2 + 1],
    dv2 = m.uv[d * 2 + 1] - m.uv[a * 2 + 1],
    det = du1 * dv2 - du2 * dv1 || 1e-12,
    T = norm([0, 1, 2].map(j => (e1[j] * dv2 - e2[j] * dv1) / det)),
    B = norm([0, 1, 2].map(j => (e2[j] * du1 - e1[j] * du2) / det)),
    vd = norm(sub(e, P));
  if (!band && dot(kreuz(e1, e2), n) * dot(kreuz(e1, e2), vd) < 0 && dot(n, vd) < 0) n = [-n[0], -n[1], -n[2]];
  else if (dot(n, vd) < 0 && !band) n = [-n[0], -n[1], -n[2]];
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  n = norm([0, 1, 2].map(j => T[j] * nx + B[j] * ny + n[j] * nz));
  const nl = dot(n, sonne),
    s = schatten(P) * (0.45 + 0.55 * ao),
    hw = 0.5 + 0.5 * n[1],
    hh = norm([0, 1, 2].map(j => vd[j] + sonne[j])),
    sp = Math.pow(Math.max(0, dot(n, hh)), 22) * 0.16 * glanz * s * (nl > 0 ? 1 : 0),
    fr = Math.pow(1 - Math.max(0, dot(n, vd)), 4) * 0.05 * glanz * ao;
  for (let j = 0; j < 3; j++) {
    const q = Math.pow(al[j], 0.8) * [0.95, 1.05, 0.45][j]; // light that came through a leaf is yellower
    C[i * 3 + j] = al[j] * (Math.max(0, nl) * s * SUN[j] + (HIM[j] * hw + BOD[j] * (1 - hw)) * ao) + q * durch * 0.62 * Math.max(0, -nl) * s * SUN[j] + (sp * SUN[j] + fr * HIM[j]);
  }
});
const I = new Uint8Array(W * H * 4),
  aces = x => Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    let R = 0,
      G = 0,
      Bl = 0;
    for (let j = 0; j < SS; j++)
      for (let k = 0; k < SS; k++) {
        const i = ((y * SS + j) * w + x * SS + k) * 3;
        R += aces(C[i] * 0.8);
        G += aces(C[i + 1] * 0.8);
        Bl += aces(C[i + 2] * 0.8);
      }
    const o = (y * W + x) * 4,
      q = SS * SS;
    [R, G, Bl].forEach((c, j) => (I[o + j] = Math.round(255 * Math.pow(c / q, 1 / 2.2))));
    I[o + 3] = 255;
  }
writeFileSync(out, png(W, H, I));
console.log('fertig', Date.now() - t0, 'ms');

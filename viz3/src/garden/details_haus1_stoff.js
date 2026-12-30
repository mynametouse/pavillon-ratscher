// ===================== natur-haus1: cloth (HS) – cushions with seams, blankets with folds and fringes, towels, coats, hats and shoes for the rooms of today =====================
// Falko, 23.12.2026: the houses inside „wesentlich detaillierter … liebevoll ausgestattet und realistisch … dass man sich einfach grundsätzlich wohlfühlen kann“.
// One picture of 512 px holds all the fabrics (crochet, plaid, cross-stitch, knitting, corduroy …), painted here stitch by stitch; every piece of
// cloth is a surface of its own with folds where it hangs and hollows where it is pressed, its UVs on one field of the picture – so all cloth of
// a building is one mesh. Nothing here is a box. Metres, in the frame of the group (x, y, z up), as in garden/details_haus1_dinge.js.
import * as THREE from 'three';
import { V } from '../core/head.js';
import { LADEVORRAT } from '../boot/laden_vorrat.js'; // natur-start
import { ANISO, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { KM, put, rng } from './garten_kit.js';
import { HAUS1 } from './details_haus1.js';
export const HS = (() => {
  const { F, draht, zyl, kugel, lathe } = HAUS1,
    N = { cast: false };
  // ---------------- the picture of the fabrics ----------------
  const SN = 512,
    SF = {
      granny: [0, 0, 200, 200], // crocheted squares, 5 × 5
      plaid: [200, 0, 150, 150], // a woollen plaid
      kreuz: [350, 0, 120, 120], // linen with a cross-stitched flower
      tuch1: [0, 200, 110, 150], // tea towel: blue stripes
      tuch2: [110, 200, 110, 150], // tea towel: red border, waffle weave
      strick: [220, 150, 128, 128], // cream knitting, cables
      strick2: [350, 120, 120, 120], // rust-red knitting
      flanell: [220, 278, 128, 128], // a checked shirt
      cord: [350, 240, 100, 100], // brown corduroy
      leinen: [450, 240, 62, 62], // natural linen
      loden: [0, 350, 110, 110], // green loden, herringbone
      bunt: [110, 350, 110, 110], // patchwork of small prints
      filz: [450, 302, 62, 62], // grey felt
      jeans: [350, 340, 100, 100], // washed blue
      frottee: [220, 406, 104, 104], // terry towel, sage
      saum: [470, 0, 42, 240], // a woven ribbon (borders, straps)
      sofa: [326, 440, 72, 72], // coarse upholstery, nearly white: multiplied by the sofa's colour
      fell: [0, 462, 160, 50], // a tabby cat's fur: along the body to the right, the belly at both edges
    };
  const HA = (x, y, s) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255],
    mal = (c, k) => [c[0] * k, c[1] * k, c[2] * k],
    misch = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // a flower and two leaves for the cross-stitch, one letter a stitch
  const MOTIV = [
    '.......r.......',
    '.....rrrrr.....',
    '....rrrgrrr....',
    '...rrrgggrrr...',
    '....rrrgrrr....',
    '.....rrrrr.....',
    '.b.....b.....b.',
    '.bb....b....bb.',
    '..bbb..b..bbb..',
    '...bbb.b.bbb...',
    '.....bbbbb.....',
    '.......b.......',
    '.r.r.r.b.r.r.r.',
    '..r.r..b..r.r..',
    '...............',
  ];
  // pure: the picture as bytes, row 0 at the bottom (test/unit/natur_haus1.test.mjs)
  function malen() {
    const D = new Uint8Array(SN * SN * 4).fill(255);
    const feld = (k, fn) => {
      const [x0, y0, w, h] = SF[k];
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const c = fn(x, y, w, h),
            i = ((SN - 1 - y0 - y) * SN + x0 + x) * 4;
          for (let j = 0; j < 3; j++) D[i + j] = Math.max(0, Math.min(255, c[j]));
        }
    };
    const webe = (x, y, s = 1) =>
      (((x + y) & 1 ? 0.92 : 1) + (HA(x, y, s) - 0.5) * 0.09) * (0.97 + 0.06 * HA(x, 0, s + 1));
    const G = [0xb8433a, 0x2f6f73, 0xd79a2f, 0x6d7f3f, 0x9a4f78, 0x3f5f8f, 0xc9703a].map(rgb),
      creme = rgb(0xe9dfc8);
    feld('granny', (x, y) => {
      const s = 40,
        i = Math.floor(x / s),
        j = Math.floor(y / s),
        dx = (x % s) - s / 2 + 0.5,
        dy = (y % s) - s / 2 + 0.5,
        ax = Math.abs(dx),
        ay = Math.abs(dy),
        d = Math.max(ax, ay) + Math.min(ax, ay) * 0.12,
        r = Math.floor(d / 4.6),
        k = Math.floor(HA(i, j, 3) * 7),
        c = r >= 4 ? creme : r === 0 ? rgb(0xe3b83c) : G[(k + (r > 2 ? 3 : 0)) % 7],
        // clusters of three stitches along the ring, a gap between them
        t = (ax > ay ? dy : dx) / 5.2 + r * 0.5,
        f = Math.abs(t - Math.round(t)) * 2,
        rand = Math.abs(d / 4.6 - r - 0.5) * 2;
      return mal(
        c,
        (0.72 + 0.3 * Math.sqrt(1 - rand * rand * 0.85)) * (f > 0.82 ? 0.66 : 1) * (0.94 + 0.12 * HA(x, y, 4))
      );
    });
    feld('plaid', (x, y) => {
      const B = [
          [0, 22, 0x4d5b3a],
          [22, 26, 0xc9a04a],
          [26, 46, 0x74402f],
          [46, 48, 0xe6dcc4],
          [48, 62, 0x4d5b3a],
          [62, 75, 0x2f3b33],
        ],
        b = v => rgb((B.find(q => v % 75 < q[1]) || B[5])[2]),
        t = (x + y) % 4 < 2;
      return mal(misch(b(x), b(y), t ? 0.72 : 0.28), 0.88 + 0.18 * HA(x, y, 5));
    });
    feld('kreuz', (x, y) => {
      const u = Math.floor((x - 22) / 5),
        v = Math.floor((y - 22) / 5),
        c = MOTIV[v] && MOTIV[v][u],
        lx = x - 22 - u * 5,
        ly = y - 22 - v * 5,
        kreuz = Math.abs(lx - ly) < 1.4 || Math.abs(lx + ly - 4) < 1.4,
        rand = Math.min(x, y, 119 - x, 119 - y);
      let q = mal(rgb(0xddd2ba), webe(x, y, 7));
      if (c && c !== '.' && kreuz)
        q = mal(c === 'r' ? rgb(0xa9322c) : c === 'g' ? rgb(0xd9a531) : rgb(0x3f6b45), 0.86 + 0.2 * HA(x, y, 8));
      if (rand >= 9 && rand < 12 && (x + y) % 6 < 4) q = rgb(0xa9322c);
      return q;
    });
    feld('tuch1', (x, y, w, h) => {
      const e = Math.min(y, h - 1 - y),
        s = (e > 12 && e < 17) || (e > 20 && e < 32) || (e > 35 && e < 40) || x < 4 || x > w - 5,
        c = s ? rgb(0x44688f) : rgb(0xece6d6);
      return mal(c, webe(x, y, 9));
    });
    feld('tuch2', (x, y, w, h) => {
      const e = Math.min(y, h - 1 - y),
        wa = x % 6 < 1 || y % 6 < 1 ? 1.03 : 0.86 + 0.02 * ((x % 6) + (y % 6)),
        c = (e > 10 && e < 14) || (e > 17 && e < 19) ? rgb(0xb0402f) : rgb(0xe9dfc9);
      return mal(c, wa * (0.96 + 0.07 * HA(x, y, 10)));
    });
    // knitting: rows of little v's; every 32 px a cable
    const masche = (x, y, c, s) => {
      const u = x % 6,
        v = (y + Math.abs(u - 2.5) * 1.5) % 5,
        k = 0.74 + 0.3 * Math.sin((v / 5) * Math.PI) * (u === 0 ? 0.8 : 1);
      return mal(c, k * (0.95 + 0.1 * HA(x, y, s)));
    };
    feld('strick', (x, y) => {
      const u = ((x + 8) % 43) - 21,
        a = Math.sin((y / 21) * Math.PI) * 5,
        d = Math.min(Math.abs(u - a), Math.abs(u + a));
      if (Math.abs(u) < 11) {
        const q = d < 3.6 ? 0.82 + 0.26 * Math.cos((d / 3.6) * 1.4) : 0.66;
        return mal(rgb(0xe8dfcb), q * (0.94 + 0.12 * ((x + y * 2) % 5 < 2 ? 0.4 : 1) * 0.6 + 0.05 * HA(x, y, 12)));
      }
      return masche(x, y, rgb(0xe8dfcb), 12);
    });
    feld('strick2', (x, y) =>
      masche(x, y, y % 40 < 5 ? rgb(0xe2cfa8) : y % 40 < 10 && (x + y) % 6 < 3 ? rgb(0xe2cfa8) : rgb(0x9a4631), 13)
    );
    feld('flanell', (x, y) => {
      const a = x % 32 < 16,
        b = y % 32 < 16,
        c = a && b ? rgb(0x2b2320) : a || b ? rgb(0x742a24) : rgb(0xae3a2f),
        f = x % 16 === 7 || y % 16 === 7;
      return mal(f ? misch(c, creme, 0.35) : c, 0.9 + 0.16 * HA(x, y, 14));
    });
    feld('cord', (x, y) =>
      mal(rgb(0x84603c), (0.66 + 0.42 * Math.abs(Math.sin((x / 4) * Math.PI))) * (0.93 + 0.12 * HA(x, y >> 1, 15)))
    );
    feld('leinen', (x, y) => mal(rgb(0xcfc3a6), webe(x, y, 16)));
    feld('loden', (x, y) =>
      mal(
        rgb(0x5b6a4a),
        ((((y + (Math.floor(x / 9) % 2 ? x : -x)) % 6) + 6) % 6 < 3 ? 0.86 : 1.04) * (0.92 + 0.16 * HA(x, y, 17))
      )
    );
    feld('bunt', (x, y) => {
      const s = 22,
        i = Math.floor(x / s),
        j = Math.floor(y / s),
        k = Math.floor(HA(i, j, 18) * 6),
        lx = x % s,
        ly = y % s,
        g = [0xa9402f, 0x4c6f8f, 0xd8a94a, 0x6f8450, 0xe7dcc3, 0x8c5a78][k],
        p = [creme, creme, rgb(0xa9402f), creme, rgb(0x4c6f8f), creme][k],
        muster =
          k % 3 === 0 ? Math.hypot((lx % 7) - 3, (ly % 7) - 3) < 1.6 : k % 3 === 1 ? lx % 5 === 0 : (lx + ly) % 6 === 0;
      if (lx < 1 || ly < 1) return rgb(0x5b4a3a);
      if (lx === 2 || ly === 2) return (lx + ly) % 4 < 2 ? creme : mal(rgb(g), 0.95);
      return mal(muster ? p : rgb(g), webe(x, y, 19));
    });
    feld('filz', (x, y) => mal(rgb(0x8d8a84), 0.86 + 0.26 * HA(x, y, 20) * HA(x >> 1, y >> 1, 21) + 0.05));
    feld('jeans', (x, y) =>
      mal(
        misch(rgb(0x4a6388), rgb(0xb9c6d4), ((x + y) % 3 === 0 ? 0.32 : 0) + 0.16 * HA(x >> 3, y >> 3, 22)),
        0.93 + 0.12 * HA(x, y, 23)
      )
    );
    feld('frottee', (x, y, w, h) => {
      const e = Math.min(y, h - 1 - y);
      return mal(e > 9 && e < 15 ? rgb(0xe6dfca) : rgb(0x8fa38a), 0.78 + 0.34 * HA(x, y, 24));
    });
    feld('saum', (x, y) => mal((x + (y % 12 < 6 ? y : -y)) % 12 < 4 ? rgb(0xb8433a) : creme, webe(x, y, 25)));
    feld('fell', (x, y, w, h) => {
      // (stripes run round the body, darker along the back, pale at the belly; single hairs)
      const v = Math.abs(y / h - 0.5) * 2,
        t = x + 5 * Math.sin(y * 0.21 + x * 0.05) + 3 * HAUS1.rausch(x / 9, y / 7, 41),
        str = Math.pow(0.5 + 0.5 * Math.sin(t * 0.52), 2.2) * (1 - 0.55 * v),
        c = misch(
          misch(rgb(0x9a8468), rgb(0x3f342a), Math.min(1, str * 0.85 + (v < 0.12 ? 0.35 : 0))),
          rgb(0xe3d8c4),
          v > 0.8 ? 0.7 : v * 0.25
        );
      return mal(c, 0.82 + 0.3 * HA(x >> 1, y, 42) + 0.08 * HA(x, y, 43));
    });
    feld('sofa', (x, y) =>
      mal(
        [255, 255, 255],
        (0.8 + (((x >> 1) + (y >> 1)) % 2) * 0.1 + 0.1 * HA(x, y, 26)) * (0.97 + 0.05 * HA(x, 0, 27))
      )
    );
    return D;
  }
  let stoffM = null;
  function stoff() {
    if (stoffM) return stoffM;
    const t = new THREE.DataTexture(LADEVORRAT.hole('haus1 stoff', malen), SN, SN, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = ANISO;
    t.needsUpdate = true;
    stoffM = plain({ map: t, roughness: 0.95, side: THREE.DoubleSide });
    stoffM.name = 'haus1-stoff';
    return stoffM;
  }
  // the coarse weave alone, tiled every 6 cm: for upholstery whose colour changes with the interior style
  let gewebeT = null;
  function gewebe() {
    if (gewebeT) return gewebeT;
    const n = 64,
      d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const o = (x >> 2) + (y >> 2),
          q = o & 1 ? (y & 3) / 3 : (x & 3) / 3,
          k = (0.9 + 0.1 * Math.sin(q * Math.PI)) * (0.95 + 0.07 * HA(x, y, 31)) * (o & 1 ? 1 : 0.975);
        for (let j = 0; j < 3; j++) d[(y * n + x) * 4 + j] = Math.min(255, 256 * k);
        d[(y * n + x) * 4 + 3] = 255;
      }
    gewebeT = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
    gewebeT.colorSpace = THREE.SRGBColorSpace;
    gewebeT.wrapS = gewebeT.wrapT = THREE.RepeatWrapping;
    gewebeT.repeat.set(1 / 0.045, 1 / 0.045);
    gewebeT.magFilter = THREE.LinearFilter;
    gewebeT.minFilter = THREE.LinearMipmapLinearFilter;
    gewebeT.generateMipmaps = true;
    gewebeT.anisotropy = ANISO;
    gewebeT.needsUpdate = true;
    return gewebeT;
  }
  const auf = (geo, k) => HAUS1.aufFeld(geo, k, SN, SF);
  // a grid (nu + 1) × (nv + 1) of points P(u, v) (u, v 0 … 1) as a surface, its UVs on field k (or as they are); its front looks down when u runs
  // to +x and v to +y – hoch: the other way round
  function flaeche(nu, nv, P, k, hoch = false) {
    const p = [],
      uv = [],
      ix = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const q = V(...P(i / nu, j / nv));
        p.push(q.x, q.y, q.z);
        uv.push(i / nu, 1 - j / nv);
        if (i < nu && j < nv) {
          const a = j * (nu + 1) + i;
          if (hoch) ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
          else ix.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return k ? auf(g, k) : g;
  }
  const netz = (g, geo, m = stoff(), o = N) => put(g, geo, m, 0, 0, 0, o);
  // ---------------- cushions ----------------
  // a stuffed cushion lying flat, its middle at 0, 0, 0: w along x, d along y, t thick; full in the middle, its corners drawn out into ears,
  // creases running from them; a piped seam round it. k: the field of the front, k2 of the back; knick: a dent pressed into its upper edge
  function kissen(g, w, d, t, k, o = {}) {
    const n = o.n || 11,
      { k2 = 'leinen', seed = 1, knick = 0, paspel = null } = o,
      R = rng(seed * 97 + 5),
      f0 = R() * 6.28,
      e = 0.055;
    const rand = (u, v) => [(w / 2) * u * (1 - e * (1 - v * v) * u * u), (d / 2) * v * (1 - e * (1 - u * u) * v * v)];
    const P = s => (a, b) => {
      // (denser near the seam, where it curves most)
      const u = Math.sin((a - 0.5) * Math.PI) * 0.6 + (a - 0.5) * 0.8,
        v = Math.sin((b - 0.5) * Math.PI) * 0.6 + (b - 0.5) * 0.8,
        [x, y] = rand(u, v),
        q = Math.max(0, (1 - u * u) * (1 - v * v)),
        ecke = Math.pow(Math.abs(u * v), 1.5),
        falte = Math.sin(Math.atan2(1.12 - Math.abs(v), 1.12 - Math.abs(u)) * 9 + f0) * 0.07 * ecke * 4 * q,
        welle = 0.05 * Math.sin(u * 3.1 + f0) * Math.sin(v * 2.7 + f0 * 2),
        del = knick ? knick * Math.exp(-(u * u) / 0.06) * Math.max(0, v) : 0;
      return [x, y - del * d * 0.5, s * (t / 2) * Math.pow(q, 0.4) * (1 + welle + falte) * (1 - del * 0.8)];
    };
    // (the picture's upper edge at +y)
    const oben = flaeche(n, n, (a, b) => P(1)(a, 1 - b), k),
      unten = flaeche(n, n, (a, b) => P(-1)(a, 1 - b), k2, true);
    netz(g, oben, o.m);
    netz(g, unten, o.m2 || o.m);
    if (paspel) {
      const Q = [];
      for (let i = 0; i <= 40; i++) {
        const s = (i / 40) * 4,
          j = Math.floor(s) % 4,
          q = (s % 1) * 2 - 1,
          [u, v] = [
            [q, -1],
            [1, q],
            [-q, 1],
            [-1, -q],
          ][j];
        const [x, y] = rand(u, v);
        Q.push([x, y - (knick ? knick * Math.exp(-(u * u) / 0.06) * Math.max(0, v) * d * 0.5 : 0), 0]);
      }
      draht(g, Q, 0.0042, paspel, 52, 3);
    }
  }
  // a cushion leaning: its lower edge at (x, y, z), leaning back against something in the direction az (degrees, compass of the group: 0 = +y),
  // tipped back by `neigung` degrees from upright, turned in its own plane by `dreh`
  function kissenAn(g, x, y, z, az, neigung, w, d, t, k, o = {}) {
    const G = new THREE.Group();
    G.position.copy(V(x, y, z));
    G.rotation.order = 'YXZ';
    G.rotation.y = (-az * Math.PI) / 180;
    g.add(G);
    const K = new THREE.Group();
    // (lying: its front up; stood on its edge: the front looks towards −y of G)
    K.rotation.order = 'YXZ';
    K.rotation.x = Math.PI / 2 - (neigung * Math.PI) / 180;
    G.add(K);
    const D = new THREE.Group();
    D.position.copy(V(0, d / 2, t * 0.28));
    D.rotation.y = ((o.dreh || 0) * Math.PI) / 180;
    K.add(D);
    kissen(D, w, d, t, k, o);
    return G;
  }
  // ---------------- cloth over something ----------------
  // a blanket along the way L (points [x, y, z] of its middle line), b wide across it (quer: the direction across, [x, y]); it is laid in
  // waves: falten across its width, amp high, more where it hangs (h: how freely it hangs at each point, 0 … 1); fringes at its ends
  function decke(g, L, b, quer, k, o = {}) {
    const { falten = 3, amp = 0.012, h = null, nu = 14, fransen = 0, seed = 1, dick = 0.008, wind = 0.02 } = o,
      R = rng(seed * 31 + 7),
      ph = [R() * 6.28, R() * 6.28, R() * 6.28],
      K = new THREE.CatmullRomCurve3(
        L.map(p => new THREE.Vector3(...p)),
        false,
        'centripetal'
      ),
      nv = o.nv || Math.max(8, L.length * 4),
      P = [],
      Q = [];
    for (let j = 0; j <= nv; j++) {
      P.push(K.getPoint(j / nv));
      Q.push(K.getTangent(j / nv));
    }
    const len = Math.hypot(...quer),
      q = [quer[0] / len, quer[1] / len],
      hang = t => {
        if (!h) return 0.35;
        const s = t * (h.length - 1),
          i = Math.min(h.length - 2, Math.floor(s));
        return h[i] + (h[i + 1] - h[i]) * (s - i);
      };
    // (which side is up: the one that looks up where the cloth lies)
    let hoch = 0;
    for (const t of Q) hoch += q[0] * t.y - q[1] * t.x;
    const sg = hoch < -1e-6 || (Math.abs(hoch) <= 1e-6 && o.um) ? -1 : 1;
    const S = s => (u, v) => {
      const j = Math.min(nv, Math.round(v * nv)),
        p = P[j],
        t = Q[j],
        // out of the cloth: across × along
        nx = q[1] * t.z,
        ny = -q[0] * t.z,
        nz = q[0] * t.y - q[1] * t.x,
        l = Math.hypot(nx, ny, nz) || 1,
        hg = hang(v),
        a = u - 0.5,
        w =
          amp *
            (0.25 + hg) *
            (0.65 * Math.sin(a * falten * 6.28 + ph[0] + v * 1.7) +
              0.35 * Math.sin(a * falten * 11 + ph[1] - v * 2.3) +
              0.5) +
          amp * 0.3 * Math.sin(v * 17 + a * 5 + ph[2]) +
          dick * s,
        br = b * (1 - 0.05 * hg * Math.sin(v * Math.PI)) + wind * Math.sin(v * 5 + ph[1]) * 0.5;
      return [
        p.x + q[0] * a * br + ((sg * nx) / l) * w,
        p.y + q[1] * a * br + ((sg * ny) / l) * w,
        p.z + ((sg * nz) / l) * w,
      ];
    };
    netz(g, flaeche(nu, nv, S(1), k), o.m);
    // its edge has a thickness: a hem along all four sides
    const rand = o.saum || null;
    if (rand)
      for (const [f, n] of [
        [t => S(0.5)(0, t), nv],
        [t => S(0.5)(1, t), nv],
        [t => S(0.5)(t, 0), nu],
        [t => S(0.5)(t, 1), nu],
      ]) {
        const E = [];
        for (let i = 0; i <= n; i++) E.push(f(i / n));
        draht(g, E, dick * 0.62, rand, n, 3);
      }
    if (fransen) {
      const m = o.fm || F(0xe9dfc8, 0.95);
      for (const v of o.nurEnde ? [1] : [0, 1]) {
        const n = Math.round(b / 0.018);
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n,
            p = S(0.5)(u, v),
            t = Q[v ? nv : 0],
            s = v ? 1 : -1,
            l = fransen * (0.8 + R() * 0.35),
            // lying it goes on in the cloth's direction, hanging it hangs
            dz = Math.abs(t.z) > 0.5 ? -1 : 0,
            r = [(dz ? 0 : t.x * s) + (R() - 0.5) * 0.35, (dz ? 0 : t.y * s) + (R() - 0.5) * 0.35, dz || -0.12];
          HAUS1.stab(
            g,
            p,
            [p[0] + r[0] * l, p[1] + r[1] * l, Math.max(o.boden ?? -9, p[2] + r[2] * l)],
            0.0026,
            m,
            3,
            0.0014,
            N
          );
        }
      }
    }
  }
  // a towel over a rail or a hook, one end longer: the rail runs along `run` through (0, 0, 0); hangs down z1 in front (dir) and z2 behind
  function handtuch(g, b, vorn, hinten, k, o = {}) {
    const r = o.r ?? 0.012,
      s = 1;
    decke(
      g,
      [
        [s * (r + 0.004), 0, -vorn],
        [s * (r + 0.006), 0, -vorn * 0.5],
        [s * (r + 0.002), 0, -0.02],
        [0, 0, r + 0.002],
        [-s * (r + 0.002), 0, -0.02],
        [-s * (r + 0.004), 0, -hinten],
      ],
      b,
      [0, 1],
      k,
      Object.assign(
        { falten: 2.2, amp: 0.006, dick: 0.003, h: [1, 0.8, 0.2, 0, 0.3, 0.6], nu: 12, nv: 22, um: true },
        o
      )
    );
  }
  // a towel on one hook: gathered at the top, falling into folds; hook at 0, 0, 0, the wall behind it at x = 0
  function hakentuch(g, b, l, k, seed = 1) {
    const f = seed * 1.7;
    netz(
      g,
      flaeche(
        16,
        9,
        (u, v) => {
          const a = u - 0.5,
            auf = Math.min(1, 0.16 + Math.pow(v, 0.6) * 0.95),
            t = Math.sin(a * 22 + f) * 0.016 * (1 - v * 0.35) + Math.sin(a * 9 + f * 2) * 0.012;
          return [
            0.026 + t + 0.01 * v,
            a * b * auf,
            0.012 - v * l - Math.abs(a) * 0.05 * (1 - v) - (u > 0.5 ? 0.02 * v : 0),
          ];
        },
        k
      )
    );
    draht(
      g,
      [
        [0.004, 0, 0.03],
        [0.03, 0, 0.02],
        [0.034, 0, 0.0],
      ],
      0.0022,
      F(0xe9dfc8, 0.9),
      5,
      4
    );
  }
  // ---------------- clothes ----------------
  // a body of rings: L = [{ c: [x, y, z], a, b (half widths along x and y), f: depth of the folds, n: how many }]
  function ringe(L, k, seg = 18, phase = 0) {
    if (L[0].c[2] < L[L.length - 1].c[2]) L = [...L].reverse(); // (from above down: its outside is the front)
    const nv = L.length - 1;
    return flaeche(
      seg,
      nv,
      (u, v) => {
        const r = L[Math.round(v * nv)],
          t = u * Math.PI * 2,
          q = 1 + (r.f || 0) * Math.sin(t * (r.n || 5) + phase + v * 2);
        return [r.c[0] + Math.cos(t) * r.a * q, r.c[1] + Math.sin(t) * r.b * q, r.c[2]];
      },
      k
    );
  }
  // a coat on a hook: its collar at 0, 0, 0 (the hook), the wall behind it at y = 0, its front towards +y; w across the shoulders
  function jacke(g, k, o = {}) {
    const {
        w = 0.42,
        l = 0.76,
        m = null,
        kapuze = false,
        knoepfe = 0xb08d57,
        offen = 0.03,
        seed = 1,
        aerm = 0.6,
        taschen = true,
      } = o,
      T = m || stoff(),
      R = rng(seed * 13 + 3),
      ph = R() * 6.28,
      y0 = 0.075;
    netz(
      g,
      ringe(
        [
          { c: [0, y0 - 0.01, 0.012], a: 0.055, b: 0.032 },
          { c: [0, y0 - 0.005, -0.025], a: 0.085, b: 0.042, f: 0.03 },
          { c: [0, y0, -0.06], a: w * 0.4, b: 0.055, f: 0.03 },
          { c: [0, y0, -0.1], a: w * 0.5, b: 0.062, f: 0.04 },
          { c: [0, y0 + 0.002, -0.2], a: w * 0.47, b: 0.064, f: 0.06 },
          { c: [0, y0 + 0.004, -0.34], a: w * 0.46, b: 0.066, f: 0.08 },
          { c: [0.004, y0 + 0.006, -0.5], a: w * 0.48, b: 0.07, f: 0.1 },
          { c: [0.006, y0 + 0.006, -l + 0.06], a: w * 0.5, b: 0.074, f: 0.12 },
          { c: [0.006, y0 + 0.006, -l], a: w * 0.505, b: 0.075, f: 0.13 },
        ],
        m ? null : k,
        24,
        ph
      ),
      T,
      { cast: false }
    );
    // the sleeves hang from the shoulders, a little bent
    for (const s of [-1, 1]) {
      const bx = s * w * 0.47,
        sw = (R() - 0.3) * 0.03;
      netz(
        g,
        ringe(
          [
            { c: [bx - s * 0.03, y0, -0.075], a: 0.05, b: 0.05 },
            { c: [bx + s * 0.012, y0 + 0.002, -0.13], a: 0.056, b: 0.052, f: 0.06 },
            { c: [bx + s * 0.034, y0 + 0.008 + sw * 0.3, -0.24], a: 0.05, b: 0.047, f: 0.08 },
            { c: [bx + s * 0.04, y0 + 0.016 + sw * 0.6, -0.36], a: 0.046, b: 0.044, f: 0.12 },
            { c: [bx + s * 0.038, y0 + 0.03 + sw, -0.48], a: 0.043, b: 0.041, f: 0.09 },
            { c: [bx + s * 0.034, y0 + 0.036 + sw, -aerm + 0.012], a: 0.042, b: 0.04, f: 0.05 },
            { c: [bx + s * 0.034, y0 + 0.036 + sw, -aerm], a: 0.04, b: 0.038 },
          ],
          m ? null : k,
          12,
          ph + s
        ),
        T,
        { cast: false }
      );
    }
    // where it is open: a dark gap with the lining, buttons beside it
    const yv = y0 + 0.076;
    netz(
      g,
      flaeche(2, 6, (u, v) => [
        (u - 0.5) * (offen + 0.05 * v) + 0.01 * v,
        yv - 0.004 + 0.006 * v + (u === 0.5 ? -0.002 : 0),
        -0.09 - v * (l - 0.1),
      ]),
      F(o.futter ?? 0x3a322b, 0.95, 0, true)
    );
    if (knoepfe)
      for (let i = 0; i < 4; i++)
        put(
          g,
          new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 9),
          F(knoepfe, 0.5),
          -offen * 0.5 - 0.022 - i * 0.003,
          yv + 0.002 + i * 0.002,
          -0.16 - i * 0.13,
          {
            rx: Math.PI / 2,
            cast: false,
          }
        );
    // the collar, or a hood falling back from it
    if (kapuze)
      netz(
        g,
        ringe(
          [
            { c: [0, y0 - 0.02, 0.03], a: 0.07, b: 0.03 },
            { c: [0, y0 + 0.005, 0.02], a: 0.115, b: 0.06, f: 0.05 },
            { c: [0, y0 + 0.03, -0.03], a: 0.13, b: 0.066, f: 0.07 },
            { c: [0, y0 + 0.036, -0.1], a: 0.1, b: 0.052, f: 0.08 },
            { c: [0, y0 + 0.032, -0.15], a: 0.03, b: 0.03 },
          ],
          m ? null : k,
          16,
          ph
        ),
        T
      );
    else
      for (const s of [-1, 1])
        netz(
          g,
          flaeche(
            4,
            3,
            (u, v) => [
              s * (0.012 + u * 0.075),
              y0 + 0.052 + 0.016 * v - 0.012 * u,
              0.0 - 0.052 * v * (1 - u * 0.35) - u * 0.035,
            ],
            m ? null : k
          ),
          T
        );
    if (taschen)
      for (const s of [-1, 1]) {
        netz(
          g,
          flaeche(
            3,
            3,
            (u, v) => {
              const x = s * w * 0.26 + (u - 0.5) * 0.12;
              return [
                x,
                y0 + 0.079 - Math.pow(Math.abs(x) / w, 2) * 0.09 + 0.005 * Math.sin(u * 3.1) * Math.sin(v * 3.1),
                -l * 0.66 - v * 0.13,
              ];
            },
            m ? null : k
          ),
          T
        );
      }
    // the loop it hangs by
    draht(
      g,
      [
        [-0.02, 0.03, -0.004],
        [0, 0.018, 0.016],
        [0.02, 0.03, -0.004],
      ],
      0.0025,
      F(0x2b2622, 0.9),
      6,
      4
    );
  }
  // a scarf over a hook, both ends hanging, fringes; hook at 0, 0, 0, the wall behind at y = 0
  function schal(g, k, l = 0.62, b = 0.15) {
    for (const [s, dl] of [
      [-1, 0],
      [1, 0.09],
    ])
      decke(
        g,
        [
          [0, 0.03, 0.006],
          [s * 0.025, 0.04, -0.03],
          [s * 0.045, 0.045, -0.2],
          [s * 0.05, 0.04, -l * 0.7],
          [s * 0.052, 0.04, -l + dl],
        ],
        b,
        [1, 0.12 * s],
        k,
        {
          falten: 2,
          amp: 0.012,
          h: [0.2, 0.9, 1, 0.8, 0.7],
          fransen: 0.05,
          nurEnde: true,
          nu: 9,
          nv: 14,
          seed: 3 + s,
          um: true,
          fm: F(0xc9b48a, 0.95),
        }
      );
  }
  // ---------------- hats ----------------
  // lying or hanging: its brim's middle at 0, 0, 0, the crown up; a ribbon round it
  function hut(g, m, band, o = {}) {
    const { r = 0.17, rk = 0.092, h = 0.105, welle = 0.012, delle = 0.022 } = o;
    netz(
      g,
      flaeche(26, 9, (u, v) => {
        const t = u * Math.PI * 2,
          w = Math.cos(t * 2 + 0.6);
        // crown from the top out and down, then the brim
        const L = [
          [0, h - delle],
          [rk * 0.45, h - delle * 0.7],
          [rk * 0.8, h],
          [rk * 0.93, h - 0.012],
          [rk * 0.98, h * 0.55],
          [rk * 1.03, 0.012],
          [rk * 1.1, 0.003],
          [(rk + r) * 0.52, 0.001],
          [r * 0.86, 0.004],
          [r, 0.009],
        ][Math.round(v * 9)];
        const br = L[0] > rk * 1.05 ? (L[0] - rk) / (r - rk) : 0;
        return [
          Math.cos(t) * L[0] * (1 + 0.08 * (1 - br)),
          Math.sin(t) * L[0] * (1 - 0.05 * (1 - br)),
          L[1] + welle * w * br,
        ];
      }),
      m
    );
    // the brim has an edge, the inside of the crown is dark
    const E = [];
    for (let i = 0; i <= 26; i++) {
      const t = (i / 26) * Math.PI * 2;
      E.push([Math.cos(t) * r, Math.sin(t) * r, 0.009 + welle * Math.cos(t * 2 + 0.6)]);
    }
    draht(g, E, 0.0035, m, 30, 3);
    if (band)
      put(g, new THREE.CylinderGeometry(rk * 1.0, rk * 1.045, 0.024, 24, 1, true), band, 0, 0, 0.026, {
        s: [1.085, 1, 0.955],
        cast: false,
      });
  }
  // ---------------- shoes ----------------
  // one shoe, its heel's end at 0, 0, 0, the toe towards +x; links: −1 or 1; schaft: how high its shaft; innen: the lining's colour
  function schuh(g, m, sohle, o = {}) {
    const {
        l = 0.28,
        b = 0.098,
        links = 1,
        schaft = 0.1,
        innen = 0x2a2420,
        senkel = null,
        spitze = 0.052,
        weit = 1,
      } = o,
      // the outline of a foot: half widths left and right along its length
      U = [
        [0, 0.0, 0.0],
        [0.03, 0.026, 0.026],
        [0.12, 0.034, 0.034],
        [0.3, 0.031, 0.034],
        [0.5, 0.034, 0.038],
        [0.68, 0.046, 0.044],
        [0.82, 0.046, 0.038],
        [0.93, 0.034, 0.024],
        [0.985, 0.018, 0.008],
        [1, 0.005, -0.002],
      ].map(([t, p, q]) => [t * l, ((links > 0 ? p : q) * b) / 0.09, ((links > 0 ? q : p) * b) / 0.09]),
      bei = x => {
        let i = 0;
        while (i < U.length - 2 && U[i + 1][0] < x) i++;
        const t = Math.max(0, Math.min(1, (x - U[i][0]) / (U[i + 1][0] - U[i][0])));
        return [U[i][1] + (U[i + 1][1] - U[i][1]) * t, U[i][2] + (U[i + 1][2] - U[i][2]) * t];
      },
      hs = 0.022;
    // the sole: a body that follows the outline, 2 mm wider than the upper
    const S = new THREE.Shape();
    S.moveTo(-0.003, 0);
    for (const [x, p] of U.slice(1)) S.lineTo(x + (x > l * 0.9 ? 0.003 : 0), p + 0.003);
    for (const [x, , q] of [...U].reverse().slice(0, -1)) S.lineTo(x + (x > l * 0.9 ? 0.003 : 0), -q - 0.003);
    S.closePath();
    const sg = new THREE.ExtrudeGeometry(S, { depth: hs, bevelEnabled: false });
    sg.rotateX(-Math.PI / 2);
    put(g, sg, sohle, 0, 0, 0, N);
    // the upper: arches over the outline, high over the instep, low at the toe
    const xk = l * 0.4;
    netz(
      g,
      flaeche(10, 12, (u, v) => {
        const x = xk * 0.25 + v * (l * 0.992 - xk * 0.25),
          [p, q] = bei(x),
          t = (1 - u) * Math.PI,
          k = x / l,
          h =
            k < 0.42
              ? 0.082
              : k < 0.7
                ? 0.082 - ((k - 0.42) / 0.28) * (0.082 - spitze)
                : spitze * Math.sqrt(Math.max(0, 1 - Math.pow((k - 0.7) / 0.3, 2.4))),
          y = Math.cos(t) > 0 ? Math.cos(t) * p : Math.cos(t) * q;
        return [
          x,
          y,
          hs + Math.pow(Math.sin(t), 0.72) * h * (1 + 0.03 * Math.sin(v * 30) * (k > 0.55 && k < 0.72 ? 1 : 0)),
        ];
      }),
      m
    );
    // heel and shaft: an oval tube standing on the back half
    const L = [],
      ns = schaft > 0.16 ? 7 : 4;
    for (let i = 0; i <= ns; i++) {
      const t = i / ns,
        z = hs + t * (schaft - hs),
        auf2 = Math.min(1, (z - hs) / 0.08);
      L.push({
        c: [l * (0.235 - 0.012 * auf2), 0, z],
        a:
          l *
          (0.235 - 0.03 * auf2) *
          (schaft > 0.16 ? 1 - 0.1 * Math.sin(auf2 * 3) + (t > 0.5 ? (t - 0.5) * 0.16 : 0) : 1) *
          weit,
        b: b * (0.37 + (schaft > 0.16 && t > 0.4 ? (t - 0.4) * 0.16 : 0)) * weit,
        f: schaft > 0.16 ? 0.02 : 0,
        n: 3,
      });
    }
    netz(g, ringe(L, null, 16), m);
    const o1 = L[ns];
    put(g, new THREE.CylinderGeometry(1, 1, 0.002, 16), F(innen, 1), o1.c[0], 0, schaft - 0.018, {
      s: [o1.a * 0.97, 1, o1.b * 0.97],
      cast: false,
    });
    const E = [];
    for (let i = 0; i <= 18; i++) {
      const t = (i / 18) * Math.PI * 2;
      E.push([o1.c[0] + Math.cos(t) * o1.a, Math.sin(t) * o1.b, schaft]);
    }
    draht(g, E, 0.0036, m, 18, 3);
    if (senkel)
      for (let i = 0; i < 4; i++) {
        const x = l * (0.46 + i * 0.055),
          h = hs + 0.083 - i * 0.0055 - (i > 2 ? 0.004 : 0);
        for (const s of [-1, 1])
          HAUS1.stab(g, [x, s * 0.02, h - 0.006], [x + l * 0.05, -s * 0.02, h - 0.01], 0.0021, senkel, 4, 0.0021, N);
      }
  }
  // a working glove lying, its cuff at 0, 0, 0, the fingers towards +x, the thumb to `s`
  function handschuh(g, m, s = 1) {
    netz(
      g,
      flaeche(6, 6, (u, v) => {
        const a = u * Math.PI * 2,
          x = v * 0.15,
          w = v < 0.35 ? 0.04 : 0.047;
        return [x, Math.cos(a) * w, 0.015 + Math.sin(a) * 0.0145 * (1 + 0.15 * Math.sin(v * 9))];
      }),
      m
    );
    for (let i = 0; i < 4; i++) {
      const y = -0.034 + i * 0.0225,
        l = [0.066, 0.08, 0.078, 0.062][i];
      HAUS1.stab(g, [0.142, y, 0.015], [0.142 + l, y * 1.25 + 0.003 * s, 0.0115], 0.0118, m, 7, 0.0095, N);
      kugel(g, 0.142 + l, y * 1.25 + 0.003 * s, 0.0115, 0.0096, m, [1, 1, 1], 6);
    }
    HAUS1.stab(g, [0.07, s * 0.034, 0.015], [0.128, s * 0.074, 0.0125], 0.0135, m, 7, 0.0102, N);
    kugel(g, 0.128, s * 0.074, 0.0125, 0.0103, m, [1, 1, 1], 6);
  }
  // two of them side by side at (x, y, z), their toes towards `grad`; ab: how far apart, kipp: one fallen over
  function paar(g, x, y, z, grad, m, sohle, o = {}) {
    HAUS1.hier(g, x, y, z, grad, q => {
      for (const s of [-1, 1])
        HAUS1.hier(
          q,
          (o.vor || 0) * s * 0.5,
          s * (o.ab ?? 0.062),
          0,
          s * (o.aus ?? 4) + (s > 0 ? o.schief || 0 : 0),
          w => schuh(w, m, sohle, Object.assign({}, o, { links: s }))
        );
    });
  }
  return {
    SF,
    SN,
    malen,
    stoff,
    gewebe,
    auf,
    flaeche,
    netz,
    kissen,
    kissenAn,
    decke,
    handtuch,
    hakentuch,
    ringe,
    jacke,
    schal,
    hut,
    handschuh,
    schuh,
    paar,
    _: { MAT, KM, zyl, kugel, lathe },
  };
})();
window.HS = HS;

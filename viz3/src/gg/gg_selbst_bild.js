// ===================== natur-hand: the piece of wood, the rule, the square, the level – as one sees them at arm's length (GGSBILD, only three.js) =====================
// Everything one looks at from 40 cm while doing it oneself (gg/gg_selbst_kern.js). The timber is solid: its colour is worked out from the year
// rings in space, so that the grain runs over the edges and the cut shows the end grain that belongs to this very place. The figures on the
// rule are drawn as strokes into the picture (no font, no page needed – the workbench without a browser draws them too).
// Frame of the bench: x to the worker's right (along the timber), y ahead, z up, metres; in three's terms (x, z, −y).
//   GGSBILD.holz({ b, h, seed })            → { farbe(x, y, z, o), … } spruce in space
//   GGSBILD.balken(U, { b, h, l, … })       → the timber that can be sawn through: { g, rest, abfall, schnitt(F), spuren(S) }
//   GGSBILD.massstab(U, { von, bis, art })  → a rule or tape with its print     winkel(U) · bock(U, h) · linie(U, a, b, n) · waage(U, l) · spaene(U)
// U: { mat({ color, map, roughness … }) → material, holz?: the material of the trestles }
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GGSREIN } from './gg_selbst_rein.js';
export const GGSBILD = (() => {
  const { zufall, clamp, glatt, misch } = GGSREIN;
  const V3 = THREE.Vector3;
  // ---------------------------------------------------------------- pictures ----------------------------------------------------------------
  function textur(w, h, d) {
    const t = new THREE.DataTexture(d, w, h);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }
  function stoff(U, w, h, d, o = {}) {
    const m = U.mat({ map: textur(w, h, d), roughness: 0.8, ...o });
    m.userData.tex = { w, h, d }; // the workbench without a browser (tools/werkbank/skizze.mjs)
    return m;
  }
  const weg = m => {
    if (m && m.map) m.map.dispose();
    if (m) m.dispose();
  };
  // smooth chance along a line and in a plane, out of one table (a picture of the timber asks for it some millions of times)
  const TAB = new Float32Array(65536);
  {
    const R = zufall(4711);
    for (let i = 0; i < TAB.length; i++) TAB[i] = R();
  }
  const hash = (i, j, s) => TAB[(Math.imul(i, 1619) + Math.imul(j, 31337) + Math.imul(s, 6971)) & 65535];
  const r1 = (x, s) => {
    const i = Math.floor(x),
      u = x - i,
      k = u * u * (3 - 2 * u),
      n = Math.imul(i, 1619) + Math.imul(s, 6971);
    return TAB[n & 65535] * (1 - k) + TAB[(n + 1619) & 65535] * k;
  };
  const r2 = (x, y, s) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v),
      n = Math.imul(i, 1619) + Math.imul(j, 31337) + Math.imul(s, 6971);
    return (
      (TAB[n & 65535] * (1 - a) + TAB[(n + 1619) & 65535] * a) * (1 - b) +
      (TAB[(n + 31337) & 65535] * (1 - a) + TAB[(n + 32956) & 65535] * a) * b
    );
  };
  // ---------------------------------------------------------------- spruce ----------------------------------------------------------------
  // The heart of the tree lies below the timber: the rings pass through it like shells, on the upper side they run out in long flames.
  const FRUEH = [238, 213, 170],
    SPAET = [203, 151, 95],
    ASTF = [142, 88, 50];
  function holz(o = {}) {
    const b = o.b || 0.08,
      h = o.h || 0.08,
      s = o.seed || 11,
      R = zufall(s * 7 + 3);
    const rb = 0.0023 + R() * 0.0013, // a year: 2.3 to 3.6 mm
      py = b * (0.5 + (R() - 0.5) * 1.1),
      pz = -h * (0.3 + R() * 0.7) - 0.012,
      kegel = 0.005 + R() * 0.006; // the stem gets thinner
    // knots: thin cones from the heart outwards; never where the cut comes
    const AST = [-0.2 - R() * 0.1, 0.17 + R() * 0.05, -0.72 - R() * 0.2].map(x => {
      const w = (R() - 0.5) * 1.1;
      return { x, sy: Math.sin(w), sz: Math.cos(w), r: 0.0055 + R() * 0.005 };
    });
    // what holds for a whole section of the timber at x: where the heart lies there, which knots are near
    const schnittBei = x => ({
      x,
      py: py + 0.007 * (r1(x * 2.3, s) - 0.5),
      pz: pz + 0.005 * (r1(x * 1.9, s + 5) - 0.5),
      k: kegel * x,
      A: AST.filter(A => Math.abs(x - A.x) < 0.07),
    });
    function farbe(X, y, z, out) {
      const x = X.x,
        qy = y - X.py,
        qz = z - X.pz;
      let r = Math.sqrt(qy * qy + qz * qz) + X.k + 0.0011 * (r2(x * 5, (qy / (qz + 0.02)) * 9, s + 1) - 0.5),
        ast = 0,
        rand = 0;
      for (const A of X.A) {
        const dx = x - A.x,
          l = qy * A.sy + qz * A.sz; // along the branch
        if (l <= 0) continue;
        const ey = qy - A.sy * l,
          ez = qz - A.sz * l,
          ab = Math.sqrt(dx * dx + ey * ey + ez * ez),
          ra = A.r * (0.45 + Math.min(1, l / 0.09) * 0.6),
          u = ab / ra;
        if (u < 1) ast = Math.max(ast, 1 - glatt((u - 0.86) / 0.14));
        if (u >= 0.8 && u < 1.25) rand = Math.max(rand, 1 - Math.abs(u - 1.02) / 0.23);
        // the rings flow round it
        r += 0.0075 * Math.exp(-((ab / (ra * 2.6)) ** 2)) * (u > 1 ? 1 : 0.3);
        if (ast > 0.02) r = misch(r, ab * 1.6 + 0.4, ast);
      }
      const p = r / rb + 0.55 * r1(r * 90, s + 2),
        f = p - Math.floor(p),
        jahr = hash(Math.floor(p), 3, s),
        d = glatt((f - 0.42) / 0.46) * (1 - glatt((f - 0.955) / 0.045)) * (0.6 + 0.4 * jahr);
      // fine fibres along the timber, a little glow and grey by chance
      const fa = r2(x * 16, (y + z * 1.7) * 1500, s + 3) - 0.5,
        gr = r2(x * 3.1, (y + z) * 26, s + 4) - 0.5,
        l = 1 + fa * 0.085 + gr * 0.07;
      for (let k = 0; k < 3; k++) {
        let c = FRUEH[k] + (SPAET[k] - FRUEH[k]) * d * 0.86;
        if (ast) c = misch(c, ASTF[k] * (0.82 + 0.3 * d), ast * 0.92);
        if (rand) c *= 1 - 0.42 * rand;
        out[k] = c * l;
      }
      return out;
    }
    return { farbe, schnittBei, b, h, seed: s, rb };
  }
  // ---------------------------------------------------------------- the timber, sawn through where one saws ----------------------------------------------------------------
  // One picture for all its faces: rows for the upper side, the front, the back (each TEIL long, mirrored beyond), then the cut and the old end.
  const TEIL = 0.6,
    MITTE = 0.36; // how much of it lies left of the line
  const BILDER = new Map(); // b|h|seed → the picture (kept: the next cut of the same timber costs nothing)
  function* male(H) {
    const k = Math.min(2, 0.3 / H.b), // px per mm
      w = Math.round(TEIL * 1000 * k),
      nb = Math.max(24, Math.round(H.b * 1000 * k)),
      nh = Math.max(16, Math.round(H.h * 1000 * k)),
      ks = Math.min(3.2, 0.4 / H.b),
      sb = Math.min(w >> 1, Math.round(H.b * 1000 * ks)),
      sh = Math.round(H.h * 1000 * ks),
      hoch = nb + 2 * nh + sh,
      d = new Uint8Array(w * hoch * 4).fill(255),
      c = [0, 0, 0],
      S = H.seed,
      SP = Array.from({ length: w }, (_, i) => H.schnittBei(((i + 0.5) / w) * TEIL - MITTE));
    const setz = (x, y, q, l) => {
      const i = (y * w + x) * 4;
      d[i] = clamp(q[0] * l, 0, 255);
      d[i + 1] = clamp(q[1] * l, 0, 255);
      d[i + 2] = clamp(q[2] * l, 0, 255);
    };
    // the long faces; their planed edges are rubbed a little darker
    for (const [von, n, hell, ort] of [
      [0, nb, 1, u => [u * H.b, H.h]],
      [nb, nh, 0.97, u => [0, u * H.h]],
      [nb + nh, nh, 0.97, u => [H.b, u * H.h]],
    ])
      for (let j = 0; j < n; j++) {
        const [y, z] = ort((j + 0.5) / n),
          l = hell * (1 - 0.1 * Math.max(0, 1 - Math.min(j, n - 1 - j) / 2.2));
        for (let i = 0; i < w; i++) setz(i, von + j, H.farbe(SP[i], y, z, c), l);
        yield;
      }
    // the end grain: darker and warmer; left the cut, right the old end, grey, with cracks from drying
    const X0 = H.schnittBei(0),
      X1 = H.schnittBei(0.31);
    for (let j = 0; j < sh; j++) {
      const z = ((j + 0.5) / sh) * H.h;
      for (let i = 0; i < sb; i++) {
        const y = ((i + 0.5) / sb) * H.b;
        H.farbe(X0, y, z, c);
        const f = 0.9 + 0.06 * (r2(y * 2600, z * 2600, S + 9) - 0.5);
        c[0] *= f * 0.97;
        c[1] *= f * 0.9;
        c[2] *= f * 0.8;
        setz(i, nb + 2 * nh + j, c, 1);
        H.farbe(X1, y, z, c);
        const g = (c[0] + c[1] + c[2]) / 3,
          wi = Math.atan2(y - H.b * 0.5, z + H.h * 0.6) + 0.02 * r2(y * 90, z * 90, S + 23),
          riss = 1 - 0.5 * glatt((r1(wi * 34, S + 21) - 0.86) / 0.07) * glatt((r2(y * 60, z * 60, S + 22) - 0.3) / 0.2),
          fl = riss * (0.92 + 0.1 * r2(y * 300, z * 300, S + 8));
        for (let q = 0; q < 3; q++) c[q] = (c[q] * 0.45 + g * 0.42 + [8, 6, 4][q]) * fl;
        setz(sb + i, nb + 2 * nh + j, c, 1);
      }
      yield;
    }
    return { w, hoch, d, nb, nh, sb, sh };
  }
  const schluessel = H => [H.b, H.h, H.seed].map(v => v.toFixed(3)).join('|');
  // the picture now, or – ms given – as much of it as goes into that time: null until it is there
  const JOBS = new Map();
  function bild(H, ms) {
    const key = schluessel(H);
    if (BILDER.has(key)) return BILDER.get(key);
    const J = JOBS.get(key) || male(H),
      t0 = performance.now();
    JOBS.set(key, J);
    for (;;) {
      const q = J.next();
      if (q.done) {
        JOBS.delete(key);
        BILDER.set(key, q.value);
        if (BILDER.size > 4) BILDER.delete(BILDER.keys().next().value);
        return q.value;
      }
      if (ms !== undefined && performance.now() - t0 > ms) return null;
    }
  }
  const NY = 14,
    NZ = 12;
  // rest: the part one keeps (from −l to the cut), abfall: the offcut (from the cut to +ueber), steg: what still holds the two together
  function balken(U, o = {}) {
    const b = o.b || 0.08,
      h = o.h || 0.08,
      l = o.l || 1,
      ueber = o.ueber || 0.28,
      H = holz({ b, h, seed: o.seed }),
      T = bild(H),
      m = stoff(U, T.w, T.hoch, T.d.slice(), { roughness: 0.78 }),
      g = new THREE.Group();
    g.name = 'selbst:balken';
    const v = r => r / T.hoch;
    const tu = x => {
      // mirrored every TEIL
      let q = (x + MITTE) / TEIL;
      q -= 2 * Math.floor(q / 2);
      return clamp(q > 1 ? 2 - q : q, 0.0006, 0.9994);
    };
    const UV = {
      oben: (x, y) => [tu(x), v(0.5 + (y / b) * (T.nb - 1))],
      vorn: (x, z) => [tu(x), v(T.nb + 0.5 + (z / h) * (T.nh - 1))],
      hinten: (x, z) => [tu(x), v(T.nb + T.nh + 0.5 + (z / h) * (T.nh - 1))],
      schnitt: (y, z) => [(0.5 + (y / b) * (T.sb - 1)) / T.w, v(T.nb + 2 * T.nh + 0.5 + (z / h) * (T.sh - 1))],
      ende: (y, z) => [(T.sb + 0.5 + (y / b) * (T.sb - 1)) / T.w, v(T.nb + 2 * T.nh + 0.5 + (z / h) * (T.sh - 1))],
    };
    // a body between two ends in x; dreh ±1: which of its ends is the cut
    function koerper(von, bis, dreh) {
      const P = [],
        N = [],
        Q = [],
        I = [],
        M = [], // the vertices at the cut: [index, y, z, face]
        ST = [Math.min(von, bis)],
        e = Math.max(von, bis);
      for (let k = Math.ceil((ST[0] + MITTE) / TEIL); k * TEIL - MITTE < e - 1e-4; k++)
        if (k * TEIL - MITTE > ST[0] + 1e-4) ST.push(k * TEIL - MITTE);
      ST.push(e);
      const nx = ST.length;
      // f(i, j) → [x, y, z, normal x, y, z, u, v, at the cut?, face]; um: the other way round
      const flaeche = (nu, nv, um, f) => {
        const i0 = P.length / 3;
        for (let j = 0; j <= nv; j++)
          for (let i = 0; i <= nu; i++) {
            const q = f(i, j);
            P.push(q[0], q[2], -q[1]);
            N.push(q[3], q[5], -q[4]);
            Q.push(q[6], q[7]);
            if (q[8]) M.push([P.length / 3 - 1, q[1], q[2], q[9]]);
          }
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            const a = i0 + j * (nu + 1) + i,
              c = a + nu + 1;
            if (um) I.push(a, c, a + 1, a + 1, c, c + 1);
            else I.push(a, a + 1, c, a + 1, c + 1, c);
          }
      };
      const da = i => (dreh > 0 ? i === nx - 1 : i === 0);
      flaeche(nx - 1, NY, false, (i, j) => {
        const y = (j / NY) * b;
        return [ST[i], y, h, 0, 0, 1, ...UV.oben(ST[i], y), da(i), 'o'];
      });
      flaeche(nx - 1, 1, true, (i, j) => [ST[i], j * b, 0, 0, 0, -1, ...UV.oben(ST[i], b - j * b), da(i), 'o']);
      flaeche(nx - 1, NZ, false, (i, j) => {
        const z = (j / NZ) * h;
        return [ST[i], 0, z, 0, -1, 0, ...UV.vorn(ST[i], z), da(i), 'v'];
      });
      flaeche(nx - 1, NZ, true, (i, j) => {
        const z = (j / NZ) * h;
        return [ST[i], b, z, 0, 1, 0, ...UV.hinten(ST[i], z), da(i), 'h'];
      });
      // the two ends: the cut, the old end
      const xs = dreh > 0 ? ST[nx - 1] : ST[0],
        xe = dreh > 0 ? ST[0] : ST[nx - 1];
      flaeche(NY, NZ, dreh < 0, (i, j) => {
        const y = (i / NY) * b,
          z = (j / NZ) * h;
        return [xs, y, z, dreh, 0, 0, ...UV.schnitt(y, z), true, 's'];
      });
      flaeche(1, 1, dreh > 0, (i, j) => [xe, i * b, j * h, -dreh, 0, 0, ...UV.ende(i * b, j * h)]);
      const ge = new THREE.BufferGeometry();
      ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      ge.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      ge.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2));
      ge.setIndex(I);
      const me = new THREE.Mesh(ge, m);
      me.castShadow = me.receiveShadow = true;
      me.userData.noMerge = true;
      me.frustumCulled = false;
      return { me, M, ge };
    }
    const rest = koerper(-l, 0, 1),
      abf = koerper(0, ueber, -1),
      abfall = new THREE.Group();
    g.add(rest.me);
    abfall.add(abf.me);
    g.add(abfall);
    // the bridge in the kerf
    const stegG = new THREE.BufferGeometry(),
      NS = 10,
      sp = new Float32Array((NS + 1) * 4 * 3),
      sn = new Float32Array(sp.length),
      su = new Float32Array((NS + 1) * 4 * 2),
      si = [];
    for (let i = 0; i <= NS; i++)
      for (let k = 0; k < 4; k++) {
        sn[(i * 4 + k) * 3 + 1] = 1;
        su.set(UV.oben(0, (i / NS) * b), (i * 4 + k) * 2);
      }
    for (let i = 0; i < NS; i++) {
      const a = i * 4,
        c = a + 4;
      si.push(a + 1, a + 3, c + 1, a + 3, c + 3, c + 1); // its upper side
    }
    si.push(0, 2, 1, 2, 3, 1); // its front
    stegG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    stegG.setAttribute('normal', new THREE.BufferAttribute(sn, 3));
    stegG.setAttribute('uv', new THREE.BufferAttribute(su, 2));
    stegG.setIndex(si);
    const steg = new THREE.Mesh(stegG, m);
    steg.frustumCulled = false;
    steg.userData.noMerge = true;
    g.add(steg);
    const nrm = new V3();
    // F: { mitte(y, z) → x of the cut's middle, grund(y) → how deep, fuge }
    function form(K, seite, F) {
      const p = K.ge.attributes.position,
        n = K.ge.attributes.normal,
        q = K.ge.attributes.uv,
        e = F.fuge / 2;
      for (const [i, y, z, art] of K.M) {
        const x = F.mitte(y, z) - seite * e;
        p.array[i * 3] = x;
        if (art === 's') {
          const d = 0.004,
            gy = (F.mitte(y + d, z) - F.mitte(y - d, z)) / (2 * d),
            gz = (F.mitte(y, z + d) - F.mitte(y, z - d)) / (2 * d);
          nrm.set(seite, -seite * gz, seite * gy).normalize();
          n.array[i * 3] = nrm.x;
          n.array[i * 3 + 1] = nrm.y;
          n.array[i * 3 + 2] = nrm.z;
        } else q.array[i * 2] = tu(x);
      }
      p.needsUpdate = n.needsUpdate = q.needsUpdate = true;
    }
    function schnitt(F) {
      form(rest, 1, F);
      form(abf, -1, F);
      let da = false;
      for (let i = 0; i <= NS; i++) {
        const y = (i / NS) * b,
          z = F.grund ? F.grund(y) : h;
        if (z > 0.0002) da = true;
        for (let r = 0; r < 2; r++) {
          const x = F.mitte(y, z) + (r ? 1 : -1) * (F.fuge / 2 + 0.00005);
          for (let k = 0; k < 2; k++) {
            const j = (i * 4 + r * 2 + k) * 3;
            sp[j] = x;
            sp[j + 1] = k ? z - (z > h - 1e-5 ? 0.00005 : 0) : 0;
            sp[j + 2] = -y;
          }
        }
      }
      steg.visible = da && !F.zu && F.fuge > 0;
      stegG.attributes.position.needsUpdate = true;
    }
    // the marks of the teeth over the cut: every stroke a fine line, a hurried one a rough one
    function spuren(S) {
      const d = m.userData.tex.d,
        R = zufall(5),
        y0 = T.nb + 2 * T.nh;
      for (let j = 0; j < T.sh; j++)
        for (let i = 0; i < T.sb; i++) {
          const y = (i / (T.sb - 1)) * b,
            z = (j / (T.sh - 1)) * h,
            rau = S.rauBei(y, z),
            p = S.tiefeBei(y, z) * S.N * 5.5,
            f = p - Math.floor(p),
            st = 0.05 + 0.1 * hash(Math.floor(p), 1, 7) + 0.3 * rau * hash(Math.floor(p), 2, 7),
            li = (f < 0.35 ? 1 - st : 1 + st * 0.35) * (1 + (R() - 0.5) * (0.05 + 0.22 * rau)),
            a = ((y0 + j) * T.w + i) * 4;
          for (let k = 0; k < 3; k++) d[a + k] = clamp(T.d[a + k] * li, 0, 255);
        }
      m.map.needsUpdate = true;
    }
    schnitt({ mitte: () => 0, grund: () => h, fuge: 0, zu: true });
    return {
      g,
      b,
      h,
      l,
      ueber,
      stoff: m,
      rest: rest.me,
      abfall,
      steg,
      schnitt,
      spuren,
      H,
      weg() {
        for (const e of [rest.ge, abf.ge, stegG]) e.dispose();
        weg(m);
      },
    };
  }
  // ---------------------------------------------------------------- figures drawn as strokes ----------------------------------------------------------------
  const bogen = (cx, cy, rx, ry, a, e, n = 14) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const w = ((a + ((e - a) * i) / n) * Math.PI) / 180;
      return [cx + Math.cos(w) * rx, cy + Math.sin(w) * ry];
    });
  const zug = s => s.split(' ').map(q => q.split(',').map(Number));
  const ZIFFER = {
    0: [bogen(0.3, 0.5, 0.25, 0.48, 0, 360, 22)],
    1: [zug('.1,.74 .36,.98 .36,.02')],
    2: [[...bogen(0.3, 0.71, 0.25, 0.27, 165, -32), ...zug('.05,.02 .57,.02')]],
    3: [[...bogen(0.28, 0.745, 0.23, 0.235, 150, -78), ...bogen(0.28, 0.27, 0.27, 0.25, 84, -150)]],
    4: [zug('.41,.02 .41,.98 .03,.27 .59,.27')],
    5: [[...zug('.53,.98 .13,.98 .09,.56'), ...bogen(0.29, 0.32, 0.27, 0.3, 122, -145)]],
    6: [bogen(0.3, 0.3, 0.25, 0.28, 0, 360, 20), zug('.053,.34 .11,.62 .26,.85 .46,.98')],
    7: [zug('.04,.98 .56,.98 .21,.02')],
    8: [bogen(0.3, 0.75, 0.21, 0.225, 0, 360, 18), bogen(0.3, 0.27, 0.26, 0.255, 0, 360, 20)],
    9: [bogen(0.3, 0.7, 0.25, 0.28, 0, 360, 20), zug('.547,.66 .49,.38 .34,.15 .14,.02')],
  };
  // one stroke with a soft edge into an RGBA picture (row 0 below)
  function strich(d, w, h, ax, ay, bx, by, r, c) {
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - r - 1)),
      x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + r + 1)),
      y0 = Math.max(0, Math.floor(Math.min(ay, by) - r - 1)),
      y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) + r + 1)),
      dx = bx - ax,
      dy = by - ay,
      l2 = dx * dx + dy * dy || 1e-9;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const k = clamp(((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / l2, 0, 1),
          a = clamp(r + 0.5 - Math.hypot(x + 0.5 - ax - dx * k, y + 0.5 - ay - dy * k), 0, 1);
        if (a <= 0) continue;
        const i = (y * w + x) * 4;
        for (let q = 0; q < 3; q++) d[i + q] += (c[q] - d[i + q]) * a;
      }
  }
  // a number: x, y its lower left corner, g its height (px)
  const BREIT = 0.68;
  function schreibe(d, w, h, x, y, g, text, farbe, dick = 0.1) {
    const r = Math.max(0.6, g * dick);
    let u = x;
    for (const z of String(text)) {
      for (const L of ZIFFER[z] || [])
        for (let i = 1; i < L.length; i++)
          strich(d, w, h, u + L[i - 1][0] * g, y + L[i - 1][1] * g, u + L[i][0] * g, y + L[i][1] * g, r, farbe);
      u += BREIT * g;
    }
  }
  const textBreite = (t, g) => (String(t).length * BREIT - 0.08) * g;
  // ---------------------------------------------------------------- the rule and the tape ----------------------------------------------------------------
  // The print between von and bis (cm): millimetres at both edges, every centimetre with its number to the left of its stroke, the tens red.
  // It lies on the timber, its zero at the group's origin, its near edge at y = 0. art: 'zollstock' (wood, 2 m, folding) | 'band' (steel tape)
  const RB = { zollstock: 0.016, band: 0.019 };
  function massstab(U, o = {}) {
    const art = o.art || 'zollstock',
      B = RB[art],
      von = Math.max(0, o.von || 0),
      bis = o.bis || 40,
      k = o.k || 4, // px per mm
      w = Math.round((bis - von) * 10 * k),
      h = Math.round(B * 1000 * k),
      d = new Uint8Array(w * h * 4),
      grund = art === 'band' ? [247, 208, 44] : [244, 217, 120],
      SW = [24, 22, 20],
      ROT = [196, 30, 22];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4,
          f = 1 + 0.035 * (r2(x * 0.02, y * 0.6, 4) - 0.5) - (y < 1 || y > h - 2 ? 0.12 : 0);
        for (let q = 0; q < 3; q++) d[i + q] = clamp(grund[q] * f, 0, 255);
        d[i + 3] = 255;
      }
    const g = h * 0.4;
    for (let c = Math.floor(von); c <= Math.ceil(bis); c++)
      for (let q = 0; q < 10; q++) {
        const x = ((c - von) * 10 + q) * k,
          f = q === 0 && c % 10 === 0 ? ROT : SW;
        if (x < -2 || x > w + 2) continue;
        const l = h * (q === 0 ? 0.3 : q === 5 ? 0.23 : 0.155),
          di = k * (q === 0 ? 0.26 : 0.17);
        strich(d, w, h, x, 0, x, l, di, f);
        strich(d, w, h, x, h - l, x, h, di, f);
        if (q === 0 && c > 0) {
          // (three figures have to find room in one centimetre)
          const g2 = c > 99 ? Math.min(g * 0.84, (g * 8.1 * k) / textBreite(c, g)) : g;
          schreibe(d, w, h, x - textBreite(c, g2) - 0.5 * k, h * 0.3, g2, c, f, f === ROT ? 0.085 : 0.066);
        }
      }
    const gr = new THREE.Group(),
      m = stoff(U, w, h, d, { roughness: art === 'band' ? 0.42 : 0.55 }),
      L = (bis - von) / 100,
      dicke = art === 'band' ? 0.0006 : 0.0032,
      eigen = [];
    const add = (G, mat, schatten = true) => {
      const me = new THREE.Mesh(G, mat);
      me.receiveShadow = schatten;
      me.userData.noMerge = true;
      gr.add(me);
      eigen.push(G);
      return me;
    };
    const G = new THREE.PlaneGeometry(L, B).rotateX(-Math.PI / 2);
    for (let i = 0, q = G.attributes.uv, p = G.attributes.position; i < q.count; i++)
      q.setXY(i, p.getX(i) / L + 0.5, -p.getZ(i) / B + 0.5); // (the picture's first row is the near edge)
    add(G.translate(von / 100 + L / 2, dicke + 0.0001, -B / 2), m);
    add(
      new THREE.BoxGeometry(L, dicke, B).translate(von / 100 + L / 2, dicke / 2, -B / 2),
      U.mat({ color: art === 'band' ? 0xd8b425 : 0xcfa853, roughness: 0.6 })
    );
    // zollstock: the end capped with steel, the joints every 20 cm with their rivets; tape: the hook over the timber's end
    const T = [];
    if (art === 'zollstock') {
      if (von < 0.5)
        T.push(new THREE.BoxGeometry(0.004, dicke + 0.0006, B + 0.0004).translate(0.002, dicke / 2, -B / 2));
      for (let c = 20; c < bis; c += 20)
        if (c > von)
          for (const s of [-0.012, 0.012])
            T.push(
              new THREE.CylinderGeometry(0.0026, 0.0026, 0.0007, 14).translate(c / 100 + s, dicke + 0.0004, -B / 2)
            );
    } else if (von < 0.5)
      T.push(
        new THREE.BoxGeometry(0.014, 0.0009, B * 0.9).translate(0.006, dicke + 0.0006, -B / 2),
        new THREE.BoxGeometry(0.0009, 0.013, B * 0.9).translate(-0.0006, -0.005, -B / 2)
      );
    if (T.length) {
      add(BufferGeometryUtils.mergeGeometries(T, false), U.mat({ color: 0xb9bdc0, roughness: 0.35, metalness: 0.6 }));
      for (const e of T) e.dispose();
    }
    gr.name = 'selbst:massstab';
    return {
      g: gr,
      B,
      dicke,
      weg() {
        for (const e of eigen) e.dispose();
        weg(m);
      },
    };
  }
  // ---------------------------------------------------------------- the carpenter's square ----------------------------------------------------------------
  // The stock lies against the near side of the timber, the blade over its upper side; its right edge is where the pencil runs: x = 0. The blade
  // carries millimetres too.
  function winkel(U) {
    const g = new THREE.Group(),
      L = 0.25,
      B = 0.032,
      D = 0.0016,
      k = 3,
      w = Math.round(L * 1000 * k),
      h = Math.round(B * 1000 * k),
      d = new Uint8Array(w * h * 4),
      DU = [30, 32, 34];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4,
          f = 186 + 22 * (r2(x * 0.014, y * 1.9, 3) - 0.5) + 10 * (r2(x * 0.4, y * 0.05, 5) - 0.5);
        d[i] = f;
        d[i + 1] = f + 3;
        d[i + 2] = f + 5;
        d[i + 3] = 255;
      }
    for (let q = 0; q <= 250; q++) {
      const x = q * k;
      strich(d, w, h, x, 0, x, h * (q % 10 === 0 ? 0.3 : q % 5 === 0 ? 0.2 : 0.12), 0.2 * k, DU);
      if (q % 10 === 0 && q)
        schreibe(d, w, h, x - textBreite(q / 10, h * 0.2) / 2, h * 0.36, h * 0.2, q / 10, DU, 0.07);
    }
    const m = stoff(U, w, h, d, { roughness: 0.32, metalness: 0.45 }),
      eigen = [];
    const add = (G, mat) => {
      const me = new THREE.Mesh(G, mat);
      me.userData.noMerge = true;
      me.receiveShadow = true;
      g.add(me);
      eigen.push(G);
      return me;
    };
    // the blade: the picture runs along it (ahead), its marked edge to the right
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute([-B, D, 0, 0, D, 0, -B, D, -L, 0, D, -L], 3));
    G.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 0], 2));
    G.setIndex([0, 1, 2, 1, 3, 2]);
    add(G, m);
    add(
      new THREE.BoxGeometry(B, D - 0.0002, L).translate(-B / 2, (D - 0.0002) / 2, -L / 2),
      U.mat({ color: 0xa8adb1, roughness: 0.4, metalness: 0.55 })
    );
    // the stock: dark beech with a brass strip where it meets the wood
    const S = B + 0.1;
    add(
      new THREE.BoxGeometry(S, 0.02, 0.022).translate(-S / 2 + 0.004, -0.0095, 0.0125),
      U.mat({ color: 0x6d4526, roughness: 0.55 })
    );
    add(
      new THREE.BoxGeometry(S, 0.02, 0.0016).translate(-S / 2 + 0.004, -0.0095, 0.0008),
      U.mat({ color: 0xc9a24a, roughness: 0.35, metalness: 0.5 })
    );
    g.name = 'selbst:winkel';
    return {
      g,
      B,
      L,
      weg() {
        for (const e of eigen) e.dispose();
        weg(m);
      },
    };
  }
  // ---------------------------------------------------------------- the trestles ----------------------------------------------------------------
  // one of them: its top at the height h, its bar across the timber (along y), four slanting legs, bars between them
  function bock(U, h) {
    const L = [],
      stab = (a, b, q0, q1) => {
        const v0 = new V3(a[0], a[2], -a[1]),
          z = new V3(b[0], b[2], -b[1]).sub(v0),
          l = z.length(),
          mi = v0.clone().addScaledVector(z, 0.5);
        L.push(
          new THREE.BoxGeometry(q0, q1, l)
            .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), z.normalize()))
            .translate(mi.x, mi.y, mi.z)
        );
      };
    L.push(new THREE.BoxGeometry(0.07, 0.07, 0.86).translate(0, h - 0.035, 0));
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) stab([0.03 * e, 0.3 * s, h - 0.03], [0.2 * e, 0.37 * s, 0], 0.07, 0.032);
      stab([-0.13, 0.335 * s, h * 0.42], [0.13, 0.335 * s, h * 0.42], 0.022, 0.06);
    }
    stab([0, -0.33, h * 0.42], [0, 0.33, h * 0.42], 0.09, 0.022);
    const G = BufferGeometryUtils.mergeGeometries(L, false),
      m = new THREE.Mesh(G, U.holz || U.mat({ color: 0xb98f5c, roughness: 0.85 }));
    for (const e of L) e.dispose();
    m.castShadow = m.receiveShadow = true;
    m.userData.noMerge = true;
    m.name = 'selbst:bock';
    return m;
  }
  // ---------------------------------------------------------------- pencil lines ----------------------------------------------------------------
  // a line from a to b (bench frame) on a face with the normal n, d wide: a thin strip a hair above the wood; anteil(k) draws it up to the share k
  function linie(U, a, b, n, d = 0.0008) {
    const A = new V3(a[0], a[2], -a[1]),
      N = new V3(n[0], n[2], -n[1]),
      l = new V3(b[0], b[2], -b[1]).sub(A),
      len = l.length() || 1e-4,
      q = new V3().crossVectors(l, N).normalize(),
      K = Math.max(2, Math.round(len / 0.006)),
      P = [],
      NN = [],
      I = [],
      R = zufall(Math.round(len * 9000) + 3),
      p = new V3();
    for (let i = 0; i <= K; i++) {
      const br = (d / 2) * (0.75 + 0.5 * R()),
        v = (R() - 0.5) * d * 0.25;
      for (const s of [-1, 1]) {
        p.copy(A)
          .addScaledVector(l, i / K)
          .addScaledVector(q, s * br + v)
          .addScaledVector(N, 0.00022);
        P.push(p.x, p.y, p.z);
        NN.push(N.x, N.y, N.z);
      }
      if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    G.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    G.setIndex(I);
    if (!U.blei) U.blei = U.mat({ color: 0x34322f, roughness: 0.5, side: THREE.DoubleSide });
    const me = new THREE.Mesh(G, U.blei);
    me.userData.noMerge = true;
    me.frustumCulled = false;
    me.anteil = k => G.setDrawRange(0, Math.round(clamp(k, 0, 1) * K) * 6);
    return me;
  }
  // ---------------------------------------------------------------- the spirit level ----------------------------------------------------------------
  // l long, its underside at z = 0, along x, its middle at the origin. The vial in the middle lies open above and at both sides: a glass with
  // yellow-green liquid, two black rings, the bubble (blase(mm)). For a post it stands on end: its second vial lies near the upper end.
  function waage(U, l = 0.6) {
    const g = new THREE.Group(),
      h = 0.052,
      t = 0.024,
      M = {
        gelb: U.mat({ color: 0xf2b51c, emissive: 0x2c1f02, roughness: 0.4, metalness: 0.05 }),
        dunkel: U.mat({ color: 0x24262a, roughness: 0.6 }),
        hell: U.mat({ color: 0xe8ebe6, roughness: 0.5 }),
        glas: U.mat({ color: 0xaede1c, roughness: 0.08, transparent: true, opacity: 0.86 }),
        ring: U.mat({ color: 0x14140f, roughness: 0.5 }),
        luft: U.mat({ color: 0xe9f7a4, emissive: 0x4d5a1c, roughness: 0.12 }),
        rand: U.mat({ color: 0x3a5205, roughness: 0.35 }),
        glanz: U.mat({ color: 0xffffff, emissive: 0x9a9a8a, roughness: 0.2 }),
      },
      eigen = [];
    const add = (zu, G, m, o = 0) => {
      const me = new THREE.Mesh(G, m);
      me.userData.noMerge = true;
      me.receiveShadow = !m.transparent;
      me.renderOrder = o;
      zu.add(me);
      eigen.push(G);
      return me;
    };
    const kasten = (x0, x1, z0, z1, d) =>
        new THREE.BoxGeometry(x1 - x0, z1 - z0, d).translate((x0 + x1) / 2, (z0 + z1) / 2, 0),
      eins = L => {
        const G = BufferGeometryUtils.mergeGeometries(L, false);
        for (const e of L) e.dispose();
        return G;
      },
      F = 0.036; // half of the window
    // the body with a window in the middle, open at the top, and one near its end for the upright vial; grooves along its sides, caps at its ends
    const xb = l / 2 - 0.075, // the upright vial
      fb = 0.019;
    add(
      g,
      eins([
        kasten(-l / 2, -F, 0, h, t),
        kasten(F, xb - fb, 0, h, t),
        kasten(xb + fb, l / 2, 0, h, t),
        kasten(xb - fb, xb + fb, 0, 0.0085, t),
        kasten(xb - fb, xb + fb, h - 0.0065, h, t),
        kasten(-F, F, 0, h - 0.026, t),
      ]),
      M.gelb
    );
    add(
      g,
      eins([
        kasten(-l / 2 + 0.03, -F - 0.03, 0.017, 0.035, t + 0.0012),
        ...(xb - fb - F > 0.07 ? [kasten(F + 0.02, xb - fb - 0.02, 0.017, 0.035, t + 0.0012)] : []),
        kasten(-l / 2 - 0.004, -l / 2 + 0.01, -0.0004, h + 0.0012, t + 0.002),
        kasten(l / 2 - 0.01, l / 2 + 0.004, -0.0004, h + 0.0012, t + 0.002),
        // the dark frame of the second window
        kasten(xb - fb - 0.0025, xb - fb + 0.0015, 0.0065, h - 0.0045, t + 0.0016),
        kasten(xb + fb - 0.0015, xb + fb + 0.0025, 0.0065, h - 0.0045, t + 0.0016),
        kasten(xb - fb, xb + fb, 0.0065, 0.0105, t + 0.0016),
        kasten(xb - fb, xb + fb, h - 0.0085, h - 0.0045, t + 0.0016),
      ]),
      M.dunkel
    );
    // … and something light behind its glass
    add(g, kasten(xb - fb, xb + fb, 0.0085, h - 0.0065, 0.0012), M.hell);
    // the bed of the vial: white, so that the liquid shines
    add(g, kasten(-F, F, h - 0.0262, h - 0.0165, t - 0.001), M.hell);
    // r, lang: the glass; strich: half the way between its two lines, halb: half the bubble (mm), rund: how far it reaches round the glass (rad)
    function libelle(r, lang, strich, halb, rund) {
      const v = new THREE.Group(),
        z = (a, d, n, offen) => new THREE.CylinderGeometry(a, a, d, n, 1, !!offen).rotateZ(Math.PI / 2);
      add(v, z(r, lang, 32), M.glas, 3);
      for (const s of [-1, 1]) {
        add(v, z(r + 0.0004, 0.0011, 20, true), M.ring).position.x = (s * strich) / 1000;
        add(v, z(r + 0.0012, 0.0055, 16), M.dunkel).position.x = s * (lang / 2 - 0.001);
      }
      // the bubble lies at the top of the glass: a bright oval with a dark edge, bent like the glass itself
      const bl = new THREE.Group();
      for (const [m, a, b, d] of [
        [M.rand, (halb + 0.45) / 1000, rund, 0.00012],
        [M.luft, (halb - 0.4) / 1000, rund - 0.14, 0.0002],
        [M.glanz, (halb * 0.38) / 1000, 0.14, 0.00028],
      ]) {
        const G = new THREE.RingGeometry(0.02, 1, 28, 5),
          p = G.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const w = p.getY(i) * b + (m === M.glanz ? -0.36 : 0);
          p.setXYZ(i, p.getX(i) * a - (m === M.glanz ? 0.0012 : 0), Math.cos(w) * (r + d), -Math.sin(w) * (r + d));
        }
        G.computeVertexNormals();
        add(bl, G, m);
      }
      v.add(bl);
      g.add(v);
      return { v, blase: x => (bl.position.x = x / 1000) };
    }
    const A = libelle(0.0074, 0.05, GGSREIN.STRICH, 5.6, 0.82),
      B = libelle(0.0068, 0.0335, 4.7, 3.8, 1.3);
    A.v.position.y = h - 0.0088;
    B.v.rotation.z = -Math.PI / 2; // (upright the bubble rises to the level's end)
    B.v.position.set(xb, h * 0.52, 0);
    g.name = 'selbst:waage';
    return {
      g,
      h,
      t,
      l,
      blase: A.blase,
      blase2: B.blase,
      weg() {
        for (const e of eigen) e.dispose();
      },
    };
  }
  // ---------------------------------------------------------------- sawdust ----------------------------------------------------------------
  // flakes that fall under the cut and stay where they land, and the little heap that grows
  function spaene(U, n = 300) {
    const G = new THREE.TetrahedronGeometry(0.0013, 0).scale(1.6, 0.5, 1),
      m = U.mat({ color: 0xe6c48c, roughness: 0.95 }),
      I = new THREE.InstancedMesh(G, m, n),
      P = Array.from({ length: n }, () => ({ fliegt: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, w: 0, s: 1 })),
      _m = new THREE.Matrix4().makeScale(0, 0, 0),
      _q = new THREE.Quaternion(),
      _p = new V3(),
      _s = new V3(),
      _e = new THREE.Euler(),
      R = zufall(77);
    I.frustumCulled = false;
    I.userData.noMerge = true;
    I.receiveShadow = true;
    for (let i = 0; i < n; i++) I.setMatrixAt(i, _m);
    // what lies on the ground: single flakes, each a little aslant, thick in the middle and thin at the edge. They are there from the beginning;
    // the more is sawn, the more of them are drawn, the last ones on top
    const NK = 2400,
      kp = new Float32Array(NK * 9),
      kn = new Float32Array(NK * 9);
    for (let i = 0; i < NK; i++) {
      const w = R() * Math.PI * 2,
        // (every fourth one flew further)
        r = 0.027 * Math.sqrt(-2 * Math.log(1 - R() * 0.985)) * (i % 4 ? 1 : 2.1),
        x = Math.cos(w) * r,
        z = Math.sin(w) * r * 1.3,
        auf = 0.0005 + 0.0085 * Math.exp(-((r / 0.026) ** 2)) * (i / NK) * (0.55 + 0.45 * R()),
        gr = 0.0011 + 0.0021 * R() * R(),
        d = R() * Math.PI * 2,
        nx = (R() - 0.5) * 1.3,
        nz = (R() - 0.5) * 1.3,
        nl = Math.hypot(nx, 1, nz);
      for (let e = 0; e < 3; e++) {
        const q = d - e * 2.1,
          l = gr * (0.6 + 0.6 * R()),
          dx = Math.cos(q) * l,
          dz = Math.sin(q) * l,
          j = i * 9 + e * 3;
        kp[j] = x + dx;
        kp[j + 1] = Math.max(0.0003, auf - nx * dx - nz * dz);
        kp[j + 2] = z + dz;
        kn[j] = nx / nl;
        kn[j + 1] = 1 / nl;
        kn[j + 2] = nz / nl;
      }
    }
    const HG = new THREE.BufferGeometry();
    HG.setAttribute('position', new THREE.BufferAttribute(kp, 3));
    HG.setAttribute('normal', new THREE.BufferAttribute(kn, 3));
    HG.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(NK * 6), 2)); // (the same attributes as everything else: the same program)
    const heap = new THREE.Mesh(HG, m);
    heap.visible = false;
    heap.userData.noMerge = true;
    heap.receiveShadow = true;
    const g = new THREE.Group();
    g.add(I, heap);
    g.name = 'selbst:spaene';
    let k = 0,
      menge = 0,
      an = 0;
    return {
      g,
      // some flakes from the place p (bench frame) with the way v
      wirf(p, v, anzahl) {
        for (let i = 0; i < anzahl; i++) {
          const q = P[(k = (k + 1) % n)];
          q.fliegt = true;
          q.x = p[0] + (R() - 0.5) * 0.004;
          q.y = p[1] + (R() - 0.5) * 0.012;
          q.z = p[2] + (R() - 0.5) * 0.004;
          q.vx = v[0] + (R() - 0.5) * 0.16;
          q.vy = v[1] + (R() - 0.5) * 0.22;
          q.vz = v[2] + (R() - 0.5) * 0.2;
          q.w = R() * 6;
          q.s = 0.7 + R() * R() * 2.2;
          an++;
        }
        menge += anzahl;
      },
      // → is something still in the air?
      takt(dt, z0 = 0) {
        if (!an) return false;
        an = 0;
        const br = Math.exp(-dt * 3.2); // light things: the air slows them soon
        for (let i = 0; i < n; i++) {
          const q = P[i];
          if (!q.fliegt) continue;
          q.vz -= 9.8 * dt;
          q.vx *= br;
          q.vy *= br;
          q.vz *= br;
          q.x += q.vx * dt;
          q.y += q.vy * dt;
          q.z += q.vz * dt;
          q.w += dt * 9;
          if (q.z <= z0 + 0.001) {
            q.z = z0 + 0.0008;
            q.fliegt = false;
          } else an++;
          _e.set(q.w, q.w * 0.7, q.fliegt ? q.w * 1.3 : 0);
          _m.compose(_p.set(q.x, q.z, -q.y), _q.setFromEuler(_e), _s.setScalar(q.s));
          I.setMatrixAt(i, _m);
        }
        I.instanceMatrix.needsUpdate = true;
        return true;
      },
      haufen(x, y, z) {
        const v = clamp(menge / 900, 0, 1);
        heap.visible = v > 0.01;
        heap.position.set(x, z, -y);
        HG.setDrawRange(0, Math.round(NK * v) * 3);
      },
      weg() {
        G.dispose();
        HG.dispose();
        I.dispose();
      },
    };
  }
  return {
    holz,
    bild,
    balken,
    massstab,
    winkel,
    bock,
    linie,
    waage,
    spaene,
    schreibe,
    textBreite,
    strich,
    stoff,
    weg,
    r1,
    r2,
    ZIFFER,
    TEIL,
    MITTE,
  };
})();
if (typeof window !== 'undefined') window.GGSBILD = GGSBILD;

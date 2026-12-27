// ===================== bau3d: the shapes of trees and shrubs, grown by the kit of today's planner (BAUMKIT) =====================
// The kit (eztree/), the kinds (garden/baum_arten.js, gbau/gb_baumart_rein.js BAU) and what makes a crown a crown (garden/baum_krone.js) are used as they are. How they are put
// together stands in garden/trees.js and gbau/gb_baumart.js – modules that plant Falko's garden when they are loaded and therefore cannot be used here; what is taken over from
// them says so. Only shapes, no pictures and no materials (bau_baum.js); each shape is grown once a page.
//   BAUMKIT.form(name) → K { H, R: height and radius in the shape's own measure, holz: [near, mid, far, its trunk alone], laub: [near, mid, far], strauch, bild: its leaf
//                            picture, px, test, rinde: { typ, ton, x, y } }
//   BAUMKIT.fernst(K, keep) → a very far crown: the share `keep` of its cards, enlarged     BAUMKIT.zwilling(geo) → the same cards in a shuffled order, a draw range of its own
//   BAUMKIT.einNetz(holz, laub) → both in one mesh (the wood beside the picture)             BAUMKIT.spitzen(geo) → where blossom sits, [x, y, z …]
import * as THREE from 'three';
import { Tree } from '../../eztree/tree.js';
import { BAUMARTEN } from '../../garden/baum_arten.js';
import { BAUMKRONE } from '../../garden/baum_krone.js';
import { GBBAUMREIN } from '../../gbau/gb_baumart_rein.js';
export const BAUMKIT = (() => {
  const HILF = { karten: BAUMARTEN.karten, wuchs: BAUMARTEN.wuchs, borke: BAUMARTEN.borke, kraft: BAUMARTEN.kraft },
    FORM = new Map(),
    S = { ms: 0, gebaut: 0 };
  // the kit without its own materials (they would fetch their pictures from somewhere else)
  class Wuchs extends Tree {
    createBranchesGeometry() {
      this.branchesMesh.geometry = netz(this.branches);
    }
    createLeavesGeometry() {
      this.leavesMesh.geometry = netz(this.leaves);
    }
    createTrellis() {}
  }
  function netz(b) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.verts), 3));
    if (b.normals.length === b.verts.length)
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.normals), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uvs), 2));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.indices), 1));
    return g;
  }

  // ---------------- as garden/trees.js has them: barkLOD, thinCards, treeLeafLevels, einNetz ----------------
  function borkeStufe(bg, meta, maxLevel, kSec, kSeg) {
    const P = bg.attributes.position.array,
      N = bg.attributes.normal.array,
      C = bg.attributes.color.array,
      pos = [],
      nor = [],
      col = [],
      uv = [],
      idx = [];
    for (const [off, sec, seg, lv] of meta) {
      if (lv > maxLevel) continue;
      const ns = Math.max(1, Math.round(sec * kSec)),
        ng = Math.max(3, Math.round(seg * kSeg)),
        base = pos.length / 3;
      for (let m = 0; m <= ns; m++) {
        const i = Math.round((m * sec) / ns);
        for (let k = 0; k <= ng; k++) {
          const v = off + i * (seg + 1) + Math.round((k * seg) / ng);
          pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
          nor.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
          col.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]);
          uv.push(k / ng, m % 2);
        }
      }
      for (let m = 0; m < ns; m++)
        for (let k = 0; k < ng; k++) {
          const a = base + m * (ng + 1) + k,
            c = a + ng + 1;
          idx.push(a, c, a + 1, a + 1, c, c + 1);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }
  const wurf = q => {
    const h = Math.sin(q * 12.9898) * 43758.5453;
    return h - Math.floor(h);
  };
  // fewer cards, each enlarged about its middle: the same crown from further off
  function duenner(geo, keep, grow) {
    const ix = geo.index.array,
      P0 = geo.attributes.position.array,
      P = Float32Array.from(P0),
      out = [];
    for (let q = 0; q < ix.length / 6; q++) {
      if (wurf(q) > keep) continue;
      const i0 = ix[q * 6] * 3;
      for (let d = 0; d < 3; d++) {
        const c = (P0[i0 + d] + P0[i0 + 3 + d] + P0[i0 + 6 + d] + P0[i0 + 9 + d]) / 4;
        for (let k = 0; k < 4; k++) P[i0 + k * 3 + d] = (P0[i0 + k * 3 + d] - c) * grow + c;
      }
      for (let k = 0; k < 6; k++) out.push(ix[q * 6 + k]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    for (const n of ['normal', 'uv', 'color']) g.setAttribute(n, geo.attributes[n]);
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(out), 1));
    return g;
  }
  const STUFEN = [
    [0.45, 1.4],
    [0.22, 1.96],
  ];
  function laubStufen(lg) {
    const L = [lg, duenner(lg, ...STUFEN[0]), duenner(lg, ...STUFEN[1])];
    // each card knows what becomes of it at the next level (garden/baum_licht.js lets it grow or shrink on the way there)
    for (const st of [0, 1]) {
      const P = L[st].attributes.position,
        ix = lg.index.array,
        A = new Float32Array(P.count * 4);
      for (let q = 0; q < ix.length / 6; q++) {
        const i0 = ix[q * 6],
          m = [0, 0, 0];
        for (let k = 0; k < 4; k++)
          ((m[0] += P.getX(i0 + k) / 4), (m[1] += P.getY(i0 + k) / 4), (m[2] += P.getZ(i0 + k) / 4));
        for (let k = 0; k < 4; k++)
          A.set(
            [
              P.getX(i0 + k) - m[0],
              P.getY(i0 + k) - m[1],
              P.getZ(i0 + k) - m[2],
              wurf(q) > STUFEN[st][0] ? -1 - st : 1 + st,
            ],
            (i0 + k) * 4
          );
      }
      L[st].setAttribute('karte', new THREE.BufferAttribute(A, 4));
    }
    const p = L[2].attributes.position;
    L[2].setAttribute('karte', new THREE.BufferAttribute(new Float32Array(p.count * 4), 4));
    return L;
  }
  function einNetz(bg, lg, weiss) {
    const nb = bg.attributes.position.count,
      // (only the corners the cards use)
      ix = lg.index.array,
      neu = new Map(),
      alt = [];
    const ib = [];
    for (let i = 0; i < ix.length; i++) {
      let k = neu.get(ix[i]);
      if (k === undefined) {
        neu.set(ix[i], (k = alt.length));
        alt.push(ix[i]);
      }
      ib.push(nb + k);
    }
    const G = new THREE.BufferGeometry();
    for (const [n, k] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
      ['color', 3],
      ['karte', 4],
    ]) {
      const A = new Float32Array((nb + alt.length) * k),
        b = bg.attributes[n],
        l = lg.attributes[n];
      if (b) A.set(b.array.subarray(0, nb * k));
      if (l) for (let i = 0; i < alt.length; i++) for (let d = 0; d < k; d++) A[(nb + i) * k + d] = l.array[alt[i] * k + d]; // prettier-ignore
      if (n === 'uv') for (let i = 0; i < nb; i++) A[i * 2] += 2;
      if (n === 'color' && weiss) for (let i = 0; i < nb * 3; i++) A[i] *= weiss[i % 3];
      G.setAttribute(n, new THREE.BufferAttribute(A, k));
    }
    G.setIndex(new THREE.BufferAttribute(new (nb + alt.length > 65535 ? Uint32Array : Uint16Array)([...bg.index.array, ...ib]), 1)); // prettier-ignore
    G.userData.holz = bg.index.count;
    G.computeBoundingBox();
    G.computeBoundingSphere();
    return G;
  }
  // ---------------- as garden/laub_jahr.js: the cards in a shuffled order, so that a share of the index thins the crown evenly ----------------
  function zwilling(g) {
    const t = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(g.attributes)) t.setAttribute(n, a);
    t.setIndex(g.index.clone());
    if (!g.boundingBox) g.computeBoundingBox();
    if (!g.boundingSphere) g.computeBoundingSphere();
    t.boundingBox = g.boundingBox.clone();
    t.boundingSphere = g.boundingSphere.clone();
    const holz = g.userData.holz | 0,
      ix = t.index.array.subarray(holz),
      n = Math.floor(ix.length / 6);
    let s = 20261211;
    const zufall = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(zufall() * (i + 1));
      if (i === j) continue;
      for (let k = 0; k < 6; k++) {
        const q = ix[i * 6 + k];
        ix[i * 6 + k] = ix[j * 6 + k];
        ix[j * 6 + k] = q;
      }
    }
    t.userData.holz = holz;
    t.userData.karten = n;
    return t;
  }
  // ---------------- as gbau/gb_baumart.js: a pollard's knob, the fox-red upper stem of a Scots pine ----------------
  const NACH = {
    kopf(K) {
      for (const [g, kSec, kSeg] of [
        [K.holz[0], 1, 1],
        [K.holz[1], 0.5, 0.5],
        [K.holz[2], 0.34, 0.4],
      ]) {
        const ns = kSec === 1 ? 9 : Math.max(1, Math.round(9 * kSec)),
          ng = kSeg === 1 ? 12 : Math.max(3, Math.round(12 * kSeg)),
          A = g.attributes.position;
        for (let m = 0; m <= ns; m++) {
          const u = m / ns,
            f = u > 0.97 ? 0.3 : u > 0.6 ? 1 + 0.55 * Math.sin(((u - 0.6) / 0.37) * Math.PI * 0.62) : 1;
          let x = 0,
            y = 0,
            z = 0;
          for (let k = 0; k < ng; k++) {
            const v = m * (ng + 1) + k;
            x += A.getX(v) / ng;
            y += A.getY(v) / ng;
            z += A.getZ(v) / ng;
          }
          for (let k = 0; k <= ng; k++) {
            const v = m * (ng + 1) + k,
              q = u > 0.6 && u < 0.97 ? f * (1 + 0.16 * Math.sin(((k % ng) / ng) * 18.85 + m)) : f;
            A.setXYZ(v, x + (A.getX(v) - x) * q, u > 0.97 ? y + 0.25 : A.getY(v), z + (A.getZ(v) - z) * q);
          }
        }
        g.computeVertexNormals();
      }
    },
    kiefer(K) {
      for (const g of K.holz) {
        const C = g.attributes.color,
          A = g.attributes.position;
        for (let i = 0; i < C.count; i++) {
          const t = THREE.MathUtils.smoothstep(A.getY(i) / K.H, 0.3, 0.58);
          C.setXYZ(i, C.getX(i) * (1 + 0.75 * t), C.getY(i) * (1 + 0.02 * t), C.getZ(i) * (1 - 0.38 * t));
        }
      }
    },
  };

  // ---------------- one shape (garden/trees.js buildTreeKind) ----------------
  function form(name) {
    if (FORM.has(name)) return FORM.get(name);
    const t0 = performance.now(),
      B = GBBAUMREIN.BAU[name],
      k = B || BAUMARTEN.LISTE.find(q => q.key === name);
    if (!k) return null;
    const t = new Wuchs();
    t.loadPreset(k.preset, true);
    t.options.seed = k.seed;
    if (k.mod) k.mod(t.options, HILF);
    t.generate();
    const bg = t.branchesMesh.geometry,
      lg = t.leavesMesh.geometry,
      o = t.options;
    bg.computeBoundingBox();
    lg.computeBoundingBox();
    const bb = bg.boundingBox.clone().union(lg.boundingBox),
      H = bb.max.y - Math.max(0, bb.min.y),
      R = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2,
      F = BAUMKRONE.licht(lg, k.look),
      fuss = (k.look && k.look.fuss) ?? BAUMKRONE.STANDARD.fuss;
    BAUMKRONE.laub(lg, F, k.look);
    BAUMKRONE.wurzel(bg, t.branchMeta, H, fuss, k.seed);
    BAUMKRONE.rinde(bg, F, H, k.look);
    BAUMKRONE.knoten(bg, t.branchMeta, H, k.look && k.look.knoten);
    if (k.viertel != null) BAUMARTEN.viertel(lg, k.viertel);
    const L = o.branch.levels,
      meta = t.branchMeta,
      holz = [bg, borkeStufe(bg, meta, L >= 2 ? L - 1 : L, 0.5, 0.5), borkeStufe(bg, meta, Math.min(1, Math.max(0, L - 1)), 0.34, 0.4), borkeStufe(bg, meta, 0, 0.2, 0.3)]; // prettier-ignore
    if (fuss > 0)
      for (const [g, kSeg] of [
        [holz[1], 0.5],
        [holz[2], 0.4],
        [holz[3], 0.3],
      ])
        BAUMKRONE.fuss(g, Math.max(3, Math.round(meta[0][2] * kSeg)), fuss);
    const bild = o.leaves.type,
      K = {
        name,
        H,
        R,
        holz,
        laub: laubStufen(lg),
        strauch: k.viertel != null,
        bild,
        test: Math.max(0.35, o.leaves.alphaTest || 0.5),
        px: k.viertel != null ? 256 : /^laub_/.test(bild) ? 512 : bild === 'pine' ? 256 : 128,
        rinde: { typ: o.bark.type, ton: o.bark.tint, x: o.bark.textureScale.x, y: o.bark.textureScale.y },
        tint: B ? 0xffffff : k.tint,
      };
    if (k.nach) NACH[k.nach](K);
    for (const g of [...K.holz, ...K.laub]) {
      g.computeBoundingBox();
      g.computeBoundingSphere();
    }
    FORM.set(name, K);
    S.gebaut++;
    S.ms += performance.now() - t0;
    return K;
  }
  // a crown for very far away: any share of its cards
  function fernst(K, keep) {
    const k = Math.min(0.22, keep);
    return duenner(K.laub[0], k, 0.93 / Math.sqrt(k));
  }

  // ---------------- as gplan/gplan_3d.js spitzen: near the tips of the outer twigs, where one sees blossom ----------------
  function spitzen(geo) {
    if (geo.userData.spitzen) return geo.userData.spitzen;
    const idx = geo.index.array,
      P = geo.attributes.position,
      n = Math.floor(idx.length / 6),
      step = Math.max(1, Math.floor(n / 700)),
      m = Math.ceil(n / step),
      Q = new Float32Array(m * 3),
      B = new Float32Array(m),
      F = new Uint16Array(m),
      c = [0, 0, 0];
    for (let k = 0; k < m; k++) {
      const i = idx[k * step * 6];
      for (let d = 0; d < 3; d++) {
        const a = P.getComponent(i, d),
          b = P.getComponent(i + 3, d);
        Q[k * 3 + d] = 0.4 * (a + b) + 0.1 * (P.getComponent(i + 1, d) + P.getComponent(i + 2, d));
        c[d] += Q[k * 3 + d] / m;
        B[k] += (a - b) * (a - b);
      }
      B[k] = Math.sqrt(B[k]);
    }
    for (let a = 0; a < m; a++) {
      const x = Q[a * 3],
        y = Q[a * 3 + 1],
        z = Q[a * 3 + 2],
        l = Math.hypot(x - c[0], y - c[1], z - c[2]) || 1,
        ux = (x - c[0]) / l,
        uy = (y - c[1]) / l,
        uz = (z - c[2]) / l;
      for (let b = 0; b < m; b++) {
        const ex = Q[b * 3] - x,
          ey = Q[b * 3 + 1] - y,
          ez = Q[b * 3 + 2] - z,
          s = ex * ux + ey * uy + ez * uz,
          w = 0.45 * B[b];
        if (s > 0.33 * w && ex * ex + ey * ey + ez * ez - s * s < w * w) F[a]++;
      }
    }
    const W = Array.from(F, (f, k) => [f, k])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      .slice(0, Math.max(1, Math.round(m * 0.4)))
      .sort((a, b) => ((a[1] * 0.618034) % 1) - ((b[1] * 0.618034) % 1));
    return (geo.userData.spitzen = new Float32Array(W.flatMap(w => [...Q.subarray(w[1] * 3, w[1] * 3 + 3)])));
  }
  return { form, fernst, zwilling, einNetz, spitzen, S };
})();

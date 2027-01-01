// ===================== natur-ernte 7: the harvest drawn – many small models in one net, little pictures of them (GGERNTEBILD) =====================
// gplan/gp_ernte_form.js makes the things as triangles with a colour at every corner; here any number of them becomes one geometry in one material the
// page has already (core/assets.js plain with vertex colours: the program of the garden's stones and small animals – none of its own), so a basket full of
// fruit, all the ripe fruit near the walker, a rack of jars are one draw call each. Every thing is built once per variant and kept.
//   GGERNTEBILD.geo(teile)        [{ ding, o, M }] → BufferGeometry (M: a placing of GPEFORM, three's frame)      .mesh(teile, name)
//   GGERNTEBILD.fern(name, reif)  the same thing as a ball of twenty triangles in its colours, for far off (a truss: one ball for each fruit)
//   GGERNTEBILD.setze(mesh, teile)  gives a mesh a new net, the old one is freed
//   GGERNTEBILD.bildchen(name, o) a small picture (data URL) painted from the model itself – for the lists
import * as THREE from 'three';
import { plain } from '../core/assets.js';
import { GPEFORM as F } from '../gplan/gp_ernte_form.js';
export const GGERNTEBILD = (() => {
  const S = { netze: 0, tris: 0, ms: 0, arten: 0 };
  let MAT = null,
    GLAS = null;
  const mat = () => {
    if (!MAT) {
      MAT = plain({ vertexColors: true, roughness: 0.55, metalness: 0, envMapIntensity: 0.8, side: THREE.FrontSide });
      MAT.name = 'ernte';
    }
    return MAT;
  };
  const glas = () => {
    if (!GLAS) {
      GLAS = plain({
        color: 0xe8f2f0,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        roughness: 0.08,
        envMapIntensity: 1.6,
      });
      GLAS.name = 'ernte-glas';
    }
    return GLAS;
  };
  const PROTO = new Map();
  function proto(name, o = {}) {
    const key = name + '|' + JSON.stringify(o);
    let q = PROTO.get(key);
    if (!q) {
      q = F.ding(name, o);
      if (PROTO.size > 240) PROTO.clear();
      PROTO.set(key, q);
      S.arten = PROTO.size;
    }
    return q;
  }
  // what a thing is made of, seen from far: the bodies that hang beside each other (the tomatoes of a truss, not the leaves of a cabbage, which lie in each other)
  function koerper(g) {
    const n = g.pos.length / 3,
      zu = Int32Array.from({ length: n }, (_, i) => i),
      wer = i => {
        while (zu[i] !== i) i = zu[i] = zu[zu[i]];
        return i;
      };
    for (let i = 0; i < g.idx.length; i += 3) for (const k of [1, 2]) zu[wer(g.idx[i + k])] = wer(g.idx[i]);
    const L = new Map();
    for (let i = 0; i < g.idx.length; i += 3) {
      const w = wer(g.idx[i]);
      let q = L.get(w);
      if (!q) L.set(w, (q = { a: [9, 9, 9], b: [-9, -9, -9], t: [] }));
      q.t.push(i);
      for (let e = 0; e < 3; e++)
        for (let k = 0; k < 3; k++) {
          const v = g.pos[g.idx[i + e] * 3 + k];
          q.a[k] = Math.min(q.a[k], v);
          q.b[k] = Math.max(q.b[k], v);
        }
    }
    const M = [...L.values()];
    for (const q of M) q.v = (q.b[0] - q.a[0]) * (q.b[1] - q.a[1]) * (q.b[2] - q.a[2]);
    M.sort((x, y) => y.v - x.v);
    const gross = M.filter(q => q.v > 0.2 * M[0].v).slice(0, 7),
      mitte = q => [0, 1, 2].map(k => (q.a[k] + q.b[k]) / 2),
      weit = q => Math.cbrt(q.v),
      frei =
        gross.length > 1 &&
        gross.every((q, i) =>
          gross.every(
            (r, j) => j <= i || Math.hypot(...mitte(q).map((v, k) => v - mitte(r)[k])) > 0.3 * (weit(q) + weit(r))
          )
        );
    if (frei) return gross;
    const alle = { a: [9, 9, 9], b: [-9, -9, -9], t: M.flatMap(q => q.t) };
    for (const q of M)
      for (let k = 0; k < 3; k++) {
        alle.a[k] = Math.min(alle.a[k], q.a[k]);
        alle.b[k] = Math.max(alle.b[k], q.b[k]);
      }
    return [alle];
  }
  // every body as a ball of twenty triangles, as large as it is and in its colours. (Until 31.12.2026 one ball for the whole thing: a truss of tomatoes looked like a single
  // fruit as large as a hand, from above also close by)
  const FERN = new Map();
  let IKO = null;
  function fern(name, o = {}) {
    const key = name + '|' + JSON.stringify(o);
    let q = FERN.get(key);
    if (q) return q;
    if (!IKO) IKO = new THREE.IcosahedronGeometry(1, 0).attributes.position.array;
    const g = proto(name, o),
      K = koerper(g),
      m = IKO.length / 3,
      pos = new Float32Array(m * 3 * K.length),
      nor = new Float32Array(m * 3 * K.length),
      col = new Float32Array(m * 3 * K.length),
      idx = new Uint16Array(m * K.length);
    K.forEach(({ a, b, t }, nr) => {
      // V55: the colour of its skin on this side, every triangle by its size – by all its corners an apple was as brown as its stalk, which has many small ones
      const F3 = [];
      for (const i of t) {
        const [p, q, r] = [g.idx[i] * 3, g.idx[i + 1] * 3, g.idx[i + 2] * 3],
          u = [0, 1, 2].map(k => g.pos[q + k] - g.pos[p + k]),
          v = [0, 1, 2].map(k => g.pos[r + k] - g.pos[p + k]),
          m = [0, 1, 2].map(k => (g.pos[p + k] + g.pos[q + k] + g.pos[r + k]) / 3 - (a[k] + b[k]) / 2),
          l = Math.hypot(...m) || 1;
        F3.push([
          Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]),
          ...m.map(x => x / l),
          ...[0, 1, 2].map(k => (g.col[p + k] + g.col[q + k] + g.col[r + k]) / 3),
        ]);
      }
      const SEITE = new Map(), // (twelve corners, sixty times)
        haut = (x, y, z) => {
          const k = [x, y, z].map(t => t.toFixed(2)).join();
          let c = SEITE.get(k);
          if (!c) {
            c = [0, 0, 0];
            let ganz = 0;
            for (const t of F3) {
              const w = t[0] * (0.02 + Math.max(0, t[1] * x + t[2] * y + t[3] * z) ** 3);
              ganz += w;
              for (let q = 0; q < 3; q++) c[q] += w * t[4 + q];
            }
            for (let q = 0; q < 3; q++) c[q] /= ganz || 1;
            SEITE.set(k, c);
          }
          return c;
        };
      for (let i = 0; i < m; i++) {
        const j = nr * m + i,
          c = haut(IKO[i * 3], IKO[i * 3 + 1], IKO[i * 3 + 2]);
        for (let k = 0; k < 3; k++) {
          pos[j * 3 + k] = (a[k] + b[k]) / 2 + (IKO[i * 3 + k] * (b[k] - a[k])) / 2;
          nor[j * 3 + k] = IKO[i * 3 + k];
          col[j * 3 + k] = c[k];
        }
        idx[j] = j;
      }
    });
    q = { pos, nor, col, idx };
    FERN.set(key, q);
    return q;
  }
  function geo(teile) {
    const t0 = performance.now(),
      L = teile.map(t => [t.netz || (t.fern ? fern(t.ding, t.o) : proto(t.ding, t.o)), t.M, t.ton || 1]);
    let nv = 0,
      ni = 0;
    for (const [g] of L) {
      nv += g.pos.length / 3;
      ni += g.idx.length;
    }
    const pos = new Float32Array(nv * 3),
      nor = new Float32Array(nv * 3),
      col = new Float32Array(nv * 3),
      idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0,
      i0 = 0;
    for (const [g, M, ton] of L) {
      const p = g.pos,
        n = g.nor,
        c = g.col,
        o = v * 3;
      if (M) {
        const [a, b, d, e, f, h, i, j, k, x, y, z] = M,
          s = 1 / Math.max(1e-6, Math.hypot(a, e, i));
        for (let q = 0; q < p.length; q += 3) {
          const X = p[q],
            Y = p[q + 1],
            Z = p[q + 2],
            U = n[q] * s,
            V = n[q + 1] * s,
            W = n[q + 2] * s;
          pos[o + q] = a * X + b * Y + d * Z + x;
          pos[o + q + 1] = e * X + f * Y + h * Z + y;
          pos[o + q + 2] = i * X + j * Y + k * Z + z;
          nor[o + q] = a * U + b * V + d * W;
          nor[o + q + 1] = e * U + f * V + h * W;
          nor[o + q + 2] = i * U + j * V + k * W;
        }
      } else {
        pos.set(p, o);
        nor.set(n, o);
      }
      if (ton === 1) col.set(c, o);
      else for (let q = 0; q < c.length; q++) col[o + q] = c[q] * ton;
      for (let q = 0; q < g.idx.length; q++) idx[i0 + q] = g.idx[q] + v;
      v += p.length / 3;
      i0 += g.idx.length;
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    G.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    G.setAttribute('color', new THREE.BufferAttribute(col, 3));
    G.setIndex(new THREE.BufferAttribute(idx, 1));
    if (nv) G.computeBoundingSphere();
    else G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
    S.netze++;
    S.tris = ni / 3;
    S.ms = +(performance.now() - t0).toFixed(1);
    return G;
  }
  function mesh(teile, name, schatten = true) {
    const m = new THREE.Mesh(geo(teile), mat());
    m.name = 'ernte:' + name;
    m.castShadow = schatten;
    m.receiveShadow = true;
    m.userData.noMerge = true;
    m.visible = teile.length > 0;
    return m;
  }
  function setze(m, teile) {
    m.geometry.dispose();
    m.geometry = geo(teile);
    m.visible = teile.length > 0;
    return m;
  }
  // glass jars: their skins as one see-through mesh
  function glaeser(Ms, name) {
    const m = new THREE.Mesh(geo(Ms.map(M => ({ ding: 'glashaut', M }))), glas());
    m.name = 'ernte:' + name;
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 2;
    m.userData.noMerge = true;
    m.visible = Ms.length > 0;
    return m;
  }
  // ---------------- a little picture painted from the model: seen from the front and a little above, light from the upper left ----------------
  const BILD = new Map();
  function bildchen(name, o = {}, px = 44) {
    const key = name + '|' + JSON.stringify(o) + px;
    let u = BILD.get(key);
    if (u !== undefined) return u;
    u = '';
    try {
      const g = proto(name, o),
        n = g.pos.length / 3,
        w = px * 2,
        lang = (F.MASS[name] || {}).liegt,
        dy = lang ? 0.7 : 0.5,
        el = lang ? 0.95 : 0.42,
        cy = Math.cos(dy),
        sy = Math.sin(dy),
        ce = Math.cos(el),
        se = Math.sin(el),
        X = new Float32Array(n),
        Y = new Float32Array(n),
        T = new Float32Array(n);
      let a = 1e9,
        b = -1e9,
        c = 1e9,
        d = -1e9;
      for (let i = 0; i < n; i++) {
        const x = g.pos[i * 3] * cy + g.pos[i * 3 + 2] * sy,
          z = -g.pos[i * 3] * sy + g.pos[i * 3 + 2] * cy,
          y = g.pos[i * 3 + 1];
        X[i] = x;
        Y[i] = -(y * ce - z * se);
        T[i] = y * se + z * ce;
        a = Math.min(a, X[i]);
        b = Math.max(b, X[i]);
        c = Math.min(c, Y[i]);
        d = Math.max(d, Y[i]);
      }
      const m = (w - 6) / Math.max(b - a, d - c, 1e-6),
        ox = w / 2 - ((a + b) / 2) * m,
        oy = w / 2 - ((c + d) / 2) * m,
        nt = g.idx.length / 3,
        ord = [],
        cv = document.createElement('canvas');
      cv.width = cv.height = w;
      const x2 = cv.getContext('2d');
      for (let t = 0; t < nt; t++) {
        const i = g.idx[t * 3],
          j = g.idx[t * 3 + 1],
          k = g.idx[t * 3 + 2];
        if ((X[j] - X[i]) * (Y[k] - Y[i]) - (X[k] - X[i]) * (Y[j] - Y[i]) >= 0) continue; // (its back)
        ord.push([t, T[i] + T[j] + T[k]]);
      }
      ord.sort((p, q) => p[1] - q[1]);
      const s = v =>
        Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)));
      for (const [t] of ord) {
        const i = g.idx[t * 3],
          j = g.idx[t * 3 + 1],
          k = g.idx[t * 3 + 2],
          nx = g.nor[i * 3] * cy + g.nor[i * 3 + 2] * sy,
          nz = -g.nor[i * 3] * sy + g.nor[i * 3 + 2] * cy,
          ny = g.nor[i * 3 + 1],
          l = 0.42 + 0.85 * Math.max(0, -0.45 * nx + 0.7 * ny + 0.55 * nz);
        x2.fillStyle =
          x2.strokeStyle = `rgb(${s(g.col[i * 3] * l * 1.25)},${s(g.col[i * 3 + 1] * l * 1.25)},${s(g.col[i * 3 + 2] * l * 1.25)})`;
        x2.beginPath();
        x2.moveTo(ox + X[i] * m, oy + Y[i] * m);
        x2.lineTo(ox + X[j] * m, oy + Y[j] * m);
        x2.lineTo(ox + X[k] * m, oy + Y[k] * m);
        x2.closePath();
        x2.fill();
        x2.lineWidth = 0.7;
        x2.stroke();
      }
      u = cv.toDataURL('image/png');
    } catch (e) {
      console.warn('gg_ernte_bild', e);
    }
    BILD.set(key, u);
    return u;
  }
  // from the site's metres (x east, y north, z up) to a placing in three's frame, turned by `dreh` about the vertical
  const ort = (x, y, z, dreh = 0) => F.reihe(F.an(x, z, -y), F.um.y(dreh));
  return { S, mat, glas, proto, fern, geo, mesh, setze, glaeser, bildchen, ort, F };
})();
window.GGERNTEBILD = GGERNTEBILD;

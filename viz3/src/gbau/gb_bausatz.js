// ===================== natur-flaechen 10: meadows and pond plants from ready-made pieces (GBBAUSATZ, pure) =====================
// A meadow has a thousand stems, and it is built anew at every step while its outline is drawn. A stem more is no new flower: each kind is built in a few
// versions (gb_gruen.js) in the state of the day, once; every plant is one of them, turned, a little larger or smaller, lighter or darker, set down at its
// place. Same result as GBGRUEN.netz – a tenth of its time.
//   GBBAUSATZ.netz(liste, { tag, fein, schnitt })   → { pos, nor, uv, col, wind, idx, n, stiele }   as GBGRUEN.netz; stiele: [first corner, corners, x, y …] per
//                                                    plant, x and y in the thing's frame – gb_3d.js lays a whole plant on the ground at once
//   GBBAUSATZ.S                                      { stuecke: pieces kept, gebaut }
import { LAUBREIN } from '../garden/laub_jahr_rein.js';
import { GBGRUEN } from './gb_gruen.js';
export const GBBAUSATZ = (() => {
  const VIELE = 8, // versions of a kind
    LAGER = new Map(),
    S = { stuecke: 0, gebaut: 0 };
  function stueck(art, v, tag, fein, schnitt) {
    const key = art + '|' + v + '|' + tag + '|' + fein + '|' + (schnitt || '');
    let q = LAGER.get(key);
    if (q === undefined) {
      // (the pieces of earlier days go)
      if (LAGER.size > 900) LAGER.clear();
      const n = GBGRUEN.netz([{ art, x: 0, y: 0, z: 0, h: 1, k: v * 7919 + 11 }], { tag, fein, schnitt });
      q = n.pos.length ? n : null;
      // thin stems, petals, ears in a meadow let the light through: lit from every side, none turns black against the sun
      if (q && art.startsWith('w_') && art !== 'w_boden')
        for (let i = 0; i < n.nor.length; i += 3) {
          const x = n.nor[i] * 0.45,
            y = n.nor[i + 1] * 0.5 + 0.6,
            z = n.nor[i + 2] * 0.45,
            l = Math.sqrt(x * x + y * y + z * z) || 1;
          n.nor[i] = x / l;
          n.nor[i + 1] = y / l;
          n.nor[i + 2] = z / l;
        }
      // … and their thin green shines through: a third lighter than the leaves of a bed
      if (q && art.startsWith('w_') && art !== 'w_boden')
        for (let i = 0; i < n.col.length; i += 4)
          if (n.col[i + 1] > n.col[i] * 1.05 && n.col[i + 1] > n.col[i + 2] * 1.4) {
            n.col[i] *= 1.62;
            n.col[i + 1] *= 1.45;
            n.col[i + 2] *= 1.25;
          }
      // what stays green over the winter goes dull with the lawn round it
      const A = GBGRUEN.ARTEN[art],
        w = LAUBREIN.boden(tag);
      if (q && w.k > 0 && A && A.zeit.wi === 'gruen' && A.bau !== 'teppich')
        for (let i = 0; i < n.col.length; i += 4) {
          const l = (0.3 * n.col[i] + 0.6 * n.col[i + 1] + 0.1 * n.col[i + 2]) * 0.9;
          for (let j = 0; j < 3; j++) n.col[i + j] += (l * w.ton[j] - n.col[i + j]) * 0.55 * w.k;
        }
      LAGER.set(key, q);
      S.gebaut++;
      S.stuecke = LAGER.size;
    }
    return q;
  }
  const h01 = (k, s) => {
    let x = Math.imul((k | 0) ^ Math.imul(s, 0x9e3779b1), 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  };
  function netz(liste, o = {}) {
    const tag = Math.round(o.tag ?? 160),
      fein = Math.round((o.fein ?? 1) * 10) / 10,
      L = [];
    let nv = 0,
      ni = 0;
    for (const e of liste) {
      const q = stueck(e.art, Math.floor(h01(e.k, 1) * VIELE), tag, fein, o.schnitt);
      if (!q) continue;
      L.push(e, q);
      nv += q.pos.length / 3;
      ni += q.idx.length;
    }
    const pos = new Float32Array(nv * 3),
      nor = new Float32Array(nv * 3),
      uv = new Float32Array(nv * 2),
      col = new Float32Array(nv * 4),
      wind = new Float32Array(nv),
      idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni),
      stiele = new Float32Array(L.length * 2);
    let a = 0,
      b = 0;
    for (let i = 0; i < L.length; i += 2) {
      const e = L[i],
        q = L[i + 1],
        n = q.pos.length / 3,
        w = h01(e.k, 2) * 6.2832,
        c = Math.cos(w),
        s = Math.sin(w),
        g = (e.h || 1) * (0.92 + 0.16 * h01(e.k, 3)),
        f = 0.9 + 0.2 * h01(e.k, 4),
        warm = 1 + 0.08 * (h01(e.k, 5) - 0.5),
        x = e.x,
        y = e.z || 0,
        z = -e.y,
        P = q.pos,
        N = q.nor,
        C = q.col;
      for (let j = 0, u = a * 3, t = a * 4; j < n; j++, u += 3, t += 4) {
        const j3 = j * 3,
          j4 = j * 4,
          px = P[j3] * g,
          pz = P[j3 + 2] * g,
          nx = N[j3],
          nz = N[j3 + 2];
        pos[u] = x + px * c - pz * s;
        pos[u + 1] = y + P[j3 + 1] * g;
        pos[u + 2] = z + px * s + pz * c;
        nor[u] = nx * c - nz * s;
        nor[u + 1] = N[j3 + 1];
        nor[u + 2] = nx * s + nz * c;
        col[t] = C[j4] * f * warm;
        col[t + 1] = C[j4 + 1] * f;
        col[t + 2] = C[j4 + 2] * f;
        col[t + 3] = C[j4 + 3];
      }
      uv.set(q.uv, a * 2);
      wind.set(q.wind, a);
      const I = q.idx;
      for (let j = 0; j < I.length; j++) idx[b + j] = I[j] + a;
      stiele[i * 2] = a;
      stiele[i * 2 + 1] = n;
      stiele[i * 2 + 2] = x;
      stiele[i * 2 + 3] = -z;
      a += n;
      b += I.length;
    }
    return { pos, nor, uv, col, wind, idx, n: ni / 3, stiele };
  }
  return { netz, S, VIELE };
})();
if (typeof window !== 'undefined') window.GBBAUSATZ = GBBAUSATZ;

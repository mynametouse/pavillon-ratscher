// ===================== V42: the tarpaulin comes off the drum sander (GGFPLANE) =====================
// Falko, 25.12.2026, 0:17: „Nichts erscheint, nichts verschwindet“ is what he asks for. Today the drum sander stands under a blue sheet; so before the first board goes through it
// two people take hold of the sheet at its upper edge, in front and behind, lift it over the machine, carry it past its right end and lay it down there folded. One net, its corners
// put anew while that goes on; before and after it lies still. Frame: that of the machine (x along its width, +y the side one feeds it from, z up, metres).
//   GGFPLANE.bau(st)       into the group st of the machine → P        .stelle(P, u)   0: it lies over the machine … 1: folded on the ground beside it
//   GGFPLANE.leute(P)      [who stands in front, who stands behind] for GGFSTAT.person        .frei(P)
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { GGFKIT } from './gg_fertigung_kit.js';
export const GGFPLANE = (() => {
  const { max, min, abs, sin, cos, sign, PI } = Math,
    { teil, mix } = GGFKIT,
    HX = 0.62, // half of the machine with what stands out of it, its top
    HY = 0.43,
    ZO = 1.37,
    FALL = 0.95, // so far the sheet hangs down all round
    N = 30, // corners a side
    ZIEL = [-1.24, 0.02], // there it lies afterwards
    FARBE = '#3d5786';
  function bau(st) {
    const n = N * N,
      pos = new Float32Array(n * 6),
      nor = new Float32Array(n * 6),
      col = new Float32Array(n * 6),
      idx = [],
      c = FNETZ.lin(FARBE),
      z = FNETZ.zufall(31);
    // (seen from both sides: the same corners twice, the second time the other way round)
    for (let i = 0; i < n; i++) {
      const f = 0.86 + 0.2 * z();
      for (let k = 0; k < 3; k++) col[3 * i + k] = col[3 * (n + i) + k] = c[k] * f;
    }
    for (let j = 0; j < N - 1; j++)
      for (let i = 0; i < N - 1; i++) {
        const a = j * N + i,
          b = a + 1,
          d = a + N,
          e = d + 1;
        idx.push(a, d, b, b, d, e, n + a, n + b, n + d, n + b, n + e, n + d);
      }
    const g = FSTOFF.geo({ pos, nor, col, idx: Uint32Array.from(idx) });
    for (const k of ['position', 'normal']) g.attributes[k].setUsage(THREE.DynamicDrawUsage);
    const m = GGFKIT.netz(g, FSTOFF.mat('matt'), 'plane');
    st.add(m);
    const P = { m, g, u: -1, o: {}, F: {}, C: {} };
    stelle(P, 0);
    return P;
  }
  // corners of the flat sheet closer together where it bends
  const teilung = (h, k) => {
    const t = (k / (N - 1)) * 2 - 1,
      a = abs(t);
    return sign(t) * (a < 0.45 ? (a / 0.45) * h : h + ((a - 0.45) / 0.55) * FALL);
  };
  const p = [0, 0, 0];
  // where the corner x, y of the flat sheet is now
  function punkt(o, x, y) {
    const cx = max(-HX, min(HX, x)),
      cy = max(-HY, min(HY, y)),
      ox = abs(x) - abs(cx),
      oy = abs(y) - abs(cy),
      lang = max(ox, oy) + 0.3 * min(ox, oy),
      falte = 0.014 * sin(17 * x + 2 * y) + 0.012 * sin(23 * y - 3 * x),
      w = min(1, lang * 3);
    // hanging from the edge: a little outwards, the corners stand out as ears; the flap behind drags while it is carried off
    const zug = x > 0 ? o.zug : 0;
    let px = o.x + cx + sign(x) * (ox ? 0.02 + 0.07 * lang + falte * w + 0.3 * min(ox, oy) : 0) + zug * ox,
      py = o.y + cy * o.eng + sign(y) * (oy ? 0.02 + 0.07 * lang + falte * w + 0.3 * min(ox, oy) : 0),
      pz = ZO + o.hoch - lang * (1 - 0.72 * zug) - o.sag * (1 - (cy / HY) ** 2) * (1 - 0.3 * (cx / HX) ** 2) + 0.006 * sin(9 * x + 7 * y); // prettier-ignore
    // never through the machine: what would be in it lies on it
    if (abs(px) < HX && abs(py) < HY && pz < ZO + 0.008) pz = ZO + 0.008 + 0.004 * sin(31 * x + 17 * y);
    if (pz < 0.012) pz = 0.012;
    if (o.pack > 0) {
      // folded: four times one way, three times the other
      const fx = (x / (HX + FALL)) * 0.5 + 0.5,
        fy = (y / (HY + FALL)) * 0.5 + 0.5,
        zz = v => 1 - abs((((v % 1) + 1) % 1) * 2 - 1),
        k = o.pack;
      px = mix(px, ZIEL[0] + 0.27 * (zz(fx * 2) * 2 - 1), k);
      py = mix(py, ZIEL[1] + 0.21 * (zz(fy * 1.5) * 2 - 1), k);
      pz = mix(pz, 0.012 + 0.085 * (0.55 * fx + 0.45 * fy) + 0.006 * sin(40 * fx) * sin(33 * fy), k) + 0.5 * k * (1 - k) * (pz > 0.6 ? 0.4 : 0); // prettier-ignore
    }
    p[0] = px;
    p[1] = py;
    p[2] = pz;
    return p;
  }
  function stelle(P, u) {
    if (P.u === u) return;
    P.u = u;
    const o = P.o,
      auf = teil(u, 0.14, 0.34),
      seit = teil(u, 0.32, 0.66),
      ab = teil(u, 0.66, 0.86);
    o.x = ZIEL[0] * seit;
    o.y = ZIEL[1] * seit;
    o.hoch = 0.36 * auf - (ZO + 0.3) * ab;
    o.sag = 0.02 + 0.16 * auf * (1 - ab);
    o.zug = 0.95 * teil(u, 0.32, 0.44) * (1 - teil(u, 0.58, 0.7));
    o.eng = 1 - 0.25 * ab;
    o.pack = teil(u, 0.76, 0.96);
    const a = P.g.attributes,
      Q = a.position.array,
      n = N * N;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        punkt(o, teilung(HX, i), teilung(HY, j));
        const k = 3 * (j * N + i);
        Q[k] = Q[3 * n + k] = p[0];
        Q[k + 1] = Q[3 * n + k + 1] = p[2];
        Q[k + 2] = Q[3 * n + k + 2] = -p[1];
      }
    a.position.needsUpdate = true;
    P.g.computeVertexNormals();
    P.g.computeBoundingSphere();
  }
  // a step in, both hands at the upper edge, along with it to the right end, down with it
  function leute(P) {
    const { o, u } = P,
      fest = u > 0.05 && u < 0.86,
      z = max(0.12, ZO + o.hoch - 0.02),
      tief = teil(u, 0.66, 0.84) * (1 - teil(u, 0.86, 1)),
      x = mix(0.02, ZIEL[0] + 0.02, teil(u, 0.3, 0.66));
    for (const [w, v] of [
      [P.F, 1],
      [P.C, -1],
    ]) {
      const y = o.y + v * (HY * o.eng + 0.035);
      Object.assign(w, { x, y: v * mix(0.95, 0.8, tief), az: v > 0 ? 180 : 0, an: [o.x, 0, z], e: null, pkt: null, l: null, r: null, oben: false }); // prettier-ignore
      if (!fest) continue;
      const f = [0, -v * 0.6, 0.6 + 0.5 * cos(PI * min(1, z))];
      w.l = [x + v * 0.3, y, z];
      w.r = [x - v * 0.3, y, z];
      w.lh = w.rh = { art: 'greif', r: 0.016, f, n: [0, -v, -0.25] };
    }
    return [P.F, P.C];
  }
  function frei(P) {
    P.m.removeFromParent();
    P.g.dispose();
  }
  return { bau, stelle, leute, frei, ZIEL };
})();
if (typeof window !== 'undefined') window.GGFPLANE = GGFPLANE;

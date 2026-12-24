// ===================== V34: the generator and its long cord while one watches how a board is made (GGFAGG) =====================
// Falko, 24.12.2026, 16:29: „Strom nutzen wir eben vom Aggregat … damit läuft auch die Blochbandsäge und der Trommelschleifer, … einzeln“. The generator stands where it stands at the
// workshop – today's, or the one of the draft; when there is none a copy stands beside the scene, outside. One cord lies on the ground from it to whatever runs just now: the band
// mill with its blue plug, the drum sander, the table saw, the reel at the bench. It shakes and it is heard (fert/fert_ton.js). Frame G of the saw: x, y on the ground, z up, metres.
//   GGFAGG.bau(G)                    → K, nothing shown yet          .legen(K)   where it stands, once G has its place
//   GGFAGG.stelle(K, wo, A, an)      wo: a name for the place the cord comes from ('' nothing), A: { p, d, blau } in G: where it leaves the machine; an: something runs
//   GGFAGG.nah(K)                    how loud it is for the one who watches, 0 … 1          .auf(K)  how far the cord is above the ground (tests)          .frei(K)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { V } from '../core/head.js';
import { cam } from '../core/head.js';
import { floorAt } from '../game/walkable.js';
import { FMSTROM } from '../fert/fert_mod_strom.js';
import { FKABEL } from '../fert/fert_kabel.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { WPLATZ } from '../werk/platz.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WAGG } from '../werk/platz_aggregat.js';
import { GGFKIT } from './gg_fertigung_kit.js';
export const GGFAGG = (() => {
  const { min, max, hypot, atan2, cos, sin, random } = Math,
    { v3, setz } = GGFKIT,
    { AGG, STECKER } = FMSTROM,
    TYP = /^(ws|fert)-aggregat$/,
    WEIT = 22, // farther away it is another place, and the copy stands here
    SONST = [2.6, -3.4, -0.7], // … [x, y, turned by] in G
    R = 0.0052,
    NP = 110,
    p1 = v3(),
    HOCH = v3(0, 1, 0),
    _q = new THREE.Quaternion(),
    _k = new THREE.Quaternion();
  let KOPIE = null;
  const kopie = () => {
    if (KOPIE) return KOPIE;
    const N = FMSTROM.aggregat({ grob: true });
    KOPIE = new THREE.Group();
    KOPIE.name = 'fert:aggregat-kopie';
    KOPIE.userData.noMerge = true;
    for (const t of ['aggregat', 'zug']) KOPIE.add(FSTOFF.gruppe(N, t));
    return KOPIE;
  };
  function bau(G) {
    const K = { G, da: false, key: '', an: false, p: [0, 0, 0], a: 0, eigen: false },
      N = (K.N = FKABEL.netz(NP, 6, '#1b1d1e')),
      m = (K.kabel = GGFKIT.netz(FSTOFF.geo(N), FSTOFF.mat('matt'), 'langes-kabel'));
    m.frustumCulled = false;
    m.visible = false;
    K.P = new Float64Array(3 * NP);
    K.stecker = [false, true].map(b => {
      const g = FSTOFF.gruppe(FMSTROM.stecker(b), 'stecker');
      g.visible = false;
      G.add(g);
      return g;
    });
    G.add(m);
    return K;
  }
  // what it lies on at a place of G: the lawn, or the pavers of the workshop, which are a little higher – in G's height
  const grund = (K, x, y) => {
    p1.set(x, 0, -y);
    K.G.localToWorld(p1);
    const g = KERN.ground(p1.x, -p1.z);
    return max(g, floorAt(p1.x, -p1.z, g + 0.05)) - K.y0;
  };
  function legen(K) {
    const G = K.G;
    G.updateMatrixWorld(true);
    K.y0 = p1.setFromMatrixPosition(G.matrixWorld).y;
    const mitte = [p1.x, -p1.z],
      e = WPLATZ.liste().find(q => TYP.test(q.typ) && !q.weg && hypot(q.x - mitte[0], q.y - mitte[1]) < WEIT);
    K.e = e || null;
    K.eigen = !e;
    if (e) {
      const q = WPREIN.welt(e, 1, 0);
      G.worldToLocal(p1.copy(V(e.x, e.y, KERN.ground(e.x, e.y))));
      K.p = [p1.x, -p1.z, p1.y];
      K.a = atan2(q[1] - e.y, q[0] - e.x) - G.rotation.y;
    } else {
      const g = kopie();
      K.p = [SONST[0], SONST[1], grund(K, SONST[0], SONST[1])];
      K.a = SONST[2];
      setz(g, ...K.p);
      g.rotation.y = K.a;
      g.visible = false;
      G.add(g);
    }
    K.key = '';
    K.da = true;
  }
  // a place on the generator, in G
  const am = (K, q, d) => {
    const c = cos(K.a),
      s = sin(K.a);
    return d ? [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]] : [K.p[0] + q[0] * c - q[1] * s, K.p[1] + q[0] * s + q[1] * c, K.p[2] + q[2]]; // prettier-ignore
  };
  // out of the machine down to the ground, over the ground in a lazy bow, up to the plug
  function weg(K, A) {
    const D = A.blau ? AGG.cee : AGG.dose,
      l = STECKER[+!!A.blau],
      d = am(K, D.d, true),
      z = am(K, D.p),
      E = z.map((v, k) => v + d[k] * l),
      w = hypot(d[0], d[1]) || 1,
      a = hypot(A.d[0], A.d[1]) || 1,
      // where it reaches the ground on either side
      g1 = [A.p[0] + (A.d[0] / a) * (0.1 + 0.42 * A.p[2]), A.p[1] + (A.d[1] / a) * (0.1 + 0.42 * A.p[2])],
      g2 = [E[0] + (d[0] / w) * 0.3, E[1] + (d[1] / w) * 0.3],
      dx = g2[0] - g1[0],
      dy = g2[1] - g1[1],
      L = hypot(dx, dy),
      arm = min(1.5, max(0.25, L * 0.42)),
      quer = min(0.32, L * 0.08),
      Q = [];
    const auf = (x, y) => [x, y, grund(K, x, y) + R];
    Q.push(
      A.p.slice(),
      A.p.map((v, k) => v + A.d[k] * 0.07)
    );
    const n = 44;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        u = 1 - t,
        c1 = 3 * u * u * t,
        c2 = 3 * u * t * t,
        b = quer * sin(t * Math.PI * 3) * sin(t * Math.PI);
      Q.push(
        auf(
          (u ** 3 + c1) * g1[0] +
            (c2 + t ** 3) * g2[0] +
            arm * ((c1 * A.d[0]) / a + (c2 * d[0]) / w) -
            (b * dy) / (L || 1),
          (u ** 3 + c1) * g1[1] +
            (c2 + t ** 3) * g2[1] +
            arm * ((c1 * A.d[1]) / a + (c2 * d[1]) / w) +
            (b * dx) / (L || 1)
        )
      );
    }
    Q.push(
      E.map((v, k) => v + d[k] * 0.09),
      E.slice()
    );
    // the same line in even, soft steps
    const F = Q.length - 1,
      P = K.P,
      S = [0];
    for (let i = 1; i <= F; i++)
      S.push(S[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]));
    let j = 0;
    for (let i = 0; i < NP; i++) {
      // (finer at both ends, where it bends)
      const t = i / (NP - 1),
        s = S[F] * (t + 0.42 * (sin(2 * Math.PI * t) / (2 * Math.PI)) * -1);
      while (j < F - 1 && S[j + 1] < s) j++;
      const f = (s - S[j]) / (S[j + 1] - S[j] || 1);
      for (let k = 0; k < 3; k++) P[3 * i + k] = Q[j][k] + (Q[j + 1][k] - Q[j][k]) * f;
    }
    for (let r = 0; r < 5; r++)
      for (let i = 2; i < NP - 2; i++) {
        for (let k = 0; k < 3; k++) P[3 * i + k] = (P[3 * i - 3 + k] + 2 * P[3 * i + k] + P[3 * i + 3 + k]) / 4;
        const h = grund(K, P[3 * i], P[3 * i + 1]) + R * 0.9;
        if (P[3 * i + 2] < h) P[3 * i + 2] = h;
      }
    FKABEL.haut(K.N, P, R);
    const at = K.kabel.geometry.attributes;
    at.position.array.set(K.N.pos);
    at.normal.array.set(K.N.nor);
    at.position.needsUpdate = at.normal.needsUpdate = true;
    // the plug in its socket: along +y of its own, turned to where the socket looks
    const g = K.stecker[+!!A.blau];
    setz(g, ...z);
    g.quaternion.copy(_q.setFromAxisAngle(HOCH, K.a)).multiply(_k.setFromUnitVectors(v3(0, 0, -1), v3(D.d[0], D.d[2], -D.d[1]).normalize())); // prettier-ignore
  }
  function stelle(K, wo, A, an) {
    if (!K.da) return;
    const zu = !!wo && !!A;
    K.kabel.visible = zu;
    K.stecker[0].visible = zu && !A.blau;
    K.stecker[1].visible = zu && !!A.blau;
    if (K.eigen) KOPIE.visible = zu;
    if (zu) {
      const key = wo + A.p.map(v => v.toFixed(2)).join();
      if (key !== K.key) {
        K.key = key;
        weg(K, A);
      }
    }
    K.an = zu && !!an;
    if (K.eigen && zu) setz(KOPIE, K.p[0] + (K.an ? (random() - 0.5) * 0.0011 : 0), K.p[1] + (K.an ? (random() - 0.5) * 0.0011 : 0), K.p[2]); // prettier-ignore
    if (K.e && K.e.heute) WAGG.laeuft(K.an);
  }
  function nah(K) {
    if (!K.da || !K.an) return 0;
    K.G.localToWorld(p1.set(K.p[0], K.p[2] + 0.3, -K.p[1]));
    return 1 / (1 + (p1.distanceTo(cam.position) / 5) ** 2);
  }
  // (for the tests) how far the middle of the cord is above what it lies on, where it is lowest
  function auf(K) {
    let t = 9;
    for (let i = 0; i < NP; i++) t = min(t, K.P[3 * i + 2] - grund(K, K.P[3 * i], K.P[3 * i + 1]));
    return t;
  }
  function frei(K) {
    WAGG.laeuft(false);
    if (KOPIE) KOPIE.removeFromParent();
    K.da = false;
  }
  return { bau, legen, stelle, nah, auf, frei };
})();
window.GGFAGG = GGFAGG;

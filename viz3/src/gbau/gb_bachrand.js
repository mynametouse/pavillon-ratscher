// ===================== natur-bach: the brook's own edge – stones, grass hanging over the water, moss, roots of the trees (GBBACHRAND, pure) =====================
// What grows and lies at the water's edge along the garden before anybody plans anything: never evenly – here it is stony, there the grass
// reaches the water, now and then a clump of sedge, a fern, brooklime; where a tree stands near, its roots come down to the water. Given as parts of the
// kit of gb_bachufer.js in the frame of a stretch (x upstream, y to the left of it), drawn by gg/gg_bachrand.js.
//   GBBACHRAND.stueck({ S: STREAM, t0, t1, frei(t, side, a), baeume: [[x, y] …], ort(t, a) → [x, y] in the stretch's frame }) → parts
import { GBFORM } from './gb_form.js';
import { GBUFER } from './gb_bachufer.js';
export const GBBACHRAND = (() => {
  const { rnd, welle } = GBFORM,
    PI = Math.PI;
  function stueck(o) {
    const { S, t0, t1, frei, ort } = o,
      P = [],
      K = { ball: (m, c, r, sz, det, x) => P.push(Object.assign({ t: 'ball', m, c, r, sz, det }, x)), fl() {} },
      Z = GBUFER.kit(K, { d: 0 }, 0);
    for (const sd of [1, -1]) {
      const rand = t => (S.ufer ? S.ufer(t, sd) : S.WW),
        hin = sd > 0 ? PI / 2 : -PI / 2, // towards the water in the stretch's frame
        setz = (art, t, a, s, k) => {
          const [x, y] = ort(t, sd * a);
          Z.pflanze(art, x, y, s, k, { hin });
        };
      const kl = [];
      let i = Math.round(t0 * 10) * 2 + (sd > 0 ? 0 : 5000);
      for (let t = t0; t < t1; i++) {
        const k = i * 7 + 3,
          t2 = t + (rnd(k, 1) - 0.5) * 0.14,
          // stony or grassy: slow waves along the brook, different on both sides
          steinig = welle(t * 0.62 + (sd > 0 ? 0 : 60), 11) + (rnd(k, 2) - 0.5) * 0.7,
          q = rand(t2);
        t += 0.17 + 0.12 * rnd(k, 3);
        if (!frei(t2, sd, q)) continue;
        if (steinig > 0.24) {
          // a stone half in the water, small ones at its side
          const r = 0.045 + 0.1 * Math.pow(rnd(k, 4), 2.2),
            a = q + (rnd(k, 5) - 0.62) * 0.16,
            [x, y] = ort(t2, sd * a);
          Z.stein(x, y, r, {
            k,
            det: r > 0.09 ? 1 : 0,
            hart: 5,
            n: 8,
            tief: 0.3 + 0.12 * rnd(k, 6),
            moos: 0.35 + 1.0 * rnd(k, 7),
            ton: GBUFER.ton(['grau', 'porphyr', 'grau', 'kalk', 'sand'][Math.floor(rnd(k, 8) * 5)], k),
            rot: rnd(k, 9) * 3,
          });
          const n = 2 + Math.floor(rnd(k, 10) * 5);
          for (let j = 0; j < n; j++) {
            const [u, v] = ort(t2 + (rnd(k + j, 11) - 0.5) * 0.34, sd * (q + (rnd(k + j, 12) - 0.4) * 0.26));
            kl.push([u, v, 0.014 + 0.028 * Math.pow(rnd(k + j, 13), 2), k + j]);
          }
          if (rnd(k, 14) < 0.3) setz('moos', t2 + 0.1, q + 0.16, 0.7 + 0.6 * rnd(k, 15), k);
        } else {
          setz('randgras', t2, q + 0.03 + 0.1 * rnd(k, 16), 0.7 + 0.6 * rnd(k, 17), k);
          if (rnd(k, 18) < 0.4) setz('randgras', t2 + 0.08, q + 0.2 + 0.22 * rnd(k, 19), 0.6 + 0.5 * rnd(k, 20), k + 1);
        }
        // now and then something of its own
        const w = rnd(k, 21);
        if (w < 0.05) setz('segge', t2, q + 0.12, 0.62 + 0.25 * rnd(k, 22), k);
        else if (w < 0.085) setz('bachbunge', t2, q + 0.02, 0.6 + 0.3 * rnd(k, 23), k);
        else if (w < 0.11) setz('dotterblume', t2, q + 0.1, 0.7 + 0.3 * rnd(k, 24), k);
        else if (w < 0.135) setz('vergissmeinnicht', t2, q + 0.18, 0.7 + 0.3 * rnd(k, 25), k);
        else if (w < 0.15) setz('farn', t2, q + 0.5, 0.55 + 0.25 * rnd(k, 26), k);
        else if (w < 0.2) setz('moos', t2, q + 0.1 + 0.3 * rnd(k, 27), 0.8 + 0.8 * rnd(k, 28), k);
      }
      Z.kiesel(kl, { moos: 0.35 });
      // the slope above: tufts of long grass in loose groups, ferns where a tree gives shade, a flower here and there
      const schatten = t => (o.baeume || []).some(q => Math.abs(q[0] - t) < 2.6 && q[1] * sd > -1.5);
      i = Math.round(t0 * 10) * 2 + (sd > 0 ? 20000 : 26000);
      for (let t = t0; t < t1; i++) {
        const k = i * 7 + 3,
          t2 = t + (rnd(k, 1) - 0.5) * 0.3,
          a = 0.82 + 1.62 * Math.pow(rnd(k, 2), 0.85),
          dicht = welle(t * 0.9 + a * 1.4 + (sd > 0 ? 0 : 33), 17);
        t += 0.15 + 0.1 * rnd(k, 3);
        if (dicht < -0.18 || !frei(t2, sd, a)) continue;
        const w = rnd(k, 4),
          sh = schatten(t2);
        if (w < 0.7) setz('randgras', t2, a, 0.75 + 0.7 * rnd(k, 5), k);
        else if (w < 0.78) setz(sh ? 'farn' : 'segge', t2, a, sh ? 0.6 + 0.35 * rnd(k, 6) : 0.6, k);
        else if (w < 0.84) setz('lichtnelke', t2, a, 0.75 + 0.35 * rnd(k, 7), k);
        else if (w < 0.88 && a < 1.5) setz('weiderich', t2, a, 0.6 + 0.3 * rnd(k, 8), k);
        else if (w < 0.92 && a > 1.2) setz('maedesuess', t2, a, 0.6 + 0.3 * rnd(k, 9), k);
        else if (w < 0.97 && sh) setz('moos', t2, a, 0.9 + 0.8 * rnd(k, 10), k);
      }
    }
    // roots: from the trees near the brook down to the water, over the ground in waves, feeling their way
    (o.baeume || []).forEach(([t, a], b) => {
      const sd = a > 0 ? 1 : -1,
        weg = Math.abs(a);
      if (t < t0 || t >= t1 || weg < 0.95 || weg > 3.6 || !frei(t, sd, 1.6)) return;
      const n = 3 + Math.floor(rnd(b, 31) * 2);
      for (let i = 0; i < n; i++) {
        const k = b * 17 + i,
          q = S.ufer ? S.ufer(t, sd) : S.WW,
          ziel = q + (i % 2 ? 0.05 : -0.1),
          dt = (i - (n - 1) / 2) * (0.42 + 0.3 * rnd(k, 32)) + (rnd(k, 33) - 0.5) * 0.3,
          r0 = 0.036 + 0.026 * rnd(k, 34),
          L = [],
          m = 12;
        for (let j = 0; j <= m; j++) {
          const f = j / m,
            tt = t + dt * Math.pow(f, 0.7) + 0.08 * welle(f * 5 + i, k),
            aa = weg - 0.16 + (ziel - weg + 0.16) * f + 0.05 * welle(f * 4 + 9, k + 1),
            r = r0 * (1 - 0.72 * f),
            [x, y] = ort(tt, sd * aa);
          L.push([
            x,
            y,
            r * 0.3 + 0.02 * Math.sin(f * PI * 3 + i) - 0.045 * GBUFER.ss(0.82, 1, f) + 0.05 * Math.pow(1 - f, 5),
            r,
          ]);
        }
        const c = 0.8 + 0.4 * rnd(k, 35);
        Z.teil('u_stein', 'rohr', [L[0][0], L[0][1], 0], 0.5, {
          L,
          lose: true,
          n: 6,
          rau: 0.12,
          k,
          t: [0.15 * c, 0.108 * c, 0.07 * c],
          moos: 0.8,
        });
      }
    });
    return P;
  }
  return { stueck };
})();

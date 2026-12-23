// ===================== natur-bach: the brook's own edge – stones, grass hanging over the water, moss, roots of the trees (GBBACHRAND, pure) =====================
// What grows and lies at the water's edge along the garden before anybody plans anything: never evenly – here it is stony, there the grass
// reaches the water, now and then a clump of sedge, a fern, brooklime; where a tree stands near, its roots come down to the water. Given as parts of the
// kit of gb_bachufer.js in the frame of a stretch (x upstream, y to the left of it), drawn by gg/gg_bachrand.js.
//   GBBACHRAND.stueck({ S: STREAM, t0, t1, frei(t, side, a), baeume: [[x, y] …], ort(t, a) → [x, y] in the stretch's frame, sparsam }) → parts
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
        setz = (art, t, a, s, k, u) => {
          const [x, y] = ort(t, sd * a);
          Z.pflanze(art, x, y, s, k, Object.assign({ hin }, u));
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
            moos: 0.2 + 0.7 * rnd(k, 7),
            ton: GBUFER.ton(['grau', 'porphyr', 'grau', 'kalk', 'sand'][Math.floor(rnd(k, 8) * 5)], k),
            rot: rnd(k, 9) * 3,
          });
          const n = 2 + Math.floor(rnd(k, 10) * 5);
          for (let j = 0; j < n; j++) {
            const [u, v] = ort(t2 + (rnd(k + j, 11) - 0.5) * 0.34, sd * (q + (rnd(k + j, 12) - 0.4) * 0.26));
            kl.push([u, v, 0.014 + 0.028 * Math.pow(rnd(k + j, 13), 2), k + j]);
          }
          if (rnd(k, 14) < 0.3) setz('moos', t2 + 0.1, q + 0.16, 0.45 + 0.45 * rnd(k, 15), k);
        } else {
          // blades hanging over the water, behind them full tufts
          if (rnd(k, 15) < 0.55) setz('randgras', t2, q + 0.02 + 0.08 * rnd(k, 16), 0.8 + 0.6 * rnd(k, 17), k);
          setz('bueschel', t2 + 0.05, q + 0.09 + 0.12 * rnd(k, 18), 0.6 + 0.5 * rnd(k, 19), k + 1);
          if (rnd(k, 20) < 0.6) setz('bueschel', t2 + 0.1, q + 0.26 + 0.2 * rnd(k, 29), 0.55 + 0.5 * rnd(k, 30), k + 2);
        }
        // now and then something of its own
        const w = rnd(k, 21);
        if (w < 0.05) setz('segge', t2, q + 0.12, 0.62 + 0.25 * rnd(k, 22), k);
        else if (w < 0.085) setz('bachbunge', t2, q + 0.02, 0.6 + 0.3 * rnd(k, 23), k);
        else if (w < 0.11) setz('dotterblume', t2, q + 0.1, 0.7 + 0.3 * rnd(k, 24), k);
        else if (w < 0.135) setz('vergissmeinnicht', t2, q + 0.18, 0.55 + 0.25 * rnd(k, 25), k);
        else if (w < 0.15) setz('farn', t2, q + 0.5, 0.55 + 0.25 * rnd(k, 26), k);
        else if (w < 0.19) setz('moos', t2, q + 0.1 + 0.3 * rnd(k, 27), 0.45 + 0.5 * rnd(k, 28), k);
      }
      Z.kiesel(kl, { moos: 0.35 });
      // the slope above: long grass nobody mows – dense in drifts, thinner and lower towards the lawn (on the garden's side sooner than over there)
      const schatten = t => (o.baeume || []).some(q => Math.abs(q[0] - t) < 2.6 && q[1] * sd > -1.5),
        FELD = o.sparsam ? 0.33 : 0.225, // m between two tufts (fewer on a weak device)
        oben = sd > 0 ? 1.95 : 2.35;
      for (let u = Math.ceil(t0 / FELD); u * FELD < t1; u++)
        for (let v = 0; v < 9; v++) {
          const k = u * 64 + v * 3 + (sd > 0 ? 0 : 700001),
            t2 = (u + (rnd(k, 1) - 0.5) * 1.1) * FELD,
            a = 0.68 + (v + (rnd(k, 2) - 0.5) * 1.1) * FELD;
          if (a < rand(t2) + 0.3 || !frei(t2, sd, a)) continue;
          const auf = GBUFER.ss(oben - 0.75, oben + 0.35, a + 0.25 * welle(t2 * 0.7, 23)),
            dicht =
              0.78 +
              0.4 * welle(t2 * 0.8 + a * 0.7 + (sd > 0 ? 0 : 33), 17) +
              0.25 * welle(t2 * 2.3 - a * 2.9, 19) -
              0.7 * auf;
          if (rnd(k, 3) > dicht) continue;
          // each drift has its own green: fresh, bluish, dry
          const w = 0.5 + 0.5 * welle(t2 * 0.6 - a * 0.9 + (sd > 0 ? 9 : 51), 29) + 0.3 * (rnd(k, 4) - 0.5),
            ton = w > 0.72 ? [1.2, 1.06, 0.86] : w < 0.28 ? [0.84, 0.94, 1.02] : [1, 1, 1];
          setz('bueschel', t2, a, (0.5 + 0.36 * GBUFER.clamp(dicht, 0, 1) + 0.36 * rnd(k, 5)) * (1 - 0.45 * auf), k, {
            karten: rnd(k, 6) < 0.45 ? 4 : 3,
            ton,
          });
        }
      // and what stands in it: sedge, a fern where a tree gives shade, a flower here and there
      i = Math.round(t0 * 10) * 2 + (sd > 0 ? 20000 : 26000);
      for (let t = t0; t < t1; i++) {
        const k = i * 7 + 3,
          t2 = t + (rnd(k, 1) - 0.5) * 0.3,
          a = 0.82 + 1.5 * Math.pow(rnd(k, 2), 0.85);
        t += 0.2 + 0.14 * rnd(k, 3);
        if (!frei(t2, sd, a)) continue;
        const w = rnd(k, 4),
          sh = schatten(t2);
        if (w < 0.07) setz(sh ? 'farn' : 'segge', t2, a, sh ? 0.6 + 0.35 * rnd(k, 9) : 0.6, k);
        else if (w < 0.13) {
          // (campions stand in twos and threes)
          setz('lichtnelke', t2, a, 0.75 + 0.35 * rnd(k, 10), k);
          if (rnd(k, 14) < 0.6) setz('lichtnelke', t2 + 0.21, a - 0.12, 0.6 + 0.3 * rnd(k, 15), k + 1);
        } else if (w < 0.19) {
          // the tall ones low on the bank, never alone: grass and a second one beside them
          const art = w < 0.16 ? 'weiderich' : 'maedesuess',
            b = Math.min(a, 1.45);
          setz(art, t2, b, 0.6 + 0.3 * rnd(k, 11), k);
          setz(art, t2 + 0.24, b + 0.1, 0.5 + 0.25 * rnd(k, 12), k + 1);
        } else if (w < 0.24 && sh) setz('moos', t2, a, 0.5 + 0.5 * rnd(k, 13), k);
      }
    }
    // roots: where a tree stands near, the water has washed some of its roots free – they run along the edge, dip into the soil and come out again
    (o.baeume || []).forEach(([t, a], b) => {
      const sd = a > 0 ? 1 : -1;
      if (t < t0 || t >= t1 || Math.abs(a) > 3.6 || !frei(t, sd, 0.7)) return;
      const n = 2 + Math.floor(rnd(b, 31) * 2);
      for (let i = 0; i < n; i++) {
        const k = b * 17 + i,
          lang = 0.55 + 0.55 * rnd(k, 32),
          ta = t + (rnd(k, 33) - 0.5) * 1.5,
          ab = 0.02 + 0.16 * rnd(k, 34),
          r0 = 0.017 + 0.018 * rnd(k, 35),
          L = [],
          m = 11;
        for (let j = 0; j <= m; j++) {
          const f = j / m,
            tt = ta + (f - 0.5) * lang,
            q = S.ufer ? S.ufer(tt, sd) : S.WW,
            r = r0 * (1 - 0.45 * f),
            [x, y] = ort(tt, sd * (q + ab + 0.045 * welle(f * 7 + i, k)));
          // (over its own ground at every point: it follows the edge)
          L.push([
            x,
            y,
            r * 0.35 +
              0.018 * Math.sin(f * PI * 2.5 + i) -
              0.05 * (1 - GBUFER.ss(0, 0.14, f) * (1 - GBUFER.ss(0.86, 1, f))),
            r,
          ]);
        }
        const c = 0.85 + 0.4 * rnd(k, 36);
        Z.teil('u_stein', 'rohr', [L[0][0], L[0][1], 0], 0.5, {
          L,
          lose: true,
          n: 6,
          rau: 0.12,
          k,
          t: [0.2 * c, 0.145 * c, 0.095 * c],
          moos: 0.7,
        });
      }
    });
    return P;
  }
  return { stueck };
})();

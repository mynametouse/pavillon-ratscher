// V27c: the program of the router (fert_bahn.js) against its bodies (fert_mod_fraese.js, …_teile.js): while a board is made nothing runs into anything – gantry, box,
// changer, shoe, the tool in it, the holders that hang in the magazine, stop and clamps, the stand. Moments all along the way, closer together while a tool is changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FMASS as F } from '../../src/fert/fert_mass.js';
import { FBAHN } from '../../src/fert/fert_bahn.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FFRAESE as M } from '../../src/fert/fert_mod_fraese.js';
import { netz, treffer } from './hilfe_stoss.mjs';
const teil = (R, t) =>
    netz(
      Object.entries(R)
        .filter(([k]) => k.startsWith(t + ':'))
        .map(([, n]) => n)
    ),
  N = M.bau().netze,
  K = Object.fromEntries(['fest', 'portal', 'pinole', 'spindel', 'absaug'].map(t => [t, teil(N, t)])),
  STAND = teil(M.gestell(), 'fest'),
  // the feet of the gantry run in the slots of the side beams
  schlitz = (x, y, z) => Math.abs(Math.abs(x) - M.FUEHRUNG.schlitz) < 0.0078 && z < F.Z0 + 0.0028;
for (const [name, wunsch, mass] of [
  ['the usual board, measured with the probe', { l: 500, b: 300, h: 35 }, 'taster'],
  ['the largest one', { l: 600, b: 400, h: 60 }, 'tippen'],
])
  test('from the first move to the last nothing meets anything: ' + name, () => {
    const B = FBRETT.ok(wunsch),
      P = FBAHN.programm(B, { mass }),
      r = FBRETT.roh(B),
      p = F.platz(r.l, r.b),
      k = M.klemmen(r.l, r.b),
      KL = ['spann', 'spannX', 'spannY'].map(t => teil(k.netze, t)),
      WZ = FBAHN.SLOT.map(id => ({
        id,
        L: F.LAENGE[id],
        x: F.MAG.x[F.NR[id] - 1],
        K: teil(M.werkzeug(id, { r: B.rr }).netze, 'wz'),
      })),
      frei = (A, a, C, c, was, erlaubt) =>
        assert.deepEqual(
          treffer(
            A,
            C,
            c.map((v, j) => v - a[j]),
            erlaubt,
            0.0005,
            2
          ),
          [],
          was
        ),
      O0 = [0, 0, 0],
      tisch = [p[0], p[1], F.Z0],
      o = {};
    let n = 0;
    for (const s of P.schritte) {
      const dt = s.art === 'wechsel' ? 0.9 : Math.max(1.5, s.t / 9);
      for (let t = s.t0; t < s.t0 + s.t; t += dt, n++) {
        const w = FBAHN.stelle(P, t, o),
          O = Object.fromEntries(M.stelle({ x: w.x, y: w.y, n: w.n, b: F.Z0 + w.absaug })),
          wo = ` – ${s.id}, second ${Math.round(t)}, ${JSON.stringify([w.x, w.y, w.n].map(v => +v.toFixed(3)))}`;
        for (const q of ['portal', 'pinole', 'spindel', 'absaug']) {
          frei(K.fest, O0, K[q], O[q], q + ' and the frame' + wo, q === 'portal' ? schlitz : undefined);
          if (q !== 'spindel') frei(STAND, O0, K[q], O[q], q + ' and the stand' + wo);
          for (const c of KL) frei(K[q], O[q], c, tisch, q + ' and a clamp' + wo);
        }
        for (const T of WZ) {
          const da = T.id === w.wz,
            q = da ? [w.x, w.y, w.n - T.L] : [T.x, F.MAG.y, F.GREIF - T.L];
          if (!da) {
            for (const g of ['pinole', 'spindel', 'absaug'])
              frei(T.K, q, K[g], O[g], g + ' and the holder of ' + T.id + wo);
            continue;
          }
          frei(K.fest, O0, T.K, [q[0], q[1], q[2] + 0.0004], T.id + ' and the frame' + wo); // (its collar lies on the block)
          for (const c of KL) frei(T.K, q, c, tisch, T.id + ' and a clamp' + wo);
          for (const U of WZ)
            if (U !== T) frei(U.K, [U.x, F.MAG.y, F.GREIF - U.L], T.K, q, T.id + ' and the holder of ' + U.id + wo);
        }
      }
    }
    assert.ok(n > 150, n + ' moments');
  });

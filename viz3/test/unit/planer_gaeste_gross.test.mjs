// a party on a very large property (docs/planer/gaeste.md): 7900 m² are 200 000 cells. Ways right across are found without asking most of them, and are as good as those of the full search.
// Counted is work, not time: how many cells a search looks at
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lade, schau, welt } from './planer_gaeste_hilfe.mjs';
import { GBGANETZ as NZ } from '../../src/gbau/gb_gaeste_netz.js';
import { GBGAPLATZ as PL } from '../../src/gbau/gb_gaeste_platz.js';
import { GBGAESTE as R } from '../../src/gbau/gb_gaeste_rein.js';

// the big invented property the measuring tools use: long and narrow (tools/planer/tempo_dorf.py)
const { W } = welt(
  JSON.parse(
    execFileSync('python3', ['-c', 'import json, tempo_dorf; print(json.dumps(tempo_dorf.gross()))'], {
      cwd: fileURLToPath(new URL('../../../tools/planer', import.meta.url)),
      maxBuffer: 1 << 26,
    })
  )
);
const { N, P0 } = PL.richte(W, 'kinder', 12, {});
// what a way costs, metre by metre
const kostet = P => {
  let s = 0;
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.ceil(l / 0.12));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      s += (N.kost[N.zelle(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)] * l) / n;
    }
  }
  return s;
};

test('a way across half a hectare is found quickly, and is as good as the best one', () => {
  const M = N.marken,
    offen = [];
  assert.ok(N.nx * N.ny > 150000 && M.D.length >= 3, `${N.nx * N.ny} cells, ${M.D.length} places known`);
  for (let c = 0; c < N.gut.length; c += 7) if (N.gut[c]) offen.push(c);
  let z = 5,
    schnell = 0,
    voll = 0;
  const wahl = () => N.mitte(offen[(z = (z * 16807) % 2147483647) % offen.length]),
    Q = [];
  for (let i = 0; i < 150; i++) {
    const [a, b] = [wahl(), wahl()];
    N.marken = M;
    const P = NZ.pfad(N, a, b, () => (schnell++, 0));
    N.marken = null;
    const O = NZ.pfad(N, a, b, () => (voll++, 0));
    assert.equal(!P, !O, `from ${a} to ${b} there is a way, or there is none`);
    if (P) Q.push(kostet(P) / Math.max(0.5, kostet(O)));
  }
  N.marken = M;
  Q.sort((p, q) => p - q);
  assert.ok(Q.length > 140, `${Q.length} ways compared`);
  assert.ok(Q[Math.floor(Q.length * 0.9)] < 1.03 && Q[Q.length - 1] < 1.1, `nine of ten cost at most ${Q[Math.floor(Q.length * 0.9)].toFixed(3)} of the best, the worst ${Q[Q.length - 1].toFixed(3)}`); // prettier-ignore
  assert.ok(schnell * 4 < voll, `${schnell} cells looked at instead of ${voll}`);
});

test('twelve children and grown-ups use the whole of it: all come, nobody gets stuck, all leave', () => {
  const L = lade(W, 'kinder', 12);
  assert.ok(L.N.marken, 'its places are known');
  assert.deepEqual(schau(L), []);
});

test('the same party on the same ground goes the same ways again', () => {
  const lauf = () => {
    const F = R.fest(N, { fest: 'kinder', n: 12, k: 7, P0, dunkel: 1300, hell: 280, schauer: 0 }),
      wege = [];
    for (let i = 0; i < 1800 && !F.ende; i++) {
      F.takt(0.1);
      if (i % 100 === 0) wege.push(F.G.map(g => g.x.toFixed(2) + ',' + g.y.toFixed(2)).join(' '));
    }
    return wege;
  };
  const a = lauf();
  assert.ok(a.length > 15 && new Set(a).size > 12, 'they move about');
  assert.deepEqual(lauf(), a);
});

test('a garden that says nothing of its place is searched as ever: no places are worked out beforehand', () => {
  const L = PL.richte({ ...W, verbinde: undefined }, 'kaffee', 4, {});
  assert.equal(L.N.marken, undefined);
});

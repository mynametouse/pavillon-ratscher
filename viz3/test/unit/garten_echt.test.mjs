// garten-echt: the shade under and round a planned thing on the ground (gbau/gb_echt_rein.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBECHTREIN as R } from '../../src/gbau/gb_echt_rein.js';

const feld = (typ, o = {}) => {
  const B = GBBAU.build(typ, o);
  return { B, D: R.decke(B), F: R.feld(R.decke(B)) };
};

test('the blob’s fall-off and its inverse: 1 in the middle, nothing at the rim, monotone; rVon gives the share asked for', () => {
  assert.equal(R.fall(0), 1);
  assert.equal(R.fall(1), 0);
  assert.equal(R.fall(1.4), 0);
  let last = 1;
  for (let r = 0.05; r <= 1; r += 0.05) {
    assert.ok(R.fall(r) < last, 'falls at ' + r);
    last = R.fall(r);
  }
  for (const k of [0, 0.02, 0.1, 0.33, 0.5, 0.8, 0.97, 1])
    assert.ok(Math.abs(R.fall(R.rVon(k)) - k) < 0.012, 'share ' + k);
});

test('a garden house: darkest under it, about two thirds of that at the wall’s line, running out within two metres', () => {
  const { B, F } = feld('laube');
  const hx = B.foot.hx,
    hy = B.foot.hy;
  assert.ok(R.bei(F, 0, 0) > 0.9, 'under the house ' + R.bei(F, 0, 0));
  for (const [x, y] of [
    [hx, 0],
    [-hx, 0],
    [0, -hy],
  ]) {
    const k = R.bei(F, x, y);
    assert.ok(k > 0.45 && k < 0.8, 'at the wall ' + k);
  }
  assert.ok(R.bei(F, -hx - 0.35, 0) > 0.2 && R.bei(F, -hx - 0.35, 0) < R.bei(F, -hx, 0), 'a step away, lighter');
  assert.ok(R.bei(F, -hx - 2.2, 0) < 0.02, 'gone 2.2 m away ' + R.bei(F, -hx - 2.2, 0));
  // monotone away from the wall on the side without a step or a barrel
  let last = 2;
  for (let d = 0; d <= 2.2; d += 0.2) {
    const k = R.bei(F, 0, -hy - d);
    assert.ok(k <= last + 0.02, 'no ring at ' + d);
    last = k;
  }
});

test('areas are the ground: lawn, meadow, beds, gravel, paving, ponds and the mulch path get no shade', () => {
  for (const typ of ['rasen', 'wiese', 'gemuese', 'stauden', 'kies', 'platten', 'teich', 'teich-rund', 'mulchweg'])
    assert.equal(R.decke(GBBAU.build(typ, {})), null, typ);
});

test('what stands gets its own shade: a raised bed and a tub dark, a roof on posts lighter, an open pergola faint', () => {
  const max = typ => {
    const N = R.netz(GBBAU.build(typ, {}));
    return N ? N.max : 0;
  };
  assert.ok(max('badezuber') > 0.8);
  assert.ok(max('hochbeet') > 0.4);
  assert.ok(max('hecke') > 0.5);
  assert.ok(max('sitzpavillon') > 0.3 && max('sitzpavillon') < 0.7);
  assert.ok(max('pergola') < 0.35, 'pergola ' + max('pergola'));
  assert.ok(max('holzdeck') > 0.4, 'a deck hides the ground close under it');
  // a bench: a faint shade under its seat, none a step away
  const { B, F } = feld('gartenbank');
  assert.ok(R.bei(F, 0, 0) > 0.12 && R.bei(F, 0, 0) < 0.5, 'bench ' + R.bei(F, 0, 0));
  assert.ok(R.bei(F, B.foot.hx + 0.5, 0) < 0.02);
});

test('a fire place: its gravel bed lies flat (no shade), the stones of the ring and the stumps stand on it', () => {
  const { D, F } = feld('feuerstelle');
  assert.ok(
    D.nah.every(q => q[0] !== 1 || q[3] < 0.5),
    'no disc as large as the bed'
  );
  // beside the ring, on the open gravel: nothing
  assert.ok(R.bei(F, 1.45, 1.45) < 0.05, 'gravel ' + R.bei(F, 1.45, 1.45));
  assert.ok(R.netz(GBBAU.build('feuerstelle', {})).max > 0.4);
});

test('every type of the catalogue: a shade or none, never a broken one – within 2 400 triangles, two flat layers, points inside the thing’s reach', () => {
  let n = 0,
    tris = 0;
  for (const T of GBKAT.TYPEN) {
    const B = GBBAU.build(T.id, {}),
      N = R.netz(B);
    if (!N) continue;
    n++;
    tris += N.n;
    assert.ok(N.n > 0 && N.n <= 2400, T.id + ' ' + N.n);
    assert.equal(N.idx.length, N.n * 3);
    assert.equal(N.pos.length / 3, N.uv.length / 2);
    assert.ok(N.max >= R.KAUM && N.max <= 1);
    const r = Math.max(B.foot.hx, B.foot.hy + (B.foot.ver || 0)) + 3.5;
    for (let i = 0; i < N.pos.length; i += 3) {
      assert.ok(Math.abs(N.pos[i]) < r && Math.abs(N.pos[i + 2]) < r, T.id + ' a point far out');
      assert.ok(
        // (V48: … or a hand lower, where a floor of the thing itself lies over it)
        [0, 0.1].some(d => Math.abs(N.pos[i + 1] + d - R.Z_NAH) < 1e-6 || Math.abs(N.pos[i + 1] + d - R.Z_WEIT) < 1e-6),
        'on the ground or a hand above it'
      );
    }
    for (let i = 0; i < N.uv.length; i += 2) assert.ok(N.uv[i] >= 0.5 && N.uv[i] <= 1 && N.uv[i + 1] === 0.5);
    for (const k of N.idx) assert.ok(k < N.pos.length / 3);
  }
  assert.ok(n >= 30, n + ' types with a shade');
  assert.ok(tris / n < 1700, 'mean ' + tris / n);
});

test('V48: nothing of the shade under a floor of the thing itself – it came through the gravel of the boules court from three metres on, a line that walked along', () => {
  const B = GBBAU.build('boulebahn', {}),
    N = R.netz(B),
    k = B.parts.find(p => p.t === 'box' && p.m === 'fun_splitt').a,
    // the triangles whose middle lies on the gravel, a cell's breadth from its edge, and those round the court
    M = [];
  for (let i = 0; i < N.idx.length; i += 3) {
    const q = [0, 1, 2].map(j => N.idx[i + j] * 3),
      m = [0, 1, 2].map(j => q.reduce((s, a) => s + N.pos[a + j], 0) / 3);
    // (the wide shade of the board and the bench lies over the gravel, as it should)
    if (m[1] < 0.1) M.push([m[0], -m[2], m[1]]);
  }
  const drin = M.filter(m => m[0] > k[0] && m[0] < k[1] && m[1] > k[2] && m[1] < k[3]),
    tief = drin.filter(m => m[0] > k[0] + 0.45 && m[0] < k[1] - 0.45 && m[1] > k[2] + 0.45 && m[1] < k[3] - 0.45);
  assert.equal(tief.length, 0, 'under the middle there is none');
  assert.ok(
    drin.every(m => m[2] < k[5] - 0.02),
    'its edge under the gravel lies well below it'
  );
  assert.ok(M.length - drin.length > 60, 'round the court it is as before: ' + (M.length - drin.length));
  // a bench has no floor: the ground under it stays dark
  const H = R.feld(R.decke(GBBAU.build('gartenbank', {})));
  assert.ok(!H.FN && R.bei(H, 0, 0) > 0.2);
});

test('sizes: a large house keeps its triangle count (the grid grows coarser), a long hedge too', () => {
  const a = R.netz(GBBAU.build('laube', { w: 6, d: 5 })),
    b = R.netz(GBBAU.build('hecke', { w: 20 }));
  assert.ok(a.n <= 2600, 'house ' + a.n);
  assert.ok(b.n <= 2600, 'hedge ' + b.n);
});

test('the garden of today: under and round a building as under a planned house, a soft patch under every crown', () => {
  const N = R.bestand(
    [
      {
        foot: [
          [0, 0],
          [4, 0],
          [4, 3],
          [0, 3],
        ],
        h: 2.8,
      },
    ],
    [
      [10, 10, 3, 8],
      [20, 5, 1.5, 4],
    ]
  );
  assert.ok(N && N.n > 100 && N.n < 3500, 'triangles ' + (N && N.n));
  assert.equal(N.idx.length, N.n * 3);
  let far = 0;
  for (let i = 0; i < N.pos.length; i += 3) far = Math.max(far, Math.abs(N.pos[i]), Math.abs(N.pos[i + 2]));
  assert.ok(far < 24 && far > 20);
  assert.equal(R.bestand([], []), null);
  // bare trees: the patch under the crown is lighter (its middle farther out on the blob's fall-off), the trunk's foot stays
  const voll = R.bestand([], [[0, 0, 3, 8]], 1),
    kahl = R.bestand([], [[0, 0, 3, 8]], 0);
  assert.equal(voll.n, kahl.n);
  assert.ok(R.fall((kahl.uv[0] - 0.5) * 2) < 0.5 * R.fall((voll.uv[0] - 0.5) * 2), 'lighter when bare');
  // on a slope the shade follows the ground
  const hang = R.bestand([], [[0, 0, 3, 8]], 1, (x, y) => 0.1 * x);
  let lo = 1e9,
    hi = -1e9;
  for (let i = 1; i < hang.pos.length; i += 3) {
    lo = Math.min(lo, hang.pos[i]);
    hi = Math.max(hi, hang.pos[i]);
  }
  assert.ok(hi - lo > 0.5 && hi - lo < 0.8, 'follows the ground ' + (hi - lo));
  // a roof on posts (a carport): lighter than a closed building, no tight contact layer
  const fuss = [
      [0, 0],
      [4, 0],
      [4, 3],
      [0, 3],
    ],
    zu = R.bestand([{ foot: fuss, h: 2.8 }], []),
    offen = R.bestand([{ foot: fuss, h: 2.8, art: 'offen' }], []);
  assert.ok(offen.max < zu.max && offen.max > 0.3 && offen.n < zu.n, [zu.max, offen.max].join(' '));
  // a turned outline is covered as it stands
  const F = R.feld({
    nah: [
      [
        2,
        [
          [0, 0],
          [3, 3],
          [0, 6],
          [-3, 3],
        ],
        1,
      ],
    ],
    dach: [],
    weit: 0.4,
  });
  assert.ok(R.bei(F, 0, 3) > 0.75 && R.bei(F, 2.6, 0.2) < 0.05);
});

test('the planner’s trees and shrubs: a soft patch under every crown, a darker foot; seedlings too small for a shade get none', () => {
  const N = R.pflanzen([
    { x: 0, y: 0, r: 3, h: 6 },
    { x: 10, y: 0, r: 0.8, h: 1.2, strauch: true },
    { x: 20, y: 0, r: 0.1, h: 0.4 },
  ]);
  assert.ok(N && N.n > 20 && N.n < 120, String(N && N.n));
  let far = 0;
  for (let i = 0; i < N.pos.length; i += 3) far = Math.max(far, N.pos[i]);
  assert.ok(far < 11.2, 'nothing at the seedling ' + far);
  assert.equal(R.pflanzen([]), null);
});

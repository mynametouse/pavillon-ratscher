// A thing built after its plan (src/grund/ideen/bau_*.js): what a model says is read kindly, every piece stands where the plan says, every body is closed and looks outwards, the surfaces
// go on without a seam.      node --test viz3/test/unit/planer_bau.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BAUPLAN } from '../../src/grund/ideen/bau_plan.js';
import { BAUFORM } from '../../src/grund/ideen/bau_form.js';
import { BAUBILD } from '../../src/grund/ideen/bau_bild.js';
import { BAUMIT } from '../../src/grund/ideen/bau_mit.js';
import { BAUPASST } from '../../src/grund/ideen/bau_passt.js';
import { IDFORM } from '../../src/grund/ideen/id_form.js';
import { ABLAGE } from '../../src/grund/ablage/ablage.js';
import { TEILEN } from '../../src/grund/ablage/teilen.js';

const { abs, floor, max, min, hypot, sin, cos, PI } = Math,
  kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  skal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  plan = (parts, mehr = {}) => BAUPLAN.lies({ parts, mats: { m: { kind: 'paint', color: '#fff' } }, ...mehr }).plan,
  baue = (parts, mehr, o) => BAUFORM.baue(plan(parts, mehr), o);
// volume, and edges that only one triangle has (points that lie together count as one)
function koerper(E) {
  const nr = new Map(),
    kante = new Map();
  let v = 0,
    innen = 0,
    f = 0;
  for (const t of E.L) {
    const P = i => [t.pos[i * 3], t.pos[i * 3 + 1], t.pos[i * 3 + 2]],
      id = i => {
        const k = P(i)
          .map(q => Math.round(q * 2e4))
          .join();
        if (!nr.has(k)) nr.set(k, nr.size);
        return nr.get(k);
      };
    for (let i = 0; i < t.idx.length; i += 3) {
      const I = [t.idx[i], t.idx[i + 1], t.idx[i + 2]],
        [a, b, c] = I.map(P),
        u = b.map((q, k) => q - a[k]),
        w = c.map((q, k) => q - a[k]),
        n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      v += (a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) / 6;
      f += hypot(...n) / 2;
      // the normals of its corners look the same way
      const m = [0, 1, 2].map(k => I.reduce((s, j) => s + t.nor[j * 3 + k], 0));
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < -1e-12) innen++;
      const q = I.map(id);
      if (new Set(q).size < 3) continue;
      for (let k = 0; k < 3; k++) {
        const [x, y] = [q[k], q[(k + 1) % 3]];
        kante.set(x + '>' + y, (kante.get(x + '>' + y) || 0) + 1);
      }
    }
  }
  let offen = 0;
  for (const [k, n] of kante) {
    const [x, y] = k.split('>');
    if ((kante.get(y + '>' + x) || 0) !== n) offen++;
  }
  return { v, f, offen, innen };
}
const nah = (a, b, e, was) => assert.ok(abs(a - b) <= e, `${was}: ${a.toFixed(4)} statt ${b.toFixed(4)}`);

// ---------------- reading ----------------
test('the plan is found in what a model says, with everything that comes round it', () => {
  const { plan: P } = BAUPLAN.lies('Sure! Here is the plan:\n```json\n{ "name": "Bank", // a bench\n "size": ["1,2 m", "85 cm", 0.6],\n "mats": { "w": { "kind": "painted wood", "color": "White", }, "b": "bricks" },\n "parts": [ { "is": "cube", "at": [0, +.5, 0], "size": 0.2, "mat": "w" }, { "is": "post", "from": {"x":0,"y":0,"z":0}, "to": [0,1,0], "thick": "5 cm", "mat": "B" }, ], }\n```\nHope that helps!'); // prettier-ignore
  assert.equal(P.name, 'Bank');
  assert.deepEqual(P.size, [1.2, 0.85, 0.6]);
  assert.deepEqual(P.mats.w, { kind: 'paint', color: 'f2f1ec' });
  assert.equal(P.mats.b.kind, 'brick');
  assert.deepEqual(P.parts.map(p => [p.is, p.mat]), [['box', 'w'], ['bar', 'b']]); // prettier-ignore
  assert.deepEqual(P.parts[0].size, [0.2, 0.2, 0.2]);
  assert.deepEqual(P.parts[1].thick, [0.05, 0.05]);
});
test('an answer that broke off is taken as far as it went', () => {
  const { plan: P } = BAUPLAN.lies('{"mats":{"w":{"kind":"wood"}},"parts":[{"is":"box","at":[0,0.1,0],"size":[1,0.2,1],"mat":"w"},{"is":"box","at":[0,0.5,0],"size":[1,0.2,1],"mat":"w"},{"is":"box","at":[0,0.'); // prettier-ignore
  assert.equal(P.parts.length, 2);
});
test('what is no plan says so, and nothing grows beyond its bounds', () => {
  assert.ok(BAUPLAN.lies('I cannot see a picture.').fehler);
  assert.ok(BAUPLAN.lies('{"parts":[]}').fehler);
  const viele = BAUPLAN.lies({
    parts: Array.from({ length: 900 }, () => ({
      is: 'box',
      at: [0, 1e9, 0],
      size: [1, 1, 1],
      repeat: { n: 1e6, step: [1, 0, 0] },
    })),
  }).plan;
  assert.equal(viele.parts.length, BAUPLAN.ENDE.teile);
  assert.equal(viele.parts[0].at[1], BAUPLAN.ENDE.weite);
  assert.equal(BAUPLAN.stuecke(viele).length, BAUPLAN.ENDE.stuecke);
});
test('a part that is no part is left out and named', () => {
  const r = BAUPLAN.lies({
    parts: [
      { is: 'box', at: [0, 0, 0], size: 1 },
      { is: 'blob' },
      { is: 'bar', from: [0, 0, 0] },
      { is: 'group', use: 'nix' },
    ],
  });
  assert.equal(r.plan.parts.length, 1);
  assert.equal(r.hinweise.length, 3);
});

// ---------------- where the pieces stand ----------------
// (Falko, 1.1.2027, F23: one wants to sit on it, walk into it, and see how it is built)
const HAUS = {
  name: 'Gartenhaus',
  made: 'on site',
  steps: [
    { name: ' Fundament ', why: 'Damit  es <b>nicht</b> einsinkt.' },
    { why: 'ohne Namen' },
    'Wände: Sie tragen das Dach.',
    { name: 'Dach' },
  ],
  use: [
    { do: 'door', group: 'TUER', hinge: [-0.4, 0, 1], open: '95' },
    { do: 'door', group: 'TUER', hinge: [0, 0] },
    { do: 'door', group: 'gibts nicht', hinge: [0, 0] },
    { do: 'room', from: [0.9, 0.9], to: [-0.9, -0.9], floor: 0.1, high: 2.2 },
    { do: 'room', from: [0, 0], to: [0.1, 0.1] },
    { do: 'seat', at: [0, 0.45, -0.5], turn: 540, wide: 99 },
    { do: 'light', mat: 'birne' },
    { do: 'light' },
    { do: 'fire' },
    { do: 'fly', at: [0, 0, 0] },
  ],
  mats: { w: { kind: 'wood' }, Birne: { kind: 'glow' } },
  groups: {
    tuer: [
      { is: 'box', at: [0, 1, 1], size: [0.8, 2, 0.04], mat: 'w' },
      { is: 'ball', at: [0.3, 1, 1.05], size: 0.05, mat: 'w', step: 4 },
    ],
  },
  parts: [
    { is: 'box', at: [0, 0.05, 0], size: [2, 0.1, 2], mat: 'w', step: 1 },
    { is: 'box', at: [-1, 1, 0], size: [0.1, 2, 2], mat: 'w', step: 3, mirror: 'x' },
    { is: 'group', use: 'tuer', step: '3', mirror: 'z' },
    { is: 'ball', at: [0, 2, 0], size: 0.1, mat: 'Birne', step: 99 },
    { is: 'box', at: [0, 2.2, 0], size: [2.2, 0.1, 2.2], mat: 'w', repeat: { n: 2, step: [0, 0.1, 0] } },
  ],
};
test('how it comes to be and what one does with it: read kindly, only what is there, and kept with the plan', () => {
  const { plan: p } = BAUPLAN.lies(HAUS);
  assert.equal(p.made, 'built');
  assert.deepEqual(p.steps, [{ name: 'Fundament', why: 'Damit es b nicht /b einsinkt.' }, { name: 'Wände', why: 'Sie tragen das Dach.' }, { name: 'Dach', why: '' }]); // prettier-ignore
  // (the one without a name fell out: whoever belonged to the third belongs to the second now, a step nobody named is the last)
  assert.deepEqual(p.parts.map(q => q.step), [1, 2, 2, 3, undefined]); // prettier-ignore
  assert.equal(p.groups.tuer[1].step, 3);
  assert.deepEqual(p.use, [
    { do: 'door', group: 'tuer', hinge: [-0.4, 1], open: 95 },
    { do: 'room', from: [-0.9, -0.9], to: [0.9, 0.9], floor: 0.1, high: 2.2 },
    { do: 'sit', at: [0, 0.45, -0.5], turn: 180, wide: 12 },
    { do: 'light', mat: 'Birne' },
  ]);
  const t = BAUPLAN.kurz(p);
  assert.equal(BAUPLAN.kurz(BAUPLAN.lies(t).plan), t, 'told short it is the same');
  const S = BAUMIT.rein({ ab12c: { plan: HAUS, name: 'Haus' } });
  assert.deepEqual(S.ab12c.plan.use, p.use, 'it goes along with the garden');
  assert.deepEqual(BAUMIT.rein(TEILEN.sauber(JSON.parse(JSON.stringify(S)))), S, '… and through a link');
  // nothing said, nothing there; nonsense neither
  for (const x of [
    {},
    { made: 7, steps: 'x', use: {} },
    { made: 'perhaps', steps: [null, 3, {}], use: [null, 'sit', { do: 'sit' }, { do: 'constructor', at: [0, 0, 0] }] },
  ]) {
    const q = plan([{ is: 'box', at: [0, 0, 0], size: 1, mat: 'm', step: [0, 1, 0] }], x);
    assert.ok(!('made' in q) && !('steps' in q) && !('use' in q) && !('step' in q.parts[0]), JSON.stringify(x));
  }
  assert.equal(plan([{ is: 'box', at: [0, 0, 0], size: 1, mat: 'm' }], { made: 'bought' }).made, 'bought');
  assert.deepEqual(plan([{ is: 'group', use: 'g' }], { groups: { g: [{ is: 'box', at: [0, 0, 0], size: 1, mat: 'm' }] }, use: [{ do: 'door', group: 'g', slide: { x: 0.8, z: 0 } }, { do: 'sit', at: [0, 0, 0] }] }).use, [{ do: 'door', group: 'g', slide: [0.8, 0] }, { do: 'sit', at: [0, 0, 0], turn: 0, wide: 0.5 }]); // prettier-ignore
});
test('a piece knows in which step it comes and which door it belongs to; asked for, it stays a body of its own', () => {
  const { plan: p } = BAUPLAN.lies(HAUS),
    S = BAUPLAN.stuecke(p),
    T = S.filter(s => s.in);
  assert.deepEqual(S.map(s => s.step), [1, 2, 2, 2, 3, 2, 3, 3, undefined, undefined]); // prettier-ignore
  assert.deepEqual(T.map(s => [s.in[0].use, s.in[0].k]), [['tuer', 0], ['tuer', 0], ['tuer', 1], ['tuer', 1]]); // prettier-ignore
  assert.ok(T[2].in[0].M[8] === -1 && T[0].in[0].M[8] === 1, 'the second one is the mirrored one');
  const A = BAUFORM.baue(p),
    B = BAUFORM.baue(p, { trenne: s => (s.in ? s.in[0].use + s.in[0].k : '') });
  assert.equal(A.dreiecke, B.dreiecke);
  assert.deepEqual(A.box, B.box);
  assert.deepEqual([...new Set(B.L.map(t => t.teil))], [undefined, 'tuer0', 'tuer1']);
  for (const k of ['tuer0', 'tuer1'])
    assert.ok(B.L.filter(t => t.teil === k).every(t => t.mat === 'w' && t.idx.length));
  assert.ok(A.L.every(t => !('teil' in t)));
});
test('rows, rings, mirrors and groups put every piece in its place', () => {
  const orte = (parts, groups) =>
    BAUPLAN.stuecke(plan(parts, { groups })).map(s => s.M.slice(9).map(v => Math.round(v * 1000) / 1000 + 0));
  assert.deepEqual(orte([{ is: 'box', at: [1, 0, 0], size: 0.1, repeat: { n: 3, step: [0, 0.5, 0] } }]), [[1, 0, 0], [1, 0.5, 0], [1, 1, 0]]); // prettier-ignore
  assert.deepEqual(orte([{ is: 'box', at: [1, 0, 0.5], size: 0.1, mirror: 'xz' }]), [[1, 0, 0.5], [-1, 0, 0.5], [1, 0, -0.5], [-1, 0, -0.5]]); // prettier-ignore
  assert.deepEqual(orte([{ is: 'box', at: [1, 0, 0], size: 0.1, repeat: { n: 4, around: [0, 0, 0] } }]), [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]]); // prettier-ignore
  // (part of a turn: from its first to its last)
  assert.deepEqual(orte([{ is: 'box', at: [1, 0, 0], size: 0.1, repeat: { n: 3, around: [0, 0, 0], angle: 180 } }]), [[1, 0, 0], [0, 0, -1], [-1, 0, 0]]); // prettier-ignore
  assert.deepEqual(orte([{ is: 'group', use: 'g', at: [2, 0, 0], rot: [0, 90, 0] }], { g: [{ is: 'box', at: [1, 1, 0], size: 0.1 }] }), [[2, 1, -1]]); // prettier-ignore
});
// (19 plans after real photographs, 1.1.2027: in four of them the brace of a door, the cross in its panel or the boards along a gable stood on edge and stuck out as thin lines)
test('a board that leans within a door, a wall or a gable shows its broad side', () => {
  const dick = (...parts) => plan(parts).parts.map(q => q.thick),
    strebe = { is: 'bar', from: [-0.3, 0.32, 0.89], to: [0.3, 0.75, 0.89], thick: [0.08, 0.02] };
  assert.deepEqual(dick(strebe), [[0.02, 0.08]], 'in a door');
  assert.deepEqual(dick({ ...strebe, repeat: { n: 2, step: [0, 0.53, 0] } }), [[0.02, 0.08]], 'one above the other');
  assert.deepEqual(dick({ ...strebe, from: [1.2, 0.3, -0.5], to: [1.2, 0.9, 0.5] }), [[0.02, 0.08]], 'in a side wall');
  assert.deepEqual(dick({ is: 'bar', from: [0, 1.366, 0.112], to: [-0.138, 1.117, 0.112], thick: [0.024, 0.008], mirror: 'xz' }), [[0.008, 0.024]], 'along the gable of a bird house'); // prettier-ignore
  const spitz = plan([{ ...strebe, end: [0.06, 0.01] }]).parts[0];
  assert.deepEqual(
    [spitz.thick, spitz.end],
    [
      [0.02, 0.08],
      [0.01, 0.06],
    ],
    'one that tapers'
  );
  const { plan: G } = BAUPLAN.lies({ parts: [{ is: 'group', use: 'tuer' }], groups: { tuer: [strebe] } });
  assert.deepEqual(G.groups.tuer[0].thick, [0.02, 0.08], 'in a group');
  // it is seen as broad as that from the front, and it stays within the door
  const E = baue([strebe]);
  nah(E.box[5] - E.box[2], 0.02, 1e-3, 'tief');
});
test('… and whatever lies flat on purpose goes on lying flat', () => {
  const bleibt = (was, ...parts) => assert.deepEqual(plan(parts).parts.map(q => q.thick), parts.map(q => q.thick), was); // prettier-ignore
  bleibt('said the right way round', { is: 'bar', from: [0, 1.975, 0.985], to: [0.7, 1.615, 0.985], thick: [0.025, 0.065], mirror: 'xz' }); // prettier-ignore
  const dach = { is: 'bar', from: [0, 2.7, -1], to: [1.3, 1.9, -1], thick: [0.1, 0.02] };
  bleibt('boards of a roof, in a row', { ...dach, repeat: { n: 20, step: [0, 0, 0.11] } });
  bleibt('boards of a roof, each written down', ...[0, 1, 2].map(i => ({ ...dach, from: [0, 2.7, i * 0.12], to: [1.3, 1.9, i * 0.12] }))); // prettier-ignore
  const lehne = { is: 'bar', from: [0.06, 0.45, -0.2], to: [0.06, 0.9, -0.5], thick: [0.055, 0.018] };
  bleibt('the back of a deck chair, mirrored', { ...lehne, mirror: 'x' });
  bleibt('the back of a bench, slats far apart', { ...lehne, from: [-0.6, 0.4, -0.31], to: [-0.6, 1, -0.47], repeat: { n: 5, step: [0.3, 0, 0] } }); // prettier-ignore
  bleibt('a ramp for hens', { is: 'bar', from: [0, 0, 1.2], to: [0, 0.5, 0.4], thick: [0.25, 0.02] });
  bleibt('the roof of a bird house', { is: 'bar', from: [0, 1.5, 0], to: [0.12, 1.42, 0], thick: [0.1, 0.01] });
  bleibt('a level shelf', { is: 'bar', from: [-0.5, 1, 0], to: [0.5, 1, 0], thick: [0.12, 0.02] });
  bleibt('a post', { is: 'bar', from: [0, 0, 0], to: [0, 1, 0], thick: [0.12, 0.03] });
  bleibt('rays round a ring', { is: 'bar', from: [0.06, 0.82, 0.5], to: [0.16, 0.99, 0.5], thick: [0.016, 0.004], repeat: { n: 3, around: [0, 0, 0.5], axis: 'z' } }); // prettier-ignore
});
// (two of 19 plans after real photographs, 1.1.2027: the board along a gable, said as eave, ridge, eave, came out as an arch; a pole beside a shed came out through its shingles)
const DACH = [
  { is: 'panel', corners: [[-2.1, 2.34, 1.55], [1.9, 2.34, 1.55], [1.9, 3.52, -0.6], [-2.1, 3.52, -0.6]], thick: 0.05 },
  { is: 'panel', corners: [[-2.1, 3.52, -0.6], [1.9, 3.52, -0.6], [1.9, 2.74, -2.15], [-2.1, 2.74, -2.15]], thick: 0.05 },
]; // prettier-ignore
test('a line over the corners of a roof is a straight edge, a bow stays a bow', () => {
  // how far what is built of a tube lies off the line its path says
  const ab = (weg, dach) => {
    const p = plan([{ is: 'tube', path: weg, thick: 0.06 }, ...dach]);
    let w = 0;
    for (const t of BAUFORM.baue({ ...p, parts: [p.parts[0]] }, { schatten: false }).L)
      for (let i = 0; i < t.pos.length; i += 3)
        w = max(w, min(...weg.slice(1).map((b, k) => {
          const a = weg[k], d = b.map((v, e) => v - a[e]), q = [0, 1, 2].map(e => t.pos[i + e] - a[e]), s = min(1, max(0, skal(q, d) / skal(d, d))); // prettier-ignore
          return hypot(...q.map((v, e) => v - d[e] * s));
        }))); // prettier-ignore
    return w - 0.03;
  };
  const weg = [[1.9, 2.33, 1.55], [1.9, 3.52, -0.6], [1.9, 2.73, -2.15]]; // prettier-ignore
  assert.ok(ab(weg, []) > 0.1, 'without a roof it is a bow: ' + ab(weg, []).toFixed(3));
  assert.ok(ab(weg, DACH) < 0.01, 'along the roof it is straight: ' + ab(weg, DACH).toFixed(3));
  // (half of a barn's roof and its mirror: eave, knee, ridge, knee, eave)
  const scheune = [[[2, 2, 1.6], [2, 2.9, 1.2], [-2, 2.9, 1.2], [-2, 2, 1.6]], [[2, 2.9, 1.2], [2, 3.4, 0], [-2, 3.4, 0], [-2, 2.9, 1.2]]].map(corners => ({ is: 'panel', corners, thick: 0.04, mirror: 'z' })); // prettier-ignore
  assert.ok(
    ab(
      [
        [2, 2, 1.6],
        [2, 2.9, 1.2],
        [2, 3.4, 0],
        [2, 2.9, -1.2],
        [2, 2, -1.6],
      ],
      scheune
    ) < 0.01
  );
  // (the canopy of a swing, drawn as five flat strips: what runs along it bends)
  const B = [[0.63, 1.83], [0.4, 1.93], [0.12, 1.99], [-0.12, 1.99], [-0.4, 1.93]], // prettier-ignore
    plane = B.slice(1).map(([z, y], i) => ({ is: 'panel', corners: [[-1, B[i][1], B[i][0]], [1, B[i][1], B[i][0]], [1, y, z], [-1, y, z]], thick: 0.02 })), // prettier-ignore
    bogen = { is: 'tube', path: B.map(([z, y]) => [1, y, z]), thick: 0.035 };
  assert.deepEqual(plan([bogen, ...plane]).parts[0].path, bogen.path);
  // (and what is read again stays as it is)
  const eins = BAUPLAN.kurz(plan([{ is: 'tube', path: weg, thick: 0.06 }, ...DACH]));
  assert.equal(BAUPLAN.kurz(BAUPLAN.lies(eins).plan), eins);
});
test('no post comes out through a roof: a pole stands beside it, one that is a little too long ends under it', () => {
  const satt = [{ is: 'panel', corners: [[-1.93, 2.36, 1.78], [1.93, 2.36, 1.78], [1.93, 3.38, 0], [-1.93, 3.38, 0]], thick: 0.06, mirror: 'z' }], // prettier-ignore
    mast = { is: 'bar', from: [1.84, 0, 1.55], to: [1.84, 3.45, 1.55], thick: 0.1, round: true },
    halter = { is: 'bar', from: [1.74, 2.25, 1.55], to: [1.84, 2.25, 1.55], thick: 0.04 },
    haken = { is: 'tube', path: [[1.79, 3.38, 1.55], [1.74, 3.35, 1.57], [1.73, 3.27, 1.57], [1.79, 3.24, 1.55]], thick: 0.018 }, // prettier-ignore
    p = plan([mast, halter, haken, ...satt]),
    [m, h, k] = p.parts;
  assert.ok(m.from[0] > 1.98 && m.from[0] < 2.05 && m.to[0] === m.from[0] && m.to[2] === 1.55 && m.to[1] === 3.45, JSON.stringify(m)); // prettier-ignore
  // (what holds it reaches as far, what hangs on it goes along)
  assert.deepEqual([h.from[0], h.to[0]], [1.74, m.to[0]]);
  nah(k.path[0][0] - m.to[0], -0.05, 1e-9, 'the hook');
  nah(k.path[2][0] - m.to[0], -0.11, 1e-9, 'the hook');
  assert.equal(BAUPLAN.kurz(BAUPLAN.lies(BAUPLAN.kurz(p)).plan), BAUPLAN.kurz(p));
  // a little too long: under the shingles, its edge too
  const kurz = plan([{ ...mast, from: [0.5, 0, 1.3], to: [0.5, 2.75, 1.3] }, ...satt]).parts[0];
  assert.ok(kurz.to[1] < 2.61 && kurz.to[1] > 2.5 && kurz.to[0] === 0.5, JSON.stringify(kurz.to));
  // one that carries a higher roof, a flue in the middle, a beam that lies, a post at the corner outside: as they are
  const bleibt = (q, ...mehr) => assert.deepEqual(plan([q, ...satt, ...mehr]).parts[0], plan([q]).parts[0]);
  bleibt({ ...mast, to: [1.84, 3.9, 1.55] }, { is: 'panel', corners: [[0, 3.9, 2], [2.4, 4, 2], [2.4, 4, -2], [0, 3.9, -2]], thick: 0.05 }); // prettier-ignore
  bleibt({ ...mast, from: [0.4, 1, 0.6], to: [0.4, 4.1, 0.6], thick: 0.15 });
  bleibt({ is: 'bar', from: [-1.93, 3.41, 0], to: [1.93, 3.41, 0], thick: [0.16, 0.04] });
  bleibt({ ...mast, from: [2.1, 0, 1.9], to: [2.1, 3.45, 1.9] });
});
test('a turn of ninety degrees is ninety degrees', () => {
  const E = baue([{ is: 'box', at: [0, 1, 0], size: [2, 0.2, 0.4], rot: [0, 0, 90] }]);
  nah(E.box[3] - E.box[0], 0.2, 1e-3, 'breit');
  nah(E.box[4] - E.box[1], 2, 1e-3, 'hoch');
});

// ---------------- the bodies ----------------
const FORM = {
  kasten: [{ is: 'box', at: [0, 0.5, 0], size: [1, 0.6, 0.4] }, 0.24, 0.01],
  'kasten mit runden Kanten': [{ is: 'box', at: [0, 0.5, 0], size: [1, 0.6, 0.4], round: 0.1 }, 0.2242, 0.01],
  balken: [{ is: 'bar', from: [0, 0, 0], to: [1, 1, 0.5], thick: [0.1, 0.2] }, 0.03, 0.02],
  rundholz: [{ is: 'bar', from: [0, 0, 0], to: [0, 2, 0], thick: 0.2, round: true }, 2 * PI * 0.01, 0.02],
  kegel: [{ is: 'bar', from: [0, 0, 0], to: [0, 3, 0], thick: 0.4, end: 0.002, round: true }, PI * 0.04, 0.03],
  rohr: [{ is: 'tube', path: [[0, 0, 0], [0, 1, 0], [0, 2, 0]], thick: 0.1 }, 2 * PI * 0.0025, 0.02], // prettier-ignore
  reif: [{ is: 'tube', closed: true, thick: 0.1, path: Array.from({ length: 12 }, (_, i) => [Math.cos((i * PI) / 6), 0.5, Math.sin((i * PI) / 6)]) }, 2 * PI * PI * 0.0025, 0.03], // prettier-ignore
  saeule: [{ is: 'lathe', at: [0, 0], profile: [[0, 0], [0.5, 0], [0.5, 1], [0, 1]] }, PI * 0.25, 0.02], // prettier-ignore
  topf: [{ is: 'lathe', at: [0, 0], profile: [[0, 0], [0.5, 0], [0.5, 1], [0.4, 1], [0.4, 0.1], [0, 0.1]] }, PI * (0.25 - 0.16 * 0.9), 0.02], // prettier-ignore
  sechseck: [{ is: 'lathe', at: [0, 0], sides: 6, profile: [[0, 0], [1, 0], [1, 1], [0, 1]] }, 2.598, 0.01], // prettier-ignore
  brett: [{ is: 'plate', plane: 'front', at: 0.3, thick: 0.1, outline: [[0, 0], [2, 0], [2, 1], [1, 2], [0, 1]] }, 0.3, 0.02], // prettier-ignore
  'brett mit Loch': [{ is: 'plate', plane: 'side', at: 0, thick: 0.1, outline: [[0, 0], [2, 0], [2, 2], [0, 2]], holes: [[[0.5, 0.5], [1.5, 0.5], [1.5, 1.5], [0.5, 1.5]]] }, 0.3, 0.02], // prettier-ignore
  'wand mit Tür bis zum Boden': [{ is: 'plate', plane: 'front', at: 0, thick: 0.1, outline: [[0, 0], [3, 0], [3, 2.5], [0, 2.5]], holes: [[[1, 0], [1.8, 0], [1.8, 2], [1, 2]]] }, 0.59, 0.01], // prettier-ignore
  tischplatte: [{ is: 'plate', plane: 'top', at: 0.7, thick: 0.05, smooth: true, outline: Array.from({ length: 12 }, (_, i) => [Math.cos((i * PI) / 6), Math.sin((i * PI) / 6)]) }, PI * 0.05, 0.03], // prettier-ignore
  dachseite: [{ is: 'panel', corners: [[0, 1, 1], [2, 1, 1], [2, 2, 0], [0, 2, 0]], thick: 0.02 }, 2 * Math.SQRT2 * 0.02, 0.02], // prettier-ignore
  sonnensegel: [{ is: 'panel', corners: [[0, 2, 0], [3, 2, 0], [1.5, 2.5, 3]], thick: 0.01, sag: 0.2 }, null, 0], // prettier-ignore
  findling: [{ is: 'loft', rings: [[0, 0, 0, 1, 0.8], [0, 0.3, 0, 1.2, 1], [0, 0.6, 0, 0.6, 0.5]] }, null, 0], // prettier-ignore
  figur: [{ is: 'loft', axis: 'x', rings: [[0, 0.5, 0, 0.2, 0.2], [0.5, 0.5, 0, 0.4, 0.5, 1], [1, 0.6, 0, 0.2, 0.2]] }, null, 0], // prettier-ignore
  kugel: [{ is: 'ball', at: [0, 0.5, 0], size: 1 }, PI / 6, 0.03],
  kette: [{ is: 'chain', path: [[0, 0, 0], [0, 0.4, 0]], thick: 0.01, link: 0.06 }, null, 0], // prettier-ignore
};
for (const [n, [p, soll, e]] of Object.entries(FORM))
  test(`${n}: closed, its outside outwards, as large as the plan says`, () => {
    for (const mehr of [{}, { rot: [20, 30, 10] }, { mirror: 'x', rot: [0, 30, 0] }]) {
      const K = koerper(baue([{ ...p, ...mehr }]));
      assert.equal(K.offen, 0, 'Kanten offen');
      assert.equal(K.innen, 0, 'Flächen nach innen');
      assert.ok(K.v > 0, 'Rauminhalt');
      if (soll) nah(K.v / (mehr.mirror ? 2 : 1), soll, soll * max(e, 0.005), 'Rauminhalt');
    }
  });
test('a strip of iron that bends is as wide across its bend as the plan says', () => {
  const E = baue([
    {
      is: 'tube',
      round: false,
      thick: [0.04, 0.004],
      path: [
        [0, 0, 0],
        [0.1, 0.3, 0],
        [0.4, 0.4, 0],
        [0.5, 0.1, 0],
      ],
    },
  ]);
  nah(E.box[5] - E.box[2], 0.04, 0.002, 'breit');
});
test('few triangles where nobody sees more: boards, straight pieces of a tube, thin wires, small leaves', () => {
  const n = (p, o) => baue([p], {}, { ziel: 1e9, ...o }).dreiecke,
    gerade = { is: 'tube', path: [[0, 0, 0], [0, 0.3, 0], [0, 0.6, 0], [0, 0.9, 0], [0.05, 1, 0], [0.15, 1.04, 0]], thick: 0.01, mat: 'm' }; // prettier-ignore
  assert.equal(n({ is: 'box', at: [0, 0.5, 0], size: [1, 0.1, 0.03], mat: 'm' }), 44);
  assert.ok(n(gerade) < 260, 'a tube with one bend: ' + n(gerade));
  assert.ok(n({ is: 'bar', from: [0, 0, 0], to: [0, 1, 0], thick: 0.006, round: true, mat: 'm' }) <= 28);
  // (larger leaves are fewer, and the plant stays as large)
  const P = leaf =>
      baue([{ is: 'plant', kind: 'shrub', at: [0, 0, 0], size: [0.3, 0.6, 0.3], leaf }], {}, { ziel: 1e9 }),
    [a, b] = [P(), P(0.09)];
  assert.ok(b.dreiecke < a.dreiecke, a.dreiecke + ' ' + b.dreiecke);
  nah(b.box[4], a.box[4], 0.08, 'as tall');
});
test('plants stay within their size and have their colours', () => {
  for (const kind of BAUPLAN.PFLANZEN) {
    const E = baue([{ is: 'plant', kind, at: [0, 0, 0], size: [0.5, 0.4, 0.5], bloom: '#d04060' }]);
    assert.ok(E.dreiecke > 60 && E.dreiecke < 9000, kind + ': ' + E.dreiecke);
    assert.ok(
      E.box[3] - E.box[0] < 0.75 && E.box[4] < 0.62 && E.box[4] > 0.25,
      kind + ': ' + E.box.map(v => v.toFixed(2))
    );
  }
});
// how much of what one sees of a plant is blossom, looked at straight from one of four sides, in points of two centimetres
function bluehend(E, seite, punkt = 0.02) {
  const [x0, , , x1, y1] = E.box,
    w = 2 * max(-x0, x1) + 0.4,
    b = Math.ceil(w / punkt),
    h = Math.ceil((y1 + 0.1) / punkt),
    Z = new Float64Array(b * h).fill(Infinity),
    V = new Uint8Array(b * h),
    sicht = (x, z) => [[x, -z], [z, x], [-x, z], [-z, -x]][seite]; // prettier-ignore
  for (const t of E.L)
    for (let i = 0; i < t.idx.length; i += 3) {
      const I = [0, 1, 2].map(k => t.idx[i + k]),
        P = I.map(j => {
          const [u, tief] = sicht(t.pos[j * 3], t.pos[j * 3 + 2]);
          return [(u + w / 2) / punkt, t.pos[j * 3 + 1] / punkt, tief];
        }),
        [A, B, C] = P,
        d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]),
        [u0, u1, v0, v1] = [0, 1].flatMap(k => [floor(min(...P.map(p => p[k]))), floor(max(...P.map(p => p[k])))]);
      if (abs(d) < 1e-9) continue;
      for (let v = max(0, v0); v <= min(h - 1, v1); v++)
        for (let u = max(0, u0); u <= min(b - 1, u1); u++) {
          const q = [u + 0.5 - A[0], v + 0.5 - A[1]],
            f = (q[0] * (C[1] - A[1]) - (C[0] - A[0]) * q[1]) / d,
            g = ((B[0] - A[0]) * q[1] - q[0] * (B[1] - A[1])) / d,
            z = A[2] + f * (B[2] - A[2]) + g * (C[2] - A[2]),
            o = v * b + u;
          if (min(f, g, 1 - f - g) < 0 || z >= Z[o]) continue;
          Z[o] = z;
          V[o] = t.far[I[0] * 3] > t.far[I[0] * 3 + 1] ? 2 : 1;
        }
    }
  return V.filter(v => v === 2).length / V.filter(v => v > 0).length;
}
test('what is in bloom shows it from every side, and its leaves too', () => {
  for (const [kind, size] of [
    ['vine', [0.6, 2.1, 0.6]],
    ['vine', [2, 1.8, 0.3]],
    ['shrub', [1, 0.55, 0.85]],
    ['shrub', [0.3, 0.3, 0.3]],
    ['flower', [0.5, 0.4, 0.5]],
    ['herb', [0.4, 0.4, 0.4]],
  ]) {
    // prettier-ignore
    const E = baue([{ is: 'plant', kind, at: [0, 0, 0], size, color: '#3f7a2c', bloom: '#e070d0' }]),
      L = [0, 1, 2, 3].map(s => bluehend(E, s));
    assert.ok(min(...L) > 0.05 && max(...L) < 0.5, `${kind} ${size}: ${L.map(v => v.toFixed(3))}`);
  }
});
// every leaf, petal and spike of a plant on its own: { l: how long, b: how broad, auf: how far up it points (0 … 1), y: how high its middle lies, blau: is it blossom }
function einzeln(E, blau) {
  const L = [];
  for (const t of E.L.filter(t => t.mat === '·')) {
    const K = Array.from({ length: t.pos.length / 3 }, (_, i) => i),
      kopf = i => (K[i] === i ? i : (K[i] = kopf(K[i])));
    for (let i = 0; i < t.idx.length; i += 3) for (const e of [1, 2]) K[kopf(t.idx[i + e])] = kopf(t.idx[i]);
    const G = new Map();
    K.forEach((_, i) => (G.get(kopf(i)) || G.set(kopf(i), []).get(kopf(i))).push(i));
    for (const I of G.values()) {
      const P = I.map(i => [0, 1, 2].map(e => t.pos[i * 3 + e])),
        weit = (a, b) => hypot(...a.map((q, e) => q - b[e])),
        A = P[0],
        B = P.reduce((m, q) => (weit(q, A) > weit(m, A) ? q : m), A),
        C = P.reduce((m, q) => (weit(q, B) > weit(m, B) ? q : m), B),
        l = weit(B, C),
        d = B.map((q, e) => (q - C[e]) / l),
        quer = P.map(q => hypot(...kreuz(q.map((v, e) => v - C[e]), d))); // prettier-ignore
      L.push({ l, b: 2 * max(...quer), auf: abs(d[1]), y: (B[1] + C[1]) / 2, blau: blau(I.map(i => [0, 1, 2].map(e => t.far[i * 3 + e]))) }); // prettier-ignore
    }
  }
  return L;
}
const violett = F => F.reduce((s, f) => s + f[2] - f[1], 0) > 0, // (more blue than green)
  mitte = (L, f) => L.map(f).sort((a, b) => a - b)[L.length >> 1];
test('a herb in bloom is lavender or sage: narrow leaves, and above them slim spikes that stand up', () => {
  const q = plan([{ is: 'plant', kind: 'lavender', at: [0, 0, 0], size: 0.4 }]).parts[0];
  assert.deepEqual([q.kind, q.bloom], ['herb', '6a55a8']);
  for (const size of [
    [0.6, 0.4, 0.56],
    [0.25, 0.3, 0.25],
  ]) {
    // prettier-ignore
    const E = baue([{ is: 'plant', kind: 'herb', at: [0, 0, 0], size, color: '#7d9168', bloom: '#6a55a8' }]),
      L = einzeln(E, violett),
      [B, G] = [L.filter(q => q.blau), L.filter(q => !q.blau)];
    assert.ok(B.length >= 14, 'spikes: ' + B.length);
    assert.ok(mitte(B, q => q.l / q.b) > 3, 'slim: ' + mitte(B, q => q.l / q.b).toFixed(2));
    assert.ok(mitte(B, q => q.auf) > 0.7, 'standing: ' + mitte(B, q => q.auf).toFixed(2));
    assert.ok(mitte(B, q => q.y) > 1.3 * mitte(G, q => q.y), 'above the leaves');
    assert.ok(mitte(G, q => q.l / q.b) > 4.5, 'narrow leaves: ' + mitte(G, q => q.l / q.b).toFixed(2));
    assert.ok(E.dreiecke < 4500, E.dreiecke + '');
  }
  // (chamomile: small stars, no spikes)
  const gelb = F => F.reduce((s, f) => s + f[0] - f[1], 0) > 0,
    W = einzeln(baue([{ is: 'plant', kind: 'herb', at: [0, 0, 0], size: [0.25, 0.25, 0.25], color: '#5f8347', bloom: '#e8c23a' }]), gelb).filter(q => q.blau); // prettier-ignore
  assert.ok(W.length >= 5 * 12 && mitte(W, q => q.l) < 0.02, W.length + ' petals ' + mitte(W, q => q.l).toFixed(3));
  // (cabbage and salad are herbs too: they keep their leaves)
  const K = einzeln(baue([{ is: 'plant', kind: 'herb', at: [0, 0, 0], size: [0.27, 0.22, 0.27], leaf: 0.09 }]), violett); // prettier-ignore
  assert.ok(mitte(K, q => q.l / q.b) < 2.5);
});
test('flowers in a pot bear many small stars over fine leaves, not a few large cups', () => {
  for (const size of [
    [0.5, 0.34, 0.5],
    [0.32, 0.25, 0.3],
  ]) {
    // prettier-ignore
    const E = baue([{ is: 'plant', kind: 'flower', at: [0, 0, 0], size, color: '#4c7a3c', bloom: '#8a70ea' }]),
      L = einzeln(E, violett),
      [B, G] = [L.filter(q => q.blau), L.filter(q => !q.blau)];
    assert.ok(mitte(B, q => q.l) < 0.027, 'petals: ' + mitte(B, q => q.l).toFixed(3));
    assert.ok(mitte(B, q => q.l / q.b) > 1.7, 'like a star: ' + mitte(B, q => q.l / q.b).toFixed(2));
    assert.ok(B.length >= 5 * 30, 'blossoms: ' + B.length / 5);
    assert.ok(mitte(G, q => q.l) < 0.05, 'leaves: ' + mitte(G, q => q.l).toFixed(3));
    assert.ok(E.dreiecke < 5500, E.dreiecke + '');
  }
});
test('nobody sees through a shrub: behind its leaves stands a body with leaves drawn on it, about as bright as they are', () => {
  for (const kind of ['shrub', 'flower']) {
    const E = baue([{ is: 'plant', kind, at: [0, 0, 0], size: [0.5, 0.5, 0.5], leaf: 0.03 }]);
    let zu = 0;
    for (let i = 0; i < 200; i++) {
      // from all round, through the middle of it
      const a = i * 2.39996,
        v = [sin(a), ((i % 7) - 3) / 12, cos(a)],
        o = [0.1 * sin(i * 1.7), 0.24 + 0.1 * cos(i * 2.3), 0.1 * sin(i * 0.9)];
      zu += E.L.some(t => {
        for (let k = 0; k < t.idx.length; k += 3) {
          const [A, B, C] = [0, 1, 2].map(e => [0, 1, 2].map(x => t.pos[t.idx[k + e] * 3 + x])),
            [u, w, s] = [B.map((q, x) => q - A[x]), C.map((q, x) => q - A[x]), o.map((q, x) => q - A[x])],
            h = kreuz(v, w),
            d = skal(u, h);
          if (abs(d) < 1e-12) continue;
          const q = kreuz(s, u),
            [b, c] = [skal(s, h) / d, skal(v, q) / d];
          if (min(b, c, 1 - b - c) > -1e-9 && skal(w, q) / d > 0) return true;
        }
        return false;
      });
    }
    assert.equal(zu, 200, kind);
    const [blatt, innen] = ['·', '·k'].map(m => E.L.find(t => t.mat === m).far),
      hell = f => f.reduce((a, v, i) => a + (i % 3 === 1 ? v : 0), 0) / (f.length / 3);
    // (what is drawn on it is half as bright as its points say)
    assert.ok(max(hell(innen) / 2 / hell(blatt), (hell(blatt) * 2) / hell(innen)) < 1.7, `${kind}: ${hell(innen) / 2} ${hell(blatt)}`); // prettier-ignore
  }
});
test('many pieces cost fewer triangles each, and the inside of a corner is darker', () => {
  const E = baue([{ is: 'lathe', at: [0, 0], profile: [[0, 0], [0.1, 0], [0.13, 0.2], [0.1, 0.4], [0, 0.4]], repeat: [{ n: 12, step: [0.3, 0, 0] }, { n: 8, step: [0, 0, 0.3] }] }]); // prettier-ignore
  assert.equal(E.stuecke, 96);
  assert.ok(E.dreiecke <= 42000, E.dreiecke + '');
  const W = baue([{ is: 'box', at: [0, 0.05, 0], size: [2, 0.1, 2] }, { is: 'box', at: [0, 1, -0.95], size: [2, 2, 0.1] }, { is: 'box', at: [0, 1.95, 0], size: [2, 0.1, 2] }]), // prettier-ignore
    t = W.L[0];
  let innen = 1,
    aussen = 0;
  for (let i = 0; i < t.pos.length; i += 3) {
    if (abs(t.pos[i + 1] - 0.1) < 0.01 && t.nor[i + 1] > 0.9 && t.pos[i + 2] < -0.85) innen = min(innen, t.far[i]);
    if (abs(t.pos[i + 1] - 2) < 0.01 && t.nor[i + 1] > 0.9) aussen = max(aussen, t.far[i]);
  }
  assert.ok(innen < aussen * 0.9, `${innen} ${aussen}`);
});

// ---------------- whole things ----------------
for (const n of ['bank', 'brunnen', 'gartenhaus'])
  test(`the ${n} out of its plan`, () => {
    const t = fs.readFileSync(new URL(`../../extra/planer-ideen/plaene/${n}.json`, import.meta.url), 'utf8'),
      { plan: P, hinweise } = BAUPLAN.lies(t),
      a = performance.now(),
      E = BAUFORM.baue(P),
      ms = performance.now() - a;
    assert.deepEqual(hinweise, []);
    assert.ok(E.dreiecke < 42000 && E.stuecke > 30, E.dreiecke + ' ' + E.stuecke);
    nah(E.box[4], P.size[1], 0.06, 'hoch');
    nah(E.box[1], 0, 0.02, 'steht');
    assert.ok(E.geraten > 0.01 && E.geraten < 0.5);
    assert.ok(ms < 4000, ms + ' ms');
    // kept and read again it is the same
    assert.deepEqual(BAUPLAN.stuecke(BAUPLAN.lies(BAUPLAN.kurz(P)).plan).length, E.stuecke);
  });

// ---------------- the surfaces ----------------
test('every drawn surface goes on without a seam and has the colour of the plan', () => {
  const M = { ziegel: { kind: 'brick' }, platten: { kind: 'stone', pattern: 'tiles', joint: [0.4, 0.4] }, bretter: { kind: 'paint', pattern: 'boards' }, leisten: { kind: 'wood', pattern: 'planks', joint: [0.09] }, lack: { kind: 'paint', worn: 0.1 }, well: { kind: 'metal', pattern: 'corrugated' }, korb: { kind: 'wicker' }, tuch: { kind: 'cloth', pattern: 'checks' }, rost: { kind: 'rust' }, stein: { kind: 'stone' }, blech: { kind: 'metal' }, stroh: { kind: 'straw' }, erde: { kind: 'soil' }, schindeln: { kind: 'wood', pattern: 'shingles' }, pfannen: { kind: 'clay', pattern: 'shingles' }, pappe: { kind: 'felt', color: '#7a7670' }, hecke: { kind: 'leaves' }, baender: { kind: 'cloth', bands: [['#a04030', 0.2], ['#efe9dc', 0.05], ['#a04030', 0.11]] } }; // prettier-ignore
  for (const [n, m] of Object.entries(M)) {
    const q = BAUPLAN.lies({
        parts: [{ is: 'box', at: [0, 0, 0], size: 1, mat: 'm' }],
        mats: { m: { color: '#80786a', ...m } },
      }).plan.mats.m,
      B = BAUBILD.male(q, 256),
      an = (i, j, k) => B.farbe[(j * B.b + i) * 4 + k],
      // from one point to the next, within the picture and over its edge
      sprung = (x0, x1, quer) => {
        let s = 0;
        const z = quer ? B.b : B.h;
        for (let j = 0; j < z; j++) s += quer ? abs(an(j, x0, 1) - an(j, x1, 1)) : abs(an(x0, j, 1) - an(x1, j, 1));
        return s / z;
      };
    let sx = 0,
      sy = 0,
      mitte = 0;
    for (let i = 1; i < B.b; i++) sx = max(sx, sprung(i - 1, i));
    for (let j = 1; j < B.h; j++) sy = max(sy, sprung(j - 1, j, true));
    for (let i = 1; i < B.b * B.h * 4; i += 4) mitte += B.farbe[i] / (B.b * B.h);
    assert.ok(sprung(B.b - 1, 0) <= sx * 1.05 + 1, n + ' waagrecht');
    assert.ok(sprung(B.h - 1, 0, true) <= sy * 1.05 + 1, n + ' senkrecht');
    assert.ok(mitte > 60 && mitte < 175, n + ': ' + mitte);
    assert.ok(Math.log2(B.b) % 1 === 0 && Math.log2(B.h) % 1 === 0);
  }
  assert.equal(BAUBILD.male({ kind: 'wood', color: '80786a' }), null);
});

test('thatch hangs down a roof, boards lie along it', () => {
  for (const [kind, gerade] of [
    ['straw', 1],
    ['wood', 0],
  ]) {
    const t = BAUFORM.baue(BAUPLAN.lies({ parts: [{ is: 'panel', corners: [[-2, 1, 1], [2, 1, 1], [2, 2, 0], [-2, 2, 0]], thick: 0.03, mat: 'a' }], mats: { a: { kind } } }).plan).L[0], // prettier-ignore
      oben = Array.from({ length: t.pos.length / 3 }, (_, i) => i).filter(i => t.nor[i * 3 + 1] > 0.6),
      // (v runs along stalks and grain: how far is it from corner to corner, up the slope and along the eaves?)
      weg = (x, y) => t.uv[oben.find(i => t.pos[i * 3] * x > 1.9 && t.pos[i * 3 + 1] > 1.5 === y) * 2 + 1];
    nah(abs(weg(1, true) - weg(1, false)), gerade ? Math.SQRT2 : 0, 1e-3, kind + ' up the slope');
    nah(abs(weg(1, true) - weg(-1, true)), gerade ? 0 : 4, 1e-3, kind + ' along the eaves');
  }
});
test('uneven stripes are as broad as the plan says, from the bottom up; light has no shade on it, a flame two colours', () => {
  const { plan: P } = BAUPLAN.lies({
      parts: [{ is: 'box', at: [0, 0.3, 0], size: [0.5, 0.6, 0.1], mat: 'k' }, { is: 'ball', at: [0, 0.8, 0], size: 0.1, mat: 'l' }], // prettier-ignore
      mats: { k: { kind: 'fabric', bands: [['#204080', 0.3], ['white', '10 cm'], ['#d8a036', 0.2], ['nichts', 0.1], ['#fff', 0]] }, l: { kind: 'flame' } }, // prettier-ignore
    }),
    B = BAUBILD.male(P.mats.k, 256);
  assert.deepEqual(P.mats.k.bands, [['204080', 0.3], ['f2f1ec', 0.1], ['d8a036', 0.2]]); // prettier-ignore
  assert.equal(P.mats.k.pattern, 'bands');
  nah(B.tile[1], 0.6, 1e-9, 'all of them');
  const blau = v => {
    const o = floor(v * B.h) * B.b * 4;
    return B.farbe[o + 2] - B.farbe[o];
  };
  assert.ok(blau(0.25) > 40 && abs(blau(0.58)) < 25 && blau(0.85) < -60, [0.25, 0.58, 0.85].map(blau).join());
  // (the cushion has them where they belong: v is its height)
  const t = BAUFORM.baue(P).L.find(q => q.mat === 'k');
  for (let i = 0; i < t.pos.length / 3; i++) if (abs(t.nor[i * 3 + 2]) > 0.99) nah(t.uv[i * 2 + 1], t.pos[i * 3 + 1], 1e-3, 'height'); // prettier-ignore
  assert.equal(P.mats.l.kind, 'glow');
  const l = BAUFORM.baue(P).L.find(q => q.mat === 'l');
  assert.ok(l.far.every(v => v === 1));
  // (a flame has two colours: where it is fed, and where it ends)
  const f = BAUFORM.baue(BAUPLAN.lies({ parts: [{ is: 'lathe', at: [0, 0.2, 0], profile: [[0, 0], [0.05, 0.02], [0, 0.3]], mat: 'f' }], mats: { f: { kind: 'fire', color: '#ffee00', color2: '#ff0000' } } }).plan).L[0]; // prettier-ignore
  let [u, o] = [0, 0];
  for (let i = 1; i < f.pos.length; i += 3) ((u = f.pos[i] < f.pos[u * 3 + 1] ? (i - 1) / 3 : u), (o = f.pos[i] > f.pos[o * 3 + 1] ? (i - 1) / 3 : o)); // prettier-ignore
  assert.ok(f.far[u * 3 + 1] > 0.8 && f.far[o * 3 + 1] < 0.01 && f.far[o * 3] > 0.99, [u, o].map(i => f.far.slice(i * 3, i * 3 + 3)).join(' | ')); // prettier-ignore
});

// ---------------- into the garden, and along with it ----------------
const lies = n => fs.readFileSync(new URL(`../../extra/planer-ideen/plaene/${n}.json`, import.meta.url), 'utf8');
// (the program beside the page, asked as the page asks it)
const arbeiter = {};
globalThis.self = arbeiter;
await import('../../src/grund/lazy/bauen.js');
const frage = q =>
  new Promise(gut => {
    arbeiter.postMessage = gut;
    arbeiter.onmessage({ data: { nr: 1, op: 'baue', ...q } });
  });

test('beside the page: a thing stands in the middle, on the ground, its front as the garden has it', async () => {
  const K = await frage({ plan: 'So geht es: ' + lies('bank') }),
    alle = [0, 1, 2].map(e => K.L.flatMap(t => [...t.pos].filter((_, i) => i % 3 === e)));
  assert.equal(K.fehler, undefined);
  for (const e of [0, 2]) assert.ok(abs(min(...alle[e]) + max(...alle[e])) < 1e-3, 'in the middle');
  assert.ok(abs(min(...alle[1])) < 1e-4, 'on the ground');
  alle.forEach((L, e) => assert.ok(abs(max(...L) - min(...L) - K.mass[e]) < 1e-3));
  // the back of the bench is high, and it is behind: +z in the garden
  const oben = K.L.flatMap(t => Array.from({ length: t.pos.length / 3 }, (_, i) => [...t.pos.slice(i * 3, i * 3 + 3)])).filter(p => p[1] > 0.8 * K.mass[1]); // prettier-ignore
  assert.ok(min(...oben.map(p => p[2])) > 0, 'its back is behind');
  assert.match(K.farbe, /^[0-9a-f]{6}$/);
  assert.ok(K.geraten > 0 && K.geraten < 0.6, 'so much of it nobody saw: ' + K.geraten);
  const nichts = await frage({ plan: 'Dazu kann ich leider nichts sagen.' });
  assert.ok(nichts.fehler && !nichts.L);
});
test('its name in the garden says its size and its colour, and the number of its plan', () => {
  const id = IDFORM.kurz({ art: 'bau', mass: [1.23, 0.89, 0.57], farbe: 'ece9ea', nr: 'ab12c' }),
    q = IDFORM.lies(id);
  assert.match(id, /^eigen-b/);
  assert.equal(q.art, 'bau');
  assert.equal(q.nr, 'ab12c');
  assert.equal(q.farbe, 'ece9ea');
  q.mass.forEach((v, e) => assert.ok(abs(v - [1.23, 0.89, 0.57][e]) < 0.02));
});
test('the plan told short is the same plan, and told again it is the same text', () => {
  for (const n of ['bank', 'brunnen', 'gartenhaus']) {
    const a = BAUPLAN.lies(lies(n)).plan,
      t = BAUPLAN.kurz(a),
      b = BAUPLAN.lies(t).plan;
    assert.equal(BAUPLAN.kurz(b), t, n);
    const [A, B] = [a, b].map(p => BAUFORM.baue(p));
    assert.equal(A.dreiecke, B.dreiecke, n);
    A.box.forEach((v, i) => assert.ok(abs(v - B.box[i]) < 2e-3, n));
  }
});
test('a garden takes the plans of its things along: kept with it, in the file, in the link', () => {
  const view = { turn: -30, tilt: 12 };
  assert.ok(ABLAGE.WICHTIG.includes('ideen-bau-v1'), 'what belongs to the garden');
  assert.equal(BAUMIT.leg('ab12c', { plan: lies('bank'), name: 'Meine Bank', view }), true);
  assert.equal(
    BAUMIT.leg('ab12c', { plan: lies('bank'), name: 'Meine Bank', view }),
    false,
    'the same once more changes nothing'
  );
  assert.equal(BAUMIT.leg('x', { plan: lies('bank') }), false, 'no number of a thing');
  assert.equal(BAUMIT.leg('zz99z', { plan: 'nichts' }), false, 'no plan');
  BAUMIT.leg('br55n', { plan: lies('brunnen'), name: 'Brunnen', view });
  const q = BAUMIT.von('ab12c');
  assert.equal(q.name, 'Meine Bank');
  assert.deepEqual(q.view, view);
  assert.ok(BAUPLAN.lies(q.plan).plan);
  assert.equal(BAUMIT.von('gibts'), null);
  // what is cleaned on the way in (ablage/teilen.js) is still the same plan
  const roh = JSON.parse(JSON.stringify(BAUMIT.L)),
    an = BAUMIT.rein(TEILEN.sauber(roh));
  assert.deepEqual(an, roh);
  // only what stands in one of the drafts stays
  assert.deepEqual(BAUMIT.raeum('{"items":[{"d":"eigen-b3f2h1lece9ea-ab12c"}]}'), ['br55n']);
  assert.ok(BAUMIT.von('ab12c') && !BAUMIT.von('br55n'));
});
test('a draft in a link and as a file (V75): the plans of the things it names go along, and nothing here changes under its number', () => {
  BAUMIT.leg('ab12c', { plan: lies('bank'), name: 'Meine Bank' });
  BAUMIT.leg('br55n', { plan: lies('brunnen'), name: 'Brunnen' });
  const G = BAUMIT.gib('[{"d":"eigen-b3f2h1lece9ea-ab12c"}]');
  assert.deepEqual(Object.keys(G), ['ab12c']);
  assert.equal(BAUMIT.gib('[{"d":"gartenbank"}]'), null);
  const her = JSON.parse(JSON.stringify({ ...G, br55n: { plan: lies('bank'), name: 'Etwas anderes' }, neu12: { plan: lies('bank'), name: 'Neu' } })); // prettier-ignore
  assert.equal(BAUMIT.nimm(her), 1);
  assert.equal(BAUMIT.von('br55n').name, 'Brunnen');
  assert.equal(BAUMIT.von('neu12').name, 'Neu');
  for (const v of ['x', 5, null, [], { ab12x: 'kein Plan' }]) assert.equal(BAUMIT.nimm(v), 0);
});
test('a plan from a stranger is bounded: nothing but parts, no more than so many, no text that does something', () => {
  const S = BAUMIT.rein({ ab12c: { plan: { parts: [{ is: 'box', size: [1e9, 1, 1], at: [0, 0, 0], böse: '<script>' }], mats: {}, name: 7 }, name: { toString: 1 }, view: { turn: 1e9, tilt: 'x' } }, '../x': {}, __proto__: { b: 1 } }); // prettier-ignore
  for (const q of Object.values(S)) {
    assert.ok(!/script/.test(JSON.stringify(q)));
    assert.ok(abs(q.view.turn) <= 180 && q.view.tilt === 0);
  }
  assert.ok(Object.keys(BAUMIT.rein(Object.fromEntries(Array.from({ length: 500 }, (_, i) => [String(10000 + i), { plan: lies('bank') }])))).length <= 60); // prettier-ignore
  for (const v of [null, 5, 'x', [], [1]]) assert.deepEqual(BAUMIT.rein(v), {});
});

// ---------------- laid over its photograph ----------------
// (a table with a dark top on light legs, two thirds as deep as broad: seen from any side one knows which way it stands)
const tisch = (b, t, mehr = {}) => ({ name: 'Tisch', size: [b, 0.8, t], mats: { platte: { kind: 'paint', color: '#4a5a66' }, bein: { kind: 'paint', color: '#d8d2c4' } }, parts: [{ is: 'box', at: [0, 0.76, 0], size: [b, 0.08, t], mat: 'platte' }, ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ is: 'box', at: [x * (b / 2 - 0.06), 0.36, z * (t / 2 - 0.06)], size: [0.1, 0.72, 0.1], mat: 'bein' })), { is: 'box', at: [0, 0.6, t / 2 - 0.05], size: [b, 0.22, 0.04], mat: 'platte' }], ...mehr }), // prettier-ignore
  BILD = { breit: 900, hoch: 700 },
  LAGE = { turn: 24, tilt: 14, f: 1.2, s: 0.34, u: 0.06, v: -0.03 };
// a photograph of it: what it covers, and in which colours
function foto(P, lage, toene) {
  const E = BAUFORM.baue(P, { schatten: false }),
    B = BAUPASST.bild(E, lage, BILD, 450);
  let [x0, y0, x1, y1] = [B.b, B.h, 0, 0];
  B.nr.forEach((v, i) => {
    if (v < 0) return;
    const [x, y] = [i % B.b, (i / B.b) | 0];
    ((x0 = min(x0, x)), (x1 = max(x1, x + 1)), (y0 = min(y0, y)), (y1 = max(y1, y + 1)));
  });
  const M = { b: x1 - x0, h: y1 - y0, a: new Uint8Array((x1 - x0) * (y1 - y0)), x0: x0 / B.b, y0: y0 / B.h, x1: x1 / B.b, y1: y1 / B.h }, // prettier-ignore
    px = new Uint8ClampedArray(M.b * M.h * 4);
  for (let j = 0; j < M.h; j++)
    for (let i = 0; i < M.b; i++) {
      const v = B.nr[(j + y0) * B.b + i + x0],
        o = j * M.b + i;
      M.a[o] = v < 0 ? 0 : 255;
      px.set(v < 0 ? [70, 110, 50, 255] : [...toene[E.L[v].mat], 255], o * 4);
    }
  return { ...BILD, M, px };
}
const TON = { platte: [88, 96, 116], bein: [206, 190, 158] };
test('a camera puts the thing where the picture has it, as tall as there', () => {
  const H = BAUPASST.haufen(BAUFORM.baue(plan(tisch(1.5, 1).parts, { mats: tisch(1.5, 1).mats }), { schatten: false }));
  for (const q of [LAGE, { ...LAGE, turn: -70, tilt: 0, u: -0.3, v: 0.2 }, { ...LAGE, turn: 160, tilt: 40 }]) {
    const [x, y] = BAUPASST.wirf({ P: new Float32Array(3), Q: new Float32Array(3) }, q);
    nah(x, q.u, 1e-5, 'u');
    nah(y, q.v, 1e-5, 'v');
    // (upright: nothing leans to the side)
    const K = BAUPASST.kamera(q);
    nah(K.rechts[1], 0, 1e-9, 'level');
    nah(
      K.vor.reduce((s, v, i) => s + v * K.rechts[i], 0),
      0,
      1e-9,
      'at right angles'
    );
  }
  const Q = BAUPASST.wirf(H, { ...LAGE, turn: 0, tilt: 0, u: 0, v: 0 });
  let [o, u] = [9, -9];
  for (let i = 1; i < Q.length; i += 3) ((o = min(o, Q[i])), (u = max(u, Q[i])));
  nah(u - o, LAGE.s, 0.08, 'its height');
  // (the piece of the picture it takes has all of it in it, and little else)
  const U = BAUPASST.umfang([1.5, 0.8, 1], LAGE),
    G = BAUPASST.wirf(H, LAGE);
  let w = [9, 9, -9, -9];
  for (let i = 0; i < G.length; i += 3) w = [min(w[0], G[i]), min(w[1], G[i + 1]), max(w[2], G[i]), max(w[3], G[i + 1])]; // prettier-ignore
  w.forEach((v, i) => nah(v, U[i], 0.012, 'side ' + i));
});
test('laid over its photograph a thing gets the measures it has there, whatever the plan says', () => {
  const wahr = BAUPLAN.lies(tisch(1.5, 1)).plan,
    F = foto(wahr, LAGE, TON);
  for (const [b, t, turn, tilt] of [
    [1.5, 1, 24, 14],
    [1.15, 1, 12, 20],
    [1.9, 1.3, 38, 8],
    [1.5, 1, -24, 14], // (left and right mixed up)
  ]) {
    const P = BAUPLAN.lies(tisch(b, t)).plan,
      t0 = performance.now(),
      q = BAUPASST.passe(BAUFORM.baue(P, { ziel: 4000, schatten: false }), F.M, { turn, tilt }, F),
      wie = `${b} × ${t}: ${JSON.stringify(q)}`;
    // (from eight starts it covers 0.885 … 0.946, 0.911 on average: where it starts decides about the last hundredths)
    assert.ok(q.deckt > 0.88, 'covers it, ' + wie);
    nah((b * q.sx) / 0.8, 1.5 / 0.8, 0.16, 'broad, ' + wie);
    nah((t * q.sz) / 0.8, 1 / 0.8, 0.22, 'deep, ' + wie);
    nah(q.turn, LAGE.turn, 7, 'from where, ' + wie);
    assert.ok(performance.now() - t0 < 6000);
  }
});
test('measures taken from the photograph stay with the plan', () => {
  const P = BAUPLAN.lies(tisch(1.5, 1, { fit: [1.2, 1, 0.8] })).plan;
  assert.deepEqual(P.fit, [1.2, 1, 0.8]);
  assert.deepEqual(BAUPLAN.lies(BAUPLAN.kurz(P)).plan.fit, [1.2, 1, 0.8]);
  const [A, B] = [BAUFORM.baue(BAUPLAN.lies(tisch(1.5, 1)).plan), BAUFORM.baue(P)];
  [1.2, 1, 0.8].forEach((f, e) => nah(B.box[e + 3] - B.box[e], (A.box[e + 3] - A.box[e]) * f, 2e-3, 'axis ' + e));
  // (normals stay normals, and bodies stay closed)
  for (const t of B.L) for (let i = 0; i < t.nor.length; i += 3) nah(hypot(t.nor[i], t.nor[i + 1], t.nor[i + 2]), 1, 1e-3, 'normal'); // prettier-ignore
  assert.equal(koerper(B).offen, 0);
  assert.equal(BAUPLAN.lies(tisch(1.5, 1, { fit: [1, 1, 1] })).plan.fit, undefined);
  assert.deepEqual(BAUPLAN.lies(tisch(1.5, 1, { fit: [9, 'x', 0.01] })).plan.fit, [2, 1, 0.5]);
});
test('which colour it is the photograph knows, how light the day was it does not', () => {
  const E = BAUFORM.baue(BAUPLAN.lies(tisch(1.5, 1)).plan, { schatten: false }),
    mats = BAUPLAN.lies(tisch(1.5, 1)).plan.mats,
    rgb = f => [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16)),
    nehme = toene => {
      const F = foto(BAUPLAN.lies(tisch(1.5, 1)).plan, LAGE, toene);
      return BAUPASST.farben(E, LAGE, F.M, mats, F);
    },
    // the top is a red one, the plan took it for grey
    rot = rgb(nehme({ ...TON, platte: [120, 62, 58] }).platte);
  assert.ok(rot[0] > rot[1] + 12 && rot[0] > rot[2] + 8, 'redder: ' + rot);
  // the same picture on a dark day: the same colours
  const hell = nehme(TON),
    dunkel = nehme(Object.fromEntries(Object.entries(TON).map(([k, f]) => [k, f.map(v => v * 0.6)])));
  for (const k of ['platte', 'bein']) rgb(hell[k]).forEach((v, i) => nah(v, rgb(dunkel[k])[i], 9, k));
});
test('a part that lies only roughly where it belongs keeps its colour: what stands beside it is not its own', () => {
  // in the picture a small orange cushion lies on dark wicker; the plan has it much broader, and most of what it covers there is the wicker
  const mats = { platte: { kind: 'wicker', color: '#2e2a24' }, kissen: { kind: 'cloth', color: '#f08a4b' } },
    liege = b => BAUPLAN.lies({ name: 'Liege', size: [1.5, 1.1, 1], mats, parts: [{ is: 'box', at: [0, 0.2, 0], size: [1.5, 0.4, 1], mat: 'platte' }, { is: 'box', at: [0, 0.7, -0.45], size: [1.5, 0.8, 0.1], mat: 'platte' }, { is: 'box', at: [0, 0.43, 0], size: [b, 0.06, 0.9], mat: 'kissen' }] }).plan, // prettier-ignore
    F = foto(liege(0.4), LAGE, { platte: [68, 65, 56], kissen: [250, 150, 96] }),
    { kissen = 'f08a4b' } = BAUPASST.farben(
      BAUFORM.baue(liege(1.3), { schatten: false }),
      LAGE,
      F.M,
      liege(1.3).mats,
      F
    ),
    [r, g, b] = [0, 2, 4].map(i => parseInt(kissen.slice(i, i + 2), 16));
  assert.ok(r > 200 && r > 1.5 * g && g > 1.3 * b, 'still orange: ' + kissen);
});
test('asked with a picture, the program beside the page lays the thing over it and says so', async () => {
  const F = foto(BAUPLAN.lies(tisch(1.5, 1)).plan, LAGE, TON),
    P = JSON.stringify({ ...tisch(1.5, 1), view: { turn: 12, tilt: 20 } }),
    K = await frage({ plan: P, foto: F });
  assert.ok(K.passt.deckt > 0.9, JSON.stringify(K.passt));
  nah(K.plan.view.turn, LAGE.turn, 7, 'seen from there');
  // (the text that is kept says the same)
  nah(BAUPLAN.lies(K.text).plan.view.turn, K.plan.view.turn, 1, 'kept');
  // what was cut out is something else altogether: nothing of it is taken over
  const stab = { ...F, M: { ...F.M, a: F.M.a.map((_, i) => (i % F.M.b < 4 ? 255 : 0)) } },
    anders = await frage({ plan: P, foto: stab });
  assert.equal(anders.passt, null);
  nah(anders.mass[0] / anders.mass[1], 1.5 / 0.8, 0.02, 'as the plan says');
});
// (a hut, and a bush that hangs over its right side: what was cut out ends where the leaves begin)
const huette = { name: 'Hütte', size: [2.4, 2.6, 2], mats: { platte: { kind: 'wood', color: '#a8643c' }, bein: { kind: 'felt', color: '#55585c' } }, parts: [{ is: 'box', at: [0, 1.1, 0], size: [2.2, 2.2, 1.8], mat: 'platte' }, { is: 'box', at: [0, 2.4, 0], size: [2.4, 0.4, 2], mat: 'bein' }] }; // prettier-ignore
function halb(F, wie) {
  const { b, h, a, x0, x1, ...rest } = F.M,
    n = Math.round(b * wie),
    teil = (L, k, Art) => Art.from({ length: n * h * k }, (_, i) => L[((i / (n * k)) | 0) * b * k + (i % (n * k))]);
  return { ...F, M: { ...rest, b: n, h, a: teil(a, 1, Uint8Array), x0, x1: x0 + ((x1 - x0) * n) / b }, px: teil(F.px, 4, Uint8ClampedArray) }; // prettier-ignore
}
test('a bush hangs over half of a hut: it stays as broad and as brown as the one says who saw the whole photograph', async () => {
  const F = foto(BAUPLAN.lies(huette).plan, { ...LAGE, turn: 9, tilt: 6 }, { platte: [158, 126, 66], bein: [84, 88, 94] }), // prettier-ignore
    P = JSON.stringify({ ...huette, view: { turn: 8, tilt: 6 } }),
    K = await frage({ plan: P, foto: halb(F, 0.62) });
  nah(K.mass[0] / K.mass[1], 2.4 / 2.6, 0.05, 'broad, ' + JSON.stringify(K.passt));
  nah(K.mass[2] / K.mass[1], 2 / 2.6, 0.05, 'deep');
  assert.equal(K.plan.mats.platte.color, 'a8643c');
  // (all of it was cut out: then the photograph knows its colour)
  assert.notEqual((await frage({ plan: P, foto: F })).plan.mats.platte.color, 'a8643c');
});
test('left and right mixed up: a whole outline says so, a piece of one does not', async () => {
  const P = turn => JSON.stringify({ ...huette, view: { turn, tilt: 8 } }),
    F = turn => foto(BAUPLAN.lies(huette).plan, { ...LAGE, turn, tilt: 8 }, TON),
    ganz = await frage({ plan: P(30), foto: F(-34) }),
    stueck = await frage({ plan: P(24), foto: halb(F(28), 0.4) });
  nah(ganz.plan.view.turn, -34, 8, 'the other side, ' + JSON.stringify(ganz.passt));
  nah(stueck.plan.view.turn, 24, 20, 'as the plan says, ' + JSON.stringify(stueck.passt));
});
test('whoever saw that only a part was cut out says so: then the whole thing is not pressed into it', async () => {
  const F = foto(BAUPLAN.lies(tisch(1.5, 1)).plan, LAGE, TON),
    P = { ...tisch(1.4, 1), view: { turn: 12, tilt: 20 } },
    [ganz, teil] = [await frage({ plan: JSON.stringify(P), foto: F }), await frage({ plan: JSON.stringify({ ...P, cut: 'part' }), foto: F })]; // prettier-ignore
  assert.ok(ganz.passt && !ganz.plan.cut);
  assert.equal(teil.passt, null);
  assert.equal(teil.plan.cut, 'part');
  assert.equal(teil.plan.mats.platte.color, '4a5a66');
  nah(teil.mass[0] / teil.mass[1], 1.4 / 0.8, 0.02, 'as the plan says');
  // (and it is still known when the thing comes back; any other word means nothing)
  assert.equal(BAUPLAN.lies(teil.text).plan.cut, 'part');
  assert.equal(BAUPLAN.lies({ ...P, cut: 'whole' }).plan.cut, undefined);
});
test('a cut that took half of a thing turns it nowhere: the plan is right as it is', async () => {
  // a broad bench hanging in a high frame; the finger met the bench only
  const mats = { platte: { kind: 'paint', color: '#4a5a66' }, bein: { kind: 'paint', color: '#d8d2c4' } },
    bank = [
      { is: 'box', at: [0, 0.46, 0], size: [1.7, 0.1, 0.55], mat: 'platte' },
      { is: 'box', at: [0, 0.8, -0.3], size: [1.7, 0.6, 0.1], rot: [-12, 0, 0], mat: 'platte' },
    ],
    rahmen = [
      { is: 'bar', from: [1.05, 0, 0.7], to: [1, 1.9, 0], thick: 0.06, mat: 'bein', mirror: 'xz' },
      { is: 'bar', from: [-1, 1.9, 0], to: [1, 1.9, 0], thick: 0.06, mat: 'bein' },
      { is: 'box', at: [0, 2, 0], size: [2.2, 0.04, 1.3], mat: 'bein' },
    ],
    view = { turn: -35, tilt: 12 },
    alles = { name: 'Schaukel', size: [2.2, 2, 1.4], view, mats, parts: [...bank, ...rahmen] },
    lage = { turn: -33, tilt: 11, f: 1.2, s: 0.5, u: 0, v: 0 },
    F = foto(BAUPLAN.lies(alles).plan, lage, TON),
    halb = foto(BAUPLAN.lies({ ...alles, parts: bank }).plan, { ...lage, s: 0.17, v: 0.04 }, TON),
    [ganz, nur] = [await frage({ plan: JSON.stringify(alles), foto: F }), await frage({ plan: JSON.stringify(alles), foto: halb })]; // prettier-ignore
  assert.ok(ganz.passt && ganz.passt.deckt > 0.8, 'all of it: laid over it, ' + JSON.stringify(ganz.passt));
  assert.equal(nur.passt, null, JSON.stringify(nur.passt));
  assert.deepEqual(nur.plan.view, view);
  assert.equal(nur.plan.fit, undefined);
});
test('timber: no slat and no post wears the dark joints of the photographed boards, and round a bend the grain goes on', () => {
  const T = [
      { is: 'box', at: [0, 0.5, 0], size: [0.06, 0.02, 0.5], repeat: { n: 9, step: [0.07, 0, 0] } },
      { is: 'box', at: [0, 0.8, 0], size: [1.2, 0.14, 0.03], round: 0.01 },
      { is: 'bar', from: [0, 0, 0], to: [0, 1, 0], thick: [0.09, 0.07] },
      { is: 'bar', from: [1, 0, 0], to: [1, 1, 0], thick: 0.06, round: true },
      { is: 'plate', plane: 'side', at: 2, thick: 0.05, outline: [[0, 0], [0.05, 0], [0.05, 0.4], [-0.05, 0.9], [-0.1, 0.9], [0, 0.4]] }, // prettier-ignore
    ],
    E = baue(T, { mats: { m: { kind: 'wood', color: '#b08a60' } } }),
    { pos, uv, idx } = E.L[0];
  // (the nine boards of the picture, one metre of it)
  const brett = u => BAUFORM.BRETT.findIndex(([x, b]) => u > x - 0.001 && u < x + b + 0.001);
  let n = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const B = [0, 1, 2].map(e => brett(uv[idx[t + e] * 2]));
    assert.ok(
      B[0] >= 0 && B[1] === B[0] && B[2] === B[0],
      'within one board: ' + [0, 1, 2].map(e => uv[idx[t + e] * 2])
    );
    n++;
  }
  assert.ok(n > 300);
  // the back edge of the bent post: one board from the ground to its top
  const hinten = new Set();
  for (let i = 0; i < pos.length / 3; i++) if (abs(pos[i * 3] - 2) < 0.026 && abs(pos[i * 3 + 2] + (pos[i * 3 + 1] > 0.4 ? (pos[i * 3 + 1] - 0.4) * 0.2 : 0)) < 0.004 && pos[i * 3 + 1] > 0.02 && pos[i * 3 + 1] < 0.88) hinten.add(brett(uv[i * 2])); // prettier-ignore
  assert.ok(hinten.size <= 3, 'its edge and the two faces beside it: ' + [...hinten]);
  // a broad wall keeps them: there they are the joints between its boards
  const W = baue([{ is: 'box', at: [0, 1, 0], size: [2, 2, 0.05] }], {
    mats: { m: { kind: 'wood', color: '#b08a60' } },
  }).L[0].uv;
  assert.ok(max(...W.filter((_, i) => i % 2 === 0)) - min(...W.filter((_, i) => i % 2 === 0)) > 1.9);
});

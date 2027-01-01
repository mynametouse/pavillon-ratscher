// What one does with a thing out of a picture (src/grund/ideen/bau_orte.js, bau_tun.js, bau_haus.js; Falko, 1.1.2027, F23): where one sits on it, what shines and burns, and a building one walks
// into: its door is found, what is behind it is cut open, the leaf hangs on its hinge, a house that was drawn as one block gets an inside.
//      node --test viz3/test/unit/planer_nutzen.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BAUFORM } from '../../src/grund/ideen/bau_form.js';
import { BAUHAUS } from '../../src/grund/ideen/bau_haus.js';
import { BAUMUSTER } from '../../src/grund/ideen/bau_muster.js';
import { BAUORTE } from '../../src/grund/ideen/bau_orte.js';
import { BAUPLAN } from '../../src/grund/ideen/bau_plan.js';
import { BAUTUN } from '../../src/grund/ideen/bau_tun.js';

const lies = q => BAUPLAN.lies(q).plan,
  BUCH = JSON.parse(fs.readFileSync(new URL('../../planer/blick/muster.json', import.meta.url), 'utf8')),
  muster = id => (m => lies(BAUMUSTER.plan(m, BAUMUSTER.vorgabe(m))))(BUCH.find(m => m.id === id)),
  nah = (a, b, d, was) => assert.ok(Math.abs(a - b) <= d, `${was || ''} ${a}, not ${b}`);
// everything that is known of a thing: { plan, K, R, H, orte }
function kennt(plan) {
  const K = BAUORTE.koerper(plan),
    R = BAUORTE.raster(K),
    H = BAUHAUS.sieh(plan, K, R);
  return { plan, K, R, H, orte: BAUORTE.tut(plan, K, R, H) };
}
// somebody walks through a garden in which nothing stands but this thing (its own frame): from a to b, straight on, with those of its doors open → where he gets to      (as game/walkable.js does it:
// so broad, from a quarter of a metre over his feet to his head, 42 cm up at most)
function geht(g, [ax, ay], [bx, by], offen = []) {
  let [x, y, h] = [ax, ay, 0];
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.02),
    boden = (x, y, h) => Math.max(0, ...g.boeden.filter(f => x >= f[0] && x <= f[1] && y >= f[2] && y <= f[3] && f[4] <= h + 0.42).map(f => f[4])), // prettier-ignore
    tuer = t => {
      const w = (t.dreh * Math.PI) / 180,
        [px, py] = [x - t.x, y - t.y],
        a = px * Math.cos(w) + py * Math.sin(w),
        q = -px * Math.sin(w) + py * Math.cos(w);
      return Math.hypot(a - Math.max(0, Math.min(t.w, a)), q - Math.max(-0.03, Math.min(0.03, q))) < 0.21;
    };
  for (let i = 1; i <= n; i++) {
    const [vx, vy] = [x, y];
    [x, y] = [ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n];
    const neu = boden(x, y, h),
      zu = g.fest.some(f => f[4] > neu + 0.25 && Math.hypot(x - Math.max(f[0], Math.min(f[1], x)), y - Math.max(f[2], Math.min(f[3], y))) < 0.21) || g.tueren.some(t => !offen.includes(t.key) && tuer(t)); // prettier-ignore
    if (zu) return { x: vx, y: vy, h, da: false };
    h = neu;
  }
  return { x, y, h, da: true };
}

const mitte = t => [
    t.x + (Math.cos((t.dreh * Math.PI) / 180) * t.w) / 2,
    t.y + (Math.sin((t.dreh * Math.PI) / 180) * t.w) / 2,
  ],
  // (straight out of a door, as it opens)
  aus = t => (w => [-Math.sin(w) * t.sign, Math.cos(w) * t.sign])((t.dreh * Math.PI) / 180),
  weiter = ([x, y], [a, b], l) => [x + a * l, y + b * l];
// in front of a door, through it when it is open, and no step further while it is closed
function durch(g, t, name, innen = 0.55) {
  const m = mitte(t),
    vor = weiter(m, aus(t), 1),
    rein = weiter(m, aus(t), -innen),
    zu = geht(g, vor, rein),
    auf = geht(g, vor, rein, [t.key]);
  assert.ok(!zu.da, `${name} ${t.key}: closed, and one walks through it`);
  assert.ok(auf.da, `${name} ${t.key}: open, and one gets only to ${[auf.x, auf.y].map(v => v.toFixed(2))} of ${rein.map(v => v.toFixed(2))}`); // prettier-ignore
  return auf;
}

test('one sits where a seat is: on a bench, on chairs that look to their table, and never on a planter', () => {
  const N = (id, was) => BAUTUN.nutzen(kennt(muster(id)).orte, was).nutzen,
    bank = N('bank', 'bank');
  assert.ok(bank.length >= 2 && bank.every(u => u.art === 'sitzen' && u.yaw === 0 && u.eye > 1 && u.eye < 1.45), JSON.stringify(bank)); // prettier-ignore
  assert.ok(Math.abs(bank[0].at[0] - bank[1].at[0]) > 0.45, 'side by side');
  // (each of them looks where the table is: in the middle of the group)
  const tisch = N('sitzgruppe', 'esstisch');
  assert.ok(tisch.length >= 2, 'chairs round a table');
  for (const u of tisch) {
    const w = (u.yaw * Math.PI) / 180;
    assert.ok(-u.at[0] * Math.sin(w) - u.at[1] * Math.cos(w) < 0 === (u.at[0] * Math.sin(w) + u.at[1] * Math.cos(w) > 0)); // prettier-ignore
  }
  for (const [id, was] of [
    ['hochbeet', 'hochbeet'],
    ['pflanzkasten', 'blumenkasten'],
    ['tisch-holz', 'esstisch'],
    ['topf-rund', 'kuebel'],
  ])
    // prettier-ignore
    assert.deepEqual(N(id, was).filter(u => u.art !== 'licht'), [], id);
});

test('a bench in a corner looks away from the wall behind it, and is as high as it is over the floor it stands on', () => {
  const L = BAUTUN.nutzen(kennt(muster('kubus-sauna')).orte, 'sauna').nutzen.filter(u => u.art === 'sitzen');
  assert.ok(L.length >= 3 && L.every(u => u.yaw === 0), JSON.stringify(L));
  // (a real answer: a wagon whose floor is 80 cm over the ground)
  const w = lies(fs.readFileSync(new URL('../../extra/planer-ideen-ki/antworten/schaeferwagen.json', import.meta.url), 'utf8')), // prettier-ignore
    S = BAUTUN.nutzen(kennt(w).orte, 'wagen').nutzen.filter(u => u.art === 'sitzen');
  assert.ok(S.length && S.every(u => u.eye > 1.9 && u.eye < 2.3), JSON.stringify(S));
});

test('into every house of the pattern book one gets through its door, and through no wall', () => {
  const HAUS = ['gewaechshaus', 'haus-giebel', 'haus-pult', 'haus-traufe', 'kubus-buero', 'kubus-sauna', 'kubus-zimmer', 'fasssauna', 'schuppen-pult', 'wagen']; // prettier-ignore
  for (const id of HAUS) {
    const { H, orte } = kennt(muster(id)),
      g = BAUTUN.gang(orte);
    assert.ok(g && g.tueren.length, id + ' has a door');
    assert.ok(orte.gang.innen > 0.6, `${id}: ${orte.gang.innen} m² inside`);
    for (const t of g.tueren) {
      const da = durch(g, t, id, 0.45);
      nah(da.h, H.boden, 0.05, id + ' one stands on its floor');
    }
    // (from behind and from the sides, straight to the middle: nobody gets in)
    const [w, , d] = orte.mass;
    for (const von of [
      [0, -d / 2 - 0.8],
      [w / 2 + 0.8, 0],
      [-w / 2 - 0.8, 0],
    ]) {
      // prettier-ignore
      if (g.tueren.some(t => Math.hypot(...mitte(t).map((v, e) => v - (von[e] * 0.5))) < 0.9)) continue; // prettier-ignore
      assert.ok(!geht(g, von, [0, 0]).da, `${id}: through the wall from ${von}`);
    }
  }
});

// a hut of walls with a door in its front as the plan for the planner itself is asked for (id_auftrag.js MEHR), and the same as a chat may write it: one block with things stuck on it
const WAND = { kind: 'wood', color: '#9c7a54', pattern: 'boards' },
  MATS = { wand: WAND, tuer: { kind: 'wood', color: '#6a4a30' }, glas: { kind: 'glass', color: '#cfdcd4' }, dach: { kind: 'felt', color: '#444' }, eisen: { kind: 'metal', color: '#222' } }, // prettier-ignore
  DACH = { is: 'box', at: [0, 2.35, 0], size: [3.4, 0.1, 2.9], mat: 'dach' },
  HUETTE = {
    name: 'Hütte',
    made: 'built',
    use: [{ do: 'door', group: 'blatt', hinge: [0.4, 1.2], open: -90 }, { do: 'sit', at: [0, 0.55, -0.9], turn: 0, wide: 1.2 }], // prettier-ignore
    mats: MATS,
    groups: { blatt: [{ is: 'box', at: [0, 1.06, 1.2], size: [0.8, 1.92, 0.04], mat: 'tuer' }, { is: 'ball', at: [-0.33, 1.1, 1.25], size: 0.05, mat: 'eisen' }] }, // prettier-ignore
    parts: [
      { is: 'box', at: [0, 0.05, 0], size: [3, 0.1, 2.5], mat: 'wand' },
      { is: 'plate', plane: 'front', at: 1.2, thick: 0.06, mat: 'wand', outline: [[-1.5, 0.1], [1.5, 0.1], [1.5, 2.3], [-1.5, 2.3]], holes: [[[-0.41, 0.1], [0.41, 0.1], [0.41, 2.03], [-0.41, 2.03]]] }, // prettier-ignore
      { is: 'box', at: [0, 1.2, -1.2], size: [3, 2.2, 0.06], mat: 'wand' },
      { is: 'box', at: [-1.47, 1.2, 0], size: [0.06, 2.2, 2.4], mat: 'wand', mirror: 'x' },
      { is: 'group', use: 'blatt' },
      { is: 'box', at: [0, 0.5, -0.9], size: [1.4, 0.1, 0.4], mat: 'wand' },
      DACH,
    ],
  },
  KLOTZ = {
    name: 'Gartenhaus',
    mats: MATS,
    parts: [
      { is: 'box', at: [0, 1.15, 0], size: [3, 2.3, 2.5], mat: 'wand' },
      DACH,
      { is: 'box', at: [-0.5, 1, 1.265], size: [0.84, 1.96, 0.03], mat: 'tuer' },
      { is: 'ball', at: [-0.16, 1.05, 1.31], size: 0.05, mat: 'eisen' },
      { is: 'box', at: [0.8, 1.35, 1.255], size: [0.8, 0.7, 0.012], mat: 'glas' },
    ],
  };
// what lies in an opening of a built body: the middles of all triangles that are no leaf
const drin = (E, s, rand = 0.02) =>
  E.L.filter(t => !t.teil).flatMap(t => {
    const L = [];
    for (let i = 0; i < t.idx.length; i += 3) {
      const [x, y, z] = [0, 1, 2].map(e => [0, 1, 2].reduce((n, k) => n + t.pos[t.idx[i + k] * 3 + e], 0) / 3),
        a = (x - s.c[0]) * s.u[0] + (z - s.c[1]) * s.u[1],
        o = (x - s.c[0]) * s.n[0] + (z - s.c[1]) * s.n[1];
      if (Math.abs(a) < s.b / 2 - rand && y > s.y0 + rand && y < s.y1 - rand && o > s.n0 && o < s.n1)
        L.push([t.mat, a, y, o]);
    }
    return L;
  });
function gebaut({ plan, H }) {
  const E = BAUFORM.baue(plan, { trenne: H.trenne }),
    mats = BAUHAUS.mach(plan, E, H);
  for (const t of E.L) {
    const n = t.pos.length / 3;
    // (they are sent from the worker to the page: bare lists are not)
    assert.ok([t.pos, t.nor, t.uv, t.far].every(a => a instanceof Float32Array) && t.idx instanceof Uint32Array, t.mat);
    assert.ok(t.nor.length === n * 3 && t.uv.length === n * 2 && t.far.length === n * 3, t.mat);
    assert.ok([...t.pos, ...t.nor, ...t.uv, ...t.far].every(Number.isFinite) && t.idx.every(i => i < n), t.mat);
  }
  return { E, mats };
}

test('the plan says which its door is: it hangs where the plan hangs it, and its bench is sat on', () => {
  const k = kennt(lies(HUETTE)),
    g = BAUTUN.gang(k.orte),
    [t] = g.tueren;
  assert.equal(g.tueren.length, 1);
  // (the hinge is at the plan's x = 0.4: the thing's own x runs the other way; its front is at the thing's +y)
  nah(t.x, -0.4, 0.02, 'the hinge');
  nah(t.y, 1.22, 0.04);
  nah(t.w, 0.8, 0.01);
  nah(t.z0, 0.1, 0.01);
  nah(t.z1, 2.02, 0.01);
  nah(aus(t)[1], 1, 0.001, 'it opens to the outside');
  nah(durch(g, t, 'Hütte', 1).h, 0.1, 0.02, 'its floor');
  // (… and inwards, when the plan turns it the other way round)
  const innen = BAUTUN.gang(kennt(lies({ ...HUETTE, use: [{ do: 'door', group: 'blatt', hinge: [0.4, 1.2], open: 90 }] })).orte).tueren[0]; // prettier-ignore
  nah(aus(innen)[1], -1, 0.001, 'it opens to the inside');
  // (… or it slides along the wall)
  const s = BAUTUN.gang(kennt(lies({ ...HUETTE, use: [{ do: 'door', group: 'blatt', slide: [0.8, 0] }] })).orte)
      .tueren[0],
    w = (s.dreh * Math.PI) / 180;
  nah(Math.cos(w) * s.schiebt, -0.8, 0.01, 'to the plan’s right, the thing’s left');
  const sitz = BAUTUN.nutzen(k.orte, 'gartenhaus').nutzen;
  assert.ok(sitz.length === 2 && sitz.every(u => u.art === 'sitzen' && u.yaw === 0 && u.at[1] < -0.7), JSON.stringify(sitz)); // prettier-ignore
  // its leaf is a body of its own, and its handle with it
  const { E } = gebaut(k);
  assert.deepEqual(E.L.filter(t => t.teil).map(t => [t.mat, t.teil]).sort(), [['eisen', 'b0'], ['tuer', 'b0']]); // prettier-ignore
});

test('a house that was drawn as one block: its door and its window are cut, and inside it has a floor, walls and a ceiling', () => {
  const k = kennt(lies(KLOTZ)),
    g = BAUTUN.gang(k.orte),
    [t] = g.tueren;
  assert.equal(g.tueren.length, 1);
  durch(g, t, 'Klotz', 1.2);
  nah(k.orte.gang.innen, 5.6, 0.8, 'square metres to stand on');
  // (its handle is on the right for somebody outside: it hangs on the left)
  assert.ok(t.x > mitte(t)[0] && aus(t)[1] > 0.99, JSON.stringify(t));
  const { E, mats } = gebaut(k);
  assert.deepEqual(k.H.schnitte.map(s => [!!s.tuer, +s.b.toFixed(2)]), [[true, 0.84], [false, 0.78]]); // prettier-ignore
  for (const s of k.H.schnitte) assert.deepEqual(drin(E, s).filter(q => q[0] !== 'glas'), [], 'nothing of the wall is left in it'); // prettier-ignore
  for (const m of ['·innen', '·boden']) {
    assert.ok(mats[m], m);
    const q = E.L.find(t => t.mat === m);
    assert.ok(q && q.idx.length, m);
    // (all of it lies within the house)
    for (let i = 0; i < q.pos.length; i += 3) assert.ok(Math.abs(q.pos[i]) < 1.5 && Math.abs(q.pos[i + 2]) < 1.25 && q.pos[i + 1] < 2.3); // prettier-ignore
  }
  // one sees its boards from the inside: they look to the middle
  const q = E.L.find(t => t.mat === '·innen');
  let [hin, weg] = [0, 0];
  for (let i = 0; i < q.idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(e => q.pos[q.idx[i + k] * 3 + e])),
      u = b.map((v, e) => v - a[e]),
      v = c.map((w, e) => w - a[e]),
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      m = [0 - a[0], 1.1 - a[1], 0 - a[2]];
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0) hin++;
    else weg++;
  }
  assert.ok(hin > 20 && !weg, `${hin} look in, ${weg} look out`);
});

test('under a roof without walls one walks as it is: an arch, a pergola, a pavilion, a parasol', () => {
  for (const [id, a, b] of [
    ['bogen-holz', [0, 1.5], [0, -1.5]],
    ['bogen-metall', [0, 1.5], [0, -1.5]],
    ['pergola', [0, 2.5], [0, -2.5]],
    ['pavillon-dach', [0, 2.8], [0, 0]],
    ['pavillon-stoff', [0, 2.8], [0, -2.8]],
    ['schirm', [0.8, 2], [0.8, -2]],
  ]) {
    const g = BAUTUN.gang(kennt(muster(id)).orte);
    assert.ok(g && !g.tueren.length, id);
    const q = geht(g, a, b);
    assert.ok(q.da, `${id}: one gets only to ${q.x.toFixed(2)} / ${q.y.toFixed(2)}`);
  }
  // (and a post is a post)
  const g = BAUTUN.gang(kennt(muster('pergola')).orte);
  assert.ok(!geht(g, [-3, -1.3], [3, -1.3]).da || !geht(g, [-3, 1.3], [3, 1.3]).da, 'through the posts of the pergola');
});

test('every house and every gate of the book is cut and sent as it has to be', () => {
  for (const m of BUCH) {
    const k = kennt(muster(m.id));
    if (!k.H || !k.H.T.length) continue;
    const { E } = gebaut(k);
    for (const t of k.H.T)
      assert.ok(
        E.L.some(q => q.teil === t.teil && q.idx.length),
        `${m.id}: the leaf ${t.teil}`
      );
    for (const s of k.H.schnitte)
      assert.deepEqual(
        drin(E, s).filter(q => q[0] !== 'glas' && q[0] !== 'pane'),
        [],
        m.id
      );
  }
});

test('a gate opens, a panel of a fence does not; over a bridge one walks on its boards', () => {
  for (const [id, n] of [
    ['tor-holz', 1],
    ['tor-eisen', 1],
    ['tor-feld', 1],
    ['tor-einfahrt', 2],
  ]) {
    // prettier-ignore
    const k = kennt(muster(id)),
      g = BAUTUN.gang(k.orte, 'gartentor');
    assert.equal(g.tueren.length, n, id);
    for (const t of g.tueren) durch(g, t, id, 0.8);
    assert.equal(g.tueren[0].name, 'Tor');
    assert.equal(BAUTUN.gang(k.orte, 'holzzaun'), null, 'whoever calls it a fence has a fence');
    // all that hangs between the posts is its leaf
    const { E } = gebaut(k),
      B = E.L.filter(t => t.teil);
    assert.equal(new Set(B.map(t => t.teil)).size, n, id);
    for (const s of k.H.schnitte) assert.deepEqual(drin(E, s), [], id);
  }
  assert.ok(!kennt(muster('zaun-latten')).orte.gang, 'a fence');
  const b = BAUTUN.gang(kennt(muster('bruecke')).orte, 'bruecke');
  assert.ok(b && !b.tueren.length);
  const o = geht(b, [2, 0], [0, 0]),
    d = geht(b, [2, 0], [-2, 0]);
  assert.ok(o.da && o.h > 0.35 && o.h < 0.5, 'on its middle one stands high: ' + o.h);
  assert.ok(d.da && d.h === 0, `and comes down again at ${d.x.toFixed(2)}`);
  assert.equal(BAUTUN.gang(kennt(muster('bruecke')).orte, 'bank'), null, 'a bench is not climbed');
});

test('what nobody can go into stays a block, and so does a house one has made into a model', () => {
  for (const id of [
    'gartenschrank',
    'kamin',
    'pizzaofen',
    'bank',
    'hochbeet',
    'spielhaus',
    'insektenhotel',
    'holzlager',
    'strandkorb',
  ]) {
    // prettier-ignore
    const o = kennt(muster(id)).orte;
    assert.ok(!o.gang && !BAUTUN.gang(o), id);
  }
  const { orte } = kennt(muster('haus-giebel'));
  assert.equal(BAUTUN.gang(orte, '', [0.5, 0.5, 0.5]), null);
  const gross = BAUTUN.gang(orte, '', [1.5, 1, 1.1]),
    klein = BAUTUN.gang(orte);
  nah(gross.tueren[0].w, klein.tueren[0].w * 1.5, 0.01, 'made broader its door is broader');
  nah(gross.tueren[0].z1, klein.tueren[0].z1 * 1.1, 0.01);
  durch(gross, gross.tueren[0], 'haus-giebel, broader');
  assert.equal(BAUTUN.gang(null), null);
});

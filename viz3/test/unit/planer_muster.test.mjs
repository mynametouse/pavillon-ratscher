// „Gebaut“ without anybody who understands pictures (src/grund/ideen/bau_muster.js, bau_wahl.js): our own pattern book is complete and can be built in every variant, and laid over a
// photograph the right one is found, in its measures and its colours.      node --test viz3/test/unit/planer_muster.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BAUFORM } from '../../src/grund/ideen/bau_form.js';
import { BAUMUSTER } from '../../src/grund/ideen/bau_muster.js';
import { BAUPASST } from '../../src/grund/ideen/bau_passt.js';
import { BAUPLAN } from '../../src/grund/ideen/bau_plan.js';
import { BAUPROFIL } from '../../src/grund/ideen/bau_profil.js';
import { BAUSICHER } from '../../src/grund/ideen/bau_sicher.js';
import { BAUWAHL } from '../../src/grund/ideen/bau_wahl.js';
import { IDWORTE } from '../../src/grund/ideen/id_worte.js';

const { abs, max, min } = Math,
  ORT = new URL('../../planer/blick/', import.meta.url),
  BUCH = JSON.parse(fs.readFileSync(new URL('muster.json', ORT))),
  von = id => BUCH.find(m => m.id === id),
  nah = (a, b, e, was) => assert.ok(abs(a - b) <= e, `${was}: ${a.toFixed(3)} statt ${b.toFixed(3)}`);

// ---------------- the book ----------------
test('every pattern is a plan without a mistake, in each of its variants', () => {
  assert.ok(BUCH.length >= 35);
  assert.equal(new Set(BUCH.map(m => m.id)).size, BUCH.length);
  for (const m of BUCH) {
    const usual = BAUMUSTER.vorgabe(m),
      alle = [usual, ...Object.keys(m.vary || {}).flatMap(k => BAUMUSTER.andere(m, usual, k))];
    for (const wahl of alle) {
      const wo = m.id + ' ' + JSON.stringify(wahl),
        { plan, hinweise, fehler } = BAUPLAN.lies(BAUMUSTER.plan(m, wahl));
      assert.ok(plan, wo + ': ' + fehler);
      assert.deepEqual([...(hinweise || [])], [], wo);
      const E = BAUFORM.baue(plan, { ziel: 4000, schatten: false });
      assert.ok(E.dreiecke > 60, wo);
      for (const t of E.L) assert.ok(plan.mats[t.mat] || t.mat[0] === '·', wo + ': ' + t.mat); // (what grows has no material of its own)
      // it stands on the ground, and is as large as such things are
      nah(E.box[1], 0, 0.06, wo + ' stands');
      const [b, h, t] = [0, 1, 2].map(e => E.box[e + 3] - E.box[e]);
      assert.ok(h > 0.08 && h < 4.2 && b > 0.09 && b < 7 && t > 0.02 && t < 6.5, `${wo}: ${[b, h, t].map(v => v.toFixed(2))}`); // prettier-ignore
    }
    for (const [k, v] of Object.entries(m.kinds)) assert.ok(IDWORTE.von(k) && v > 0 && v <= 1, `${m.id}: ${k}`);
    if (m.knots) for (const [y, u, o] of [m.knots.y]) assert.ok(u < y && y < o, m.id + ' knots');
  }
});
test('each of them has a name, in English too', () => {
  const en = new URL('../../src/grund/sprache/en/', import.meta.url),
    E = Object.assign({}, ...fs.readdirSync(en).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(new URL(f, en))))); // prettier-ignore
  for (const m of BUCH) assert.ok(m.name && E[m.name], `${m.id}: ${m.name} → ${E[m.name]}`);
});
test('the eye knows each of them: its sentences lie with the words', () => {
  const { worte } = JSON.parse(fs.readFileSync(new URL('liste.json', ORT))),
    b = fs.readFileSync(new URL(worte.datei, ORT)),
    K = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))),
    da = new Set(K.id.filter(k => k.startsWith('m:')).map(k => k.slice(2)));
  const wie = m => (typeof m.like === 'string' ? [m.like] : Object.keys(m.like || {}));
  for (const m of BUCH) {
    assert.ok(da.has(m.id) || wie(m).some(id => da.has(id)), m.id);
    // (who shares another one's sentences names one that exists)
    for (const id of wie(m)) assert.ok(da.has(id), m.id + ' like ' + id);
  }
  for (const k of da) assert.ok(k[0] === '-' || von(k), k + ' has sentences and no pattern');
  // (they stand behind the concepts and have no say there)
  assert.equal(
    K.id.findIndex(k => k.startsWith('m:')),
    K.mehr.length
  );
  assert.ok(K.id.slice(K.mehr.length).every(k => k.startsWith('m:')));
});
test('a part belongs to its variant, a row has as many as asked for in the same room', () => {
  const m = { id: 'x', kinds: { bank: 1 }, size: [1, 1, 1], mats: {}, vary: { back: ['yes', 'no'], n: [5, 3] }, parts: [{ is: 'box', if: 'back=yes' }, { is: 'box', if: ['back!=yes', 'n=3|5'] }, { is: 'box', n: 'n', repeat: { n: 5, step: [0.1, 0, 0] } }] }, // prettier-ignore
    teile = w => BAUMUSTER.plan(m, { ...BAUMUSTER.vorgabe(m), ...w }).parts;
  assert.equal(teile({}).length, 2);
  assert.deepEqual(teile({ back: 'no', n: 3 }).at(-1).repeat, { n: 3, step: [0.2, 0, 0] });
  assert.equal(teile({ back: 'no' }).length, 2);
  assert.ok(!JSON.stringify(teile({})).includes('"if"'));
});
test('more slats are narrower slats: one can still see between them', () => {
  const weit = p => {
      const s = p.repeat.step.map(Math.abs),
        i = s.indexOf(Math.max(...s)),
        x = p.outline && p.outline.map(q => q[0]);
      return p.is === 'box' ? p.size[i] / s[i] : p.is === 'plate' && !p.rot && !i && p.plane === 'front' ? (max(...x) - min(...x)) / s[0] : 0; // prettier-ignore
    },
    gleich = [];
  for (const m of BUCH)
    for (const k of new Set(m.parts.flatMap(p => (p.n && (m.vary || {})[p.n] ? [p.n] : []))))
      for (const v of m.vary[k])
        for (const w of Object.keys(m.vary).flatMap(l => (l === k ? [{}] : m.vary[l].map(x => ({ [l]: x }))))) {
          const P = BAUMUSTER.plan(m, { ...BAUMUSTER.vorgabe(m), ...w, [k]: v }).parts.filter(p => p.repeat && p.repeat.n === +v); // prettier-ignore
          for (const p of P) assert.ok(weit(p) < 0.9, `${m.id} ${k} ${v}: ${weit(p)}`);
          gleich.push(...P.filter(p => weit(p) > 0.5).map(p => m.id));
        }
  for (const id of ['bank', 'sichtschutz', 'zaun-latten']) assert.ok(gleich.includes(id), id);
  // (a row whose number is only counted in the photograph: every slat fills as much of its step as before, and the row is as long)
  const alle = P => [...P.parts, ...Object.values(P.groups).flat()];
  for (const m of BUCH)
    for (const p of alle(m.groups ? m : { ...m, groups: {} })) {
      if (!p.n || (m.vary || {})[p.n]) continue;
      const n = p.repeat.n + 2,
        nur = { ...m, groups: {}, parts: [{ ...p, if: undefined }] },
        [alt] = BAUMUSTER.plan(nur, {}).parts,
        [neu] = BAUMUSTER.plan(nur, { [p.n]: n }).parts,
        lang = q => (q.repeat.n - 1) * max(...q.repeat.step.map(Math.abs));
      assert.equal(neu.repeat.n, n, m.id + ' ' + p.n);
      nah(lang(neu), lang(alt), 1e-9, `${m.id} ${p.n} length`);
      if (weit(alt) > 0.5) nah(weit(neu), weit(alt), 1e-9, `${m.id} ${p.n} fills`);
    }
  // (the fence stays as long as it is)
  const mitte = p => (p.outline[0][0] + p.outline[1][0]) / 2,
    z = n => BAUMUSTER.plan(von('zaun-latten'), { ...BAUMUSTER.vorgabe(von('zaun-latten')), pales: n }).parts.find(p => p.repeat && p.repeat.n === n); // prettier-ignore
  assert.ok(Math.abs(mitte(z(18)) - mitte(z(14))) < 1e-9);
});
test('what there is no pattern of is not built as something else', () => {
  assert.equal(BAUMUSTER.fuer(BUCH, { bank: -3, '-figur': -1 }).length, 0);
  assert.equal(BAUMUSTER.fuer(BUCH, { bank: -3, pergola: -5, '-figur': -6 })[0].m.id, 'bank');
  assert.equal(BAUMUSTER.fuer(BUCH, {}).length, 0);
});

// ---------------- a photograph of one ----------------
const BILD = { breit: 1024, hoch: 768 },
  LAGE = { turn: 28, tilt: 9, f: 1.2, s: 0.4, u: 0.03, v: 0.02 };
function foto(id, { wahl = {}, lage = LAGE, sx = 1, sz = 1, bend, toene = {} } = {}) {
  const m = von(id),
    { plan } = BAUPLAN.lies({ ...BAUMUSTER.plan(m, { ...BAUMUSTER.vorgabe(m), ...wahl }), fit: [sx, 1, sz], bend }),
    E = BAUFORM.baue(plan, { schatten: false }),
    B = BAUPASST.bild(E, lage, BILD, 420),
    farbe = (k, i, j) => (typeof toene[k] === 'function' ? toene[k](i, j) : toene[k] || [0, 2, 4].map(i => parseInt(((plan.mats[k] || {}).color || '9aa08a').slice(i, i + 2), 16) * 0.8)); // prettier-ignore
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
      px.set(v < 0 ? [70, 110, 50, 255] : [...farbe(E.L[v].mat, i, j), 255], o * 4);
    }
  return { ...BILD, M, px, plan, E };
}
// (what the eye says of it: all of its family come into question)
const alle = (...L) => Object.fromEntries(L.map((id, i) => [id, -2 - 0.2 * i]));
test('a bench, a shed, a pergola and a chair are told from their outline, and seen from where they stand', () => {
  // (the last number: so much of it is covered. Where one sees through between thin posts a hair's breadth counts)
  for (const [id, mit, andere, deckt] of [
    ['bank', {}, ['stuhl-holz', 'liege', 'lounge-sofa'], 0.86],
    ['haus-giebel', { lage: { ...LAGE, turn: -35 } }, ['haus-pult', 'gewaechshaus'], 0.9],
    ['pergola', { lage: { ...LAGE, turn: 20 } }, ['pavillon-dach', 'bogen-holz'], 0.62],
    ['holzsessel', {}, ['bank', 'stuhl-holz'], 0.86],
  ]) {
    const F = foto(id, mit),
      // (it is not even the first the eye thinks of)
      r = BAUWAHL.waehle(BUCH, alle(andere[0], id, ...andere.slice(1)), F),
      wie = `${id}: ${r && r.m.id} ${r && JSON.stringify({ ...r.q, deckt: r.deckt, liste: r.liste })}`;
    assert.equal(r.m.id, id, wie);
    assert.ok(r.deckt > deckt, wie);
    nah(r.q.turn, (mit.lage || LAGE).turn, 12, 'from where, ' + wie);
  }
});
test('it takes the measures of the photograph: broader, deeper, another height of the seat', () => {
  const F = foto('bank', { sx: 1.3, sz: 0.85 }),
    r = BAUWAHL.waehle(BUCH, alle('bank'), F),
    P = BAUWAHL.fertig(r, F),
    E = BAUFORM.baue(BAUPLAN.lies(P).plan, { schatten: false }),
    wie = E => (E.box[3] - E.box[0]) / (E.box[4] - E.box[1]);
  nah(wie(E), wie(F.E), 0.16 * wie(F.E), 'broad for its height');
  nah(P.view.turn, LAGE.turn, 10, 'seen from there');
  // (the same once more out of the short text that is kept)
  const Q = BAUPLAN.lies(BAUPLAN.kurz(BAUPLAN.lies(P).plan)).plan;
  for (const k of ['fit', 'bend']) (Q[k] || []).forEach((v, e) => nah(v, BAUPLAN.lies(P).plan[k][e], 1e-3, k));
  assert.ok(Q.fit);
});
test('a height that gives way: what was there comes to the new one, foot and top stay', () => {
  const roh = { mats: { m: { kind: 'paint', color: '#fff' } }, parts: [{ is: 'box', at: [0, 0.05, 0], size: [1, 0.1, 1], mat: 'm' }, { is: 'box', at: [0, 0.5, 0], size: [0.8, 0.02, 0.8], mat: 'm' }, { is: 'box', at: [0, 1, 0], size: [0.2, 1, 0.2], mat: 'm' }] }, // prettier-ignore
    bei = bend => {
      const E = BAUFORM.baue(BAUPLAN.lies({ ...roh, bend }).plan, { schatten: false }),
        // (the seat is the part that is .8 broad)
        Y = E.L.flatMap(t => Array.from({ length: t.pos.length / 3 }, (_, i) => (abs(abs(t.pos[i * 3]) - 0.4) < 0.01 ? t.pos[i * 3 + 1] : null))).filter(v => v !== null); // prettier-ignore
      return { E, sitz: Y.reduce((s, v) => s + v, 0) / Y.length };
    },
    A = bei(),
    B = bei([0.5, 0.7]);
  nah(A.sitz, 0.5, 0.005, 'as it was');
  nah(B.sitz, 0.7, 0.005, 'as it is now');
  [1, 4].forEach(e => nah(B.E.box[e], A.E.box[e], 1e-4, 'foot and top'));
  for (const t of B.E.L) for (let i = 0; i < t.nor.length; i += 3) nah(Math.hypot(t.nor[i], t.nor[i + 1], t.nor[i + 2]), 1, 1e-3, 'normal'); // prettier-ignore
  // (nonsense is left out)
  for (const b of [[0.5], [0.5, 'x'], [5, 6], 'no', [0.5, 0.5]]) assert.deepEqual(bei(b).E.box, A.E.box);
});
test('its colours are those of the picture, dark day or bright', () => {
  for (const hell of [1, 0.55]) {
    const ton = { rot: [150, 62, 54], blau: [70, 98, 150] },
      m = von('haus-giebel'),
      stoffe = Object.keys(m.mats),
      wand = stoffe.find(k => /wall|wand|board/.test(k)) || stoffe[0],
      F = foto('haus-giebel', { toene: Object.fromEntries(stoffe.map(k => [k, (k === wand ? ton.rot : ton.blau).map(v => v * hell)])) }), // prettier-ignore
      r = BAUWAHL.waehle(BUCH, alle('haus-giebel'), F),
      P = BAUWAHL.fertig(r, F),
      rgb = f => [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16)),
      w = rgb(P.mats[wand].color.replace('#', ''));
    assert.ok(w[0] > 1.5 * w[1] && w[0] > 1.5 * w[2], `${wand}: ${w} (${hell})`);
  }
});
const rgb = f => [0, 2, 4].map(i => parseInt(f.replace('#', '').slice(i, i + 2), 16));
test('a bush before a shed does not paint it green, and a green shed stays green', () => {
  const stoffe = Object.keys(von('haus-giebel').mats),
    // (leaves: each another light, half of them in the shade of the others; paint: nearly the same everywhere, a joint between the boards now and then)
    laub = (i, j) => {
      const z = Math.sin(((i / 3) | 0) * 127.1 + ((j / 3) | 0) * 311.7) * 43758.5453,
        v = 0.2 + 0.8 * (z - Math.floor(z));
      return [126 * v, 168 * v, 74 * v];
    },
    wand = f => {
      const F = foto('haus-giebel', { toene: Object.fromEntries(stoffe.map(k => [k, f])) }),
        P = BAUWAHL.fertig(BAUWAHL.waehle(BUCH, alle('haus-giebel'), F), F);
      return rgb(P.mats.wall.color);
    },
    grau = wand((i, j) => (i > 45 ? laub(i, j) : [128, 112, 92]));
  assert.ok(grau[1] < 0.92 * grau[0] && grau[1] > grau[2], 'weathered timber: ' + grau);
  const gruen = wand(i => (i % 14 ? [82, 128, 86] : [58, 92, 60]));
  assert.ok(gruen[1] > 1.25 * gruen[0] && gruen[1] > 1.25 * gruen[2], 'green paint: ' + gruen);
});
test('full sun takes no colour out of it: a turquoise chair is turquoise all over', () => {
  // (its seat and its back gleam, burnt out to white in places)
  const hell = (i, j) => ((i + j) % 5 < 2 ? [214, 255, 255] : [120, 232, 226]),
    F = foto('holzsessel', { toene: { gestell: [64, 190, 184], armlehne: [84, 206, 200], sitz: hell, lehne: hell } }), // prettier-ignore
    P = BAUWAHL.fertig(BAUWAHL.waehle(BUCH, alle('holzsessel'), F), F);
  for (const k of ['gestell', 'armlehne', 'sitz', 'lehne']) {
    const [r, g, b] = rgb(P.mats[k].color);
    assert.ok(r < 0.72 * g && r < 0.72 * b, `${k}: ${[r, g, b]}`);
  }
});
test('a cushion is there only where the picture has another colour', () => {
  // (a moulded chair of one colour is as thick there as with a cushion on it)
  const gruen = [96, 150, 104],
    wie = auflage => {
      const F = foto('holzsessel', { wahl: { cushion: 'yes' }, toene: { gestell: gruen, armlehne: gruen, sitz: gruen, lehne: gruen, auflage } }); // prettier-ignore
      return BAUWAHL.waehle(BUCH, alle('holzsessel'), F).wahl.cushion;
    };
  assert.equal(wie(gruen), 'no');
  assert.equal(wie([236, 232, 220]), 'yes');
});
// (a cut as the network makes it: one plane, what one sees between the slats is in it too)
function zugemacht(F) {
  const { b, h, a } = F.M;
  for (let i = 0; i < b; i++) {
    let [o, u] = [0, h - 1];
    while (o < h && !a[o * b + i]) o++;
    while (u > o && !a[u * b + i]) u--;
    for (let j = o; j < u; j++) a[j * b + i] = 255;
  }
  return F;
}
test('between the slats of a bench one looks through: that is no cushion', () => {
  for (const turn of [20, 38]) {
    const F = zugemacht(foto('bank', { wahl: { back: 'upright' }, lage: { ...LAGE, turn }, toene: { seat: [168, 98, 60], back: [168, 98, 60], frame: [160, 92, 56] } })), // prettier-ignore
      // (the sofa is the first the eye thinks of)
      r = BAUWAHL.waehle(BUCH, { 'lounge-holz': -0.6, bank: -1.2, 'lounge-sofa': -1 }, F);
    assert.equal(r.m.id, 'bank', JSON.stringify(r.liste));
  }
  // (and where a sofa is, it stays one)
  const S = foto('lounge-holz', { toene: { polster: [70, 74, 80], kissen: [70, 74, 80] } });
  assert.equal(BAUWAHL.waehle(BUCH, { bank: -1, 'lounge-holz': -1.2, 'lounge-sofa': -2 }, S).m.id, 'lounge-holz');
});
test('looked at once more in a better cut: it stays that thing, unless one of its kind covers the new cut clearly better', () => {
  const F = foto('bank', { sx: 1.1 }),
    eins = BAUWAHL.waehle(BUCH, alle('bank', 'lounge-holz'), F),
    vorher = { id: eins.m.id, wahl: eins.wahl, deckt: eins.deckt };
  assert.equal(eins.m.id, 'bank');
  assert.ok(!eins.bleibt);
  // broader than the first cut had it: the same bench in its new measures, although the eye says something else now
  const B = foto('bank', { sx: 1.35 }),
    zwei = BAUWAHL.waehle(BUCH, alle('lounge-holz', 'stuhl-holz', 'bank'), B, { vorher });
  assert.ok(zwei.bleibt);
  assert.deepEqual([zwei.m.id, zwei.wahl], ['bank', eins.wahl]);
  assert.ok(zwei.q.sx > eins.q.sx * 1.08, `${eins.q.sx} → ${zwei.q.sx}`);
  // something else altogether in the new cut, or nothing we know: nothing changes
  assert.equal(BAUWAHL.waehle(BUCH, alle('pergola', 'bank'), foto('pergola'), { vorher }), null);
  assert.equal(BAUWAHL.waehle(BUCH, { '-baum': 1, bank: -5 }, foto('topf-rund'), { vorher }), null);
  // a shed whose roof falls to one side only, where the first cut made one with a ridge of it: both are sheds
  const H = foto('haus-pult', { lage: { ...LAGE, turn: 12 } }),
    drei = BAUWAHL.waehle(BUCH, alle('haus-pult', 'haus-giebel'), H, { vorher: { id: 'haus-giebel', wahl: BAUMUSTER.vorgabe(von('haus-giebel')), deckt: 0.7 } }); // prettier-ignore
  assert.deepEqual([drei.m.id, drei.bleibt], ['haus-pult', undefined]);
});
test('what grows in a pot has the green and the blossoms of the picture, and none where it has none', () => {
  for (const blueht of [true, false]) {
    const blatt = (i, j) => (blueht && (i >> 2) % 3 === 0 && (j >> 2) % 3 === 0 ? [236, 196, 40] : [86, 120, 52]),
      F = foto('topf-rund', { toene: { '·': blatt, '·k': blatt, topf: [176, 92, 62] } }),
      P = BAUWAHL.fertig(BAUWAHL.waehle(BUCH, alle('topf-rund'), F), F),
      G = P.parts.filter(p => p.is === 'plant');
    assert.ok(G.length);
    for (const { color } of G) assert.ok(rgb(color)[1] > rgb(color)[0] + 10 && rgb(color)[1] > rgb(color)[2] + 30, color); // prettier-ignore
    const B = G.filter(p => p.bloom).map(p => rgb(p.bloom));
    if (!blueht) assert.deepEqual(B, []);
    else assert.ok(B.length && B.every(([r, g, b]) => r > 190 && g > 140 && b < 110), JSON.stringify(B));
  }
});
test('a lamp post is no bench: what does not cover it says so', () => {
  const F = foto('bank'),
    { M } = F,
    a = M.a.map((_, i) => (abs((i % M.b) / M.b - 0.5) < 0.03 || ((i / M.b) | 0) < 0.12 * M.h ? 255 : 0)),
    r = BAUWAHL.waehle(BUCH, alle('bank', 'stuhl-holz'), { ...F, M: { ...M, a } });
  assert.ok(!r || r.deckt < 0.55, r && `${r.m.id} ${r.deckt}`);
});

// ---------------- how sure it is ----------------
test('the eye and the pattern agree, or it says how little they do', () => {
  const wie = (nah, F, wort = {}) => {
      const r = BAUWAHL.waehle(BUCH, nah, F, { wort });
      return r ? { id: r.m.id, p: BAUSICHER.wie(BUCH, nah, wort, r) } : { id: null, p: 0 };
    },
    // (as far off as everything else is for the eye, in a picture of a garden)
    rest = v => Object.fromEntries([...BUCH.map(m => [m.id, v]), ['-figur', v], ['-baum', v]]);
  const ja = wie({ ...rest(-9), bank: 0.4, 'lounge-holz': -2.5 }, foto('bank'), { bank: 0.9 });
  assert.equal(ja.id, 'bank');
  assert.ok(ja.p > 0.9, 'a bench that is called a bench: ' + ja.p);
  // the same outline, and the eye hardly knows any of them: a figure could be it as well
  const kaum = wie({ ...rest(-9), bank: -5.5, 'stuhl-holz': -5.6, '-figur': -5 }, foto('bank'));
  assert.ok(kaum.p < 0.5 && kaum.p < ja.p, 'hardly known: ' + kaum.p);
  // no word at all for what it is, and an outline that fits none of them
  const M = foto('bank').M,
    strich = { ...foto('bank'), M: { ...M, a: M.a.map((_, i) => (abs((i % M.b) / M.b - 0.5) < 0.03 || ((i / M.b) | 0) < 0.12 * M.h ? 255 : 0)) } }; // prettier-ignore
  assert.ok(wie({ ...rest(-9), bank: -3.5, '-figur': -3.4 }, strich).p < 0.3);
});
test('relatives count together: with this roof or with that one, it is a hut', () => {
  const F = foto('haus-giebel', { lage: { ...LAGE, turn: -35 } }),
    // (only these two and nothing else; and the two with something that is no relative between them)
    nah = { 'haus-giebel': -1, 'haus-pult': -1.1, '-figur': -6 },
    r = BAUWAHL.waehle(BUCH, nah, F),
    p = BAUSICHER.wie(BUCH, nah, {}, r),
    // the other one is a neighbour now, no relative
    fremd = BAUSICHER.wie(BUCH.map(m => ({ ...m, like: {} })), nah, {}, r); // prettier-ignore
  assert.equal(r.m.id, 'haus-giebel');
  assert.ok(p > 0.9 && fremd < p - 0.1, `${p} ${fremd}`);
  // who is further off than a relative does not count with it
  assert.ok(BAUSICHER.wie(BUCH.map(m => (m.id === 'haus-pult' ? { ...m, like: { 'haus-giebel': 2 } } : { ...m, like: {} })), nah, {}, r) < p - 0.1); // prettier-ignore
});

// ---------------- a belly of its own ----------------
test('what else the eye sees there, as likely: a wagon under a hut. A relative is no rival, nor is what the book has nothing of', () => {
  const haus = BUCH.find(m => m.id === 'haus-giebel'),
    wort = { gartenhaus: 0.77, wagen: 0.74, spielhaus: 0.3, rasen: 0.99 };
  assert.ok(BAUSICHER.hat(BUCH).includes('wagen') && BAUSICHER.hat(BUCH).includes('bank') && !BAUSICHER.hat(BUCH).includes('rasen')); // prettier-ignore
  assert.equal(BAUSICHER.gegen(BUCH, wort, haus), 0.74);
  assert.equal(
    BAUSICHER.gegen(
      BUCH,
      { ...wort, wagen: 0 },
      BUCH.find(m => m.id === 'wagen')
    ),
    0.77
  );
  assert.equal(BAUSICHER.gegen(BUCH, {}, haus), 0);
});
test('a pot gets the belly and the rim of the photograph, and one that is right as it is stays so', () => {
  const m = von('topf-rund'),
    roh = BAUMUSTER.plan(m, { ...BAUMUSTER.vorgabe(m), plant: 'none', shape: 'classic' }),
    lage = { ...LAGE, turn: 20, tilt: 8, s: 0.5 },
    an = (L, y) => {
      const i = L.findIndex(p => p[0] >= y);
      if (i < 1) return L[i ? L.length - 1 : 0][1];
      const [a, b] = [L[i - 1], L[i]];
      return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
    },
    wie = (form, stoerer) => {
      const E = BAUFORM.baue(BAUPLAN.lies({ ...roh, form }).plan, { schatten: false }),
        B = BAUPASST.bild(E, lage, BILD, 420),
        M = { b: B.b, h: B.h, a: new Uint8Array(B.b * B.h), x0: 0, y0: 0, x1: 1, y1: 1 },
        px = new Uint8ClampedArray(B.b * B.h * 4);
      B.nr.forEach((v, i) => ((M.a[i] = v < 0 ? 0 : 255), px.set(v < 0 ? [70, 110, 50, 255] : [170, 100, 70, 255], i * 4))); // prettier-ignore
      if (stoerer) stoerer(M, px);
      return BAUPROFIL.form(BAUPLAN.lies(roh).plan, { ...lage, sx: 1, sz: 1, k0: 0, k1: 0 }, { ...BILD, M, px });
    },
    bauch = [[0, 0.75], [0.1, 0.95], [0.2, 1.3], [0.28, 1.15], [0.36, 0.9]]; // prettier-ignore
  const F = wie(bauch);
  assert.ok(F);
  for (const y of [0.06, 0.12, 0.2, 0.26, 0.32]) nah(an(F, y), an(bauch, y), 0.09, 'how broad at ' + y);
  // as the pattern has it: nothing to change, or next to nothing
  const G = wie(undefined);
  assert.ok(!G || G.every(p => abs(p[1] - 1) < 0.06), JSON.stringify(G));
  // leaves that hang over one side of it make no belly there
  const H = wie(bauch, (M, px) => {
    const reihe = j => {
        for (let i = M.b - 1; i > 0; i--) if (M.a[j * M.b + i]) return i;
        return 0;
      },
      hoch = Array.from({ length: M.h }, (_, j) => j).filter(reihe);
    for (const j of hoch.slice((hoch.length * 0.35) | 0, (hoch.length * 0.55) | 0)) {
      const e = reihe(j);
      for (let i = e; i < min(M.b, e + 26); i++)
        ((M.a[j * M.b + i] = 255), px.set([60, 120, 50, 255], (j * M.b + i) * 4));
    }
  });
  assert.ok(H);
  for (const y of [0.12, 0.2, 0.26]) nah(an(H, y), an(bauch, y), 0.14, 'with leaves over it at ' + y);
  // a bench is not turned
  const B = foto('bank');
  assert.equal(BAUPROFIL.form(BAUPLAN.lies(BAUMUSTER.plan(von('bank'), BAUMUSTER.vorgabe(von('bank')))).plan, { ...LAGE, sx: 1, sz: 1, k0: 0, k1: 0 }, B), null); // prettier-ignore
});

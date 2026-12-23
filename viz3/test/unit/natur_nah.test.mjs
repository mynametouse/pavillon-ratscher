// natur-nah: where the small things sit – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBNAH } from '../../src/gbau/gb_nah.js';
import { NAHBODEN } from '../../src/render/nah_boden.js';
import { NAHREIN } from '../../src/render/nah_rein.js';
import { NAHZELLEN } from '../../src/render/nah_zellen.js';

const SCHRAUBE = new Set(['torx', 'kreuz', 'nagel', 'nagelalt']);
const bau = (typ, o = {}, az = 0) => {
  const B = GBBAU.build(typ, o);
  return { B, A: GBNAH.alles(B, { az, key: typ }), K: B.parts.map((p, i) => GBNAH.koerper(p, i)).filter(Boolean) };
};
const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const nord = (n, az) => GBNAH.welt(az, n[0], n[1])[1];

test('a screw only where wood lies on wood: a board under its head, a timber thick enough to hold it right behind', () => {
  for (const [typ, o] of [
    ['laube', {}],
    ['laube', { wand: 'stulp' }],
    ['pulthaus', {}],
    ['holzdeck', {}],
    ['hochbeet', {}],
    ['gartenbank', {}],
    ['lattenzaun', {}],
    ['sitzpavillon', {}],
  ]) {
    const { A, K } = bau(typ, o),
      S = A.D.filter(d => SCHRAUBE.has(d.z) && !d.be), // (be: on a plate of metal, tested below)
      holz = K.filter(k => k.a === 'holz' || k.a === 'lack');
    assert.ok(S.length > 12, `${typ}: some at all (${S.length})`);
    for (const d of S) {
      const unter = holz.filter(k => k.D < 0.047 && k.drin(add(d.p, d.n, -0.004)));
      assert.ok(unter.length, `${typ}: there is a board under the head at ${d.p.map(v => v.toFixed(3))}`);
      // going in: within 5 cm a second piece that is no thin board
      let traegt = false;
      for (let t = 0.012; t < 0.08; t += 0.003)
        if (holz.some(k => unter.some(b => b !== k) && k.D > 0.026 && !k.tafel && k.drin(add(d.p, d.n, -t))))
          traegt = true;
      assert.ok(traegt, `${typ}: something to hold it behind ${d.p.map(v => v.toFixed(3))}`);
      // and nothing before it: one can see it
      for (const t of [0.0015, 0.01])
        assert.ok(!K.some(k => k.drin(add(d.p, d.n, t))), `${typ}: open to the air, ${t} m before it`);
    }
  }
});

test('the screws of a wall stand in rows over the studs, not between them', () => {
  const { B, A } = bau('laube', { wand: 'stulp', fenster: 'keine' }),
    front = A.D.filter(
      d => SCHRAUBE.has(d.z) && d.n[1] > 0.9 && Math.abs(d.p[1] - 1.2) < 0.01 && Math.abs(d.p[0]) > 0.6 && d.p[2] > 0.4
    ),
    pfosten = B.parts.filter(p => p.bt === 'Pfosten' && p.bg === 'v').map(p => [p.a[0], p.a[1]]),
    waag = B.parts
      .filter(p => /Schwelle|Rähm|Riegel|Sturz/.test(p.bt || '') && p.bg === 'v')
      .map(p => [p.a[4], p.a[5]]);
  assert.ok(front.length > 20, 'a front with screws ' + front.length);
  for (const d of front)
    assert.ok(
      pfosten.some(([a, b]) => d.p[0] > a && d.p[0] < b) || waag.some(([a, b]) => d.p[2] > a && d.p[2] < b),
      'over a timber ' + d.p.map(v => v.toFixed(3))
    );
  // one over the other: on the same stud their places differ by a few millimetres only
  const [a, b] = pfosten.find(q => q[0] > 0.6),
    am = front
      .filter(d => d.p[0] > a && d.p[0] < b && !waag.some(([z0, z1]) => d.p[2] > z0 && d.p[2] < z1))
      .map(d => d.p[0]);
  assert.ok(am.length > 6 && Math.max(...am) - Math.min(...am) < 0.012, 'a straight row ' + am.length);
});

test('moss goes by the compass: on the north side, never on a wall in the southern sun', () => {
  assert.equal(GBNAH.feucht(-1, 0, 0.1), 0, 'south wall');
  assert.ok(GBNAH.feucht(1, 0, 0.1) > 0.95, 'north wall, at its foot');
  assert.ok(GBNAH.feucht(0, 0, 0.1) < 0.3, 'east and west: hardly');
  assert.ok(GBNAH.feucht(1, 0, 2) < GBNAH.feucht(1, 0, 0.1), 'less further up');
  assert.ok(GBNAH.feucht(0.5, 0.86, 2.5) > 2 * GBNAH.feucht(-0.5, 0.86, 2.5), 'a roof: north slope before south slope');
  for (const typ of ['laube', 'hochbeet', 'pulthaus'])
    for (const az of [0, 90, 180, 247]) {
      const { A } = bau(typ, { alter: 'moos' }, az),
        G = A.D.filter(d => /^(moos|algen)/.test(d.z) && Math.abs(d.n[2]) < 0.35);
      assert.ok(G.length > 0, `${typ} ${az}: some`);
      for (const d of G)
        assert.ok(nord(d.n, az) > -0.25, `${typ} ${az}: ${d.z} on a wall turned ${nord(d.n, az).toFixed(2)} north`);
      assert.ok(G.filter(d => nord(d.n, az) > 0.5).length >= G.length * 0.6, `${typ} ${az}: most of it north`);
    }
});

test('no web in a door’s opening or its swing; webs hang where there is a corner to hold them', () => {
  for (const typ of ['laube', 'pulthaus', 'blockhaus', 'schuppen', 'sauna']) {
    const { B, A } = bau(typ, {});
    for (const d of B.doors) {
      const mx = d.ay ? d.x : d.x + (d.dir * d.w) / 2,
        my = d.ay ? d.y + (d.dir * d.w) / 2 : d.y;
      for (const f of A.F)
        for (const q of [f.slice(0, 3), f.slice(3, 6)])
          assert.ok(
            !(q[2] < d.z1 && q[2] > d.z0 && Math.hypot(q[0] - mx, q[1] - my) < d.w),
            typ + ': a web in the door'
          );
    }
  }
  assert.ok(
    bau('sitzpavillon', {}).A.F.length + bau('pergola', {}).A.F.length > 100,
    'some in the angles of the braces'
  );
});

test('a sawn end has its rings only where one sees it, as big as the timber', () => {
  const { A, K } = bau('gartenbank', {}),
    H = A.D.filter(d => d.z === 'hirn');
  assert.ok(H.length >= 8);
  for (const d of H) {
    assert.ok(!K.some(k => k.drin(add(d.p, d.n, 0.006))), 'nothing before it');
    const k = K.find(q => q.drin(add(d.p, d.n, -0.004)));
    assert.ok(k && k.a === 'holz' && d.w <= k.B + 0.001 + k.D && d.h < 0.4);
    assert.ok(d.uv[0] >= 0 && d.uv[2] <= 1 && d.uv[1] >= 0 && d.uv[3] <= 1);
  }
});

test('the same thing gives the same details; every picture named is on the sheet; numbers are finite', () => {
  for (const typ of ['laube', 'trockenmauer', 'sitzpavillon', 'holzlager', 'hochbeet']) {
    const a = bau(typ, {}, 30).A,
      b = bau(typ, {}, 30).A;
    assert.deepEqual(a.D.length, b.D.length);
    assert.deepEqual(a.D[5], b.D[5]);
    for (const d of a.D) {
      assert.ok(NAHZELLEN[d.z], 'picture ' + d.z);
      for (const v of [...d.p, ...d.n, ...d.u, d.w, d.h, d.a, d.r]) assert.ok(Number.isFinite(v), typ + ' ' + d.z);
      assert.ok(d.w > 0 && d.h > 0 && d.w < 2 && d.h < 1, typ + ' ' + d.z + ' size ' + d.w + ' × ' + d.h);
    }
    for (const f of a.F) assert.ok(f.length === 9 && f.every(Number.isFinite));
  }
});

test('dew: a clear still June morning until about nine, none under cloud, in wind, after noon or in winter', () => {
  const w = o => NAHREIN.wetter(Object.assign({ h: 6.5, monat: 5, decke: 0.1, wind: 1 }, o));
  assert.ok(w({}).tau > 0.8);
  assert.ok(w({ h: 8 }).tau > 0.25);
  assert.ok(w({ h: 9.1 }).tau === 0 && w({ h: 14 }).tau === 0);
  assert.ok(w({ decke: 1 }).tau < 0.2 && w({ wind: 7 }).tau < 0.15);
  assert.equal(w({ monat: 0 }).tau, 0);
  assert.ok(w({ regen: 1 }).tau === 0 && w({ regen: 1 }).nass === 1);
  assert.ok(w({ h: 8 }).morgen > 0.5 && w({ h: 13 }).morgen === 0);
});

test('the boards of a sheet where its picture has them, also when the picture runs the other way', () => {
  const a = GBNAH.bretter('fassV', -0.3, 0.3),
    w = 1.8 / 21;
  assert.ok(a.length >= 7 && a.every(([p, q]) => q - p < w + 1e-9));
  assert.ok(
    a.some(([p]) => Math.abs(p) < 1e-9),
    'a seam at the picture’s zero'
  );
  const b = GBNAH.bretter('fassV', -0.3, 0.3, { o: 0.02, s: -1 });
  assert.ok(
    b.some(([p, q]) => Math.abs(p - 0.02) < 1e-9 || Math.abs(q - 0.02) < 1e-9),
    'mirrored: the zero lies 2 cm to the other side'
  );
});

test('brackets below the beam, shoes on the footing, pegs in the braces – on open structures, not on the studs of a wall', () => {
  const { A, K } = bau('sitzpavillon', {});
  assert.ok(A.W.length >= 12, 'plates ' + A.W.length);
  assert.ok(A.D.filter(d => d.z === 'bolzen').length >= 8 && A.D.filter(d => d.z === 'dollen').length >= 4);
  // every plate lies against wood or concrete: a point just behind one of its broad sides is inside a body
  for (const w of A.W) {
    const i = w.h.indexOf(Math.min(...w.h));
    assert.ok(
      [1, -1].some(s => K.some(k => k.drin(add(w.c, w.e[i], s * (w.h[i] + 0.006))))) || w.h[i] < 0.0013,
      'a plate in the air ' + w.c.map(v => v.toFixed(2))
    );
  }
  assert.equal(bau('laube', {}).A.W.length, 0, 'none in the walls of a house');
});

test('one row where two timbers lie close behind a board, and one kind of head outside', () => {
  for (const typ of ['laube', 'pulthaus', 'lattenzaun']) {
    const { A, K } = bau(typ, {}),
      S = A.D.filter(d => SCHRAUBE.has(d.z) && !d.be);
    let geprueft = 0;
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    for (const k of K) {
      if ((k.a !== 'holz' && k.a !== 'lack') || k.tafel || k.D > 0.046 || k.L < 0.7) continue;
      // face by face (a pale is a prism, a board a box): the heads on this very surface – a casing over a batten has its own
      for (const f of k.F) {
        if (k.e ? !f.breit : !f.brett) continue;
        const auf = S.map(d => ({ d, w: add(d.p, f.c, -1) }))
          .filter(
            ({ d, w }) =>
              dot(d.n, f.n) > 0.99 &&
              Math.abs(dot(w, f.n)) < 0.0005 &&
              Math.abs(dot(w, f.u)) < f.hu &&
              Math.abs(dot(w, f.v)) < f.hv
          )
          .map(({ w }) => [dot(w, f.u), dot(w, f.v)]);
        for (let i = 0; i < auf.length; i++)
          for (let j = i + 1; j < auf.length; j++) {
            if (Math.abs(auf[i][1] - auf[j][1]) > 0.024) continue;
            const l = Math.abs(auf[i][0] - auf[j][0]);
            geprueft++;
            assert.ok(l > 0.18, `${typ}: two rows ${l.toFixed(3)} m apart on ${k.bt || k.m}`);
          }
      }
    }
    assert.ok(geprueft > 3, typ + ': pairs looked at ' + geprueft);
    const arten = new Set(S.filter(d => !d.t).map(d => d.z));
    assert.equal(arten.size, 1, typ + ': ' + [...arten]);
  }
});

test('what holds a door sits on its leaf: straps where it swings to, the bolt on the other side, nothing on a hatch', () => {
  for (const sign of [1, -1]) {
    const w = 0.85,
      h = 1.95,
      T = GBNAH.tuer(w, h, sign, false),
      B = T.filter(p => p.t === 'band');
    assert.equal(B.length, 2);
    for (const b of B) {
      assert.ok(b.l < w * 0.7 && b.y - b.b0 > 0 && b.y + b.b0 < h, 'on the leaf');
      assert.equal(Math.sign(b.z), sign > 0 ? -1 : 1, 'on the side it swings to');
    }
    const riegel = T.find(p => p.t === 'zyl' && p.ax === 'x');
    assert.ok(riegel && Math.sign(riegel.c[2]) === (sign > 0 ? 1 : -1), 'the bolt inside');
    for (const p of T) if (p.c) assert.ok(p.c[0] > -0.02 && p.c[0] < w + 0.03 && p.c[1] > 0 && p.c[1] < h);
    assert.ok(!GBNAH.tuer(w, h, sign, true).some(p => p.t === 'band'), 'a glazed leaf has barrels');
  }
  assert.equal(GBNAH.tuer(0.4, 0.6, 1, false).length, 0);
});

test('the ground: dense round the feet and thinner further off, nothing on a path, the same cell again the same', () => {
  const o = { monat: 5, klasse: () => 18 },
    P = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) P.push(...NAHBODEN.zelle(i, j, o).P);
  const m2 = 16 * NAHBODEN.CELL ** 2,
    gras = P.filter(d => d.z.startsWith('gras')),
    ab = r => gras.filter(d => d.r > r).length / m2;
  assert.ok(ab(0) > 150 && ab(0) < 420, 'tufts a square metre ' + ab(0).toFixed(0));
  assert.ok(ab(2.2) < ab(0) * 0.45 && ab(2.2) > 20, 'seen from 2.2 m ' + ab(2.2).toFixed(0));
  assert.ok(!NAHBODEN.zelle(1, 1, { monat: 5, klasse: () => 0 }).P.length, 'no grass on gravel');
  assert.deepEqual(NAHBODEN.zelle(2, 3, o), NAHBODEN.zelle(2, 3, o));
  // (natur-boden: on a way one treads every day no tuft stands, beside it fewer; where nobody walks nothing changes)
  const auf = v => NAHBODEN.zelle(2, 3, { ...o, tritt: () => v }).P.filter(d => d.z.startsWith('gras')).length;
  assert.equal(auf(1), 0);
  assert.ok(auf(0.4) < auf(0) * 0.8 && auf(0.4) > auf(0) * 0.3, [auf(0), auf(0.4)].join());
  assert.equal(auf(0), NAHBODEN.zelle(2, 3, o).P.filter(d => d.z.startsWith('gras')).length);
});

test('knots only on the boarding of a room, inside the boards and not over their joints', () => {
  const { A, K } = bau('laube', {}),
    N = A.D.filter(d => d.z === 'ast');
  assert.ok(N.length > 20, 'some ' + N.length);
  for (const d of N) {
    const k = K.find(q => q.m === 'schal' && q.tafel && q.drin(add(d.p, d.n, -0.002)));
    assert.ok(k, 'on the boarding ' + d.p.map(v => v.toFixed(2)));
    const f = k.F.find(q => q.breit && q.n[0] * d.n[0] + q.n[1] * d.n[1] + q.n[2] * d.n[2] > 0.99),
      v = d.p[0] * f.v[0] + d.p[1] * f.v[1] + d.p[2] * f.v[2],
      o = f.c[0] * f.v[0] + f.c[1] * f.v[1] + f.c[2] * f.v[2];
    assert.ok(
      GBNAH.bretter('schal', o - f.hv, o + f.hv).some(([a, b]) => v - d.h / 2 > a - 1e-6 && v + d.h / 2 < b + 1e-6),
      'within one board'
    );
  }
});

test('the buffers hold what lies round a person crouching on an open lawn at dawn, with room for the building beside it', () => {
  const o = { monat: 5, klasse: () => 18, baeume: [] },
    C = NAHBODEN.CELL,
    M = new Map(),
    zelle = (i, j) => {
      const k = i + ':' + j;
      if (!M.has(k)) M.set(k, NAHBODEN.zelle(i, j, o));
      return M.get(k);
    };
  let pflanzen = 0,
    flach = 0;
  for (let s = 0; s < 16; s++) {
    const x = (s % 4) * 3.1,
      y = Math.floor(s / 4) * 2.7;
    let p = 0,
      f = 0;
    for (let i = Math.floor((x - 3.6) / C); i <= Math.floor((x + 3.6) / C); i++)
      for (let j = Math.floor((y - 3.6) / C); j <= Math.floor((y + 3.6) / C); j++) {
        // (as render/nah.js fills them: a detail's range and 75 cm more, the eye 40 cm over the ground)
        const nah = d => Math.hypot(d.p[0] - x, d.p[1] - y, d.p[2] - 0.4) < d.r + 0.75;
        p += zelle(i, j).P.filter(nah).length;
        f += zelle(i, j).D.filter(nah).length;
      }
    pflanzen = Math.max(pflanzen, p);
    flach = Math.max(flach, f);
  }
  assert.ok(pflanzen > 2000 && pflanzen < NAHBODEN.PLATZ.pflanzen, 'plants ' + pflanzen);
  assert.ok(flach < NAHBODEN.PLATZ.flach - 4000, 'flat finds and drops ' + flach);
});

test('no heads on the slats of a table: screwed from below; the garden bench has its rows on the seat', () => {
  const S = bau('sitzpavillon', {}),
    tisch = S.K.filter(k => /^Möbelleiste/.test(k.bt));
  assert.ok(tisch.length > 4, 'slats ' + tisch.length);
  for (const d of S.A.D.filter(q => SCHRAUBE.has(q.z) && q.n[2] > 0.9))
    assert.ok(!tisch.some(k => k.drin(add(d.p, d.n, -0.004))), 'a head on the table ' + d.p.map(v => v.toFixed(2)));
  const B = bau('gartenbank', {}),
    oben = B.A.D.filter(d => SCHRAUBE.has(d.z) && d.n[2] > 0.9 && d.p[2] < 0.6);
  assert.ok(oben.length >= 8, 'heads on the seat ' + oben.length);
});

test('splashes end softly at their top, however high the wall begins; drops lie as thick on a deck as on a bench', () => {
  let n = 0;
  for (const [typ, o] of [
    ['laube', {}],
    ['pulthaus', { wand: 'stulp' }],
    ['hochbeet', {}],
  ])
    for (const d of bau(typ, o).A.D.filter(q => q.z === 'spritz' && q.l === 0 && !q.t)) {
      n++;
      assert.ok(
        d.uv[3] > 0.97 && d.uv[1] < d.uv[3] - 0.1,
        `${typ}: the picture's soft end on top ${d.uv.map(v => v.toFixed(2))}`
      );
    }
  assert.ok(n > 10, 'some ' + n);
  const { B, A } = bau('holzdeck', {}),
    m2 = B.foot.hx * B.foot.hy * 4,
    oben = s => A.D.filter(d => d.z === 'tropfen' && d.s === s && d.p[2] > 0.2).length / m2;
  assert.ok(oben(3) > 35 && oben(2) > 22, `rain ${oben(3).toFixed(0)}, dew ${oben(2).toFixed(0)} a square metre`);
});

test('no steel bracket in a corner that a brace holds already', () => {
  for (const typ of ['sitzpavillon', 'pergola']) {
    const { A, K } = bau(typ, {}),
      streben = K.filter(k => /Kopfband|Strebe/.test(k.bt)),
      senk = A.W.filter(w => Math.abs(w.h[0] - 0.00125) < 1e-6 && Math.abs(w.h[2] - 0.045) < 1e-6);
    for (const w of senk)
      for (let t = 0.12; t < 0.45; t += 0.05) {
        // from the corner outwards and down
        const q = add(add(add(w.c, w.e[2], 0.045), w.e[0], t), w.e[2], -t);
        assert.ok(!streben.some(k => k.drin(q)), `${typ}: a brace beside the bracket at ${w.c.map(v => v.toFixed(2))}`);
      }
  }
  assert.ok(bau('sitzpavillon', {}).A.W.length >= 12, 'shoes and the brackets outside stay');
});

test('the end of a thin board shows the outer rings, clear of the cracks round the pith', () => {
  // (a board: up to 4,6 cm, as everywhere in gbau/gb_nah.js; a squared timber may well be cut through a crack of its heart)
  let n = 0;
  for (const typ of ['hochbeet', 'gartenbank', 'laube', 'lattenzaun'])
    for (const d of bau(typ, {}).A.D.filter(q => q.z === 'hirn' && Math.min(q.w, q.h) <= 0.046)) {
      n++;
      const [u0, v0, u1, v1] = d.uv,
        du = Math.max(0, u0 - 0.5, 0.5 - u1),
        dv = Math.max(0, v0 - 0.5, 0.5 - v1);
      // the cell is 16 cm wide, the longest crack reaches 4,1 cm out (tools/garten/nah_bilder.py), thinning to nothing there
      assert.ok(Math.hypot(du, dv) * 0.16 > 0.034, `${typ}: ${(Math.hypot(du, dv) * 16).toFixed(1)} cm from the pith`);
      assert.ok(u0 >= 0 && v0 >= 0 && u1 <= 1 && v1 <= 1, 'inside the picture');
    }
  assert.ok(n > 20, 'ends looked at ' + n);
});

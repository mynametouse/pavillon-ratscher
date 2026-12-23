// natur-szenen: the things only the ready-made corners need (gg/gg_szenen_dinge.js) – each complete, as big as its data says, standing on the ground, within
// its triangles, the same every time; what one walks through is solid only where it is; cushions lie on the seats, not above them (pure, no browser)
// Run: node --test viz3/test/unit/natur_szenen_dinge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GGDATEN as D } from '../../src/gg/gg_dinge_daten.js';
import { GGHILF as H } from '../../src/gg/gg_dinge_hilf.js';
import { GGSZDINGE as S } from '../../src/gg/gg_szenen_dinge.js';
import { GBSZENEN } from '../../src/gbau/gb_szenen.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';

const K = { THREE, RoundedBoxGeometry },
  LICHT = new Set(['lohe', 'schein']), // drawn only while it burns
  VIEL = { 'sz-kraeuterspirale': 12800, 'sz-lichterbaum': 7200, 'sz-tipi': 5300 }; // one of each in a garden, seen from close by

test('the things: named, priced, with words to find them by, no mistake in their data', () => {
  assert.ok(S.DINGE.length >= 25, 'things: ' + S.DINGE.length);
  assert.deepEqual(D.pruefe(), []);
  for (const d of S.DINGE) {
    assert.equal(D.byId.get(d.id), d, d.id + ' is in the list of the garden');
    assert.ok(d.id.startsWith('sz-') && d.passt.includes('draussen'), d.id);
    assert.ok(d.text && d.text.length > 30, d.id + ': a sentence');
    assert.ok(d.such && d.such.split(' ').length >= 3, d.id + ': search words');
    assert.ok(d.preis > 0, d.id + ': a price');
    if (d.daemmer) assert.ok(d.nutzen.some(n => n.art === 'licht'), d.id + ': a light');
    if (d.kat === 'sitzen') assert.ok(d.nutzen.some(n => n.art === 'sitzen'), d.id + ': one can sit');
  }
});

// triangles of a thing, its box centred over the origin as GGDINGE sets it
function netz(id) {
  const box = new THREE.Box3(),
    v = new THREE.Vector3(),
    P = [],
    stoffe = new Set();
  for (const p of D.teile(id)) {
    const st = D.STOFF[p.m];
    assert.ok(st, `${id}: stuff ${p.m}`);
    const g = D.geo(K, p);
    for (const k of ['position', 'normal', 'uv']) assert.ok(g.attributes[k].array.every(Number.isFinite), `${id}: ${k} of ${p.t} ${p.m}`);
    if (!LICHT.has(p.m)) stoffe.add(st.glow ? 'gl:' + p.m : st.mat || (st.bild ? 'bild:' + st.bild : st.zwei ? 'pal2' : 'pal1'));
    const a = g.attributes.position;
    if (!p.an) for (let i = 0; i < a.count; i++) box.expandByPoint(v.fromBufferAttribute(a, i));
    P.push([a.array, a.count / 3, p.an]);
  }
  return { box, P, stoffe, tris: P.reduce((s, q) => s + q[1], 0) };
}

test('each: as big as its data says, standing on the ground, few meshes, few triangles', () => {
  let summe = 0;
  for (const d of S.DINGE) {
    const { box, tris, stoffe } = netz(d.id),
      s = box.getSize(new THREE.Vector3());
    [s.x, s.y, s.z].forEach((w, i) =>
      assert.ok(Math.abs(w - d.mass[i]) <= Math.max(0.02, d.mass[i] * 0.03), `${d.id}: mass ${d.mass} but ${[s.x, s.y, s.z].map(q => q.toFixed(2))}`)
    );
    assert.ok(Math.abs(box.min.y) <= 0.03, `${d.id}: base at ${box.min.y.toFixed(3)}`);
    assert.ok(tris <= (VIEL[d.id] || 3400), `${d.id}: ${tris} triangles`);
    assert.ok(stoffe.size <= 6, `${d.id}: ${stoffe.size} meshes (${[...stoffe].join(' ')})`);
    summe += tris;
  }
  assert.ok(summe / S.DINGE.length <= 2600, 'mean triangles ' + Math.round(summe / S.DINGE.length));
});

test('nothing lies inside out: a cloth of one-sided stuff shows its right side, a body of plates looks outwards', () => {
  const A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    C = new THREE.Vector3(),
    N = new THREE.Vector3(),
    schlecht = [];
  for (const d of S.DINGE)
    for (const p of D.teile(d.id)) {
      if (p.an || D.STOFF[p.m].zwei || !['tuch', 'netz'].includes(p.t)) continue;
      const g = D.geo(K, p),
        q = (g.index ? g.toNonIndexed() : g).attributes.position,
        m = new THREE.Box3().setFromBufferAttribute(q).getCenter(new THREE.Vector3());
      let auf = 0,
        ab = 0,
        raum = 0;
      for (let i = 0; i < q.count; i += 3) {
        A.fromBufferAttribute(q, i).sub(m);
        B.fromBufferAttribute(q, i + 1).sub(m);
        C.fromBufferAttribute(q, i + 2).sub(m);
        raum += A.dot(N.crossVectors(B, C)) / 6;
        N.crossVectors(B.sub(A), C.sub(A));
        // (as much of it as one sees from above: an upright face counts for neither)
        if (N.y > 0) auf += N.y / 2;
        else ab -= N.y / 2;
      }
      // (a sheet that lies: what looks up outweighs; a body: its volume is positive; a flat face – a cut, the earth of a bed – looks up)
      if (p.t === 'tuch' ? ab > auf * 1.05 && auf + ab > 0.0004 : raum < -1e-9 && ab > auf * 0.1) schlecht.push(`${d.id}: ${p.t} of ${p.m}`);
    }
  assert.deepEqual(schlecht, []);
});

test('the same thing every time, and nothing of the adviser against one alone', () => {
  for (const id of ['sz-tipi', 'sz-kraeuterspirale', 'sz-hackklotz']) {
    const d = D.byId.get(id),
      a = D.sammler(),
      b = D.sammler(),
      kit = Object.assign({}, H, { zufall: D.zufall });
    D.BAU[d.bau](a, d.par || {}, kit);
    D.BAU[d.bau](b, d.par || {}, kit);
    assert.deepEqual(a.P, b.P, id);
  }
  for (const d of S.DINGE) {
    const o = { w: d.mass[0] + 0.2, d: d.mass[2] + 0.2, h: Math.max(0.2, d.mass[1]), moebel: [{ d: d.id, x: 0, y: 0, az: 90 }] };
    assert.equal(GBBAU.build('ding', o).facts.name, d.name);
    assert.deepEqual(GBINNEN.pruefe('ding', o).filter(n => n.lvl === 'warn'), [], d.id);
  }
});

test('an arch and a string of lights between two posts are solid only where they stand: one walks through, a gate stands in the arch', () => {
  for (const id of ['lichterkette-pfosten', 'sz-wimpelkette', 'lichterbogen', 'rosenbogen-alt']) {
    const d = D.byId.get(id);
    assert.ok(d && d.fest, id + ' is there and says where it is solid');
    const B = GBBAU.build('ding', { w: d.mass[0], d: d.mass[2], h: d.mass[1], moebel: [{ d: id, x: 0, y: 0, az: 90 }] }),
      frei = x => B.cols.every(c => x <= c[0] || x >= c[1]);
    assert.ok(B.cols.length >= 2, id + ': two feet');
    for (const x of [-0.3, 0, 0.3]) assert.ok(frei(x), `${id}: the way at ${x} is free`);
    // (its solid parts are really where the thing is)
    const { box } = netz(id);
    for (const f of d.fest) assert.ok(f[0] >= box.min.x - 0.12 && f[1] <= box.max.x + 0.12, id);
    // the adviser: a gate between them is no overlap, a bench through one of them is
    const it = (typ, o, x) => ({ id: 0, typ, x, y: 0, az: 90, o, B: GBBAU.build(typ, o) }),
      A = Object.assign(it('ding', { w: d.mass[0], d: d.mass[2], h: d.mass[1], moebel: [{ d: id, x: 0, y: 0, az: 90 }] }, 0), { id: 1 }),
      warn = b => GBREGELN.check([A, Object.assign(b, { id: 2 })], { grenze: null, buildings: [], trees: [] }).filter(n => n.lvl === 'warn' && /überschneid/.test(n.text));
    assert.equal(warn(it('gartentor', { w: 1 }, 0)).length, 0, id + ' with a gate in it');
    assert.ok(warn(it('gartenbank', { w: 1.6 }, d.fest[1][0])).length > 0, id + ' with a bench in its post');
  }
});

test('the herb spiral: a wall of stones laid close, course upon course, rising in one sweep – no gaps, no towers', () => {
  const { P } = netz('sz-kraeuterspirale'),
    c = [-0.12, 0.07], // its middle (three: x, z)
    // does a level ray from the middle at the height h towards the angle a meet stone, and how far out
    trifft = (a, h) => {
      const dx = Math.cos(a),
        dz = Math.sin(a);
      let best = null;
      for (const [T, n] of P) {
        for (let i = 0; i < n * 9; i += 9) {
          const y0 = T[i + 1],
            y1 = T[i + 4],
            y2 = T[i + 7];
          if (Math.max(y0, y1, y2) < h || Math.min(y0, y1, y2) > h) continue;
          // where the triangle cuts the level h: a short line, met by the ray or not
          const S = [];
          for (const [p, q] of [[0, 3], [3, 6], [6, 0]]) {
            const a1 = T[i + p + 1] - h,
              b1 = T[i + q + 1] - h;
            if (a1 * b1 > 0 || a1 === b1) continue;
            const t = a1 / (a1 - b1);
            S.push([T[i + p] + (T[i + q] - T[i + p]) * t - c[0], T[i + p + 2] + (T[i + q + 2] - T[i + p + 2]) * t - c[1]]);
          }
          if (S.length < 2) continue;
          const s0 = S[0][0] * dz - S[0][1] * dx,
            s1 = S[1][0] * dz - S[1][1] * dx;
          if (s0 * s1 > 0) continue;
          const t = Math.abs(s0 - s1) < 1e-9 ? 0 : s0 / (s0 - s1),
            r = (S[0][0] + (S[1][0] - S[0][0]) * t) * dx + (S[0][1] + (S[1][1] - S[0][1]) * t) * dz;
          if (r > 0.08 && (best === null || r < best)) best = r;
        }
      }
      return best;
    };
  // only the stones count: herbs would hide a gap
  const stein = D.teile('sz-kraeuterspirale').filter(p => /^stein_/.test(p.m)).map(p => { const g = D.geo(K, p), a = g.attributes.position; return [a.array, a.count / 3]; });
  P.length = 0;
  P.push(...stein);
  for (const h of [0.05, 0.13, 0.3, 0.45, 0.6]) {
    const n = 240,
      L = Array.from({ length: n }, (_, i) => trifft((i / n) * 2 * Math.PI, h)),
      luecken = [];
    // runs of directions in which nothing stands
    const start = L.findIndex((v, i) => v !== null && L[(i + n - 1) % n] === null);
    if (start >= 0)
      for (let i = 0, lang = 0; i <= n; i++) {
        const v = L[(start + i) % n];
        if (v === null && i < n) lang++;
        else {
          if (lang) luecken.push(lang);
          lang = 0;
        }
      }
    const breit = luecken.filter(l => l * ((2 * Math.PI) / n) * 0.35 > 0.03);
    assert.ok(breit.length <= 1, `at ${h} m: ${breit.length} gaps wider than 3 cm (${breit.map(l => (l * 360) / n + '°')}) – only where it begins or ends`);
  }
  // and it rises: the wall is higher the further in one goes
  const hoch = r => Math.max(...stein.flatMap(([T, n]) => Array.from({ length: n * 3 }, (_, i) => (Math.abs(Math.hypot(T[i * 3] - c[0], T[i * 3 + 2] - c[1]) - r) < 0.05 ? T[i * 3 + 1] : 0))));
  assert.ok(hoch(0.85) < 0.3 && hoch(0.55) > 0.3 && hoch(0.28) > 0.6, [0.85, 0.55, 0.28].map(hoch).join(' '));
});

test('what lies on a seat or a table touches it', () => {
  // rays from above through the triangles of the built things (the models are measured by hand, gb_szenen.js)
  const oben = (id, x, y, zmax) => {
    const { box, P } = netz(id),
      cx = (box.min.x + box.max.x) / 2,
      cz = (box.min.z + box.max.z) / 2;
    let h = null;
    for (const [T, n, an] of P) {
      if (an) continue;
      for (let i = 0; i < n * 9; i += 9) {
        const X = x + cx,
          Z = -y + cz,
          ar = (T[i + 3] - T[i]) * (T[i + 8] - T[i + 2]) - (T[i + 5] - T[i + 2]) * (T[i + 6] - T[i]);
        if (Math.abs(ar) < 1e-10) continue;
        const u = ((X - T[i]) * (T[i + 8] - T[i + 2]) - (Z - T[i + 2]) * (T[i + 6] - T[i])) / ar,
          w = ((T[i + 3] - T[i]) * (Z - T[i + 2]) - (T[i + 5] - T[i + 2]) * (X - T[i])) / ar;
        if (u < 0 || w < 0 || u + w > 1) continue;
        const z = T[i + 1] + u * (T[i + 4] - T[i + 1]) + w * (T[i + 7] - T[i + 1]);
        if (z < zmax && (h === null || z > h)) h = z;
      }
    }
    return h;
  };
  const fehler = [],
    gesehen = new Set();
  for (const Z of GBSZENEN.LISTE)
    for (const g of [0, 1, 2])
      for (const t of GBSZENEN.baue(Z.id, { g, k: 0 }).teile) {
        if (t.typ !== 'ding') continue;
        const unten = D.byId.get(t.o.moebel[0].d);
        if (!unten.bau) continue;
        for (const m of t.o.moebel.slice(1)) {
          const key = [unten.id, m.d, m.x, m.y].join('|');
          if (gesehen.has(key)) continue;
          gesehen.add(key);
          // (the highest of a few points under it, below its own top)
          const q = D.byId.get(m.d).mass,
            H0 = [0, -0.3, 0.3].flatMap(a => [0, -0.3, 0.3].map(b => oben(unten.id, m.x + a * q[0], m.y + b * q[2], m.z + 0.12))).filter(v => v !== null),
            z = Math.max(...H0);
          if (!H0.length || m.z - z > 0.03 || z - m.z > 0.07) fehler.push(`${Z.id}: ${m.d} on ${unten.id} at ${m.z}, the thing's top is ${z.toFixed(3)}`);
        }
      }
  assert.deepEqual(fehler, []);
});

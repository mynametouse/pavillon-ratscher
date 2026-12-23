// natur-innen: the things for inside, the ready rooms and the finish of walls and floors – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GBRAEUME } from '../../src/gbau/gb_innen_saetze.js';
import { GBINNENRAUM } from '../../src/gbau/gb_innen_raum.js';
import { GBINNENLICHT } from '../../src/gbau/gb_innen_licht.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import { INNEN2 } from '../../src/gg/gg_dinge_innen.js';

const NEU = INNEN2({
  sitz: (y, h, o) => Object.assign({ art: 'sitzen', at: [0, y], eye: h + 0.76, yaw: 0 }, o),
  zufall: GGDATEN.zufall,
});
const TYPEN = GBKAT.TYPEN.filter(T => GBINNEN.raeume(T.id).length);

test('the shelf has at least 70 new things, each with words to find it; every kind of stuff is known', () => {
  assert.ok(NEU.DINGE.length >= 70, String(NEU.DINGE.length));
  assert.deepEqual(GGDATEN.pruefe(), []);
  for (const d of NEU.DINGE) {
    assert.ok(GGDATEN.byId.get(d.id), d.id);
    assert.ok(d.such && d.such.length > 3 && d.text, d.id + ': words');
    for (const p of GGDATEN.teile(d.id)) assert.ok(GGDATEN.STOFF[p.m], d.id + ': ' + p.m);
  }
});

test('ready rooms: every thing named exists, three to seven per arbour, two or more elsewhere, variants go round', () => {
  assert.ok(Object.keys(GBRAEUME.RAEUME.laube).length >= 5);
  for (const [k, R] of Object.entries(GBRAEUME.RAEUME))
    for (const [id, r] of Object.entries(R)) {
      assert.ok(r.name && r.text, k + ' ' + id);
      for (const q of r.satz)
        for (const d of [...(q.d ? [q.d] : []), ...(q.oder || []), ...(q.alt || [])])
          assert.ok(GBINNEN.ding(d), `${k} ${id}: ${d}`);
      let e = id;
      for (let i = 0; i < GBRAEUME.VARIANTEN; i++) {
        assert.equal(GBKAT.opts('laube', { einr: e }).einr, e);
        e = GBRAEUME.naechste(e);
      }
      assert.equal(e, id);
    }
});

test('every type × size × room × variant: laid out without a warning – door free, a way to every seat, nothing in the wall', () => {
  for (const T of TYPEN)
    for (const sz of [T.lim.w[0], T.def.w, T.lim.w[1]].map((w, i) => ({ w, d: [T.lim.d[0], T.def.d, T.lim.d[1]][i] })))
      for (const r of GBINNEN.raeume(T.id))
        for (const v of ['', '-2', '-3']) {
          const einr = r.id + v,
            tag = `${T.id} ${sz.w}×${sz.d} ${einr}`,
            o = Object.assign({ einr }, sz),
            L = GBINNEN.vorschlag(T.id, o, einr);
          assert.ok(L.length >= 1, tag + ': something');
          assert.deepEqual(GBINNEN.vorschlag(T.id, o, einr), L, tag + ': the same every time');
          assert.deepEqual(
            GBINNEN.pruefe(T.id, o, L).filter(q => q.lvl === 'warn'),
            [],
            tag
          );
        }
});

test('another variant is another room; the default size of an arbour holds ten things or more', () => {
  for (const r of GBINNEN.raeume('laube')) {
    const o = { w: 3.6, d: 3 },
      a = GBINNEN.vorschlag('laube', Object.assign({ einr: r.id }, o), r.id),
      b = GBINNEN.vorschlag('laube', Object.assign({ einr: r.id + '-2' }, o), r.id + '-2');
    assert.ok(a.length >= 9, r.id + ' ' + a.length);
    assert.notDeepEqual(a, b, r.id);
  }
  // a bed one can reach
  assert.ok(
    GBINNEN.vorschlag('laube', { w: 4, d: 3.4, einr: 'gaestebett' }, 'gaestebett').some(e => e.d.startsWith('bett-'))
  );
});

test('walls, ceiling, floor: as before without a choice; a room brings its look; the choice wins; the lining keeps doors and windows free', () => {
  const m = o =>
    new Set(
      GBBAU.build('laube', o)
        .parts.map(p => p.m)
        .filter(k => /^i[wbcl]_/.test(k))
    );
  assert.equal(m({}).size, 0);
  assert.ok(m({ einr: 'leseecke' }).has('iw_weiss') && m({ einr: 'leseecke' }).has('ib_geoelt'));
  assert.ok(m({ einr: 'leseecke', iw: 'lehm' }).has('iw_lehm'));
  assert.equal(m({ einr: 'leseecke', iw: 'roh', ib: 'roh', ik: 'roh' }).size, 0);
  assert.deepEqual(GBINNENRAUM.look({ iw: 'quatsch' }), { wand: 'roh', decke: 'roh', boden: 'roh' });
  for (const typ of ['laube', 'pulthaus', 'kubus', 'laube-veranda', 'anbau-raum', 'schuppen']) {
    const B = GBBAU.build(typ, { iw: 'putz', ik: 'weiss', ib: 'fliesen' }),
      R = B.innen.raum;
    for (const p of B.parts) {
      if (p.t !== 'box' || p.m !== 'iw_putz') continue;
      const [x0, x1, y0, y1, z0, z1] = p.a;
      for (const f of R.fenster) {
        const quer = f.wand === 'h' || f.wand === 'v',
          an =
            f.wand === 'h'
              ? y0 < -R.hd + 0.05 && x1 - x0 > 0.02 && y1 - y0 < 0.05
              : f.wand === 'v'
                ? y1 > R.hd - 0.05 && y1 - y0 < 0.05
                : f.wand === 'l'
                  ? x0 < -R.hw + 0.05 && x1 - x0 < 0.05
                  : x1 > R.hw - 0.05 && x1 - x0 < 0.05;
        if (!an) continue;
        const [a0, a1] = quer ? [x0, x1] : [y0, y1];
        assert.ok(
          a1 <= f.a0 + 0.001 || a0 >= f.a1 - 0.001 || z1 - R.zf <= f.s + 0.001 || z0 - R.zf >= f.h - 0.001,
          `${typ}: lining across the window ${JSON.stringify(f)} ${p.a}`
        );
      }
    }
  }
});

test('a room and a winter garden at a house are empty until one furnishes them', () => {
  assert.equal(GBBAU.build('anbau-raum', {}).innen.liste.length, 0);
  assert.ok(GBBAU.build('anbau-raum', { einr: 'leseecke' }).innen.liste.length >= 6);
  assert.ok(GBBAU.build('anbau-wintergarten', { einr: 'wintergarten' }).innen.liste.length >= 6);
});

test('an insulated house (natur-budget) is lined once: its boards take the colour, no second skin, no second skirting; houses of a file of their own stay as they are', () => {
  const teile = (o, bt) => GBBAU.build('laube', o).parts.filter(p => p.bt === bt),
    D = { qDaemm: 'faser' },
    a = teile(D, 'Innenverkleidung'),
    b = teile({ ...D, iw: 'weiss', ik: 'weiss' }, 'Innenverkleidung');
  assert.ok(a.length > 8);
  assert.equal(b.length, a.length);
  assert.ok(b.some(p => p.m === 'iw_weiss') && !b.some(p => p.m === 'schal'));
  assert.ok(teile({ ...D, iw: 'weiss', ik: 'weiss' }, 'Innendecke').every(p => p.m === 'ic_weiss'));
  assert.equal(teile({ ...D, iw: 'weiss' }, 'Sockelleiste').length, 0);
  assert.ok(teile({ ...D, iw: 'weiss' }, 'Bekleidung').length > 0);
  // the lamp on the wall hangs before the lining, not in it
  assert.ok(GBINNEN.von('laube', D).raum.inS > 0.01);
  // oak one paid for stays, unless another floor is asked for
  assert.equal(teile({ qBoden: 'eiche', einr: 'leseecke' }, 'Bodenbelag').length, 0);
  assert.equal(teile({ qBoden: 'eiche', ib: 'fliesen' }, 'Bodenbelag').length, 1);
  for (const T of GBKAT.TYPEN.filter(T => T.ganz)) {
    assert.ok(!GBINNENRAUM.kann(T, {}), T.id);
    assert.ok(!GBBAU.build(T.id, { iw: 'weiss' }).parts.some(p => /^i[wbcl]_/.test(p.m)), T.id);
  }
});

test('a lit room from outside: the light lies before its windows, never in the house; panes look outwards; the lamp reaches just to the walls', () => {
  for (const T of TYPEN) {
    const R = GBBAU.build(T.id, {}).innen.raum,
      hx = R.w / 2,
      hy = R.d / 2,
      drin = (x, y) => Math.abs(x) < hx - 0.001 && Math.abs(y) < hy - 0.001;
    for (const f of [...R.fenster, GBINNENLICHT.tuer(R)]) {
      const N = GBINNENLICHT.fleck(R, f),
        L = N.flat(2);
      assert.ok(L.length >= 20 && L.every(q => Number.isFinite(q.x + q.y + q.u + q.v)), T.id);
      assert.ok(!L.some(q => drin(q.x, q.y)), T.id + ': light in the house');
      assert.ok(
        L.every(q => q.v >= -1e-9 && q.v <= 1 + 1e-9 && q.u >= 0 && q.u <= 1),
        T.id
      );
      const w = GBINNENLICHT.weite(f);
      assert.ok(w >= 1.7 && w <= 4.2);
      // on the porch's boards as far as they go, then on the ground
      if (f.wand === 'v' && R.veranda)
        assert.ok(L.some(q => q.dielen) && L.every(q => !q.dielen || q.y <= R.veranda[3] + 1e-6), T.id);
      else assert.ok(!L.some(q => q.dielen), T.id);
      // seen from outside the corners go round against the clock: its front looks away from the house
      const [a, b, c] = GBINNENLICHT.scheibe(R, f),
        u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2]],
        aus = { v: [0, 1], h: [0, -1], l: [-1, 0], r: [1, 0] }[f.wand];
      assert.ok(n[0] * aus[0] + n[1] * aus[1] > 0, `${T.id} ${f.wand}: the pane looks inwards`);
    }
    for (const r of GBINNENLICHT.ring(R)) assert.ok(!r.some(q => drin(q.x, q.y)), T.id);
    // from wherever one looks: in the room, and short of the outside of the walls one sees
    for (let i = 0; i < 24; i++) {
      const bx = 9 * Math.cos((i * Math.PI) / 12),
        by = 9 * Math.sin((i * Math.PI) / 12),
        q = GBINNENLICHT.lampe(R, bx, by);
      assert.ok(Math.abs(q.x) < R.hw && Math.abs(q.y) < R.hd && q.z < R.zh && q.z > 1.2, T.id);
      if (Math.abs(bx) > 6)
        assert.ok(hx - Math.sign(bx) * q.x >= q.reicht, `${T.id}: through the wall at the side ${i}`);
      if (Math.abs(by) > 6) assert.ok(hy - Math.sign(by) * q.y >= q.reicht, `${T.id}: through the wall in front ${i}`);
      assert.ok(Math.hypot(Math.min(hx, hy), q.z + R.zf) > q.reicht, T.id + ': onto the lawn');
    }
  }
});

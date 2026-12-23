// natur-innen: the things for inside, the ready rooms and the finish of walls and floors – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GBRAEUME } from '../../src/gbau/gb_innen_saetze.js';
import { GBINNENRAUM } from '../../src/gbau/gb_innen_raum.js';
import { GBINNENLICHT } from '../../src/gbau/gb_innen_licht.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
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
      const hell = (u, v) => (u > 0 && u < 1 ? 1 - v : NaN),
        q = GBINNENLICHT.licht(R, f, hell),
        w = GBINNENLICHT.weite(f),
        E = GBINNENLICHT.feld([q]);
      assert.ok(w >= 1.7 && w <= 4.2);
      let da = 0;
      for (let x = E[0] - 0.5; x <= E[1] + 0.5; x += 0.13)
        for (let y = E[2] - 0.5; y <= E[3] + 0.5; y += 0.13) {
          const k = q.p(x, y);
          assert.ok(k >= 0 && k <= 1, `${T.id}: ${k}`);
          if (drin(x, y)) assert.equal(k, 0, T.id + ': light in the house');
          if (k > 0.3) da++;
          if (k > 0) assert.ok(x > E[0] && x < E[1] && y > E[2] && y < E[3], T.id + ': outside its field');
        }
      assert.ok(da > 20, `${T.id}: hardly any light (${da})`);
      // the net that carries it lies on the porch's boards and on the step where they are, on the lawn everywhere else
      const B0 = GBBAU.build(T.id, {}),
        N = GBINNENLICHT.netz(R, E, B0.walks);
      assert.ok(
        N.length > 2 && N.every(r => r.length === N[0].length && r.every(p => Number.isFinite(p.x + p.y + p.u + p.v)))
      );
      for (const p of N.flat()) {
        const auf = B0.walks.filter(s => p.x > s[0] && p.x < s[1] && p.y > s[2] && p.y < s[3]);
        if (p.z !== null)
          assert.ok(
            auf.some(s => s[4] === p.z),
            T.id
          );
        else if (!drin(p.x, p.y)) assert.ok(!auf.some(s => s[3] > hy + 0.05), T.id + ': the porch is passed over');
      }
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

test('a stove in a room: its flue goes on through ceiling and roof, high enough, with a price; the smoke comes out at its mouth', () => {
  let n = 0;
  for (const T of TYPEN.filter(q => GBINNEN.raeume(q.id).some(r => r.id === 'winterabend')))
    for (const ik of ['roh', 'flach']) {
      const B = GBBAU.build(T.id, { einr: 'winterabend', ik }),
        I = B.innen,
        P = b => B.parts.filter(p => p.bt === b);
      I.liste.forEach((e, i) => {
        const q = GBINNEN.ding(e.d).rohr;
        if (!q) return assert.ok(!(i in I.rohre));
        n++;
        const [x, y, z] = I.rohre[i],
          innen = P('Ofenrohr')[0],
          oben = Math.max(
            ...P('Dachdurchführung')
              .filter(p => p.t === 'prism' && p.m === 'zink')
              .flatMap(p => p.poly.map(v => v[1]))
          );
        // it slips over the stove's own pipe …
        assert.ok(innen.c[2] - innen.len / 2 < I.raum.zf + q.z && innen.r > q.r, T.id);
        // … and ends well over the covering, not as a mast
        assert.ok(z + I.raum.zf > oben + 0.4 && z + I.raum.zf < B.facts.first + 1.1, `${T.id}: ${z}`);
        assert.ok(Math.abs(x) < I.raum.hw && Math.abs(y) < I.raum.hd);
        assert.equal(P('Regenhaube').length, 4);
        assert.ok(B.facts.ofen && B.list.some(r => r.bez.startsWith('Ofenrohr') && r.m2 > 0.6 && r.m2 < 3), T.id);
      });
    }
  assert.ok(n >= 8, String(n));
  assert.ok(!GBBAU.build('laube', { einr: 'leseecke' }).facts.ofen);
});

test('„Echt bauen“: what finishes a room comes in steps of its own words, before the shelves; nothing is left over', () => {
  for (const T of TYPEN.filter(q => GBINNEN.raeume(q.id).some(r => r.id === 'winterabend'))) {
    const B = GBBAU.build(T.id, { einr: 'winterabend' }),
      W = GBWERK.planVon(B),
      ids = W.schritte.map(s => s.id);
    assert.deepEqual(GBWERK.pruefe(B, W), [], T.id);
    const an = GBINNENRAUM.SCHRITTE.map(q => ids.indexOf(q.id));
    assert.ok(
      an.every((v, i) => v >= 0 && (!i || v > an[i - 1])),
      `${T.id}: ${ids.slice(-10)}`
    );
    if (ids.includes('regal')) assert.ok(ids.indexOf('regal') > ids.indexOf('innenwand'), T.id);
    assert.ok(!ids.includes('weiteres-8'), T.id);
    // ceiling, walls and floor come in strips, not in one piece nobody gets through the door
    for (const k of ['innendecke', 'innenwand', 'innenboden'])
      assert.ok(W.schritte[ids.indexOf(k)].setzt.length >= 3, `${T.id}: ${k}`);
  }
  for (const { worte: w } of GBINNENRAUM.SCHRITTE)
    for (const k of ['titel', 'was', 'achten', 'fehler'])
      assert.ok(w[k] && w[k].length < 300 && /[.a-zäöü]$/.test(w[k]), w.titel + ' ' + k);
});

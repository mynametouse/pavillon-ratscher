// what is known of a house's look goes before the guess (src/grund/bau/bau_aussehen.js, bau_look.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AUSSEHEN } from '../../src/grund/bau/bau_aussehen.js';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
import { BAUNETZ } from '../../src/grund/bau/bau_netz.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { ABLAGE } from '../../src/grund/ablage/ablage.js';
import { TEILEN } from '../../src/grund/ablage/teilen.js';
import { GRUND } from '../../src/grund/grund_schema.js';
const f = BAUNETZ.farbe;
const haus = (i = 0, o = {}) => ({
  id: 'h' + i,
  typ: 'haus',
  grundriss: [[i * 3, 0], [i * 3 + 11, 0], [i * 3 + 11, 8.5], [i * 3, 8.5]], // prettier-ignore
  traufe: 3.2,
  first: 7.4,
  dach: 'sattel',
  funktion: 'wohnhaus',
  ...o,
});
const nah = (a, b, was) => a.forEach((v, k) => assert.ok(Math.abs(v - b[k]) < 1e-6, `${was}: ${a} against ${b}`));

test('only known materials, colours and measures are taken from a packet or a link', () => {
  const { pruef } = AUSSEHEN;
  assert.equal(pruef(null), null);
  assert.equal(pruef('klinker'), null);
  assert.equal(pruef({}), null);
  assert.equal(pruef({ wand: { stoff: 'gold', farbe: 'red' }, tuer: 'url(x)', sprossen: 7, laeden: true, fenster: { b: -1 } }), null); // prettier-ignore
  assert.deepEqual(
    pruef({ wand: { stoff: 'klinker', farbe: '#8F5C4B', mehr: 1 }, dach: { farbe: '#333333' }, fremd: 1 }),
    {
      wand: { stoff: 'klinker', farbe: '#8f5c4b' },
      dach: { farbe: '#333333' },
    }
  );
  assert.deepEqual(pruef({ laeden: false, giebel: false, sprossen: 0 }), { giebel: false, sprossen: 0, laeden: false });
  assert.deepEqual(pruef({ fenster: { b: 1.4, h: 9, bruestung: 0 } }), { fenster: { b: 1.4, bruestung: 0 } });
});

test('what is known stands in the look, everything else stays as it was guessed', () => {
  for (let i = 0; i < 60; i++) {
    const d = haus(i),
      G = BAULOOK.von(d, { land: 'BY' }),
      L = BAULOOK.von({ ...d, aussehen: { tuer: '#2f4a3c' } }, { land: 'BY' });
    nah(L.tuer, f('#2f4a3c'), 'the door');
    assert.deepEqual({ ...L, tuer: 0 }, { ...G, tuer: 0 });
    // (nonsense changes nothing)
    assert.deepEqual(BAULOOK.von({ ...d, aussehen: { wand: { stoff: 'x' } } }, { land: 'BY' }), G);
  }
});

test('a wall of another material brings what belongs to it: plinth, window sills, corner boards, timbers', () => {
  let backstein = 0,
    balken = 0;
  for (let i = 0; i < 200; i++) {
    const d = haus(i, { traufe: 2.9 + (i % 7) * 0.4 }),
      wie = aussehen => BAULOOK.von({ ...d, aussehen }, { land: ['SH', 'HE', 'BY', 'BE'][i % 4] }),
      G = wie(undefined);
    backstein += G.wand.stoff === 'klinker';
    balken += !!G.fachwerk;
    const K = wie({ wand: { stoff: 'klinker', farbe: '#8f5c4b' } });
    assert.equal(K.wand.stoff, 'klinker');
    nah(K.wand.farbe, f('#8f5c4b'), 'bricks');
    assert.equal(K.sockel.stoff, 'klinker');
    assert.ok(K.sockel.farbe[0] < K.wand.farbe[0]);
    assert.ok(!K.fachwerk && !K.faschen && !K.eck && !K.giebel);
    const H = wie({ wand: { stoff: 'holz' } });
    assert.equal(H.wand.stoff, 'holz');
    assert.ok(H.eck && !H.fachwerk && !H.faschen && H.sockel.stoff !== 'klinker');
    const P = wie({ wand: { stoff: 'putz', farbe: '#ffffff' } });
    assert.equal(P.wand.stoff, 'putz');
    assert.ok(!P.fachwerk && !P.eck && P.sockel.stoff !== 'klinker');
    assert.ok(
      P.wand.farbe.every(v => v > 0.7 && v < 0.9),
      'a white wall in the sun throws back four fifths'
    );
    const W = wie({ wand: { stoff: 'fachwerk' } });
    assert.ok(W.wand.stoff === 'putz' && W.fachwerk && W.fachwerk.farbe.length === 3);
    // the height of the plinth is a measure of the house (its doors stand on it), not a matter of taste
    for (const L of [K, H, P, W]) assert.equal(L.sockel.hoehe, G.sockel.hoehe);
    // only the colour: the material stays, a timbered house keeps its timbers
    const C = wie({ wand: { farbe: '#ccdfc2' } });
    assert.equal(C.wand.stoff, G.wand.stoff);
    assert.equal(!!C.fachwerk, !!G.fachwerk);
  }
  assert.ok(backstein > 10 && balken > 3, `${backstein} brick houses and ${balken} timbered ones among the guesses`);
});

test('the roof: chosen before photo before lot, the colour alone leaves the tiles', () => {
  const d = haus(3, { dachfarbe: '#8f4a34' });
  nah(BAULOOK.von(d).dach.farbe, f('#8f4a34'), 'from the photo');
  const L = BAULOOK.von({ ...d, aussehen: { dach: { farbe: '#434549' } } });
  assert.equal(L.dach.stoff, 'ziegel');
  nah(L.dach.farbe, f('#434549'), 'as chosen');
  assert.equal(BAULOOK.von({ ...d, aussehen: { dach: { stoff: 'schiefer' } } }).dach.stoff, 'schiefer');
});

test('windows, shutters, gable and plinth', () => {
  const d = haus(5),
    wie = a => BAULOOK.von({ ...d, aussehen: a }, { land: 'BW' });
  assert.equal(wie({ laeden: false }).laeden, null);
  const L = wie({ laeden: '#3f5a46', rahmen: '#3b3f43', sprossen: 2, sockel: '#6f6c69', fenster: { b: 1.6 } });
  nah(L.laeden, f('#3f5a46'), 'shutters');
  assert.equal(L.rollladen, false);
  nah(L.rahmen, f('#3b3f43'), 'frames');
  assert.equal(L.sprossen, 2);
  nah(L.sockel.farbe, f('#6f6c69'), 'plinth');
  assert.equal(L.fenster.b, 1.6);
  assert.equal(L.fenster.h, wie(undefined).fenster.h);
  assert.equal(wie({ giebel: { stoff: 'holz' } }).giebel.stoff, 'holz');
  assert.equal(wie({ giebel: false }).giebel, null);
});

test('a house can be built in every look one can choose', () => {
  let n = 0;
  for (const [i, o] of [
    [1, {}],
    [2, { dach: 'flach', first: 3.4 }],
    [3, { funktion: 'garage', traufe: 2.5, first: 2.7, dach: 'flach' }],
    [4, { funktion: 'schuppen', traufe: 2.1, first: 2.9 }],
    [5, { funktion: 'scheune', traufe: 4, first: 8 }],
    [6, { dach: 'walm', traufe: 5.6, first: 9 }],
    [7, { funktion: 'überdachung', traufe: 2.4, first: 2.6, dach: 'flach' }],
  ]) {
    const d = haus(i, o),
      R = AUSSEHEN.wahl(d, BAULOOK.von(d));
    assert.ok(R.length, d.funktion);
    for (const r of R)
      for (const w of r.wahl) {
        const N = BAUHAUS.netz({ ...d, aussehen: AUSSEHEN.mit(null, r.id, w.wert) }, { hoehe: () => 0, fein: true, land: 'BE' }); // prettier-ignore
        let t = 0;
        for (const [stoff, q] of N.teile) {
          t += q.idx.length;
          assert.ok(q.pos.every(Number.isFinite) && q.col.every(Number.isFinite), `${d.funktion} ${r.id} ${stoff}`);
        }
        assert.ok(t > 100);
        n++;
      }
  }
  assert.ok(n > 200, `${n} looks`);
});

test('to choose from: what belongs to such a building, each with a name, what is chosen marked', () => {
  const ids = (o, a) => {
      const d = haus(8, { ...o, aussehen: a });
      return AUSSEHEN.wahl(d, BAULOOK.von(d)).map(r => r.id);
    },
    W = ids({});
  assert.ok(['wand', 'wandfarbe', 'dach', 'dachfarbe', 'rahmen', 'sprossen', 'laeden', 'tuer'].every(k => W.includes(k)), W.join()); // prettier-ignore
  assert.ok(!W.includes('tor'));
  const G = ids({ funktion: 'garage', traufe: 2.5, first: 2.7, dach: 'flach' });
  assert.ok(G.includes('tor') && !G.includes('laeden') && !G.includes('sprossen'), G.join());
  for (const o of [{}, { funktion: 'garage' }, { funktion: 'schuppen', traufe: 2.1 }]) {
    const d = haus(9, { ...o, aussehen: { wand: { stoff: 'holz', farbe: '#8a3a2c' } } });
    for (const r of AUSSEHEN.wahl(d, BAULOOK.von(d))) {
      assert.ok(r.name && r.wahl.length > 1, r.id);
      for (const w of r.wahl) assert.ok(w.name && (w.hex === undefined || /^#[0-9a-f]{6}$/.test(w.hex)), `${r.id}: ${JSON.stringify(w)}`); // prettier-ignore
      assert.equal(new Set(r.wahl.map(w => w.name)).size, r.wahl.length, `${r.id}: a name twice`);
      assert.ok(r.wahl.filter(w => w.an).length <= 1, r.id);
    }
    const an = id =>
      (
        AUSSEHEN.wahl(d, BAULOOK.von(d))
          .find(r => r.id === id)
          .wahl.find(w => w.an) || {}
      ).wert;
    assert.equal(an('wand'), 'holz');
    assert.equal(an('wandfarbe'), '#8a3a2c');
    assert.equal(an(o.funktion === 'garage' ? 'tor' : 'tuer'), null); // (as guessed)
  }
});

test('one part is chosen, changed and taken back; nothing chosen is nothing kept', () => {
  const { mit } = AUSSEHEN;
  let a = mit(null, 'wand', 'klinker');
  assert.deepEqual(a, { wand: { stoff: 'klinker' } });
  a = mit(a, 'wandfarbe', '#8f5c4b');
  assert.deepEqual(a, { wand: { stoff: 'klinker', farbe: '#8f5c4b' } });
  // (another material: the colour of the bricks does not go onto the boards)
  assert.deepEqual(mit(a, 'wand', 'holz'), { wand: { stoff: 'holz' } });
  a = mit(mit(a, 'laeden', false), 'tuer', '#2f4a3c');
  assert.deepEqual(a, { wand: { stoff: 'klinker', farbe: '#8f5c4b' }, laeden: false, tuer: '#2f4a3c' });
  assert.deepEqual(mit(a, 'wand', null), { laeden: false, tuer: '#2f4a3c' });
  assert.equal(mit(mit(mit(a, 'wand', null), 'laeden', null), 'tuer', null), null);
  assert.deepEqual(a, { wand: { stoff: 'klinker', farbe: '#8f5c4b' }, laeden: false, tuer: '#2f4a3c' }, 'the one before is left as it was'); // prettier-ignore
  assert.equal(mit(null, 'wand', 'gold'), null);
});

test('the look goes with the garden: in the packet, in the link, and what was chosen in the garden with its plan', () => {
  const p = JSON.parse(fs.readFileSync(new URL('../../planer/beispiele/hang.json', import.meta.url), 'utf8')),
    h = p.bestand.find(d => d.typ === 'haus'),
    a = { wand: { stoff: 'klinker', farbe: '#8f5c4b' }, laeden: false, sprossen: 1 },
    von = q => q.bestand.find(d => d.id === h.id).aussehen;
  h.aussehen = a;
  const q = GRUND.lies(p).paket;
  assert.deepEqual(von(q), a);
  q.entwurf = { v: 1, stand: 5, lager: { 'haus-aussehen-v1': JSON.stringify({ [h.id]: { tuer: '#7b2f2a' } }) } };
  const r = TEILEN.ausLink(TEILEN.alsLink(q, { basis: 'https://example.org/planer/' }).link).paket;
  assert.deepEqual(von(r), a);
  assert.deepEqual(JSON.parse(r.entwurf.lager['haus-aussehen-v1']), { [h.id]: { tuer: '#7b2f2a' } });
  assert.ok(ABLAGE.WICHTIG.includes('haus-aussehen-v1'), 'a garden whose house was painted is another garden');
  for (const x of ['klinker', 5, [], { wand: { stoff: 'gold' } }]) {
    h.aussehen = x;
    assert.ok(!('aussehen' in GRUND.lies(p).paket.bestand.find(d => d.id === h.id)), JSON.stringify(x));
  }
});

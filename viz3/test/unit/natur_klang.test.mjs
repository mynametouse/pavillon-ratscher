// Unit test of natur-klang without a browser: who sings when (year, day, weather), which step a ground makes, which roof and which crown sounds how
// (audio/klang_rein.js); the birds' voices and the footsteps as numbers – pitch where the kind sings, no click at the ends, no two alike, quick enough
// (audio/klang_voegel.js, audio/klang_schritte.js).
// Run: node --test viz3/test/unit/natur_klang.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KLANGREIN as K } from '../../src/audio/klang_rein.js';
import { KLANGVOGEL as V } from '../../src/audio/klang_voegel.js';
import { KLANGSCHRITT as F } from '../../src/audio/klang_schritte.js';
import { KLANGWETTER as R } from '../../src/audio/klang_wetter.js';

// days in the garden (minutes of the day, summer time where it holds)
const MAI = { doy: 140, auf: 315, unter: 1263 },
  DEZ = { doy: 357, auf: 497, unter: 978 },
  OKT = { doy: 293, auf: 472, unter: 1085 };
const um = (T, min) => ({ ...T, min }),
  arten = (T, min, W) =>
    K.stunde(um(T, min), W)
      .filter(e => e.v > 0.05)
      .map(e => e.art);

test('the concert of a May morning begins in the right order', () => {
  const beginn = art => {
    for (let m = 180; m < 420; m++) if (K.gesang(art, um(MAI, m)).v > 0) return MAI.auf - m;
    return -99;
  };
  const vor = Object.fromEntries(
    ['hausrotschwanz', 'singdrossel', 'rotkehlchen', 'amsel', 'kohlmeise', 'zilpzalp', 'buchfink'].map(a => [
      a,
      beginn(a),
    ])
  );
  const reihe = Object.keys(vor);
  for (let i = 1; i < reihe.length; i++)
    assert.ok(vor[reihe[i - 1]] > vor[reihe[i]], reihe[i - 1] + ' before ' + reihe[i] + ' ' + JSON.stringify(vor));
  assert.ok(Math.abs(vor.rotkehlchen - 50) < 3 && Math.abs(vor.amsel - 45) < 3 && Math.abs(vor.buchfink - 10) < 3);
});
test('noon is quiet, the blackbird has the evening, the owl the night', () => {
  const morgen = K.chor(um(MAI, 330)),
    mittag = K.chor(um(MAI, 790));
  assert.ok(morgen > 0.9 && mittag < 0.6 * morgen, morgen + ' ' + mittag);
  assert.ok(K.gesang('amsel', um(MAI, 1240)).v > 4 * K.gesang('amsel', um(MAI, 790)).v);
  assert.equal(K.gesang('amsel', um(MAI, 1240)).lage, 'abend');
  assert.deepEqual(
    arten(OKT, 1320).filter(a => a !== 'kranich'),
    ['waldkauz']
  );
  assert.equal(K.gesang('waldkauz', um(OKT, 720)).v, 0);
});
test('winter is almost silent, nobody sings who is in Africa', () => {
  assert.ok(K.chor(um(DEZ, 740)) < 0.12);
  for (const a of ['zilpzalp', 'moenchsgrasmuecke', 'rauchschwalbe', 'mauersegler', 'kuckuck', 'hausrotschwanz']) {
    for (let m = 0; m < 1440; m += 20) {
      const g = K.gesang(a, um(DEZ, m));
      assert.ok(g.v === 0 && g.ruf === 0, a + ' in December');
    }
  }
  assert.ok(K.gesang('amsel', um(DEZ, 985)).ruf > 0.5, 'the blackbird scolds at dusk');
});
test('frogs: warm evenings of early summer, until after midnight, never a voice of the choir', () => {
  const v = (doy, min, W) =>
    (K.stunde({ doy, min, auf: 300, unter: 1290 }, W).find(e => e.art === 'teichfrosch') || { v: 0 }).v;
  assert.ok(v(160, 1330, { temp: 18 }) > 0.9 && v(160, 800, { temp: 20 }) > 0.2);
  assert.ok(v(160, 1330, { temp: 5 }) === 0 && v(260, 1330, { temp: 18 }) === 0 && v(80, 1330, { temp: 18 }) === 0);
  assert.equal(K.chor({ doy: 160, min: 1400, auf: 300, unter: 1290 }), 0);
});
test('cranes pass in October and March only', () => {
  assert.ok(K.gesang('kranich', um(OKT, 900)).v > 0.4);
  for (const doy of [20, 140, 200, 250])
    assert.equal(K.gesang('kranich', { doy, min: 800, auf: 400, unter: 1200 }).v, 0);
});
test('rain, wind and a thunderstorm silence them', () => {
  const s = W => K.stunde(um(MAI, 330), W).reduce((a, e) => a + e.v, 0),
    ruhig = s({ regen: 0, wind: 1 });
  assert.ok(s({ regen: 3, wind: 1 }) < 0.3 * ruhig);
  assert.ok(s({ regen: 0, wind: 14 }) < 0.4 * ruhig);
  assert.ok(s({ regen: 0, wind: 1, gewitter: true }) < 0.1 * ruhig);
});
test('a step for every ground, changed by rain, snow, frost and leaves', () => {
  const b = o => (K.belag({ t: 'boden', nass: 0, schnee: 0, frost: 0, laub: 0, ...o }) || {}).art;
  for (const [art, soll] of Object.entries({
    kies: 'kies',
    splitt: 'splitt',
    mulch: 'mulch',
    platten: 'platten',
    tritt: 'platten',
    gras: 'gras',
    wiese: 'wiese',
    erde: 'erde',
    waldboden: 'nadeln',
    wasser: 'wasser',
  }))
    assert.equal(b({ art }), soll, art);
  assert.equal(b({ t: 'holz', art: 'bohlen', hohl: true }), 'steg');
  assert.equal(b({ t: 'holz', dach: true }), 'diele');
  assert.equal(b({ t: 'holz', dach: true, hohl: true }), 'steg');
  assert.equal(b({ t: 'stein' }), 'platten');
  assert.equal(K.belag({ t: 'leiter' }), null);
  assert.equal(b({ art: 'gras', schnee: 0.9 }), 'schnee');
  assert.equal(b({ art: 'gras', frost: 0.8 }), 'reif');
  assert.equal(b({ art: 'gras', laub: 1 }), 'laub');
  assert.equal(b({ art: 'erde', nass: 0.9 }), 'matsch');
  assert.equal(b({ art: 'platten', dach: true, schnee: 1, nass: 1 }), 'platten');
  for (const art of new Set(Object.values(K.BELAG))) assert.ok(F.ARTEN[art], 'there is a sound for ' + art);
});
test('farther away: softer, duller, more echo in it; leaves take the treble', () => {
  const a = K.gehoer(10),
    b = K.gehoer(80),
    c = K.gehoer(80, { laub: 20 });
  assert.ok(a.v > 5 * b.v && a.lp > b.lp && b.lp > c.lp);
  assert.ok(b.hall / b.v > 3 * (a.hall / a.v));
  assert.ok(K.gehoer(0.1).v < 2.5);
});
test('roofs and crowns', () => {
  assert.equal(K.dach('well'), 'blech');
  assert.equal(K.dach('ziegel'), 'ziegel');
  assert.equal(K.dach('glas'), 'glas');
  assert.equal(K.krone('aspen', { laub: 1 }).art, 'flirr');
  assert.equal(K.krone('pine', { laub: 0 }).art, 'nadel');
  assert.equal(K.krone('oakA', { laub: 0.8, gelb: 0.9 }).art, 'trocken');
  assert.equal(K.krone('ash', { laub: 0 }).art, 'kahl');
});

// ---------------- the voices ----------------
// the strongest frequency (Hz) of the loudest part, by a small Fourier transform
function hoehe(x, SR) {
  const N = 2048;
  let best = 0,
    at = 0;
  for (let i = 0; i + N < x.length; i += N) {
    let s = 0;
    for (let k = 0; k < N; k++) s += x[i + k] * x[i + k];
    if (s > best) ((best = s), (at = i));
  }
  let bm = 0,
    bf = 0;
  for (let f = 150; f < 9000; f += 25) {
    let re = 0,
      im = 0;
    for (let k = 0; k < N; k++) {
      const w = 0.5 - 0.5 * Math.cos((6.2832 * k) / N),
        p = (6.2832 * f * k) / SR;
      re += (x[at + k] || 0) * w * Math.cos(p);
      im += (x[at + k] || 0) * w * Math.sin(p);
    }
    const m = re * re + im * im;
    if (m > bm) ((bm = m), (bf = f));
  }
  return bf;
}
// (from the sonograms of real recordings, viz3/extra/natur-klang/QUELLE.md)
const TON = {
  amsel: [1500, 3100],
  rotkehlchen: [2200, 8700],
  kohlmeise: [2800, 5400],
  blaumeise: [4200, 8400],
  zilpzalp: [3300, 7600],
  buchfink: [1800, 7000],
  zaunkoenig: [2800, 8500],
  ringeltaube: [380, 620],
  kuckuck: [480, 760],
  buntspecht: [400, 3700],
  waldkauz: [700, 1050],
  rabenkraehe: [700, 2600],
  eichelhaeher: [1200, 5200],
  goldammer: [3600, 7600],
  gruenspecht: [1650, 2450],
  teichfrosch: [1300, 2500],
  mauersegler: [5000, 7200],
  haussperling: [2300, 5900],
  hausrotschwanz: [3300, 7400],
  feldlerche: [2300, 7300],
  singdrossel: [1900, 7400],
  moenchsgrasmuecke: [1800, 6600],
  kranich: [450, 4000],
};
test('every bird sings at its pitch, never twice the same, and without a click', () => {
  for (const art of Object.keys(V.ARTEN)) {
    const R = V.zufall(art.length * 13 + 3),
      b = Object.assign(V.vogel(art, 5), { frau: false }), // (the female owl calls „ku-witt“, the male hoots)
      seen = new Set();
    for (let i = 0; i < 4; i++) {
      const P = V.strophe(b, R, { lage: 'morgen' }),
        x = V.ganz(P);
      let pk = 0;
      for (const v of x) {
        assert.ok(Number.isFinite(v), art);
        pk = Math.max(pk, Math.abs(v));
      }
      assert.ok(pk > 0.05 && pk < 12, art + ' peak ' + pk);
      assert.ok(Math.abs(x[0]) < 0.02 && Math.abs(x[x.length - 1]) < 0.02, art + ' starts and ends in silence');
      assert.ok(P.dauer > 0.15 && P.dauer < 16, art + ' lasts ' + P.dauer);
      assert.ok(P.laut > -40 && P.laut < 6, art + ' loudness ' + P.laut);
      let h = 0;
      for (let k = 0; k < x.length; k += 7) h = (h * 31 + Math.round(x[k] * 1e4)) | 0;
      assert.ok(!seen.has(h), art + ' sings anew');
      seen.add(h);
      if (TON[art] && i === 0) {
        const f = hoehe(x, V.SR);
        assert.ok(f >= TON[art][0] && f <= TON[art][1], art + ' at ' + f + ' Hz');
      }
    }
  }
});
test('the shape of the songs: length of a strophe, two notes of the cuckoo, the roll of the woodpecker', () => {
  const R = V.zufall(9),
    mittel = (art, n = 12) => {
      const b = Object.assign(V.vogel(art, 3), { frau: false });
      let s = 0;
      for (let i = 0; i < n; i++) s += V.strophe(b, R, { lage: 'morgen' }).dauer;
      return s / n;
    };
  const f = mittel('buchfink');
  assert.ok(f > 2 && f < 3.2, 'chaffinch ' + f);
  const z = mittel('zaunkoenig');
  assert.ok(z > 3 && z < 6.5, 'wren ' + z);
  const w = mittel('waldkauz');
  assert.ok(w > 5 && w < 9, 'tawny owl ' + w);
  const s = V.strophe(V.vogel('buntspecht', 2), R, { lage: 'morgen' }),
    schlaege = new Set(s.S.filter(q => q[0] === 1).map(q => q[1]));
  assert.ok(
    schlaege.size >= 9 && schlaege.size <= 18 && s.dauer < 1.1,
    'drum roll: ' + schlaege.size + ' blows in ' + s.dauer
  );
  const k = V.strophe(V.vogel('kuckuck', 2), R, {}).S,
    [a, b] = [k[0][2][2][1], k[1][2][2][1]];
  assert.ok(b / a > 0.76 && b / a < 0.86, 'a minor to a major third down: ' + b / a);
});
test('sounds are computed in slices, and quickly', () => {
  const P = V.strophe(V.vogel('feldlerche', 1), V.zufall(4), { lage: 'morgen' }),
    r = V.rechner(P);
  let n = 0;
  while (!r.weiter(0)) if (++n > 5000) break;
  assert.ok(n > 40 && n < 5000, 'slices ' + n);
  const y = V.ganz(Object.assign({}, P));
  assert.equal(r.x.length, y.length);
  for (let i = 0; i < y.length; i += 997) assert.equal(r.x[i], y[i]);
});
test('footsteps: as loud as they should be, no click, no two alike', () => {
  const R = V.zufall(21);
  for (const art of Object.keys(F.ARTEN)) {
    let letzt = null;
    for (let i = 0; i < 3; i++) {
      const x = F.schritt(art, R, { nass: i / 2, lauf: i / 2 });
      let pk = 0,
        gleich = letzt && letzt.length === x.length;
      for (let k = 0; k < x.length; k++) {
        assert.ok(Number.isFinite(x[k]), art);
        pk = Math.max(pk, Math.abs(x[k]));
        if (gleich && x[k] !== letzt[k]) gleich = false;
      }
      assert.ok(pk <= 0.98 && pk > 0.03, art + ' peak ' + pk);
      assert.ok(Math.abs(x[0]) < 0.01 && Math.abs(x[x.length - 1]) < 0.01, art + ' ends quietly');
      assert.ok(!gleich, art + ' is another step');
      assert.ok(x.length < F.SR * 0.6);
      letzt = x;
    }
  }
});

// ---------------- rain, wind, rooms ----------------
test('rain: louder and denser with its amount; no rain, no sound', () => {
  assert.equal(K.regen(0).v, 0);
  let vor = 0;
  for (const mm of [0.2, 1, 4, 12]) {
    const r = K.regen(mm);
    assert.ok(r.v > vor, mm + ' mm/h');
    vor = r.v;
    const e = r.w.reduce((a, w) => a + w * w, 0);
    assert.ok(Math.abs(e - 1) < 0.02, 'the shares add up in power: ' + e);
  }
  assert.ok(K.regen(0.2).w[0] > 0.95 && K.regen(12).w[2] > 0.95);
});
test('wind: 6 dB and more from a breeze to a fresh wind, nothing in a calm', () => {
  assert.ok(K.windLaut(0.4) < -70);
  assert.ok(K.windLaut(8) - K.windLaut(2) > 12 && K.windLaut(18) < -14);
});
test('walls keep the garden out, an open door lets it in', () => {
  for (const w of Object.keys(K.WAND)) {
    const zu = K.raum(w, 0),
      halb = K.raum(w, 0.5),
      auf = K.raum(w, 1);
    assert.ok(zu.v < halb.v && halb.v < auf.v && zu.lp < halb.lp && halb.lp < auf.lp, w);
  }
  assert.ok(K.raum('holz', 0).v < K.raum('glas', 0).v && K.raum('holz', 0).lp < 700);
});
// the middle of a sound's energy (Hz), by the zero crossings of the loop
const mitte = x => {
  let n = 0;
  for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 !== x[i] < 0) n++;
  return (n * R.SR) / (2 * x.length);
};
// (after recordings, viz3/extra/natur-klang/QUELLE.md: taut cloth is dry and bright, not deep; a pane drums from 250 Hz to 2 kHz and only rings on top; tin
// reaches highest)
test('every covering has its own sound: tin brightest, tiles hiss, cloth dry, shingles dull, a green roof dullest', () => {
  const f = Object.fromEntries(
    ['glas', 'ziegel', 'blech', 'schindel', 'plane', 'gruen'].map(a => [a, mitte(R.ganz(a, 1))])
  );
  assert.ok(
    ['glas', 'ziegel', 'plane'].every(a => f[a] > 1.6 * f.schindel && f[a] < f.blech) && f.gruen < f.schindel,
    JSON.stringify(f)
  );
});
test('every crown has its own wind: the aspen brighter than the oak, the needles far below', () => {
  const f = Object.fromEntries(['flirr', 'laubwind', 'nadel', 'kahl'].map(a => [a, mitte(R.ganz(a))]));
  assert.ok(f.flirr > f.laubwind && f.laubwind > 1.5 * f.nadel && f.kahl < f.laubwind, JSON.stringify(f));
});
test('loops: no seam, no overload, a downpour louder than single drops; made in slices', () => {
  for (const art of Object.keys(R.ARTEN)) {
    const x = R.ganz(art, 1);
    let pk = 0,
      e = 0,
      sprung = 0; // the largest step from one sample to the next
    for (let i = 0; i < x.length; i++) {
      assert.ok(Number.isFinite(x[i]), art);
      pk = Math.max(pk, Math.abs(x[i]));
      e += x[i] * x[i];
      if (i) sprung = Math.max(sprung, Math.abs(x[i] - x[i - 1]));
    }
    const rms = 10 * Math.log10(e / x.length);
    assert.ok(pk <= 0.96 && pk > 0.05, art + ' peak ' + pk);
    assert.ok(Math.abs(rms - R.ARTEN[art].db) < 1.5, art + ' ' + rms.toFixed(1) + ' dB');
    assert.ok(Math.abs(x[0] - x[x.length - 1]) <= sprung, art + ' closes without a jump');
  }
  const laut = d => R.ganz('blech', d).reduce((a, v) => a + v * v, 0);
  assert.ok(laut(0) < laut(1) && laut(1) < laut(2));
  const r = R.schleife('nadel');
  let n = 0;
  while (!r.weiter(0)) if (++n > 5000) break;
  assert.ok(n > 20 && n < 5000, 'slices ' + n);
});
test('drops and cracks: short, clean', () => {
  const Z = V.zufall(3);
  for (const x of [
    ...['stein', 'boden', 'wasser', 'laub', 'blech'].map(a => R.tropfen(a, Z)),
    R.knacken('feuer', Z),
    R.knacken('holz', Z),
  ]) {
    assert.ok(x.length < R.SR * 0.4 && Math.abs(x[x.length - 1]) < 0.005);
    assert.ok(x.every(v => Math.abs(v) <= 0.98));
  }
});

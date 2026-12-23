// natur-verweilen: quiet pieces for the garden – notes that fit, no known tune, no loop, and how they sound: as numbers
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGMUSIKREIN as M } from '../../src/gg/gg_musik_rein.js';

const IDS = M.STIMMUNGEN.map(s => s.id);

test('three moods with a name and a line', () => {
  assert.deepEqual(
    M.STIMMUNGEN.map(s => s.name),
    ['Gitarre im Garten', 'Leises Klavier', 'Abendruhe']
  );
  for (const s of M.STIMMUNGEN) assert.ok(s.zeile && s.zeile.length > 8);
});

test('every piece: in order, in its range, in its key, long enough, slow', () => {
  for (const id of IDS)
    for (let seed = 1; seed <= 40; seed++) {
      const S = M.stueck(id, seed),
        [grund, modus] = S.tonart,
        leiter = M.LEITER[modus];
      assert.ok(S.dauer > 80 && S.dauer < 400, `${id} ${seed}: ${S.dauer}`);
      assert.ok(S.bpm >= 40 && S.bpm <= 84, String(S.bpm));
      assert.ok(S.L.length > 60, String(S.L.length));
      let t = 0,
        fremd = 0;
      for (const e of S.L) {
        assert.ok(e.t >= t, 'in order');
        t = e.t;
        assert.ok(e.v > 0 && e.v <= 1 && e.d > 0 && Math.abs(e.p) <= 1);
        for (const m of Array.isArray(e.m) ? e.m : [e.m]) {
          assert.ok(Number.isInteger(m) && m >= 28 && m <= 91, `${id} ${seed}: ${m}`);
          if (!leiter.includes((((m - grund) % 12) + 12) % 12)) fremd++;
        }
      }
      assert.equal(fremd, 0, `${id} ${seed}: ${fremd} notes outside its key`);
      // never crowded: at most seven tones begin within half a second
      for (let i = 7; i < S.L.length; i++)
        assert.ok(S.L[i].t - S.L[i - 7].t > 0.5 || i > S.L.length - 9, `${id} ${seed} at ${S.L[i].t}`);
    }
});

test('no two alike, and the same number gives the same piece', () => {
  for (const id of IDS) {
    const spur = n =>
        JSON.stringify(
          M.stueck(id, n)
            .L.slice(0, 40)
            .map(e => [e.m, Math.round(e.t * 4)])
        ),
      alle = new Set(Array.from({ length: 60 }, (_, i) => spur(i + 1)));
    assert.equal(alle.size, 60);
    assert.equal(spur(7), spur(7));
    // a rest between them
    for (let i = 0; i < 20; i++) assert.ok(M.pause(id, i) >= 5 && M.pause(id, i) <= 16);
  }
});

test('no known tune: the upper voice never walks one of the openings everybody knows', () => {
  assert.ok(Object.keys(M.BEKANNT).length >= 12);
  // it would be found: C D E F G G in any key, in the middle of something else
  assert.equal(M.klingtWie([70, 65, 67, 69, 70, 72, 72, 60]), 'Alle meine Entchen');
  assert.equal(M.klingtWie([76, 75, 76, 75, 76, 71, 74, 72, 69]), 'Für Elise');
  assert.equal(M.klingtWie([60, 64, 61, 70, 66]), null);
  for (const id of IDS)
    for (let seed = 1; seed <= 150; seed++)
      assert.equal(M.klingtWie(M.oben(M.stueck(id, seed).L)), null, `${id} ${seed}`);
});

test('the tones: finite, begin and end at nothing, in tune', () => {
  for (const [i, m] of [
    ['saite', 64],
    ['bass', 40],
    ['klavier', 72],
    ['glas', 76],
  ]) {
    const x = M.ton(i, m, 0.6, 3);
    assert.ok(x.length > 8000, i);
    let sp = 0;
    for (const v of x) {
      assert.ok(Number.isFinite(v));
      sp = Math.max(sp, Math.abs(v));
    }
    assert.ok(sp > 0.05 && sp <= 1.2, `${i} ${sp}`);
    assert.ok(Math.abs(x[0]) < sp * 0.05 && Math.abs(x.at(-1)) < sp * 0.01, `${i}: ${x[0]} … ${x.at(-1)}`);
    // the note itself, measured by its own repetition (a second of it, a moment after the pluck)
    const sr = i === 'bass' || i === 'flaeche' ? M.SRF : M.SR,
      sra = x.sr || sr,
      f = M.hz(m),
      a = Math.round(0.25 * sra),
      n = Math.round(0.35 * sra),
      kor = T => {
        let s = 0,
          p = 0,
          q = 0;
        const g = Math.floor(T),
          r = T - g;
        for (let k = a; k < a + n; k++) {
          const y = x[k + g] * (1 - r) + x[k + g + 1] * r;
          s += x[k] * y;
          p += x[k] * x[k];
          q += y * y;
        }
        return s / Math.sqrt(p * q);
      };
    let best = [0, 0];
    for (const rate of new Set([M.SR, M.SRF]))
      for (let c = -30; c <= 30; c += 2) {
        const k = kor(rate / (f * Math.pow(2, c / 1200)));
        if (k > best[0]) best = [k, c];
      }
    assert.ok(best[0] > 0.8 && Math.abs(best[1]) <= 12, `${i} ${m}: ${best[1]} cent, ${best[0].toFixed(2)}`);
  }
});

test('worked out in slices a long tone is the same as in one go', () => {
  for (const [i, m, d] of [
    ['klavier', 60, 3],
    ['flaeche', [48, 55, 64], 4],
    ['glas', 79, 2],
  ]) {
    const g = M.werk(i, m, 0.6, d);
    let n = 0,
      r = g.next();
    while (!r.done) {
      n++;
      r = g.next();
    }
    if (i !== 'glas') assert.ok(n >= 12, `${i}: ${n} slices`);
    const flach = x => (Array.isArray(x) ? [...x[0], ...x[1]] : [...x]);
    assert.deepEqual(flach(r.value).slice(0, 20000), flach(M.ton(i, m, 0.6, d, true)).slice(0, 20000));
  }
});

test('mixed: quiet, no overload, warm, no crackle between the notes', () => {
  for (const [id, seed] of [
    ['gitarre', 3],
    ['klavier', 2],
    ['abend', 4],
  ]) {
    const { l, r, sr, stueck } = M.rechne(id, seed, { bis: 14 });
    let spitze = 0,
      leistung = 0,
      gleich = 0;
    for (let i = 0; i < l.length; i++) {
      assert.ok(Number.isFinite(l[i]) && Number.isFinite(r[i]));
      spitze = Math.max(spitze, Math.abs(l[i]), Math.abs(r[i]));
      leistung += l[i] * l[i] + r[i] * r[i];
      gleich += l[i];
    }
    const db = 10 * Math.log10(leistung / (2 * l.length));
    assert.ok(spitze > 0.08 && spitze < 0.8, `${id}: peak ${spitze.toFixed(2)}`);
    assert.ok(db > -36 && db < -19, `${id}: ${db.toFixed(1)} dB`);
    assert.ok(Math.abs(gleich / l.length) < 0.003, `${id}: no direct current`);
    // a crackle: a bend in the curve far sharper than all round it – allowed only where a string is plucked
    const n = Math.round(0.02 * sr),
      on = stueck.L.map(e => e.t);
    let fremd = 0;
    const k2 = i => Math.abs(l[i] - 2 * l[i - 1] + l[i - 2]);
    for (let a = 2; a + n < l.length; a += n) {
      let s = 0,
        mx = 0,
        wo = 0;
      for (let i = a; i < a + n; i++) {
        const v = k2(i);
        s += v;
        if (v > mx) {
          mx = v;
          wo = i;
        }
      }
      if (mx > (12 * s) / n && mx > 0.01) {
        const t = wo / sr;
        if (!on.some(o => t - o > -0.01 && t - o < 0.05)) fremd++;
      }
    }
    assert.equal(fremd, 0, `${id}: crackles`);
  }
});

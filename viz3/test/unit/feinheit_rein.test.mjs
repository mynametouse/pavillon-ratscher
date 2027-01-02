// planer/scharf (2.1.2027): how finely the moving picture is drawn, and whether a coarser one brought anything (render/feinheit_rein.js). Everything here is reckoned: a device is a function
// that says how long it takes for a picture at a step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEINREIN } from '../../src/render/feinheit_rein.js';
import { UEBERSETZER } from '../../src/grund/sprache/uebersetzer.js';
const { regler, dichte, zeilen, median, mitte, N } = FEINREIN;
const SCHLAG = 1000 / 60;

// the rule as it was until 2 January 2027 (render/render.js motionTrack), to keep a laptop's numbers
function alteRegel(letzte) {
  const M = { lastT: 0, buf: [], lastUp: -1e9, lastDown: -1e9, upWait: 5000 };
  return {
    bild(now, level, film = false) {
      const dt = now - M.lastT;
      M.lastT = now;
      if (dt > 0 && dt < 250) M.buf.push(dt);
      if (M.buf.length < 30) return level;
      const b = M.buf.sort((p, q) => p - q),
        med = b[b.length >> 1];
      M.buf = [];
      const tiefst = film ? 3 : letzte;
      if (film && level > tiefst) return tiefst;
      if (med > (film ? 42 : 20.5) && level < tiefst) {
        if (now - M.lastUp < 4000) M.upWait = Math.min(60000, M.upWait * 2);
        M.lastDown = now;
        return level + 1;
      }
      if (med < 17.6 && level > 0 && now - M.lastDown > M.upWait && now - M.lastUp > 2500) {
        M.lastUp = now;
        return level - 1;
      }
      return level;
    },
    takt() {},
    arbeit() {},
  };
}
// a device moves for so long: kosten(step, s) ms a picture; ganz: a screen that shows whole beats only; ruhe: it stood still for a second before → [[s, step] …] every change
function laufe(r, { kosten, stufe, sek, schlag = SCHLAG, ganz = false, ruhe = true, arbeit = 5, film = false }) {
  let t = 1000;
  const V = [[0, stufe]];
  if (ruhe) for (let i = 0; i < 60; i++) r.takt(schlag + (i % 7 === 0 ? 9 : 0.1 * (i % 3)));
  for (const t0 = t; t - t0 < sek * 1000;) {
    const k = kosten(stufe, (t - t0) / 1000);
    t += ganz ? schlag * Math.max(1, Math.ceil(k / schlag - 1e-6)) : Math.max(schlag, k);
    r.arbeit(typeof arbeit === 'function' ? arbeit(stufe) : arbeit);
    const n = r.bild(t, stufe, film);
    if (n !== stufe) V.push([(t - t0) / 1000, (stufe = n)]);
  }
  return V;
}
const stufen = V => V.map(v => v[1]).join(' '),
  // how much of the time the picture was coarser than at the start
  anteil = (V, sek) => V.reduce((s, [t, l], i) => s + (l > V[0][1] ? (V[i + 1] ? V[i + 1][0] : sek) - t : 0), 0) / sek;
const LAPTOP = [1.4, 1.0, 0.85, 0.72, 0.6, 0.5]; // (step 0: with all effects)

test('a laptop whose card is the bottleneck goes the same way at the same moments as before', () => {
  for (const fest of [2, 5])
    for (const ms of [10, 14, 18, 22, 26, 30, 36, 44, 60])
      for (const von of [0, 1, 2, 3, 4]) {
        const kosten = l => fest + ms * LAPTOP[l] ** 2,
          o = { kosten, stufe: von, sek: 90 };
        assert.deepEqual(
          laufe(regler({ letzte: 5 }), o),
          laufe(alteRegel(5), o),
          `${ms} ms, from step ${von}, ${fest} ms that do not hang on the points`
        );
      }
});

test('a laptop that gets slower and quicker again: as before, with the longer and longer wait before a finer try', () => {
  const kosten = (l, s) => 2 + (s > 20 && s < 45 ? 34 : 19) * LAPTOP[l] ** 2,
    o = { kosten, stufe: 1, sek: 240 };
  const neu = laufe(regler({ letzte: 5 }), o);
  assert.deepEqual(neu, laufe(alteRegel(5), o));
  assert.ok(neu.length > 6, stufen(neu));
});

test('a film keeps to step 3 and to thirty pictures a second, as before', () => {
  for (const ms of [30, 50, 70, 120]) {
    const o = { kosten: l => ms * LAPTOP[l] ** 2, stufe: 1, sek: 20, film: true };
    assert.deepEqual(laufe(regler({ letzte: 5 }), o), laufe(alteRegel(5), o), ms + ' ms');
  }
  assert.equal(regler({ letzte: 5 }).S.probe, null);
  const r = regler({ letzte: 5 });
  let l = 5;
  for (let i = 1; i <= N + 1; i++) l = r.bild(1000 + i * 17, l, true);
  assert.equal(l, 3, 'a film that begins at a coarser step is brought up to step 3');
});

test('the laptop of 20 December (26 ms of work for every picture): it used to end at half the resolution, now it stays sharp', () => {
  const o = { kosten: () => 27, stufe: 2, sek: 120, arbeit: 26 };
  assert.equal(laufe(alteRegel(5), o).at(-1)[1], 5);
  const V = laufe(regler({ letzte: 5 }), o);
  assert.equal(V.at(-1)[1], 2);
  assert.ok(anteil(V, 120) < 0.06, 'coarser for ' + Math.round(anteil(V, 120) * 100) + ' % of the time');
});

test('an iPhone that saves its battery calls thirty times a second: nothing is tried at all', () => {
  const r = regler({ letzte: 4, erste: 1 }),
    V = laufe(r, { kosten: () => 9, stufe: 1, sek: 120, schlag: 2 * SCHLAG, arbeit: 9 });
  assert.equal(stufen(V), '1');
  assert.equal(r.stand().warum, 'takt');
  assert.equal(
    stufen(laufe(alteRegel(5), { kosten: () => 9, stufe: 3, sek: 10, schlag: 2 * SCHLAG })),
    '3 4 5',
    'this is what happened on the iPhone'
  );
});

test('… also when it has not stood still yet; and once it has, and the browser turns out to be quicker, it is the device after all', () => {
  const r = regler({ letzte: 4, erste: 1 }),
    o = {
      kosten: l => 30 * [0, 1.5, 1.25, 1, 0.8][l] ** 2 * 0.44,
      stufe: 1,
      sek: 6,
      schlag: SCHLAG,
      ganz: true,
      arbeit: 6,
    };
  assert.equal(
    stufen(laufe(r, { ...o, ruhe: false })),
    '1',
    'even pictures, little work: taken for the browser’s own beat'
  );
  assert.ok(laufe(r, o).at(-1)[1] > 1, 'it stood still for a second: the browser can do sixty');
});

test('a step that brings nothing is taken back, and the next trial waits longer each time', () => {
  const r = regler({ letzte: 4, erste: 1 }),
    V = laufe(r, { kosten: l => 34 - l * 0.4, stufe: 1, sek: 400, arbeit: 30 });
  // two steps down, judged, back to where it was
  assert.match(stufen(V), /^1 2 3 1( 2 3 1)*$/);
  const beginn = V.filter((v, i) => i && V[i - 1][1] === 1 && v[1] === 2).map(v => v[0]),
    pause = beginn.slice(1).map((t, i) => t - beginn[i]);
  assert.ok(pause.length >= 3 && pause[0] > 30 && pause[1] > 60 && pause[2] > 120, pause.map(Math.round).join(', '));
  assert.ok(anteil(V, 400) < 0.03, 'coarser for ' + (anteil(V, 400) * 100).toFixed(1) + ' % of the time');
  const s = r.stand();
  assert.deepEqual(
    [s.warum, Math.round(s.vorher), Math.round(s.nachher), s.zurueck],
    ['umsonst', 34, 33, beginn.length]
  );
});

test('… unless it gets much worse meanwhile: then it is another view, and points may be what costs there', () => {
  const kosten = (l, s) => (s < 12 ? 30 : 8 + 70 * ([0, 1.5, 1.25, 1, 0.8][l] / 1.5) ** 2),
    V = laufe(regler({ letzte: 4, erste: 1 }), { kosten, stufe: 1, sek: 30, arbeit: 8 });
  assert.equal(V.filter(v => v[0] < 12).at(-1)[1], 1, 'nothing helped there');
  assert.equal(V.at(-1)[1], 4, stufen(V));
});

test('a phone whose card cannot keep up finds its step, on a screen that shows whole beats only as well', () => {
  const P = [2, 1.5, 1.25, 1, 0.8];
  for (const ganz of [false, true])
    for (const [ms, soll] of [
      [14, 1],
      [22, 2],
      [30, 3],
      [45, 4],
      [90, 4],
    ]) {
      const r = regler({ letzte: 4, erste: 1 }),
        V = laufe(r, { kosten: l => 1 + ms * (P[l] / 1.5) ** 2, stufe: 1, sek: 12, ganz }),
        am = V.filter(v => v[0] < 9).at(-1)[1];
      assert.ok(
        ganz ? Math.abs(am - soll) <= 1 : am === soll,
        `${ms} ms, ${ganz ? 'whole beats' : 'any'}: step ${am}, ${stufen(V)}`
      );
      if (soll > 1) assert.equal(r.stand().warum === 'umsonst', false);
    }
});

test('a second of slow pictures (the flight from one view to the other) changes nothing on a phone; two in a row do', () => {
  const kosten = (l, s) => (s % 6 < 1 ? 36 : 12),
    o = { kosten, stufe: 1, sek: 40 };
  assert.equal(stufen(laufe(regler({ letzte: 4, erste: 1, geduld: 2 }), o)), '1');
  assert.ok(laufe(regler({ letzte: 4, erste: 1 }), o).length > 1);
  const V = laufe(regler({ letzte: 4, erste: 1, geduld: 2 }), { kosten: l => 45 - 7 * l, stufe: 1, sek: 20 });
  assert.ok(V[1][0] > 1.9 && V[1][0] < 3 && V[2][0] - V[1][0] < 1.3 && V.at(-1)[1] === 4, JSON.stringify(V));
});

// somebody walks and turns round: what he sees takes now longer, now not so long, by a fifth and more, whatever step it is drawn at
function gang(r, { fest, punkte, sek = 300, saat = 1 }) {
  let z = saat * 7919 + 13;
  const P = [2, 1.5, 1.25, 1, 0.8],
    wuerfel = () => (z = (z * 1664525 + 1013904223) % 4294967296) / 4294967296,
    phase = 6 * wuerfel(),
    weile = 5 + 6 * wuerfel();
  let block = 0,
    bis = 0;
  return laufe(r, {
    kosten: (l, s) => {
      if (s > bis) [block, bis] = [0.3 * (wuerfel() - 0.5), s + 1 + 3 * wuerfel()];
      const w = 1 + 0.22 * Math.sin((6.28 * s) / weile + phase) + block + 0.15 * (wuerfel() - 0.5);
      return (fest + punkte * (P[l] / 1.5) ** 2) * w + (wuerfel() < 0.02 ? 40 * wuerfel() : 0);
    },
    stufe: 1,
    sek,
    arbeit: 6,
  });
}
const mittelAnteil = (o, f) => {
  let s = 0;
  for (let saat = 1; saat <= 40; saat++) s += f(gang(regler({ letzte: 4, erste: 1, geduld: 2, ...o }), { ...o, saat }));
  return s / 40;
};

test('who turns round sees other things a second later: a phone is not taken in by that, and keeps its points where they cost nothing', () => {
  for (const fest of [24, 32, 43]) {
    const o = { fest, punkte: 2 };
    assert.ok(
      mittelAnteil(o, V => anteil(V, 300)) > 0.5,
      `${fest} ms: without the second look it gives them up most of the time`
    );
    const mit = mittelAnteil({ ...o, gegen: true }, V => anteil(V, 300));
    assert.ok(mit < 0.15, `${fest} ms: coarser for ${Math.round(mit * 100)} % of the time`);
  }
});

test('… and where they do cost, it finds its step all the same, and stays there', () => {
  const P = [2, 1.5, 1.25, 1, 0.8];
  for (const [punkte, soll] of [
    [22, 1.25],
    [30, 1],
    [45, 0.8],
  ]) {
    // how finely it draws on the average once ten seconds are over
    const fein = mittelAnteil(
      { fest: 2, punkte, gegen: true },
      V => V.reduce((s, [t, l], i) => s + P[l] * Math.max(0, (V[i + 1] ? V[i + 1][0] : 300) - Math.max(10, t)), 0) / 290
    );
    assert.ok(fein < soll + 0.15, `${punkte} ms a picture at 1.5: ${fein.toFixed(2)}, and ${soll} would do`);
  }
});

test('a step that seemed to help is checked against the sharper one; what was given up is asked for again, later and later', () => {
  // points cost: 1.5 takes 40 ms, 1.25 28, 1 19
  const V = laufe(regler({ letzte: 4, erste: 1, gegen: true }), {
    kosten: l => [0, 40, 28, 19, 15][l],
    stufe: 1,
    sek: 20,
  });
  assert.equal(stufen(V), '1 2 1 2 3', 'down, back once, and then it is believed');
  // a view in which only the first second was slow by itself
  const W = laufe(regler({ letzte: 4, erste: 1, gegen: true }), {
    kosten: (l, s) => (s < 1.4 ? 40 : 30),
    stufe: 1,
    sek: 28,
  });
  assert.equal(stufen(W), '1 2 1');
  // the card cannot do better at the coarsest step either: a finer one is asked for after 45 s, then after 90, then after 180
  const X = laufe(regler({ letzte: 4, erste: 1, gegen: true }), { kosten: l => 90 - 13 * l, stufe: 4, sek: 400 }),
    fein = X.filter(v => v[1] === 3).map(v => v[0]);
  assert.ok(fein.length === 3 && fein[1] - fein[0] > 88 && fein[2] - fein[1] > 175, JSON.stringify(X));
  // … and where that takes no longer it stays there, and goes on
  const Y = laufe(regler({ letzte: 4, erste: 1, gegen: true }), { kosten: () => 30, stufe: 4, sek: 200, arbeit: 25 });
  assert.equal(Y.at(-1)[1], 1, JSON.stringify(Y));
});

test('the floor of 0.8 is taken only where it brings something', () => {
  // (from 1.25 on nothing is to be won: two steps are tried, and it goes back to there, not to the floor)
  const V = laufe(regler({ letzte: 4, erste: 1 }), { kosten: l => (l < 2 ? 44 : 28), stufe: 1, sek: 25, arbeit: 9 });
  assert.equal(stufen(V), '1 2 3 4 2');
});

test('thirty a second on a quick device: there is time for the finest step', () => {
  const V = laufe(regler({ letzte: 4, erste: 1 }), { kosten: () => 20, stufe: 3, sek: 30, schlag: 2 * SCHLAG });
  assert.equal(V.at(-1)[1], 1, stufen(V));
});

test('chosen by hand: measured, never changed', () => {
  const r = regler({ letzte: 5 });
  for (let i = 1; i < 200; i++) assert.equal(r.bild(1000 + i * 40, 2, false, true), 2);
  assert.deepEqual([r.stand().warum, Math.round(r.stand().med)], ['hand', 40]);
});

test('somebody else changes the step while one is on trial: the trial is off', () => {
  const r = regler({ letzte: 4, erste: 1 });
  let t = 1000,
    l = 1;
  for (let i = 0; i <= N; i++) l = r.bild((t += 30), l);
  assert.equal(l, 2);
  for (let i = 0; i < N; i++) l = r.bild((t += 30), 1);
  assert.equal(r.stand().zurueck, 0);
});

test('the browser’s beat: a dozen calls in a row with no picture between them, in Safari’s whole milliseconds and with one that comes late', () => {
  const r = regler({ letzte: 4, erste: 1 }),
    reihe = (ms, n) => {
      for (let i = 0, a = 0; i < n; i++) {
        // (the fifth comes 20 ms late, and the next the earlier for it)
        const b = Math.round((i + 1) * ms + (i === 5 ? Math.min(20, ms - 4) : 0));
        r.takt(b - a);
        a = b;
      }
    };
  reihe(SCHLAG, 11);
  assert.equal(r.S.schlag, 0, 'not yet');
  reihe(SCHLAG, 12);
  assert.ok(Math.abs(r.S.schlag - SCHLAG) < 1, String(r.S.schlag));
  // rows broken off by a picture say nothing
  for (let i = 0; i < 30; i++) (reihe(8, 5), r.takt(0));
  assert.ok(Math.abs(r.S.schlag - SCHLAG) < 1, String(r.S.schlag));
  // the battery gets low: three rows later it is known
  reihe(2 * SCHLAG, 36);
  assert.ok(Math.abs(r.S.schlag - 2 * SCHLAG) < 1.5, String(r.S.schlag));
});

test('median and middle', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 3);
  // pictures after one beat and after two, half and half: the median jumps, the middle does not
  const L = (k, n = 30) => Array.from({ length: n }, (_, i) => (i < k ? 33.3 : 16.7));
  assert.deepEqual([median(L(14)), median(L(16))], [16.7, 33.3]);
  assert.ok(Math.abs(mitte(L(14)) - mitte(L(16))) < 1.5);
  assert.ok(mitte([...Array(29).fill(17), 240]) < 17.01, 'one hitch does not count');
});

// ---- how finely a phone draws
const GERAETE = {
  'iPhone 12 mini, upright': [375, 629, 3],
  'iPhone 12 mini, across with its tabs': [812, 265, 3],
  'iPhone 12 mini, from the home screen': [375, 812, 3],
  'iPhone SE': [375, 553, 2],
  'iPhone 15 Pro Max': [430, 739, 3],
  'iPhone 15 Pro Max, from the home screen': [430, 932, 3],
  'a simple Android phone': [360, 640, 2],
  Pixel: [412, 785, 2.625],
  iPad: [810, 1010, 2],
  'iPad Pro 12.9': [1024, 1292, 2],
  'iPad, half of it': [405, 1010, 2],
};

test('a phone draws 1.75 to 2 points for one of the page standing, 1.5 moving; upright and across alike', () => {
  for (const [name, [w, h, d]] of Object.entries(GERAETE)) {
    const { still, bewegt } = dichte(w, h, d),
      handy = Math.min(w, h) < 600;
    if (handy) assert.ok(still >= 1.75 && still <= 2 && bewegt[1] === 1.5, `${name}: ${still}, ${bewegt}`);
    else assert.ok(still >= 1.2 && bewegt[1] >= 1, `${name}: ${still}, ${bewegt}`);
    // finer first, never under 1 but for the floor, every step a real one
    for (let i = 1; i < bewegt.length; i++) assert.ok(bewegt[i] <= bewegt[i - 1], name + ' ' + bewegt);
    for (let i = 2; i < bewegt.length; i++) assert.ok(bewegt[i] < bewegt[i - 1] - 0.05, name + ' ' + bewegt);
    assert.ok(bewegt.slice(0, -1).every(v => v >= 1) && bewegt.at(-1) === 0.8, name + ' ' + bewegt);
    assert.deepEqual(dichte(h, w, d), { still, bewegt }, name + ' turned');
  }
  assert.deepEqual(dichte(375, 629, 3).bewegt, [2, 1.5, 1.25, 1, 0.8]);
});

test('what it costs: megabytes of the buffers a phone draws in, counted from their sizes', () => {
  // half-float colours 8 bytes a point, depth 4; the edges' two a byte each (4); the still picture's average 8; the canvas three times 4 and a depth
  const mb = ([w, h, d]) => {
      const { still, bewegt } = dichte(w, h, d),
        n = w * h;
      return (n * still ** 2 * (8 + 8 + 4 + 4 + 4 + 8 + 16) + n * bewegt[1] ** 2 * (8 + 8 + 4)) / 1e6;
    },
    // (as it was: one for one and 0.8, a depth for every buffer, two bytes for the edges, two averages)
    vorher = ([w, h]) => (w * h * (12 + 12 + 8 + 8 + 8 + 8 + 16) + w * h * 0.64 * 24) / 1e6;
  const M = Object.fromEntries(
    Object.entries(GERAETE).map(([k, v]) => [k, [Math.round(vorher(v)), Math.round(mb(v))]])
  );
  assert.ok(
    M['iPhone 12 mini, upright'][1] < 62 && M['iPhone 12 mini, from the home screen'][1] < 80,
    JSON.stringify(M)
  );
  assert.ok(
    Object.values(M).every(([a, b]) => b < 135 && b - a < 65),
    JSON.stringify(M)
  );
});

test('the simple view stays at one for one, the soft shade at one and a half; a screen that shows one for one gets no more', () => {
  assert.deepEqual(dichte(375, 629, 3, 1), { still: 1, bewegt: [1, 1, 0.8] });
  assert.equal(dichte(375, 629, 3, 1.5).still, 1.5);
  assert.equal(dichte(375, 629, 1).still, 1);
  assert.equal(dichte(0, 0, 3).still, 2);
});

test('the two lines of the report', () => {
  const b = {
    still: [750, 1258, 2],
    bewegt: [562, 943, 1.5],
    stufe: 1,
    stufen: 4,
    med: 33.3,
    rechnen: 8.6,
    takt: 33.3,
    warum: 'takt',
    vorher: 0,
    nachher: 0,
  };
  assert.deepEqual(zeilen(b), [
    'Bildpunkte: stehend 750 × 1258 (2 je Punkt der Seite), bewegt 562 × 943 (1,5), Stufe 1 von 4',
    'Bewegung: ein Bild alle 33 ms, Rechnen 9 ms je Bild, der Browser kann alle 33 ms – öfter als 30-mal in der Sekunde zeigt der Browser kein Bild',
  ]);
  assert.match(
    zeilen({ ...b, warum: 'umsonst', vorher: 34.4, nachher: 33.1 })[1],
    /weniger Bildpunkte halfen nicht \(vorher 34 ms, danach 33 ms\)$/
  );
  assert.equal(zeilen({ ...b, warum: 'neu' })[1], 'Bewegung: noch nicht gemessen');
});

test('… in English, every reason of them', () => {
  const u = UEBERSETZER.baue(
      JSON.parse(readFileSync(new URL('../../src/grund/sprache/en/garten.json', import.meta.url), 'utf8'))
    ),
    b = {
      still: [750, 1258, 2],
      bewegt: [562, 943, 1.5],
      stufe: 1,
      stufen: 4,
      med: 33.3,
      rechnen: 8.6,
      takt: 16.7,
      vorher: 34,
      nachher: 33,
    };
  assert.equal(
    u(zeilen({ ...b, warum: 'gut' })[0]),
    'Pixels drawn: standing 750 × 1258 (2 per point of the page), moving 562 × 943 (1.5), step 1 of 4'
  );
  const L = ['neu', 'hand', 'gut', 'takt', 'umsonst', 'geholfen', 'probe', 'unten'].map(warum =>
    u(zeilen({ ...b, warum })[1])
  );
  assert.equal(new Set(L).size, L.length, L.join('\n'));
  for (const z of L)
    assert.match(
      z,
      /^Moving: (not measured yet$|one picture every 33 ms, 9 ms of work for each, the browser can do one every 17 ms – [a-z])/,
      z
    );
  for (const z of L) assert.ok(!/[äöüß]|\b(der|nicht|Bild|weniger|vorher|danach|gröber)\b/.test(z), z);
});

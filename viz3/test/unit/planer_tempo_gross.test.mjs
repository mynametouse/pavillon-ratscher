// gardens on a large plot (docs/planer/tempo.md): what is asked of an outline thousands of times is asked quickly, and with the same answer to the last digit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DB, GBFORM, GBIDEEN, ROH, grundstueck, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTFORM } = await hol('entwurf/entwurf_form.js'),
  { mach } = await hol('lazy/entwurf.js');

// the big invented property the measuring tools use: 7900 m², long and narrow, a river beside it (tools/planer/tempo_dorf.py)
const gross = JSON.parse(
  execFileSync('python3', ['-c', 'import json, tempo_dorf; print(json.dumps(tempo_dorf.gross()))'], {
    cwd: fileURLToPath(new URL('../../../tools/planer', import.meta.url)),
    maxBuffer: 1 << 26,
  })
);

// a meadow as the ideas draw it: 240 corners in calm bends, sixty metres long
const wiese = Array.from({ length: 240 }, (_, i) => {
  const a = (i / 240) * 2 * Math.PI,
    r = 1 + 0.18 * Math.sin(3 * a + 0.4) + 0.07 * Math.cos(7 * a);
  return [Math.round(3000 * r * Math.cos(a)) / 100, Math.round(1700 * r * Math.sin(a)) / 100];
});
const segDist = (px, py, a, b) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    l2 = ux * ux + uy * uy,
    t = l2 ? Math.max(0, Math.min(1, ((px - a[0]) * ux + (py - a[1]) * uy) / l2)) : 0;
  return Math.hypot(a[0] + ux * t - px, a[1] + uy * t - py);
};
const alle = (P, x, y, offen) => {
  let d = Infinity;
  for (let i = 0; i < P.length - (offen ? 1 : 0); i++) d = Math.min(d, segDist(x, y, P[i], P[(i + 1) % P.length]));
  return d;
};

test('the distance from an outline in bundles is the distance from all its pieces, to the last digit', () => {
  for (const [P, offen] of [
    [wiese, false],
    [wiese.slice(0, 77), true],
    [[[0, 0], [4, 0], [4, 3], [0, 3]], false], // prettier-ignore
    [[[1, 1], [1, 1], [5, 2]], true], // prettier-ignore
  ]) {
    const R = GBFORM.randVon(P, offen);
    for (let y = -24; y <= 24; y += 0.75)
      for (let x = -40; x <= 40; x += 0.5) {
        const soll = alle(P, x, y, offen);
        assert.equal(R.nah(x, y), soll, `${x} ${y}`);
        // up to a limit: what lies farther away is only „farther away“
        const kurz = R.nah(x, y, 2.5);
        if (soll <= 2.5) assert.equal(kurz, soll);
        else assert.ok(kurz > 2.5);
        if (!offen) assert.equal(R.drin(x, y), GBFORM.drin(P, x, y), `${x} ${y} inside`);
      }
  }
});

test('an outline remembers the last row and that nothing was near: asked in any order it answers as if asked for the first time', () => {
  const R = GBFORM.randVon(wiese),
    wuerfel = (i, c) => GBFORM.rnd(i, c);
  let [x, y] = [0, 0],
    weit = 0;
  for (let i = 0; i < 6000; i++) {
    // a few steps along a row, then somewhere else; now and then back to the row before
    if (i % 7 === 0) [x, y] = [-45 + 90 * wuerfel(i, 1), -28 + 56 * wuerfel(i, 2)];
    else x += 2.4 * wuerfel(i, 3);
    const v = i % 7 === 5 ? y + 0.5 : y,
      bis = [0.6, 1.6, 4, Infinity][Math.floor(4 * wuerfel(i, 4))],
      vorn = wuerfel(i, 5) < 0.3,
      neu = GBFORM.randVon(wiese),
      d = alle(wiese, x, v);
    assert.equal(R.nah(x, v, bis), d > bis ? Infinity : d, `${x} ${v} up to ${bis}`);
    assert.equal(R.drin(x, v, vorn), neu.drin(x, v, vorn), `${x} ${v} inside`);
    if (!vorn) assert.equal(R.drin(x, v), GBFORM.drin(wiese, x, v));
    if (d > bis) weit++;
  }
  assert.ok(weit > 1000, weit + ' places with nothing near');
  // … and where an edge crosses the row is reckoned from the end that was asked for: on the last digit the two differ
  let knapp = 0;
  for (let i = 0; i < 8 * wiese.length; i++) {
    const [a, b] = [wiese[i >> 3], wiese[((i >> 3) + 1) % wiese.length]],
      v = a[1] + (b[1] - a[1]) * (0.07 + 0.11 * (i % 8)),
      q = Math.min(((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]) + a[0], ((a[0] - b[0]) * (v - b[1])) / (a[1] - b[1]) + b[0]); // prettier-ignore
    const L = [false, true].map(w => R.drin(q, v, w));
    assert.deepEqual(L, [false, true].map(w => GBFORM.randVon(wiese).drin(q, v, w))); // prettier-ignore
    if (L[0] !== L[1]) knapp++;
  }
  assert.ok(knapp > 5, knapp + ' places where it matters');
});

test('the best rectangle is the same, whether every place is weighed or only those that can win', () => {
  // free ground with holes, 60 × 90 tiles
  const M = 60,
    N = 90,
    frei = Uint8Array.from({ length: M * N }, (_, k) => (GBFORM.rnd(k, 3) > 0.004 ? 1 : 0)),
    G = {
      M,
      N,
      mod: 0.6,
      frei,
      summe: (a, b, d, e) => {
        let s = 0;
        for (let j = d; j < e; j++) for (let i = a; i < b; i++) s += frei[j * M + i];
        return s;
      },
      mitte: (a, b, d, e) => [((a + b) / 2) * 0.6, ((d + e) / 2) * 0.6],
      ecken: (a, b, d, e) => [a, b, d, e],
    },
    sonne = m => 0.4 * (0.5 + 0.5 * Math.sin(m[0] * 0.31) * Math.cos(m[1] * 0.23)),
    lage = m => 0.24 * Math.exp(-Math.hypot(m[0] - 9, m[1] - 20) / 16),
    hoch = (w, d, f) => 0.4 + 0.2 * Math.min(1, f / 30),
    bach = q => Math.min(1, Math.max(0.08, (q.m[0] - 2) / 12)),
    mass = { w: [2.4, 6], d: [2.4, 6], m2: [9, 34] };
  let n = 0,
    b = 0;
  const wert = q => (n++, sonne(q.m) + lage(q.m) + 0.2 * Math.min(1, q.m2 / 30)),
    alle = ENTFORM.rechteck(G, { ...mass, wert: q => wert(q) * bach(q) }),
    vorher = n;
  n = 0;
  const kurz = ENTFORM.rechteck(G, { ...mass, wert, hoch, lage, mal: q => (b++, bach(q)) });
  assert.deepEqual(kurz, alle);
  assert.ok(n < vorher / 10, `${n} of ${vorher} places weighed`);
  assert.ok(b < vorher / 100, `the brook asked for ${b} times`);
});

test('a plot too big to be filled is drawn once: other seeds have the same few pieces', async () => {
  const p = grundstueck(gross),
    site = (globalThis.GRUNDSTUECK = p) && ideenOrt(p),
    n = [];
  const i = await GBIDEEN.erzeugeLangsam(
    { site, db: DB, gestalt: 'abendgarten', seed: 1, zeit: 1e9 },
    s => void n.push(s)
  );
  assert.ok(
    i.items.length > 30 && i.passt.anteil < 0.24,
    `${i.items.length} things on ${Math.round(i.passt.garten)} m²`
  );
  assert.equal(n.filter(s => s === 'gelesen').length, 1);
});

test('a garden on 7900 m² takes about as much longer as it is bigger than one on 900 m²', () => {
  // (the processor's time, not the clock's: other tests run beside this one. Nine times the ground takes nine to eleven times as long, depending on the machine; before the
  // outlines came in bundles it was twenty-two times)
  const zeit = p => {
    const site = ((globalThis.GRUNDSTUECK = p), ideenOrt(p)),
      t = process.cpuUsage();
    for (const gestalt of ['bienenwiese', 'rosenbogen']) GBIDEEN.erzeuge({ site, db: DB, gestalt, seed: 5, zeit: 1e9 });
    return Math.round(process.cpuUsage(t).user / 1000);
  };
  // (the first run is the engine's warm-up)
  const klein = Math.min(...[0, 1, 2].map(() => zeit(grundstueck('teich')))),
    ganz = Math.min(...[0, 1].map(() => zeit(grundstueck(gross))));
  assert.ok(ganz < 15 * klein, `${ganz} ms, the small one ${klein} ms`);
});

// the worker that draws beside the page (lazy/entwurf.js), as gbau/gb_entwurf.js asks it
const drueben = (() => {
    let da = null;
    return () =>
      (da ||= (async () => {
        const p = grundstueck('teich');
        globalThis.GRUNDSTUECK = p;
        await mach({ nr: 1, daten: ROH });
        await mach({ nr: 2, site: ideenOrt(p) });
        return p;
      })());
  })(),
  garten = (gestalt, q = {}) => ({ opt: { gestalt, seed: 5 }, zeig: [], ...q });

test('a click goes before the pictures of the shelf, however long its garden takes', async () => {
  await drueben();
  const fertig = [],
    a = mach({ nr: 3, ...garten('abendgarten', { nebenbei: true }) }).then(r => fertig.push(r.idee.gestalt)),
    b = mach({ nr: 4, ...garten('waldgarten') }).then(r => fertig.push(r.idee.gestalt));
  await Promise.all([a, b]);
  assert.deepEqual(fertig, ['waldgarten', 'abendgarten']);
});

test('a garden that is being drawn for its picture goes first as soon as somebody clicks on it', async () => {
  await drueben();
  const fertig = [],
    a = mach({ nr: 5, ...garten('abendgarten', { nebenbei: true }) }).then(r => fertig.push(r.idee.gestalt)),
    b = mach({ nr: 6, ...garten('waldgarten', { nebenbei: true }) }).then(r => fertig.push(r.idee.gestalt));
  assert.deepEqual(await mach({ nr: 7, eilig: 6 }), { nr: 7, ende: true });
  await Promise.all([a, b]);
  assert.deepEqual(fertig, ['waldgarten', 'abendgarten']);
});

test('while a garden is drawn it says how far it is, and only who asks is told', async () => {
  await drueben();
  const A = [],
    da = m => A.push(m);
  await mach({ nr: 8, ...garten('waldgarten') }, da);
  assert.equal(A.length, 0);
  const r = await mach({ nr: 9, ...garten('waldgarten'), sagt: true }, da);
  assert.ok(r.idee && A.length > 12, A.length + ' times');
  assert.ok(A.every((m, i) => m.nr === 9 && m.mehr && m.anteil > (i ? A[i - 1].anteil : 0) && m.anteil < 1));
  assert.ok(A[0].anteil < 0.3 && A.at(-1).anteil > 0.7, [A[0].anteil, A.at(-1).anteil].join(' … '));
});

test('the plan for the card comes along: the page need not build all things of a garden to draw it', async () => {
  const site = ideenOrt(await drueben()),
    wie = { b: 300, quer: true },
    r = await mach({ nr: 10, ...garten('bienenwiese'), karte: wie });
  assert.match(r.karte, /^<svg /);
  // (with its plants: without the plant data they would be left out)
  assert.equal(r.karte, GBIDEEN.skizze(r.idee, site, { ...wie, db: DB }));
  const n = r.idee.pflanzen.length;
  assert.ok(
    n > 3 && r.karte.length > GBIDEEN.skizze({ ...r.idee, pflanzen: [] }, site, { ...wie, db: DB }).length,
    n + ' plants'
  );
  assert.ok(!(await mach({ nr: 11, ...garten('bienenwiese') })).karte);
});

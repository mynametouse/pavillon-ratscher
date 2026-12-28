// gardens on a large plot (docs/planer/tempo.md): what is asked of an outline thousands of times is asked quickly, and with the same answer to the last digit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DB, GBFORM, GBIDEEN, grundstueck, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTFORM } = await hol('entwurf/entwurf_form.js');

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
  zeit(grundstueck('teich')); // (the first run is the engine's warm-up)
  const klein = zeit(grundstueck('teich')),
    ganz = zeit(grundstueck(gross));
  assert.ok(ganz < 15 * klein, `${ganz} ms, the small one ${klein} ms`);
});

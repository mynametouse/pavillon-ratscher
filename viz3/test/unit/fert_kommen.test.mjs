// V65: the two come and go (fert/fert_kommen.js): in through the gate as the film begins, home at its end, and nobody is there or gone from one moment to the next in between
// (Falko, 25.12.2026, 0:17: „… realistisch immer mit einem Menschen dabei …“)
import test from 'node:test';
import assert from 'node:assert/strict';
const { FKOMMEN } = await import('../../src/fert/fert_kommen.js');
const hyp = Math.hypot;
// a day with seven steps: the one is needed always, the other one in some of them
function tag(da) {
  let t = 0;
  const S = [['ueberblick', 3], ['leim', 10], ['fahrt', 6], ['saege', 20], ['wagen', 7], ['schleifen', 30], ['packen', 8]].map(([id, d]) => {
    const s = { id, d, t0: t, kap: id === 'packen' ? 'packen' : 'saegen', schutz: [null, null] };
    t += d;
    return s;
  }); // prettier-ignore
  const A = { schritte: S, d: t },
    zeiten = B => {
      let u = 0;
      for (const s of B.schritte) {
        s.t0 = u;
        u += s.d;
      }
      B.d = u;
    };
  FKOMMEN.dazu(A, zeiten, { d: 5.4 });
  const ORT = {
      leim: [0, 0, 180],
      fahrt: [2, 0, 90],
      saege: [5, 0, 180],
      wagen: [6, 1, 90],
      schleifen: [9, 0, 180],
      packen: [12, 0, 0],
    },
    wo = (i, p) => {
      const s = A.schritte[i],
        o = ORT[s.id];
      return !o || (p && !da.includes(s.id)) ? null : [o[0], o[1] + 1.2 * p, o[2]];
    };
  return { A, wo, rein: { tor: [3, 6], aussen: [3, 14], wo, weg: (a, b) => [a.slice(0, 2), b.slice(0, 2)], bleibt: [true, false] } }; // prettier-ignore
}
test('the story gets a beginning and an end: long enough to come in, one step more to go home', () => {
  const { A } = tag(['leim', 'saege']),
    S = A.schritte;
  assert.ok(S[0].id === 'ueberblick' && S[0].d >= 4 && S[0].d < 6);
  const e = S.at(-1);
  assert.ok(e.id === 'feierabend' && e.min === 0 && e.kap === 'packen' && e.d >= 4 && e.d <= 6.5 && e.text && e.tun);
  assert.ok(Math.abs(e.t0 + e.d - A.d) < 1e-9);
  // (once is enough)
  const n = S.length;
  FKOMMEN.dazu(A, null);
  assert.equal(S.length, n);
});
test('whoever is needed is there in time, whoever is not walks: never faster than one walks, never from one place to another in one moment', () => {
  for (const da of [
    ['leim', 'saege'],
    ['saege'],
    ['leim', 'fahrt', 'saege', 'wagen', 'schleifen', 'packen'],
    ['saege', 'packen'],
    ['leim'],
    [],
  ]) {
    const { A, wo, rein } = tag(da),
      G = FKOMMEN.gaenge(A, rein),
      S = A.schritte;
    for (const p of [0, 1]) {
      let alt = null,
        i = 0;
      for (let t = 0; t < A.d - 0.01; t += 0.05) {
        while (i < S.length - 1 && t >= S[i + 1].t0) i++;
        const da2 = wo(i, p),
          g = FKOMMEN.lage(G[p], t),
          q = da2 ? { x: da2[0], y: da2[1], fest: true } : g,
          wer = `${da.join('+')} ${p} ${S[i].id} ${t.toFixed(2)}`;
        // while he works there is no way to go
        if (da2) assert.equal(g, null, wer);
        if (q && alt && !q.fest && !alt.fest)
          assert.ok(hyp(q.x - alt.x, q.y - alt.y) <= 0.05 * 1.8 + 1e-6, `${wer}: he runs`);
        // he appears and vanishes outside only, and at the first and the last picture of the film
        if (!!q !== !!alt && t > 0.05) {
          const w = q || alt;
          assert.ok(hyp(w.x - 3, w.y - 14) < 0.4 || hyp(w.x - 3, w.y - 6) < 0.4, `${wer}: ${q ? 'there' : 'gone'} at ${w.x.toFixed(1)}, ${w.y.toFixed(1)}`); // prettier-ignore
        }
        // … and is where his work is when it begins
        if (q && q.fest && alt && !alt.fest) assert.ok(hyp(q.x - alt.x, q.y - alt.y) < 0.3 || S[i - 1].id === 'ueberblick', `${wer}: he comes too late`); // prettier-ignore
        alt = q;
      }
    }
    // the first way leads in, the last one home
    assert.ok(G[0][0].art === 'kommt' && G[0].at(-1).art === 'geht' && G[0].at(-1).t0 >= S.at(-1).t0, da.join());
    if (da.length) assert.ok(G[1].at(-1).art === 'geht', da.join());
    // the one with the most to do does not go out in between
    assert.ok(
      G[0].slice(1, -1).every(w => w.art === 'hinueber'),
      da.join()
    );
  }
});
test('on his way home he hangs up what he has on; nobody walks into the trolley: he sets off later', () => {
  const { A, rein } = tag(['leim', 'saege']),
    S = A.schritte,
    laut = S.find(s => s.id === 'saege'),
    HAKEN = [4, 3, 90];
  const G = FKOMMEN.gaenge(A, {
      ...rein,
      brett: () => HAKEN,
      hat: (i, p) => p === 1 && S[i] === laut && { ohr: true },
    }),
    w = G[1].at(-1);
  assert.ok(w.art === 'geht' && w.halt && w.ab > w.t0 && w.ab < w.t1);
  const q = FKOMMEN.lage(G[1], w.ab);
  assert.ok(hyp(q.x - HAKEN[0], q.y - HAKEN[1]) < 0.05 && !q.geht && q.az === HAKEN[2], JSON.stringify(q));
  // something crosses his way right at the beginning
  const t1 = w.vor + 1.5,
    H = FKOMMEN.gaenge(A, { ...rein, frei: (p, t, x, y) => !p || t > t1 || t < w.vor || hyp(x - 5, y - 1.2) < 0.15 }),
    v = H[1].at(-1);
  assert.ok(v.art === 'geht' && v.t0 >= t1 - 0.2, `${v.t0} ${t1}`);
});

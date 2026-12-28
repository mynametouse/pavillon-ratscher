// walls, hedges and fences of today and the ways of a whole garden: a way goes round their end, or straight through at one place – and the garden says so
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM, grundstueck, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF } = await hol('entwurf/entwurf.js'),
  { ENTKONZEPT } = await hol('entwurf/entwurf_konzept.js');

const LINIE = ['mauer', 'hecke', 'zaun'],
  linien = p => p.bestand.filter(d => LINIE.includes(d.typ)),
  // „steil“: a dry-stone wall runs across the garden two metres before the house, open for three metres at either end
  steil = grundstueck('steil'),
  mit = (p, f) => ({ ...p, bestand: p.bestand.map(d => f(d)).filter(Boolean) }),
  // … and once from border to border, without the way of today that leads past it
  zu = art =>
    mit(
      steil,
      d =>
      d.id === 'weg1' ? null : d.id === 'mauer1' ? { ...d, typ: art, breite: 0.4, linie: [[-20, 2.2], [0, 1.6], [20, 2]] } : d // prettier-ignore
    ),
  gaerten = p => {
    const L = ENTWURF.lies(ideenOrt(p), {});
    return ENTKONZEPT.KONZEPTE.map(K => ENTWURF.zeichne(L, K, {}, { streng: true, versuche: 1 })).filter(Boolean);
  },
  // where a way crosses a line of today: { d, p, sinus of the angle between them }
  quert = (D, p) => {
    const aus = [];
    for (const d of linien(p))
      for (const w of D.wege) {
        const W = GBFORM.kurve(w.L, false, 0.1);
        for (let i = 1; i < d.linie.length; i++)
          for (let j = 1; j < W.length; j++) {
            const [a, b, c, e] = [d.linie[i - 1], d.linie[i], W[j - 1], W[j]],
              u = [b[0] - a[0], b[1] - a[1]],
              v = [e[0] - c[0], e[1] - c[1]],
              n = u[0] * v[1] - u[1] * v[0],
              t = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / n,
              s = ((c[0] - a[0]) * u[1] - (c[1] - a[1]) * u[0]) / n;
            if (t >= 0 && t < 1 && s >= 0 && s < 1)
              aus.push({ d, w, p: [a[0] + u[0] * t, a[1] + u[1] * t], sinus: Math.abs(n) / Math.hypot(...u) / Math.hypot(...v) }); // prettier-ignore
          }
      }
    return aus;
  };

test('whoever plans sees a wall, a hedge, a fence of today in one piece, but for its gate', () => {
  const p = mit(steil, d => d);
  p.bestand.push(
    { id: 'zaun1', typ: 'zaun', linie: [[-8.5, -17.6], [8, -17.4]], hoehe: 1, art: 'holz', tor: 6 }, // prettier-ignore
    { id: 'hecke1', typ: 'hecke', linie: [[-8, -6], [-3, -9.5]], breite: 0.7, hoehe: 1.4, art: 'hainbuche' } // prettier-ignore
  );
  const site = ideenOrt(p);
  for (const d of linien(p)) {
    let s = 0;
    for (let i = 1; i < d.linie.length; i++) {
      const [a, b] = [d.linie[i - 1], d.linie[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t < l; t += 0.05) {
        const q = [a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l],
          da = site.things.some(k => q[0] > k[0] && q[0] < k[1] && q[1] > k[2] && q[1] < k[3]);
        if (d.tor && Math.abs(s + t - d.tor) < 0.5) assert.ok(!da, `${d.id}: its gate is shut at ${s + t}`);
        else if (!d.tor || Math.abs(s + t - d.tor) > 1) assert.ok(da, `${d.id}: a gap at ${q.map(v => v.toFixed(2))}`);
      }
      s += l;
    }
  }
});
test('a way goes round the end of a wall where that is near', () => {
  // the doors at both sides of the house: from there the end of the wall is as near as a way through it
  const seite = mit(
    steil,
    d =>
    d.id !== 'haus1' ? d : { ...d, tueren: [{ art: 'terrasse', x: -4.49, y: 12.15, az: 266, z: 4.02, weit: 1.3 }, { art: 'tuer', x: 5.68, y: 10.08, az: 86, z: 4.02, weit: 1.3 }] } // prettier-ignore
  );
  for (const D of gaerten(seite))
    for (const q of quert(D, seite)) assert.fail(`${D.K.id}: ${q.w.name} crosses it at ${q.p.map(v => v.toFixed(1))}`);
  // from the door in the middle, straight before the wall, it may go through, but not close to its end
  for (const D of gaerten(steil))
    for (const q of quert(D, steil)) {
      const ende = Math.min(...[q.d.linie[0], q.d.linie.at(-1)].map(e => Math.hypot(e[0] - q.p[0], e[1] - q.p[1])));
      assert.ok(ende > 4, `${D.K.id}: ${q.w.name} goes through ${ende.toFixed(1)} m beside the end of the wall`);
      assert.ok(D.durch.length === 1 && D.text.warum.some(w => w.was === 'Durchgang'), `${D.K.id}: does not say it`);
    }
});
test('where one stands from border to border, the ways go straight through at one place, and the garden says so', () => {
  for (const art of LINIE) {
    const p = zu(art);
    for (const D of gaerten(p)) {
      const Q = quert(D, p),
        wo = `${art}/${D.K.id}`;
      // (the gardens behind it are led to)
      assert.ok(Q.length, `${wo}: no way leads into the garden`);
      for (const q of Q) {
        assert.ok(q.sinus > 0.7, `${wo}: ${q.w.name} goes through askew (${q.sinus.toFixed(2)})`);
        // (all ways use the same opening; another one only where that saves a long way)
        const weit = Math.hypot(q.p[0] - Q[0].p[0], q.p[1] - Q[0].p[1]);
        assert.ok(weit < 1 || weit > 7, `${wo}: a second opening only ${weit.toFixed(1)} m beside the first`);
        assert.ok(
          D.durch.some(o => o.typ === art && Math.hypot(q.p[0] - o.p[0], q.p[1] - o.p[1]) < 0.5),
          `${wo}: does not know of its opening`
        );
      }
      assert.ok(D.durch.length < 3, `${wo}: ${D.durch.length} openings`);
      assert.ok(
        D.text.warum.some(w => w.was === 'Durchgang'),
        `${wo}: does not say it`
      );
    }
  }
});

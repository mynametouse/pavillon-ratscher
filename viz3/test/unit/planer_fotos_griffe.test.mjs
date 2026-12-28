// The three spots one drags onto the photo (src/grund/fotos/foto_griffe.js): what is offered can be seen and recognized, and three of them are enough to find the camera.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FOTOGRIFFE as G } from '../../src/grund/fotos/foto_griffe.js';
import { FOTOLAGE } from '../../src/grund/fotos/foto_lage.js';
import { GGTBKAM as K } from '../../src/gg/gg_tagebuch_kamera.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ortVon } from '../../src/grund/grund_ort.js';

const garten = n => {
    const paket = GRUND.lies(
        fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')
      ).paket,
      hoehe = GRUND.hoehe(paket);
    return { n, paket, hoehe, S: G.neu(paket, hoehe), site: ortVon(paket) };
  },
  GAERTEN = ['eben', 'hang', 'l-form'].map(garten),
  A = 4 / 3,
  von = (g, x, y, yaw, o = {}) => ({ x, y, z: g.hoehe(x, y) + 1.6, yaw, pitch: 0, roll: 0, fov: 52, ...o }),
  nach = (x, y, X, Y) => (Math.atan2(X - x, Y - y) * 180) / Math.PI,
  mitte = P => P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]);
// chance that is the same every time
const wuerfel = s => () => ((s = (s * 48271) % 2147483647), s / 2147483647);

test('what is offered are the corners and tips of houses, feet of trees, ends of walls: each with its own name and place', () => {
  for (const g of GAERTEN) {
    const L = G.neu(g.paket, g.hoehe).stellen;
    assert.equal(new Set(L.map(q => q.id)).size, L.length, g.n + ': no id twice');
    for (const q of L) assert.ok(q.was && q.p.every(Number.isFinite) && q.rang > 0, g.n + ' ' + JSON.stringify(q));
    const haus = g.paket.bestand.find(d => d.typ === 'haus'),
      E = L.filter(q => q.haus === haus.id);
    assert.ok(E.some(q => q.was === 'Dachspitze') && E.some(q => q.was === 'Dachecke'), g.n);
    assert.equal(E.filter(q => q.was === 'Hausecke').length, haus.grundriss.length, g.n);
    for (const q of E.filter(q => q.was === 'Hausecke')) assert.equal(q.p[2], g.hoehe(q.p[0], q.p[1]));
  }
});
test('from where the visitor stands three of them are in the picture, far apart, and nothing is in front of them', () => {
  for (const g of GAERTEN) {
    const { pos, yaw } = g.site.start,
      k = von(g, ...pos, yaw),
      W = g.S.waehle(k, A);
    assert.equal(W.length, 3, g.n);
    const B = W.map(q => K.bild(k, A, q.p));
    for (const [i, b] of B.entries()) {
      assert.ok(
        b[0] > 0.03 && b[0] < 0.97 && b[1] > 0.03 && b[1] < 0.97 && b[2] > 1,
        `${g.n}: ${W[i].was} in the picture`
      );
      assert.ok(g.S.frei(k, W[i].p), `${g.n}: ${W[i].was} can be seen`);
      for (const c of B.slice(i + 1)) assert.ok(Math.hypot((b[0] - c[0]) * A, b[1] - c[1]) > 0.12, g.n + ': apart');
    }
  }
});
test('what stands behind a house cannot be seen, what stands before it can', () => {
  const g = GAERTEN[0],
    P = g.paket.bestand.find(d => d.typ === 'haus').grundriss,
    [mx, my] = mitte(P),
    r = Math.max(...P.map(q => Math.hypot(q[0] - mx, q[1] - my))),
    k = von(g, mx, my - r - 9, 0),
    zu = (x, y, z) => g.S.frei(k, [x, y, g.hoehe(x, y) + z]);
  assert.equal(zu(mx, my + r + 6, 1), false, 'behind the house');
  assert.equal(zu(mx, my + r + 6, 40), true, 'high above it');
  const vorn = P.reduce((a, q) => (Math.hypot(q[0] - k.x, q[1] - k.y) < Math.hypot(a[0] - k.x, a[1] - k.y) ? q : a)),
    hinten = P.reduce((a, q) => (Math.hypot(q[0] - k.x, q[1] - k.y) > Math.hypot(a[0] - k.x, a[1] - k.y) ? q : a));
  assert.equal(zu(vorn[0], vorn[1], 0), true, 'its near corner');
  assert.equal(zu(hinten[0], hinten[1], 0), false, 'its far corner');
});
test('what a tree hides is not offered while something else can be seen', () => {
  // (a neighbour's tree hides as well as one's own)
  const baeume = g => [
    ...g.paket.bestand.filter(b => b.typ === 'baum'),
    ...g.paket.umgebung.baeume.map(([x, y, krone, hoehe]) => ({ x, y, krone, hoehe })),
  ];
  // the line of sight to a place comes near to a trunk, or goes through a crown. In doubt is what only brushes the crown: neither open nor hidden
  const verdeckt = (g, k, p, [breit, tief] = [0.42, 0.35]) =>
    baeume(g).some(b => {
      const d = [p[0] - k.x, p[1] - k.y],
        l = Math.hypot(...d),
        t = ((b.x - k.x) * d[0] + (b.y - k.y) * d[1]) / l ** 2,
        weg = Math.hypot(k.x + d[0] * t - b.x, k.y + d[1] * t - b.y),
        z = k.z + (p[2] - k.z) * t - g.hoehe(b.x, b.y);
      if (t * l < 0.5 || t * l > l - 0.6 || z > b.hoehe) return false;
      return weg < 0.2 || (weg < b.krone * breit && z > b.hoehe * tief);
    });
  let n = 0;
  const zu = [];
  for (const g of GAERTEN) {
    const { pos, yaw } = g.site.start;
    for (const dx of [-4, 0, 3, 6])
      for (const dy of [-2, 0, 4])
        for (const dw of [-12, 0, 9]) {
          const k = von(g, pos[0] + dx, pos[1] + dy, yaw + dw),
            W = g.S.waehle(k, A),
            offen = g.S.stellen.filter(q => {
              const b = K.bild(k, A, q.p);
              return b[2] > 1.5 && b[2] < 60 && b[0] > 0.06 && b[0] < 0.94 && b[1] > 0.06 && b[1] < 0.94 && g.S.frei(k, q.p) && !verdeckt(g, k, q.p, [0.47, 0.28]); // prettier-ignore
            });
          if (offen.length < 8) continue; // (enough to choose from)
          n++;
          for (const q of W) if (verdeckt(g, k, q.p)) zu.push(`${g.n} ${dx} ${dy} ${dw}: ${q.was} ${q.id}`);
        }
  }
  assert.ok(n > 40, 'views with enough to choose from: ' + n);
  assert.deepEqual(zu, []);
});
test('one that is not in the photo gives way to another, and those already laid down stay', () => {
  const g = GAERTEN[1],
    { pos, yaw } = g.site.start,
    k = von(g, ...pos, yaw),
    W = g.S.waehle(k, A),
    N = g.S.waehle(k, A, { ohne: new Set([W[0].id]) });
  assert.ok(N.length && !N.some(q => q.id === W[0].id));
  const R = g.S.waehle(k, A, { halt: [W[1].p], n: 2 });
  assert.equal(R.length, 2);
  assert.ok(!R.some(q => q.id === W[1].id), 'not the one that is laid down already');
});
test('three spots dragged into place find the camera, from the place and the compass of a phone', () => {
  const z = wuerfel(7),
    pm = v => (z() * 2 - 1) * v;
  let alle = 0,
    gut = 0,
    schritte = 0;
  const schlecht = [];
  for (const g of GAERTEN) {
    const H = g.paket.bestand.filter(d => d.typ === 'haus').map(d => mitte(d.grundriss));
    for (let i = 0; i < 40; i++) {
      // the photo: somewhere on the property, one house or tree in view
      const X = g.paket.grenze.map(q => q[0]),
        Y = g.paket.grenze.map(q => q[1]),
        x = Math.min(...X) + z() * (Math.max(...X) - Math.min(...X)),
        y = Math.min(...Y) + z() * (Math.max(...Y) - Math.min(...Y));
      if (
        !FOTOLAGE.drin(g.paket.grenze, x, y) ||
        g.paket.bestand.some(d => d.typ === 'haus' && FOTOLAGE.drin(d.grundriss, x, y))
      )
        continue;
      const h = H[i % H.length],
        d = Math.hypot(h[0] - x, h[1] - y);
      if (d < 7) continue;
      const wahr = von(g, x, y, nach(x, y, ...h) + pm(14), {
          pitch: pm(4),
          roll: pm(1),
          z: g.hoehe(x, y) + 1.6 + pm(0.12),
        }),
        // what the phone says
        sx = x + pm(4),
        sy = y + pm(4);
      let k = von(g, sx, sy, wahr.yaw + pm(15));
      const basis = { ...k },
        ohne = new Set(),
        paare = [];
      // whoever does it: takes a ring that shows something of the photo and drags it there; the others he exchanges
      for (let n = 0; n < 60 && paare.length < 3; n++) {
        const W = g.S.waehle(k, A, { n: 3 - paare.length, halt: paare.map(q => q.p), ohne });
        if (!W.length) break;
        const q = W.find(w => {
          const b = K.bild(wahr, A, w.p);
          return b[2] > 0.5 && b[0] > 0 && b[0] < 1 && b[1] > 0 && b[1] < 1 && g.S.frei(wahr, w.p);
        });
        schritte++;
        if (!q) {
          ohne.add(W[0].id);
          continue;
        }
        const b = K.bild(wahr, A, q.p);
        paare.push({ u: b[0] + pm(0.0015), v: b[1] + pm(0.0015), p: q.p });
        k = FOTOLAGE.loese(paare, basis, { a: A, fovSicher: true, genau: 5, hoehe: g.hoehe }).k;
      }
      if (paare.length < 3) continue; // (nothing to hold on to in this picture)
      alle++;
      const weg = Math.hypot(k.x - wahr.x, k.y - wahr.y),
        dreh = Math.abs(K.wrap(k.yaw - wahr.yaw));
      if (weg < 0.6 && dreh < 1.5) gut++;
      else schlecht.push(`${g.n} ${i}: ${weg.toFixed(2)} m, ${dreh.toFixed(1)}°`);
    }
  }
  assert.ok(alle > 45, 'enough photos: ' + alle);
  assert.ok(gut / alle > 0.9, `${gut} of ${alle} found: ${schlecht.join(' · ')}`);
});

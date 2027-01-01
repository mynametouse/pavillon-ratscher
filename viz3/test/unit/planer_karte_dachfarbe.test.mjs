// What the aerial photo says about the colours of the roofs (viz3/src/grund/welt/dachfarbe.js). Painted photos, no network.
//   node --test viz3/test/unit/planer_karte_dachfarbe.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BAUDACH } from '../../src/grund/bau/bau_dach.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
import { BAUNETZ } from '../../src/grund/bau/bau_netz.js';
import { DACHFARBE } from '../../src/grund/welt/dachfarbe.js';
import { RECHTECK } from './planer_karte_bfg.mjs';

const M = 0.2, // metres a pixel
  R = 40, // the photo reaches so far round the middle
  STRASSE = [150, 150, 150],
  WIESE = [88, 118, 70],
  LAUB = [62, 92, 52],
  // (roofs in the sun as the photos of the states show them: paler than one thinks)
  SONNE = { rot: [206, 160, 138], ziegel: [176, 146, 132], braun: [140, 127, 119], grau: [138, 138, 142], schwarz: [84, 84, 88], hell: [196, 196, 198] },
  SCHATTEN = [38, 48, 66],
  SOLAR = [52, 70, 104]; // prettier-ignore
// a photo out of coloured shapes, the later ones on top; `wie` changes every pixel (another camera, another light)
function bild(formen, wie = c => c) {
  const n = (2 * R) / M,
    data = new Uint8ClampedArray(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = -R + (i + 0.5) * M,
        y = R - (j + 0.5) * M;
      let c = STRASSE;
      for (const [P, f] of formen) if (drin(P, x, y)) c = f;
      // (no photo is that smooth: a few steps of noise, always the same)
      const z = ((i * 7919 + j * 104729) % 9) - 4;
      data.set([...wie(c).map(v => v + z), 255], (j * n + i) * 4);
    }
  return { data: { data, width: n, height: n }, x0: -R, y0: R, mProPx: M, quelle: { was: 'Luftbild', von: 'Amt', lizenz: 'CC BY 4.0' } }; // prettier-ignore
}
function drin(P, x, y) {
  let d = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
      d = !d;
  return d;
}
// a house of 10 × 8 m with its ridge from west to east; its two sides as the photo shows them
const haus = (x, y, o = {}) => ({ typ: 'haus', id: `h${x}_${y}`, grundriss: RECHTECK(x - 5, y - 4, x + 5, y + 4), dach: 'sattel', az: 90, traufe: 4, first: 8, quelle: 'lod2', ...o }); // prettier-ignore
const seiten = (h, sued, nord = sued.map(v => v * 0.72)) => {
  const [[x0, y0], , [x1, y1]] = h.grundriss,
    m = (y0 + y1) / 2;
  return [[RECHTECK(x0, y0, x1, m), sued], [RECHTECK(x0, m, x1, y1), nord]]; // prettier-ignore
};
const paket = (haeuser, eigene = []) => ({ v: 1, ort: { lat: 50.98, lon: 11.33 }, grenze: RECHTECK(-8, -8, 8, 8), bestand: eigene, umgebung: { radius: 120, haeuser }, quellen: [{ was: 'Karte', von: 'BKG', lizenz: 'CC BY 4.0' }] }); // prettier-ignore
const rgb = h => [1, 3, 5].map(i => parseInt(h.dachfarbe.slice(i, i + 2), 16));
const lin = v => (v / 255) ** 2.2,
  roete = h => lin(rgb(h)[0]) / lin(rgb(h)[2]),
  hell = h => rgb(h).reduce((s, v) => s + v) / 3;
const farbig = (haeuser, B) => DACHFARBE.lege(paket(haeuser), B).umgebung.haeuser;

test('red stays red, grey grey, and brown lies between them', () => {
  const H = [haus(-25, 20), haus(0, 20), haus(25, 20), haus(-25, -20), haus(0, -20), haus(25, -20)],
    farbe = [SONNE.rot, SONNE.ziegel, SONNE.braun, SONNE.grau, SONNE.schwarz, SONNE.hell],
    [rot, ziegel, braun, grau, schwarz, licht] = farbig(H, bild(H.flatMap((h, i) => seiten(h, farbe[i])))); // prettier-ignore
  for (const h of [rot, ziegel]) assert.ok(roete(h) > 4, h.dachfarbe);
  assert.ok(roete(braun) > 1.35 && roete(braun) < 4, braun.dachfarbe);
  for (const h of [grau, schwarz, licht]) assert.ok(roete(h) > 0.75 && roete(h) < 1.2, h.dachfarbe);
  // … and a light roof is lighter than a dark one
  assert.ok(hell(schwarz) + 15 < hell(grau) && hell(grau) + 15 < hell(licht), [schwarz, grau, licht].map(h => h.dachfarbe).join()); // prettier-ignore
  assert.ok(hell(ziegel) < hell(rot), `${ziegel.dachfarbe} ${rot.dachfarbe}`);
  for (const h of [rot, ziegel, braun, grau, schwarz, licht]) assert.equal(h.dachfarbeGeschaetzt, undefined);
});

test('whatever the photo shows, the colour is one that roofs have: never pink, blue or white', () => {
  let z = 7;
  const zufall = () => ((z = (z * 48271) % 2147483647), z / 2147483647);
  for (let n = 0; n < 12; n++) {
    const H = [-25, 0, 25].flatMap(x => [-25, 0, 25].map(y => haus(x, y))),
      L = farbig(
        H,
        bild(
          H.flatMap(h =>
            seiten(
              h,
              [0, 0, 0].map(() => 20 + 235 * zufall())
            )
          )
        )
      );
    for (const h of L.filter(h => h.dachfarbe)) {
      const [r, g, b] = rgb(h);
      assert.ok(r >= g - 6 && g >= b - 6, `${h.dachfarbe} is no roof`); // (from grey over brown to red)
      assert.ok(Math.max(r, g, b) < 190 && Math.min(r, g, b) > 25, h.dachfarbe);
    }
  }
});

test('a roof in the shade, or below a tree, gets the colour of the nearest roof one sees, and says so', () => {
  const klar = haus(-25, 0),
    anders = haus(25, 0),
    dunkel = haus(-12, 0),
    baum = haus(12, 0),
    H = [klar, anders, dunkel, baum],
    L = farbig(H, bild([...seiten(klar, SONNE.ziegel), ...seiten(anders, SONNE.grau), ...seiten(dunkel, SCHATTEN, SCHATTEN), ...seiten(baum, LAUB, LAUB)])); // prettier-ignore
  assert.equal(L[2].dachfarbe, L[0].dachfarbe);
  assert.equal(L[3].dachfarbe, L[1].dachfarbe);
  assert.deepEqual(L.map(h => !!h.dachfarbeGeschaetzt), [false, false, true, true]); // prettier-ignore
});

test('… and if there is none near it, it stays as it was: the look is chosen as before', () => {
  const H = [haus(0, 0)];
  const P = paket(H);
  assert.equal(DACHFARBE.lege(P, bild(seiten(H[0], SCHATTEN, SCHATTEN))), P);
  assert.equal(DACHFARBE.lege(P, null), P);
  // (beyond the photo)
  const Q = paket([haus(300, 0)]);
  assert.equal(DACHFARBE.lege(Q, bild([])), Q);
  // the end of the street is not the neighbour
  const W = [haus(-34, 0), haus(20, 0), haus(34, 0)],
    L = farbig(W, bild([...seiten(W[0], SONNE.ziegel), ...W.slice(1).flatMap(h => seiten(h, SCHATTEN, SCHATTEN))]));
  assert.deepEqual(L.map(h => !!h.dachfarbe), [true, true, false]); // prettier-ignore
});

test('a tree that hangs over half a roof does not make it green', () => {
  const h = haus(0, 0),
    [[P, c], nord] = seiten(h, SONNE.ziegel),
    frei = farbig([h], bild([[P, c], nord]))[0],
    halb = farbig([h], bild([[P, c], nord, [RECHTECK(-5.5, -6, 0, 0.5), LAUB]]))[0];
  assert.ok(roete(halb) > 4 && Math.abs(hell(halb) - hell(frei)) < 12, `${frei.dachfarbe} → ${halb.dachfarbe}`);
});

test('solar panels on the sunny side: the tiles are what the other side shows', () => {
  const h = haus(0, 0),
    [[P, c], nord] = seiten(h, SONNE.ziegel);
  assert.ok(roete(farbig([h], bild([[P, c], nord, [RECHTECK(-4.6, -3.7, 4.6, -0.3), SOLAR]]))[0]) > 4);
  // (also where they gleam: brighter than the tiles on the other side, which lie in the shade)
  const matt = seiten(h, [96, 118, 150], SONNE.ziegel.map(v => v * 0.6)); // prettier-ignore
  const L = farbig([h], bild(matt))[0];
  assert.ok(roete(L) > 3, L.dachfarbe);
});

test('map and photo are half a metre apart: a small roof does not take the colour of the bright yard beside it', () => {
  const huette = { ...haus(0, 0), grundriss: RECHTECK(-2, -2, 2, 2) },
    gross = haus(25, 0),
    daneben = { grundriss: RECHTECK(-1.5, -2.5, 2.5, 1.5) },
    [a, b] = farbig([huette, gross], bild([[RECHTECK(-8, -8, 8, 8), [214, 212, 206]], ...seiten(daneben, SONNE.ziegel, SONNE.ziegel), ...seiten(gross, SONNE.ziegel)])); // prettier-ignore
  assert.ok(roete(a) > 4 && Math.abs(hell(a) - hell(b)) < 12, `${a.dachfarbe} beside ${b.dachfarbe}`);
});

test('flat roofs keep the colour they have today', () => {
  const H = [haus(-12, 0, { dach: 'flach', first: 4 }), haus(12, 0)],
    [flach, steil] = farbig(H, bild([...seiten(H[0], SONNE.rot, SONNE.rot), ...seiten(H[1], SONNE.rot)]));
  assert.equal(flach.dachfarbe, undefined);
  assert.ok(steil.dachfarbe);
});

test('the huts of an allotment: also a flat one has its colour, and a light roof is as light as the photo shows it', () => {
  const laube = (x, y, o) => haus(x, y, { funktion: 'laube', grundriss: RECHTECK(x - 3, y - 2, x + 3, y + 2), traufe: 2.3, first: 2.3, dach: 'flach', ...o }), // prettier-ignore
    H = [
      laube(-25, 20),
      laube(0, 20),
      laube(25, 20, { dach: 'sattel', first: 3.1 }),
      laube(-25, -20),
      haus(0, -20),
      haus(25, -20),
    ],
    farbe = [SONNE.hell, SONNE.rot, SONNE.grau, SONNE.schwarz, SONNE.hell, SONNE.ziegel],
    L = farbig(H, bild(H.flatMap((h, i) => seiten(h, farbe[i], farbe[i])))),
    [weiss, rot, grau, schwarz, haus2] = L;
  assert.ok(hell(weiss) > 140 && hell(haus2) < 115, L.map(h => h.dachfarbe).join());
  assert.ok(hell(schwarz) + 15 < hell(grau) && hell(grau) + 30 < hell(weiss), L.map(h => h.dachfarbe).join());
  assert.ok(roete(rot) > 4, rot.dachfarbe);
  // a dwelling in the shade beside a white hut does not get a white roof
  const im = haus(-25, 0),
    neben = laube(-25, 12),
    [, dunkel] = farbig([neben, im, haus(25, 0)], bild([...seiten(neben, SONNE.hell, SONNE.hell), ...seiten(im, SCHATTEN, SCHATTEN), ...seiten(haus(25, 0), SONNE.grau)])); // prettier-ignore
  assert.ok(dunkel.dachfarbeGeschaetzt && hell(dunkel) < 115, dunkel.dachfarbe);
});

test('one odd house takes nobody his colour, and nothing keeps the garden from opening', () => {
  const H = [haus(-12, 0), { typ: 'haus', id: 'x' }, haus(12, 0)],
    L = farbig(H, bild([...seiten(H[0], SONNE.ziegel), ...seiten(H[2], SONNE.grau)]));
  assert.deepEqual(L.map(h => !!h.dachfarbe), [true, false, true]); // prettier-ignore
  const P = paket([H[0]]);
  assert.equal(DACHFARBE.lege(P, { get data() { throw Error('odd'); } }), P); // prettier-ignore
});

test('another camera, another light: the same roofs keep their colours', () => {
  const H = [haus(-25, 20), haus(0, 20), haus(25, 20), haus(-25, -20), haus(0, -20), haus(25, -20)],
    farbe = [SONNE.rot, SONNE.ziegel, SONNE.braun, SONNE.grau, SONNE.schwarz, SONNE.hell],
    F = H.flatMap((h, i) => seiten(h, farbe[i])),
    wie = farbig(H, bild(F)),
    WANDEL = { warm: c => [c[0] * 1.05, c[1], c[2] * 0.88], kalt: c => [c[0] * 0.9, c[1], c[2] * 1.05], dunkel: c => c.map(v => v * 0.72) }; // prettier-ignore
  for (const [wort, w] of Object.entries(WANDEL))
    farbig(H, bild(F, w)).forEach((h, i) => {
      const d = Math.max(...rgb(h).map((v, k) => Math.abs(v - rgb(wie[i])[k])));
      assert.ok(d <= 22, `${wort}: ${wie[i].dachfarbe} → ${h.dachfarbe}`);
    });
});

test('a photo full of meadow: it finds its grey all the same', () => {
  const H = [haus(-20, 0), haus(20, 0)],
    [a, b] = farbig(H, bild([[RECHTECK(-40, -40, 40, 40), WIESE], ...seiten(H[0], SONNE.ziegel), ...seiten(H[1], SONNE.grau)])); // prettier-ignore
  assert.ok(roete(a) > 3 && roete(b) < 1.4, `${a.dachfarbe} ${b.dachfarbe}`);
});

test('the grey of the place is its street in the sun, not the pale yards around it nor the brown field', () => {
  const H = [haus(-20, 0), haus(20, 0)],
    dunkel = [118, 118, 122],
    P = { ...paket(H), umgebung: { radius: 120, haeuser: H, wege: [{ art: 'strasse', linie: [[-40, -25], [40, -25]], breite: 7 }] } }, // prettier-ignore
    F = [[RECHTECK(-40, -28.5, 40, -21.5), dunkel], ...seiten(H[0], SONNE.ziegel), ...seiten(H[1], SONNE.grau)],
    farben = grund => DACHFARBE.lege(P, bild([[RECHTECK(-40, -40, 40, 40), grund], ...F])).umgebung.haeuser,
    wie = farben(dunkel);
  for (const grund of [[212, 210, 204], [152, 112, 82]]) // prettier-ignore
    farben(grund).forEach((h, i) => assert.ok(Math.abs(hell(h) - hell(wie[i])) < 6, `${wie[i].dachfarbe} → ${h.dachfarbe}`)); // prettier-ignore
  // … and where no street is known, neither a field nor the shade of a wood is the grey of the place
  const ohne = farbig(H, bild(F.slice(1)));
  for (const grund of [[152, 112, 82], SCHATTEN]) // prettier-ignore
    farbig(H, bild([[RECHTECK(-40, -40, 40, 40), grund], [RECHTECK(-40, 25, 0, 40), STRASSE], ...F.slice(1)])).forEach((h, i) =>
      assert.ok(Math.abs(hell(h) - hell(ohne[i])) < 12 && Math.abs(Math.log(roete(h) / roete(ohne[i]))) < 0.4, `${ohne[i].dachfarbe} → ${h.dachfarbe}`)
    ); // prettier-ignore
});

test('a state with paler photos, a village with darker roofs: half of it is put down to the place, half believed', () => {
  const H = [-25, 0, 25].flatMap(x => [haus(x, 20), haus(x, -20)]),
    alle = f => farbig(H, bild(H.flatMap(h => seiten(h, f))))[0],
    blass = alle([168, 150, 140]),
    finster = alle([97, 97, 99]);
  assert.ok(roete(blass) > 4.7 && roete(blass) < 6.8, `${blass.dachfarbe} ${roete(blass)}`);
  assert.ok(hell(finster) > 64 && hell(finster) < 75, `${finster.dachfarbe} ${hell(finster)}`);
});

test('the packet that was given stays as it is; the new one names the photo as a source once', () => {
  const eigen = haus(0, 0),
    P = Object.freeze({ ...paket([haus(25, 0)], [{ typ: 'baum', id: 'b1', x: 3, y: 3 }, eigen]) }),
    vorher = JSON.stringify(P),
    B = bild([...seiten(eigen, SONNE.ziegel), ...seiten(haus(25, 0), SONNE.grau)]),
    Q = DACHFARBE.lege(P, B);
  assert.equal(JSON.stringify(P), vorher);
  assert.ok(Q.bestand[1].dachfarbe && !Q.bestand[0].dachfarbe && Q.umgebung.haeuser[0].dachfarbe);
  assert.equal(Q.umgebung.radius, 120);
  assert.deepEqual(Q.quellen.at(-1), { was: 'Dachfarben', von: 'Amt', lizenz: 'CC BY 4.0' });
  assert.equal(Q.quellen.length, 2);
});

test('a colour that is there already stays: somebody knew better', () => {
  const h = haus(0, 0, { dachfarbe: '#434549' });
  assert.equal(farbig([h, haus(25, 0)], bild([...seiten(h, SONNE.ziegel), ...seiten(haus(25, 0), SONNE.ziegel)]))[0].dachfarbe, '#434549'); // prettier-ignore
});

// ---------------- the houses wear it (bau/bau_look.js) ----------------
test('the look takes the colour of the photo for a tiled roof; all the rest is drawn by lot as before', () => {
  for (let i = 0; i < 40; i++)
    for (const land of ['TH', 'RP', 'NW-S', 'BY', 'SH']) {
      const d = haus(i * 13, i * 7, { funktion: 'wohnhaus' }),
        { dach, ...rest } = BAULOOK.von(d, { land }),
        rot = BAULOOK.von({ ...d, dachfarbe: '#934d37' }, { land }),
        grau = BAULOOK.von({ ...d, dachfarbe: '#55575a' }, { land });
      assert.deepEqual(rot.dach, { stoff: 'ziegel', farbe: BAUNETZ.farbe('#934d37') });
      // (slate stays slate where slate is usual, but nobody has red slate)
      assert.deepEqual(grau.dach, { stoff: dach.stoff, farbe: BAUNETZ.farbe('#55575a') });
      for (const { dach: weg, ...q } of [rot, grau]) assert.deepEqual(q, rest); // eslint-disable-line no-unused-vars
    }
});

test('… and leaves felt, sheet metal and glass what they are', () => {
  const garage = haus(0, 0, { funktion: 'garage', dach: 'flach', first: 2.6, traufe: 2.6 }),
    haus2 = haus(0, 0, { funktion: 'gewaechshaus' });
  for (const d of [garage, haus2]) assert.deepEqual(BAULOOK.von({ ...d, dachfarbe: '#934d37' }, { land: 'TH' }), BAULOOK.von(d, { land: 'TH' })); // prettier-ignore
});

test('grey tiles wear the picture of the red ones without its reds and blues', () => {
  const haut = (farbe, fein = true) =>
      ['ziegel', 'ziegelgrau'].filter(s => BAUHAUS.netz(haus(0, 0, { funktion: 'wohnhaus', dachfarbe: farbe }), { hoehe: () => 0, land: 'NI', paket: paket([]), fein }).teile.has(s)), // prettier-ignore
    wie = (soll, L) => L.forEach(f => assert.deepEqual([haut(f), haut(f, false)], [[soll], [soll]], f));
  // … from nearly black to light, near by and far off, one house one skin; those drawn by lot as well
  wie('ziegelgrau', ['#3b3d41', '#4e5054', '#707276', '#4c4d50', '#57585a', '#434549', '#3e3b3a']);
  wie('ziegel', ['#4b3831', '#65463a', '#80604f', '#6b473a', '#5e4238', '#743a2b', '#8f4a34', '#a35f43']);
  // the same picture in the same program: only how much of its hues comes through is another number
  const S = { datei: (n, i) => `${n} ${i}`, gelegt: (...a) => JSON.stringify(a) },
    [rot, grau] = ['ziegel', 'ziegelgrau'].map(s => {
      const m = BAUDACH.STOFFE[s].mach(S, THREE),
        sh = { uniforms: {}, fragmentShader: '#include <common>\n#include <map_fragment>' };
      m.onBeforeCompile(sh);
      const { uFotoB, ...rest } = sh.uniforms;
      return [uFotoB.value, [rest, sh.fragmentShader, m.map, m.normalMap, m.roughnessMap, m.normalScale, m.customProgramCacheKey()]]; // prettier-ignore
    });
  assert.deepEqual(rot[1], grau[1]);
  assert.ok(rot[0] > 0.5 && grau[0] < 0.3, `${rot[0]} ${grau[0]}`);
});

test('the photo is asked for once, the piece that lies on the ground of the 3D garden; trouble is no trouble', async () => {
  const G = [],
    da = { bild: async wo => (G.push(wo), { data: {} }) };
  assert.deepEqual(await DACHFARBE.hole(paket([haus(0, 0)]), da), { data: {} });
  assert.deepEqual(G, [{ ort: { lat: 50.98, lon: 11.33 }, kasten: [-120, -120, 120, 120], mProPx: 0.15 }]);
  assert.equal(await DACHFARBE.hole(paket([haus(0, 0)]), { bild: () => Promise.reject(Error('Dienst aus')) }), null);
  assert.equal(await DACHFARBE.hole(paket([haus(0, 0)]), { bild: () => { throw Error('Dienst aus'); } }), null); // prettier-ignore
  // an invented garden lies in a public park: the photo there has nothing to do with it. Abroad nobody is asked
  const nie = { bild: () => assert.fail('nobody is to be asked') };
  assert.equal(
    await DACHFARBE.hole({ ...paket([haus(0, 0)]), quellen: [{ was: 'alles', von: 'erfunden' }] }, nie),
    null
  );
  assert.equal(await DACHFARBE.hole({ ...paket([haus(0, 0)]), ort: { lat: 48.85, lon: 2.35 } }, nie), null);
  assert.equal(await DACHFARBE.hole({ ...paket([haus(0, 0)]), ort: undefined }, nie), null);
});

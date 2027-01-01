// what lies on the ground of a garden, read from its photo (viz3/src/grund/baeume/auge.js, boden_fund.js, karte/netz_bild.js). All gardens here are invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AUGE } from '../../src/grund/baeume/auge.js';
import { NETZBILD } from '../../src/grund/karte/netz_bild.js';

// a net whose only layer weighs the two known maps: nothing of the photo is in its answer
const WEG = [50, -30],
  kennt = ordner => {
    const roh = new ArrayBuffer(4 + 8);
    new Int8Array(roh).set(WEG);
    new Float32Array(roh, 4).set([0.02, 0.5]);
    const spez = {
      lagen: [{ name: 'z', form: [1, 2, 1, 1], an: 0, skala: 4, schritt: 1, weit: 1, von: ['karte'], namen: ['eins'] }],
    };
    return async url =>
      url.startsWith(ordner)
        ? { ok: true, json: async () => spez, arrayBuffer: async () => roh }
        : { ok: false, status: 404 };
  };
const grau = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4).fill(120) });

test('what is known beside the photo is cut into the same pieces as the photo, however large it is', async () => {
  // 150 × 65 m: three pieces beside each other
  const bild = { data: grau(750, 325), x0: -70, y0: 30, mProPx: 0.2 },
    K = NETZBILD.gitter(bild);
  assert.deepEqual([K.b, K.h, K.m, K.x0, K.y0], [300, 130, 0.5, -70, 30]);
  const karten = [0, 1].map(k => Float32Array.from({ length: 300 * 130 }, (_, q) => Math.sin(q * (0.37 + k)))),
    ist = await NETZBILD.lies(bild, { ordner: 'netz/kennt', holen: kennt('netz/kennt'), karten });
  assert.deepEqual([ist.b, ist.h], [300, 130]);
  ist.aus[0].forEach((v, q) => {
    const soll = 1 / (1 + Math.exp(-(0.02 * (WEG[0] * karten[0][q] + WEG[1] * karten[1][q]) + 0.5)));
    assert.ok(Math.abs(v - soll) < 1e-5, `${q}: ${v} ${soll}`);
  });
});

// a photo of plain colours: what(x, y) → [r, g, b] at a place in metres
function gemalt(b, h, was, mProPx = 0.25) {
  const [x0, y0] = [-b / 2, h / 2],
    data = grau(b / mProPx, h / mProPx);
  for (let v = 0, q = 0; v < data.height; v++)
    for (let u = 0; u < data.width; u++, q += 4)
      data.data.set([...was(x0 + (u + 0.5) * mProPx, y0 - (v + 0.5) * mProPx), 255], q);
  return { data, x0, y0, mProPx };
}
const rechteck = (x, y, b, h) => [[x, y], [x + b, y], [x + b, y + h], [x, y + h]], // prettier-ignore
  drin = ([[x0, y0], , [x1, y1]], x, y) => x > x0 && x < x1 && y > y0 && y < y1;

test('beside the photo the net is told where walls are, how green it is in infrared, measured against the roofs, and how high', () => {
  const haus = rechteck(-4, -4, 8, 8),
    wiese = rechteck(6, -10, 4, 20),
    bild = gemalt(20, 20, () => [90, 90, 90]),
    // near infrared as red, red as green: a roof 110 and 100, a lawn 200 and 60; one corner has no picture
    rot = gemalt(20, 20, (x, y) =>
      x < -8 && y > 8 ? [0, 0, 0] : drin(wiese, x, y) ? [200, 60, 50] : [110, 100, 90]
    ).data,
    // heights in cells of a metre, nothing known in the last row
    hoch = { m: 1, b: 20, h: 20, x0: -10, y1: 10, H: Float32Array.from({ length: 400 }, (_, q) => { const [x, y] = [-9.5 + (q % 20), 9.5 - Math.floor(q / 20)]; return y < -9 ? NaN : drin(haus, x, y) ? 6 : 0.2; }) }, // prettier-ignore
    G = NETZBILD.gitter(bild),
    [mauer, gruen, gruenDa, hoehe, hoeheDa] = AUGE.sinne(G, {
      haeuser: [{ grundriss: haus }],
      infrarot: rot,
      mProPx: bild.mProPx,
      hoch,
    }),
    bei = (F, x, y) => F[Math.floor((10 - y) / 0.5) * G.b + Math.floor((x + 10) / 0.5)],
    nah = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} ${b}`);
  assert.equal(mauer.length, 1600);
  assert.equal(
    mauer.reduce((z, v) => z + (v === 1.5), 0),
    256
  ); // 64 m²
  const n = (a, b) => (a - b) / (a + b + 8);
  nah(bei(gruen, 0, 0), 0);
  nah(bei(gruen, 8, 0), Math.min(3, (n(200, 60) - n(110, 100)) / 0.2));
  assert.deepEqual([bei(gruenDa, 8, 0), bei(gruenDa, -9, 9), bei(gruen, -9, 9)], [1, 0, 0]);
  nah(bei(hoehe, 0, 0), 1.5);
  nah(bei(hoehe, 8, 0), 0.05);
  assert.deepEqual([bei(hoeheDa, 0, 0), bei(hoeheDa, 0, -9.7), bei(hoehe, 0, -9.7)], [1, 0, 0]);
  // … and what nobody knows is said to be unknown
  const ohne = AUGE.sinne(G, { haeuser: [], infrarot: null, hoch: null });
  assert.equal(ohne.length, 5);
  assert.ok(ohne.every(F => F.length === 1600 && F.every(v => v === 0)));
});

// a net that looks at infrared and heights only: what is green is lawn, what is high is roof, the rest is paved
const KLASSEN = ['pflaster', 'dach', 'rasen', 'baum', 'erde', 'wasser'],
  einfach = () => {
    //          walls, green, known, height, known
    const W = [[0, -60, 0, -60, 0], [0, 0, 0, 120, 0], [0, 60, 0, -60, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], // prettier-ignore
      vor = [4, -4, -4, -9, -9, -9],
      roh = new ArrayBuffer(32 + 4 * 12);
    new Int8Array(roh).set(W.flat());
    new Float32Array(roh, 32).set([...vor.map(() => 0.1), ...vor]);
    return { spez: { lagen: [{ name: 'z', form: [6, 5, 1, 1], an: 0, skala: 32, schritt: 1, weit: 1, von: ['karte'], namen: KLASSEN, eine: true }] }, roh }; // prettier-ignore
  },
  gefragt = [],
  holen = async url => {
    gefragt.push(url);
    const { spez, roh } = einfach();
    return /netz\/auge\./.test(url) ? { ok: true, json: async () => spez, arrayBuffer: async () => roh } : { ok: false, status: 404 }; // prettier-ignore
  },
  // (grey, with the grain every photo has)
  koernig = (x, y) => Array(3).fill(109 + ((Math.round(4 * x + 400) * 7 + Math.round(4 * y + 400) * 5) % 3)),
  // a plot of 24 × 36 m with a house, a drive east of it, a shed behind it that no map knows, lawn elsewhere
  haus = rechteck(-6, -6, 10, 9),
  hof = rechteck(4, -18, 4, 17),
  schuppen = rechteck(-10, 10, 4, 3),
  ort = {
    bild: gemalt(44, 56, koernig),
    infrarot: gemalt(44, 56, (x, y) => ([haus, hof, schuppen].some(P => drin(P, x, y)) ? [110, 100, 90] : [200, 60, 50])).data, // prettier-ignore
    hoch: { m: 0.5, b: 88, h: 112, x0: -22, y1: 28, H: Float32Array.from({ length: 88 * 112 }, (_, q) => ([haus, schuppen].some(P => drin(P, -22 + ((q % 88) + 0.5) / 2, 28 - (Math.floor(q / 88) + 0.5) / 2)) ? 3 : 0)) }, // prettier-ignore
    grenze: rechteck(-12, -18, 24, 36),
    haeuser: [{ typ: 'haus', grundriss: haus }],
  };

test('the second look: a drive and a shed that no map knows, each with what it is made of and how sure it is', async () => {
  const { bild, ...o } = ort,
    L = await AUGE.boden(bild, { ...o, holen });
  assert.deepEqual(L.map(d => d.funktion || d.art), ['schuppen', 'hof'], JSON.stringify(L)); // prettier-ignore
  assert.ok(L.every(d => d.quelle === 'luftbild' && d.sicher > 0.6));
  assert.deepEqual(gefragt.splice(0).sort(), ['netz/auge.bin', 'netz/auge.json']);
  // what is known already is not looked for again
  const M = await AUGE.boden(bild, { ...o, haeuser: [...o.haeuser, { typ: 'haus', funktion: 'schuppen', grundriss: schuppen }], holen }); // prettier-ignore
  assert.deepEqual(M.map(d => d.funktion || d.art), ['hof']); // prettier-ignore
});

test('the map says what the net has known: infrared, heights, or nothing but the photo', async () => {
  const { bild, grenze: _, ...o } = ort,
    K = await AUGE.karte(bild, { ...o, holen });
  assert.deepEqual([K.aus.length, K.b, K.h, K.rot, K.hoch], [6, 88, 112, true, true]);
  const N = await AUGE.karte(bild, { haeuser: o.haeuser, holen });
  assert.deepEqual([N.rot, N.hoch], [false, false]);
});

test('the net looks at the plot and twelve metres round it, however far the photo goes, and all lies where it was', async () => {
  const weit = (x, y) => [x + 60, y - 25], // (the plot of above, far from the middle of a photo of 200 × 130 m)
    hin = P => P.map(p => weit(...p)),
    L = [haus, hof, schuppen].map(hin),
    o = {
      bild: gemalt(200, 130, koernig),
      infrarot: gemalt(200, 130, (x, y) => (L.some(P => drin(P, x, y)) ? [110, 100, 90] : [200, 60, 50])).data,
      hoch: { ...ort.hoch, x0: ort.hoch.x0 + 60, y1: ort.hoch.y1 - 25 },
      grenze: hin(ort.grenze),
      haeuser: [{ typ: 'haus', grundriss: L[0] }],
    },
    K = await AUGE.karte(o.bild, { ...o, holen });
  assert.deepEqual([K.b, K.h, K.x0, K.y0].map(Math.round), [96, 120, 36, 5]);
  const [nah, fern] = [await AUGE.boden(ort.bild, { ...ort, holen }), await AUGE.boden(o.bild, { ...o, holen })],
    zurueck = d => (d.umriss || d.grundriss).map(([x, y]) => [Math.round(x - 60), Math.round(y + 25)]).sort().join(' '), // prettier-ignore
    hier = d =>
      (d.umriss || d.grundriss)
        .map(p => p.map(Math.round))
        .sort()
        .join(' ');
  assert.deepEqual(fern.map(zurueck), nah.map(hier));
});

test('without the net, without a photo, or when it takes too long there is simply nothing more', async () => {
  const { bild, ...o } = ort;
  assert.deepEqual(await AUGE.boden(bild, { ...o, ordner: 'netz/gibtsnicht', holen }), []);
  assert.deepEqual(await AUGE.boden(null, { ...o, holen }), []);
  // a picture that shows nothing (a service without a photo here answers with one colour, or with a few words on it) is no photo: the net is not even fetched for it
  const leer = { ...bild, data: { ...bild.data, width: bild.data.width, height: bild.data.height, data: new Uint8ClampedArray(bild.data.data.length) } }, // prettier-ignore
    { width: w, height: h, data: D } = leer.data;
  for (let v = 0, k = 0; v < h; v++) for (let u = 0; u < w; u++, k += 4) D.set(((u >> 6) ^ (v >> 6)) & 1 ? [110, 138, 86, 255] : [96, 124, 72, 255], k); // prettier-ignore
  let gefragt = 0;
  const zaehlt = (...a) => (gefragt++, holen(...a));
  assert.ok((await AUGE.karte(leer, { ...o, ordner: 'netz/auge.leer', holen: zaehlt })) === null);
  assert.deepEqual([await AUGE.boden(leer, { ...o, ordner: 'netz/auge.leer', holen: zaehlt }), gefragt], [[], 0]);
  const t = Date.now();
  assert.deepEqual(await AUGE.boden(bild, { ...o, ordner: 'netz/auge.nie', holen: () => new Promise(() => {}), geduld: 0.05 }), []); // prettier-ignore
  assert.ok(Date.now() - t < 2000);
});

test('step 3 gets its trees and hedges as before, and the ground a moment later, with what was found till then', async () => {
  const { bild, infrarot, grenze, haeuser, hoch } = ort,
    baum = { typ: 'baum', x: 8, y: 12, krone: 4, quelle: 'luftbild' },
    laube = { typ: 'haus', funktion: 'laube', grundriss: schuppen, quelle: 'luftbild' },
    liste = Object.assign([baum, laube], { kahl: true }),
    finde = AUGE.samt(async () => liste, async L => ({ hoch, bestand: L }), { holen }), // prettier-ignore
    L = await finde(bild, { infrarot, grenze, haeuser });
  assert.equal(L, liste);
  assert.ok(L.kahl && L.length === 2);
  assert.deepEqual((await L.spaeter).map(d => d.art || d.funktion), ['hof']); // prettier-ignore
  // no photo: nothing is to come; the finder's own failure stays its own
  assert.equal((await AUGE.samt(async () => [baum], async () => ({}), { holen })(null, { grenze, haeuser })).spaeter, undefined); // prettier-ignore
  await assert.rejects(AUGE.samt(async () => Promise.reject(new Error('no picture')), async () => ({}))(bild, { grenze }), /no picture/); // prettier-ignore
  // … and what the page still has to ask for may fail
  const M = await AUGE.samt(async () => [], async () => Promise.reject(new Error('gone')), { holen })(bild, { infrarot, grenze, haeuser }); // prettier-ignore
  assert.deepEqual(await M.spaeter, []);
});

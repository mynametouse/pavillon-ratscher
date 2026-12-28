// planer: how high everything stands above the ground, out of the states' surface models (grund/karte/oberflaeche.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OBERFLAECHE } from '../../src/grund/karte/oberflaeche.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';

const DRESDEN = { lat: 51.0375, lon: 13.7628, bundesland: 'SN' }, // Großer Garten, a public park
  POTSDAM = { lat: 52.4035, lon: 13.0385, bundesland: 'BB' },
  SCHWERIN = { lat: 53.6235, lon: 11.4185, bundesland: 'MV' };

// a GeoTIFF as the services write it: one band of 32 bit floats, nothing packed, in strips or in tiles
function tiff(b, h, wert, { kachel = 0, gross = false, streifen = 3 } = {}) {
  const le = !gross,
    tb = kachel || b,
    th = kachel || streifen,
    spalten = Math.ceil(b / tb),
    zeilen = Math.ceil(h / th),
    n = spalten * zeilen,
    stueck = tb * th * 4,
    kopf = 8 + 2 + 11 * 12 + 4,
    orte = kopf,
    laengen = orte + 4 * n,
    daten = laengen + 4 * n,
    D = new DataView(new ArrayBuffer(daten + n * stueck));
  D.setUint16(0, gross ? 0x4d4d : 0x4949);
  D.setUint16(2, 42, le);
  D.setUint32(4, 8, le);
  const F = [
    [256, 3, 1, b],
    [257, 4, 1, h],
    [258, 3, 1, 32],
    [259, 3, 1, 1],
    [277, 3, 1, 1],
    [339, 3, 1, 3],
    ...(kachel
      ? [[322, 3, 1, tb], [323, 3, 1, th], [324, 4, n, orte], [325, 4, n, laengen]]
      : [[278, 3, 1, th], [273, 4, n, orte], [279, 4, n, laengen]]),
  ]; // prettier-ignore
  D.setUint16(8, F.length, le);
  F.forEach(([t, art, zahl, w], i) => {
    const o = 10 + i * 12;
    D.setUint16(o, t, le);
    D.setUint16(o + 2, art, le);
    D.setUint32(o + 4, zahl, le);
    if (zahl === 1 && art === 3) D.setUint16(o + 8, w, le);
    else D.setUint32(o + 8, zahl === 1 && t > 270 && t !== 339 ? { 324: daten, 325: stueck, 273: daten, 279: stueck }[t] : w, le); // prettier-ignore
  });
  for (let k = 0; k < n; k++) {
    D.setUint32(orte + 4 * k, daten + k * stueck, le);
    D.setUint32(laengen + 4 * k, stueck, le);
    for (let j = 0; j < th; j++)
      for (let i = 0; i < tb; i++) {
        const x = (k % spalten) * tb + i,
          y = Math.floor(k / spalten) * th + j;
        D.setFloat32(daten + k * stueck + 4 * (j * tb + i), x < b && y < h ? wert(x, y) : 0, le);
      }
  }
  return D.buffer;
}
const antwort = o => ({ ok: true, status: 200, headers: new Map(), ...o });

test('a surface model as GeoTIFF is read in strips and in tiles, whichever byte comes first', () => {
  const w = (x, y) => x + 100 * y + 0.5;
  for (const wie of [{}, { gross: true }, { kachel: 16 }, { kachel: 16, gross: true }]) {
    const t = OBERFLAECHE.tiff(tiff(21, 19, w, wie));
    assert.deepEqual([t.b, t.h, t.H.length], [21, 19, 21 * 19]);
    for (const [x, y] of [[0, 0], [20, 0], [15, 16], [16, 15], [20, 18]]) assert.equal(t.H[y * 21 + x], w(x, y), JSON.stringify(wie)); // prettier-ignore
  }
});

test('a file that is no such model gives an error, not wrong heights', () => {
  assert.throws(() =>
    OBERFLAECHE.tiff(new TextEncoder().encode('<ServiceExceptionReport>nein</ServiceExceptionReport>').buffer)
  );
  const gepackt = tiff(8, 8, () => 1);
  new DataView(gepackt).setUint16(10 + 3 * 12 + 8, 5, true); // compression: LZW
  assert.throws(() => OBERFLAECHE.tiff(gepackt));
});

test('the colours of Saxony become metres again, what is no colour of the ladder becomes nothing', () => {
  const H = OBERFLAECHE.farbe,
    rgb = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
  // (both ends and places in between, checked against the service's own numbers at smooth places)
  for (const [f, m] of [
    ['0b2c7a', -1.5],
    ['17708c', 0.44],
    ['00db00', 5.1],
    ['ffff00', 8.4],
    ['eea213', 11.64],
    ['c2523c', 15],
  ])
    // prettier-ignore
    assert.ok(Math.abs(H(...rgb(f), 255) - m) < 0.08, `${f}: ${H(...rgb(f), 255)}`);
  assert.ok(Number.isNaN(H(0, 0, 0, 255)) && Number.isNaN(H(255, 255, 255, 255)) && Number.isNaN(H(11, 44, 122, 0)));
});

// Saxony as it answers: pictures in its own system, UTM 33. hoch(x, y) → 15 (the end of the scale), 5.1 or 0.44 metres at a place of the garden; the relief is a grey that tells the place
const GRAU = (x, y) => 120 + Math.floor(x / 4) + 3 * Math.floor(y / 4);
function sachsen(ort, hoch, { faellt = false } = {}) {
  const U = [],
    FARBE = { 15: [0xc2, 0x52, 0x3c, 255], 5.1: [0, 0xdb, 0, 255], 0.44: [0x17, 0x70, 0x8c, 255] };
  return {
    U,
    pixel: async (u, b, h, wie) => {
      const q = new URL(u).searchParams,
        [e0, n0, e1, n1] = q.get('BBOX').split(',').map(Number),
        relief = q.get('LAYERS') === 'relief_dom',
        data = new Uint8ClampedArray(b * h * 4);
      U.push({ q, wie, b, h, e0, n0, e1, n1 });
      assert.deepEqual([q.get('CRS'), +q.get('WIDTH'), +q.get('HEIGHT')], ['EPSG:25833', b, h]);
      if (relief && faellt) throw new Error('HTTP 502');
      for (let j = 0, i = 0; j < h; j++)
        for (let x = 0; x < b; x++, i += 4) {
          const wo = GRUNDGEO.utmGrad(e0 + ((x + 0.5) * (e1 - e0)) / b, n1 - ((j + 0.5) * (n1 - n0)) / h, 33),
            [X, Y] = GRUNDGEO.meter(ort, ...wo),
            g = GRAU(X, Y);
          data.set(!relief ? FARBE[hoch(X, Y)] : X > 20 && Y > 10 ? [0, 0, 0, 0] : [g, g, g, 255], i);
        }
      return { data, width: b, height: h };
    },
  };
}
const an = (F, x, y) => F.H[Math.floor((F.y1 - y) / F.m) * F.b + Math.floor((x - F.x0) / F.m)];

test('Saxony is asked in its own system, in cells of 25 cm, and what stands along a border of the garden lies along it', async () => {
  // Görlitz lies near that system's middle, Leipzig 2.6° off it: there its north is turned by 2° against the garden's
  for (const ort of [DRESDEN, { lat: 51.3287, lon: 12.3914, bundesland: 'SN' }]) {
    const wand = (x, y) => x > -18 && x < 28 && y > 10 && y < 11,
      D = sachsen(ort, (x, y) => (wand(x, y) ? 15 : x < -18 && y < -8 ? 5.1 : 0.44)),
      R = await OBERFLAECHE.hole({ ort, kasten: [-20, -10, 30, 15] }, D);
    assert.deepEqual([R.b, R.h, R.m, R.x0, R.y1, R.art], [200, 100, 0.25, -20, 15, 'laser']);
    assert.ok(R.H.every(v => Number.isFinite(v))); // prettier-ignore
    for (let x = -17.7; x < 27.8; x += 0.25) {
      for (const y of [10.3, 10.7]) assert.ok(an(R, x, y) >= R.decke, `${x} ${y}`);
      for (const y of [9.6, 11.4]) assert.ok(an(R, x, y) < 1, `${x} ${y}`);
    }
    assert.ok(Math.abs(an(R, -19.8, -9.8) - 5.1) < 0.1 && an(R, 29.8, -9.8) < 1);
    const [q] = D.U;
    assert.deepEqual([q.q.get('LAYERS'), q.q.get('FORMAT')], ['hoehendifferenz', 'image/png']);
    // its cells, not cells beside them: the box lies on the lines of its grid
    for (const v of [q.e0, q.n0, q.e1, q.n1]) assert.equal(v * 4, Math.round(v * 4));
    assert.deepEqual([(q.e1 - q.e0) * 4, (q.n1 - q.n0) * 4], [q.b, q.h]);
  }
});

test('where tall trees reach the end of the scale, the shaded relief of the surface comes along', async () => {
  const D = sachsen(DRESDEN, (x, y) => (Math.hypot(x, y) < 5 ? 15 : 0.44)),
    R = await OBERFLAECHE.hole({ ort: DRESDEN, kasten: [-20, -10, 30, 15] }, D),
    S = R.relief;
  assert.deepEqual(D.U.map(u => u.q.get('LAYERS')), ['hoehendifferenz', 'relief_dom']); // prettier-ignore
  assert.deepEqual([S.b, S.h, S.m, S.g.length], [100, 50, 0.5, 5000]);
  // the same corner and the same garden as the heights; what is empty there is level ground
  for (const [x, y] of [[-18, 13], [14, 13], [-18, -9], [28, -9], [2, 2]]) assert.equal(an({ ...S, H: S.g, x0: R.x0, y1: R.y1 }, x, y), GRAU(x, y), `${x} ${y}`); // prettier-ignore
  assert.equal(an({ ...S, H: S.g, x0: R.x0, y1: R.y1 }, 25, 13), 143);
  // (an extra is not waited for as long as the heights)
  assert.ok(D.U[1].wie.geduld < D.U[0].wie.geduld);
});

test('without tall trees nobody asks for the relief, and one that fails takes nothing else along', async () => {
  const rund = r => (x, y) => (Math.hypot(x, y) < r ? 15 : 0.44),
    D = sachsen(DRESDEN, rund(3)),
    R = await OBERFLAECHE.hole({ ort: DRESDEN, kasten: [-20, -10, 30, 15] }, D);
  assert.equal(D.U.length, 1);
  assert.equal(R.relief, undefined);
  const F = sachsen(DRESDEN, rund(6), { faellt: true }),
    Q = await OBERFLAECHE.hole({ ort: DRESDEN, kasten: [-20, -10, 30, 15] }, F);
  assert.equal(F.U.length, 2);
  assert.deepEqual([Q.relief, an(Q, 0, 0), Q.b], [undefined, 15, 200]);
});

test('a very large property is looked at more coarsely, not refused', async () => {
  let b = 0;
  const R = await OBERFLAECHE.hole(
    { ort: DRESDEN, kasten: [-400, -300, 400, 300] },
    { pixel: async (u, w, h) => ((b = Math.max(b, w)), { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) } // prettier-ignore
  );
  assert.ok(b >= 2000 && b < 2200 && R.m === 0.4 && R.b === 2000 && R.h === 1500, `${b} ${R.m} ${R.b} ${R.h}`);
});

test('Brandenburg: the surface less the ground, and nothing where one of them is missing', async () => {
  const U = [],
    holen = async u => {
      U.push(u);
      const dgm = /dgm/.test(u);
      return antwort({
        arrayBuffer: async () => tiff(40, 30, (x, y) => (dgm ? 30 : x === 3 && y === 2 ? -9999 : 30 + x)),
      });
    },
    R = await OBERFLAECHE.hole({ ort: POTSDAM, kasten: [-20, -15, 20, 15] }, { holen });
  assert.deepEqual([R.b, R.h, R.m, R.x0, R.y1, R.art], [40, 30, 1, -20, 15, 'bild']);
  assert.equal(R.H[7], 7);
  assert.ok(Number.isNaN(R.H[2 * 40 + 3]));
  assert.equal(U.length, 2);
  for (const u of U) {
    const q = new URL(u).searchParams;
    assert.deepEqual([q.get('SERVICE'), q.get('REQUEST'), q.get('FORMAT')], ['WCS', 'GetCoverage', 'image/tiff']);
    assert.match(u, /SUBSET=x\(/);
    assert.match(u, /SCALESIZE=x\(40\),y\(30\)/);
  }
});

test('Mecklenburg-Vorpommern gives the difference itself: one question', async () => {
  const U = [];
  const R = await OBERFLAECHE.hole({ ort: SCHWERIN, kasten: [-10, -10, 10, 10] }, { holen: async u => (U.push(u), antwort({ arrayBuffer: async () => tiff(20, 20, x => x / 2) })) }); // prettier-ignore
  assert.equal(U.length, 1);
  assert.match(U[0], /mv_ndom/);
  assert.equal(R.H[5], 2.5);
});

test('where no state gives such heights away nobody is asked', async () => {
  const nie = async () => assert.fail('asked');
  assert.equal(await OBERFLAECHE.hole({ ort: { lat: 50.98, lon: 11.33, bundesland: 'TH' }, kasten: [-9, -9, 9, 9] }, { pixel: nie, holen: nie }), null); // prettier-ignore
  assert.equal(OBERFLAECHE.fuer('TH'), null);
  assert.deepEqual(
    ['SN', 'BB', 'BE', 'MV'].map(l => OBERFLAECHE.fuer(l).art),
    ['laser', 'bild', 'bild', 'bild']
  );
});

test('a place whose state nobody wrote down is looked up', async () => {
  const { bundesland, ...ort } = SCHWERIN;
  const R = await OBERFLAECHE.hole({ ort, kasten: [-5, -5, 5, 5] }, { holen: async () => antwort({ arrayBuffer: async () => tiff(10, 10, () => 4) }) }); // prettier-ignore
  assert.deepEqual([R.land, R.H[0]], [bundesland, 4]);
});

test('a service that does not answer is an error for whoever asked, with its number', async () => {
  await assert.rejects(OBERFLAECHE.hole({ ort: POTSDAM, kasten: [-9, -9, 9, 9] }, { holen: async () => ({ ok: false, status: 503 }) }), /503/); // prettier-ignore
});

const INFO = (name, wert) =>
  `<geobak_20:Attribut>\n<geobak_20:Name>Shape</geobak_20:Name>\n<geobak_20:Wert>Polygon</geobak_20:Wert>\n</geobak_20:Attribut><geobak_20:Attribut>\n<geobak_20:Name>${name}</geobak_20:Name>\n<geobak_20:Wert>${wert}</geobak_20:Wert>\n</geobak_20:Attribut>`;
test('when the laser flew over it stands in the source', async () => {
  let url = '';
  const tag = await OBERFLAECHE.tag(DRESDEN, { holen: async u => ((url = u), antwort({ text: async () => INFO('Datum', '27.11. - 28.12.2024') })) }); // prettier-ignore
  assert.equal(tag, '27.11. – 28.12.2024');
  assert.match(url, /QUERY_LAYERS=aktualitaet/);
  // the middle of what is asked is the place itself, in the same system as the pictures
  const q0 = new URL(url).searchParams,
    [e0, n0, e1, n1] = q0.get('BBOX').split(',').map(Number),
    soll = GRUNDGEO.utm(DRESDEN.lon, DRESDEN.lat, 33);
  assert.equal(q0.get('CRS'), 'EPSG:25833');
  assert.ok(Math.hypot((e0 + e1) / 2 - soll[0], (n0 + n1) / 2 - soll[1]) < 0.18);
  const q = OBERFLAECHE.quelle('SN', tag);
  assert.equal(q.stand, tag);
  assert.match(q.von, /GeoSN/);
  assert.equal(q.lizenz, 'dl-de/by-2-0');
  assert.match(q.link, /^https:/);
  assert.equal(await OBERFLAECHE.tag(DRESDEN, { holen: async () => { throw new Error('weg'); } }), ''); // prettier-ignore
  assert.equal(await OBERFLAECHE.tag(POTSDAM, { holen: async () => assert.fail('asked') }), '');
  assert.match(OBERFLAECHE.quelle('BE').von, /Geoportal Berlin/); // (the licence wants both named)
  assert.match(OBERFLAECHE.quelle('BB').stand, /^\d{4}$/);
});

test('the true height of a tall crown: the highest of the places asked, null when nobody says it', async () => {
  const W = ['18,42', '21,07', '3,1'];
  const h = await OBERFLAECHE.spitze(DRESDEN, [[1, 2], [2, 2], [3, 2]], { holen: async () => antwort({ text: async () => INFO('Raster.DifferenzM', W.shift()) }) }); // prettier-ignore
  assert.equal(h, 21.07);
  assert.equal(await OBERFLAECHE.spitze(DRESDEN, [[1, 2]], { holen: async () => ({ ok: false, status: 500 }) }), null);
  assert.equal(await OBERFLAECHE.spitze(DRESDEN, [[1, 2]], { holen: async () => antwort({ text: async () => INFO('Raster.DifferenzM', 'NoData') }) }), null); // prettier-ignore
});

test('a height is asked for at the middle of the service’s cell: at its border the next one would answer', async () => {
  for (const [m, wie] of [
    [0.25, {}],
    [0.4, { m: 0.4 }],
  ])
    // prettier-ignore
    for (const p of [[-15.625, 1.125], [3.1, -7.77], [0, 0]]) { // prettier-ignore
      let mitte = [];
      const holen = async u => {
        const [e0, n0, e1, n1] = new URL(u).searchParams.get('BBOX').split(',').map(Number);
        mitte = [(e0 + e1) / 2, (n0 + n1) / 2];
        return antwort({ text: async () => INFO('Raster.DifferenzM', '17,5') });
      };
      assert.equal(await OBERFLAECHE.spitze(DRESDEN, [p], { ...wie, holen }), 17.5);
      GRUNDGEO.utm(...GRUNDGEO.grad(DRESDEN, ...p), 33).forEach((v, i) =>
        assert.ok(Math.abs(mitte[i] - (Math.floor(v / m) + 0.5) * m) < 0.002, `${p} ${mitte[i]} ${v}`)
      );
    }
});

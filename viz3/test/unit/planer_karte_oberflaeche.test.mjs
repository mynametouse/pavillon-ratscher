// planer: how high everything stands above the ground, out of the states' surface models (grund/karte/oberflaeche.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OBERFLAECHE } from '../../src/grund/karte/oberflaeche.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';

const DRESDEN = { lat: 51.0375, lon: 13.7628, bundesland: 'SN' }, // Großer Garten, a public park
  POTSDAM = { lat: 52.4035, lon: 13.0385, bundesland: 'BB' },
  SCHWERIN = { lat: 53.6235, lon: 11.4185, bundesland: 'MV' },
  KOELN = { lat: 50.9595, lon: 6.971, bundesland: 'NW' }; // Flora, a public garden

// LZW the way TIFF has it (and libtiff writes it): the highest bit of a code first, 9 to 12 bits, one bit more as soon as the table is full for the old length, a new table before 4,096
function lzw(B) {
  const aus = [];
  let rest = 0,
    da = 0,
    T,
    bits;
  const code = c => {
      for (rest = (rest << bits) | c, da += bits; da >= 8; da -= 8) aus.push((rest >> (da - 8)) & 255);
      rest &= (1 << da) - 1;
    },
    neu = () => (code(256), (T = new Map()), (bits = 9));
  bits = 9;
  neu();
  let s = B[0];
  for (let i = 1; i < B.length; i++) {
    const k = s * 256 + B[i];
    if (T.has(k)) s = T.get(k);
    else {
      code(s);
      const n = 258 + T.size;
      T.set(k, n);
      if (n === 4093) neu();
      else if (n + 1 > (1 << bits) - 1 && bits < 12) bits++;
      s = B[i];
    }
  }
  code(s);
  if (258 + T.size + 1 > (1 << bits) - 1 && bits < 12) bits++;
  code(257);
  if (da) aus.push((rest << (8 - da)) & 255);
  return Uint8Array.from(aus);
}
// a GeoTIFF as the services write it: one band of 32 bit floats, in strips or in tiles, packed or not
function tiff(b, h, wert, { kachel = 0, gross = false, streifen = 3, gepackt = false } = {}) {
  const le = !gross,
    tb = kachel || b,
    th = kachel || streifen,
    spalten = Math.ceil(b / tb),
    zeilen = Math.ceil(h / th),
    n = spalten * zeilen,
    S = Array.from({ length: n }, (_, k) => {
      // (the last strip ends with the picture, a tile is always whole)
      const oben = Math.floor(k / spalten) * th,
        d = new DataView(new ArrayBuffer(tb * (kachel ? th : Math.min(th, h - oben)) * 4));
      for (let o = 0; o < d.byteLength; o += 4) {
        const x = (k % spalten) * tb + ((o / 4) % tb),
          y = oben + Math.floor(o / 4 / tb);
        d.setFloat32(o, x < b && y < h ? wert(x, y) : 0, le);
      }
      return gepackt ? lzw(new Uint8Array(d.buffer)) : new Uint8Array(d.buffer);
    }),
    kopf = 8 + 2 + 11 * 12 + 4,
    orte = kopf,
    laengen = orte + 4 * n,
    daten = laengen + 4 * n,
    D = new DataView(new ArrayBuffer(daten + S.reduce((l, s) => l + s.length, 0)));
  D.setUint16(0, gross ? 0x4d4d : 0x4949);
  D.setUint16(2, 42, le);
  D.setUint32(4, 8, le);
  const F = [
    [256, 3, 1, b],
    [257, 4, 1, h],
    [258, 3, 1, 32],
    [259, 3, 1, gepackt ? 5 : 1],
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
    else D.setUint32(o + 8, zahl === 1 && t > 270 && t !== 339 ? { 324: daten, 325: S[0].length, 273: daten, 279: S[0].length }[t] : w, le); // prettier-ignore
  });
  let o = daten;
  S.forEach((s, k) => {
    D.setUint32(orte + 4 * k, o, le);
    D.setUint32(laengen + 4 * k, s.length, le);
    new Uint8Array(D.buffer).set(s, o);
    o += s.length;
  });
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

test('a packed one, too (LZW), as North Rhine-Westphalia sends its ground', () => {
  // written by libtiff itself: three steps to the east, three to the south, a house on them
  const echt = 'SUkqAHQBAACAAAAEghQKCQaCwOEweFQiHAAlQmIwKJxCJReKRgAEyExyBR6Nx2RR+Rw2TQyUQuVQ+Ky2NS6MzGQySaTObSCcSuTzqUw+GTCLTKgUCczWizeSz2dz6eS+nUKn0ijSWjyClVemyyo0Oo1WqV+a1imWOTRNAImC2e02gAWq22y3UGpXOvTUoQm7wK8gC9328X+BFK0o3B4W24TD4YAYKBFSE47G4/JZHKADIXzAZi9Zm/ZvA4ZAYjQ6DRYjF5PLajL6vVZzXZ7NbG94zR4nbbXcabGanK6ze63YZ3Za/Y7TS6TkZ/f8vec3fcPg8Thcbk7nFbvn9ngc3hd3pQnd+HwePlafy9rmegAFiE+yBe71+35e/5gAtQn7wL8/b8f39P8AAuITASBQJAMBwRAsEvi+kGwZB74QjAD9wpCcLQVDEDwzA0OQXCUHQ/CD6wq/8Sv5E0SQ1FUOw3BcDRDGD6xDFMaQvE8VxdHMWoCACgAAAQMAAQAAABgAAAABAQMAAQAAABAAAAACAQMAAQAAACAAAAADAQMAAQAAAAUAAAAGAQMAAQAAAAEAAAARAQQAAQAAAAgAAAAWAQMAAQAAABAAAAAXAQQAAQAAAGwBAAAcAQMAAQAAAAEAAABTAQMAAQAAAAMAAAAAAAAA', // prettier-ignore
    E = OBERFLAECHE.tiff(Uint8Array.from(atob(echt), c => c.charCodeAt(0)).buffer),
    stufe = (x, y) => 50 + Math.floor(x / 8) / 2 + Math.floor(y / 6) * 2 + (x >= 9 && x < 15 && y >= 5 && y < 11 ? 18.25 : 0); // prettier-ignore
  assert.deepEqual([E.b, E.h], [24, 16]);
  E.H.forEach((v, i) => assert.equal(v, stufe(i % 24, Math.floor(i / 24)), 'cell ' + i));
  // rough ground fills the table of codes several times in one strip, level ground makes runs that name themselves
  let z = 7;
  const rau = Float32Array.from({ length: 90 * 70 }, () => 40 + (z = (z * 16807) % 2147483647) / 1e8);
  for (const [w, wie] of [
    [(x, y) => rau[y * 90 + x], { streifen: 34 }],
    [(x, y) => rau[y * 90 + x], { streifen: 70, gross: true }],
    [(x, y) => rau[y * 90 + x], { kachel: 32 }],
    [() => 0, { streifen: 70 }],
    [(x, y) => 48.82 + (y >> 4), { streifen: 34 }],
  ]) {
    const t = OBERFLAECHE.tiff(tiff(90, 70, w, { ...wie, gepackt: true }));
    assert.deepEqual([t.b, t.h], [90, 70]);
    assert.ok(
      t.H.every((v, i) => v === Math.fround(w(i % 90, Math.floor(i / 90)))),
      JSON.stringify(wie)
    );
  }
});

test('a file that is no such model, or half of one, gives an error, not wrong heights', () => {
  assert.throws(() =>
    OBERFLAECHE.tiff(new TextEncoder().encode('<ServiceExceptionReport>nein</ServiceExceptionReport>').buffer)
  );
  const anders = (t, w, wie) => {
    const F = tiff(8, 8, () => 1, wie);
    new DataView(F).setUint16(10 + t * 12 + 8, w, true);
    return F;
  };
  assert.throws(() => OBERFLAECHE.tiff(anders(3, 8)), /another kind/); // packed as in a PNG
  assert.throws(() => OBERFLAECHE.tiff(anders(3, 5)), /broken/); // it says packed, and is not
  assert.throws(() => OBERFLAECHE.tiff(anders(2, 16)), /another kind/); // half as many bits
  const G = tiff(40, 40, (x, y) => x * y, { gepackt: true, streifen: 40 });
  assert.throws(() => OBERFLAECHE.tiff(G.slice(0, G.byteLength - 300)), /broken/);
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

test('North Rhine-Westphalia: the laser’s surface less its ground, one packed, one not', async () => {
  const U = [],
    holen = async u => {
      U.push(u);
      const dgm = /wcs_nw_dgm\?.*COVERAGEID=nw_dgm&/.test(u);
      assert.ok(dgm || /^https:\/\/www\.wcs\.nrw\.de\/geobasis\/wcs_nw_dom\?.*COVERAGEID=nw_dom&/.test(u), u);
      return antwort({ arrayBuffer: async () => tiff(40, 30, (x, y) => (dgm ? 48 + y / 8 : 48 + y / 8 + (x > 9 && x < 15 ? 12.5 : 0)), { gepackt: dgm, streifen: 34 }) }); // prettier-ignore
    },
    R = await OBERFLAECHE.hole({ ort: KOELN, kasten: [-20, -15, 20, 15] }, { holen });
  assert.deepEqual([R.b, R.h, R.m, R.x0, R.y1, R.art, R.land, R.decke], [40, 30, 1, -20, 15, 'laser', 'NW', Infinity]);
  assert.deepEqual([R.H[5 * 40 + 12], R.H[5 * 40 + 20]], [12.5, 0]);
  assert.equal(U.length, 2);
  const q = OBERFLAECHE.quelle('NW');
  assert.deepEqual([q.von, q.lizenz], ['Geobasis NRW', 'dl-de/zero-2-0']);
  assert.match(q.was, /Laser/);
  // the heights are the true ones, up to the top of the tallest tree: nobody has to be asked for single points
  assert.equal(await OBERFLAECHE.spitze(KOELN, [[1, 2]], { holen: async () => assert.fail('asked') }), null);
});

test('where no state gives such heights away nobody is asked', async () => {
  const nie = async () => assert.fail('asked');
  assert.equal(await OBERFLAECHE.hole({ ort: { lat: 50.98, lon: 11.33, bundesland: 'TH' }, kasten: [-9, -9, 9, 9] }, { pixel: nie, holen: nie }), null); // prettier-ignore
  assert.equal(OBERFLAECHE.fuer('TH'), null);
  assert.deepEqual(
    ['SN', 'NW', 'BB', 'BE', 'MV'].map(l => OBERFLAECHE.fuer(l).art),
    ['laser', 'laser', 'bild', 'bild', 'bild']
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

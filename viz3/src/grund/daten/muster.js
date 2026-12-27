// ===================== planer: a made-up place that answers like the open services (MUSTER, pure) =====================
// For tests and for trying things without a network: houses, ground, ways, water and trees nobody lives in, given out in the services' own forms, so that the loaders
// go the whole way they go with real data.
//   const m = MUSTER.ort({ lat, lon, land = 'DE' })       m.holen(url, options): a stand-in for fetch, null-safe: what it does not know is a 404       m.aus: Set of hosts that are
//     down. land: anything but 'DE' has its houses in OpenStreetMap
//   m.grenze, m.haeuser, m.hoehe(x, y)       what it is made of (metres around the place, m above the sea)
//   MUSTER.koerper({ art, w, d, traufe, first, az, x, y }) → { dach: [face …], wand: [face …], grundriss }     a house as faces [[x, y, z] …]; w along its ridge
//   MUSTER.b3dm([{ kennung, zweck, dach, wand }], nullpunkt) → bytes     faces [[e, n, h] …] in Web Mercator and metres
//   MUSTER.png({ w, h, data }) → Promise of bytes     MUSTER.entziffere(bytes) → Promise of { w, h, data }: reads those again (in node, for NETZ.mach)
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { GELAENDE } from './gelaende.js';
import { MVT } from './mvt.js';
export const MUSTER = (() => {
  // ---------------- houses ----------------
  function koerper({ art = 'sattel', w, d, traufe, first, az = 0, x = 0, y = 0, k = d / 2, knick = 0.62 }) {
    const W = (az * Math.PI) / 180,
      u = [Math.sin(W), Math.cos(W)], // along the ridge
      v = [Math.cos(W), -Math.sin(W)], // to its right
      p = (a, b, z) => [x + a * u[0] + b * v[0], y + a * u[1] + b * v[1], z],
      A = w / 2,
      B = d / 2,
      dach = [],
      // the height of the roof over the edge of the house, for the walls
      rand = { hinten: [], vorn: [], links: [], rechts: [] };
    if (art === 'flach') dach.push([p(-A, B, first), p(A, B, first), p(A, -B, first), p(-A, -B, first)]);
    else if (art === 'pult') dach.push([p(-A, B, traufe), p(A, B, traufe), p(A, -B, first), p(-A, -B, first)]);
    else if (art === 'sattel') {
      dach.push([p(-A, B, traufe), p(A, B, traufe), p(A, 0, first), p(-A, 0, first)]);
      dach.push([p(A, -B, traufe), p(-A, -B, traufe), p(-A, 0, first), p(A, 0, first)]);
      rand.vorn = [p(A, 0, first)];
      rand.hinten = [p(-A, 0, first)];
    } else if (art === 'walm' || art === 'zelt') {
      const r = art === 'zelt' ? 0 : A - k;
      if (r > 0) {
        dach.push([p(-A, B, traufe), p(A, B, traufe), p(r, 0, first), p(-r, 0, first)]);
        dach.push([p(A, -B, traufe), p(-A, -B, traufe), p(-r, 0, first), p(r, 0, first)]);
      } else {
        dach.push([p(-A, B, traufe), p(A, B, traufe), p(0, 0, first)]);
        dach.push([p(A, -B, traufe), p(-A, -B, traufe), p(0, 0, first)]);
      }
      dach.push([p(A, B, traufe), p(A, -B, traufe), p(r, 0, first)]);
      dach.push([p(-A, -B, traufe), p(-A, B, traufe), p(-r, 0, first)]);
    } else if (art === 'krueppelwalm') {
      const b = B * 0.4, // so wide the small hip is at the gable
        h = first - (first - traufe) * 0.4,
        r = A - 1.2;
      for (const s of [1, -1]) {
        dach.push([p(-A * s, B * s, traufe), p(A * s, B * s, traufe), p(A * s, b * s, h), p(r * s, 0, first), p(-r * s, 0, first), p(-A * s, b * s, h)]); // prettier-ignore
        dach.push([p(A * s, b, h), p(A * s, -b, h), p(r * s, 0, first)]);
      }
      rand.vorn = [p(A, -b, h), p(A, b, h)];
      rand.hinten = [p(-A, b, h), p(-A, -b, h)];
    } else if (art === 'mansard') {
      const b = B * 0.72,
        h = traufe + (first - traufe) * knick;
      for (const s of [1, -1]) {
        dach.push([p(-A * s, B * s, traufe), p(A * s, B * s, traufe), p(A * s, b * s, h), p(-A * s, b * s, h)]);
        dach.push([p(-A * s, b * s, h), p(A * s, b * s, h), p(A * s, 0, first), p(-A * s, 0, first)]);
      }
      rand.vorn = [p(A, -b, h), p(A, 0, first), p(A, b, h)];
      rand.hinten = [p(-A, b, h), p(-A, 0, first), p(-A, -b, h)];
    }
    const hl = art === 'flach' ? first : art === 'pult' ? first : traufe, // over the left side (−B)
      hr = art === 'flach' ? first : traufe,
      wand = [
        [p(-A, -B, 0), p(A, -B, 0), p(A, -B, hl), p(-A, -B, hl)],
        [p(A, B, 0), p(-A, B, 0), p(-A, B, hr), p(A, B, hr)],
        [p(A, -B, 0), p(A, B, 0), p(A, B, hr), ...rand.vorn.slice().reverse(), p(A, -B, hl)],
        [p(-A, B, 0), p(-A, -B, 0), p(-A, -B, hl), ...rand.hinten.slice().reverse(), p(-A, B, hr)],
      ];
    return { dach, wand, grundriss: [p(-A, -B, 0), p(-A, B, 0), p(A, B, 0), p(A, -B, 0)].map(q => q.slice(0, 2)) };
  }
  // a flat face in triangles: seen along its largest direction
  function dreiecke(F) {
    const n = [0, 0, 0];
    F.forEach((a, i) => {
      const b = F[(i + 1) % F.length];
      n[0] += (a[1] - b[1]) * (a[2] + b[2]);
      n[1] += (a[2] - b[2]) * (a[0] + b[0]);
      n[2] += (a[0] - b[0]) * (a[1] + b[1]);
    });
    const g = n.map(Math.abs),
      k = g[2] >= 0.05 * Math.max(...g) ? [0, 1] : g[0] > g[1] ? [1, 2] : [0, 2],
      P = F.map(p => [p[k[0]], p[k[1]]]),
      tri = GBFORM.dreiecke(P),
      out = [];
    for (let i = 0; i + 2 < tri.length; i += 3) out.push([F[tri[i]], F[tri[i + 1]], F[tri[i + 2]]]);
    return out;
  }

  // ---------------- 3D Tiles ----------------
  const auf = (b, n, f) => {
    const o = new Uint8Array(Math.ceil(b.length / n) * n).fill(f);
    o.set(b);
    return o;
  };
  function kette(teile) {
    const o = new Uint8Array(teile.reduce((s, t) => s + t.length, 0));
    let i = 0;
    for (const t of teile) (o.set(t, i), (i += t.length));
    return o;
  }
  const u32 = (...z) => new Uint8Array(new Uint32Array(z).buffer),
    json = o => new TextEncoder().encode(JSON.stringify(o));
  function b3dm(haeuser, [e0, n0, h0]) {
    const pos = [],
      batch = [],
      T = { gml_id: [], gebaeudefunktion: [], surface: [] };
    for (const h of haeuser)
      for (const [surface, L] of [
        ['roof', h.dach],
        ['wall', h.wand],
      ]) {
        // prettier-ignore
        const b = T.gml_id.push(h.kennung) - 1;
        T.gebaeudefunktion.push(h.zweck);
        T.surface.push(surface);
        for (const F of L) for (const t of dreiecke(F)) for (const p of t) (pos.push(p[0] - e0, p[2] - h0, -(p[1] - n0)), batch.push(b)); // prettier-ignore
      }
    const n = batch.length,
      P = new Uint8Array(new Float32Array(pos).buffer),
      B = new Uint8Array(new Float32Array(batch).buffer),
      I = auf(new Uint8Array(new Uint32Array(n).map((_, i) => i).buffer), 4, 0),
      bin = kette([P, B, I]),
      g = {
        asset: { version: '2.0' },
        scene: 0,
        scenes: [{ nodes: [0] }],
        nodes: [{ mesh: 0 }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0, _BATCHID: 1 }, indices: 2, mode: 4 }] }],
        accessors: [
          { bufferView: 0, componentType: 5126, count: n, type: 'VEC3' },
          { bufferView: 1, componentType: 5126, count: n, type: 'SCALAR' },
          { bufferView: 2, componentType: 5125, count: n, type: 'SCALAR' },
        ],
        bufferViews: [
          { buffer: 0, byteOffset: 0, byteLength: P.length },
          { buffer: 0, byteOffset: P.length, byteLength: B.length },
          { buffer: 0, byteOffset: P.length + B.length, byteLength: I.length },
        ],
        buffers: [{ byteLength: bin.length }],
      },
      gj = auf(json(g), 4, 32),
      glb = kette([u32(0x46546c67, 2, 28 + gj.length + bin.length, gj.length, 0x4e4f534a), gj, u32(bin.length, 0x004e4942), bin]), // prettier-ignore
      fj = auf(json({ BATCH_LENGTH: T.gml_id.length }), 4, 32),
      bj = auf(json(T), 4, 32);
    return kette([new TextEncoder().encode('b3dm'), u32(1, 28 + fj.length + bj.length + glb.length, fj.length, 0, bj.length, 0), fj, bj, glb]); // prettier-ignore
  }

  // ---------------- pictures ----------------
  const CRC = new Uint32Array(256).map((_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });
  const crc = b => {
    let c = 0xffffffff;
    for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const durch = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
  const gross = v => Uint8Array.of(v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
  async function png({ w, h, data }) {
    const roh = new Uint8Array(h * (1 + 3 * w));
    for (let y = 0, o = 0, i = 0; y < h; y++) {
      o++; // (each row begins with its filter: none)
      for (let x = 0; x < w; x++, i += 4) ((roh[o++] = data[i]), (roh[o++] = data[i + 1]), (roh[o++] = data[i + 2]));
    }
    const stueck = (art, b) => {
      const t = kette([new TextEncoder().encode(art), b]);
      return kette([gross(b.length), t, gross(crc(t))]);
    };
    return kette([
      Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
      stueck('IHDR', kette([gross(w), gross(h), Uint8Array.of(8, 2, 0, 0, 0)])),
      stueck('IDAT', await durch(roh, new CompressionStream('deflate'))),
      stueck('IEND', new Uint8Array(0)),
    ]);
  }
  async function entziffere(b) {
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength),
      w = d.getUint32(16),
      h = d.getUint32(20),
      teile = [];
    for (let o = 8; o < b.length; o += 12 + d.getUint32(o))
      if (new TextDecoder().decode(b.subarray(o + 4, o + 8)) === 'IDAT') teile.push(b.subarray(o + 8, o + 8 + d.getUint32(o))); // prettier-ignore
    const roh = await durch(kette(teile), new DecompressionStream('deflate')),
      data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0, o = 0, i = 0; y < h; y++) {
      if (roh[o++]) throw new Error('nur Bilder von MUSTER.png');
      for (let x = 0; x < w; x++, i += 4) ((data[i] = roh[o++]), (data[i + 1] = roh[o++]), (data[i + 2] = roh[o++]), (data[i + 3] = 255)); // prettier-ignore
    }
    return { w, h, data };
  }

  // ---------------- the place ----------------
  function ort(wo) {
    const { lat, lon, land = 'DE' } = wo;
    // a gentle slope to the south with a hollow the brook runs in; 214 m above the sea
    const bach = x => -34 - 0.06 * x + 3 * Math.sin(x / 22);
    const hoehe = (x, y) =>
      214 +
      0.045 * y -
      0.01 * x +
      6 * Math.exp(-((x - 180) ** 2 + (y - 160) ** 2) / 9000) -
      1.1 * Math.exp(-(((y - bach(x)) / 3.2) ** 2));
    const grenze = [[-14, -27], [15, -29], [16.5, 24], [-13, 25.5]]; // prettier-ignore
    const haeuser = [
      { kennung: 'MUSTER0001', zweck: '31001_1010', art: 'sattel', w: 11, d: 8.6, traufe: 4.4, first: 8.3, az: 93, x: -3, y: 14 },
      { kennung: 'MUSTER0002', zweck: '31001_2463', art: 'pult', w: 6, d: 3.4, traufe: 2.3, first: 2.9, az: 3, x: 11.5, y: 15 },
      { kennung: 'MUSTER0003', zweck: '31001_1010', art: 'walm', w: 13, d: 9, traufe: 5.2, first: 9, az: 91, x: -36, y: 15 },
      { kennung: 'MUSTER0004', zweck: '31001_1010', art: 'krueppelwalm', w: 11, d: 9, traufe: 3.4, first: 8.4, az: 0, x: 38, y: 13 },
      { kennung: 'MUSTER0005', zweck: '31001_2463', art: 'flach', w: 6, d: 3.2, traufe: 2.6, first: 2.6, az: 0, x: 28, y: 18 },
      { kennung: 'MUSTER0006', zweck: '31001_1010', art: 'mansard', w: 12, d: 10, traufe: 3.6, first: 9.4, az: 88, x: -62, y: 16 },
      { kennung: 'MUSTER0007', zweck: '31001_1010', art: 'zelt', w: 9.5, d: 9.5, traufe: 5.6, first: 8.6, az: 4, x: 64, y: 15 },
      { kennung: 'MUSTER0008', zweck: '31001_2721', art: 'sattel', w: 22, d: 12, traufe: 5, first: 10.5, az: 40, x: -30, y: 62 },
      { kennung: 'MUSTER0009', zweck: '31001_1010', art: 'sattel', w: 10, d: 8.2, traufe: 4.2, first: 7.9, az: 92, x: 6, y: 58 },
    ]; // prettier-ignore
    const baeume = [[-8, -8], [7, -14], [-10, -22], [30, -6], [-40, -8], [52, -16], [-26, 2], [70, 40]]; // prettier-ignore
    const strasse = [[-200, 37], [-60, 34.5], [0, 33.6], [70, 35], [200, 40]], // prettier-ignore
      gartenweg = [[3.2, 31], [3, 8], [-2, -6], [2, -26]], // prettier-ignore
      hecke = [[-13.4, -26], [-12.6, 9]], // prettier-ignore
      zaun = [[15.2, -28], [16.2, 10]], // prettier-ignore
      wald = [[-90, 90], [60, 95], [110, 190], [-120, 180]], // prettier-ignore
      linie = L => L.map(p => GRUNDGEO.grad(wo, ...p)),
      bachL = Array.from({ length: 41 }, (_, i) => [-200 + 10 * i, bach(-200 + 10 * i)]);

    // ---- the buildings: root → one block → one tile
    const [E0, N0] = GRUNDGEO.merc(10.45, 51.1),
      H0 = 573.385,
      // (the service stretches heights by 1.62, and a house's nought is the lowest ground along its walls)
      zuMerc = p => [...GRUNDGEO.merc(...GRUNDGEO.grad(wo, p[0], p[1])), 1.62 * p[2]],
      koerperM = haeuser.map(h => {
        const K = koerper(h);
        return { kennung: h.kennung, zweck: h.zweck, dach: K.dach.map(F => F.map(zuMerc)), wand: K.wand.map(F => F.map(zuMerc)) }; // prettier-ignore
      }),
      [em, nm] = GRUNDGEO.merc(lon, lat),
      dx = 1000 + 2000 * Math.floor((em - E0) / 2000), // (the tiles stand on a grid of 2000)
      dy = 1000 + 2000 * Math.floor((nm - N0) / 2000),
      S = 'https://sgx.geodatenzentrum.de/gdz_basemapde_3d_gebaeude/',
      asset = { generator: 'pg2b3dm', version: '1.0' },
      block = (x, y, name) => ({ box: [E0 + x, N0 + y, 50000, 50000, H0, 'lod2_3857_null_data/' + name], g: 500 }),
      tafel = b => ({ g: 0, root: { children: b.map(q => ({ b: q })), refine: 'Replace', box: [0, 0, 50000, 50000, H0], g: 500 }, asset }); // prettier-ignore
    const fest = {
      [S + 'lod2_3857_null.json']: () =>
        json({ g: 500, root: { children: [block(dx, dy, 'red_external_1.json'), block(dx + 200000, dy, 'red_external_2.json')], refine: 'Add', box: [E0, N0, 600000, 700000, H0], g: 500 }, asset }), // prettier-ignore
      [S + 'lod2_3857_null_data/red_external_1.json']: () => json(tafel([[dx, dy, '17'], [dx + 6000, dy, '18']])), // prettier-ignore
      [S + 'lod2_3857_null_data/tiles/17.b3dm']: () => b3dm(koerperM, [E0, N0, H0]),
    };

    // ---- the official map: one layer per kind
    function vektor(z, x, y) {
      const [w, n] = GRUNDGEO.kachelGrad(z, x, y),
        ecke = GRUNDGEO.merc(w, n),
        weite = (2 * Math.PI * 6378137) / 2 ** z,
        px = ([l, b]) => {
          const [e, m] = GRUNDGEO.merc(l, b);
          return [Math.round(((e - ecke[0]) / weite) * 4096), Math.round(((ecke[1] - m) / weite) * 4096)];
        },
        ebene = dinge => ({ umfang: 4096, dinge });
      return MVT.schreib({
        Verkehrslinie: ebene([
          { art: 'linie', geo: [linie(strasse).map(px)], werte: { klasse: 'Gemeindestraße', breite: 5, oberflaeche: 'Bitumen, Asphalt', name: 'Musterstraße', ebene: 0 } },
        ]),
        Gewaesserlinie: ebene([{ art: 'linie', geo: [linie(bachL).map(px)], werte: { klasse: 'Gewässerachse', breite: 3, name: 'Musterbach' } }]),
        Vegetationslinie: ebene([{ art: 'linie', geo: [linie(hecke).map(px)], werte: { klasse: 'Hecke', breite: 1 } }]),
        Vegetationspunkt: ebene([{ art: 'punkt', geo: linie([baeume[5]]).map(px), werte: { klasse: 'Laubbaum' } }]),
        Vegetationsflaeche: ebene([{ art: 'flaeche', geo: [{ aussen: linie(wald).map(px), loecher: [] }], werte: { klasse: 'Laubholz' } }]),
        Gebaeudeflaeche: ebene(haeuser.map(h => ({ art: 'flaeche', geo: [{ aussen: linie(koerper(h).grundriss).map(px), loecher: [] }], werte: { klasse: 'Wohngebäude', hoehe: h.first } }))),
      }); // prettier-ignore
    }
    // ---- OpenStreetMap
    // (in Germany the official services have the houses; elsewhere they are drawn here, some with their heights and roofs, some without, as it is in life)
    const DACHWORT = { sattel: 'gabled', pult: 'skillion', walm: 'hipped', krueppelwalm: 'half-hipped', flach: 'flat' },
      gebaeude = (h, i) => ({
        building: h.w * h.d > 150 ? 'barn' : h.w * h.d > 60 ? 'house' : 'garage',
        ...(i < 5 ? { 'roof:shape': DACHWORT[h.art], height: h.first.toFixed(1), 'roof:height': (h.first - h.traufe).toFixed(1) } : {}), // prettier-ignore
      });
    const osm = () => {
      let id = 1;
      const punkte = L => linie(L).map(([l, b]) => ({ lat: b, lon: l })),
        weg = (L, tags) => ({ type: 'way', id: id++, tags, geometry: punkte(L), nodes: L.map(() => id++) });
      return json({
        version: 0.6,
        osm3s: { timestamp_osm_base: '2026-12-01T00:00:00Z' },
        elements: [
          ...baeume.map((p, i) => ({ type: 'node', id: id++, ...punkte([p])[0], tags: { natural: 'tree', genus: ['Malus', 'Tilia', 'Prunus'][i % 3] } })),
          weg(strasse.map(p => [p[0], p[1] + 0.7]), { highway: 'residential', surface: 'asphalt', name: 'Musterstraße' }),
          weg(gartenweg, { highway: 'footway', width: '1.2', surface: 'paving_stones' }),
          weg(hecke.map(p => [p[0] + 0.3, p[1]]), { barrier: 'hedge', height: '1.6' }),
          weg(zaun, { barrier: 'fence', fence_type: 'wood' }),
          ...(land === 'DE' ? [] : haeuser).map((h, i) => weg([...koerper(h).grundriss, koerper(h).grundriss[0]], gebaeude(h, i))),
        ],
      }); // prettier-ignore
    };
    // ---- the ground
    async function boden(z, x, y, px) {
      const Z = new Float64Array(px * px),
        q = 2 ** (19 - z) / 256;
      for (let j = 0; j < px; j++)
        for (let i = 0; i < px; i++) {
          const [l, b] = GRUNDGEO.kachelGrad(z, x + (i + 0.5) / px, y + (j + 0.5) / px),
            p = GRUNDGEO.meter(wo, l, b);
          Z[j * px + i] = Math.round(hoehe(p[0], p[1]) / q) * q;
        }
      return png(GELAENDE.kodiere(Z, px, px, q));
    }

    const aus = new Set();
    async function holen(url, o = {}) {
      const antwort = b => ({ ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }); // prettier-ignore
      if (o.signal && o.signal.aborted) throw new Error('aborted');
      if (aus.has(new URL(url).host)) throw new TypeError('Failed to fetch');
      let m;
      if (fest[url]) return antwort(fest[url]());
      if ((m = /bm_web_de_3857\/(\d+)\/(\d+)\/(\d+)\.pbf$/.exec(url)))
        return antwort(vektor(...m.slice(1).map(Number)));
      if ((m = /mapterhorn\.com\/(\d+)\/(\d+)\/(\d+)\.webp$/.exec(url))) return antwort(await boden(...m.slice(1).map(Number), 512)); // prettier-ignore
      if (/api.interpreter$/.test(url)) return antwort(osm());
      return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    }
    return {
      ort: { lat, lon, land, ...(land === 'DE' ? { bundesland: 'BB' } : {}) },
      grenze,
      haeuser,
      baeume,
      hoehe,
      bach,
      holen,
      aus,
    };
  }
  return { ort, koerper, dreiecke, b3dm, png, entziffere };
})();

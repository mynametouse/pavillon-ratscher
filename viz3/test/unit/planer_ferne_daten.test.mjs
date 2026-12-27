// the far land out of the open services (src/grund/ferne/ferne_daten.js): heights and what covers the land up to 15 km around, from tiles made here. No network. docs/planer/ferne.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { NETZ } from '../../src/grund/daten/netz.js';
import { MVT } from '../../src/grund/daten/mvt.js';
import { GELAENDE } from '../../src/grund/daten/gelaende.js';
import { FERNEREIN as F } from '../../src/grund/ferne/ferne_rein.js';
import { FERNEDATEN as D } from '../../src/grund/ferne/ferne_daten.js';

const ORT = { lat: 50.9776, lon: 11.3353 }, // (a public park)
  nah = (a, b, tol, was = '') => assert.ok(Math.abs(a - b) <= tol, `${was} ${a} statt ${b} (± ${tol})`);
// a hill of 180 m three kilometres north, a slope up to the east
const berg = (x, y) => 210 + 0.004 * x + 180 * Math.exp(-(x * x + (y - 3000) ** 2) / 9e5);
// tiles of heights as the service makes them: rounded, coarser the smaller the zoom
function hoehenkachel(z, x, y) {
  const n = 512,
    H = new Float64Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [lon, lat] = GRUNDGEO.kachelGrad(z, x + (i + 0.5) / n, y + (j + 0.5) / n);
      H[j * n + i] = berg(...GRUNDGEO.meter(ORT, lon, lat));
    }
  return GELAENDE.kodiere(H, n, n, 2 ** (19 - z) / 256);
}
// tiles of the map: what `dinge` says, in metres around the place, cut roughly to each tile
const DINGE = [
  ['Vegetationsflaeche', 'flaeche', { klasse: 'Wald' }, [[-4000, 2000], [4000, 2000], [4000, 4200], [-4000, 4200]]],
  ['Vegetationsflaeche', 'flaeche', { klasse: 'Nadelholz' }, [[300, 200], [700, 200], [700, 500], [300, 500]]],
  ['Vegetationsflaeche', 'flaeche', { klasse: 'Grünland' }, [[-700, -300], [-200, -300], [-200, 100], [-700, 100]]],
  ['Gewaesserflaeche', 'flaeche', { klasse: 'See' }, [[-6000, -5000], [-3000, -5000], [-3000, -3000], [-6000, -3000]]],
  ['Siedlungsflaeche', 'flaeche', { klasse: 'Siedlungsfläche' }, [[5000, -1000], [6500, -1000], [6500, 800], [5000, 800]]],
  ['Gebaeudeflaeche', 'flaeche', { klasse: 'Wohngebäude', hoehe: 9 }, [[200, -210], [212, -210], [212, -200], [200, -200]]],
  ['Verkehrslinie', 'linie', { klasse: 'Kreisstraße' }, [[-900, -400], [900, -420]]],
  ['Gebaeudeflaeche', 'flaeche', { klasse: 'Kirche' }, [[-160, -210], [-148, -210], [-148, -186], [-160, -186]]],
  ['Vegetationslinie', 'linie', { klasse: 'Baumreihe, Laubholz' }, [[-300, -350], [300, -350]]],
  ['Vegetationslinie', 'linie', { klasse: 'Hecke' }, [[-300, 300], [-100, 300]]],
  ['Vegetationspunkt', 'punkt', { klasse: 'Nadelbaum' }, [[0, 400]]],
]; // prettier-ignore
const FEIN = new Set(['Nadelholz', 'Grünland', 'Wohngebäude', 'Kreisstraße']),
  NUR13 = new Set(['Kirche', 'Baumreihe, Laubholz', 'Hecke', 'Nadelbaum']); // (only the finest tiles have them)
function karte(z, x, y) {
  const E = {};
  for (const [ebene, art, werte, P] of DINGE) {
    if (z < 11 && FEIN.has(werte.klasse)) continue;
    if (z > 11 && werte.klasse === 'Siedlungsfläche') continue;
    if (z < 13 && NUR13.has(werte.klasse)) continue;
    const Q = P.map(([a, b]) => {
      const [u, v] = GRUNDGEO.kachel(z, ...GRUNDGEO.grad(ORT, a, b));
      return [(u - x) * 4096, (v - y) * 4096];
    });
    (E[ebene] = E[ebene] || { umfang: 4096, dinge: [] }).dinge.push({ art, werte, geo: art === 'flaeche' ? [{ aussen: Q, loecher: [] }] : art === 'punkt' ? Q : [Q] });
  }
  return MVT.schreib(E);
}
// what they answer; the picture of heights is handed over as it is (how a browser reads one is not the matter here)
function dienst({ ohne = [], tot = [] } = {}) {
  const gefragt = [],
    hole = async (url, art) => {
      gefragt.push(url);
      if (tot.some(t => url.includes(t))) throw new NETZ.Fehler('netz', 'test');
      if (ohne.some(t => url.includes(t))) return null;
      const [z, x, y] = url.match(/\/(\d+)\/(\d+)\/(\d+)\.(webp|pbf)$/).slice(1, 4).map(Number);
      return art === 'bild' ? hoehenkachel(z, x, y) : karte(z, x, y);
    };
  return { gefragt, netz: { hole } };
}
const ALLES = dienst(),
  LAND = await D.hole(ORT, { netz: ALLES.netz });

test('a few tiles are enough, from the two known services', () => {
  const G = ALLES.gefragt;
  assert.ok(G.length <= 30, `${G.length} Kacheln`);
  assert.equal(new Set(G).size, G.length);
  assert.ok(G.every(u => /^https:\/\/(tiles\.mapterhorn\.com|sgx\.geodatenzentrum\.de)\//.test(u)));
});
test('the hill stands where it stands, as high as it is, without the stairs of the rounding', () => {
  const [fein, weit] = LAND.hoehen.map(F.lese),
    o = berg(0, 0);
  for (const [x, y] of [[0, 0], [150, -300], [-1200, 900], [2000, 2000]]) nah(fein(x, y), berg(x, y) - o, 0.5, `${x} ${y}`); // prettier-ignore
  for (const [x, y] of [[0, 3000], [-900, 3600], [9000, -8000], [-14900, 14900]]) nah(weit(x, y), berg(x, y) - o, 2.5, `${x} ${y}`); // prettier-ignore
  let sprung = 0;
  for (let x = -2000; x < 2000; x += 10) sprung = Math.max(sprung, Math.abs(fein(x + 10, -1500) - fein(x, -1500)));
  assert.ok(sprung < 0.12, `eine Stufe von ${sprung} m auf einem sanften Hang`);
});
const an = (B, x, y) => B.k[Math.floor((y + B.halb) / B.m) * B.n + Math.floor((x + B.halb) / B.m)],
  ganz = g => {
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  };
test('woods, lakes, villages, meadows, roads and roofs lie where the map has them', () => {
  const K = F.K,
    W = F.bild(1024, 16384),
    M = F.bild(1024, 2560),
    N = F.bild(1024, 512);
  for (const B of [W, M, N]) ganz(D.lege(B, LAND));
  assert.equal(an(W, 0, 3000), K.mischwald);
  assert.equal(an(W, -4500, -4000), K.wasser);
  assert.equal(an(W, 5700, 0), K.siedlung);
  assert.equal(an(W, 9000, 9000), K.acker);
  assert.equal(an(M, 500, 350), K.nadelwald);
  assert.equal(an(M, -450, -100), K.wiese);
  assert.equal(an(N, 206, -205), K.dach);
  assert.equal(an(N, 400, 350), K.nadelwald);
  assert.equal(an(N, 0, -410), K.strasse);
  assert.equal(an(N, 0, -300), K.acker);
  assert.ok(LAND.wiesen > 0.004 && LAND.wiesen < 0.02);
});
test('of the nearest kilometre it knows every house, how high and what it is, and the rows of trees', () => {
  const { nah: N, reihen } = LAND,
    H = [...N.art].flatMap((a, i) => (a === F.K.dach ? [{ hoch: N.hoch[i], was: N.namen[N.was[i]] }] : []));
  assert.deepEqual(H.sort((a, b) => a.hoch - b.hoch), [{ hoch: 0, was: 'Kirche' }, { hoch: 9, was: 'Wohngebäude' }]); // prettier-ignore
  assert.deepEqual(reihen.map(r => r.art).sort(), ['hecke', 'laub', 'nadel']);
  const laub = reihen.find(r => r.art === 'laub').P,
    eins = reihen.find(r => r.art === 'nadel').P;
  assert.ok(laub.every(([x, y]) => Math.abs(y + 350) < 1.5 && Math.abs(x) < 302));
  assert.ok(eins.length === 1 && Math.hypot(eins[0][0], eins[0][1] - 400) < 1.5);
  // the finest picture shows what the finest tiles have
  const B = F.bild(1024, 512);
  ganz(D.lege(B, LAND));
  assert.equal(an(B, -154, -198), F.K.dach);
  assert.equal(an(B, 0, -300), F.K.acker);
});
test('what the packet itself knows lies on top, near the garden', () => {
  const N = F.bild(1024, 512),
    P = { umgebung: { flaechen: [{ art: 'wiese', umriss: [[150, -250], [260, -250], [260, -150], [150, -150]] }], wege: [{ linie: [[-120, 60], [130, 60]], breite: 5, belag: 'asphalt' }] } }; // prettier-ignore
  ganz(D.lege(N, LAND, { paket: P }));
  assert.equal(an(N, 170, -240), F.K.wiese);
  assert.equal(an(N, 0, 60), F.K.strasse);
});
test('it comes back from the browser’s store as it went in', () => {
  const Z = structuredClone(LAND),
    B = F.bild(256, 2560),
    C = F.bild(256, 2560);
  ganz(D.lege(B, LAND));
  ganz(D.lege(C, Z));
  assert.deepEqual(B.k, C.k);
  const wiegt = v => (ArrayBuffer.isView(v) ? v.byteLength : v && typeof v === 'object' ? Object.values(v).reduce((a, q) => a + wiegt(q), 0) : 8),
    groesse = wiegt(LAND);
  assert.ok(groesse < 3e6, `${groesse} Bytes`);
});
test('its sources are named', () => {
  assert.equal(LAND.quellen.length, 2);
  for (const q of LAND.quellen) assert.ok(q.was && q.von && q.lizenz && /^https:/.test(q.link));
});
test('a service that does not answer is no accident: the other half comes, and it says so', async () => {
  const A = await D.hole(ORT, { netz: dienst({ tot: ['mapterhorn'] }).netz });
  assert.deepEqual(A.hoehen, []);
  assert.ok(A.grob && !A.ganz);
  const B = await D.hole(ORT, { netz: dienst({ tot: ['geodatenzentrum'] }).netz });
  assert.equal(B.hoehen.length, 2);
  assert.ok(!B.grob && !B.ganz);
  assert.ok(LAND.ganz);
  assert.equal(await D.hole(ORT, { netz: dienst({ tot: ['http'] }).netz }), null);
});
test('beyond the border, where the map ends, the land is simply open', async () => {
  const A = await D.hole(ORT, { netz: dienst({ ohne: ['geodatenzentrum'] }).netz });
  assert.ok(A.ganz && A.grob.art.length === 0);
});
test('giving up is passed on', async () => {
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(D.hole(ORT, { netz: NETZ.mach({ holen: async () => new Response('x'), abbruch: ac.signal }) }), e => e.art === 'abbruch');
});
test('where nothing at all is known the picture is open land', () => {
  const B = F.bild(64, 512);
  ganz(D.lege(B, { hoehen: [], grob: null, fein: null, nah: null }));
  assert.ok(B.k.every(c => c === F.K.acker));
});

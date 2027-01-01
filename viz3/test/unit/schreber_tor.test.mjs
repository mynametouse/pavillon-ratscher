// the gate of an allotment (viz3/src/grund/karte/schreber_tor.js) and the packet's word for it, `tor` (grund_schema.js, grund_ort.js). Invented colonies
//   node --no-warnings --test viz3/test/unit/schreber_tor.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { AENDERN } from '../../src/grund/ablage/aendern_rein.js';
import { SCHLANK } from '../../src/grund/ablage/teilen_schlank.js';
import { ortVon, torVon } from '../../src/grund/grund_ort.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { SCHREBERTOR } from '../../src/grund/karte/schreber_tor.js';

// gardens of 12 × 20 m side by side from west to east, a way of 3 m in the south of them; this one is the one in the middle
const G = [[-6, -10], [6, -10], [6, 10], [-6, 10]], // prettier-ignore
  // what the net says: 144² cells of half a metre, garden everywhere but where `frei` says so
  karte = frei => {
    const innen = new Float32Array(144 * 144);
    for (let j = 0; j < 144; j++) for (let i = 0; i < 144; i++) innen[j * 144 + i] = frei(-36 + (i + 0.5) / 2, 36 - (j + 0.5) / 2) ? 0.05 : 0.95; // prettier-ignore
    return { innen, n: 144, z: 0.5, x0: -36, y0: 36 };
  },
  sued = (x, y) => y < -10 && y > -13,
  paket = mehr => ({ v: 1, ort: { lat: 54.08, lon: 12.12, hoehe: 0 }, grenze: G, bestand: [], umgebung: { radius: 90, wege: [], haeuser: [], linien: [] }, ...mehr }), // prettier-ignore
  haus = (x0, y0, x1, y1) => ({ typ: 'haus', id: 'l1', funktion: 'laube', grundriss: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], traufe: 2.3, first: 3 }), // prettier-ignore
  weg = (linie, art = 'weg', breite = 3) => ({ typ: 'weg', art, breite, linie }),
  nah = (a, b, m = 0.7) => assert.ok(a && Math.hypot(a[0] - b[0], a[1] - b[1]) < m, `${a} instead of ${b}`);

test('the gate is in the middle of the side beyond which there is no garden', () => {
  nah(SCHREBERTOR.finde(paket(), SCHREBERTOR.rand(G, karte(sued))), [0, -10]);
  nah(
    SCHREBERTOR.finde(
      paket(),
      SCHREBERTOR.rand(
        G,
        karte((x, y) => x > 6 && x < 9)
      )
    ),
    [6, 0]
  );
  // the border may run the other way round, and have corners that hardly bend
  const P = [[-6, -10], [-6.2, 0], [-6, 10], [6, 10], [6, -10]]; // prettier-ignore
  nah(
    SCHREBERTOR.finde(
      paket({ grenze: P }),
      SCHREBERTOR.rand(
        P,
        karte((x, y) => x < -6 && x > -9)
      )
    ),
    [-6.2, 0]
  );
});

test('where two sides are free, a way the map knows tells them apart: the small one of the colony before the street behind it', () => {
  const zwei = SCHREBERTOR.rand(
      G,
      karte((x, y) => sued(x, y) || y > 10)
    ),
    im = wege => SCHREBERTOR.finde(paket({ umgebung: { wege } }), zwei);
  nah(im([weg([[-60, 11.8], [60, 11.8]])]), [0, 10]); // prettier-ignore
  nah(im([weg([[-60, -11.6], [60, -11.6]]), weg([[-60, 14], [60, 14]], 'strasse', 6)]), [0, -10]); // prettier-ignore
  nah(im([weg([[-60, -14], [60, -14]], 'strasse', 6)]), [0, -10]); // prettier-ignore
  // rails and stairs lead nobody in
  nah(im([weg([[-60, 11.8], [60, 11.8]], 'gleis'), weg([[-60, -11.6], [60, -11.6]])]), [0, -10]); // prettier-ignore
});

test('a hut that stands at the way: the gate is beside it, and on another side where it takes all of this one', () => {
  const S = SCHREBERTOR.rand(G, karte(sued)),
    t = SCHREBERTOR.finde(paket({ bestand: [haus(-3, -9.8, 5, -5)] }), S);
  assert.ok(t[0] < -3.4 && Math.abs(t[1] + 10) < 0.1, String(t));
  const ganz = SCHREBERTOR.finde(paket({ bestand: [haus(-5.9, -9.9, 5.9, -5)] }), SCHREBERTOR.rand(G, karte((x, y) => sued(x, y) || (x > 6 && x < 8)))); // prettier-ignore
  assert.ok(Math.abs(ganz[0] - 6) < 0.1 && ganz[1] > -4, String(ganz));
});

test('nobody walks against a trunk: the gate is beside the tree that stands behind it, on the same side', () => {
  const S = SCHREBERTOR.rand(G, karte(sued)),
    baum = (x, y, mehr) => ({ typ: 'baum', id: 'b' + x, x, y, krone: 5, hoehe: 6, ...mehr }),
    im = (...B) => SCHREBERTOR.finde(paket({ bestand: B }), S);
  const t = im(baum(0.2, -9));
  assert.ok(Math.abs(t[1] + 10) < 0.1 && Math.abs(t[0] - 0.2) > 1 && Math.abs(t[0]) < 3, String(t));
  // one that stands in the middle of the garden is in nobody's way, nor is a neighbour's behind the hedge
  nah(im(baum(0.2, 0)), [0, -10]);
  // a wide shrub takes more room than a trunk
  const s = im({ typ: 'strauch', id: 's1', x: 0, y: -8.6, krone: 3, hoehe: 2 });
  assert.ok(Math.abs(s[1] + 10) < 0.1 && Math.abs(s[0]) > 1.8, String(s));
  // trees all along the side: it stays there all the same, beyond the others there are gardens
  assert.ok(Math.abs(im(...[-5, -3.5, -2, -0.5, 1, 2.5, 4, 5.5].map(x => baum(x, -9)))[1] + 10) < 0.1);
});

test('the packet gets its gate, and the fence that runs there a door in it; one somebody has set stays', () => {
  const S = SCHREBERTOR.rand(G, karte(sued)),
    ring = { typ: 'zaun', id: 'z1', linie: [[-6, 10], [-6, -10], [6, -10], [6, 10]] }, // prettier-ignore
    P = paket({ bestand: [ring, { typ: 'hecke', id: 'h1', linie: [[-6, 10], [6, 10]] }] }), // prettier-ignore
    q = SCHREBERTOR.trageEin(P, S);
  nah(q.tor, [0, -10]);
  assert.equal(P.tor, undefined);
  assert.ok(Math.abs(q.bestand[0].tor - 26) < 0.7, String(q.bestand[0].tor));
  assert.deepEqual(q.bestand[1], P.bestand[1]);
  const R = GRUND.lies(q).paket,
    O = ortVon(R);
  nah(O.ankunft.tor, [0, -10]);
  nah(O.ankunft.vor, [0, -11.7]);
  const fest = paket({ bestand: [{ ...ring, tor: 5 }] });
  assert.equal(SCHREBERTOR.trageEin(fest, S), fest);
  assert.equal(SCHREBERTOR.trageEin(P, null), P);
  assert.equal(SCHREBERTOR.trageEin(P, []), P);
});

test('`tor` in a packet: one comes in there, after the gate of a fence and before the nearest way', () => {
  const wege = [weg([[-60, 11.8], [60, 11.8]])], // prettier-ignore
    wo = p => torVon(p, { zaeune: [], wege: [] });
  assert.ok(wo(paket({ umgebung: { wege } }))[1] > 9.9);
  assert.deepEqual(wo(paket({ umgebung: { wege }, tor: [1, -10] })), [1, -10]);
  // (a little beside the border: on it)
  assert.deepEqual(wo(paket({ umgebung: { wege }, tor: [1, -10.4] })), [1, -10]);
  assert.deepEqual(torVon(paket({ tor: [1, -10] }), { zaeune: [{ pts: [[-6, 10], [-6, -10]], gate: 4 }], wege: [] }), [-6, 6]); // prettier-ignore
  // what is no place at the border is left out
  for (const tor of [[0], 'x', [NaN, 2], [40, 40], null]) assert.equal('tor' in GRUND.lies(paket({ tor })).paket, false, String(tor)); // prettier-ignore
  assert.deepEqual(GRUND.lies(paket({ tor: [1, -10.2] })).paket.tor, [1, -10.2]);
});

test('… it outlives a changed border that still runs there, a link, a file; where the border is gone it goes too', () => {
  const p = GRUND.lies(paket({ tor: [1, -10] })).paket;
  assert.deepEqual(AENDERN.umgrenzt(p, [[-6, -10.4], [7, -10.4], [7, 10], [-6, 10]]).tor, [1, -10]); // prettier-ignore
  assert.equal('tor' in AENDERN.umgrenzt(p, [[-6, -5], [6, -5], [6, 10], [-6, 10]]), false); // prettier-ignore
  assert.deepEqual(SCHLANK.mach({ ...p, tor: [1.00312, -10.0004] }, 0).kurz.tor, [1, -10]);
  assert.deepEqual(GRUND.lies(SCHLANK.zurueck(SCHLANK.mach(p, 0).kurz)).paket.tor, [1, -10]);
});

test('without the word every garden is the same garden, number for number', () => {
  const summe = createHash('sha1');
  for (const n of ['eben', 'hang', 'l-form', 'schrebergarten']) {
    const P = GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket;
    assert.equal('tor' in P, false);
    // (since 1.1.2027 a place also says when its year turns, for the window „Jahreszeit und Licht“: nothing of the garden hangs on it)
    const { jahreszeiten, ...ort } = ortVon(P);
    assert.ok(jahreszeiten.fruehling.length === 2 && jahreszeiten.herbst.length === 2);
    summe.update(JSON.stringify([P, ort, AENDERN.umgrenzt(P, P.grenze.map(q => [q[0] * 1.1, q[1] * 1.1])), SCHLANK.mach(P, 0).kurz])); // prettier-ignore
  }
  assert.equal(summe.digest('hex').slice(0, 16), 'f26d1a8868becc4a');
});

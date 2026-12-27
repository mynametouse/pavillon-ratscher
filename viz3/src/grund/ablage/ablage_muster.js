// planer: an invented garden as full as the services make one – 90 houses around it, roofs face by face, fine and far ground, ways, waters, a planned garden (MUSTER, pure).
// Only for the tests and the probe page: is it still fast, does it still fit into a link? The same seed gives the same garden.
import { GRUND } from '../grund_schema.js';
export const MUSTER = (() => {
  function garten({ saat = 1, haeuser = 90, dinge = 40, pflanzen = 60, huegel = 1 } = {}) {
    let s = (saat * 7919) >>> 0;
    const z = () => {
        // (mulberry32)
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      von = (a, b) => a + (b - a) * z(),
      eins = L => L[Math.floor(z() * L.length)],
      cm = v => Math.round(v * 100) / 100,
      dreh = (P, x, y, w) => P.map(([a, b]) => [cm(x + a * Math.cos(w) - b * Math.sin(w)), cm(y + a * Math.sin(w) + b * Math.cos(w))]); // prettier-ignore
    // the ground: hills of every size, the smaller the flatter, and the measuring's own grain
    const W = Array.from({ length: 26 }, (_, i) => {
      const lang = 420 / 1.32 ** i,
        r = von(0, 6.283);
      return [Math.cos(r) / lang, Math.sin(r) / lang, von(0, 6.283), 0.0035 * huegel * lang ** 1.12];
    });
    const boden = (x, y) => W.reduce((m, [a, b, p, h]) => m + h * Math.sin(6.283 * (a * x + b * y) + p), 0),
      feld = (x0, y0, schritt, nx, ny, korn) => ({
        x0,
        y0,
        schritt,
        nx,
        ny,
        z: Array.from(
          { length: nx * ny },
          (_, i) =>
          Math.round(100 * (boden(x0 + (i % nx) * schritt, y0 + Math.floor(i / nx) * schritt) - boden(0, 0)) + korn * (z() + z() - 1)) // prettier-ignore
        ),
      });
    const grenze = [[-14.2, -23.6], [-2.31, -24.9], [9.87, -24.12], [15.4, -19.05], [16.02, -3.3], [15.1, 9.77], [13.96, 21.4], [4.4, 22.35], [-9.61, 23.18], [-13.8, 20.02], [-15.03, 4.61]]; // prettier-ignore
    // a house: a rectangle or an L, its faces when it is one's own
    function haus(x, y, w, eigen) {
      const b = von(7, 13),
        t = von(6.5, 10),
        ecke = z() < 0.35,
        P = ecke
          ? [[0, 0], [b, 0], [b, t * 0.55], [b * 0.6, t * 0.55], [b * 0.6, t], [0, t]] // prettier-ignore
          : [[0, 0], [b, 0], [b, t], [0, t]], // prettier-ignore
        klein = !eigen && z() < 0.3,
        g = dreh(klein ? P.map(q => [q[0] * 0.45, q[1] * 0.45]) : P, x, y, w),
        traufe = cm(klein ? von(2, 2.8) : von(2.9, 6.4)),
        first = cm(traufe + (klein ? von(0.2, 1.4) : von(2.4, 4.8))),
        az = (Math.round(90 - (w * 180) / Math.PI) + 360) % 180,
        o = { typ: 'haus', grundriss: g, traufe, first, dach: klein ? eins(['flach', 'pult', 'sattel']) : eins(['sattel', 'sattel', 'sattel', 'walm', 'krueppelwalm']), az, funktion: klein ? eins(['garage', 'schuppen', 'garage']) : 'wohnhaus', quelle: 'lod2', sicher: 0.9 }; // prettier-ignore
      if (eigen) {
        const [m1, m2] = dreh([[0, t / 2], [b, t / 2]], x, y, w), // prettier-ignore
          [a, e, f, d] = dreh([[0, 0], [b, 0], [b, t], [0, t]], x, y, w), // prettier-ignore
          u = q => [q[0], q[1], traufe],
          h = q => [q[0], q[1], first];
        o.flaechen = [
          [u(a), u(e), h(m2), h(m1)],
          [u(f), u(d), h(m1), h(m2)],
          [u(e), u(f), h(m2)],
          [u(d), u(a), h(m1)],
        ];
      }
      return o;
    }
    const linie = (x, y, w, n, l, krumm) => {
      const L = [[cm(x), cm(y)]];
      for (let i = 1; i < n; i++) {
        w += von(-krumm, krumm);
        x += Math.cos(w) * von(0.5, 1.5) * l;
        y += Math.sin(w) * von(0.5, 1.5) * l;
        L.push([cm(x), cm(y)]);
      }
      return L;
    };
    const kreis = (x, y, r, n) => Array.from({ length: n }, (_, i) => [cm(x + Math.cos((6.283 * i) / n) * r * von(0.8, 1.2)), cm(y + Math.sin((6.283 * i) / n) * r * von(0.8, 1.2))]); // prettier-ignore
    const bestand = [],
      dazu = (typ, o) => bestand.push({ id: typ + (bestand.filter(d => d.typ === typ).length + 1), typ, ...o });
    dazu('haus', haus(-7.4, 8.1, 0.06, true));
    dazu('haus', haus(6.9, 13.2, 0.06, true));
    for (let i = 0; i < 18; i++) dazu('baum', { x: cm(von(-13, 14)), y: cm(von(-22, 6)), krone: cm(von(1.8, 9)), hoehe: cm(von(2.5, 14)), art: eins(['apfel', 'birne', 'kirsche', 'fichte', 'birke', 'unbekannt']), quelle: 'luftbild', sicher: cm(von(0.35, 0.95)) }); // prettier-ignore
    for (let i = 0; i < 7; i++) dazu('strauch', { x: cm(von(-13, 14)), y: cm(von(-22, 20)), krone: cm(von(0.8, 3)), hoehe: cm(von(0.8, 3)), quelle: 'luftbild', sicher: cm(von(0.3, 0.8)) }); // prettier-ignore
    dazu('hecke', { linie: [[-14.1, -23.2], [-14.9, 4.5], [-13.7, 19.8]], breite: 1.1, hoehe: 1.8, quelle: 'luftbild', sicher: 0.8 }); // prettier-ignore
    dazu('hecke', { linie: linie(-12, 21, 0, 4, 6, 0.1), breite: 0.8, hoehe: 1.2, quelle: 'basemap', sicher: 0.9 });
    dazu('zaun', { linie: [grenze[3], grenze[4], grenze[5], grenze[6]], hoehe: 1.2, quelle: 'osm', sicher: 0.9 });
    dazu('mauer', { linie: linie(-6, 2, 0, 3, 5, 0.1), breite: 0.3, hoehe: 0.8, quelle: 'osm', sicher: 0.9 });
    dazu('weg', { linie: linie(3, 22, -1.6, 6, 5, 0.3), breite: 1.2, belag: 'platten', quelle: 'osm', sicher: 0.9 });
    dazu('weg', { umriss: [[8, 21], [12.4, 20.9], [12.2, 14], [8.1, 14.1]], belag: 'pflaster', quelle: 'hand', sicher: 1 }); // prettier-ignore
    dazu('flaeche', { umriss: [[-7, 7.9], [1.2, 8.3], [1.4, 4.4], [-6.8, 4]], art: 'terrasse', quelle: 'hand', sicher: 1 }); // prettier-ignore
    dazu('flaeche', { umriss: kreis(6, -12, 3, 9), art: 'beet', quelle: 'hand', sicher: 1 });
    // the neighbourhood: along a few streets, and a stream
    const N = [],
      drin = (x, y) => Math.abs(x) < 24 && Math.abs(y) < 32;
    for (let i = 0; N.length < haeuser && i < haeuser * 9; i++) {
      const r = eins([-88, -52, 36, 74]) + von(-3, 3),
        x = von(-118, 118),
        y = r + eins([-1, 0]) * 13;
      if (!drin(x, y) && N.every(h => Math.hypot(h.grundriss[0][0] - x, h.grundriss[0][1] - y) > 11)) N.push(haus(x, y, 0.06 + von(-0.04, 0.04), false)); // prettier-ignore
    }
    const wege = [-82, -46, 42, 80].map(y => ({ typ: 'weg', linie: linie(-120, y, 0.05, 14, 18, 0.05), breite: 5.5, belag: 'asphalt', name: eins(['Lindenweg', 'Am Anger', 'Gartenstraße', 'Mühlgasse']), quelle: 'basemap' })); // prettier-ignore
    for (let i = 0; i < 16; i++) wege.push({ typ: 'weg', linie: linie(von(-110, 110), von(-110, 110), von(0, 6), 3 + Math.floor(z() * 6), 7, 0.4), breite: eins([1.5, 2, 3]), belag: eins(['kies', 'erde', 'pflaster', 'gras']), quelle: 'osm' }); // prettier-ignore
    const umgebung = {
      radius: 120,
      haeuser: N,
      baeume: Array.from({ length: 70 }, () => [cm(von(-118, 118)), cm(von(-118, 118)), cm(von(2, 11)), cm(von(3, 19))]), // prettier-ignore
      wege,
      wasser: [{ typ: 'wasser', linie: linie(-120, -61, 0.04, 24, 10, 0.18), breite: 2.2, art: 'bach', quelle: 'basemap' }], // prettier-ignore
      flaechen: Array.from({ length: 10 }, () => ({ typ: 'flaeche', umriss: kreis(von(-90, 90), von(-90, 90), von(8, 30), 8 + Math.floor(z() * 14)), art: eins(['wiese', 'acker', 'wald', 'rasen', 'hof']), quelle: 'basemap' })), // prettier-ignore
      linien: Array.from({ length: 26 }, () => ({ typ: eins(['hecke', 'zaun', 'zaun', 'mauer']), linie: linie(von(-110, 110), von(-110, 110), eins([0.06, 1.63, -1.5]), 2 + Math.floor(z() * 3), 9, 0.05), hoehe: eins([1, 1.2, 1.8]), quelle: 'osm' })), // prettier-ignore
    };
    // the plan, as the program keeps it (raum.js): two drafts, plants, settings
    const ort = () => ({ x: Math.round(von(-130, 140)) / 10, y: Math.round(von(-230, 210)) / 10 }),
      dm = (a, b) => Math.round(von(a, b) * 10) / 10,
      ding = i => {
        const typ = eins(['holzdeck', 'hochbeet', 'hochbeet', 'pergola', 'weg-frei', 'gartenbank', 'laube', 'teich-frei', 'beet-frei', 'stauden', 'sichtschutz', 'feuerstelle', 'kompost', 'wassertank']), // prettier-ignore
          o = { id: i + 1, typ, ...ort(), az: eins([0, 90, 180, 270, 15]), o: {} };
        if (/frei/.test(typ))
          o.o = { w: dm(2, 9), d: dm(2, 7), f: typ === 'weg-frei' ? { p: linie(von(-4, 4), von(-3, 3), von(0, 6), 5, 2, 0.6), b: 1.2 } : { p: kreis(0, 0, von(1, 4), 10), zu: true } }; // prettier-ignore
        else if (z() < 0.7) o.o = { w: dm(0.8, 6), d: dm(0.8, 4), h: dm(0.4, 2.6) };
        if (typ === 'laube' && z() < 0.7) Object.assign(o.o, { dach: eins(['flach', 'pult', 'sattel']), neig: eins([2, 8, 25]), deck: eins(['gruen', 'well', 'blech']), wand: eins(['stulp', 'block']), farbe: eins(['natur', 'schwarz', 'honig']), tuer: 'glas', fenster: 'zwei', fund: 'platten' }); // prettier-ignore
        if (z() < 0.3) Object.assign(o.o, { jahr: eins([2027, 2028]), stand: eins(['idee', 'geplant']) });
        return o;
      },
      pflanze = () => ({ id: eins(['lavendel', 'hundsrose', 'sonnenhut', 'apfel', 'hainbuche', 'storchschnabel', 'wurmfarn', 'salbei', 'flieder', 'johannisbeere']), x: Math.round(von(-260, 280)) / 20, y: Math.round(von(-460, 420)) / 20, jahr: eins([2026, 2027, 2027, 2028]) }), // prettier-ignore
      viele = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
      text = JSON.stringify,
      lager = {
        'gbau-v1': text({ v: 1, nid: dinge + 1, items: viele(dinge, ding), best: { haus2: { weg: true }, baum4: { dx: 1.5, dy: -0.4 } }, entw: { cur: 'A', rest: { B: { items: viele(dinge >> 2, ding), nid: (dinge >> 2) + 1, best: {}, pfl: viele(pflanzen >> 2, pflanze) } }, namen: { A: 'Mit Teich', B: 'Sparsam' } } }), // prettier-ignore
        'gplan-v1': text({ v: 2, items: viele(pflanzen, () => ({ ...pflanze(), st: 'geplant' })) }),
        'gg-zonen-v2': text({ v: 1, an: true }),
        'gg-geld-v1': text({ v: 1, e: 6500 }),
        'vs-v1': text({ v: 1, nutz: { personen: 2, tage: 90 }, heute: null }),
        sound: '1',
        tier: 'hoch',
        'gg-reiter-v1': text({ v: 1, r: 'pflanzen' }),
      };
    return GRUND.lies({
      v: 1,
      id: 'g-muster-' + saat,
      name: 'Garten mit allem',
      ort: { lat: 52.4042, lon: 13.0385, land: 'DE', bundesland: 'BB', hoehe: 34.6, zeitzone: 'Europe/Berlin' },
      grenze,
      gelaende: { ...feld(-35, -45, 1, 72, 89, 1.4), fern: feld(-400, -400, 20, 41, 41, 4) },
      bestand,
      umgebung,
      klima: { zone: '7b', tmin: -13.4, frostfrei: ['04-24', '10-19'], regen: [47, 36, 41, 33, 52, 58, 69, 57, 45, 41, 45, 51], sonne: [1.6, 2.7, 4.2, 6.3, 7.6, 7.7, 7.5, 7.1, 5.3, 3.7, 1.9, 1.3], quelle: 'open-meteo' }, // prettier-ignore
      boden: { art: 'sand', ph: 6.2, quelle: 'soilgrids' },
      quellen: [
        { was: 'Häuser', von: '© BKG 2026, basemap.de', lizenz: 'CC BY 4.0', stand: '2026-03', link: 'https://basemap.de/produkte-und-dienste/3d/' }, // prettier-ignore
        { was: 'Gelände', von: 'Mapterhorn, Landesvermessung', lizenz: 'CC BY 4.0', stand: '2025', link: 'https://mapterhorn.com/attribution' }, // prettier-ignore
        { was: 'Wege, Gewässer, Hecken, Zäune', von: 'OpenStreetMap-Mitwirkende', lizenz: 'ODbL 1.0', stand: '2026-12-27', link: 'https://www.openstreetmap.org/copyright' }, // prettier-ignore
        { was: 'Grenze', von: 'GeoBasis-DE/LGB', lizenz: 'dl-de/by-2-0', stand: '2026-12-27', link: 'https://geobasis-bb.de' }, // prettier-ignore
        { was: 'Klima', von: 'Open-Meteo, ERA5', lizenz: 'CC BY 4.0', stand: '1991–2020', link: 'https://open-meteo.com' }, // prettier-ignore
      ],
      entwurf: { v: 1, stand: Date.UTC(2026, 11, 27, 18, 5, 12, 345), lager },
    }).paket;
  }
  return { garten };
})();

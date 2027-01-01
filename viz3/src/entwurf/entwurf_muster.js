// ===================== entwurf 13: invented plots to try designs on (ENTMUSTER, pure) =====================
// A design engine is only as general as the plots it was tried on. Here are fourteen that differ in everything that matters – and any number of random ones. All of them are
// invented: no address, no parcel, nobody's garden. Used by the tests, by the skill (.claude/skills/gartenentwurf) and by the page that shows what the engine can do.
//   ENTMUSTER.ORTE            [{ id, name, kurz }]
//   ENTMUSTER.ort(id)         → site, the plain object ENTLAGE.lies reads
//   ENTMUSTER.zufall(n)       → site, always the same for the same n: size, outline, direction, house, slope, trees, neighbours by chance
import { GBFORM } from '../gbau/gb_form.js';
export const ENTMUSTER = (() => {
  const RAD = Math.PI / 180,
    r2 = v => Math.round(v * 100) / 100;
  // Drawn with the street in the north, y upwards, and turned at the end. o:
  //   P the border   haus { x, y, b, t, h }  (x, y: its middle)   mehr [{ name, x, y, b, t, h, tuer }]   tuer [x, y] of the garden door, vorne [x, y] of the front door
  //   tor the gate   strasse [[x, y], …]   baeume [[x, y, r, h]]   nachbarn [[x, y, b, t]]   terrasse [x0, y0, x1, y1]   wege [{ L, b }]   hof [x0, y0, x1, y1]
  //   hang metres of fall per metre, nach: the way it falls (degrees, 180 away from the street)   bach [[x, y], …]   dreh: degrees   lat
  function baue(o) {
    const g = -(o.dreh || 0) * RAD,
      c = Math.cos(g),
      s = Math.sin(g),
      d = p => [r2(p[0] * c - p[1] * s), r2(p[0] * s + p[1] * c)],
      kasten = (x, y, b, t) => [[x - b / 2, y - t / 2], [x + b / 2, y - t / 2], [x + b / 2, y + t / 2], [x - b / 2, y + t / 2]].map(d), // prettier-ignore
      ecken = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(d), // prettier-ignore
      B = [],
      T = [];
    // a door, and the way out of it: at right angles to the wall it is in
    const tuer = (h, key, p, art) => {
      if (!p) return;
      const u = Math.abs(p[0] - h.x) / h.b,
        v = Math.abs(p[1] - h.y) / h.t,
        n = u > v ? [Math.sign(p[0] - h.x), 0] : [0, Math.sign(p[1] - h.y)],
        a = d(p),
        z = d([p[0] + 1.3 * n[0], p[1] + 1.3 * n[1]]);
      T.push({ key, name: h.name || 'Haus', x: a[0], y: a[1], ax: z[0], ay: z[1], art });
    };
    if (o.haus) {
      const h = o.haus;
      B.push({ key: 'haus', name: h.name || 'Haus', foot: kasten(h.x, h.y, h.b, h.t), h: h.h || 8 });
      tuer(h, 'haus', o.tuer, 'terrasse');
      tuer(h, 'haus', o.vorne, 'tuer');
    }
    (o.mehr || []).forEach((h, i) => {
      B.push({ key: 'bau' + i, name: h.name, foot: kasten(h.x, h.y, h.b, h.t), h: h.h || 3 });
      tuer(h, 'bau' + i, h.tuer, 'tuer');
    });
    const bd = o.P.map(d),
      X = bd.map(p => p[0]),
      Y = bd.map(p => p[1]);
    let boden = null;
    if (o.hang) {
      const x0 = Math.floor(Math.min(...X)) - 4,
        y0 = Math.floor(Math.min(...Y)) - 4,
        nx = Math.ceil(Math.max(...X)) + 5 - x0,
        ny = Math.ceil(Math.max(...Y)) + 5 - y0,
        r = ((o.nach ?? 180) + (o.dreh || 0)) * RAD,
        z = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z.push(Math.round(-100 * o.hang * ((x0 + i) * Math.sin(r) + (y0 + j) * Math.cos(r)))); // prettier-ignore
      boden = { x0, y0, schritt: 1, nx, ny, z };
    }
    return {
      v: 1,
      boundary: bd,
      buildings: B,
      doors: T,
      gate: o.tor ? d(o.tor) : null,
      lane: (o.strasse || []).map(d),
      trees: (o.baeume || []).map(t => [...d(t), t[2], t[3], 'laub']),
      busch: [],
      things: [],
      neigh: (o.nachbarn || []).map(n => kasten(...n)),
      fences: [],
      belag: [...(o.terrasse ? [{ art: 'terrasse', P: ecken(...o.terrasse) }] : []), ...(o.hof ? [{ art: 'hof', P: ecken(...o.hof) }] : [])], // prettier-ignore
      wege: (o.wege || []).map(w => ({ L: w.L.map(d), b: w.b })),
      reserve: [],
      bach: o.bach ? { line: o.bach.map(d), w: 1.2, wet: 4 } : null,
      boden,
      ort: { lat: o.lat ?? 51, lon: 11 },
      land: 'DE',
      ...(o.kleingarten && { kleingarten: { name: '' } }), // a plot in a colony of allotments
    };
  }
  const R4 = (b, t) => [[-b / 2, -t], [b / 2, -t], [b / 2, 0], [-b / 2, 0]]; // prettier-ignore
  const ORTE = [
    ['siedlung', 'Einfamilienhaus', '800 m², Garten nach Süden, Terrasse, Weg und zwei Bäume sind da', () => ({ P: R4(20, 40), haus: { x: -1.5, y: -10.5, b: 10.5, t: 9 }, tuer: [-1.5, -15], vorne: [1, -6], tor: [1, 0], strasse: [[-34, 3.6], [34, 3.6]], terrasse: [-5, -18.4, 2, -15], wege: [{ L: [[1, 0], [1, -6]], b: 1.4 }], baeume: [[-6.5, -31, 3, 8], [6, -36, 2.2, 6]], nachbarn: [[-21, -11, 10, 9], [21, -10, 10, 9]] })], // prettier-ignore
    ['reihenhaus', 'Reihenhaus', '180 m², sechs Meter breit, Nachbarn links und rechts', () => ({ P: R4(6.2, 29), haus: { x: 0, y: -8.7, b: 6.2, t: 9.4 }, tuer: [-0.8, -13.4], vorne: [1.4, -4], tor: [1.4, 0], strasse: [[-30, 3.4], [30, 3.4]], nachbarn: [[-6.3, -8.7, 6.2, 9.4], [6.3, -8.7, 6.2, 9.4], [-12.6, -8.7, 6.2, 9.4], [12.6, -8.7, 6.2, 9.4]], dreh: 20 })], // prettier-ignore
    ['doppelhaus', 'Doppelhaus', '430 m², der Garten liegt nach Norden, am Haus ist lange Schatten', () => ({ P: R4(12, 36), haus: { x: -2.2, y: -10, b: 7.6, t: 10 }, tuer: [-2.6, -15], vorne: [1.6, -8], tor: [3.6, 0], strasse: [[-30, 3.4], [30, 3.4]], nachbarn: [[-10, -10, 7.6, 10], [15, -11, 8, 10]], baeume: [[4.2, -31, 2.4, 7]], dreh: 185 })], // prettier-ignore
    ['stadt', 'Stadtgarten', '170 m², davon 75 hinter dem Haus, ringsum Wände', () => ({ P: R4(8, 21), haus: { x: 0, y: -5.8, b: 8, t: 11.6, h: 13 }, tuer: [1, -11.6], tor: null, strasse: [[-20, 3], [20, 3]], nachbarn: [[-9, -6, 10, 12], [9, -6, 10, 12], [0, -28, 24, 9]], dreh: 70 })], // prettier-ignore
    ['ecke', 'Eckgrundstück', '590 m², Straße an zwei Seiten, Garten rings ums Haus', () => ({ P: [[-13, -24], [12.5, -22.5], [13, -4], [8.5, 0], [-13, 0]], haus: { x: 1, y: -10, b: 10, t: 8.6 }, tuer: [-4, -10.5], vorne: [3, -5.7], tor: [3, 0], strasse: [[-34, 3.6], [11, 3.4], [16.8, -2], [16.5, -40]], nachbarn: [[-22, -12, 9, 10]], baeume: [[-9, -4, 2.6, 7]], dreh: 0 })], // prettier-ignore
    ['hinten', 'Hinterlieger', '680 m², Zufahrt an der Seite, der Garten liegt um die Ecke', () => ({ P: [[-12, -46], [12, -45], [12, 0], [8, 0], [8, -20], [-12, -21]], haus: { x: 1.5, y: -28, b: 10, t: 8.4 }, tuer: [-1, -32.2], vorne: [5.4, -23.8], tor: [10, 0], strasse: [[-34, 3.6], [34, 3.6]], wege: [{ L: [[10, 0], [10, -22]], b: 3 }], nachbarn: [[-3, -10, 11, 9]], dreh: 300 })], // prettier-ignore
    ['hang', 'Am Hang', '1.000 m², auf jeden Meter fällt es 14 Zentimeter', () => ({ P: [[-13, -41], [11, -43], [13, 0], [-11, 1]], haus: { x: 0, y: -10, b: 10, t: 9 }, mehr: [{ name: 'Garage', x: -8, y: -9, b: 3.4, t: 6 }], tuer: [0, -14.5], vorne: [2, -5.5], tor: [3, 0.4], strasse: [[-34, 4], [34, 4]], hang: 0.14, nach: 180, baeume: [[-8, -30, 3.2, 9], [7, -36, 2.6, 8]], dreh: 15 })], // prettier-ignore
    ['schrebergarten', 'Schrebergarten', '340 m², Laube statt Wohnhaus', () => ({ kleingarten: true, P: R4(14, 24.5), haus: { name: 'Laube', x: -3, y: -18.5, b: 6, t: 4, h: 3 }, tuer: [-3, -16.5], tor: [0, 0], strasse: [[-30, 1.8], [30, 1.8]], wege: [{ L: [[0, 0], [0, -14], [-3, -16]], b: 1 }], baeume: [[4.4, -9, 2.2, 5]], dreh: 160 })], // prettier-ignore
    ['bauernhof', 'Bauernhof', '3.400 m², Scheune und Hof', () => ({ P: [[-29, -58], [27, -60], [28, 0], [-28, 2]], haus: { x: -17, y: -13, b: 9, t: 14 }, mehr: [{ name: 'Scheune', x: 12, y: -12, b: 22, t: 10, h: 9 }], hof: [-10, -26, 22, -18], tuer: [-17, -20], vorne: [-12.5, -11], tor: [-6, 1], strasse: [[-60, 5], [60, 5]], wege: [{ L: [[-6, 1], [-6, -18]], b: 3.4 }], baeume: [[-20, -40, 4, 11], [4, -46, 3.4, 9], [18, -38, 3, 8]], dreh: 0 })], // prettier-ignore
    ['breit', 'Breit und flach', '560 m², 34 Meter breit, kaum Tiefe hinter dem Haus', () => ({ P: R4(34, 16.5), haus: { x: -4, y: -6.6, b: 12, t: 8 }, tuer: [-3, -10.6], vorne: [-6, -2.6], tor: [-6, 0], strasse: [[-44, 3.4], [44, 3.4]], nachbarn: [[-4, -26, 12, 9]], baeume: [[12, -8, 2.8, 7]], dreh: 250 })], // prettier-ignore
    ['dreieck', 'Spitz zulaufend', '790 m², keine zwei Seiten sind parallel', () => ({ P: [[-3, -46], [2.5, -46.5], [15, 0], [-14, -1]], haus: { x: 0, y: -10.5, b: 10, t: 8.4 }, tuer: [1.5, -14.7], vorne: [-2, -6.3], tor: [-2, -0.6], strasse: [[-34, 3.4], [34, 3.6]], baeume: [[-4, -33, 2.4, 7]], dreh: 95 })], // prettier-ignore
    ['altbestand', 'Alte Bäume', '990 m², sieben große Bäume, wenig Sonne', () => ({ P: R4(22, 45), haus: { x: 2, y: -11, b: 9.6, t: 9 }, tuer: [2, -15.5], vorne: [0, -6.5], tor: [0, 0], strasse: [[-34, 3.6], [34, 3.6]], baeume: [[-7, -21, 4.2, 14], [7, -24, 4.6, 16], [-1, -30, 3.6, 12], [-8, -34, 4.4, 15], [6, -36, 4, 14], [-2, -41, 3.4, 12], [-8, -6, 3, 9]], dreh: 40 })], // prettier-ignore
    ['bach', 'Am Bach', '760 m², hinten fließt ein Bach', () => ({ P: [[-10, -38], [11, -36], [10, 0], [-10, 0]], haus: { x: -1, y: -9.5, b: 9, t: 8.6 }, tuer: [-1, -13.8], vorne: [-3, -5.2], tor: [-3, 0], strasse: [[-34, 3.4], [34, 3.4]], bach: [[-30, -40.5], [-8, -39.2], [14, -37.4], [34, -38]], hang: 0.04, nach: 180, baeume: [[-7, -34, 3, 10]], dreh: 330 })], // prettier-ignore
    ['sued', 'Auf der Südhalbkugel', '630 m², bei Kapstadt, mittags steht die Sonne im Norden', () => ({ P: R4(19, 33), haus: { x: 0, y: -8.6, b: 10, t: 8 }, tuer: [0, -12.6], vorne: [2, -4.6], tor: [2, 0], strasse: [[-34, 3.4], [34, 3.4]], nachbarn: [[-20, -9, 10, 8], [20, -9, 10, 8]], lat: -34, dreh: 180 })], // prettier-ignore
  ].map(([id, name, kurz, was]) => ({ id, name, kurz, was }));
  const ort = id => {
    const e = ORTE.find(x => x.id === id);
    return e ? baue(e.was()) : null;
  };
  // ---- by chance, always the same for the same number ----
  function zufall(n) {
    let a = (n * 2654435761 + 1234567) >>> 0;
    const w = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      zw = (x, y) => x + (y - x) * w(),
      b = zw(7, 34) ** 1,
      t = zw(Math.max(15, 210 / b), 48),
      hb = Math.min(b - (w() < 0.25 ? 0 : 2.4), zw(6.5, 12)),
      ht = Math.min(t * 0.4, zw(7.5, 11)),
      vor = zw(2, Math.min(8, t * 0.22)),
      hx = zw(-(b - hb) / 2 + 0.05, (b - hb) / 2 - 0.05),
      hy = -vor - ht / 2,
      P = R4(b, t).map(([x, y]) => [x + zw(-0.06, 0.06) * b, y + (y < 0 ? zw(-0.08, 0.08) * t : 0)]);
    // now and then a corner is missing
    if (w() < 0.28 && t > 26 && b > 14) {
      const l = w() < 0.5 ? -1 : 1,
        x = l * zw(0.05, 0.2) * b,
        y = -t * zw(0.62, 0.75);
      if (l < 0) P.splice(0, 1, [x, P[0][1]], [x, y], [P[0][0], y]);
      else P.splice(1, 1, [P[1][0], y], [x, y], [x, P[1][1]]);
      const Q = l < 0 ? [P[0], P[3], P[4], P[5], P[2], P[1]] : [P[0], P[3], P[2], P[1], P[4], P[5]];
      P.length = 0;
      P.push(...Q);
    }
    const drin = (x, y, r) =>
        GBFORM.abstand(P, x, y) > r && !(Math.abs(x - hx) < hb / 2 + r && Math.abs(y - hy) < ht / 2 + r),
      baeume = [];
    for (let i = Math.floor(zw(0, 7)); i > 0; i--) {
      const x = zw(-b / 2, b / 2),
        y = zw(-t, 0),
        r = zw(1.6, 4);
      if (drin(x, y, 1.2)) baeume.push([x, y, r, r * zw(2.2, 3.4)]);
    }
    const tx = Math.max(-b / 2 + 1.2, Math.min(b / 2 - 1.2, hx + zw(-3, 3)));
    return baue({
      P,
      haus: { x: hx, y: hy, b: hb, t: ht, h: zw(4, 10) },
      tuer: [hx + zw(-0.3, 0.3) * hb, hy - ht / 2],
      vorne: [hx + zw(-0.3, 0.3) * hb, hy + ht / 2],
      tor: [tx, P.length > 4 ? 0 : 0],
      strasse: [[-60, 3.6], [60, 3.6]], // prettier-ignore
      terrasse: w() < 0.35 ? [hx - 2.6, hy - ht / 2 - zw(2, 3.6), hx + 2.4, hy - ht / 2] : null,
      nachbarn: w() < 0.7 ? [[-b / 2 - zw(5, 9), hy, 8, 9], [b / 2 + zw(5, 9), hy, 8, 9]] : [], // prettier-ignore
      baeume,
      hang: w() < 0.4 ? zw(0.03, 0.2) : 0,
      nach: zw(0, 360),
      dreh: zw(0, 360),
      lat: w() < 0.12 ? zw(-45, -20) : zw(38, 60),
    });
  }
  return { ORTE: ORTE.map(({ id, name, kurz }) => ({ id, name, kurz })), ort, zufall, baue };
})();

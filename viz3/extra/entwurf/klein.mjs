// ===================== the small plots of the test field: a terraced house, a front garden, an allotment, a corner, a yard (invented, none of them exists) =====================
// Falko, 31.12.2026 (F17, package 4): „Reihenhaus 6 × 20 m, Vorgarten 8 × 4 m, Schrebergarten 300 m² nach den Regeln für Kleingärten, Eckgrundstück, Hof. Jede Vorlage auf jedes legen, ansehen, nachbessern.“
//   KLEIN            { id: () => site }      node viz3/extra/entwurf/testfeld.mjs --klein      (each kind turned to several points of the compass, with and without what stands there today)
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { mitBoden } from './boden.mjs';

const R4 = (b, t) => [[-b / 2, -t], [b / 2, -t], [b / 2, 0], [-b / 2, 0]]; // prettier-ignore
// Drawn with the street in the north and the garden behind the house in the south; dreh turns it clockwise (90: the garden lies in the west, 180: in the north)

// between two houses of the same row: b wide, the garden g deep, the front v, the house h
function reihe(b, g, o = {}) {
  const v = o.v ?? 3.5,
    h = o.h ?? 9.5,
    t = v + h + g,
    hb = o.hb ?? b,
    x = (hb - b) / 2; // (the last house of the row has its free side in the east)
  return ENTMUSTER.baue({
    P: R4(b, t),
    haus: { x, y: -v - h / 2, b: hb, t: h, h: 8.5 },
    tuer: [x - hb / 2 + 1.7, -v - h],
    vorne: [x + hb / 2 - 1.2, -v],
    tor: [x + hb / 2 - 1.2, 0],
    strasse: [[-40, 3], [40, 3]],
    nachbarn: [[-b, -v - h / 2, b, h], ...(hb === b ? [[b, -v - h / 2, b, h]] : [[b + 3, -v - h / 2, b, h]]), ...(o.hinten ? [[0, -t - o.hinten - 5, 3 * b, 10]] : [])],
    terrasse: o.terrasse ? [-b / 2 + 0.1, -v - h - o.terrasse, -b / 2 + hb - 0.1, -v - h] : null,
    mehr: o.schuppen ? [{ name: 'Schuppen', x: b / 2 - 1.3, y: -t + 1.2, b: 2.2, t: 2, h: 2.3, tuer: [b / 2 - 1.3, -t + 2.2] }] : [],
    baeume: o.baeume,
    dreh: o.dreh,
  });
} // prettier-ignore

// only what lies before the house: the border goes round the front garden, the house stands behind it
const vorgarten = (o = {}) => ({
  ...ENTMUSTER.baue({
    P: R4(o.b || 8, o.t || 4), tor: [o.tor ?? 1.8, 0], strasse: [[-40, 3], [40, 3]], dreh: o.dreh,
    nachbarn: [[0, -(o.t || 4) - 5.05, o.b || 8, 10], [-(o.b || 8), -(o.t || 4) - 5.05, o.b || 8, 10], [o.b || 8, -(o.t || 4) - 5.05, o.b || 8, 10]],
  }),
  // (tuer: metres from the middle of the house to its front door, as the planner's 3D house has it)
  ...(o.tuer !== undefined && { nachbartueren: [[o.tuer, -(o.t || 4) - 0.05, o.tuer, -(o.t || 4) + 1.25]].map(([x, y, ax, ay]) => {
    const g = (-(o.dreh || 0) * Math.PI) / 180, r = (u, v) => [u * Math.cos(g) - v * Math.sin(g), u * Math.sin(g) + v * Math.cos(g)].map(q => Math.round(q * 100) / 100), [a, b] = [r(x, y), r(ax, ay)];
    return { x: a[0], y: a[1], ax: b[0], ay: b[1], art: 'haustuer' };
  }) }),
}); // prettier-ignore

// a yard with walls all round: the house in front, the neighbours' walls (or the border) on the other sides
const hof = (b, t, o = {}) =>
  ENTMUSTER.baue({
    P: R4(b, t + 11), haus: { x: 0, y: -5.5, b, t: 11, h: o.h || 13 }, tuer: [o.tuer ?? 0.8, -11], tor: null, strasse: [[-30, 3], [30, 3]], dreh: o.dreh, baeume: o.baeume, mehr: o.mehr || [],
    nachbarn: [[-b / 2 - 5, -11 - t / 2, 10, t + 6], [b / 2 + 5, -11 - t / 2, 10, t + 6], [0, -11 - t - 5, b, 10]],
  }); // prettier-ignore

// a garden in a colony: the way in the north, 300 m²
const schreber = (P, o = {}) => ({
  ...ENTMUSTER.baue({ P, haus: o.laube ? { name: 'Laube', h: 3, ...o.laube } : null, tuer: o.tuer, tor: o.tor || [0, 0], strasse: [[-40, 1.6], [40, 1.6]], baeume: o.baeume, wege: o.wege, dreh: o.dreh }),
  kleingarten: { name: '' },
}); // prettier-ignore

export const KLEIN = {
  // terraced houses: 6 × 20 m in all (the garden 8.5 m deep), and 6 × 20 m of garden
  'reihe-sued': () => reihe(6, 8.5, { v: 3, h: 8.5 }),
  'reihe-nord': () => reihe(6, 8.5, { v: 3, h: 8.5, dreh: 180, hinten: 12 }),
  'reihe-west': () => reihe(6, 8.5, { v: 3, h: 8.5, dreh: 90, terrasse: 3, schuppen: true }),
  'reihe-lang-sued': () => reihe(6, 20),
  'reihe-lang-nord': () => reihe(6, 20, { dreh: 180, schuppen: true }),
  'reihe-lang-ost': () => reihe(6, 20, { dreh: 270, terrasse: 3.2, baeume: [[-1.4, -29.5, 2.2, 6]] }),
  'reihe-schmal': () => reihe(4.8, 14, { dreh: 200 }),
  // (an old apple tree right in the middle: it stays)
  'reihe-baum': () => reihe(6, 18, { dreh: 10, baeume: [[0.4, -21.5, 2.6, 6.5]] }),
  'reihe-ende': () => reihe(9, 14, { hb: 6, dreh: 20 }),
  'reihe-hang': () => mitBoden(reihe(6, 20), (x, y) => -0.12 * Math.max(0, -y - 13)),
  // front gardens, 8 × 4 m: alone, or before a house that has nothing behind it
  'vorgarten-nord': () => vorgarten(),
  'vorgarten-sued': () => vorgarten({ dreh: 180, tor: -2.4 }),
  'vorgarten-west': () => vorgarten({ dreh: 270 }),
  'vorgarten-tuer': () => vorgarten({ dreh: 30, tuer: -0.7 }), // (the door is known, two and a half metres beside the gate)
  'vorgarten-tief': () => vorgarten({ dreh: 200, b: 9, t: 5.5, tor: 0, tuer: 2.6 }),
  'vorgarten-schmal': () => vorgarten({ dreh: 100, b: 6, t: 3, tor: 1.6, tuer: 1.2 }),
  'vorgarten-haus': () => ENTMUSTER.baue({ P: R4(8, 14.1), haus: { x: 0, y: -9.05, b: 8, t: 10, h: 8.5 }, vorne: [1.6, -4.05], tor: [1.6, 0], strasse: [[-40, 3], [40, 3]], nachbarn: [[-8, -9, 8, 10], [8, -9, 8, 10]], dreh: 200 }), // prettier-ignore
  // allotments, 300 m²
  'schreber-laube': () =>
    schreber(R4(12, 25), { laube: { x: -3, y: -21, b: 5, t: 4.4 }, tuer: [-3, -18.8], tor: [1, 0] }),
  'schreber-leer': () => schreber(R4(12, 25), { tor: [2, 0], dreh: 180 }),
  'schreber-lang': () => schreber(R4(10, 30), { laube: { x: -2.4, y: -12, b: 4, t: 5 }, tuer: [-0.4, -12], tor: [2.6, 0], dreh: 90, baeume: [[2.4, -22, 2.4, 5]] }), // prettier-ignore
  'schreber-quer': () => schreber(R4(20, 15), { laube: { x: 7, y: -3.4, b: 5, t: 4 }, tuer: [4.5, -3.4], tor: [2, 0], dreh: 10 }), // prettier-ignore
  'schreber-schief': () => schreber([[-7, -21], [4, -25], [8.5, -9], [6, 0], [-6.5, 0]], { laube: { x: -3.4, y: -15.5, b: 4.2, t: 5 }, tuer: [-1.3, -15.5], tor: [0, 0], dreh: 200 }), // prettier-ignore
  // corners: a street on two sides
  'ecke-klein': () => ENTMUSTER.baue({ P: R4(16, 19), haus: { x: 2.6, y: -7.5, b: 8.6, t: 9 }, tuer: [1.6, -12], vorne: [4, -3], tor: [4, 0], strasse: [[-11, -50], [-11, 3], [50, 3]], nachbarn: [[14, -8, 9, 9], [0, -30, 10, 9]] }), // prettier-ignore
  'ecke-offen': () => ENTMUSTER.baue({ P: R4(17, 18), haus: { x: 3.6, y: -12.2, b: 9, t: 8.6 }, tuer: [-0.9, -11], vorne: [5.5, -7.9], tor: [5.5, 0], strasse: [[-11.5, -50], [-11.5, 3], [50, 3]], nachbarn: [[17, -12, 9, 9], [2, -28, 10, 9]], dreh: 180 }), // prettier-ignore
  'ecke-schnitt': () => ENTMUSTER.baue({ P: [[-11, -23], [11, -23], [11, 0], [-7, 0], [-11, -4]], haus: { x: 1, y: -9.5, b: 10, t: 9 }, tuer: [0, -14], vorne: [-1, -5], tor: [-1, 0], strasse: [[-14, -50], [-14, -4], [-8, 3], [50, 3]], nachbarn: [[20, -10, 9, 9], [0, -36, 10, 9]], dreh: 60, baeume: [[-7.6, -18, 2.6, 7]] }), // prettier-ignore
  // yards
  'hof-winzig': () => hof(6.5, 6, { tuer: -0.6 }),
  'hof-stadt': () => hof(12, 7, { dreh: 180, tuer: 2.5 }),
  'hof-tief': () =>
    hof(9, 13, { dreh: 100, mehr: [{ name: 'Remise', x: -2.4, y: -21.7, b: 4, t: 4.4, h: 3.4, tuer: [-2.4, -19.5] }] }),
  'hof-baum': () => hof(12, 11, { dreh: 15, baeume: [[2.6, -17.5, 3, 9]] }),
  'hof-allein': () => ({ ...ENTMUSTER.baue({ P: R4(9, 9), tor: [2.5, 0], strasse: [], nachbarn: [[0, 5, 21, 10], [-9.5, -4.5, 10, 9], [9.5, -4.5, 10, 9], [0, -14, 21, 10]] }), lane: null }), // prettier-ignore
};

// allotments by the number: 200 to 420 m², straight and crooked, the hut at the far end, at the side or near the gate, turned to every point of the compass, with and without a way and trees of today
export function kolonie(n) {
  let z = (n * 2654435761) >>> 0;
  const w = () => {
      z = (z + 0x6d2b79f5) >>> 0;
      let t = Math.imul(z ^ (z >>> 15), 1 | z);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    von = (a, b) => a + (b - a) * w(),
    r1 = v => Math.round(v * 10) / 10,
    b = r1(von(9, 18)),
    t = r1(Math.min(38, Math.max(11, von(210, 410) / b))),
    schief = w() < 0.3 ? 2 : 0,
    ecke = ([x, y]) => [r1(x + von(-0.5, 0.5) * schief), y === 0 ? 0 : r1(y + von(-0.5, 0.5) * schief)],
    P = R4(b, t).map(ecke),
    tor = [r1(von(-b / 2 + 1.2, b / 2 - 1.2)), 0];
  if (w() < 0.08) return schreber(P, { tor, dreh: Math.round(von(0, 360)) });
  const quer = w() < 0.25, // (the hut's door to the side instead of to the gate)
    [lb, lt] = [r1(von(3.6, 5.6)), r1(von(3.2, 4.3))],
    [hb, ht] = quer ? [lt, lb] : [lb, lt],
    links = w() < 0.5 ? -1 : 1,
    x = r1(links * (b / 2 - 1.2 - hb / 2 - von(0, Math.max(0, Math.min(3, b / 2 - 1.5 - hb / 2))))),
    ort = w(),
    y = r1(-(ort < 0.62 ? t - 1.4 - ht / 2 - von(0, 2) : ort < 0.82 ? t / 2 : Math.min(t / 2, 5 + ht / 2))),
    tuer = quer ? [r1(x - links * (hb / 2)), y] : [x, r1(y + ht / 2)],
    vor = quer ? [r1(tuer[0] - links * 1.2), y] : [x, r1(tuer[1] + 1.2)], // (before the door)
    weg = w() < 0.55 && Math.abs(vor[1]) > 5,
    frei = (X, Y) => Math.hypot(X - x, Y - y) > 4.2 && Math.hypot(X - tor[0], Y) > 2.5,
    baeume = Array.from({ length: Math.floor(w() * 2.6) }, () => [r1(von(-b / 2 + 2, b / 2 - 2)), r1(-von(2.5, t - 2)), r1(von(1.3, 2.4)), r1(von(3, 5))]).filter(q => frei(q[0], q[1])); // prettier-ignore
  return schreber(P, { laube: { x, y, b: hb, t: ht }, tuer, tor, dreh: Math.round(von(0, 360)), baeume, wege: weg ? [{ L: [tor, [tor[0], r1(vor[1] + 1)], vor], b: r1(von(0.8, 1.2)) }] : [] }); // prettier-ignore
}

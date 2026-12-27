// ===================== planer: the packet of a property as the site the 3D program knows (ortVon, pure) =====================
// The program (garden/, gplan/, gbau/ …) was written for one garden and reads it from window.SITE. planer/laden.js puts ortVon(packet) there before the program starts:
//   garden   the border                 trees   [x, y, RADIUS of the crown, height, kind] – those of the property first, then those around it (garden/trees.js)
//   neigh, bld, garage                  none: buildings come from the packet (grund/welt)           path   the track of the other garden, out of sight
//   zaeune   the fences of today: { id, kind: 'mesh' | 'wood', pts, gate } (garden/fences.js; gate: metres along the line to the middle of its gate)
//   haeuser  { key, name, g, h, gen, foot, nachbar } as the adviser takes buildings (gplan/gplan.js site()): the property's own and the neighbours' near its border
//   wege     the lines of its ways          wasser(x, y)   metres to the nearest bank (0: in the water)
//   start    where the visitor stands first: { pos, yaw (degrees, 0 north, clockwise), weit: how far the view goes (m) }
//   baumVon  for each tree the id of its thing in the packet (null: one of the surroundings)
const ART = {
  apfel: 'apple', birne: 'cherry', kirsche: 'cherry', pflaume: 'cherry', zwetschge: 'cherry', quitte: 'apple', mirabelle: 'cherry',
  erle: 'alder', weide: 'willow', birke: 'birke', esche: 'ash', eiche: 'oakA', buche: 'oakB', hainbuche: 'oakB', linde: 'oakB', ahorn: 'oakB', kastanie: 'oakA', walnuss: 'oakB',
  pappel: 'aspen', espe: 'aspen', kiefer: 'pine', fichte: 'pine', tanne: 'pine', laerche: 'pine', douglasie: 'pine',
}; // prettier-ignore
export const baumArt = (art, r, h) =>
  ART[String(art || '').toLowerCase()] ||
  (r >= 4.5 ? 'oakA' : h <= 6 ? 'cherry' : r < 2.2 && h > 10 ? 'birke' : 'oakB');
const WEIT = 1e5;
// ---------------- where to begin: at one end of the longest free view through the garden, looking along it ----------------
const drin = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
      c = !c;
  return c;
};
const zurKante = (P, x, y, zu = true) => {
  let m = Infinity;
  for (let i = zu ? 0 : 1; i < P.length; i++) {
    const a = P[(i + P.length - 1) % P.length],
      b = P[i],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
  }
  return m;
};
export function startVon(p) {
  const P = p.grenze,
    haus = p.bestand.filter(d => d.typ === 'haus').map(d => d.grundriss),
    nass = p.bestand.filter(d => d.typ === 'wasser' && d.umriss).map(d => d.umriss),
    voll = p.bestand.filter(d => d.typ === 'baum' || d.typ === 'strauch'),
    band = p.bestand.filter(d => d.typ === 'hecke' || d.typ === 'mauer' || (d.typ === 'wasser' && d.linie)),
    // room for a person: off the border, the walls, trunks, hedges and the water
    frei = (x, y, r) =>
      drin(P, x, y) &&
      zurKante(P, x, y) > r &&
      [...haus, ...nass].every(H => !drin(H, x, y) && zurKante(H, x, y) > r) &&
      voll.every(d => Math.hypot(d.x - x, d.y - y) > (d.typ === 'strauch' ? d.krone / 2 : 0.4) + r) &&
      band.every(d => zurKante(d.linie, x, y, false) > (d.breite || 0.6) / 2 + r),
    X = P.map(q => q[0]),
    Y = P.map(q => q[1]),
    [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
    s = Math.max(1.5, Math.sqrt(((x1 - x0) * (y1 - y0)) / 260)),
    K = [];
  for (let y = y0 + s / 2; y < y1; y += s) for (let x = x0 + s / 2; x < x1; x += s) if (frei(x, y, 1.2)) K.push([x, y]);
  let best = null;
  for (const [x, y] of K)
    for (let w = 0; w < 360; w += 15) {
      const sx = Math.sin((w * Math.PI) / 180),
        sy = Math.cos((w * Math.PI) / 180);
      let d = 1;
      while (d < 45 && frei(x + sx * d, y + sy * d, 0.3)) d++;
      if (!best || d > best.weit)
        best = { pos: [Math.round(x * 100) / 100, Math.round(y * 100) / 100], yaw: w, weit: d };
    }
  return best || { pos: [P[0][0], P[0][1]], yaw: 0, weit: 0 };
}
// ---------------- the buildings, with a name for the adviser's sentences ----------------
const HAUS = {
  wohnhaus: ['Haus', 'n', 'des Hauses'], haus: ['Haus', 'n', 'des Hauses'], garage: ['Garage', 'f', 'der Garage'], schuppen: ['Schuppen', 'm', 'des Schuppens'],
  scheune: ['Scheune', 'f', 'der Scheune'], carport: ['Carport', 'm', 'des Carports'], gartenhaus: ['Gartenhaus', 'n', 'des Gartenhauses'], laube: ['Laube', 'f', 'der Laube'],
  gewaechshaus: ['Gewächshaus', 'n', 'des Gewächshauses'], anbau: ['Anbau', 'm', 'des Anbaus'], stall: ['Stall', 'm', 'des Stalls'], werkstatt: ['Werkstatt', 'f', 'der Werkstatt'],
}; // prettier-ignore
const NAH = 30; // a neighbour's house within this distance of the border stands in the shade map and in the view
function haeuserVon(p) {
  const eins = (d, key, nachbar) => {
    const [name, g, gen] = nachbar
      ? ['Nachbarhaus', 'n', 'des Nachbarhauses']
      : HAUS[String(d.funktion || 'haus').toLowerCase()] || ['Gebäude', 'n', 'des Gebäudes'];
    return {
      key,
      name: (!nachbar && d.name) || name,
      g,
      h: d.first || d.traufe || 4,
      gen,
      foot: d.grundriss.map(q => [q[0], q[1]]),
      nachbar,
    };
  };
  const nah = H => H.some(q => drin(p.grenze, ...q) || zurKante(p.grenze, ...q) < NAH);
  return [
    ...p.bestand.filter(d => d.typ === 'haus').map(d => eins(d, d.id, false)),
    ...((p.umgebung && p.umgebung.haeuser) || [])
      .map((d, i) => eins(d, 'nachbar' + (i + 1), true))
      .filter(h => nah(h.foot)),
  ];
}
function wasserVon(p) {
  const W = [...p.bestand.filter(d => d.typ === 'wasser'), ...((p.umgebung && p.umgebung.wasser) || [])];
  return (x, y) =>
    W.reduce(
      (m, d) =>
        Math.min(
          m,
          d.umriss
            ? drin(d.umriss, x, y)
              ? 0
              : zurKante(d.umriss, x, y)
            : Math.max(0, zurKante(d.linie, x, y, false) - (d.breite || 1) / 2)
        ),
      WEIT
    );
}
export function ortVon(p) {
  const trees = [],
    baumVon = [];
  const dazu = (x, y, krone, hoehe, art, id) => {
    const r = krone / 2,
      h = hoehe || Math.min(18, Math.max(2.5, 2.2 + krone * 1.25));
    trees.push([x, y, r, h, baumArt(art, r, h)]);
    baumVon.push(id);
  };
  for (const d of p.bestand) if (d.typ === 'baum') dazu(d.x, d.y, d.krone, d.hoehe, d.art, d.id);
  for (const [x, y, krone, hoehe, art] of (p.umgebung && p.umgebung.baeume) || []) dazu(x, y, krone, hoehe, art, null);
  return {
    garden: p.grenze.map(q => [q[0], q[1]]),
    trees,
    baumVon,
    haeuser: haeuserVon(p),
    wege: p.bestand.filter(d => d.typ === 'weg' && d.linie).map(d => d.linie.map(q => [q[0], q[1]])),
    wasser: wasserVon(p),
    start: startVon(p),
    neigh: [],
    garage: null,
    path: [
      [-10, WEIT],
      [10, WEIT],
    ],
    bld: {},
    zaeune: p.bestand
      .filter(d => d.typ === 'zaun')
      .map(d => ({
        id: d.id,
        kind: /latte|holz|bretter|staket|jaeger/i.test(d.art || '') ? 'wood' : 'mesh',
        pts: d.linie.map(q => [q[0], q[1]]),
        gate: Number.isFinite(d.tor) ? d.tor : null,
      })),
  };
}

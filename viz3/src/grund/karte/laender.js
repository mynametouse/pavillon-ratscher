// ===================== planer, map: which German state is this? (LAND, pure) =====================
// The states keep the aerial photos, the parcels and the building law, each its own. Their outlines here are coarse (about 150 metres, VG250 of the BKG), so near a
// border more than one state comes into question: who asks a service there tries them in this order.
//   LAND.bei(lon, lat, km = 1.5) → ['TH', 'BY']   the state the place lies in first, then those whose border is nearer than km; [] abroad. All of Berlin: ['BE', 'BB']
//   LAND.rund(lon, lat, km) → whose ground lies within km of the place: the same, but in the middle of Berlin that is Berlin's alone
//   LAND.NAME['TH'] → 'Thüringen'     LAND.IN['TH'] → 'in Thüringen'     LAND.zone('SN') → 33 (UTM zone of its services)     LAND.vonName('Hessen') → 'HE'     LAND.QUELLE: whose outlines
import { LAENDER_FORM, LAENDER_EINHEIT } from './laender_form.js';
export const LAND = (() => {
  const NAME = {
    BW: 'Baden-Württemberg',
    BY: 'Bayern',
    BE: 'Berlin',
    BB: 'Brandenburg',
    HB: 'Bremen',
    HH: 'Hamburg',
    HE: 'Hessen',
    MV: 'Mecklenburg-Vorpommern',
    NI: 'Niedersachsen',
    NW: 'Nordrhein-Westfalen',
    RP: 'Rheinland-Pfalz',
    SL: 'Saarland',
    SN: 'Sachsen',
    ST: 'Sachsen-Anhalt',
    SH: 'Schleswig-Holstein',
    TH: 'Thüringen',
  };
  const IN = Object.fromEntries(Object.entries(NAME).map(([k, n]) => [k, k === 'SL' ? 'im ' + n : 'in ' + n]));
  const Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function lies(s) {
    const R = [];
    let i = 0,
      x = 0,
      y = 0;
    const zahl = () => {
      let v = 0,
        h = 0,
        b;
      do {
        b = Z.indexOf(s[i++]);
        v |= (b & 31) << h;
        h += 5;
      } while (b & 32);
      return v & 1 ? -(v + 1) / 2 : v / 2;
    };
    while (i < s.length) {
      x += zahl();
      y += zahl();
      R.push([x * LAENDER_EINHEIT, y * LAENDER_EINHEIT]);
    }
    return R;
  }
  let formen = null;
  function alle() {
    if (!formen)
      formen = Object.entries(LAENDER_FORM).map(([code, ringe]) => ({
        code,
        ringe: ringe.map(s => {
          const P = lies(s),
            k = [180, 90, -180, -90];
          for (const [x, y] of P) {
            k[0] = Math.min(k[0], x);
            k[1] = Math.min(k[1], y);
            k[2] = Math.max(k[2], x);
            k[3] = Math.max(k[3], y);
          }
          return { P, k };
        }),
      }));
    return formen;
  }
  // → [[code, km to its border] …], in the order of bei()
  function nahe(lon, lat, km) {
    const fy = 111.2,
      fx = fy * Math.cos((lat * Math.PI) / 180),
      drin = [],
      nah = [];
    for (const { code, ringe } of alle()) {
      let innen = false,
        d = Infinity;
      for (const { P, k } of ringe) {
        if (lon < k[0] - km / fx || lon > k[2] + km / fx || lat < k[1] - km / fy || lat > k[3] + km / fy) continue;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const ax = (P[j][0] - lon) * fx,
            ay = (P[j][1] - lat) * fy,
            bx = (P[i][0] - lon) * fx,
            by = (P[i][1] - lat) * fy,
            dx = bx - ax,
            dy = by - ay,
            t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1e-12)));
          d = Math.min(d, Math.hypot(ax + dx * t, ay + dy * t));
          if (by > 0 !== ay > 0 && 0 < ((ax - bx) * -by) / (ay - by) + bx) innen = !innen;
        }
      }
      if (innen) drin.push([code, d]);
      else if (d <= km) nah.push([code, d]);
    }
    // (the outlines have no holes: Berlin lies inside Brandenburg, Bremen inside Lower Saxony – the city comes first)
    return [...drin.sort((a, b) => stadt(b) - stadt(a)), ...nah.sort((a, b) => a[1] - b[1])];
  }
  const stadt = q => q[0] === 'BE' || q[0] === 'HB';
  const bei = (lon, lat, km = 1.5) => nahe(lon, lat, km).map(q => q[0]);
  // (the state round a city begins only behind the city's border)
  function rund(lon, lat, km) {
    const A = nahe(lon, lat, km);
    return (A.length > 1 && stadt(A[0]) && A[0][1] > km ? A.slice(0, 1) : A).map(q => q[0]);
  }
  const zone = code => (['BB', 'BE', 'MV', 'SN'].includes(code) ? 33 : 32);
  const vonName = n => Object.keys(NAME).find(k => NAME[k] === n) || null;
  // (the licence wants the year the data were fetched in: the one of the last run of extra/planer-karte/laender.mjs)
  const QUELLE = { text: 'Landesgrenzen © BKG 2026, dl-de/by-2-0', link: 'https://sg.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf' }; // prettier-ignore
  return { NAME, IN, bei, rund, zone, vonName, alle, QUELLE };
})();

// ===================== planer, map: which German state is this? (LAND, pure) =====================
// The states keep the aerial photos, the parcels and the building law, each its own. Their outlines here are coarse (about 150 metres, VG250 of the BKG), so near a
// border more than one state comes into question: who asks a service there tries them in this order.
//   LAND.bei(lon, lat, km = 1.5) → ['TH', 'BY']   the state the place lies in first, then those whose border is nearer than km; [] abroad. All of Berlin: ['BE', 'BB']
//   LAND.rund(lon, lat, km) → whose ground lies within km of the place: the same, but in the middle of Berlin that is Berlin's alone
//   LAND.NAME['TH'] → 'Thüringen'     LAND.IN['TH'] → 'in Thüringen'     LAND.zone('SN') → 33 (UTM zone of its services)     LAND.vonName('Hessen') → 'HE'     LAND.QUELLE: whose outlines
// Beyond Germany only Sicily has photo and land register of its own here, 'SIZ' (docs/planer/karte.md, „Sizilien“). It is no German state: bei, rund and NAME do not know it, so that nothing of German law and no
// German office is asked there. Who wants a photo or a parcel, wherever it is, asks with these:
//   LAND.dienste(lon, lat, km), LAND.dienstRund(lon, lat, km) → as bei and rund, ['SIZ'] on Sicily        LAND.name('SIZ') → 'Sizilien'        LAND.sizilien(lon, lat) → bool
//   LAND.staat(lon, lat) → 'DE' | 'IT' | '' (somewhere else; Italy's outline is coarser still)            LAND.deckt([west, south, east, north]) → 'ganz' | 'teils' | null: does it lie in Germany?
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
  const IN = { ...Object.fromEntries(Object.entries(NAME).map(([k, n]) => [k, k === 'SL' ? 'im ' + n : 'in ' + n])), SIZ: 'auf Sizilien' }; // prettier-ignore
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
  // ---------------- does a box lie in Germany? (beyond it the map is drawn: weltkarte.js) ----------------
  // the corners only one state has: those of the outer border, and the few of two neighbours that are not written alike. Which it is tells a look around it, made only where somebody asks
  let ecken = null;
  const SPALT = 0.2; // km: two neighbours' outlines leave slivers between them
  function aussen([w, s, o, n]) {
    if (!ecken) {
      const M = new Map();
      for (const { code, ringe } of alle())
        for (const { P } of ringe)
          for (const p of P) {
            const k = p[0].toFixed(4) + ',' + p[1].toFixed(4),
              q = M.get(k);
            if (!q) M.set(k, { p, code, ist: null });
            else if (q.code !== code) q.ist = false;
          }
      ecken = [...M.values()].filter(q => q.ist !== false);
    }
    for (const q of ecken) {
      const [x, y] = q.p;
      if (q.ist === false || x < w || x > o || y < s || y > n) continue;
      if (q.ist === null) {
        q.ist = false;
        for (let a = 0; a < 8 && !q.ist; a++) q.ist = !bei(x + 0.006 * Math.sin((a * Math.PI) / 4), y + 0.004 * Math.cos((a * Math.PI) / 4), SPALT).length; // prettier-ignore
      }
      if (q.ist) return true;
    }
    return false;
  }
  function deckt(kasten) {
    const [w, s, o, n] = kasten;
    if (o < KASTEN[0] || w > KASTEN[2] || n < KASTEN[1] || s > KASTEN[3]) return null;
    const drin = [[w, s], [o, s], [o, n], [w, n], [(w + o) / 2, (s + n) / 2]].filter(p => bei(p[0], p[1], SPALT).length).length; // prettier-ignore
    if (drin && drin < 5) return 'teils';
    return aussen(kasten) ? 'teils' : drin ? 'ganz' : null;
  }

  // ---------------- Italy ----------------
  // drawn by hand and through the sea: the island with those around it as far as Pantelleria, then Lampedusa and Linosa. In the strait the line runs in the middle, 1.5 km from either shore
  const KASTEN = [5.8, 47.2, 15.1, 55.1], // Germany
    INSEL = [
      [[11.8, 36.3], [15.4, 36.3], [15.65, 37.5], [15.62, 37.9], [15.6, 38.1], [15.606, 38.2], [15.627, 38.241], [15.66, 38.256], [15.69, 38.3], [15.69, 38.95], [11.8, 38.95]], // prettier-ignore
      [[12.2, 35.4], [13, 35.4], [13, 35.95], [12.2, 35.95]], // prettier-ignore
    ],
    ITALIEN = [[6.6, 45.1], [7, 45.9], [7.9, 45.95], [8.4, 46.45], [8.95, 45.85], [9.3, 46.5], [10.1, 46.25], [10.5, 46.87], [11.2, 46.97], [12.15, 47.1], [12.4, 46.7], [13.7, 46.53], [13.65, 45.95], [13.9, 45.6], [13.2, 45.3], [13.9, 43.8], [16.5, 42.2], [18.8, 40.3], [18.5, 39.6], [17.3, 38.9], [16.2, 37.7], [15.4, 36.3], [11.8, 36.3], [11.5, 38], [8, 38.6], [7.9, 41.1], [8.6, 41.2], [9.25, 41.32], [9.75, 41.5], [9.75, 43.1], [8.6, 44], [7.9, 43.7], [7.5, 43.75], [7.7, 44.1], [6.85, 44.5]]; // prettier-ignore
  const drinnen = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; // prettier-ignore
    return c;
  };
  const sizilien = (lon, lat) => INSEL.some(P => drinnen(P, lon, lat)),
    staat = (lon, lat) => (bei(lon, lat, 0.5).length ? 'DE' : drinnen(ITALIEN, lon, lat) || sizilien(lon, lat) ? 'IT' : ''); // prettier-ignore
  const dienste = (lon, lat, km) => (sizilien(lon, lat) ? ['SIZ'] : bei(lon, lat, km));
  function dienstRund(lon, lat, km) {
    const y = km / 111.2,
      x = y / Math.cos((lat * Math.PI) / 180);
    return [[0, 0], [-x, 0], [x, 0], [0, -y], [0, y]].some(d => sizilien(lon + d[0], lat + d[1])) ? ['SIZ'] : rund(lon, lat, km); // prettier-ignore
  }

  const zone = code => (['BB', 'BE', 'MV', 'SN', 'SIZ'].includes(code) ? 33 : 32);
  const name = code => NAME[code] || (code === 'SIZ' ? 'Sizilien' : '');
  const vonName = n => Object.keys(NAME).find(k => NAME[k] === n) || null;
  // (the licence wants the year the data were fetched in: the one of the last run of extra/planer-karte/laender.mjs)
  const QUELLE = { text: 'Landesgrenzen © BKG 2026, dl-de/by-2-0', link: 'https://sg.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf' }; // prettier-ignore
  return { NAME, IN, bei, rund, dienste, dienstRund, sizilien, staat, deckt, zone, name, vonName, alle, QUELLE };
})();

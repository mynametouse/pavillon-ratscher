// ===================== entwurf 20: the names in a plan (ENTNAMEN, pure) =====================
// A name stands where its area is widest, never on another name, never across the edge of the picture and not on the house. What finds no room goes without: a plan full of words says nothing.
//   ENTNAMEN.setze(D, { gr: height of the letters in metres, rahmen: [x0, x1, y0, y1], zeichen, beetnamen, quer: the plan lies on its side (entwurf_bild.js form) – then all measures are those of the picture })  → [{ x, y, t, k, was }]   k: size (1 = gr), was: the id of the place it belongs to
import { GBFORM } from '../gbau/gb_form.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTNAMEN = (() => {
  const T = ENTWORTE.T,
    KURZ = { stell: 'Fahrräder' };
  // for every area the place farthest from its edge: one look at the whole raster for all of them (once for each design)
  const MERK = new WeakMap();
  function mitten(D) {
    if (!MERK.has(D)) MERK.set(D, suche(D));
    return MERK.get(D);
  }
  function suche(D) {
    const { L, art } = D,
      R = L.R,
      M = new Map();
    if (!art) return M;
    const rand = new Uint8Array(R.n);
    for (let k = 0; k < R.n; k++) {
      const a = art[k];
      if (!a || !L.innen[k] || (k + 1 < R.n && art[k + 1] !== a) || (k + R.nu < R.n && art[k + R.nu] !== a) || (k && art[k - 1] !== a) || (k >= R.nu && art[k - R.nu] !== a)) rand[k] = 1; // prettier-ignore
    }
    const d = R.weite(rand);
    for (let k = 0; k < R.n; k++) {
      const a = art[k];
      if (!a || !d[k]) continue;
      // (a name is wide: room to both sides counts more than room above and below)
      const q = M.get(a);
      if (!q || d[k] > q.d + 0.05) M.set(a, { d: d[k], k });
    }
    for (const q of M.values()) q.p = R.welt(...R.ort(q.k));
    return M;
  }
  function setze(D, o) {
    const { L } = D,
      gr = o.gr,
      [x0, x1, y0, y1] = o.rahmen,
      aus = [],
      kasten = [],
      s = o.quer ? p => [-p[1], p[0]] : p => p,
      haeuser = (L.site.buildings || []).map(b => GBFORM.kasten(b.foot.map(s))),
      breit = (t, k) => t.length * gr * 0.285 * k + 0.1 * gr,
      frei = (x, y, hb, hh, haus) =>
        x - hb > x0 && x + hb < x1 && y + hh < y1 && y - hh > y0 &&
        !kasten.some(q => Math.abs(q[0] - x) < q[2] + hb && Math.abs(q[1] - y) < q[3] + hh) &&
        (haus || !haeuser.some(H => x + hb * 0.8 > H[0] && x - hb * 0.8 < H[1] && y > H[2] - hh * 0.4 && y < H[3] + hh * 0.4)), // prettier-ignore
      // (up and down first: names are wide)
      ORTE = [[0, 0], [0, 1.1], [0, -1.1], [0, 2.2], [0, -2.2], [1.6, 0], [-1.6, 0], [2.6, 1.1], [-2.6, 1.1], [2.6, -1.1], [-2.6, -1.1], [0, 3.3], [0, -3.3], [4, 0], [-4, 0]], // prettier-ignore
      lege = (m, t, { k = 1, muss = false, haus = false, weit = 5, was = null } = {}) => {
        if (!m || !t) return false;
        const hb = breit(t, k),
          hh = gr * 0.52 * k,
          // (what stands at the very edge of the picture moves in)
          x = Math.max(x0 + hb + 0.1, Math.min(x1 - hb - 0.1, m[0]));
        for (const [a, b] of ORTE) {
          if (Math.hypot(a, b) > weit) continue;
          const p = [x + a * gr * k, m[1] + b * gr * k];
          if (!frei(p[0], p[1], hb, hh, haus)) continue;
          kasten.push([p[0], p[1], hb, hh]);
          aus.push({ x: p[0], y: p[1] - gr * 0.33 * k, t, k, was });
          return true;
        }
        if (muss) aus.push({ x, y: m[1] - gr * 0.33 * k, t, k, was });
        return muss;
      };
    // what somebody pointed at comes first, the names of the areas go round it
    const ZEICHEN = { kueche: 'Küche', eingang: 'Haustür', blick: 'schöner Blick', einblick: 'Einblick', laut: 'Lärm', nass: 'nass', frei: 'bleibt frei' }; // prettier-ignore
    for (const [k, P] of Object.entries(o.zeichen || {}))
      for (const q of P || []) {
        const p = s(q);
        kasten.push([p[0], p[1], gr * 0.6, gr * 0.6]);
        lege([p[0], p[1] + gr * 1.15], T(ZEICHEN[k] || k), { muss: true, haus: true });
      }
    for (const b of L.site.buildings || [])
      lege(s(GBFORM.mitte(b.foot)), T(b.name || 'Haus'), { haus: true, muss: true });
    const M = mitten(D),
      ort = f => (f.m && f.m.length > 1 && (f.ecke || f.eben) ? L.R.welt(...f.m) : (M.get(f.nr) || {}).p || (f.m ? L.R.welt(...f.m) : f.P && GBFORM.mitte(f.P))); // prettier-ignore
    // the parts of a large plot by their names, what stands in them a little smaller
    for (const z of (D.ausbau && D.ausbau.zonen) || [])
      lege(s(L.R.welt(...z.wort)), T(z.name), { weit: 9, was: 'z' + z.nr });
    const seen = [],
      fern = Math.max(14, (x1 - x0) * 0.34),
      wert = f => (f.id === 'terrasse' ? 9 : f.w ? 5 : f.id === 'mitte' ? 4 : 0) + Math.min(3, (f.m2 || 0) / 100) + (f.zone ? -2 : 0); // prettier-ignore
    for (const f of [...D.flaechen, ...(o.beetnamen ? D.beete || [] : [])].slice().sort((a, b) => wert(b) - wert(a))) {
      if (f.art === 'weg' || f.art === 'bestand' || f.id === 'parterre' || f.basis || f.still || f.klein) continue;
      // (the same name twice only far apart, and what is left over between other things needs none)
      const m = ort(f) && s(ort(f)),
        rest = /^fuell/.test(f.id || ''),
        t = T(f.id === 'ziel' ? (f.bank ? 'Bank' : f.ecke ? f.name : 'Sitzplatz') : f.id === 'hof' ? (f.schuppen ? 'Schuppen' : 'Kompost') : KURZ[f.id] || f.name); // prettier-ignore
      if (!m || (rest && f.m2 < 0.03 * (D.gartenM2 || 0))) continue;
      if (seen.some(q => q.t === t && Math.hypot(q.m[0] - m[0], q.m[1] - m[1]) < fern)) continue;
      if (lege(m, t, { k: f.zone ? 0.76 : 1, was: f.id })) seen.push({ m, t });
    }
    return aus;
  }
  return { setze, mitten };
})();

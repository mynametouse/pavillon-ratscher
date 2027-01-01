// ===================== entwurf 20: the names in a plan (ENTNAMEN, pure) =====================
// A name stands where its area is widest, never on another name, never across the edge of the picture and not on the house. The most important ones choose first, a building of several
// parts has one name, and what finds no room goes without: a plan full of words says nothing.
//   ENTNAMEN.setze(D, { gr: height of the letters in metres, rahmen: [x0, x1, y0, y1], zeichen, beetnamen, dreh: degrees the picture is turned to the left (true: 90, north on its left):
//                       rahmen and the places are then those of the picture – x to its right, y upwards
//                       belegt: boxes that stay free [[middle x, y, half its width, half its height]]     dicht: so many square metres of names at most     kmin: no name smaller than that (1 = gr)
//                       breite: (name) → its width in heights of the letters (without it: reckoned), ganz: false – only a part of the plan is seen: a name stands in what is seen of its area })
//        → [{ x, y, t, k, was, id }]   k: size (1 = gr), was: the area it belongs to, id: the thing (entwurf_orte.js bei); .ohne: the names that found no room [{ t, id }]
//   ENTNAMEN.dreher(g)      p → its place in a picture turned by g degrees to the left (true: 90)
import { GBFORM } from '../gbau/gb_form.js';
import { ENTORTE } from './entwurf_orte.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTNAMEN = (() => {
  const T = ENTWORTE.T,
    KURZ = { stell: 'Fahrräder' };
  function dreher(g) {
    if (!g) return p => [p[0], p[1]];
    if (g === true || g === 90) return p => [-p[1], p[0]];
    const [c, s] = [Math.cos((g * Math.PI) / 180), Math.sin((g * Math.PI) / 180)];
    return p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  }
  // for every area the place farthest from its edge: one look at the whole raster for all of them (and one for every garden: the window asks again whenever its plan grows)
  const TIEF = new WeakMap();
  function tiefen(D) {
    const { L, art } = D,
      R = L.R;
    if (!TIEF.has(D)) {
      const rand = new Uint8Array(R.n);
      for (let k = 0; k < R.n; k++) {
        const a = art[k];
        if (!a || !L.innen[k] || (k + 1 < R.n && art[k + 1] !== a) || (k + R.nu < R.n && art[k + R.nu] !== a) || (k && art[k - 1] !== a) || (k >= R.nu && art[k - R.nu] !== a)) rand[k] = 1; // prettier-ignore
      }
      TIEF.set(D, R.weite(rand));
    }
    return TIEF.get(D);
  }
  // sicht: (x, y) → how far inside the part of the plan that is seen, in metres
  function mitten(D, sicht) {
    const { L, art } = D,
      R = L.R,
      M = new Map();
    if (!art) return M;
    const d = tiefen(D);
    for (let k = 0; k < R.n; k++) {
      const a = art[k];
      if (!a || !d[k]) continue;
      // (a name is wide: room to both sides counts more than room above and below)
      const w = sicht ? Math.min(d[k], sicht(...R.welt(...R.ort(k)))) : d[k],
        q = M.get(a);
      if (w > 0 && (!q || w > q.d + 0.05)) M.set(a, { d: w, k });
    }
    for (const q of M.values()) q.p = R.welt(...R.ort(q.k));
    return M;
  }
  function setze(D, o) {
    const { L } = D,
      gr = o.gr,
      [x0, x1, y0, y1] = o.rahmen,
      aus = [],
      ohne = [],
      klein = Math.max(o.kmin || 0, 0.76),
      kasten = (o.belegt || []).map(q => q.slice()),
      U = dreher(o.dreh),
      halb = K => [(K[1] - K[0]) / 2, (K[3] - K[2]) / 2],
      haeuser = (L.site.buildings || []).map(b => GBFORM.kasten(b.foot.map(U))),
      breit = (t, k) => (o.breite ? (o.breite(t) / 2 + 0.12) * gr * k : t.length * gr * 0.285 * k + 0.1 * gr),
      // (only a part is seen: what lies beside it has no name at its edge)
      teil = o.ganz === false,
      innen = p => p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1,
      frei = (x, y, hb, hh, haus) =>
        x - hb > x0 && x + hb < x1 && y + hh < y1 && y - hh > y0 &&
        !kasten.some(q => Math.abs(q[0] - x) < q[2] + hb && Math.abs(q[1] - y) < q[3] + hh) &&
        (haus || !haeuser.some(H => x + hb * 0.8 > H[0] && x - hb * 0.8 < H[1] && y > H[2] - hh * 0.4 && y < H[3] + hh * 0.4)), // prettier-ignore
      // (up and down first: names are wide)
      ORTE = [[0, 0], [0, 1.1], [0, -1.1], [0, 2.2], [0, -2.2], [1.6, 0], [-1.6, 0], [2.6, 1.1], [-2.6, 1.1], [2.6, -1.1], [-2.6, -1.1], [0, 3.3], [0, -3.3], [4, 0], [-4, 0]], // prettier-ignore
      // (um: how far the thing itself reaches to the sides and up and down: a name stands on it or right beside it, or one takes it for its neighbour's)
      lege = (
        ort,
        t,
        { k = 1, muss = false, haus = false, weit = 5, was = null, hoch = 0, id = '', um = null } = {}
      ) => {
        if (!ort || !t) return false;
        const m = U(ort);
        if (teil && !innen(m)) return false;
        m[1] += hoch;
        const hb = breit(t, k),
          hh = gr * 0.52 * k,
          // (what stands at the very edge of the picture moves in)
          x = Math.max(x0 + hb + 0.1, Math.min(x1 - hb - 0.1, m[0]));
        const voll = !muss && o.dicht && flaeche + 4 * hb * hh > o.dicht;
        for (const [a, b] of voll ? [] : ORTE) {
          if (Math.hypot(a, b) > weit) continue;
          if (um && (Math.abs(a) * gr * k > um[0] + hb * 0.5 || Math.abs(b) * gr * k > um[1] + gr * k * 1.25)) continue;
          const p = [x + a * gr * k, m[1] + b * gr * k];
          if (!frei(p[0], p[1], hb, hh, haus)) continue;
          kasten.push([p[0], p[1], hb, hh]);
          flaeche += 4 * hb * hh;
          aus.push({ x: p[0], y: p[1] - gr * 0.33 * k, t, k, was, id });
          return true;
        }
        if (muss) {
          kasten.push([x, m[1], hb, hh]);
          aus.push({ x, y: m[1] - gr * 0.33 * k, t, k, was, id });
        } else ohne.push({ t, id });
        return muss;
      };
    let flaeche = 0;
    // what somebody pointed at comes first, the names of the areas go round it
    const ZEICHEN = { kueche: 'Küche', eingang: 'Haustür', blick: 'schöner Blick', einblick: 'Einblick', laut: 'Lärm', nass: 'nass', frei: 'bleibt frei' }; // prettier-ignore
    for (const [k, P] of Object.entries(o.zeichen || {}))
      for (const p of P || []) {
        kasten.push([...U([p[0], p[1]]), gr * 0.6, gr * 0.6]);
        lege([p[0], p[1]], T(ZEICHEN[k] || k), { muss: true, haus: true, hoch: gr * 1.15 });
      }
    // then the house, the terrace, the rooms of the garden – what is new is what one looks for – and between them the huts of today, the larger ones first
    const M = mitten(D, teil && ((x, y) => (([a, b]) => Math.min(a - x0, x1 - a, b - y0, y1 - b))(U([x, y])))),
      ort = f => (f.m && f.m.length > 1 && (f.ecke || f.eben) ? L.R.welt(...f.m) : (M.get(f.nr) || {}).p || (f.m ? L.R.welt(...f.m) : f.P && GBFORM.mitte(f.P))), // prettier-ignore
      weite = f => {
        const d = f.ecke ? f.r : (M.get(f.nr) || {}).d || 0;
        return [d, d];
      },
      NEBEN = /^(hof|stell)$/,
      wert = f => (f.id === 'terrasse' ? 9.5 : NEBEN.test(f.id) ? 2.6 : f.w ? 5 : f.id === 'mitte' ? 4 : 0) + Math.min(3, (f.m2 || 0) / 100) + (f.zone ? -2 : 0), // prettier-ignore
      A = [];
    ENTORTE.haeuser(L).forEach((h, i) => A.push({ w: i ? 3 + Math.min(3, h.m2 / 12) : 9, lege: () => lege(h.ort, T(h.name), { haus: true, muss: !i && !teil, id: h.id, um: halb(GBFORM.kasten(h.foot[0].map(U))) }) })); // prettier-ignore
    // the parts of a large plot by their names, what stands in them a little smaller
    for (const z of (D.ausbau && D.ausbau.zonen) || []) A.push({ w: 10, lege: () => lege(L.R.welt(...z.wort), T(z.name), { weit: 9, was: z.nr, id: 'fl-z' + z.nr }) }); // prettier-ignore
    const seen = [],
      fern = Math.max(16, (x1 - x0) * 0.45),
      gezeigt = Object.entries(o.zeichen || {}).filter(q => (q[1] || []).length).map(q => T(ZEICHEN[q[0]] || q[0]).toLowerCase()); // prettier-ignore
    for (const f of [...D.flaechen, ...(o.beetnamen ? D.beete || [] : [])]) {
      if (/^(weg|bestand|rinne|bach)$/.test(f.art) || f.id === 'parterre' || f.basis || f.still || f.klein || f.insel)
        continue;
      const rest = /^fuell/.test(f.id || '');
      if (rest && f.m2 < 0.03 * (D.gartenM2 || 0)) continue;
      A.push({
        w: wert(f),
        lege() {
          // (the same name twice only far apart, and what is left over between other things needs none)
          const m = ort(f),
            t = T(f.kurz ? f.kurz : f.id === 'ziel' ? (f.bank ? 'Bank' : f.ecke ? f.name : 'Sitzplatz') : f.id === 'hof' ? (f.schuppen ? 'Schuppen' : 'Kompost') : KURZ[f.id] || f.name); // prettier-ignore
          if (
            !m ||
            gezeigt.includes(t.toLowerCase()) ||
            seen.some(q => q.t === t && Math.hypot(q.m[0] - m[0], q.m[1] - m[1]) < fern)
          )
            return;
          if (lege(m, t, { k: f.zone ? klein : 1, was: f.nr, id: 'fl-' + (f.zone ? f.nr : f.name), um: weite(f) })) seen.push({ m, t }); // prettier-ignore
        },
      });
    }
    for (const m of D.moebel || []) if (m.was === 'haengematte') A.push({ w: 5, lege: () => lege([m.x, m.y], T('Hängematte'), { id: 'fl-Hängematte', um: [1.7, 0.6] }) }); // prettier-ignore
    A.sort((a, b) => b.w - a.w).forEach(q => q.lege());
    return Object.assign(aus, { ohne });
  }
  return { setze, mitten, dreher };
})();

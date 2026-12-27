// ===================== planer: the spots one drags onto the photo (FOTOGRIFFE, pure) =====================
// Photo and garden lie on top of each other when a few spots do. Which ones? Those everybody finds in a photo: the tip and the corners of a roof, the corner of a house on the
// ground, the foot of a tree, the end of a wall. The program picks three of them that are in view and far apart; each is dragged to where it is in the photo, and the camera
// follows (gg/gg_tagebuch_kamera.js loese).
//   const G = FOTOGRIFFE.neu(paket, hoehe(x, y))
//     G.stellen                       [{ id, was: 'Dachspitze' …, p: [x, y, z], rang: how well one recognizes it (0 … 1), haus?: its id }]
//     G.frei(k, p)                    nothing solid stands between the camera and the place: no house, no wall, no hedge, no ground
//     G.waehle(k, a, { n, halt, ohne })   → at most n (3) of them. halt: [[x, y, z] …] laid down already, ohne: a Set of ids that are not in the photo
import { GGTBKAM } from '../../gg/gg_tagebuch_kamera.js';
import { BAUDACH } from '../bau/bau_dach.js';
import { BAUHAUS } from '../bau/bau_haus.js';
import { BAULOOK } from '../bau/bau_look.js';
export const FOTOGRIFFE = (() => {
  const { abs, ceil, hypot, max, min } = Math,
    WEIT = 90, // metres: neighbours farther away say little
    RAND = 0.05, // of the picture: too near its edge
    NAH = 0.14; // photo heights: two spots closer than this are as good as one
  function neu(p, hoehe) {
    const land = (p.ort && p.ort.bundesland) || '',
      H = { hoehe, paket: p, land },
      X = p.grenze.map(q => q[0]),
      Y = p.grenze.map(q => q[1]),
      mitte = [(min(...X) + max(...X)) / 2, (min(...Y) + max(...Y)) / 2],
      nah = P => P.some(q => hypot(q[0] - mitte[0], q[1] - mitte[1]) < WEIT),
      U = p.umgebung || {},
      stellen = [];
    // ---------------- houses as they are built (bau_haus.js): outline, roof, the height they stand at ----------------
    const haeuser = [
      ...(p.bestand || []).filter(d => d.typ === 'haus').map(d => ({ d, id: d.id, fern: false })),
      ...(U.haeuser || []).map((d, i) => ({ d, id: 'nachbar' + i, fern: true })),
    ]
      .filter(h => nah(h.d.grundriss))
      .map(h => {
        const P = BAUHAUS.rein(h.d.grundriss),
          D = BAUDACH.neu({ ...h.d, grundriss: P, angebaut: BAUHAUS.angebaut(h.d, H, P) }, BAULOOK.von({ ...h.d, grundriss: P }, { land, fern: h.fern })), // prettier-ignore
          x = P.map(q => q[0]),
          y = P.map(q => q[1]);
        return {
          ...h,
          P,
          D,
          z0: BAUHAUS.fuss(h.d, H),
          offen: BAUHAUS.offen(h.d),
          K: [min(...x), max(...x), min(...y), max(...y)],
        };
      });
    for (const { id, P, D, z0, fern, offen } of haeuser) {
      const k = fern ? 0.8 : 1,
        E = [],
        z = D.mit.flatMap(f => f.P.map(q => q[2])),
        [unten, oben] = [min(...z), max(...z)];
      for (const f of D.mit)
        f.P.forEach((q, i) => {
          const a = f.P[(i + f.P.length - 1) % f.P.length],
            b = f.P[(i + 1) % f.P.length],
            u = [q[0] - a[0], q[1] - a[1]],
            v = [b[0] - q[0], b[1] - q[1]];
          // (a point in the middle of an edge is none one sees)
          if (abs(u[0] * v[1] - u[1] * v[0]) < 0.05 * hypot(...u) * hypot(...v)) return;
          if (!E.some(e => hypot(e[0] - q[0], e[1] - q[1], e[2] - q[2]) < 0.3)) E.push(q);
        });
      E.forEach((q, i) => {
        const h = oben - unten < 0.4 ? 0 : (q[2] - unten) / (oben - unten),
          spitz = h > 0.8;
        stellen.push({ id: `${id}:d${i}`, haus: id, was: spitz ? 'Dachspitze' : 'Dachecke', rang: (spitz ? 1 : h < 0.35 ? 0.95 : 0.65) * k, p: [q[0], q[1], z0 + q[2] + D.attika] }); // prettier-ignore
      });
      if (!offen) P.forEach((q, i) => stellen.push({ id: `${id}:w${i}`, haus: id, was: 'Hausecke', rang: 0.8 * k, p: [q[0], q[1], hoehe(q[0], q[1])] })); // prettier-ignore
    }
    // ---------------- what else stands firmly ----------------
    const LINIE = { mauer: ['Mauerende', 0.6], zaun: ['Zaunende', 0.5], hecke: ['Heckenende', 0.35] },
      dichte = []; // walls and hedges one does not see through
    for (const d of [...(p.bestand || []), ...(U.linien || [])]) {
      if (d.typ === 'baum') stellen.push({ id: d.id, was: 'Fuß des Baums', rang: 0.6, p: [d.x, d.y, hoehe(d.x, d.y)] });
      if (d.typ === 'flaeche' && d.art === 'terrasse')
        d.umriss.forEach((q, i) => stellen.push({ id: `${d.id}:${i}`, was: 'Terrassenecke', rang: 0.55, p: [q[0], q[1], hoehe(q[0], q[1])] })); // prettier-ignore
      if (!LINIE[d.typ] || !d.linie) continue;
      const h = d.hoehe || 1.2;
      if (d.typ !== 'zaun') dichte.push({ L: d.linie, h });
      if (d.id)
        d.linie.forEach((q, i) => {
          const am = i === 0 || i === d.linie.length - 1;
          stellen.push({ id: `${d.id}:${i}`, was: am ? LINIE[d.typ][0] : LINIE[d.typ][0].replace('ende', 'ecke'), rang: LINIE[d.typ][1], p: [q[0], q[1], hoehe(q[0], q[1]) + h] }); // prettier-ignore
        });
    }
    const kronen = [
      ...(p.bestand || []).filter(d => d.typ === 'baum').map(d => [d.x, d.y, d.krone, d.hoehe || d.krone]),
      ...(U.baeume || []),
    ].filter(b => hypot(b[0] - mitte[0], b[1] - mitte[1]) < WEIT);

    // ---------------- what stands in the way ----------------
    // where the straight line a → b crosses c → d, as a share of its way (null: nowhere)
    const kreuzt = (a, b, c, d) => {
      const r = [b[0] - a[0], b[1] - a[1]],
        s = [d[0] - c[0], d[1] - c[1]],
        n = r[0] * s[1] - r[1] * s[0];
      if (abs(n) < 1e-9) return null;
      const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / n,
        u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / n;
      return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
    };
    function frei(k, q) {
      const a = [k.x, k.y],
        l = hypot(q[0] - k.x, q[1] - k.y);
      if (l < 0.3) return true;
      const auf = t => [k.x + (q[0] - k.x) * t, k.y + (q[1] - k.y) * t, k.z + (q[2] - k.z) * t],
        ende = 1 - min(0.5, 0.12 / l);
      for (const { P, D, z0, K, offen } of haeuser) {
        if (offen || min(k.x, q[0]) > K[1] || max(k.x, q[0]) < K[0] || min(k.y, q[1]) > K[3] || max(k.y, q[1]) < K[2])
          continue;
        const T = [0, ende, ...P.map((c, i) => kreuzt(a, q, c, P[(i + 1) % P.length])).filter(t => t !== null && t < ende)].sort((s, t) => s - t); // prettier-ignore
        for (let i = 0; i + 1 < T.length; i++) {
          const m = auf((T[i] + T[i + 1]) / 2);
          if ((T[i + 1] - T[i]) * l < 0.1 || !BAUDACH.innen(P, m[0], m[1])) continue;
          const n = max(3, ceil(((T[i + 1] - T[i]) * l) / 0.3));
          for (let j = 0; j <= n; j++) {
            const o = auf(T[i] + ((T[i + 1] - T[i]) * (j + 0.02)) / (n + 0.04)),
              z = D.hoehe(o[0], o[1]);
            if (o[2] < z0 + (Number.isFinite(z) ? z : D.traufe) + D.attika - 0.08) return false;
          }
        }
      }
      for (const { L, h } of dichte)
        for (let i = 1; i < L.length; i++) {
          const t = kreuzt(a, q, L[i - 1], L[i]);
          if (t === null || t * l > l - 0.3) continue;
          const o = auf(t);
          if (o[2] < hoehe(o[0], o[1]) + h - 0.05) return false;
        }
      for (let s = 1; s < l - 0.5; s += 1) {
        const o = auf(s / l);
        if (o[2] < hoehe(o[0], o[1]) - 0.03) return false;
      }
      return true;
    }
    // behind a trunk or through the crown of a tree: perhaps to be seen, perhaps not
    const laub = (k, q) => {
      const dx = q[0] - k.x,
        dy = q[1] - k.y,
        n = dx * dx + dy * dy || 1;
      return kronen.some(([x, y, krone, h]) => {
        const t = ((x - k.x) * dx + (y - k.y) * dy) / n,
          l = Math.sqrt(n);
        if (t * l < 0.4 || (1 - t) * l < 0.5) return false;
        const weg = hypot(k.x + dx * t - x, k.y + dy * t - y),
          z = k.z + (q[2] - k.z) * t - hoehe(x, y);
        return z < h && (weg < 0.25 || (weg < krone * 0.45 && z > h * 0.3));
      });
    };

    // ---------------- which three ----------------
    function waehle(k, a, { n = 3, halt = [], ohne = null } = {}) {
      const sieh = q => {
          const b = GGTBKAM.bild(k, a, q);
          return { u: b[0], x: b[0] * a, y: b[1], tief: b[2] };
        },
        weg = (p, q) => hypot(p.x - q.x, p.y - q.y),
        fest = halt.map(sieh),
        M = [],
        hinterBaum = [];
      const K = stellen
        .filter(q => !(ohne && ohne.has(q.id)))
        .map(q => ({ q, r: q.rang, ...sieh(q.p) }))
        .filter(c => c.tief > 1.5 && c.tief < WEIT && min(c.u, 1 - c.u, c.y, 1 - c.y) > RAND)
        .filter(c => !fest.some(f => weg(f, c) < NAH))
        .sort((c, d) => d.r - c.r);
      for (const c of K) {
        if (M.length > 25) break;
        if (M.some(m => weg(m, c) < NAH / 3) || !frei(k, c.q.p)) continue;
        if (!laub(k, c.q.p)) M.push(c);
        else if (hinterBaum.length < 12) hinterBaum.push({ ...c, r: c.r - 0.45 });
      }
      // easy to recognize, far apart, not in one line; one of them near, it says best where one stood
      const wert = T => {
        const A = [...fest, ...T];
        let d = 0.5,
          f = 0;
        for (let i = 0; i < A.length; i++)
          for (let j = i + 1; j < A.length; j++) {
            d = min(d, weg(A[i], A[j]));
            for (let m = j + 1; m < A.length; m++)
              f = max(f, abs((A[j].x - A[i].x) * (A[m].y - A[i].y) - (A[m].x - A[i].x) * (A[j].y - A[i].y)) / 2);
          }
        if (d < NAH) return -1;
        return T.reduce((s, c) => s + c.r, 0) + 2.4 * d + 3 * min(f, 0.2) + (A.some(c => c.tief < 14) ? 0.35 : 0);
      };
      let best = { w: -1, T: [] };
      const probier = (T, i, m) => {
        if (T.length === m) {
          const w = wert(T);
          if (w > best.w) best = { w, T };
          return;
        }
        for (let j = i; j < M.length; j++) probier([...T, M[j]], j + 1, m);
      };
      // (what a tree may hide: only where nothing else is left)
      if (M.length >= n) probier([], 0, n);
      if (best.w < 0) {
        M.push(...hinterBaum);
        for (let m = min(n, M.length); m > 0 && best.w < 0; m--) probier([], 0, m);
      }
      return best.T.map(c => c.q);
    }
    return { stellen, frei, waehle };
  }
  return { neu };
})();

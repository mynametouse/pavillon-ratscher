// ===================== planer: how much sun the ground of a property gets as it is today (LAGESONNE, pure) =====================
// One plants by three words: sun (six hours and more a day), half shade (three to six), shade (less). They are counted on a day in May, the way the design engine does
// (entwurf/entwurf_lage.js, skill „gartenentwurf“), here for the printed sheet of the property and finer: with the roofs as they are, with the lie of the land, with the
// neighbours' houses, crowns, hedges and walls round it. Every quarter of an hour from each place a look towards the sun.
//   LAGESONNE.karte(paket) → { q, x0, y0, nx, ny, h: hours of sun per cell, innen: 1 on the property, frei: … and not under a roof or in water, letzte: solar hour of the last sun,
//                              m2: { sonne, halb, schatten }, stufen: [{ unter: 12, L: [[[x, y] …] …] }, 9, 6, 3] }   L: closed lines round what gets less than so many hours (even-odd)
//   LAGESONNE.wert(K, x, y) → hours there          .stand(lat, dek, hour) → { hoch, az } in degrees at a solar hour          .TAG: the declination counted with
//   LAGESONNE.rand(lat) → [{ monat: 6 | 12, auf: does it rise?, az }]: where the sun comes up and goes down on the longest and the shortest day; [] near the poles
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { FORMENLINIEN } from '../formen/formen_linien.js';
export const LAGESONNE = (() => {
  const { abs, acos, asin, atan2, ceil, cos, floor, hypot, max, min, round, sin, sqrt, tan, PI } = Math,
    RAD = PI / 180,
    TAG = 20, // about 20 May and 24 July
    TIEF = 4, // degrees: below that hills, hedges and haze take the sun
    LAUB = 0.12, // what a crown in leaf lets through
    WEIT = 60; // metres: what stands farther off throws no shadow worth a cell
  function stand(lat, dek, stunde) {
    const [a, d, H] = [lat * RAD, dek * RAD, (stunde - 12) * 15 * RAD],
      hoch = asin(sin(a) * sin(d) + cos(a) * cos(d) * cos(H));
    return { hoch: hoch / RAD, az: (atan2(sin(H), cos(H) * sin(a) - tan(d) * cos(a)) / RAD + 540) % 360 };
  }
  function rand(lat) {
    const L = [];
    for (const [monat, dek] of [[6, 23.44], [12, -23.44]]) {
      const [a, d] = [lat * RAD, dek * RAD],
        c = (sin(-0.833 * RAD) - sin(a) * sin(d)) / (cos(a) * cos(d));
      if (abs(c) >= 1) return [];
      const halb = acos(c) / RAD / 15;
      for (const auf of [true, false]) L.push({ monat, auf, az: stand(lat, dek, 12 + (auf ? -halb : halb)).az });
    } // prettier-ignore
    return L;
  }
  // ---------------- what stands there: its height above the ground at a place ----------------
  // z of the plane through a roof's corners
  function ebene(F) {
    let [nx, ny, nz] = [0, 0, 0];
    F.forEach((a, i) => {
      const b = F[(i + 1) % F.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    });
    if (abs(nz) < 1e-6) return null;
    const m = [0, 1, 2].map(k => F.reduce((s, p) => s + p[k], 0) / F.length);
    return (x, y) => m[2] - (nx * (x - m[0]) + ny * (y - m[1])) / nz;
  }
  // → [[outline, height at (x, y)] …]
  function dach(d) {
    const P = d.grundriss,
      gross = GBFORM.inhalt(P) > 45,
      first = d.first || d.traufe || (gross ? 7 : 2.8),
      traufe = min(first, d.traufe || first);
    if (d.flaechen && d.flaechen.length) {
      const L = d.flaechen.map(F => [F, ebene(F)]).filter(q => q[1]);
      if (L.length) return [[P, () => traufe], ...L];
    }
    if (d.dach === 'pult') return [[P, () => (first + traufe) / 2]];
    if (!/^(sattel|walm|krueppelwalm|zelt|mansard)$/.test(d.dach || '')) return [[P, () => first]];
    // two planes from the ridge down, with a hip four
    const lang = P.map((a, i) => [a, P[(i + 1) % P.length]]).sort((p, q) => hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]))[0], // prettier-ignore
      w = Number.isFinite(d.az) ? d.az * RAD : atan2(lang[1][0] - lang[0][0], lang[1][1] - lang[0][1]),
      [u, v] = [[sin(w), cos(w)], [-cos(w), sin(w)]], // prettier-ignore
      S = P.map(p => p[0] * u[0] + p[1] * u[1]),
      T = P.map(p => p[0] * v[0] + p[1] * v[1]),
      [s0, s1, t0, t1] = [min(...S), max(...S), min(...T), max(...T)],
      b = max(0.5, (t1 - t0) / 2),
      hip = d.dach === 'walm' || d.dach === 'zelt';
    return [[P, (x, y) => {
      const [s, t] = [x * u[0] + y * u[1], x * v[0] + y * v[1]],
        rand = min(t - t0, t1 - t, hip ? min(s - s0, s1 - s) : 1e9);
      return traufe + (first - traufe) * max(0, min(1, rand / b));
    }]]; // prettier-ignore
  }
  // ---------------- the land with all of it, as heights on a grid ----------------
  function gelaende(p, K, nah) {
    const c = max(0.4, min(1, max(K[1] - K[0], K[3] - K[2]) / 90)), // metres of a cell
      [x0, y0] = [K[0] - WEIT, K[2] - WEIT],
      nx = ceil((K[1] - K[0] + 2 * WEIT) / c),
      ny = ceil((K[3] - K[2] + 2 * WEIT) / c),
      h = GRUND.hoehe(p),
      boden = new Float32Array(nx * ny),
      fest = new Float32Array(nx * ny),
      oben = new Float32Array(nx * ny).fill(-1e9),
      unten = new Float32Array(nx * ny).fill(1e9);
    for (let j = 0, k = 0; j < ny; j++)
      for (let i = 0; i < nx; i++, k++) fest[k] = boden[k] = h(x0 + (i + 0.5) * c, y0 + (j + 0.5) * c);
    const zellen = ([a, b, d, e], tu) => {
      for (let j = max(0, floor((d - y0) / c)); j <= min(ny - 1, floor((e - y0) / c)); j++)
        for (let i = max(0, floor((a - x0) / c)); i <= min(nx - 1, floor((b - x0) / c)); i++) tu(j * nx + i, x0 + (i + 0.5) * c, y0 + (j + 0.5) * c); // prettier-ignore
    };
    const U = p.umgebung || {},
      B = p.bestand || [];
    for (const d of [...B.filter(d => d.typ === 'haus'), ...(U.haeuser || [])]) {
      if (!nah(d.grundriss)) continue;
      const m = GBFORM.mitte(d.grundriss),
        z = h(m[0], m[1]); // (a house stands level)
      for (const [P, hoch] of dach(d)) zellen(GBFORM.kasten(P), (k, x, y) => GBFORM.drin(P, x, y) && (fest[k] = max(fest[k], z + hoch(x, y)))); // prettier-ignore
    }
    // hedges, walls, boards: as thick as a cell at least
    for (const d of [...B, ...(U.linien || [])]) {
      if (!d.linie || !(d.typ === 'hecke' || d.typ === 'mauer' || (d.typ === 'zaun' && /holz|brett|sicht|gabion/.test(d.art || '')))) continue; // prettier-ignore
      if (!nah(d.linie)) continue;
      const hoch = d.hoehe || { hecke: 1.6, mauer: 1, zaun: 1.6 }[d.typ],
        b = max(c, d.breite || 0.3) / 2;
      for (let i = 1; i < d.linie.length; i++) {
        const [a, e] = [d.linie[i - 1], d.linie[i]],
          l = hypot(e[0] - a[0], e[1] - a[1]) || 1e-9;
        zellen([min(a[0], e[0]) - b, max(a[0], e[0]) + b, min(a[1], e[1]) - b, max(a[1], e[1]) + b], (k, x, y) => {
          const t = max(0, min(1, ((x - a[0]) * (e[0] - a[0]) + (y - a[1]) * (e[1] - a[1])) / (l * l)));
          if (hypot(a[0] + (e[0] - a[0]) * t - x, a[1] + (e[1] - a[1]) * t - y) <= b) fest[k] = max(fest[k], boden[k] + hoch); // prettier-ignore
        });
      }
    }
    // crowns: an ellipsoid, light under it from the side
    const baeume = [
      ...B.filter(d => d.typ === 'baum' || d.typ === 'strauch').map(d => [d.x, d.y, d.krone, d.hoehe, d.typ === 'strauch']), // prettier-ignore
      ...(U.baeume || []),
    ];
    for (const [x, y, krone, hoehe, busch] of baeume) {
      if (!nah([[x, y]])) continue;
      const r = max(krone / 2, 0.71 * c),
        hoch = hoehe || (busch === true ? krone * 0.9 : min(18, max(2.5, 2.2 + krone * 1.25))),
        zb = busch === true ? 0 : 0.3 * hoch,
        z = h(x, y);
      zellen([x - r, x + r, y - r, y + r], (k, a, b) => {
        const f = 1 - ((a - x) ** 2 + (b - y) ** 2) / (r * r);
        if (f <= 0) return;
        const [m, e] = [z + (hoch + zb) / 2, ((hoch - zb) / 2) * sqrt(f)];
        oben[k] = max(oben[k], m + e);
        unten[k] = min(unten[k], busch === true ? z : m - e);
      });
    }
    let top = -1e9;
    for (let k = 0; k < nx * ny; k++) top = max(top, fest[k], oben[k]);
    return { c, x0, y0, nx, ny, boden, fest, oben, unten, top };
  }
  // ---------------- hours of sun ----------------
  function karte(p) {
    const G = p.grenze,
      K = GBFORM.kasten(G),
      nah = P => P.some(q => q[0] > K[0] - WEIT && q[0] < K[1] + WEIT && q[1] > K[2] - WEIT && q[1] < K[3] + WEIT),
      L = gelaende(p, K, nah),
      gross = abs(GRUND.inhalt(G)),
      q = max(0.4, min(1.5, sqrt(gross) / 65)),
      [x0, y0] = [K[0] - 2 * q, K[2] - 2 * q],
      nx = ceil((K[1] - K[0]) / q) + 4,
      ny = ceil((K[3] - K[2]) / q) + 4,
      n = nx * ny,
      innen = new Uint8Array(n),
      frei = new Uint8Array(n),
      h = new Float32Array(n).fill(NaN),
      letzte = new Float32Array(n),
      eigen = (p.bestand || []).filter(d => d.typ === 'haus').map(d => d.grundriss),
      dach = [...eigen, ...((p.umgebung || {}).haeuser || []).map(d => d.grundriss).filter(P => P.some(([x, y]) => x > x0 && x < x0 + nx * q && y > y0 && y < y0 + ny * q))], // prettier-ignore
      nass = (p.bestand || []).filter(d => d.typ === 'wasser' && d.umriss).map(d => d.umriss),
      lat = p.ort.lat,
      S = [];
    for (let t = 2.125; t < 22; t += 0.25) {
      const s = stand(lat, lat < 0 ? -TAG : TAG, t);
      if (s.hoch > TIEF) S.push({ t, u: sin(s.az * RAD), v: cos(s.az * RAD), steigt: tan(s.hoch * RAD) });
    }
    for (let j = 0, k = 0; j < ny; j++)
      for (let i = 0; i < nx; i++, k++) {
        const x = x0 + (i + 0.5) * q,
          y = y0 + (j + 0.5) * q,
          a = GBFORM.abstand(G, x, y);
        if (a < -1.5 * q || dach.some(P => GBFORM.drin(P, x, y))) {
          if (a > 0) innen[k] = 1;
          continue;
        }
        innen[k] = a > 0 ? 1 : 0;
        frei[k] = a > 0 && !nass.some(P => GBFORM.drin(P, x, y)) ? 1 : 0;
        const von = min(L.ny - 1, max(0, floor((y - L.y0) / L.c))) * L.nx + min(L.nx - 1, max(0, floor((x - L.x0) / L.c))), // prettier-ignore
          z0 = L.boden[von] + 0.2;
        h[k] = 0;
        for (const s of S) {
          let licht = 1;
          for (let d = L.c; ; d += L.c) {
            const z = z0 + d * s.steigt;
            if (z > L.top) break;
            const a = floor((x + s.u * d - L.x0) / L.c),
              b = floor((y + s.v * d - L.y0) / L.c);
            if (a < 0 || b < 0 || a >= L.nx || b >= L.ny) break;
            const c = b * L.nx + a;
            if (L.fest[c] > z) {
              licht = 0;
              break;
            }
            if (L.oben[c] > z && L.unten[c] < z) licht = LAUB;
          }
          h[k] += licht * 0.25;
          if (licht > 0.5) letzte[k] = s.t + 0.125;
        }
      }
    // what lies under a roof takes the light of what lies beside it: the line between sun and shade then runs up to the wall and not round it
    for (let rest = true, m = 0; rest && m < nx + ny; m++) {
      rest = false;
      const neu = [];
      for (let j = 0, k = 0; j < ny; j++)
        for (let i = 0; i < nx; i++, k++) {
          if (!Number.isNaN(h[k])) continue;
          let [s, w] = [0, 0];
          for (const [a, b] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
            [-1, -1],
            [1, 1],
            [1, -1],
            [-1, 1],
          ]) {
            if (i + a < 0 || j + b < 0 || i + a >= nx || j + b >= ny) continue;
            const v = h[k + a + b * nx];
            if (!Number.isNaN(v)) ((s += v), w++);
          }
          if (w) neu.push([k, s / w]);
          else rest = true;
        }
      for (const [k, v] of neu) h[k] = v;
      if (!neu.length) break;
    }
    const m2 = { sonne: 0, halb: 0, schatten: 0 };
    for (let k = 0; k < n; k++) if (frei[k]) m2[h[k] >= 6 ? 'sonne' : h[k] >= 3 ? 'halb' : 'schatten'] += q * q;
    const R = { q, x0, y0, nx, ny, h, innen, frei, letzte, m2 };
    return { ...R, ...raender(R, gross) };
  }
  const wert = (K, x, y) => {
    const u = max(0, min(K.nx - 1.001, (x - K.x0) / K.q - 0.5)),
      v = max(0, min(K.ny - 1.001, (y - K.y0) / K.q - 0.5)),
      [i, j] = [floor(u), floor(v)],
      [a, b, k] = [u - i, v - j, j * K.nx + i];
    return (K.h[k] * (1 - a) + K.h[k + 1] * a) * (1 - b) + (K.h[k + K.nx] * (1 - a) + K.h[k + K.nx + 1] * a) * b;
  };
  // calm lines round what gets less than twelve, nine, six and three hours: a spot smaller than a flower bed is left out
  function raender(R, gross) {
    const { nx, ny } = R;
    let h = R.h;
    for (let m = 0; m < 2; m++) {
      const g = new Float32Array(h.length);
      for (let j = 0, k = 0; j < ny; j++)
        for (let i = 0; i < nx; i++, k++) {
          let [s, w] = [0, 0];
          for (let b = max(0, j - 1); b <= min(ny - 1, j + 1); b++)
            for (let a = max(0, i - 1); a <= min(nx - 1, i + 1); a++) {
              const v = (a === i ? 2 : 1) * (b === j ? 2 : 1);
              s += h[b * nx + a] * v;
              w += v;
            }
          g[k] = s / w;
        }
      h = g;
    }
    const F = { ...R, h },
      [x1, y1] = [R.x0 + nx * R.q, R.y0 + ny * R.q],
      wo = (x, y) => (x <= R.x0 || y <= R.y0 || x >= x1 || y >= y1 ? 99 : wert(F, x, y)),
      L = FORMENLINIEN.hoehenlinien(wo, [R.x0 - R.q, x1 + R.q, R.y0 - R.q, y1 + R.q], { schritt: R.q, stufe: 3 }),
      klein = max(2.5, 0.006 * gross);
    return { stufen: [12, 9, 6, 3].map(z => ({ unter: z, L: L.filter(l => l.z === z && l.zu && GBFORM.inhalt(l.P) > klein).map(l => l.P.slice(0, -1)) })) }; // prettier-ignore
  }
  return { karte, wert, stand, rand, TAG };
})();

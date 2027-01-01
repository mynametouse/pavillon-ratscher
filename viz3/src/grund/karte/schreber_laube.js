// ===================== planer, map: the huts of a colony of allotments, read from the photo (SCHREBERLAUBE) =====================
// Nearly every allotment has its hut, and hardly any office has it on its map. The small net that finds the borders (schreber_netz.js) also says of every half metre how much it looks like the roof of a
// hut; here such a piece becomes a rectangle: place, size and turn, pushed about until it covers the piece as well as it can. The hut of the garden is a find like the trees on the photo (step 3: yes, no,
// put right by hand), those of the neighbours stand round it in 3D, so that a colony looks like one. What is as likely a bed or a shadow is left out. How often it is right: docs/planer/schreber.md
//   await SCHREBERLAUBE.hole({ ort, grenze }, { bild, netz, holen, wo, abbruch, sparsam }) → { eigene: [house …], andere: [house …], rand, quelle, wo, fern } | null        houses as in grund_schema.js,
//       the largest first; rand: what lies beyond each side (schreber_tor.js); null: no photo, no net. At once those of the 72 m round the garden; `andere` grows by all the others of the colony (schreber_anlage.js) until the promise `fern` is through (never fails).
//       wo: the answer of SCHREBERANLAGE.wo or a promise of it, where somebody has asked already
//   SCHREBERLAUBE.samt(promise of that | null, finder, seconds) → a finder for step 3 (karte/hochfund.js, FUNDE’s `finde`) that brings the garden’s own huts as well and looks for no tree on a roof
//   SCHREBERLAUBE.trageEin(paket, that | null) → the packet with the neighbours’ huts in umgebung.haeuser, where no map has a house already; what small houses a map has there are huts as well;
//       and with the gate of the garden
//   SCHREBERLAUBE.daecher(map, n, { ab }) → [{ P: four corners in cells, sicher }] all roofs of the net’s map, n × n numbers from 0 to 1 (pure)
import { GBFORM } from '../../gbau/gb_form.js';
import { LUFTBILD } from './luftbild.js';
import { SCHREBERANLAGE } from './schreber_anlage.js';
import { SCHREBERBILD } from './schreber_bild.js';
import { SCHREBERHAUS } from './schreber_haus.js';
import { SCHREBERTOR } from './schreber_tor.js';
import { SCHREBERUMRISS } from './schreber_umriss.js';
export const SCHREBERLAUBE = (() => {
  const { min, max, abs, floor, hypot, cos, sin, sqrt, round, atan2, PI } = Math,
    { WEITE, FOTO, MPX } = SCHREBERBILD,
    KLEIN = 12, // cells (3 m²): smaller than that is a box or a mistake
    GROSS = 90, // m²: the colony’s own house, not a hut
    TRAUF = 0.25, // m: so far the roof one sees from above stands out over the wall
    GARTEN = 0.7, // so much of what lies round a hut is garden at the least
    LICHT = 1.05, // the ground on the shadow’s side is lighter than the roof itself by that much: it throws no shadow …
    OHNE = 0.84, // … and then the map has to be that sure of it
    EINIG = 0.2, // so much the huts of a photo agree where their shadows fall; under clouds they do not
    r2 = v => round(v * 100) / 100;

  // a rectangle b × t, turned by w, about its middle
  const recht = ([x, y, b, t, w]) => {
    const c = cos(w) / 2,
      s = sin(w) / 2;
    return [[-b, -t], [b, -t], [b, t], [-b, t]].map(([u, v]) => [x + c * u - s * v, y + s * u + c * v]); // prettier-ignore
  };

  // one piece of the map: cells beside each other that are surer than ab, with the softer ones along its rim (a neighbour’s roof pulls at nothing)
  function stuecke(L, n, ab) {
    const S = new Uint8Array(n * n),
      aus = [];
    for (let an = 0; an < n * n; an++) {
      if (S[an] || L[an] <= ab) continue;
      const Z = [an];
      S[an] = 1;
      for (let k = 0; k < Z.length; k++) {
        const o = Z[k],
          i = o % n;
        for (const q of [i ? o - 1 : -1, i < n - 1 ? o + 1 : -1, o - n, o + n])
          if (q >= 0 && q < n * n && !S[q] && L[q] > ab) ((S[q] = 1), Z.push(q));
      }
      if (Z.length < KLEIN) continue;
      const X = Z.map(o => o % n),
        Y = Z.map(o => (o / n) | 0),
        [x0, x1, y0, y1] = [min(...X), max(...X), min(...Y), max(...Y)];
      // (cut through by the edge of the photo: nobody knows how it goes on)
      if (x0 < 1 || y0 < 1 || x1 > n - 2 || y1 > n - 2) continue;
      const m = max(x1 - x0, y1 - y0) + 5,
        M = new Float32Array(m * m);
      Z.forEach((_, k) => {
        for (let v = -1; v < 2; v++)
          for (let u = -1; u < 2; u++) {
            const o = (Y[k] + v) * n + X[k] + u;
            if ((!u && !v) || L[o] <= ab) M[(Y[k] + v - y0 + 2) * m + X[k] + u - x0 + 2] = L[o];
          }
      });
      aus.push({ M, m, x: x0 - 2, y: y0 - 2 });
    }
    return aus;
  }
  function rechteck({ M, m, x, y }, halb, lauf0) {
    // (what counts is how much surer than `halb` the cells in it are: a soft rim does not blow it up)
    const R = SCHREBERUMRISS.reihen(M, m),
      wert = q => SCHREBERUMRISS.drinnen(R, recht(q)) - halb * q[2] * q[3];
    let sx = 0,
      sy = 0;
    for (let j = 0, o = 0; j < m; j++) for (let i = 0; i < m; i++, o++) ((sx += M[o] * (i + 0.5)), (sy += M[o] * (j + 0.5))); // prettier-ignore
    let q = null,
      w = -1e9;
    const nimm = p => {
      const v = p[2] < 2 || p[3] < 2 ? -1e9 : wert(p);
      return v > w + 1e-3 ? ((q = p), (w = v), true) : false;
    };
    for (const g of lauf0 || [0, 10, 20, 30, 40, 50, 60, 70, 80].map(g => (g * PI) / 180))
      for (const v of [1, 1.4, 1 / 1.4, 2, 0.5]) nimm([sx / R.alles, sy / R.alles, sqrt(R.alles * v), sqrt(R.alles / v), g]); // prettier-ignore
    for (const d of [1, 0.5, 0.25])
      for (let lauf = 0, weiter = true; weiter && lauf < 8; lauf++) {
        weiter = false;
        for (const e of [d, -d]) {
          // the whole of it pushed, turned …
          for (const [k, s] of lauf0 ? [[0, 1], [1, 1]] : [[0, 1], [1, 1], [4, 0.09]]) if (nimm(q.map((v, i) => (i === k ? v + s * e : v)))) weiter = true; // prettier-ignore
          // … and each side by itself
          for (const k of [2, 3])
            for (const s of [e / 2, -e / 2]) {
              const [c, z] = k === 2 ? [cos(q[4]), sin(q[4])] : [-sin(q[4]), cos(q[4])];
              if (nimm(q.map((v, i) => (i === k ? v + e : i === 0 ? v + c * s : i === 1 ? v + z * s : v)))) weiter = true; // prettier-ignore
            }
        }
      }
    const P = recht(q);
    return {
      P: P.map(p => [p[0] + x, p[1] + y]),
      sicher: min(1, SCHREBERUMRISS.drinnen(R, P) / (q[2] * q[3])),
      wert: w,
    };
  }
  const dach = (S, halb, richtungen) => richtungen && richtungen.length ? richtungen.map(r => rechteck(S, halb, [r])).reduce((a, b) => (b.wert > a.wert ? b : a)) : rechteck(S, halb); // prettier-ignore

  // Two huts that touch are one piece, and one rectangle over both would stand slanting between them. Cut where the boxes about the parts are smallest; it is two when they
  // describe the piece clearly better than one does
  const BESSER = 1.15,
    TEIL = 20; // cells (5 m²): the least of a part
  function einzeln(S, halb, richtungen) {
    const eins = dach(S, halb, richtungen),
      { M, m } = S,
      Z = [];
    for (let o = 0; o < m * m; o++) if (M[o] > 0.5) Z.push([(o % m) + 0.5, floor(o / m) + 0.5]);
    let gut = null;
    const kasten = A => [0, 1].reduce((f, k) => { const V = A.map(p => p[k]); return f * (max(...V) - min(...V) + 1); }, 1); // prettier-ignore
    for (const w of richtungen && richtungen.length ? richtungen : [0, 1, 2, 3, 4, 5].map(i => (i * PI) / 12)) {
      const [c, z] = [cos(w), sin(w)],
        Q = Z.map(([x, y]) => [x * c + y * z, y * c - x * z]);
      for (const k of [0, 1]) {
        const V = Q.map(q => q[k]);
        for (let t = min(...V) + 2; t < max(...V) - 2; t++) {
          const A = Q.filter(q => q[k] < t),
            B = Q.filter(q => q[k] >= t);
          if (A.length < TEIL || B.length < TEIL) continue;
          const f = kasten(A) + kasten(B);
          if (!gut || f < gut.f) gut = { f, t, n: k ? [-z, c] : [c, z] };
        }
      }
    }
    if (!gut) return [eins];
    const zwei = [1, -1].map(s => dach({ ...S, M: M.map((v, o) => (s * (((o % m) + 0.5) * gut.n[0] + (floor(o / m) + 0.5) * gut.n[1] - gut.t) < 0 ? v : 0)) }, halb, richtungen)); // prettier-ignore
    return zwei[0].wert + zwei[1].wert > BESSER * eins.wert ? zwei : [eins];
  }
  const daecher = (L, n, { ab = 0.5, halb = 0.6, richtungen = null } = {}) => stuecke(L, n, ab).flatMap(S => einzeln(S, halb, richtungen)); // prettier-ignore

  // how much garden lies round a roof, 0 to 1: the mean of the net’s other map in a band of two metres about it
  function ringsum(I, n, P) {
    const m = GBFORM.mitte(P),
      E = [0, 1].map(i => {
        const [u, v] = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]],
          l = hypot(u, v);
        return [u / l, v / l, l / 2];
      }),
      r = hypot(E[0][2], E[1][2]) + 6;
    let s = 0,
      z = 0;
    for (let j = max(0, floor(m[1] - r)); j < min(n, m[1] + r); j++)
      for (let i = max(0, floor(m[0] - r)); i < min(n, m[0] + r); i++) {
        const d = max(...E.map(([u, v, h]) => abs((i + 0.5 - m[0]) * u + (j + 0.5 - m[1]) * v) - h));
        if (d > 1.5 && d < 6) ((s += I[j * n + i]), z++);
      }
    return z ? s / z : 0;
  }

  // Two huts back to back on the border are one roof from above. Where the border of the garden parts a roof cleanly across, and both parts are large enough for a hut, it is two
  function teile(P, grenze) {
    const an = (i, u, v) => [0, 1].map(k => P[i][k] + (P[i + 1][k] - P[i][k]) * u + (P[(i + 3) % 4][k] - P[i][k]) * v),
      N = 24,
      M = 8;
    let gut = { fehl: 0.12 };
    for (const i of [0, 1]) {
      // strips across it, so much of each lies in the garden …
      const S = Array.from({ length: N }, (_, a) => {
        let s = 0;
        for (let b = 0; b < M; b++) s += GBFORM.drin(grenze, ...an(i, (a + 0.5) / N, (b + 0.5) / M));
        return s / M;
      });
      // … and here that changes from all to nothing, or the other way round
      for (let c = 1; c < N; c++)
        for (const vorn of [0, 1]) {
          const fehl = S.reduce((s, v, a) => s + abs(v - (a < c ? vorn : 1 - vorn)), 0) / N;
          if (fehl < gut.fehl) gut = { fehl, T: [[0, c / N], [c / N, 1]].map(([a, b]) => [an(i, a, 0), an(i, b, 0), an(i, b, 1), an(i, a, 1)]) }; // prettier-ignore
        }
    }
    return gut.T && gut.T.every(t => GBFORM.inhalt(t) > KLEIN / 2) ? gut.T : [P];
  }

  // how light a roof is on the photo (F: of LUFTBILD, P: in metres), and the ground beside each of its sides, half a metre to one and a half off it → { dach, rand: [[light, outwards east, north] …] }
  function licht({ data: { data, width, height }, x0, y0, mProPx: m }, P) {
    const hell = (a, b, c, d, nu, nv) => {
        const Z = [];
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            const [u, v] = [(i + 0.5) / nu, (j + 0.5) / nv],
              [x, y] = [0, 1].map(k => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v),
              q = 4 * (min(height - 1, max(0, floor((y0 - y) / m))) * width + min(width - 1, max(0, floor((x - x0) / m)))); // prettier-ignore
            Z.push(data[q] + data[q + 1] + data[q + 2]);
          }
        return Z.sort((p, q) => p - q)[Z.length >> 1];
      },
      [mx, my] = GBFORM.mitte(P);
    return {
      dach: hell(...P, 8, 8) || 1,
      rand: P.map((a, i) => {
        const [u, v] = [P[(i + 1) % 4][0] - a[0], P[(i + 1) % 4][1] - a[1]],
          l = (hypot(u, v) || 1) * ((a[0] + u / 2 - mx) * v - (a[1] + v / 2 - my) * u < 0 ? -1 : 1),
          an = (t, r) => [a[0] + u * t + (r * v) / l, a[1] + v * t - (r * u) / l];
        return [hell(an(0.08, 0.5), an(0.92, 0.5), an(0.92, 1.5), an(0.08, 1.5), 10, 4), v / l, -u / l];
      }),
    };
  }
  // What is as brown and as square as a roof but lies flat on the ground throws no shadow: a bed, a terrace, dark water. The huts the map is sure of say where the shadows fall, what has none there has to
  // be as sure as they are. R: [{ sicher, licht } …] of one photo
  function mitSchatten(R) {
    const S = R.filter(r => r.sicher >= OHNE),
      [x, y] = [1, 2].map(k => S.reduce((s, { licht: { rand } }) => { const h = max(...rand.map(q => q[0])) || 1; return s + rand.reduce((s, q) => s + (1 - q[0] / h) * q[k], 0); }, 0)); // prettier-ignore
    if (!S.length || hypot(x, y) < EINIG * S.length) return R;
    const dort = ({ dach, rand }) => rand.reduce((p, q) => ((q[1] - p[1]) * x + (q[2] - p[2]) * y > 0 ? q : p))[0] / dach; // prettier-ignore
    return R.filter(r => r.sicher >= OHNE || dort(r.licht) < LICHT);
  }

  // a roof seen from above, in metres (x east, y north) → a house of the packet
  function haus(P, sicher) {
    const l = [0, 1].map(i => hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])),
      m = GBFORM.mitte(P),
      [b, t] = l.map(v => max(1.2, v - 2 * TRAUF)),
      Q = P.map(p => {
        // (along its two sides nearer to the middle, by what the roof stands out)
        const u = [(P[1][0] - P[0][0]) / l[0], (P[1][1] - P[0][1]) / l[0]],
          a = ((p[0] - m[0]) * u[0] + (p[1] - m[1]) * u[1]) * (b / l[0]),
          c = (-(p[0] - m[0]) * u[1] + (p[1] - m[1]) * u[0]) * (t / l[1]);
        return [r2(m[0] + a * u[0] - c * u[1]), r2(m[1] + a * u[1] + c * u[0])];
      }),
      k = b >= t ? 0 : 1,
      az = ((atan2(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]) * 180) / PI + 360) % 180,
      laube = b * t >= 8;
    if ((Q[1][0] - Q[0][0]) * (Q[2][1] - Q[1][1]) < (Q[1][1] - Q[0][1]) * (Q[2][0] - Q[1][0])) Q.reverse();
    return {
      typ: 'haus',
      funktion: laube ? 'laube' : 'schuppen',
      grundriss: Q,
      dach: laube ? 'sattel' : 'pult',
      ...(laube ? SCHREBERHAUS.hoehe(Q) : { traufe: 2.1, first: 2.6 }),
      az: round(az * 10) / 10,
      quelle: 'luftbild',
      // (how often it was right at the drawn huts: every second one the map is 0.65 sure of, nineteen in twenty at 0.85)
      sicher: r2(min(0.95, 0.5 + 2.5 * (sicher - 0.7))),
    };
  }

  // the same house: the middle of one lies in the other
  const gleich = (h, d) => GBFORM.drin(d.grundriss, ...GBFORM.mitte(h.grundriss)) || GBFORM.drin(h.grundriss, ...GBFORM.mitte(d.grundriss)), // prettier-ignore
    inhalt = h => GBFORM.inhalt(h.grundriss),
    geizt = () => !!(typeof navigator === 'object' && navigator.connection && navigator.connection.saveData);
  // the net’s maps (x0, y0 their corner in the north west, z metres a cell) and the photo they were made from → the houses it is sure enough of, the largest first. In small bites: a hundred roofs would
  // hold the page up for a moment
  async function haeuser({ laube, innen, n, z, x0, y0, foto }, richtungen, grenze) {
    const R = [];
    let an = performance.now();
    for (const S of stuecke(laube, n, 0.5)) {
      for (const { P, sicher } of einzeln(S, 0.6, richtungen)) {
        // (a shadow on a street is no hut: of a dozen roofs with so little garden round them not one was right)
        if (ringsum(innen, n, P) <= GARTEN) continue;
        const D = P.map(([u, v]) => [x0 + u * z, y0 - v * z]);
        R.push({ D, sicher, licht: licht(foto, D) });
      }
      if (performance.now() - an > 15) (await new Promise(ok => setTimeout(ok)), (an = performance.now()));
    }
    return mitSchatten(R)
      .flatMap(({ D, sicher }) => (grenze ? teile(D, grenze) : [D]).map(T => haus(T, sicher)))
      .filter(h => h.sicher >= 0.5 && inhalt(h) <= GROSS)
      .sort((p, q) => inhalt(q) - inhalt(p));
  }

  async function hole(
    { ort, grenze },
    { bild = LUFTBILD.bild, netz, holen, wo: bekannt, abbruch, sparsam = geizt() } = {}
  ) {
    try {
      const [mx, my] = GBFORM.mitte(grenze),
        gebiet = bekannt === undefined ? SCHREBERANLAGE.wo({ ort, grenze }, { holen }) : bekannt,
        F = await bild({ ort, kasten: [mx - FOTO, my - FOTO, mx + FOTO, my + FOTO], mProPx: MPX });
      if (!F) return null;
      const { data, width, height } = F.data,
        m = F.mProPx,
        a = await SCHREBERBILD.karten(data, width, height, m, [(mx - F.x0) / m, (F.y0 - my) / m], { netz }),
        [x, y] = [F.x0 + a.x * m, F.y0 - a.y * m];
      if (!a.laube) return null;
      // huts stand parallel to a side of their garden, its longest ones say how (nine of ten that people have drawn do so within two degrees)
      const seiten = grenze.map((p, i) => [grenze[(i + 1) % grenze.length][0] - p[0], grenze[(i + 1) % grenze.length][1] - p[1]]).filter(s => hypot(...s) > 6).sort((p, q) => hypot(...q) - hypot(...p)), // prettier-ignore
        K = { ...a, z: (2 * WEITE) / a.n, x0: x - WEITE, y0: y + WEITE, foto: F },
        H = await haeuser(K, seiten.slice(0, 5).map(([u, v]) => atan2(-v, u)), grenze), // prettier-ignore
        wo = await gebiet,
        hier = h => GBFORM.drin(grenze, ...GBFORM.mitte(h.grundriss)),
        r = {
          eigene: H.filter(hier),
          andere: H.filter(h => !hier(h) && steht(h, wo)),
          rand: SCHREBERTOR.rand(grenze, K),
          quelle: { ...F.quelle, was: 'Lauben, abgelesen vom Luftbild' },
          wo,
        };
      r.fern = wo && !sparsam ? weiter({ ort, grenze }, r, { bild, netz, abbruch }) : Promise.resolve();
      return r;
    } catch (e) {
      return null; // (a garden opens without them as well)
    }
  }
  // a neighbour’s: in the colony, and no crumb (of those two in three are a bed or a shadow, and nobody is asked about them)
  const steht = (h, wo) => h.funktion === 'laube' && (!wo || wo(...GBFORM.mitte(h.grundriss)));
  async function weiter(paket, r, o) {
    try {
      const K = await SCHREBERANLAGE.karten(paket, { ...o, wo: r.wo });
      if (!K) return;
      const da = [...r.eigene, ...r.andere];
      r.andere.push(...(await haeuser(K)).filter(h => steht(h, r.wo) && !da.some(d => gleich(h, d))));
    } catch (e) {} // (the near ones stand there)
  }

  // the finder of step 3 (called with the photo and what is known, gives a list) with the garden's own huts beside its finds
  function samt(huetten, sucht, geduld = 8) {
    return async (bild, o) => {
      const r = await Promise.race([huetten, new Promise(ok => setTimeout(ok, geduld * 1000, null))]);
      if (!r) return sucht(bild, o);
      const L = await sucht(bild, { ...o, haeuser: [...(o.haeuser || []), ...r.eigene, ...r.andere] });
      L.push(...r.eigene);
      return L;
    };
  }

  function trageEin(paket, r) {
    if (!r) return paket;
    paket = SCHREBERANLAGE.huetten(paket, r.wo);
    const U = paket.umgebung || { radius: WEITE },
      da = [...(paket.bestand || []).filter(d => d.typ === 'haus'), ...(U.haeuser || [])].filter(h => h.grundriss),
      neue = r.andere.filter(h => !da.some(d => gleich(h, d)));
    if (neue.length)
      paket = {
        ...paket,
        umgebung: { ...U, haeuser: [...(U.haeuser || []), ...neue] },
        quellen: [...(paket.quellen || []).filter(q => q.was !== r.quelle.was), r.quelle],
      };
    return SCHREBERTOR.trageEin(paket, r.rand);
  }
  return { hole, samt, trageEin, daecher, licht, mitSchatten };
})();

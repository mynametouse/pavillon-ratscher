// ===================== planer: from which side one looks at the garden from above (seiteVonOben, pure) =====================
// The picture from above came from the west-south-west, whatever stood there: behind a row house or a neighbour's roof half of the garden was gone, and a long garden ran out of
// the picture at its near end. Here every tenth degree is looked through and the side is taken that shows the most: ground no house stands before (a crown counts for a third),
// seen as steeply as possible – on a slope that is from its foot –, a garden that fills the picture, the house over a corner rather than flat from the front, the light and the
// map's „north is up“ behind one. The usual side stays where another one gains next to nothing.
//   punkteVon(paket) → [[x, y, z] …]     what has to be in the picture: the border on the ground, the property's own houses up to the ridge (how it gets there: gg/gg_im_bild.js)
//   seiteVonOben(paket, bild?) → heading (0 north, 90 east) from the garden to where the camera stands        .werte(paket, bild) → [{ az, r, sicht, wert } …]
import { GRUND } from '../grund_schema.js';
import { GGIMBILD } from '../../gg/gg_im_bild.js';
const RAD = Math.PI / 180,
  USUAL = 250, // gg/gg_ansicht_rein.js AZ_GANZ
  // the picture, what covers it, how steeply one looks down (gg/gg_ansicht_rein.js EL_GANZ) – and how much it counts that the garden is large in it: on a small screen more
  LAPTOP = { W: 1280, H: 631, rand: { l: 312, r: 0, t: 72, b: 60 }, el: 38, gross: 0.25 };
const mitte = (F, k) => F.reduce((s, q) => s + q[k], 0) / F.length,
  inPoly = (F, x, y) => {
    let j = false;
    for (let i = 0, k = F.length - 1; i < F.length; k = i++)
      if (F[i][1] > y !== F[k][1] > y && x < ((F[k][0] - F[i][0]) * (y - F[i][1])) / (F[k][1] - F[i][1]) + F[i][0]) j = !j; // prettier-ignore
    return j;
  };

export function punkteVon(p) {
  const boden = GRUND.hoehe(p);
  return [
    ...p.grenze.map(q => [q[0], q[1], boden(q[0], q[1])]),
    ...p.bestand
      .filter(d => d.typ === 'haus' && inPoly(p.grenze, mitte(d.grundriss, 0), mitte(d.grundriss, 1)))
      .flatMap(d => {
        const m = [mitte(d.grundriss, 0), mitte(d.grundriss, 1)],
          z = boden(m[0], m[1]);
        return [...d.grundriss.map(q => [q[0], q[1], z + (d.traufe || 3)]), [...m, z + (d.first || d.traufe || 3)]];
      }),
  ];
}

// where the way a → b meets the outline first: 0 … 1 of the way, 2: not at all
function trifft(F, a, b) {
  let t = 2;
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  for (let i = 0, k = F.length - 1; i < F.length; k = i++) {
    const ex = F[k][0] - F[i][0],
      ey = F[k][1] - F[i][1],
      n = dx * ey - dy * ex;
    if (Math.abs(n) < 1e-9) continue;
    const u = ((F[i][0] - a[0]) * ey - (F[i][1] - a[1]) * ex) / n,
      v = ((F[i][0] - a[0]) * dy - (F[i][1] - a[1]) * dx) / n;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1 && u < t) t = u;
  }
  return t;
}
// the heading of the longest wall of the largest house, else of the longest side of the garden
function achse(p) {
  const H = p.bestand
      .filter(d => d.typ === 'haus')
      .sort((a, b) => Math.abs(GRUND.inhalt(b.grundriss)) - Math.abs(GRUND.inhalt(a.grundriss))),
    F = H[0] ? H[0].grundriss : p.grenze;
  let l = 0,
    az = 0;
  F.forEach((a, i) => {
    const b = F[(i + 1) % F.length],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d > l) ((l = d), (az = Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD));
  });
  return az;
}
function werte(p, bild) {
  const M = { ...LAPTOP, ...bild },
    G = p.grenze,
    boden = GRUND.hoehe(p),
    [x0, x1, y0, y1] = [0, 1].flatMap(k => [Math.min(...G.map(q => q[k])), Math.max(...G.map(q => q[k]))]),
    m = [(x0 + x1) / 2, (y0 + y1) / 2],
    U = p.umgebung || {},
    weit = Math.hypot(x1 - x0, y1 - y0) / 2 + 60,
    nah = (x, y) => Math.hypot(x - m[0], y - m[1]) < weit,
    // a house: its outline up to halfway between eaves and ridge
    H = [...p.bestand.filter(d => d.typ === 'haus'), ...(U.haeuser || [])].flatMap(d => {
      const F = d.grundriss;
      if (!F || F.length < 3) return [];
      const [x, y] = [mitte(F, 0), mitte(F, 1)],
        hoch = d.first || d.traufe || 6;
      return nah(x, y) ? [{ F, oben: boden(x, y) + (hoch + (d.traufe || hoch)) / 2 }] : [];
    }),
    B = [
      ...p.bestand.filter(d => d.typ === 'baum').map(d => [d.x, d.y, d.krone, d.hoehe || d.krone]),
      ...(U.baeume || []),
    ]
      .filter(b => nah(b[0], b[1]) && b[3] > 3)
      .map(([x, y, krone, hoehe]) => ({ x, y, r: krone / 2, z: boden(x, y) + 0.62 * hoehe, rz: 0.38 * hoehe })),
    s = Math.max(1, Math.sqrt(((x1 - x0) * (y1 - y0)) / 260)),
    P = [];
  for (let x = x0 + s / 2; x < x1; x += s)
    for (let y = y0 + s / 2; y < y1; y += s) {
      if (!inPoly(G, x, y) || H.some(o => inPoly(o.F, x, y))) continue;
      // (which way the ground leans there)
      const n = [boden(x - 1, y) - boden(x + 1, y), boden(x, y - 1) - boden(x, y + 1), 2],
        l = Math.hypot(...n);
      P.push({ x, y, z: boden(x, y) + 0.3, n: n.map(v => v / l) });
    }
  if (!P.length) return [];
  const quer = achse(p),
    e = M.el * RAD,
    z = boden(m[0], m[1]) + 1,
    Q = punkteVon(p),
    L = [];
  for (let az = 0; az < 360; az += 10) L.push({ az, ...GGIMBILD.rahme(Q, { ...M, az, z }) });
  const kurz = Math.min(...L.map(q => q.r));
  for (const q of L) {
    const K = [q.x + q.r * Math.sin(q.az * RAD) * Math.cos(e), q.y + q.r * Math.cos(q.az * RAD) * Math.cos(e), z + q.r * Math.sin(e)]; // prettier-ignore
    let sicht = 0;
    for (const a of P) {
      const v = [K[0] - a.x, K[1] - a.y, K[2] - a.z],
        l = Math.hypot(...v),
        steil = Math.max(0, (v[0] * a.n[0] + v[1] * a.n[1] + v[2] * a.n[2]) / l),
        zu = o => {
          const t = trifft(o.F, [a.x, a.y], K);
          return t < 1 && a.z + t * v[2] < o.oben;
        };
      if (!steil || H.some(zu)) continue;
      const krone = B.some(b => {
        // the way to the camera goes through the crown (an ellipsoid)
        const o = [(a.x - b.x) / b.r, (a.y - b.y) / b.r, (a.z - b.z) / b.rz],
          d = [v[0] / b.r, v[1] / b.r, v[2] / b.rz],
          dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2,
          t = Math.max(0, Math.min(1, -(o[0] * d[0] + o[1] * d[1] + o[2] * d[2]) / dd));
        return (o[0] + t * d[0]) ** 2 + (o[1] + t * d[1]) ** 2 + (o[2] + t * d[2]) ** 2 < 1;
      });
      sicht += (steil / Math.sin(e)) * (krone ? 0.67 : 1);
    }
    q.sicht = sicht / P.length;
    q.wert = q.sicht + M.gross * (kurz / q.r) + 0.1 * Math.cos((q.az - 215) * RAD) + 0.1 * Math.abs(Math.sin(2 * (q.az - quer) * RAD)); // prettier-ignore
  }
  return L;
}
export function seiteVonOben(p, bild) {
  const L = werte(p, bild);
  if (!L.length) return USUAL;
  const best = L.reduce((a, b) => (b.wert > a.wert + 1e-9 ? b : a));
  return best.wert < L.find(q => q.az === USUAL).wert + 0.04 ? USUAL : best.az;
}
seiteVonOben.werte = werte;

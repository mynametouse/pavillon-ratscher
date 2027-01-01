// ===================== planer: a property and what lies round it, as a map draws it (LAGEPLAN, pure) =====================
// The printed sheet „Das Grundstück“ shows the land as it is today. What that takes stands in the packet; here it becomes plain shapes in metres, x to the east, y to the north,
// without a word on how they are drawn (gg/gg_papier_grund.js does that for every garden).
//   LAGEPLAN.aus(paket, tree, hedge, wall → its words) → { haeuser: [{ P, eigen, name, farbe, D: [[[x, y] …], how bright 0 … 1] }], wege: [{ L, b } | { P }], wasser: [{ L, b, art } | { P, art }],
//                           flaechen: [{ art, P, eigen }], linien: [{ typ, L, b, eigen, wort }], baeume: [{ x, y, r, h, eigen, busch, wort }], tueren: [{ x, y, n: out of the wall }], hoehen: [{ z, haupt, zu, P }], ueberNN }
//       farbe: the roof as the aerial photo shows it or as somebody has said, else what such a roof mostly is        D: the planes of the roof in the light from the north-west,
//       the light every map is drawn in
import { GRUND } from '../grund_schema.js';
import { FORMENLINIEN } from '../formen/formen_linien.js';
export const LAGEPLAN = (() => {
  const { max, min, hypot, round } = Math,
    NAME = { wohnhaus: 'Haus', haus: 'Haus', garage: 'Garage', carport: 'Carport', schuppen: 'Schuppen', scheune: 'Scheune', stall: 'Stall', gewaechshaus: 'Gewächshaus', gartenhaus: 'Gartenhaus', laube: 'Laube' }, // prettier-ignore
    paar = q => [q[0], q[1]],
    kasten = P => [min(...P.map(p => p[0])), max(...P.map(p => p[0])), min(...P.map(p => p[1])), max(...P.map(p => p[1]))]; // prettier-ignore
  // from the north-west and from above
  const SONNE = [-0.52, 0.6, 0.61];
  // how bright a plane [[x, y, z] …] lies in that light
  function licht(F) {
    let [nx, ny, nz] = [0, 0, 0];
    F.forEach((a, i) => {
      const b = F[(i + 1) % F.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    });
    if (nz < 0) [nx, ny, nz] = [-nx, -ny, -nz];
    const l = hypot(nx, ny, nz) || 1;
    return max(0, min(1, (nx * SONNE[0] + ny * SONNE[1] + nz * SONNE[2]) / l));
  }
  // the side of the outline where the line through m along u has its left (s 1) or right (s -1)
  function halb(P, m, u, s) {
    const wo = p => s * (u[0] * (p[1] - m[1]) - u[1] * (p[0] - m[0])),
      Q = [];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        [da, db] = [wo(a), wo(b)];
      if (da >= 0) Q.push(a);
      if (da >= 0 !== db >= 0)
        Q.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)]);
    });
    return Q;
  }
  // a roof of which only its kind is known: two planes from the ridge down, with a hip four
  function dach(d) {
    if (!/^(sattel|walm|krueppelwalm|zelt|mansard)$/.test(d.dach || '')) return [];
    const P = d.grundriss.map(paar);
    let u = Number.isFinite(d.az) ? [Math.sin((d.az * Math.PI) / 180), Math.cos((d.az * Math.PI) / 180)] : null;
    if (!u) {
      const [a, b] = P.map((a, i) => [a, P[(i + 1) % P.length]]).sort((p, q) => hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]))[0], // prettier-ignore
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    }
    // the box round it, along the ridge (s) and across (t)
    const n = [-u[1], u[0]],
      S = P.map(p => p[0] * u[0] + p[1] * u[1]),
      T = P.map(p => p[0] * n[0] + p[1] * n[1]),
      [s0, s1, t0, t1] = [min(...S), max(...S), min(...T), max(...T)],
      tm = (t0 + t1) / 2,
      steil = max(0.35, min(1.4, ((d.first || 0) - (d.traufe || 0)) / ((t1 - t0) / 2) || 0.8)),
      ort = (s, t) => [s * u[0] + t * n[0], s * u[1] + t * n[1]],
      hell = (x, y) => max(0, min(1, (x * steil * SONNE[0] + y * steil * SONNE[1] + SONNE[2]) / hypot(steil, 1))),
      [links, rechts] = [halb(P, ort(s0, tm), u, 1), halb(P, ort(s0, tm), u, -1)].map((Q, i) => [Q, hell(...(i ? [-n[0], -n[1]] : n))]); // prettier-ignore
    if (d.dach === 'sattel' || d.dach === 'krueppelwalm' || P.length > 5) return [links, rechts].filter(q => q[0].length > 2); // prettier-ignore
    const k = min((s1 - s0) / 2, (t1 - t0) / 2);
    return [links, rechts, [[ort(s0, t0), ort(s0, t1), ort(s0 + k, tm)], hell(-u[0], -u[1])], [[ort(s1, t0), ort(s1, t1), ort(s1 - k, tm)], hell(...u)]]; // prettier-ignore
  }
  const haus = (d, eigen) => ({
    P: d.grundriss.map(paar),
    eigen,
    name: eigen ? d.name || NAME[String(d.funktion || 'haus').toLowerCase()] || '' : '',
    farbe: ((d.aussehen || {}).dach || {}).farbe || d.dachfarbe || (/^(flach|unbekannt)?$/.test(d.dach || '') ? '#a7a8a1' : '#a9644c'), // prettier-ignore
    D: d.flaechen ? d.flaechen.map(F => [F.map(paar), licht(F)]) : dach(d),
  });
  // the doors with the way they look out of their wall
  const tueren = d => {
    const P = d.grundriss,
      dreh = GRUND.inhalt(P) > 0 ? 1 : -1;
    return (d.tueren || [])
      .filter(t => !t.weg)
      .map(t => {
        let b = null;
        P.forEach((p, i) => {
          const q = P[(i + 1) % P.length],
            [u, v] = [q[0] - p[0], q[1] - p[1]],
            l = hypot(u, v) || 1e-9,
            s = max(0, min(1, ((t.x - p[0]) * u + (t.y - p[1]) * v) / (l * l))),
            f = hypot(p[0] + s * u - t.x, p[1] + s * v - t.y);
          if (!b || f < b.f - 1e-6) b = { f, x: p[0] + s * u, y: p[1] + s * v, n: [(dreh * v) / l, (-dreh * u) / l] };
        });
        return { x: b.x, y: b.y, n: b.n };
      });
  };
  const band = (d, eigen) => (d.linie ? { L: d.linie.map(paar), b: d.breite || 1, eigen } : { P: d.umriss.map(paar), eigen }); // prettier-ignore
  // the heights come in whole centimetres: on land that hardly falls their lines are stairs. Each point becomes the mean of its neighbours, n on either side
  function ruhig(P, zu, n) {
    const Q = zu ? P.slice(0, -1) : P,
      m = Q.length;
    if (m < 5) return P;
    const L = Q.map((q, i) => {
      const k = zu ? n : min(n, i, m - 1 - i),
        s = [0, 0];
      for (let j = -k; j <= k; j++) [0, 1].forEach(a => (s[a] += Q[(i + j + m) % m][a] / (2 * k + 1)));
      return s;
    });
    return zu ? [...L, L[0]] : L;
  }
  const STUFEN = [0.25, 0.5, 1, 2, 5]; // metres between two lines
  // the contour lines of the land as it was found, ten at most; on nearly level ground none
  function hoehen(p) {
    if (!p.gelaende) return [];
    const h = GRUND.hoehe(p),
      z = p.grenze.map(q => h(...q)),
      relief = max(...z) - min(...z),
      [x0, x1, y0, y1] = kasten(p.grenze),
      rand = max(8, 0.2 * max(x1 - x0, y1 - y0));
    if (relief < 0.8) return [];
    const nn = (p.ort && +p.ort.hoehe) || 0,
      schritt = max(0.5, max(x1 - x0, y1 - y0) / 180);
    return FORMENLINIEN.hoehenlinien((x, y) => h(x, y) + nn, [x0 - rand, x1 + rand, y0 - rand, y1 + rand], {
      schritt,
      stufe: STUFEN.find(s => relief / s <= 10) || 10,
    }).map(l => ({ z: l.z, haupt: !!l.haupt, zu: !!l.zu, P: ruhig(l.P, l.zu, round(2.5 / schritt)) }));
  }
  function aus(p, wort = () => '') {
    const U = p.umgebung || {},
      B = p.bestand || [],
      mit = (typ, L) => [...(L || []).map(d => [d, false]), ...B.filter(d => d.typ === typ).map(d => [d, true])];
    return {
      haeuser: mit('haus', U.haeuser).map(([d, e]) => haus(d, e)),
      wege: mit('weg', U.wege).map(([d, e]) => band(d, e)),
      wasser: mit('wasser', U.wasser).map(([d, e]) => ({ ...band(d, e), art: d.art || '' })),
      flaechen: mit('flaeche', U.flaechen).map(([d, e]) => ({ art: d.art || '', P: d.umriss.map(paar), eigen: e })),
      linien: [...(U.linien || []).map(d => [d, false]), ...B.filter(d => /^(hecke|zaun|mauer)$/.test(d.typ) && d.linie).map(d => [d, true])].map(([d, e]) => ({ typ: d.typ, L: d.linie.map(paar), b: d.breite || { mauer: 0.3, hecke: 0.8, zaun: 0.1 }[d.typ] || 0.3, eigen: e, ...(e && { wort: wort(d) }) })), // prettier-ignore
      baeume: [
        ...(U.baeume || []).map(([x, y, krone, h]) => ({ x, y, r: krone / 2, h: h || 0, eigen: false })),
        ...B.filter(d => d.typ === 'baum' || d.typ === 'strauch').map(d => ({ x: d.x, y: d.y, r: d.krone / 2, h: d.hoehe || 0, eigen: true, busch: d.typ === 'strauch', wort: wort(d) })), // prettier-ignore
      ],
      tueren: B.filter(d => d.typ === 'haus').flatMap(tueren),
      hoehen: hoehen(p),
      ueberNN: !!(p.ort && +p.ort.hoehe),
    };
  }
  return { aus, licht };
})();

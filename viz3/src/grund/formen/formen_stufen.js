// ===================== planer: the steps in a way as bodies (FORMENSTUFEN, pure) =====================
// Where a way climbs too steeply to be walked (formen_weg.js), a block of natural stone or concrete lies at every riser, or a beam of oak with gravel behind it. Treads that are
// longer than one stride are the way itself; there only their front edge is stone. Low walls beside the steps are those of formen_mauer.js, the handrail and what keeps one from
// falling off a high wall that of formen_gelaender.js.
//   FORMENSTUFEN.ARTEN              kind → { name, text }
//   FORMENSTUFEN.baue(K, o, B)      o: { f, art, mauer, erd: { laeufe: [[a, b, n, z, u, f] …], frei: [[x, y, w, n, l, z, u] …], mauer } } in the thing's own frame, heights from its
//                                   own level (formen_typen.js miss)
//   FORMENSTUFEN.stufen(erd, ort)   its steps: those along the way, then those that stand free before a wall. Each with ort, the line it lies on, and lauf, its flight
import { GBFORM } from '../../gbau/gb_form.js';
import { GBGEL } from '../../gbau/gb_gelaende.js';
import { GBLINIE } from '../../gbau/gb_linie.js';
import { FORMENGELAENDER } from './formen_gelaender.js';
import { FORMENMAUER } from './formen_mauer.js';
import { FORMENREIN } from './formen_rein.js';
import { FORMENWEG } from './formen_weg.js';
export const FORMENSTUFEN = (() => {
  const { min, max, abs, ceil, round, atan2, cos, sin, PI } = Math,
    rnd = GBGEL.rnd,
    UEBER = 0.02, // so much wider than the way on each side
    AUFLAGE = 0.05, // so far a block lies under the next one
    FUSS = 0.08, // so deep it goes into the ground
    BALKEN = 0.16; // the beam's depth
  const ARTEN = {
    stein: { name: 'Naturstein', text: 'Blockstufen aus Sandstein, passend zur Trockenmauer' },
    beton: { name: 'Beton', text: 'Blockstufen aus Beton, glatt und günstiger' },
    holz: { name: 'Holz und Kies', text: 'Eichenbalken, dahinter Kies: natürlich, am günstigsten' },
  };
  // the steps of the flights as they are kept in the thing
  const stufen = (e, ort) => [
    ...(e.laeufe || [])
      .flatMap(([a, b, n, z, u, f], i) => FORMENWEG.stufen({ a, b, n, z, u, f }).map(q => ({ ...q, ort, lauf: i })))
      .sort((p, q) => p.s - q.s),
    ...(e.frei || []).flatMap(([x, y, w, n, l, z, u], i) => {
      const [c, s] = [cos((w * PI) / 180), sin((w * PI) / 180)];
      return FORMENWEG.stufen({ a: 0, b: n * l, n, z, u, f: 0 }).map(q =>
        Object.assign(q, { ort: t => ({ x: x + c * t, y: y + s * t, u: [c, s] }), lauf: 'f' + i, frei: true })
      );
    }),
  ];
  // the four corners of a piece of the way from s0 to s1, v0 to v1 across it, counter-clockwise from above
  const ecken = (quer, s0, s1, v0, v1) => {
    const P = [quer(s0, v0), quer(s1, v0), quer(s1, v1), quer(s0, v1)];
    let m = 0;
    P.forEach((a, i) => {
      const b = P[(i + 1) % 4];
      m += a[0] * b[1] - a[1] * b[0];
    });
    return m < 0 ? P.reverse() : P;
  };
  // the same outline drawn in by d on all sides
  const ein = (P, d) =>
    P.map((p, i) => {
      const [a, b] = [P[(i + 3) % 4], P[(i + 1) % 4]],
        e = (q, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1) => [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
        [u, v] = [e(a), e(b)];
      return [p[0] + (u[0] + v[0]) * d, p[1] + (u[1] + v[1]) * d];
    });

  // ---------------- a block of sandstone, its edges broken by hand ----------------
  // (gb_linie_mauer.js tilts the face of each stone a little by its number, up to 5 cm a metre: right in a wall, not for a tread. Of the next numbers one that lies level)
  const eben = k => {
    while (abs(2 * GBFORM.rnd(k, 121) - 1) > 0.12 || abs(2 * GBFORM.rnd(k, 122) - 1) > 0.3) k += 0.61;
    return k;
  };
  function stein(N, P, oben, unten, k0) {
    const k = eben(k0);
    GBLINIE.stein(N, P, (x, y, d) => [x, y, oben + d], {
      k,
      d0: unten - oben,
      d1: 0,
      r: 0.012,
      w: 0.004,
      rau: 0.004,
      fein: 0.17,
      mitte: true,
      seite: [0.9, 0.62],
      ton: FORMENMAUER.ton(k),
    });
  }
  // ---------------- a block of concrete ----------------
  function beton(N, P, oben, unten, k) {
    const c = FORMENMAUER.BETON.map(v => v * (0.98 + 0.06 * rnd(k, 7))), // (of the concrete of the walls)
      ring = (Q, z) => Q.map(q => [q[0], q[1], z]),
      L = [0];
    for (let i = 0; i < 4; i++) L.push(L[i] + Math.hypot(P[(i + 1) % 4][0] - P[i][0], P[(i + 1) % 4][1] - P[i][1]));
    GBLINIE.loft(N, [ring(P, unten), ring(P, oben - 0.008), ring(ein(P, 0.008), oben)], {
      uv: (i, j) => [L[j], i ? oben - unten : 0],
      farbe: i => c.map(v => v * (i ? 1 : 0.8)),
      zu: [false, true],
      stirn: c,
    });
  }
  // ---------------- a beam of oak, a plank on either side, gravel between them ----------------
  function holz(NH, NK, quer, q, s1, unten, [v0, v1], k, drunter) {
    const mitte = q.s - q.dir * (BALKEN / 2),
      h = q.oben - unten,
      ton = GBLINIE.ton(k, 'grau'),
      p = (s, v, z) => [...quer(s, v), z],
      hinten = q.s - q.dir * BALKEN;
    GBLINIE.riegel(NH, p(mitte, v0, q.oben - h / 2), p(mitte, v1, q.oben - h / 2), k, { b: BALKEN, h, ton });
    if (abs(s1 - hinten) < 0.03) return;
    for (const v of [v0 + 0.02, v1 - 0.02]) {
      GBLINIE.riegel(NH, p(hinten, v, q.oben - 0.11), p(s1, v, q.oben - 0.11), k + 3 + v, { b: 0.04, h: 0.2, ton });
      // (where it stands free: planks down to the ground)
      drunter.forEach((c, i) => {
        const [o, t] = [min(c.oben, q.oben - 0.215), c.unten - (i === drunter.length - 1 ? FUSS : 0)];
        GBLINIE.riegel(NH, p(q.s, v, (o + t) / 2), p(s1, v, (o + t) / 2), k + 5 + i + v, {
          b: 0.04,
          h: o - t - 0.004,
          ton,
        });
      });
    }
    // (under boards that lie high the gravel stays low)
    const E = ecken(quer, hinten, s1, v0 + 0.04, v1 - 0.04).map(e => [...e, q.oben - max(0, q.hub - 0.045) - 0.012]);
    FORMENMAUER.blatt(
      NK,
      E,
      [1, 1, 1],
      E.map(e => [e[0], e[1]])
    );
  }

  // ---------------- all steps of a way ----------------
  function baue(K, o, B = {}) {
    const e = o.erd,
      f = GBFORM.ok(o.f, 'linie');
    if (!e || !f) return B;
    const art = ARTEN[o.art] ? o.art : 'stein',
      // (the cover of the way lies a little over the ground: the stones reach up to it, formen_rein.js folge)
      hub = max(0, min(0.12, +(o.fuer && o.fuer.d) || 0)),
      S = stufen(e, FORMENWEG.ort(GBFORM.kurve(f.p, false, 0.25))),
      b = f.b + 2 * UEBER,
      // where a wall stands beside a step its stone reaches that wall
      wand = f.b / 2 + FORMENREIN.LUFT,
      anWand = ([x, y]) =>
        (e.mauer || []).some(M =>
          M.p.some((c, i) => {
            if (!i) return false;
            const a = M.p[i - 1],
              [dx, dy] = [c[0] - a[0], c[1] - a[1]],
              t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
            return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < 0.08;
          })
        ),
      [N, NK] = [GBLINIE.netz(), GBLINIE.netz()],
      neben = art === 'holz' ? 1 : max(1, ceil(b / 1.3 - 1e-6)); // blocks beside each other
    S.forEach((q, i) => {
      const quer = (s, v) => {
          const { x, y, u } = q.ort(s);
          return [x - u[1] * v, y + u[0] * v];
        },
        kurz = q.lang - q.tief < 1e-6, // the whole tread is stone
        mitte = q.s - (q.dir * q.tief) / 2,
        oben = q.oben + hub,
        [v0, v1] = [-1, 1].map(v => v * (!q.frei && anWand(quer(mitte, v * wand)) ? wand + 0.01 : b / 2)),
        drueber = S.some(p => p !== q && p.lauf === q.lauf && abs(p.s - (q.s - q.dir * q.lang)) < 0.02),
        // where it stands free: the courses it lies on, each one the next step of its flight carried on to the wall
        drunter = q.frei ? S.filter(p => p.lauf === q.lauf && p.s > q.s + 1e-6) : [],
        s1 = q.s - q.dir * (q.tief + (kurz && drueber && !q.frei ? AUFLAGE : 0)),
        unten = q.unten - (drunter.length ? 0 : FUSS),
        k = 11 + i * 7.3;
      if (art === 'holz')
        holz(N, NK, quer, { ...q, oben, hub }, s1, unten - (drunter.length ? FUSS : 0), [v0, v1], k, drunter);
      else
        for (const [c, p] of [q, ...drunter].entries())
          for (let j = 0; j < neben; j++) {
            // (their joints lie beside those of the course below)
            const teil = t =>
                v0 + (v1 - v0) * max(0, min(1, (t + (t && t < neben ? ((i + c) % 2 ? 0.16 : -0.16) : 0)) / neben)),
              fuge = neben > 1 ? 0.004 : 0,
              P = ecken(quer, s1, q.s, teil(j) + (j ? fuge : 0), teil(j + 1) - (j < neben - 1 ? fuge : 0));
            (art === 'beton' ? beton : stein)(N, P, c ? p.oben : oben, c ? p.unten - (c === drunter.length ? FUSS : 0) : unten, k + j * 2.9 + c * 1.7); // prettier-ignore
          }
      const m = q.ort(mitte);
      K.W.push([-q.tief / 2, q.tief / 2, v0, v1, oben, { x: m.x, y: m.y, w: (atan2(m.u[1], m.u[0]) * 180) / PI }]);
    });
    GBLINIE.teil(K, { stein: 'ln_stein', beton: 'ln_beton', holz: 'ln_holz' }[art], N, { ph: 2, bt: 'Stufe' });
    GBLINIE.teil(K, 'gel_kies', NK, { ph: 2, bt: 'Auftritt' });
    if (S.length) einkauf(K, art, S, b);
    let frei = [];
    if (e.mauer && e.mauer.length) {
      FORMENMAUER.baue(K, o, e.mauer, B, true);
      // (where the wall beside them is higher than a metre there is a railing, handrail or not; it stands on the wall, so the steps keep their width)
      frei = FORMENGELAENDER.wand(K, { gel: o.gel === 'holz' ? 'holz' : 'stahl', erd: e }, e.mauer, FORMENMAUER.ARTEN[o.mauer]?.dick || FORMENMAUER.ARTEN.trocken.dick, B, -0.07); // prettier-ignore
    }
    if (o.gel && o.gel !== 'aus') FORMENGELAENDER.hand(K, o, S.map(q => ({ ...q, oben: q.oben + hub })), b, frei, B); // prettier-ignore
    return Object.assign(B, { stufen: { art, n: S.length, hoch: max(0, ...S.map(q => q.oben - q.unten)) } });
  }
  function einkauf(K, art, S, b) {
    const n = S.length,
      r = v => round(v * 100) / 100,
      tief = ceil((max(...S.map(q => q.tief)) + AUFLAGE) * 20 - 1e-6) * 5,
      fl = (was, menge, e) => K.fl('Garten', was, menge, e),
      // what carries the steps that stand free, from the ground up to each of them: its side in m²
      seite = S.filter(q => q.frei).reduce((s, q) => s + q.lang * S.reduce((h, p) => h + (p.lauf === q.lauf && p.s > q.s + 1e-6 ? p.oben - p.unten : 0), 0), 0); // prettier-ignore
    fl('Schotter 0/32 unter den Stufen (20 cm)', r(n * b * 0.4 * 0.2), 'm³');
    if (art === 'stein') {
      fl(`Blockstufen Naturstein, 40 cm lang, ${tief} cm tief`, n * max(1, round(b / 0.4)), 'Stück');
      if (seite)
        fl('Mauersteine Naturstein, bruchrau, 10 bis 40 cm', r(seite * b * GBGEL.MASS.HOHL * GBGEL.MASS.DICHTE), 't');
    } else if (art === 'beton') {
      fl(`Blockstufen Beton, ${tief} cm tief`, r(n * (b - 2 * UEBER)), 'm');
      if (seite) fl('Beton unter den Stufen', r(seite * b), 'm³');
    } else {
      fl('Eichenbalken 16 × 20 cm für Stufen', r(n * b), 'm');
      fl('Eichenbohlen 4 × 20 cm als Wangen', r(2 * S.reduce((s, q) => s + max(0, q.tief - BALKEN), 0) + (2 * seite) / 0.2), 'm'); // prettier-ignore
      fl('Wegekies für die Auftritte (6 cm)', r(S.reduce((s, q) => s + (q.tief - BALKEN) * b, 0) * 0.06), 'm³');
      if (seite) fl('Schotter 0/32 hinter den Wangen', r(seite * b), 'm³');
    }
  }
  return { ARTEN, baue, stufen };
})();

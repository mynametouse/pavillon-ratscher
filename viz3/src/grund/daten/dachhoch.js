// ===================== planer: which roof do the measured heights show? (DACHHOCH, pure) =====================
// Five states measure from the air how high everything stands above the ground, and give it away (karte/oberflaeche.js). A house the official model does not have yet stands there all the
// same. For each form of roof the eaves and the slope are looked for that lie closest to the cells inside the outline; how far these lie beside it, and how much it rises, tells how likely
// it is. What stands out, a chimney or a tree over one corner, counts little. Where a lower part stands beside a higher one (anbau.js) the form is that of the higher part. How good it is:
// docs/planer/daecher.md, „Gemessene Höhen“
//   DACHHOCH.mach(R, boden) → misst(house) → { flach, laengs, quer, walm, pult, mass?, teile?, neben, mittel, hang } or null: not measured there, higher than the scale reaches, or nothing stands
//       there (yet)       R: OBERFLAECHE.hole's answer or null; boden(x, y): the ground of the packet, if it has one
//       flach … pult: shares that make 1, as the photo's (dachlicht.js). mass: { flach: [eaves, top], laengs …, pult: [eaves, top, az] } in metres above the ground in the middle of the
//       house, for the forms that are not far off; a pent roof has its eaves to the right of az (haeuser.js). teile: { haupt: the outline of the higher part, neben: [{ P: an outline beside
//       it, z: how high its flat roof is } …] }, and then mass is that of the higher part. neben: how far the cells lie beside the nearest form on average; from half a
//       metre on it is a roof of several parts, or leaves. mittel: how high they are on average. hang: so much lower is the lowest ground along the walls, where the official model counts from
//   DACHHOCH.mach(R, boden, { klein: true }) → the same for a shed or a garage (kleindach.js), where the cells are few: nearly all of them count. formen: of each form, in the order above, how
//       far the cells lie beside it (rest), how much it climbs (auf) and how steeply (steil)
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { ANBAU } from './anbau.js';
import { PASSEND } from './passend.js';
export const DACHHOCH = (() => {
  const { abs, min, max, sin, cos, sqrt, round, floor, ceil, exp, log, PI } = Math,
    ARTEN = ['flach', 'laengs', 'quer', 'walm', 'pult'],
    RAND = 0.45, // metres: a cell nearer to the wall holds some of the ground beside it
    WENIG = 12, // cells: fewer tell nothing
    KLEIN = { rand: 0.3, wenig: 8, schritt: 0.25 }, // … of a shed
    VIELE = 400, // … more tell no more
    GENUG = 0.7, // of them have to be measured
    STEHT = 2, // metres: what is lower is no house
    SCHRAEG = 0.14, // rise per metre: less is no slope
    WAND = 0.7, // … more is no pent roof, but half a house and a tree
    // how much it counts how close a form lies (log of metres) and how much it rises (log of metres), and what each form gets on top: 1,989 roofs people have seen, in nine towns
    NAEHE = 3.85,
    ANSTIEG = 2.02,
    DAZU = [0, 0.69, 0.72, 0.42, -2.93],
    NAH = 1.3, // metres the cells lie beside a form (1.5 at most): farther, and the neighbours know its heights better
    // so much higher than such cells, each a piece of roof, the offices tell a flat roof, the eaves, a ridge (39 quarters in four states)
    MEHR = { flach: 0.2, traufe: 0.13, first: 0.4, pult: 0.18 },
    // two parts are believed when they leave so much less (of what one roof leaves, and in metres) between them and the cells
    GETEILT = [0.6, 0.1],
    // below the eaves of a slope the roof of its wing lies so many metres, and so level: else it is the foot of the slope itself
    DRUNTER = 1.5,
    EBEN = 0.35,
    TURM = 1.5, // times its width it rises above the lower one at most, and …
    BLATT = 0.4, // metres the higher one's roof lies beside its cells at most: more are leaves
    { r2 } = GRUND,
    mitte = L => Float64Array.from(L).sort()[L.length >> 1];

  // the cells inside the outline: z their height, h the one above the ground there, d what each form climbs by: nothing (a flat roof), how far the cell lies from the eaves of a gable along
  // the house, of one across it, of a hip, from the right wall and from the back wall (a pent roof)
  function zellen(R, P, boden, az, { rand: am = RAND, schritt = 0.75 } = {}) {
    const [x0, x1, y0, y1] = GBFORM.kasten(P),
      U = [sin((az * PI) / 180), cos((az * PI) / 180)],
      V = [-U[1], U[0]],
      rand = [V, U].map(r => P.map(p => p[0] * r[0] + p[1] * r[1])).map(L => [min(...L), max(...L)]),
      n = max(1, round(max(schritt, sqrt(abs(GRUND.inhalt(P)) / VIELE)) / R.m)),
      Z = [];
    let alle = 0;
    for (let j = floor((R.y1 - y1) / R.m); j < (R.y1 - y0) / R.m; j += n)
      for (let i = floor((x0 - R.x0) / R.m); i < (x1 - R.x0) / R.m; i += n) {
        const x = R.x0 + (i + 0.5) * R.m,
          y = R.y1 - (j + 0.5) * R.m;
        if (GBFORM.abstand(P, x, y) <= am) continue;
        alle++;
        const h = i < 0 || j < 0 || i >= R.b || j >= R.h ? NaN : R.H[j * R.b + i];
        if (Number.isNaN(h)) continue;
        const [q, l] = [U, V].map(r => PASSEND.strecke(P, x, y, r)).map(s => min(-s[0], s[1]));
        Z.push({ x, y, h, z: h + boden(x, y), d: [0, l, q, min(l, q), ...[V, U].map((r, k) => x * r[0] + y * r[1] - rand[k][0])] }); // prettier-ignore
      }
    return { Z: Z.length > GENUG * alle ? Z : [], tief: rand.map(([u, o]) => o - u), achsen: [V, U], ab: rand.map(r => r[0]), schritt: n * R.m }; // prettier-ignore
  }

  // the line z = a + s · d closest to the cells; those far from it count less and less
  function passt(Z, k) {
    const n = Z.length,
      neben = () => Z.map(c => abs(c.z - a - s * c.d[k]));
    let W = Z.map(() => 1),
      a = 0,
      s = 0;
    for (let runde = 0; runde < 12; runde++) {
      let [g, x, z, xx, xz] = [0, 0, 0, 0, 0];
      Z.forEach((c, i) => {
        const w = W[i],
          d = c.d[k];
        g += w;
        x += w * d;
        z += w * c.z;
        xx += w * d * d;
        xz += w * d * c.z;
      });
      const D = g * xx - x * x,
        da = [a, s];
      s = D > 1e-6 ? (g * xz - x * z) / D : 0;
      a = (z - s * x) / g;
      if (abs(a - da[0]) + 5 * abs(s - da[1]) < 0.01) break;
      const r = neben(),
        weit = 3.5 * max(0.08, 1.48 * mitte(r));
      W = r.map(v => (v < weit ? (1 - (v / weit) ** 2) ** 2 : 0));
    }
    return { a, s, rest: neben().reduce((q, v) => q + min(v, 1.5), 0) / n };
  }

  // each form of roof as it lies closest to the cells: u its eaves above the ground (unten), auf how much it climbs, dreh where the eaves of a pent roof lie
  function lies({ Z, tief }, unten) {
    const F = [0, 1, 2, 3, 4, 5].map(k => ({ ...passt(Z, k), k })),
      // the two walls a pent roof may climb from
      pult = F[4].rest < F[5].rest ? F[4] : F[5],
      formen = [...F.slice(0, 4), pult].map(({ a, s, rest, k }) => {
        const auf = s * (k > 3 ? tief[k - 4] : max(...Z.map(c => c.d[k])));
        return { rest, steil: k > 3 ? abs(s) : s, auf: k > 3 ? abs(auf) : auf, u: a - unten + (k > 3 ? min(0, auf) : 0), dreh: k > 3 && (k - 4) * 90 + (s < 0 ? 180 : 0) }; // prettier-ignore
      });
    return { formen, n: Z.length, rest: min(...formen.map(f => f.rest)) };
  }

  function mach(R, boden = () => 0, { klein } = {}) {
    const da = new WeakMap(),
      K = klein ? KLEIN : undefined,
      wenig = klein ? KLEIN.wenig : WENIG;
    function miss({ grundriss: P, loecher = [] }) {
      if (!R) return null;
      const { az } = PASSEND.kasten(P),
        ganz = zellen(R, P, boden, az, K),
        { Z } = ganz;
      if (Z.length < wenig || mitte(Z.map(c => c.h)) < STEHT || Z.filter(c => c.h >= R.decke).length > 0.1 * Z.length) return null; // prettier-ignore
      const unten = boden(...['x', 'y'].map(k => Z.reduce((s, c) => s + c[k], 0) / Z.length)),
        eins = { W: ganz, ...lies(ganz, unten) };
      let best = eins;
      for (const T of klein || loecher.length ? [] : ANBAU.teile(P, ganz)) {
        const W = zellen(R, T.haupt, boden, az);
        if (W.Z.length < WENIG || T.z - unten < STEHT || mitte(W.Z.map(c => c.z)) - T.z > TURM * min(...W.tief)) continue; // prettier-ignore
        const L = lies(W, unten),
          [n, daneben] = T.eben,
          rest = (L.rest * L.n + daneben * n) / (L.n + n),
          f = L.formen.find(q => q.rest === L.rest);
        if (f.steil > SCHRAEG && f.auf > 1 && (T.z - unten > f.u - DRUNTER || daneben > EBEN)) continue;
        if (L.rest < BLATT && rest < min(best.rest, GETEILT[0] * eins.rest, eins.rest - GETEILT[1]))
          best = { W, ...L, rest, T };
      }
      const { W, formen, T } = best,
        neben = ANBAU.stufen(W.Z)[0],
        g = formen.map((f, k) => +!(k === 4 && f.steil > WAND) * exp(DAZU[k] - NAEHE * log((k ? f.rest : min(f.rest, neben)) + 0.05) + (k && ANSTIEG * log(max(0.1, f.auf))))), // prettier-ignore
        alle = g.reduce((s, v) => s + v, 0),
        aus = Object.fromEntries(ARTEN.map((art, k) => [art, g[k] / alle])),
        mass = ARTEN.flatMap((art, k) => {
          const { rest, steil, auf, u, dreh } = formen[k];
          if (rest > NAH || !g[k] || (k && steil <= SCHRAEG)) return [];
          if (!k) return [[art, [u + MEHR.flach, u + MEHR.flach]]];
          return [[art, k === 4 ? [u + MEHR.traufe, u + auf + MEHR.pult, (az + dreh) % 360] : [u + MEHR.traufe, u + auf + MEHR.first]]]; // prettier-ignore
        });
      aus.neben = T ? best.rest : min(neben, best.rest);
      aus.mittel = Z.reduce((s, c) => s + c.z, 0) / Z.length - unten;
      aus.hang = PASSEND.hang(P, boden);
      if (mass.length) aus.mass = Object.fromEntries(mass);
      if (klein) aus.formen = formen.map(({ rest, auf, steil }) => ({ rest, auf, steil }));
      if (T) aus.teile = { haupt: T.haupt, neben: T.neben.flatMap(q => PASSEND.offen(q)).map(q => ({ P: q.map(p => p.map(r2)), z: r2(T.z - unten + MEHR.flach) })) }; // prettier-ignore
      return aus;
    }
    return h => {
      if (!da.has(h.grundriss)) da.set(h.grundriss, miss(h));
      return da.get(h.grundriss);
    };
  }
  return { mach };
})();

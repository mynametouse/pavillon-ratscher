// ===================== versorgung waerme 1: what heat a building loses, what insulation changes, how fast a stove warms it (VSWHAUS, pure) =====================
// Everything from the building's real size and build-up, by the plain physics of DIN EN ISO 6946 (heat passage of layers) and DIN EN 12831 (heat load):
//   U = 1 / (Rsi + Σ d/λ + Rse), loss = Σ U·A·f + 0.34·n·V (W/K).
// What nobody has measured is an assumption and says so (`annahme`). Lengths in metres, U in W/(m²·K), temperatures in °C.
//   VSWHAUS.vonO(T, o, warm)   a planned building (its type and complete options)      → S, the building as heat sees it, or null (nothing to heat)
//   VSWHAUS.heute(key)     a building of today ('bungalow', 'holzhaus', 'washhouse')            → S or null
//   S = { name, V, grund, n (air changes an hour), teile: [{ k, name, A, U, f }], glas: m² of panes, cwirk: Wh/K, holz: m² of inner surface, warm: options }
//   VSWHAUS.verlust(S)     → { ht, hv, h (W/K), teile: [{ k, name, w: W/K, anteil }] } · last(S, ta, ti) → kW · daemme(S, warm) → S with that insulation
//   VSWHAUS.aufheizen(S, ofen, { ta, t0, ziel, dauer }) → { P: [[min, air, felt, stove] …], min: minutes until the felt temperature is reached, or null … }
//   VSWHAUS.taupunkt(warm, { ti, rh, ta, bremse }) → { tau, wo: mm from inside, nass, text }
//   VSWHAUS.vonKnoten(k, warm)  the same from a node of the supply's graph (vs_kern.js)
import { GBOEFFREIN } from '../gbau/gb_oeffnung_rein.js';
import { VSWART } from './vs_waerme_arten.js';
export const VSWHAUS = (() => {
  const RSI = 0.13,
    RSE = 0.04,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---- insulation: λ as one calculates with it (Bemessungswert), rho kg/m³, c J/(kg·K), mu (vapour), eur per m² and cm (12/2026, see vs_produkte_waerme.js) ----
  const STOFF = {
    keine: {
      name: 'keine',
      l: 0,
      rho: 0,
      c: 0,
      mu: 1,
      eur: 0,
      text: 'Bretterwand auf Ständern, wie Gartenhäuser meist gebaut sind.',
    },
    holzfaser: {
      name: 'Holzfaser',
      l: 0.038,
      rho: 50,
      c: 2100,
      mu: 2,
      eur: 1.35,
      text: 'Klemmt von selbst zwischen den Ständern, hält auch Sommerhitze ab, lässt sich mit dem Brotmesser schneiden.',
    },
    hanf: {
      name: 'Hanf',
      l: 0.043,
      rho: 38,
      c: 1700,
      mu: 2,
      eur: 1.6,
      text: 'Zäh und schimmelfest, juckt nicht. Schneidet sich schwerer als Holzfaser.',
    },
    zellulose: {
      name: 'Zellulose',
      l: 0.04,
      rho: 50,
      c: 2100,
      mu: 2,
      eur: 1.1,
      text: 'Altpapierflocken, füllen jede Ritze – einblasen lassen oder in offene Fächer schütten.',
    },
  };
  const DICK = [6, 10, 16, 20];
  const GLAS = {
    einfach: { name: 'Einfachglas', u: 5.6, g: 0.85, eur: 0 },
    zwei: { name: 'Zweifachglas', u: 1.3, g: 0.6, eur: 210 },
    drei: { name: 'Dreifachglas', u: 0.9, g: 0.5, eur: 290 },
  };
  // the choice of a building, cleaned: { stoff, cm, glas }
  const warmOk = w => {
    const s = w && STOFF[w.stoff] ? w.stoff : 'keine';
    return {
      stoff: s,
      cm: s === 'keine' ? 0 : DICK.includes(+w.cm) ? +w.cm : 10,
      glas: w && GLAS[w.glas] ? w.glas : 'einfach',
    };
  };
  // ---- layers: [name, thickness m, λ, µ] from inside to outside; timber share of the frame hf ----
  const uVon = (L, rse = RSE) => 1 / (L.reduce((s, e) => s + (e.r != null ? e.r : e[1] / e[2]), RSI) + rse);
  const HOLZL = 0.13,
    HF = 0.13; // share of studs and rafters in the area (13 cm of 62.5 cm with plates)
  function uGefach(w, aussen, innen) {
    // the field (insulation) and the stud side by side, by area (upper bound of ISO 6946 – close enough for timber)
    const S = STOFF[w.stoff],
      d = w.cm / 100;
    // insulated: battens and the ventilated cladding outside do not count, inside 15 mm boards, 22 mm soft board outside as wind stop
    const R0 = RSI + 0.015 / 0.13 + 0.022 / 0.048 + RSI;
    if (d > 0) return (1 - HF) / (R0 + d / S.l) + HF / (R0 + d / HOLZL);
    return uVon(
      [['b', innen, HOLZL], ...(innen ? [{ r: 0.16 }] : []), ['a', aussen, HOLZL]].filter(e => e.r != null || e[1] > 0)
    );
  }
  const dach0 = { schindel: 3.4, pappe: 3.4, blech: 3.6, well: 6, ziegel: 3.6, gruen: 1.9, glas: 5.8 };
  // ---------------- a planned building ----------------
  function vonO(T0, o, warm) {
    if (!T0 || T0.kind !== 'haus' || !o) return null;
    if (T0.ganz) return VSWART.von(T0, o); // a yurt, a wagon: a build-up of its own
    const w = warmOk(warm),
      // what a bigger budget has built in already (gbau/gb_budget.js qDaemm): 6 cm of wood fibre in walls and roof, boards before it
      schon = o.qDaemm === 'faser' && !w.cm,
      U6 = (1 - HF) / (0.44 + 0.06 / 0.038) + HF / (0.44 + 0.06 / HOLZL),
      // … or only the boards, for the looks (gbau/gb_innen_raum.js iw)
      verkleidet = typeof o.iw === 'string' && o.iw !== 'roh',
      T = 0.09,
      M = GBOEFFREIN.masse(GBOEFFREIN.liste(o, T0) || GBOEFFREIN.alt(o, T0), o),
      fl = tuer => M.filter(e => e.tuer === tuer).reduce((s, e) => s + (e.a1 - e.a0) * (e.h - e.s), 0),
      bi = o.w - 2 * T,
      ti = o.d - 2 * T,
      tan = Math.tan((o.neig * Math.PI) / 180),
      hm = o.h + (o.dach === 'sattel' ? ((o.first === 'giebel' ? o.w : o.d) / 4) * tan : (o.d / 2) * tan),
      V = Math.max(1, bi * ti * hm),
      grund = bi * ti,
      glasw = o.wand === 'glas',
      kabine = o.innen === 'sauna',
      fenster = kabine ? 0.2 : fl(false) * 0.8, // panes without their frames
      tuer = fl(true),
      umfang = 2 * (bi + ti),
      giebel =
        o.dach === 'sattel'
          ? ((o.first === 'giebel' ? bi * bi : ti * ti) / 2) * tan
          : bi * 0 + ti * ti * tan + bi * ti * tan,
      brutto = umfang * o.h + giebel,
      dachA = grund / Math.cos((o.neig * Math.PI) / 180),
      G = GLAS[w.glas],
      gedaemmt = w.cm > 0,
      fa = glasw ? Math.max(0, brutto - tuer) : fenster * 1.25, // with the frames
      teile = [];
    if (!glasw)
      teile.push({
        k: 'wand',
        name: 'Wände',
        A: Math.max(0, brutto - fa - tuer),
        // a sauna has 5 cm of insulation behind its lining from the start
        U:
          kabine && !gedaemmt
            ? 0.62
            : schon
              ? U6
              : o.wand === 'block' && !gedaemmt
                ? uVon([['w', 0.045, HOLZL], ...(verkleidet ? [['b', 0.012, HOLZL], { r: 0.16 }] : [])])
                : uGefach(w, 0.02, verkleidet && !gedaemmt ? 0.012 : 0),
        f: 1,
      });
    teile.push({ k: 'glas', name: glasw ? 'Glaswände' : 'Fenster', A: fa, U: G.u, f: 1 });
    teile.push({
      k: 'tuer',
      name: 'Tür',
      A: tuer,
      U: /glas/.test(o.tuer) ? Math.min(G.u, 4.5) : gedaemmt ? 1.6 : 3.2,
      f: 1,
    });
    const dglas = o.deck === 'glas';
    teile.push({
      k: 'dach',
      name: dglas ? 'Glasdach' : 'Dach',
      A: dachA,
      U: dglas
        ? Math.max(1.1, G.u)
        : kabine && !gedaemmt
          ? 0.55
          : gedaemmt
            ? uGefach(w, 0, 0)
            : schon
              ? U6
              : dach0[o.deck] || 3.4,
      f: 1,
    });
    const platte = o.innen === 'orangerie' || o.innen === 'gewaechshaus' || o.fund === 'beton';
    teile.push({
      k: 'boden',
      name: 'Boden',
      A: grund,
      U: gedaemmt
        ? uGefach(Object.assign({}, w, { cm: Math.min(w.cm, 16) }), 0, 0)
        : platte
          ? 2.6
          : uVon([['d', 0.027, HOLZL]], RSI),
      f: platte ? 0.45 : 0.8, // the ground, or the still air under the joists
    });
    return {
      name: T0.name,
      V,
      grund,
      n: kabine ? 2 : glasw ? 1.5 : gedaemmt ? 0.5 : schon ? 0.8 : 1.2,
      teile,
      glas: glasw ? fa * 0.85 + (dglas ? dachA * 0.9 : 0) : fenster,
      g: G.g,
      holz: brutto + dachA + grund,
      cwirk: 15 * V + (platte ? 25 * grund : 0),
      warm: w,
      kabine,
      elektro: kabine && o.ofen === 'strom', // planer: no wood for it
      glashaus: glasw,
      schon: schon && !kabine && !glasw,
      annahme: ['Luftwechsel ' + (gedaemmt ? '0,5' : glasw ? '1,5' : schon ? '0,8' : '1,2') + ' je Stunde'],
    };
  }
  // ---------------- the buildings of today: sizes from the model (site.js, garden/*.js), what is inside the walls is assumed ----------------
  const HEUTE = {
    bungalow: () => ({
      name: 'Bungalow',
      V: 68,
      grund: 28.6,
      n: 1.2,
      // 5 × 5 m with the annex 4 × 1.5 m, walls 2.15 m, gable roof 23°; windows as in garden/bungalow.js OPS
      teile: [
        { k: 'wand', name: 'Wände', A: 45, U: uGefach(warmOk(), 0.02, 0.012), f: 1 },
        { k: 'glas', name: 'Fenster', A: 4.3, U: 5.2, f: 1 },
        { k: 'tuer', name: 'Türen', A: 3.4, U: 3, f: 1 },
        { k: 'dach', name: 'Dach', A: 33, U: 2, f: 1 },
        { k: 'boden', name: 'Boden', A: 28.6, U: 1.9, f: 0.45 },
      ],
      glas: 3.4,
      g: 0.85,
      holz: 110,
      cwirk: 15 * 68 + 25 * 28.6,
      annahme: [
        'Wand: Ständer mit Brettern außen und innen, dazwischen nur Luft',
        'Dach innen verschalt, ohne Dämmung',
        'Luftwechsel 1,2 je Stunde',
      ],
      ofen: 'kanone', // the little cast-iron stove between sofa and kitchen
    }),
    holzhaus: () => ({
      name: 'Holzhaus',
      V: 23,
      grund: 9.8,
      n: 1.2,
      teile: [
        { k: 'wand', name: 'Wände', A: 23.5, U: uGefach(warmOk(), 0.02, 0.012), f: 1 },
        { k: 'glas', name: 'Fensterband', A: 3.7, U: 5.2, f: 1 },
        { k: 'tuer', name: 'Tür', A: 1.7, U: 3.2, f: 1 },
        { k: 'dach', name: 'Dach', A: 10, U: 3.2, f: 1 },
        { k: 'boden', name: 'Boden', A: 9.8, U: uVon([['d', 0.05, HOLZL]], RSI), f: 0.9 },
      ],
      glas: 3,
      g: 0.85,
      holz: 48,
      cwirk: 15 * 23,
      annahme: [
        'Wand: Bretter außen und innen auf 8 cm, ohne Dämmung',
        'Boden frei über dem Gelände',
        'Luftwechsel 1,2 je Stunde',
      ],
    }),
    washhouse: () => ({
      name: 'Waschhaus',
      V: 9.5,
      grund: 4.4,
      n: 1.5,
      teile: [
        { k: 'wand', name: 'Wände', A: 16, U: 3, f: 1 },
        { k: 'glas', name: 'Fenster', A: 0.6, U: 5.6, f: 1 },
        { k: 'tuer', name: 'Tür', A: 1.6, U: 3.2, f: 1 },
        { k: 'dach', name: 'Dach', A: 5, U: 3.4, f: 1 },
        { k: 'boden', name: 'Boden', A: 4.4, U: 2.6, f: 0.45 },
      ],
      glas: 0.4,
      g: 0.85,
      holz: 30,
      cwirk: 15 * 9.5,
      annahme: ['Bretterwand ohne Dämmung', 'Luftwechsel 1,5 je Stunde'],
    }),
  };
  function heute(key, warm) {
    const S = HEUTE[key] ? HEUTE[key]() : null;
    if (!S) return null;
    S.warm = warmOk(null);
    return warm ? daemme(S, warm) : S;
  }
  // the same building with insulation between the studs, in the roof and floor, other panes and a tight inner skin
  function daemme(S, warm) {
    const w = warmOk(warm),
      an = w.cm > 0,
      G = GLAS[w.glas];
    const R = Object.assign({}, S, {
      warm: w,
      n: an ? Math.min(S.n, S.glashaus ? 1 : 0.5) : S.n,
      g: G.g,
      teile: S.teile.map(t => {
        const q = Object.assign({}, t);
        if (t.k === 'glas') q.U = w.glas === 'einfach' ? t.U : G.u;
        else if (an && (t.k === 'wand' || (t.k === 'dach' && t.U < 5))) q.U = Math.min(t.U, uGefach(w, 0, 0));
        else if (an && t.k === 'boden')
          q.U = Math.min(t.U, uGefach(Object.assign({}, w, { cm: Math.min(16, w.cm) }), 0, 0));
        else if (an && t.k === 'tuer') q.U = Math.min(t.U, 1.6);
        return q;
      }),
    });
    if (an) R.annahme = ['Ständer 13 % der Fläche', 'Luftdichte Innenhaut, Luftwechsel 0,5 je Stunde'];
    return R;
  }
  // ---------------- loss and load ----------------
  function verlust(S) {
    const teile = S.teile.filter(t => t.A > 0).map(t => ({ k: t.k, name: t.name, U: t.U, A: t.A, w: t.U * t.A * t.f })),
      ht = teile.reduce((s, t) => s + t.w, 0),
      hv = 0.34 * S.n * S.V,
      h = ht + hv;
    teile.push({ k: 'luft', name: 'Ritzen und Lüften', U: 0, A: 0, w: hv });
    for (const t of teile) t.anteil = t.w / h;
    teile.sort((a, b) => b.w - a.w);
    return { ht, hv, h, teile };
  }
  // the coldest day one plans for: −15 °C as the core's weather has it (VSWETTER.KAELTE, Annahme; DIN EN 12831 gives it by postcode)
  const NORM = -15;
  const last = (S, ta = NORM, ti = 20) => (verlust(S).h * Math.max(0, ti - ta)) / 1000;
  // ---------------- heating up: the stove, the air with what is light in the room, the inner skin of the walls ----------------
  // ofen: { kw, kg, c = 500 J/(kg K), art: 'dauer' | 'speicher', abbrand kWh of one load (Speicher), direkt: share that comes through the glass at once }
  function aufheizen(S, ofen, x = {}) {
    const ta = x.ta ?? -2,
      t0 = x.t0 ?? ta + 2,
      ziel = x.ziel ?? 18,
      dauer = x.dauer ?? 180,
      dt = 10, // s
      V = verlust(S),
      A = S.holz,
      gedaemmt = S.warm && S.warm.cm > 0,
      // the inner skin that takes part in the first hours: 15 mm of boards, or two centimetres of plates in a glass house
      cW = A * (S.haut || (S.glashaus ? 14e3 : 0.013 * 450 * 1600)),
      cL = S.V * 1.2 * 1005 + S.grund * 9000, // the air, chairs, blankets, crockery
      hi = 7.5 * A, // air and stove radiation to the skin, W/K
      ua = 1 / Math.max(1e-6, 1 / V.ht - 1 / hi), // … and from the skin outwards
      kg = ofen.kg || 90,
      cO = kg * (ofen.c || 500),
      speicher = ofen.art === 'speicher',
      // a steel stove stands 180 K above the room at full power, a storage stove about 60 K at its mean
      gO = speicher ? (ofen.kw * 1000) / 60 : (ofen.kw * 1000 * (1 - (ofen.direkt ?? 0.2))) / 180,
      laden = speicher ? ofen.abbrand || ofen.kw * 6 : 0,
      ladezeit = 90 * 60;
    let tl = t0,
      tw = t0,
      to = t0,
      min = null;
    const P = [];
    for (let s = 0; s <= dauer * 60; s += dt) {
      const m = s / 60,
        an = clamp(m / 9, 0, 1); // kindling, the first logs
      let feuer = speicher ? (s < ladezeit ? ((laden * 3.6e6) / ladezeit) * an : 0) : ofen.kw * 1000 * an;
      const fuehl = 0.5 * tl + 0.5 * tw;
      if (!speicher && fuehl > ziel + 2) feuer *= clamp(1 - (fuehl - ziel - 2) / 2, 0.3, 1); // damped down, smaller logs
      const direkt = feuer * (ofen.direkt ?? (speicher ? 0.12 : 0.2)),
        qo = gO * (to - tl),
        ql = 0.34 * S.n * S.V * (tl - ta),
        qw = hi * (tl - tw);
      if (s % 60 === 0) {
        P.push([m, +tl.toFixed(2), +fuehl.toFixed(2), +to.toFixed(1)]);
        if (min === null && fuehl >= ziel) min = m;
      }
      to += ((feuer - direkt - qo) * dt) / cO;
      tl += ((direkt * 0.3 + qo * 0.6 - ql - qw) * dt) / cL;
      tw += ((direkt * 0.7 + qo * 0.4 + qw - ua * (tw - ta)) * dt) / cW;
    }
    const E = P[P.length - 1];
    return { P, min, ta, t0, ziel, ende: E[2], gedaemmt, reicht: min !== null };
  }
  // the night after the fire is out: the felt temperature n hours later
  function auskuehlen(S, ti, ta, stunden) {
    return ta + (ti - ta) * Math.exp((-verlust(S).h * stunden) / Math.max(1, S.cwirk));
  }
  // ---------------- dew point: where the room's moisture would condense inside the wall (Glaser, steady state) ----------------
  const psat = t =>
    t >= 0 ? 610.5 * Math.exp((17.269 * t) / (237.3 + t)) : 610.5 * Math.exp((21.875 * t) / (265.5 + t)); // Pa, DIN EN ISO 13788
  const tauVon = p => {
    const l = Math.log(p / 610.5);
    return p >= 610.5 ? (237.3 * l) / (17.269 - l) : (265.5 * l) / (21.875 - l);
  };
  function taupunkt(warm, x = {}) {
    const w = warmOk(warm),
      ti = x.ti ?? 20,
      rh = x.rh ?? 0.5,
      ta = x.ta ?? -5,
      rha = 0.8,
      bremse = x.bremse !== false,
      aussen = x.aussen || 'weich', // 'weich': soft board and ventilated boards; 'pappe': roofing felt or foil outside (the usual mistake)
      S = STOFF[w.stoff],
      tau = tauVon(psat(ti) * rh);
    if (!w.cm) return { tau, nass: false, schicht: [], text: '' };
    // [name, d, λ, sd]
    const L = [
      ['Innenschalung', 0.015, 0.13, 0.6],
      ...(bremse ? [['Dampfbremse', 0.0004, 0.4, 5]] : []),
      ['Dämmung', w.cm / 100, S.l, (w.cm / 100) * S.mu],
      aussen === 'pappe' ? ['Dachpappe', 0.004, 0.17, 80] : ['Holzfaserplatte', 0.022, 0.048, 0.11],
    ];
    const R = RSI + RSE + L.reduce((s, e) => s + e[1] / e[2], 0),
      SD = L.reduce((s, e) => s + e[3], 0),
      pi = psat(ti) * rh,
      pa = psat(ta) * rha;
    let r = RSI,
      sd = 0,
      d = 0,
      wo = null,
      nass = false;
    const schicht = [];
    for (const e of L) {
      r += e[1] / e[2];
      sd += e[3];
      d += e[1];
      const t = ti - ((ti - ta) * r) / R,
        p = pi - ((pi - pa) * sd) / SD;
      schicht.push({ name: e[0], t: +t.toFixed(1), rh: Math.min(1, p / psat(t)) });
      if (p > psat(t) && !nass) {
        nass = true;
        wo = Math.round(d * 1000);
      }
    }
    return {
      tau,
      nass,
      wo,
      schicht,
      text: nass
        ? 'Zimmerluft zieht durch die Wand nach außen, kühlt ab und wird hinter der Dämmung zu Wasser. Innen fehlt eine Dampfbremse, oder außen ist die Wand zu dicht.'
        : 'Innen dichter als außen: So trocknet die Wand nach draußen, und nichts wird nass.',
    };
  }
  // a building of the supply's graph
  const vonKnoten = (k, warm) => (!k || !k.haus ? null : k.key ? heute(k.key, warm) : vonO(k.T, k.o, warm));
  // keeping a box free of frost (batteries, a filter, a pump) with W watts: which cold it stands
  // box { a: m² of skin, u }: the power needed to keep +3 °C at ta
  const frostfrei = (a, u, ta, ti = 3) => Math.max(0, a * u * (ti - ta));
  return {
    STOFF,
    DICK,
    GLAS,
    NORM,
    warmOk,
    uVon,
    uGefach,
    vonO,
    vonKnoten,
    heute,
    HEUTE: Object.keys(HEUTE),
    daemme,
    verlust,
    last,
    aufheizen,
    auskuehlen,
    psat,
    tauVon,
    taupunkt,
    frostfrei,
  };
})();

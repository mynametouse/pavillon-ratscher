// ===================== natur-szenen: ready-made corners – laid out, fitted into the garden, priced (GBSZENEN, pure) =====================
// Falko, 23.12.2026: „ich finde noch mehr vorgefertigte Designs … alles was sozusagen gemütlich macht … so, dass man sich einfach grundsätzlich
// wohlfühlen kann in dem Garten“. A corner is a small recipe (gb_szenen_daten.js): things of the catalogue (paths, beds, walls), loose things
// (gg/gg_dinge_daten.js: chairs, lanterns, candles) and plants, set by hand rather than by a grid. Here the recipe becomes a layout, and the
// layout finds its place: it turns to the view, the evening sun or the brook, gives way to trees and buildings and says what it could not do.
//
// The corner's own frame: x to the right, y ahead – ahead is where one looks from its best seat –, metres, the middle at the origin; w: a thing's
// turn, clockwise seen from above, 0 = it looks ahead (as its front does). A site heading az of the corner is that of its x axis, as a building's.
//   GBSZENEN.LISTE                      the corners: { id, name, kurz, gut, sucht, … }
//   GBSZENEN.baue(id, { g, k })         the layout: { teile: [T], pflanzen: [{ id, x, y }], wand: [{ d, x, z }], r, id, g, k }      g: 0 | 1 | 2 (klein, mittel,
//                                       groß), k: the mixture; wand: lamps for the wall it stands at
//       T = { typ, o, x, y, w, hx, hy, vor, fl, kern, name, d? }     fl: lies on the ground · linie: a fence, a gate · kern: the corner is nothing without it ·
//       dach: a roof, things stand under it · um: it goes round a trunk · los: it stands in another thing on purpose (a gate in its arch)
//   GBSZENEN.rezept({ id, baue(K) }, { g, k })   the layout of a recipe that is on no shelf (V43, gbau/gb_vor.js), with the same kit
//   GBSZENEN.dazu({ id, name, …, baue(K) })      a recipe that comes while the program runs: known by its id from now on, not on the shelf (planer: grund/ideen/)
//   GBSZENEN.setze(L, { x, y, az }, U, { baum })  … at a place of the garden U: { items: [{ typ, x, y, az, o, i }], pflanzen, weg: [names left out], lv, text,
//                                       bewegt }     baum: the tree it leans on (no other one is planted there)
//   GBSZENEN.richtung(id, x, y, U)      the heading az the corner takes there by itself, and why: { az, wort }
//   GBSZENEN.anker(id, x, y, U)         where the corner's middle goes when the pointer is at (x, y): under the tree, at the wall, beside the brook
//   GBSZENEN.plaetze(id, U, n)          the best places on this plot: [{ x, y, az, punkte, text }]
//   GBSZENEN.kosten(L)                  { eur, std, dinge }     rough price and hours
// U (the surroundings, all optional): { grenze: [[x, y] …], bauten: [{ key, name, gen, h, P }], baeume: [{ x, y, r (trunk), R (crown), h, name }],
//   dinge: [{ name, P }], geplant: [{ name, P, fl }], wege: [[[x, y] …] …], bach: (x, y) → metres from its axis, boden: (x, y) → z, nord: heading of true
//   north, sonne: (monat, stunde) → { az, el }, docke: (corner, place) moves the place to where a canopy leaning on a house will really stand }
// Deterministic: the same id, size and mixture always make the same corner.
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GBLISTE } from './gb_liste.js';
import { GBPROJ } from './gb_projekte.js';
import { GBFORM } from './gb_form.js';
import { GGDATEN } from '../gg/gg_dinge_daten.js';
import '../gg/gg_szenen_dinge.js'; // (its things join GGDATEN)
import { GBSZDATEN } from './gb_szenen_daten.js';
export const GBSZENEN = (() => {
  const { sin, cos, atan2, hypot, PI, max, min, abs, round, ceil } = Math,
    rad = d => (d * PI) / 180,
    n360 = a => ((a % 360) + 360) % 360,
    r2 = v => round(v * 100) / 100,
    cm3 = v => round(v * 1000) / 1000,
    zehn = v => ceil(v * 10 - 1e-6) / 10;
  // a seeded chance: mulberry32
  function zufall(s) {
    let a = (Math.imul((s | 0) + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const ding = id => GGDATEN.byId.get(id) || null;
  const da = id => (GBKAT.typ(id) ? 'bau' : ding(id) ? 'ding' : null);
  // how high seats and tops really are, measured on the things themselves – a cushion neither floats nor sinks in
  const SITZ = {
      stammbank: 0.46,
      steinbank: 0.465,
      lehnsessel: 0.25,
      strohsofa: 0.375,
      sonnenliege: 0.4,
      bauernstuhl: 0.455,
      holzstuhl: 0.447,
      'sz-gartenbank': 0.426,
      bank: 0.65,
      schaukelstuhl: 0.428,
      klapphocker: 0.438,
    },
    OBEN = {
      'tisch-rund': 0.746,
      'tisch-holz': 0.744,
      tafel: 0.753,
      picknicktisch: 0.74,
      gartengarnitur: 0.731,
      beistelltisch: 0.551,
      hocker: 0.432,
      klapphocker: 0.44,
      schemel: 0.579,
      'sz-klotz': 0.456,
      holzfass: 0.837,
    };
  // ---------------------------------------------------------------- the ground plan of a part ----------------------------------------------------------------
  // front of the turn w: [sin, cos]; the thing's own x axis: [cos, −sin]
  const ecken = (t, m = 0) => {
    const c = cos(rad(t.w)),
      s = sin(rad(t.w));
    return [
      [-t.hx - m, -t.hy - m],
      [t.hx + m, -t.hy - m],
      [t.hx + m, t.hy + (t.vor || 0) + m],
      [-t.hx - m, t.hy + (t.vor || 0) + m],
    ].map(([a, b]) => [t.x + a * c + b * s, t.y - a * s + b * c]);
  };
  // how far two convex outlines reach into each other: the shortest way out for A, or null
  function schub(A, B) {
    let best = null;
    for (const P of [A, B])
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length];
        let nx = b[1] - a[1],
          ny = a[0] - b[0];
        const l = hypot(nx, ny) || 1;
        nx /= l;
        ny /= l;
        let a0 = 1e9,
          a1 = -1e9,
          b0 = 1e9,
          b1 = -1e9;
        for (const p of A) {
          const v = p[0] * nx + p[1] * ny;
          a0 = min(a0, v);
          a1 = max(a1, v);
        }
        for (const p of B) {
          const v = p[0] * nx + p[1] * ny;
          b0 = min(b0, v);
          b1 = max(b1, v);
        }
        const vor = a1 - b0,
          rueck = b1 - a0;
        if (vor <= 1e-6 || rueck <= 1e-6) return null;
        const [t, z] = vor < rueck ? [vor, -1] : [rueck, 1];
        if (!best || t < best.t) best = { t, x: nx * z, y: ny * z };
      }
    return best;
  }
  const inP = (p, Q) => {
    let c = false;
    for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) {
      const a = Q[i],
        b = Q[j];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const segD = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l2 = ux * ux + uy * uy,
      t = l2 ? max(0, min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
    return hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  const randD = (p, Q) => {
    let d = 1e9;
    for (let i = 0; i < Q.length; i++) d = min(d, segD(p, Q[i], Q[(i + 1) % Q.length]));
    return d;
  };

  // what the construction says about a thing of the catalogue (its footprint, its price, its hours) – kept: beds and walls take a while to build
  const SAGT = new Map();
  function sagt(typ, o) {
    const k = typ + JSON.stringify(o);
    let e = SAGT.get(k);
    if (!e) {
      const B = GBBAU.build(typ, o);
      if (!B) return null;
      e = {
        hx: B.foot.hx,
        hy: B.foot.hy,
        ver: B.foot.ver || 0,
        fl: !!B.facts.flaeche && !B.facts.linie,
        linie: !!B.facts.linie && GBKAT.typ(typ).gruppe === 'Hecken und Zäune',
        name: B.facts.name,
        eur: GBLISTE.summe(B).alles,
        std: GBPROJ.arbeit(B),
      };
      if (SAGT.size > 400) SAGT.clear();
      SAGT.set(k, e);
    }
    return e;
  }

  // ---------------------------------------------------------------- the kit of the recipes ----------------------------------------------------------------
  function kit(g, k) {
    const R = zufall(k * 97 + g * 13 + 5),
      T = [],
      W = [],
      r = (a, b) => a + (b - a) * R(),
      nimm = (ids, art) => {
        for (const id of Array.isArray(ids) ? ids : [ids]) if (id && (!art || da(id) === art) && da(id)) return id;
        return null;
      };
    const lege = t => {
      T.push(t);
      return t;
    };
    const drehZu = (x, y, z) => (Array.isArray(z) ? n360((atan2(z[0] - x, z[1] - y) * 180) / PI) : z || 0);
    // a thing of the catalogue: its place, its turn (degrees or a point to look at), options; q: { kern, los (it may stand in another one) }
    function bau(ids, x, y, w = 0, o = {}, q = {}) {
      const typ = nimm(ids, 'bau');
      if (!typ) return null;
      // (a house takes a while to build: where it stands follows from its measures, its price is asked for later)
      const Ty = GBKAT.typ(typ),
        voll = Ty.kind === 'haus' ? GBKAT.opts(typ, o) : null,
        B = voll
          ? { hx: voll.w / 2, hy: voll.d / 2, ver: voll.veranda || 0, fl: false, linie: false, name: Ty.name }
          : sagt(typ, o);
      if (!B) return null;
      return lege(
        Object.assign(
          {
            typ,
            o: Object.assign({}, o),
            x,
            y,
            w: drehZu(x, y, w),
            hx: B.hx,
            hy: B.hy,
            vor: B.ver,
            fl: B.fl,
            linie: B.linie,
            name: B.name,
          },
          q
        )
      );
    }
    // a free form lying in the corner's frame: points of the corner → a thing with its middle in the form's box
    function form(typ, P, o, b, zu, q = {}) {
      if (!GBKAT.typ(typ)) return null;
      const f0 = zu ? { p: P, zu: true } : { p: P, b },
        K = GBFORM.kasten(GBFORM.umriss(f0)),
        m = [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2],
        p = P.map(a => [r2(a[0] - m[0]), r2(a[1] - m[1]), ...(a[2] ? [1] : [])]),
        oo = Object.assign({}, o, { f: zu ? { p, zu: true } : { p, b } }),
        Ty = GBKAT.typ(typ),
        linie = Ty.gruppe === 'Hecken und Zäune' || typ === 'mauer-frei';
      return lege(
        Object.assign(
          {
            typ,
            o: oo,
            x: r2(m[0]),
            y: r2(m[1]),
            w: 0,
            hx: (K[1] - K[0]) / 2,
            hy: (K[3] - K[2]) / 2,
            vor: 0,
            fl: !linie,
            linie,
            frei: true,
            name: Ty.name,
          },
          q
        )
      );
    }
    // a round-ish outline w × d about (x, y), turned by w°, no two sides alike
    const rund = (x, y, wx, dy, dreh = 0, wellig = 0.14) => {
      const s = floorK(R() * 900),
        c = cos(rad(dreh)),
        z = sin(rad(dreh));
      return GBFORM.rund(wx, dy, s, { wellig }).map(p => [r2(x + p[0] * c + p[1] * z), r2(y - p[0] * z + p[1] * c)]);
    };
    const floorK = v => Math.floor(v);
    // a place to stand on: gravel, chippings, bark, slabs (platz-frei when there is one, else a short, wide way – its edge swings the same)
    function platz(x, y, wx, dy, belag = 'kies', rand = 'weich', dreh = 0, q = {}) {
      if (GBKAT.typ('platz-frei') && ['kies', 'splitt', 'platten', 'holz'].includes(belag))
        return form(
          'platz-frei',
          rund(x, y, wx, dy, dreh, 0.12),
          { belag, rand },
          0,
          true,
          Object.assign({ boden: true }, q)
        );
      if (dy > wx) return platz(x, y, dy, wx, belag, rand, dreh + 90, q);
      // the band swings and its ends are round: a little longer than the line
      const b = dy * 0.94,
        l = max(0.35, (wx - b * 0.52) / 2),
        c = cos(rad(dreh)),
        s = sin(rad(dreh)),
        P = [
          [-l, r(-0.1, 0.1) * dy],
          [r(-0.15, 0.15) * l, r(-0.09, 0.09) * dy],
          [l, r(-0.1, 0.1) * dy],
        ].map(p => [r2(x + p[0] * c + p[1] * s), r2(y - p[0] * s + p[1] * c)]);
      return form('weg-frei', P, { belag, rand }, r2(b), false, Object.assign({ boden: true }, q));
    }
    const weg = (P, b, belag = 'kies', rand = 'weich', q = {}) => form('weg-frei', P, { belag, rand }, b, false, q);
    // short grass where one walks and sits, however high the meadow stands around it (no place for it: nobody misses it)
    const maehen = (x, y, wx, dy, dreh = r(-9, 9)) => platz(x, y, wx, dy, 'gras', 'weich', dreh, { leise: true });
    const beet = (P, pflanzung = 'stauden', rand = 'weich', q = {}) =>
      form('beet-frei', P, { pflanzung, rand }, 0, true, q);
    const wiese = (P, art = 'bunt', q = {}) => form('wiese-frei', P, { wiese: art }, 0, true, q);
    const linie = (typ, P, b, o, q = {}) => form(typ, P, o, b, false, q);
    // a string of lights or pennants from point to point; where no tree and no house carries it, a post of its own does (gbau/gb_kette.js). art: birnen,
    // punkte, lampions, laternen, wimpel, laub; baum: lanterns in the crown of the tree the corner leans on
    function seil(art, P, q = {}) {
      if (GBKAT.typ('lichterkette-frei'))
        return form(
          'lichterkette-frei',
          P.map(p => [r2(p[0]), r2(p[1])]),
          { kette: art },
          0.2,
          false,
          Object.assign({ seil: art }, q)
        );
      if (art === 'baum') return null;
      const a = P[0],
        b = P[P.length - 1];
      return stell(
        art === 'wimpel' ? ['sz-wimpelkette'] : ['lichterkette-pfosten'],
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI - 90
      );
    }
    // a thing of the brook's bank (gbau/gb_mehr_bach.js: stepping stones, a water wheel, lights): x along the bank; how far ahead the water is only the garden
    // knows – setze() puts it there, the garden mode lets it take hold of the bank exactly. No brook near: it stays away.
    function ufer(ids, x, o = {}) {
      const typ = nimm(ids, 'bau');
      if (!typ || !GBKAT.typ(typ).ufer) return null;
      const t = bau([typ], x, 0, 0, o, { ufer: true, leise: true });
      if (t) t.fl = true;
      return t;
    }
    // a loose thing: ids – the first one there is; w: its turn or a point it looks at; q.auf: what stands on it: [ids, x, y, turn, z] in its own frame
    // (x to its right, y to its front); z: a height, 'sitz' – on its seat –, else its top
    function stell(ids, x, y, w = 0, q = {}) {
      const id = nimm(ids, 'ding');
      if (!id) return null;
      const d = ding(id),
        m = d.mass,
        sitz = (d.nutzen || []).find(n => n.eye && (n.art === 'sitzen' || n.art === 'liegen')),
        moebel = [{ d: id, x: 0, y: 0, az: 90 }];
      for (const [a, ax = 0, ay = 0, aw = 0, z] of q.auf || []) {
        const i2 = nimm(a, 'ding');
        if (!i2) continue;
        // (on it, not over its edge – whatever stands in for the table)
        const m2 = ding(i2).mass,
          auf = (v, i) => r2(max(-1, min(1, v / (max(0.02, (m[i] - m2[i]) / 2) || 1))) * max(0.02, (m[i] - m2[i]) / 2));
        moebel.push({
          d: i2,
          x: auf(ax, 0),
          y: auf(ay, 2),
          az: n360(round(90 + aw)),
          z: cm3(
            z === 'sitz'
              ? (SITZ[id] ?? (sitz ? sitz.eye - 0.76 : m[1] * 0.5))
              : Number.isFinite(z)
                ? z
                : (OBEN[id] ?? m[1])
          ),
        });
      }
      const t = {
        typ: 'ding',
        d: id,
        o: { w: max(0.3, zehn(m[0])), d: max(0.3, zehn(m[2])), h: max(0.2, zehn(m[1])), moebel },
        x,
        y,
        dw: r(-1, 1) * (q.kern ? 2.5 : 6), // by hand: never quite square
        fl: false,
        name: d.name,
        vor: 0,
      };
      t.w = n360(drehZu(x, y, w) + t.dw);
      t.hx = t.o.w / 2;
      t.hy = t.o.d / 2;
      for (const s of ['kern', 'zu', 'an', 'um', 'los']) if (q[s] !== undefined) t[s] = q[s];
      if (Array.isArray(w) && !t.zu) t.zu = w;
      return lege(t);
    }
    // a lamp for the wall behind the corner: at x along it, z above the ground (gg_szenen.js finds the wall; on free ground there is none)
    const A = [];
    const wand = (ids, x, z) => {
      const id = nimm(ids, 'ding');
      if (id) A.push({ d: id, x: r2(x), z });
    };
    const pflanze = (id, x, y, q = {}) => void W.push(Object.assign({ id, x: r2(x), y: r2(y) }, q));
    // a point on a ring about the middle: angle clockwise from ahead
    const ring = (a, R0, mx = 0, my = 0) => [mx + sin(rad(a)) * R0, my + cos(rad(a)) * R0];
    return {
      g,
      k,
      R,
      r,
      T,
      W,
      A,
      wand,
      oft: p => R() < p,
      eins: L => L[Math.floor(R() * L.length) % L.length],
      misch: L => {
        const A = L.slice();
        for (let i = A.length - 1; i > 0; i--) {
          const j = Math.floor(R() * (i + 1));
          [A[i], A[j]] = [A[j], A[i]];
        }
        return A;
      },
      gr: (a, b, c) => [a, b, c][g],
      bau,
      form,
      rund,
      platz,
      maehen,
      weg,
      beet,
      wiese,
      linie,
      ufer,
      seil,
      stell,
      pflanze,
      ring,
      gibt: ids => !!nimm(ids),
      // how wide a thing is that another file may change: what stands beside it asks
      breit: (id, sonst) => (ding(id) ? ding(id).mass[0] : sonst),
    };
  }

  // ---------------------------------------------------------------- nothing stands in anything ----------------------------------------------------------------
  // standing parts give way to each other and to what stands already (H: fixed outlines): the lighter one moves, seats keep looking where they look.
  // Returns the parts that found no place.
  const LUFT = 0.03;
  function entflechte(T, H = [], weit = 1.3) {
    const S = T.filter(t => !t.fl && !t.linie && !t.los),
      L = T.filter(t => t.linie && t.frei),
      wo = new Map(S.map(t => [t, [t.x, t.y]]));
    const schieb = (t, dx, dy) => {
      t.x += dx;
      t.y += dy;
      if (t.zu) t.w = n360((atan2(t.zu[0] - t.x, t.zu[1] - t.y) * 180) / PI + (t.dw || 0));
    };
    // the outline of a hedge or a fence as short boxes
    const zaun = [];
    for (const t of L) {
      const K = GBFORM.kurve(t.o.f.p, !!t.o.f.zu, 0.5),
        b = max(0.12, (t.o.f.b || 0.2) / 2);
      for (let i = 0; i + 1 < K.length; i++) {
        const a = K[i],
          c = K[i + 1],
          l = hypot(c[0] - a[0], c[1] - a[1]) || 1,
          nx = (-(c[1] - a[1]) / l) * b,
          ny = ((c[0] - a[0]) / l) * b;
        zaun.push(
          [
            [a[0] - nx, a[1] - ny],
            [c[0] - nx, c[1] - ny],
            [c[0] + nx, c[1] + ny],
            [a[0] + nx, a[1] + ny],
          ].map(p => [p[0] + t.x, p[1] + t.y])
        );
      }
    }
    // … and the posts of a string
    for (const t of T)
      if (t.seil && t.seil !== 'baum') for (const p of t.o.f.p) zaun.push(kreis(p[0] + t.x, p[1] + t.y, 0.11, 4));
    // … and the feet of an arch over a way
    for (const t of T)
      if (t.los && t.d && ding(t.d).fest) {
        const c = cos(rad(t.w)),
          s = sin(rad(t.w));
        for (const f of ding(t.d).fest)
          zaun.push(
            [
              [f[0], f[2]],
              [f[1], f[2]],
              [f[1], f[3]],
              [f[0], f[3]],
            ].map(([a, b]) => [t.x + a * c + b * s, t.y - a * s + b * c])
          );
      }
    const fest = zaun.map(P => ({ P })).concat(H);
    const egal = (a, b) => a.an === b || b.an === a || !!a.dach !== !!b.dach; // (a chair under a roof is in nobody's way)
    for (let n = 0; n < 40; n++) {
      let ruhig = true;
      for (let i = 0; i < S.length; i++) {
        const a = S[i];
        for (let j = i + 1; j < S.length; j++) {
          const b = S[j];
          if (hypot(a.x - b.x, a.y - b.y) > hypot(a.hx, a.hy + a.vor) + hypot(b.hx, b.hy + b.vor) + 0.1) continue;
          if (egal(a, b)) continue;
          const q = schub(ecken(a, LUFT / 2), ecken(b, LUFT / 2));
          if (!q) continue;
          ruhig = false;
          const ga = (a.kern ? 5 : 1) * (0.3 + a.hx * a.hy),
            gb = (b.kern ? 5 : 1) * (0.3 + b.hx * b.hy),
            f = gb / (ga + gb),
            t = q.t + 0.004;
          schieb(a, q.x * t * f, q.y * t * f);
          schieb(b, -q.x * t * (1 - f), -q.y * t * (1 - f));
        }
        for (const h of fest) {
          if (a.um && h.art === 'baum') continue;
          const q = schub(ecken(a, LUFT), h.P);
          if (!q) continue;
          ruhig = false;
          schieb(a, q.x * (q.t + 0.01), q.y * (q.t + 0.01));
        }
      }
      if (ruhig) break;
    }
    // who still stands in something, or was pushed too far from the corner, stays out
    const aus = [];
    // (v26-zusammen: two pieces with not a finger's breadth between them would overlap once their places are rounded to the centimetre)
    const steht = (a, ohne) =>
      !fest.some(h => !(a.um && h.art === 'baum') && schub(ecken(a), h.P)) &&
      !S.some(b => b !== a && !ohne.includes(b) && !egal(a, b) && schub(ecken(a, 0.008), ecken(b, 0.008)));
    for (const a of S.slice().sort((p, q) => (p.kern ? 1 : 0) - (q.kern ? 1 : 0) || p.hx * p.hy - q.hx * q.hy)) {
      const w = wo.get(a);
      if (hypot(a.x - w[0], a.y - w[1]) > weit || !steht(a, aus)) aus.push(a);
    }
    return aus;
  }

  // ---------------------------------------------------------------- the layout ----------------------------------------------------------------
  const BY = new Map(GBSZDATEN.SZENEN.map(s => [s.id, s]));
  const MEMO = new Map();
  function baue(id, { g = 1, k = 0 } = {}) {
    const Z = BY.get(id);
    if (!Z) return null;
    const key = id + '|' + g + '|' + k;
    if (MEMO.has(key)) return MEMO.get(key);
    const L = rezept(Z, { g, k });
    if (MEMO.size > 80) MEMO.delete(MEMO.keys().next().value);
    MEMO.set(key, L);
    return L;
  }
  // planer-ideen: a recipe that comes while the program runs – a corner after somebody's picture (grund/ideen/). It is on no shelf, but its id is known from now on:
  // ghost, best places, sizes and prices work with it as with every other corner. The same id again: the new recipe counts.
  function dazu(Z) {
    BY.set(Z.id, Z);
    for (const k of [...MEMO.keys()]) if (k.startsWith(Z.id + '|')) MEMO.delete(k);
    return Z;
  }
  // v43-vor: the layout of a recipe that is on no shelf (gbau/gb_vor.js): Z: { id, sucht?, baue(K) }
  function rezept(Z, { g = 1, k = 0 } = {}) {
    const id = Z.id,
      K = kit(g, k + 1);
    Z.baue(K);
    const aus = new Set(entflechte(K.T, [], 3)),
      teile = K.T.filter(t => !aus.has(t));
    for (const t of teile) {
      t.x = r2(t.x);
      t.y = r2(t.y);
      t.w = round(t.w * 10) / 10;
    }
    // v25-sinn: no plant in the gravel and none on the stepping stones – to the nearest spot beside them
    const hart = teile.filter(t => /^(weg|platz)-frei$/.test(t.typ) && t.o.belag !== 'gras').map(formP);
    for (const q of K.W) {
      if (!hart.some(P => inP([q.x, q.y], P))) continue;
      weit: for (let s = 0.12; s < 1.6; s += 0.12)
        for (let i = 0; i < 12; i++) {
          const p = [r2(q.x + sin(i * 0.5236) * s), r2(q.y + cos(i * 0.5236) * s)];
          if (hart.some(P => inP(p, P))) continue;
          [q.x, q.y] = p;
          break weit;
        }
    }
    let r = 0.5;
    for (const t of teile) if (!t.ufer) for (const p of t.frei ? formP(t) : ecken(t)) r = max(r, hypot(p[0], p[1]));
    return { id, g, k, teile, pflanzen: K.W, r: r2(r), fehlt: [...aus].map(t => t.name), sucht: Z.sucht, wand: K.A };
  }
  // the outline of a free form in the corner's frame
  const formP = t => GBFORM.umriss(t.o.f).map(p => [p[0] + t.x, p[1] + t.y]);

  // ---------------------------------------------------------------- in the garden ----------------------------------------------------------------
  // corner → site and back (as gb_3d.js toSite)
  const welt = (S, x, y) => {
    const c = sin(rad(S.az)),
      s = cos(rad(S.az));
    return [S.x + x * c - y * s, S.y + x * s + y * c];
  };
  const lokal = (S, X, Y) => {
    const c = sin(rad(S.az)),
      s = cos(rad(S.az)),
      dx = X - S.x,
      dy = Y - S.y;
    return [dx * c + dy * s, -dx * s + dy * c];
  };
  const kreis = (x, y, r, n = 8) =>
    Array.from({ length: n }, (_, i) => [x + cos((i / n) * 2 * PI) * r, y + sin((i / n) * 2 * PI) * r]);
  // everything near that stands, as outlines in the corner's frame: [{ P, name, art }]
  function hindernisse(S, r, U) {
    const H = [],
      nah = P => P.some(p => hypot(p[0] - S.x, p[1] - S.y) < r + 8),
      hin = P => P.map(p => lokal(S, p[0], p[1]));
    for (const b of U.bauten || []) if (nah(b.P)) H.push({ P: hin(b.P), name: b.name, art: 'bau', b });
    for (const t of U.baeume || [])
      if (hypot(t.x - S.x, t.y - S.y) < r + 2)
        H.push({ P: kreis(...lokal(S, t.x, t.y), t.r || 0.3), name: t.name || 'Baum', art: 'baum' });
    // (a shrub: its outer twigs give way; what grew wild goes where a corner stands)
    for (const t of U.straeucher || [])
      if (!t.wild && hypot(t.x - S.x, t.y - S.y) < r + t.r + 1)
        H.push({ P: kreis(...lokal(S, t.x, t.y), t.r * 0.55), name: 'Strauch', art: 'strauch' });
    for (const d of U.dinge || []) if (nah(d.P)) H.push({ P: hin(d.P), name: d.name, art: 'ding' });
    for (const p of U.geplant || []) if (!p.fl && nah(p.P)) H.push({ P: hin(p.P), name: p.name, art: 'plan' });
    // a trail stays open: 80 cm wide
    for (const W of U.wege || [])
      for (let i = 0; i + 1 < W.length; i++) {
        if (segD([S.x, S.y], W[i], W[i + 1]) > r + 1) continue;
        const a = lokal(S, ...W[i]),
          b = lokal(S, ...W[i + 1]),
          l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
          nx = (-(b[1] - a[1]) / l) * 0.4,
          ny = ((b[0] - a[0]) / l) * 0.4;
        H.push({
          P: [
            [a[0] - nx, a[1] - ny],
            [b[0] - nx, b[1] - ny],
            [b[0] + nx, b[1] + ny],
            [a[0] + nx, a[1] + ny],
          ],
          name: 'Weg',
          art: 'weg',
        });
      }
    return H;
  }
  // the points of a lying form draw back from a house: each one that would lie in it moves to its edge
  function schmiege(t, H) {
    let ch = false;
    const p = t.o.f.p.map(a => {
      let x = a[0] + t.x,
        y = a[1] + t.y;
      for (const h of H) {
        if (h.art !== 'bau' && h.art !== 'plan') continue;
        const q = schub(kreis(x, y, (t.o.f.b || 0.3) / 2, 6), h.P);
        if (q) {
          x += q.x * (q.t + 0.15);
          y += q.y * (q.t + 0.15);
          ch = true;
        }
      }
      return [r2(x - t.x), r2(y - t.y), ...(a[2] ? [1] : [])];
    });
    if (!ch) return t;
    const o = Object.assign({}, t.o, { f: Object.assign({}, t.o.f, { p }) });
    return Object.assign({}, t, { o });
  }
  // how far from a wall a plant wants to stand (m): half of what it grows to, a little of it over the eaves
  const WUCHS = {
    'apfel-rebella': 3.3,
    'apfel-rewena': 3.1,
    felsenbirne: 1.6,
    mispel: 1.9,
    holunder: 2,
    korbweide: 1.6,
    kornelkirsche: 2,
    hundsrose: 1.2,
    aronia: 1,
    'johannisbeere-gold': 1,
    'brombeere-dornenlos': 1,
    'johannisbeere-rot': 0.7,
    'himbeere-herbst': 0.5,
    // v27-insel
    'himbeere-sommer': 0.6,
    maibeere: 0.9,
    jostabeere: 1.1,
    goumi: 1.1,
    hasel: 1.7,
    salweide: 2,
    schwarzerle: 4,
    faulbaum: 1.25,
    erbsenstrauch: 1.6,
  };
  // v27-insel: how far from the boundary the neighbour law wants it (regeln.json, m) – a shrub 1 m, these more
  const GRENZE = { 'apfel-rebella': 2, 'apfel-rewena': 2, mispel: 2, schwarzerle: 2, salweide: 1.5 };
  // v27-insel: where it is darker than a small plant bears – share of a June day without sun –, its like for the shade takes its place
  const IM_DUNKELN = {
    maedesuess: ['straussenfarn', 0.74],
    minze: ['lungenkraut', 0.74],
    'beinwell-bocking-14': ['funkie', 0.74, true], // (true: at the foot of the island's own tree it is meant to stand)
    akelei: ['lungenkraut', 0.74],
    narzisse: ['schluesselblume', 0.74],
    'ewiger-kohl': ['guter-heinrich', 0.74],
    zaunwicke: ['gundermann', 0.74],
    rotklee: ['gundermann', 0.46],
    fetthenne: ['taubnessel', 0.46],
  };
  // what the island's own trees and shrubs shade, as GPSUN takes it and gplan_model.js draws a crown: trees [height, stem], shrubs grow to 2.3 times their half width
  const STAMM = {
    'apfel-rebella': [6.3, 1.6],
    'apfel-rewena': [6.3, 1.6],
    felsenbirne: [5.3, 0.8],
    kornelkirsche: [5.3, 0.8],
    salweide: [5, 1.6],
  };
  const kronen = L =>
    L.filter(q => (WUCHS[q.id] || 0) >= 0.7).map(q => {
      const r = WUCHS[q.id],
        [h, zb] = STAMM[q.id] || [2.3 * r, 0.14 * r],
        a = (h - zb) / 2;
      return { q, x: q.x, y: q.y, c: { zb, zc: zb + a, a, r } };
    });
  // is it too dark for one of the island's shrubs there? (the alder buckthorn does with little)
  const LICHTARM = new Set(['faulbaum', 'hasel']);
  function imDunkeln(L, U) {
    const K = U.schatten ? kronen(L) : [];
    return L.some(p => {
      const w = WUCHS[p.id] || 0;
      if (w < 0.5 || p.id === 'faulbaum') return false;
      if (U.schatten)
        return (
          U.schatten(
            p.x,
            p.y,
            1.15 * w,
            K.filter(k => k.q !== p)
          ) > (LICHTARM.has(p.id) ? 0.86 : 0.78)
        );
      return (U.baeume || []).some(t => (t.h || 5) > 3.5 && hypot(t.x - p.x, t.y - p.y) < (t.R || 1.5) * 0.9);
    });
  }
  // v27-insel: what an animal moves into wants the sun or the lee: in an island its front turns to within 22° of that compass direction
  const FRONT = { insektenhotel: 165, steinhaufen: 180, igelhaus: 130, nistkasten: 112 };
  function nachHimmel(t, S, U) {
    if (FRONT[t.typ] == null) return;
    const f = blickVon(S.az + t.w),
      z = wahrZuPlan(U, FRONT[t.typ]),
      d = n360(f - z + 180) - 180;
    if (abs(d) > 22) t.w = n360(t.w - d + (d < 0 ? -22 : 22));
  }
  // … a plant at p (the garden's metres) too near to it, or on the slope of the brook, moves towards the corner's middle, at most 1.2 m, or stays out (null)
  function vonDerGrenze(id, p, S, g, bach) {
    const need = WUCHS[id] ? (GRENZE[id] || 1) + 0.02 : 0.4,
      l = hypot(S.x - p[0], S.y - p[1]) || 1;
    for (let s = 0; s <= min(1.2, l); s += 0.15) {
      const q = [p[0] + ((S.x - p[0]) / l) * s, p[1] + ((S.y - p[1]) / l) * s];
      if (inP(q, g) && randD(q, g) >= need && !(bach && bach(q[0], q[1]) < 3)) return q;
    }
    return null;
  }
  // a plant at p (the corner's frame) moves away from a house it would grow into: at most two metres – or it stays out (null)
  function vonDerWand(p, r, H) {
    let [x, y] = p;
    for (let n = 0; n < 6; n++) {
      let b = null;
      for (const h of H) {
        if (h.art !== 'bau') continue;
        const drin = inP([x, y], h.P);
        for (let i = 0; i < h.P.length; i++) {
          const a = h.P[i],
            c = h.P[(i + 1) % h.P.length],
            ux = c[0] - a[0],
            uy = c[1] - a[1],
            t = max(0, min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1))),
            f = [a[0] + ux * t, a[1] + uy * t],
            d = hypot(x - f[0], y - f[1]) * (drin ? -1 : 1);
          if (d < r && (!b || abs(d) < abs(b.d))) b = { d, f };
        }
      }
      if (!b) return hypot(x - p[0], y - p[1]) <= 2 ? [x, y] : null;
      const l = abs(b.d) || 1e-3,
        s = b.d < 0 ? -1 : 1;
      if (l < 1e-2) return null;
      x += (((x - b.f[0]) * s) / l) * (r - b.d + 0.05);
      y += (((y - b.f[1]) * s) / l) * (r - b.d + 0.05);
    }
    return null;
  }
  function setze(L, S, U = {}, q0 = null) {
    const H = hindernisse(S, L.r, U),
      T = L.teile.map(t => Object.assign({}, t));
    // (seats look at what they looked at)
    T.forEach((t, i) => {
      if (L.teile[i].an) t.an = T[L.teile.indexOf(L.teile[i].an)];
    });
    if ((BY.get(L.id) || {}).gruppe === 'insel') for (const t of T) nachHimmel(t, S, U);
    const aus = new Set(entflechte(T, H, 1.4));
    // (what spans something – a gate, an arch over a way – stays where it is, or stays away)
    for (const t of T) if (t.los && H.some(h => h.art !== 'weg' && schub(ecken(t), h.P))) aus.add(t);
    const g = U.grenze,
      draussen = t => {
        if (!g) return false;
        const P = t.frei ? formP(t) : ecken(t);
        return P.some(p => !inP(welt(S, p[0], p[1]), g));
      };
    const items = [],
      weg = [];
    let kernWeg = '',
      bewegt = 0;
    T.forEach((t0, i) => {
      // (lanterns in the boughs only where there are boughs)
      if (t0.seil === 'baum' && !(q0 && q0.baum)) return;
      // (what belongs to the bank: straight ahead at the water, if the corner looks at a brook near by)
      if (t0.ufer) {
        const bd = U.bach ? U.bach(S.x, S.y) : 99;
        if (!(bd < 16)) return;
        t0.y = r2(bd - t0.hy - (GBKAT.typ(t0.typ).ufer.vorn || 0));
        // (the brook may be the neighbour's: what would lie over there stays out)
        if (draussen(t0)) {
          if (t0.kern) kernWeg = 'grenze';
          return;
        }
        const [x, y] = welt(S, t0.x, t0.y);
        items.push({
          typ: t0.typ,
          x: r2(x),
          y: r2(y),
          az: round(n360(S.az + t0.w) * 10) / 10,
          o: t0.o,
          name: t0.name,
          i,
        });
        return;
      }
      const raus = aus.has(t0) ? 'eng' : draussen(t0) ? 'grenze' : '';
      if (raus) {
        if (!t0.leise) weg.push(t0.name);
        if (t0.kern) kernWeg = raus;
        return;
      }
      const t = t0.frei ? schmiege(t0, H) : t0,
        [x, y] = welt(S, t.x, t.y),
        a = L.teile[i];
      bewegt = max(bewegt, hypot(t.x - a.x, t.y - a.y));
      items.push({ typ: t.typ, x: r2(x), y: r2(y), az: round(n360(S.az + t.w) * 10) / 10, o: t.o, name: t.name, i });
    });
    const steht = T.filter(t => !aus.has(t) && !t.fl && !t.linie).map(t => ecken(t, 0.05));
    const pflanzen = [],
      // (the corner's own trees – the one it sits under and the kind that one needs for its blossom – only where none stands yet)
      hatBaum =
        !!(q0 && q0.baum) ||
        L.pflanzen.some(
          q => q.baum && (U.baeume || []).some(t => hypot(t.x - welt(S, q.x, q.y)[0], t.y - welt(S, q.x, q.y)[1]) < 2.6)
        );
    const versetzt = new Set();
    let ohneB = 0; // (v27-insel: the corner's own tree is not missed where one stands)
    L.pflanzen.forEach((q, i) => {
      if (q.baum && hatBaum) return void ohneB++;
      // (v27-insel: an island's tree is grown up in ten years: its whole crown keeps off the house)
      const z = vonDerWand([q.x, q.y], (WUCHS[q.id] || 0.2) * (q.fest ? 1.24 : 1), H);
      if (!z) return;
      const insel = (BY.get(L.id) || {}).gruppe === 'insel',
        p0 = welt(S, z[0], z[1]),
        p = g ? vonDerGrenze(q.id, p0, S, g, U.bach) : p0;
      if (!p) return;
      // (v27-insel: nothing where one drives over the bridge)
      if (insel && U.bruecke && (inP(p, U.bruecke) || randD(p, U.bruecke) < 0.75)) return;
      // (moved off the border it does not end up in its neighbour – v27-insel: nor in one that was moved before, or moved off a wall)
      const vor = hypot(p[0] - p0[0], p[1] - p0[1]) + (insel ? hypot(z[0] - q.x, z[1] - q.y) : 0) > 0.05;
      if (
        pflanzen.some(
          o =>
            (vor || versetzt.has(o)) &&
            hypot(o.x - p[0], o.y - p[1]) < 0.75 * ((WUCHS[o.id] || 0.2) + (WUCHS[q.id] || 0.2))
        )
      )
        return;
      const z1 = lokal(S, p[0], p[1]);
      if (H.some(h => inP(z1, h.P)) || steht.some(P => inP(z1, P))) return;
      // (the trails of today are 1.2 m wide: nothing is planted in one)
      if ((U.wege || []).some(w => w.some((a, j) => j + 1 < w.length && segD(p, a, w[j + 1]) < 0.77))) return;
      pflanzen.push({ id: q.id, x: r2(p[0]), y: r2(p[1]), i });
      if (vor && insel) versetzt.add(pflanzen[pflanzen.length - 1]);
    });
    if (U.schatten && (BY.get(L.id) || {}).gruppe === 'insel') {
      const K = kronen(pflanzen);
      for (const q of pflanzen) {
        const s = IM_DUNKELN[q.id];
        // (v51: at the foot of its tree, yes – but not where houses and old trees take the rest of the light: the adviser, who sees the grown shrubs as well, would call it too dark, gplan/gplan_rules.js)
        if (
          s &&
          (U.schatten(q.x, q.y, 0.3, s[2] ? K.filter(k => !STAMM[k.q.id]) : K) > s[1] ||
            (s[2] && U.schatten(q.x, q.y, 0.3, K) > 0.7))
        )
          q.id = s[0];
      }
    }
    // how it fits, in one line
    const fall = U.boden ? gefaelle(S, L.r * 0.7, U) : 0,
      n = L.teile.filter(t => !t.fl).length || 1;
    let lv = 0,
      text = 'Passt gut hierher.';
    if (kernWeg) {
      lv = 2;
      text =
        kernWeg === 'grenze'
          ? 'Zu nah an der Grenze – ein Stück in den Garten hinein.'
          : 'Hier ist es zu eng – ein Stück zur Seite.';
    } else if (weg.length > n * 0.34) {
      lv = 2;
      text = 'Hier ist es zu eng – ein Stück zur Seite.';
    } else if (weg.length) {
      lv = 1;
      text = `Etwas eng: ${weg.slice(0, 2).join(' und ')} ${weg.length === 1 ? 'fällt' : 'fallen'} weg.`;
    } else if (fall > 0.55) {
      lv = 1;
      text = `Das Gelände fällt hier um ${String(round(fall * 10) / 10).replace('.', ',')} m – eben sitzt es sich besser.`;
    } else if (bewegt > 0.25) text = 'Weicht dem aus, was hier schon steht.';
    // v27-insel: an island is its plants – one that finds no room counts like a thing that finds none
    const pw = L.pflanzen.length - ohneB - pflanzen.length;
    if (pw > 0 && !kernWeg && lv < 2 && (BY.get(L.id) || {}).gruppe === 'insel') {
      lv = pw > L.pflanzen.length * 0.34 ? 2 : 1;
      text =
        lv > 1
          ? 'Hier ist es zu eng – ein Stück zur Seite.'
          : `Etwas eng: ${pw === 1 ? 'Eine Pflanze fällt' : pw + ' Pflanzen fallen'} weg.`;
    }
    return { items, pflanzen, weg, lv, text, bewegt: r2(bewegt), fall: r2(fall) };
  }
  // the ground's highest less its lowest point under a disc
  function gefaelle(S, r, U) {
    let a = 1e9,
      b = -1e9;
    for (const q of [0, 0.6, 1])
      for (let i = 0; i < (q ? 8 : 1); i++) {
        const z = U.boden(S.x + sin((i / 8) * 2 * PI) * r * q, S.y + cos((i / 8) * 2 * PI) * r * q);
        a = min(a, z);
        b = max(b, z);
      }
    return b - a;
  }

  // ---------------------------------------------------------------- where it looks ----------------------------------------------------------------
  // the site heading ahead (where one looks) → the corner's az, and back
  const azZu = blick => n360(blick + 90),
    blickVon = az => n360(az - 90);
  const wahrZuPlan = (U, a) => n360(a + (U.nord || 0));
  // the brook: the heading of the shortest way to it, or null when it is far
  function zumBach(x, y, U, weit = 30) {
    if (!U.bach) return null;
    const d = U.bach(x, y);
    if (!(d < weit)) return null;
    let best = null;
    for (let i = 0; i < 24; i++) {
      const a = i * 15,
        q = U.bach(x + sin(rad(a)) * 1.2, y + cos(rad(a)) * 1.2);
      if (!best || q < best.q) best = { q, a };
    }
    return best.q < d ? best.a : null;
  }
  // today's shrubs (U.straeucher: [{ x, y, r, h, wild }] – the hedge along the fences, the bushes on the brook's banks, what grew by itself): from
  // this height on (m) one of them hides what lies behind it from somebody who sits. zugestellt: does one stand right ahead (a: the heading one
  // looks in, R: the corner's radius)? Then the corner has its back to the garden and a bush before its face
  const BUSCH = 1.1;
  function zugestellt(x, y, a, R, U) {
    const s = sin(rad(a)),
      c = cos(rad(a));
    return (U.straeucher || []).some(t => {
      const dx = t.x - x,
        dy = t.y - y,
        v = dx * s + dy * c;
      return t.h >= BUSCH && v > (t.wild ? R : 0) && v < R + 4 && abs(dx * c - dy * s) < t.r * 0.8 + 0.5;
    });
  }
  // how far one sees in 24 directions before a house or a dense crown stands there (rand: no further than the plot's own border)
  function sichten(x, y, U, rand) {
    const S = [];
    for (let i = 0; i < 24; i++) {
      const a = rad(i * 15);
      let d = 40;
      if (rand && U.grenze) U.grenze.forEach((p, j) => (d = min(d, strahl(x, y, a, p, U.grenze[(j + 1) % U.grenze.length])))); // prettier-ignore
      for (const b of U.bauten || [])
        for (let j = 0; j < b.P.length; j++) d = min(d, strahl(x, y, a, b.P[j], b.P[(j + 1) % b.P.length]));
      for (const t of U.baeume || []) {
        const dx = t.x - x,
          dy = t.y - y,
          v = dx * sin(a) + dy * cos(a),
          q = abs(dx * cos(a) - dy * sin(a));
        if (v > 0 && q < (t.R || 1.5) * 0.7) d = min(d, max(1, v));
      }
      for (const t of U.straeucher || []) {
        const dx = t.x - x,
          dy = t.y - y,
          v = dx * sin(a) + dy * cos(a);
        if (t.h >= BUSCH && v > (t.wild ? 3 : 0) && abs(dx * cos(a) - dy * sin(a)) < t.r * 0.8) d = min(d, max(1, v));
      }
      S.push(d);
    }
    return S;
  }
  // the widest view: a fan of 45° counts
  function weiterBlick(x, y, U) {
    const S = sichten(x, y, U);
    let best = 0,
      bv = -1;
    for (let i = 0; i < 24; i++) {
      const v = S[i] * 1.4 + S[(i + 1) % 24] + S[(i + 23) % 24] + 0.5 * (S[(i + 2) % 24] + S[(i + 22) % 24]);
      if (v > bv + 1e-9) {
        bv = v;
        best = i;
      }
    }
    return { a: best * 15, frei: bv / 4.4 };
  }
  // where the front of a thing looks that is there to be looked at, a fountain, a shed, a figure: to the house, from where one sees it, as long as there is garden before it. So it has
  // its back to the border, not to the garden. halb: from its middle to its front (m). Close to the house: its back to the wall. No house on the plot: to the plot's middle
  function zumHaus(x, y, U, halb) {
    const G = U.grenze,
      mitte = P => P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]),
      gross = P => abs(P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - p[1] * P[(i + 1) % P.length][0], 0)),
      haus = (U.bauten || []).filter(b => !G || inP(mitte(b.P), G)).sort((a, b) => gross(b.P) - gross(a.P))[0];
    let z = haus || !G ? null : mitte(G);
    if (haus)
      haus.P.forEach((p, i) => {
        const q = haus.P[(i + 1) % haus.P.length],
          ux = q[0] - p[0],
          uy = q[1] - p[1],
          t = max(0, min(1, ((x - p[0]) * ux + (y - p[1]) * uy) / (ux * ux + uy * uy || 1))),
          f = [p[0] + ux * t, p[1] + uy * t];
        if (!z || hypot(f[0] - x, f[1] - y) < hypot(z[0] - x, z[1] - y)) z = f;
      });
    if (!z) return weiterBlick(x, y, U).a;
    const hin = n360((atan2(z[0] - x, z[1] - y) * 180) / PI);
    if (haus && hypot(z[0] - x, z[1] - y) - halb < 1.8) return n360(hin + 180);
    const S = sichten(x, y, U, true);
    let best = 0,
      bv = -9;
    for (let i = 0; i < 24; i++) {
      const v = cos(rad(i * 15 - hin)) + 0.12 * min(S[i] - halb, 5);
      if (v > bv + 1e-9) {
        bv = v;
        best = i;
      }
    }
    // (straight to it where that is nearly the same: then it stands parallel to the house)
    return abs(n360(best * 15 - hin + 180) - 180) <= 15 ? hin : best * 15;
  }
  function strahl(x, y, a, p, q) {
    const dx = sin(a),
      dy = cos(a),
      ex = q[0] - p[0],
      ey = q[1] - p[1],
      D = dx * ey - dy * ex;
    if (abs(D) < 1e-9) return 1e9;
    const t = ((p[0] - x) * ey - (p[1] - y) * ex) / D,
      s = ((p[0] - x) * dy - (p[1] - y) * dx) / D;
    return t > 0 && s >= 0 && s <= 1 ? t : 1e9;
  }
  const WORT = {
    morgen: 'schaut in die Morgensonne',
    abend: 'schaut in die Abendsonne',
    sued: 'schaut nach Süden in die Sonne',
    blick: 'schaut dorthin, wo der Blick am weitesten ist',
    bach: 'schaut zum Bach',
    wand: 'mit dem Rücken zur Hauswand',
    haus: 'mit der Vorderseite zum Haus',
    baum: 'unter dem Baum, mit Blick in den Garten',
    norden: 'schaut nach Süden in den Sternenhimmel',
  };
  function richtung(id, x, y, U = {}) {
    const Z = BY.get(id),
      s = Z ? Z.sucht : 'blick';
    if (s === 'morgen') return { az: azZu(wahrZuPlan(U, 100)), wort: WORT.morgen };
    if (s === 'abend') return { az: azZu(wahrZuPlan(U, 278)), wort: WORT.abend };
    if (s === 'sued' || s === 'sterne')
      return { az: azZu(wahrZuPlan(U, 180)), wort: s === 'sterne' ? WORT.norden : WORT.sued };
    if (s === 'bach') {
      const a = zumBach(x, y, U);
      if (a != null) return { az: azZu(a), wort: WORT.bach };
    }
    if (s === 'wand') {
      const w = wandBei(x, y, U, 6, Z.dock);
      if (w) return { az: azZu(w.aus), wort: WORT.wand };
    }
    if (s === 'haus') return { az: azZu(round(zumHaus(x, y, U, Z.halb ?? 0.6))), wort: WORT.haus };
    const b = weiterBlick(x, y, U);
    return { az: azZu(b.a), wort: s === 'baum' ? WORT.baum : WORT.blick };
  }
  // the walls something may lean on: U.waende, those the garden knows as walls (a shelter on posts has none, a garage's door is none), else every
  // side of every building; dock: only where a canopy takes hold (gbau/gb_anbau.js)
  function kanten(U, dock) {
    if (U.waende) return dock ? U.waende.filter(w => w.dock) : U.waende;
    const L = [];
    for (const b of U.bauten || []) {
      const m = b.P.reduce((s, p) => [s[0] + p[0] / b.P.length, s[1] + p[1] / b.P.length], [0, 0]);
      for (let i = 0; i < b.P.length; i++) {
        const p = b.P[i],
          q = b.P[(i + 1) % b.P.length],
          l = hypot(q[0] - p[0], q[1] - p[1]) || 1;
        let n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
        if ((p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1] < 0) n = [-n[0], -n[1]];
        L.push({ p, q, n, bau: b, dock: true });
      }
    }
    return L;
  }
  // the nearest wall: its point, the heading away from it
  function wandBei(x, y, U, weit, dock) {
    let best = null;
    for (const { p, q, n, bau } of kanten(U, dock)) {
      const ux = q[0] - p[0],
        uy = q[1] - p[1],
        l = hypot(ux, uy);
      if (l < 1.8) continue;
      const t = max(0.15, min(0.85, ((x - p[0]) * ux + (y - p[1]) * uy) / (l * l))),
        f = [p[0] + ux * t, p[1] + uy * t],
        d = hypot(x - f[0], y - f[1]);
      // (the pointer stands before this wall, not behind the house)
      if ((x - f[0]) * n[0] + (y - f[1]) * n[1] < -0.3) continue;
      if (d < weit && (!best || d < best.d)) best = { d, f, aus: n360((atan2(n[0], n[1]) * 180) / PI), b: bau, l };
    }
    return best;
  }
  // where the middle goes: a corner that belongs to a tree, a wall, the brook takes hold of it when the pointer is near
  function anker(id, x, y, U = {}, L = null) {
    const Z = BY.get(id);
    if (!Z) return { x, y, fang: '' };
    if (Z.sucht === 'baum') {
      let b = null;
      for (const t of U.baeume || []) {
        const d = hypot(t.x - x, t.y - y);
        if (d < 3.2 && (t.h || 5) > 3 && (!b || d < b.d)) b = { d, t };
      }
      if (b) return { x: b.t.x, y: b.t.y, fang: 'baum', baum: b.t };
    }
    if (Z.sucht === 'wand') {
      const w = wandBei(x, y, U, 4.5, Z.dock);
      if (w) {
        const t = (L && L.tief) || Z.tief || 1.6;
        return {
          x: w.f[0] + sin(rad(w.aus)) * t,
          y: w.f[1] + cos(rad(w.aus)) * t,
          az: azZu(w.aus),
          fang: 'wand',
          bau: w.b,
        };
      }
    }
    return { x, y, fang: '' };
  }

  // ---------------------------------------------------------------- the best places on this plot ----------------------------------------------------------------
  // is the sun behind a house or a crown there? (heading az in the plan, el: how high)
  function schattig(x, y, az, el, U) {
    if (el <= 0) return 1;
    const a = rad(az),
      tan = Math.tan(rad(el)),
      z0 = U.boden ? U.boden(x, y) : 0;
    let s = 0;
    for (const b of U.bauten || []) {
      let d = 1e9;
      for (let i = 0; i < b.P.length; i++) d = min(d, strahl(x, y, a, b.P[i], b.P[(i + 1) % b.P.length]));
      if (d < 80 && d * tan < (b.h || 3) - 0.8) s = 1;
    }
    for (const t of U.baeume || []) {
      const dx = t.x - x,
        dy = t.y - y,
        v = dx * sin(a) + dy * cos(a),
        q = abs(dx * cos(a) - dy * sin(a)),
        R = t.R || 1.5;
      if (v > 0 && q < R && v < 60) {
        const h = v * tan + 1 - (U.boden ? U.boden(t.x, t.y) - z0 : 0);
        if (h > (t.h || 6) * 0.25 && h < (t.h || 6)) s = max(s, 1 - (q / R) * 0.5);
      }
    }
    return s;
  }
  const SONNE = { morgen: [6, 8.5], abend: [6, 19], sued: [6, 13], baum: [6, 15] };
  function plaetze(id, U = {}, n = 3, L = baue(id, { g: 1, k: 0 })) {
    const Z = BY.get(id);
    if (!Z || !U.grenze || !L) return [];
    const K = GBFORM.kasten(U.grenze),
      R = L.r,
      out = [],
      so = SONNE[Z.sucht] && U.sonne ? U.sonne(...SONNE[Z.sucht]) : null;
    // (a long corner – a way with lanterns – needs no circle as wide as it is long: knapp takes a smaller one)
    let knapp = 1;
    const pruefP = (x, y, fest) => {
      if (!inP([x, y], U.grenze) || randD([x, y], U.grenze) < R * 0.8 * knapp) return;
      let p = 0,
        eng = 9;
      for (const b of U.bauten || []) {
        if (inP([x, y], b.P)) return;
        const d = randD([x, y], b.P);
        if (!(fest && fest.bau && fest.bau.key === b.key)) eng = min(eng, d);
      }
      if (!fest && eng < R * 0.85 * knapp) return;
      const bd = U.bach ? U.bach(x, y) : 99;
      if (Z.sucht === 'bach' ? bd < 3 || bd > 13 : bd < R * knapp + 5) return;
      for (const t of U.baeume || []) {
        const d = hypot(t.x - x, t.y - y);
        if (fest && fest.baum === t) continue;
        if (d < R * 0.75) p -= 2.5;
        else if (d < R + (t.R || 1.5) && Z.sucht === 'sterne') p -= 1.5;
        // (v27-insel: berries at the brook want half the day's light: not under the alders)
        if (Z.hell) p -= Z.hell * max(0, min(1, ((t.R || 1.5) + R * 0.6 - d) / R));
      }
      for (const t of U.straeucher || []) {
        if (t.wild) continue;
        const d = hypot(t.x - x, t.y - y);
        if (d < t.r) return;
        if (d < R * 0.8 + t.r * 0.55) p -= 1.2;
      }
      for (const w of U.wege || [])
        for (let i = 0; i + 1 < w.length; i++) if (segD([x, y], w[i], w[i + 1]) < R * 0.8) p -= 1.5;
      for (const d of U.dinge || []) if (inP([x, y], d.P) || randD([x, y], d.P) < R * 0.6) p -= 1;
      for (const q of U.geplant || []) if (inP([x, y], q.P) || randD([x, y], q.P) < R * 0.7) p -= 4;
      const fall = U.boden ? gefaelle({ x, y }, R * 0.7, U) : 0;
      p -= fall * 5;
      if (so) p += 2.6 * (1 - schattig(x, y, so.az, so.el, U));
      // (a warm corner wants a wall that faces the sun)
      if (Z.wandHin != null && fest && fest.n)
        p += 3 * cos(atan2(fest.n[0], fest.n[1]) - rad(wahrZuPlan(U, Z.wandHin)));
      // cosy: something at one's back within 4 to 9 m, not in the middle of nowhere; quiet corners away from a house's fire
      const wand = eng < 9 ? 1 - abs(eng - R - 1.5) / 8 : 0;
      p += (Z.nah ?? 1) * max(0, wand);
      if (Z.sucht === 'bach') p += 3 - abs(bd - 6) * 0.5;
      const v = weiterBlick(x, y, U);
      p += v.frei / 14;
      if (Z.feuer) p -= eng < 5 ? 3 : 0;
      out.push({ x, y, p, bd, eng, fest, v });
    };
    if (Z.sucht === 'baum')
      for (const t of U.baeume || []) (t.h || 5) > 3 && (t.h || 5) < 13 && pruefP(t.x, t.y, { baum: t });
    else if (Z.sucht === 'wand')
      for (const { p, q, n, bau } of kanten(U, Z.dock)) {
        if (bau.key === 'pavillon' || bau.key === 'greenhouse') continue;
        const l = hypot(q[0] - p[0], q[1] - p[1]),
          t = Z.tief || 1.6;
        if (l < 2.4) continue;
        for (const s of l > 7 ? [0.5, 0.25, 0.75] : [0.5])
          pruefP(p[0] + (q[0] - p[0]) * s + n[0] * t, p[1] + (q[1] - p[1]) * s + n[1] * t, { bau, n });
      }
    const raster = () => {
      for (let x = K[0]; x <= K[1]; x += 1) for (let y = K[2]; y <= K[3]; y += 1) pruefP(x, y);
    };
    const fern = out.length > 0; // (candidates at trees or walls)
    if (!fern) raster();
    const best = [];
    // (first a place where nothing has to be left out, then one where a trifle is missing, then one that is narrower than the corner is long)
    let knappst = 0;
    waehle(out);
    if (!best.length) {
      const enger = out.slice();
      knapp = 0.55;
      out.length = 0;
      if (!fern) raster();
      waehle(out);
      knappst = 1;
      if (!best.length) waehle(enger);
      if (!best.length) waehle(out);
      // (no tree, no wall that would do: somewhere on free ground)
      if (!best.length && fern) {
        raster();
        waehle(out);
      }
    }
    return best;
    // the best that really hold the whole corner, not two of them side by side
    function waehle(L0) {
      L0.sort((a, b) => b.p - a.p);
      const dunkel = []; // (v27-insel: where a shrub that wants light would stand under a crown – only if there is nothing better)
      // (first those with a free view ahead; one that looks into a shrub only where there is no other)
      for (const offen of (U.straeucher || []).length ? [true, false] : [false]) {
        for (const q of L0.slice(0, offen ? 90 : 60)) {
          if (best.length >= n) break;
          if (best.some(b => hypot(b.x - q.x, b.y - q.y) < R * 1.6)) continue;
          const a = anker(id, q.x, q.y, U),
            w = a.az != null ? { az: a.az, wort: WORT.wand } : richtung(id, a.x, a.y, U);
          if (offen && zugestellt(a.x, a.y, blickVon(w.az), R, U)) continue;
          // (v26-zusammen: a canopy before a low eave stands free, up to a metre and a half from the wall – the corner is weighed where it will stand)
          const S = { x: a.x, y: a.y, az: w.az };
          if (a.fang === 'wand' && U.docke) U.docke(L, S);
          const r = setze(L, S, U, a.baum ? { baum: a.baum } : null);
          if (r.lv > (best.length ? 0 : knappst)) continue;
          (Z.hell && imDunkeln(r.pflanzen, U) ? dunkel : best).push({
            x: r2(a.x),
            y: r2(a.y),
            az: w.az,
            punkte: r2(q.p),
            text: ortText(a.x, a.y, U, q) + ' – ' + w.wort,
            lv: r.lv,
          });
        }
        if (!best.length && dunkel.length) best.push(...dunkel.slice(0, n));
        if (best.length) break;
      }
    }
  }
  const HIMMEL = [
    'nördlich',
    'nordöstlich',
    'östlich',
    'südöstlich',
    'südlich',
    'südwestlich',
    'westlich',
    'nordwestlich',
  ];
  function ortText(x, y, U, q = {}) {
    if (q.fest && q.fest.bau) return `an der Wand ${q.fest.bau.gen || 'von ' + q.fest.bau.name}`;
    if (q.fest && q.fest.baum) return q.fest.baum.name ? `unter ${q.fest.baum.name}` : 'unter einem Baum von heute';
    let b = null;
    for (const e of U.bauten || []) {
      const d = randD([x, y], e.P);
      if (!b || d < b.d) b = { d, e };
    }
    if (!b || b.d > 25) return 'mitten im Garten';
    const m = b.e.P.reduce((s, p) => [s[0] + p[0] / b.e.P.length, s[1] + p[1] / b.e.P.length], [0, 0]),
      a = n360((atan2(x - m[0], y - m[1]) * 180) / PI - (U.nord || 0));
    return `${round(b.d)} m ${HIMMEL[round(a / 45) % 8]} ${b.e.gen || 'von ' + b.e.name}`;
  }

  // ---------------------------------------------------------------- price and work ----------------------------------------------------------------
  // db: the planner's plants by id (their price from what they are) – without it a young tree 45 €, a shrub 14 €
  function kosten(L, db) {
    let eur = 0,
      std = 0,
      dinge = 0;
    for (const t of L.teile) {
      if (t.typ === 'ding') {
        for (const m of t.o.moebel) {
          const d = ding(m.d);
          eur += (d && d.preis) || 0;
          dinge++;
        }
        std += 0.35;
        continue;
      }
      const B = sagt(t.typ, t.o);
      eur += B.eur;
      std += B.std;
      dinge++;
    }
    for (const q of L.wand || []) {
      eur += ding(q.d).preis || 0;
      std += 0.5;
      dinge++;
    }
    for (const p of L.pflanzen) {
      const a = db && db.get ? db.get(p.id) : null;
      eur += a ? GBPROJ.pflanzEur(a) : 14;
      std += a && (a.schicht === 'baum' || a.schicht === 'kleinbaum') ? 1.5 : 0.4;
      dinge++;
    }
    return { eur: round(eur), std: round(std), dinge };
  }
  // hours in words a person plans with
  function aufwand(std) {
    if (std <= 2) return 'eine Stunde oder zwei';
    if (std <= 5) return 'ein Nachmittag';
    if (std <= 9) return 'ein Tag';
    if (std <= 18) return 'ein Wochenende';
    if (std <= 32) return 'ein Wochenende zu zweit';
    if (std <= 60) return 'zwei Wochenenden zu zweit';
    if (std <= 95) return 'eine Woche Urlaub zu zweit';
    if (std <= 170) return 'zwei Wochen Urlaub zu zweit';
    return 'ein Sommer an den Wochenenden, zu zweit';
  }
  const preisWort = e =>
    'etwa ' +
    (e < 100 ? round(e / 5) * 5 : e < 1000 ? round(e / 10) * 10 : round(e / 50) * 50).toLocaleString('de-DE') +
    ' €';

  return {
    // (a corner made round something another branch brings is there when that is)
    LISTE: GBSZDATEN.SZENEN.filter(z => !z.braucht || z.braucht.every(da)),
    GRUPPEN: GBSZDATEN.GRUPPEN,
    GROESSEN: ['klein', 'mittel', 'groß'],
    finde: id => BY.get(id) || null,
    baue,
    rezept, // v43-vor
    dazu, // planer-ideen
    setze,
    richtung,
    anker,
    plaetze,
    kosten,
    aufwand,
    preisWort,
    welt,
    lokal,
    ecken,
    formP,
    schub,
    schattig,
    weiterBlick,
    wandBei,
    blickVon,
    zugestellt,
    azZu,
    kit,
  };
})();
if (typeof window !== 'undefined') window.GBSZENEN = GBSZENEN;

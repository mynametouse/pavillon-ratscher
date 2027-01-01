// ===================== natur-ideen 8: where one stands to see a garden at its best (GBIDBLICK, pure) =====================
// Falko, 23.12.2026: „… um einfach mal ein Gefühl dafür zu bekommen, wie es ist, Zeit in dem Garten zu verbringen“. A garden drawn by the generator
// (gb_ideen.js), the site it was drawn for and the plant data → the place on foot from which the piece that carries it stands in the middle of the
// picture, with much of what is lovely round it and a path at one's feet. In the coordinates of the drawing (gg/gg_fertig.js turns them).
//   GBIDBLICK.platz(garten, { site, db, zeig: 'feuerrund', ausser: [x, y], sicht: 'vorn' | 'hinten', boden: (x, y) → z where the land falls, von: 'terrasse' }) → { x, y, yaw, w: how good it is } or null
//                              (von: not from round it, but from where one steps out of the house: the whole of a small garden lies before one)
//   GBIDBLICK.wahl(garten, { site, db, zeig: [st, st], mehr, sicht: { st: 'vorn' } })      V65: the two places to stand in a ready-made garden, the first the one „Hineingehen“ leads to
//   GBIDBLICK.lichter(garten)  how many things in it give light
//   GBIDBLICK.reste(garten, site, [platz …])  what of today's small things looks forgotten in a finished garden → their keys ('h:…')
import { GBFORM as F } from './gb_form.js';
import { GBNATUR as N } from './gb_natuerlich.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
export const GBIDBLICK = (() => {
  const RAD = Math.PI / 180,
    LICHT = /latern|licht|leucht|feuer|glaes|kette|kerze|fackel|lampe/,
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    r2 = v => Math.round(v * 100) / 100,
    n360 = a => ((a % 360) + 360) % 360,
    kompass = (a, b) => n360(Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD);
  // does the straight line a–b cross this outline?
  const quer = (a, b, Q) =>
    Q.some((p, i) => {
      const q = Q[(i + 1) % Q.length],
        o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
      return o(a, b, p) * o(a, b, q) < 0 && o(p, q, a) * o(p, q, b) < 0;
    });
  const was = it => (it.o && it.o.moebel && it.o.moebel[0] ? it.o.moebel[0].d : it.typ),
    lichter = g => g.items.filter(it => LICHT.test(was(it))).length;
  // what a free form is worth in the picture
  const WERT = {
    'beet-frei': 2,
    'teich-frei': 3,
    'hecke-frei': 0.8,
    'mauer-frei': 1.2,
    'wiese-frei': 0.7,
    'huegel-frei': 1.2,
  };
  // (v25-stimmig) what the picture is of: the thing that carries the piece – the fire, the table, the water –, not the middle of all that lies round it
  const HELD = {
      feuerrund: /feuer/,
      tafelrund: /tafel|tisch|garnitur|baumscheibe/,
      haengeplatz: /haengematte/,
      duftrund: /bank/,
      sternplatz: /liege|liegestuhl/,
      waldrand: /bank/,
      bachufer: /ufer-bank|ufer-tritte|bank/, // (a seat at the water, else the stones across it, else the bench above the bank)
      teichplatz: /^teich/,
      ruhebaum: /bank/,
      rueckzug: /wagen|baumhaus/,
      kiesgarten: /feuer/,
      // V56: the pieces of the design engine (entwurf/entwurf_dinge.js)
      'ent-kueche': /hochbeet/,
      'ent-wasser': /^teich/,
      'ent-ecke-feuerplatz': /feuer/,
      'ent-ecke-teich': /^teich/,
      'ent-ecke-trockenmauer': /bank/,
      'ent-ecke-rosenbogen': /rosenbogen/,
      'ent-ecke-haengematte': /haengematte/,
      'ent-matte': /haengematte/,
      'ent-ecke-kaffeetafel': /tafel/,
      'ent-ecke-kerzentisch': /tisch/,
      'ent-ecke-sueden': /garnitur/,
      'ent-ecke-bienenplatz': /bienenstock/,
      'ent-ecke-kraeuterspirale': /kraeuterspirale/,
    },
    // what is wide – a house, a round of four beds, borders on both sides of a lawn – needs more distance than a table
    WEIT = new Set([
      'rueckzug',
      'wegekreuz',
      'rabatten',
      'achse',
      'kuechengarten',
      'lichtung',
      'ent-kueche',
      'ent-bau',
    ]),
    // slender and as high as the eye: right before the thing one looks at it cuts the picture in two
    PFOSTEN = /laterne-haken|lichterkette|fackel|wegweiser/;
  // ---------------- (v25-stimmig) nothing right before the camera ----------------
  // A trunk an arm's length away filled a quarter of the picture of the family's garden, a wall a third of another, a post cut the laid table in two. So: within
  // VOR metres of the eye nothing upright stands in the field of view (half of it: FELD), and a wall further off closes a corner of the picture, not a third.
  const VOR = 2.5,
    FELD = 43,
    neben360 = (a, b) => Math.abs(((a - b + 540) % 360) - 180),
    STRAHLEN = Array.from({ length: 29 }, (_, i) => (i - 14) * 3);
  // metres from p in the compass direction a to the outline P, Infinity when the ray misses it
  function trifft(P, p, a) {
    const ux = Math.sin(a * RAD),
      uy = Math.cos(a * RAD);
    let t = Infinity;
    for (let i = 0; i < P.length; i++) {
      const q = P[i],
        z = P[(i + 1) % P.length],
        ex = z[0] - q[0],
        ey = z[1] - q[1],
        n = ux * ey - uy * ex;
      if (Math.abs(n) < 1e-9) continue;
      const s = ((q[0] - p[0]) * ey - (q[1] - p[1]) * ex) / n,
        v = ((q[0] - p[0]) * uy - (q[1] - p[1]) * ux) / n;
      if (s > 0 && v >= 0 && v <= 1) t = Math.min(t, s);
    }
    return t;
  }
  // what stands upright in a garden: the outlines of the houses (of today, and the planned ones – a tree house with its tree), trunks and posts as [x, y, r,
  // its own distance]
  function aufrecht(g, site, db) {
    const wand = site.buildings.map(b => ({ P: b.foot, it: null })),
      // (a young tree of today has few twigs: one may stand nearer to it)
      stab = [...site.trees.map(t => [t[0], t[1], 0.35]), ...(site.young || []).map(t => [t[0], t[1], 0.4, 1.5])];
    for (const q of g.pflanzen) {
      const p = db && db.byId.get(q.id);
      if (p && GPMODEL.isTree(p)) stab.push([q.x, q.y, 0.15]);
    }
    for (const it of g.items) {
      // (V56: a hedge as high as the eye closes the picture like a wall)
      if (it.typ === 'hecke-frei' && (it.o.h || 0) > 1.2)
        wand.push({ P: F.welt(it, F.umriss(it.o.f, { q: 0.5 })), it });
      // (V56: a drawn string of lights hangs between posts)
      if (it.typ === 'lichterkette-frei') for (const p of F.welt(it, it.o.f.p)) stab.push([p[0], p[1], 0.06]);
      if (it.o && it.o.f) continue;
      const a = it.az * RAD,
        ort = (x, y) => [it.x + x * Math.sin(a) - y * Math.cos(a), it.y + x * Math.cos(a) + y * Math.sin(a)],
        T = GBKAT.typ(it.typ),
        d = was(it);
      if (it.typ === 'ding') {
        if (/lichterkette/.test(d)) for (const x of [-2.05, 2.05]) stab.push([...ort(x, 0), 0.06]);
        else if (PFOSTEN.test(d)) stab.push([it.x, it.y, 0.05]);
        // (an oven, a hanging chair, a tall pot: as wide as they are)
        else if ((it.o.h || 0) > 1.15) stab.push([it.x, it.y, Math.max(it.o.w || 0, it.o.d || 0) / 2, undefined, it]);
      } else if (/insektenhotel|grill|ofen|dusche|kompost/.test(it.typ)) stab.push([it.x, it.y, 0.6, undefined, it]);
      else if (it.typ === 'rosenbogen')
        for (const x of [-0.5, 0.5]) stab.push([...ort(x * (it.o.w || 1.8), 0), 0.25]); // (with its rose)
      else if (T && (T.kind === 'haus' || T.kind === 'offen' || it.typ === 'schaukel')) {
        const B = GBBAU.build(it.typ, it.o),
          { hx, hy, ver = 0 } = (B && B.foot) || {};
        if (!hx) continue;
        // (with eaves, steps and railings)
        const x1 = hx + 0.5,
          y0 = -hy - 0.5,
          y1 = hy + ver + 0.9,
          E = [
            [-x1, y0],
            [x1, y0],
            [x1, y1],
            [-x1, y1],
          ].map(e => ort(...e));
        if (T.kind === 'haus') wand.push({ P: E, it });
        else for (const e of E) stab.push([...e, 0.1]);
      }
    }
    return { wand, stab };
  }
  // what has leaves at the height of the eye, as [x, y, radius]: the shrubs and small trees of the plan as they stand after ten years, the low crowns of today
  function laub(g, site, db) {
    const L = [...site.trees.filter(t => t[3] < 9), ...(site.busch || [])].map(t => [t[0], t[1], t[2] * 0.9]);
    for (const q of g.pflanzen) {
      const p = db && db.byId.get(q.id);
      if (!p) continue;
      const S = GPMODEL.sizeAt(p, 10);
      if (S.h > 1.3) L.push([q.x, q.y, S.w * 0.45]);
    }
    return L;
  }
  // metres from p in the direction a until one is in the leaves of q
  const insLaub = (q, p, a) => {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      b = dx * Math.sin(a * RAD) + dy * Math.cos(a * RAD),
      e = q[2] * q[2] - (dx * dx + dy * dy - b * b);
    if (e <= 0) return Infinity;
    const t = b - Math.sqrt(e);
    return t > 0 ? t : b + Math.sqrt(e) > 0 ? 0 : Infinity;
  };
  // 0 … 1: how much of the picture leaves close within four metres (a twig at its edge frames it, a crown before the eye darkens it)
  const laubAnteil = (L, p, yaw) =>
    STRAHLEN.filter(a => L.some(q => insLaub(q, p, yaw + a) < 4)).length / STRAHLEN.length;
  // stands anything of it nearer than `vor` in the picture one has from p?
  const davor = (A, p, yaw, vor = VOR, H = []) =>
    A.stab.some(q => {
      if (q[4] && H.includes(q[4])) return false;
      const d = weit(q, p);
      return (
        d - q[2] < Math.min(vor, q[3] ?? vor) &&
        neben360(kompass(p, q), yaw) < FELD + Math.asin(Math.min(1, q[2] / d)) / RAD
      );
    }) || A.wand.some(e => STRAHLEN.some(a => trifft(e.P, p, yaw + a) < vor));
  // 0 … 1: how much of the picture a wall closes that stands before or beside what one looks at (r: how far off that is)
  // (H: the things the picture is of – a caravan one looks at closes nothing)
  // (v26: an oven three steps off fills a third of the picture like a wall)
  const wandAnteil = (A, p, yaw, r, H) => {
    const W = A.wand.filter(e => !H.includes(e.it)),
      D = A.stab.filter(q => q[4] && q[2] >= 0.45 && !H.includes(q[4]));
    return (
      STRAHLEN.filter(
        a => W.some(e => trifft(e.P, p, yaw + a) < Math.max(6, r + 1)) || D.some(q => insLaub(q, p, yaw + a) < 5)
      ).length / STRAHLEN.length
    );
  };
  // 0 … 1: how much of what the picture is of stands behind an oven, a compost bin, a tall pot (its middle and both its ends)
  const punkte = H =>
      H.slice(0, 3).flatMap(it => {
        const a = it.az * RAD,
          b = ((it.o && it.o.w) || 0) / 2 - 0.1;
        return (b > 0.5 ? [0, -b, b] : [0]).map(x => [it.x + x * Math.sin(a), it.y + x * Math.cos(a)]);
      }),
    verdeckt = (A, p, Z, H) =>
      Z.filter(z =>
        A.stab.some(q => {
          const d = weit(q, p);
          return (
            q[4] &&
            !H.includes(q[4]) &&
            d < weit(z, p) - 0.3 &&
            neben360(kompass(p, q), kompass(p, z)) < Math.asin(Math.min(1, (q[2] + 0.15) / d)) / RAD
          );
        })
      ).length / Z.length;
  // 0 … 1: how much of the neighbours' yard stands behind m as seen from p
  const hof = (site, p, yaw) => {
    let v = 0;
    for (const da of [-16, -8, 0, 8, 16]) {
      const u = [Math.sin((yaw + da) * RAD), Math.cos((yaw + da) * RAD)];
      let t = 8;
      for (; t < 52; t += 2) if ((site.neigh || []).some(P => F.drin(P, p[0] + u[0] * t, p[1] + u[1] * t))) break;
      if (t < 52) v += (1 - t / 80) / 5;
    }
    return v;
  };
  // V65, 0 … 1: how much of the picture looks out of the garden with nothing before it – the neighbours' lawn, a yard, a field. In the general planner the first step
  // into one's new garden stood at its edge and showed a third of theirs. A house, a hedge, leaves on this side of the border hide it; the last stretch behind a far border counts little.
  // (a neighbour's house right behind the border hides it too: the walls round a yard)
  const hinaus = (G, A, B, dicht, nachbarn, p, yaw) =>
    !G || G.length < 3
      ? 0
      : [-32, -24, -16, -8, 0, 8, 16, 24, 32].reduce((s, da) => {
          const a = yaw + da,
            t = trifft(G, p, a);
          return t > 24 || A.wand.some(e => trifft(e.P, p, a) < t + 1) || [...dicht, ...nachbarn].some(P => trifft(P, p, a) < t + 1) || B.some(q => insLaub(q, p, a) < t + 1) // prettier-ignore
            ? s
            : s + (1 - t / 24) / 9;
        }, 0);
  // The lie of the land (the general planner, 31.12.2026): on a slope what one is shown lay over one's head, behind a bank or behind the railing on a wall. boden: (x, y) → the ground as it
  // is walked on, level places and stairs in it. → what that takes from the picture one has of m from p, r metres off, or null: hidden, or one would stand on an edge
  const AUGE = 1.6,
    KANTE = 0.9; // (from so high on a railing stands there: grund/formen/formen_gelaender.js)
  function gelaende(boden, p, m, r) {
    const z = boden(p[0], p[1]),
      auf = boden(m[0], m[1]) - z;
    for (let a = 0; a < 360; a += 45)
      if (Math.abs(boden(p[0] + 0.5 * Math.sin(a * RAD), p[1] + 0.5 * Math.cos(a * RAD)) - z) > 0.45) return null;
    let v = z,
      kante = 0;
    for (let t = 0.25; t < r - 0.4; t += 0.25) {
      const h = boden(p[0] + ((m[0] - p[0]) * t) / r, p[1] + ((m[1] - p[1]) * t) / r);
      if (h - z > AUGE + ((auf + 0.3 - AUGE) * t) / r) return null;
      if (Math.abs(h - v) > KANTE) kante = 1;
      v = h;
    }
    return 5 * Math.max(0, auf - 0.75) + 1.5 * Math.max(0, -auf - 1.6) + 8 * kante;
  }
  // the outline of the terrace: the one of the plan, else the one of today its table stands on
  function terrasse(g, site, von) {
    const T = g.items.filter(it => it.st === von),
      neu = T.find(it => it.typ === 'platz-frei'),
      alt = (site.belag || []).find(b => T.some(it => F.drin(b.P, it.x, it.y)));
    return neu ? F.welt(neu, F.umriss(neu.o.f, { q: 0.5 })) : alt ? alt.P : null;
  }
  // where one can stand on a terrace to look at m: every 40 cm, a step from its edge, not right before the thing
  function stehen(U, m) {
    const K = F.kasten(U),
      O = [];
    for (let x = K[0] + 0.2; x < K[1]; x += 0.4)
      for (let y = K[2] + 0.2; y < K[3]; y += 0.4) {
        const r = weit([x, y], m);
        if (r > 2.2 && r < 18 && F.drin(U, x, y) && F.abstand(U, x, y) > 0.3) O.push([x, y]);
      }
    return O;
  }
  // does p look back at the wall of this house, and is it near enough to fill the picture?
  const zurueck = (P, p) => {
      let t = 20,
        zu = null;
      for (let a = 0; a < 360; a += 5) {
        const d = trifft(P, [p.x, p.y], a);
        if (d < t) [t, zu] = [d, a];
      }
      return zu !== null && neben360(zu, p.yaw) < 52;
    },
    // the house one comes out of: the one the terrace lies along (of a yard it may stand on the neighbour's side of the border)
    hausAn = (U, site) =>
      [...site.buildings.map(b => b.foot), ...(site.neigh || [])]
        .map(P => [U.filter(q => Math.abs(F.abstand(P, q[0], q[1])) < 1.2).length, P])
        .reduce((a, b) => (b[0] > a[0] ? b : a), [0, null])[1];
  // The same place by day and in the evening (`abend` is not asked any more): one picture at two hours tells more than two pictures.
  // (liste: an array that takes every place that was weighed – to look at the choice)
  function platz(g, { site, db, zeig, ausser = null, sicht = '', liste = null, boden = null, von = '' }) {
    // (from the terrace: not what lies before the front door)
    const T0 = von ? terrasse(g, site, von) : null,
      dort = it => !T0 || !site.buildings.some(b => quer(F.mitte(T0), [it.x, it.y], b.foot)),
      haupt = von && !T0 ? [] : g.items.filter(it => it.st === zeig && dort(it));
    if (!haupt.length) return null;
    // sicht 'vorn': the seat itself from where it looks to; 'hinten': over the seat onto what it looks at (a pond)
    const sitz = sicht && haupt.find(it => /bank|sessel|liege|stuhl/.test(was(it))),
      front = sitz ? sitz.az - 90 : 0,
      seite = p => Math.abs(((kompass([sitz.x, sitz.y], p) - front + 540) % 360) - 180),
      alle = HELD[zeig] ? haupt.filter(it => HELD[zeig].test(was(it))) : [],
      // (of several the one at the water; two that stand apart make no middle)
      erst = alle.find(it => it.typ === 'ufer-bank') || alle.find(it => /^ufer/.test(it.typ)) || alle[0],
      held = alle.filter(it => weit([it.x, it.y], [erst.x, erst.y]) < 3.5),
      H = sitz && sicht === 'vorn' ? [sitz] : held.length ? held : haupt;
    const m = H.reduce((s, it) => [s[0] + it.x / H.length, s[1] + it.y / H.length], [0, 0]),
      E = N.umfeld(site),
      frei = g.items
        .filter(it => it.o && it.o.f)
        .map(it => {
          const U = F.welt(it, F.umriss(it.o.f, { q: 0.5 }));
          return { it, U, c: F.mitte(U) };
        }),
      fest = frei.filter(e => /^(beet|hecke|teich|mauer|huegel|zaun)-frei$/.test(e.it.typ)),
      wege = frei.filter(e => e.it.typ === 'weg-frei'),
      hoch = frei.filter(e => e.it.typ === 'wiese-frei' && ['hoch', 'mohn'].includes(e.it.o.wiese)),
      dinge = g.items.filter(it => !(it.o && it.o.f)),
      // houses and other things one cannot look through
      waende = dinge.filter(
        it =>
          !(it.o && it.o.moebel) &&
          it.typ !== 'rosenbogen' &&
          GBKAT.typ(it.typ) &&
          GBKAT.typ(it.typ).kind === 'haus' &&
          !H.includes(it)
      ),
      art = id => db && db.byId.get(id),
      stamm = [
        ...site.trees.map(t => [t[0], t[1], 0.5]),
        ...g.pflanzen.filter(p => art(p.id) && GPMODEL.isTree(art(p.id))).map(p => [p.x, p.y, 0.35]),
      ],
      busch = g.pflanzen.filter(p => art(p.id) && art(p.id).schicht === 'strauch').map(p => [p.x, p.y, 0.9]),
      baeume = [...stamm, ...busch],
      jung = (site.young || []).map(t => [t[0], t[1]]),
      heute = (site.things || []).filter(t => !/^(hecke|strauch|baum)$/.test(t[4])),
      randWeit = (t, p) => Math.hypot(Math.max(t[0] - p[0], 0, p[0] - t[1]), Math.max(t[2] - p[1], 0, p[1] - t[3])),
      pfosten = dinge
        .filter(it => PFOSTEN.test(was(it)))
        .flatMap(it => {
          if (!/lichterkette/.test(was(it))) return [[it.x, it.y]];
          const a = it.az * RAD;
          return [2.1, -2.1].map(t => [it.x + Math.sin(a) * t, it.y + Math.cos(a) * t]);
        })
        .concat(...g.items.filter(it => it.typ === 'lichterkette-frei').map(it => F.welt(it, it.o.f.p).map(p => [p[0], p[1]]))); // prettier-ignore
    const A = aufrecht(g, site, db),
      B = laub(g, site, db),
      // V65: the border of the general planner's plots, and the hedges along it, of today and of the plan (site.land: only there; Falko's garden names the yards one would see, site.neigh)
      grenze = site.land ? site.boundary : null,
      hecken = [
        ...(site.linien || []).filter(l => l.typ === 'hecke').flatMap(l => l.L.slice(1).map((q, i) => [l.L[i], q])),
        ...frei.filter(e => e.it.typ === 'hecke-frei').map(e => e.U),
      ],
      // (a bench under the old apple tree stands in its leaves: that tree hides nothing)
      dicht = B.filter(q => weit(q, m) > q[2] + 0.2),
      tafel = H.find(it => was(it) === 'tafel'),
      Z = punkte(H),
      // the seats and the main thing itself: nothing slender right before them either
      ziele = [...new Set([...(held.length ? H : []), ...haupt.filter(it => /bank|sessel|liege|stuhl/.test(was(it)))])];
    // (the pond of a part of a large plot is as wide as a house)
    const see = !!grenze && H.length === 1 && frei.some(e => e.it === H[0] && e.it.typ === 'teich-frei' && F.inhalt(e.U) > 40); // prettier-ignore
    // (round it in rings, or everywhere on the terrace)
    const T1 = grenze && !von ? terrasse(g, site, 'terrasse') : null,
      heim = T1 && hausAn(T1, site);
    const ringe = WEIT.has(zeig) || see ? [7, 8, 9.5, ...(zeig === 'rueckzug' ? [] : [11])] : [4.6, 5.4, 6.3, 7.4, 8.6],
      orte = von
        ? [[0, stehen(T0, m)]]
        : ringe.map(r => [r, Array.from({ length: 48 }, (_, i) => [m[0] + Math.sin(i * 7.5 * RAD) * r, m[1] + Math.cos(i * 7.5 * RAD) * r])]); // prettier-ignore
    // (mild: in a narrow garden no spot of the terrace keeps every rule. One stands there all the same and looks past a trunk, over a hedge)
    const suche = (vor, mild = false) => {
      let best = null;
      for (const [ring, P] of orte)
        for (const p of P) {
          const r = ring || weit(p, m),
            yaw = kompass(p, m),
            neben = q => Math.abs(((kompass(p, q) - yaw + 540) % 360) - 180);
          if (von && !mild && r < 3.4) continue;
          if (E.klar(p[0], p[1]) < (mild ? 0.45 : 0.7) || E.innen(p[0], p[1]) < (mild ? 0.7 : 1.2)) continue;
          if (fest.some(e => F.drin(e.U, p[0], p[1]) || (!mild && e.it.typ === 'hecke-frei' && quer(p, m, e.U)))) continue; // prettier-ignore
          if (sitz && (sicht === 'vorn' ? seite(p) > 48 : seite(p) < 128)) continue;
          // (nothing right before one's nose)
          if (
            dinge.some(it => {
              const d = weit([it.x, it.y], p);
              return mild ? d < 0.8 || (d < 1.6 && neben([it.x, it.y]) < 20) : d < 1.3 || (d < 2.3 && neben([it.x, it.y]) < 32); // prettier-ignore
            })
          )
            continue;
          if (site.buildings.some(b => quer(p, m, b.foot))) continue;
          // (V56: … nor a thing of today: the drawbar of the caravan, a stack of planks; the shrubs among them frame a picture)
          if (heute.some(t => randWeit(t, p) < 1.9 && neben([(t[0] + t[1]) / 2, (t[2] + t[3]) / 2]) < 62)) continue;
          if (waende.some(it => (!mild && N.randD([p, m], it.x, it.y, true) < 2.2) || weit([it.x, it.y], p) < 3)) continue; // prettier-ignore
          if (baeume.some(t => (!mild && N.randD([p, m], t[0], t[1], true) < t[2]) || weit(t, p) < (mild ? 1 : 1.6))) continue; // prettier-ignore
          if (ausser && weit(ausser, p) < 2.5) continue;
          if (!mild && davor(A, p, yaw, vor, H)) continue;
          if (!mild && dicht.some(q => insLaub([q[0], q[1], q[2] * 0.75], p, yaw) < r - 0.5)) continue;
          // (on a plot nobody has seen before the least bad place may have been one with one's head in a shrub)
          if (grenze && B.some(q => weit(q, p) < q[2] + (mild ? 0 : 0.3))) continue;
          const schief = boden ? gelaende(boden, p, m, r) : 0;
          if (schief === null) continue;
          const imBild = (x, y, von = 1.5, bis = 17) => {
            const d = weit([x, y], p);
            return d > von && d < bis && neben([x, y]) < 33 ? 1 - 0.035 * d : 0;
          };
          let w = 0;
          for (const it of dinge)
            w += imBild(it.x, it.y) * (it.typ === 'rosenbogen' ? 3 : LICHT.test(was(it)) ? 1.5 : 1);
          for (const e of frei) w += imBild(e.c[0], e.c[1], 1) * (WERT[e.it.typ] || 0);
          // trees and shrubs behind it hold the picture together, before it they are in the way; a trunk close by fills half of it
          for (const t of g.pflanzen) {
            const d = weit([t.x, t.y], p);
            w += imBild(t.x, t.y) * (d > r + 1.5 ? 1 : 0.3);
          }
          for (const t of stamm) {
            const d = weit(t, p);
            if (d < 5 && neben(t) < 36) w -= (5 - d) * 1.6;
          }
          // a post or a young tree between here and there, right in the line of sight
          for (const q of [...pfosten, ...jung]) {
            const d = weit(q, p);
            if (d < r - 0.6 && neben(q) < 26) w -= 4 * (1 - neben(q) / 26);
          }
          // the few twigs of a young tree of today, near the eye, are a whole bush
          for (const q of jung) {
            const d = weit(q, p);
            if (d < 4.5 && neben(q) < 50) w -= 1.6 * (4.5 - d);
          }
          for (const q of [...jung, ...pfosten])
            if (
              ziele.some(z => weit(q, p) < weit([z.x, z.y], p) && neben360(kompass(p, q), kompass(p, [z.x, z.y])) < 7)
            )
              w -= 4.5;
          // (a twig in the corner is welcome, a quarter of the picture in dark leaves is not)
          w -= 22 * Math.max(0, laubAnteil(B, p, yaw) - 0.08);
          w -= 4.5 * hof(site, p, yaw);
          const aus = hinaus(grenze, A, B, hecken, site.neigh || [], p, yaw);
          w -= 14 * aus + schief;
          // (whoever comes out of the house does not want to see it: the same piece from its other side)
          if (heim && zurueck(heim, { x: p[0], y: p[1], yaw })) w -= 6;
          // a long table is looked at along its length, the lights on both sides
          if (tafel && Math.min(neben360(yaw, tafel.az), neben360(yaw, tafel.az + 180)) < 25) w += 2.2;
          // arches are for walking through: they stand one behind the other
          if (zeig === 'bogenweg')
            w += 2.5 * dinge.filter(it => it.typ === 'rosenbogen' && neben([it.x, it.y]) < 14).length;
          w -= 12 * wandAnteil(A, p, yaw, r, H);
          w -= 14 * verdeckt(A, p, Z, H);
          if (wege.some(e => F.drin(e.U, p[0], p[1]))) w += 2;
          // tall beds between here and there hide it
          for (const e of fest) if (e.it.typ === 'beet-frei' && quer(p, m, e.U)) w -= 2.4;
          if (hoch.some(e => F.drin(e.U, p[0], p[1]))) w -= 2.5;
          // (true headings: the garden's own „up“ points 23.5° east of north) – towards the last glow, not into the low sun of the afternoon
          const echt = n360(yaw + 23.5);
          if (echt > 285 && echt < 350) w += 0.8;
          // (v25-stimmig: the planner opens in the light of ten past four in June – the sun stands at 250°, 45° high)
          w -= 1.6 * Math.max(0, 1 - neben360(echt, 250) / 48);
          w -= 0.12 * Math.abs(r - 6);
          if (liste) liste.push({ w: r2(w), x: r2(p[0]), y: r2(p[1]), yaw: Math.round(yaw), r });
          if (!best || w > best.w) best = { w, p, yaw, aus };
        }
      return best;
    };
    // (where there is no such place – a garden built up to the last corner – a little nearer)
    let best = suche(VOR) || suche(1.6) || suche(0.5);
    const mild = !best && !!von;
    if (mild) best = suche(0.5, true);
    return best ? { x: r2(best.p[0]), y: r2(best.p[1]), yaw: Math.round(best.yaw), w: r2(best.w), aus: r2(best.aus), ...(mild && { mild }) } : null; // prettier-ignore
  }
  // V65: on a plot of the general planner nobody has looked before where the template's own piece ends up. A forest garden's clearing lay at the foot of a wall behind the garage, and the first step
  // into the new garden showed that wall and the neighbours' lawn. A piece that can be looked at stays the first (GUT); else one arrives where this garden is at its best (mehr: its other pieces;
  // none in Falko's garden, there the photos of the cards are taken from these places)
  const GUT = 6,
    HEIM = 15;
  function wahl(g, { site, db, zeig, mehr = null, sicht = null, boden = null }) {
    const wo = (st, von = '') =>
        platz(g, { site, db, zeig: st, sicht: (!von && sicht && sicht[st]) || '', boden, von }),
      L = zeig.map(st => wo(st));
    if (!mehr) return L;
    // Whoever arrives wants to see the garden, not the wall of the house behind him: between walls the picture is the one from the terrace into the garden
    const U = terrasse(g, site, 'terrasse'),
      P = U && hausAn(U, site),
      heim = p => !!P && zurueck(P, p);
    // (on a large plot the template's own piece stays the first, the house behind it is far off)
    if (L[0] && L[0].w >= GUT && !(g.klein && heim(L[0]))) return L;
    const alle = [...new Set([...zeig, ...mehr])],
      T = alle.filter(st => st !== 'terrasse').map(st => wo(st, 'terrasse')),
      R = alle.map((st, i) => L[zeig.indexOf(st)] || (i < zeig.length ? null : wo(st))),
      da = [...R, ...T].some(Boolean) ? [...R, ...T] : [wo('ent-beet', 'terrasse')], // (the tiniest yard: into its green)
      // (the terrace itself is what one knows already: only where nothing else can be shown)
      sitz = R[alle.indexOf('terrasse')],
      wert = new Map(da.filter(Boolean).map(p => [p, p.w + (p.mild ? -4 : T.includes(p) ? 2 : (heim(p) ? -HEIM : 0) - (p === sitz ? 5 : 0))])), // prettier-ignore
      M = [...wert.keys()].sort((a, b) => wert.get(b) - wert.get(a));
    return M.length ? [M[0], M.find(q => weit([q.x, q.y], [M[0].x, M[0].y]) > 3) || M[0]] : L;
  }
  // ---------------- what of today looks forgotten in a finished garden ----------------
  // The lead, 23.12.2026: two holes dug for trees lay open in every ready-made garden, a washing post and a plastic chair stood before the laid table, blue
  // tarpaulins at the end of every main way. In the garden of today they belong; in a finished one nothing lies about (v26: wherever one looks from – one walks
  // through it, too). The old fire place goes only where one looks at it: from the places to stand and from the seats. The houses, the caravan with its roof, the
  // slab, the tables and benches of today stay. „Wie heute“ brings every one of them back.
  const IMMER = new Set(['h:pflanzloecher', 'h:kram', 'h:waesche', 'h:liegestuhl', 'h:tank', 'h:bretter']),
    LOSE = new Set(['h:feuerstelle']);
  function reste(g, site, orte = []) {
    const klein = site.klein || [],
      augen = [
        ...orte.filter(Boolean).map(p => ({ p: [p.x, p.y], a: p.yaw, halb: 43, bis: 15 })),
        // (the front of a seat: its heading less a quarter turn)
        ...g.items
          .filter(it => !(it.o && it.o.f) && /bank|stuhl|sessel|liege|haengematte/.test(was(it)))
          .map(it => ({ p: [it.x, it.y], a: it.az - 90, halb: 32, bis: 11 })),
      ],
      sieht = (e, P) => {
        const m = F.mitte(P),
          d = weit(e.p, m),
          a = kompass(e.p, m);
        return (
          d < e.bis &&
          (neben360(a, e.a) < e.halb || P.some(q => neben360(kompass(e.p, q), e.a) < e.halb)) &&
          !site.buildings.some(b => !F.drin(b.foot, e.p[0], e.p[1]) && trifft(b.foot, e.p, a) < d - 0.4)
        );
      };
    // (h:kram: the tarpaulins and sacks at the workshop, werk/platz_kram.js – the generator does not plan round them, so the site need not know them)
    return [
      'h:kram',
      ...klein.filter(k => IMMER.has(k.key) || (LOSE.has(k.key) && augen.some(e => sieht(e, k.P)))).map(k => k.key),
    ];
  }
  return { platz, wahl, lichter, reste, davor: (g, site, db, p) => davor(aufrecht(g, site, db), [p.x, p.y], p.yaw) };
})();
if (typeof window !== 'undefined') window.GBIDBLICK = GBIDBLICK;

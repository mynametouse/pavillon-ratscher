// ===================== planer: railings where the ground drops, handrails beside steps (FORMENGELAENDER, pure) =====================
// Where one could fall more than a metre the building laws ask for a railing, 90 cm high, with gaps no wider than 12 cm (Musterbauordnung § 38 and those of the states; sources:
// docs/planer/formen.md). How far it goes down is known to the walls of a level area and of steps (formen_typen.js miss): the railing stands on their upper side, and as those
// walls open where a way goes through, so does it. A handrail beside steps lies 88 cm over their front edges and begins a foot before the first (DIN 18040).
//   FORMENGELAENDER.ARTEN                     kind → { name, text }
//   FORMENGELAENDER.ab(state)                 a drop of more than this needs one (m), in the garden's own state if none is named
//   FORMENGELAENDER.wehren(things)            what of a draft keeps one from an edge as well as a railing would: its hedges, fences and walls → [[[x, y] …] …] on the plot
//   FORMENGELAENDER.gehbar(things)            what of a draft one walks, sits and plays on: its ways, places, lawns, decks → their outlines on the plot. Above a wall that holds the hill
//                                             a railing stands only where some of that comes near its edge (formen_typen.js miss)
//   FORMENGELAENDER.strecken(mauern, dick)    → [[{ x, y, z } …] …] where a railing stands: its posts, z the ground at their foot       mauern: formen_typen.js miss
//   FORMENGELAENDER.wand(K, o, mauern, dick, B)   builds it, into the kit K of gb_bau.js → the same runs
//   FORMENGELAENDER.hand(K, o, steps, b, frei, B)   the handrail beside steps (FORMENSTUFEN.stufen) of a way b wide, on o.seite of whoever goes down; not where one of the runs
//                                             frei stands beside them already
import { GBFORM } from '../../gbau/gb_form.js';
import { GBLINIE } from '../../gbau/gb_linie.js';
import { FORMENMAUER } from './formen_mauer.js';
export const FORMENGELAENDER = (() => {
  const { abs, max, min, ceil, hypot, atan2, round, PI } = Math,
    HOCH = 0.95, // its upper edge over the ground
    HAND = 0.88, // … over the front edge of a step
    FELD = 1.4, // posts no further apart
    LUFT = 0.108, // between two bars
    INNEN = 0.09, // so far from the edge of a level area it stands
    WEITER = 0.5, // it goes on this far past the place where the drop is a metre …
    AUS = 0.7, // … and on along the same edge to where that is no more than so much of it: a single piece in the middle of an edge helps nobody
    KURZ = 0.8; // shorter than this none is set up
  const ARTEN = {
    stahl: { name: 'Stahl', text: 'schlanke Stäbe, wo es tief hinuntergeht' },
    holz: { name: 'Holz', text: 'Pfosten und Stäbe aus Lärche, wo es tief hinuntergeht' },
    aus: { name: 'Keins', text: 'nur wo niemand hinkommt' },
  };
  const abstand = (a, b) => hypot(b.x - a.x, b.y - a.y);

  // ---------------- where it stands ----------------
  // more than a metre as the Musterbauordnung has it, in Bavaria more than half of one (Art. 36 BayBO)
  const ab = (land = ((globalThis.GRUNDSTUECK || {}).ort || {}).bundesland) => (land === 'BY' ? 0.5 : 1);
  const GERADE =
      /^(hecke|wildhecke|zaun|sichtschutz|stabmatte|jaegerzaun|lattenzaun|koppelzaun|weidenzaun|trockenmauer)$/,
    LINIE = /^(hecke|zaun|mauer)-frei$/;
  function wehren(dinge) {
    const aus = [];
    for (const it of dinge) {
      const o = (it && it.o) || {},
        f = it && LINIE.test(it.typ) && GBFORM.ok(o.f, 'linie');
      if (!it || !(f || GERADE.test(it.typ)) || !((o.h ?? 1.2) >= 0.85)) continue;
      const w = (o.w ?? 6) / 2;
      aus.push(GBFORM.welt(it, f ? GBFORM.kurve(f.p, false, 0.5) : [[-w, 0], [w, 0]]).map(q => [q[0], q[1]])); // prettier-ignore
    }
    return aus;
  }
  // (the law asks for a railing where „Flächen, die im Allgemeinen zum Begehen bestimmt sind“ end: a slope of meadow and shrubs above a wall is none)
  const GEHFLAECHE = /^(platz|weg|rasen)-frei$/,
    GEHKASTEN = /^(sitzplatz|holzdeck|rasen|kies|platten|trittsteine|mulchweg|hangterrasse|sandkasten|boulebahn|pergola|sitzpavillon|laube|laube-veranda|sauna-veranda)$/; // prettier-ignore
  function gehbar(dinge) {
    const aus = [];
    for (const it of dinge) {
      const o = (it && it.o) || {},
        weg = it && it.typ === 'weg-frei',
        f = it && GEHFLAECHE.test(it.typ) && GBFORM.ok(o.f, weg ? 'linie' : 'flaeche'),
        [w, d] = [(o.w ?? 3) / 2, (o.d ?? 3) / 2];
      if (f) aus.push(GBFORM.welt(it, weg ? GBFORM.band(GBFORM.kurve(f.p, false, 0.4), f.b || 1.2).P : GBFORM.kurve(f.p, true, 0.4)).map(q => [q[0], q[1]])); // prettier-ignore
      else if (it && GEHKASTEN.test(it.typ)) aus.push(GBFORM.welt(it, [[-w, -d], [w, -d], [w, d], [-w, d]]).map(q => [q[0], q[1]])); // prettier-ignore
    }
    return aus;
  }
  // is there something of that (wehr: [[x0, y0, x1, y1] …]) up here between one and the edge at q, no further off than a step? (rein: +1 the upper ground lies against the normal)
  const gewehrt = (q, wehr, rein) =>
    wehr.some(([x0, y0, x1, y1]) => {
      const [dx, dy] = [x1 - x0, y1 - y0],
        t = max(0, min(1, ((q.x - x0) * dx + (q.y - y0) * dy) / (dx * dx + dy * dy || 1))),
        [u, v] = [x0 + dx * t - q.x, y0 + dy * t - q.y];
      return hypot(u, v) < 0.9 && (u * q.nx + v * q.ny) * rein < 0.3 && abs(u * q.ny - v * q.nx) < 0.35;
    });
  function strecken(mauern, dick, innen = INNEN, tief = ab(), wehr = []) {
    const aus = [];
    for (const M of mauern || []) {
      // the whole edge, hand by hand, over its corners
      const Q = FORMENMAUER.bahn(M, M.seite === 'tal' ? -innen : dick + INNEN).flatMap(X => {
          const n = max(1, ceil(X.G / 0.1));
          return Array.from({ length: n + 1 }, (_, i) => {
            const s = (X.G * i) / n,
              q = X.at(s);
            return { X, s, h: wehr.length && gewehrt(q, wehr, M.seite === 'tal' ? 1 : -1) ? 0 : q.kopf - q.fuss };
          });
        }),
        T = [];
      let l = 0; // (metres from its beginning)
      Q.forEach((q, i) => (q.l = l += i && Q[i - 1].X === q.X ? q.s - Q[i - 1].s : 0));
      for (let i = 0; i < Q.length; i++) {
        if (Q[i].h <= tief) continue;
        let [a, b] = [i, i];
        while (a > 0 && Q[a - 1].h > tief * AUS) a--;
        while (b < Q.length - 1 && Q[b + 1].h > tief * AUS) b++;
        const v = T[T.length - 1];
        if (v && Q[a].l - Q[v[1]].l < 1.2) v[1] = b;
        else T.push([a, b]);
        i = b;
      }
      for (const [a, b] of T) {
        const R = [];
        for (const X of new Set(Q.slice(a, b + 1).map(q => q.X))) {
          const S = Q.slice(a, b + 1).filter(q => q.X === X),
            s0 = max(0, S[0].s - (S[0] === Q[a] ? WEITER : 0)),
            s1 = min(X.G, S[S.length - 1].s + (S[S.length - 1] === Q[b] ? WEITER : 0)),
            m = max(1, ceil((s1 - s0) / FELD - 1e-6));
          if (s1 - s0 < 0.3) continue;
          R.push(Array.from({ length: m + 1 }, (_, i) => (q => ({ x: q.x, y: q.y, z: q.kopf }))(X.at(s0 + ((s1 - s0) * i) / m)))); // prettier-ignore
        }
        // (a post or two at the end of an edge that is no longer than a step keep nobody back)
        if (R.reduce((l, S) => l + abstand(S[0], S[S.length - 1]), 0) >= KURZ) aus.push(...R);
      }
    }
    return aus;
  }

  // ---------------- its pieces ----------------
  const HOLZ = k => GBLINIE.ton(k, 'neu'),
    STAHL = [1, 1, 1];
  // an upright bar of four sides, open below and above: there are many of them, both ends lie in the rails
  function stab(N, x, y, z0, z1, [ux, uy], b, d, c) {
    const E = [[-b, -d], [b, -d], [b, d], [-b, d]].map(([s, t]) => [x + (ux * s - uy * t) / 2, y + (uy * s + ux * t) / 2]); // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const [p, q] = [E[i], E[(i + 1) % 4]];
      FORMENMAUER.blatt(N, [[...p, z0], [...q, z0], [...q, z1], [...p, z1]], c); // prettier-ignore
    }
  }
  const pfosten = (N, p, z0, z1, d, k, holz) =>
    GBLINIE.riegel(N, [p.x, p.y, z0], [p.x, p.y, z1], k, { b: d, h: d, ton: holz ? HOLZ(k) : STAHL });
  function feld(N, NS, a, b, holz, k) {
    const l = abstand(a, b),
      u = [(b.x - a.x) / l, (b.y - a.y) / l],
      an = (s, h) => [a.x + u[0] * s, a.y + u[1] * s, a.z + ((b.z - a.z) * s) / l + h],
      [p, d] = holz ? [0.09, 0.04] : [0.045, 0.016], // the posts, the bars
      n = max(0, ceil((l - p - LUFT) / (LUFT + d) - 1e-6)),
      schritt = (l - p - n * d) / (n + 1) + d;
    // the rail one leans on, the one below, the bars between them
    if (holz) {
      GBLINIE.riegel(N, an(0, HOCH - 0.02), an(l, HOCH - 0.02), k + 1, { b: 0.12, h: 0.04, ton: HOLZ(k + 1) });
      GBLINIE.riegel(N, an(0.02, 0.1), an(l - 0.02, 0.1), k + 2, { b: 0.045, h: 0.07, ton: HOLZ(k + 2) });
    } else {
      GBLINIE.riegel(NS, an(0, HOCH - 0.015), an(l, HOCH - 0.015), k + 1, { b: 0.05, h: 0.03, ton: STAHL });
      GBLINIE.riegel(NS, an(0.02, 0.09), an(l - 0.02, 0.09), k + 2, { b: 0.03, h: 0.03, ton: STAHL });
    }
    for (let i = 0; i < n; i++) {
      const s = p / 2 + schritt * (i + 1) - d / 2,
        [x, y, z] = an(s, 0);
      stab(holz ? N : NS, x, y, z + 0.09, z + HOCH - 0.03, u, d, holz ? 0.025 : d, holz ? HOLZ(k + 7 + i) : STAHL);
    }
  }
  const lage = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: (atan2(b.y - a.y, b.x - a.x) * 180) / PI });
  const art = o => (ARTEN[o.gel] ? o.gel : 'stahl');
  function teile(K, N, NS, bt) {
    GBLINIE.teil(K, 'ln_holz', N, { ph: 3, bt });
    GBLINIE.teil(K, 'anthrazit', NS, { ph: 3, bt });
  }

  function wand(K, o, mauern, dick, B = {}, innen = INNEN) {
    const a = art(o),
      S = a === 'aus' ? [] : strecken(mauern, dick, innen, undefined, (o.erd && o.erd.wehr) || []);
    if (!S.length) return [];
    const holz = a === 'holz',
      [N, NS] = [GBLINIE.netz(), GBLINIE.netz()],
      da = []; // (two runs share the post at their corner)
    let lang = 0;
    S.forEach((P, i) => {
      P.forEach((p, j) => {
        if (!da.some(q => abstand(p, q) < 0.05)) {
          pfosten(holz ? N : NS, p, p.z - 0.25, p.z + HOCH - 0.03, holz ? 0.09 : 0.045, 5 + i * 31 + j * 3.7, holz);
          da.push(p);
        }
        if (!j) return;
        const q = P[j - 1],
          l = abstand(q, p);
        feld(N, NS, q, p, holz, 11 + i * 47 + j * 5.3);
        lang += l;
        K.C.push([-l / 2, l / 2, -0.03, 0.03, min(p.z, q.z), max(p.z, q.z) + HOCH, lage(q, p)]);
      });
    });
    teile(K, N, NS, 'Geländer');
    K.fl('Garten', holz ? 'Geländer aus Lärche mit Stäben' : 'Geländer aus Stahl mit Stäben', round(lang * 10) / 10, 'm'); // prettier-ignore
    B.gelaender = { art: a, lang };
    return S;
  }

  // ---------------- beside steps ----------------
  function hand(K, o, stufen, b, frei = [], B = {}) {
    const a = art(o);
    if (a === 'aus' || !stufen.length) return;
    const holz = a === 'holz',
      [N, NS] = [GBLINIE.netz(), GBLINIE.netz()],
      laeufe = [...new Set(stufen.map(q => q.lauf))].map(l => stufen.filter(q => q.lauf === l).sort((p, q) => q.oben - p.oben)), // prettier-ignore
      // (one step alone needs no rail, unless there is nothing else)
      viele = laeufe.some(L => L.length > 1) ? laeufe.filter(L => L.length > 1) : laeufe,
      neben = b / 2 + 0.06;
    let lang = 0;
    for (const v of { links: [1], rechts: [-1], beide: [1, -1] }[o.seite] || [-1]) {
      // a place beside step q, s metres further down than its front edge: across the way to the left of whoever goes down
      const ort = (q, s, z) => {
        const { x, y, u } = q.ort(q.s + q.dir * s);
        return { x: x - u[1] * q.dir * v * neben, y: y + u[0] * q.dir * v * neben, z };
      };
      const Z = viele.map(L => {
        const [e, l] = [L[0], L[L.length - 1]],
          tritt = min(l.lang, 0.35);
        return [
          { ...ort(e, -0.3, e.oben), fuss: e.oben },
          ...L.map(q => ({ ...ort(q, 0, q.oben), fuss: q.unten })),
          { ...ort(l, tritt, l.unten), fuss: l.unten },
          { ...ort(l, tritt + 0.15, l.unten), fuss: l.unten, aus: true },
        ];
      });
      // flights with only a short level piece between them share one rail
      const R = [];
      Z.sort((p, q) => q[0].z - p[0].z).forEach(P => {
        const w = R[R.length - 1],
          e = w && w[w.length - 1];
        if (e && abstand(e, P[0]) < 1.2 && P[0].z - e.z < 0.3) w.push(...P);
        else R.push([...P]);
      });
      for (const [r, P] of R.entries()) {
        const mitte = P[P.length >> 1];
        if (frei.some(S => S.some((q, j) => j && zurStrecke(mitte, S[j - 1], q) < 0.45))) continue;
        const L = P.map(p => [p.x, p.y, p.z + HAND]),
          k = 3 + r * 17 + v;
        if (holz) GBLINIE.rohr(N, L, 0.024, { n: 8, ton: HOLZ(k) });
        else GBLINIE.rohr(NS, L, 0.021, { n: 8, ton: STAHL });
        // posts: at both ends and no further apart than a field
        let seit = 1e9;
        P.forEach((p, j) => {
          if (j) {
            const l = abstand(P[j - 1], p);
            seit += l;
            lang += l;
            if (l > 0.05) K.C.push([-l / 2, l / 2, -0.025, 0.025, min(p.fuss, P[j - 1].fuss), max(p.z, P[j - 1].z) + HAND, lage(P[j - 1], p)]); // prettier-ignore
          }
          const naechster = P[j + 1] ? abstand(p, P[j + 1]) : 1e9;
          if (p.aus || (seit + naechster <= FELD - 0.1 && j < P.length - 2)) return;
          pfosten(holz ? N : NS, p, p.fuss - 0.25, p.z + HAND - 0.015, holz ? 0.07 : 0.04, k + j * 3.1, holz);
          seit = 0;
        });
      }
    }
    teile(K, N, NS, 'Handlauf');
    if (lang) K.fl('Garten', holz ? 'Handlauf aus Lärche mit Pfosten' : 'Handlauf aus Stahl mit Pfosten', round(lang * 10) / 10, 'm'); // prettier-ignore
    B.handlauf = { art: a, lang };
  }
  function zurStrecke(p, a, b) {
    const [dx, dy] = [b.x - a.x, b.y - a.y],
      t = max(0, min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
  }
  return { ARTEN, ab, wehren, gehbar, HOCH, HAND, strecken, wand, hand };
})();

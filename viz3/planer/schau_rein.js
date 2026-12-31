// planer: the show while a garden loads (SCHAU) – one's own plot as a small model, in numbers (SCHAUREIN, pure).
// Falko, 31.12.2026, 19:27: „Entwickle einen coolen, interessanten Ladebildschirm der die User in Stimmung bringt und vllt. gleichzeitig erklärt wie der Planer funktioniert, aber kurzweilig“
//   SCHAUREIN.modell(paket, geplant, seite) → M   (a house may bring how it looks: haus.bild = { wohn, kamin, wand, dach: colours }) what schau_bild.js draws: { rand, eben: [a, b, c] (the ground as one slope), haeuser, baeume, hecken …, orte: where the scenes play, psi }
//                                                 geplant: RISS.geplant(paket), what somebody has planned already; seite: heading of the side one looks from (pruefer/blick_von_oben.js)
//   SCHAUREIN.SZENEN                              [{ id, ms, satz, wo?, finger? }]: the programme, one short sentence each and where that is in the planner
//   SCHAUREIN.ablauf(ab, n)                       [{ id, von, bis, satz, wo }]: the plot rises, then n scenes from number ab on (who comes again sees the next ones)
//   SCHAUREIN.sonne(lat, h) → [east, north, up]   the sun on 1 June, h: the clock's hour
export const SCHAUREIN = (() => {
  const { min, max, hypot, sin, cos, abs, PI, floor } = Math;
  const klemm = (v, a, b) => max(a, min(b, v));
  // ---------------- outlines ----------------
  const inhalt = P => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0), // prettier-ignore
    links = P => (inhalt(P) < 0 ? [...P].reverse() : P),
    mitte = P => {
      const F = inhalt(P);
      if (abs(F) < 1e-6) return [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length]; // prettier-ignore
      let x = 0,
        y = 0;
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length],
          k = a[0] * b[1] - b[0] * a[1];
        ((x += (a[0] + b[0]) * k), (y += (a[1] + b[1]) * k));
      });
      return [x / (6 * F), y / (6 * F)];
    },
    drin = (P, x, y) => {
      let j = false;
      for (let i = 0, k = P.length - 1; i < P.length; k = i++)
        if (P[i][1] > y !== P[k][1] > y && x < ((P[k][0] - P[i][0]) * (y - P[i][1])) / (P[k][1] - P[i][1]) + P[i][0]) j = !j; // prettier-ignore
      return j;
    },
    zurSeite = (a, b, x, y) => {
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        t = klemm(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1), 0, 1);
      return [a[0] + ux * t, a[1] + uy * t];
    },
    naechster = (P, x, y, offen) => {
      let d = 1e9,
        q = P[0];
      for (let i = 0; i < P.length - (offen ? 1 : 0); i++) {
        const c = zurSeite(P[i], P[(i + 1) % P.length], x, y),
          e = hypot(c[0] - x, c[1] - y);
        if (e < d) ((d = e), (q = c));
      }
      return { d, q };
    };
  // numbers that look like chance and are the same every time
  const wuerfel = a => () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // the ground of the plot as one slope: z = a·x + b·y + c (least squares over the grid of the packet)
  function ebene(p) {
    const G = p.gelaende;
    if (!G || !G.z || !G.nx) return [0, 0, 0];
    let n = 0,
      sx = 0,
      sy = 0,
      sz = 0,
      xx = 0,
      yy = 0,
      xy = 0,
      xz = 0,
      yz = 0;
    const s = max(1, floor(Math.sqrt((G.nx * G.ny) / 4000)));
    for (let j = 0; j < G.ny; j += s)
      for (let i = 0; i < G.nx; i += s) {
        const x = G.x0 + i * G.schritt,
          y = G.y0 + j * G.schritt;
        if (!drin(p.grenze, x, y)) continue;
        const z = G.z[j * G.nx + i] / 100;
        n++, (sx += x), (sy += y), (sz += z), (xx += x * x), (yy += y * y), (xy += x * y), (xz += x * z), (yz += y * z); // prettier-ignore
      }
    if (n < 4) return [0, 0, 0];
    const cxx = xx - (sx * sx) / n,
      cyy = yy - (sy * sy) / n,
      cxy = xy - (sx * sy) / n,
      cxz = xz - (sx * sz) / n,
      cyz = yz - (sy * sz) / n,
      D = cxx * cyy - cxy * cxy;
    if (abs(D) < 1e-6) return [0, 0, sz / n];
    const a = klemm((cxz * cyy - cyz * cxy) / D, -0.45, 0.45),
      b = klemm((cyz * cxx - cxz * cxy) / D, -0.45, 0.45);
    return [a, b, (sz - a * sx - b * sy) / n];
  }
  // ---------------- a roof: flat faces [[x, y, z above the ground] …], and the outline with the height of its walls: P [[x, y, top] …] ----------------
  function dach(d) {
    const P = links(d.grundriss.map(q => [q[0], q[1]])),
      T = klemm(d.traufe || (d.first ? d.first * 0.7 : 2.6), 1.6, 30),
      F = max(T, d.first || T),
      c = mitte(P),
      weit = hypot(...P.reduce((m, q) => (hypot(q[0] - c[0], q[1] - c[1]) > hypot(...m) ? [q[0] - c[0], q[1] - c[1]] : m), [0, 0])), // prettier-ignore
      k = 1 + 0.35 / max(2, weit),
      U = P.map(q => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]);
    if (d.flaechen && d.flaechen.length && d.flaechen.length < 40) {
      const G = d.flaechen.map(f => f.map(q => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k, q[2]]));
      const t = min(...G.flat().map(q => q[2]));
      return { P: P.map(q => [...q, t]), T: t, F: max(...G.flat().map(q => q[2])), G };
    }
    const art = d.dach || 'sattel';
    if (art === 'flach' || F - T < 0.35) return { P: P.map(q => [...q, T]), T, F: T, G: [U.map(q => [q[0], q[1], T])] };
    let az = Number.isFinite(d.az) ? (d.az * PI) / 180 : null;
    if (az === null) {
      let l = 0;
      P.forEach((a, i) => { const b = P[(i + 1) % P.length], e = hypot(b[0] - a[0], b[1] - a[1]); if (e > l) ((l = e), (az = Math.atan2(b[0] - a[0], b[1] - a[1]))); }); // prettier-ignore
    }
    const u = [sin(az), cos(az)], // along the ridge
      v = [u[1], -u[0]],
      quer = q => (q[0] - c[0]) * v[0] + (q[1] - c[1]) * v[1],
      laengs = q => (q[0] - c[0]) * u[0] + (q[1] - c[1]) * u[1],
      bq = max(...U.map(q => abs(quer(q)))),
      bl = max(...U.map(q => abs(laengs(q)))),
      // the part of an outline on one side of a line through c
      teil = (R, wie) => {
        const o = [];
        R.forEach((a, i) => {
          const b = R[(i + 1) % R.length],
            p = wie(a),
            q = wie(b);
          if (p >= 0) o.push(a);
          if (p >= 0 !== q >= 0) o.push([a[0] + ((b[0] - a[0]) * p) / (p - q), a[1] + ((b[1] - a[1]) * p) / (p - q)]);
        });
        return o;
      };
    if (art === 'pult') {
      const h = q => T + ((F - T) * (quer(q) + bq)) / (2 * bq);
      return { P: P.map(q => [...q, h(q)]), T, F, G: [U.map(q => [q[0], q[1], h(q)])] };
    }
    if ((art === 'walm' || art === 'zelt') && U.length === 4) {
      const e = art === 'zelt' ? 0 : max(0, bl - bq * 0.95),
        A = [c[0] + u[0] * e, c[1] + u[1] * e, F],
        B = [c[0] - u[0] * e, c[1] - u[1] * e, F],
        G = U.map((a, i) => {
          const b = U[(i + 1) % 4],
            m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
            p = [a[0], a[1], T],
            q = [b[0], b[1], T];
          if (abs(laengs(m)) / bl > abs(quer(m)) / bq || !e) return [p, q, laengs(m) > 0 || !e ? A : B];
          return laengs(a) < laengs(b) ? [p, q, A, B] : [p, q, B, A];
        });
      return { P: P.map(q => [...q, T]), T, F, G };
    }
    const h = q => F - ((F - T) * min(bq, abs(quer(q)))) / bq,
      G = [teil(U, quer), teil(U, q => -quer(q))].filter(R => R.length > 2).map(R => R.map(q => [q[0], q[1], h(q)]));
    // (the gable: the wall goes up to the roof, over the ridge there is a corner more)
    const W = P.flatMap((a, i) => {
      const b = P[(i + 1) % P.length],
        p = quer(a),
        q = quer(b),
        t = p / (p - q);
      return p * q < -1e-6 ? [a, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]] : [a];
    });
    return { P: W.map(q => [...q, min(h(q), F)]), T, F, G };
  }
  // ---------------- the model ----------------
  const NADEL = /fichte|tanne|thuja|kiefer|laerche|lärche|eibe|zypresse|wacholder|douglasie/i,
    SCHLANK = /birke|pappel|erle|hainbuche|saeule|säule|esche/i,
    OBST = /apfel|birne|kirsche|pflaume|quitte|zwetschge|mirabelle|pfirsich|aprikose/i;
  function modell(p, geplant, seite) {
    const rand = links(p.grenze.map(q => [q[0], q[1]])),
      c = mitte(rand),
      N = geplant || {},
      B = p.bestand || [],
      von = t => B.filter(d => d && d.typ === t),
      eben = ebene(p),
      m2 = abs(inhalt(rand)),
      weit = max(...rand.map(q => hypot(q[0] - c[0], q[1] - c[1])));
    const haeuser = [
      ...von('haus').map(d => ({ ...dach(d), id: d.id, wohn: (d.first || d.traufe || 0) > 4.2 && abs(inhalt(d.grundriss)) > 35, ...(d.bild || {}) })), // prettier-ignore
      ...(N.haus || []).map(P => ({ ...dach({ grundriss: P, traufe: 2.6, first: 3.9 }), wohn: false })),
      ...(N.laube || []).map(P => ({ ...dach({ grundriss: P, traufe: 2.2, first: 2.9 }), wohn: false, holz: true })),
    ]
      .filter(h => h.P.length > 2 && abs(inhalt(h.P)) > 1)
      .map(h => ({ ...h, m: mitte(h.P) }));
    const form = a => (NADEL.test(a || '') ? 'nadel' : SCHLANK.test(a || '') ? 'schlank' : 'rund'),
      baum = (x, y, k, h, a, neu) => ({ x, y, r: klemm(k / 2, 0.35, 9), h: klemm(h || k, 0.8, 32), form: form(a), obst: OBST.test(a || ''), neu }); // prettier-ignore
    const baeume = [
      ...von('baum').map(d => baum(d.x, d.y, d.krone || 4, d.hoehe || 5, d.art)),
      ...(N.baum || []).map(q => baum(q[0], q[1], q[2], q[2] * 1.15, '', true)),
    ]
      .filter(b => drin(rand, b.x, b.y) || naechster(rand, b.x, b.y).d < 1.5)
      .sort((a, b) => b.r - a.r)
      .slice(0, 46);
    const strauch = [
      ...von('strauch').map(d => baum(d.x, d.y, d.krone || 1.6, d.hoehe || 1.6)),
      ...(N.strauch || []).map(q => baum(q[0], q[1], q[2], q[2] * 0.9, '', true)),
    ].slice(0, 70);
    const linien = (L, b, h) => L.filter(d => d.linie && d.linie.length > 1).map(d => ({ L: d.linie.map(q => [q[0], q[1]]), b: d.breite || b, h: d.hoehe || h })); // prettier-ignore
    const M = {
      name: p.name || '',
      m2,
      rand,
      m: c,
      weit,
      eben,
      lat: (p.ort || {}).lat || 51,
      haeuser,
      baeume,
      strauch,
      stauden: (N.staude || []).slice(0, 160),
      hecken: linien(von('hecke'), 0.8, 1.5),
      heckenF: (N.hecke || []).slice(0, 40),
      zaeune: linien(von('zaun'), 0.08, 1),
      mauern: [...linien(von('mauer'), 0.35, 0.9)],
      wege: von('weg').map(d => (d.linie ? { L: d.linie, b: d.breite || 1.1 } : { P: d.umriss })),
      flaechen: von('flaeche').map(d => ({ P: d.umriss, art: d.art })),
      wasser: [...von('wasser').map(d => (d.linie ? { L: d.linie, b: d.breite || 1.2 } : { P: d.umriss })), ...(N.wasser || []).map(P => ({ P }))], // prettier-ignore
      neu: Object.fromEntries(['huegel', 'wiese', 'rasen', 'beet', 'terrasse', 'weg', 'ding'].map(t => [t, (N[t] || []).slice(0, 80)])), // prettier-ignore
      // one looks from there: the heading of the camera as a turn of the picture (0: from the south)
      psi: (((Number.isFinite(seite) ? seite : 250) - 180) * PI) / 180,
    };
    M.orte = orte(M);
    return M;
  }
  // where the scenes play: the widest free place near the middle, and round it, as one sees it from the camera, a tree, a bench, a way from the house …
  function orte(M) {
    const e1 = [cos(M.psi), -sin(M.psi)], // to the right in the picture
      e2 = [sin(M.psi), cos(M.psi)], // away from who looks
      frei = (x, y) => {
        if (!drin(M.rand, x, y)) return -1;
        let d = naechster(M.rand, x, y).d - 0.3;
        for (const h of M.haeuser) d = min(d, drin(h.P, x, y) ? -1 : naechster(h.P, x, y).d - 0.2);
        for (const b of M.baeume) d = min(d, hypot(b.x - x, b.y - y) - b.r * 0.75);
        for (const w of M.wasser) d = min(d, w.P ? (drin(w.P, x, y) ? -1 : naechster(w.P, x, y).d) : naechster(w.L, x, y, true).d - w.b / 2); // prettier-ignore
        return d;
      },
      // … and nothing laid there: no tree in the middle of the terrace
      gruen = (x, y) => {
        let d = frei(x, y);
        for (const f of [...M.flaechen.filter(q => q.P && /terrasse|hof|park/.test(q.art)).map(q => q.P), ...M.neu.terrasse, ...M.neu.weg, ...M.neu.beet, ...M.neu.ding]) d = min(d, drin(f, x, y) ? -1 : naechster(f, x, y).d); // prettier-ignore
        for (const w of [...M.wege, ...M.mauern]) d = min(d, w.P ? (drin(w.P, x, y) ? -1 : naechster(w.P, x, y).d) : naechster(w.L, x, y, true).d - w.b / 2); // prettier-ignore
        return d;
      },
      // does one see it from where one looks, or does a crown or a house stand before it? (the way to the eye rises by 0.84 m a metre)
      sieht = (x, y, z = 0.6) => {
        for (let d = 0.4; d < 16; d += 0.6) {
          const a = x - e2[0] * d,
            b = y - e2[1] * d,
            h = z + d * 0.84;
          if (M.haeuser.some(q => h < q.F * 0.9 && drin(q.P, a, b))) return false;
          if (M.baeume.some(q => h > q.h * 0.2 && h < q.h && hypot(q.x - a, q.y - b) < q.r * 0.9)) return false;
        }
        return true;
      },
      K = M.rand.reduce((k, q) => [min(k[0], q[0]), max(k[1], q[0]), min(k[2], q[1]), max(k[3], q[1])], [1e9, -1e9, 1e9, -1e9]), // prettier-ignore
      s = max((K[1] - K[0]) / 44, (K[3] - K[2]) / 44, 0.25);
    let best = { w: -1e9, x: M.m[0], y: M.m[1], d: 1.5 };
    for (let x = K[0]; x <= K[1]; x += s)
      for (let y = K[2]; y <= K[3]; y += s) {
        const d = min(frei(x, y), gruen(x, y) + 1.2);
        if (d <= 0) continue;
        const t = (x - M.m[0]) * e2[0] + (y - M.m[1]) * e2[1],
          w = min(d, 6) * 1.6 - 0.12 * hypot(x - M.m[0], y - M.m[1]) * (6 / max(6, M.weit)) - 0.1 * max(0, t) - (sieht(x, y) ? 0 : 3); // prettier-ignore
        if (w > best.w) best = { w, x, y, d };
      }
    const R = klemm(best.d, 1.6, 6.5),
      // a place that is taken comes closer to the middle of the stage, or goes round it a little
      bei = (a, b, platz = 0.5, wie = gruen) => {
        for (const gut of [true, false])
          for (let k = 1; k > 0.05; k -= 0.1)
            for (const w of [0, 0.3, -0.3, 0.6, -0.6]) {
              const p = a * cos(w) - b * sin(w),
                q = a * sin(w) + b * cos(w),
                x = best.x + (p * e1[0] + q * e2[0]) * R * k,
                y = best.y + (p * e1[1] + q * e2[1]) * R * k;
              if (wie(x, y) > platz && (!gut || (sieht(x, y) && sieht(x, y, 1.6)))) return [x, y];
            }
        return [best.x, best.y];
      };
    const O = { x: best.x, y: best.y, R, e1, e2, baum: bei(-0.62, 0.3, 0.8), bank: bei(0.52, 0.42, 0.6, frei), haufen: bei(-0.1, -0.62, 0.7), feuer: bei(0.42, -0.2, 0.6, frei) }; // prettier-ignore
    // the way: from the house (its wall nearest to the stage), else from the border, in a gentle bow to the bench
    const wand = M.haeuser.length
        ? M.haeuser.map(h => ({ h, ...naechster(h.P, best.x, best.y) })).sort((a, b) => a.d - (a.h.wohn ? 8 : 0) - (b.d - (b.h.wohn ? 8 : 0)))[0].q // prettier-ignore
        : naechster(M.rand, best.x - e2[0] * R, best.y - e2[1] * R).q,
      ziel = [O.feuer[0] + (O.bank[0] - O.feuer[0]) * 0.35, O.feuer[1] + (O.bank[1] - O.feuer[1]) * 0.35],
      l = hypot(ziel[0] - wand[0], ziel[1] - wand[1]) || 1,
      n = [-(ziel[1] - wand[1]) / l, (ziel[0] - wand[0]) / l],
      bogen = min(l * 0.16, 2.2),
      // (bowed to the side on which it keeps clear of the trees)
      zug = v =>
        Array.from({ length: 29 }, (_, i) => {
          const t = i / 28,
            b = sin(t * PI * 1.6) * bogen * v;
          return [wand[0] + (ziel[0] - wand[0]) * t + n[0] * b, wand[1] + (ziel[1] - wand[1]) * t + n[1] * b];
        }),
      luft = Q => min(...Q.map(q => min(hypot(q[0] - O.baum[0], q[1] - O.baum[1]) - 1.6, ...M.baeume.map(b => hypot(q[0] - b.x, q[1] - b.y) - b.r * 0.5)))), // prettier-ignore
      W = [1, -1, 0.3].map(zug).sort((a, b) => luft(b) - luft(a))[0];
    O.weg = W;
    O.wegLang = W.reduce((q, a, i) => (i ? q + hypot(a[0] - W[i - 1][0], a[1] - W[i - 1][1]) : 0), 0);
    return O;
  }
  // ---------------- the sun on 1 June ----------------
  function sonne(lat, h) {
    const f = (lat * PI) / 180,
      d = (22 * PI) / 180,
      H = ((h - 13.2) * 15 * PI) / 180; // (summer time; noon stands at about twelve past one)
    return [-cos(d) * sin(H), cos(f) * sin(d) - sin(f) * cos(d) * cos(H), sin(f) * sin(d) + cos(f) * cos(d) * cos(H)];
  }
  // ---------------- the programme ----------------
  const SZENEN = [
    { id: 'baum', ms: 4600, satz: 'Ein Apfelbaum? Zieh ihn einfach hinein.', wo: 'Links in der Bibliothek warten Bäume, Beete, Bänke und mehr.', finger: 'Alles dafür liegt in der Bibliothek.' }, // prettier-ignore
    { id: 'weg', ms: 4600, satz: 'Ein Weg? Mal ihn mit einem Strich.', wo: 'Maus gedrückt halten und ziehen. Rund wird er von selbst.', finger: 'Mit dem Finger ziehen. Rund wird er von selbst.' }, // prettier-ignore
    { id: 'bank', ms: 4400, satz: 'Die Bank? Stell sie um, so oft du willst.', wo: 'Ziehen verschiebt, R dreht.', finger: 'Ziehen verschiebt, der Ring dreht.' }, // prettier-ignore
    { id: 'maulwurf', ms: 5000, satz: 'Ein Maulwurf? Hier hilft „Rückgängig“.', wo: 'Strg + Z, so oft du magst. Draußen leider nicht.', finger: 'Mit dem Pfeil oben. Draußen geht das nicht.' }, // prettier-ignore
    { id: 'jahre', ms: 6200, satz: 'Wie groß wird der Baum? Spul die Jahre vor.', wo: 'So siehst du heute, was in zehn Jahren zu eng steht.' }, // prettier-ignore
    { id: 'sonne', ms: 5400, satz: 'Wo ist abends noch Sonne? Lass den Tag laufen.', wo: 'Die Sonne steht hier wie bei dir zu Hause.' }, // prettier-ignore
    { id: 'abend', ms: 6200, satz: 'Und wenn es dunkel wird: Licht an.', wo: 'Laternen, Lichterketten, Feuer: So sieht dein Abend aus.' }, // prettier-ignore
    { id: 'hinein', ms: 5200, satz: 'Gefällt er dir? Dann geh hinein.', wo: 'Unten auf „Zu Fuß“, und du stehst mitten im Garten.' }, // prettier-ignore
  ];
  const ANFANG = { id: 'anfang', ms: 3500, satz: 'Das ist dein Grundstück.', wo: 'Aus der Karte wird ein Garten.' },
    HEUTE = { id: 'heute', ms: 3000, satz: 'Was heute schon dasteht, steht auch hier.', wo: 'Klick ruhig ins Gras, solange es lädt.', finger: 'Tipp ruhig ins Gras, solange es lädt.' };
  function ablauf(ab = 0, n = SZENEN.length, kurz = ab > 0) {
    const L = [];
    let t = 0;
    const dazu = (s, ms) => {
      L.push({ ...s, von: t, bis: t + ms, nr: SZENEN.indexOf(s) });
      t += ms;
    };
    dazu(ANFANG, kurz ? 2300 : ANFANG.ms);
    dazu(HEUTE, kurz ? 1900 : HEUTE.ms);
    for (let i = 0; i < n; i++) dazu(SZENEN[(ab + i) % SZENEN.length], SZENEN[(ab + i) % SZENEN.length].ms);
    return L;
  }
  return { modell, dach, orte, ebene, sonne, SZENEN, ablauf, wuerfel, inhalt, mitte, drin, naechster, klemm };
})();

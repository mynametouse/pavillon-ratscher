// ===================== natur-flaechen 9: places and lawns with a natural outline (GBFLPLATZ, pure) =====================
// Falko, 22.12.2026: „alles ist sehr gerade, eckig, kantig, rechtwinklig“. A place to sit in any outline: gravel or chippings with an edging, slabs of
// natural stone broken to fit the curve, a low deck of boards sawn along it. And a lawn with an outline of its own, cut into a high meadow.
//   GBFLPLATZ.platz(K, T0, o, B)   o.belag: 'kies' | 'splitt' | 'platten' | 'holz', o.rand: an edging of gb_weg.js; paving: gb_pflaster.js
//   GBFLPLATZ.rasen(K, T0, o, B)   o.rand, o.gras: 'kraeuter' | 'kurz'
//   GBFLPLATZ.BELAEGE              the choices
import { GBFORM } from './gb_form.js';
import { GBGEL } from './gb_gelaende.js';
import { GBPFLANZUNG } from './gb_pflanzung.js';
import { GBPFLASTER } from './gb_pflaster.js'; // v65-dinge
import { GBWEG } from './gb_weg.js';
export const GBFLPLATZ = (() => {
  const { rnd, drin } = GBFORM,
    { floor, round, hypot, min, max, PI } = Math,
    r1 = v => round(v * 10) / 10,
    r2 = v => round(v * 100) / 100;
  const BELAEGE = [
      { id: 'platten', name: 'Naturstein', text: 'gebrochene Platten, dem Bogen angepasst, Thymian in den Fugen' },
      { id: 'kies', name: 'Kies', text: 'rund und hell, der Regen versickert' },
      { id: 'splitt', name: 'Splitt', text: 'kantig und fest, Stühle stehen gut darauf' },
      { id: 'holz', name: 'Holzdeck', text: 'Lärchendielen, am Rand im Bogen gesägt' },
      ...GBPFLASTER.BELAEGE,
    ],
    NAME = { platten: 'Natursteinplatz', kies: 'Kiesplatz', splitt: 'Splittplatz', holz: 'Holzdeck im Bogen' };
  const saat = f => Math.abs(round(f.p[0][0] * 7.3) * 31 + round(f.p[0][1] * 5.9) * 17) % 997;
  // which side of a closed line is the outer one: 1 its left
  function aussen(P) {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s > 0 ? -1 : 1;
  }
  // the outline's place nearest to q
  function amRand(P, q) {
    let b = null,
      d = 1e9;
    for (let i = 0; i < P.length; i++) {
      const F = GBFORM.fuss(q, P[i], P[(i + 1) % P.length]);
      if (F.d < d) {
        d = F.d;
        b = F.p;
      }
    }
    return b;
  }
  // the convex outline round some points
  function huelle(P) {
    const S = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]),
      halb = L => {
        const H = [];
        for (const q of L) {
          for (let n = H.length; n > 1; n = H.length) {
            const a = H[n - 2],
              b = H[n - 1];
            if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 1e-9) break;
            H.pop();
          }
          H.push(q);
        }
        return H.slice(0, -1);
      };
    return halb(S).concat(halb(S.reverse()));
  }
  // broken slabs over the whole outline: irregular cells; those at the rim are broken along it
  function platten(K, P, k, fuge) {
    const B = GBFORM.kasten(P),
      ein = GBFORM.feld(P, 0.15),
      C = GBGEL.zellen(B[0] - 0.12, B[1] + 0.12, B[2] - 0.12, B[3] + 0.12, 0.6, 0.52, 3.7 + k, fuge, 0.72),
      R = [];
    for (const c of C) {
      let mx = 0,
        my = 0,
        weit = 0;
      for (const q of c.P) {
        mx += q[0] / c.P.length;
        my += q[1] / c.P.length;
      }
      for (const q of c.P) weit = max(weit, hypot(q[0] - mx, q[1] - my));
      const tief = ein(mx, my),
        m = [mx, my];
      if (tief < -0.14) continue;
      let S = c.P;
      if (tief < weit + 0.02) {
        // (a cell with its middle at the rim or beyond: its piece leans towards a place inside)
        if (tief < 0.1) {
          const r = amRand(P, m),
            l = (hypot(m[0] - r[0], m[1] - r[1]) || 1) * (tief < 0 ? -1 : 1);
          m[0] = r[0] + ((m[0] - r[0]) / l) * 0.12;
          m[1] = r[1] + ((m[1] - r[1]) / l) * 0.12;
        }
        // long sides near the rim get a point more, so that they follow the curve; what lies outside comes back to it
        const Q = [];
        let raus = false;
        c.P.forEach((a, i) => {
          const b = c.P[(i + 1) % c.P.length],
            n = hypot(b[0] - a[0], b[1] - a[1]) > 0.2 ? 3 : 1;
          for (let j = 0; j < n; j++) Q.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
        });
        const Z = Q.map((q, i) => {
          if (ein(q[0], q[1]) > 0.012) return q;
          raus = true;
          const r = amRand(P, q),
            l = hypot(m[0] - r[0], m[1] - r[1]) || 1,
            e = 0.012 + 0.03 * rnd(c.k + i, 66); // (not sawn: some millimetres here, a finger's breadth there)
          return [r[0] + ((m[0] - r[0]) / l) * e, r[1] + ((m[1] - r[1]) / l) * e];
        }).filter((q, i, L) => i === 0 || hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) > 0.015);
        // (a corner that came back too far would cross a side: then the piece breaks round)
        if (raus) S = GBFORM.kreuzt(Z) ? huelle(Z) : Z;
      }
      if (S.length < 3 || Math.abs(GBGEL.flaeche(S)) < 0.028) continue;
      R.push(S);
      K.stein('gel_stein' + (1 + floor(rnd(c.k, 68) * 3)), {
        ax: 'z',
        P: S,
        a0: -0.01,
        a1: 0.048 + (rnd(c.k, 67) - 0.5) * 0.008,
        r: 0.01,
        w: 0.004,
        k: c.k,
      });
    }
    return R;
  }
  // does a slab lie there? asked by squares of 60 cm
  function liegtDa(R) {
    const W = 0.6,
      M = new Map();
    R.forEach(Q => {
      const b = GBFORM.kasten(Q);
      for (let i = floor(b[0] / W); i <= floor(b[1] / W); i++)
        for (let j = floor(b[2] / W); j <= floor(b[3] / W); j++) {
          const key = i * 4096 + j,
            L = M.get(key);
          if (L) L.push(Q);
          else M.set(key, [Q]);
        }
    });
    return (x, y) => {
      const L = M.get(floor(x / W) * 4096 + floor(y / W));
      return !!L && L.some(Q => drin(Q, x, y));
    };
  }
  // herbs and grass in the joints: small tufts where no slab lies (R(x, y))
  function fugen(K, P, R, A, k, dicht) {
    const S = GBWEG.sammler(),
      ein = GBFORM.feld(P, 0.15),
      B = GBFORM.kasten(P),
      n = min(700, round(A * 26 * dicht));
    for (let i = 0; i < n; i++) {
      const x = B[0] + (B[1] - B[0]) * rnd(i, k + 131),
        y = B[2] + (B[3] - B[2]) * rnd(i, k + 132);
      if (ein(x, y) < 0.02 || R(x, y)) continue;
      const a = rnd(i, k + 133) * 2 * PI;
      GBWEG.buschel(
        S,
        x,
        y,
        Math.cos(a),
        Math.sin(a),
        i * 11 + 900,
        0.07 + 0.035 * rnd(i, k + 135),
        2 + floor(rnd(i, k + 134) * 3)
      );
    }
    GBWEG.ablegen(K, 'weg_lose', S);
  }
  // small cushions: thyme that has crept into the joints of the slabs (R(x, y): one lies there), a few of them and tufts of blue fescue at the rim of a gravel place – one
  // walks round them, and where one steps on the thyme it smells
  function polster(K, P, A, k, R, je) {
    const B = GBFORM.kasten(P),
      ein = GBFORM.feld(P, 0.15),
      L = [],
      n = min(60, round(A * je));
    for (let i = 0; i < n * 14 && L.length < n; i++) {
      const x = B[0] + (B[1] - B[0]) * rnd(i, k + 171),
        y = B[2] + (B[3] - B[2]) * rnd(i, k + 172),
        d = ein(x, y);
      // (in the joints everywhere, more of them towards the rim; on gravel only along the rim)
      if (d < 0.03 || (R ? rnd(i, k + 173) > 0.25 + 0.75 * Math.exp(-d / 0.6) : d > 0.24)) continue;
      if (R && R(x, y)) continue;
      // two or three beside each other, then none for a while
      const nah = L.reduce((m, q) => min(m, hypot(q.x - x, q.y - y)), 9);
      if (nah < 0.11 || (nah > 0.3 && nah < 0.75)) continue;
      const gras = !R && rnd(i, k + 174) < 0.3;
      L.push({
        art: gras ? 'blauschwingel' : 'thymian',
        x: r2(x),
        y: r2(y),
        z: R ? 0.034 : 0.02,
        h: gras ? 0.6 + 0.3 * rnd(i, k + 175) : (R ? 0.36 : 0.5) + 0.36 * rnd(i, k + 175),
        k: i * 7 + k,
      });
    }
    if (!L.length) return;
    K.P.push({
      t: 'gruen',
      m: 'gruen',
      ph: 0,
      c: [0, 0, 0.1],
      r: hypot(B[1] - B[0], B[3] - B[2]) / 2,
      fein: 1,
      liste: L,
    });
    K.fl(
      'Garten',
      R ? 'Sandthymian für die Fugen, 9-cm-Topf' : 'Thymian und Blauschwingel für den Rand, 9-cm-Topf',
      L.length,
      'Stück'
    );
  }
  // a low deck: boards along x (their photo in metres), sawn along the curve, bent boards round it, dark below
  function deck(K, P, zt) {
    const N = GBFORM.netz(P, 0.7, 0),
      n = N.s.length,
      pos = [],
      uv = [];
    for (let i = 0; i < n; i++) {
      pos.push(N.pos[i * 2], N.pos[i * 2 + 1], zt);
      uv.push(N.pos[i * 2 + 1], N.pos[i * 2]);
    }
    K.netz('boden', { pos, tri: N.tri, uv });
    const Q = aussen(P) < 0 ? P : P.slice().reverse(), // anticlockwise
      band = (m, ein, z0, z1) => {
        const p = [],
          nr = [],
          t = [],
          u = [],
          L = Q.length;
        let s = 0;
        for (let i = 0; i <= L; i++) {
          const a = Q[(i + L - 1) % L],
            b = Q[i % L],
            c = Q[(i + 1) % L],
            l = hypot(c[0] - a[0], c[1] - a[1]) || 1,
            nx = (c[1] - a[1]) / l,
            ny = -(c[0] - a[0]) / l;
          if (i) s += hypot(b[0] - Q[i - 1][0], b[1] - Q[i - 1][1]);
          for (const z of [z0, z1]) {
            p.push(b[0] - nx * ein, b[1] - ny * ein, z);
            nr.push(nx, ny, 0);
            u.push(z, s);
          }
          if (i) t.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1);
        }
        K.netz(m, { pos: p, nor: nr, tri: t, uv: u });
      };
    band('boden', 0.012, zt - 0.095, zt - 0.028);
    band('boden', 0, zt - 0.028, zt);
    band('gel_tief', 0.09, -0.03, zt - 0.09);
    // one walks on it: strips across the outline
    const B = GBFORM.kasten(P);
    for (let y = B[2]; y < B[3]; y += 0.3) {
      const m = min(y + 0.15, B[3]),
        X = [];
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length];
        if (a[1] <= m !== b[1] <= m) X.push(a[0] + ((b[0] - a[0]) * (m - a[1])) / (b[1] - a[1]));
      }
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) K.walk(X[i], X[i + 1], y, min(B[3], y + 0.3), zt);
    }
  }

  function platz(K, T0, o, B) {
    if (GBPFLASTER.ist(o.belag)) return GBPFLASTER.platz(K, T0, o, B);
    const P = GBFORM.umriss(o.f),
      k = saat(o.f),
      A = GBFORM.inhalt(P),
      U = GBFORM.laenge(P, true),
      art = o.belag,
      rd = art === 'holz' ? 'weich' : o.rand,
      kante = rd !== 'weich';
    B.drape = art !== 'holz';
    B.name = NAME[art] || T0.name;
    B.terrasse = art === 'platten' || art === 'holz';
    B.top = art === 'holz' ? 0.16 : 0.1;
    if (art === 'holz') {
      deck(K, P, 0.16);
      K.fl('Garten', 'Lärchenbohlen, 14 cm breit, 2,8 cm stark, am Rand im Bogen gesägt', r1(A * 1.12), 'm²');
      K.holz('Garten', 'Lagerhölzer Robinie oder Lärche', [9, 9], 4, max(2, Math.ceil(A / 0.5 / 4)));
      K.fl('Garten', 'Terrassenschrauben 5 × 80, Edelstahl', round(A * 28), 'Stück');
      K.fl('Garten', 'Schotter 0/32 unter den Lagerhölzern', r2(A * 0.08), 'm³');
      B.info = { platz: { flaeche: r1(A), art } };
      return B;
    }
    if (art === 'platten') {
      GBWEG.belag(K, P, kante ? 'splitt' : 'erde', {
        rand: rd,
        k,
        lose: 0.25,
        gras: kante ? 0.3 : 1,
        hoch: 0.022,
        zelle: max(0.5, Math.sqrt(A / 500)),
      });
      const R = platten(K, P, k, kante ? 0.026 : 0.034),
        da = liegtDa(R);
      fugen(K, P, da, A, k, kante ? 0.45 : 1);
      if (!o.skizze) polster(K, P, A, k, da, kante ? 0.8 : 1.6);
      K.fl('Garten', 'Natursteinplatten 3–5 cm, unregelmäßig gebrochen', r1(A * 0.93), 'm²');
      K.fl('Garten', 'Wegesplitt 2/5 als Bett, 4 cm', r2(A * 0.04), 'm³');
      B.info = { platz: { flaeche: r1(A), art, platten: R.length } };
    } else {
      GBWEG.belag(K, P, art, { rand: rd, k });
      if (!o.skizze && !kante) polster(K, P, A, k, null, 0.9);
      K.fl(
        'Garten',
        art === 'splitt' ? 'Wegesplitt 5/8, 4 cm' : 'Wegekies 8/16, 5 cm',
        r2(A * (art === 'splitt' ? 0.04 : 0.05)),
        'm³'
      );
      B.info = { platz: { flaeche: r1(A), art } };
    }
    K.fl('Garten', 'Schotter 0/32 als Tragschicht, 15 cm', r2(A * 0.15), 'm³');
    K.fl('Garten', 'Wegevlies, wasserdurchlässig', r1(A * 1.1), 'm²');
    if (kante) GBWEG.randListe(K, GBWEG.rand(K, P, rd, { zu: true, k, aussen: aussen(P) }) || U, rd);
    return B;
  }
  // a lawn of its own: the vegetation template mows it (class 1), whatever grows round it; no blade is taken away
  function rasen(K, T0, o, B) {
    const P = GBFORM.umriss(o.f),
      A = GBFORM.inhalt(P);
    if (o.rand !== 'weich')
      GBWEG.randListe(
        K,
        GBWEG.rand(K, P, o.rand, { zu: true, k: saat(o.f), aussen: aussen(P) }) || GBFORM.laenge(P, true),
        o.rand
      );
    K.fl(
      'Garten',
      o.gras === 'kurz'
        ? 'Rasensaat (Gebrauchsrasen, 25 g je m²)'
        : 'Rasensaat (Blumenrasen aus der Region, 10 g je m²)',
      r1(A)
    );
    // daisies, clover, speedwell between the blades
    if (o.gras !== 'kurz') {
      const L = GBPFLANZUNG.rasen(P, { k: saat(o.f), leicht: o.skizze });
      if (L.length)
        K.P.push({ t: 'halme', m: 'wiese', ph: 0, c: [0, 0, 0.05], r: hypot(o.w, o.d) / 2, liste: L, halme: [] });
      B.name = 'Blumenrasen';
    }
    B.drape = true;
    B.bareForm = [];
    B.klasse = 1;
    B.rang = 1;
    B.top = 0.1;
    B.info = { rasen: r1(A) };
    return B;
  }
  return { platz, rasen, BELAEGE, NAME };
})();
if (typeof window !== 'undefined') window.GBFLPLATZ = GBFLPLATZ;

// ===================== natur-gaeste 1c: how one comes to a garden, worked out from a map (GBGAORT, pure) =====================
// For any place: the street nearest to the gate, which way one drives on it, where cars and bicycles may stand, where somebody on foot comes into sight. And inside: parts of the
// garden that no way leads to – behind a house in a row, above a wall, beyond a bank – are opened where it costs least, and it is said through what one had to go.
// (The garden at the brook knows its own lane and its bridge: gg/gg_gaeste_welt.js.)
//   GBGAORT.ankunft(O, zu) → { zugang, offen, strasse, spur }    parts of W for gb_gaeste_netz.js and gb_gaeste_anreise.js; spur: the lane, for W.teuer
//     O: { rand: the border, tor: [x, y] on it, breit: how wide the gate is (m), wege: [{ L, b, art, name }] round about – cars drive on art 'strasse' and 'fahrweg'; without an art
//          the width decides –, weit: how far from [0, 0] the map knows ways (m), links: one drives on the left, frei: [[x, y, r] …] kept free of cars (garages), hoehe(x, y): m }
//     zu: [polygon …] what stands there (W.zu)
//     strasse: as in gb_gaeste_anreise.js; further naechste: true (whoever comes first takes the place farthest along), neben: metres left beside a parked car, b, name, art,
//          grund: null | 'schmal' | 'voll' | 'steil' why nobody parks there, rueck: metres along L from where it is driven backwards (a dead end without room to turn), kehre: how long the loop at its end is
//     No street a car gets to: strasse is null, they come through the gate on foot.
//   GBGAORT.hier(W, G)  .kommen(W, G)   both into W (gb_gaeste_netz.js): first today's ways, places, waters, then, with everything in W.zu that stands there, how one comes to it
//     G: what the map knows (grund/welt/gaeste_rein.js): O as above, further flure, treff, haus, klo, wegeHier, plaetze, zu, teuer, orte
//   GBGAORT.verbinde(N)            opens the parts of the garden one cannot get to (N of gb_gaeste_netz.js, before seats are looked for) → N.durch: [{ art, x, y, L }]
//     art, of what one had to go through: 'flur' (in at the front door, out at the garden door) | 'haus' | 'zaun' | 'hecke' | 'mauer' | 'beet' | 'hang' | 'wasser' | 'ding'
// Sources: 3.05 m must stay free beside a parked car (ADAC, adac.de/verkehr/recht/verkehrsvorschriften-deutschland/parken), none stands 5 m before or behind a crossing of two streets nor
// before a drive or, on a narrow street, opposite to it (§ 12 (3) StVO, gesetze-im-internet.de/stvo_2013/__12.html).
import { GBGANETZ as NZ } from './gb_gaeste_netz.js';
import { GBGAANREISE as AN } from './gb_gaeste_anreise.js';
export const GBGAORT = (() => {
  const { RAD, clamp, dreh, inP, strecke, zumRand, kasten, ecken } = NZ;
  const SICHT = 72, // so far from the gate a car comes into sight
    ZU_FUSS = 36, // … and somebody walking
    RAUM = 7.8, // from one parked car to the next: room to pull in and out
    NEBEN = 3.05; // so much stays free beside them
  const abst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // ---------------------------------------------------------------- lines ----------------------------------------------------------------
  // a piece of a line, from s0 to s1 metres (backwards if s1 is the smaller)
  function stueck(li, s0, s1) {
    const a = Math.min(s0, s1),
      b = Math.max(s0, s1),
      pt = s => {
        const q = AN.auf(li, s);
        return [q.x, q.y];
      },
      P = [pt(a)];
    li.S.forEach((s, i) => {
      if (s > a + 0.05 && s < b - 0.05) P.push(li.P[i].slice(0, 2));
    });
    P.push(pt(b));
    return s1 < s0 ? P.reverse() : P;
  }
  // corners as a car takes them: arcs of r metres, tighter where the pieces are short
  function runde(P, r) {
    const out = [P[0]];
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1],
        b = P[i],
        c = P[i + 1],
        la = abst(a, b),
        lb = abst(b, c);
      if (la < 0.02 || lb < 0.02) continue;
      const u = [(b[0] - a[0]) / la, (b[1] - a[1]) / la],
        v = [(c[0] - b[0]) / lb, (c[1] - b[1]) / lb],
        w = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]), // the turn, to the left positive
        k = Math.tan(Math.min(Math.abs(w), 2.9) / 2);
      if (Math.abs(w) < 0.03) {
        out.push(b);
        continue;
      }
      const t = Math.min(r * k, la * 0.48, lb * 0.48),
        R = (t / k) * Math.sign(w),
        A = [b[0] - u[0] * t, b[1] - u[1] * t],
        M = [A[0] - u[1] * R, A[1] + u[0] * R],
        n = Math.max(2, Math.ceil(Math.abs(w) / 0.17));
      for (let j = 0; j <= n; j++) {
        const e = (w * j) / n,
          x = A[0] - M[0],
          y = A[1] - M[1];
        out.push([M[0] + x * Math.cos(e) - y * Math.sin(e), M[1] + x * Math.sin(e) + y * Math.cos(e)]);
      }
    }
    out.push(P[P.length - 1]);
    return out;
  }
  // the line o metres to its right; o(s): another distance at every place
  function versetzt(P, o) {
    const li = AN.linie(P);
    return P.map((p, i) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(P.length - 1, i + 1)],
        l = abst(a, b) || 1e-6,
        q = typeof o === 'function' ? o(li.S[i]) : o;
      return [p[0] + ((b[1] - a[1]) / l) * q, p[1] - ((b[0] - a[0]) / l) * q];
    });
  }
  // a point every s metres, so that what is worked out per point follows the bends
  function dicht(P, s) {
    const li = AN.linie(P),
      n = Math.max(1, Math.round(li.lang / s));
    return Array.from({ length: n + 1 }, (_, i) => {
      const q = AN.auf(li, (li.lang * i) / n);
      return [q.x, q.y];
    });
  }
  const schneiden = (a, b, c, d) => {
    const k = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return k(a, b, c) * k(a, b, d) < 0 && k(c, d, a) * k(c, d, b) < 0;
  };
  // do two outlines overlap? (kasten: their boxes, worked out once)
  function beruehrt(P, p, Q, q) {
    if (p[0] > q[1] || q[0] > p[1] || p[2] > q[3] || q[2] > p[3]) return false;
    if (P.some(a => inP(Q, a[0], a[1])) || Q.some(a => inP(P, a[0], a[1]))) return true;
    return P.some((a, i) => Q.some((c, j) => schneiden(a, P[(i + 1) % P.length], c, Q[(j + 1) % Q.length])));
  }

  // ---------------------------------------------------------------- the street ----------------------------------------------------------------
  const FAHREN = { strasse: 1, fahrweg: 1 };
  const faehrt = w => w.L && w.L.length > 1 && (w.art ? FAHREN[w.art] && w.b >= 2.4 : w.b >= 2.8);
  // along a street and round the corner into the next, as far as a car is seen: { P: the points, sack: it ends there }
  function kette(St, i, s, vorn, O) {
    const P = [],
      war = new Set([i]);
    let li = St[i].li,
      t = s,
      v = vorn,
      rest = SICHT;
    for (;;) {
      const bis = v ? Math.min(li.lang, t + rest) : Math.max(0, t - rest),
        T = Math.abs(bis - t) > 0.05 ? stueck(li, t, bis) : [];
      P.push(...(P.length ? T.slice(1) : T));
      rest -= Math.abs(bis - t);
      if (rest < 1 || !P.length) return { P, sack: false };
      const E = P[P.length - 1],
        A = P[P.length - 2] || E,
        az = NZ.azVon(E[0] - A[0] || 1e-9, E[1] - A[1]);
      // what begins here or runs past
      let best = null;
      St.forEach((q, j) => {
        if (war.has(j)) return;
        const a = AN.bei(q.li, E[0], E[1]);
        if (a.d > 1 + q.b / 2) return;
        for (const w of [true, false]) {
          if ((w ? q.li.lang - a.s : a.s) < 4) continue;
          const z = AN.auf(q.li, a.s + (w ? 2 : -2)),
            y = AN.auf(q.li, a.s),
            k = Math.abs(dreh(az, NZ.azVon(z.x - y.x || 1e-9, z.y - y.y)));
          if (k < 125 && (!best || k < best.k)) best = { j, s: a.s, w, k };
        }
      });
      // (where the map ends the street goes on)
      if (!best) return { P, sack: Math.hypot(E[0], E[1]) < (O.weit || 1e9) - 8 };
      war.add(best.j);
      li = St[best.j].li;
      t = best.s;
      v = best.w;
    }
  }
  // the drop-shaped way round at the end of a street: from D along az and back to D, r the radius
  function wende(D, az, r) {
    const P = [];
    let x = D[0],
      y = D[1],
      a = az;
    for (const [w, n] of [
      [60, 6],
      [-300, 30],
      [60, 6],
    ])
      for (let i = 0; i < n; i++) {
        const d = w / n,
          l = 2 * r * Math.sin((Math.abs(d) * RAD) / 2);
        a += d / 2;
        x += Math.sin(a * RAD) * l;
        y += Math.cos(a * RAD) * l;
        a += d / 2;
        P.push([x, y]);
      }
    return P;
  }

  function ankunft(O, zu) {
    const { rand, tor } = O,
      z = O.links ? -1 : 1,
      hoehe = O.hoehe || null,
      // which way is out at the gate: across the side of the border it stands in
      n = (() => {
        let b = null;
        rand.forEach((p, i) => {
          const q = rand[(i + 1) % rand.length],
            d = strecke(tor[0], tor[1], p, q),
            l = abst(p, q);
          if (l > 0.3 && (!b || d < b.d - 0.02)) b = { d, u: [(q[1] - p[1]) / l, -(q[0] - p[0]) / l] };
        });
        const u = b.u;
        return inP(rand, tor[0] + u[0] * 0.4, tor[1] + u[1] * 0.4) ? [-u[0], -u[1]] : u;
      })(),
      raus = d => [tor[0] + n[0] * d, tor[1] + n[1] * d],
      // … and in: a step or two straight on, or round what stands right behind it (the house at the street, a tree)
      hinein = (() => {
        const Z = zu.filter(P => {
          const k = kasten(P);
          return k[0] < tor[0] + 2.2 && k[1] > tor[0] - 2.2 && k[2] < tor[1] + 2.2 && k[3] > tor[1] - 2.2;
        });
        for (const l of [1.6, 1.2, 0.9, 0.65])
          for (const w of [0, 20, -20, 40, -40, 60, -60, 75, -75]) {
            const c = Math.cos(w * RAD),
              s = Math.sin(w * RAD),
              p = [tor[0] - (n[0] * c - n[1] * s) * l, tor[1] - (n[0] * s + n[1] * c) * l],
              m = [(tor[0] + p[0]) / 2, (tor[1] + p[1]) / 2];
            if (
              inP(rand, p[0], p[1]) &&
              [m, p].every(q => Z.every(P => !inP(P, q[0], q[1]) && zumRand(P, q[0], q[1]) > 0.36))
            )
              return p;
          }
        return raus(-0.65);
      })(),
      zugang = [raus(1.7), tor.slice(0, 2), hinein],
      ohne = { zugang, offen: [], strasse: null };
    // ---- the street at the gate
    const St = O.wege.filter(faehrt).map(w => ({ ...w, li: AN.linie(w.L) }));
    let nah = null;
    St.forEach((w, i) => {
      const a = AN.bei(w.li, tor[0], tor[1]),
        q = AN.auf(w.li, a.s),
        quer =
          inP(rand, tor[0] * 0.8 + q.x * 0.2, tor[1] * 0.8 + q.y * 0.2) ||
          inP(rand, (tor[0] + q.x) / 2, (tor[1] + q.y) / 2), // (it lies at the other side of the garden)
        d = Math.max(0, a.d - w.b / 2) + (w.art === 'fahrweg' ? 3 : 0) + (quer ? 40 : 0);
      if (!nah || d < nah.d) nah = { i, s: a.s, d, weit: Math.max(0, a.d - w.b / 2) };
    });
    const pfade = O.wege.filter(w => w.L && w.L.length > 1 && !faehrt(w) && w.art !== 'gleis' && w.b <= 4);
    if (!nah || nah.d > 60) return Object.assign(ohne, wegNur(pfade, tor));
    const w0 = St[nah.i],
      b = w0.b,
      vor = kette(St, nah.i, nah.s, true, O),
      zur = kette(St, nah.i, nah.s, false, O);
    // the way through, corners rounded, a point at least every two metres; sT: where the gate lies along it
    let P = runde(
      [...zur.P.slice().reverse(), ...vor.P.slice(1)].filter((p, i, L) => !i || abst(p, L[i - 1]) > 0.02),
      6
    );
    if (P.length < 2) return ohne;
    P = dicht(P, 1.5);
    let sack = [zur.sack, vor.sack]; // … at its beginning, at its end
    const seite = Q => {
      const li = AN.linie(Q),
        a = AN.bei(li, tor[0], tor[1]),
        p = AN.auf(li, a.s),
        f = p.az * RAD;
      return (tor[0] - p.x) * Math.cos(f) - (tor[1] - p.y) * Math.sin(f) > 0 ? 1 : -1; // 1: to the right of whoever drives along it
    };
    // one comes from the open end; with both open so that the garden lies on the side where one parks
    if (sack[0] && !sack[1]) {
      P.reverse();
      sack = [false, true];
    } else if (sack[0] === sack[1] && seite(P) !== z) {
      P.reverse();
      sack.reverse();
    }
    const mitte = P.slice(), // (the middle of the street, for what is walked on)
      lm = AN.linie(mitte),
      sM = AN.bei(lm, tor[0], tor[1]).s,
      rechts = seite(mitte); // which side of it the garden is on
    // ---- the pavement on the garden's side, else a verge
    const geh = (() => {
      const L = [];
      for (const w of O.wege) {
        if (!w.L || w.L.length < 2 || w.b > 4 || faehrt(w)) continue;
        const li = AN.linie(w.L);
        for (let s = sM - 14; s <= sM + 14; s += 4) {
          if (s < 0 || s > lm.lang) continue;
          const q = AN.auf(lm, s, rechts * (b / 2 + 1.4)),
            a = AN.bei(li, q.x, q.y),
            e = AN.auf(li, a.s),
            k = Math.abs(dreh(q.az, e.az)),
            m = AN.auf(lm, s),
            f = m.az * RAD,
            o = rechts * ((e.x - m.x) * Math.cos(f) - (e.y - m.y) * Math.sin(f));
          if (a.d < 3 && (k < 25 || k > 155) && o > b / 2 - 0.4) L.push([o, w.b]);
        }
      }
      if (L.length < 3) return null;
      L.sort((a, c) => a[0] - c[0]);
      return { o: L[L.length >> 1][0], b: L[L.length >> 1][1] };
    })();
    const saum = Math.max(b / 2 + 1.2, geh ? geh.o + geh.b / 2 : 0); // as far from its middle as one walks beside the street
    // ---- what is open beyond the border: the street, what lies between it and the garden, a way from it to the gate
    const offen = [],
      spur = [], // (and where one does not like to walk: the lane itself)
      bis = s => {
        // metres from the middle to the border at the garden's side, null: the garden does not lie there
        const p = AN.auf(lm, s),
          f = p.az * RAD,
          e = [p.x + rechts * Math.cos(f) * 60, p.y - rechts * Math.sin(f) * 60];
        let d = null;
        rand.forEach((a, i) => {
          const c = rand[(i + 1) % rand.length];
          if (!schneiden([p.x, p.y], e, a, c)) return;
          const nx = e[0] - p.x,
            ny = e[1] - p.y,
            mx = c[0] - a[0],
            my = c[1] - a[1],
            t = ((a[0] - p.x) * my - (a[1] - p.y) * mx) / (nx * my - ny * mx || 1e-9);
          if (d === null || t * 60 < d) d = t * 60;
        });
        return d;
      },
      quer = (s, o) => {
        const q = AN.auf(lm, clamp(s, 0, lm.lang), o * rechts);
        return [q.x, q.y];
      };
    // (in front of the garden only where its border runs along the street, not round the corner)
    const p0 = AN.auf(lm, sM),
      dT = abst(tor, [p0.x, p0.y]),
      davor = d => d !== null && d < Math.min(14, Math.max(dT, b / 2) + 2.5);
    for (let s = Math.max(0, sM - ZU_FUSS - 6); s < Math.min(lm.lang, sM + ZU_FUSS + 6); s += 2) {
      const d = bis(s + 1),
        aus = davor(d) && Math.abs(s + 1 - sM) < 24 ? Math.max(saum, d + 0.2) : saum;
      offen.push([
        quer(s - 0.45, -b / 2 - 0.3),
        quer(s + 2.45, -b / 2 - 0.3),
        quer(s + 2.45, aus),
        quer(s - 0.45, aus),
      ]);
      spur.push([quer(s, -b / 2 - 0.3), quer(s + 2, -b / 2 - 0.3), quer(s + 2, b / 2 - 0.35), quer(s, b / 2 - 0.35)]);
    }
    if (dT > 1) {
      const u = [(p0.x - tor[0]) / dT, (p0.y - tor[1]) / dT],
        h = [-u[1] * 1.25, u[0] * 1.25];
      offen.push([
        [tor[0] - h[0], tor[1] - h[1]],
        [tor[0] + h[0], tor[1] + h[1]],
        [p0.x + h[0], p0.y + h[1]],
        [p0.x - h[0], p0.y - h[1]],
      ]);
    }
    for (const w of pfade) if (AN.bei(AN.linie(w.L), tor[0], tor[1]).d < 12) offen.push(...band(w, tor, 30));
    // ---------------- room for cars ----------------
    const kaesten = zu.map(kasten),
      belegt = Q => {
        const q = kasten(Q);
        return zu.some((Z, i) => beruehrt(Q, q, Z, kaesten[i]));
      },
      eigen = Q => Q.some(p => inP(rand, p[0], p[1])) || rand.some(p => inP(Q, p[0], p[1])),
      steil = Q => {
        if (!hoehe) return false;
        const h = Q.map(p => hoehe(p[0], p[1]));
        // (corners: behind left, before left …: along it 1 in 5, across 1 in 8)
        return Math.abs(h[0] + h[3] - h[1] - h[2]) / 2 > 0.95 || Math.abs(h[0] + h[1] - h[2] - h[3]) / 2 > 0.24;
      };
    // where another street comes in: five metres before and behind it stay clear; before a way or a garage only its width
    const sperr = (li, o) => {
      const L = [];
      for (const w of O.wege) {
        if (!w.L || w.L.length < 2 || w === w0) continue;
        const lw = AN.linie(w.L),
          f = faehrt(w);
        let a = null,
          e = null;
        for (let s = 0; s <= lw.lang; s += 0.75) {
          const q = AN.auf(lw, s),
            m = AN.bei(li, q.x, q.y);
          if (m.s < 0.5 || m.s > li.lang - 0.5 || m.d > b / 2 + 2.5) continue;
          const k = Math.abs(dreh(AN.auf(li, m.s).az, q.az));
          if (k < 25 || k > 155) continue; // (it runs beside it)
          a = a === null ? m.s : Math.min(a, m.s);
          e = e === null ? m.s : Math.max(e, m.s);
        }
        if (a !== null)
          L.push([
            a - w.b / 2 - (f && w.art !== 'fahrweg' ? 5 : 0.4),
            e + w.b / 2 + (f && w.art !== 'fahrweg' ? 5 : 0.4),
          ]);
      }
      for (const [x, y, r] of [...(O.frei || []), [tor[0], tor[1], (O.breit || 1.2) / 2 + 0.7]]) {
        const m = AN.bei(li, x, y);
        if (m.d < o + 14) L.push([m.s - r, m.s + r]);
      }
      return L;
    };
    // the places along a line that runs in the middle of the street, on the side one parks at; best: the nearest to the gate
    const o0 = Math.max(b / 2 - 1.05, NEBEN - b / 2 + 0.9), // from the middle of the street to that of the car: at the edge, or so far beyond it that enough stays free
      ueber = o0 + 0.9 - b / 2; // so far it stands beyond the edge
    function plaetze(Q, sT, s0 = 0, s1 = 1e9) {
      const li = AN.linie(Q),
        aufDemGehweg = geh && ueber > geh.o - geh.b / 2 - b / 2 - 0.05 && seiteVon(Q) === z;
      if (ueber > 1.95 || aufDemGehweg) return { L: [], grund: 'schmal' };
      const Z = sperr(li, o0),
        K = [];
      let schraeg = 0;
      for (let s = Math.max(16, sT - 46, s0 + 16); s < Math.min(li.lang - 9, sT + 46, s1 - 3); s += 0.5) {
        if (Z.some(q => s + 2.35 > q[0] && s - 2.35 < q[1])) continue;
        const q = AN.auf(li, s, o0 * z),
          // (straight enough there for a car to stand at the edge)
          k = Math.abs(dreh(AN.auf(li, s - 2.2).az, AN.auf(li, s + 2.2).az)),
          B = ecken(q.x, q.y, q.az, AN.LANG + 0.8, AN.BREIT + 0.16);
        if (k > 24 || eigen(B) || belegt(B)) continue;
        if (steil(B)) schraeg++;
        else K.push(s);
      }
      K.sort((x, y) => Math.abs(x - sT) - Math.abs(y - sT));
      const L = [];
      for (const s of K) if (L.length < 5 && L.every(q => Math.abs(q - s) >= RAUM)) L.push(s);
      return { L, grund: L.length ? null : schraeg ? 'steil' : 'voll' };
    }
    const seiteVon = Q => (seite(Q) === z ? z : -z); // z: the garden lies on the side one parks at

    // ---- how one drives there and away again
    let L = P, // the line driven
      sT = sM, // the gate along it
      kehre = 0, // metres along it where the loop at its end begins
      rueck = null,
      park;
    if (sack[1] && !sack[0]) {
      // a dead end: to its end, round and back, if there is room to turn – else out of it backwards
      const az = AN.auf(lm, lm.lang).az,
        raum = r => {
          const s = lm.lang + 1.2 - r * 2.74 - 0.9;
          if (s < 4) return null;
          const D = AN.auf(lm, s),
            T = wende([D.x, D.y], az, r);
          for (let i = 1; i < T.length; i += 2) {
            const B = ecken(T[i][0], T[i][1], NZ.azVon(T[i][0] - T[i - 1][0] || 1e-9, T[i][1] - T[i - 1][1]), 4.6, 2);
            if (eigen(B) || belegt(B)) return null;
          }
          return { s, T };
        },
        T = raum(4.6) || raum(3.9) || raum(3.3);
      if (T) {
        const hin = stueck(lm, 0, T.s);
        L = [...hin, ...T.T, ...hin.slice().reverse().slice(1)];
        const lang = AN.linie(L).lang;
        kehre = T.s;
        // on the way back the garden is on the right
        if (rechts !== z) sT = lang - Math.min(sM, T.s);
        else sT = Math.min(sM, T.s);
        park = rechts !== z ? plaetze(L, sT, lang - T.s - 13, lang) : plaetze(L, sT, 0, T.s);
      } else {
        rueck = lm.lang;
        park = plaetze(P, sM);
      }
    } else {
      park = plaetze(P, sM);
      if (!park.L.length && !sack[0]) {
        // no room at the garden's side: at the other one
        const R = P.slice().reverse(),
          q = plaetze(R, lm.lang - sM);
        if (q.L.length) {
          L = R;
          sT = lm.lang - sM;
          park = q;
        }
      }
    }
    // the car drives clear of those that stand there, but not off the street
    const li0 = AN.linie(L),
      m = park.L.length
        ? clamp(o0 - 2.2, -b / 2 + 1.1, Math.max(-b / 2 + 1.1, b / 2 - 1.1))
        : clamp(b / 4, 0, Math.max(0, b / 2 - 1.1)),
      hinBis = L !== P && !rueck && sack[1] ? AN.linie(L).lang / 2 : null,
      // (there and back on the same strip; where it turns it follows the drop)
      ab = s => {
        if (hinBis === null) return m * z;
        const teil = sT < hinBis === s < hinBis ? 1 : -1;
        return m * z * teil * clamp((Math.abs(s - hinBis) - 13) / 9, 0, 1);
      };
    const F = dicht(versetzt(dicht(L, 1.5), ab), 1.5),
      lf = AN.linie(F);
    // a place on the driven line for one beside the middle of the street
    const um = (s, o, dazu = {}) => {
      const q = AN.auf(li0, s, o);
      // (the same pass of a line that comes back: near where it is on the other one)
      let best = null;
      const t0 = (s / li0.lang) * lf.lang;
      for (let t = Math.max(0, t0 - 14); t <= Math.min(lf.lang, t0 + 14); t += 0.25) {
        const p = AN.auf(lf, t),
          f = p.az * RAD,
          laengs = (q.x - p.x) * Math.sin(f) + (q.y - p.y) * Math.cos(f),
          seitl = (q.x - p.x) * Math.cos(f) - (q.y - p.y) * Math.sin(f);
        if (!best || Math.abs(laengs) < best.l) best = { l: Math.abs(laengs), s: t, o: seitl };
      }
      return { s: best.s, o: best.o, ...dazu };
    };
    const strasse = {
      L: F,
      b,
      name: w0.name || null,
      art: w0.art || 'strasse',
      mitte: 0,
      naechste: true,
      neben: b / 2 + o0 - 0.9,
      weit: nah.weit,
      gehweg: !!geh,
      sack: !!sack[1],
      grund: park.grund,
      plaetze: park.L.map(s => um(s, o0 * z)),
      raeder: [],
      fuss: null,
    };
    if (rueck !== null) strasse.rueck = lf.lang;
    if (kehre) strasse.kehre = lf.lang * (1 - (2 * kehre) / li0.lang);
    // ---- bicycles: along the garden's fence, beside the gate
    const steht = strasse.plaetze.map(p => AN.kasten(lf, p));
    for (let k = 0; k < 74 && strasse.raeder.length < 6; k++) {
      const s = sM + (k % 2 ? -1 : 1) * ((O.breit || 1.2) / 2 + 1.6 + (k >> 1) * 0.5),
        d = s > 1 && s < lm.lang - 1 ? bis(s) : null;
      if (!davor(d) || d - b / 2 < 0.95) continue;
      const o = Math.min(d - 0.5, b / 2 + 4.2),
        q = AN.auf(lm, s, o * rechts),
        B = ecken(q.x, q.y, q.az, 1.8, 0.5);
      if (strasse.raeder.some(r => Math.hypot(r.x - q.x, r.y - q.y) < 1.95)) continue;
      if (eigen(B) || belegt(B) || steht.some(S => beruehrt(B, kasten(B), S, kasten(S)))) continue;
      const amOrt = um(
          L === P || hinBis !== null ? (hinBis !== null && sT > hinBis ? li0.lang - s : s) : lm.lang - s,
          0
        ),
        p = AN.auf(lf, amOrt.s),
        f = p.az * RAD,
        oL = (q.x - p.x) * Math.cos(f) - (q.y - p.y) * Math.sin(f);
      // (spur: where one rides behind the cars, half way between them and the fence)
      strasse.raeder.push({
        s: amOrt.s,
        o: oL,
        az: p.az,
        x: q.x,
        y: q.y,
        spur: oL - Math.sign(oL) * clamp((o - o0 - 0.9) / 2, 0, 1),
      });
    }
    // ---- on foot: along the pavement, from where the street goes on
    const her =
        sM >= ZU_FUSS || sM > lm.lang - sM || sack[1] ? Math.max(1, sM - ZU_FUSS) : Math.min(lm.lang - 1, sM + ZU_FUSS),
      f = AN.auf(lm, her, rechts * (geh ? geh.o : b / 2 + 0.5));
    strasse.fuss = [f.x, f.y];
    return { zugang, offen, strasse, spur };
  }
  // the strip of a way, as far as r metres from a point
  function band(w, p, r) {
    const li = AN.linie(w.L),
      a = AN.bei(li, p[0], p[1]).s,
      out = [],
      h = Math.max(0.7, w.b / 2 + 0.2);
    for (let s = Math.max(0, a - r); s < Math.min(li.lang, a + r); s += 2) {
      const q = (t, o) => {
        const e = AN.auf(li, clamp(t, 0, li.lang), o);
        return [e.x, e.y];
      };
      out.push([q(s - 0.45, -h), q(s + 2.45, -h), q(s + 2.45, h), q(s - 0.45, h)]);
    }
    return out;
  }
  // no street, but a path: they come along it
  function wegNur(pfade, tor) {
    let best = null;
    for (const w of pfade) {
      const li = AN.linie(w.L),
        a = AN.bei(li, tor[0], tor[1]);
      if (a.d < 14 && li.lang > 6 && (!best || a.d < best.d)) best = { w, li, s: a.s, d: a.d };
    }
    if (!best) return {};
    const { w, li, s, d } = best,
      offen = band(w, tor, ZU_FUSS + 4),
      p = AN.auf(li, s);
    if (d > 1) {
      const u = [(p.x - tor[0]) / d, (p.y - tor[1]) / d],
        h = [-u[1] * 1.1, u[0] * 1.1];
      offen.push([[tor[0] - h[0], tor[1] - h[1]], [tor[0] + h[0], tor[1] + h[1]], [p.x + h[0], p.y + h[1]], [p.x - h[0], p.y - h[1]]]); // prettier-ignore
    }
    const e = AN.auf(li, s > li.lang - s ? Math.max(0.5, s - ZU_FUSS) : Math.min(li.lang - 0.5, s + ZU_FUSS));
    return { offen, fuss: [e.x, e.y] };
  }
  // ---------------------------------------------------------------- the parts of the garden ----------------------------------------------------------------
  // what a step of a cell costs through each of them (gb_gaeste_netz.js MAT), and what it is called; through a hall one goes gladly
  const DURCH = ['', 'ding', 'beet', 'hang', 'zaun', 'hecke', 'mauer', 'haus', 'wasser'],
    PREIS = [0, 5, 3, 5, 9, 9, 12, 40, 60],
    FLUR = 1.2;
  function verbinde(N) {
    N.durch = [];
    const { nx, zu, gut, aussen, mat, W } = N,
      n = zu.length,
      flur = new Uint8Array(n),
      teil = new Uint8Array(n),
      wert = 160, // cells: a part of ten square metres is worth a way
      NB = [1, -1, nx, -nx];
    for (const F of W.flure || []) {
      const li = AN.linie(F.L);
      for (let s = 0; s <= li.lang; s += NZ.Z / 2) {
        const q = AN.auf(li, s),
          c = N.zelle(q.x, q.y);
        if (c >= 0) flur[c] = 1;
      }
    }
    // the parts, each from one of its cells; the one where they meet comes first, then the larger ones
    const L = [],
      treff = W.treff ? N.zelle(W.treff[0], W.treff[1]) : -1,
      // (the terrace may lie under a table: the open cell nearest to it)
      nahTreff = (() => {
        if (treff < 0) return -1;
        let b = -1,
          bd = 1e9;
        for (let j = -12; j <= 12; j++)
          for (let i = -12; i <= 12; i++) {
            const c = treff + j * nx + i,
              d = i * i + j * j;
            if (c >= 0 && c < n && !zu[c] && !aussen[c] && d < bd) ((b = c), (bd = d));
          }
        return b;
      })();
    let drin = 0;
    for (let c = 0; c < n; c++) {
      if (zu[c] || aussen[c]) continue;
      drin++;
      if (gut[c] || teil[c]) continue;
      const Q = [c],
        T = { c, n: 0, treff: false };
      teil[c] = 1;
      while (Q.length) {
        const q = Q.pop();
        T.n++;
        if (q === nahTreff) T.treff = true;
        for (const d of NB) {
          const p = q + d;
          if (p >= 0 && p < n && !zu[p] && !aussen[p] && !teil[p]) {
            teil[p] = 1;
            Q.push(p);
          }
        }
      }
      if (T.n >= wert || (T.treff && T.n > 24)) L.push(T);
    }
    L.sort((a, b) => b.treff - a.treff || b.n - a.n);
    for (const T of L.slice(0, 5)) {
      if (gut[T.c]) continue; // (the last opening led here too)
      const W1 = durch(N, T.c, flur, T.treff || T.n > drin * 0.2 ? 4000 : 160);
      if (!W1) continue;
      N.durch.push(W1);
      NZ.rechne(N);
    }
    return N;
  }
  // the cheapest way from where one gets to into the part that cell z lies in; opens it
  function durch(N, z, flur, hoechstens) {
    const { nx, zu, gut, mat, aussen } = N,
      n = zu.length,
      ziel = new Uint8Array(n),
      NB = [1, -1, nx, -nx],
      Q = [z];
    ziel[z] = 1;
    while (Q.length) {
      const q = Q.pop();
      for (const d of NB) {
        const p = q + d;
        if (p >= 0 && p < n && !zu[p] && !aussen[p] && !ziel[p]) {
          ziel[p] = 1;
          Q.push(p);
        }
      }
    }
    // buckets of a tenth: the dearest step costs less than one round of them
    const R = 1024,
      B = Array.from({ length: R }, () => []),
      g = new Float32Array(n).fill(1e9),
      von = new Int32Array(n).fill(-1);
    let offen = 0,
      e = -1;
    const preis = c => (!zu[c] ? 0.3 : flur[c] ? FLUR : mat[c] ? PREIS[mat[c]] : 0),
      // (where it costs the same everywhere – a bank, a hedge –: near where one sits, not in the last corner)
      hin = N.W.treff || N.W.zugang[N.W.zugang.length - 1];
    for (let c = 0; c < n; c++)
      if (gut[c] && !aussen[c] && NB.some(d => c + d >= 0 && c + d < n && zu[c + d] && mat[c + d])) {
        const q = N.mitte(c);
        g[c] = Math.round(Math.hypot(q[0] - hin[0], q[1] - hin[1]) * 2.5) / 10;
        B[Math.round(g[c] * 10) % R].push(c);
        offen++;
      }
    for (let k = 0; offen > 0 && k / 10 < hoechstens && e < 0; k++) {
      const F = B[k % R];
      while (F.length) {
        const c = F.pop();
        offen--;
        if (Math.round(g[c] * 10) !== k) continue;
        if (ziel[c]) {
          e = c;
          break;
        }
        for (const d of NB) {
          const p = c + d;
          if (p < 0 || p >= n || gut[p] || (aussen[p] && !zu[p])) continue;
          const v = preis(p);
          if (!v) continue;
          const w = Math.round((g[c] + v) * 10) / 10;
          if (w < g[p] - 0.01) {
            g[p] = w;
            von[p] = c;
            B[Math.round(w * 10) % R].push(p);
            offen++;
          }
        }
      }
    }
    if (e < 0) return null;
    const C = [];
    for (let c = e; c >= 0; c = von[c]) C.push(c);
    C.reverse();
    const zus = C.filter(c => zu[c]),
      Z = zus.map(c => (flur[c] ? 'flur' : DURCH[mat[c]])),
      // what counts is the hardest of what one went through
      art = Z.includes('flur') ? 'flur' : DURCH[Math.max(...zus.map(c => mat[c]))],
      m = N.mitte(zus[zus.length >> 1]);
    const P = C.map(c => N.mitte(c));
    for (const c of C)
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const p = c + j * nx + i;
          if (i * i + j * j < 5 && p >= 0 && p < n && zu[p] && (mat[p] || !aussen[p]) && innen(N, p)) zu[p] = 0;
        }
    return { art, x: m[0], y: m[1], L: P, breit: zus.length * NZ.Z };
  }
  const innen = (N, c) => {
    const [x, y] = N.mitte(c);
    return inP(N.W.rand, x, y);
  };
  // ---------------------------------------------------------------- the garden's world (W) from what a map knows (G) ----------------------------------------------------------------
  // a garden from a map: the ways, places, waters and beds of today, the doors of the house
  function hier(W, G) {
    W.zu.push(...G.zu);
    W.teuer.push(...G.teuer);
    for (const w of G.wegeHier) W.wege.push({ id: null, name: w.name, L: w.L, b: w.b, art: 'heute' });
    // (a yard, a place for the car: nobody expects people to sit there)
    for (const f of G.plaetze) W.plaetze.push({ id: null, name: f.name, P: f.P, hart: true, nutz: !/^(hof|parkplatz|stellplatz|weg)$/.test(f.art) }); // prettier-ignore
    const { treff, flure, hoehe, laube, gebiet, nachbarn, links, sued, westwind, land } = G;
    // (stuehle: so many chairs the household has to put out where the garden has too few seats)
    Object.assign(W, { verbinde: true, nurDrin: true, stuehle: 6, treff, flure, hoehe, laube, gebiet, nachbarn, links, sued, westwind, land }); // prettier-ignore
  }
  // … and how one comes to it, once it is known what stands there
  function kommen(W, G) {
    W.orte.push(...G.orte);
    if (G.haus) W.haus = { x: G.haus.x, y: G.haus.y, az: G.haus.az, name: G.haus.name, im: G.haus.im };
    W.wc = !!G.klo; // a house one lives in: its toilet is one's own
    W.rein = !!G.haus; // … and any house is a roof when it rains
    const A = ankunft(G, W.zu);
    W.zugang = A.zugang;
    W.offen = A.offen;
    W.teuer.push(...(A.spur || []));
    W.strasse = A.strasse;
    W.fuss = A.fuss || null;
    const K = NZ.kasten([...W.rand, ...W.offen.flat()]);
    // (a very large garden: only where the party is, and the way there)
    if (((K[1] - K[0]) * (K[3] - K[2])) / (NZ.Z * NZ.Z) > 9e5) fenster(W, G);
    if (W.strasse) {
      const li = AN.linie(W.strasse.L);
      W.strasse.links = G.links;
      for (const p of W.strasse.plaetze) W.zu.push(AN.kasten(li, p));
    }
    return W;
  }
  function fenster(W, G) {
    const m = W.treff || (W.sitze[0] && [W.sitze[0].x, W.sitze[0].y]) || W.zugang[2],
      R = 55,
      F = [m[0] - R, m[0] + R, m[1] - R, m[1] + R],
      t = G.tor;
    if (Math.hypot(t[0] - m[0], t[1] - m[1]) < 130) {
      // the gate is near enough: the piece reaches to the street
      F[0] = Math.min(F[0], t[0] - 45);
      F[1] = Math.max(F[1], t[0] + 45);
      F[2] = Math.min(F[2], t[1] - 45);
      F[3] = Math.max(F[3], t[1] + 45);
    } else {
      // from far: they come walking from the direction of the gate, the cars stand out of sight
      const l = Math.hypot(t[0] - m[0], t[1] - m[1]),
        u = [(t[0] - m[0]) / l, (t[1] - m[1]) / l],
        q = d => [m[0] + u[0] * d, m[1] + u[1] * d];
      W.zugang = [q(R - 3), q(R - 5), q(R - 7)];
      W.offen = [];
      W.strasse = null;
      W.fuss = null;
      W.vonWeit = l;
    }
    W.fenster = F;
  }
  return { ankunft, verbinde, hier, kommen, stueck, runde, versetzt, dicht, wende, beruehrt, faehrt };
})();
if (typeof window !== 'undefined') window.GBGAORT = GBGAORT;

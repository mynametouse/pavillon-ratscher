// ===================== V65: the two come and go – who walks where while a step can do without him (FKOMMEN, pure) =====================
// Falko, 25.12.2026, 0:17: „… realistisch immer mit einem Mensch dabei der das alles zusammenführt“. Until now they simply stood there when the film began, and whoever a step did not need was gone
// from one picture to the next. Now they come in through the gate – to a workshop under the open sky out of the garden –, whoever has nothing more to do hangs up his things and goes out, whoever
// is needed again comes back in time or walks over to where it goes on, and at the end of the day the last one goes home.
//   FKOMMEN.dazu(A, zeiten, o)   the overview long enough to see them come in, one step more at the end: „Feierabend“ (after FSCHUTZ.dazu; o: { d: seconds of it })
//   FKOMMEN.gaenge(A, o) → [walks of the one, walks of the other]   o: { wo(i, p, u) → [x, y, heading] or null: where p stands as step i begins (u: 0) or ends (1); null: it does without him,
//                                fort(i, p) → { u, von } when he goes away in the middle of it, and from where,
//                                tor: [x, y] a few steps before the gate, aussen: farther off, where nobody sees him any more, weg(a, b, i, k) → [[x, y] …] on foot while step i goes on, or null (k: 1: another way there), brett(p) → [x, y, heading] before his hooks or null, hat(i, p): he has gear on in step i,
//                                bleibt: [bool, bool] he does not go out in between, frei(p, t, x, y): nobody and no trolley there at that moment }
//     a walk: { t0, t1, P: the way, art: 'kommt' | 'geht' | 'hinueber', ab: when his things hang on their hooks (Infinity: he has none on), dreh: where he looks at its end }
//   FKOMMEN.lage(L, t) → { x, y, az (null: where he goes), geht, w: the walk } or null: he is not there      .laenge(P)      .TEMPO
export const FKOMMEN = (() => {
  const { min, max, hypot, atan2, sin, cos, PI } = Math,
    D2R = PI / 180,
    TEMPO = 1.35, // metres a second, nobody hurries
    EILT = 1.75, // … unless it goes on over there
    KOMMT = 4.4, // the overview: seconds
    HAENGT = 1.3, // … before his hooks
    PAUSE = 7; // whoever would be out for less than that stays in
  const laenge = P => P.reduce((n, p, i) => (i ? n + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
  function dazu(A, zeiten, o = {}) {
    const S = A.schritte,
      halt = A.halt === undefined ? null : S.findLast(s => Math.abs(s.t0 + s.d - A.halt) < 1e-6),
      e = S[S.length - 1];
    if (!e || S[0].id !== 'ueberblick' || e.id === 'feierabend') return A;
    S[0].d = max(S[0].d, KOMMT);
    S.push({ kap: e.kap, id: 'feierabend', d: Math.round(10 * min(6.5, max(4, o.d || 5))) / 10, min: 0, text: 'Feierabend', tun: 'Die Pakete stehen bereit, alle Maschinen sind aus.', ort: null, schutz: [null, null] }); // prettier-ignore
    if (zeiten) {
      zeiten(A, A.fraese);
      if (halt) A.halt = halt.t0 + halt.d;
    }
    return A;
  }
  // the last l metres of a way (vorn: the first)
  function stueck(P, l, vorn) {
    const Q = vorn ? P.slice() : P.slice().reverse(),
      R = [Q[0]];
    for (let i = 1; i < Q.length; i++) {
      const d = hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]);
      if (d >= l) {
        const k = d ? l / d : 0;
        R.push([Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * k, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * k]);
        break;
      }
      R.push(Q[i]);
      l -= d;
    }
    return vorn ? R : R.reverse();
  }
  function lage1(w, t) {
    const { P, halt } = w,
      L = w.l,
      // (two legs with the hooks in between)
      t1 = halt ? w.t1 - halt.d : w.t1;
    let s = max(0, min(1, (t - w.t0) / (t1 - w.t0 || 1))) * L;
    if (halt && t > halt.t0) s = max(halt.s, ((t - halt.d - w.t0) / (t1 - w.t0 || 1)) * L);
    s = min(L, s);
    let r = s,
      i = 1;
    for (; i < P.length - 1; i++) {
      const d = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      if (r <= d) break;
      r -= d;
    }
    const [a, b] = [P[i - 1], P[i] || P[i - 1]],
      d = hypot(b[0] - a[0], b[1] - a[1]),
      k = d ? min(1, r / d) : 1,
      steht = halt && t > halt.t0 && t < halt.t0 + halt.d;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, az: steht ? halt.az : atan2(b[0] - a[0], b[1] - a[1]) / D2R, steht }; // prettier-ignore
  }
  function gaenge(A, o) {
    const S = A.schritte,
      n = S.length,
      { aussen, tor, weg } = o,
      wo = (i, p, u) => o.wo(i, p, u) || null,
      frei = o.frei || (() => true),
      // (hours pass, and nobody waits them out: they come back in a cut)
      stunden = s => /^(trocknen|nacht|ruhen)$/.test(s.id);
    return [0, 1].map(p => {
      const L = [],
        steht = Array.from({ length: n }, (_, i) => !!(wo(i, p, 0) || wo(i, p, 1))),
        // (also while he waits where he is, and where he has come to)
        gut = (P, t0, t1, halt, a = t0, b = t1) => {
          const w = { P, t0, t1, halt, l: laenge(P) };
          for (let t = a; t <= b; t += 0.2) {
            const q = lage1(w, t);
            if (!frei(p, t, q.x, q.y)) return false;
          }
          return true;
        };
      for (let i = 0; i < n; i++) {
        // they go away by themselves while the glue sets: from there on out
        const mitten = steht[i] && !wo(i, p, 1) && (i === n - 1 || steht[i + 1]);
        if (steht[i] && !mitten) continue;
        let j = i;
        if (!mitten) while (j < n - 1 && !steht[j + 1]) j++;
        const los = mitten ? (o.fort && o.fort(i, p)) || { u: 0.5, von: null } : null,
          T0 = mitten ? S[i].t0 + S[i].d * los.u : S[i].t0,
          T1 = S[j].t0 + S[j].d,
          von = mitten ? los.von : i ? wo(i - 1, p, 1) || wo(i - 1, p, 0) : null,
          nach = mitten || j === n - 1 ? null : wo(j + 1, p, 0) || wo(j + 1, p, 1),
          T = T1 - T0,
          dran = mitten || S.slice(i, j + 1).some(stunden);
        const plus = (P, t0, t1, art, q = {}) => (P && P.length > 1 && laenge(P) > 0.05 && L.push(Object.assign({ P, t0, t1, art, l: laenge(P), ab: Infinity }, q)), true); // prettier-ignore
        const hin = nach && aussen && weg(aussen, nach, j, 0),
          raus = von && aussen && weg(von, aussen, i, 0),
          drueben = von && nach && !dran && weg(von, nach, i, 0);
        // ---- straight over to where it goes on, there he waits ----
        const hinueber = P0 => {
          const l = laenge(P0),
            eilig = max(TEMPO, min(EILT, l / max(0.1, T - 0.2))),
            // (what is too far for the time lies in the cut)
            d = min(T, l / eilig),
            P = l / eilig > T ? stueck(P0, eilig * T, false) : P0;
          for (const v of [0.15, 0.8, 1.6, 2.6, 3.8, 5.2, 7])
            if (T0 + v + d <= T1 + 1e-6 && gut(P, T0 + v, T0 + v + d, null, T0, T1 - 0.1))
              return plus(P, T0 + v, T0 + v + d, 'hinueber', { dreh: nach[2], bis: T1, vor: T0 });
          if (l < 0.35) return plus(P0, T0, T0 + max(0.4, d), 'hinueber', { dreh: nach[2], bis: T1, vor: T0 });
          // (behind the trolley: he sets off after it, the rest of the way lies in the cut)
          for (const v of [0.8, 1.6, 2.4, 3.2, 4.2]) {
            const Q = T - v > 1 && stueck(P0, TEMPO * (T - v), true);
            if (Q && gut(Q, T0 + v, T1, null, T0)) return plus(Q, T0 + v, T1, 'hinueber', { vor: T0 });
          }
          // (the other one takes his place just now: in the cut he has gone some steps already)
          for (const v of [0.8, 1.4, 2.1, 3, 4]) {
            if (l < v + 0.8) break;
            const Q = stueck(stueck(P0, l - v, false), TEMPO * T, true),
              t1 = min(T1, T0 + laenge(Q) / TEMPO);
            if (gut(Q, T0, t1, null, T0, T1 - 0.1)) return plus(Q, T0, t1, 'hinueber', laenge(Q) > l - v - 0.01 ? { dreh: nach[2], bis: T1 } : {}); // prettier-ignore
          }
          return false;
        };
        // ---- out, past his hooks if he still has something on ----
        const hinaus = (k, schon) => {
          const h = i && o.brett && o.hat && o.hat(i - 1, p) ? o.brett(p) : null;
          let P = weg(von, aussen, i, k),
            halt = null;
          if (!P) return false;
          if (h) {
            const a = weg(von, h, i, k),
              b = weg(h, aussen, i, k);
            if (a && b) {
              P = [...a, ...b.slice(1)];
              halt = { s: laenge(a), d: HAENGT, az: h[2] };
            }
          }
          // (when hours pass he is back after the cut: only so far as one sees him go)
          if (mitten) P = stueck(P, TEMPO * (T - 0.2), true);
          // (… nor beside the trolley that rolls off: in the cut he has gone some steps already)
          if (schon) {
            for (const v of [0.8, 1.4, 2.1, 3, 4, 5]) {
              const Q = laenge(P) > v + 1 && (!halt || halt.s > v + 0.3) && stueck(P, laenge(P) - v, false),
                t1 = Q && T0 + laenge(Q) / TEMPO + (halt ? halt.d : 0),
                q = halt && { ...halt, s: halt.s - v, t0: T0 + (halt.s - v) / TEMPO };
              if (Q && gut(Q, T0, t1, q)) return plus(Q, T0, t1, 'geht', { halt: q, ab: q ? q.t0 + 0.7 : Infinity });
            }
            return false;
          }
          const d = laenge(P) / TEMPO + (halt ? halt.d : 0);
          for (const v of [0.2, 0.9, 1.8, 2.8, 4, 5.5, 7.5, 10]) {
            const t0 = T0 + v,
              q = halt && { ...halt, t0: t0 + halt.s / TEMPO };
            if (gut(P, t0, t0 + d, q, T0)) return plus(P, t0, t0 + d, 'geht', { halt: q, ab: q ? q.t0 + 0.7 : Infinity, vor: T0, ...(mitten && { bis: T1 }) }); // prettier-ignore
          }
          return false;
        };
        // ---- in, there in time ----
        const herein = k => {
          const P = weg(aussen, nach, j, k);
          if (!P) return false;
          const l = laenge(P);
          // (at the very beginning one sees them come through the gate, however far it is from there)
          if (i === 0 && (j === 0 || T1 - l / TEMPO < 0)) {
            const vomTor = weg(tor || aussen, nach, i, k) || P,
              Q = stueck(vomTor, min(laenge(vomTor), TEMPO * (T - 0.1)), true);
            return plus(Q, 0.95 * p, 0.95 * p + laenge(Q) / TEMPO, 'kommt', { dreh: nach[2], bis: T1 });
          }
          for (const v of [0.1, 0.8, 1.7, 2.8, 4.2, 6]) {
            const t1 = T1 - v,
              t0 = t1 - l / TEMPO;
            if (t0 >= T0 + 0.1 && gut(P, t0, t1, null, t0, T1 - 0.1)) return plus(P, t0, t1, 'kommt', { dreh: nach[2], bis: T1 }); // prettier-ignore
          }
          return false;
        };
        if (S[i].id === 'feierabend') {
          // (at the end of the day the last metres: that he has put the last parcel down was a moment ago; still on his way in the last picture)
          if (raus) {
            const bis = laenge(weg(von, tor || aussen, i, 0) || raus);
            plus(stueck(stueck(raus, laenge(raus) - max(0, bis - 0.6 * TEMPO * T), false), TEMPO * T, true), T0, T1, 'geht', { bis: T1 + 1 }); // prettier-ignore
          }
        } else if (
          drueben &&
          ((o.bleibt && o.bleibt[p]) || !hin || !raus || (laenge(hin) + laenge(raus)) / TEMPO + PAUSE > T)
        ) {
          const anders = weg(von, nach, i, 1);
          // (no way there without walking into somebody: he waits where he is)
          if (!hinueber(drueben) && !(anders && hinueber(anders)) && gut([von, von], T0, T1 - 0.1)) L.push({ P: [von, von], l: 0, t0: T1, t1: T1, vor: T0, bis: T1, art: 'bleibt', ab: Infinity, dreh: von[2] }); // prettier-ignore
        } else {
          if (raus) hinaus(0) || hinaus(1) || hinaus(0, true) || hinaus(1, true);
          if (hin && !dran) herein(0) || herein(1);
        }
        i = j;
      }
      return L;
    });
  }
  function lage(L, t) {
    for (const w of L) {
      if (t < (w.vor === undefined ? w.t0 : w.vor) || t > (w.bis === undefined ? w.t1 : w.bis)) continue;
      const q = lage1(w, t),
        geht = t > w.t0 && t < w.t1 && !q.steht;
      // (not on his way yet, or there already: he stands and looks where it goes on)
      return { x: q.x, y: q.y, az: geht ? null : (t >= w.t1 || !w.l) && w.dreh !== undefined ? w.dreh : q.az, geht, w };
    }
    return null;
  }
  // a place so far before somebody who looks to az
  const vor = ([x, y, az], d) => [x + d * sin(az * D2R), y + d * cos(az * D2R)];
  return { dazu, gaenge, lage, laenge, stueck, vor, TEMPO, KOMMT };
})();
if (typeof window !== 'undefined') window.FKOMMEN = FKOMMEN;

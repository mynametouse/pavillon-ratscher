// ===================== natur-fertigung 17: the way of the wood, station by station (FWEG, pure) =====================
// A stage set up in the garden is a row of machines; this is the walk along them: which steps are done where, how long they take, what the piece looks like
// afterwards, and from where one sees each machine best – in front of it at eye level, nothing before it, inside the hall or before its open side.
//   FWEG.halte(J, typen)    J: FABLAUF.rechne(…), typen: what stands in the hall → [{ typ, ids, name, wie, m, a, w, allein, hand, kommt, stand, f }]
//   FWEG.stand(L, i, H)     L: [{ x, y, az, w, d, h }] the machines, H: the hall { x, y, az, w, d, offen: a roof without walls } or null → { p: [x, y, z], z: [x, y, z], zu }
//   FWEG.bahn(a, b, H, L)   → t ↦ [x, y, z] from one standpoint to the next, round by the open side, through no machine and no post
import { WPREIN } from '../werk/platz_rein.js';
import { FABLAUF } from './fert_ablauf.js';
export const FWEG = (() => {
  const { hypot, max, min, sin, cos, atan2, abs, PI, ceil } = Math,
    clamp = (v, a, b) => max(a, min(b, v));
  // the piece after a step: panels · a blank off the block · milled · oiled · with its mark · in the box
  const STAND = {
    platten: 0,
    leimen: 0,
    saegen: 1,
    format: 1,
    wenden: 1,
    'planen-o': 2,
    rille: 2,
    kante: 2,
    'planen-u': 2,
    schweizer: 2,
    schleifen: 2,
    waessern: 2,
    fein: 2,
    raeuchern: 2,
    oelen: 3,
    gravur: 4,
    kontrolle: 4,
    verpacken: 5,
  };
  const NAME = {
    platten: 'Platten',
    leimen: 'Block verleimen',
    saegen: 'Rohlinge sägen',
    format: 'Besäumen',
    wenden: 'Einlegen und Wenden',
    schleifen: 'Schleifen',
    waessern: 'Wässern',
    fein: 'Feinschliff',
    raeuchern: 'Räuchern',
    oelen: 'Ölen',
    gravur: 'Gravur',
    kontrolle: 'Kontrolle',
    verpacken: 'Verpacken',
  };
  // V42: the places of the hall (fert/fert_platz.js DING) at which a step is done that needs no machine
  const PLATZ = {
    platten: ['fert-palette', 'ws-plattenwagen'],
    leimen: ['fert-leimplatz'],
    rille: ['fert-fraestisch'],
    kante: ['fert-fraestisch'],
    schleifen: ['fert-schleifbank'],
    waessern: ['fert-waesserhaube'],
    fein: ['fert-schleifbank'],
    raeuchern: ['fert-raeucherkiste', 'fert-raeucherschrank'],
    oelen: ['fert-oeltisch', 'fert-tauchbad'],
  };
  function halte(J, typen) {
    const da = new Set(typen),
      // the blank is laid in before it is milled: that step stands before the others of the router. What this board does not get (smoke, a name) is not on the way
      S = FABLAUF.SCHRITTE.filter(s => J.S[s.id].da).sort((a, b) => rang(a) - rang(b)),
      ort = new Map();
    for (const s of S) {
      const q = (J.S[s.id].W.mit || []).map(e => e[0]).filter(t => da.has(t));
      // the arm serves other machines: the station is the machine it serves; what is no machine is done at the place „Einrichten“ has set for it
      ort.set(s.id, q.find(t => t !== 'fert-arm') || q[0] || (PLATZ[s.id] || []).find(t => da.has(t)) || null);
    }
    // what needs no machine of the hall is done beside the next one of its kind, or beside the one before
    for (const [i, s] of S.entries()) {
      if (ort.get(s.id)) continue;
      const nach = S.slice(i + 1).find(q => q.g === s.g && ort.get(q.id)),
        vor = S.slice(0, i)
          .reverse()
          .find(q => ort.get(q.id));
      ort.set(s.id, (nach && ort.get(nach.id)) || (vor && ort.get(vor.id)) || typen[0]);
    }
    const L = [];
    for (const s of S) {
      const z = J.S[s.id],
        W = z.W,
        t = ort.get(s.id);
      let h = L[L.length - 1];
      if (!h || h.typ !== t)
        L.push((h = { typ: t, ids: [], wie: [], m: 0, a: 0, w: 0, allein: false, neu: '', f: '', stand: 0 }));
      h.ids.push(s.id);
      h.m += (z.m + z.e) * J.schwund;
      h.a += z.a || 0;
      h.w += z.w;
      h.stand = max(h.stand, STAND[s.id]);
      if (W.neu) h.neu = W.neu;
      if (W.allein) h.allein = true;
      if (!W.cnc) h.wie.push(W.n);
      if (!h.f && W.f) h.f = W.f;
    }
    let m = 0,
      w = 0;
    for (const h of L) {
      const cnc = h.ids.filter(k => !NAME[k]);
      h.cnc = cnc.length > 1;
      // („Einlegen und Wenden“ are two things in a longer row)
      h.name = h.cnc ? 'Fräsen: Flächen, Rille, Kanten' : worte(h.ids.flatMap(k => (NAME[k] || k).split(' und ')));
      h.allein = h.a > 0 && (h.allein || h.m < h.a * 0.25);
      if (h.cnc) h.a = J.cnc ? J.cnc.min : h.a;
      m += h.m;
      w += h.w;
      h.bisM = m;
      h.bisW = w;
    }
    return L;
  }
  const rang = s =>
    s.id === 'wenden' ? FABLAUF.SCHRITTE.findIndex(q => q.id === 'planen-o') - 0.5 : FABLAUF.SCHRITTE.indexOf(s);
  const worte = L => (L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]);
  // ---------------------------------------------------------------- where one stands ----------------------------------------------------------------
  const AUGE = 1.62;
  // does the line a → b (points x, y, z) meet the box of E (a little larger by e)?
  function trifft(a, b, E, e = 0) {
    const A = WPREIN.lokal(E, a[0], a[1]),
      B = WPREIN.lokal(E, b[0], b[1]),
      lo = [-E.w / 2 - e, -E.d / 2 - e, (E.z0 || 0) - e],
      hi = [E.w / 2 + e, E.d / 2 + e, E.h + e],
      P = [A[0], A[1], a[2]],
      D = [B[0] - A[0], B[1] - A[1], b[2] - a[2]];
    let t0 = 0,
      t1 = 1;
    for (let i = 0; i < 3; i++) {
      if (abs(D[i]) < 1e-9) {
        if (P[i] < lo[i] || P[i] > hi[i]) return false;
        continue;
      }
      const u = (lo[i] - P[i]) / D[i],
        v = (hi[i] - P[i]) / D[i];
      t0 = max(t0, min(u, v));
      t1 = min(t1, max(u, v));
      if (t0 > t1) return false;
    }
    return true;
  }
  // the hall as boxes: its three walls and the posts of the open side; H.offen: a roof on posts
  function waende(H) {
    if (!H) return [];
    const L = [],
      wand = (x0, x1, y0, y1) => {
        const p = WPREIN.welt(H, (x0 + x1) / 2, (y0 + y1) / 2);
        L.push({ x: p[0], y: p[1], az: H.az, w: x1 - x0, d: y1 - y0, h: 3 });
      },
      hw = H.w / 2,
      hd = H.d / 2,
      n = max(1, ceil((H.w - 0.12) / 3.2 - 1e-6));
    if (!H.offen) {
      wand(-hw, hw, -hd, -hd + 0.14);
      wand(-hw, -hw + 0.14, -hd, hd);
      wand(hw - 0.14, hw, -hd, hd);
    }
    // (V42: a roof without walls has its posts on both sides)
    for (let i = H.offen ? 0 : 1; i < (H.offen ? n + 1 : n); i++) {
      const x = -hw + 0.06 + ((H.w - 0.12) * i) / n;
      wand(x - 0.08, x + 0.08, hd - 0.14, hd);
      if (H.offen) wand(x - 0.08, x + 0.08, -hd, -hd + 0.14);
    }
    return L;
  }
  function stand(L, i, H = null) {
    const E = L[i],
      W = waende(H),
      andere = L.filter((q, j) => j !== i),
      R = clamp(0.8 + max(E.w * 0.78, E.h * 0.85), 1.7, 2.9),
      // (a little low: the strip and the numbers cover the lower fifth of the picture)
      mitte = E.h > 1.5 ? 0.9 : clamp(E.h * 0.62, 0.55, 0.9),
      z = [...WPREIN.welt(E, 0, 0), mitte],
      Z = [
        [0, 0.5, 0.9],
        [-0.4, 0.45, 0.75],
        [0.4, 0.45, 0.75],
        [-0.35, 0.3, 1],
        [0.35, 0.3, 1],
        [0, 0.5, 0.45],
      ].map(([u, v, k]) => [...WPREIN.welt(E, u * E.w, v * E.d), k * E.h]);
    let best = null;
    for (const [j, k] of [1, 0.86, 0.72, 1.18].entries())
      for (const [m, a] of [24, -24, 38, -38, 10, -10, 54, -54, 68, -68].entries()) {
        const r = R * k,
          t = (a * PI) / 180,
          q = WPREIN.welt(E, sin(t) * (r + E.d / 2), cos(t) * (r + E.d / 2)),
          p = [q[0], q[1], AUGE];
        if (H && !H.offen) {
          const l = WPREIN.lokal(H, p[0], p[1]);
          // through a wall one does not look
          if (l[1] < H.d / 2 + 0.1 && (abs(l[0]) > H.w / 2 - 0.35 || l[1] < -H.d / 2 + 0.35)) continue;
        }
        // one does not stand in something, nor with the nose at it
        if (
          [...andere, ...W, E].some(B => trifft([p[0], p[1], 0.3], [p[0], p[1], AUGE + 0.1], B, B === E ? 0.5 : 0.24))
        )
          continue;
        const zu = Z.filter(c => [...andere, ...W].some(B => trifft(p, c, B, -0.02))).length / Z.length,
          wert = zu * 12 + j * 0.55 + m * 0.22;
        if (!best || wert < best.wert) best = { p, z, zu, wert };
      }
    if (!best) {
      // no room to stand: from the front, a little higher
      const q = WPREIN.welt(E, 0, E.d / 2 + 1.6);
      best = { p: [q[0], q[1], 2.05], z, zu: 1, wert: 99 };
    }
    return best;
  }
  // from one standpoint to the next: a bow towards the open side, a hand higher in the middle – the first of a few that goes through nothing
  function bahn(a, b, H = null, L = []) {
    const l = hypot(b[0] - a[0], b[1] - a[1]),
      frei = !H || H.offen,
      // (where no hall says which side is open: sideways of the straight line, on either side)
      Q = frei ? { x: a[0], y: a[1], az: (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI } : H,
      m = WPREIN.lokal(Q, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
      B = [...L, ...waende(H)],
      kurve = c => t => {
        const u = 1 - t,
          k = 2 * u * t;
        return [
          u * u * a[0] + k * c[0] + t * t * b[0],
          u * u * a[1] + k * c[1] + t * t * b[1],
          u * a[2] + t * b[2] + 0.12 * sin(PI * t) * min(1, l / 3),
        ];
      };
    if (l < 1.2) return kurve([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    let best = null;
    for (const f of frei ? [0.12, -0.12, 0.32, -0.32, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3] : [0.32, 0.12, 0.6, 0.9, -0.2])
      for (const s of [0, -0.25, 0.25, -0.5, 0.5, -0.8, 0.8]) {
        const K = kurve(WPREIN.welt(Q, m[0] + s * l, m[1] + f * l));
        let n = 0;
        for (let i = 1; i < 40; i++) {
          const p = K(i / 40);
          if (B.some(E => trifft(p, [p[0], p[1], p[2] + 0.01], E, 0.12))) n++;
        }
        if (!best || n < best.n) best = { n, K };
        if (!n) return K;
      }
    return best.K;
  }
  return { STAND, NAME, halte, stand, bahn, trifft, waende, AUGE };
})();
if (typeof window !== 'undefined') window.FWEG = FWEG;

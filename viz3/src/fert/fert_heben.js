// ===================== V28c, V29: the glued block goes from the table into the saw, carried by two (FHEBEN, pure) =====================
// Falko, 24.12.2026, 9:29: „… stellen wir den 80 cm Block zwischen die beiden Schienen, so dass der Block quasi den Erdboden berührt … Dann heben wir den Block wieder raus,
// legen ein Brett zwischen die Schienen … da legen wir dann wiederum den restlichen Block drauf, also ungefähr die Hälfte, und befestigen ihn mit Schraubzwingen.“
// Where the block is at which second, how far it is tipped up, and where the two are, metres in the frame of the saw (werk/mod_saege.js: x along the rails towards the
// parked head, +y the side of the one who looks, z up). Two ways: 'block' – they come from two sides, the one in front rolls it towards him onto its narrow side,
// both take it by its long lower edges, walk along both sides to the rails, tip it up between them, let it down between the rails on the ground; one holds it, the
// other kneels at the end of the rails and draws both clamps tight against the strut. 'rest' – what the saw cannot reach any more is lifted out, waits on the ground while the board is laid, and comes back onto it.
//   FHEBEN.block(w, s, o)    → { p: [x, y, z] its middle, fuss: how high its foot is, roll: 0 … 1 (flat, as it was glued … on its narrow side), kipp: 0 … 1 (lying …
//                               upright), hand: is it in their hands, h: its height }
//   FHEBEN.griff(fuss, h)    → [lower, upper hand] metres from its foot: over the rails while it stands between them
//   FHEBEN.zwingen(w, s)     → 0 … 1 how far the clamps are on       .fest(w, s) → 0 … 1 how tight they are
//   FHEBEN.wer(w, i, s, o)   → { x, y, az, tut: 'kommt' | 'holen' | 'geht' | 'setzen' | 'wartet' | 'spannt' | 'weg' | 'fort', t: seconds since that began, dauer,
//                               hand: has he the block in his hands }
//       w: 'block' | 'rest' · i: 0 in front, 1 behind · az: compass degrees in the frame (90: towards the head … 180: he looks from the front to the back), null: where he goes
//   FHEBEN.saegt(i, q, out)  → the two at the saw: 0 pushes it along the rails, 1 takes every blank off and lays it on the pile → { x, y, az, hand: 'stange' | 'kurbel' | 'scheibe' | '' }
//       q = { u: 0 … 1 through this cut, schnell: one of the quick ones, los: until then (u) the blank of the cut before was on its way, vorher: was there a cut before this one,
//             weg: 0 … 1 how far the blank in his hands is, frei: he has none, wirft: only the thin first slice, xK: the carriage, park, ende: its two places, xb: the block,
//             stapel: [x, y], kurbelt, schaut: he looks at the pile }      tut (only 1): 'wartet' | 'holen' | 'setzen'
//   FHEBEN.wege(ST, i, u, out) → { weg: 0 … 1 the blank of this cut on its way from the block to the pile, vor: the one of the cut before (in the quick cuts it arrives while the
//                               next one has begun), schnell, los, vorher }      ST: the steps of the story (FBLOCK.ablauf), i: which of them, u: 0 … 1 through it
//   FHEBEN.fahrt(u, q, out)   → { vor: 0 … 1 how far the carriage is out, x: where }      q: { park, ende, vH, vB: just before the wood, just behind it (as vor) }
//   o = { tisch: [x, y, z of the middle of the block that lies there on its narrow side], saege: [x, y] its middle in the saw, brett: how high it stands on the board,
//         ab: [x, y] where the rest waits, knie: [x, y] where he kneels, w: from one to the other, t: upright while it is carried, l: its height, rest: that of the rest }
export const FHEBEN = (() => {
  const { min, max, sin, cos, PI } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => {
      t = clamp(t, 0, 1);
      return t * t * (3 - 2 * t);
    },
    mix = (a, b, k) => a + (b - a) * k;
  // 'block': they are at the table, it lies on its narrow side, they have it up, are at the rails, it stands (here the next step begins), he kneels at the clamps, they are tight, both are gone.
  // 'rest': they are there, have it out, are at the place where it waits, it stands there (the board comes), they take it again, have it up, are back at the rails, it
  // stands on the board (the next step), he kneels, the clamps are tight, both are gone.
  const ZEIT = {
      block: { da: 1.35, liegt: 2.65, hoch: 4.1, dort: 6.7, steht: 9.4, kniet: 10.8, fest: 12.9, fort: 14.8 },
      rest: { da: 1.5, hoch: 3, weg: 4.2, ab: 5.3, brett: 8.3, auf: 9.5, dort: 10.7, steht: 11.9, kniet: 13.3, fest: 15.2, fort: 17.1 }, // prettier-ignore
    },
    TRAG = 0.95, // the underside of the block while they walk
    UEBER = 0.445, // … of what goes over the strut
    HOCH = 0.62, // … of the rest while they walk with it: it is lower, one still wants to stand upright
    NEBEN = 0.62, // from the middle of the block to the middle of a person: beside the rails, not on them
    DREH = 42; // how far they turn from their way to the block between them
  // even walking with a soft start and a soft end
  const gang = u => {
    const r = 0.16;
    u = clamp(u, 0, 1);
    if (u < r) return (u * u) / (2 * r * (1 - r));
    if (u > 1 - r) return 1 - ((1 - u) * (1 - u)) / (2 * r * (1 - r));
    return (u - r / 2) / (1 - r);
  };
  // it nods a little with their steps
  const schritt = (k, n) => (k > 0 && k < 1 ? 0.006 * sin(k * PI * n) * min(1, 8 * k, 8 * (1 - k)) : 0);
  function block(w, s, o) {
    const Z = ZEIT[w];
    if (w === 'block') {
      const hb = o.t / 2,
        hl = o.l / 2,
        roll = glatt((s - Z.da - 0.35) / (Z.liegt - Z.da - 0.35)),
        auf = glatt((s - Z.liegt - 0.25) / (Z.hoch - Z.liegt - 0.3)),
        r = (roll * PI) / 2,
        k = gang((s - Z.hoch) / (Z.dort - Z.hoch)),
        kipp = glatt((s - Z.dort + 0.1) / 1.6),
        // first tipped up over the rails, then straight down between them
        vor = glatt((s - Z.dort - 0.1) / 1.4),
        ab = glatt((s - Z.dort - 1.4) / (Z.steht - Z.dort - 1.5)),
        a = (kipp * PI) / 2,
        unten = mix(mix(mix(o.tisch[2] - hb, TRAG, auf), UEBER, vor), 0, ab) + schritt(k, 9),
        dick = roll < 1 ? hb * sin(r) + (o.w / 2) * cos(r) : hb; // half of what stands upright on the table
      return {
        p: [mix(o.tisch[0], o.saege[0], k), mix(o.tisch[1], o.saege[1], glatt(k / 0.3)), unten + hl * sin(a) + dick * cos(a)], // prettier-ignore
        fuss: unten,
        roll,
        kipp,
        hand: s > Z.liegt && s < Z.steht,
        h: o.l,
      };
    }
    const hin = gang((s - Z.hoch) / (Z.weg - Z.hoch)),
      her = gang((s - Z.auf) / (Z.dort - Z.auf)),
      k = hin * (1 - her),
      fuss =
        s < Z.brett
          ? HOCH * glatt((s - Z.da - 0.45) / (Z.hoch - Z.da - 0.5)) * (1 - glatt((s - Z.weg) / (Z.ab - Z.weg - 0.1)))
          : mix(
              HOCH * glatt((s - Z.brett - 0.35) / (Z.auf - Z.brett - 0.4)),
              o.brett,
              glatt((s - Z.dort) / (Z.steht - Z.dort - 0.1))
            );
    return {
      p: [mix(o.saege[0], o.ab[0], k), mix(o.saege[1], o.ab[1], k), fuss + o.rest / 2 + schritt(hin, 4) + schritt(her, 4)], // prettier-ignore
      fuss,
      roll: 1,
      kipp: 1,
      hand: (s > Z.da + 0.3 && s < Z.ab) || (s > Z.brett + 0.3 && s < Z.steht),
      h: o.rest,
    };
  }
  function griff(fuss, h) {
    const k = glatt(fuss / 0.42),
      ganz = h > 0.6;
    return ganz ? [mix(0.53, 0.17, k), mix(0.7, 0.63, k)] : [mix(h - 0.17, h - 0.27, k), h - 0.05];
  }
  // the clamps: put on when he comes to kneel, off again before the rest is lifted out
  const zwingen = (w, s) => {
    const Z = ZEIT[w];
    return w === 'block'
      ? glatt((s - Z.kniet + 0.5) / 0.7)
      : s < Z.brett
        ? 1 - glatt((s - 0.35) / 0.8)
        : glatt((s - Z.kniet + 0.5) / 0.7);
  };
  const fest = (w, s) => {
    const Z = ZEIT[w];
    return w === 'rest' && s < Z.brett
      ? 1 - glatt(s / 0.4)
      : clamp((s - Z.kniet - 0.25) / (Z.fest - Z.kniet - 0.4), 0, 1);
  };
  function wer(w, i, s, o) {
    const Z = ZEIT[w],
      v = i ? -1 : 1, // in front or behind
      S = [o.saege[0], o.saege[1] + v * NEBEN],
      A = w === 'block' ? [o.tisch[0], o.tisch[1] + v * NEBEN] : S, // where they take it first
      // (behind the table lies the stock)
      her =
        w === 'block'
          ? [A[0] - (i ? 1.25 : 1.1), A[1] + v * (i ? 0.4 : 1.4)]
          : [S[0] - (i ? 0.9 : 1.3), S[1] + v * 1.2],
      raus = [o.saege[0] - (i ? 0.9 : 1.3), v * (NEBEN + 1.25)],
      az = i ? 0 : 180,
      e = (x, y, a, tut, t, dauer, hand) => ({ x, y, az: a, tut, t, dauer, hand: !!hand }),
      // beside the block on its way, half turned to it; r: to the head or away from it
      neben = (s0, r) => {
        const p = block(w, s, o).p;
        return e(p[0], p[1] + v * NEBEN, (r > 0 ? 90 : 270) + (r > 0 ? v : -v) * DREH, 'geht', s - s0, 0, true);
      };
    if (s < Z.da) {
      const k = gang(s / Z.da);
      return e(mix(her[0], A[0], k), mix(her[1], A[1], k), k > 0.72 ? az : null, 'kommt', s);
    }
    // (the one behind has nothing to hold before it lies on its narrow side)
    const v0 = w === 'block' && i ? Z.liegt - 0.1 : Z.da;
    if (s < v0) return e(A[0], A[1], az, 'wartet', s - Z.da, v0 - Z.da);
    if (s < Z.hoch) return e(A[0], A[1], az, 'holen', s - v0, Z.hoch - v0, true);
    if (w === 'block') {
      if (s < Z.dort) return neben(Z.hoch, 1);
    } else {
      const W = [o.ab[0], o.ab[1] + v * NEBEN];
      if (s < Z.weg) return neben(Z.hoch, -1);
      if (s < Z.ab) return e(W[0], W[1], az, 'setzen', s - Z.weg, Z.ab - Z.weg, true);
      if (s < Z.brett) return e(W[0], W[1], az, 'wartet', s - Z.ab, Z.brett - Z.ab);
      if (s < Z.auf) return e(W[0], W[1], az, 'holen', s - Z.brett, Z.auf - Z.brett, true);
      if (s < Z.dort) return neben(Z.auf, 1);
    }
    // it stands; the one behind holds it until the clamps are tight
    if (s < Z.steht || (i && s < Z.fest)) return e(S[0], S[1], az, 'setzen', min(s, Z.steht) - Z.dort, Z.steht - Z.dort, true); // prettier-ignore
    if (i) {
      const k = gang((s - Z.fest) / (Z.fort - Z.fest));
      return e(mix(S[0], raus[0], k), mix(S[1], raus[1], k), null, k < 1 ? 'weg' : 'fort', s - Z.fest);
    }
    // the one in front goes round the end of the rails and kneels there: first along them, then in
    if (s < Z.kniet) {
      const k = gang((s - Z.steht) / (Z.kniet - Z.steht));
      return e(mix(S[0], o.knie[0], glatt(k * 1.35)), mix(S[1], o.knie[1], glatt((k - 0.3) / 0.7)), k > 0.86 ? 90 : null, 'kommt', s - Z.steht); // prettier-ignore
    }
    if (s < Z.fest) return e(o.knie[0], o.knie[1], 90, 'spannt', s - Z.kniet, Z.fest - Z.kniet);
    const k = gang((s - Z.fest) / (Z.fort - Z.fest));
    return e(mix(o.knie[0], raus[0], k), mix(o.knie[1], raus[1], k), null, k < 1 ? 'weg' : 'fort', s - Z.fest);
  }
  // ---------------------------------------------------------------- at the saw ----------------------------------------------------------------
  // (Falko, 24.12.2026, 9:29: „Und da fährt sie eben drüber. Dann sägen wir ihn … Schnitt für Schnitt.“ and what the picture says: push it through, take it off)
  const AB = 0.79, // from here on the carriage is back and the blank can be taken
    AN = 0.985,
    RAST = 0.42; // … in the quick cuts it arrives while the next one has begun
  const SCHNELL = 3; // a cut that takes fewer seconds than that is one of the quick ones
  function wege(ST, i, u, out) {
    const schnitt = q => !!q && q.schnitt !== undefined,
      s = ST[i],
      v = schnitt(ST[i - 1]) ? ST[i - 1].d : 0,
      n = s.d < SCHNELL && schnitt(ST[i + 1]) ? ST[i + 1].d : 0,
      eilt = v > 0 && v < SCHNELL,
      T = (1 - AB) * v; // so long the one before has been in his hands already
    out.schnell = s.d < SCHNELL;
    out.vorher = v > 0;
    out.los = eilt ? RAST : 0;
    out.vor = eilt ? glatt((T + u * s.d) / (T + RAST * s.d)) : 1;
    out.weg = glatt(((u - AB) * s.d) / (n ? (1 - AB) * s.d + RAST * n : (AN - AB) * s.d));
    return out;
  }
  // quickly up to the wood, slowly through it, back
  function fahrt(u, q, out) {
    const k = clamp((u - 0.13) / 0.45, 0, 1);
    out.vor = k < 0.24 ? (k / 0.24) * q.vH : k < 0.92 ? mix(q.vH, q.vB, (k - 0.24) / 0.68) : mix(q.vB, 1, (k - 0.92) / 0.08); // prettier-ignore
    out.x = mix(mix(q.park, q.ende, out.vor), q.park, glatt((u - 0.6) / 0.2));
    return out;
  }
  const STEHT = { hinten: 0.44, neben: 0.93, zurueck: -0.84, rein: 0.24, links: 0.36 };
  function saegt(i, q, w) {
    if (!i) {
      // behind the bar, beside the rails; in the quick cuts he goes only half the way, his arms do the rest
      const m = (q.park + q.ende) / 2,
        k = q.motor ? 0 : q.kurbelt ? 1 : q.schnell ? 0 : glatt(q.u / 0.03) * (1 - glatt((q.u - 0.1) / 0.05)),
        mit = v => (v ? 0.55 : 1),
        teil = mix(mit(q.vorher ? q.los > 0 : q.schnell), mit(q.schnell), glatt(q.u / 0.5));
      w.x = m + (q.xK - m) * teil + 0.17 + STEHT.hinten;
      w.y = STEHT.neben;
      w.az = 270 - 38 * k;
      w.hand = k > 0.5 ? 'kurbel' : q.motor && !q.schnell && (q.kurbelt || q.u < 0.1) ? 'knopf' : 'stange'; // (V39: with a motor for the height a finger on its button)
      return w;
    }
    // a step back while the wheels come out on his side; then in for the blank, bent over it, and round to the pile (gg/gg_hand.js puts one foot after the other)
    const zum = (Math.atan2(STEHT.links, -(STEHT.zurueck + STEHT.rein)) * 180) / PI,
      ab = (Math.atan2(q.stapel[0] - (q.xb - STEHT.links), q.stapel[1] - STEHT.zurueck) * 180) / PI,
      nimmt = q.frei ? q.u > 0.69 && q.u < AB + 0.01 : q.weg < 0.4,
      legt = !q.frei && !nimmt && q.weg < 0.97 && !q.wirft; // (the first thin slice he just drops)
    w.tut = nimmt ? 'holen' : legt ? 'setzen' : 'wartet';
    w.x = q.xb - STEHT.links;
    w.y = STEHT.zurueck + (nimmt ? STEHT.rein : 0);
    w.az = legt || q.schaut ? ab : zum;
    w.hand = nimmt || legt ? 'scheibe' : '';
    return w;
  }
  return { ZEIT, TRAG, UEBER, NEBEN, STEHT, AB, block, griff, zwingen, fest, wer, wege, fahrt, saegt };
})();
if (typeof window !== 'undefined') window.FHEBEN = FHEBEN;

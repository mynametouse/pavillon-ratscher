// ===================== V28c: the glued block goes from the table into the saw, carried by two (FHEBEN, pure) =====================
// Falko, 23.12.2026, 22:08: „… zu zweit … hochkant [in die] Blockbandsäge …“ Where the block is at which second, how far it is tipped up, and where
// the two are, metres in the frame of the yard (+x the left of the one who looks, +y the front, z up). They come from two sides, take it by its long lower edges,
// walk along both sides of the bed and tip it up between them: what lay at the back rises, the front end goes down into the frame. Then the one behind holds
// it, the one in front kneels down and drives in the wedge, three blows; when both are out of the way the saw comes back over the block.
//   FHEBEN.block(s, o)       → { p: [x, y, z] its middle, kipp: 0 … 1 (lying … upright), hand: is it in their hands }
//   FHEBEN.keil(s)           → 1 … 0 how far the wedge is still out        .saege(s) → 0 … 1 how far the saw is back from the far end
//   FHEBEN.wer(i, s, o)      → { x, y, az, tut: 'kommt' | 'holen' | 'geht' | 'setzen' | 'keilt' | 'weg' | 'fort', t: seconds since that began, dauer,
//                               hand: has he the block in his hands }
//       i: 0 in front, 1 behind · az: compass degrees in the yard's frame (0: to the back … 180: he looks from the front to the back), null: where he goes
//   o = { tisch: [x, y, z of the lying block's middle], saege: [x, y, z of the standing block's foot], w, t, l }      (w: from one to the other, t: thickness)
export const FHEBEN = (() => {
  const { min, max, sin, cos, PI } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => {
      t = clamp(t, 0, 1);
      return t * t * (3 - 2 * t);
    },
    mix = (a, b, k) => a + (b - a) * k;
  // they are at the table, have it up, are at the saw, it stands (here the next step begins), the wedge is in, they are gone, the saw is back
  const ZEIT = { da: 1.35, hoch: 3.15, dort: 6.2, steht: 8.4, fest: 10.9, fort: 13.2, bereit: 13.6 },
    SCHLAG = [0.45, 1.05, 1.65], // the blows within a round of the mallet (gg/gg_hand_griffe.js klopfen)
    TRAG = 0.95, // the underside of the block while they walk
    NEBEN = 0.62, // from the middle of the block to the middle of a person: beside the bed, not in it
    GRIFF = 0.23, // the hands: so far from the middle of the edge
    DREH = 42; // how far they turn from their way to the block between them
  // even walking with a soft start and a soft end
  const gang = u => {
    const r = 0.16;
    u = clamp(u, 0, 1);
    if (u < r) return (u * u) / (2 * r * (1 - r));
    if (u > 1 - r) return 1 - ((1 - u) * (1 - u)) / (2 * r * (1 - r));
    return (u - r / 2) / (1 - r);
  };
  function block(s, o) {
    const Z = ZEIT,
      hb = o.t / 2,
      hl = o.l / 2,
      auf = glatt((s - Z.da - 0.5) / 1.2),
      k = gang((s - Z.hoch) / (Z.dort - Z.hoch)),
      kipp = glatt((s - Z.dort + 0.1) / 1.7),
      ab = glatt((s - Z.dort - 0.5) / (Z.steht - Z.dort - 0.7)),
      w = (kipp * PI) / 2,
      // (it nods a little with their steps)
      schritt = k > 0 && k < 1 ? 0.006 * sin(k * PI * 10) * min(1, 8 * k, 8 * (1 - k)) : 0,
      unten = mix(mix(o.tisch[2] - hb, TRAG, auf), o.saege[2], ab) + schritt;
    return {
      p: [
        mix(o.tisch[0], o.saege[0], k),
        // first off to the middle of the bed, then along it
        mix(o.tisch[1], o.saege[1], glatt(k / 0.3)),
        unten + hl * sin(w) + hb * cos(w),
      ],
      kipp,
      hand: s > Z.da + 0.3 && s < Z.steht,
    };
  }
  const RUNDE = ZEIT.fest - ZEIT.steht - 0.35;
  function keil(s) {
    let k = 1;
    for (const b of SCHLAG) k -= clamp((s - ZEIT.steht - 0.35 - (b * RUNDE) / 1.85) / 0.05, 0, 1) / 3;
    return max(0, k);
  }
  const saege = s => glatt((s - ZEIT.fest - 1.0) / (ZEIT.bereit - ZEIT.fest - 1.0));
  function wer(i, s, o) {
    const Z = ZEIT,
      v = i ? -1 : 1, // in front or behind
      T = [o.tisch[0], o.tisch[1] + v * NEBEN],
      S = [o.saege[0], o.saege[1] + v * NEBEN],
      her = i ? [o.tisch[0] - 1.2, o.tisch[1] - 1.12] : [o.tisch[0] + 1.0, o.tisch[1] + 1.5],
      hin = i ? [o.saege[0] + 2.1, o.saege[1] - 1.05] : [o.saege[0] - 1.45, o.saege[1] + 2.15],
      az = i ? 0 : 180;
    if (s < Z.da) {
      const k = gang(s / Z.da);
      return { x: mix(her[0], T[0], k), y: mix(her[1], T[1], k), az: k > 0.72 ? az : null, tut: 'kommt', t: s, hand: false }; // prettier-ignore
    }
    if (s < Z.hoch) return { x: T[0], y: T[1], az, tut: 'holen', t: s - Z.da, dauer: Z.hoch - Z.da, hand: true };
    if (s < Z.dort) {
      const p = block(s, o).p;
      return { x: p[0], y: p[1] + v * NEBEN, az: i ? 270 + DREH : 270 - DREH, tut: 'geht', t: s - Z.hoch, hand: true };
    }
    if (s < Z.steht || (i && s < Z.fest))
      return { x: S[0], y: S[1], az, tut: 'setzen', t: min(s, Z.steht) - Z.dort, dauer: Z.steht - Z.dort, hand: true }; // prettier-ignore
    const H = i ? S : [S[0] + 0.1, o.saege[1] + o.w / 2 + 0.025 + 0.54]; // (as far from the wedge as the mallet wants it)
    if (s < Z.fest)
      return { x: H[0], y: H[1], az, tut: 'keilt', t: max(0, s - Z.steht - 0.35), dauer: RUNDE, hand: false };
    const k = gang((s - Z.fest) / (Z.fort - Z.fest));
    return { x: mix(H[0], hin[0], k), y: mix(H[1], hin[1], k), az: null, tut: k < 1 ? 'weg' : 'fort', t: s - Z.fest, hand: false }; // prettier-ignore
  }
  return { ZEIT, TRAG, NEBEN, GRIFF, block, wer, keil, saege };
})();
if (typeof window !== 'undefined') window.FHEBEN = FHEBEN;
